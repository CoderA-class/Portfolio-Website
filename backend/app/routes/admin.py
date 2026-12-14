import hmac
import logging
import re
import secrets
from datetime import datetime, timezone
from functools import wraps
from urllib.parse import urlparse
from uuid import uuid4

from flask import Blueprint, current_app, jsonify, request, session

from ..extensions import limiter
from ..services.project_images import project_image_url
from ..services.safe_logging import log_failure
from ..services.supabase_client import get_supabase

admin = Blueprint('admin', __name__)
logger = logging.getLogger(__name__)

RESOURCE_FIELDS = {
    'skills': {'category', 'subgroup', 'name', 'icon_path', 'sort_order'},
    'experience': {'title', 'organization', 'icon_path', 'department', 'period', 'description', 'badge', 'node_label', 'sort_order'},
    'education': {'qualification', 'institution', 'period', 'status', 'sort_order'},
    'projects': {'slug', 'title', 'type', 'summary', 'problem', 'role', 'outcome', 'tech', 'github_url', 'live_url', 'image_path', 'featured', 'sort_order'},
}
REQUIRED_FIELDS = {
    'profile': {'name', 'role_line', 'location', 'linkedin_url', 'github_url', 'about'},
    'skills': {'category', 'name'},
    'experience': {'title', 'organization', 'period'},
    'education': {'qualification', 'institution', 'period'},
    'projects': {'slug', 'title', 'summary'},
}
FIELD_LABELS = {
    'profile': {'linkedin_url': 'LinkedIn URL', 'github_url': 'GitHub URL'},
    'skills': {'name': 'Skill'},
    'experience': {'title': 'Role'},
    'education': {'qualification': 'Qualification'},
    'projects': {'slug': 'URL slug', 'title': 'Project title'},
}
OPTIONAL_FIELDS = {'profile': {
    'email', 'hero_kicker', 'hero_image_path', 'availability_text', 'current_focus',
    'hero_projects_label', 'hero_contact_label', 'technical_skills_title',
    'professional_skills_title', 'contact_intro', 'contact_modal_title',
    'contact_modal_intro', 'contact_form_title', 'footer_text',
}}
NULLABLE_FIELDS = {'department', 'badge', 'node_label', 'status', 'github_url', 'live_url', 'image_path', 'email', 'subgroup', 'icon_path'}
SECTION_DEFAULTS = [
    {'key': 'about', 'title': 'About', 'visible': True, 'sort_order': 1},
    {'key': 'skills', 'title': 'Skills', 'visible': True, 'sort_order': 2},
    {'key': 'experience', 'title': 'Experience', 'visible': True, 'sort_order': 3},
    {'key': 'education', 'title': 'Education', 'visible': True, 'sort_order': 4},
    {'key': 'projects', 'title': 'Selected projects', 'visible': True, 'sort_order': 5},
    {'key': 'contact', 'title': 'Get in touch', 'visible': True, 'sort_order': 6},
]
PROJECT_IMAGE_TYPES = {
    'image/jpeg': ('.jpg', lambda data: data.startswith(b'\xff\xd8\xff')),
    'image/png': ('.png', lambda data: data.startswith(b'\x89PNG\r\n\x1a\n')),
    'image/webp': ('.webp', lambda data: len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP'),
    'image/gif': ('.gif', lambda data: data.startswith((b'GIF87a', b'GIF89a'))),
}


def _error(code, message, status):
    return jsonify(error={'code': code, 'message': message}), status


def _allowed_origins():
    origins = current_app.config.get('FRONTEND_ORIGINS', [])
    if isinstance(origins, str):
        return {origin.strip() for origin in origins.split(',') if origin.strip()}
    return set(origins or [])


def _check_csrf():
    origin = request.headers.get('Origin')
    same_origin = request.host_url.rstrip('/')
    if origin and origin not in _allowed_origins() and origin != same_origin:
        return _error('origin_not_allowed', 'This origin is not allowed to make admin changes.', 403)
    token = request.headers.get('X-CSRF-Token', '')
    expected = session.get('admin_csrf_token', '')
    if not expected or not token or not hmac.compare_digest(token, expected):
        return _error('csrf_failed', 'Your admin session has expired. Please sign in again.', 403)
    return None


def _admin_required(function):
    @wraps(function)
    def wrapped(*args, **kwargs):
        if not session.get('admin_authenticated'):
            return _error('authentication_required', 'Sign in to manage portfolio content.', 401)
        if request.method not in {'GET', 'HEAD', 'OPTIONS'}:
            csrf_error = _check_csrf()
            if csrf_error:
                return csrf_error
        return function(*args, **kwargs)
    return wrapped


def _configured_client():
    client = get_supabase()
    if client is None:
        return None, _error('service_unavailable', 'Content service is not configured.', 503)
    return client, None


def _sanitize_image_fields(resource, record):
    record = dict(record)
    if resource == 'profile' and 'hero_image_path' in record:
        record['hero_image_path'] = project_image_url(record.get('hero_image_path'))
    if resource == 'projects' and 'image_path' in record:
        record['image_path'] = project_image_url(record.get('image_path'))
    return record


def _schema_is_out_of_date(error):
    message = str(error).lower()
    error_code = str(getattr(error, 'code', '')).upper()
    if not error_code:
        code_match = re.search(r'\b(PGRST\d+|42\d{3})\b', message, re.IGNORECASE)
        error_code = code_match.group(1).upper() if code_match else ''
    return error_code in {'PGRST204', 'PGRST205', '42703', '42P01'} or (
        ('schema cache' in message or 'does not exist' in message or 'could not find' in message)
        and any(term in message for term in ('column', 'table', 'relation'))
    )


def _schema_out_of_date_error():
    return _error(
        'schema_out_of_date',
        'The Supabase database schema is out of date. Run supabase/schema.sql in your project’s SQL Editor, reload the editor, and try again.',
        503,
    )


def _field_label(resource, key):
    return FIELD_LABELS.get(resource, {}).get(key, key.replace('_', ' ').capitalize())


def _clean_payload(resource, body, partial=False):
    if not isinstance(body, dict):
        return None, 'A JSON object is required.'
    allowed = REQUIRED_FIELDS['profile'] | OPTIONAL_FIELDS['profile'] if resource == 'profile' else RESOURCE_FIELDS[resource]
    unknown = set(body) - allowed
    if unknown:
        return None, 'The request contains unsupported fields.'
    missing_fields = REQUIRED_FIELDS[resource] - set(body)
    if not partial and missing_fields:
        labels = ', '.join(_field_label(resource, key) for key in sorted(missing_fields))
        return None, f'Missing required fields: {labels}.'

    clean = {}
    for key, value in body.items():
        if key in REQUIRED_FIELDS[resource] and (value is None or (isinstance(value, str) and not value.strip())):
            return None, f'{_field_label(resource, key)} is required.'
        if key == 'sort_order':
            if isinstance(value, bool):
                return None, 'Order must be a non-negative whole number.'
            try:
                value = int(value)
            except (TypeError, ValueError):
                return None, 'Order must be a non-negative whole number.'
            if value < 0:
                return None, 'Order must be a non-negative whole number.'
        elif key == 'featured':
            if not isinstance(value, bool):
                return None, 'Featured must be true or false.'
        elif key == 'tech':
            if isinstance(value, str):
                value = value.split(',')
            if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
                return None, 'Technologies must be a list of text values.'
            value = [item.strip()[:80] for item in value if item.strip()]
        elif key in {'category', 'subgroup'}:
            if not isinstance(value, str):
                return None, f'{key.replace("_", " ").capitalize()} must be text.'
            value = value.strip().lower()
            if key == 'subgroup' and not value:
                value = None
        elif key == 'icon_path' and value == '':
            value = None
        elif value is None and key in NULLABLE_FIELDS:
            pass
        else:
            if not isinstance(value, str):
                return None, f'{_field_label(resource, key)} must be text.'
            value = value.strip()
            if key.endswith('_url') and value:
                parsed = urlparse(value)
                if parsed.scheme not in {'http', 'https'} or not parsed.netloc:
                    return None, 'Links must use a complete http or https URL.'
            if key == 'hero_image_path' and value:
                parsed = urlparse(value)
                is_local_asset = value.startswith('/') and not value.startswith('//')
                is_public_url = parsed.scheme in {'http', 'https'} and bool(parsed.netloc)
                if not (is_local_asset or is_public_url):
                    return None, 'The hero image must be a site path or a complete http or https URL.'
            if key == 'icon_path' and value:
                parsed = urlparse(value)
                is_local_svg = value.startswith('/') and not value.startswith('//') and parsed.path.lower().endswith('.svg')
                is_public_svg = parsed.scheme == 'https' and bool(parsed.netloc) and parsed.path.lower().endswith('.svg')
                if not (is_local_svg or is_public_svg):
                    return None, 'Icons must use an SVG site path or a complete https URL to an SVG.'
            if key == 'email' and value and (len(value) > 254 or not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', value)):
                return None, 'Provide a valid public email address.'
            if len(value) > (10000 if key in {'about', 'summary', 'problem', 'role', 'outcome', 'description'} else 500):
                return None, f'{key.replace("_", " ").capitalize()} is too long.'
        clean[key] = value

    if resource == 'skills':
        category = clean.get('category')
        subgroup = clean.get('subgroup')
        if 'category' in clean and not category:
            return None, 'Category is required.'
        if category is not None and category not in {'technical', 'professional'}:
            return None, 'Choose technical or professional for a skill category.'
        if subgroup not in {None, 'frontend', 'backend', 'databases', 'frameworks'}:
            return None, 'Choose a supported tech stack group.'
        if (not partial or 'category' in clean or 'subgroup' in clean) and category == 'technical' and subgroup is None:
            return None, 'Choose a tech stack group for each technical skill.'
        if category == 'professional' and subgroup is not None:
            return None, 'Professional skills should not use a tech stack group.'
    if resource == 'projects':
        if not partial and 'type' not in clean:
            clean['type'] = 'group_project'
        if clean.get('type', 'group_project') not in {'group_project', 'machine_learning'}:
            return None, 'Choose a supported project type.'
        slug = clean.get('slug')
        if slug and not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
            return None, 'URL slug must use lowercase letters, numbers, and hyphens (for example, hvr-maintenance). Enter the full web address under Live URL.'
    return clean, None


def _section_payload(body):
    if not isinstance(body, list):
        return None, 'Sections must be sent as a list.'
    defaults = {section['key']: section for section in SECTION_DEFAULTS}
    if len(body) != len(defaults) or not all(isinstance(item, dict) for item in body):
        return None, 'All six portfolio sections must be included exactly once.'
    keys = [item.get('key') for item in body]
    if any(not isinstance(key, str) for key in keys) or set(keys) != set(defaults):
        return None, 'All six portfolio sections must be included exactly once.'
    result = []
    for item in body:
        if not isinstance(item, dict) or set(item) - {'key', 'title', 'visible', 'sort_order'}:
            return None, 'A section contains unsupported fields.'
        key = item.get('key')
        title = item.get('title')
        visible = item.get('visible')
        order = item.get('sort_order')
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 70:
            return None, 'Section titles must contain 1 to 70 characters.'
        if not isinstance(visible, bool):
            return None, 'Section visibility must be true or false.'
        if isinstance(order, bool):
            return None, 'Section order must be a non-negative whole number.'
        try:
            order = int(order)
        except (TypeError, ValueError):
            return None, 'Section order must be a non-negative whole number.'
        if order < 0:
            return None, 'Section order must be a non-negative whole number.'
        result.append({'key': key, 'title': title.strip(), 'visible': visible, 'sort_order': order})
    return result, None


@admin.get('/admin/session')
def get_admin_session():
    authenticated = bool(session.get('admin_authenticated'))
    return jsonify(data={
        'authenticated': authenticated,
        'csrf_token': session.get('admin_csrf_token') if authenticated else None,
    })


@admin.post('/admin/login')
@limiter.limit('5 per hour')
def login():
    configured_password = current_app.config.get('ADMIN_PASSWORD', '')
    if not configured_password:
        return _error('admin_not_configured', 'Set ADMIN_PASSWORD on the backend before enabling admin access.', 503)
    body = request.get_json(silent=True) or {}
    password = body.get('password') if isinstance(body, dict) else None
    if not isinstance(password, str) or not hmac.compare_digest(password, configured_password):
        return _error('invalid_credentials', 'The password was not accepted.', 401)
    session.clear()
    session.permanent = True
    session['admin_authenticated'] = True
    session['admin_csrf_token'] = secrets.token_urlsafe(32)
    return jsonify(data={
        'authenticated': True,
        'csrf_token': session['admin_csrf_token'],
    })


@admin.post('/admin/logout')
@_admin_required
def logout():
    session.clear()
    return jsonify(data={'authenticated': False})


@admin.get('/admin/content')
@_admin_required
def get_content():
    client, error = _configured_client()
    if error:
        return error
    content = {}
    try:
        for resource in ('profile', 'skills', 'experience', 'education', 'projects', 'site_sections'):
            query = client.table(resource).select('*')
            if resource == 'profile':
                records = query.limit(1).execute().data or []
                content['profile'] = records[0] if records else {}
            else:
                content['sections' if resource == 'site_sections' else resource] = query.order('sort_order').execute().data or []
        content['messages'] = client.table('contact_messages').select(
            'id,name,email,message,created_at,status'
        ).order('created_at', desc=True).execute().data or []
    except Exception as error:
        log_failure(logger, 'Could not load content for the admin editor', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('content_unavailable', 'Portfolio content could not be loaded.', 503)
    if not content['sections']:
        content['sections'] = SECTION_DEFAULTS
    content['profile'] = _sanitize_image_fields('profile', content['profile'])
    content['projects'] = [_sanitize_image_fields('projects', project) for project in content['projects']]
    return jsonify(data=content)


@admin.post('/admin/project-images')
@_admin_required
def upload_project_image():
    image = request.files.get('image')
    if image is None or not image.filename:
        return _error('validation_error', 'Choose an image to upload.', 422)

    image_type = PROJECT_IMAGE_TYPES.get(image.mimetype)
    if image_type is None:
        return _error('validation_error', 'Use a PNG, JPEG, WebP, or GIF image.', 422)

    max_bytes = current_app.config.get('PROJECT_IMAGE_MAX_BYTES', 5 * 1024 * 1024)
    image_data = image.stream.read(max_bytes + 1)
    if not image_data or len(image_data) > max_bytes:
        return _error('validation_error', 'Project images must be smaller than 5 MB.', 422)
    extension, matches_signature = image_type
    if not matches_signature(image_data):
        return _error('validation_error', 'The selected file is not a valid image of that type.', 422)

    client, error = _configured_client()
    if error:
        return error
    image_path = f'projects/{uuid4().hex}{extension}'
    try:
        bucket = client.storage.from_('project-images')
        bucket.upload(image_path, image_data, {
            'content-type': image.mimetype,
            'cache-control': '3600',
            'upsert': 'false',
        })
        return jsonify(data={'image_path': project_image_url(image_path), 'storage_path': image_path}), 201
    except Exception as error:
        log_failure(logger, 'Could not upload project image', error)
        return _error('upload_failed', 'The project image could not be uploaded.', 503)


@admin.post('/admin/cv')
@_admin_required
def upload_cv():
    cv_file = request.files.get('cv')
    if cv_file is None or not cv_file.filename:
        return _error('validation_error', 'Choose a PDF file to upload.', 422)
    if cv_file.mimetype != 'application/pdf':
        return _error('validation_error', 'The CV must be a PDF file.', 422)

    max_bytes = current_app.config.get('CV_MAX_BYTES', 5 * 1024 * 1024)
    pdf_data = cv_file.stream.read(max_bytes + 1)
    if not pdf_data or len(pdf_data) > max_bytes:
        return _error('validation_error', 'The CV must be smaller than 5 MB.', 422)
    if not pdf_data.startswith(b'%PDF-'):
        return _error('validation_error', 'The selected file is not a valid PDF.', 422)

    client, error = _configured_client()
    if error:
        return error
    try:
        bucket = current_app.config['CV_STORAGE_BUCKET']
        path = current_app.config['CV_STORAGE_PATH']
        client.storage.from_(bucket).upload(path, pdf_data, {
            'content-type': 'application/pdf',
            'cache-control': '3600',
            'upsert': 'true',
        })
        return jsonify(data={'uploaded': True}), 201
    except Exception as error:
        log_failure(logger, 'Could not upload CV', error)
        return _error('upload_failed', 'The CV could not be uploaded to private storage.', 503)


@admin.patch('/admin/messages/<message_id>')
@_admin_required
def update_message(message_id):
    body = request.get_json(silent=True)
    if not isinstance(body, dict) or set(body) != {'status'}:
        return _error('validation_error', 'Provide a message status.', 422)
    status = body['status']
    if not isinstance(status, str) or status not in {'new', 'read', 'archived'}:
        return _error('validation_error', 'Message status must be new, read, or archived.', 422)
    client, error = _configured_client()
    if error:
        return error
    try:
        result = client.table('contact_messages').update({'status': status}).eq('id', message_id).execute().data or []
        if not result:
            return _error('not_found', 'The message was not found.', 404)
        return jsonify(data=result[0])
    except Exception as error:
        log_failure(logger, 'Could not update contact message status', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('save_failed', 'The message status could not be updated.', 503)


@admin.put('/admin/content/profile')
@_admin_required
def update_profile():
    body, validation_error = _clean_payload('profile', request.get_json(silent=True))
    if validation_error:
        return _error('validation_error', validation_error, 422)
    client, error = _configured_client()
    if error:
        return error
    try:
        current = client.table('profile').select('id').limit(1).execute().data or []
        payload = {
            **body,
            'id': current[0]['id'] if current else str(uuid4()),
            'updated_at': datetime.now(timezone.utc).isoformat(),
        }
        result = client.table('profile').upsert(payload).execute().data or []
        saved_profile = result[0] if result else payload
        return jsonify(data=_sanitize_image_fields('profile', saved_profile))
    except Exception as error:
        log_failure(logger, 'Could not update profile', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('save_failed', 'Profile changes could not be saved.', 503)


@admin.post('/admin/content/<resource>')
@_admin_required
def create_record(resource):
    if resource not in RESOURCE_FIELDS:
        return _error('not_found', 'This content collection does not exist.', 404)
    body, validation_error = _clean_payload(resource, request.get_json(silent=True))
    if validation_error:
        return _error('validation_error', validation_error, 422)
    client, error = _configured_client()
    if error:
        return error
    try:
        result = client.table(resource).insert(body).execute().data or []
        saved_record = result[0] if result else body
        return jsonify(data=_sanitize_image_fields(resource, saved_record)), 201
    except Exception as error:
        log_failure(logger, f'Could not create {resource} record', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('save_failed', 'The content could not be saved. Check for duplicate values and try again.', 409)


@admin.patch('/admin/content/<resource>/<record_id>')
@_admin_required
def update_record(resource, record_id):
    if resource not in RESOURCE_FIELDS:
        return _error('not_found', 'This content collection does not exist.', 404)
    body, validation_error = _clean_payload(resource, request.get_json(silent=True), partial=True)
    if validation_error:
        return _error('validation_error', validation_error, 422)
    if not body:
        return _error('validation_error', 'Provide at least one field to update.', 422)
    client, error = _configured_client()
    if error:
        return error
    try:
        result = client.table(resource).update(body).eq('id', record_id).execute().data or []
        if not result:
            return _error('not_found', 'The content record was not found.', 404)
        return jsonify(data=_sanitize_image_fields(resource, result[0]))
    except Exception as error:
        log_failure(logger, f'Could not update {resource} record', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('save_failed', 'The content could not be saved. Check for duplicate values and try again.', 409)


@admin.delete('/admin/content/<resource>/<record_id>')
@_admin_required
def delete_record(resource, record_id):
    if resource not in RESOURCE_FIELDS:
        return _error('not_found', 'This content collection does not exist.', 404)
    client, error = _configured_client()
    if error:
        return error
    try:
        result = client.table(resource).delete().eq('id', record_id).execute().data or []
        if not result:
            return _error('not_found', 'The content record was not found.', 404)
        return jsonify(data={'deleted': True})
    except Exception as error:
        log_failure(logger, f'Could not delete {resource} record', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('delete_failed', 'The content could not be deleted.', 503)


@admin.put('/admin/sections')
@_admin_required
def update_sections():
    sections, validation_error = _section_payload(request.get_json(silent=True))
    if validation_error:
        return _error('validation_error', validation_error, 422)
    client, error = _configured_client()
    if error:
        return error
    try:
        result = client.table('site_sections').upsert(sections, on_conflict='key').execute().data or []
        return jsonify(data=result or sections)
    except Exception as error:
        log_failure(logger, 'Could not update site sections', error)
        if _schema_is_out_of_date(error):
            return _schema_out_of_date_error()
        return _error('save_failed', 'Section settings could not be saved.', 503)
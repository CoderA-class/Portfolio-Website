import hashlib
import hmac
import io
import logging
import mimetypes
import re
import smtplib
from email.message import EmailMessage

from flask import Blueprint, current_app, jsonify, request, send_file
from flask_limiter.util import get_remote_address
from pydantic import BaseModel, EmailStr, ValidationError, field_validator

from ..extensions import limiter
from ..services.project_images import project_image_url
from ..services.safe_logging import log_failure
from ..services.supabase_client import get_supabase

api = Blueprint('api', __name__)
logger = logging.getLogger(__name__)


class ContactPayload(BaseModel):
    name: str
    email: EmailStr
    message: str
    website: str = ''

    @field_validator('name')
    @classmethod
    def validate_name(cls, value):
        value = re.sub(r'<[^>]*>', '', value).strip()
        if not 2 <= len(value) <= 100:
            raise ValueError('Name must be between 2 and 100 characters.')
        return value

    @field_validator('message')
    @classmethod
    def validate_message(cls, value):
        value = re.sub(r'<[^>]*>', '', value).strip()
        if not 10 <= len(value) <= 5000:
            raise ValueError('Message must be between 10 and 5000 characters.')
        return value


def _json_error(code, message, status):
    return jsonify(error={'code': code, 'message': message}), status


def _records(table, order=None):
    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'Content service is not configured.', 503)
    try:
        query = client.table(table).select('*')
        if order:
            query = query.order(order[0], desc=order[1])
        records = query.execute().data or []
        if table == 'projects':
            records = [
                {**record, 'image_path': project_image_url(record.get('image_path'))}
                for record in records
            ]
        return jsonify(data=records)
    except Exception as error:
        log_failure(logger, f'Could not fetch table {table}', error)
        return _json_error('content_unavailable', 'Content is temporarily unavailable.', 503)


@api.get('/health')
def health():
    return jsonify(data={'status': 'ok'})


@api.get('/profile')
def profile():
    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'Content service is not configured.', 503)
    try:
        result = client.table('profile').select('*').limit(1).execute().data or []
        if result:
            result[0]['hero_image_path'] = project_image_url(result[0].get('hero_image_path'))
        return jsonify(data=result[0] if result else {})
    except Exception as error:
        log_failure(logger, 'Could not fetch profile', error)
        return _json_error('content_unavailable', 'Content is temporarily unavailable.', 503)


@api.get('/projects')
def projects():
    return _records('projects', ('sort_order', False))


@api.get('/projects/<slug>')
def project(slug):
    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'Content service is not configured.', 503)
    try:
        result = client.table('projects').select('*').eq('slug', slug).limit(1).execute().data or []
        if not result:
            return _json_error('not_found', 'Project not found.', 404)
        result[0]['image_path'] = project_image_url(result[0].get('image_path'))
        return jsonify(data=result[0])
    except Exception as error:
        log_failure(logger, f'Could not fetch project {slug}', error)
        return _json_error('content_unavailable', 'Content is temporarily unavailable.', 503)


@api.get('/project-images/<path:image_path>')
def project_image(image_path):
    if any(part in {'', '.', '..'} for part in image_path.split('/')):
        return _json_error('not_found', 'Project image not found.', 404)
    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'Content service is not configured.', 503)
    try:
        image_data = client.storage.from_('project-images').download(image_path)
        content_type = mimetypes.guess_type(image_path)[0] or 'application/octet-stream'
        return send_file(io.BytesIO(image_data), mimetype=content_type, max_age=3600)
    except Exception as error:
        log_failure(logger, 'Could not serve project image', error)
        return _json_error('not_found', 'Project image not found.', 404)


@api.get('/experience')
def experience():
    return _records('experience', ('sort_order', False))


@api.get('/education')
def education():
    return _records('education', ('sort_order', False))


@api.get('/skills')
def skills():
    return _records('skills', ('sort_order', False))


@api.get('/sections')
def sections():
    return _records('site_sections', ('sort_order', False))


@api.get('/cv')
def cv():
    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'CV storage is not configured.', 503)
    try:
        bucket = current_app.config['CV_STORAGE_BUCKET']
        path = current_app.config['CV_STORAGE_PATH']
        result = client.storage.from_(bucket).create_signed_url(
            path, current_app.config['CV_URL_TTL_SECONDS']
        )
        signed_url = result.get('signedURL') or result.get('signedUrl')
        if not signed_url:
            return _json_error('cv_unavailable', 'CV is not available yet.', 404)
        return jsonify(data={'url': signed_url, 'expires_in': current_app.config['CV_URL_TTL_SECONDS']})
    except Exception as error:
        log_failure(logger, 'Could not create CV signed URL', error)
        return _json_error('cv_unavailable', 'CV is not available yet.', 404)


def _send_notification(payload):
    config = current_app.config
    required = ('SMTP_HOST', 'CONTACT_NOTIFY_EMAIL', 'CONTACT_FROM_EMAIL')
    if not all(config.get(key) for key in required):
        return
    message = EmailMessage()
    message['Subject'] = 'New portfolio contact message'
    message['From'] = config['CONTACT_FROM_EMAIL']
    message['To'] = config['CONTACT_NOTIFY_EMAIL']
    message.set_content(f"Name: {payload.name}\nEmail: {payload.email}\n\n{payload.message}")
    with smtplib.SMTP(config['SMTP_HOST'], config['SMTP_PORT'], timeout=10) as smtp:
        smtp.starttls()
        if config.get('SMTP_USERNAME'):
            smtp.login(config['SMTP_USERNAME'], config.get('SMTP_PASSWORD', ''))
        smtp.send_message(message)


@api.post('/contact')
@limiter.limit('5 per hour')
def contact():
    body = request.get_json(silent=True) or {}
    if not isinstance(body, dict):
        return _json_error('invalid_request', 'A JSON object is required.', 400)
    try:
        payload = ContactPayload.model_validate(body)
    except ValidationError as error:
        fields = {item['loc'][0]: item['msg'] for item in error.errors() if item.get('loc')}
        return jsonify(error={'code': 'validation_error', 'message': 'Please check the form fields.', 'fields': fields}), 422

    # Honeypot submissions succeed silently so automated senders do not learn the field exists.
    if payload.website.strip():
        return jsonify(data={'accepted': True}), 202

    client = get_supabase()
    if client is None:
        return _json_error('service_unavailable', 'Contact service is not configured.', 503)
    ip_hash = hmac.new(
        current_app.config['IP_HASH_SECRET'].encode('utf-8'),
        get_remote_address().encode('utf-8'),
        hashlib.sha256,
    ).hexdigest()
    try:
        client.table('contact_messages').insert({
            'name': payload.name,
            'email': str(payload.email),
            'message': payload.message,
            'ip_hash': ip_hash,
            'status': 'new',
        }).execute()
    except Exception as error:
        log_failure(logger, 'Could not store contact message', error)
        return _json_error('contact_unavailable', 'Your message could not be sent. Please try again later.', 503)

    try:
        _send_notification(payload)
    except Exception as error:
        log_failure(logger, 'Contact message stored, but email notification failed', error)
    return jsonify(data={'accepted': True}), 201
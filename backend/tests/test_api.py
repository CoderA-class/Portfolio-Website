import io
import logging
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from backend.app import create_app
from backend.app.routes.admin import _clean_payload
from backend.app.services.safe_logging import SensitiveLogFilter


class TestPortfolioApi(unittest.TestCase):
    def setUp(self):
        self.frontend_dir = tempfile.TemporaryDirectory()
        (Path(self.frontend_dir.name) / 'index.html').write_text('<!doctype html><title>Portfolio</title>')

        class TestConfig:
            TESTING = True
            SECRET_KEY = 'test-secret'
            ADMIN_PASSWORD = 'test-admin-password'
            SESSION_COOKIE_SAMESITE = 'Lax'
            SESSION_COOKIE_SECURE = False
            FRONTEND_ORIGINS = ['http://localhost:5173']
            RATELIMIT_STORAGE_URI = 'memory://'
            SUPABASE_URL = 'https://project.supabase.co'
            SUPABASE_SERVICE_ROLE_KEY = 'test-only-service-role-key'
            IP_HASH_SECRET = 'test-hash-secret'
            CV_STORAGE_BUCKET = 'documents'
            CV_STORAGE_PATH = 'cv.pdf'
            CV_URL_TTL_SECONDS = 300
            FRONTEND_DIST = self.frontend_dir.name

        self.client = create_app(TestConfig).test_client()

    def tearDown(self):
        self.frontend_dir.cleanup()

    def test_profile_accepts_optional_public_email_and_rejects_invalid_address(self):
        profile = {
            'name': 'Adriaan van der Westhuizen',
            'role_line': 'Software Developer',
            'location': 'Cape Town, South Africa',
            'linkedin_url': 'https://linkedin.com/in/example',
            'github_url': 'https://github.com/example',
            'about': 'Application developer profile.',
        }
        clean, error = _clean_payload('profile', {**profile, 'email': 'adriaan@example.com'})
        self.assertIsNone(error)
        self.assertEqual(clean['email'], 'adriaan@example.com')

        clean, error = _clean_payload('profile', {**profile, 'email': 'not-an-email'})
        self.assertIsNone(clean)
        self.assertIn('valid public email', error)

        clean, error = _clean_payload('profile', {
            **profile,
            'hero_kicker': 'Application Development Graduate',
            'hero_image_path': 'https://images.example.com/portrait.png',
            'contact_intro': 'A custom contact introduction.',
            'footer_text': 'A custom footer.',
        })
        self.assertIsNone(error)
        self.assertEqual(clean['contact_intro'], 'A custom contact introduction.')

        clean, error = _clean_payload('profile', {**profile, 'hero_image_path': 'javascript:alert(1)'})
        self.assertIsNone(clean)
        self.assertIn('hero image', error)

    def test_log_filter_redacts_supabase_url_and_key_from_message_and_traceback(self):
        database_url = 'https://project.supabase.co'
        service_key = 'test-only-service-role-key'
        log_filter = SensitiveLogFilter([database_url, 'project.supabase.co', service_key])
        try:
            raise RuntimeError(f'connection failed for {database_url} with {service_key}')
        except RuntimeError:
            error_details = sys.exc_info()
        record = logging.LogRecord(
            'test', logging.ERROR, __file__, 1, f'Could not connect to {database_url}', (), error_details
        )

        self.assertTrue(log_filter.filter(record))
        formatted_log = f'{record.getMessage()} {record.exc_text}'
        self.assertNotIn(database_url, formatted_log)
        self.assertNotIn('project.supabase.co', formatted_log)
        self.assertNotIn(service_key, formatted_log)

    @patch('backend.app.routes.api.get_supabase')
    def test_profile_rewrites_supabase_image_url_to_same_origin_proxy(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.select.return_value.limit.return_value.execute.return_value.data = [{
            'name': 'Adriaan',
            'hero_image_path': 'https://project.supabase.co/storage/v1/object/public/project-images/portraits/hero.png',
        }]
        get_supabase.return_value = supabase

        response = self.client.get('/api/v1/profile')
        body = response.get_json()['data']

        self.assertEqual(response.status_code, 200)
        self.assertEqual(body['hero_image_path'], '/api/v1/project-images/portraits/hero.png')
        self.assertNotIn('project.supabase.co', response.get_data(as_text=True))

    @patch('backend.app.routes.api.get_supabase')
    def test_supabase_failures_are_logged_without_exception_details(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.select.return_value.limit.return_value.execute.side_effect = RuntimeError(
            'request failed for https://project.supabase.co using test-only-service-role-key'
        )
        get_supabase.return_value = supabase

        with self.assertLogs('backend.app.routes.api', level='ERROR') as captured:
            response = self.client.get('/api/v1/profile')

        self.assertEqual(response.status_code, 503)
        log_output = '\n'.join(captured.output)
        self.assertNotIn('project.supabase.co', log_output)
        self.assertNotIn('test-only-service-role-key', log_output)

    @patch('backend.app.routes.api.get_supabase')
    def test_project_image_proxy_serves_storage_content(self, get_supabase):
        supabase = MagicMock()
        supabase.storage.from_.return_value.download.return_value = b'\x89PNG\r\n\x1a\nimage-data'
        get_supabase.return_value = supabase

        response = self.client.get('/api/v1/project-images/projects/example.png')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.mimetype, 'image/png')
        self.assertEqual(response.data, b'\x89PNG\r\n\x1a\nimage-data')
        supabase.storage.from_.return_value.download.assert_called_once_with('projects/example.png')

    def test_skill_subgroup_accepts_supported_values_and_rejects_unknown_ones(self):
        clean, error = _clean_payload('skills', {
            'category': 'technical', 'subgroup': 'frameworks', 'name': 'React',
            'icon_path': '/technology-icons/react.svg',
        })
        self.assertIsNone(error)
        self.assertEqual(clean['subgroup'], 'frameworks')
        self.assertEqual(clean['icon_path'], '/technology-icons/react.svg')

        clean, error = _clean_payload('skills', {
            'category': 'Technical', 'subgroup': 'Frameworks', 'name': 'React',
        })
        self.assertIsNone(error)
        self.assertEqual(clean['category'], 'technical')
        self.assertEqual(clean['subgroup'], 'frameworks')

        clean, error = _clean_payload('skills', {
            'category': '', 'subgroup': 'frameworks', 'name': 'React',
        })
        self.assertIsNone(clean)
        self.assertEqual(error, 'Category is required.')

        clean, error = _clean_payload('skills', {
            'category': 'technical', 'subgroup': 'frameworks', 'name': 'React',
            'icon_path': 'javascript:alert(1)',
        })
        self.assertIsNone(clean)
        self.assertIn('SVG', error)

        clean, error = _clean_payload('skills', {
            'category': 'technical', 'name': 'React',
        })
        self.assertIsNone(clean)
        self.assertIn('tech stack group', error)

        clean, error = _clean_payload('skills', {
            'category': 'technical', 'subgroup': 'unlisted', 'name': 'React',
        })
        self.assertIsNone(clean)
        self.assertIn('tech stack group', error)

        clean, error = _clean_payload('skills', {
            'category': 'professional', 'subgroup': '', 'name': 'Collaboration',
        })
        self.assertIsNone(error)
        self.assertIsNone(clean['subgroup'])

    def test_experience_icon_path_is_optional_and_validated(self):
        clean, error = _clean_payload('experience', {
            'title': 'Software Developer',
            'organization': 'Example Company',
            'period': '2026',
            'icon_path': '/company-mark.svg',
        })

        self.assertIsNone(error)
        self.assertEqual(clean['icon_path'], '/company-mark.svg')

        clean, error = _clean_payload('experience', {
            'title': 'Software Developer',
            'organization': 'Example Company',
            'period': '2026',
            'icon_path': 'javascript:alert(1)',
        })

        self.assertIsNone(clean)
        self.assertIn('SVG', error)

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_save_an_experience_company_icon(self, get_supabase):
        experience = {
            'id': 'experience-id',
            'title': 'Software Developer',
            'organization': 'Example Company',
            'icon_path': '/company-mark.svg',
            'period': '2026',
        }
        supabase = MagicMock()
        supabase.table.return_value.insert.return_value.execute.return_value.data = [experience]
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/content/experience',
            json={
                'title': 'Software Developer',
                'organization': 'Example Company',
                'icon_path': '/company-mark.svg',
                'period': '2026',
            },
            headers={'X-CSRF-Token': csrf_token},
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()['data']['icon_path'], '/company-mark.svg')
        supabase.table.return_value.insert.assert_called_once_with({
            'title': 'Software Developer',
            'organization': 'Example Company',
            'icon_path': '/company-mark.svg',
            'period': '2026',
        })

    def test_project_type_defaults_when_project_group_field_is_not_submitted(self):
        clean, error = _clean_payload('projects', {
            'slug': 'new-project',
            'title': 'New project',
            'summary': 'A project summary.',
        })

        self.assertIsNone(error)
        self.assertEqual(clean['type'], 'group_project')

    def test_missing_required_fields_are_named_for_each_admin_collection(self):
        cases = {
            'profile': ({
                'name': 'Adriaan', 'role_line': 'Developer', 'location': 'Cape Town',
                'linkedin_url': 'https://linkedin.com/in/example',
                'github_url': 'https://github.com/example', 'about': 'About me.',
            }, 'about', 'About'),
            'skills': ({'category': 'professional', 'name': 'Collaboration'}, 'name', 'Skill'),
            'experience': ({'title': 'Developer', 'organization': 'Company', 'period': '2026'}, 'period', 'Period'),
            'education': ({'qualification': 'Diploma', 'institution': 'CPUT', 'period': '2024–2026'}, 'institution', 'Institution'),
            'projects': ({'slug': 'hvr-maintenance', 'title': 'HVR Maintenance', 'summary': 'A project.'}, 'summary', 'Summary'),
        }

        for resource, (payload, missing_key, label) in cases.items():
            with self.subTest(resource=resource):
                incomplete = {key: value for key, value in payload.items() if key != missing_key}
                clean, error = _clean_payload(resource, incomplete)
                self.assertIsNone(clean)
                self.assertEqual(error, f'Missing required fields: {label}.')

    def test_project_slug_errors_explain_expected_format_and_live_url_field(self):
        clean, error = _clean_payload('projects', {
            'slug': 'https://hvr-maintenance.vercel.app/login?next=/dashboard',
            'title': 'HVR Maintenance',
            'summary': 'A project summary.',
        })

        self.assertIsNone(clean)
        self.assertIn('URL slug', error)
        self.assertIn('hvr-maintenance', error)
        self.assertIn('Live URL', error)

        clean, error = _clean_payload('projects', {
            'slug': ' ',
            'title': 'HVR Maintenance',
            'summary': 'A project summary.',
        })

        self.assertIsNone(clean)
        self.assertEqual(error, 'URL slug is required.')

    def test_frontend_and_private_editor_route_share_the_flask_origin(self):
        for path in ('/', '/avdw-control-7f3c9a2d', '/avdw-control-7f3c9a2d/'):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertIn('Portfolio', response.get_data(as_text=True))
                response.close()

        for path in ('/admin', '/admin/'):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 404)
                self.assertEqual(response.get_json()['error']['code'], 'not_found')

    def test_health_is_available_without_supabase(self):
        response = self.client.get('/api/v1/health')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['status'], 'ok')

    def test_unknown_api_route_uses_json_error(self):
        response = self.client.get('/api/v1/not-a-route')
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.get_json()['error']['code'], 'not_found')

    def test_admin_content_requires_authentication_and_csrf(self):
        response = self.client.get('/api/v1/admin/content')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()['error']['code'], 'authentication_required')

        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        self.assertEqual(login.status_code, 200)
        csrf_token = login.get_json()['data']['csrf_token']
        self.assertTrue(csrf_token)

        response = self.client.put('/api/v1/admin/sections', json=[])
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.get_json()['error']['code'], 'csrf_failed')

        response = self.client.put(
            '/api/v1/admin/sections', json=[], headers={'X-CSRF-Token': csrf_token}
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_content_includes_private_contact_messages(self, get_supabase):
        message = {
            'id': 'message-id',
            'name': 'Portfolio visitor',
            'email': 'visitor@example.com',
            'message': 'I would like to discuss a project opportunity.',
            'created_at': '2026-12-13T12:00:00+00:00',
            'status': 'new',
        }
        table_data = {
            'profile': [], 'skills': [], 'experience': [], 'education': [],
            'projects': [], 'site_sections': [], 'contact_messages': [message],
        }

        def table_for(name):
            table = MagicMock()
            table.select.return_value = table
            table.limit.return_value = table
            table.order.return_value = table
            table.execute.return_value.data = table_data[name]
            return table

        supabase = MagicMock()
        supabase.table.side_effect = table_for
        get_supabase.return_value = supabase
        self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})

        response = self.client.get('/api/v1/admin/content')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['messages'], [message])
        supabase.table.assert_any_call('contact_messages')

    def test_admin_login_rejects_wrong_password(self):
        response = self.client.post('/api/v1/admin/login', json={'password': 'incorrect'})
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.get_json()['error']['code'], 'invalid_credentials')

    def test_admin_accepts_same_origin_even_if_not_in_frontend_allowlist(self):
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']
        response = self.client.post(
            '/api/v1/admin/logout',
            json={},
            headers={'Origin': 'http://localhost', 'X-CSRF-Token': csrf_token},
        )
        self.assertEqual(response.status_code, 200)

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_create_content_with_authenticated_session(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.insert.return_value.execute.return_value.data = [{
            'id': 'skill-id', 'category': 'technical', 'subgroup': 'backend', 'name': 'Python',
            'icon_path': '/technology-icons/python-svgrepo-com.svg', 'sort_order': 1,
        }]
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/content/skills',
            json={
                'category': 'technical', 'subgroup': 'backend', 'name': 'Python',
                'icon_path': '/technology-icons/python-svgrepo-com.svg', 'sort_order': 1,
            },
            headers={'X-CSRF-Token': csrf_token},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()['data']['id'], 'skill-id')
        supabase.table.return_value.insert.assert_called_once_with({
            'category': 'technical', 'subgroup': 'backend', 'name': 'Python',
            'icon_path': '/technology-icons/python-svgrepo-com.svg', 'sort_order': 1,
        })

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_edit_a_record_and_save_its_order(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.update.return_value.eq.return_value.execute.return_value.data = [
            {'id': 'skill-id', 'category': 'technical', 'name': 'React', 'sort_order': 2},
        ]
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.patch(
            '/api/v1/admin/content/skills/skill-id',
            json={'name': 'React', 'sort_order': 2},
            headers={'X-CSRF-Token': csrf_token},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['name'], 'React')
        supabase.table.return_value.update.assert_called_once_with({'name': 'React', 'sort_order': 2})

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_upload_a_valid_project_image(self, get_supabase):
        supabase = MagicMock()
        bucket = supabase.storage.from_.return_value
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/project-images',
            data={'image': (io.BytesIO(b'\x89PNG\r\n\x1a\nimage-data'), 'project.png', 'image/png')},
            headers={'X-CSRF-Token': csrf_token},
            content_type='multipart/form-data',
        )

        self.assertEqual(response.status_code, 201)
        image_path = response.get_json()['data']['image_path']
        storage_path = response.get_json()['data']['storage_path']
        self.assertEqual(image_path, f'/api/v1/project-images/{storage_path}')
        self.assertTrue(storage_path.startswith('projects/'))
        self.assertNotIn('supabase.co', image_path)
        bucket.upload.assert_called_once()
        self.assertEqual(bucket.upload.call_args.args[1], b'\x89PNG\r\n\x1a\nimage-data')

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_rejects_non_image_uploads(self, get_supabase):
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/project-images',
            data={'image': (io.BytesIO(b'<svg></svg>'), 'project.svg', 'image/svg+xml')},
            headers={'X-CSRF-Token': csrf_token},
            content_type='multipart/form-data',
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')
        get_supabase.assert_not_called()

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_update_contact_message_status(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.update.return_value.eq.return_value.execute.return_value.data = [
            {'id': 'message-id', 'status': 'read'},
        ]
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.patch(
            '/api/v1/admin/messages/message-id',
            json={'status': 'read'},
            headers={'X-CSRF-Token': csrf_token},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['status'], 'read')
        supabase.table.assert_called_once_with('contact_messages')
        supabase.table.return_value.update.assert_called_once_with({'status': 'read'})

    def test_admin_rejects_invalid_contact_message_status(self):
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.patch(
            '/api/v1/admin/messages/message-id',
            json={'status': 'exposed'},
            headers={'X-CSRF-Token': csrf_token},
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_save_profile_fields(self, get_supabase):
        supabase = MagicMock()
        table = supabase.table.return_value
        table.select.return_value.limit.return_value.execute.return_value.data = [{'id': 'profile-id'}]
        table.upsert.return_value.execute.return_value.data = [{'id': 'profile-id', 'name': 'Adriaan van der Westhuizen'}]
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']
        profile = {
            'name': 'Adriaan van der Westhuizen',
            'role_line': 'Software Developer',
            'location': 'Cape Town, South Africa',
            'email': 'adriaan@example.com',
            'linkedin_url': 'https://linkedin.com/in/example',
            'github_url': 'https://github.com/example',
            'about': 'Application developer profile.',
            'hero_kicker': 'Developer',
            'hero_image_path': '/hero-banner.svg',
            'contact_intro': 'Reach out about a project.',
            'footer_text': 'Built in Cape Town.',
        }

        response = self.client.put(
            '/api/v1/admin/content/profile', json=profile, headers={'X-CSRF-Token': csrf_token}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['name'], profile['name'])
        table.upsert.assert_called_once()
        self.assertEqual(table.upsert.call_args.args[0]['email'], 'adriaan@example.com')
        self.assertEqual(table.upsert.call_args.args[0]['contact_intro'], 'Reach out about a project.')

    @patch('backend.app.routes.admin.get_supabase')
    def test_profile_save_explains_when_supabase_schema_is_out_of_date(self, get_supabase):
        supabase = MagicMock()
        table = supabase.table.return_value
        table.select.return_value.limit.return_value.execute.return_value.data = [{'id': 'profile-id'}]
        table.upsert.return_value.execute.side_effect = Exception(
            "PGRST204: Could not find the 'hero_kicker' column of 'profile' in the schema cache"
        )
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']
        profile = {
            'name': 'Adriaan van der Westhuizen',
            'role_line': 'Software Developer',
            'location': 'Cape Town, South Africa',
            'linkedin_url': 'https://linkedin.com/in/example',
            'github_url': 'https://github.com/example',
            'about': 'Application developer profile.',
            'hero_kicker': 'Developer',
        }

        response = self.client.put(
            '/api/v1/admin/content/profile', json=profile, headers={'X-CSRF-Token': csrf_token}
        )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.get_json()['error']['code'], 'schema_out_of_date')
        self.assertIn('supabase/schema.sql', response.get_json()['error']['message'])

    @patch('backend.app.routes.admin.get_supabase')
    def test_skill_save_explains_when_supabase_schema_is_out_of_date(self, get_supabase):
        supabase = MagicMock()
        supabase.table.return_value.insert.return_value.execute.side_effect = Exception(
            "PGRST204: Could not find the 'icon_path' column of 'skills' in the schema cache"
        )
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/content/skills',
            json={'category': 'technical', 'subgroup': 'frameworks', 'name': 'React', 'icon_path': ''},
            headers={'X-CSRF-Token': csrf_token},
        )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.get_json()['error']['code'], 'schema_out_of_date')
        self.assertIn('supabase/schema.sql', response.get_json()['error']['message'])

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_can_upload_pdf_to_configured_private_cv_path(self, get_supabase):
        supabase = MagicMock()
        get_supabase.return_value = supabase
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/cv',
            data={'cv': (io.BytesIO(b'%PDF-1.7\nportfolio cv'), 'resume.pdf')},
            headers={'X-CSRF-Token': csrf_token},
            content_type='multipart/form-data',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()['data'], {'uploaded': True})
        supabase.storage.from_.assert_called_once_with('documents')
        supabase.storage.from_.return_value.upload.assert_called_once_with(
            'cv.pdf', b'%PDF-1.7\nportfolio cv', {
                'content-type': 'application/pdf',
                'cache-control': '3600',
                'upsert': 'true',
            },
        )

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_rejects_non_pdf_upload_before_storage_access(self, get_supabase):
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']

        response = self.client.post(
            '/api/v1/admin/cv',
            data={'cv': (io.BytesIO(b'not a pdf'), 'resume.pdf')},
            headers={'X-CSRF-Token': csrf_token},
            content_type='multipart/form-data',
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')
        get_supabase.assert_not_called()

    @patch('backend.app.routes.admin.get_supabase')
    def test_admin_rejects_unsafe_project_links(self, get_supabase):
        login = self.client.post('/api/v1/admin/login', json={'password': 'test-admin-password'})
        csrf_token = login.get_json()['data']['csrf_token']
        response = self.client.post(
            '/api/v1/admin/content/projects',
            json={
                'slug': 'unsafe-project',
                'title': 'Unsafe project',
                'type': 'group_project',
                'summary': 'A project summary with enough detail.',
                'github_url': 'javascript:alert(1)',
            },
            headers={'X-CSRF-Token': csrf_token},
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')
        get_supabase.assert_not_called()

    def test_contact_validation_returns_consistent_error(self):
        response = self.client.post('/api/v1/contact', json={
            'name': 'A', 'email': 'not-an-email', 'message': 'short',
        })
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.get_json()['error']['code'], 'validation_error')

    @patch('backend.app.routes.api.get_supabase')
    def test_honeypot_is_accepted_without_persisting(self, get_supabase):
        response = self.client.post('/api/v1/contact', json={
            'name': 'Example Visitor',
            'email': 'visitor@example.com',
            'message': 'I would like to discuss a project.',
            'website': 'automated submission',
        })
        self.assertEqual(response.status_code, 202)
        get_supabase.assert_not_called()

    @patch('backend.app.routes.api.get_supabase')
    def test_contact_message_is_saved_with_hashed_ip(self, get_supabase):
        supabase = MagicMock()
        get_supabase.return_value = supabase
        response = self.client.post('/api/v1/contact', json={
            'name': 'Example Visitor',
            'email': 'visitor@example.com',
            'message': 'I would like to discuss a project.',
        })
        self.assertEqual(response.status_code, 201)
        inserted = supabase.table.return_value.insert.call_args.args[0]
        self.assertEqual(inserted['name'], 'Example Visitor')
        self.assertEqual(len(inserted['ip_hash']), 64)
        self.assertNotIn('127.0.0.1', inserted['ip_hash'])

    @patch('backend.app.routes.api.get_supabase')
    def test_contact_rate_limit_is_five_per_hour_per_ip(self, get_supabase):
        get_supabase.return_value = MagicMock()
        payload = {
            'name': 'Example Visitor',
            'email': 'visitor@example.com',
            'message': 'I would like to discuss a project.',
        }
        responses = [self.client.post(
            '/api/v1/contact', json=payload, environ_overrides={'REMOTE_ADDR': '192.0.2.55'}
        ) for _ in range(6)]
        self.assertTrue(all(response.status_code == 201 for response in responses[:5]))
        self.assertEqual(responses[5].status_code, 429)


if __name__ == '__main__':
    unittest.main()
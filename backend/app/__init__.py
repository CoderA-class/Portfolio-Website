import logging
from urllib.parse import urlsplit

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from .config import Config
from .extensions import limiter
from .routes.admin import admin
from .routes.api import api
from .routes.web import web
from .services.safe_logging import SensitiveLogFilter, log_failure


def create_app(config_object=Config):
    app = Flask(__name__, static_folder=None)
    app.config.from_object(config_object)
    app.config['MAX_CONTENT_LENGTH'] = 6 * 1024 * 1024
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
    configured_url = str(app.config.get('SUPABASE_URL') or '')
    sensitive_values = [
        configured_url,
        configured_url.rstrip('/') if configured_url else '',
        urlsplit(configured_url).netloc if configured_url else '',
        app.config.get('SUPABASE_SERVICE_ROLE_KEY', ''),
        app.config.get('ADMIN_PASSWORD', ''),
        app.config.get('SECRET_KEY', ''),
    ]
    log_filter = SensitiveLogFilter(sensitive_values)
    for handler in logging.getLogger().handlers:
        for existing_filter in tuple(handler.filters):
            if isinstance(existing_filter, SensitiveLogFilter):
                handler.removeFilter(existing_filter)
        handler.addFilter(log_filter)
    if app.config.get('TRUST_PROXY'):
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    origins = app.config.get('FRONTEND_ORIGINS', [])
    if isinstance(origins, str):
        origins = [origin.strip() for origin in origins.split(',') if origin.strip()]
    CORS(
        app,
        resources={r'/api/*': {'origins': origins or []}},
        allow_headers=['Content-Type', 'X-CSRF-Token'],
        supports_credentials=True,
    )
    limiter.init_app(app)
    app.register_blueprint(api, url_prefix='/api/v1')
    app.register_blueprint(admin, url_prefix='/api/v1')
    app.register_blueprint(web)

    @app.errorhandler(413)
    def request_too_large(_error):
        return jsonify(error={'code': 'request_too_large', 'message': 'Request body is too large.'}), 413

    @app.errorhandler(404)
    def not_found(_error):
        return jsonify(error={'code': 'not_found', 'message': 'The requested API resource was not found.'}), 404

    @app.errorhandler(429)
    def rate_limited(_error):
        return jsonify(error={'code': 'rate_limited', 'message': 'Too many requests. Please try again later.'}), 429

    @app.errorhandler(500)
    def internal_error(error):
        log_failure(app.logger, 'Unhandled server error', error)
        return jsonify(error={'code': 'internal_error', 'message': 'Something went wrong.'}), 500

    return app
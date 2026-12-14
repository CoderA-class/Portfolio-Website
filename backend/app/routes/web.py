from pathlib import Path

from flask import Blueprint, current_app, jsonify, send_from_directory
from werkzeug.exceptions import NotFound

web = Blueprint('web', __name__)


@web.route('/', defaults={'requested_path': ''})
@web.route('/<path:requested_path>')
def frontend(requested_path):
    if requested_path == 'api' or requested_path.startswith('api/'):
        return jsonify(error={'code': 'not_found', 'message': 'The requested API resource was not found.'}), 404
    if requested_path in {'admin', 'admin/'}:
        return jsonify(error={'code': 'not_found', 'message': 'The requested page was not found.'}), 404

    frontend_dist = Path(current_app.config.get(
        'FRONTEND_DIST', Path(__file__).resolve().parents[3] / 'frontend' / 'dist'
    ))
    index_path = frontend_dist / 'index.html'
    if not index_path.is_file():
        return jsonify(error={
            'code': 'frontend_not_built',
            'message': 'The website files are missing. Build the frontend before starting the server.',
        }), 503

    if requested_path:
        try:
            return send_from_directory(frontend_dist, requested_path)
        except NotFound:
            if Path(requested_path).suffix:
                return jsonify(error={'code': 'not_found', 'message': 'The requested file was not found.'}), 404

    return send_from_directory(frontend_dist, 'index.html')
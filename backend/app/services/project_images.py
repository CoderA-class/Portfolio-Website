from urllib.parse import unquote, urlsplit

from flask import current_app, url_for


_STORAGE_PREFIX = '/storage/v1/object/public/project-images/'
_PROXY_PREFIX = '/api/v1/project-images/'


def project_image_url(image_path):
    if not isinstance(image_path, str) or not image_path.strip():
        return image_path

    image_path = image_path.strip()
    if image_path.startswith(_PROXY_PREFIX):
        return image_path

    if image_path.startswith(_STORAGE_PREFIX):
        object_path = unquote(image_path[len(_STORAGE_PREFIX):].split('?', 1)[0])
        return url_for('api.project_image', image_path=object_path)

    parsed = urlsplit(image_path)
    if parsed.scheme and parsed.netloc:
        configured_host = urlsplit(current_app.config.get('SUPABASE_URL', '')).netloc
        if parsed.netloc == configured_host and parsed.path.startswith(_STORAGE_PREFIX):
            object_path = unquote(parsed.path[len(_STORAGE_PREFIX):])
            return url_for('api.project_image', image_path=object_path)
        return image_path

    if image_path.startswith('/'):
        return image_path

    return url_for('api.project_image', image_path=image_path)
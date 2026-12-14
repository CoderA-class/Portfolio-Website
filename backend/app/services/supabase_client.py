from functools import lru_cache

from flask import current_app
from supabase import create_client


@lru_cache(maxsize=4)
def _client(url, service_role_key):
    return create_client(url, service_role_key)


def get_supabase():
    url = current_app.config.get('SUPABASE_URL')
    service_role_key = current_app.config.get('SUPABASE_SERVICE_ROLE_KEY')
    if not url or not service_role_key:
        return None
    return _client(url, service_role_key)
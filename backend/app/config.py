import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / '.env')


class Config:
    DEBUG = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    SECRET_KEY = os.getenv('FLASK_SECRET_KEY', 'local-development-only-change-me')
    ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', '')
    SUPABASE_URL = os.getenv('SUPABASE_URL', '')
    SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY', '')
    FRONTEND_ORIGINS = os.getenv('FRONTEND_ORIGINS', '')
    RATELIMIT_STORAGE_URI = os.getenv('RATELIMIT_STORAGE_URI', 'memory://')
    TRUST_PROXY = os.getenv('TRUST_PROXY', 'false').lower() == 'true'
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.getenv('ADMIN_COOKIE_SAMESITE', 'Lax')
    SESSION_COOKIE_SECURE = os.getenv('ADMIN_COOKIE_SECURE', 'false').lower() == 'true'
    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)
    CV_STORAGE_BUCKET = os.getenv('CV_STORAGE_BUCKET', 'documents')
    CV_STORAGE_PATH = os.getenv('CV_STORAGE_PATH', 'adriaan-van-der-westhuizen-cv.pdf')
    CV_URL_TTL_SECONDS = int(os.getenv('CV_URL_TTL_SECONDS', '300'))
    PROJECT_IMAGE_MAX_BYTES = 5 * 1024 * 1024
    IP_HASH_SECRET = os.getenv('IP_HASH_SECRET', SECRET_KEY)
    SMTP_HOST = os.getenv('SMTP_HOST', '')
    SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
    SMTP_USERNAME = os.getenv('SMTP_USERNAME', '')
    SMTP_PASSWORD = os.getenv('SMTP_PASSWORD', '')
    CONTACT_NOTIFY_EMAIL = os.getenv('CONTACT_NOTIFY_EMAIL', '')
    CONTACT_FROM_EMAIL = os.getenv('CONTACT_FROM_EMAIL', '')
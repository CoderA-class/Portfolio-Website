import logging
from urllib.parse import urlsplit


def log_failure(logger, message, error):
    logger.error('%s (exception type: %s)', message, type(error).__name__)


class SensitiveLogFilter(logging.Filter):
    def __init__(self, values):
        super().__init__()
        self.values = tuple(sorted({value for value in values if value}, key=len, reverse=True))

    def filter(self, record):
        record.msg = self._redact(record.getMessage())
        record.args = ()
        if record.exc_info:
            record.exc_text = self._redact(logging.Formatter().formatException(record.exc_info))
        if record.stack_info:
            record.stack_info = self._redact(record.stack_info)
        return True

    def _redact(self, value):
        for secret in self.values:
            value = value.replace(secret, '[REDACTED]')
        return value
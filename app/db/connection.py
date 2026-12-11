"""Opening database connections.

On Vercel each request may run on a fresh instance, so we open a short
connection per call. Use the *pooled* connection string from Neon/Supabase.
"""

from contextlib import contextmanager

from app.core.config import get_settings


@contextmanager
def connect():
    import psycopg
    from psycopg.rows import dict_row

    with psycopg.connect(get_settings().database_url, row_factory=dict_row, autocommit=True) as conn:
        yield conn


def vector(values: list[float]) -> str:
    """pgvector text format: '[0.1,0.2,...]'"""
    return "[" + ",".join(f"{v:.7f}" for v in values) + "]"


def jsonb(value):
    from psycopg.types.json import Jsonb

    return Jsonb(value)

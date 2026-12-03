from contextlib import contextmanager
import pymysql
from pymysql.cursors import DictCursor
from app.config import Config


def get_connection(use_db=True):
    """Create a new PyMySQL connection using environment configuration."""
    params = {
        "host": Config.DB_HOST,
        "port": Config.DB_PORT,
        "user": Config.DB_USER,
        "password": Config.DB_PASSWORD,
        "charset": "utf8mb4",
        "cursorclass": DictCursor,
        "autocommit": False,
    }
    if use_db:
        params["database"] = Config.DB_NAME
    return pymysql.connect(**params)


@contextmanager
def db_cursor(commit=False):
    """Context manager yielding a MySQL DictCursor with automatic commit/rollback."""
    conn = get_connection()
    cursor = conn.cursor()
    try:
        yield cursor, conn
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cursor.close()
        conn.close()


def query_one(sql, params=None):
    with db_cursor(commit=False) as (cursor, _):
        cursor.execute(sql, params or ())
        return cursor.fetchone()


def query_all(sql, params=None):
    with db_cursor(commit=False) as (cursor, _):
        cursor.execute(sql, params or ())
        return cursor.fetchall()


def execute(sql, params=None):
    with db_cursor(commit=True) as (cursor, _):
        cursor.execute(sql, params or ())
        return cursor.lastrowid

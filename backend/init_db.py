"""
Initialize the MySQL database schema and demo seed data from database/schema.sql and database/seed.sql.
Usage:
    python init_db.py
"""
import os
import argparse
import pymysql
from app.config import Config


def run_sql_file(cursor, filepath):
    with open(filepath, "r", encoding="utf-8") as f:
        sql_content = f.read()

    # Strip full-line SQL comments and split statements safely
    lines = []
    for line in sql_content.splitlines():
        stripped = line.strip()
        if stripped.startswith("--") or not stripped:
            continue
        lines.append(line)
    cleaned = "\n".join(lines)

    for statement in cleaned.split(";"):
        stmt = statement.strip()
        if stmt:
            cursor.execute(stmt)


def main():
    parser = argparse.ArgumentParser(description="Initialize the MySQL schema and optional demo data.")
    parser.add_argument(
        "--schema-only",
        action="store_true",
        help="Create the schema without loading the publicly known demo accounts and data.",
    )
    args = parser.parse_args()

    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    schema_path = os.path.join(root_dir, "database", "schema.sql")
    seed_path = os.path.join(root_dir, "database", "seed.sql")

    conn = pymysql.connect(
        host=Config.DB_HOST,
        port=Config.DB_PORT,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        charset="utf8mb4",
        autocommit=True,
    )
    try:
        with conn.cursor() as cursor:
            print(f"Applying schema from {schema_path}...")
            run_sql_file(cursor, schema_path)
            if not args.schema_only:
                print(f"Loading seed data from {seed_path}...")
                run_sql_file(cursor, seed_path)
        if args.schema_only:
            print("Database schema initialized without demo data.")
        else:
            print("Database initialized and seeded successfully!")
    finally:
        conn.close()


if __name__ == "__main__":
    main()

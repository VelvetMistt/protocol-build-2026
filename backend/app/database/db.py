import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

database_url = os.getenv("DATABASE_URL", "").strip()
if not database_url:
    database_path = os.getenv("SQLITE_PATH", "").strip()
    if database_path:
        Path(database_path).expanduser().resolve().parent.mkdir(parents=True, exist_ok=True)
        database_url = f"sqlite:///{database_path}"
    else:
        database_url = "sqlite:///./scamshield.db"

DATABASE_URL = database_url

if DATABASE_URL.startswith("sqlite:"):
    sqlite_prefix = "sqlite:///"
    if DATABASE_URL.startswith(sqlite_prefix):
        raw_path = DATABASE_URL[len(sqlite_prefix):]
        if raw_path and raw_path != ":memory:":
            if raw_path.startswith("/"):
                resolved_path = Path(raw_path)
            else:
                resolved_path = Path(raw_path).expanduser().resolve()
            resolved_path.parent.mkdir(parents=True, exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

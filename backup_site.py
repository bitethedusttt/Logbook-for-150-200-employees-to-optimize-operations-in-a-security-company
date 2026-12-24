#!/usr/bin/env python3
"""Щоденний ZIP-бекап усіх файлів сайту у папку backup/."""
import os
import zipfile
from datetime import datetime, timedelta
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
BACKUP_DIR = BASE_DIR / "backup"
KEEP_DAYS = int(os.environ.get("PCS_BACKUP_KEEP_DAYS", "30"))

EXCLUDE_DIRS = {"backup", "__pycache__", ".git", ".venv", "venv", "node_modules"}
EXCLUDE_SUFFIXES = {".tmp"}


def should_skip(rel_parts: tuple[str, ...], name: str) -> bool:
    if any(part in EXCLUDE_DIRS for part in rel_parts):
        return True
    if name.startswith(".") and name.endswith(".tmp"):
        return True
    if any(name.endswith(suf) for suf in EXCLUDE_SUFFIXES):
        return True
    return False


def create_backup() -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    archive_path = BACKUP_DIR / f"site_backup_{stamp}.zip"
    tmp_path = BACKUP_DIR / f".site_backup_{stamp}.zip.tmp"

    with zipfile.ZipFile(tmp_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, dirs, files in os.walk(BASE_DIR):
            root_path = Path(root)
            rel_root = root_path.relative_to(BASE_DIR)
            dirs[:] = [d for d in dirs if not should_skip(rel_root.parts + (d,), d)]

            for fname in files:
                rel_file = rel_root / fname if str(rel_root) != "." else Path(fname)
                if should_skip(rel_file.parts[:-1], fname):
                    continue
                full_path = root_path / fname
                zf.write(full_path, arcname=str(rel_file).replace("\\", "/"))

    os.replace(tmp_path, archive_path)
    return archive_path


def cleanup_old_backups() -> None:
    if KEEP_DAYS <= 0 or not BACKUP_DIR.exists():
        return
    cutoff = datetime.now() - timedelta(days=KEEP_DAYS)
    for item in BACKUP_DIR.glob("site_backup_*.zip"):
        try:
            if datetime.fromtimestamp(item.stat().st_mtime) < cutoff:
                item.unlink()
        except OSError:
            pass


def main() -> None:
    archive = create_backup()
    cleanup_old_backups()
    print(f"[BACKUP] Створено: {archive}")


if __name__ == "__main__":
    main()
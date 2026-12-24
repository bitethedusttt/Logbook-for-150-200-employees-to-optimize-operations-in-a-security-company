import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
STATE_FILE = BASE_DIR / "data" / "state.json"

if not STATE_FILE.exists():
    print("Файл data/state.json не знайдено.")
    raise SystemExit(0)

with STATE_FILE.open("r", encoding="utf-8") as f:
    state = json.load(f)

old_count = len(state.get("objectsCatalog") or [])
state["objectsCatalog"] = []
state["updatedAtMs"] = 0

tmp_file = STATE_FILE.with_suffix(".json.tmp")
with tmp_file.open("w", encoding="utf-8") as f:
    json.dump(state, f, ensure_ascii=False, indent=2)
tmp_file.replace(STATE_FILE)

print(f"Очищено objectsCatalog: було {old_count} записів, стало 0.")
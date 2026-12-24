#!/usr/bin/env python3
"""Сервер ГПЦС (Рівненська обл.) — підсилена версія."""
import hashlib
import hmac
import json
import os
import re
import secrets
import ssl
import threading
import time
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
BASE_EXPORT_DIR = BASE_DIR / "base"
STATE_FILE = DATA_DIR / "state.json"
USERS_FILE = DATA_DIR / "users.json"
SESSIONS_FILE = DATA_DIR / "sessions.json"
INITIAL_PW_FILE = DATA_DIR / "initial_passwords.txt"
AUDIT_LOG_FILE = DATA_DIR / "audit.log"

HOST = os.environ.get("PCS_HOST", "127.0.0.1")
PORT = int(os.environ.get("PCS_PORT", "8000"))
TLS_CERT = os.environ.get("PCS_CERT", "")
TLS_KEY = os.environ.get("PCS_KEY", "")
TRUST_PROXY = os.environ.get("PCS_TRUST_PROXY", "0").strip() in ("1", "true", "yes")
WRITE_INITIAL_PW = os.environ.get("PCS_WRITE_INITIAL_PW", "0").strip() in ("1", "true", "yes")
ALLOWED_HOSTS = {
    h.strip().lower()
    for h in os.environ.get("PCS_ALLOWED_HOSTS", "").split(",")
    if h.strip()
}

PBKDF2_ITER = 310_000
SESSION_TTL = 12 * 3600
REMEMBER_TTL = 30 * 24 * 3600
MAX_SESSIONS_PER_USER = 8
MAX_LOGIN_BODY = 4 * 1024
MAX_SMALL_BODY = 16 * 1024
MAX_STATE_BODY = 25 * 1024 * 1024
MAX_EXPORT_BODY = 15 * 1024 * 1024
FAIL_WINDOW = 600
FAIL_LIMIT = 8
MAX_FAIL_KEYS = 10_000
MAX_DELETED_TOMBSTONES = 5_000
MAX_HEAVY_CONCURRENCY = 4

STATIC_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "application/javascript; charset=utf-8"),
    "/autofill-bind.js": ("autofill-bind.js", "application/javascript; charset=utf-8"),
}

DEMO_PASSWORDS = {
    "admin": os.environ.get("DEMO_ADMIN_PW", "DemoAdmin123!"),
    "operator": os.environ.get("DEMO_OPER_PW", "DemoOper123!"),
    "chergovaUPO": os.environ.get("DEMO_DUTY_PW", "DemoDuty123!"),
}

BASE_ACCOUNTS = [
    ("admin", "admin", "Адміністратор"),
    ("operator", "operator", "Оператор ГПЦС"),
    ("chergovaUPO", "duty", "Черговий УПО"),
]
MANAGED_ROLES = ("electrician", "inspector")

ACCOUNT_KEYS = ("electricianAccounts", "inspectorAccounts")
LIST_KEYS = (
    "operators", "electricians", "inspectors", "objectsCatalog", "alarms", "calls",
    "akbCalls", "deleted", "outageReports3h", "alarmTypes", "triggerReasons",
)
OPERATOR_FIELDS = ("alarms", "calls", "akbCalls", "deleted", "alarmTypes", "triggerReasons", "theme")
DUTY_FIELDS = ("theme",)
THEMES = ("light-blue", "dark-blue")
CALL_STATUSES = ("Очікує", "В роботі", "Виконано")
AKB_STATUSES = ("В роботі", "Виконано")
EXPORT_FOLDER_RE = re.compile(r"^\d{2}\.\d{2}\.\d{4}$")

STATE_LOCK = threading.RLock()
USERS_LOCK = threading.RLock()
SESSIONS_LOCK = threading.Lock()
FAILS_LOCK = threading.Lock()
AUDIT_LOCK = threading.Lock()
HEAVY_POST_SEM = threading.BoundedSemaphore(MAX_HEAVY_CONCURRENCY)

USERS = {}
SESSIONS = {}
FAILS = {}


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


def ensure_dirs():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BASE_EXPORT_DIR.mkdir(parents=True, exist_ok=True)


def _atomic_write_json(path, obj, private=False):
    ensure_dirs()
    tmp = path.with_name(f".{path.name}.{os.getpid()}.{secrets.token_hex(4)}.tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    if private:
        try:
            os.chmod(tmp, 0o600)
        except OSError:
            pass
    os.replace(tmp, path)


def audit_log(event, actor="-", ip="-", detail=""):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} | {event} | actor={actor} | ip={ip} | {detail}\n"
    try:
        with AUDIT_LOCK:
            ensure_dirs()
            with AUDIT_LOG_FILE.open("a", encoding="utf-8") as f:
                f.write(line)
    except OSError:
        pass


def read_state_file():
    if not STATE_FILE.exists():
        return None
    try:
        with STATE_FILE.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def write_state_file(state_obj):
    if isinstance(state_obj, dict) and isinstance(state_obj.get("deleted"), list):
        if len(state_obj["deleted"]) > MAX_DELETED_TOMBSTONES:
            state_obj["deleted"] = state_obj["deleted"][-MAX_DELETED_TOMBSTONES:]
    _atomic_write_json(STATE_FILE, state_obj)


def norm_login(u):
    s = str(u or "").replace("’", "'").replace("ʼ", "'").replace("`", "'")
    return re.sub(r"\s+", " ", s).strip().casefold()


def hash_password(password, salt=None, iterations=PBKDF2_ITER):
    salt = salt or secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return {"salt": salt.hex(), "hash": dk.hex(), "iter": iterations}


def verify_password(rec, password):
    try:
        salt = bytes.fromhex(rec["salt"])
        expected = bytes.fromhex(rec["hash"])
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(rec.get("iter") or PBKDF2_ITER))
        return hmac.compare_digest(dk, expected)
    except Exception:
        return False


DUMMY_RECORD = {**hash_password("dummy-password-for-timing", iterations=100_000), "u": "", "role": "", "label": ""}


def random_password(length=16):
    alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%"
    return "".join(secrets.choice(alphabet) for _ in range(length))


def save_users():
    _atomic_write_json(USERS_FILE, {"users": list(USERS.values())}, private=True)


def make_user(u, password, role, label):
    return {"u": u, "role": role, "label": label, **hash_password(password)}


def log_initial_password(u, role, password, note=""):
    if WRITE_INITIAL_PW:
        ensure_dirs()
        with INITIAL_PW_FILE.open("a", encoding="utf-8") as f:
            f.write(f"{role}\t{u}\t{password}\t{note}\n")
        try:
            os.chmod(INITIAL_PW_FILE, 0o600)
        except OSError:
            pass
    print(f"[SECURITY] Створено пароль для '{u}' ({role}): {password}  {note}")


def init_users():
    with USERS_LOCK:
        if USERS_FILE.exists():
            try:
                with USERS_FILE.open("r", encoding="utf-8") as f:
                    data = json.load(f)
                for rec in data.get("users", []):
                    USERS[norm_login(rec["u"])] = rec
            except Exception as exc:
                raise SystemExit(f"Не вдалося прочитати {USERS_FILE}: {exc}")

        changed = False
        for u, role, label in BASE_ACCOUNTS:
            if norm_login(u) not in USERS:
                pw = DEMO_PASSWORDS.get(u) or random_password()
                USERS[norm_login(u)] = make_user(u, pw, role, label)
                log_initial_password(u, role, pw, "(змініть після першого входу)")
                changed = True

        with STATE_LOCK:
            st = read_state_file()
            if isinstance(st, dict) and any(k in st for k in ACCOUNT_KEYS):
                for key, role, name_key in (
                    ("electricianAccounts", "electrician", "electricianName"),
                    ("inspectorAccounts", "inspector", "inspectorName"),
                ):
                    for acc in st.get(key) or []:
                        if not isinstance(acc, dict):
                            continue
                        u = str(acc.get("u") or "").strip()
                        if not u or norm_login(u) in USERS:
                            continue
                        label = str(acc.get(name_key) or u).strip()
                        old_pw = str(acc.get("p") or "")
                        if len(old_pw) >= 8:
                            pw, note = old_pw, "(перенесено зі старого пароля)"
                        else:
                            pw = random_password()
                            note = "(старий пароль був занадто слабкий — видано новий)"
                            log_initial_password(u, role, pw, note)
                        USERS[norm_login(u)] = make_user(u, pw, role, label)
                        changed = True
                for k in ACCOUNT_KEYS:
                    st.pop(k, None)
                write_state_file(st)
        if changed or not USERS_FILE.exists():
            save_users()


def public_session(rec):
    role = rec["role"]
    return {
        "u": rec["u"],
        "role": role,
        "label": rec["label"],
        "electricianName": rec["label"] if role == "electrician" else "",
        "inspectorName": rec["label"] if role == "inspector" else "",
    }


def _sid(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _save_sessions_locked():
    try:
        _atomic_write_json(SESSIONS_FILE, SESSIONS, private=True)
    except OSError as exc:
        print(f"[WARN] sessions: {exc!r}")


def load_sessions():
    if not SESSIONS_FILE.exists():
        return
    try:
        with SESSIONS_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        now = time.time()
        with SESSIONS_LOCK:
            for h, s in data.items():
                if isinstance(s, dict) and s.get("exp", 0) > now and s.get("key") in USERS:
                    SESSIONS[h] = s
    except Exception:
        pass


def _enforce_session_cap_locked(key):
    owned = [(h, s) for h, s in SESSIONS.items() if s.get("key") == key]
    if len(owned) <= MAX_SESSIONS_PER_USER:
        return
    owned.sort(key=lambda item: item[1].get("exp", 0))
    for h, _ in owned[: len(owned) - MAX_SESSIONS_PER_USER]:
        SESSIONS.pop(h, None)


def create_session(key, remember):
    ttl = REMEMBER_TTL if remember else SESSION_TTL
    token = secrets.token_urlsafe(32)
    now = time.time()
    with SESSIONS_LOCK:
        for t in [t for t, s in SESSIONS.items() if s["exp"] < now]:
            SESSIONS.pop(t, None)
        SESSIONS[_sid(token)] = {"key": key, "exp": now + ttl, "ttl": ttl}
        _enforce_session_cap_locked(key)
        _save_sessions_locked()
    return token, ttl


def drop_session(token):
    with SESSIONS_LOCK:
        SESSIONS.pop(_sid(token), None)
        _save_sessions_locked()


def drop_sessions_of(key, except_token=None):
    keep = _sid(except_token) if except_token else None
    with SESSIONS_LOCK:
        for t in [t for t, s in SESSIONS.items() if s["key"] == key and t != keep]:
            SESSIONS.pop(t, None)
        _save_sessions_locked()


def _prune_fails_locked(now):
    stale = [k for k, lst in FAILS.items() if not lst or now - lst[-1] >= FAIL_WINDOW]
    for k in stale:
        FAILS.pop(k, None)
    if len(FAILS) > MAX_FAIL_KEYS:
        oldest = sorted(FAILS.items(), key=lambda item: item[1][-1] if item[1] else 0)
        for k, _ in oldest[: len(FAILS) - MAX_FAIL_KEYS]:
            FAILS.pop(k, None)


def check_rate(ip, user_key=""):
    now = time.time()
    keys = [f"ip:{ip}"] + ([f"u:{user_key}"] if user_key else [])
    with FAILS_LOCK:
        _prune_fails_locked(now)
        for k in keys:
            lst = [t for t in FAILS.get(k, []) if now - t < FAIL_WINDOW]
            FAILS[k] = lst
            if len(lst) >= FAIL_LIMIT:
                raise ApiError(429, "Забагато невдалих спроб входу. Спробуйте через кілька хвилин.")


def register_fail(ip, user_key=""):
    now = time.time()
    with FAILS_LOCK:
        _prune_fails_locked(now)
        FAILS.setdefault(f"ip:{ip}", []).append(now)
        if user_key:
            FAILS.setdefault(f"u:{user_key}", []).append(now)


def clear_fails(ip, user_key=""):
    with FAILS_LOCK:
        FAILS.pop(f"ip:{ip}", None)
        if user_key:
            FAILS.pop(f"u:{user_key}", None)


def merge_outage(first, second):
    def stamp(r):
        return (int(r.get("updatedAtMs") or 0), str(r.get("updatedAt") or ""))

    out = {}
    for lst in (first, second):
        for rec in lst if isinstance(lst, list) else []:
            if not isinstance(rec, dict) or not rec.get("date"):
                continue
            k = f"{rec.get('date')}|{rec.get('slot')}"
            cur = out.get(k)
            if cur is None or stamp(rec) >= stamp(cur):
                out[k] = rec
    return list(out.values())


def validate_state_shape(data):
    if not isinstance(data, dict):
        raise ApiError(400, "Невірний формат стану.")
    for k in LIST_KEYS:
        if k in data and not isinstance(data[k], list):
            raise ApiError(400, f"Поле {k} має бути списком.")
    for k in ("alarms", "calls", "akbCalls", "outageReports3h"):
        if any(not isinstance(x, dict) for x in data.get(k, [])):
            raise ApiError(400, f"Невірні записи у {k}.")
    if "theme" in data and data["theme"] not in THEMES:
        data["theme"] = THEMES[0]
    try:
        data["updatedAtMs"] = int(data.get("updatedAtMs") or 0)
    except (TypeError, ValueError):
        raise ApiError(400, "Невірне updatedAtMs.")


def _obj_keys(items):
    nums, names = set(), set()
    for c in items:
        if not isinstance(c, dict):
            continue
        n = str(c.get("objNum") or c.get("num") or "").strip().casefold()
        o = str(c.get("obj") or "").strip().casefold()
        if n:
            nums.add(n)
        if o:
            names.add(o)
    return nums, names


def state_for_client(st, rec=None):
    if not isinstance(st, dict):
        return st
    base = {k: v for k, v in st.items() if k not in ACCOUNT_KEYS}
    role = rec["role"] if rec else "admin"
    if role in ("admin", "operator", "duty"):
        return base
    me = norm_login(rec["label"])
    if role == "electrician":
        mine = [c for c in base.get("calls", []) if isinstance(c, dict) and norm_login(c.get("elec")) == me]
        scoped_key, scoped = "calls", mine
    else:
        mine = [
            c for c in base.get("akbCalls", [])
            if isinstance(c, dict) and (not norm_login(c.get("inspector")) or norm_login(c.get("inspector")) == me)
        ]
        scoped_key, scoped = "akbCalls", mine
    nums, names = _obj_keys(scoped)
    catalog = [
        o for o in base.get("objectsCatalog", [])
        if isinstance(o, dict)
        and (str(o.get("num") or "").strip().casefold() in nums
             or str(o.get("name") or "").strip().casefold() in names)
    ]
    return {
        "updatedAtMs": base.get("updatedAtMs", 0),
        "theme": base.get("theme", THEMES[0]),
        "electricians": base.get("electricians", []),
        "inspectors": base.get("inspectors", []),
        "objectsCatalog": catalog,
        scoped_key: scoped,
    }


def apply_incoming(rec, current, incoming):
    role = rec["role"]
    now_ms = int(time.time() * 1000)
    inc_ms = min(int(incoming.get("updatedAtMs") or 0), now_ms + 5 * 60 * 1000)
    cur_ms = int(current.get("updatedAtMs") or 0)

    if role in ("admin", "operator", "duty"):
        if inc_ms < cur_ms:
            return current, True
        if role == "admin":
            new = {k: v for k, v in incoming.items() if k not in ACCOUNT_KEYS}
        else:
            allowed = OPERATOR_FIELDS if role == "operator" else DUTY_FIELDS
            new = dict(current)
            for k in allowed:
                if k in incoming:
                    new[k] = incoming[k]
        new["outageReports3h"] = merge_outage(current.get("outageReports3h"), incoming.get("outageReports3h"))
        new["updatedAtMs"] = inc_ms
        return new, False

    new = dict(current)
    if role == "electrician":
        me = norm_login(rec["label"])
        inc_by_id = {c.get("id"): c for c in incoming.get("calls", []) if isinstance(c, dict)}
        for c in new.get("calls", []):
            if not isinstance(c, dict) or norm_login(c.get("elec")) != me:
                continue
            inc = inc_by_id.get(c.get("id"))
            if inc and inc.get("status") in CALL_STATUSES and int(inc.get("rev") or 0) > int(c.get("rev") or 0):
                c["status"] = inc["status"]
                c["rev"] = min(int(inc["rev"]), now_ms + 5 * 60 * 1000)
    elif role == "inspector":
        me = norm_login(rec["label"])
        inc_by_id = {c.get("id"): c for c in incoming.get("akbCalls", []) if isinstance(c, dict)}
        for c in new.get("akbCalls", []):
            if not isinstance(c, dict):
                continue
            owner = norm_login(c.get("inspector"))
            if owner and owner != me:
                continue
            inc = inc_by_id.get(c.get("id"))
            if inc and inc.get("status") in AKB_STATUSES and int(inc.get("rev") or 0) > int(c.get("rev") or 0):
                c["status"] = inc["status"]
                c["inspector"] = c.get("inspector") or rec["label"]
                c["rev"] = min(int(inc["rev"]), now_ms + 5 * 60 * 1000)
    new["updatedAtMs"] = max(cur_ms, now_ms)
    return new, True


CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; "
    "form-action 'self'; frame-ancestors 'none'"
)


class AppHandler(BaseHTTPRequestHandler):
    server_version = "PCS"
    sys_version = ""
    timeout = 30

    def _client_ip(self):
        if TRUST_PROXY:
            cf = (self.headers.get("CF-Connecting-IP") or "").strip()
            if cf:
                return cf[:64]
            xff = (self.headers.get("X-Forwarded-For") or "").strip()
            if xff:
                return xff.split(",")[-1].strip()[:64]
        return self.client_address[0]

    def _is_https(self):
        if TLS_CERT and TLS_KEY:
            return True
        if TRUST_PROXY:
            return self.headers.get("X-Forwarded-Proto", "").lower() == "https"
        return False

    def _security_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        if self._is_https():
            self.send_header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")

    def _send_json(self, status, payload, cookies=None):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        for c in cookies or []:
            self.send_header("Set-Cookie", c)
        self._security_headers()
        self.end_headers()
        self.wfile.write(raw)

    def _cookie(self, token, max_age=None):
        parts = [f"sid={token}", "Path=/", "HttpOnly", "SameSite=Strict"]
        if max_age is not None:
            parts.append(f"Max-Age={max_age}")
        if self._is_https():
            parts.append("Secure")
        return "; ".join(parts)

    def _check_host_and_origin(self):
        host = (self.headers.get("Host") or "").strip()
        host_name = host.split(":", 1)[0].lower()
        if ALLOWED_HOSTS and host_name not in ALLOWED_HOSTS:
            raise ApiError(403, "Заборонено (Host).")
        origin = self.headers.get("Origin")
        if origin is not None:
            if not origin or origin == "null":
                raise ApiError(403, "Заборонено (Origin).")
            if urlsplit(origin).netloc.lower() != host.lower():
                raise ApiError(403, "Заборонено (Origin).")

    def _json_body(self, limit):
        if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
            raise ApiError(400, "Chunked запити не підтримуються.")
        ctype = (self.headers.get("Content-Type") or "").lower()
        if not ctype.startswith("application/json"):
            raise ApiError(415, "Потрібен Content-Type: application/json.")
        try:
            length = int(self.headers.get("Content-Length", "0") or "0")
        except ValueError:
            raise ApiError(400, "Невірний Content-Length.")
        if length < 0 or length > limit:
            raise ApiError(413, "Запит завеликий.")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            raise ApiError(400, "Невірний JSON.")

    def _token(self):
        c = SimpleCookie()
        try:
            c.load(self.headers.get("Cookie", ""))
        except Exception:
            return None
        m = c.get("sid")
        return m.value if m else None

    def _auth(self):
        token = self._token()
        if not token:
            return None, None
        now = time.time()
        sid = _sid(token)
        with SESSIONS_LOCK:
            s = SESSIONS.get(sid)
            if not s or s["exp"] < now:
                SESSIONS.pop(sid, None)
                return None, None
            if now + s["ttl"] - s["exp"] > 600:
                s["exp"] = now + s["ttl"]
                _save_sessions_locked()
            key = s["key"]
        with USERS_LOCK:
            rec = USERS.get(key)
        return (rec, token) if rec else (None, None)

    def _require(self, roles=None):
        rec, token = self._auth()
        if not rec:
            raise ApiError(401, "Потрібна авторизація.")
        if roles and rec["role"] not in roles:
            raise ApiError(403, "Недостатньо прав.")
        return rec, token

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        try:
            if path in STATIC_FILES:
                fname, ctype = STATIC_FILES[path]
                raw = (BASE_DIR / fname).read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(raw)))
                self._security_headers()
                self.end_headers()
                self.wfile.write(raw)
                return
            if path == "/api/me":
                rec, _ = self._auth()
                if not rec:
                    raise ApiError(401, "Потрібна авторизація.")
                self._send_json(200, {"ok": True, "session": public_session(rec)})
                return
            if path == "/api/state-meta":
                self._require()
                with STATE_LOCK:
                    st = read_state_file()
                if st is None:
                    self._send_json(200, {"ok": True, "exists": False, "updatedAtMs": 0})
                else:
                    self._send_json(200, {"ok": True, "exists": True, "updatedAtMs": int(st.get("updatedAtMs") or 0)})
                return
            if path == "/api/state":
                rec, _ = self._require()
                with STATE_LOCK:
                    st = read_state_file()
                self._send_json(200, {"ok": True, "state": state_for_client(st, rec)})
                return
            if path == "/api/accounts":
                self._require(("admin",))
                with USERS_LOCK:
                    accounts = [
                        {"u": r["u"], "role": r["role"], "boundName": r["label"]}
                        for r in USERS.values() if r["role"] in MANAGED_ROLES
                    ]
                self._send_json(200, {"ok": True, "accounts": accounts})
                return
            raise ApiError(404, "Не знайдено.")
        except ApiError as e:
            self._send_json(e.status, {"ok": False, "error": e.message})
        except FileNotFoundError:
            self._send_json(404, {"ok": False, "error": "Не знайдено."})
        except Exception as exc:
            print(f"[ERROR] GET {path}: {exc!r}")
            self._send_json(500, {"ok": False, "error": "Внутрішня помилка сервера."})

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        heavy = path in ("/api/state", "/api/base-export")
        acquired = False
        try:
            self._check_host_and_origin()
            if heavy:
                acquired = HEAVY_POST_SEM.acquire(timeout=5)
                if not acquired:
                    raise ApiError(429, "Сервер перевантажений. Спробуйте ще раз.")
            if path == "/api/login":
                self._login()
            elif path == "/api/logout":
                rec, token = self._auth()
                if token:
                    drop_session(token)
                audit_log("logout", rec["u"] if rec else "-", self._client_ip())
                self._send_json(200, {"ok": True}, cookies=[self._cookie("", 0)])
            elif path == "/api/state":
                self._post_state()
            elif path == "/api/base-export":
                self._post_export()
            elif path == "/api/accounts":
                self._post_account()
            elif path == "/api/accounts/delete":
                self._delete_account()
            elif path == "/api/password":
                self._change_password()
            else:
                raise ApiError(404, "Невідомий endpoint.")
        except ApiError as e:
            self._send_json(e.status, {"ok": False, "error": e.message})
        except Exception as exc:
            print(f"[ERROR] POST {path}: {exc!r}")
            self._send_json(500, {"ok": False, "error": "Внутрішня помилка сервера."})
        finally:
            if acquired:
                HEAVY_POST_SEM.release()

    def _login(self):
        ip = self._client_ip()
        data = self._json_body(MAX_LOGIN_BODY)
        u, p = str(data.get("u") or ""), str(data.get("p") or "")
        if not u or not p or len(u) > 100 or len(p) > 256:
            raise ApiError(400, "Введіть логін і пароль.")
        key = norm_login(u)
        check_rate(ip, key)
        with USERS_LOCK:
            rec = USERS.get(key)
        ok = verify_password(rec or DUMMY_RECORD, p) and rec is not None
        if not ok:
            register_fail(ip, key)
            audit_log("login_fail", key, ip)
            raise ApiError(401, "Невірний логін або пароль.")
        clear_fails(ip, key)
        remember = bool(data.get("remember"))
        token, ttl = create_session(key, remember)
        audit_log("login_ok", rec["u"], ip, f"role={rec['role']}")
        self._send_json(
            200,
            {"ok": True, "session": public_session(rec)},
            cookies=[self._cookie(token, ttl if remember else None)],
        )

    def _post_state(self):
        rec, _ = self._require()
        data = self._json_body(MAX_STATE_BODY)
        validate_state_shape(data)
        with STATE_LOCK:
            current = read_state_file() or {}
            merged, changed = apply_incoming(rec, current, data)
            if merged is not current:
                write_state_file(merged)
        outage = merged.get("outageReports3h", []) if rec["role"] in ("admin", "operator", "duty") else []
        self._send_json(200, {"ok": True, "changed": changed, "outageReports3h": outage})

    def _post_export(self):
        rec, _ = self._require(("admin", "operator", "duty"))
        data = self._json_body(MAX_EXPORT_BODY)
        if not isinstance(data, dict):
            raise ApiError(400, "Невірний формат.")
        folder = str(data.get("folderName") or "")
        if not EXPORT_FOLDER_RE.match(folder):
            raise ApiError(400, "Невірна назва папки (очікується ММ.ДД.РРРР).")
        target = (BASE_EXPORT_DIR / folder).resolve()
        if BASE_EXPORT_DIR.resolve() not in target.parents:
            raise ApiError(400, "Невірна назва папки.")
        target.mkdir(parents=True, exist_ok=True)
        file_map = {
            "spratsyuvannya.csv": data.get("alarmsCsv"),
            "vyklyky.csv": data.get("callsCsv"),
            "znestrumlennya.xls": data.get("outage3hXls"),
            "analiz_naryadiv.xls": data.get("analysisXls"),
            "chas_reaguvannya.xls": data.get("responseTimeXls"),
        }
        saved = []
        for fname, content in file_map.items():
            if isinstance(content, str) and content:
                with (target / fname).open("w", encoding="utf-8-sig") as f:
                    f.write(content)
                saved.append(fname)
        audit_log("export", rec["u"], self._client_ip(), f"folder={folder} files={','.join(saved)}")
        self._send_json(200, {"ok": True, "files": saved})

    def _post_account(self):
        admin_rec, _ = self._require(("admin",))
        d = self._json_body(MAX_SMALL_BODY)
        u = str(d.get("u") or "").strip()
        p = str(d.get("p") or "")
        role = str(d.get("role") or "")
        bound = str(d.get("boundName") or "").strip()
        if role not in MANAGED_ROLES:
            raise ApiError(400, "Невірна роль.")
        if not (2 <= len(u) <= 60) or any(ord(ch) < 32 for ch in u):
            raise ApiError(400, "Логін: від 2 до 60 символів.")
        if not (8 <= len(p) <= 128):
            raise ApiError(400, "Пароль: від 8 до 128 символів.")
        if not (1 <= len(bound) <= 80):
            raise ApiError(400, "Вкажіть прізвище/ім'я.")
        key = norm_login(u)
        with USERS_LOCK:
            existing = USERS.get(key)
            if existing and existing["role"] not in MANAGED_ROLES:
                raise ApiError(409, "Цей логін зарезервований.")
            USERS[key] = make_user(existing["u"] if existing else u, p, role, bound)
            save_users()
        drop_sessions_of(key)
        audit_log("account_upsert", admin_rec["u"], self._client_ip(), f"target={u} role={role}")
        self._send_json(200, {"ok": True})

    def _delete_account(self):
        admin_rec, _ = self._require(("admin",))
        d = self._json_body(MAX_SMALL_BODY)
        key = norm_login(d.get("u"))
        with USERS_LOCK:
            rec = USERS.get(key)
            if not rec or rec["role"] not in MANAGED_ROLES:
                raise ApiError(404, "Акаунт не знайдено.")
            USERS.pop(key)
            save_users()
        drop_sessions_of(key)
        audit_log("account_delete", admin_rec["u"], self._client_ip(), f"target={key}")
        self._send_json(200, {"ok": True})

    def _change_password(self):
        rec, token = self._require()
        d = self._json_body(MAX_SMALL_BODY)
        old, new = str(d.get("old") or ""), str(d.get("new") or "")
        if not verify_password(rec, old):
            audit_log("password_fail", rec["u"], self._client_ip())
            raise ApiError(403, "Поточний пароль невірний.")
        if not (8 <= len(new) <= 128):
            raise ApiError(400, "Новий пароль: від 8 до 128 символів.")
        key = norm_login(rec["u"])
        with USERS_LOCK:
            USERS[key].update(hash_password(new))
            save_users()
        drop_sessions_of(key, except_token=token)
        audit_log("password_ok", rec["u"], self._client_ip())
        self._send_json(200, {"ok": True})

    def log_message(self, fmt, *args):
        print(f"[HTTP] {self.address_string()} - {fmt % args}")


def main():
    ensure_dirs()
    init_users()
    load_sessions()
    server = ThreadingHTTPServer((HOST, PORT), AppHandler)
    scheme = "http"
    if TLS_CERT and TLS_KEY:
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.minimum_version = ssl.TLSVersion.TLSv1_2
        ctx.load_cert_chain(TLS_CERT, TLS_KEY)
        server.socket = ctx.wrap_socket(server.socket, server_side=True)
        scheme = "https"
    else:
        print("[SECURITY] TLS не увімкнено: задайте PCS_CERT/PCS_KEY або поставте HTTPS-проксі.")
    print(f"Server started at {scheme}://{HOST}:{PORT} (root: {BASE_DIR})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
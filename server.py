#!/usr/bin/env python3
"""
EquiCare Local Python Hub (zero external dependencies).
- Threaded static server with explicit allowlist (no repo file leakage)
- SQLite state persistence (data/equicare.db) with optimistic version checks & persistent phone sessions
- Local full-resolution media store (data/media/)
- Host-side Gemini API key vault (data/secrets.json) + /api/gemini proxy
  using x-goog-api-key header and Resumable Files API for large gait videos
- Rate-limited 6-digit PIN pairing for LAN phones
"""
import base64
import contextlib
import http.cookies
import http.server
import json
import math
import mimetypes
import os
import pathlib
import re
import secrets
import socket
import sqlite3
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

PORT = int(os.environ.get("PORT", "8080"))
BASE_DIR = pathlib.Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MEDIA_DIR = DATA_DIR / "media"
DB_PATH = DATA_DIR / "equicare.db"
SECRETS_PATH = DATA_DIR / "secrets.json"

DATA_DIR.mkdir(parents=True, exist_ok=True)
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

DB_LOCK = threading.Lock()
SECRETS_LOCK = threading.Lock()
PIN_LOCK = threading.Lock()
WEATHER_LOCK = threading.Lock()

PAIRING_PIN = f"{secrets.randbelow(900000) + 100000}"
PIN_FAILURES = {}  # ip -> {"count": int, "until": float}
WEATHER_CACHE = {}  # cache_key -> {"ts": float, "data": dict}

SAFE_MEDIA_RE = re.compile(r"^[a-zA-Z0-9_-]{6,80}\.(jpg|jpeg|png|webp)$")
SAFE_GEMINI_FILE_RE = re.compile(r"^files/[a-zA-Z0-9_-]{1,128}$")
ALLOWED_STATIC_FILES = {"/", "/index.html"}

GEMINI_API_BASE = "https://generativelanguage.googleapis.com"
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


def open_db():
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    return contextlib.closing(conn)


def init_db():
    with DB_LOCK:
        with open_db() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS app_state (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    payload TEXT NOT NULL,
                    version INTEGER NOT NULL DEFAULT 1,
                    updated_at TEXT NOT NULL
                )
                """
            )
            # Migrate v1 table without version column if needed
            cols = {row[1] for row in conn.execute("PRAGMA table_info(app_state)").fetchall()}
            if "version" not in cols:
                conn.execute("ALTER TABLE app_state ADD COLUMN version INTEGER NOT NULL DEFAULT 1")
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    created_at INTEGER NOT NULL
                )
                """
            )
            conn.commit()


def is_valid_session(token):
    if not token:
        return False
    cutoff = int(time.time()) - 30 * 86400
    with DB_LOCK:
        with open_db() as conn:
            row = conn.execute(
                "SELECT token FROM sessions WHERE token = ? AND created_at > ?",
                (token, cutoff),
            ).fetchone()
            return bool(row)


def create_session():
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    cutoff = now - 30 * 86400
    with DB_LOCK:
        with open_db() as conn:
            conn.execute("DELETE FROM sessions WHERE created_at <= ?", (cutoff,))
            conn.execute("INSERT INTO sessions (token, created_at) VALUES (?, ?)", (token, now))
            conn.commit()
    return token


def load_secrets():
    with SECRETS_LOCK:
        data = {"geminiApiKey": "", "geminiModel": DEFAULT_GEMINI_MODEL, "explicitlyCleared": False}
        if SECRETS_PATH.exists():
            try:
                loaded = json.loads(SECRETS_PATH.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    data.update(loaded)
            except Exception:
                pass
        env_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if env_key and not data.get("geminiApiKey") and not data.get("explicitlyCleared"):
            data["geminiApiKey"] = env_key
        data["geminiModel"] = DEFAULT_GEMINI_MODEL
        return data


def save_secrets(api_key):
    cleaned = (api_key or "").strip()
    payload = {
        "geminiApiKey": cleaned,
        "geminiModel": DEFAULT_GEMINI_MODEL,
        "explicitlyCleared": not bool(cleaned),
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    with SECRETS_LOCK:
        tmp = SECRETS_PATH.with_name(f"secrets.{uuid.uuid4().hex[:8]}.tmp")
        tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        os.replace(tmp, SECRETS_PATH)
    return payload


def mask_key(key):
    if not key:
        return ""
    if len(key) <= 10:
        return "***"
    return f"{key[:6]}...{key[-4:]}"


def get_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return None


def safe_json_loads(raw_bytes):
    try:
        return json.loads(raw_bytes.decode("utf-8", "replace"))
    except Exception:
        return {}


def gemini_request(url, method="POST", headers=None, data=None, timeout=60):
    req_headers = dict(headers or {})
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, resp_headers, raw
    except urllib.error.HTTPError as err:
        raw = err.read() if hasattr(err, "read") else b""
        resp_headers = {k.lower(): v for k, v in err.headers.items()} if err.headers else {}
        return err.code, resp_headers, raw
    except urllib.error.URLError as err:
        raise RuntimeError(f"Network error contacting Gemini API: {err.reason}") from err


def upload_video_to_gemini_files(api_key, video_bytes, mime_type, display_name="gait-clip"):
    start_url = f"{GEMINI_API_BASE}/upload/v1beta/files"
    meta_bytes = json.dumps({"file": {"display_name": display_name}}).encode("utf-8")
    status, headers, raw = gemini_request(
        start_url,
        method="POST",
        headers={
            "x-goog-api-key": api_key,
            "X-Goog-Upload-Protocol": "resumable",
            "X-Goog-Upload-Command": "start",
            "X-Goog-Upload-Header-Content-Length": str(len(video_bytes)),
            "X-Goog-Upload-Header-Content-Type": mime_type,
            "Content-Type": "application/json",
        },
        data=meta_bytes,
        timeout=30,
    )
    if status >= 400:
        raise RuntimeError(f"Gemini upload init failed ({status}): {raw.decode('utf-8', 'ignore')[:260]}")

    upload_url = headers.get("x-goog-upload-url")
    if not upload_url:
        raise RuntimeError("Gemini did not return an upload URL.")

    status, _, raw = gemini_request(
        upload_url,
        method="POST",
        headers={
            "Content-Length": str(len(video_bytes)),
            "X-Goog-Upload-Offset": "0",
            "X-Goog-Upload-Command": "upload, finalize",
            "Content-Type": mime_type,
        },
        data=video_bytes,
        timeout=150,
    )
    if status >= 400:
        raise RuntimeError(f"Gemini video upload failed ({status}): {raw.decode('utf-8', 'ignore')[:260]}")

    info = safe_json_loads(raw)
    file_obj = info.get("file") or info
    file_name = file_obj.get("name", "")
    file_uri = file_obj.get("uri", "")
    state = file_obj.get("state", "ACTIVE")

    if not file_uri:
        raise RuntimeError("Gemini did not return a valid file URI.")

    deadline = time.time() + 90
    while state == "PROCESSING" and file_name and SAFE_GEMINI_FILE_RE.match(file_name) and time.time() < deadline:
        time.sleep(1.5)
        p_status, _, p_raw = gemini_request(
            f"{GEMINI_API_BASE}/v1beta/{file_name}",
            method="GET",
            headers={"x-goog-api-key": api_key},
            timeout=20,
        )
        if p_status >= 400:
            delete_gemini_file_async(api_key, file_name)
            raise RuntimeError(f"Gemini video status check failed ({p_status}).")
        p_info = safe_json_loads(p_raw)
        state = p_info.get("state", state)
        file_uri = p_info.get("uri", file_uri)
        if state == "FAILED":
            delete_gemini_file_async(api_key, file_name)
            raise RuntimeError("Gemini could not process this video format. Try MP4 (H.264).")

    if state != "ACTIVE":
        delete_gemini_file_async(api_key, file_name)
        raise RuntimeError("Video processing timed out on Gemini. Try a shorter 5–12s clip.")

    return {"fileUri": file_uri, "fileName": file_name, "mimeType": mime_type}


def delete_gemini_file_async(api_key, file_name):
    if not api_key or not file_name or not SAFE_GEMINI_FILE_RE.match(str(file_name)):
        return

    def _worker():
        try:
            gemini_request(
                f"{GEMINI_API_BASE}/v1beta/{file_name}",
                method="DELETE",
                headers={"x-goog-api-key": api_key},
                timeout=15,
            )
        except Exception:
            pass

    threading.Thread(target=_worker, daemon=True).start()


def is_valid_image_magic(raw_bytes):
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return True  # JPEG
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return True  # PNG
    if len(raw_bytes) >= 12 and raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return True  # WebP
    return False


WMO_CONDITIONS = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Frosty fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    66: "Freezing rain",
    67: "Heavy freezing rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    77: "Sleet",
    80: "Passing showers",
    81: "Rain showers",
    82: "Heavy showers",
    95: "Thunderstorm",
    96: "Thunderstorm & hail",
    99: "Severe thunderstorm",
}


def http_get_json(url, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": "EquiCare/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def search_weather_locations(query):
    clean_q = re.sub(r"\s+", " ", str(query or "").strip())[:80]
    # Open-Meteo geocoding expects a town/city name without trailing ", Region, NZ"
    clean_q = clean_q.split(",", 1)[0].strip() or clean_q
    if len(clean_q) < 2:
        return []
    q_enc = urllib.parse.quote(clean_q)
    combined = []
    seen = set()

    # Prioritize New Zealand towns/regions first, then global matches
    urls = [
        f"https://geocoding-api.open-meteo.com/v1/search?name={q_enc}&count=6&countryCode=NZ&language=en&format=json",
        f"https://geocoding-api.open-meteo.com/v1/search?name={q_enc}&count=6&language=en&format=json",
    ]
    any_succeeded = False
    last_err = None
    for url in urls:
        try:
            geo = http_get_json(url, timeout=6)
            any_succeeded = True
            for p in (geo.get("results") or []):
                name = str(p.get("name") or "").strip()
                admin1 = str(p.get("admin1") or "").strip()
                cc = str(p.get("country_code") or "").strip()
                raw_lat = p.get("latitude")
                raw_lon = p.get("longitude")
                if not name or raw_lat is None or raw_lon is None:
                    continue
                try:
                    lat_f = float(raw_lat)
                    lon_f = float(raw_lon)
                    if not (math.isfinite(lat_f) and math.isfinite(lon_f)):
                        continue
                except (TypeError, ValueError):
                    continue
                dedupe = (name.lower(), admin1.lower(), cc.lower())
                if dedupe in seen:
                    continue
                seen.add(dedupe)
                parts = [part for part in (name, admin1, cc) if part]
                combined.append({
                    "name": name,
                    "admin1": admin1,
                    "countryCode": cc,
                    "displayName": ", ".join(parts),
                    "lat": round(lat_f, 4),
                    "lon": round(lon_f, 4),
                })
                if len(combined) >= 6:
                    return combined
        except Exception as err:
            last_err = err
            continue
    if not any_succeeded and last_err is not None:
        raise last_err
    return combined


def fetch_weather_for_location(location_name="Palmerston North", lat=None, lon=None, display_override=None):
    clean_loc = re.sub(r"\s+", " ", str(location_name or "").strip())[:80] or "Palmerston North"
    has_coords = lat is not None and lon is not None
    if has_coords:
        lat_val = float(lat)
        lon_val = float(lon)
        if not (math.isfinite(lat_val) and math.isfinite(lon_val) and -90.0 <= lat_val <= 90.0 and -180.0 <= lon_val <= 180.0):
            raise ValueError("Invalid coordinates provided.")
        cache_key = f"coords:{round(lat_val, 3)},{round(lon_val, 3)}"
    else:
        cache_key = clean_loc.lower()
    now = time.time()
    with WEATHER_LOCK:
        cached = WEATHER_CACHE.get(cache_key)
        if cached and (now - cached["ts"]) < 900:
            return cached["data"]

    if has_coords:
        display_name = re.sub(r"\s+", " ", str(display_override or clean_loc).strip())[:100]
    else:
        # Open-Meteo geocoding does not accept comma-separated "Town, Region, NZ" strings;
        # extract the town name cleanly when users hit Update on a formatted display name.
        geocode_query = clean_loc.split(",", 1)[0].strip() or clean_loc
        q = urllib.parse.quote(geocode_query)
        geo = http_get_json(f"https://geocoding-api.open-meteo.com/v1/search?name={q}&count=1&countryCode=NZ&language=en&format=json")
        results = geo.get("results") or []
        if not results:
            geo = http_get_json(f"https://geocoding-api.open-meteo.com/v1/search?name={q}&count=1&language=en&format=json")
            results = geo.get("results") or []
        if not results:
            raise ValueError(f"Could not find weather location '{clean_loc}'. Pick a town from the dropdown list.")

        place = results[0]
        lat_val = place["latitude"]
        lon_val = place["longitude"]
        label_parts = [place.get("name"), place.get("admin1"), place.get("country_code")]
        display_name = ", ".join([p for p in label_parts if p])

    fc_url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat_val}&longitude={lon_val}"
        "&current=temperature_2m,apparent_temperature,precipitation,rain,wind_speed_10m,weather_code"
        "&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,uv_index"
        "&forecast_days=2&timezone=auto"
    )
    fc = http_get_json(fc_url)
    cur = fc.get("current") or {}
    hourly = fc.get("hourly") or {}
    times = hourly.get("time") or []
    temps = hourly.get("temperature_2m") or []
    feels = hourly.get("apparent_temperature") or []
    rain_probs = hourly.get("precipitation_probability") or []
    precips = hourly.get("precipitation") or []
    winds = hourly.get("wind_speed_10m") or []
    uvs = hourly.get("uv_index") or []

    cur_time = str(cur.get("time") or "")[:13]  # YYYY-MM-DDTHH
    start_idx = 0
    for idx, t in enumerate(times):
        if str(t)[:13] >= cur_time:
            start_idx = idx
            break

    win12 = range(start_idx, min(start_idx + 12, len(times)))
    win24 = range(start_idx, min(start_idx + 24, len(times)))

    def safe_slice(arr, rng, default=0.0):
        vals = [float(arr[i]) for i in rng if i < len(arr) and arr[i] is not None]
        return vals if vals else [default]

    def safe_num(val, default=0.0):
        return float(val) if val is not None else float(default)

    cur_temp = safe_num(cur.get("temperature_2m"), 15.0)
    cur_feels = safe_num(cur.get("apparent_temperature"), cur_temp)
    cur_wind = safe_num(cur.get("wind_speed_10m"), 0.0)
    cur_rain = safe_num(cur.get("precipitation"), safe_num(cur.get("rain"), 0.0))

    t12 = safe_slice(temps, win12, cur_temp)
    f12 = safe_slice(feels, win12, cur_feels)
    rp12 = safe_slice(rain_probs, win12, 0.0)
    pr12 = safe_slice(precips, win12, 0.0)
    w12 = safe_slice(winds, win12, cur_wind)
    uv12 = safe_slice(uvs, win12, 0.0)
    t24 = safe_slice(temps, win24, t12[0])

    # Detect rain starting within next 1–8 hours when it's not raining right now
    cur_code = int(cur.get("weather_code") if cur.get("weather_code") is not None else 0)
    is_raining_now = cur_rain >= 0.2 or cur_code in (51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99)

    rain_soon_hours = None
    if not is_raining_now:
        for offset, i in enumerate(win12):
            if offset == 0:
                continue
            rp = safe_num(rain_probs[i], 0.0) if i < len(rain_probs) else 0.0
            pmm = safe_num(precips[i], 0.0) if i < len(precips) else 0.0
            if rp >= 55 or pmm >= 0.6:
                rain_soon_hours = offset
                break

    cur_date = str(cur.get("time") or "")[:10]  # YYYY-MM-DD
    try:
        current_hour = int(cur_time[11:13]) if len(cur_time) >= 13 else 12
    except Exception:
        current_hour = 12

    def build_period_summary(hour_start, hour_end, include_overnight=False):
        idxs = []
        day_base_idx = 0
        if cur_date:
            for i, t in enumerate(times):
                if str(t)[:10] == cur_date:
                    day_base_idx = i
                    break
        if include_overnight:
            # Cover evening 17:00–23:59 today PLUS 00:00–05:59 overnight into next morning
            for offset in range(hour_start, 30):
                idx = day_base_idx + offset
                if 0 <= idx < len(times):
                    idxs.append(idx)
        else:
            for i, t in enumerate(times):
                ts = str(t)
                if cur_date and ts[:10] != cur_date:
                    continue
                try:
                    hr = int(ts[11:13])
                except Exception:
                    continue
                if hour_start <= hr < hour_end:
                    idxs.append(i)
        if not idxs:
            idxs = [i for i in range(hour_start, min(hour_end, len(times)))]
        if not idxs:
            idxs = [start_idx]
        pt = safe_slice(temps, idxs, cur_temp)
        pf = safe_slice(feels, idxs, cur_feels)
        prp = safe_slice(rain_probs, idxs, 0.0)
        ppr = safe_slice(precips, idxs, 0.0)
        pw = safe_slice(winds, idxs, cur_wind)
        puv = safe_slice(uvs, idxs, 0.0)
        return {
            "minTempC": round(min(pt), 1),
            "maxTempC": round(max(pt), 1),
            "avgTempC": round(sum(pt) / len(pt), 1),
            "minFeelsLikeC": round(min(pf), 1),
            "avgFeelsLikeC": round(sum(pf) / len(pf), 1),
            "maxRainProb": round(max(prp)),
            "totalRainMm": round(sum(ppr), 1),
            "maxWindKmh": round(max(pw)),
            "maxUv": round(max(puv), 1),
        }

    periods = {
        "morning": build_period_summary(6, 12),
        "midday": build_period_summary(12, 17),
        "evening": build_period_summary(17, 24, include_overnight=True),
    }

    payload = {
        "ok": True,
        "locationName": display_name or clean_loc,
        "query": clean_loc,
        "lat": round(lat_val, 4),
        "lon": round(lon_val, 4),
        "currentHour": current_hour,
        "fetchedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "current": {
            "tempC": round(cur_temp, 1),
            "feelsLikeC": round(cur_feels, 1),
            "windKmh": round(cur_wind),
            "rainMm": round(cur_rain, 1),
            "weatherCode": cur_code,
            "condition": WMO_CONDITIONS.get(cur_code, "Changeable"),
            "isRaining": is_raining_now,
        },
        "periods": periods,
        "next12h": {
            "minTempC": round(min(t12), 1),
            "maxTempC": round(max(t12), 1),
            "minFeelsLikeC": round(min(f12), 1),
            "maxRainProb": round(max(rp12)),
            "totalRainMm": round(sum(pr12), 1),
            "maxWindKmh": round(max(w12)),
            "maxUv": round(max(uv12), 1),
            "rainSoonHours": rain_soon_hours,
        },
        "next24h": {
            "minTempC": round(min(t24), 1),
            "maxTempC": round(max(t24), 1),
        },
    }

    with WEATHER_LOCK:
        WEATHER_CACHE[cache_key] = {"ts": now, "data": payload}
    return payload


class EquiCareHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        sys.stdout.write(f"[EquiCare] {self.address_string()} - {fmt % args}\n")
        sys.stdout.flush()

    def is_localhost(self):
        return self.client_address[0] in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def is_authorized(self):
        if self.is_localhost():
            return True
        raw_cookie = self.headers.get("Cookie", "")
        if not raw_cookie:
            return False
        jar = http.cookies.SimpleCookie()
        try:
            jar.load(raw_cookie)
        except Exception:
            return False
        morsel = jar.get("equicare_session")
        return bool(morsel and is_valid_session(morsel.value))

    def send_json(self, code, payload, extra_headers=None, close_conn=False):
        body = json.dumps(payload).encode("utf-8")
        if close_conn:
            self.close_connection = True
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if close_conn:
            self.send_header("Connection", "close")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_body(self, max_bytes=120 * 1024 * 1024):
        if "chunked" in (self.headers.get("Transfer-Encoding", "").lower()):
            raise ValueError("Chunked transfer encoding is not supported.")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0:
            return b""
        if length > max_bytes:
            self.close_connection = True
            raise OverflowError(f"Upload exceeds maximum size ({max_bytes // (1024 * 1024)} MB).")
        return self.rfile.read(length)

    def serve_file(self, file_path, cache_control="no-cache"):
        if not file_path.exists() or not file_path.is_file():
            self.send_json(404, {"error": "Not found"})
            return
        data = file_path.read_bytes()
        ext = file_path.suffix.lower()
        mime_map = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".mjs": "application/javascript; charset=utf-8",
            ".svg": "image/svg+xml",
            ".json": "application/json; charset=utf-8",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
        }
        ctype = mime_map.get(ext) or mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", cache_control)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?", 1)[0]

        if path == "/api/health":
            self.send_json(200, {"ok": True, "hub": "sqlite", "authorized": self.is_authorized(), "isLocal": self.is_localhost()})
            return

        if path == "/api/ai/status":
            sec = load_secrets()
            key = sec.get("geminiApiKey", "")
            authed = self.is_authorized()
            self.send_json(
                200,
                {
                    "configured": bool(key),
                    "model": DEFAULT_GEMINI_MODEL,
                    "keyPreview": mask_key(key) if authed else "",
                    "authorized": authed,
                },
            )
            return

        if path == "/api/weather/search":
            if not self.is_authorized():
                self.send_json(401, {"error": "Pairing required", "needsPairing": True})
                return
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            q = (qs.get("q") or [""])[0]
            try:
                results = search_weather_locations(q)
                self.send_json(200, {"ok": True, "results": results})
            except Exception as err:
                self.send_json(502, {"error": f"Location search unavailable: {err}", "results": []})
            return

        if path == "/api/weather":
            if not self.is_authorized():
                self.send_json(401, {"error": "Pairing required", "needsPairing": True})
                return
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            loc = (qs.get("location") or ["Palmerston North"])[0]
            lat_raw = (qs.get("lat") or [None])[0]
            lon_raw = (qs.get("lon") or [None])[0]
            disp = (qs.get("display") or [None])[0]
            lat_num = None
            lon_num = None
            if lat_raw is not None and lon_raw is not None:
                try:
                    lat_c = float(lat_raw)
                    lon_c = float(lon_raw)
                    if not (math.isfinite(lat_c) and math.isfinite(lon_c) and -90.0 <= lat_c <= 90.0 and -180.0 <= lon_c <= 180.0):
                        self.send_json(400, {"error": "Invalid weather coordinates."})
                        return
                    lat_num = lat_c
                    lon_num = lon_c
                except ValueError:
                    self.send_json(400, {"error": "Invalid weather coordinates."})
                    return
            try:
                data = fetch_weather_for_location(loc, lat=lat_num, lon=lon_num, display_override=disp)
                self.send_json(200, data)
            except ValueError as err:
                self.send_json(404, {"error": str(err)})
            except Exception as err:
                self.send_json(502, {"error": f"Weather service unavailable offline: {err}"})
            return

        if path == "/api/state":
            if not self.is_authorized():
                self.send_json(401, {"error": "Pairing required", "needsPairing": True})
                return
            with DB_LOCK:
                with open_db() as conn:
                    row = conn.execute("SELECT payload, version, updated_at FROM app_state WHERE id = 1").fetchone()
            if not row:
                self.send_json(200, {"empty": True, "version": 0})
                return
            try:
                state_obj = json.loads(row[0])
                self.send_json(200, {"empty": False, "state": state_obj, "version": row[1], "updatedAt": row[2]})
            except Exception:
                self.send_json(500, {"error": "Stored SQLite state could not be parsed."})
            return

        if path.startswith("/media/"):
            if not self.is_authorized():
                self.send_json(401, {"error": "Pairing required", "needsPairing": True})
                return
            filename = path[len("/media/"):]
            if not SAFE_MEDIA_RE.match(filename):
                self.send_json(400, {"error": "Invalid media filename"})
                return
            self.serve_file(MEDIA_DIR / filename, cache_control="private, max-age=31536000")
            return

        if path == "/manifest.json":
            self.serve_file(BASE_DIR / "manifest.json", cache_control="no-cache")
            return

        # Strict static file allowlist
        if path in ALLOWED_STATIC_FILES:
            self.serve_file(BASE_DIR / "index.html", cache_control="no-cache")
            return

        for prefix, subdir in (("/css/", BASE_DIR / "css"), ("/js/", BASE_DIR / "js"), ("/assets/", BASE_DIR / "assets")):
            if path.startswith(prefix):
                rel = path[len(prefix):]
                candidate = (subdir / rel).resolve()
                try:
                    candidate.relative_to(subdir.resolve())
                except ValueError:
                    self.send_json(403, {"error": "Forbidden"})
                    return
                if candidate.suffix.lower() not in {".css", ".js", ".mjs", ".svg"}:
                    self.send_json(403, {"error": "Forbidden file type"})
                    return
                self.serve_file(candidate, cache_control="no-cache")
                return

        self.send_json(404, {"error": "Not found"})

    def do_PUT(self):
        path = self.path.split("?", 1)[0]
        if path != "/api/state":
            self.send_json(404, {"error": "Not found"}, close_conn=True)
            return
        if not self.is_authorized():
            self.send_json(401, {"error": "Pairing required", "needsPairing": True}, close_conn=True)
            return
        try:
            raw = self.read_body(max_bytes=15 * 1024 * 1024)
            body = json.loads(raw.decode("utf-8"))
            state_obj = body.get("state") if isinstance(body, dict) and "state" in body else body
            base_version = body.get("baseVersion") if isinstance(body, dict) else None

            if not isinstance(state_obj, dict) or not isinstance(state_obj.get("horses"), list):
                self.send_json(400, {"error": "Invalid state payload"})
                return
            if isinstance(state_obj.get("settings"), dict):
                state_obj["settings"].pop("geminiApiKey", None)

            now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            with DB_LOCK:
                with open_db() as conn:
                    row = conn.execute("SELECT payload, version, updated_at FROM app_state WHERE id = 1").fetchone()
                    current_ver = row[1] if row else 0
                    if base_version is not None and current_ver > 0 and int(base_version) != current_ver:
                        self.send_json(
                            409,
                            {
                                "error": "Another device saved newer changes. Synced latest records.",
                                "state": json.loads(row[0]),
                                "version": current_ver,
                                "updatedAt": row[2],
                            },
                        )
                        return
                    next_ver = current_ver + 1
                    conn.execute(
                        "INSERT INTO app_state (id, payload, version, updated_at) VALUES (1, ?, ?, ?) "
                        "ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, version = excluded.version, updated_at = excluded.updated_at",
                        (json.dumps(state_obj), next_ver, now),
                    )
                    conn.commit()
            self.send_json(200, {"ok": True, "version": next_ver, "updatedAt": now})
        except OverflowError as err:
            self.send_json(413, {"error": str(err)}, close_conn=True)
        except Exception as err:
            self.send_json(400, {"error": str(err)})

    def do_POST(self):
        path = self.path.split("?", 1)[0]

        if path == "/api/auth/pair":
            client_ip = self.client_address[0]
            now = time.time()
            with PIN_LOCK:
                rec = PIN_FAILURES.get(client_ip, {"count": 0, "until": 0.0})
                if rec["until"] > now:
                    wait = int(rec["until"] - now) + 1
                    self.send_json(429, {"error": f"Too many attempts. Wait {wait}s and try again."}, close_conn=True)
                    return
            try:
                body = json.loads(self.read_body(16 * 1024).decode("utf-8") or "{}")
                pin = str(body.get("pin", "")).strip()
                if not secrets.compare_digest(pin, PAIRING_PIN):
                    with PIN_LOCK:
                        rec = PIN_FAILURES.get(client_ip, {"count": 0, "until": 0.0})
                        rec["count"] += 1
                        if rec["count"] >= 5:
                            rec["until"] = time.time() + 60
                            rec["count"] = 0
                        PIN_FAILURES[client_ip] = rec
                    self.send_json(403, {"error": "Incorrect pairing PIN. Check the EquiCare terminal window on your PC."})
                    return
                with PIN_LOCK:
                    PIN_FAILURES.pop(client_ip, None)
                token = create_session()
                cookie = f"equicare_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000"
                self.send_json(200, {"ok": True}, extra_headers={"Set-Cookie": cookie})
            except Exception as err:
                self.send_json(400, {"error": str(err)})
            return

        if not self.is_authorized():
            self.send_json(401, {"error": "Pairing required", "needsPairing": True}, close_conn=True)
            return

        if path == "/api/media":
            try:
                body = json.loads(self.read_body(12 * 1024 * 1024).decode("utf-8"))
                data_url = body.get("dataUrl", "")
                match = re.match(r"^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$", data_url)
                if not match:
                    self.send_json(400, {"error": "Invalid image format. Only JPEG, PNG, or WebP allowed."})
                    return
                ext = "jpg" if match.group(1) in ("jpeg", "jpg") else match.group(1)
                raw_bytes = base64.b64decode(match.group(2))
                if len(raw_bytes) > 6 * 1024 * 1024:
                    self.send_json(413, {"error": "Image too large after compression."}, close_conn=True)
                    return
                if not is_valid_image_magic(raw_bytes):
                    self.send_json(400, {"error": "File contents are not a valid JPEG, PNG, or WebP image."})
                    return
                filename = f"img_{uuid.uuid4().hex[:14]}.{ext}"
                (MEDIA_DIR / filename).write_bytes(raw_bytes)
                self.send_json(200, {"ok": True, "url": f"/media/{filename}", "filename": filename})
            except OverflowError as err:
                self.send_json(413, {"error": str(err)}, close_conn=True)
            except Exception as err:
                self.send_json(400, {"error": str(err)})
            return

        if path == "/api/ai/config":
            try:
                body = json.loads(self.read_body(16 * 1024).decode("utf-8") or "{}")
                key = str(body.get("apiKey", "")).strip()
                save_secrets(key)
                self.send_json(200, {"ok": True, "configured": bool(key), "keyPreview": mask_key(key)})
            except Exception as err:
                self.send_json(400, {"error": str(err)})
            return

        if path == "/api/ai/test":
            try:
                body = json.loads(self.read_body(16 * 1024).decode("utf-8") or "{}")
                candidate_key = str(body.get("apiKey", "")).strip() or load_secrets().get("geminiApiKey", "")
                if not candidate_key:
                    self.send_json(400, {"error": "Please enter a Gemini API key first."})
                    return
                url = f"{GEMINI_API_BASE}/v1beta/models/{DEFAULT_GEMINI_MODEL}:generateContent"
                payload = json.dumps(
                    {
                        "contents": [{"role": "user", "parts": [{"text": 'Reply with {"ok":true}'}]}],
                        "generationConfig": {"responseMimeType": "application/json"},
                    }
                ).encode("utf-8")
                status, _, raw = gemini_request(
                    url,
                    method="POST",
                    headers={"Content-Type": "application/json", "x-goog-api-key": candidate_key},
                    data=payload,
                    timeout=20,
                )
                if status >= 400:
                    err_obj = safe_json_loads(raw)
                    msg = err_obj.get("error", {}).get("message") or f"Gemini returned HTTP {status}"
                    self.send_json(400, {"error": msg})
                    return
                if body.get("saveOnSuccess") and body.get("apiKey"):
                    save_secrets(candidate_key)
                self.send_json(200, {"ok": True, "configured": True, "keyPreview": mask_key(candidate_key)})
            except Exception as err:
                self.send_json(500, {"error": str(err)})
            return

        if path == "/api/gemini/upload-video":
            try:
                api_key = load_secrets().get("geminiApiKey", "")
                if not api_key:
                    self.send_json(400, {"error": "Gemini API key is not configured. Open Settings & Backup to add it."}, close_conn=True)
                    return
                mime_type = self.headers.get("X-Video-Mime-Type", "video/mp4").split(";")[0].strip()
                if not mime_type.startswith("video/"):
                    mime_type = "video/mp4"
                raw_name = self.headers.get("X-Video-Name", "gait-clip")
                display_name = urllib.parse.unquote(raw_name)[:60]
                video_bytes = self.read_body(max_bytes=120 * 1024 * 1024)
                if not video_bytes:
                    self.send_json(400, {"error": "Empty video upload."})
                    return
                uploaded = upload_video_to_gemini_files(api_key, video_bytes, mime_type, display_name)
                self.send_json(200, uploaded)
            except OverflowError as err:
                self.send_json(413, {"error": str(err)}, close_conn=True)
            except Exception as err:
                self.send_json(500, {"error": str(err)})
            return

        if path == "/api/gemini/generate":
            api_key = load_secrets().get("geminiApiKey", "")
            cleanup_file_name = None
            try:
                if not api_key:
                    self.send_json(400, {"error": "Gemini API key is not configured. Open Settings & Backup to add it."}, close_conn=True)
                    return
                body = json.loads(self.read_body(25 * 1024 * 1024).decode("utf-8"))
                parts = body.get("parts") or []
                candidate_cleanup = body.get("cleanupFileName")
                if candidate_cleanup and SAFE_GEMINI_FILE_RE.match(str(candidate_cleanup)):
                    cleanup_file_name = str(candidate_cleanup)

                resolved_parts = []
                for part in parts:
                    if isinstance(part, dict) and part.get("localMediaUrl"):
                        m_url = str(part["localMediaUrl"])
                        if m_url.startswith("/media/"):
                            fname = m_url[len("/media/"):]
                            if SAFE_MEDIA_RE.match(fname) and (MEDIA_DIR / fname).exists():
                                b64 = base64.b64encode((MEDIA_DIR / fname).read_bytes()).decode("ascii")
                                ext = fname.rsplit(".", 1)[-1].lower()
                                mtype = "image/jpeg" if ext in ("jpg", "jpeg") else f"image/{ext}"
                                resolved_parts.append({"inlineData": {"mimeType": mtype, "data": b64}})
                        continue
                    resolved_parts.append(part)

                gen_cfg = {
                    "temperature": 0.25,
                    "maxOutputTokens": 4096,
                }
                resp_mime = body.get("responseMimeType", "application/json")
                if resp_mime:
                    gen_cfg["responseMimeType"] = resp_mime
                if isinstance(body.get("responseSchema"), dict):
                    gen_cfg["responseSchema"] = body["responseSchema"]

                req_payload = {
                    "contents": [{"role": "user", "parts": resolved_parts}],
                    "generationConfig": gen_cfg,
                    "safetySettings": [
                        {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_ONLY_HIGH"},
                        {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_ONLY_HIGH"},
                    ],
                }
                if body.get("systemInstruction"):
                    req_payload["systemInstruction"] = {"parts": [{"text": body["systemInstruction"]}]}

                url = f"{GEMINI_API_BASE}/v1beta/models/{DEFAULT_GEMINI_MODEL}:generateContent"
                status, _, raw = gemini_request(
                    url,
                    method="POST",
                    headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                    data=json.dumps(req_payload).encode("utf-8"),
                    timeout=90,
                )
                # Retry once on transient 429/503 overload
                if status in (429, 503):
                    time.sleep(1.5)
                    status, _, raw = gemini_request(
                        url,
                        method="POST",
                        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                        data=json.dumps(req_payload).encode("utf-8"),
                        timeout=90,
                    )

                resp_obj = safe_json_loads(raw)
                if status >= 400:
                    msg = resp_obj.get("error", {}).get("message") or f"Gemini API returned HTTP {status}"
                    if status in (401, 403):
                        msg = "Gemini API key was rejected — check your key in Settings & Backup."
                    elif status == 429:
                        msg = "Gemini rate limit reached — wait a few seconds and try again."
                    self.send_json(status, {"error": msg})
                    return

                block_reason = resp_obj.get("promptFeedback", {}).get("blockReason")
                candidates = resp_obj.get("candidates") or []
                finish_reason = candidates[0].get("finishReason") if candidates else None
                text = ""
                if candidates:
                    # Exclude Gemini 2.5 thinking/thought parts so JSON stays clean
                    cand_parts = candidates[0].get("content", {}).get("parts", [])
                    text = "\n".join(
                        p.get("text", "")
                        for p in cand_parts
                        if isinstance(p, dict) and not p.get("thought") and p.get("text")
                    )

                if block_reason or (not text and finish_reason in ("SAFETY", "RECITATION")):
                    self.send_json(
                        422,
                        {
                            "error": "Gemini's safety filter blocked this request. If assessing a graphic wound, use the offline red-flag triage and share the photo with your vet.",
                            "blockReason": block_reason or finish_reason,
                        },
                    )
                    return

                if not text:
                    self.send_json(502, {"error": f"Gemini returned an empty response ({finish_reason or 'unknown'}). Please try again."})
                    return

                self.send_json(200, {"text": text, "model": DEFAULT_GEMINI_MODEL, "finishReason": finish_reason})
            except OverflowError as err:
                self.send_json(413, {"error": str(err)}, close_conn=True)
            except Exception as err:
                self.send_json(500, {"error": str(err)})
            finally:
                if cleanup_file_name:
                    delete_gemini_file_async(api_key, cleanup_file_name)
            return

        self.send_json(404, {"error": "Not found"}, close_conn=True)

    def do_DELETE(self):
        path = self.path.split("?", 1)[0]
        if not self.is_authorized():
            self.send_json(401, {"error": "Pairing required", "needsPairing": True}, close_conn=True)
            return
        if path.startswith("/media/"):
            filename = path[len("/media/"):]
            if SAFE_MEDIA_RE.match(filename):
                target = MEDIA_DIR / filename
                if target.exists():
                    target.unlink()
            self.send_json(200, {"ok": True})
            return
        self.send_json(404, {"error": "Not found"})


def main():
    init_db()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    with http.server.ThreadingHTTPServer(("0.0.0.0", PORT), EquiCareHandler) as httpd:
        httpd.daemon_threads = True
        lan_ip = get_lan_ip()
        print("\n==============================================", flush=True)
        print("  EquiCare — Local Equine Health Hub (SQLite)", flush=True)
        print("==============================================", flush=True)
        print(f"  Local URL:    http://localhost:{PORT}", flush=True)
        if lan_ip:
            print(f"  Phone/LAN:    http://{lan_ip}:{PORT}", flush=True)
            print(f"  Phone PIN:    {PAIRING_PIN}  (enter once on mobile)", flush=True)
        print(f"  Data Vault:   {DATA_DIR}", flush=True)
        print("  Press Ctrl+C to stop.\n", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down EquiCare Hub.", flush=True)


if __name__ == "__main__":
    main()

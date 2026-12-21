"""OUR UNIVERSE — loopback-only production server for the local, personal edition."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import mimetypes
import re
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from tools.import_photos import ROOT, Library, decode, read_json, write_bytes, write_json

MIB = 1 << 20
LIMITS = {"/api/config": 6 * MIB, "/api/photo": 80 * MIB, "/api/audio": 80 * MIB}
TYPES = {
    ".mp4": "video/mp4",
    ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json",
    ".html": "text/html; charset=utf-8", ".woff2": "font/woff2", ".webp": "image/webp",
    ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav",
    ".webm": "audio/webm", ".flac": "audio/flac", ".aac": "audio/aac", ".svg": "image/svg+xml",
}
POLICY = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
          "worker-src 'self' blob:; img-src 'self' data: blob:; font-src 'self' data:; "
          "media-src 'self' blob: data:; connect-src 'self' blob:; object-src 'none'; "
          "frame-ancestors 'none'; base-uri 'none'; form-action 'self'")


def audio_extension(body: bytes) -> str:
    if body.startswith(b"RIFF") and body[8:12] == b"WAVE":
        return "wav"
    if body.startswith(b"OggS"):
        return "ogg"
    if body.startswith(b"fLaC"):
        return "flac"
    if body.startswith(b"\x1a\x45\xdf\xa3") and b"webm" in body[:128]:
        return "webm"
    if body[4:8] == b"ftyp":
        return "m4a"
    if body.startswith((b"\xff\xf1", b"\xff\xf9")):
        return "aac"
    if body.startswith(b"ID3") or len(body) > 2 and body[0] == 255 and body[1] & 224 == 224:
        return "mp3"
    raise ValueError("Unsupported audio")


class LocalServer(ThreadingHTTPServer):
    # Never accept a public listen address. Browsers from other origins have no API access.
    allow_reuse_address = False
    request_queue_size = 32

    def __init__(self, port=4173, root=ROOT, dev=False):
        self.init_storage(root, dev)
        super().__init__(("127.0.0.1", port), Handler)

    def init_storage(self, root, dev=False):
        self.library = Library(root)
        self.root = self.library.root
        self.config = self.root / "data" / "config.json"
        self.writes = threading.Lock()
        self.decoders = threading.BoundedSemaphore(2)
        self.dev = dev


class Handler(BaseHTTPRequestHandler):
    server: LocalServer
    server_version = "Universe"
    sys_version = ""
    timeout = 45

    def log_request(self, *args):
        # Do not log potentially identifying media paths.
        pass

    def header(self, code, mime, size, cache="no-store"):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(size))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy", POLICY)

    def reply(self, code, body: bytes, mime="application/json; charset=utf-8"):
        self.header(code, mime, len(body))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def json(self, obj, code=200):
        self.reply(code, json.dumps(obj, ensure_ascii=False, allow_nan=False).encode())

    def error(self, code):
        self.json({"error": code}, code)

    def local(self):
        host = self.headers.get("Host", "").lower()
        port = self.server.server_port
        allowed = {f"127.0.0.1:{port}", f"localhost:{port}"}
        if self.server.dev:
            allowed.update({"localhost:5173", "127.0.0.1:5173"})
        if host not in allowed or self.headers.get("Sec-Fetch-Site") == "cross-site":
            return False
        origin = self.headers.get("Origin")
        if origin is None:
            return self.command in ("GET", "HEAD")
        return origin in {"http://" + h for h in allowed}

    def route(self):
        return unquote(urlsplit(self.path).path)

    def stream(self, path: Path, cache=False):
        if not path.is_file():
            return self.error(404)
        mime = TYPES.get(path.suffix) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        with path.open("rb") as f:
            size = path.stat().st_size
            first, last = 0, size - 1
            requested = self.headers.get("Range")
            if requested:
                bounds = re.fullmatch(r"bytes=(\d{0,15})-(\d{0,15})", requested)
                if not bounds or bounds.groups() == ("", ""):
                    return self.error(416)
                start, end = bounds.groups()
                if start:
                    first = int(start)
                    if end:
                        last = min(last, int(end))
                else:
                    first = max(0, size - int(end))
                if first > last:
                    return self.error(416)
            length = last - first + 1
            self.header(206 if requested else 200, mime, length,
                        "private, max-age=604800, immutable" if cache else "no-cache")
            self.send_header("Accept-Ranges", "bytes")
            if requested:
                self.send_header("Content-Range", f"bytes {first}-{last}/{size}")
            self.end_headers()
            if self.command != "HEAD":
                f.seek(first)
                while length:
                    block = f.read(min(length, 128 * 1024))
                    if not block:
                        break
                    self.wfile.write(block)
                    length -= len(block)

    def full(self, key):
        lib = self.server.library
        if key not in lib.entries:
            return self.error(404)
        # Render at native dimensions and normalize orientation without copying camera
        # metadata. A portable build, or a removed original, uses the large WebP.
        with self.server.decoders:
            try:
                source = lib.source(key)
                if source:
                    pic = decode(source, preview=False)[0]
                    buf = io.BytesIO()
                    pic.save(buf, "JPEG", quality=95, subsampling=0)
                    return self.reply(200, buf.getbuffer(), "image/jpeg")
            except (ImportError, ValueError, OSError) as exc:
                if isinstance(exc, ConnectionError):
                    raise
            self.stream(self.server.root / "media" / "photos" / f"{key}.webp")

    def get_resource(self, route):
        root = self.server.root
        if route == "/api/catalog":
            return self.json(self.server.library.pictures())
        if route == "/api/videos":
            return self.json(read_json(root / "data" / "videos.json", []))
        if route == "/api/config":
            return self.json(read_json(self.server.config, {}))
        full = re.fullmatch(r"/api/full/([a-f0-9]{64})", route)
        if full:
            return self.full(full.group(1))
        if route.startswith("/media/"):
            if not re.fullmatch(r"/media/(?:(?:photos|thumbs|posters)/[a-f0-9]{64}\.webp|"
                                r"videos/[a-f0-9]{64}\.mp4|"
                                r"audio/[a-f0-9]{64}\.(?:mp3|wav|ogg|webm|flac|m4a|aac))", route):
                return self.error(404)
            base = (root / "media").resolve()
            path = (root / route[1:]).resolve()
        else:
            if route == "/":
                route = "/index.html"
            if not re.fullmatch(r"/[A-Za-z0-9_./@+-]+", route) or any(
                    name.startswith(".") for name in route.split("/")):
                return self.error(404)
            base = (root / "dist").resolve()
            path = (base / route[1:]).resolve()
        if not base.is_relative_to(root) or not path.is_relative_to(base):
            return self.error(404)
        self.stream(path, cache=route.startswith(("/assets/", "/media/")))

    def change(self, route):
        if (self.command, route) not in {("PUT", "/api/config"), ("POST", "/api/photo"),
                                          ("POST", "/api/audio")}:
            return self.error(404)
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or self.headers.get("Transfer-Encoding"):
            return self.error(400)
        if length > LIMITS[route]:
            return self.error(413)
        with self.server.writes:
            data = self.rfile.read(length)
            if len(data) != length:
                return self.error(400)
            if route == "/api/config":
                value = json.loads(data)
                if not isinstance(value, dict):
                    return self.error(400)
                write_json(self.server.config, value)
                return self.json(value)
            if route == "/api/audio":
                ext = audio_extension(data)
                url = f"/media/audio/{hashlib.sha256(data).hexdigest()}.{ext}"
                write_bytes(self.server.root / url[1:], data)
                return self.json({"url": url})
            try:
                item = self.server.library.upload(data)
            except ImportError:
                return self.error(503)
            except Exception:
                return self.error(422)
            self.json(item)

    def dispatch(self):
        try:
            if not self.local():
                return self.error(403)
            if self.command in ("GET", "HEAD"):
                self.get_resource(self.route())
            else:
                self.change(self.route())
        except (ConnectionError, TimeoutError):
            return
        except (ValueError, RecursionError, UnicodeError):
            self.error(400)
        except OSError:
            self.error(500)

    do_GET = do_HEAD = do_POST = do_PUT = dispatch


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--dev", action="store_true", help="Trust the local Vite proxy on port 5173")
    parser.add_argument("--open", action="store_true", help="Open the local application in the default browser")
    parser.add_argument("--scan", action="store_true", help="Update the catalogue before serving")
    args = parser.parse_args()
    with LocalServer(args.port, dev=args.dev) as server:
        if args.scan:
            server.library.scan()
        address = f"http://127.0.0.1:{server.server_port}/"
        print(f"OUR UNIVERSE  {address}  (Ctrl+C to stop)", flush=True)
        if args.open:
            webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

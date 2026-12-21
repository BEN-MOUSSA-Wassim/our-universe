"""Build the local photo library. Keep source paths and originals outside the web root."""
from __future__ import annotations

import hashlib
import json
import os
import stat
import sys
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXTENSIONS = {".jpg", ".jpeg", ".webp", ".png", ".heic", ".heif"}
IGNORED = {"node_modules", "dist", "src", "data", "media", "tools", "public",
           "venv", "tests", "coverage", "test-results", "playwright-report", "__pycache__"}


def linked(p: Path) -> bool:
    """Also exclude Windows directory junctions."""
    return p.is_symlink() or bool(getattr(p.lstat(), "st_file_attributes", 0)
                                  & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def read_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text("utf-8"))


def write_bytes(path: Path, data: bytes):
    """Only replace a generated file once its replacement is fully written."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
        tmp = Path(out.name)
        try:
            out.write(data)
            out.close()
            os.replace(tmp, path)
        finally:
            out.close()
            tmp.unlink(missing_ok=True)


def write_json(path: Path, data):
    write_bytes(path, (json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n").encode())


def digest(path: Path) -> str:
    sha = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            sha.update(chunk)
    return sha.hexdigest()


@lru_cache(maxsize=1)
def imaging():
    from PIL import Image, ImageOps
    try:
        from pillow_heif import register_heif_opener
        register_heif_opener()
    except ImportError:
        pass
    return Image, ImageOps


def capture_time(image):
    """Take camera time as recorded, without inferring a time zone or using file mtimes."""
    try:
        exif = image.getexif()
        ifd = exif.get_ifd(0x8769)
        for tag in (36867, 36868):
            value = str(ifd.get(tag) or exif.get(tag) or "").strip(" \x00")
            if value:
                try:
                    return datetime.strptime(value, "%Y:%m:%d %H:%M:%S").isoformat()
                except ValueError:
                    continue
    except (KeyError, ValueError, TypeError, OSError):
        pass
    return None


def decode(path, *, preview: bool):
    Image, ImageOps = imaging()
    with Image.open(path, formats=[f for f in ("JPEG", "PNG", "WEBP", "HEIF") if f in Image.registered_extensions().values()]) as im:
        if im.width * im.height > 85_000_000:
            raise ValueError("Image larger than 85 MP")
        date = capture_time(im)
        width, height = im.size
        if im.getexif().get(274, 1) in (5, 6, 7, 8):
            width, height = height, width
        if preview:
            # Decode large JPEGs at a lower DCT resolution before resampling.
            im.draft("RGB", (2048, 2048))
            im.thumbnail((2048, 2048), Image.Resampling.LANCZOS, reducing_gap=2.0)
        clean = ImageOps.exif_transpose(im)
        if clean.mode != "RGB":
            clean = clean.convert("RGB")
        clean.info.clear()
        return clean, width, height, date


def webp(path, image, quality):
    from io import BytesIO
    out = BytesIO()
    image.save(out, format="WEBP", quality=quality, method=3)
    write_bytes(path, out.getvalue())


class Library:
    def __init__(self, root=ROOT):
        self.root = Path(root).resolve()
        self.private = self.root / "data" / "private"
        self.index = self.private / "index.json"
        self.catalog = self.root / "data" / "catalog.json"
        self.lock = threading.RLock()
        self.entries = {p["id"]: p for p in read_json(self.catalog, [])}
        self.files = read_json(self.index, {})

    def pictures(self):
        with self.lock:
            return sorted(self.entries.values(), key=lambda p: (p.get("date") or "~", p["id"]))

    def commit(self):
        write_json(self.index, self.files)
        write_json(self.catalog, self.pictures())

    def source(self, key: str):
        with self.lock:
            names = [n for n, record in self.files.items() if record["id"] == key]
        for name in names:
            path = self.root / name
            if (path.is_file() and not linked(path) and path.resolve().is_relative_to(self.root)
                    and path.suffix.lower() in EXTENSIONS):
                if digest(path) == key:
                    return path
        return None

    def make(self, path: Path, key: str):
        large = f"/media/photos/{key}.webp"
        small = f"/media/thumbs/{key}.webp"
        if (key in self.entries and (self.root / large[1:]).is_file()
                and (self.root / small[1:]).is_file()):
            return self.entries[key]
        photo, width, height, date = decode(path, preview=True)
        webp(self.root / large[1:], photo, 86)
        photo.thumbnail((448, 448), imaging()[0].Resampling.LANCZOS)
        webp(self.root / small[1:], photo, 80)
        item = {"id": key, "width": width, "height": height, "src": large,
                "thumb": small, "full": f"/api/full/{key}"}
        if date:
            item["date"] = date
        return item

    def candidates(self):
        news = self.root / "media" / "news"
        for base in (self.root, self.private / "uploads", news):
            if not base.is_dir() or linked(base) or not base.resolve().is_relative_to(self.root):
                continue
            if base == news and linked(base.parent):
                continue
            for folder, dirs, files in os.walk(base):
                dirs[:] = sorted(d for d in dirs if d.casefold() not in IGNORED
                                 and not d.startswith(".") and not linked(Path(folder, d)))
                for file in sorted(files):
                    p = Path(folder, file)
                    if p.suffix.casefold() in EXTENSIONS and not linked(p):
                        yield p

    def scan(self, workers=3):
        imaging()
        records, sources = {}, {}
        failed = 0
        for path in self.candidates():
            try:
                name = path.relative_to(self.root).as_posix()
                s = path.stat()
                old = self.files.get(name, {})
                if old.get("size") == s.st_size and old.get("mtime") == s.st_mtime_ns:
                    key = old["id"]
                else:
                    key = digest(path)
                records[name] = dict(id=key, size=s.st_size, mtime=s.st_mtime_ns)
                sources.setdefault(key, path)
            except OSError as exc:
                failed += 1
                print(f"Skipped {path.name}: {exc}", file=sys.stderr)
        print(f"{len(records)} files, {len(sources)} unique, {len(records)-len(sources)} duplicate(s)", flush=True)
        with ThreadPoolExecutor(max_workers=workers) as pool:
            jobs = [(key, pool.submit(self.make, path, key)) for key, path in sources.items()]
            for i, (key, job) in enumerate(jobs, 1):
                try:
                    self.entries[key] = job.result()
                except Exception as exc:
                    failed += 1
                    print(f"Skipped {sources[key].name}: {exc}", file=sys.stderr)
                if i % 10 == 0:
                    print(f"Processed {i}/{len(jobs)}", flush=True)
        # A portable copy may only contain processed images. Keep those across runs.
        self.files = {name: row for name, row in records.items() if row["id"] in self.entries}
        self.entries = {k: p for k, p in self.entries.items()
                        if (self.root / f"media/photos/{k}.webp").is_file()
                        and (self.root / f"media/thumbs/{k}.webp").is_file()}
        # Preserve album membership in the portable edition, without publishing paths.
        for name, row in self.files.items():
            if name.startswith("media/news/") and row["id"] in self.entries:
                self.entries[row["id"]]["news"] = True
        self.commit()
        print(f"{len(self.entries)} memories in data/catalog.json, {failed} skipped", flush=True)
        from tools.import_videos import scan_videos
        return failed + scan_videos(self.root)

    def upload(self, raw: bytes):
        key = hashlib.sha256(raw).hexdigest()
        with self.lock:
            if key in self.entries and self.source(key):
                return self.entries[key]
            # Validate and process before writing the original to private storage.
            from io import BytesIO
            obj = BytesIO(raw)
            with imaging()[0].open(obj) as im:
                ext = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp", "HEIF": "heic"}.get(im.format)
                if not ext:
                    raise ValueError("Unsupported format")
            obj.seek(0)
            item = self.make(obj, key)
            path = self.private / "uploads" / f"{key}.{ext}"
            if not path.exists():
                write_bytes(path, raw)
            s = path.stat()
            self.files[path.relative_to(self.root).as_posix()] = dict(id=key, size=s.st_size, mtime=s.st_mtime_ns)
            self.entries[key] = item
            self.commit()
            return item


if __name__ == "__main__":
    sys.path.insert(0, str(ROOT))
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="backslashreplace")
        sys.stderr.reconfigure(errors="backslashreplace")
    sys.exit(Library().scan())

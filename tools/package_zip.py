"""Prepare the private, transferable edition from a local production build."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import stat
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "OUR-UNIVERSE.zip"
BASE = {
    ".gitignore", "AGENTS.md", "README.md", "index.html", "package.json",
    "package-lock.json", "tsconfig.json", "vite.config.ts", "server.py",
    "gateway.py", "tools/import_photos.py", "tools/package_zip.py", "requirements.txt",
    "tools/import_videos.py", "data/videos.json",
    "install.bat", "start.bat", "build.bat", "src/main.tsx", "src/copy.ts",
    "docs/HTTPS.md", "docs/MAP.md", "docs/TESTS.md", "docs/CREDITS.md", "tests/test_gateway.py",
    "tests/test_server.py", "tests/browser.mjs", "dist/index.html", "data/catalog.json",
    "tools/compose.py", "tools/mix_dedications.py", "tools/gift_zip.py", "tools/cover.mjs",
}
ART = {
    "icon-192.png", "icon-512.png", "manifest.webmanifest", "orbit.svg", "portrait.png",
    "sky.png", "square.png", "sw.js", "world.json", "winter-2027.webp", "winter-portrait.webp",
}
ART.update(f"dedications/{kind}-{i}.mp3" for kind in ("voice","music","mix") for i in range(1,4))
DIRECTORIES = {
    "src": {".tsx", ".ts", ".css"},
    "tests": {".mjs", ".py", ".ts"},
    "docs": {".md", ".txt"},
    "dist/assets": {".js", ".css", ".woff2", ".woff", ".ttf", ".svg"},
}


def safe_path(item: str) -> Path:
    """Reject links (including Windows junctions) rather than following them."""
    path = ROOT / item
    for part in path.relative_to(ROOT).parts:
        if part in {".", ".."} or ":" in part:
            raise ValueError(f"Unexpected path: {item}")
    node = path
    while node != ROOT:
        if node.is_symlink() or getattr(node.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            raise ValueError(f"Link or junction rejected: {item}")
        node = node.parent
    if not path.resolve().is_relative_to(ROOT) or not path.is_file():
        raise ValueError(f"Invalid file: {item}")
    return path


def validate_webp(data: bytes) -> None:
    """Our RGB derivatives have a single image payload and no metadata chunks."""
    if (len(data) < 20 or data[:4] != b"RIFF" or data[8:12] != b"WEBP"
            or int.from_bytes(data[4:8], "little") + 8 != len(data)
            or data[12:16] not in {b"VP8 ", b"VP8L"}):
        raise ValueError("Expected a WebP photograph with no metadata. Check the catalogue.")
    size = int.from_bytes(data[16:20], "little")
    if size + size % 2 + 20 != len(data):
        raise ValueError("Additional chunks detected in a WebP photograph.")


def photo_paths() -> set[str]:
    rows = json.loads(safe_path("data/catalog.json").read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("Invalid catalogue.")
    files = set()
    for entry in rows:
        key = entry["id"]
        large = f"media/photos/{key}.webp"
        thumb = f"media/thumbs/{key}.webp"
        if (not re.fullmatch(r"[0-9a-f]{64}", key) or large in files
                or entry["src"] != "/" + large or entry["thumb"] != "/" + thumb
                or entry["full"] != "/api/full/" + key
                or not isinstance(entry["width"], int) or not isinstance(entry["height"], int)
                or set(entry) - {"src", "thumb", "full", "id", "width", "height", "date", "news"}
                or ("news" in entry and entry["news"] is not True)
                or ("date" in entry and not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", entry["date"]))):
            raise ValueError("Unexpected metadata or duplicate photo in data/catalog.json.")
        for item in (large, thumb):
            validate_webp(safe_path(item).read_bytes())
            files.add(item)
    return files


def video_paths() -> set[str]:
    rows = json.loads(safe_path("data/videos.json").read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("Invalid video catalogue.")
    files = set()
    for entry in rows:
        key = entry["id"]
        movie = f"media/videos/{key}.mp4"
        poster = f"media/posters/{key}.webp"
        duration = entry["duration"]
        if (not re.fullmatch(r"[a-f0-9]{64}", key) or movie in files
                or set(entry) != {"id", "src", "poster", "duration"}
                or entry["src"] != "/" + movie or entry["poster"] != "/" + poster
                or type(duration) not in (int, float) or not math.isfinite(duration) or duration <= 0):
            raise ValueError("Unexpected video metadata or duplicate.")
        validate_webp(safe_path(poster).read_bytes())
        with safe_path(movie).open("rb") as stream:
            first = stream.read(1024 * 1024)
            if first[4:8] != b"ftyp" or b"moov" not in first:
                raise ValueError("Expected a fast-start MP4.")
            checksum = hashlib.sha256(first)
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                checksum.update(chunk)
            if checksum.hexdigest() == key:
                raise ValueError("Refusing to include a raw source video.")
        files.update((movie, poster))
    return files


def inventory() -> list[str]:
    names = BASE | photo_paths() | video_paths()
    names.update(f"{directory}/{name}" for directory in ("public", "dist") for name in ART)
    for folder, dirs, files in os.walk(ROOT / "docs/licenses"):
        for child in [Path(folder), *(Path(folder) / d for d in dirs)]:
            if child.is_symlink() or getattr(child.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                raise ValueError("Unexpected link in docs/licenses.")
        for file in files:
            item = Path(folder) / file
            if item.suffix.lower() in {".md", ".txt", ".license"} or file.lower() in {"license", "licence", "copying", "notice"}:
                names.add(item.relative_to(ROOT).as_posix())
    for directory, formats in DIRECTORIES.items():
        # Only collect files in the specified directory, never unrelated subfolders.
        for item in (ROOT / directory).iterdir():
            if item.suffix.lower() in formats and not item.name.startswith(".") and item.is_file():
                names.add(item.relative_to(ROOT).as_posix())
    if not any(item.startswith("dist/assets/") and item.endswith(".js") for item in names):
        raise ValueError("A production build is required. Run build.bat.")
    if not any(item.startswith("docs/licenses/") for item in names):
        raise ValueError("Third-party licenses are missing from docs/licenses/.")
    for item in sorted(names):
        safe_path(item)
    return sorted(names)


def package(names: list[str]) -> None:
    # Replace a previous release only after the new archive has passed its CRC test.
    with NamedTemporaryFile(dir=ROOT, suffix=".tmp", delete=False) as tmp:
        path = Path(tmp.name)
    try:
        with ZipFile(path, "w", compression=ZIP_DEFLATED, compresslevel=6) as out:
            for item in names:
                src = safe_path(item)
                method = ZIP_STORED if src.suffix in {".webp", ".png", ".woff2", ".mp3", ".mp4"} else ZIP_DEFLATED
                out.write(src, item, compress_type=method)
        with ZipFile(path) as archive:
            if archive.namelist() != names or archive.testzip() is not None:
                raise ValueError("Could not verify the new ZIP.")
        os.replace(path, TARGET)
        print(f"{TARGET.name} | {TARGET.stat().st_size:,} bytes")
    finally:
        path.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify files without creating an archive")
    args = parser.parse_args()
    files = inventory()
    photos = sum(item.startswith("media/photos/") for item in files)
    clips = sum(item.startswith("media/videos/") for item in files)
    print(f"{len(files)} files | {photos} optimized photographs | {clips} videos")
    print("Private material: the ZIP contains photos, capture times and videos. It is not encrypted.")
    if not args.check:
        package(files)

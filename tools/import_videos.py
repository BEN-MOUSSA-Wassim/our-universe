"""Import local MP4s from media/news without exposing originals or their paths."""
from __future__ import annotations

import io
import math
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from tools.import_photos import digest, imaging, linked, read_json, webp, write_json


def _ffmpeg():
    try:
        from imageio_ffmpeg import get_ffmpeg_exe
        return get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        binary = shutil.which("ffmpeg")
        if not binary:
            raise FileNotFoundError("FFmpeg unavailable")
        return binary


def _run(binary, source, *args, seek=None):
    command = [binary, "-nostdin", "-hide_banner", "-nostats", "-y",
               "-protocol_whitelist", "file", "-f", "mov"]
    if seek is not None:
        command.extend(["-ss", str(seek)])
    command.extend(["-i", str(source), *args])
    return subprocess.run(command, capture_output=True, check=True, timeout=1800,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def _convert(source, movie, poster):
    binary = _ffmpeg()
    # Select only the first real video and optional audio. Drop chapters, data
    # streams, file/track tags and H.264 supplemental data from the camera.
    streams = ["-map", "0:V:0", "-map", "0:a:0?", "-map_metadata", "-1",
               "-map_metadata:s", "-1", "-map_chapters", "-1", "-fflags", "+bitexact"]
    probe = _run(binary, source, *streams, "-c", "copy", "-t", "0", "-f", "null", "-")
    tracks = probe.stderr.rsplit(b"Output #0", 1)[-1]
    compatible = (re.search(rb"Video: h264\b[^\n]*\byuv420p\b", tracks)
                  and (b"Audio:" not in tracks or b"Audio: aac" in tracks))
    output = ["-bsf:v", "filter_units=remove_types=6", "-movflags", "+faststart", str(movie)]
    if compatible:
        try:
            _run(binary, source, *streams, "-c", "copy", *output)
        except subprocess.CalledProcessError:
            compatible = False
    if not compatible:
        _run(binary, source, *streams, "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-preset", "veryfast", "-crf", "19",
             "-c:a", "aac", "-b:a", "160k", *output)

    # PPM transfers pixels only. A very short movie may have no frame at 0.5 s.
    for seek in (0.5, 0):
        frame = _run(binary, movie, "-frames:v", "1", "-an", "-vf",
                     "scale='min(720,iw)':'min(720,ih)':force_original_aspect_ratio=decrease",
                     "-c:v", "ppm", "-f", "image2pipe", "pipe:1", seek=seek)
        if frame.stdout:
            break
    duration = re.search(rb"Duration: (\d+):(\d+):([\d.]+)", frame.stderr)
    if not duration:
        raise ValueError("Missing duration")
    hours, minutes, seconds = map(float, duration.groups())
    seconds += 3600 * hours + 60 * minutes
    if not math.isfinite(seconds) or seconds <= 0:
        raise ValueError("Invalid duration")
    with imaging()[0].open(io.BytesIO(frame.stdout), formats=["PPM"]) as image:
        image.info.clear()
        webp(poster, image, 84)
    return seconds


def _sources(folder):
    if not folder.is_dir() or linked(folder):
        return
    for base, dirs, files in os.walk(folder):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and not linked(Path(base, d)))
        for name in sorted(files):
            path = Path(base, name)
            if path.suffix.casefold() == ".mp4" and not linked(path) and path.is_file():
                yield path


def scan_videos(root: Path) -> int:
    """Add new videos, keeping portable entries even without source files."""
    media = Path(root) / "media"
    movies, posters = media / "videos", media / "posters"
    catalog = Path(root) / "data" / "videos.json"
    for location in (media, movies, posters, catalog.parent, catalog):
        if os.path.lexists(location) and linked(location):
            return 1
    previous = read_json(catalog, [])
    entries = {item["id"]: item for item in previous}
    failures = 0
    for source in _sources(media / "news"):
        try:
            key = digest(source)
            movie = movies / f"{key}.mp4"
            poster = posters / f"{key}.webp"
            if any(os.path.lexists(p) and linked(p) for p in (movie, poster)):
                raise ValueError("Linked output")
            if key in entries and all(p.is_file() and p.stat().st_size for p in (movie, poster)):
                continue
            movies.mkdir(parents=True, exist_ok=True)
            posters.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory(dir=movies) as tmp:
                video, cover = Path(tmp, "movie.mp4"), Path(tmp, "cover.webp")
                duration = _convert(source, video, cover)
                os.replace(video, movie)
                os.replace(cover, poster)
            entries[key] = {"id": key, "src": f"/media/videos/{movie.name}",
                            "poster": f"/media/posters/{poster.name}", "duration": duration}
        except (OSError, ValueError, subprocess.SubprocessError) as error:
            failures += 1
            print(f"MP4 import failed ({type(error).__name__}).")
    result = list(entries.values())
    if result != previous or not catalog.exists():
        write_json(catalog, result)
    return failures

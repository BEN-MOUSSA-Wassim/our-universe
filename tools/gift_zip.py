"""Build a standalone audio gift from the mastered album, its tracks and the poems."""
import argparse
import json
import re
from tempfile import NamedTemporaryFile
from unicodedata import category, normalize
from zipfile import ZipFile

from package_zip import ROOT, safe_path


def poems() -> bytes:
    source = safe_path("src/giftText.ts").read_text(encoding="utf-8")
    pieces = source.split("export const pieces", 1)[1]
    tracks = re.findall(
        r"title:\s*'([^']+)',\s*music:\s*'([^']+)',[^}]*?lines:\s*(\[[^\]]+\])",
        pieces,
    )
    if len(tracks) != 3:
        raise ValueError("Expected three poems in src/giftText.ts")

    paragraphs = ["إلى ياسمين\nثلاث قصائد لكِ وحدكِ"]
    songs = []
    for number, (title, song, raw) in enumerate(tracks, start=1):
        lines = json.loads(raw)
        body = "\n".join(lines)
        plain = "".join(c for c in normalize("NFD", body) if category(c) != "Mn")
        if len(lines) != 6 or "ياسمين" not in plain or re.search(r"[{}�]", body):
            raise ValueError(f"Check the dedication in poem {number}")
        paragraphs.append(f"✦  {number}  ·  {title}\n\n{body}")
        songs.append(f"{number}  ·  {song}")
    paragraphs += [
        "بكلّ الحبّ،\nوسيم",
        "ألحان القصائد\n" + "\n".join(songs),
        "الإلقاء بصوت اصطناعيّ.",
    ]
    text = "\n\n\n".join(paragraphs) + "\n"
    return text.replace("\n", "\r\n").encode("utf-8-sig")


def decorate(lyrics: bytes):
    """Add Arabic ID3 and the app artwork, without re-encoding any sound."""
    from mutagen.mp3 import MP3
    from mutagen.id3 import APIC, TALB, TIT2, TPE1, USLT
    album = safe_path("Pour-Yesmine.mp3")
    sleeve = safe_path(".runtime/sleeve.jpg")
    with NamedTemporaryFile(dir=ROOT, suffix=".mp3", delete=False) as tmp:
        pending = ROOT / tmp.name
    try:
        pending.write_bytes(album.read_bytes())
        track = MP3(pending)
        if track.tags is None:
            track.add_tags()
        track.tags.clear()
        track.tags.add(TIT2(encoding=1, text="إلى ياسمين — ثلاث قصائد لكِ وحدكِ"))
        track.tags.add(TALB(encoding=1, text="OUR UNIVERSE — عالمنا الخاص"))
        track.tags.add(TPE1(encoding=1, text="إهداء من وسيم"))
        track.tags.add(USLT(encoding=1, lang="ara", desc="", text=lyrics.decode("utf-8-sig")))
        track.tags.add(APIC(encoding=0, mime="image/jpeg", type=3, desc="", data=sleeve.read_bytes()))
        track.save(v2_version=3)
        check = MP3(pending)
        if (check.tags.getall("APIC")[0].data != sleeve.read_bytes()
                or "ياسمين" not in str(check.tags["TIT2"])
                or check.tags.getall("USLT")[0].text != lyrics.decode("utf-8-sig")
                or abs(check.info.length - MP3(album).info.length) > .01):
            raise ValueError("Invalid audio tags")
        pending.replace(album)
    finally:
        pending.unlink(missing_ok=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cover",action="store_true",help="Use tools/cover.mjs artwork and mutagen to tag the album")
    args=parser.parse_args()
    files = {"Pour-Yesmine.mp3": safe_path("Pour-Yesmine.mp3")}
    for kind, folder in (("mix", "Poemes-en-musique"), ("voice", "Voix"), ("music", "Instrumentaux")):
        for index in range(1, 4):
            name = f"{kind}-{index}.mp3"
            files[f"{folder}/{name}"] = safe_path(f"public/dedications/{name}")
    for index in range(2):
        take = f".runtime/reading{index}.mp3"
        if (ROOT / take).is_file():
            files[f"Prises/Prise-{index+1}.mp3"] = safe_path(take)

    booklet = poems()
    if args.cover:
        decorate(booklet)
        files["Pochette.jpg"] = safe_path(".runtime/sleeve.jpg")
    target = ROOT / "Cadeaux-Yesmine.zip"
    with NamedTemporaryFile(dir=ROOT, suffix=".zip", delete=False) as tmp:
        pending = ROOT / tmp.name
    try:
        with ZipFile(pending, "w") as archive:
            archive.writestr("Pour-Yesmine.txt", booklet)
            for name, path in files.items():
                archive.write(path, name)
        with ZipFile(pending) as archive:
            if archive.testzip() or len(archive.namelist()) != len(files) + 1:
                raise ValueError("Invalid audio archive")
        (ROOT / "Pour-Yesmine.txt").write_bytes(booklet)
        pending.replace(target)
        print(f"{target.name}: {len(files)+1} files including one UTF-8 booklet, CRC OK")
    finally:
        pending.unlink(missing_ok=True)


if __name__ == "__main__":
    main()

"""Integration tests use only disposable, synthetic media and a loopback port."""
import hashlib
import io
import json
import shutil
import tempfile
import threading
import unittest
import wave
from http.client import HTTPConnection
from pathlib import Path

from PIL import Image

from server import LocalServer
from tools.import_photos import Library


def fixture(fmt="JPEG", recorded=True):
    image = Image.new("RGB", (2100, 1200), "#291B45")
    out = io.BytesIO()
    exif = Image.Exif()
    if recorded:
        exif[274] = 6
        exif[0x8769] = {36867: "2024:02:29 19:07:03"}
        exif[0x8825] = {1: "N", 3: "E", 18: "private-test-position"}
    image.save(out, fmt, exif=exif)
    return out.getvalue()


def audio():
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, 44100, 0, "NONE", ""))
        wav.writeframes(b"\x00\x00" * 100)
    return buf.getvalue()


class TemporaryLibrary(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / "dist").mkdir()
        (self.root / "dist/index.html").write_text("<html></html>", encoding="utf-8")

    def test_recursive_scan_and_duplicates(self):
        (self.root / "album/nested").mkdir(parents=True)
        raw = fixture()
        (self.root / "original.jpg").write_bytes(raw)
        (self.root / "album/nested/copy.JPEG").write_bytes(raw)
        (self.root / "album/no-date.PNG").write_bytes(fixture("PNG", False))
        (self.root / "dist/icon.png").write_bytes(fixture("PNG"))
        library = Library(self.root)
        self.assertEqual(library.scan(), 0)
        found = library.pictures()
        self.assertEqual(len(found), 2)
        self.assertEqual(found[0]["date"], "2024-02-29T19:07:03")
        self.assertNotIn("date", found[1])
        self.assertEqual(found[0]["width"], 1200)
        self.assertEqual(found[0]["height"], 2100)
        self.assertEqual(found[0]["id"], hashlib.sha256(raw).hexdigest())
        self.assertEqual((self.root / "original.jpg").read_bytes(), raw)
        self.assertNotIn("original", library.catalog.read_text(encoding="utf-8"))
        for prop, max_size in [("src", 2048), ("thumb", 448)]:
            path = self.root / found[0][prop].lstrip("/")
            with Image.open(path) as small:
                self.assertEqual(small.height, max_size)
                self.assertFalse(small.getexif())
            self.assertNotIn(b"private-test-position", path.read_bytes())
        before = path.stat().st_mtime_ns
        self.assertEqual(Library(self.root).scan(), 0)
        self.assertEqual(path.stat().st_mtime_ns, before)

    def test_news_scan_preserves_old_ids_and_ignores_other_media(self):
        (self.root / "original.jpg").write_bytes(fixture())
        library = Library(self.root)
        self.assertEqual(library.scan(), 0)
        old, = library.pictures()
        news = self.root / "media/news"
        (news / "nested").mkdir(parents=True)
        fresh = fixture("JPEG", False)
        direct = fixture("PNG", False)
        (news / "nested/personal.JPEG").write_bytes(fresh)
        (news / "nested/copy.jpg").write_bytes(fresh)
        (news / "direct.png").write_bytes(direct)
        (self.root / "media/ignored.png").write_bytes(fixture("PNG"))
        fresh_id = hashlib.sha256(fresh).hexdigest()
        direct_id = hashlib.sha256(direct).hexdigest()
        for _ in range(2):
            library = Library(self.root)
            self.assertEqual(library.scan(), 0)
            items = library.pictures()
            self.assertCountEqual([p["id"] for p in items], [old["id"], fresh_id, direct_id])
            self.assertIn(old, items)
            self.assertFalse(old.get("news"))
            for added in items:
                if added["id"] != old["id"]:
                    self.assertIs(added["news"], True)
                    self.assertNotIn("date", added)
            self.assertNotIn("personal", library.catalog.read_text(encoding="utf-8"))
        self.assertEqual((news / "nested/personal.JPEG").read_bytes(), fresh)
        self.assertEqual((news / "nested/copy.jpg").read_bytes(), fresh)
        self.assertEqual((news / "direct.png").read_bytes(), direct)

    def test_portable_catalog_survives_rescan(self):
        library = Library(self.root)
        uploaded = library.upload(fixture("WEBP", False))
        self.assertEqual(library.scan(), 0)
        self.assertEqual(library.pictures(), [uploaded])
        with tempfile.TemporaryDirectory() as portable:
            root = Path(portable)
            shutil.copytree(self.root / "media", root / "media")
            (root / "data").mkdir()
            shutil.copyfile(library.catalog, root / "data/catalog.json")
            moved = Library(root)
            self.assertEqual(moved.scan(), 0)
            self.assertIsNone(moved.source(uploaded["id"]))
            self.assertEqual(moved.pictures(), [uploaded])

    def test_optional_heic_decoder(self):
        try:
            import pillow_heif
        except ImportError:
            self.skipTest("Install pillow-heif to run this optional conversion test")
        pillow_heif.register_heif_opener()
        raw = io.BytesIO()
        Image.new("RGB", (64, 32)).save(raw, format="HEIF")
        item = Library(self.root).upload(raw.getvalue())
        self.assertEqual((item["width"], item["height"]), (64, 32))


class ServerCase(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / "dist").mkdir()
        (self.root / "dist/index.html").write_text("<html></html>", encoding="utf-8")

    def serve(self):
        self.server = LocalServer(port=0, root=self.root)
        thread = threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": 0.03})
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def request(self, method, path, body=None, **headers):
        conn = HTTPConnection("127.0.0.1", self.server.server_port, timeout=30)
        if method not in ("GET", "HEAD"):
            headers.setdefault("Origin", f"http://127.0.0.1:{self.server.server_port}")
        try:
            conn.request(method, path, body, headers)
            resp = conn.getresponse()
            return resp.status, resp.read(), resp.headers
        finally:
            conn.close()


class API(ServerCase):
    def setUp(self):
        super().setUp()
        self.serve()

    def test_no_videos(self):
        status, body, _ = self.request("GET", "/api/videos")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), [])

    def test_private_files_are_unreachable(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")
        self.assertEqual(self.request("GET", "/", Host="external.invalid")[0], 403)
        self.assertEqual(self.request("GET", "/", Origin="null")[0], 403)
        self.assertEqual(self.request("GET", "/", **{"Sec-Fetch-Site": "cross-site"})[0], 403)
        self.assertEqual(self.request("PUT", "/api/config", b"{}", Origin="https://external.invalid")[0], 403)
        for route in ("/data/catalog.json", "/data/private/index.json", "/server.py",
                      "/media/../index.html", "/%2e%2e/server.py", "/dist/../index.html",
                      "/media/%2e%2e%5Cdata/config.json", "/api/full/noid"):
            self.assertEqual(self.request("GET", route)[0], 404, route)
        status, body, headers = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn("script-src 'self'", headers["Content-Security-Policy"])
        self.assertEqual(headers["Cross-Origin-Resource-Policy"], "same-origin")
        self.assertIsNone(headers.get("Access-Control-Allow-Origin"))
        self.assertEqual(self.request("HEAD", "/")[1], b"")

    def test_configuration_persists_and_invalid_writes_are_rejected(self):
        obj = {"letter": "حكايتنا مستمرة", "games": [2, 4]}
        self.assertEqual(self.request("GET", "/api/config")[1], b"{}")
        self.assertEqual(self.request("PUT", "/api/config", json.dumps(obj).encode())[0], 200)
        for raw in (b"", b"[]", b"not json", b'{"v": NaN}'):
            self.assertEqual(self.request("PUT", "/api/config", raw)[0], 400)
        self.assertEqual(json.loads(self.request("GET", "/api/config")[1]), obj)
        self.assertEqual(json.loads(self.server.config.read_text(encoding="utf-8")), obj)

    def test_audio_ranges(self):
        raw = audio()
        status, body, _ = self.request("POST", "/api/audio", raw)
        self.assertEqual(status, 200)
        url = json.loads(body)["url"]
        for spec, expected in (("bytes=0-3", raw[:4]), ("bytes=4-", raw[4:]), ("bytes=-3", raw[-3:])):
            status, chunk, headers = self.request("GET", url, Range=spec)
            self.assertEqual((status, chunk), (206, expected))
            self.assertEqual(headers["Content-Type"], "audio/wav")
        self.assertEqual(self.request("GET", url, Range="bytes=4000-")[0], 416)
        self.assertEqual(self.request("POST", "/api/audio", b"<svg/>")[0], 400)

    def test_upload_duplicate_original_and_portable_fallback(self):
        self.assertEqual(self.request("POST", "/api/photo", b"invalid")[0], 422)
        raw = fixture()
        result = self.request("POST", "/api/photo", raw)
        self.assertEqual(result[0], 200)
        item = json.loads(result[1])
        self.assertEqual(self.request("POST", "/api/photo", raw)[1], result[1])
        self.assertEqual(json.loads(self.request("GET", "/api/catalog")[1]), [item])
        status, body, headers = self.request("GET", item["full"])
        self.assertEqual(status, 200)
        self.assertEqual(headers["Content-Type"], "image/jpeg")
        self.assertNotIn(b"private-test-position", body)
        with Image.open(io.BytesIO(body)) as photo:
            self.assertEqual(photo.size, (1200, 2100))
            self.assertFalse(photo.getexif())
        self.server.library.files.clear()
        self.assertEqual(self.request("GET", item["full"])[1], self.request("GET", item["src"])[1])


class VideoAPI(ServerCase):
    def test_video_catalog_and_seeking_without_access_to_originals(self):
        # Synthetic container bytes suffice for HTTP tests. No codec is required.
        raw = b"\x00\x00\x00\x14ftypisom\x00\x00\x02\x00isom" + bytes(range(256))
        key = hashlib.sha256(raw).hexdigest()
        clip = {"id": key, "src": f"/media/videos/{key}.mp4",
                "poster": f"/media/posters/{key}.webp", "duration": 1.5}
        poster = fixture("WEBP", False)
        for folder in ("data", "media/news", "media/videos", "media/posters"):
            (self.root / folder).mkdir(parents=True)
        (self.root / "data/videos.json").write_text(json.dumps([clip]), encoding="utf-8")
        (self.root / clip["src"].lstrip("/")).write_bytes(raw)
        (self.root / clip["poster"].lstrip("/")).write_bytes(poster)
        (self.root / f"media/news/{key}.mp4").write_bytes(b"private movie")
        (self.root / "media/news/original.jpg").write_bytes(fixture())
        self.serve()
        status, body, _ = self.request("GET", "/api/videos")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), [clip])
        for path in ("/data/videos.json", f"/media/news/{key}.mp4", "/media/news/original.jpg"):
            self.assertEqual(self.request("GET", path)[0], 404, path)
        status, body, headers = self.request("GET", clip["poster"])
        self.assertEqual((status, body), (200, poster))
        self.assertEqual(headers["Content-Type"], "image/webp")
        status, body, headers = self.request("HEAD", clip["src"])
        self.assertEqual((status, body), (200, b""))
        self.assertEqual(int(headers["Content-Length"]), len(raw))
        self.assertEqual(self.request("GET", clip["src"])[:2], (200, raw))
        for spec, start, end in (("0-11", 0, 11), ("42-", 42, len(raw)-1),
                                 ("-5", len(raw)-5, len(raw)-1)):
            status, chunk, headers = self.request("GET", clip["src"], Range=f"bytes={spec}")
            self.assertEqual((status, chunk), (206, raw[start:end+1]))
            self.assertEqual(headers["Content-Type"], "video/mp4")
            self.assertEqual(headers["Content-Range"], f"bytes {start}-{end}/{len(raw)}")
        self.assertEqual(self.request("GET", clip["src"], Range=f"bytes={len(raw)}-")[0], 416)


if __name__ == "__main__":
    unittest.main()

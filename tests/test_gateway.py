"""Exercise the HTTPS gateway on an ephemeral loopback port and temporary certificate."""
import base64
import secrets
import shutil
import ssl
import subprocess
import tempfile
import threading
import unittest
from http.client import HTTPSConnection
from pathlib import Path

from gateway import Access, PrivateServer, check_bind, check_host


class AccessTests(unittest.TestCase):
    def test_explicit_address_and_account(self):
        for address in ("0.0.0.0", "255.255.255.255", "2001:db8::1", "192.0.2.1"):
            with self.assertRaises(ValueError):
                check_bind(address)
        for host in ("", "host/x", "name:80", "http://name", "*.example"):
            with self.assertRaises(ValueError):
                check_host(host)
        with self.assertRaises(ValueError):
            Access("user", "too short")
        with self.assertRaises(ValueError):
            Access("name:with:colon", secrets.token_urlsafe(24))

    def test_retry_limits(self):
        auth = Access("user", secrets.token_urlsafe(24))
        self.assertEqual(auth.authenticate("a", ""), (401, 0))
        self.assertEqual(auth.authenticate("a", "Basic bad%"), (401, 1))
        self.assertEqual(auth.authenticate("a", "Basic bad%"), (429, 1))

    def test_https_loopback(self):
        openssl = shutil.which("openssl") or Path(r"C:\Program Files\Git\usr\bin\openssl.exe")
        if not Path(openssl).is_file():
            self.skipTest("OpenSSL CLI unavailable for ephemeral localhost certificate")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            cert, key = root / "test.pem", root / "test-key.pem"
            subprocess.run([openssl, "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                            "-subj", "/CN=localhost", "-addext", "subjectAltName=IP:127.0.0.1",
                            "-keyout", key, "-out", cert], capture_output=True, check=True)
            (root / "dist").mkdir()
            (root / "dist/index.html").write_text("<html></html>", encoding="utf-8")
            password = secrets.token_urlsafe(32)
            credentials = base64.b64encode(f"viewer:{password}".encode()).decode()
            client = ssl.create_default_context(cafile=str(cert))
            with PrivateServer("127.0.0.1", "127.0.0.1", 0, cert, key,
                               Access("viewer", password), root) as server:
                thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05})
                thread.start()
                try:
                    def fetch(path, method="GET", authorized=True, **headers):
                        conn = HTTPSConnection("127.0.0.1", server.server_port, timeout=5, context=client)
                        if authorized:
                            headers["Authorization"] = f"Basic {credentials}"
                        try:
                            conn.request(method, path, b"{}" if method == "PUT" else None, headers)
                            response = conn.getresponse()
                            response.read()
                            return response.status, response.headers
                        finally:
                            conn.close()

                    for path in ("/", "/api/catalog", "/api/config", "/media/sample.webp", "/sw.js"):
                        code, headers = fetch(path, authorized=False)
                        self.assertEqual(code, 401)
                        self.assertIn("Basic", headers["WWW-Authenticate"])
                    code, headers = fetch("/")
                    self.assertEqual(code, 200)
                    self.assertIn("no-store", headers["Cache-Control"])
                    self.assertEqual(fetch("/api/catalog")[0], 200)
                    self.assertEqual(fetch("/api/config", Host="wrong.invalid")[0], 403)
                    self.assertEqual(fetch("/api/config", "PUT")[0], 403)
                    self.assertEqual(fetch("/api/config", "PUT", Origin="https://wrong.invalid")[0], 403)
                    self.assertEqual(fetch("/api/config", "PUT", Origin="https://" + server.authority)[0], 200)
                finally:
                    server.shutdown()
                    thread.join()


if __name__ == "__main__":
    unittest.main()

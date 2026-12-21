"""Optional HTTPS gateway for a private Wi-Fi network. See docs/HTTPS.md."""
from __future__ import annotations

import argparse
import base64
import getpass
import hmac
import ipaddress
import math
import re
import secrets
import socket
import ssl
import sys
import threading
import time
from http.server import ThreadingHTTPServer
from pathlib import Path

from server import Handler, LocalServer, ROOT

PRIVATE_NETWORKS = tuple(map(ipaddress.IPv4Network, (
    "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.0/8",
)))


def check_bind(address):
    ip = ipaddress.IPv4Address(address)
    if not any(ip in subnet for subnet in PRIVATE_NETWORKS):
        raise ValueError("Choose one local IPv4 address, not a public address or wildcard.")
    return str(ip)


def check_host(host):
    host = host.lower()
    if len(host) > 253 or not all(
            re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
            for label in host.split(".")):
        raise ValueError("Provide a hostname without scheme, path or port.")
    return host


class Access:
    """Only keep a per-process keyed verifier. No password is logged or saved."""
    def __init__(self, username, secret):
        if not re.fullmatch(r"[A-Za-z0-9_.-]{1,64}", username):
            raise ValueError("Invalid account name.")
        if len(secret.strip()) < 16 or len(set(secret)) < 8:
            raise ValueError("Choose a long, unique passphrase of at least 16 characters.")
        self._key = secrets.token_bytes(32)
        self._verifier = self._digest(f"{username}:{secret}".encode("utf-8"))
        self._lock = threading.Lock()
        self._attempts = {}

    def _digest(self, value):
        return hmac.digest(self._key, value, "sha256")

    def authenticate(self, address, authorization):
        if not authorization:
            return 401, 0
        scheme, _, token = authorization.partition(" ")
        try:
            raw = base64.b64decode(token, validate=True) if scheme.lower() == "basic" else b""
        except ValueError:
            raw = b""
        with self._lock:
            now = time.monotonic()
            count, next_try = self._attempts.get(address, (0, 0))
            if now < next_try:
                return 429, math.ceil(next_try - now)
            if hmac.compare_digest(self._digest(raw), self._verifier):
                self._attempts.pop(address, None)
                return 200, 0
            self._attempts = {ip: rec for ip, rec in self._attempts.items() if rec[1] > now - 300}
            count = 1 if now > next_try + 300 else min(count + 1, 6)
            cooldown = 2 ** (count - 1)
            self._attempts[address] = (count, now + cooldown)
        time.sleep(0.35)
        return 401, cooldown


class ProtectedHandler(Handler):
    def header(self, code, mime, size, cache="no-store"):
        super().header(code, mime, size, "private, no-store")
        self.send_header("Vary", "Authorization")

    def local(self):
        if self.headers.get_all("Host", []) != [self.server.authority]:
            return False
        origins = self.headers.get_all("Origin", [])
        if not origins and self.command not in ("GET", "HEAD"):
            return False
        return (self.headers.get("Sec-Fetch-Site") != "cross-site"
                and (not origins or origins == ["https://" + self.server.authority]))

    def dispatch(self):
        if not self.local():
            return self.error(403)
        status, retry = self.server.access.authenticate(
            self.client_address[0], self.headers.get("Authorization", ""))
        if status != 200:
            self.header(status, "text/plain", 0)
            if status == 401:
                self.send_header("WWW-Authenticate", 'Basic realm="OUR UNIVERSE", charset="UTF-8"')
            if retry:
                self.send_header("Retry-After", str(retry))
            self.end_headers()
            return
        super().dispatch()

    do_GET = do_HEAD = do_POST = do_PUT = dispatch


class PrivateServer(LocalServer):
    def __init__(self, bind, host, port, cert, key, access, root=ROOT):
        bind, host = check_bind(bind), check_host(host)
        self.init_storage(root)
        self.tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        self.tls.minimum_version = ssl.TLSVersion.TLSv1_2
        self.tls.load_cert_chain(certfile=cert, keyfile=key)
        self.access = access
        self.slots = threading.BoundedSemaphore(24)
        ThreadingHTTPServer.__init__(self, (bind, port), ProtectedHandler)
        self.authority = host if self.server_port == 443 else f"{host}:{self.server_port}"

    def process_request(self, request, client_address):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except Exception:
            self.slots.release()
            raise

    def finish_request(self, request, client_address):
        try:
            request.settimeout(10)
            with self.tls.wrap_socket(request, server_side=True) as tls:
                super().finish_request(tls, client_address)
                # Complete the HTTP response before closing a rejected upload whose
                # request body may still be arriving.
                tls.shutdown(socket.SHUT_WR)
        except (ssl.SSLError, ConnectionError, TimeoutError):
            pass
        finally:
            self.slots.release()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", required=True, help="private IPv4 address of this PC")
    parser.add_argument("--host", help="hostname covered by certificate, defaults to --bind")
    parser.add_argument("--port", type=int, default=8443)
    parser.add_argument("--cert", type=Path, required=True, help="PEM certificate chain")
    parser.add_argument("--key", type=Path, required=True, help="PEM private key outside the project")
    parser.add_argument("--user", required=True)
    args = parser.parse_args()
    if args.key.resolve().is_relative_to(ROOT):
        parser.error("Store private keys outside the project directory.")
    if not sys.stdin.isatty():
        parser.error("Start in an interactive terminal to enter a password.")
    try:
        access = Access(args.user, getpass.getpass("Private password (16+ characters): "))
        with PrivateServer(args.bind, args.host or args.bind, args.port,
                           args.cert, args.key, access) as server:
            print(f"OUR UNIVERSE   https://{server.authority}/   (Ctrl+C to stop)")
            server.serve_forever()
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

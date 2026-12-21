"""Test an extracted copy on a loopback-only port with no third-party libraries."""
from http.client import HTTPConnection
import json
import math
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent

with TemporaryDirectory(prefix='our-universe-') as folder:
    with ZipFile(ROOT / 'OUR-UNIVERSE.zip') as z:
        names = z.namelist()
        assert len(names) == len(set(names)) and z.testzip() is None
        assert 'data/catalog.json' in names and 'data/config.json' not in names
        catalog = ROOT / 'data/videos.json'
        videos = json.loads(catalog.read_text('utf-8')) if catalog.exists() else []
        assert isinstance(videos, list)
        if videos or 'data/videos.json' in names:
            assert json.loads(z.read('data/videos.json')) == videos
        assert len({v['id'] for v in videos}) == len(videos)
        for v in videos:
            assert set(v) == {'id', 'src', 'poster', 'duration'}
            assert re.fullmatch(r'[a-f0-9]{64}', v['id'])
            assert v['src'] == f"/media/videos/{v['id']}.mp4"
            assert v['poster'] == f"/media/posters/{v['id']}.webp"
            assert type(v['duration']) in (int, float) and math.isfinite(v['duration']) and v['duration'] > 0
        clips = {v['src'].lstrip('/') for v in videos}
        posters = {v['poster'].lstrip('/') for v in videos}
        assert {n for n in names if n.lower().endswith('.mp4')} == clips
        assert {n for n in names if n.startswith(('media/videos/', 'media/posters/'))} == clips | posters
        expected = {f"{base}/dedications/{kind}-{i}.mp3" for base in ("public","dist")
                    for kind in ("mix","voice","music") for i in range(1,4)}
        assert {p for p in names if p.endswith(".mp3")} == expected
        for name in expected:
            if name.startswith("public/"):
                assert z.read(name) == z.read(name.replace("public/", "dist/"))
        for name in names:
            path = Path(name)
            assert not path.is_absolute() and '..' not in path.parts
            assert not name.lower().startswith(('data/private/', 'media/news/', 'media/audio/',
                                                'node_modules/', '.venv/', '.runtime/'))
            assert path.suffix.lower() not in {'.jpg', '.jpeg', '.heic', '.heif', '.mov', '.m4v', '.pem', '.key'}
        z.extractall(folder)

    # -S skips third-party packages, reproducing a clean Python installation.
    child = subprocess.Popen([sys.executable, '-S', 'server.py', '--port', '0'],
                             cwd=folder, stdout=subprocess.PIPE, text=True)
    try:
        url = next(word for word in child.stdout.readline().split() if word.startswith('http://'))
        assert url.startswith('http://127.0.0.1:')
        port = int(url.rstrip('/').split(':')[-1])
        def get(path, *, byte_range=None):
            client = HTTPConnection('127.0.0.1', port, timeout=15)
            try:
                client.request('GET', path, headers={'Range': byte_range} if byte_range else {})
                response = client.getresponse()
                assert response.status == (206 if byte_range else 200), (path, response.status)
                return response.read()
            finally:
                client.close()
        assert b'OUR UNIVERSE' in get('/')
        assert json.loads(get('/api/config')) == {}
        photos = json.loads(get('/api/catalog'))
        assert photos and len(photos) == len([n for n in names if n.startswith('media/photos/')])
        assert photos == json.loads((ROOT/'data/catalog.json').read_text('utf-8'))
        assert json.loads(get('/api/videos')) == videos
        for video in videos:
            assert get(video['poster'])[8:12] == b'WEBP'
            with (ROOT / video['src'].lstrip('/')).open('rb') as source:
                header = source.read(12)
                assert header[4:8] == b'ftyp'
                assert get(video['src'], byte_range='bytes=0-11') == header
                source.seek(-12, 2)
                assert get(video['src'], byte_range='bytes=-12') == source.read(12)
        for name in names:
            if name.startswith('dist/'):
                assert get('/' + name[5:]) == (ROOT / name).read_bytes()
        for p in photos:
            assert get(p['thumb'])[8:12] == b'WEBP'
            large = get(p['src'])
            assert large[8:12] == b'WEBP'
            assert get(p['full']) == large
        print('OK ZIP CRC, private exclusions, clean Python, all compiled files,',
              len(photos), 'portable images and', len(videos), 'videos')
    finally:
        child.terminate()
        child.wait(timeout=15)

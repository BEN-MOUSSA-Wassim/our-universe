"""Start a disposable loopback site with an empty catalogue for administration tests."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from server import LocalServer

if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="universe-test-") as folder:
        temp = Path(folder)
        shutil.copytree(ROOT / "dist", temp / "dist")
        with LocalServer(port=0, root=temp) as server:
            task = threading.Thread(target=server.serve_forever, daemon=True)
            task.start()
            try:
                subprocess.run(["node", "tests/admin.mjs", str(server.server_port)], cwd=ROOT, check=True, timeout=200)
            finally:
                server.shutdown()
                task.join()

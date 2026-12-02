from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000


class Handler(SimpleHTTPRequestHandler):
    # the app links device pages as /MainControl_x, the files live in res/MainControl/
    def translate_path(self, path):
        page = path.split("?")[0].lstrip("/")
        if page.startswith("MainControl_"):
            path = f"/MainControl/{page.removesuffix('.html')}.html"
        return super().translate_path(path)


handler = partial(Handler, directory=Path(__file__).parent / "res")
print(f"http://localhost:{PORT}")
ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()

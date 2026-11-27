#!/usr/bin/env python3
"""Lokale testserver voor site/: stuurt de headers uit staticwebapp.config.json mee en
volgt (vereenvoudigd) de redirects, rewrites en de 404-pagina.

    python3 tools/serve.py            # http://localhost:8080
"""
import http.server, json, sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
CFG = json.loads((SITE / "staticwebapp.config.json").read_text(encoding="utf-8"))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


def match(route, path):
    r, p = route.lower(), path.lower()
    return p.startswith(r[:-1]) if r.endswith("*") else p == r


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(SITE), **kw)

    def end_headers(self):
        for k, v in CFG.get("globalHeaders", {}).items():
            self.send_header(k, v)
        for r in CFG["routes"]:
            if "headers" in r and match(r["route"], self.path.split("?")[0]):
                for k, v in r["headers"].items():
                    self.send_header(k, v)
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        for r in CFG["routes"]:
            if not match(r["route"], path):
                continue
            if "redirect" in r:
                self.send_response(r.get("statusCode", 302))
                self.send_header("Location", r["redirect"])
                self.end_headers()
                return
            if "rewrite" in r:
                self.path = r["rewrite"]
                break
        if path.lower() == "/staticwebapp.config.json":
            return self.not_found()
        target = SITE / self.path.split("?")[0].lstrip("/")
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            return self.not_found()
        return super().do_GET()

    def not_found(self):
        body = (SITE / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print("http://localhost:%d" % PORT)
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()

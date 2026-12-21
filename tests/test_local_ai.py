"""Exercise the browser and model APIs using temporary loopback fixtures only."""

from contextlib import redirect_stderr
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import re
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import local_ai


class ModelFixture(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        self.server.calls.append((self.path, json.loads(body) if body else None))
        status, data = self.server.routes.get(self.path, (404, {}))
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        if status == 302:
            self.send_header("Location", "/unexpected")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    do_POST = do_GET


def ollama(name):
    return {"name": name, "model": name, "details": {"format": "gguf"}, "size": 1_000_000}


def lmstudio(name):
    return {"key": "test/model", "type": "llm", "format": "gguf", "size_bytes": 1_000_000,
            "loaded_instances": [{"id": name}]}


class LocalAI(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "START-HERE.html").write_text("<html><head></head></html>")
        (self.root / "assets").mkdir()
        (self.root / "assets" / "local.js").write_text("/* fixture */")
        self.web = local_ai.Dashboard(0, self.root)
        self.api = ThreadingHTTPServer(("127.0.0.1", 0), ModelFixture)
        self.api.calls = []
        self.api.routes = {
            "/api/tags": (200, {"models": [ollama("tiny:latest")]}),
            "/api/show": (200, {"details": {"format": "gguf"}, "capabilities": ["completion"],
                                "model_info": {"general.architecture": "tiny"}}),
            "/api/chat": (200, {"message": {"content": "A local answer"}}),
            "/api/v1/models": (200, {"models": [lmstudio("other/tiny")]}),
            "/v1/chat/completions": (200, {"choices": [{"message": {"content": "Another answer"}}]}),
        }
        ports = patch.dict(local_ai.ENGINES, ollama=self.api.server_port, lmstudio=self.api.server_port)
        ports.start()
        self.addCleanup(ports.stop)
        for server in (self.web, self.api):
            thread = threading.Thread(target=server.serve_forever, args=(0.01,), daemon=True)
            thread.start()
            self.addCleanup(thread.join)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
        self.marker = self.open_tab()
        self.question = {"provider": "ollama", "model": "tiny:latest",
                         "context": "A private practice note.", "question": "What can I try today?"}

    def request(self, route, data=None, **headers):
        conn = http.client.HTTPConnection("127.0.0.1", self.web.server_port, timeout=5)
        try:
            if data is None:
                conn.request("GET", route, headers=headers)
            else:
                defaults = {"Content-Type": "application/json", "Origin": self.web.origin,
                            "X-Titan-Local": self.marker}
                defaults.update(headers)
                conn.request("POST", route, json.dumps(data), defaults)
            response = conn.getresponse()
            self.assertIsNone(response.getheader("Access-Control-Allow-Origin"))
            self.assertEqual(response.getheader("Cache-Control"), "no-store")
            body = response.read().decode("utf-8")
            if response.getheader("Content-Type") == "application/json":
                body = json.loads(body)
            return response.status, body
        finally:
            conn.close()

    def open_tab(self):
        status, page = self.request("/START-HERE.html")
        self.assertEqual(status, 200)
        return re.search(r'<meta name="titan-local" content="([^"]+)"', page)[1]

    def test_files_are_separate_from_the_dashboard(self):
        self.assertEqual(self.web.server_address[0], "127.0.0.1")
        self.assertNotEqual(self.marker, self.open_tab())
        self.assertEqual(self.request("/assets/local.js"), (200, "/* fixture */"))
        (self.root / "private.md").write_text("private")
        (self.root / "DESK.html").write_text("private")
        (self.root / "assets" / "examples.js").write_text("private")
        for route in ("/private.md", "/assets/", "/Personal%20context/PROFILE.md", "/tools/local_ai.py",
                      "/DESK.html", "/assets/examples.js"):
            status, body = self.request(route)
            self.assertEqual(status, 404)
            self.assertNotIn("private", str(body))
        self.assertEqual(self.api.calls, [])

    def test_linked_assets_are_not_read(self):
        try:
            (self.root / "assets" / "board.js").symlink_to(self.root / "START-HERE.html")
        except OSError:
            self.skipTest("Links unavailable on this platform")
        self.assertEqual(self.request("/assets/board.js")[0], 404)

    def test_requires_the_browser_tab_and_same_origin(self):
        data = {"provider": "ollama"}
        for header in ({"Origin": "null"}, {"Origin": "http://localhost:8765"},
                       {"X-Titan-Local": ""}, {"Host": "other.local"}):
            self.assertEqual(self.request("/local/models", data, **header)[0], 403)
        self.assertEqual(self.request("/local/models", data, **{"Content-Type": "text/plain"})[0], 415)
        self.assertEqual(self.api.calls, [])

    def test_only_the_two_supported_engines_and_limited_text_inputs(self):
        for changes in ({"url": "example"}, {"provider": "other"}, {"context": []},
                        {"context": "x" * 24001}, {"question": " "}, {"question": "x" * 4001}):
            self.assertEqual(self.request("/local/ask", {**self.question, **changes})[0], 400)
        self.assertEqual(self.request("/local/ask", {"question": "x" * 200000})[0], 413)
        self.assertEqual(self.api.calls, [])

    def test_ollama_shares_only_the_question_and_selected_context(self):
        with redirect_stderr(io.StringIO()) as logs:
            self.assertEqual(self.request("/local/models", {"provider": "ollama"}),
                             (200, {"models": ["tiny:latest"]}))
            self.assertEqual(self.request("/local/ask", self.question), (200, {"answer": "A local answer"}))
        self.assertEqual(logs.getvalue(), "")
        self.assertEqual([path for path, _ in self.api.calls],
                         ["/api/tags", "/api/show", "/api/tags", "/api/show", "/api/chat"])
        for key in ("context", "question"):
            self.assertNotIn(self.question[key], str(self.api.calls[:-1]))
            self.assertIn(self.question[key], self.api.calls[-1][1]["messages"][0]["content"])

    def test_cloud_names_aliases_duplicates_and_incomplete_metadata(self):
        tiny = ollama("tiny:latest")
        items = [ollama("test:cloud"), ollama("model:7b-cloud"), ollama("cloud/test"),
                 ollama("remote"), ollama("host:1234/alias"), ollama("dup"), ollama("dup"),
                 dict(tiny, details={}),
                 dict(ollama("old"), remote_host="elsewhere"), dict(ollama("blank"), size=0)]
        self.api.routes["/api/tags"] = (200, {"models": items})
        self.assertEqual(self.request("/local/models", {"provider": "ollama"}), (200, {"models": []}))
        self.assertEqual(self.api.calls, [("/api/tags", None)])
        self.api.routes["/api/tags"] = (200, {"models": [tiny]})
        self.assertEqual(self.request("/local/models", {"provider": "ollama"})[1]["models"], ["tiny:latest"])
        original = self.api.routes["/api/show"][1]
        for changes in ({"remote_model": "other"}, {"remote_host": "other"}, {"model_info": None},
                        {"details": {}}, {"model": "other"}, {"capabilities": ["embedding"]}):
            self.api.routes["/api/show"] = (200, {**original, **changes})
            self.assertEqual(self.request("/local/ask", self.question)[0], 502)
        self.assertFalse(any(path == "/api/chat" for path, _ in self.api.calls))
        self.assertNotIn(self.question["context"], str(self.api.calls))

    def test_lm_studio_only_loaded_local_language_models(self):
        entries = [lmstudio("other/tiny"), dict(lmstudio("words"), type="embedding"),
                   dict(lmstudio("gone"), loaded_instances=[]), dict(lmstudio("null"), format=None),
                   dict(lmstudio("away"), remote=True), dict(lmstudio("relay"), key="test:cloud"),
                   dict(lmstudio("linked"), loaded_instances=[{"id": "linked", "lm_link": True}])]
        self.api.routes["/api/v1/models"] = (200, {"models": entries})
        data = dict(self.question, provider="lmstudio", model="other/tiny", context="")
        self.assertEqual(self.request("/local/models", {"provider": "lmstudio"}),
                         (200, {"models": ["other/tiny"]}))
        self.assertEqual(self.request("/local/ask", data), (200, {"answer": "Another answer"}))
        self.assertEqual(self.api.calls[-1], ("/v1/chat/completions", {
            "model": "other/tiny", "stream": False,
            "messages": [{"role": "user", "content": data["question"]}]}))
        entries[0]["loaded_instances"] = []
        self.assertEqual(self.request("/local/ask", data)[0], 502)
        self.assertEqual(self.api.calls[-1][0], "/api/v1/models")

    def test_never_redirect_or_echo_engine_errors(self):
        for code in (302, 401, 500):
            self.api.routes["/api/tags"] = (code, {"error": "internal data"})
            status, message = self.request("/local/models", {"provider": "ollama"})
            self.assertEqual(status, 502)
            self.assertNotIn("internal data", message["error"])
        self.assertEqual(self.api.calls, [("/api/tags", None)] * 3)

"""Optional TITAN Personal launcher. Run from the kit with python3 tools/local_ai.py.

Only the browser chooses which text to send. This helper has no notes API and
never installs a model. Use your own local engine with cloud features and LM
Link off. A program listening on a local port can still relay its own traffic.
"""

import argparse
from collections import Counter, deque
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import secrets
import sys
import webbrowser


ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
PORT = 8765
ENGINES = {"ollama": 11434, "lmstudio": 1234}
MAX_BODY = 192 * 1024
MAX_REPLY = 4 * 1024 * 1024
HOME = "/START-HERE.html"
PAGES = {HOME} | {"/assets/" + name for name in (
    "board.js", "board.css", "local.js", "local.css",
    "titan.js", "titan.css", "folder.js", "op8.svg", "archivo-var.woff2",
)}
TYPES = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2",
}


class Problem(Exception):
    """Only messages written by the helper are returned to the browser."""


def engine(provider, route, data=None, timeout=10):
    # Direct TCP connection. No system proxy, redirects, credentials or API keys.
    conn = http.client.HTTPConnection(HOST, ENGINES[provider], timeout=timeout)
    name = "Ollama" if provider == "ollama" else "LM Studio"
    try:
        if data is None:
            conn.request("GET", route)
        else:
            conn.request("POST", route, json.dumps(data), {"Content-Type": "application/json"})
        response = conn.getresponse()
        if response.status in (401, 403):
            raise Problem(f"{name} needs permission. This helper doesn't use API keys.")
        if response.status != 200:
            raise Problem(f"{name} couldn't complete this request. Check your model and try again.")
        body = response.read(MAX_REPLY + 1)
        if len(body) > MAX_REPLY:
            raise Problem(f"{name} returned too much data. Try another model.")
        result = json.loads(body.decode("utf-8"))
        if not isinstance(result, dict) or "error" in result:
            raise ValueError()
        return result
    except TimeoutError:
        raise Problem(f"{name} took too long. Try a shorter question or a smaller model.") from None
    except (OSError, http.client.HTTPException):
        raise Problem(f"Start {name}'s local server on port {ENGINES[provider]} and try again.") from None
    except (ValueError, RecursionError):
        raise Problem(f"Check that {name} is up to date and running on its usual port.") from None
    finally:
        conn.close()


def local_id(name):
    return (isinstance(name, str) and len(name) <= 200
            and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*(?:[/:@][A-Za-z0-9][A-Za-z0-9._-]*)*", name)
            and not re.search(r"cloud|remote|lmlink", name, re.I))


def remote_hint(info):
    """Reject hosted aliases as well as names explicitly tagged for a cloud."""
    for key, value in info.items():
        field = key.lower().replace("_", "").replace("-", "")
        if value and (re.search(r"cloud|remote|lmlink", field) or field in {"host", "url", "endpoint"}):
            return True
        if field in {"local", "islocal"} and value is not True:
            return True
        if field in {"provider", "source", "location", "backend"} and value not in ("local", None, ""):
            return True
        if field == "parentmodel" and value and not local_id(value):
            return True
        if isinstance(value, dict) and remote_hint(value):
            return True
    return False


def ollama_local(item):
    name, details = item.get("name"), item.get("details")
    if not (local_id(name) and name == item.get("model") and "@" not in name
            and name.count(":") <= 1 and ":" not in name.rpartition("/")[0]
            and type(item.get("size")) is int and item["size"] > 0
            and isinstance(details, dict) and details.get("format") == "gguf"
            and not remote_hint(item)):
        return False
    # An installed name can refer to a remote model. Inspect the resolved
    # model again immediately before sending any question or personal notes.
    info = engine("ollama", "/api/show", {"model": name})
    caps, meta = info.get("capabilities"), info.get("model_info")
    return (info.get("model", name) == info.get("name", name) == name
            and isinstance(info.get("details"), dict) and info["details"].get("format") == "gguf"
            and isinstance(caps, list) and "completion" in caps
            and isinstance(meta, dict) and bool(meta) and not remote_hint(info))


def models(provider, selected=None):
    route = "/api/tags" if provider == "ollama" else "/api/v1/models"
    catalog = engine(provider, route)
    entries = catalog.get("models")
    if not isinstance(entries, list) or remote_hint(catalog):
        raise Problem("Couldn't verify the local model list. Check your server settings.")
    rows = []
    for item in entries:
        if not isinstance(item, dict):
            continue
        if provider == "ollama":
            rows.append((item.get("name"), item, {}))
        elif isinstance(item.get("loaded_instances"), list):
            for instance in item["loaded_instances"]:
                if isinstance(instance, dict):
                    rows.append((instance.get("id"), item, instance))

    counts = Counter(name.lower() for name, _, _ in rows if isinstance(name, str))
    available = []
    for name, item, instance in rows:
        if selected is not None and name != selected:
            continue
        if not local_id(name) or counts[name.lower()] != 1:
            continue
        if provider == "ollama":
            if ollama_local(item):
                available.append(name)
        elif (item.get("type") == "llm" and local_id(item.get("key"))
              and type(item.get("size_bytes")) is int and item["size_bytes"] > 0
              and item.get("format") in ("gguf", "mlx")
              and not remote_hint(item) and not remote_hint(instance)):
            # LM Studio can transparently route via LM Link without marking
            # this ID. The user must switch LM Link off on the device first.
            available.append(name)
    return available


def ask(provider, model, context, question):
    if not local_id(model) or model not in models(provider, model):
        raise Problem("Choose a local chat model from a fresh list and try again.")
    prompt = question
    if context.strip():
        prompt = "Read this and answer my question.\n" + context + "\n\n" + question
    payload = {"model": model, "stream": False, "messages": [{"role": "user", "content": prompt}]}
    if provider == "ollama":
        if context.strip():
            payload["options"] = {"temperature": 0}
        result = engine(provider, "/api/chat", payload, timeout=180)
        message = result.get("message")
    else:
        result = engine(provider, "/v1/chat/completions", payload, timeout=180)
        choices = result.get("choices")
        message = (choices[0].get("message") if isinstance(choices, list) and choices
                   and isinstance(choices[0], dict) else None)
    answer = message.get("content") if isinstance(message, dict) else None
    if remote_hint(result) or not isinstance(answer, str) or not answer.strip():
        raise Problem("No local text answer was available. Check the engine and selected model.")
    return answer.strip()


def read_asset(root, route):
    if route not in PAGES:
        raise FileNotFoundError()
    path = root / route[1:]
    # The allowlist never includes working notes, backups or configuration.
    if path.resolve(strict=True) != path or not path.is_file() or path.stat().st_nlink != 1:
        raise FileNotFoundError()
    return TYPES[path.suffix], path.read_bytes()


class Handler(BaseHTTPRequestHandler):
    timeout = 15

    def log_message(self, *args):
        pass  # No URL, content or request logs.

    def reply(self, status, body, mime="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy",
                         "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; font-src 'self'; connect-src 'self'; "
                         "base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)

    def error(self, status, message):
        self.reply(status, json.dumps({"error": message}).encode())

    def send_error(self, code, message=None, explain=None):
        self.error(code, "This request isn't supported.")

    def same_origin(self, post=False):
        expected = self.server.origin
        origins = self.headers.get_all("Origin", [])
        return (self.headers.get_all("Host") == [expected[7:]]
                and (origins == [expected] or (not post and not origins))
                and self.headers.get("Sec-Fetch-Site", "none") in ("same-origin", "none"))

    def do_GET(self):
        if not self.same_origin():
            return self.error(403, "Open the address shown by the local launcher.")
        route = HOME if self.path == "/" else self.path
        try:
            mime, body = read_asset(self.server.root, route)
        except (OSError, RuntimeError):
            return self.error(404, "Open this file directly in your kit folder.")
        if route == HOME:
            marker = secrets.token_urlsafe(32)
            self.server.markers.append(marker)
            tag = f'<meta name="titan-local" content="{marker}">'
            body = body.replace(b"</head>", tag.encode() + b"</head>", 1)
        self.reply(200, body, mime)

    def do_POST(self):
        if self.path not in ("/local/models", "/local/ask"):
            return self.error(404, "Unknown request.")
        markers = self.headers.get_all("X-Titan-Local", [])
        if not self.same_origin(post=True) or len(markers) != 1 or markers[0] not in self.server.markers:
            return self.error(403, "Reload the dashboard from the local launcher and try again.")
        if (self.headers.get_content_type() != "application/json"
                or "Transfer-Encoding" in self.headers):
            return self.error(415, "Expected JSON.")
        sizes = self.headers.get_all("Content-Length", [])
        if len(sizes) != 1 or not re.fullmatch(r"[0-9]{1,6}", sizes[0]) or int(sizes[0]) > MAX_BODY:
            return self.error(413, "Send a shorter request.")
        listing = self.path == "/local/models"
        keys = {"provider"} if listing else {"provider", "model", "question", "context"}
        try:
            data = json.loads(self.rfile.read(int(sizes[0])).decode("utf-8"))
            if (not isinstance(data, dict) or data.keys() != keys
                    or not all(isinstance(value, str) for value in data.values())
                    or data["provider"] not in ENGINES):
                raise ValueError()
        except (ValueError, RecursionError):
            return self.error(400, "Check the dashboard request and try again.")
        if not listing:
            if not data["question"].strip() or len(data["question"]) > 4000:
                return self.error(400, "Enter a question up to 4,000 characters long.")
            if len(data["context"]) > 24000:
                return self.error(400, "Choose fewer notes. The limit is 24,000 characters.")
        try:
            result = {"models": models(**data)} if listing else {"answer": ask(**data)}
        except Problem as exc:
            return self.error(502, str(exc))
        self.reply(200, json.dumps(result).encode())


class Dashboard(ThreadingHTTPServer):
    def __init__(self, port, root=ROOT):
        super().__init__((HOST, port), Handler)
        self.origin = f"http://{HOST}:{self.server_port}"
        self.root = root.resolve()
        self.markers = deque(maxlen=32)

    def handle_error(self, request, client_address):
        # A closed browser tab should never produce a traceback with user input.
        print("The local request ended early. Reload the dashboard to try again.", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description="Open TITAN Personal with optional local AI.")
    parser.add_argument("--no-open", action="store_true", help="Print the address without opening a browser")
    parser.add_argument("--port", type=int, default=PORT, help="Browser port. A different port has separate notes.")
    args = parser.parse_args()
    if sys.version_info < (3, 9):
        parser.error("Install Python 3.9 or newer to use local AI.")
    if not 0 <= args.port <= 65535 or args.port in ENGINES.values():
        parser.error("Choose an available dashboard port, separate from the model engines.")
    try:
        server = Dashboard(args.port)
    except OSError:
        parser.error("Could not start. Close the other launcher or choose a free port with --port.")
    with server:
        url = server.origin + HOME
        print(f"Open TITAN Personal at {url}", flush=True)
        print("Keep this window open. Press Ctrl+C here to stop.")
        print("Use a local Ollama model or load a model in LM Studio with LM Link off.")
        print("Use the same browser and address each time. Back up notes before switching.")
        try:
            if not args.no_open:
                webbrowser.open(url)
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nLocal helper stopped.")


if __name__ == "__main__":
    main()

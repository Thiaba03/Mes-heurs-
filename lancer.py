#!/usr/bin/env python3
"""Ouvre Mes Heures sur un serveur HTTP local, sans accès depuis le réseau."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

root = Path(__file__).resolve().parent
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
try:
    server = ThreadingHTTPServer(("127.0.0.1", 8765), handler)
except OSError:
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)

with server:
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Mes Heures : {url}\nPour quitter, appuyez sur Ctrl+C.", flush=True)
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nMes Heures fermé.")

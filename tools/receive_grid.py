"""Receive the light grids from tools/bake-grid.js and save them as src/lightgrid.bin.

Run:  python tools/receive_grid.py   (listens on localhost:8725, stops after one file)
"""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

TARGET = Path(__file__).resolve().parent.parent / 'src' / 'lightgrid.bin'


class Receiver(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_POST(self):
        if self.path != '/lightgrid.bin':
            self.send_response(404)
            self.end_headers()
            return
        body = self.rfile.read(int(self.headers['Content-Length']))
        TARGET.write_bytes(body)
        self.send_response(200)
        self.cors()
        self.end_headers()
        print(f'Saved {len(body)} bytes to {TARGET}', flush=True)
        self.server.done = True


server = HTTPServer(('127.0.0.1', 8725), Receiver)
server.done = False
print('Waiting on http://127.0.0.1:8725/lightgrid.bin', flush=True)
while not server.done:
    server.handle_request()

"""Leyton westbound. A single 128x32 framebuffer for preview and HUB75."""
import argparse
import json
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.request import urlopen
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFont

URL = "https://api.tfl.gov.uk/StopPoint/940GZZLULYN/Arrivals"
LONDON = ZoneInfo("Europe/London")
AMBER = (255, 132, 0)
FONT = getattr(ImageFont, "load_default_imagefont", ImageFont.load_default)()
snapshot = (0, [])


def predictions(rows):
    result = []
    for row in rows:
        if row.get("lineId") != "central" or "westbound" not in (row.get("platformName") or "").lower():
            continue
        name = row.get("destinationName") or row.get("towards") or "See front"
        name = name.removesuffix(" Underground Station")
        try:
            arrival = datetime.fromisoformat(row["expectedArrival"].replace("Z", "+00:00"))
        except (KeyError, ValueError, AttributeError):
            continue
        result.append((arrival.timestamp(), name))
    return sorted(result)


def poll():
    global snapshot
    while True:
        try:
            with urlopen(URL, timeout=10) as response:
                trains = predictions(json.load(response))
            snapshot = (time.monotonic(), trains)
        except (OSError, ValueError, TypeError, AttributeError) as error:
            print("TfL unavailable", error, flush=True)
        time.sleep(30)


def frame(now, trains, demo=False):
    image = Image.new("RGB", (128, 32))
    draw = ImageDraw.Draw(image)

    def write(x, y, text):
        draw.text((x, y - 3), text, font=FONT, fill=AMBER)

    upcoming = [(at - now, name) for at, name in trains or [] if at >= now]
    for i, (seconds, name) in enumerate(upcoming[:3]):
        label = "Due" if seconds < 60 else f"{int(seconds // 60)} min"
        if name == "Ealing Broadway":
            name = "Ealing Bway"
        room = 19 - len(label)
        if len(name) > room:
            name = name[:room - 1] + "."
        write(0, i * 10 + 1, f"{i+1} {name}")
        write(128 - 6 * len(label), i * 10 + 1, label)
    if not upcoming:
        write(0, 1, "Leyton Westbound")
        write(0, 11, "Data unavailable" if trains is None else "No predictions")
        write(0, 21, datetime.fromtimestamp(now, LONDON).strftime("%H:%M:%S"))
    if demo:
        draw.rectangle((0, 21, 127, 31), fill=0)
        write(0, 21, "DEMO   Leyton West")
    return image


def current(demo):
    now = time.time()
    stamp, trains = snapshot
    if demo:
        offset = int(now) % 180
        trains = [(now + 180 - offset, "West Ruislip"), (now + 420 - offset, "Ealing Broadway")]
    elif not stamp or time.monotonic() - stamp > 65:
        trains = None
    return frame(now, trains, demo)


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/pixels":
            data = current(self.server.demo).getchannel("R").tobytes()
            mime = "application/octet-stream"
        elif self.path == "/":
            data = Path(__file__).with_name("index.html").read_bytes()
            mime = "text/html; charset=utf-8"
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--matrix", action="store_true")
    parser.add_argument("--brightness", type=int, default=15, choices=range(1, 101))
    parser.add_argument("--mapping", default="adafruit-hat")
    args = parser.parse_args()
    if not args.demo:
        Thread(target=poll, daemon=True).start()
    if args.matrix:
        from rgbmatrix import RGBMatrix, RGBMatrixOptions
        options = RGBMatrixOptions()
        options.rows, options.cols, options.chain_length = 32, 64, 2
        options.hardware_mapping = args.mapping
        options.brightness = args.brightness
        matrix = RGBMatrix(options=options)
        try:
            while True:
                matrix.SetImage(current(args.demo))
                time.sleep(1)
        finally:
            matrix.Clear()
    else:
        server = ThreadingHTTPServer(("127.0.0.1", 8765), Preview)
        server.demo = args.demo
        print("Preview at http://127.0.0.1:8765", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()

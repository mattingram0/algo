# Leyton westbound

A silent Central line arrivals board for a bedside LED matrix.

![Browser demo with simulated times](demo.png)

## Preview

Use Python 3.10+ with Pillow installed (on Raspberry Pi OS use `sudo apt install python3-pil`). Run `python3 board.py --demo` and open http://127.0.0.1:8765 on the same device. The demo uses two simulated trains and reserves the last row for a demo label.

Run `python3 board.py` for live mode. The board requests [Leyton arrivals](https://api.tfl.gov.uk/StopPoint/940GZZLULYN/Arrivals) every 30 seconds, filters for westbound Central line platforms and displays the first three predictions. Under a minute shows as Due. Expired trains disappear and data older than 65 seconds is discarded. The Pi clock must be synced. Powered by TfL Open Data.

## Proposed hardware

- Raspberry Pi 4 with Raspberry Pi OS, network access and its own power supply
- Adafruit RGB Matrix HAT and two compatible 64 × 32 HUB75 RGB panels with 1/16 scan, chained horizontally. A 2.5 mm pitch gives a 32 × 8 cm display.
- Regulated 5 V panel supply sized for the combined maximum current specified by the panel manufacturer. Follow the HAT power and wiring guide. Keep panel power off the Pi GPIO supply.

Install the [rpi-rgb-led-matrix Python bindings](https://github.com/hzeller/rpi-rgb-led-matrix/tree/master/bindings/python) for your Pi. With the HAT and panels connected, run `sudo python3 board.py --matrix --demo --brightness 10` to check orientation and brightness. Remove `--demo` for live predictions. Brightness ranges from 1 to 100. The default mapping is adafruit-hat. No audio hardware is needed.

Run `python3 -m unittest` for offline tests. Live TfL responses and physical panel output still need verification.

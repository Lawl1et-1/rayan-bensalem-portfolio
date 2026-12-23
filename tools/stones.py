"""Draws the blank stones for the buttons: python3 tools/stones.py (needs playwright and Pillow)."""
import asyncio, base64, io, pathlib
from PIL import Image
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parent / "img" / "stones"; H = 48
LIGHT = [74, 88, 104, 123, 146, 173, 205, 242]
DARK = LIGHT + [287, 340, 402, 476, 564, 668]

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); pg = await b.new_page(); await pg.goto((HERE / "stones.html").as_uri()); total = 0
        for name, tone, widths in (("light", 1, LIGHT), ("dark", 0, DARK)):
            for i, w in enumerate(widths):
                url = await pg.evaluate("a => stone(...a)", [w, H, tone, 0.8 if w < 120 else 1, 1 + ((i + 1 + 8 * tone) * 7.31) % 61, 3 if w < 420 else 2])
                f = OUT / f"{name}-{w}.webp"; Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).save(f, quality=84, method=6); total += f.stat().st_size
        print("KB", total // 1024); await b.close()
asyncio.run(main())

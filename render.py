"""Render a Fliplet story to MP4 using the same modules as the editor."""
import argparse
import base64
import shutil
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

ROOT = Path(__file__).resolve().parent
ORIGIN = "http://localhost/"
MODULES = {"story.js", "renderer.js", "street.js", "timing.js", "courier.js",
           "export.js", "vendor/mp4.js"}


def serve_module(route):
    # Playwright intercepts every request. No listening server or editor is needed.
    name = route.request.url.removeprefix(ORIGIN)
    if not name:
        route.fulfill(content_type="text/html", body="<!doctype html>")
    elif name in MODULES:
        route.fulfill(content_type="text/javascript", path=ROOT / name)
    else:
        route.abort()


def render(text):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page = browser.new_page()
            page.route("**/*", serve_module)
            page.goto(ORIGIN)
            data = page.evaluate("""async text => {
                const {parseStory} = await import('/story.js')
                const {shots,duration} = parseStory(text)
                const {renderer} = await import('/renderer.js')
                const {formats,encode} = await import('/export.js')
                const mp4 = (await formats()).find(format => format.ext === 'mp4')
                if (!mp4) throw Error('Chromium needs a WebCodecs H.264 encoder')
                const blob = await encode(mp4,shots,duration,renderer,()=>{})
                return new Promise((resolve,reject)=>{
                    const reader = new FileReader()
                    reader.onload = ()=>resolve(reader.result.split(',')[1])
                    reader.onerror = ()=>reject(reader.error)
                    reader.readAsDataURL(blob)
                })
            }""", text)
            return base64.b64decode(data, validate=True)
        finally:
            browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("story", type=Path)
    parser.add_argument("-o", "--output", type=Path)
    args = parser.parse_args()
    output = args.output or args.story.with_suffix(".mp4")
    if output.suffix.lower() != ".mp4" or args.story.resolve() == output.resolve():
        parser.error("Choose a separate .mp4 output path")
    try:
        video = render(args.story.read_text(encoding="utf-8"))
        output.write_bytes(video)
    except (OSError, ValueError, Error) as exc:
        parser.exit(1, f"Render failed: {exc}\n")
    print(output)


if __name__ == "__main__":
    main()

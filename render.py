"""Render a Fliplet story to MP4 using the same modules as the editor."""
import argparse
import base64
import json
import shutil
import subprocess
import tempfile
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


def media_tool(name, *args):
    result = subprocess.run([name, "-v", "error", *args], capture_output=True,
                            text=True, errors="replace")
    # ffprobe can report decoding errors even with a zero exit status.
    if result.returncode or result.stderr.strip():
        raise ValueError(f"{name} failed: {result.stderr.strip() or result.returncode}")
    return result.stdout


def mp3_timing(path):
    """Measure decoded samples, excluding MP3 encoder delay and end padding."""
    try:
        info = json.loads(media_tool(
            "ffprobe", "-protocol_whitelist", "file", "-f", "mp3", "-select_streams", "a:0",
            "-show_entries", "stream=codec_name,sample_rate:frame=nb_samples", "-of", "json", path,
        ))
        stream, = info["streams"]
        rate = int(stream["sample_rate"])
        samples = sum(frame["nb_samples"] for frame in info["frames"])
        if stream["codec_name"] != "mp3" or rate <= 0 or samples <= 0:
            raise ValueError("expected a decodable MP3 audio stream")
    except (ValueError, KeyError, TypeError) as exc:
        raise ValueError(f"Invalid MP3: {exc}") from exc
    return samples, rate


def combine(video, narration, target, length):
    # Keep every decoded sample. apad only adds silence, never trims.
    media_tool(
        "ffmpeg", "-nostdin", "-xerror", "-i", video, "-f", "mp3", "-i", narration,
        "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "-1",
        "-c:v", "copy", "-c:a", "aac", "-af", f"asetpts=N/SR/TB,apad=whole_len={length}",
        "-movflags", "+faststart", target,
    )
    info = json.loads(media_tool(
        "ffprobe", "-show_entries", "stream=codec_name,duration", "-of", "json", target,
    ))
    lengths = {s["codec_name"]: float(s.get("duration", 0)) for s in info["streams"]}
    if not (lengths.get("h264", 0) > 0 and lengths.get("aac", 0) > 0
            and abs(lengths["h264"] - lengths["aac"]) < 0.05):
        raise ValueError("Incomplete MP4 or mismatched video and audio lengths")


def render(text, timing=None):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page = browser.new_page()
            page.route("**/*", serve_module)
            page.goto(ORIGIN)
            story = page.evaluate("""async text => {
                const {parseStory} = await import('/story.js')
                return parseStory(text)
            }""", text)
            if timing:
                samples, rate = timing
                seconds = story["duration"]
                if samples > seconds * rate + 1e-7:
                    raise ValueError(
                        f"Narration is longer than the story (audio {samples/rate:.6f}s, "
                        f"video {seconds:.6f}s). Supply a shorter MP3 or revise the JSON."
                    )
            data = page.evaluate("""async ({shots,duration}) => {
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
            }""", story)
            return base64.b64decode(data, validate=True), story["duration"]
        finally:
            browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("story", type=Path)
    parser.add_argument("-o", "--output", type=Path)
    parser.add_argument("--audio", type=Path, metavar="MP3", help="local narration starting at zero")
    args = parser.parse_args()
    output = args.output or args.story.with_suffix(".mp4")
    if output.suffix.lower() != ".mp4" or args.story.resolve() == output.resolve():
        parser.error("Choose a separate .mp4 output path")
    try:
        text = args.story.read_text(encoding="utf-8")
        # Stage beside the destination for an atomic, same-filesystem replacement.
        with tempfile.TemporaryDirectory(dir=output.parent.resolve()) as directory:
            job = Path(directory)
            candidate = job / "result.mp4"
            narration = job / "voice.mp3"
            timing = None
            if args.audio:
                if not args.audio.is_file():
                    raise ValueError(f"Local audio file not found: {args.audio}")
                if args.audio.resolve() == output.resolve():
                    raise ValueError("Audio input and output must be different files")
                for tool in ("ffprobe", "ffmpeg"):
                    if not shutil.which(tool):
                        raise ValueError(f"--audio requires {tool} on PATH. Install FFmpeg.")
                # Inspect and encode the same local bytes even if the input changes.
                shutil.copyfile(args.audio, narration)
                timing = mp3_timing(narration)
            video, seconds = render(text, timing)
            if not video:
                raise ValueError("Empty video")
            if timing:
                silent = job / "silent.mp4"
                silent.write_bytes(video)
                combine(silent, narration, candidate, round(seconds * timing[1]))
            else:
                candidate.write_bytes(video)
            candidate.replace(output)
    except (OSError, ValueError, Error) as exc:
        parser.exit(1, f"Render failed: {exc}\n")
    print(output)


if __name__ == "__main__":
    main()

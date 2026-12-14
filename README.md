# Fliplet Private Alpha RC1 — Payung Kecil & Kejar Bas

## Render an MP4 from the command line

From the repository root, run

```sh
python render.py kejar-bas.json
```

The command writes `kejar-bas.mp4` beside the input. Use `-o /path/to/clip.mp4` to choose another location. Existing output is replaced on successful encoding. The silent 360 × 640 video includes captions at 24 fps. The sample runs from zero for seven seconds (168 frames).

### Runtime

Use Python 3.10+ with Python Playwright and Chromium with a WebCodecs H.264 encoder. Tested on Debian 13 with Python 3.12.14, Playwright 1.62.0 and system Chromium 156. Install Playwright in your Python environment with `python -m pip install playwright==1.62.0`. The command prefers `chromium` on PATH. If absent, install the Playwright browser with `python -m playwright install chromium`. Codec support varies by browser build. If H.264 is unavailable, use a Chromium build with H.264 encoding on PATH. The CLI exits with an error if it cannot encode MP4.

Playwright serves local modules through request interception inside a headless page. No manual editor session, HTTP server, network connection, Node.js or FFmpeg is required for silent rendering after setup. JSON is passed as text. Both the CLI and the editor import `parseStory(text)` from `story.js` and `renderer(context)` from `renderer.js`. The parser returns normalized shots and duration. The renderer returns a function accepting those shots and a time in seconds for a 720 × 1280 Canvas 2D context. Both paths reuse `export.js` for encoding.

Run `python test_cli.py` with ffprobe on PATH to check the sample and verify that invalid input leaves a previous file intact.

### v0.6 optional local MP3 narration

#### From an MP3 attachment to a video

1. Attach your final MP3 and story idea to an AI assistant that can run local commands. Supply the full Fliplet v0.6 package or give the assistant access to a trusted checkout with the engine. The [skill instructions](skills/fliplet/SKILL.md) alone cannot render video.
2. The assistant writes a three-shot JSON story with captions and explicit durations. If it can inspect the recording, it can use phrases and pauses to choose shot boundaries. Otherwise, provide a transcript or timestamps. Fliplet follows the JSON timings and does not automatically align scenes or lips to speech.
3. The assistant calls the CLI below with the original MP3, checks the video and audio tracks, then returns the actual MP4 and JSON. If the host cannot run the engine, use the JSON and command locally.

#### Local requirements and command

Keep the Python, Playwright and Chromium setup above. For audio only, install FFmpeg with MP3 decoding and AAC encoding, including ffprobe. On Debian or Ubuntu use `sudo apt install ffmpeg`. Check that `ffmpeg -version` and `ffprobe -version` both work on PATH.

```sh
python render.py story.json --audio voice.mp3 -o story.mp4
```

Use an existing local MP3. Quote paths containing spaces. The CLI checks the MP3 with ffprobe, measures decoded samples to account for encoder padding, and copies the original H.264 video into an MP4 with AAC narration starting at zero. The JSON controls shot boundaries and captions. Short tracks end in silence. Longer tracks produce an error showing both durations. Supply a shorter recording or edit the JSON timings within the story limits. A failed render leaves an existing output untouched.

Omit `--audio` for silent output. The editor remains silent. This workflow runs locally without voice generation, uploads, accounts or automatic lip-sync. Keep private recordings and rendered files out of Git.

Run `python test_audio.py` to check local import, silence padding and failure handling. The tests generate tones using FFmpeg's libmp3lame encoder in a temporary directory. The normal import path only needs MP3 decoding.

## Browser editor

Run `python3 -m http.server 3000` inside this folder and open http://localhost:3000 in a modern browser. No build, remote assets, AI account or API key required.

## Switch stories

Copy the full contents of [Kejar Bas](kejar-bas.json) into Story JSON, then paste [Payung Kecil](payung-kecil.json) back. Both run for seven seconds. No reload or submit button is needed. Load Demo restores Payung Kecil and pauses at zero. Changing scenes or actions restarts the timeline while keeping playback or pause active. Caption edits preserve the current time. Invalid input leaves the last valid story active.

Expand AI prompt for a copyable request. Paste JSON only. The player never executes pasted code.

## Story format

Use one shots array with exactly three objects. Each has numeric seconds (1–4, total 6–8) and a nonblank single-line caption (up to 24 UTF-16 units). Supply both scene and action on every shot, or omit both throughout for the original Payung Kecil sequence. Extra keys and unsupported pairs are rejected.

| scene | action | Animation |
| --- | --- | --- |
| park | rain, open, shelter | Rain starts, umbrella opens, character stays dry |
| street | spot, run, wave | Character spots the bus, runs, waves at the stop |

Each shot can use any listed pair. Example from Kejar Bas

```json
{
  "shots": [
    { "scene": "street", "action": "spot", "seconds": 2, "caption": "Itu bas saya!" },
    { "scene": "street", "action": "run", "seconds": 2.5, "caption": "Tunggu dulu!" },
    { "scene": "street", "action": "wave", "seconds": 2.5, "caption": "Nasib baik sempat!" }
  ]
}
```

## Sources

The fox, scenery, timing curves and props are procedural. See [third-party notices](THIRD_PARTY_NOTICES.md) for the two bundled MIT libraries and [release review](RELEASE_REVIEW.md) for provenance and exclusions. The main Fliplet license is undecided. This candidate is for private review only.

## Verification

Run `python test_stories.py` with Python Playwright and Chromium installed. The test uses the clipboard in a fresh headless browser context at 320 × 680. It pastes both stories while paused and playing, checks all bus captions, tests invalid pairs and malformed input, and checks for reloads and horizontal overflow. No physical devices tested.

## Download Video

On HTTPS or localhost, press **Download Video** to export a silent 360 × 640 video at 24 fps. It starts at zero and includes captions from the last valid story at the time of the click. Preview controls stay independent. If the automatic download is blocked, tap the Save link after encoding. Keep the tab open during export.

Requires WebCodecs VideoEncoder with H.264 (MP4 preferred) or VP8 (WebM fallback). The button is disabled when neither is available. The result link shows the actual file extension. Encoding runs locally. No story or video is uploaded.

The shared renderer draws the same 720 × 1280 canvas as the preview before downsampling. Local MIT libraries in vendor/ are npm mp4-muxer 5.2.2 and webm-muxer 5.1.4, each with its license. The WebM segment duration uses a durationMs override to include the final frame interval.

Run `python test_export.py` and `python test_export.py --webm` with the browser test dependencies above plus Pillow, FFmpeg and ffprobe. The latter simulates an unavailable H.264 encoder. Both runs download Kejar Bas from a preview paused at four seconds, inspect the file, compare eight decoded frames and caption areas with the preview, and play the file to completion in Chromium. Temporary downloads are isolated and removed after each test. These checks use a simulated mobile viewport for export and headless desktop Chromium for playback. No physical Android or iPhone tests.

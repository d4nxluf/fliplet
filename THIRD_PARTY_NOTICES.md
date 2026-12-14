# Bundled third-party code

Both JavaScript libraries are loaded locally. Their complete, unchanged copyright and MIT permission notices accompany the code. Keep both notices with redistributed copies or substantial portions.

| Package and source | Files in this distribution | Copyright and license |
| --- | --- | --- |
| [mp4-muxer 5.2.2](https://www.npmjs.com/package/mp4-muxer/v/5.2.2) · [upstream](https://github.com/Vanilagy/mp4-muxer) | package/build/mp4-muxer.mjs → vendor/mp4.js, package/LICENSE → [vendor/mp4-LICENSE](vendor/mp4-LICENSE) | Copyright (c) 2023 Vanilagy, MIT |
| [webm-muxer 5.1.4](https://www.npmjs.com/package/webm-muxer/v/5.1.4) · [upstream](https://github.com/Vanilagy/webm-muxer) | package/build/webm-muxer.mjs → vendor/webm.js, package/LICENSE → [vendor/webm-LICENSE](vendor/webm-LICENSE) | Copyright (c) 2022 Vanilagy, MIT |

## Local differences from the npm archives

- MP4 — omitted the unused AAC descriptor function and its dispatch entry. The upstream function cites an external answer whose contribution was not independently verified. The browser exports silent video. Optional CLI narration uses an external FFmpeg installation.
- WebM — the segment duration field accepts an explicit durationMs value so the last frame interval is counted.

The packaged modules were compared with these upstream builds after applying only those differences. No type packages are bundled.

## Scope

These license grants apply to their respective components. The Fliplet project license is undecided. Python, Playwright, browser binaries, codecs, fonts, Pillow, FFmpeg and ffprobe are external runtime or testing tools. None are included in the source distribution.

"""Run with python test_audio.py. Requires FFmpeg with libmp3lame and AAC."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import render

root = Path(__file__).resolve().parent
command = [sys.executable, root / "render.py", root / "kejar-bas.json"]


def tone(path, seconds):
    subprocess.run([
        "ffmpeg", "-v", "error", "-f", "lavfi", "-i",
        f"sine=frequency=523:sample_rate=44100:duration={seconds}",
        "-c:a", "libmp3lame", path,
    ], check=True)


with TemporaryDirectory() as directory:
    job = Path(directory)
    clip = job / "clip.mp4"
    voice = job / "test tone.mp3"
    tone(voice, 2)
    subprocess.run([*command, "--audio", voice, "-o", clip], check=True)
    tracks = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_name,start_time,duration,nb_frames", "-of", "json", clip,
    ]))["streams"]
    video, audio = tracks
    assert video["codec_name"] == "h264" and int(video["nb_frames"]) == 168
    assert audio["codec_name"] == "aac"
    for track in tracks:
        assert float(track["start_time"]) == 0 and float(track["duration"]) == 7
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", clip, "-map", "0:a",
        "-ac", "1", "-ar", "8000", "-f", "s16le", "-",
    ])
    assert len(pcm) >= 7 * 16000 and any(pcm[:1600])
    assert not any(pcm[33600:]), "Expected silence after the two-second tone"

    original = clip.read_bytes()
    stamp = clip.stat().st_mtime_ns
    invalid = job / "invalid.mp3"
    invalid.write_text("not an MP3", encoding="utf-8")
    long = job / "long.mp3"
    tone(long, 8)
    for path, reason in [(job / "missing.mp3", "not found"),
                         (invalid, "Invalid MP3"),
                         (long, "audio 8.000000s, video 7.000000s")]:
        result = subprocess.run([*command, "--audio", path, "-o", clip],
                                capture_output=True, text=True)
        print(result.stderr.splitlines()[0])
        assert result.returncode and reason in result.stderr
        assert clip.read_bytes() == original and clip.stat().st_mtime_ns == stamp

    # Exercise an encoder failure after partial output has already been written.
    def fail_mux(video, narration, target, length):
        target.write_bytes(b"incomplete")
        raise ValueError("simulated mux failure")

    with patch.object(sys, "argv", list(map(str, [*command[1:], "--audio", voice, "-o", clip]))), \
         patch.object(render, "render", return_value=(b"video", 7)), \
         patch.object(render, "combine", side_effect=fail_mux):
        try:
            render.main()
        except SystemExit as exc:
            assert exc.code == 1
        else:
            raise AssertionError("Expected mux failure")
    assert clip.read_bytes() == original and clip.stat().st_mtime_ns == stamp
    print("Audio checks passed")

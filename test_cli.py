"""Integration check for the command-line MP4 path."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parent
command = [sys.executable, root / "render.py"]
with tempfile.TemporaryDirectory() as directory:
    story = Path(directory) / "kejar-bas.json"
    story.write_bytes((root / story.name).read_bytes())
    subprocess.run([*command, story.name], cwd=directory, check=True)
    video = story.with_suffix(".mp4")
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-count_frames", "-show_entries",
        "stream=width,height,codec_name,r_frame_rate,nb_read_frames,start_time:format=duration,format_name",
        "-of", "json", video,
    ]))
    stream, = info["streams"]
    assert "mp4" in info["format"]["format_name"].split(",")
    assert stream["codec_name"] == "h264"
    assert (stream["width"], stream["height"]) == (360, 640)
    assert stream["r_frame_rate"] == "24/1" and stream["nb_read_frames"] == "168"
    assert float(stream["start_time"]) == 0 and float(info["format"]["duration"]) == 7
    original = video.read_bytes()
    story.write_text('{"shots":[]}', encoding="utf-8")
    result = subprocess.run([*command, story], capture_output=True, text=True)
    assert result.returncode and "exactly three shots" in result.stderr
    assert video.read_bytes() == original

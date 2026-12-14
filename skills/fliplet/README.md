# Fliplet story skill

Keep this directory in a checkout containing the [Fliplet CLI](../../README.md). An agent that accepts skill files can read [SKILL.md](SKILL.md). For plain chat, copy [prompt.txt](prompt.txt) and replace the final line with the idea. The prompt is plain text. Native skill loading, command execution and file delivery depend on the host.

## Local rendering

Use Python 3.10+ in an activated virtual environment. Run these commands from the checkout root.

```sh
python -m pip install playwright==1.62.0
# Only if chromium is absent from PATH
python -m playwright install chromium
```

Chromium must support WebCodecs H.264 encoding. The CLI prefers system chromium. If the downloaded build lacks H.264, use a compatible system build on PATH. The skill files alone do not include the engine.

## Try it

“On the way home, rain starts in the park. Open an umbrella, then wave at the bus stop. Use Malay captions.”

[Example JSON](examples/rain-to-bus.json) uses two park shots and one street shot. To render it locally, choose an unused output path.

```sh
python render.py skills/fliplet/examples/rain-to-bus.json -o rain-to-bus.mp4
```

For a JSON-only response, copy just the JSON into a new story.json and run `python render.py story.json`. Successful output is a silent, captioned MP4 beside the input. Existing output with the same name is replaced on success.

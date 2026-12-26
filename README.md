# neon-pixel-shorts

A free agent skill for making vertical 3D stories about numbers. A penny grows into a tower of coins, a robot makes a bad choice, and a chiptune speeds up with the count. Every object, letter and camera move is drawn in code. The output is a 1080×1920 MP4 at 30 fps.

The engine comes from *The $23 million fly book*. The included film is a new, 13.73-second example, *One penny, doubled every day*. It has word captions, music and effects, with no narration.

![Frames of the included example](docs/preview.jpg)

The skill comes from the video *I Reverse-Engineered 3 Viral Shorts* by Blip. It covers the look of the fly book. The woodpecker and the headbutt test are in [code-drawn-shorts](https://github.com/TrimlyxMedia/code-drawn-shorts).

## See the example

Clone the repo or unzip the download into a writable folder. If the folder is called `neon-pixel-shorts-main`, rename it to `neon-pixel-shorts`. Open a terminal **beside** the `neon-pixel-shorts` folder. Run these lines in order. Start with a new or empty `My Penny` folder.

```
node neon-pixel-shorts/scripts/short.mjs doctor
node neon-pixel-shorts/scripts/short.mjs new penny "My Penny"
node neon-pixel-shorts/scripts/short.mjs info "My Penny"
node neon-pixel-shorts/scripts/short.mjs still "My Penny" 0
node neon-pixel-shorts/scripts/short.mjs sheet "My Penny" --every 0.5
node neon-pixel-shorts/scripts/short.mjs video "My Penny"
node neon-pixel-shorts/scripts/short.mjs music "My Penny"
node neon-pixel-shorts/scripts/short.mjs mix "My Penny"
node neon-pixel-shorts/scripts/short.mjs finish "My Penny"
```

Look in `My Penny/out/`. Open `stills/00_0.00s.png` and `sheet.jpg` before the longer render. The finished film is `one-penny-doubled-every-day.mp4`. The file ending in `-sheet.jpg` shows the encoded film. `picture.mp4` is silent. Keep the skill folder available when working on the copy. The tool serves the shared engine from there.

## What you need

- Node.js 18 or newer, a recent Chrome, Edge or Chromium with WebGL2, ffmpeg with libx264, AAC and the ebur128 filter, and Python 3 with NumPy.
- `doctor` checks the programs and asks the browser which renderer it uses. It installs nothing. For a program outside the usual folders and PATH, append `--ffmpeg "path to executable"`, `--python "path to executable"` or `--chrome "path to executable"` to the doctor line. It saves those locations in a local `tools.json`. Keep that file private.
- A graphics card is recommended but not required. Drawing uses it by default. If the probe fails or the machine has no usable GPU, append **`--cpu`** to the doctor, still, sheet and video lines. This asks the browser to draw on the processor with SwiftShader. Use only trusted local film code. A browser policy that disables WebGL can block either mode.
- In Windows 10 tests on our busy PC, rendering all 412 frames took 312 seconds with a graphics card and 897 seconds with the processor alone (`--cpu`), about three times as long. macOS and Linux are untested.
- The tool uses a temporary browser profile and a server on 127.0.0.1 on your own machine. The runtime needs no internet, account, downloads, external fonts or npm install.

## Install

One command, for your program:
```
git clone https://github.com/TrimlyxMedia/neon-pixel-shorts ~/.claude/skills/neon-pixel-shorts      Claude Code
git clone https://github.com/TrimlyxMedia/neon-pixel-shorts ~/.agents/skills/neon-pixel-shorts      Codex
```

Without git, copy the whole `neon-pixel-shorts` folder to one location.

- For all projects use `~/.claude/skills/neon-pixel-shorts/`. On Windows that is `%USERPROFILE%\.claude\skills\neon-pixel-shorts\`.
- For one project use `.claude/skills/neon-pixel-shorts/` inside that project.

Check that `SKILL.md` is directly inside the folder. Restart Claude Code in the project where you want the film. Other agents that read Agent Skills can use the same folder.

## Start a film

> /neon-pixel-shorts Make a 20-second Short about a chessboard with one grain of rice on the first square and twice as many on each next square. Let the bot guess when the first bag runs out.

Give the agent the bag size or ask for a fictional contest. It asks up to four questions, shows the shots and waits for your yes. For narration, bring a local recording and its script. The tool can fit word timings and mix the recording. It does not generate a voice.

## Licences

[MIT](LICENSE) covers the skill, example and music code. The bundled three.js r185 modules have their [own MIT licence](LICENSES/three-MIT.txt). All 13 effects are CC0 1.0. [Credits](LICENSES/CREDITS.md) lists the source files and hashes. Check the rights to any material you add.

Made with care by Argonova (argonova.app).

---
name: neon-pixel-shorts
description: Make a 1080x1920 vertical 3D Short, Reel or TikTok in code with neon pixel lettering, a changing number, expressive bots, word captions, timed sound effects, original accelerating 8-bit music and optional recorded narration. Use for a price that climbs, a doubling puzzle, odds, a countdown, or a data story with a visual payoff. Needs Node.js 18+, Chrome, Edge or Chromium with WebGL2, ffmpeg and Python 3 with NumPy. Runs locally.
license: MIT for the skill and example. Bundled three.js is MIT. Effects are CC0 1.0. See LICENSES/CREDITS.md.
---

# Neon pixel Shorts

This is the method behind *The $23 million fly book*. In 53 seconds the price grew across seven sets and 27 shots. Claude Opus 5.6 wrote the code of the film. Here you have the reusable engine and a new film in `examples/penny/`.

## 1. Ask up to four short questions

Skip anything the user already told you.

1. What changes, and what should the viewer guess?
2. Which figures and sources should we use?
3. How long, and in which language?
4. Captions alone, or a recording and its transcript too?

If the idea is open, suggest a few comparisons that can be shown with one moving prop. Arithmetic works well for a first film. If a fact lacks evidence, mark it for checking or leave it out.

## 2. Show the beat plan and wait for a yes

Read [the guide](references/guide.md). Show a short table with time, new action, shot size and angle, number or words, and sound. Write the first frame and final picture in enough detail that the user can judge them. Give the source or formula for the figures. State what remains uncertain.

Put the whole choice and the subject in frame 0. Give the character a reason to take a side. Show the rule, then repeat it faster. Let the same prop explain the scale. Break the rhythm when the answer changes. Hold the answer through a final reaction or small joke.

**Wait for an explicit yes before creating the film.** If the user changes the plan, show the revised beats and wait.

## 3. Check the computer and make a copy

`SKILL_DIR` means the folder containing this file. Replace `PROJECT` with a fresh folder in the user's workspace. Quote paths. Below, a short command like `info PROJECT` means the same Node command with that ending.

```
node "SKILL_DIR/scripts/short.mjs" doctor
node "SKILL_DIR/scripts/short.mjs" new penny "PROJECT"
```

`doctor` installs nothing. A missing program can be named with `--python PATH`, `--chrome PATH` or `--ffmpeg PATH`. A graphics card is recommended but not required. Use it by default. If unavailable, use `--cpu` on doctor and on each drawing command. Both modes need working WebGL2. The tool serves the project and the included engine over local loopback.

In Windows 10 tests on our busy PC, rendering all 412 frames took 312 seconds with a graphics card and 897 seconds with the processor alone (`--cpu`), about three times as long. macOS and Linux are untested.

Read the copy's `timeline.js`, `stage.js` and `film.js` and [the engine reference](references/engine.md). Keep `film.html` as the entry point. Work in the copy. Leave the installed example intact.

## 4. Write one clock

- Put shot starts, lengths, number changes, caption groups, hits and music sections in `timeline.js`. Use frame numbers for pictures. Derive seconds for sound by dividing by 30. A cut, the impact, the star and the sound must follow the same event when you retime it.
- Calculate figures from inputs. For prices use integer cents and round only for display. Test the first, turning and last values independently. For a story about measurements, keep the original data, units, date and source with the project.
- With voice, write a JSON list of sentences in `voice/lines.json`. Run `voice plan PROJECT --rate 3.5`, then `voice fit PROJECT recording.wav` when the take exists. If available, add `--words timings.json` with `[word,start,end]` rows in seconds. Without it the tool estimates words between pauses. Check the names, numbers and gaps.
- Load the generated `words.js` before `timeline.js` in the HTML. Use `WORDS.voice` for the voice path. Derive events and caption groups from actual word starts. Allow time after the last word for the final picture. See the voice example in the reference.
- Run `info PROJECT`. Resolve each CHECK. Test the pace against the plan.

## 5. Draw and look

Build the subject first. Use bevelled solids with small textures, a strong key, a cool rim and visible air. Make a clear silhouette before adding glow. Build each place once. Set every position, pose, light, screen and lens value from the frame. Use `hash` for repeatable variation. Seeking backwards must give the same picture.

```
still PROJECT 0
sheet PROJECT --every 0.5
sheet PROJECT --from 0 --to 10 --every 0.25
strip PROJECT 2.5 --n 12
```

Open the pictures. Test with the sound off. Can you read the offer at phone size, follow the counter and tell how the character feels? Check both sides of every cut. Move any label that crosses the caption band. Check the closest and widest angles, then the frame of each impact. Repair and repeat. Show the opening still and a sheet before the full render.

## 6. Render, score and mix

1. `video PROJECT` writes `out/picture.mp4`. Start with one browser. With `--workers 2`, inspect `out/join_1.jpg` for a jump. If the machine is busy, allow more seconds with `--wait 900`.
2. `music PROJECT` writes the chiptune from the score. Tighten the pulse with the steps. Leave space for the joke. Use a different root or response phrase when changing subjects.
3. Give every landing, lock, count and flash a sound cue. Use the 13 effects in [Credits](LICENSES/CREDITS.md), or cleared files in `PROJECT/sfx/`. The example varies the rate for repeated ticks. The full production used a different recording each time.
4. `mix PROJECT` places the hits and ducks music under speech. Rerun music and mix after a timing change, and video after any picture or timing change.
5. `finish PROJECT` joins picture and sound, decodes the MP4 and makes its contact sheet. Inspect that sheet and the measurements. If AAC pushes the peak too high, use `mix PROJECT --ceiling -4` and finish again. Correct any failed checks.

## 7. Deliver

Give the MP4, sheet, editable project, measured results, sources, sound credits and any remaining limitations. Say which tests you actually ran. Have someone listen on a phone and headphones. Leave publishing to the user.

# How a number becomes a story

These figures come from our frame and sound measurements of a reference Short, the code of *The $23 million fly book*, and the delivery check of our finished MP4. The reference influenced the format. Use new subjects, sets, dialogue, music and acting.

| Measure | Reference | Our film |
|---|---|---|
| Picture | 1080×1920, 30 fps | 1080×1920, 30 fps |
| Time | 52.73 s, 1,582 frames | 53.233 s, 1,597 frames |
| Shots | 23, mean 2.29 s, median 2.33 s | 27, mean 1.97 s |
| First price | Panel at 0.67 s, settled at 1.60 s | Visible in frame 0, settled at 2.2 s |
| Median of frame medians (luma) | 42/255 | 43/255 |
| Captions | Up to 663 px wide | Some reached about 830 px |
| Encoded sound | −13.7 LUFS, −1.2 dBTP, range 2.0 LU | −14.1 LUFS, −2.2 dBTP, range 2.3 LU |

## 1. Show the bet before you explain it

Start with one object, a price or comparison, and a question the viewer can answer. Keep the words complete in frame 0. Spin the object into the light. Give its price a destination within two seconds. Our own price ran 0.2 seconds over that target.

In a long story give the viewer a surprise by about seven seconds. Then explain the rule. In the reference the ladder of conditions occupied 17 seconds, about a third of the film. Each step took about three seconds. Keep the earlier result visible as the next one arrives. Pull back once to make the scale clear. Return to the original choice and let the character answer with a gesture.

For the small example, watch the first choice, the laugh, the growing stacks, the change of face and the rejected request to switch. Keep the answer visible through the joke.

## 2. Make the arithmetic inspectable

Write down the source, units, date and exact claim before drawing a number. Distinguish an asking price from a sale. If several articles quote one witness, say so. For a puzzle, give the assumptions and a formula. A world record needs its source and date. A fictional contest needs a clear rule.

In the penny film the offer is fixed. Day 1 starts with one cent. Multiply yesterday's **daily amount** by two. Day n in cents equals `2 ** (n - 1)`. Find the first day strictly greater than the offer in cents. Use integer comparisons and format dollars only for display. The last picture says **the amount on day 30**. A sum across days answers a different question. Each new layer in the tower marks a doubling. The display gives the actual money.

An interpolated price works for a count-up to a known result. For discrete observations or days, change the label and the value together. Never imply an invented intermediate measurement. Make each number move, then mark its landing within five frames with a light, tick, bounce or reaction. The production used a 0.45 s ease-out for the price ladder, a 13% panel kick and a star lasting 0.45 s.

## 3. Pace and motion

- For 50–60 seconds, plan roughly 20–26 shots at 2.0–2.6 seconds each. The longest reference shot was 4.60 seconds and the shortest 1.33. Our film cut faster. The 13.73-second example compresses the steps into ten shots.
- Alternate a close face, a medium view with hands and counter, a low climb and a wide reveal. Hold the answer long enough to read while the character keeps acting.
- In a typical reference second we counted four or five motions by eye. Combine a push, a turning prop, drifting dust, a changing panel and one timed glint. The reference had 1.5% still frames and a longest near-still stretch of 13 frames. Aim below 2% still. Our film had no frozen frames. The last ten deliberately faded.
- Keep every path seekable. A jump uses `4*h*u*(1-u)` above a line between the endpoints. Derive the squash from the landing frame. Use an instance index and a fixed seed for pieces, calculate their arcs from elapsed time and let gravity bring them back.

## 4. Light and material

Build low-poly shapes with bevels. The pixels come from tiny maps, screens and letters. Reserve individual cubes for digits that need depth or have to break apart. In our engine a 32×32 grain map repeats on a box at about ten texture pixels per world unit. A bot's face is only 40×28 pixels.

| Job | Sampled colours or production settings |
|---|---|
| Dark corners and blue rooms | `#000106`, `#070712`, `#041143` |
| Object and sky rays | `#347DFF`, `#0933B3`, `#020E37` |
| Money and gold emphasis | `#FBAA40`, `#EFB624`, `#FED751` |
| A rule is met | `#2BCC72` over `#0F673F` |
| Camera | Start at 36° vertical field of view. Move the eye and target together for impact. |
| Lens | Five bloom scales from ¼ to 1/64, threshold 1.05, bloom 0.27, barrel 0.16, colour split 0.0032, saturation 1.12 |

Put a spotlight above and to one side, a cool light behind the silhouette, then a small local light where the screen or coin would spill light. A beam makes the cone visible. Set the dust time on every frame. The production used 110–260 particles per set. Move the lights with a travelling subject. The room stays dark as the money turns the middle gold.

`finish` downsamples each frame to 108×192, takes its median luma and reports the median of those values over time. Target 30–60 on a 0–255 scale. Aim for the subject area at least four times as bright as the corners. We measured seven times in our film. Check corners and faces separately by eye. If everything is grey, lower the fill and beam first. If a digit loses its holes, reduce its brightness or halo.

## 5. Lettering at 1080×1920

- Put the caption at x 540, y 969, within 15 px vertically. It sits in the middle. Stage the eyes above it and a price below, or a high counter clear of the eyes.
- One to three words in capitals, 28–37 px high. The measured median hold was 0.67 s and median width 485 px. Aim below 663 px. Shorten the phrase before making the letters tiny.
- Use a dark outline, about 7 px above and below. Pop in over two or three frames. The production used scales 0.86, 0.95, 1.03, 1.00. Keep the captions sharp by drawing them after the lens. Put a gold accent on the key word. The reference used gold in 38% of frames.
- Place captions within three frames of the word. The production started about one frame early and held through short pauses of up to 0.45 s. Check every figure against the recording. Use word timings where possible.
- In this example keep important text inside x 60–1020 and y 200–1500, even when a panel jumps towards the camera. About 800 px wide worked for the opening panel. Measure the widest price with `pxW`. Check each tilt on the sheet.

## 6. Cuts

The measured 22 cuts were 11 smears, three flashes and eight hard cuts. No dissolves. The reference used 2–3 blurred frames out and 2–4 in. Our lens takes 19 samples on a smear. Use three frames before and four after, reversing the strength on the incoming side. Give each move a different direction or axis. Cut cleanly between related views. Keep fast blur off a result that the viewer only sees once.

We measured 20 sudden luma jumps above 18 levels in the reference. Bursts lasted one to five frames. Our delivery check found eight sudden flashes, seven with a nearby sound. Keep bright changes tied to an event. Aim for a sound within 0.1 s of at least 80% of them. Check the contact itself frame by frame.

## 7. Voice, music and effects

For a fast read, plan 200–220 words per minute including pauses. The reference measured about 215. Our cut used 10 ms speech windows, short gaps mostly 0.10–0.30 s and one 0.85 s pause for a reveal. Check the actual recording before locking the edit. Without a voice, let each short caption have a complete thought.

The production score started around 112 BPM, hit 136 on the daily steps, 142, 148 and 154 on the ladder and 160, 166 and 172 at the peak. It dropped to 96 for a reaction and left a hole for the crash. These are the score's tempo targets. The writer uses a band-limited pulse, stepped triangle bass, sixteenth-note chord rolls, noise drums, a short stereo room and a dip under the kick. Use whole beats per shot when the cut should fall on a downbeat. For a shot of F frames at 30 fps, BPM equals `beats * 1800 / F`.

Our film had 166 effects, each from a different recording. The compact kit repeats selected effects at different speeds. Tick on each digit step, lead a whip with air, put the weight of a thump at contact and leave room for the last gag. In the production mix the voice measured −17 LUFS, effects −22.6 and music −31.2 before final gain. It used a 13 dB music offset and 2 dB speech duck. Raise the music for a silent film.

Aim for −14 ±1 LUFS, true peak at or below −1 dBTP and loudness range at most 3 LU. The mixer limits near −2.8 dBTP to leave room for AAC. Measure the delivered file and listen for covered words or tiring repeated ticks.

## 8. Last pass

1. Check frame 0 at phone size. Read both sides before the cut.
2. Inspect sheets every 0.25 s, ten seconds at a time. Look for repeated entrances, empty frames, cropped digits and crossed sight lines.
3. Check strips around each contact. If two workers were used, inspect their join from the actual video.
4. Recalculate the milestones. Verify the claim, unit, spelling, source and last picture.
5. Decode the final file with `finish`. Read every check, inspect the encoded sheet and listen once on headphones and once on a phone.

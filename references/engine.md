# Engine reference

The command serves `film.html` at the root of a private loopback server. Start there through `preview PROJECT`, `still`, `sheet` or `video`. Opening the HTML directly from disk skips the server. A project copy of `engine/` takes precedence over the installed one. Keep both vendor modules together.

The page loads `engine/start.js` (error reporting), the project clock, and the module that calls `drive`. The example's `stage.js` builds each place once. `film.js` sets the whole pose from frame i and draws it. In a project module you can import helpers from `/engine/core.js` and three.js from `/engine/vendor/three.module.min.js`. The relative imports in the example also work in the source tree.

## timeline.js

Set `globalThis.TIMELINE` to plain data. Both Node and the page run the file. Keep the clock independent of the browser. The built-in film is 1080×1920, 30 fps. Choose whole frames and divide by `fps` for seconds.

| Field | Meaning |
|---|---|
| `title, fps, dur` | Name, 30, seconds. The tool rounds the frame count once. |
| `shots` | Example objects have `start, stop, name, cut`. Start is inclusive and stop exclusive, both frames. The lens needs start and cut. |
| `beats` | `[seconds, description]` for pacing checks. |
| `days, fx, caps` | Example-specific values, event frames and caption groups. Change these for a new story. |
| `score` | Rows `[seconds, bpm, MIDI root, energy]` in increasing time order starting at zero. BPM 40–240, root 24–60, energy 0–3. Zero is a sparse reaction. A whole number of beats per shot aligns the next downbeat. |
| `music` | `{file:'out/music.wav', under:13, duck:2, fade:1.6}`. Offset in dB below the −17 LUFS reference, further dB reduction under speech and final fade in seconds. For cleared local music change file and skip generation. |
| `cues` | `[seconds, file, gainDB, options]`. Resolve the short name in project `sfx/` first, then the kit. The loudest 50 ms set the level. Zero gain means a normal hit. |
| Cue options | `rate` changes pitch and speed, `pan` is −1 to 1, `ss` skips source seconds, `max` caps length, `in` and `fade` set fades in seconds. To repeat a sound, change rate and set `again:true`. |
| `bed, voice` | Optional loop `{file,gain,rate}` and optional recording path relative to the project. |

### With narration

Write `voice/lines.json` as an array of sentences. `voice plan` estimates a take. `voice fit` reads an actual recording and optionally a word list from `--words FILE`. The tool creates `words.js` and fit also writes `voice/vo.wav`. Add `<script src="words.js"></script>` immediately before the timeline script. Node picks up the same file automatically.

For a line such as “Double it again.” use this inside your new clock. Each row in `WORDS.words` has word, start and end in seconds and zero-based line index. Use the start of the third word for both the action and the hit. Group the preceding two words together. Add further lines the same way.

```js
const line = WORDS.words.filter(row => row[3] === 0);
const frameOf = j => Math.round(line[j][1] * fps);
const punch = frameOf(2);
const caps = [[0,2],[2,3]].map(([a,b]) => ({
  frame: frameOf(a),
  words: line.slice(a,b).map(row => row[0].toUpperCase()),
  gold: line.slice(a,b).map(() => a === 2)
}));
const cues = [[punch / fps, 'lock', -3]];
const voice = WORDS.voice;
const dur = Math.ceil(WORDS.dur * fps) / fps;
```

Include those fields in the returned timeline. Show a hook before the first word, handle empty caption intervals with `caption(null)` and let long pauses clear the line. Use `WORDS.starts` for line starts. Recompute shot ends and the score when the voice changes.

## Functions

Unless specified, positions and sizes are world units. Angles are radians except for camera field of view. `p` is the parent in construction calls. A colour can be a hex number, CSS hex string or three.js Color. Create meshes once. Update their properties inside the pose function.

### px.js

| Call | One use |
|---|---|
| `hash(n)` | `hash(i+7)` gives repeatable scatter from 0 up to 1. |
| `canvas(w,h,fn)` | `canvas(64,32,draw)` calls optional draw(context,w,h) with smoothing off. |
| `tex(canvas,{rep,smooth,lin}={})` | `tex(c,{rep:true})` tiles a pixel map. Smooth filters magnification, lin skips sRGB decoding. |
| `radial(p=2)` | `radial(3)` makes a tighter glow texture. |
| `pxEll(g,cx,cy,rx,ry,rot,col)` | `pxEll(g,10,10,9,9,0,GOLD)` stamps the coin face. |
| `pxW(s,k=1)` | `pxW(price,2)` checks a price against its texture width. |
| `pxText(g,s,x,y,k,col,al='l')` | `pxText(g,'DAY',w/2,4,1,CY,'c')` draws seven rows down from y. Align l, c or r. |
| `cells(s)` | `cells('42')` gives occupied cells o from the bottom and width w. |

`GL` holds the seven-row alphabet. It covers English capitals, digits and a small set of symbols. Unsupported letters appear as question marks. Add glyphs and check them before promising another script. `TX` holds grain, wood, panel, brick, stack, steel, glow and star.

### core.js · time and camera

| Call | One use |
|---|---|
| `cl(x,a=0,b=1)` | `cl(k)` keeps a light blend in range. |
| `pr(t,a,b)` | `pr(t,start,end)` gives progress from 0 to 1. Use distinct endpoints. |
| `lerp(a,b,k)` | `lerp(11,9,k)` pushes two units in. |
| `io(x)` | `io(k)` eases both ends of a pan. |
| `out3(x)` | `out3(k)` slows a turn. |
| `out5(x)` | `out5(k)` brakes a fast counter. |
| `in3(x)` | `in3(k)` accelerates a falling prop. |
| `back(x,s=1.7)` | `back(k,.8)` overshoots a sign's resting size. |
| `imp(t,t0,d=.35,f=34)` | `imp(t,hit)` gives a decaying wobble for d seconds at f radians per second. |
| `V(x,y,z)` | `V(0,1,9)` creates a Vector3. |
| `hop(t,start,duration,a,b,height)` | `hop(t,jump,.4,A,B,1)` gives a point on a parabolic jump between vectors. |
| `look(cam,p,q,fov=36,roll=0)` | `look(cam,eye,target)` aims the perspective camera. Update its world matrix before pinning. |
| `camera(cam,p,q,t,fov=36,roll=0,shake=0)` | `camera(cam,eye,target,t,36,0,.05*hit)` adds sway and impact and updates the matrix. |
| `pin(obj,cam,x,y,width,units,depth=3,tilt=0,roll=0)` | `pin(sign,cam,540,380,800,4)` positions a four-unit wide scene child in design pixels before the lens. |

### core.js · building and lighting

| Call | One use |
|---|---|
| `scene(sky=0x3355cc,strength=.5,fog=0,near=10,far=36)` | `scene(0x4460e0,.55,0x02030e)` adds hemisphere light and fog. |
| `grp(p,x=0,y=0,z=0)` | `grp(sc,0,1)` gives the arm a pivot. |
| `boxUV(g,d=10,sz=32)` | `boxUV(geometry,8)` projects repeating UVs at eight texels per unit for a sz-pixel map. |
| `chamfer(w,h,d,c=.05,den=10)` | `chamfer(1,1,.25,.02)` gets cached bevelled geometry. Zero bevel makes a plain box. |
| `mat(col,o={})` | `mat(CY,{map:TX.steel,r:.4,m:.3})` sets roughness and metalness. Also e and ei for emission, op for opacity, ds for two sides. Clone before changing a cached material. |
| `neon(col,k=2)` | `neon(GOLD,1.1)` makes an unlit luminous trim. |
| `box(p,w,h,d,m,x=0,y=0,z=0,c=.05,den=10)` | `box(sc,5,.2,2,steel)` adds a counter. |
| `cyl(p,r0,r1,h,n,m,x=0,y=0,z=0)` | `cyl(sc,.25,.3,.1,12,steel)` adds a twelve-sided button with top and bottom radii. |
| `pt(p,col,I,x,y,z,d=14)` | `pt(sc,CY,6,0,2,1,5)` spills light over distance d. |
| `spot(p,col,I,x,y,z,tx,ty,tz,ang=.6,pen=.6,shadow=1024)` | `spot(sc,0xffffff,120,-4,7,7,0,1,0)` aims at the subject. Set shadow to 0 to skip its map. |
| `glow(p,col,size,x=0,y=0,z=0,k=1,map=TX.glow)` | `glow(sc,CY,3,0,1,0,.2)` adds a soft additive sprite. |
| `setGlow(s,k)` | `setGlow(halo,.2+hit)` pulses it without changing the base hue. |
| `star(p,x,y,z)` | `spark.at(t,hit,2,0xffffff,.5)` animates the returned star with start, size, colour and lifetime. |
| `rays(p,size,z,colA,colB,n=18)` | `r.u.r.value=t*.12` turns the returned plane. Set u.gold.value for a money sweep and u.k.value for strength. |
| `beam(p,r0,r1,h,col,k=.5)` | `beam(sc,.4,2,8,CY,.12)` draws a visible open cone. Pair it with a light. |
| `dust(p,n,sx,sy,sz,col=0x9fc4ff,seed=1)` | `d.u.t.value=t` moves the returned particles through their box. |
| `screen(p,w,h,cw,ch,draw,{k=1.6,x=0,y=0,z=0,ds}={})` | `display.set(day)` calls draw(context,cw,ch,day) only on change. Repaint the background. `display.bright(k)` sets intensity. |
| `money(v,c=2)` | `money(cents/100)` formats dollars with c decimal places. |

### props.js

Palette constants are BLUE, GOLD, CY, PK and GR.

| Call | One use |
|---|---|
| `bot(p,kind=0)` | `const b=bot(sc)` builds the short blue version. Kind 1 is tall and pink. |
| `blink(t,s=0)` | `b.face('ok',1,0,blink(t,1))` offsets blinks by character. |
| `panel(p,w,h,cw,ch,draw,{col=GOLD,k=1,fr=.05}={})` | `sign.set(value)` redraws dark glass. The group exposes s, bars and halo. fr sets border thickness. |
| `voxText(p,str,u,m,seed=1)` | `digits.explode(elapsed,floor,6,16)` scatters u-sized cells with power and gravity. The floor is local. `digits.rest()` resets. w and h give dimensions. |
| `coins(p,n)` | `pile.at(i,x,y,z,rx,ry,rz,k)` places one of n coins. Rotations default to 0, scale to 1. Limit pile.count to live instances. |

`b.face(expression,lx=0,ly=0,blink=0)` takes ok, happy, smug, evil, sad, wow, dead or off. Use −1, 0 or 1 for eye direction. `b.chest.set(text,on)` lights a short label or an empty-string meter. `b.pose({aL,aR,hx,hy,hz,lean,ty,sq})` resets missing values to zero. Each arm is [forward lift, outward lift, elbow bend]. Head rotation is hx, hy, hz. The torso leans and turns by lean and ty. sq squashes the whole body. Scale a parent group if needed.

### lens.js and drive.js

| Call | One use |
|---|---|
| `lens(i,shots)` | `const L=lens(i,shots)` resets transient effects and sets the cut for this frame. |
| `caption(words,gold=[],u=0)` | `caption(['DAY','ONE'],[false,true],age)` pops the second word in gold. Age is seconds. Use null to clear. |
| `title(lines,y=430)` | `title([['WIN',20,9,'#ffd23f']],330)` centres [text, top offset, pixel scale, colour] in a 420 px band. Use null to clear. |
| `frame(scene,cam,i)` | `frame(sc,cam,i)` renders the scene, glow pyramid, lens, overlays and fade to the renderer R. |
| `drive(render,T)` | `await drive(render,TIMELINE)` calls render(seconds,frame) for preview, stills, sheets or capture. |

`L` holds barrel, ca, vig, exp, bloom, flash, flashC, tint, edge, smear, zoom, roll, sat and fade (1 visible, 0 black). Set vector and colour values in place. Assign any changed base grades every frame. CAPY is 969 and CAPH is 150. A cut is null for hard or a pair such as `['x',.16]`, `['y',-.17]`, `['xy',.15]`, `['zoom',.5]`, `['roll',-.5]` or `['flash','#ffefc0']`.

The CLI accepts seconds for still, sheet and strip. Video ranges use integer frames, end excluded. Raw WebGL rows arrive bottom first. The encoder flips them once. A missing page module or shader error goes to the terminal. Start diagnosis with one still and the WebGL2 line from doctor.

---
name: vidjutsu-blueprint-yapper
description: Make a Blueprint Yapper short with VidJutsu (say /vidjutsu-edit <take> blueprint-yapper), a 9:16 reel where a presenter talks in a window under animated graphics that show the tool, repo or library being shared, with the real page, real clicks and the tool's own demo footage, sound effects and a music bed. Use when the person asks for a Blueprint Yapper (blueprint-yapper), or for a Yapper without naming another Yapper style, a "this tool does X" short, or a short about a resource, and has a raw talking-head take (or will record one). Recreates one proven reel near verbatim and ships the look, the kit, starter scenes and the tools. Needs the VidJutsu MCP server or CLI.
license: Apache-2.0
metadata:
  version: "2.3.0"
  creator: VidJutsu
---

# Blueprint Yapper

A 9:16 short, 30 to 50 seconds, about one resource someone can use today: a
tool, a GitHub repo, a library of skills or prompts. The presenter talks in a
rounded window at the bottom of the frame, and their head breaks out over the
window's top edge. Above them the graphics show what they're talking about,
and they show the real thing: the actual repo page with a camera moving over
it, marker highlights landing on the words being said, a cursor that clicks
the real button, the tool's own demo clips, a star count that counts up. Every
few seconds the graphics take the whole screen, then the presenter comes back.
The last beat is the presenter full frame with the call to action in a pill.
Sound effects land on every move, under a quiet music bed.

The method is simple and strict: **every Yapper is a recreation of one proven
reel**. You don't invent a structure. You take a reel that already beat its
account's median by 3x or more, keep its beats, line lengths and pacing, and
swap only the subject. [references.md](references.md) lists the reels this
look was built from and what each one teaches.

Use the defaults and don't ask first. The first render is the proposal. Ask
only where a step below says to.

## What ships with this skill

| Path | What it is |
| --- | --- |
| [look.md](look.md) | The look: palette, type, motion, the frame's zones. |
| [references.md](references.md) | The proven reels behind the look, as rules you can reuse. |
| `files/kit/yap.css`, `files/kit/yap.js` | The kit: layout, ten drawn card types, motion. Every scene loads it. It draws no captions. |
| `files/kit/shots.css`, `files/kit/shots.js` | Shots: the cards that show real things (`page`, `crop`, `demo`, `odo`). |
| `files/kit/fonts/` | Bricolage Grotesque, Inter, Instrument Serif italic, JetBrains Mono (all SIL OFL 1.1). |
| `files/kit/overlay.css`, `files/kit/overlay.js` | The caption overlay: the captions (and a step rail, for a style that has one) as one transparent film. |
| `files/scenes/01-hook` ... `11-cta` | Eleven starter scenes, one per beat: the sample's own scenes, each with its real captures in `img/`. They time their moves with `cue("phrase")` and carry a sample `cues.js` so they draw on their own. |
| `files/scenes/json-install`, `files/kit/theme.json` | A starter JSON scene (`scene.json`, a sample `cues.json`) and the theme that draws it in this look; see [A JSON scene](#the-scene-config). |
| `files/scenes/overlay` | The caption overlay scene (`index.html`, its `beats.js`, a sample `cues.js`). |
| `files/film.json`, `files/film-overlay.json` | The sample's films: 1080x1920, the eleven scenes and their seconds (32.63 s), and the overlay as long as the cut. Both are review drafts (15 fps, 540). |
| `files/tools/` | Tools that run on your machine (Node 22+, Python 3, ffmpeg, Chrome); see [The tools](#the-tools). |
| `preset.json` | The gallery entry (name, use, category, tags, sample). |
| [sample/sample.mp4](sample/sample.mp4), `sample/poster.jpg` | The approved sample short (33 s, 1080x1920) and its poster. |
| [sample/script.md](sample/script.md) | The sample's script, beat by beat against the reference reel. |

Watch the sample at its permanent link:
https://github.com/Blurware/vidjutsu-skills/raw/main/skills/vidjutsu-blueprint-yapper/sample/sample.mp4
(poster: the same path with `poster.jpg`). Point people at that link, not at a
render's watch link, which expires after seven days.

The starter files are also at
`https://vidjutsu.ai/.well-known/skills/vidjutsu-blueprint-yapper/files/<path>`.

Blueprint Yapper is also a VidJutsu style in every account (`styles`, id
`blueprint-yapper`): `get_style blueprint-yapper` returns its look, guide and
layouts, `use_style {style: "blueprint-yapper", workspace}` copies the kit
and the starter scenes straight into a graphics workspace (no upload from
your machine), and `apply_layout {project, style: "blueprint-yapper"}` lays
out the presenter window.

## Defaults

| Setting | Default | Meaning |
| --- | --- | --- |
| `canvas` | 9:16 | `init` the project with `canvas: "9:16"` (1080x1920). |
| `length` | 30 to 50 s | After pauses are cut. About 110 to 150 spoken words. |
| `beats` | 8 to 11 | One scene per beat, 1.5 to 6 s each. |
| `pause_cut` | 0.3 s | Pauses this long or longer are cut, keeping 0.08 s at each side. |
| `look` | paper | Light grid ground. `ink` is the dark variant. |
| `accent` | `#2F6BFF` | One accent color per page. |
| `fps` | 15 for review drafts, 30 for the final | Film frame rate. A draft is `fps: 15` with `draft: 540` (or 720) in the film; the final is `fps: 30`, no `draft`. Scenes are pure functions of `t`, so nothing else changes. `subframes` 1 (the moves are short pops). |
| `cues` | always | Pass `cues {project}` to `make_graphics`: scenes and the overlay time themselves on the take's words, not on seconds. |
| `captions` | overlay | Captions are their own transparent film on their own track, never drawn in a scene. |
| `loudness` | -14 LUFS | Final mix, true peak at most -1 dB. |

## The presenter

The person brings one raw take: the script read straight through, phone
upright, sound and picture in the same file. Ask once for it if they haven't
sent it. What the take needs:

- The face in the top half of the frame, with room above the head: the window
  is cropped at the forehead and the top of the head is drawn over the
  window's edge (see [Head room](#head-room)).
- A steady camera and a plain, quiet room. Small mistakes are fine: a restart
  is cut like any other pause.
- The script as written. If they change a line, the script table follows what
  they said.

## Steps

1. **Pick the reference.** One reel, 3x or more its account's median views,
   in this format (presenter plus graphics about one resource). Start from
   [references.md](references.md), or from the person's own bank of
   outliers. Write down its link, views and multiple of the median.
2. **Write the script near verbatim.** Keep the reference's beats in order,
   its sentence lengths and its turns of phrase ("Here's how you can...",
   "It's called...", "Here's the clever part"). Change only what must change:
   the resource, its numbers, what it does. Save it as a table, one row per
   beat: `Beat | Reference line | Our line`, then two lines under it:
   **Took** (what you kept) and **Changed** (what you swapped and why). Every
   number on screen must be true today: check stars, counts and prices at the
   source on the day.
3. **Pick the call to action.** Rotate per page, per week:

   | Ask | Times a week | Last line |
   | --- | --- | --- |
   | Comment a keyword, get the link by DM | 3 | "comment KEYWORD down below and I'll DM you the link" |
   | DM me a keyword | 1 | "DM me KEYWORD and I'll send it over" |
   | Check the pinned comment | 1 | "the link is in the pinned comment" |
   | Follow for more | 2 | "follow for more tools like this" |

   On YouTube Shorts there are no DMs: swap keyword and DM asks for the
   pinned comment.
4. **Bring the take in.** `create_upload` + `complete_upload` (or `ingest` for
   a link). The answer has the video (`media`) and its sound (`audio`).
   `init` the project with `canvas: "9:16"`; it starts in Editing.
5. **Lay it out and cut the pauses.** One `edit`: `add_media` both, the sound
   on `a1` from 0 and the video on `v2` from 0, full frame
   `{x: 0, y: 0, width: 1000, height: 1000, fit: "cover"}` (layout numbers are
   whole numbers on the 1000x1000 grid; times are strings like `"12.5"` or
   whole seconds). Then `make_transcript` on the take, poll `render_status`,
   and `timeline_words` with `pause: 0.3`. Send every pause as one
   `cut_pauses` edit, each range shortened by 0.08 s at both ends, plus the
   silence before the first word and after the last (keep 0.2 s after it).
   It cuts all tracks at once, so voice and lips stay together. Read
   `timeline_words` again and save it as `words.json`: these post-cut times
   are the ones the scenes use. Keep the ranges you cut as `cuts.json`
   (`[[start, end], ...]` in source seconds) for the head pop-out.
6. **Cut it into beats.** Split the script into beats on sentence ends and
   give each a layout, alternating so the screen changes every 2 to 5
   seconds:

   | Beat | Layout | What's on screen |
   | --- | --- | --- |
   | Hook | split | The real repo page; the camera pushes in on the line that matches the promise, a marker lands on it. |
   | Proof | card | The star count: the cursor clicks the real star button, a lens pops it out, a counter counts up. |
   | Count | card | How many tools: the page's tool table scrolls past behind a big number. |
   | Tour | split | Three to five of the tool's own demo clips, one per thing named, each with its real command typing. |
   | Works with | card | The page's line that lists them, each name popped out with a lens as it's said. |
   | The turn | split | "Here's the clever part": the project's site or docs, highlights on each word of the claim. |
   | Detail | card | The thing it does, shown on its real output (a report, a result card), one lens per item said. |
   | So | split | The README's "why" paragraph, the key phrase highlighted, the old way struck through. |
   | Local / free | card | The page's no-keys or license lines, highlighted one by one. |
   | Install | split | The real install command on the site; the cursor clicks Copy. |
   | CTA | face | Presenter full frame, the ask in a pill. |

   Write `plan.json`, one entry per beat with its opening words:
   `[{"dir": "01-hook", "layout": "split", "first": "This free"}, ...]`, and
   run `python3 tools/beats.py words.json plan.json`. It writes `beats.json`,
   `beats.js` (the layout of each beat, for the caption overlay), `film.json`
   and `film-overlay.json`: each scene starts 1 to 2 draft frames before its
   first word, so the card is already moving when the word lands, and the film
   ends 0.2 s after the last word. Both films are review drafts (fps 15,
   `draft: 540`); `--final` writes the 30 fps full-size pair. Scene starts sit
   on a 15 fps grid, so the draft and the final cut at the same frames. A beat
   of one short sentence (1.5 s) is fine.
7. **Capture the real things.** For every beat that shows a page, capture it
   with `tools/capture_page.mjs` (see [Real pages and clicks](#real-pages-and-clicks)):
   the repo page, the project's site, the README sections you'll show. Turn
   each demo clip the repo ships (GIFs and videos in its README or docs) into
   a sprite sheet with `tools/make_sheet.py`. Use only what the resource
   itself publishes, and check that every number on it is today's.
8. **Build the scenes.** For each beat, copy the starter scene closest to it
   (or start from `use_style`, which puts all eleven in the workspace). The
   starters are the sample's own scenes, each with its captures in `img/`:
   swap in your captures and re-aim `cam`, `marks`, `lenses` and `cursor` at
   their pixels, keep the moves, and re-aim each `cue("phrase")` at
   your words and set `seconds` from the film. Delete the scenes your script has no beat for. Drawn cards are
   only for a beat with nothing real to show. Load `kit/shots.css` and
   `kit/shots.js` after the kit, and write its
   `Yap.scene({...})` config (see [The scene config](#the-scene-config) and
   [Shots](#shots)). Put every image it uses in the scene's own `img/`
   folder. **Time every move on a word, never on seconds:** load `cues.js`
   before the kit and write `at: cue("pixel art") - 0.1` (see
   [Cues](#cues)). A marker lands as the word starts, a lens pops 0.1 s
   before, the cursor arrives 0.1 s before its click. A new take or a trimmed
   pause then re-times every scene with no code edit. **Scenes draw no caption
   text** (the kit refuses a `captions` key): the captions are the overlay, step
   9. Draw stills of the moments that matter with `tools/preview.mjs` and look
   at them.
9. **Make the head pop-outs** with `tools/make_pop.py` (see
   [Head room](#head-room)), then **the caption overlay**: copy
   `files/scenes/overlay` into the workspace (`use_style` already did), copy
   `beats.js` from step 6 into it, and in its `index.html` set `emphasis` (the
   one word that matters in each caption, drawn in the flair italic) and `fix`
   for any word the transcript got wrong (see [The caption overlay](#the-caption-overlay)).
10. **Check the scenes and the overlay** with `check_graphics` (the workspace
    and each film, `film.json` and `film-overlay.json`, once the files are
    sent in step 12; poll `graphics_status`). It draws every scene on a
    capture box at a few times, twice in two orders, in seconds, and reads the
    files for hazards. `passed` must be true before you pay for a render;
    each finding says what to fix and, for `not_repeatable`, the time, area
    and HTML elements. Scenes need `cues.js` to draw: pass `cues {project}`
    wherever the call takes it. Where it does not (`check_graphics` and
    `graphics_frame` read the workspace as it is), run `python3
    tools/make_cues.py words.json film.json --scenes scenes` (and again with
    `film-overlay.json`) first and send those `cues.js` files: they are the
    same files, from the same words. A scene without `cues.js` stops with
    "cues.js is not loaded", a phrase the take doesn't say with `cue: "..." is
    not said`; neither silently times at 0. `tools/check_repeat.mjs` does the
    repeat part on your machine while you write scenes, before anything is
    sent.
11. **Sound.** Lay sound effects on the moves and a music bed under the voice
    (see [Sound](#sound)). The result is `sfx_stem.wav` and `music_bed.wav`,
    both exactly the film's length.
12. **Send the files.** Name the workspace `<project>-graphics`. Each scene is
    served on its own, so every scene folder holds its own copy of the kit,
    its images and its `pop.mov`: `<scene>/index.html`, `<scene>/kit/*.css`,
    `<scene>/kit/*.js`, `<scene>/kit/fonts/*.woff2`, `<scene>/img/*`,
    `<scene>/pop.mov`; the overlay folder holds `index.html`, `beats.js` and the
    kit. Don't send `cues.js` for a render (`make_graphics` writes it) and
    don't send the extracted `pop/` stills; the renderer makes them from
    `pop.mov`. `graphics_write` lists every path with its
    sha256; identical files upload once, so PUT only the ones it says are
    missing.
13. **Render the graphics and the overlay.** `make_graphics` twice, both with
    the workspace, the project and `cues: {project}` (so each scene folder gets
    `cues.js` from the cut's words): the graphics with `film.json`, `name`
    `<project>-graphics`; the captions with `film-overlay.json` (`alpha:
    true`), `name` `<project>-captions`. Each has its own `idempotency_key`.
    Poll `graphics_status`. On "not repeatable" or a page error, fix
    the scene it names (the error gives `t` and the elements),
    `check_graphics` it, and render again: unchanged scenes come from the
    cache. Two strikes: after 2 `not_repeatable` failures on one scene,
    change the named element or swap in a kit move that passes; never send
    it again unchanged. A slice that failed and then succeeded on the
    job's own retry needs nothing. `output_seconds` must equal the cut's
    length.
14. **Place it.** One `edit`:
    - `add_media` the graphics, the caption overlay and the two sound stems, and
      `add_track` `v3`, `v4`, `a2` and `a3`.
    - The graphics on `v1` from 0 for the whole cut, full frame. It is
      opaque: it is the ground, the cards, the window's frame and the head
      pop-out. It draws no captions.
    - The presenter on `v2` is drawn over it. `set_layout` on `v2` per beat
      range (the ranges from `beats.json`):
      - **split:** the window, `{x: 56, y: 604, width: 889, height: 328,
        shape: "rounded", radius: 24, fit: "cover", crop: {x: 0, y: <crop_y>,
        width: 1000, height: <crop_h>}, cut: true}`. The crop is a box of the
        source with exactly the window's shape: its height is
        `round(1000 * 630 * W / (960 * H))` for a `W` x `H` source (369 for
        any 9:16 take), so `cover` crops nothing more and the head strip meets
        the window without a gap. Its `y` comes from [Head room](#head-room).
      - **card:** `{x: 0, y: 0, width: 1000, height: 1000, hidden: true}`.
      - **face:** full frame `{x: 0, y: 0, width: 1000, height: 1000,
        fit: "cover"}`. From the window it glides to full frame (a third of a
        second), which reads as a push-in.
    - `sfx_stem.wav` on `a2` and `music_bed.wav` on `a3`, both from 0.
    - The captions on their own track `v4` (`add_track` it too), above the
      graphics, the presenter and the pill: `add_media` the overlay video and
      `insert_clip` it from 0 for the whole cut, full frame `{x: 0, y: 0,
      width: 1000, height: 1000}` (a layout is required; the film is
      transparent, so everything under it shows through). Don't set `cut`.
    - The CTA pill on `v3`: a second clip of the graphics, source from the
      CTA scene's start for as long as is left, placed at the moment the
      presenter says the ask (the keyword), with layout `{x: 112, y: 631,
      width: 776, height: 123, crop: {x: 112, y: 631, width: 776,
      height: 123}, shape: "rounded", radius: 400}`. The crop sits a unit
      inside the pill so no ground shows at its edge.
15. **Check.** Run the checks below and fix what fails.
16. **Render and hand it over.** Review rounds use the draft films (fps 15,
    `draft: 540`) and a `render` at `height: 720`. For the final run
    `tools/beats.py --final` (same cuts; fps 30, no `draft`), `make_graphics`
    both films again with `cues`, and `swap_media` the clips on `v1`, `v3` and
    `v4`. Then `render` with `loudness: -14` and `max_peak: -1`, poll
    `render_status`, then `set_review_state` `ready_for_review`. Give the
    person `output.watch_url`, the reference it recreates, the script table,
    and what the graphics, caption and render jobs cost (`usage.vcpu_seconds`
    at $0.03 per vCPU-minute).

## Real pages and clicks

Show the thing itself. A page capture is a real screenshot of the resource's
own page, played behind a camera inside a browser frame, with marks, lenses
and a cursor laid on its real pixels.

```bash
node tools/capture_page.mjs https://github.com/owner/tool page \
  --width 540 --height 2400 \
  --find '{"stars":"11.5k","promise":"checks its own output","install":"npx tool setup"}'
node tools/capture_page.mjs https://owner.github.io/tool site --scheme dark --height 1320 --click Copy
```

- It opens the page in headless Chrome at 540 px wide with 2x pixels, so the
  still is 1080 px wide (sharp at any zoom the camera uses), and saves
  `assets/page.png` plus `assets/page.json` with the boxes of every phrase you
  asked for, in the still's pixels: `[x, y, w, h]`. Those boxes are what
  `marks`, `lenses` and `cursor` take, so a highlight sits exactly on the
  words.
- `--click Copy` presses the first button with that text and also saves
  `page-clicked.png` (the "Copied" state), for a beat where the cursor clicks
  and the page answers: cut from one still to the other at the click.
- `--scheme dark` captures a site's dark theme; set `dark: true` on its
  `page` card so the frame, marks and lenses use the dark set.
- A page that loads its content late needs `--wait 8000`. A page that hides
  behind a sign-in can't be captured: use its public README instead.
- Take only the page's own text and images. Don't capture someone's profile,
  avatar or follower list.

The repo's demo clips become `demo` cards: download each GIF or video the
README shows, then

```bash
python3 tools/make_sheet.py demos/cut.gif assets/cut.jpg --fps 12 --frames 16
```

It prints the card keys (`sheet`, `cols`, `rows`, `frames`, `fw`, `fh`,
`fps`). The renderer can't play video inside a scene, so a clip travels as one
image of 16 frames that the card steps through.

## Shots

Load them after the kit and call `Yap.shots()` after `Yap.scene(...)`; it
waits for every image before the first frame is drawn:

```html
<link rel="stylesheet" href="kit/yap.css">
<link rel="stylesheet" href="kit/shots.css">
<script src="cues.js"></script>
<script src="kit/yap.js"></script>
<script src="kit/shots.js"></script>
<script>
const claim = cue("checks its");
Yap.scene({
  seconds: 4.87, layout: "split",
  cards: [{type: "page", at: 0, img: "img/page.png", iw: 1080, ih: 4800,
    w: 1000, h: 664, y: -77, scale: 1, popFrom: 1, url: "github.com/owner/tool", life: 4.7,
    cam: [{at: 0, cx: 540, cy: 330, z: 0.926}, {at: claim - 0.3, cx: 540, cy: 3198, z: 1.46, dur: 0.55}],
    lenses: [{at: cue("free skill"), until: claim - 0.3, rect: [70, 332, 232, 62], scale: 1.9, dx: 150, dy: 30}],
    marks: [{at: claim, rect: [637, 3180, 178, 36]}]}],
  pop: {fps: 30, frames: 146}
});
Yap.shots();
</script>
```

Sizes that fit the frame: on `split`, `w: 1000, h: 664, y: -77, scale: 1`; on
`card`, `w: 1000, h: 1130, y: -40, scale: 1/1.3` (the card layout scales by
1.3). Give `page` cards `popFrom: 1` so the window slides in rather than
growing. Rects and camera points are in the still's pixels (`iw` x `ih`).

| Type | Keys |
| --- | --- |
| `page` | `img`, `iw`, `ih` (the still and its size); `w`, `h` (the browser frame); `url` (shown in the address bar; leave out for no bar); `dark`; `cam` `[{at, cx, cy, z, dur?, ease?}]`: the image point at the view's centre and the zoom (screen px per image px), each key easing from the one before over `dur` (default 0.5 s, 0 = a cut); `push` (a slow zoom over `life` seconds, default 3%); `tilt` `{rot, dur, dy, from}` or `false` (how the window swings in); `marks` `[{at, rect or rects, kind?, dur?, until?, color?}]` with `kind` `hl` (marker highlight, the default), `strike` or `under`, several `rects` drawn one after another for a wrapped line; `lenses` `[{at, until?, rect, scale?, dx?, dy?, pad?, radius?}]`: a magnifier that lifts the region out, `scale` 1.15 to 2.3; `dim` `{at, to, until?}`: fade the rest of the page while a lens is up; `cursor` `[{at, x, y, click?, travel?}]` and `cursorUntil`: a pointer that glides (`travel` seconds) and clicks with a ring |
| `crop` | `img`, `iw`, `ih`, `rect`, `zoom`, `rot`, `radius`, `plain`: one region of a still as a sticker that sways a little |
| `demo` | `name` (the tool, its first word in the accent), the sheet keys from `make_sheet.py`, `cmd` (the real command, typed at `cps` letters a second), `dir` (1 or -1: which side it slides in from) |
| `odo` | `value`, `from`, `start`, `countFor`, `prefix`, `suffix`, `label`, `size`, `dark`, `star: false`, `burst: false`, `count`: a big number that counts up, then bursts into stars |

Moves that work: a camera that cuts or eases between two or three points per
beat (never a constant drift), a marker for every claim word, a lens for a
number or a name, the cursor clicking the real button the line talks about, a
demo clip per tool named, a counter that lands on the true number. One move
per spoken phrase; two at once only when they say the same thing.

## Cues

`make_graphics` with `cues {project}` reads the words heard on the project's
timeline (`timeline_words`, as edited) and writes `cues.js` into every scene
folder of the film. Load it before the kit and time every move on a word:

```html
<script src="cues.js"></script>
<script src="kit/yap.js"></script>
<script>
const stars = cue("eleven thousand");   // page time the phrase starts
Yap.scene({layout: "card", seconds: 2.77, cards: [{type: "odo", at: stars - 0.14, value: 11536}]});
</script>
```

- `cue("phrase", n)` is when the nth (default first) saying of the phrase
  starts, `cueEnd("phrase", n)` when it ends. Times are page times of that
  scene, what `render(t)` is given. Case and punctuation don't matter.
- Say enough words to be unique in the whole take (`cue("the loudness", 2)` for
  the second one). A hyphenated word ("forty-two") is not found: anchor on the
  words around it.
- A phrase the take doesn't say throws `cue: "..." is not said`, and a scene
  with no `cues.js` throws `cue(): cues.js is not loaded`. Both stop the page,
  so `check_graphics` and `graphics_frame` report them; nothing falls back to 0.
- `cues.js` holds the whole take's words: a changed take re-draws every scene,
  as it should. Don't edit the file; `make_graphics` rewrites it.
- The pill scene and anything that is not on a word keep plain seconds.

## The caption overlay

Captions (and a progress rail, for a style that has one) are one transparent
film of their own, `film-overlay.json` (`alpha: true`), drawn by
`files/scenes/overlay` and placed on its own track `v4` above the graphics.
Scenes never draw caption text. A caption word fix or a rail change redraws
this one film, not the scenes.

The overlay builds its captions from the take's words (`cues.js`): 1 to 3
words each, broken on punctuation or a pause, each shown from its first word,
at y 850 on a split beat and y 1350 on a card beat (from `beats.js`), none on
the face beat. Its config, in `overlay/index.html`:

| Key | Meaning |
| --- | --- |
| `emphasis` | Words drawn in the flair italic and the accent (`["Claude", "free"]`): the one word per caption that matters. |
| `fix` | Respell a word the transcript got wrong: `{"clawed": "Claude"}`. Fix it here, not in the transcript: a transcript edit changes `cues.js` and redraws every scene, a `fix` redraws only the overlay. |
| `off` | `[[from, to]]` seconds with no caption (`cue()` works here). |
| `look`, `accent` | `"ink"` for white captions with a dark edge; a hex accent. |
| `y` | `{split, card}` caption heights. |
| `rail` | `{steps: [{label, at}], x, y, width}`: numbered nodes and a fill that moves to each step at `at` (use `cue()`). Off unless set. |

The overlay moves only opacity and a whole-pixel `translateY` (a caption
rises 14 px as it appears), because a transparent film is drawn the same on
every frame only for those. Keep it that way in any change: no `scale`,
`rotate`, `blur`, `filter` or `drop-shadow`.

## Sound

Sound effects carry the motion: a whoosh on every scene change, a click on
every cursor click, a marker squeak on every highlight, a pop on every lens,
a ticker under a counter, a ding when it lands, typing under a command.
Under it all, a quiet instrumental bed.

1. **Make the library once.** `python3 tools/sound_gen.py` makes twelve short
   effects and a 40 s lo-fi bed with ElevenLabs (`ELEVENLABS_API_KEY`); it
   uses the account's credits, so tell the person what it makes first. Any
   sound library works: name the files as in `sound_gen.py`. Listen to each:
   regenerate one that sounds wrong. Keep the library and reuse it.
2. **Place the effects.** Write `events.json`, one entry per move, in the
   same scene times as the cards: `[["01-hook", 0, "hit"], ["01-hook", -0.1,
   "whoosh"], ["02-stars", 0.86, "click"], ["02-stars", 1.05, "ticker"], ...]`.
   Whooshes lead their cut by 0.1 s so the peak lands on it. An optional
   fourth number adds or removes dB.
3. **Mix.** `python3 tools/sound_mix.py beats.json events.json --music
   sound/music.mp3` writes `sfx_stem.wav` and `music_bed.wav`. The effects sit
   about 20 dB under the voice and the bed lower still, so neither covers a
   word.

## Head room

On every split beat the presenter's head breaks out over the top edge of the
window, as if they lean out of the edit: the window is cropped at the
forehead, and the film draws the top of the head (cut out of its background)
in the strip just above the window, so it overlaps the window's frame. This
is on by default; a split beat without it is unfinished.

Geometry (pixels on the 1080x1920 frame): the window is x 60, y 1160, 960
wide; the head strip is x 60, y 900, 960 x 260 (`Yap.LAYOUT.pop`). The
caption overlay sits at y 850 to 930 and split cards end by y 830, so nothing
covers the head.

1. **Place the crown.** Matte a few source frames (any background-removal
   model your agent uses) and find the top row of the head, `crown` (source
   pixels); take the highest. With a source `W` x `H` and `S = 960 / W`, set
   the window crop to `y = round(1000 * (crown + 180 / S) / H)` on the grid:
   the crown then lands about 180 px above the window, inside the strip.
   Check that the mouth stays above y 1500 (the platform's buttons sit
   lower); if not, use a smaller 180.
2. **Make the strips.** For each split scene, one still per 30 fps frame
   (`round(seconds * 30)` stills, whatever the film's fps: a 15 fps draft reads
   every other still): frame `n` (from 1) is timeline time
   `scene start + (n - 1) / 30`. Map it back through the pause cuts to the
   source time, take that source frame, cut out the presenter (alpha from the
   matte; make fully clear pixels black so they pack small), take the source
   rows from `crop_top - 260 / S` to `crop_top` (`crop_top = y * H / 1000`)
   at full width, and scale them to 960 x 260. Pack the stills into
   `<scene>/pop.mov` with the PNG codec, which keeps the alpha.
   [`files/tools/make_pop.py`](files/tools/make_pop.py) does all of this on
   your machine (Python, `rembg`, `ffmpeg`):
   `python3 tools/make_pop.py --video take.mp4 --cuts cuts.json --crop-y 302
   --scene 01-hook:0:4.3667 --scene 04-tour:8.9333:5.1 --scenes scenes`.
3. **Wire the scene.** Add `pop: {fps: 30, frames: <count>}` to the scene
   config (`fps` stays 30 in a 15 fps draft: it indexes the stills by time); `beats.py` already put `extract: [{video: "pop.mov", frames:
   "pop/%04d.png"}]` on every split scene of the film. The kit loads
   `pop/0001.png`... one per frame and draws it over the window's edge. To
   preview locally, extract them yourself:
   `ffmpeg -i scenes/01-hook/pop.mov -start_number 1 scenes/01-hook/pop/%04d.png`.

The strip only draws above the window and the presenter video only below its
top edge, so the two meet in one line: matte from the same source frames the
timeline shows (post-cut times) and the line doesn't show.

## The scene config

A scene page loads the kit and calls `Yap.scene(cfg)` once (then
`Yap.shots()` when it uses shots).

Times are seconds inside the scene, written as `cue("phrase")` plus an offset
(see [Cues](#cues)). Text marks: `[boxed]` (accent box),
`*flair*` (serif italic in the accent), `^accent^` (accent color).

| Key | Meaning |
| --- | --- |
| `seconds` | The scene's length; equal to its `seconds` in the film. |
| `layout` | `split` (cards over the presenter window), `card` (cards full screen), `face` (presenter full frame; the page only draws the CTA pill). |
| `look`, `accent` | `"ink"` for the dark ground; a hex accent for this page. |
| `title` | `{text, at, until}`: the header at the top. |
| `cards` | Each `{type, at, until?, x?, y?, scale?, popFrom?, ...}`; one card shows at a time unless you place them with `x`, `y`. `popFrom` is the scale a card pops in from (default 0.88; 1 for no growth); `from` belongs to the card type (a counter's start value). |
| `notes` | Hand-placed stickers `{text, x, y, at, until?, rot?}`. |
| `captions` | Not here: captions are the [overlay](#the-caption-overlay). A scene config with `captions` throws. |
| `pop` | On `split`: `{fps: 30, frames}`, the head pop-out stills (see [Head room](#head-room)). |
| `cta` | On `face`: `{lead: "comment", keyword: "SKILLS"}`. |
| `cursor`, `cursorUntil` | A pointer `[{at, x, y, click?, travel?}]` that moves and clicks, in frame pixels. (A `page` card has its own, in the still's pixels.) |

Drawn card types and their keys, for anything the resource has no page or
footage for:

| Type | Keys |
| --- | --- |
| `header` | `text`, `sub` |
| `logo` | `name`, `by`, `mark` (a letter) or `markHtml`, `pills` |
| `repo` | `owner`, `name`, `visibility`, `desc`, `stars`, `starsFrom`, `countFor`, `license`, `lang` |
| `term` | `title`, `prompt`, `lines` `[{type: "cmd" \| "ok" \| "dim", text, at, cps?}]` |
| `chips` | `items`, `count {n, label}`, `on` (indices to light), `onAt`, `gap` |
| `list` | `items` |
| `stat` | `value`, `from`, `prefix`, `suffix`, `label`, `countFor` |
| `files` | `items` `[{ext, name}]`, `gap` |
| `meter` | `label`, `right` (`{pct}` is replaced), `rows` `[{name, at}]`, `steps` `[{at, value}]` |
| `compare` | `a {title, rows}`, `b {title, rows}` (rows are rich text) |
| `phone` | `slides` `[{title, sub}]` or `frames` (image paths), `each` (seconds per slide), `start`, `caption`, `likeAt`, `likes`. Vertical swipe between slides, progress bar, heart pop |
| `pile` | `items` `[{title, sub?, tag?}]`, `gap`. Cards drop in one by one, each tilted 2 to 6 degrees, later ones on top |
| `curve` | `shape` (`ease`, `exp`, `hockey`) or `points` (numbers), `xLabel`, `yLabel`, `label` (end chip), `start`, `drawFor`. The curve draws itself, a dot rides the tip |
| `counter` | `from`, `to`, `prefix`, `suffix`, `label`, `countFor`, `ticker: false` to drop the rolling digits |
| `flip` | `before {title, body}`, `after {title, body}`, `flipAt` (seconds), `beforeTag`, `afterTag`. Turns over at `flipAt` |
| `diagram` | `nodes` `[{id, label, x, y, hl?}]` (x, y are box centres in card px), `edges` `[[from, to, label?]]`, `nodeW`, `nodeH`, `gap`. Boxes pop, arrows draw once both ends exist |
| `prompt` | `prompt` (typed text), `result` (a string, one line per `\n`, or a list shown with ticks), `model` (chip), `title`, `typeAt`, `cps` |

`at`, `until`, `x`, `y`, `scale` and `popFrom` on any card belong to the scene
(when it is on screen and where), which is why the new cards use `flipAt`,
`typeAt`, `xLabel` and `yLabel` for their own timing and labels.

The kit follows the renderer's rules for you: every property is set from `t`
alone, fonts and images load before the first frame, and render calls run one
after another. It sets no compositor layers (`will-change`) anywhere, and the
capture boxes switch them off too: Chrome rasters a layer once at the scale it
first meets and then stretches the bitmap, so a scaling element came out
sharper or softer depending on the frame before it. If you add your own
elements, follow the same rules and the ones in the vidjutsu-motion-graphics
skill, and run `check_graphics`.

**A JSON scene.** A beat can also be a `scene.json` instead of a page:
`files/scenes/json-install` is one (an install beat: header, a terminal that
types on `cue("one line")`, a pill, an arrow drawn on `cue("any agent")`),
drawn in this look by `kit/theme.json` (the palette, the kit's fonts, the
54 px grid). Its film entry is `{"dir": "json-install", "entry":
"scene.json", "seconds": 5.5}`, its folder holds the theme and the font files
under `kit/` like any scene, and its sample `cues.json` lets it draw on its
own (don't send it for a render; `make_graphics` writes it). Every object has
an `id`, so a review comment names the element it is pinned on and a fix is
`patch_scene` on that id; see the vidjutsu-motion-graphics skill.

## The tools

All in `files/tools/`, run on your machine. Chrome is found at its macOS path;
set `CHROME` to the binary elsewhere.

| Tool | Does |
| --- | --- |
| `capture_page.mjs` | A real page as one 1080 px wide still, with the boxes of the phrases you name, and an optional click. |
| `make_sheet.py` | A demo GIF or video as a 4x4 sprite sheet for the `demo` card. |
| `beats.py` | Scene starts and lengths from the post-cut words; writes `beats.json`, `beats.js` (for the overlay), `film.json` and `film-overlay.json`. Drafts (15 fps, 540) by default, `--final` for 30 fps full size. |
| `make_cues.py` | `cues.js` for each scene from `words.json`, the files `make_graphics` writes with `cues`; for checks and previews before the first render. |
| `preview.mjs` | Stills of any scene at any times, to look at before rendering. |
| `check_repeat.mjs` | Draws each scene forward then backward and fails a frame that came out visibly different. |
| `make_pop.py` | The head pop-out strips for every split scene. |
| `sound_gen.py` | The sound-effect library and music bed (ElevenLabs, paid). |
| `sound_mix.py` | The effects on the timeline and the trimmed bed, as two stems. |
| `cdp.mjs` | The small Chrome DevTools helper the Node tools share. |

## Checks

**Script.** The table has a reference line for every beat, and Took and
Changed are filled in. Every number on screen was checked at its source
today.

**Scenes.** `check_graphics` answers `passed: true` for the film and for the
overlay film, with no page errors. No scene page holds caption text.

**Graphics.** `graphics_status` succeeded for both films and `output_seconds`
equals the cut's length (within one frame) for each.

**Frames.** `frame` at 0.1 s into each beat, at its middle, and 0.05 s before
its end, plus one still a frame after the pill comes in. It passes when:
- On split beats the head breaks out over the window's top edge: hair and
  crown whole, no background halo around them, and no step where the strip
  meets the window. The mouth is above y 1500. Nothing else of the presenter
  shows outside the window's frame.
- Every mark sits on its words, every lens shows the region it names, and the
  cursor's tip is on the button when the ring goes off.
- Cards and notes end above the caption, and the caption above the crown.
- On card beats no presenter shows at all.
- Captions (from the overlay on `v4`) and headers are whole and inside the frame's safe zone (120 px at
  the sides, nothing important under y 1600 except the window).
- The pill on the CTA reads as one clean shape, no ground showing at its
  corners.

**Sound.** `check` the revision with one section per beat (no local
FFmpeg): the `sections` loudness within about 3 LU of each other and no
`silence` inside a beat. The effects' levels live inside `sfx_stem.wav`, so
leave the stems' clip gains as placed. The render's `loudness: -14` and
`max_peak: -1` set the final level. Listen once: every effect lands on its
move, none covers a word, and the bed never pumps.

**Sync.** Watch the render once with sound: lips match the voice from first
word to last, and every card lands on the word that names it.

If a check fails, fix the scene with a `graphics_write` patch, render the
graphics again (only that scene is drawn), and `swap_media` the clips on
`v1` and `v3`. Report what you saw, never a score.

## After the first render

Changes come back as words or as comments (`comments`). A wording, card or
timing fix is a patch to one scene, plus its line in `events.json` if a move
changed. A caption fix (a misheard word, which word is in italics, the rail)
is a patch to `overlay/index.html` only: `make_graphics` the overlay film
again and `swap_media` the clip on `v4`; no scene is drawn. A different line from the presenter means a new take and a new cut:
redo steps 4 to 14.

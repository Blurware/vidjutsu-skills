---
name: vidjutsu-motion-graphics
description: Make title cards, lower thirds and animated segments with VidJutsu, written as HTML scenes and drawn in the cloud, then place them on a project's timeline. Use when the person asks for motion graphics, a title card, a lower third or an animated segment. Ships starter files (a title card and a lower third). Needs the VidJutsu MCP server or CLI.
license: Apache-2.0
metadata:
  version: "1.3.0"
  creator: VidJutsu
---

# Motion Graphics

Title cards, lower thirds and animated segments, written as HTML and drawn in
the cloud.

Use the defaults and don't ask first. The first render is the proposal: the
person reacts to moving pictures, not to a list of questions. Ask only where a
step below says to.

A graphic is a web page that draws any moment on request. You write it; the
renderer opens it on locked-down machines, calls `window.render(t)` for every
frame and joins the frames into a video. You never run the page yourself, and
nothing runs it except a render job.

## Defaults

| Setting | Default | Meaning |
| --- | --- | --- |
| `fps` | 30 (final), 15 (review drafts) | Output frame rate. A review draft is the same film with `fps: 15` and `draft: 540` (or 720): half the frames at a quarter of the pixels, and scenes are pure functions of `t` so nothing else changes. The final is `fps: 30`, no `draft`. |
| `subframes` | 2 | Frames drawn and blended per output frame: motion blur on fast moves. Use 1 for a scene that only fades. |
| `grain` | 0.1 | A grain effect on the film, `{type: "grain", amount: 0.1}`. Keeps flat dark backgrounds from banding. |
| `title_seconds` | 5 | Length of a title card scene. |
| `lower_third_seconds` | 6 | Length of a lower third scene. |
| `margin_px` | 160 | Keep text this far from every edge of a 1920x1080 frame. |

The film's size follows the project: 1920x1080 for a 16:9 project, 1080x1920
for a 9:16 one (`show` says which). On 9:16, also keep text out of the zones
the apps cover: the top 328 pixels, the bottom 672 and 120 at each side.

## The rules a scene must follow

1. **Draw `t` from `t` alone.** Frames are drawn in pieces, on many machines,
   in any order. Every animated property is set from `t` on every call; keep
   no state between frames. Clocks (Date, performance.now,
   requestAnimationFrame) are frozen to `t` and Math.random restarts from `t`
   every frame, so they are safe. CSS animations play on scene time (from 0;
   start one later with `animation-delay`). Transitions, setTimeout and
   setInterval run on the real clock: never use them. If a frame drawn twice
   comes out different, the job stops with "the scene is not repeatable".
2. **No network.** Ship every library, image and font in the scene's folder
   and load it by relative path. A CDN link fails.
3. **Named effects only.** Finishing effects are `grain`, `vignette` and
   `blur` on the film. Anything else is drawn by the page.
4. **One scene per card.** Each title card, lower third or segment is its own
   folder and its own entry in film.json. A changed scene is drawn again; the
   others come from the cache, so a fix to one card costs one card.
5. **Light pages.** Drawing is on the CPU. Avoid large CSS `filter: blur()`
   and `backdrop-filter`; use solid or semi-transparent panels instead.
6. **Settle at the end values.** When an element is fully in, set the
   property to its plain resting value (a clip-path to "none", not an inset of
   0%), or its edge can be drawn a shade differently depending on the frame
   before, and the job stops as not repeatable.
7. **No inset shadows.** `box-shadow: inset ...` on a box that is clipped or
   moving draws a shade differently from one run to the next, and the job
   fails. For a hairline edge use a `border` instead.
8. **No compositor layers.** Don't set `will-change`. The capture boxes
   switch it off: Chrome rasters a layer once at the scale it first meets
   and then stretches it, so the same `t` came out sharper or softer
   depending on the frame before. Scale with `transform: scale(...)`, never CSS
   `zoom`: a zoom that isn't a whole number draws differently depending on
   the frame before, and the job stops as not repeatable.
9. **Check before you render.** `check_graphics` (same workspace and film as
   `make_graphics`) reads the scenes for the hazards above and draws each
   scene on a capture box at a few times, twice in two orders, in seconds.
   Every finding has a `fix`. A `not_repeatable` finding names the time, the
   area, the HTML elements there and both pictures. Fix every error before
   `make_graphics`; a scene that loads a script from the internet is refused
   at submit anyway.
10. **Two strikes.** After 2 `not_repeatable` failures on one scene (from
   `check_graphics` or `make_graphics`), don't run it again as it is: change
   the element the finding names (set it from `t`, drop the state), or swap
   in a kit move that is known to pass, then check again.

11. **Time on words, not seconds.** A card that goes with speech (a lower
   third when the speaker is named, a segment about a phrase) is timed with
   `cue("phrase")`, never a number typed from a transcript. Give
   `make_graphics` `cues: {project}` and it writes `cues.js` into every scene
   folder; load it with `<script src="cues.js"></script>` before your script
   and write `const at = cue("pixel art") - 0.1`. `cue(phrase, n)` is the page
   time the nth saying starts, `cueEnd` when it ends. A new take or a trimmed
   pause then re-times the scene with no edit. A phrase the take doesn't say
   throws `cue: "..." is not said`, and a missing `cues.js` stops the page, so
   `check_graphics` and `graphics_frame` report it instead of timing at 0.
   Those two read the workspace as it is: they see `cues.js` once a
   `make_graphics` with `cues` has written it.
12. **Captions and progress rails are their own film.** Never draw caption
   text or a step rail inside the scene pages: fixing one word would redraw
   every scene. Make them as one separate film with `alpha: true` (a
   transparent page: set no background on `html` or `body`), timed from the
   same `cues.js`, and place it on its own track above the graphics (step 5).
   Keep an alpha film's moves to `opacity` and whole-pixel `translate`: no
   `scale`, `rotate`, `blur`, `filter` or `drop-shadow` in it for now. The
   vidjutsu-blueprint-yapper skill ships a ready overlay scene
   (`files/scenes/overlay`) that does this.

Libraries: put the file in the folder, then hand the animation to the frozen
helper, which sets `render(t)` for you: `vidjutsu.gsap(timeline)` (GSAP and
HyperFrames compositions), `vidjutsu.three({renderer, scene, camera, update})`
(Three.js; set positions from `t`, never add to them each frame),
`vidjutsu.lottie(animation)` (Lottie, loaded with autoplay off). Without a
library, define `window.render = (t) => { ... }` as the starter files do.

JSON scenes: a card made of the usual parts (windows, chips, terminals,
phones, text, images, paths, boxes) can be a `scene.json` instead of a page,
with the film entry `"entry": "scene.json"`; the engine draws it with its
own renderer, so the rules above hold without you writing any script. Give
every object an `id` (letters, digits, `-`, `_`), place it with `x`, `y`
(a child's from its parent's top-left), bring it in with `enter`, take it out
with `exit` and move it with `keys`, each timed in seconds or
`cue("phrase") + 0.2`; a `theme` file (`kit/theme.json`) sets the colours,
fonts and motion. `graphics_write` checks a `scene.json` when it is written
and answers each mistake with its place (`s3/scene.json:
objects[4].enter.at: unknown cue "drone"`), before any box time;
`graphics_frame` on it adds `hits`, the box of every element in each still,
and a review comment pinned on the picture names the element under it. Fix
a comment with `patch_scene` on that element's id (`{"op": "replace", "id":
"title", "path": "/text", "value": "..."}`, with `expected_bundle`), then
`make_graphics` with `frame_diff` draws only the frames that element shows
in. The vidjutsu-blueprint-yapper skill ships a starter
(`files/scenes/json-install`).

Fonts: Inter, Inter Display, JetBrains Mono, Satoshi, DejaVu, Liberation and
Noto Color Emoji are installed. Any other font goes in the folder with
`@font-face`, and `render(t)` awaits `document.fonts.ready` before drawing.

## Steps

1. **Decide the cards.** `show` the project to read its canvas and length,
   and the words where each card goes (a title before the first take, a lower
   third when a speaker first appears). Name the workspace after the project
   plus `-graphics`. If the person gave no words, use the project's name for
   the title and leave lower thirds out.
2. **Start from the starter files.** They ship with this skill in `files/`:
   film.json, title/index.html and lower-third/index.html (also at
   https://vidjutsu.ai/.well-known/skills/vidjutsu-motion-graphics/files/film.json
   and the same path for the two pages).
   When the person names a style (from `styles`: VidJutsu's own or one they
   saved with vidjutsu-style), start from it instead: `get_style` for its
   guide, then `use_style {style, workspace}` copies its kit (pages, fonts,
   logos) into the workspace and answers its starter film.
   `graphics_list` the workspace first: if it already has files, change those
   instead of starting over. Otherwise `graphics_write` them all as `write`
   entries in one call. For more cards of a kind, write a copy of the folder
   under a new name (title-2/index.html) and add a scene for it.
3. **Change the words and the look.** Each page starts with a LOOK block of
   CSS variables (colors, font, corner radius; keep them the same in every
   scene) and a CONTENT block and SECONDS: change those with `graphics_write` `patch` entries (find must
   occur exactly once), keeping SECONDS equal to the scene's seconds in the
   film. Send the bundle you read as `expected_bundle`; on a 409, read again
   with `graphics_list` and redo the change on top. Brand fonts, logos or
   footage go in as `files` by hash: PUT each missing one to its link.
4. **Check, then render.** Run `check_graphics` with the workspace and the
   film, poll `graphics_status`, and fix every finding with `severity:
   "error"` (each has a `fix`) until `passed` is true. No price up front and
   no go-ahead: both jobs are billed after for the box time they used.
   `make_graphics` with the workspace, the film (from film.json,
   with the size from step 1 and the defaults above; a review round is a
   draft, see `fps`), a `name` such as "<project>-graphics", an
   `idempotency_key`, the project and `cues: {project}`. Poll `graphics_status`
   until it ends. On "not repeatable" or a page error, fix the scene it names
   (the error gives the time `t` and the elements), `check_graphics` that
   scene, and render again. Follow the two-strike rule above.
5. **Place it.** `output.media` is a video. Add it with an `add_media` edit
   (give it an id) and place each card with `insert_clip`: the source range is
   the scene's start and end inside the film (scenes play in film.json order).
   A title card goes on `v1` with `ripple: true` at the time it opens, so the
   takes and their sound move later together. The graphics video is opaque
   and silent: a card covers everything under it while it plays. A lower third
   over a take is drawn with that stretch of the take inside its scene (the
   lower-third page explains FOOTAGE_FPS and extract) and placed on a track
   above the take for the same stretch (a new project has only `v1` and
   `a1`: add one in the same edit with `add_track {id: "v2", kind: "video"}`). Video `insert_clip` needs a `layout`;
   full frame is `{x: 0, y: 0, width: 1000, height: 1000}`. A caption or rail
   film (rule 12) goes on a track of its own above everything else, full frame,
   from 0 for the whole cut.
6. **Check.** Run the checks below and fix what fails.
7. **Hand it over.** Give the person `output.watch_url` from
   `graphics_status` (the graphics on their own) and say what the job cost
   (`usage.vcpu_seconds` at $0.03 per vCPU-minute). If they asked for the
   finished video, `render` the project and poll
   `render_status`, and give them that `output.watch_url` too.

## Checks

**`graphics_status`** passes when the job succeeded, `output.media` is set and
`output_seconds` equals the sum of the scenes' seconds.

**`frame`** on the project after placing, for each card: at its start + 0.1 s,
its middle, and its end - 0.05 s. It passes when the middle still shows every
word whole and readable inside the margins (and the 9:16 safe zones), and the
first and last stills show nothing half-drawn, clipped or stuck on screen.

If a check fails, fix the scene with `graphics_write`, render again (only the
changed scene is drawn), and swap the clip's media with an edit. Report what
you saw, never a score.

## After the first render

Changes come back as plain words ("make the title bigger", "the name is
wrong") or as comments on the project (`comments`). Each fix is a small
`graphics_write` patch to one scene, a new `make_graphics` (the other scenes
come from the cache) and a `swap_media` edit on the placed clips. A caption
word fix patches only the caption film, so only that film is drawn again. To go back
to an earlier look, `graphics_write` with `restore` and the bundle from the
workspace's history.

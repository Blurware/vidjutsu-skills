#!/usr/bin/env python3
"""Write cues.js for each scene, the same files `make_graphics` writes with `cues`.

    python3 make_cues.py words.json film.json [--scenes scenes] [--at 0]

words.json: `timeline_words` items (or a list of {text, start, end} in seconds
on the timeline). film.json: the film to draw (graphics or overlay). Each
scene folder gets cues.json and cues.js: the page time of a word is its
timeline time minus where the film starts (--at) minus where the scene starts
in the film, so `cue("phrase")` is the time a scene's `render(t)` is given.

Use it before the first make_graphics, so `check_graphics`, `graphics_frame`
and local previews have cues to read. `make_graphics` with `cues {project}`
overwrites the files with the project's own words; never edit them by hand.
The helper below is the engine's own, byte for byte.
"""
import argparse, json, os
HELPER = r'''(function () {
  var norm = function (s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}']+/gu, " ").trim(); };
  var parts = function (s) { return norm(s).split(" ").filter(Boolean); };
  var tokens = [], owner = [];
  window.CUES.words.forEach(function (w, k) {
    parts(w.text).forEach(function (p) { tokens.push(p); owner.push(k); });
  });
  function find(phrase, n) {
    var want = parts(phrase), seen = 0;
    if (!want.length) throw new Error("cue: \"" + phrase + "\" has no words");
    for (var i = 0; i + want.length <= tokens.length; i++) {
      var ok = true;
      for (var j = 0; j < want.length; j++) if (tokens[i + j] !== want[j]) { ok = false; break; }
      if (ok && ++seen === (n || 1)) return [owner[i], owner[i + want.length - 1]];
    }
    throw new Error("cue: \"" + phrase + "\" is not said" + (n > 1 ? " " + n + " times" : "") + " in the take");
  }
  window.cue = function (phrase, n) { return window.CUES.words[find(phrase, n)[0]].t; };
  window.cueEnd = function (phrase, n) { return window.CUES.words[find(phrase, n)[1]].end; };
})();
'''
ap = argparse.ArgumentParser(); ap.add_argument("words"); ap.add_argument("film")
ap.add_argument("--scenes", default="."); ap.add_argument("--at", type=float, default=0)
a = ap.parse_args()
raw = json.load(open(a.words)); raw = raw.get("items", raw) if isinstance(raw, dict) else raw
sec = lambda t: t["ticks"] / t["rate"] if isinstance(t, dict) else float(t)
words = [(sec(w.get("start", w.get("s"))), sec(w.get("end", w.get("e"))), w.get("text", w.get("t")))
         for w in raw if w.get("kind", "word") == "word"]
film = json.load(open(a.film))
micro = lambda s: round(s, 6)
film_start = 0.0
for i, sc in enumerate(film["scenes"]):
    shift = sc.get("start", 0) - film_start - a.at
    cues = {"project": None, "revision": None, "at": micro(a.at),
            "scene": {"index": i, "dir": sc["dir"], "film_start": micro(film_start), "page_start": sc.get("start", 0)},
            "words": [{"text": t, "t": micro(s + shift), "end": micro(e + shift), "timeline": micro(s)} for s, e, t in words]}
    d = os.path.join(a.scenes, sc["dir"]); os.makedirs(d, exist_ok=True)
    json.dump(cues, open(os.path.join(d, "cues.json"), "w"), indent=2)
    open(os.path.join(d, "cues.js"), "w").write("window.CUES = " + json.dumps(cues) + ";\n" + HELPER)
    film_start += sc["seconds"]
print(f"{len(words)} words into {len(film['scenes'])} scenes")

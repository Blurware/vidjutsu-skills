// Blueprint Yapper overlay: captions (and an optional progress rail) as one
// transparent film, timed from the take's words.
//
// Scenes never draw caption text: this page does, for the whole film, so a
// caption word fix or a rail change redraws this one film and no scene.
// Load cues.js (make_graphics with `cues {project}`, or tools/make_cues.py) and
// beats.js (tools/beats.py) before this file, then call Overlay.scene({...}).
//
// The film is alpha: true and its only moves are opacity and a whole-pixel
// translateY, which an alpha film draws the same whatever frame came before
// (no scale, rotate, blur, filter or shadow here).
(function () {
  "use strict";
  const O = (window.Overlay = {});
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const span = (t, a, b) => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
  const outCubic = (p) => 1 - Math.pow(1 - p, 3);
  const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}']+/gu, " ").trim();
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const el = (cls, parent, html) => { const e = document.createElement("div"); e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; };
  const fail = (m) => { throw new Error("overlay: " + m); };

  // y of the caption (top of its line) on each layout; face beats have none.
  const Y = { split: 850, card: 1350 };

  // cfg: {accent, look, fix, emphasis, off, y, rail, beats}
  //   fix       {"clawed": "Claude"}   respell a transcript word (lower case key)
  //   emphasis  ["free", "Claude"]     words drawn in the flair italic and accent
  //   off       [[from, to]]           seconds with no caption (cue() works here)
  //   rail      {steps: [{label, at}], x, y, width}  a numbered step rail
  //   beats     [{start, end, layout}] default window.BEATS (tools/beats.py)
  O.scene = function (cfg) {
    cfg = cfg || {};
    if (!window.CUES) fail("cues.js is not loaded. Run make_graphics with cues {project} (or tools/make_cues.py) and put <script src=\"cues.js\"></script> before the kit.");
    const beats = cfg.beats || window.BEATS;
    if (!beats || !beats.length) fail("beats.js is not loaded. tools/beats.py writes it; put <script src=\"beats.js\"></script> before the kit.");
    if (cfg.accent) document.documentElement.style.setProperty("--accent", cfg.accent);
    if (cfg.look) document.body.dataset.look = cfg.look;
    const ys = Object.assign({}, Y, cfg.y || {});
    const fix = {}; Object.keys(cfg.fix || {}).forEach((k) => { fix[norm(k)] = cfg.fix[k]; });
    const emph = new Set((cfg.emphasis || []).map((w) => norm(w)));
    const off = cfg.off || [];
    const layoutAt = (t) => { for (const b of beats) if (t >= b.start - 1e-6 && t < b.end - 1e-6) return b.layout; return beats[beats.length - 1].layout; };

    // Words, respelled, then grouped: 1 to 3 words, broken on punctuation or a pause.
    const words = window.CUES.words.map((w) => {
      const raw = fix[norm(w.text)] != null ? fix[norm(w.text)] : w.text;
      return { raw, key: norm(raw), t: w.t, end: w.end, stop: /[.,;:!?]["')\]]*$/.test(String(w.text)) };
    });
    const groups = [];
    words.forEach((w, i) => {
      let g = groups[groups.length - 1];
      if (!g || g.done) { g = { words: [], done: false }; groups.push(g); }
      g.words.push(w);
      const nxt = words[i + 1];
      if (w.stop || g.words.length >= 3 || (nxt && nxt.t - w.end > 0.4)) g.done = true;
    });

    const body = document.body;
    groups.forEach((g, i) => {
      g.a = g.words[0].t - 0.02;
      const last = g.words[g.words.length - 1], nxt = groups[i + 1];
      g.b = nxt && nxt.words[0].t - 0.02 - last.end < 0.6 ? nxt.words[0].t - 0.02 : last.end + 0.4;
      g.layout = layoutAt(g.words[0].t);
      const html = g.words.map((w) => {
        const text = esc(w.raw.replace(/[.,;:]+$/, "").replace(/^[("']+/, ""));
        return emph.has(w.key) ? '<span class="fl">' + text + "</span>" : text;
      }).join(" ");
      g.el = el("cap", body, html);
      g.el.style.top = (ys[g.layout] != null ? ys[g.layout] : ys.split) + "px";
      g.hidden = g.layout === "face" || off.some(([f, e]) => g.words[0].t >= f && g.words[0].t < e);
    });

    // Optional rail.
    let rail = null;
    if (cfg.rail && cfg.rail.steps && cfg.rail.steps.length) {
      const R = cfg.rail, n = R.steps.length, width = R.width || 400, x0 = 18, span0 = width - 36;
      const root = el("rail", body, '<div class="track"></div><div class="fill"></div>');
      Object.assign(root.style, { left: (R.x || 56) + "px", top: (R.y || 1500) + "px", width: width + "px", height: "90px" });
      const xs = R.steps.map((_, i) => Math.round(x0 + (n > 1 ? (i * span0) / (n - 1) : 0)));
      const nodes = R.steps.map((s, i) => { const d = el("node", root, String(i + 1)); d.style.left = xs[i] + "px"; return d; });
      const labs = R.steps.map((s, i) => { const d = el("lab", root, esc(s.label)); d.style.left = xs[i] + "px"; return d; });
      rail = { root, fill: root.querySelector(".fill"), nodes, labs, xs, steps: R.steps, x0 };
    }

    const draw = (t) => {
      let cur = -1;
      groups.forEach((g, i) => { if (t >= g.a) cur = i; });
      groups.forEach((g, i) => {
        let o = 0, dy = 0;
        if (i === cur && t < g.b && !g.hidden) {
          const k = span(t, g.a, g.a + 0.1);
          o = 1; dy = Math.round(14 * (1 - outCubic(k)));
        }
        g.el.style.opacity = o;
        g.el.style.transform = "translateY(" + dy + "px)";
      });
      if (rail) {
        const S = rail.steps; let act = -1;
        S.forEach((s, i) => { if (t >= s.at - 0.05) act = i; });
        rail.root.style.opacity = clamp((t - (S[0].at - 0.4)) / 0.3);
        rail.nodes.forEach((d, i) => { d.className = "node" + (i === act ? " on" : i < act ? " done" : ""); });
        rail.labs.forEach((d, i) => { d.className = "lab" + (i === act ? " on" : ""); });
        let fx = 0;
        if (act >= 0) {
          const from = act > 0 ? rail.xs[act - 1] : rail.xs[0];
          fx = from + (rail.xs[act] - from) * outCubic(span(t, S[act].at - 0.05, S[act].at + 0.4)) - rail.x0;
        }
        rail.fill.style.width = Math.max(0, Math.round(fx)) + "px";
      }
    };

    const fontsReady = Promise.all([...document.fonts].map((f) => f.load().catch(() => null)));
    let queue = Promise.resolve();
    window.render = (t) => {
      const job = queue.then(async () => { await fontsReady; draw(t); });
      queue = job.catch(() => null);
      return job;
    };
    window.render(0);
  };
})();

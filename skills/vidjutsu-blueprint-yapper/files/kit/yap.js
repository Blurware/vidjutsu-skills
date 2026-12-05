// Blueprint Yapper kit: layout, cards and motion. (Captions are not drawn here:
// they are their own transparent film, see overlay.js.)
//
// A scene page calls Yap.scene({...}) once. It builds every element up front
// and defines window.render(t), which sets every moving property from t alone
// (no clocks, no CSS animations, nothing kept between frames), so any frame
// can be drawn first, last or twice and come out the same.
//
// Frame: 1080x1920. Three layouts, one per scene:
//   split  cards on top, presenter window at the bottom,
//          with the presenter's head popping out over the window's top edge
//   card   cards take the whole screen (the presenter track is hidden)
//   face   presenter full frame (the CTA); the film only draws the CTA pill,
//          which the timeline crops out and lays over the face
(function () {
  "use strict";
  const Y = (window.Yap = {});

  // ---- Word cues. make_graphics with `cues {project}` (or tools/make_cues.py)
  // writes cues.js into the scene's folder: load it before this file and time
  // the scene's moves with cue("phrase") (the page time the phrase starts),
  // cueEnd("phrase") (when it ends) and a second argument n for the nth saying.
  // Without cues.js a scene must fail loudly, never time itself at 0.
  if (typeof window.cue !== "function") {
    const missing = () => { throw new Error("cue(): cues.js is not loaded. Run make_graphics with cues {project} (or tools/make_cues.py), and put <script src=\"cues.js\"></script> before the kit in the scene page."); };
    window.cue = missing; window.cueEnd = missing;
  }

  // ---- Time helpers: pure functions of t.
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const span = (t, a, b) => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
  const E = {
    outQuint: (p) => 1 - Math.pow(1 - p, 5),
    outCubic: (p) => 1 - Math.pow(1 - p, 3),
    inCubic: (p) => p * p * p,
    inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    outBack: (p) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  Y.clamp = clamp; Y.span = span; Y.ease = E;

  // ---- Layout (pixels on the 1080x1920 frame). The presenter window and the
  // pill are also given in the timeline's 1000x1000 grid in SKILL.md: keep
  // them in step if you move them.
  const L = {
    window: { x: 60, y: 1160, w: 960, h: 630 },
    pill: { x: 120, y: 1210, w: 840, h: 240 },
    split: { top: 330, height: 500 },
    // Head room: the strip just above the window where the presenter's head
    // breaks out of it. Keep cards out of it on split beats.
    pop: { x: 60, y: 900, w: 960, h: 260 },
    card: { top: 290, height: 990, scale: 1.3 },
    titleTop: 168,
  };
  Y.LAYOUT = L;

  // ---- Small DOM helpers.
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Inline marks: [boxed words]  *flair italic*  ^accent color^
  const rich = (s) => esc(s)
    .replace(/\[(.+?)\]/g, '<span class="box">$1</span>')
    .replace(/\*(.+?)\*/g, '<span class="fl">$1</span>')
    .replace(/\^(.+?)\^/g, '<span class="hl">$1</span>');
  const el = (tag, cls, parent, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  const commas = (n) => { const s = String(Math.round(n)); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
  Y.el = el; Y.rich = rich; Y.commas = commas;

  // Words of a rich string as separate spans, so each can pop on its own.
  function words(parent, text) {
    const out = [];
    // Keep [..] and *..* groups together as one unit.
    const parts = String(text).match(/\[[^\]]+\]|\*[^*]+\*|\^[^^]+\^|\S+/g) || [];
    parts.forEach((p, i) => {
      const w = el("span", "w", parent, rich(p));
      out.push(w);
      if (i < parts.length - 1) parent.appendChild(document.createTextNode(" "));
    });
    return out;
  }

  // Standard entrance and exit for anything that pops: returns {o, s, y}.
  function pop(lt, dur, opts) {
    const o = opts || {};
    const inD = o.inD || 0.34, outD = o.outD || 0.16, from = o.from == null ? 0.86 : o.from;
    const pi = span(lt, 0, inD), po = dur == null ? 0 : span(lt, dur - outD, dur);
    const s = from + (1 - from) * E.outBack(pi) - 0.04 * E.inCubic(po);
    return { o: clamp(pi * 3) * (1 - E.inCubic(po)), s, y: (1 - E.outQuint(pi)) * 28 };
  }
  Y.pop = pop;

  // ================= Cards =================
  // Each returns {el, draw(lt, dur)}; lt is seconds since the card came in.
  const C = (Y.cards = {});

  C.header = (p) => {
    const root = el("div", "c-header");
    const line = el("div", null, root);
    const ws = words(line, p.text);
    let sub = null;
    if (p.sub) sub = el("span", "sub", root, rich(p.sub));
    return { el: root, draw(lt) {
      ws.forEach((w, i) => { const q = pop(lt - 0.05 - i * 0.07); w.style.opacity = q.o; w.style.transform = `translateY(${q.y}px) scale(${q.s})`; });
      if (sub) { const q = pop(lt - 0.25 - ws.length * 0.07); sub.style.opacity = q.o; sub.style.transform = `translateY(${q.y}px)`; }
    } };
  };

  C.logo = (p) => {
    const root = el("div", "c-logo");
    const mark = el("div", "mark mv-in", root, p.markHtml || esc(p.mark || (p.name || "?")[0]));
    const name = el("div", "name", root, rich(p.name));
    const by = p.by ? el("div", "by", root, rich(p.by)) : null;
    const tags = el("div", "tags", root);
    const pills = (p.pills || []).map((x, i) => el("span", "pillx" + (i === 0 ? " solid" : ""), tags, rich(x)));
        return { el: root, draw(lt) {
      const m = pop(lt, null, { from: 0.4, inD: 0.42 });
      mark.style.opacity = m.o; mark.style.transform = `scale(${m.s}) rotate(${(1 - E.outQuint(span(lt, 0, 0.5))) * -12}deg)`;
      const n = pop(lt - 0.18); name.style.opacity = n.o; name.style.transform = `translateY(${n.y}px)`;
      if (by) { const b = pop(lt - 0.3); by.style.opacity = b.o; by.style.transform = `translateY(${b.y}px)`; }
      pills.forEach((e, i) => { const q = pop(lt - 0.5 - i * 0.12); e.style.opacity = q.o; e.style.transform = `scale(${q.s})`; });
    } };
  };

  C.repo = (p) => {
    const root = el("div", "card c-repo sel");
    const top = el("div", "top", root);
    el("span", "owner", top, esc(p.owner) + " /");
    el("span", "name", top, esc(p.name));
    el("span", "vis", top, esc(p.visibility || "Public"));
    el("div", "desc", root, rich(p.desc || ""));
    const meta = el("div", "meta", root);
    const st = el("span", null, meta, '<span class="star">&#9733;</span> ');
    const num = el("span", "num", st, "0");
    if (p.license) el("span", null, meta, esc(p.license));
    if (p.lang) el("span", null, meta, esc(p.lang));
    const from = p.starsFrom == null ? Math.round(p.stars * 0.62) : p.starsFrom;
    return { el: root, draw(lt) {
      const k = E.outQuint(span(lt, 0.25, (p.countFor || 1.4) + 0.25));
      num.textContent = commas(from + (p.stars - from) * k);
    } };
  };

  C.term = (p) => {
    const root = el("div", "card c-term");
    const bar = el("div", "bar", root);
    el("i", "dot", bar); el("i", "dot", bar); el("i", "dot", bar);
    el("span", "ttl", bar, esc(p.title || "agent"));
    const body = el("div", "body", root);
    const rows = (p.lines || []).map((ln) => {
      const row = el("div", "ln" + (ln.type && ln.type !== "cmd" ? " " + ln.type : ""), body);
      const pre = ln.type === "cmd" || !ln.type ? el("span", "p", row, esc(p.prompt || "> ")) : null;
      const txt = el("span", null, row);
      const caret = el("span", "caret", row);
      return { ln, row, txt, caret, pre };
    });
    return { el: root, draw(lt) {
      let active = -1;
      rows.forEach((r, i) => {
        const at = r.ln.at || 0, s = r.ln.text;
        const typed = r.ln.type === "cmd" || !r.ln.type;
        const n = typed ? Math.floor(clamp((lt - at) * (r.ln.cps || 30) / s.length) * s.length) : (lt >= at ? s.length : 0);
        r.row.style.opacity = lt >= at - (typed ? 0.25 : 0) ? 1 : 0;
        r.txt.textContent = s.slice(0, n);
        if (lt >= at - 0.25) active = i;
      });
      rows.forEach((r, i) => { r.caret.style.opacity = i === active && Math.floor(lt * 2.4) % 2 === 0 ? 1 : 0; });
    } };
  };

  C.chips = (p) => {
    const root = el("div", "c-chips");
    let cnt = null;
    if (p.count) { cnt = el("div", "count", root); }
    const chips = (p.items || []).map((x) => el("span", "chip", root, esc(x)));
    const gap = p.gap || 0.055;
    return { el: root, draw(lt) {
      chips.forEach((c, i) => {
        const q = pop(lt - 0.1 - i * gap, null, { from: 0.5, inD: 0.28 });
        c.style.opacity = q.o; c.style.transform = `scale(${q.s})`;
        const lit = p.on && p.on.includes(i) && lt >= (p.onAt || 99);
        c.className = "chip" + (lit ? " on" : "");
      });
      if (cnt) {
        const shown = Math.min(chips.length, Math.floor(clamp((lt - 0.1) / (gap * chips.length + 0.001)) * chips.length));
        cnt.innerHTML = `<span class="n">${p.count.n == null ? shown : commas(Math.round(p.count.n * clamp((lt - 0.1) / (gap * chips.length + 0.001))))}</span> ${rich(p.count.label || "")}`;
      }
    } };
  };

  C.list = (p) => {
    const root = el("div", "c-list");
    const its = (p.items || []).map((x, i) => {
      const it = el("div", "card it", root);
      el("div", "ix", it, String(i + 1));
      el("div", "ic", it, x.iconHtml || esc(x.icon || ""));
      el("div", "lb", it, rich(x.label));
      return { it, at: x.at == null ? 0.2 + i * 0.35 : x.at };
    });
    return { el: root, draw(lt) {
      its.forEach((o, i) => {
        const q = pop(lt - i * 0.08);
        const on = lt >= o.at;
        const k = E.outBack(span(lt, o.at, o.at + 0.3));
        o.it.style.opacity = q.o * (on ? 1 : 0.5);
        o.it.style.transform = `translateY(${q.y - 18 * k}px) scale(${q.s})`;
        o.it.className = "card it" + (on ? " on" : "");
      });
    } };
  };

  C.stat = (p) => {
    const root = el("div", "c-stat");
    const big = el("div", "big", root);
    if (p.label) el("div", "lb", root, rich(p.label));
    const from = p.from || 0;
    return { el: root, draw(lt) {
      const k = E.outQuint(span(lt, 0.15, 0.15 + (p.countFor || 1.3)));
      big.innerHTML = esc(p.prefix || "") + commas(from + (p.value - from) * k) + `<span class="u">${esc(p.suffix || "")}</span>`;
    } };
  };

  C.files = (p) => {
    const root = el("div", "c-files");
    const fs = (p.items || []).map((x) => {
      const f = el("div", "f", root);
      const ext = el("div", "ext", f, esc(x.ext));
      ext.style.background = x.color || "var(--accent)";
      if (x.name) el("div", "nm", f, esc(x.name));
      return f;
    });
    return { el: root, draw(lt) {
      fs.forEach((f, i) => {
        const q = pop(lt - 0.1 - i * (p.gap || 0.16), null, { from: 0.6 });
        const bob = Math.sin((lt - i * 0.4) * 2.2) * 4;
        f.style.opacity = q.o; f.style.transform = `translateY(${q.y * 2 + bob}px) scale(${q.s}) rotate(${(i - (fs.length - 1) / 2) * 2.5}deg)`;
      });
    } };
  };

  C.meter = (p) => {
    const root = el("div", "card c-meter sel");
    const lb = el("div", "lb", root);
    el("span", null, lb, rich(p.label || ""));
    const right = el("span", null, lb);
    const track = el("div", "track", root);
    const bar = el("div", "bar", track);
    const rowsEl = el("div", "rows", root);
    const rows = (p.rows || []).map((r) => {
      const e = el("div", "row", rowsEl);
      el("span", null, e, esc(r.name));
      el("span", "s", e, esc(r.size || ""));
      return { r, e };
    });
    return { el: root, draw(lt) {
      let v = p.from || 0;
      (p.steps || [{ at: 0.3, value: p.value || 0 }]).forEach((s) => { v += (s.value - v) * E.outQuint(span(lt, s.at, s.at + 0.5)); });
      bar.style.transform = `scaleX(${Math.max(0.0001, v)})`;
      right.textContent = p.right ? p.right.replace("{pct}", Math.round(v * 100) + "%") : "";
      rows.forEach(({ r, e }, i) => {
        const q = pop(lt - 0.2 - i * 0.12);
        e.style.opacity = q.o; e.style.transform = `translateX(${(1 - E.outQuint(span(lt - 0.2 - i * 0.12, 0, 0.34))) * -40}px)`;
        e.className = "row" + (r.at != null && lt >= r.at ? " on" : "");
      });
    } };
  };

  C.compare = (p) => {
    const root = el("div", "c-compare");
    const col = (side, d) => {
      const c = el("div", "card col " + side, root);
      el("div", "h", c, rich(d.title));
      return (d.rows || d.items || []).map((r) => el("div", "row", c, rich(r)));
    };
    const a = col("a", p.a || {}), b = col("b", p.b || {});
    return { el: root, draw(lt) {
      a.concat(b).forEach((r, i) => { r.style.opacity = clamp((lt - 0.2 - i * 0.12) / 0.2); });
    } };
  };

  // Card params named at, until, x, y, scale, popFrom belong to the scene (when the
  // card is on screen, and where), so the cards below use flipAt, typeAt, xLabel, yLabel.
  // ================= Motion cards (phone, pile, curve, counter, flip, diagram, prompt) =================
  // Same rules as the cards above: every style below is set from lt alone, every
  // draw, for every element the card owns. Sizes never depend on lt (the scene
  // measures a card in its final state), and variety comes from a hash of the
  // index, never from a random call.
  const hash = (i, s) => { let h = (Math.imul(i + 1, 2654435761) ^ Math.imul((s || 1) + 7, 40503)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return (h % 10000) / 10000; };
  const back = (p, c) => 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
  const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const SVGNS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  };
  const HEART = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="M12 21.2s-7.8-4.8-9.9-9.6C.7 8.3 2.7 4.8 6.3 4.8c2.1 0 3.6 1.1 5.7 3.1 2.1-2 3.6-3.1 5.7-3.1 3.6 0 5.6 3.5 4.2 6.8C19.8 16.4 12 21.2 12 21.2z"/></svg>';

  // phone: a phone frame playing a vertical reel (frames or text slides).
  C.phone = (p) => {
    const root = el("div", "c-phone");
    const scr = el("div", "scr", root);
    const items = p.frames && p.frames.length ? p.frames.map((f) => ({ img: f })) : (p.slides || [{ title: "Reel" }]).map((s) => s);
    const n = items.length, each = p.each || 1.1, sw = Math.min(0.36, each * 0.45), t0 = p.start == null ? 0.45 : p.start;
    const slides = items.map((s, i) => {
      const d = el("div", "sl s" + (i % 3), scr);
      if (s.img) { const im = el("img", null, d); im.src = s.img; im.alt = ""; }
      else {
        el("div", "tt", d, rich(s.title || ""));
        if (s.sub) el("div", "sb", d, rich(s.sub));
      }
      return d;
    });
    const bars = el("div", "bars", scr);
    const fills = items.map(() => el("i", null, el("b", null, bars)));
    el("div", "notch", scr);
    const side = el("div", "side", scr);
    const hb = el("div", "hb", side, HEART);
    const cnt = el("div", "cn", side);
    const big = el("div", "bigheart", scr, HEART);
    const cap = p.caption ? el("div", "cap", scr, rich(p.caption)) : null;
    const likeAt = p.likeAt == null ? t0 + each * 0.55 : p.likeAt, c0 = p.likes == null ? 1200 : p.likes;
    return { el: root, draw(lt) {
      const u = (lt - t0) / each, k = Math.floor(Math.max(0, u)), fr = u - k;
      const pos = u < 0 ? 0 : k >= n - 1 ? n - 1 : k + E.inOutCubic(span(fr, 1 - sw / each, 1));
      slides.forEach((s, i) => {
        const d = i - pos;
        s.style.transform = `translateY(${f2(d * 100)}%)`;
        s.style.opacity = Math.abs(d) < 1.001 ? 1 : 0;
      });
      fills.forEach((f, i) => {
        const a = t0 + i * each, v = i === n - 1 ? span(lt, a, a + each) : (lt >= a + each ? 1 : span(lt, a, a + each));
        f.style.transform = `scaleX(${f2(v)})`;
      });
      const hk = span(lt, likeAt, likeAt + 0.55), lit = lt >= likeAt;
      big.style.opacity = f2(clamp(hk * 6) * (1 - E.inCubic(span(hk, 0.55, 1))));
      big.style.transform = `translate(-50%, -50%) scale(${f2(0.3 + 1.0 * back(clamp(hk * 1.6), 2.2))}) rotate(${f2((1 - clamp(hk * 2)) * -14)}deg)`;
      hb.style.color = lit ? "var(--bad)" : "#fff";
      hb.style.transform = `scale(${f2(1 + 0.45 * Math.sin(Math.PI * span(lt, likeAt, likeAt + 0.32)))})`;
      cnt.textContent = commas(c0 + (lit ? Math.round(E.outCubic(span(lt, likeAt, likeAt + 0.9)) * 86) : 0));
      if (cap) { const q = pop(lt - 0.35); cap.style.opacity = q.o; cap.style.transform = `translateY(${f2(q.y)}px)`; }
    } };
  };

  // pile: cards that drop in one after another, each a little rotated, later ones on top.
  C.pile = (p) => {
    const its = p.items || [];
    const root = el("div", "c-pile");
    const step = Math.min(150, its.length > 1 ? 420 / (its.length - 1) : 0), gap = p.gap || 0.42;
    root.style.height = (230 + (its.length - 1) * step + 40) + "px";
    const cs = its.map((x, i) => {
      const c = el("div", "card pc", root);
      c.style.top = (20 + i * step) + "px";
      c.style.zIndex = i + 1;
      if (x.tag) el("span", "pillx solid tg", c, esc(x.tag));
      el("div", "ti", c, rich(x.title));
      if (x.sub) el("div", "sb", c, rich(x.sub));
      const sign = i % 2 ? 1 : -1, rot = sign * (2 + Math.floor(hash(i, 3) * 4.99));
      return { c, rot, dx: Math.round((hash(i, 5) - 0.5) * 36) };
    });
    return { el: root, draw(lt) {
      cs.forEach((o, i) => {
        const k = span(lt - 0.12 - i * gap, 0, 0.62), fall = back(k, 2.0);
        const rot = o.rot + (1 - E.outQuint(k)) * -o.rot * 3.2 + 1.4 * Math.sin(k * Math.PI * 3) * (1 - k) * Math.sign(o.rot);
        o.c.style.opacity = f2(clamp(k * 8));
        o.c.style.transform = `translate(${f2(o.dx + (1 - E.outQuint(k)) * o.rot * 14)}px, ${f2(-(1 - fall) * 620)}px) rotate(${f2(rot)}deg)`;
      });
    } };
  };

  // curve: an ease or growth curve that draws itself, a dot riding its tip.
  const SHAPES = {
    ease: (x) => E.inOutCubic(x),
    exp: (x) => (Math.exp(4.2 * x) - 1) / (Math.exp(4.2) - 1),
    hockey: (x) => 0.1 * x + (x > 0.62 ? Math.pow((x - 0.62) / 0.38, 2.3) * 0.9 : 0),
  };
  C.curve = (p) => {
    const W = 900, H = 640, X0 = 120, X1 = 850, Y0 = 70, Y1 = 520;
    const root = el("div", "card c-curve");
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, root);
    const clipId = "cc" + Math.round(hash(p.seed || 1, 9) * 1e6);
    const cl = sv("clipPath", { id: clipId }, sv("defs", {}, svg));
    const clr = sv("rect", { x: X0, y: 0, width: 0, height: H }, cl);
    // points (normalized 0..1) as a dense polyline, with its cumulative length
    let raw;
    if (p.points && p.points.length > 1) {
      const mx = Math.max(...p.points), mn = Math.min(0, ...p.points), q = p.points;
      raw = []; const m = q.length - 1;
      for (let i = 0; i < m; i++) {
        const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(m, i + 2)];
        for (let s = 0; s < 24; s++) {
          const t = s / 24, t2 = t * t, t3 = t2 * t;
          const v = 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
          raw.push([(i + t) / m, (v - mn) / (mx - mn || 1)]);
        }
      }
      raw.push([1, (q[m] - mn) / (mx - mn || 1)]);
    } else {
      const f = SHAPES[p.shape] || SHAPES.ease; raw = [];
      for (let i = 0; i <= 90; i++) raw.push([i / 90, f(i / 90)]);
    }
    const pts = raw.map(([x, y]) => [X0 + 20 + x * (X1 - X0 - 40), Y1 - 20 - clamp(y) * (Y1 - Y0 - 40)]);
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1];
    const grid = [0.25, 0.5, 0.75, 1].map((g) => sv("line", { x1: X0, x2: X1, y1: Y1 - g * (Y1 - Y0), y2: Y1 - g * (Y1 - Y0), class: "gl" }, svg));
    const area = sv("path", { d: "M" + pts.map((q) => f2(q[0]) + " " + f2(q[1])).join(" L") + ` L${f2(pts[pts.length - 1][0])} ${Y1} L${f2(pts[0][0])} ${Y1} Z`, class: "ar", "clip-path": `url(#${clipId})` }, svg);
    const axes = sv("path", { d: `M${X0} ${Y0 - 10} L${X0} ${Y1} L${X1 + 10} ${Y1}`, class: "ax" }, svg);
    const line = sv("path", { d: "M" + pts.map((q) => f2(q[0]) + " " + f2(q[1])).join(" L"), class: "cv", "stroke-dasharray": f2(len) }, svg);
    const halo = sv("circle", { r: 14, class: "halo" }, svg);
    const dot = sv("circle", { r: 14, class: "dt" }, svg);
    const xl = p.xLabel ? sv("text", { x: (X0 + X1) / 2, y: H - 36, class: "al", "text-anchor": "middle" }, svg) : null;
    if (xl) xl.textContent = p.xLabel;
    const yl = p.yLabel ? sv("text", { x: 0, y: 0, class: "al", "text-anchor": "middle", transform: `translate(52 ${(Y0 + Y1) / 2}) rotate(-90)` }, svg) : null;
    if (yl) yl.textContent = p.yLabel;
    const lab = p.label ? el("div", "pillx solid lab", root, rich(p.label)) : null;
    const a0 = p.start == null ? 0.35 : p.start, dur = p.drawFor || 1.7;
    const at = (f) => { const d = f * len; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const s = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * s, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * s]; };
    const end = pts[pts.length - 1];
    return { el: root, draw(lt) {
      const ax = E.outCubic(span(lt, 0, 0.45));
      axes.style.opacity = f2(ax); axes.setAttribute("stroke-dasharray", f2(2000)); axes.setAttribute("stroke-dashoffset", f2((1 - ax) * 2000));
      grid.forEach((g, i) => { g.style.opacity = f2(span(lt, 0.1 + i * 0.07, 0.5 + i * 0.07)); });
      if (xl) xl.style.opacity = f2(span(lt, 0.15, 0.5));
      if (yl) yl.style.opacity = f2(span(lt, 0.2, 0.55));
      const k = E.inOutCubic(span(lt, a0, a0 + dur));
      line.setAttribute("stroke-dashoffset", f2(len * (1 - k)));
      const tip = at(k);
      clr.setAttribute("width", f2(Math.max(0, tip[0] - X0)));
      area.style.opacity = f2(k > 0 ? 1 : 0);
      const dv = clamp(span(lt, a0 - 0.1, a0 + 0.1) * 3);
      dot.setAttribute("cx", f2(tip[0])); dot.setAttribute("cy", f2(tip[1])); dot.setAttribute("r", f2(14 * back(span(lt, a0 - 0.1, a0 + 0.2), 2)));
      halo.setAttribute("cx", f2(tip[0])); halo.setAttribute("cy", f2(tip[1]));
      halo.setAttribute("r", f2(14 + 12 * ((lt * 1.3) % 1)));
      halo.style.opacity = f2(dv * (1 - ((lt * 1.3) % 1)) * 0.55);
      dot.style.opacity = f2(dv);
      if (lab) {
        const q = pop(lt - a0 - dur - 0.05, null, { from: 0.5 });
        lab.style.opacity = q.o;
        lab.style.left = f2(end[0] - 250) + "px"; lab.style.top = f2(end[1] - 78) + "px";
        lab.style.transform = `translateY(${f2(q.y)}px) scale(${f2(q.s)})`;
      }
    } };
  };

  // counter: one big number counting up, a rolling digit ticker under it.
  C.counter = (p) => {
    const root = el("div", "c-counter");
    const big = el("div", "big", root);
    const lb = p.label ? el("div", "lb", root, rich(p.label)) : null;
    const from = p.from || 0, to = p.to == null ? 100 : p.to;
    const nd = String(Math.round(Math.max(Math.abs(from), Math.abs(to)))).length;
    const showTicker = p.ticker !== false;
    const tick = showTicker ? el("div", "tick", root) : null;
    const cols = [];
    if (tick) for (let d = nd - 1; d >= 0; d--) {
      if (d < nd - 1 && (d + 1) % 3 === 0) el("span", "cm", tick, ",");
      const w = el("div", "dg", tick), strip = el("div", "st", w);
      for (let v = 0; v <= 10; v++) el("div", null, strip, String(v % 10));
      cols.push({ d, strip, w });
    }
    const t0 = p.start == null ? 0.15 : p.start, dur = p.countFor || 1.6, tb = t0 + dur;
    return { el: root, draw(lt) {
      const k = E.outQuint(span(lt, t0, tb)), v = from + (to - from) * k;
      big.innerHTML = esc(p.prefix || "") + commas(v) + `<span class="u">${esc(p.suffix || "")}</span>`;
      const hit = E.outBack(span(lt, tb, tb + 0.3));
      big.style.transform = `scale(${f2(0.96 + 0.04 * hit)}) translateY(${f2((1 - E.outQuint(span(lt, 0, 0.4))) * 26)}px)`;
      big.style.opacity = f2(clamp(span(lt, 0, 0.2) * 1.5));
      cols.forEach((c) => {
        const x = v / Math.pow(10, c.d), b = Math.floor(x + 1e-9), fr = Math.max(0, x - b);
        const posn = (b % 10) + (c.d === 0 ? E.inOutCubic(fr) : E.inOutCubic(clamp((fr - 0.55) / 0.45)));
        c.strip.style.transform = `translateY(${f2(-posn * 64)}px)`;
        c.w.style.opacity = f2(c.d === 0 || Math.round(v) >= Math.pow(10, c.d) ? 1 : 0.28);
      });
      if (tick) { const q = pop(lt - 0.25); tick.style.opacity = q.o; }
      if (lb) { const q = pop(lt - tb * 0.5 - 0.05); lb.style.opacity = q.o; lb.style.transform = `translateY(${f2(q.y)}px)`; }
    } };
  };

  // flip: a card that turns over, front text to back text. Each face carries its
  // own rotateY under the root's perspective (no preserve-3d, no layers); the face
  // turned away is hidden by opacity from the angle.
  C.flip = (p) => {
    const root = el("div", "c-flip");
    const face = (d, cls, tag) => {
      const c = el("div", "card fc " + cls, root);
      el("span", "pillx " + (cls === "bk" ? "solid" : "ghost"), c, esc(tag));
      el("div", "ti", c, rich(d.title || ""));
      if (d.body) el("div", "bd", c, rich(d.body));
      return c;
    };
    const fr = face(p.before || {}, "fr", p.beforeTag || "Before"), bk = face(p.after || {}, "bk", p.afterTag || "After");
    const at = p.flipAt == null ? 1.2 : p.flipAt;
    return { el: root, draw(lt) {
      const k = back(span(lt, at, at + 0.8), 1.1);
      const a = 180 * k;
      const q = pop(lt, null, { from: 0.9 });
      const lift = 1 + 0.07 * Math.sin(Math.PI * span(lt, at, at + 0.8));
      fr.style.opacity = a < 90 ? q.o : 0; bk.style.opacity = a >= 90 ? q.o : 0;
      fr.style.transform = `translateY(${f2(q.y)}px) scale(${f2(lift)}) rotateY(${f2(a)}deg)`;
      bk.style.transform = `translateY(${f2(q.y)}px) scale(${f2(lift)}) rotateY(${f2(a + 180)}deg)`;
    } };
  };

  // diagram: boxes pop in, arrows draw between them once both ends exist.
  C.diagram = (p) => {
    const nodes = p.nodes || [], NW = p.nodeW || 230, NH = p.nodeH || 96, pad = 36;
    const minX = Math.min(...nodes.map((n) => n.x)) - NW / 2 - pad, minY = Math.min(...nodes.map((n) => n.y)) - NH / 2 - pad;
    const W = p.w || Math.max(...nodes.map((n) => n.x)) + NW / 2 + pad - minX, H = p.h || Math.max(...nodes.map((n) => n.y)) + NH / 2 + pad - minY;
    const root = el("div", "c-diagram");
    root.style.width = W + "px"; root.style.height = H + "px";
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, root);
    const pos = {};
    const ns = nodes.map((n, i) => {
      const x = n.x - minX, y = n.y - minY;
      const e = el("div", "card nd" + (n.hl ? " hl" : ""), root, rich(n.label));
      Object.assign(e.style, { left: x - NW / 2 + "px", top: y - NH / 2 + "px", width: NW + "px", height: NH + "px" });
      const at = p.start == null ? 0.15 : p.start;
      pos[n.id] = { x, y, at: at + i * (p.gap || 0.2) };
      return { e, id: n.id };
    });
    const hit = (a, b, gp) => { // from centre a toward b, stop at box edge plus gp
      const dx = b.x - a.x, dy = b.y - a.y, sx = dx ? (NW / 2 + gp) / Math.abs(dx) : 1e9, sy = dy ? (NH / 2 + gp) / Math.abs(dy) : 1e9, s = Math.min(sx, sy);
      return [a.x + dx * s, a.y + dy * s];
    };
    const es = (p.edges || []).map((ed, i) => {
      const A = pos[ed[0]], B = pos[ed[1]];
      const s = hit(A, B, 6), t = hit(B, A, 8);
      const ang = Math.atan2(t[1] - s[1], t[0] - s[0]), tail = [t[0] - Math.cos(ang) * 14, t[1] - Math.sin(ang) * 14];
      const L = Math.hypot(tail[0] - s[0], tail[1] - s[1]);
      const ln = sv("line", { x1: f2(s[0]), y1: f2(s[1]), x2: f2(tail[0]), y2: f2(tail[1]), class: "eg", "stroke-dasharray": f2(L) }, svg);
      const hd = sv("path", { d: "M0 0 L-26 -13 L-26 13 Z", class: "hd" }, svg);
      const lab = ed[2] ? el("div", "el", root, esc(ed[2])) : null;
      if (lab) { lab.style.left = f2((s[0] + t[0]) / 2) + "px"; lab.style.top = f2((s[1] + t[1]) / 2) + "px"; }
      return { ln, hd, lab, L, ang, t, at: Math.max(A.at, B.at) + 0.32 + i * 0.04 };
    });
    return { el: root, draw(lt) {
      ns.forEach((o) => { const q = pop(lt - pos[o.id].at, null, { from: 0.55, inD: 0.4 }); o.e.style.opacity = q.o; o.e.style.transform = `translateY(${f2(q.y)}px) scale(${f2(q.s)})`; });
      es.forEach((o) => {
        const k = E.inOutCubic(span(lt, o.at, o.at + 0.5));
        o.ln.setAttribute("stroke-dashoffset", f2(o.L * (1 - k)));
        o.ln.style.opacity = k > 0 ? 1 : 0;
        const h = back(span(lt, o.at + 0.42, o.at + 0.7), 2.4);
        o.hd.setAttribute("transform", `translate(${f2(o.t[0])} ${f2(o.t[1])}) rotate(${f2(o.ang * 180 / Math.PI)}) scale(${f2(Math.max(0, h))})`);
        o.hd.style.opacity = lt >= o.at + 0.42 ? 1 : 0;
        if (o.lab) { const q = pop(lt - o.at - 0.2, null, { from: 0.6 }); o.lab.style.opacity = q.o; o.lab.style.transform = `translate(-50%, -50%) scale(${f2(q.s)})`; }
      });
    } };
  };

  // prompt: a chat box where the prompt types itself, then the answer arrives.
  C.prompt = (p) => {
    const root = el("div", "card c-prompt");
    const head = el("div", "hd", root);
    el("span", "sp", head, '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="M12 1.5l2.4 7.1 7.1 2.4-7.1 2.4L12 20.5l-2.4-7.1L2.5 11l7.1-2.4z"/></svg>');
    el("span", "nm", head, esc(p.title || "Prompt"));
    if (p.model) el("span", "pillx ghost md", head, esc(p.model));
    const box = el("div", "box2", root);
    const txt = el("div", "tx", box);
    const send = el("div", "snd", box, '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    const res = el("div", "rs", root);
    const dots = el("div", "dots", res, "<i></i><i></i><i></i>");
    const lines = Array.isArray(p.result) ? p.result : String(p.result || "").split("\n").filter(Boolean);
    const rl = lines.map((s) => {
      const r = el("div", "rl" + (Array.isArray(p.result) ? " li" : ""), res);
      if (Array.isArray(p.result)) el("span", "ck", r, '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      el("span", "t", r, rich(s));
      return r;
    });
    const s0 = p.typeAt == null ? 0.4 : p.typeAt, cps = p.cps || 30, text = String(p.prompt || ""), tEnd = s0 + text.length / cps;
    const sendAt = tEnd + 0.25, r0 = sendAt + 0.7;
    return { el: root, draw(lt) {
      const n = Math.floor(clamp((lt - s0) * cps / Math.max(1, text.length)) * text.length + 1e-6);
      const on = Math.floor(lt * 2) % 2 === 0 || (lt > s0 && lt < tEnd);
      txt.innerHTML = esc(text.slice(0, n)) + `<span class="cr" style="opacity:${on && lt < sendAt ? 1 : 0}"></span><span class="rest">${esc(text.slice(n))}</span>`;
      const press = Math.sin(Math.PI * span(lt, sendAt, sendAt + 0.22));
      send.style.transform = `scale(${f2(1 - 0.16 * press)})`;
      send.style.opacity = f2(lt >= s0 + 0.15 ? 1 : 0.35);
      dots.style.opacity = f2(span(lt, sendAt + 0.1, sendAt + 0.25) * (1 - span(lt, r0 - 0.15, r0)));
      Array.prototype.forEach.call(dots.children, (d, i) => { d.style.transform = `translateY(${f2(-9 * Math.max(0, Math.sin((lt * 7) - i * 0.9)))}px)`; });
      rl.forEach((r, i) => { const q = pop(lt - r0 - i * 0.24, null, { from: 0.96, inD: 0.4 }); r.style.opacity = f2(clamp((lt - r0 - i * 0.24) / 0.25)); r.style.transform = `translateY(${f2(q.y * 0.6)}px)`; });
    } };
  };

  // ================= Scene =================
  Y.scene = function (cfg) {
    if (cfg.captions) throw new Error("captions are not drawn in scenes: they are the overlay film (overlay/index.html). Remove `captions` from this scene.");
    const layout = cfg.layout || "split";
    const SECONDS = cfg.seconds;
    const body = document.body;
    if (cfg.look) body.dataset.look = cfg.look;
    if (cfg.accent) { body.style.setProperty("--accent", cfg.accent); }
    if (cfg.accentSoft) body.style.setProperty("--accent-soft", cfg.accentSoft);

    el("div", null, body).id = "ground";
    el("div", null, body).id = "glow";
    // Load every font at once so the renderer waits for all of them.
    const pre = el("div", null, body, '<span style="font-family:var(--f-display)">a</span><span style="font-family:var(--f-flair);font-style:italic">a</span><span style="font-family:var(--f-mono)">a</span><span style="font-family:var(--f-ui)">a</span>');
    pre.style.cssText = "position:absolute;left:-200px;top:0;opacity:0";

    // Presenter window frame (split only).
    let win = null;
    if (layout === "split") {
      const w = L.window;
      win = el("div", "mv", body);
      win.id = "window";
      Object.assign(win.style, { left: w.x + "px", top: w.y + "px", width: w.w + "px", height: w.h + "px" });
      el("div", "fill", win); el("div", "edge", win);
      [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]].forEach(([fx, fy]) => {
        const h = el("div", "handle", win);
        h.style.left = (fx * w.w + (fx - 0.5) * 20 - 11) + "px";
        h.style.top = (fy * w.h + (fy - 0.5) * 20 - 11) + "px";
      });
    }

    // Head pop-out (split only): cutout stills of the presenter's head, one per
    // frame, drawn over the window's top edge. pop: {fps, frames} reads
    // pop/0001.png.. (RGBA, L.pop size) from this scene's folder; film.json
    // extracts them from pop.mov. See SKILL.md, "Head room".
    let popImg = null;
    const P = cfg.pop && layout === "split" ? cfg.pop : null;
    if (P) {
      popImg = el("img", "mv", body);
      popImg.id = "pop";
      popImg.alt = "";
      popImg.decoding = "sync";
      Object.assign(popImg.style, { left: L.pop.x + "px", top: L.pop.y + "px", width: L.pop.w + "px", height: L.pop.h + "px" });
    }
    const loadPop = (t) => {
      const n = Math.max(1, Math.min(P.frames, Math.floor(t * (P.fps || 30) + 1e-6) + 1));
      const src = `pop/${String(n).padStart(4, "0")}.png`;
      if (popImg.getAttribute("src") === src) return null;
      return new Promise((loaded, failed) => {
        popImg.onload = loaded;
        popImg.onerror = () => failed(new Error("missing still " + src));
        popImg.setAttribute("src", src);
      }).then(() => popImg.decode());
    };

    // Title header.
    let titleWords = [];
    if (cfg.title && layout !== "face") {
      const tEl = el("div", "mv", body);
      tEl.id = "title";
      tEl.style.top = L.titleTop + "px";
      titleWords = words(tEl, cfg.title.text);
    }

    // Stage and cards.
    const zone = layout === "card" ? L.card : L.split;
    const stage = el("div", "mv", body);
    stage.id = "stage";
    stage.style.top = zone.top + "px"; stage.style.height = zone.height + "px";
    const cards = (cfg.cards || []).map((c, i, all) => {
      const slot = el("div", "card-slot mv", stage);
      const made = C[c.type](c);
      slot.appendChild(made.el);
      const until = c.until != null ? c.until : (all[i + 1] ? all[i + 1].at : SECONDS);
      const scale = (c.scale || 1) * (layout === "card" && c.type !== "header" ? zone.scale : 1);
      return { c, slot, made, at: c.at || 0, until, scale };
    });

    // Notes: annotation chips at frame positions.
    const notes = (cfg.notes || []).map((n) => {
      const e = el("div", "c-note mv", body, rich(n.text));
      e.style.left = n.x + "px"; e.style.top = n.y + "px";
      return { n, e };
    });

    // CTA pill (face).
    let pill = null, pk2 = null;
    if (layout === "face" && cfg.cta) {
      const p = L.pill;
      pill = el("div", "mv", body);
      pill.id = "pill";
      Object.assign(pill.style, { left: p.x + "px", top: p.y + "px", width: p.w + "px", height: p.h + "px" });
      el("div", "k1", pill, rich(cfg.cta.lead || "comment"));
      pk2 = el("div", "k2", pill, rich(cfg.cta.keyword));
    }

    // Cursor.
    let cur = null, ring = null;
    const keys = cfg.cursor || [];
    if (keys.length) {
      cur = el("div", "mv", body);
      cur.id = "cursor";
      cur.innerHTML = '<svg width="46" height="58" viewBox="0 0 46 58"><path d="M3 3 L3 47 L15 36 L23 55 L31 51 L23 33 L40 33 Z" fill="#fff" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/></svg>';
      ring = el("div", "ring", cur);
    }

    const draw = (t) => {
      // A slow push on the whole stage so a hold never freezes.
      const push = 1 + 0.018 * span(t, 0, SECONDS);
      stage.style.transform = `scale(${push})`;

      titleWords.forEach((w, i) => {
        const tt = cfg.title, until = tt.until == null ? SECONDS : tt.until;
        const q = pop(t - (tt.at || 0) - i * 0.06, until - (tt.at || 0) - i * 0.06 + i * 0.06);
        w.style.opacity = q.o; w.style.transform = `translateY(${q.y}px) scale(${q.s})`;
      });

      cards.forEach(({ c, slot, made, at, until, scale }) => {
        const lt = t - at;
        const vis = t >= at - 0.001 && t < until;
        if (!vis) { slot.style.opacity = 0; slot.style.transform = "translate(-50%, -50%) scale(0.9)"; made.draw(Math.max(0, Math.min(lt, until - at))); return; }
        const last = until >= SECONDS - 0.001;
        const q = pop(lt, last ? null : until - at, { from: c.popFrom == null ? 0.88 : c.popFrom });
        const hold = 1 + 0.025 * span(lt, 0.35, until - at);
        // Never wider than 1000 px on screen (40 px margins) or taller than the
        // stage, unless the scene set a scale. Measured with the card in its
        // final state, so its size never changes while it types or fills in
        // (and never depends on the frame drawn before).
        made.draw(until - at, until - at);
        const w = made.el.offsetWidth, h = made.el.offsetHeight;
        const fit = c.scale || !w ? scale : Math.min(scale, 1000 / (w * 1.03), h ? zone.height / (h * 1.03) : scale);
        made.draw(lt, until - at);
        slot.style.opacity = q.o;
        slot.style.transform = `translate(-50%, -50%) translate(${c.x || 0}px, ${(c.y || 0) + q.y}px) scale(${q.s * fit * hold})`;
      });

      notes.forEach(({ n, e }) => {
        const q = pop(t - n.at, (n.until == null ? SECONDS : n.until) - n.at);
        e.style.opacity = q.o; e.style.transform = `scale(${q.s}) rotate(${n.rot || -3}deg)`;
      });

      if (pill) {
        const k = E.outBack(span(t, 0.12, 0.5));
        const beat = 1 + 0.03 * Math.sin(Math.max(0, t - 0.6) * 5.2) * span(t, 0.6, 1.0);
        pk2.style.transform = `scale(${(0.6 + 0.4 * k) * beat})`;
      }

      if (cur) {
        let x = keys[0].x, y = keys[0].y, click = 0;
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i], nx = keys[i + 1];
          if (t >= k.at) { x = k.x; y = k.y; if (k.click) click = Math.max(click, 1 - span(t, k.at, k.at + 0.4)) * (t < k.at + 0.4 ? 1 : 0); }
          if (nx && t >= k.at && t < nx.at) {
            const mv = E.inOutCubic(span(t, nx.at - (nx.travel || 0.5), nx.at));
            x = k.x + (nx.x - k.x) * mv; y = k.y + (nx.y - k.y) * mv;
          }
        }
        const show = span(t, keys[0].at - 0.2, keys[0].at) * (1 - span(t, (cfg.cursorUntil || SECONDS) - 0.15, cfg.cursorUntil || SECONDS));
        cur.style.opacity = show;
        cur.style.transform = `translate(${x}px, ${y}px) scale(${1 - 0.12 * click})`;
        ring.style.opacity = click; ring.style.transform = `scale(${1.6 - 0.6 * click})`;
      }
    };
    // render(t) may be async: the frame is taken once the head still has loaded.
    // Load every kit font up front. A face is only fetched when text first uses it,
    // so without this the first frame that shows a new font draws with a fallback
    // and the same t looks different depending on which frames came before.
    const fontsReady = Promise.all([...document.fonts].map((f) => f.load().catch(() => null)));
    // Calls run one after another: a render(t) asked for while an earlier one is still
    // waiting (fonts, a pop still) never lets the earlier one draw over it.
    let queue = Promise.resolve();
    window.render = (t) => {
      const job = queue.then(async () => { await fontsReady; if (P) await loadPop(t); draw(t); });
      queue = job.catch(() => null);
      return job;
    };
    window.render(0);
  };
})();

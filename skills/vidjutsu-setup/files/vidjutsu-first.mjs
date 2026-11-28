#!/usr/bin/env node
// VidJutsu-first hook for Claude Code: a PreToolUse hook on Bash that stops ffmpeg, ffprobe, sox and whisper, also
// inside bash -c, eval, heredocs, $( ) and scripts the command runs (shell, Python, Node), and names the VidJutsu call
// to use instead. Let a command through on purpose with a stated reason: VIDJUTSU_GAP=<why or issue> ffmpeg ...
// Each such run is logged to ~/.claude/vidjutsu-gaps.log. Install: install-hook.sh next to this file.
import { appendFileSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const TOOLS = new Set(["ffmpeg", "ffprobe", "sox", "whisper"]);
const WRAPPERS = new Set(["sudo", "time", "nohup", "exec", "env", "nice", "xargs", "command", "then", "do", "else", "if",
  "while", "until", "!", "timeout", "parallel", "stdbuf", "caffeinate", "npx", "bunx"]);
const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh", "eval", "source", "."]);
const NODES = new Set(["node", "bun", "deno", "tsx", "ts-node"]);
const GAP = /(?:^|[\s;&|(])VIDJUTSU_GAP=([^\s;&|]+)/;
const MAP = [
  [/-ss\b|-frames:v|-vframes|thumbnail|select=|tile=/, "a still or a look at the cut: frame {project, times} (the renderer's own frames)"],
  [/loudnorm|ebur128|volume|astats|replaygain|\bnorm\b|\bgain\b/,
    "loudness: render with loudness -14 and max_peak -1, level for the project target, check for LUFS and true peak, set_gain per clip"],
  [/concat|-filter_complex|amix|overlay|xfade|acrossfade/, "joining or layering clips: one edit with insert_clip ops (set_fade for crossfades, set_gain for levels)"],
  [/silencedetect|blackdetect|ffprobe|-show_/, "measuring a cut (length, black, silence, loudness, gaps): check, or show for the timeline"],
  [/whisper/, "words and times: make_transcript, then timeline_words or search_words; captions for SRT/VTT"],
];
const ALWAYS = [
  "a new take in the same place and length: an edit with swap_media",
  "trim or cut pauses: trim_clip, cut_pauses",
  "versions: revisions, history, undo, restore (no file_v2.mp4)",
  "the export: render, then render_status gives watch_url",
];
// Code that runs a program, a string that is a tool command line, and libraries that are FFmpeg, SoX or Whisper.
const SPAWN = {
  py: /\b(?:subprocess|os\.(?:system|popen|exec\w*|spawn\w*|posix_spawn\w*)|create_subprocess_\w+|pexpect|plumbum|sh\.Command)\b/,
  js: /child_process|\bexeca\b|\bBun\.(?:spawn|\$)|\bDeno\.(?:Command|run)\b|\$`/,
};
const TOOL_LINE = /^\s*(?:\S*[\/\\])?(ffmpeg|ffprobe|sox|whisper)(?:\.exe)?(?:\s*$|\s+(?:-|\{|\$|\S+\.(?:wav|mp3|mp4|m4a|mov|mkv|webm|flac|aiff?|ogg|opus|aac|png|jpe?g|gif|srt|vtt)\b))/;
const LIBS = {
  py: [[/^\s*(?:import|from)\s+(?:ffmpeg|imageio_ffmpeg|moviepy|pydub|av)\b/m, "ffmpeg"], [/^\s*(?:import|from)\s+(?:sox|pysox)\b/m, "sox"],
    [/^\s*(?:import|from)\s+(?:whisper|faster_whisper|whisperx|whisper_timestamped|stable_whisper)\b/m, "whisper"],
    [/\bsh\.(ffmpeg|ffprobe|sox|whisper)\b/, null]],
  js: [[/(?:require\(\s*|from\s+|import\(\s*)["'](?:fluent-ffmpeg|ffmpeg-static|ffprobe-static|@ffmpeg\/ffmpeg|@ff(?:mpeg|probe)-installer\/[\w-]+)["']/, "ffmpeg"]],
};
// Asset tools a VidJutsu skill or style kit ships (head cut-outs, sound stems) are the stated exception.
const SHIPPED = /[\/\\](?:skills[\/\\]vidjutsu-[\w-]+|catalog[\/\\]styles[\/\\][\w-]+[\/\\]kit)[\/\\]/;
const MEDIA_MODULES = /^(?:whisper|faster_whisper|whisperx|whisper_timestamped|stable_whisper)$/;

/** Set heredoc bodies and quoted text aside (they hold words, not commands); $( ) inside double quotes still runs. */
export function mask(command) {
  const quoted = [], docs = [], subs = [];
  const text = command
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n([\s\S]*?)\n\s*\2[ \t]*(?=\n|$)/g,
      (m, q, tag, rest, body) => `<<${tag} \u0001${docs.push(body) - 1}\u0001${rest}`)
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, m => {
      if (m[0] === '"') for (const s of m.matchAll(/\$\(([^()]*)\)|`([^`]*)`/g)) subs.push(s[1] ?? s[2]);
      return `\u0000${quoted.push(m[0] === "'" ? m.slice(1, -1) : m.slice(1, -1).replace(/\\(["\\$`])/g, "$1")) - 1}\u0000`;
    });
  return { text, quoted, docs, subs };
}

const unmask = (word, m) => String(word ?? "").replace(/\u0000(\d+)\u0000/g, (_, i) => m.quoted[i]);

/** Split masked shell text into simple commands: {name, word, args}, wrappers and VAR=x dropped. */
function parts(m) {
  return m.text.split(/\n|;|&&|\|\||\||&|\$\(|`|\(|\)|\{|\}/).map(part => {
    const words = part.trim().split(/\s+/).filter(Boolean);
    for (;;) {
      if (words.length && (/^[A-Za-z_]\w*=/.test(words[0]) || WRAPPERS.has(words[0]) || /^-/.test(words[0]) || /^\d+(\.\d+)?[smhd]?$/.test(words[0]))) words.shift();
      else if (/^(uv|poetry|pipenv|pdm|hatch|pipx)$/.test(words[0]) && words[1] === "run") words.splice(0, 2);
      else break;
    }
    if (!words.length) return null;
    const word = unmask(words[0], m).replace(/^["']|["']$/g, "");
    return { name: word.split("/").pop(), word, args: words.slice(1) };
  }).filter(Boolean);
}

/** Split a shell line into simple commands and return their first words. */
export function commandWords(command) {
  return parts(mask(command)).map(p => p.name);
}

function readScript(path) {
  try {
    if (!statSync(path).isFile() || statSync(path).size > 1 << 20) return null;
    const text = readFileSync(path, "utf8"), head = text.slice(0, 200).split("\n")[0];
    const ext = /\.(py)$|\.([cm]?[jt]sx?)$|\.(sh|bash|zsh)$/.exec(path) ?? [];
    const lang = ext[1] || /^#!.*python/.test(head) ? "py" : ext[2] || /^#!.*\b(node|bun|deno|tsx)\b/.test(head) ? "js"
      : ext[3] || /^#!.*\b(ba|z|da|k)?sh\b/.test(head) ? "sh" : null;
    return lang && { text, lang };
  } catch { return null; }
}

/** Tools a Python or Node script runs: a program call with a tool command line, or a media library. */
function scanCode(code, lang, file, ctx, depth, where) {
  if (depth > 4) return;
  ctx.texts.push(code);
  const text = lang === "py" ? code.replace(/^\s*#.*$/gm, "") : code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  for (const [re, tool] of LIBS[lang]) { const hit = re.exec(text); if (hit) ctx.hits.push([tool ?? hit[1], where]); }
  if (SPAWN[lang].test(text)) {
    const strings = lang === "py" ? /[rRbBfFuU]{0,2}("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/g
      : /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)/g;
    for (const [, s] of text.matchAll(strings)) {
      const body = s.replace(/^("""|'''|["'`])|("""|'''|["'`])$/g, "");
      for (const line of body.split(/;|&&|\|\||\||\n|\$\(/)) { const hit = TOOL_LINE.exec(line); if (hit) ctx.hits.push([hit[1], where]); }
    }
  }
  if (!file) return;
  // Local modules the script imports, one file each.
  const dir = dirname(file);
  const mods = lang === "py"
    ? [...text.matchAll(/^\s*(?:from\s+(\.*[\w.]*)\s+import\s+\(?([\w, ]+)|import\s+([\w.]+))/gm)]
      .flatMap(x => { const p = (x[1] ?? x[3]).replace(/^\.+/, "").replace(/\./g, "/"); return [p, ...(x[2] ?? "").split(",").map(n => p ? `${p}/${n.trim()}` : n.trim())]; })
      .filter(p => p && !p.endsWith("/")).flatMap(p => [`${p}.py`, `${p}/__init__.py`])
    : [...text.matchAll(/(?:from\s+|require\(\s*|import\(\s*)["'](\.{1,2}\/[^"']+)["']/g)].map(x => x[1])
      .flatMap(p => [p, `${p}.js`, `${p}.mjs`, `${p}.ts`, `${p}/index.js`]);
  for (const p of mods) {
    const path = resolve(dir, p);
    if (ctx.seen.has(path)) continue;
    ctx.seen.add(path);
    const script = readScript(path);
    if (script?.lang === lang) scanCode(script.text, lang, path, ctx, depth + 1, where);
  }
}

function runFile(path, ctx, depth, where, lang) {
  if (ctx.seen.has(path) || SHIPPED.test(path)) return;
  ctx.seen.add(path);
  const script = ctx.written.has(path) ? { text: ctx.written.get(path), lang } : readScript(path);
  if (!script) return;
  const kind = lang ?? script.lang;
  if (kind === "sh") scan(script.text, dirname(path), depth + 1, ctx, where);
  else if (kind) scanCode(script.text, kind, path, ctx, depth + 1, where);
}

/** Walk one shell command line and note every tool it would run, and where. */
function scan(command, dir, depth, ctx, where) {
  if (depth > 4) return;
  const m = mask(command);
  for (const sub of m.subs) scan(sub, dir, depth + 1, ctx, where || "$( )");
  for (const { name, word, args } of parts(m)) {
    const doc = args.map(a => /\u0001(\d+)\u0001/.exec(a)).find(Boolean);
    const body = doc ? m.docs[doc[1]] : null;
    const plain = args.filter(a => !/^(\d*[<>]|\u0001)/.test(a));
    const arg = i => unmask(plain[i], m);
    const file = p => resolve(dir, p.replace(/^~(?=\/|$)/, homedir()));
    const firstFile = () => plain.findIndex(a => !a.startsWith("-"));
    if (name === "cd") { if (plain[0] && plain[0] !== "-") dir = file(arg(0)); continue; }
    if (TOOLS.has(name)) ctx.hits.push([name, where]);
    if (body != null && /^(cat|tee)$/.test(name)) {
      const i = args.findIndex(a => /^>>?/.test(a));
      const target = name === "tee" ? arg(firstFile()) : i < 0 ? "" : unmask(args[i].replace(/^>>?/, "") || args[i + 1], m);
      if (target) ctx.written.set(file(target), body);
    }
    if (name === "find") {
      const i = args.findIndex(a => /^-(exec|execdir|ok)$/.test(a));
      if (i >= 0) scan(args.slice(i + 1).map(a => unmask(a, m)).join(" "), dir, depth + 1, ctx, where);
    } else if (name === "eval") scan(args.map(a => unmask(a, m)).join(" "), dir, depth + 1, ctx, where || "eval");
    else if (SHELLS.has(name)) {
      const c = plain.findIndex(a => /^-[a-z]*c[a-z]*$/.test(a));
      if (c >= 0 && name !== "source" && name !== ".") scan(arg(c + 1), dir, depth + 1, ctx, where || `${name} -c`);
      else if (body != null) scan(body, dir, depth + 1, ctx, where || `${name} heredoc`);
      else if (firstFile() >= 0) runFile(file(arg(firstFile())), ctx, depth, where || arg(firstFile()), "sh");
    } else if (/^(python(\d+(\.\d+)*)?|pypy3?)$/.test(name)) {
      let i = 0, done = false;
      while (i < plain.length && plain[i].startsWith("-") && plain[i] !== "-") {
        if (plain[i] === "-c") { scanCode(arg(i + 1), "py", null, ctx, depth + 1, where || "python -c"); done = true; break; }
        if (plain[i] === "-m") { if (MEDIA_MODULES.test(arg(i + 1))) ctx.hits.push(["whisper", where || "python -m"]); done = true; break; }
        i += /^-[WX]$/.test(plain[i]) ? 2 : 1;
      }
      if (done) continue;
      if (i < plain.length && plain[i] !== "-") runFile(file(arg(i)), ctx, depth, where || arg(i), "py");
      else if (body != null) scanCode(body, "py", null, ctx, depth + 1, where || "python heredoc");
    } else if (NODES.has(name)) {
      if (plain.includes("--test") || plain[0] === "test") continue;
      let i = /^(run|x)$/.test(plain[0] ?? "") ? 1 : 0, done = false;
      while (i < plain.length && plain[i].startsWith("-")) {
        if (/^(-e|--eval|-p|--print)$/.test(plain[i])) { scanCode(arg(i + 1), "js", null, ctx, depth + 1, where || `${name} -e`); done = true; break; }
        i += /^(-r|--require|--import|--loader)$/.test(plain[i]) ? 2 : 1;
      }
      if (done) continue;
      if (i < plain.length) runFile(file(arg(i)), ctx, depth, where || arg(i), "js");
      else if (body != null) scanCode(body, "js", null, ctx, depth + 1, where || `${name} heredoc`);
    } else if (word.includes("/") || /\.(py|sh|bash|zsh|[cm]?[jt]s)$/.test(word)) runFile(file(word), ctx, depth, where || word);
  }
}

/** {action: "allow" | "block", tool?, gap?, message?} for one Bash call. */
export function decide(command, cwd = "") {
  const ctx = { hits: [], texts: [command], seen: new Set(), written: new Map() };
  scan(command, cwd || process.cwd(), 0, ctx, "");
  const tools = [...new Set(ctx.hits.map(([tool]) => tool))];
  if (!tools.length) return { action: "allow" };
  const gap = GAP.exec(command);
  if (gap) return { action: "allow", tool: tools[0], gap: gap[1] };
  if (/^\s*\S*(ffmpeg|ffprobe|sox|whisper)\s+(-version|--version|-h|--help)\s*$/.test(command)) return { action: "allow", tool: tools[0] };
  const all = ctx.texts.join("\n");
  const hits = MAP.filter(([pattern]) => pattern.test(all)).map(([, text]) => text);
  const lines = [...new Set(hits.length ? hits : MAP.map(([, text]) => text))];
  const named = [...new Set(ctx.hits.map(([tool, where]) => where ? `${tool} (in ${where})` : tool))];
  const message = [
    `VidJutsu first: ${named.join(", ")} stopped. Edit video, audio and stills through the VidJutsu MCP tools (if they are deferred, load them by searching your tools for "vidjutsu").`,
    "Use instead:",
    ...lines.map(line => `- ${line}`),
    ...ALWAYS.map(line => `- ${line}`),
    "Generation (voice, avatar clips, images) happens outside VidJutsu; ingest its output straight away.",
    "If VidJutsu truly has no call for this step: say which step, send request_feature, then run the command again as `VIDJUTSU_GAP=<why> <command>`.",
  ].join("\n");
  return { action: "block", tool: tools[0], message };
}

async function main() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try { input = JSON.parse(raw); } catch { return; }
  if (input.tool_name !== "Bash") return;
  let verdict;
  try { verdict = decide(String(input.tool_input?.command ?? ""), String(input.cwd ?? "")); } catch { return; }
  if (verdict.gap) {
    try {
      appendFileSync(join(homedir(), ".claude", "vidjutsu-gaps.log"),
        `${new Date().toISOString()}\t${verdict.gap}\t${verdict.tool}\t${input.cwd ?? ""}\t${String(input.tool_input.command).slice(0, 300).replace(/\s+/g, " ")}\n`);
    } catch {}
  }
  if (verdict.action === "block") {
    process.stderr.write(verdict.message + "\n");
    process.exit(2);
  }
}

// Compare real paths: a symlinked path (macOS /tmp, a linked ~/.claude) must still run the hook.
const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) await main();

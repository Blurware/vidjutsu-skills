#!/usr/bin/env node
// VidJutsu-first hook for Claude Code: a PreToolUse hook on Bash that stops ffmpeg, ffprobe, sox and
// whisper and names the VidJutsu call to use instead, so the agent edits through VidJutsu.
// Let a command through on purpose with a stated reason: VIDJUTSU_GAP=<why or issue> ffmpeg ...
// Each such run is logged to ~/.claude/vidjutsu-gaps.log. Install: install-hook.sh next to this file.
import { appendFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const TOOLS = new Set(["ffmpeg", "ffprobe", "sox", "whisper"]);
const WRAPPERS = new Set(["sudo", "time", "nohup", "exec", "env", "nice", "xargs", "command", "then", "do", "else"]);
const GAP = /(?:^|[\s;&|(])VIDJUTSU_GAP=([^\s;&|]+)/;
const MAP = [
  [/-ss\b|-frames:v|-vframes|thumbnail|select=|tile=/, "a still or a look at the cut: frame {project, times} (the renderer's own frames)"],
  [/loudnorm|ebur128|volume|astats|replaygain|\bnorm\b|\bgain\b/,
    "loudness: render with loudness and max_peak, level for the project target, check for LUFS and true peak, set_gain per clip"],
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

/** Drop heredoc bodies and quoted text, which hold words, not commands. */
export function unquote(command) {
  return command
    .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2[ \t]*(?=\n|$)/g, m => m.slice(0, m.indexOf("\n")))
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "_");
}

/** Split a shell line into simple commands and return their first words. */
export function commandWords(command) {
  return unquote(command)
    .split(/\n|;|&&|\|\||\||&|\$\(|`|\(|\)|\{|\}/)
    .map(part => {
      const words = part.trim().split(/\s+/).filter(Boolean);
      while (words.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]) || WRAPPERS.has(words[0]) || /^-/.test(words[0]))) words.shift();
      return words.length ? words[0].replace(/^["']|["']$/g, "").split("/").pop() : "";
    })
    .filter(Boolean);
}

/** {action: "allow" | "block", tool?, gap?, message?} for one Bash call. */
export function decide(command) {
  const tools = [...new Set(commandWords(command).filter(word => TOOLS.has(word)))];
  if (!tools.length) return { action: "allow" };
  const gap = GAP.exec(command);
  if (gap) return { action: "allow", tool: tools[0], gap: gap[1] };
  if (/^\s*\S*(ffmpeg|ffprobe|sox|whisper)\s+(-version|--version|-h|--help)\s*$/.test(command)) return { action: "allow", tool: tools[0] };
  const hits = MAP.filter(([pattern]) => pattern.test(command)).map(([, text]) => text);
  const lines = [...new Set(hits.length ? hits : MAP.map(([, text]) => text))];
  const message = [
    `VidJutsu first: ${tools.join(", ")} stopped. Edit video, audio and stills through the VidJutsu MCP tools (if they are deferred, load them by searching your tools for "vidjutsu").`,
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
  const verdict = decide(String(input.tool_input?.command ?? ""));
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

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();

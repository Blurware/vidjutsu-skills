#!/usr/bin/env bash
# Installs the VidJutsu-first hook for Claude Code on this machine: copies vidjutsu-first.mjs to
# ~/.claude/hooks and adds it as a PreToolUse hook on Bash in ~/.claude/settings.json.
# Safe to run again; it replaces its own entry and keeps every other hook.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir="$HOME/.claude/hooks"
mkdir -p "$dir"
cp "$here/vidjutsu-first.mjs" "$dir/vidjutsu-first.mjs"
node_bin="$(command -v node)"
node - "$HOME/.claude/settings.json" "\"$node_bin\" \"$dir/vidjutsu-first.mjs\"" <<'JS'
const fs = require("node:fs");
const [file, command] = process.argv.slice(2);
const settings = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
const pre = ((settings.hooks ??= {}).PreToolUse ??= []);
const others = pre.map(group => ({ ...group, hooks: (group.hooks ?? []).filter(h => !String(h.command ?? "").includes("vidjutsu-first.mjs")) }))
  .filter(group => group.hooks.length);
others.push({ matcher: "Bash", hooks: [{ type: "command", command, timeout: 10 }] });
settings.hooks.PreToolUse = others;
fs.writeFileSync(file, JSON.stringify(settings, null, 2) + "\n");
console.log(`vidjutsu-first hook installed in ${file}`);
JS

#!/usr/bin/env node
// Wait for a person's comments on one VidJutsu project without holding an agent turn.
//
//   node vidjutsu-wait.mjs <project> [cursor] [--minutes 100] [--guests]
//
// Long-polls GET https://api.vidjutsu.ai/projects/{project}/feedback (the REST twin of
// wait_for_feedback) and exits when something needs the agent. Run it as a background command:
// its exit is what wakes the agent.
//   exit 0  stdout {"status":"feedback","project","cursor","comments":[...]}   act on the comments
//   exit 2  stdout {"status":"rearm","project","cursor"}                      nothing yet: run it again with cursor
//   exit 3  stdout {"status":"error","project","http","message"}              sign-in or request problem: tell the person
// Auth: sends VIDJUTSU_API_KEY as a Bearer token when it is set. In a cloud sandbox whose proxy adds
// the key for api.vidjutsu.ai (a network secret), it can be left unset. Node's fetch only goes through
// HTTPS_PROXY with NODE_USE_ENV_PROXY=1 (Node 22.21 or later), so the script re-runs itself with it.
// VIDJUTSU_API_URL overrides https://api.vidjutsu.ai.
import { spawnSync } from "node:child_process";
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && process.env.NODE_USE_ENV_PROXY !== "1") {
  const r = spawnSync(process.execPath, ["--disable-warning=UNDICI-EHPA", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
  process.exit(r.status ?? 1);
}
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const guests = args.includes("--guests"); if (guests) args.splice(args.indexOf("--guests"), 1);
const minutes = Number(flag("--minutes") ?? 100);
const [project, startCursor] = args;
if (!project || !/^[A-Za-z0-9_-]{1,128}$/.test(project) || !(minutes > 0)) {
  console.error("usage: node vidjutsu-wait.mjs <project> [cursor] [--minutes 100] [--guests]");
  process.exit(64);
}
const base = (process.env.VIDJUTSU_API_URL || "https://api.vidjutsu.ai").replace(/\/+$/, "");
const key = process.env.VIDJUTSU_API_KEY || null;
const deadline = Date.now() + minutes * 60_000;
const out = (o, code) => { process.stdout.write(JSON.stringify({ project, ...o }) + "\n"); process.exit(code); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let cursor = startCursor || null;
let backoff = 5_000;
while (Date.now() < deadline) {
  const url = new URL(`${base}/projects/${project}/feedback`);
  url.searchParams.set("wait_seconds", String(Math.max(1, Math.min(50, Math.floor((deadline - Date.now()) / 1000)))));
  if (cursor) url.searchParams.set("cursor", cursor);
  if (guests) url.searchParams.set("include_guests", "true");
  let res, body;
  try {
    res = await fetch(url, { headers: { accept: "application/json", "vidjutsu-client": "vidjutsu-wait", ...(key ? { authorization: `Bearer ${key}` } : {}) },
      signal: AbortSignal.timeout(80_000) });
    body = await res.json().catch(() => null);
  } catch (e) {
    console.error(`network: ${e.message}; retrying in ${backoff / 1000}s`);
    await sleep(backoff); backoff = Math.min(backoff * 2, 60_000); continue;
  }
  if ([400, 401, 402, 403, 404].includes(res.status)) {
    out({ status: "error", http: res.status, message: body?.error?.message ?? body?.message ?? res.statusText }, 3);
  }
  if (!res.ok || !body) {
    console.error(`http ${res.status}; retrying in ${backoff / 1000}s`);
    await sleep(backoff); backoff = Math.min(backoff * 2, 60_000); continue;
  }
  backoff = 5_000;
  if (body.cursor) cursor = body.cursor;
  if (body.status === "feedback") out({ status: "feedback", cursor, comments: body.comments ?? [] }, 0);
  // "waiting" and "timed_out" both mean nothing yet: keep holding until our own deadline.
}
out({ status: "rearm", cursor }, 2);

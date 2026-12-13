#!/usr/bin/env node
/**
 * Reads Erasmus+ calls from Kosovo universities' own websites (the sources in
 * shared/erasmus.mjs) and the EU's Erasmus Mundus catalogue, and stores them in
 * D1. New calls arrive as drafts for the moderator; nothing is published here.
 *
 *   node scripts/sync-erasmus.mjs --dry-run         print what it finds, write nothing
 *   node scripts/sync-erasmus.mjs                   store calls (needs Cloudflare credentials)
 *   node scripts/sync-erasmus.mjs --mundus          also refresh the Mundus catalogue
 *   node scripts/sync-erasmus.mjs --only=umib,rit   read only these sources
 *
 * Writing goes through `wrangler d1 execute --remote`, which reads
 * CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. The GitHub Action
 * .github/workflows/sync-erasmus.yml runs it every morning, with --mundus on Mondays.
 *
 * The sync names itself in its User-Agent and waits between requests. A site
 * that refuses it is recorded as failing and shown to the moderator; it is
 * never retried in another guise.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ERASMUS_SOURCES,
  MUNDUS_CATALOGUE_URL,
  SYNC_USER_AGENT,
  collectSource,
  parseMundusPage,
  syncStatements,
} from "../shared/erasmus.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKER_DIR = path.join(ROOT, "cloudflare-worker");
const DATABASE = "e-studenti-auth";
const PAUSE_MS = 1500;
const TIMEOUT_MS = 20_000;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const withMundus = args.includes("--mundus");
const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",").filter(Boolean);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lastRequest = 0;

/** One page's body; any status but 200-299 is a failure. Requests are spaced out. */
async function fetchText(url) {
  const wait = lastRequest + PAUSE_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
  const res = await fetch(url, {
    // */*, not a preference for HTML: some WordPress sites answer a feed's address
    // with their home page when the request says it would rather have HTML.
    headers: { "User-Agent": SYNC_USER_AGENT, Accept: "*/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} nga ${new URL(url).hostname}`);
  return res.text();
}

function wrangler(extra) {
  return execFileSync("npx", ["wrangler", "d1", "execute", DATABASE, "--remote", ...extra], {
    cwd: WORKER_DIR,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** Calls already stored, in any status: their pages are not opened again. */
function knownCalls() {
  const out = wrangler(["--json", "--command", "SELECT fingerprint, url FROM erasmus_calls"]);
  const rows = JSON.parse(out).flatMap((r) => r.results || []);
  return new Set(rows.flatMap((r) => [r.fingerprint, r.url]));
}

async function readMundus() {
  const programmes = new Map();
  const first = parseMundusPage(await fetchText(MUNDUS_CATALOGUE_URL));
  for (const p of first.programmes) programmes.set(p.projectId, p);
  for (let page = 1; page <= Math.min(first.lastPage, 40); page += 1) {
    for (const p of parseMundusPage(await fetchText(`${MUNDUS_CATALOGUE_URL}?page=${page}`)).programmes) {
      programmes.set(p.projectId, p);
    }
  }
  return [...programmes.values()];
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const runAt = new Date().toISOString().slice(0, 19).replace("T", " ");
  const known = dryRun ? new Set() : knownCalls();
  const sources = ERASMUS_SOURCES.filter((s) => !only || only.includes(s.id));

  const results = [];
  for (const source of sources) {
    try {
      const { read, calls } = await collectSource(source, fetchText, { today, known });
      const fresh = calls.filter((c) => !known.has(c.fingerprint));
      results.push({ source: source.id, read, calls: fresh });
      console.log(`${source.id}: ${read} items read, ${calls.length} open calls, ${fresh.length} new`);
    } catch (error) {
      results.push({ source: source.id, error: error.message || String(error) });
      console.log(`${source.id}: FAILED (${error.message || error})`);
    }
  }

  let mundus = null;
  if (withMundus) {
    try {
      mundus = { programmes: await readMundus() };
      console.log(`mundus: ${mundus.programmes.length} programmes`);
    } catch (error) {
      mundus = { error: error.message || String(error) };
      console.log(`mundus: FAILED (${mundus.error})`);
    }
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = ["| Burimi | Njoftime | Thirrje të reja | Gabim |", "|---|---|---|---|"];
    for (const r of results) lines.push(`| ${r.source} | ${r.read ?? "–"} | ${r.calls?.length ?? "–"} | ${r.error || ""} |`);
    if (mundus) lines.push(`| mundus | ${mundus.programmes?.length ?? "–"} | – | ${mundus.error || ""} |`);
    writeFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`, { flag: "a" });
  }

  if (dryRun) {
    console.log(JSON.stringify({ results, mundus: mundus && { count: mundus.programmes?.length, error: mundus.error } }, null, 2));
    return;
  }

  const dir = mkdtempSync(path.join(tmpdir(), "erasmus-sync-"));
  try {
    const file = path.join(dir, "sync.sql");
    writeFileSync(file, `${syncStatements({ runAt, results, mundus }).join("\n")}\n`);
    wrangler(["--file", file]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // One site failing is shown to the moderator; every site failing means the sync itself is broken.
  if (results.length && results.every((r) => r.error)) {
    console.error("Every source failed.");
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

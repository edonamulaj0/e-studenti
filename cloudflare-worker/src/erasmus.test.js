import { describe, expect, it } from "vitest";
import worker from "./index.js";
import { MODERATOR_EMAIL } from "./moderators.js";
import { createTestD1 } from "./test-d1.js";
import { syncStatements } from "../../shared/erasmus.mjs";

const JWT_SECRET = "test-secret-test-secret-test-secret";
const enc = new TextEncoder();
const b64 = (bytes) =>
  Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function token(sub) {
  const now = Math.floor(Date.now() / 1000);
  const data = `${b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })))}.${b64(
    enc.encode(JSON.stringify({ sub, iat: now, exp: now + 3600, iss: "https://e-studenti.com", aud: "https://e-studenti.com", tv: 0 }))
  )}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(JWT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${data}.${b64(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))))}`;
}

const MOD = 3;
const STUDENT = 1;

function setup() {
  const db = createTestD1();
  db.raw.exec(`INSERT INTO users (id, name, email, email_verified) VALUES (${MOD}, 'M', '${MODERATOR_EMAIL}', 1), (${STUDENT}, 'A', 'a@gmail.com', 1);`);
  return { db, env: { DB: db, ENVIRONMENT: "development", JWT_SECRET } };
}

const call = (overrides = {}) => ({
  source: "umib",
  university: "universiteti-isa-boletini-mitrovice",
  title: "Mobilitet studentor Erasmus+ në Eskişehir Technical University, Turqi",
  url: "https://umib.net/mobilitet-eskisehir/",
  fingerprint: "https://umib.net/mobilitet-eskisehir/",
  host: "Eskişehir Technical University",
  country: "Turqi",
  publishedOn: "2026-10-16",
  deadline: "2026-11-13",
  note: null,
  ...overrides,
});

const runSync = (db, run) => db.raw.exec(syncStatements(run).join("\n"));
const rows = (db, sql) => db.raw.prepare(sql).all();

async function api(env, action, { user, method = "GET", body } = {}) {
  const headers = { Origin: "http://localhost:3000", "Content-Type": "application/json" };
  if (user) headers.Cookie = `srh_token=${await token(user)}`;
  return worker.fetch(
    new Request(`https://api.e-studenti.com/?action=${action}`, { method, headers, body: body ? JSON.stringify(body) : undefined }),
    env
  );
}
const save = (env, body, user = MOD) => api(env, "save-erasmus-call", { user, method: "POST", body });

describe("storing a sync run", () => {
  it("adds found calls as drafts, once, and records each source", () => {
    const { db } = setup();
    const run = { runAt: "2026-11-10 05:00:00", results: [{ source: "umib", read: 10, calls: [call()] }] };
    runSync(db, run);
    runSync(db, { ...run, runAt: "2026-11-11 05:00:00" });
    expect(rows(db, "SELECT status, host, deadline FROM erasmus_calls")).toEqual([
      { status: "draft", host: "Eskişehir Technical University", deadline: "2026-11-13" },
    ]);
    expect(rows(db, "SELECT source, last_ok_at, found, last_error FROM erasmus_sync")).toEqual([
      { source: "umib", last_ok_at: "2026-11-11 05:00:00", found: 10, last_error: null },
    ]);
  });

  it("never brings back a call the moderator dismissed or changes one they published", () => {
    const { db } = setup();
    runSync(db, { runAt: "2026-11-10 05:00:00", results: [{ source: "umib", read: 1, calls: [call()] }] });
    db.raw.exec("UPDATE erasmus_calls SET status = 'dismissed'");
    runSync(db, { runAt: "2026-11-11 05:00:00", results: [{ source: "umib", read: 1, calls: [call({ title: "Changed" })] }] });
    expect(rows(db, "SELECT status, title FROM erasmus_calls")).toEqual([{ status: "dismissed", title: call().title }]);
  });

  it("stores text from other sites literally, quotes and all", () => {
    const { db } = setup();
    const title = "Call at King's College'); DROP TABLE erasmus_calls; --";
    runSync(db, { runAt: "2026-11-10 05:00:00", results: [{ source: "umib", read: 1, calls: [call({ title })] }] });
    expect(rows(db, "SELECT title FROM erasmus_calls")).toEqual([{ title }]);
  });

  it("keeps a failing source's last success and says why it failed", () => {
    const { db } = setup();
    runSync(db, { runAt: "2026-11-10 05:00:00", results: [{ source: "aab", read: 46, calls: [] }] });
    runSync(db, { runAt: "2026-11-11 05:00:00", results: [{ source: "aab", error: "HTTP 403 nga aab-edu.net" }] });
    runSync(db, { runAt: "2026-11-11 05:00:00", results: [{ source: "rit", read: 0, calls: [] }] });
    expect(rows(db, "SELECT source, last_run_at, last_ok_at, found, last_error FROM erasmus_sync ORDER BY source")).toEqual([
      { source: "aab", last_run_at: "2026-11-11 05:00:00", last_ok_at: "2026-11-10 05:00:00", found: 46, last_error: "HTTP 403 nga aab-edu.net" },
      { source: "rit", last_run_at: "2026-11-11 05:00:00", last_ok_at: null, found: 0, last_error: expect.stringContaining("ndryshuar") },
    ]);
  });

  it("replaces the Mundus catalogue only when it was read in full", () => {
    const { db } = setup();
    const programme = (i) => ({ projectId: String(1000 + i), name: `Master ${i}`, acronym: `M${i}`, siteUrl: `https://m${i}.eu/` });
    const full = Array.from({ length: 150 }, (_, i) => programme(i));
    runSync(db, { runAt: "2026-11-02 05:00:00", results: [], mundus: { programmes: full } });
    expect(rows(db, "SELECT COUNT(*) AS n FROM erasmus_programmes")[0].n).toBe(150);

    // A broken read (a handful of programmes, or an error) leaves the list alone.
    runSync(db, { runAt: "2026-11-09 05:00:00", results: [], mundus: { programmes: full.slice(0, 5) } });
    runSync(db, { runAt: "2026-11-09 05:00:00", results: [], mundus: { error: "HTTP 403" } });
    expect(rows(db, "SELECT COUNT(*) AS n FROM erasmus_programmes")[0].n).toBe(150);
    expect(rows(db, "SELECT last_ok_at, last_error FROM erasmus_sync WHERE source = 'mundus'")).toEqual([
      { last_ok_at: "2026-11-02 05:00:00", last_error: "HTTP 403" },
    ]);

    // A full read drops programmes the catalogue no longer lists.
    runSync(db, { runAt: "2026-11-16 05:00:00", results: [], mundus: { programmes: full.slice(1) } });
    expect(rows(db, "SELECT COUNT(*) AS n FROM erasmus_programmes")[0].n).toBe(149);
    expect(rows(db, "SELECT project_id FROM erasmus_programmes WHERE project_id = '1000'")).toEqual([]);
  });
});

describe("the public Erasmus list", () => {
  it("shows published calls from the past two years, expired ones included, with the Mundus catalogue", async () => {
    const { db, env } = setup();
    db.raw.exec(`
      INSERT INTO erasmus_calls (fingerprint, source, university, title, url, status, published_on, deadline) VALUES
        ('a', 'umib', 'universiteti-isa-boletini-mitrovice', 'Open call', 'https://umib.net/a', 'published', date('now', '-10 days'), date('now', '+20 days')),
        ('b', 'umib', 'universiteti-isa-boletini-mitrovice', 'Draft call', 'https://umib.net/b', 'draft', date('now', '-5 days'), NULL),
        ('c', 'umib', 'universiteti-isa-boletini-mitrovice', 'Dismissed', 'https://umib.net/c', 'dismissed', date('now', '-5 days'), NULL),
        ('d', 'umib', 'universiteti-isa-boletini-mitrovice', 'Long closed', 'https://umib.net/d', 'published', date('now', '-200 days'), date('now', '-100 days')),
        ('e', 'manual', 'universiteti-i-prishtines-hasan-prishtina', 'Recently closed', 'https://uni-pr.edu/e', 'published', date('now', '-40 days'), date('now', '-3 days')),
        ('f', 'umib', 'universiteti-isa-boletini-mitrovice', 'Three years old', 'https://umib.net/f', 'published', date('now', '-1100 days'), date('now', '-1000 days'));
      INSERT INTO erasmus_programmes (project_id, name, acronym, site_url, seen_at) VALUES ('101', 'Master of Water', 'WATER', 'https://water.eu/', '2026-11-02 05:00:00');
      INSERT INTO erasmus_sync (source, last_ok_at) VALUES ('umib', '2026-11-10 05:00:00'), ('mundus', '2026-11-02 05:00:00');
    `);
    const res = await api(env, "erasmus");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
    const data = await res.json();
    expect(data.calls.map((c) => c.title)).toEqual(["Open call", "Recently closed", "Long closed"]);
    expect(Object.keys(data.calls[0])).not.toContain("status");
    expect(Object.keys(data.calls[0])).not.toContain("moderator_id");
    expect(data.programmes).toEqual([{ project_id: "101", name: "Master of Water", acronym: "WATER", site_url: "https://water.eu/" }]);
    expect(data.calls_checked_at).toBe("2026-11-10 05:00:00");
    expect(data.programmes_checked_at).toBe("2026-11-02 05:00:00");
  });
});

describe("moderating calls", () => {
  const manual = {
    university: "universiteti-i-prishtines-hasan-prishtina",
    title: "Hapet thirrja për bursa Erasmus+ në Sapienza University of Rome",
    url: "https://uni-pr.edu/page.aspx?id=1,39,3779&utm_source=facebook",
    host: "Sapienza University of Rome",
    country: "Itali",
    deadline: "2027-03-10",
  };

  it("is for the moderator only", async () => {
    const { env } = setup();
    expect((await api(env, "moderator-erasmus", { user: STUDENT })).status).toBe(401);
    expect((await save(env, manual, STUDENT)).status).toBe(401);
    expect((await api(env, "moderator-erasmus")).status).toBe(401);
  });

  it("changes nothing on GET", async () => {
    const { env } = setup();
    expect((await api(env, "save-erasmus-call", { user: MOD })).status).toBe(405);
  });

  it("adds a call from a site the sync cannot read, published at once", async () => {
    const { db, env } = setup();
    const res = await save(env, manual);
    expect(res.status).toBe(200);
    expect(rows(db, "SELECT source, status, url, deadline, moderator_id FROM erasmus_calls")).toEqual([
      { source: "manual", status: "published", url: "https://uni-pr.edu/page.aspx?id=1,39,3779", deadline: "2027-03-10", moderator_id: MOD },
    ]);
    const again = await save(env, { ...manual, url: "https://uni-pr.edu/page.aspx?id=1,39,3779" });
    expect(again.status).toBe(409);
  });

  it("refuses calls it cannot show safely", async () => {
    const { env } = setup();
    for (const [body, error] of [
      [{ ...manual, university: "nowhere" }, "universitetin"],
      [{ ...manual, title: "Hi" }, "Titulli"],
      [{ ...manual, url: "javascript:alert(1)" }, ""],
      [{ ...manual, url: "http://127.0.0.1/admin" }, ""],
      [{ ...manual, deadline: "2027-02-30" }, "Afati"],
      [{ ...manual, status: "live" }, "Statusi"],
    ]) {
      const res = await save(env, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect((await res.json()).error).toContain(error);
    }
  });

  it("lists drafts with each source's status, and publishes a draft with corrections", async () => {
    const { db, env } = setup();
    runSync(db, { runAt: "2026-11-10 05:00:00", results: [{ source: "umib", read: 10, calls: [call({ host: null })] }] });
    const list = await (await api(env, "moderator-erasmus", { user: MOD })).json();
    expect(list.drafts).toHaveLength(1);
    expect(list.sync).toEqual([expect.objectContaining({ source: "umib", found: 10, last_error: null })]);

    const draft = list.drafts[0];
    const res = await save(env, { ...draft, host: "Eskişehir Technical University", status: "published" });
    expect(res.status).toBe(200);
    expect(rows(db, "SELECT status, host, source FROM erasmus_calls")).toEqual([
      { status: "published", host: "Eskişehir Technical University", source: "umib" },
    ]);
    const after = await (await api(env, "moderator-erasmus", { user: MOD })).json();
    expect(after.drafts).toEqual([]);
    expect(after.published).toHaveLength(1);
  });

  it("dismisses or unpublishes a call as it is", async () => {
    const { db, env } = setup();
    runSync(db, { runAt: "2026-11-10 05:00:00", results: [{ source: "umib", read: 1, calls: [call()] }] });
    const id = rows(db, "SELECT id FROM erasmus_calls")[0].id;
    expect((await save(env, { id, status: "dismissed" })).status).toBe(200);
    expect(rows(db, "SELECT status, title FROM erasmus_calls")).toEqual([{ status: "dismissed", title: call().title }]);
    expect((await save(env, { id: 999, status: "published" })).status).toBe(404);
  });
});

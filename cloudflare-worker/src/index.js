import {
  buildPublicSearchClause,
  foldSearchText,
  materialMatchesPublic,
  materialToPublicLegacyEntry,
  sanitizeMaterialForPublic,
} from "./material-privacy.js";
import { assignMaterialSlugs, findMaterialBySlug } from "./material-slug.js";
import {
  hashVisitorIdentity,
  trackMaterialEvent,
  trackMaterialEventById,
  visitorClientIp,
} from "./material-stats.js";
import { MODERATOR_EMAIL, syncModeratorFromEmail, userIsModerator } from "./moderators.js";
import {
  RESOURCE_CATEGORIES,
  buildResourceSearchClause,
  checkSafeBrowsing,
  parseSafetyFlags,
  resolveResourceUrl,
  sanitizeResourceLinkForPublic,
} from "./resource-links.js";
import { loadSiteStats, refreshSiteStats } from "./site-stats.js";
import { ERASMUS_STATUSES, validateErasmusCall } from "./erasmus.js";
import {
  bytesToBase64Url,
  challengeOf,
  randomChallenge,
  verifyAssertion,
  verifyRegistration,
} from "./webauthn.js";
import {
  ALWAYS_ALLOWED_DOMAINS as ALWAYS_ALLOWED_EMAIL_DOMAINS,
  isDisposableEmail,
} from "../../shared/email-domains.mjs";
import { MATERIAL_TYPES, STUDY_LEVEL_VALUES } from "../../shared/material-options.mjs";
import { DEFAULT_UNIVERSITY, isValidPlacement } from "../../shared/placement.mjs";
import {
  MAX_SUBJECT_LENGTH,
  groupSubjects,
  isRealSubject,
  normalizeSubjectName,
  subjectKey,
  subjectSlug,
  typeRank,
} from "../../shared/subjects.mjs";
import {
  ALLOWED_EXTENSIONS,
  MAX_DECOMPRESSED_SIZE,
  MAX_FILE_SIZE,
  MAX_ZIP_FILES,
} from "../../shared/upload-limits.mjs";

const MEDIA_BASE = "https://media.e-studenti.com";
const DEFAULT_RESEND_FROM = "E-Studenti <onboarding@resend.dev>";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://e-studenti.com",
  "https://www.e-studenti.com",
  "https://e-studenti.pages.dev",
];
const DEFAULT_JWT_ISSUER = "https://e-studenti.com";
const DEFAULT_JWT_AUDIENCE = "https://e-studenti.com";
/** Whole multipart body: the file plus form fields and multipart boundaries. */
const MAX_UPLOAD_BODY_SIZE = MAX_FILE_SIZE + 1024 * 1024;
/**
 * A file inside a ZIP is held to the same limit as one uploaded on its own: a
 * 40MB archive of scanned lectures is an ordinary upload, and the old 10MB
 * per-entry cap rejected it with a message that named neither the file nor the
 * limit it broke. Zip bombs stay bounded by MAX_DECOMPRESSED_SIZE, which caps
 * the archive as a whole.
 */
const MAX_INDIVIDUAL_ZIP_FILE = MAX_FILE_SIZE;
/**
 * Uploads wait for a moderator until the user has this many approved materials.
 * Moderators are never held. A user with MAX_PENDING_PER_USER items already
 * waiting cannot add more, which keeps the queue from being flooded.
 */
const TRUSTED_APPROVED_UPLOADS = 3;
const MAX_PENDING_PER_USER = 10;
const CODE_TTL_SECONDS = 15 * 60;   // must stay in sync with upsertVerificationCode
const CODE_COOLDOWN_SECONDS = 60;   // minimum gap between successive sends to the same email
/** Access token lifetime. Logout bumps token_version, which revokes every outstanding token. */
const JWT_TTL_SECONDS = 7 * 24 * 60 * 60;

const RATE_LIMITS = {
  register: { requests: 5, window: 3600 },
  login: { requests: 10, window: 900 },
  verify: { requests: 5, window: 900 },
  // Per email *and* address, so a stranger cannot lock someone else out of
  // verifying; the per-email ceiling still stops a distributed guessing run.
  verify_fail: { requests: 5, window: 900 },
  verify_fail_email: { requests: 50, window: 900 },
  // Bounds a distributed guessing run to 500 tries a day per inbox (against
  // 90M possible 8-digit codes). Set above what one address can reach under
  // verify_fail (5 per 15 min = 480/day), so a single client cannot use it to
  // lock someone out for a day.
  verify_fail_email_day: { requests: 500, window: 86400 },
  contact: { requests: 3, window: 3600 },
  // Keyed to the account rather than the IP (see handleUpload), so the ceiling
  // is what one person may upload in an hour and a bulk upload fits under it.
  upload: {
    requests: 300,
    window: 3600,
    message: "Keni arritur kufirin e ngarkimeve për këtë orë. Provoni përsëri më vonë.",
  },
  report: { requests: 10, window: 3600 },
  export_account: { requests: 5, window: 3600 },
  check_duplicates: { requests: 120, window: 3600 },
  delete_account: { requests: 3, window: 3600 },
  resource_link: { requests: 5, window: 3600 },
  create_request: {
    requests: 5,
    window: 86400,
    message: "Keni bërë 5 kërkesa sot. Provoni përsëri nesër.",
  },
  vote_request: { requests: 60, window: 3600 },
  follow_subject: { requests: 60, window: 3600 },
  unsubscribe_digest: { requests: 20, window: 3600 },
  passkey_login: { requests: 30, window: 900 },
  search_miss: { requests: 20, window: 3600 },
  rate_material: { requests: 60, window: 3600 },
  track_view: { requests: 120, window: 3600 },
  track_download: { requests: 120, window: 3600 },
  // Only counted on a cache miss (see handleProxy), so this bounds *cold*
  // previews from one address. Deliberately generous: the proxy is anonymous,
  // so the key is the IP, and a whole faculty can share one behind campus NAT.
  proxy: { requests: 600, window: 3600 },
};
const DANGEROUS_EXTENSIONS = [
  "exe",
  "bat",
  "cmd",
  "com",
  "scr",
  "sh",
  "ps1",
  "msi",
  "dll",
  "vbs",
  "js",
  "jse",
  "jar",
  "py",
  "rb",
  "php",
  "asp",
  "aspx",
  "html",
  "htm",
  "svg",
  "xhtml",
  "hta",
  "wsf",
  "cpl",
];
const CONTENT_TYPE_BY_EXT = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
};
const ORPHAN_CACHE_TTL_MS = 10 * 60_000;
const D1_CATALOG_CACHE_TTL_MS = 60_000;
let orphanCache = { at: 0, materials: null };
let slugIndexCache = { at: 0, index: null };
let subjectGroupsCache = { at: 0, groups: null };

function invalidateCatalogCaches() {
  orphanCache = { at: 0, materials: null };
  slugIndexCache = { at: 0, index: null };
  subjectGroupsCache = { at: 0, groups: null };
}
/**
 * Called after anything that changes what the public site shows. Clears the
 * in-memory caches and records that the static pages are out of date, so the
 * hourly job can request a rebuild (see triggerRebuildIfDue).
 */
async function catalogChanged(env, { publicChange = true } = {}) {
  invalidateCatalogCaches();
  if (!publicChange || !env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO rebuild_state (id, dirty_since) VALUES (1, datetime('now'))
       ON CONFLICT(id) DO UPDATE SET dirty_since = COALESCE(rebuild_state.dirty_since, datetime('now'))`
    ).run();
  } catch (error) {
    // Never let bookkeeping fail the request that changed the catalogue.
    console.error("could not record catalogue change", error);
  }
}

/** Fewest hours between rebuilds; keeps well inside Pages' monthly build quota. */
const MIN_REBUILD_INTERVAL_HOURS = 2;
const DEPLOY_HOOK_PREFIX = "https://api.cloudflare.com/";

/**
 * Asks Cloudflare Pages for a new build when the catalogue has changed and the
 * last request was long enough ago. Does nothing unless PAGES_DEPLOY_HOOK is
 * set. On failure the "changed" mark is restored, so the next run retries.
 */
export async function triggerRebuildIfDue(env, now = new Date()) {
  const hook = env.PAGES_DEPLOY_HOOK;
  if (!hook || !env.DB) return { triggered: false, reason: "not_configured" };
  if (!String(hook).startsWith(DEPLOY_HOOK_PREFIX)) {
    console.error("PAGES_DEPLOY_HOOK must be a Cloudflare deploy hook URL");
    return { triggered: false, reason: "invalid_hook" };
  }

  let state;
  try {
    state = await env.DB.prepare(
      "SELECT dirty_since, last_triggered_at FROM rebuild_state WHERE id = 1"
    ).first();
  } catch (error) {
    console.error("rebuild state unavailable", error);
    return { triggered: false, reason: "no_state" };
  }
  if (!state?.dirty_since) return { triggered: false, reason: "clean" };

  if (state.last_triggered_at) {
    const last = Date.parse(`${String(state.last_triggered_at).replace(" ", "T")}Z`);
    if (Number.isFinite(last) && now.getTime() - last < MIN_REBUILD_INTERVAL_HOURS * 3600_000) {
      return { triggered: false, reason: "too_soon" };
    }
  }

  const stamp = now.toISOString().slice(0, 19).replace("T", " ");
  // Clear the mark first: a change that lands while the build starts re-marks it.
  await env.DB.prepare(
    "UPDATE rebuild_state SET dirty_since = NULL, last_triggered_at = ? WHERE id = 1"
  )
    .bind(stamp)
    .run();

  let ok = false;
  try {
    const res = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(10_000) });
    ok = res.ok;
    if (!ok) console.error("deploy hook responded", res.status);
  } catch (error) {
    console.error("deploy hook failed", error);
  }

  if (!ok) {
    await env.DB.prepare(
      `UPDATE rebuild_state
       SET dirty_since = COALESCE(dirty_since, ?), last_triggered_at = ?
       WHERE id = 1`
    )
      .bind(state.dirty_since, state.last_triggered_at ?? null)
      .run();
    return { triggered: false, reason: "hook_failed" };
  }
  return { triggered: true };
}

const MAGIC_BYTES = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  zip: [0x50, 0x4b, 0x03, 0x04],
  ole2: [0xd0, 0xcf, 0x11, 0xe0],
};

async function hasMxRecord(domain) {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      {
        headers: { Accept: "application/dns-json" },
        cf: { cacheTtl: 300, cacheEverything: true },
      }
    );
    if (!res.ok) return true; // fail open on HTTP errors
    const data = await res.json();
    if (data.Status === 3) return false; // NXDOMAIN — domain does not exist
    return Array.isArray(data.Answer) && data.Answer.some((r) => r.type === 15);
  } catch {
    return true; // fail open on network errors
  }
}

function getAllowedOrigins(env) {
  const configured = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const devOrigins =
    env.ENVIRONMENT === "production"
      ? []
      : ["http://localhost:3000", "http://127.0.0.1:3000"];
  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured, ...devOrigins])];
}

function isAllowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) {
    const method = request.method.toUpperCase();
    const isSafe = method === "GET" || method === "HEAD" || method === "OPTIONS";
    if (!isSafe) {
      const cookie = request.headers.get("Cookie") || "";
      // Credentialed cross-site POSTs without Origin are rejected (CSRF hardening).
      if (/(?:^|;\s*)srh_token=/.test(cookie)) return false;
    }
    return true;
  }
  return getAllowedOrigins(env).includes(origin);
}

function corsHeaders(request, env) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  const origin = request.headers.get("Origin");
  if (origin && isAllowedOrigin(request, env)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function withCors(response, request, env) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(request, env))) {
    headers.set(key, value);
  }
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function databaseUnavailableResponse() {
  return jsonResponse(
    {
      error:
        "Llogaritë nuk janë aktive për momentin. Materialet publike mund të shfletohen pa hyrje.",
    },
    503
  );
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * 8 digits (90M values) rather than 6 (900k): with the per-inbox failure caps
 * the chance of guessing a code stays negligible over a year of sustained
 * attempts, where 6 digits gave a botnet real odds against one account.
 * Rejection sampling avoids modulo bias.
 */
function verificationCode() {
  const array = new Uint32Array(1);
  const limit = 4_230_000_000; // largest multiple of 90M below 2^32
  do {
    crypto.getRandomValues(array);
  } while (array[0] >= limit);
  return String(10_000_000 + (array[0] % 90_000_000));
}

function extFromFilename(name) {
  return String(name || "").split(".").pop()?.toLowerCase() || "";
}

function sanitizeFilename(name) {
  const cleaned = String(name || "material")
    .replace(/[/\\]/g, "-")
    .replace(/[^a-zA-Z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
  return cleaned || "material";
}

/** Public R2 key for a new upload. Deliberately free of any user identifier. */
function newMaterialKey(filename) {
  return `materials/${crypto.randomUUID()}/${sanitizeFilename(filename)}`;
}

/** Keys written before opaque keys: materials/<numeric user id>/<file>. */
const LEGACY_USER_KEY = /^materials\/\d+\//;

function keyToPublicUrl(key) {
  return `${MEDIA_BASE}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function extFromKey(key) {
  return String(key || "").split(".").pop()?.toLowerCase() || "";
}

function titleFromKey(key) {
  const filename = String(key || "Material")
    .split("/")
    .pop()
    ?.replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return filename || "Material";
}

function normalizeUploaderName(name) {
  const value = String(name || "").trim();
  return value;
}

async function listAllR2Objects(bucket) {
  const objects = [];
  let cursor;
  do {
    const page = await bucket.list({ cursor });
    objects.push(...(page.objects || []));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return objects;
}

function extractMetadataRecords(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of ["materials", "entries", "files", "items", "objects", "data"]) {
    if (Array.isArray(value[key])) return value[key];
  }
  return [value];
}

function normalizeR2Material(record, fallbackKey, index = 0) {
  const fileKey =
    record.file_key ||
    record.fileKey ||
    record.key ||
    record.objectKey ||
    record.path ||
    fallbackKey;
  const r2Url =
    record.r2_url ||
    record.r2Url ||
    record.publicUrl ||
    record.downloadUrl ||
    record.url ||
    (fileKey ? keyToPublicUrl(fileKey) : "");
  const uploaderName = normalizeUploaderName(
    record.uploader_name ||
    record.uploaderName ||
    record.submittedBy?.name ||
    record.contributor ||
    record.author ||
    ""
  );
  const material = {
    id: record.id || fileKey || `r2-${index}`,
    title: record.title || record.name || titleFromKey(fileKey),
    faculty: String(record.faculty || record.facultyCode || "//").toUpperCase(),
    department: record.department || record.program || "//",
    subject: record.subject || record.course || "//",
    teacher: record.teacher || record.professor || "//",
    type: record.type || record.category || "Të tjera",
    file_key: fileKey || "",
    file_type: record.file_type || record.fileType || extFromKey(fileKey),
    file_size: record.file_size || record.fileSize || record.size || null,
    r2_url: r2Url,
    uploader_name: uploaderName,
    created_at: record.created_at || record.createdAt || record.uploadedAt || "",
    updated_at: record.updated_at || record.updatedAt || "",
  };
  return material;
}

async function loadR2Materials(env) {
  if (!env.METADATA_BUCKET) return [];
  const objects = await listAllR2Objects(env.METADATA_BUCKET);
  const materials = [];
  for (const object of objects) {
    if (!object.key || object.key.endsWith("/")) continue;
    if (object.size && object.size > 10 * 1024 * 1024) continue;
    const body = await env.METADATA_BUCKET.get(object.key);
    if (!body) continue;
    try {
      const parsed = await body.json();
      extractMetadataRecords(parsed).forEach((record, index) => {
        if (record && typeof record === "object") {
          materials.push(normalizeR2Material(record, object.key, materials.length + index));
        }
      });
    } catch {
      // Ignore non-JSON or malformed metadata objects so one bad file does not break rendering.
    }
  }
  return materials;
}

function materialMatches(material, filters) {
  return materialMatchesPublic(material, filters);
}

function materialSort(a, b) {
  if (a.created_at || b.created_at) {
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  }
  return String(a.title).localeCompare(String(b.title), "sq");
}

function materialSortBy(sort) {
  if (sort === "views") {
    return (a, b) =>
      Number(b.view_count || 0) - Number(a.view_count || 0) ||
      String(b.created_at || "").localeCompare(String(a.created_at || ""));
  }
  if (sort === "downloads") {
    return (a, b) =>
      Number(b.download_count || 0) - Number(a.download_count || 0) ||
      String(b.created_at || "").localeCompare(String(a.created_at || ""));
  }
  if (sort === "helpful") {
    const score = (m) => Number(m.helpful_count || 0) - Number(m.unhelpful_count || 0);
    return (a, b) =>
      score(b) - score(a) ||
      Number(b.helpful_count || 0) - Number(a.helpful_count || 0) ||
      String(b.created_at || "").localeCompare(String(a.created_at || ""));
  }
  return materialSort;
}

function publicUrlToKey(url) {
  try {
    return decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
  } catch {
    return "";
  }
}

function materialDedupeKey(material) {
  const key =
    material.file_key ||
    material.fileKey ||
    publicUrlToKey(material.r2_url || material.r2Url);
  if (!key) return "";
  return String(key).trim().toLowerCase();
}

function mergePublicMaterials(dbMaterials, r2Materials) {
  const seenFiles = new Set();
  const usedIds = new Set();
  const merged = [];

  for (const [source, materials] of [
    ["db", dbMaterials],
    ["r2", r2Materials],
  ]) {
    for (const material of materials) {
      const dedupeKey = materialDedupeKey(material);
      if (dedupeKey) {
        if (seenFiles.has(dedupeKey)) continue;
        seenFiles.add(dedupeKey);
      }

      const id = material.id || material.file_key || material.r2_url || `${source}-${merged.length}`;
      const idKey = String(id);
      const publicMaterial = usedIds.has(idKey)
        ? { ...material, id: `${source}:${idKey}` }
        : material;
      usedIds.add(String(publicMaterial.id));
      merged.push(publicMaterial);
    }
  }

  return merged;
}

function paginatedMaterialsResponse(allMaterials, { faculty, type, q, studyLevel, page, limit, sort }) {
  const offset = (page - 1) * limit;
  const baseFiltered = allMaterials.filter((material) =>
    materialMatches(material, { faculty, q, studyLevel })
  );
  const typeCounts = {};
  for (const material of baseFiltered) {
    const key = material.type || "Të pa klasifikuara";
    typeCounts[key] = (typeCounts[key] || 0) + 1;
  }
  const filtered = baseFiltered
    .filter((material) => materialMatches(material, { type }))
    .sort(materialSortBy(sort));
  const pageSlice = filtered.slice(offset, offset + limit);
  const materials = pageSlice.map((material) => sanitizeMaterialForPublic(material));

  return jsonResponse({
    materials,
    entries: pageSlice.map((material) =>
      materialToPublicLegacyEntry(material, normalizeUploaderName)
    ),
    typeCounts,
    pagination: {
      page,
      limit,
      total: filtered.length,
      totalPages: Math.ceil(filtered.length / limit),
      hasNextPage: offset + pageSlice.length < filtered.length,
    },
  });
}

function base64UrlEncode(value) {
  const string =
    typeof value === "string" ? value : String.fromCharCode(...new Uint8Array(value));
  return btoa(string).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlEncodeJson(value) {
  return base64UrlEncode(new TextEncoder().encode(JSON.stringify(value)));
}

function base64UrlDecode(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(
    Math.ceil(value.length / 4) * 4,
    "="
  );
  return atob(padded);
}

function getJwtIssuer(env) {
  return env.JWT_ISSUER || DEFAULT_JWT_ISSUER;
}

function getJwtAudience(env) {
  return env.JWT_AUDIENCE || DEFAULT_JWT_AUDIENCE;
}

async function signJWT(payload, env) {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    ...payload,
    iss: getJwtIssuer(env),
    aud: getJwtAudience(env),
    iat: now,
    exp: now + JWT_TTL_SECONDS,
  };
  const header = base64UrlEncodeJson({ alg: "HS256", typ: "JWT" });
  const body = base64UrlEncodeJson(claims);
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.JWT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  const sigB64 = base64UrlEncode(sig);
  return `${data}.${sigB64}`;
}

async function verifyJWT(token, env) {
  try {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return null;
    const parsedHeader = JSON.parse(base64UrlDecode(header));
    if (parsedHeader.alg !== "HS256" || parsedHeader.typ !== "JWT") return null;
    const data = `${header}.${body}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.JWT_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = Uint8Array.from(base64UrlDecode(sig), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(data)
    );
    if (!valid) return null;
    const payload = JSON.parse(base64UrlDecode(body));
    const now = Math.floor(Date.now() / 1000);
    if (payload.iss !== getJwtIssuer(env) || payload.aud !== getJwtAudience(env)) {
      return null;
    }
    if (!payload.exp || payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}

function authCookieHeader(token) {
  // Same-site with e-studenti.com (api subdomain) — Lax is enough; avoid None+cross-site CSRF surface.
  return `srh_token=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${JWT_TTL_SECONDS}`;
}

function clearAuthCookieHeader() {
  return "srh_token=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
}

let tokenVersionColumnChecked = false;

async function ensureTokenVersionColumn(env) {
  if (!env.DB || tokenVersionColumnChecked) return;
  tokenVersionColumnChecked = true;
  try {
    await env.DB.prepare(
      "ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0"
    ).run();
  } catch {
    // column already exists
  }
}

/**
 * The fetch handler authenticates non-public actions and each handler then asks
 * again; caching per Request keeps that to one lookup (and one moderator sync).
 */
const requestUsers = new WeakMap();

function getUserFromRequest(request, env) {
  if (!requestUsers.has(request)) {
    requestUsers.set(request, loadUserFromRequest(request, env));
  }
  return requestUsers.get(request);
}

async function loadUserFromRequest(request, env) {
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(/(?:^|;\s*)srh_token=([^;]+)/);
  if (!match) return null;
  const payload = await verifyJWT(match[1], env);
  if (!payload) return null;
  const userId = payload.sub || payload.userId;
  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE id = ? AND email_verified = 1"
  )
    .bind(userId)
    .first();
  if (!user) return null;

  const tokenVersion = Number(user.token_version ?? 0);
  const claimVersion = Number(payload.tv ?? 0);
  if (claimVersion !== tokenVersion) return null;

  await syncModeratorFromEmail(user, env);
  user.is_moderator = userIsModerator(user) ? 1 : 0;
  return user;
}

async function sendEmail(to, subject, html, env, from = env.RESEND_FROM || DEFAULT_RESEND_FROM) {
  if (!env.RESEND_API_KEY) {
    // Local development without a Resend account: print the message instead, so
    // the sign-in code can be read from the Worker's console. Never outside dev.
    if (env.ENVIRONMENT !== "production") {
      console.log(
        `[dev email] to=${to} subject=${subject}\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`
      );
      return true;
    }
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      html,
    }),
  });
  if (!res.ok) {
    console.error("Resend email failed", await res.text().catch(() => ""));
  }
  return res.ok;
}

function codeEmailHtml(code) {
  return `
    <div style="margin:0;background:#fdfbf7;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#1a2332;line-height:1.6">
      <div style="margin:0 auto;max-width:520px;border-radius:24px;background:#ffffff;padding:32px;border:1px solid #e2e8f0">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:0.14em;font-size:12px;font-weight:700;color:#8B3A3A">E-Studenti</p>
        <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;color:#1a2332">Kodi juaj i verifikimit</h1>
        <p style="margin:0 0 20px;color:#4a5568">Përdoreni këtë kod për të përfunduar hyrjen ose regjistrimin në E-Studenti.</p>
        <p style="margin:0 0 20px;border-radius:18px;background:#fef5f5;padding:18px;text-align:center">
          <strong style="font-size:32px;letter-spacing:6px;color:#8B3A3A">${escapeHtml(code)}</strong>
        </p>
        <p style="margin:0;color:#4a5568">Ky kod skadon në 15 minuta. Nëse nuk e kërkuat ju këtë kod, mund ta injoroni këtë email.</p>
      </div>
    </div>
  `;
}

function hexFromBuffer(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashVerificationCode(email, code, env) {
  const data = new TextEncoder().encode(
    `verify-code:${normalizeEmail(email)}:${code}:${env.HASH_SECRET || env.JWT_SECRET}`
  );
  return hexFromBuffer(await crypto.subtle.digest("SHA-256", data));
}

function timingSafeEqual(left, right) {
  const a = String(left || "");
  const b = String(right || "");
  let diff = a.length ^ b.length;
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function ensureRateLimitTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    )`
  ).run();
}

async function ensureContactMessagesTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )`
  ).run();
}

async function ensureReportsTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      material_id INTEGER NOT NULL,
      reporter_id INTEGER,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now'))
    )`
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_reports_material ON reports(material_id)"
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status)"
  ).run();
}

function rateLimitIdentity(request) {
  return visitorClientIp(request);
}

async function checkRateLimit(request, action, env, identityOverride = "") {
  const config = RATE_LIMITS[action];
  if (!config || !env.DB) return null;

  const now = Math.floor(Date.now() / 1000);
  const identity = identityOverride || rateLimitIdentity(request);
  const key = `${action}:${identity}`;
  const resetAt = now + config.window;

  try {
    // Single upsert: insert, reset expired windows, or increment under the cap.
    // If already at the cap in an active window, the WHERE clause skips the update
    // and changes === 0.
    const result = await env.DB.prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
       WHERE rate_limits.reset_at <= ? OR rate_limits.count < ?`
    )
      .bind(key, resetAt, now, now, resetAt, now, config.requests)
      .run();

    if (Number(result.meta?.changes || 0) > 0) return null;

    const row = await env.DB.prepare("SELECT reset_at FROM rate_limits WHERE key=?")
      .bind(key)
      .first();
    return jsonResponse(
      {
        error: config.message || "Shumë kërkesa. Provoni përsëri më vonë.",
        retryAfter: Math.max(1, Number(row?.reset_at || resetAt) - now),
      },
      429
    );
  } catch (error) {
    if (String(error.message || error).includes("no such table")) {
      await ensureRateLimitTable(env);
      return checkRateLimit(request, action, env, identityOverride);
    }
    throw error;
  }
}

async function recordVerifyFailure(request, email, env) {
  if (!env.DB || !email) return { locked: false };
  const ip = rateLimitIdentity(request);
  const perClient = await checkRateLimit(request, "verify_fail", env, `${email}|${ip}`);
  const perEmail = await checkRateLimit(request, "verify_fail_email", env, email);
  const perDay = await checkRateLimit(request, "verify_fail_email_day", env, email);
  return { locked: Boolean(perClient || perEmail || perDay) };
}

async function clearVerifyFailures(request, email, env) {
  if (!env.DB || !email) return;
  try {
    await env.DB.prepare("DELETE FROM rate_limits WHERE key IN (?, ?)")
      .bind(
        `verify_fail:${email}|${rateLimitIdentity(request)}`,
        `verify_fail_email:${email}`
      )
      .run();
  } catch {
    // ignore
  }
}

function validateMaterialTextField(value, label, { maxLen = 200, allowEmpty = false } = {}) {
  const trimmed = String(value || "").trim();
  if (!trimmed) {
    return allowEmpty ? { ok: true, value: "" } : { ok: false, error: `${label} është i detyrueshëm.` };
  }
  if (trimmed.length > maxLen) {
    return { ok: false, error: `${label} është shumë i gjatë.` };
  }
  if (/[<>]/.test(trimmed)) {
    return { ok: false, error: `${label} përmban karaktere të palejuara.` };
  }
  return { ok: true, value: trimmed };
}

function isAllowedMediaUrl(urlString) {
  try {
    const parsed = new URL(String(urlString || ""));
    return parsed.origin === MEDIA_BASE && parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function contentTypeForExtension(ext) {
  return CONTENT_TYPE_BY_EXT[ext] || "application/octet-stream";
}

/**
 * id -> slug for every D1 material. A slug is only unique relative to the whole
 * catalogue (title collisions get an "-id" suffix), so it is computed here over
 * all rows and returned with each listing. Clients that derived it from the page
 * or build batch they happened to hold produced links that did not match.
 */
async function loadSlugIndexCached(env) {
  const now = Date.now();
  if (slugIndexCache.index && now - slugIndexCache.at < D1_CATALOG_CACHE_TTL_MS) {
    return slugIndexCache.index;
  }
  const index = { byId: new Map(), bySlug: new Map() };
  try {
    const result = await env.DB.prepare(
      "SELECT id, title, faculty FROM materials WHERE status = 'approved'"
    ).all();
    for (const material of assignMaterialSlugs(result.results || [])) {
      index.byId.set(material.id, material.slug);
      index.bySlug.set(material.slug, material.id);
    }
  } catch (error) {
    console.error("Unable to build material slug index", error);
    return index;
  }
  slugIndexCache = { at: now, index };
  return index;
}

/** R2 metadata rows not already present in D1 (legacy orphans only). */
async function loadR2Orphans(env) {
  if (!env.METADATA_BUCKET || !env.DB) return [];
  const now = Date.now();
  if (orphanCache.materials && now - orphanCache.at < ORPHAN_CACHE_TTL_MS) {
    return orphanCache.materials;
  }

  const [dbRows, r2Materials] = await Promise.all([
    env.DB.prepare(
      "SELECT file_key, r2_url FROM materials WHERE file_key IS NOT NULL OR r2_url IS NOT NULL"
    )
      .all()
      .catch(() => ({ results: [] })),
    loadR2Materials(env),
  ]);

  const seen = new Set();
  for (const row of dbRows.results || []) {
    const key = materialDedupeKey(row);
    if (key) seen.add(key);
  }

  const orphans = r2Materials.filter((material) => {
    const key = materialDedupeKey(material);
    return key && !seen.has(key);
  });

  orphanCache = { at: now, materials: orphans };
  return orphans;
}

function readUInt16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUInt32LE(bytes, offset) {
  return (
    bytes[offset] |
    (bytes[offset + 1] << 8) |
    (bytes[offset + 2] << 16) |
    (bytes[offset + 3] << 24)
  ) >>> 0;
}

/** Bytes as a short MB string for user-facing messages: "18.4MB", "50MB". */
function formatMegabytes(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")}MB`;
}

/**
 * The name an extractor will actually write to disk.
 *
 * Windows drops trailing dots and spaces from a filename, and extractors
 * written in C truncate at the first NUL — so "setup.exe.", "setup.exe " and
 * "setup.exe\u0000.pdf" all land on disk as setup.exe. The extension check has
 * to see that name, not the one the archive declares, or the executable filter
 * is trivially bypassed.
 */
function normalizeZipEntryName(filename) {
  return String(filename).split("\u0000")[0].replace(/[\s.]+$/, "");
}

/**
 * True when extracting this entry would write outside the folder the user
 * chose. The worker never unpacks the archive, but the student who downloads
 * it will, and "../" escapes their target directory.
 */
function isUnsafeZipPath(filename) {
  // Truncated at NUL like normalizeZipEntryName, but trailing dots are left
  // alone: stripping them would erase the very ".." segments being looked for.
  const path = String(filename).split("\u0000")[0].replace(/\\/g, "/");
  if (path.startsWith("/")) return true;
  if (/^[a-zA-Z]:/.test(path)) return true;
  return path.split("/").some((segment) => segment.trim() === "..");
}

/**
 * An entry name trimmed for display in an error. The name comes from the
 * uploaded archive, so it is stripped of control characters and bounded before
 * it is echoed back.
 */
function zipEntryLabel(filename) {
  const base = (filename.split("/").pop() || filename).replace(/[\u0000-\u001f\u007f]/g, "");
  if (!base) return "pa emër";
  return base.length > 60 ? `${base.slice(0, 57)}…` : base;
}

/** Extension of a ZIP entry name, ignoring directory components. */
function zipEntryExtension(filename) {
  const base = normalizeZipEntryName(filename).split("/").pop() || "";
  const dot = base.lastIndexOf(".");
  return dot === -1 ? "" : base.slice(dot + 1).toLowerCase().trim();
}

/** DEFLATE cannot expand data by more than about 1032:1. */
const MAX_DEFLATE_RATIO = 1032;

/** Largest end-of-central-directory search window a ZIP comment can create. */
const ZIP_EOCD_SEARCH_LENGTH = 65557;

/**
 * Validates a ZIP by walking its central directory and each entry's local
 * header.
 *
 * Nothing is decompressed, and nothing large is ever held: `read(start, end)`
 * slices the uploaded file, and the walk only ever asks for the archive's tail,
 * its central directory, and a few dozen bytes per local header. Reading the
 * archive whole — on top of the copy request.formData() already holds — put two
 * 50MB buffers in a 128MB isolate, and an isolate killed mid-request answers
 * with a Cloudflare error page carrying no CORS headers, which the browser
 * reports as "Failed to fetch" instead of the messages below.
 *
 * Every offset below is absolute within the file; `cd` is the central directory
 * with `cdStart` as its base, so bounds are checked against the region the
 * structure is actually allowed to occupy.
 */
export async function validateZipArchive(size, read) {
  // --- locate the end-of-central-directory record in the archive's tail ---
  const tailLength = Math.min(size, ZIP_EOCD_SEARCH_LENGTH);
  const tailStart = size - tailLength;
  const tail = tailLength > 0 ? await read(tailStart, size) : new Uint8Array(0);

  let eocdRel = -1;
  for (let offset = tail.length - 22; offset >= 0; offset -= 1) {
    if (readUInt32LE(tail, offset) === 0x06054b50) {
      eocdRel = offset;
      break;
    }
  }
  if (eocdRel === -1) {
    return { ok: false, error: "ZIP nuk është i vlefshëm." };
  }
  const eocdOffset = tailStart + eocdRel;

  const entryCount = readUInt16LE(tail, eocdRel + 10);
  const centralDirectoryOffset = readUInt32LE(tail, eocdRel + 16);
  if (entryCount > MAX_ZIP_FILES) {
    return {
      ok: false,
      error: `ZIP përmban ${entryCount} skedarë — lejohen deri në ${MAX_ZIP_FILES}.`,
    };
  }

  // The central directory ends where the EOCD begins; anything else is malformed.
  if (centralDirectoryOffset >= eocdOffset) {
    return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
  }
  const cdStart = centralDirectoryOffset;
  const cd = await read(cdStart, eocdOffset);

  let offset = 0;
  let totalSize = 0;
  let fileCount = 0;
  const decoder = new TextDecoder();
  for (let i = 0; i < entryCount; i += 1) {
    if (offset + 46 > cd.length || readUInt32LE(cd, offset) !== 0x02014b50) {
      return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
    }
    const flags = readUInt16LE(cd, offset + 8);
    const method = readUInt16LE(cd, offset + 10);
    const compressedSize = readUInt32LE(cd, offset + 20);
    const uncompressedSize = readUInt32LE(cd, offset + 24);
    const fileNameLength = readUInt16LE(cd, offset + 28);
    const extraLength = readUInt16LE(cd, offset + 30);
    const commentLength = readUInt16LE(cd, offset + 32);
    const localHeaderOffset = readUInt32LE(cd, offset + 42);
    if (offset + 46 + fileNameLength > cd.length) {
      return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
    }
    const filename = decoder.decode(cd.slice(offset + 46, offset + 46 + fileNameLength));

    // Directories are checked too: "../evil/" escapes just as well as a file.
    if (isUnsafeZipPath(filename)) {
      return {
        ok: false,
        error: `ZIP përmban shteg të palejuar: ${zipEntryLabel(filename)}`,
      };
    }

    if (!filename.endsWith("/")) {
      if (uncompressedSize === 0xffffffff || localHeaderOffset === 0xffffffff) {
        return { ok: false, error: "ZIP64 nuk lejohet për ngarkime." };
      }
      fileCount += 1;
      totalSize += uncompressedSize;
      if (uncompressedSize > MAX_INDIVIDUAL_ZIP_FILE) {
        return {
          ok: false,
          error: `Skedari "${zipEntryLabel(filename)}" brenda ZIP është ${formatMegabytes(
            uncompressedSize
          )} — kufiri për një skedar është ${formatMegabytes(MAX_INDIVIDUAL_ZIP_FILE)}.`,
        };
      }
      if (totalSize > MAX_DECOMPRESSED_SIZE) {
        return {
          ok: false,
          error: `ZIP arrin ${formatMegabytes(
            totalSize
          )} pasi hapet — kufiri është ${formatMegabytes(MAX_DECOMPRESSED_SIZE)}.`,
        };
      }
      if (fileCount > MAX_ZIP_FILES) {
        return {
          ok: false,
          error: `ZIP përmban më shumë se ${MAX_ZIP_FILES} skedarë.`,
        };
      }
      const innerExt = zipEntryExtension(filename);
      if (DANGEROUS_EXTENSIONS.includes(innerExt)) {
        return { ok: false, error: `ZIP përmban skedar të ndaluar: .${innerExt}` };
      }

      // The declared size is all that is checked above, and the uploader writes
      // it. Nothing is inflated here, so these checks can only reject headers that
      // cannot be true. An archive that under-declares a real bomb passes, which
      // is why the browser also caps what it will inflate (ArchiveModal).
      if (method !== 0 && method !== 8) {
        return {
          ok: false,
          error: `Skedari "${zipEntryLabel(filename)}" përdor një metodë kompresimi që nuk mbështetet. Krijoni ZIP-in me kompresim standard (Deflate).`,
        };
      }
      if (method === 0 && compressedSize !== uncompressedSize) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
      if (method === 8 && uncompressedSize > compressedSize * MAX_DEFLATE_RATIO + 64) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }

      // Extractors disagree on which name wins when the local header and the
      // central directory differ, so the local name is checked too. Only the
      // header and its name are read, never the entry's data.
      if (localHeaderOffset + 30 > size) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
      const localHeader = await read(localHeaderOffset, localHeaderOffset + 30);
      if (
        localHeader.length < 30 ||
        readUInt32LE(localHeader, 0) !== 0x04034b50
      ) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
      // Unless sizes follow the data (flag bit 3), the local header must repeat
      // the central directory's; extractors differ on which one they believe.
      if (
        !(flags & 0x08) &&
        (readUInt32LE(localHeader, 18) !== compressedSize ||
          readUInt32LE(localHeader, 22) !== uncompressedSize)
      ) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
      const localNameLength = readUInt16LE(localHeader, 26);
      if (localHeaderOffset + 30 + localNameLength > size) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
      const localNameBytes = await read(
        localHeaderOffset + 30,
        localHeaderOffset + 30 + localNameLength
      );
      const localFilename = decoder.decode(localNameBytes);
      if (isUnsafeZipPath(localFilename)) {
        return {
          ok: false,
          error: `ZIP përmban shteg të palejuar: ${zipEntryLabel(localFilename)}`,
        };
      }
      const localExt = zipEntryExtension(localFilename);
      if (DANGEROUS_EXTENSIONS.includes(localExt)) {
        return { ok: false, error: `ZIP përmban skedar të ndaluar: .${localExt}` };
      }
      if (localFilename !== filename) {
        return { ok: false, error: "ZIP nuk mund të lexohet sigurt." };
      }
    }

    offset += 46 + fileNameLength + extraLength + commentLength;
  }

  return { ok: true };
}

/** Range reader over an uploaded file; Blob.slice does not copy the whole body. */
function blobRangeReader(file) {
  return async (start, end) =>
    new Uint8Array(await file.slice(start, end).arrayBuffer());
}

async function validateFile(file, ext) {
  // Caught here rather than by the magic-byte check below, which would reject
  // an empty file as a malformed PDF and send the user looking for the wrong
  // problem. Empty files reach the worker when a transfer is cut short.
  if (file.size === 0) return { ok: false, error: "Skedari është bosh." };
  if (file.size > MAX_FILE_SIZE) return { ok: false, error: "Skedari tejkalon 50MB." };
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      ok: false,
      error: `Lloji i skedarit nuk lejohet. Lejohen: ${ALLOWED_EXTENSIONS.join(", ")}`,
    };
  }

  const buffer = await file.slice(0, 8).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isPDF = MAGIC_BYTES.pdf.every((b, i) => bytes[i] === b);
  const isZIP = MAGIC_BYTES.zip.every((b, i) => bytes[i] === b);
  const isOLE2 = MAGIC_BYTES.ole2.every((b, i) => bytes[i] === b);
  const zipBased = ["zip", "docx", "xlsx", "pptx"];
  const ole2Based = ["doc", "xls", "ppt"];

  if (ext === "pdf" && !isPDF) {
    return { ok: false, error: "Skedari nuk është PDF i vlefshëm." };
  }
  if (zipBased.includes(ext) && !isZIP) {
    return { ok: false, error: "Skedari nuk është i vlefshëm." };
  }
  if (ole2Based.includes(ext) && !isOLE2) {
    return { ok: false, error: "Skedari nuk është i vlefshëm." };
  }

  if (ext === "zip") {
    try {
      const archive = await validateZipArchive(file.size, blobRangeReader(file));
      if (!archive.ok) return archive;
    } catch {
      return { ok: false, error: "Nuk mund të skanohej skedari ZIP." };
    }
  }

  return { ok: true };
}

async function checkCodeCooldown(email, env) {
  const row = await env.DB.prepare(
    "SELECT expires_at FROM verification_codes WHERE email = ?"
  )
    .bind(email)
    .first();
  if (!row) return null;
  const expiresAt = new Date(row.expires_at).getTime() / 1000;
  const sentAt = expiresAt - CODE_TTL_SECONDS;
  const retryAfter = Math.ceil(sentAt + CODE_COOLDOWN_SECONDS - Date.now() / 1000);
  return retryAfter > 0 ? retryAfter : null;
}

async function upsertVerificationCode(email, env) {
  const code = verificationCode();
  const hashedCode = await hashVerificationCode(email, code, env);
  const expiresAt = new Date(Date.now() + CODE_TTL_SECONDS * 1000).toISOString();
  await env.DB.prepare(
    "INSERT OR REPLACE INTO verification_codes (email, code, expires_at) VALUES (?,?,?)"
  )
    .bind(email, hashedCode, expiresAt)
    .run();
  return code;
}

async function handleRegister(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "register", env);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const surname = String(body.surname || "").trim();
  const email = normalizeEmail(body.email);

  if (!name || !surname || !email || !isValidEmail(email)) {
    return jsonResponse({ error: "Plotësoni emrin, mbiemrin dhe emailin e vlefshëm." }, 400);
  }

  if (isDisposableEmail(email)) {
    return jsonResponse(
      {
        error:
          "Nuk mund të krijoni llogari me email të përkohshëm. Ju lutem përdorni Gmail, Outlook, ProtonMail ose email-in tuaj universitar (@uni-pr.edu).",
      },
      400
    );
  }

  // For domains not on the always-allowed list, verify they actually have MX records.
  // This blocks invented/nonexistent domains (e.g. jkgsjdg@gjksd.com) that slip past
  // the static blocklist.
  const emailDomain = email.split("@")[1];
  if (!ALWAYS_ALLOWED_EMAIL_DOMAINS.includes(emailDomain)) {
    const mxOk = await hasMxRecord(emailDomain);
    if (!mxOk) {
      return jsonResponse(
        {
          error:
            "Domeni i emailit nuk pranon mesazhe. Ju lutem përdorni një adresë email të vlefshme.",
        },
        400
      );
    }
  }

  const existing = await env.DB.prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .first();
  const alreadyRegistered = Boolean(existing?.email_verified);

  // Cooldown first: the stored name must not change on a request that is about
  // to be refused, or anyone could rewrite a pending sign-up's name by hitting
  // the endpoint during the cooldown window.
  const cooldown = await checkCodeCooldown(email, env);
  if (cooldown !== null) {
    return jsonResponse(
      { error: `Ju lutemi prisni ${cooldown}s para se të dërgoni kodin përsëri.`, retryAfter: cooldown },
      429
    );
  }

  // An already-verified address is sent a sign-in code rather than being
  // silently dropped: the response is identical either way (no enumeration), and
  // someone who registers again after forgetting they have an account is signed
  // in instead of waiting for an email that never arrives. Their stored name is
  // left alone.
  if (!alreadyRegistered) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO users (name, surname, email) VALUES (?,?,?)"
    )
      .bind(name, surname, email)
      .run();
    await env.DB.prepare(
      "UPDATE users SET name=?, surname=? WHERE email=? AND email_verified=0"
    )
      .bind(name, surname, email)
      .run();
  }

  const code = await upsertVerificationCode(email, env);
  const sent = await sendEmail(
    email,
    alreadyRegistered ? "Kodi i hyrjes — E-Studenti" : "Kodi i verifikimit — E-Studenti",
    codeEmailHtml(code),
    env,
    env.RESEND_VERIFY_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
  );
  if (!sent) return jsonResponse({ error: "Emaili nuk mund të dërgohej." }, 502);

  return jsonResponse({ success: true, message: "Kodi u dërgua në emailin tuaj." });
}

async function handleVerify(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "verify", env);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const code = String(body.code || "").trim();
  if (!email || !code) return jsonResponse({ error: "Emaili dhe kodi kërkohen." }, 400);

  const now = Math.floor(Date.now() / 1000);
  /** @type {{ key: string, cap: number }[]} */
  const lockouts = [
    { key: `verify_fail:${email}|${rateLimitIdentity(request)}`, cap: RATE_LIMITS.verify_fail.requests },
    { key: `verify_fail_email:${email}`, cap: RATE_LIMITS.verify_fail_email.requests },
    { key: `verify_fail_email_day:${email}`, cap: RATE_LIMITS.verify_fail_email_day.requests },
  ];
  for (const { key, cap } of lockouts) {
    const failRow = await env.DB.prepare("SELECT count, reset_at FROM rate_limits WHERE key=?")
      .bind(key)
      .first()
      .catch(() => null);
    if (failRow && Number(failRow.reset_at) > now && Number(failRow.count) >= cap) {
      return jsonResponse(
        {
          error: "Shumë tentativa të pasakta. Kërkoni një kod të ri më vonë.",
          retryAfter: Math.max(1, Number(failRow.reset_at) - now),
        },
        429
      );
    }
  }

  const row = await env.DB.prepare("SELECT * FROM verification_codes WHERE email=?")
    .bind(email)
    .first();
  if (!row) return jsonResponse({ error: "Kodi nuk u gjet. Provoni përsëri." }, 400);
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM verification_codes WHERE email=?").bind(email).run();
    return jsonResponse({ error: "Kodi ka skaduar. Provoni përsëri." }, 400);
  }
  const hashedCode = await hashVerificationCode(email, code, env);
  if (!timingSafeEqual(row.code, hashedCode)) {
    const { locked } = await recordVerifyFailure(request, email, env);
    if (locked) {
      await env.DB.prepare("DELETE FROM verification_codes WHERE email=?").bind(email).run();
      return jsonResponse(
        { error: "Shumë tentativa të pasakta. Kërkoni një kod të ri." },
        429
      );
    }
    return jsonResponse({ error: "Kodi nuk është i saktë." }, 400);
  }

  await clearVerifyFailures(request, email, env);
  await env.DB.prepare("DELETE FROM verification_codes WHERE email=?").bind(email).run();
  await env.DB.prepare("UPDATE users SET email_verified=1 WHERE email=?").bind(email).run();
  await ensureTokenVersionColumn(env);
  let user = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
  user = await syncModeratorFromEmail(user, env);
  user.is_moderator = userIsModerator(user) ? 1 : 0;

  // Claim any legacy materials whose pending_owner_email matches this user.
  // Runs on every verification but is a no-op for the vast majority (0 rows matched).
  let linkedMaterialsCount = 0;
  try {
    const linkResult = await env.DB.prepare(
      `UPDATE materials
       SET user_id = ?, pending_owner_email = NULL
       WHERE LOWER(pending_owner_email) = LOWER(?) AND user_id IS NULL`
    )
      .bind(user.id, email)
      .run();
    linkedMaterialsCount = linkResult.meta?.changes || 0;
  } catch {
    // pending_owner_email column may not exist yet — non-fatal
  }

  // The moderator confirms with a passkey once one is registered: the emailed
  // code alone (a compromised inbox, a lucky guess) is then not enough.
  if (userIsModerator(user)) {
    const passkeyStep = await passkeyLoginChallenge(request, env, user);
    if (passkeyStep) return jsonResponse({ success: true, passkey_required: true, passkey: passkeyStep });
  }

  return signedInResponse(user, env, { linked_materials_count: linkedMaterialsCount });
}

/** Sets the session cookie and describes the signed-in user. */
async function signedInResponse(user, env, extra = {}) {
  const token = await signJWT(
    { sub: user.id, email: user.email, tv: Number(user.token_version ?? 0) },
    env
  );
  return new Response(
    JSON.stringify({
      success: true,
      ...extra,
      user: {
        id: user.id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        is_moderator: userIsModerator(user),
      },
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": authCookieHeader(token),
      },
    }
  );
}

// ── Passkeys (the moderator's second factor) ─────────────────────────────

const WEBAUTHN_CHALLENGE_TTL_SECONDS = 5 * 60;
const MAX_PASSKEYS_PER_USER = 10;

/** The relying party for a page origin: the site's registrable domain, or the host itself locally. */
function rpIdForOrigin(origin) {
  try {
    const host = new URL(origin).hostname;
    return host === "e-studenti.com" || host.endsWith(".e-studenti.com") ? "e-studenti.com" : host;
  } catch {
    return null;
  }
}

async function storeWebauthnChallenge(env, userId, purpose) {
  const challenge = randomChallenge();
  const now = Math.floor(Date.now() / 1000);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM webauthn_challenges WHERE expires_at < ?").bind(now),
    env.DB.prepare(
      "INSERT INTO webauthn_challenges (challenge, user_id, purpose, expires_at) VALUES (?, ?, ?, ?)"
    ).bind(challenge, userId, purpose, now + WEBAUTHN_CHALLENGE_TTL_SECONDS),
  ]);
  return challenge;
}

/** Looks up and consumes a challenge; it works once, for its purpose, until it expires. */
async function takeWebauthnChallenge(env, challenge, purpose) {
  if (!challenge) return null;
  const row = await env.DB.prepare(
    "DELETE FROM webauthn_challenges WHERE challenge = ? AND purpose = ? RETURNING user_id, expires_at"
  )
    .bind(challenge, purpose)
    .first();
  if (!row || Number(row.expires_at) < Math.floor(Date.now() / 1000)) return null;
  return row;
}

async function passkeysOf(env, userId) {
  return (
    (await env.DB.prepare("SELECT * FROM passkeys WHERE user_id = ? ORDER BY id").bind(userId).all()).results || []
  );
}

/** Options for navigator.credentials.get(), or null when the user has no passkey. */
async function passkeyLoginChallenge(request, env, user) {
  const passkeys = await passkeysOf(env, user.id);
  if (passkeys.length === 0) return null;
  return {
    challenge: await storeWebauthnChallenge(env, user.id, "login"),
    rpId: rpIdForOrigin(request.headers.get("Origin")),
    timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
    userVerification: "required",
    allowCredentials: passkeys.map((key) => ({ type: "public-key", id: key.credential_id })),
  };
}

async function requireModerator(request, env) {
  const user = await getUserFromRequest(request, env);
  return user && userIsModerator(user) ? user : null;
}

/** Options for navigator.credentials.create(). Moderator only. */
async function handlePasskeyRegisterOptions(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await requireModerator(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const existing = await passkeysOf(env, user.id);
  if (existing.length >= MAX_PASSKEYS_PER_USER) {
    return jsonResponse({ error: `Mund të keni deri në ${MAX_PASSKEYS_PER_USER} passkey.` }, 400);
  }
  const rpId = rpIdForOrigin(request.headers.get("Origin"));
  if (!rpId) return jsonResponse({ error: "Origin not allowed" }, 403);
  return jsonResponse({
    challenge: await storeWebauthnChallenge(env, user.id, "register"),
    rp: { id: rpId, name: "E-Studenti" },
    user: {
      id: bytesToBase64Url(new TextEncoder().encode(`user:${user.id}`)),
      name: user.email,
      displayName: `${user.name || ""} ${user.surname || ""}`.trim() || user.email,
    },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }],
    authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
    attestation: "none",
    timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
    excludeCredentials: existing.map((key) => ({ type: "public-key", id: key.credential_id })),
  });
}

async function handlePasskeyRegister(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await requireModerator(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  const response = body.response || {};
  const nameCheck = validateMaterialTextField(body.name, "Emri", { maxLen: 60, allowEmpty: true });
  if (!nameCheck.ok) return jsonResponse({ error: nameCheck.error }, 400);

  const challenge = await takeWebauthnChallenge(env, challengeOf(response.clientDataJSON), "register");
  if (!challenge || Number(challenge.user_id) !== Number(user.id)) {
    return jsonResponse({ error: "Kërkesa skadoi. Provoni përsëri." }, 400);
  }
  let credential;
  try {
    const origin = request.headers.get("Origin");
    credential = await verifyRegistration(response, {
      challenge: challengeOf(response.clientDataJSON),
      origins: getAllowedOrigins(env),
      rpId: rpIdForOrigin(origin),
    });
  } catch (error) {
    return jsonResponse({ error: `Passkey nuk u pranua: ${error.message}` }, 400);
  }
  try {
    await env.DB.prepare(
      "INSERT INTO passkeys (user_id, credential_id, public_key, sign_count, name) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(user.id, credential.credentialId, JSON.stringify(credential.jwk), credential.signCount, nameCheck.value || null)
      .run();
  } catch (error) {
    if (String(error.message || error).includes("UNIQUE")) {
      return jsonResponse({ error: "Ky passkey është regjistruar tashmë." }, 400);
    }
    throw error;
  }
  return jsonResponse({ success: true });
}

async function handlePasskeys(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await requireModerator(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  return jsonResponse({
    passkeys: (await passkeysOf(env, user.id)).map((key) => ({
      id: key.id,
      name: key.name,
      created_at: key.created_at,
      last_used_at: key.last_used_at,
    })),
  });
}

async function handleDeletePasskey(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await requireModerator(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  const result = await env.DB.prepare("DELETE FROM passkeys WHERE id = ? AND user_id = ?").bind(id, user.id).run();
  if (!Number(result.meta?.changes || 0)) return jsonResponse({ error: "Passkey nuk u gjet." }, 404);
  return jsonResponse({ success: true });
}

/** Second step of the moderator's sign-in: the passkey assertion, then the session. */
async function handlePasskeyLogin(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "passkey_login", env);
  if (limited) return limited;
  const body = await request.json().catch(() => ({}));
  const response = body.response || {};
  const challengeText = challengeOf(response.clientDataJSON);
  const challenge = await takeWebauthnChallenge(env, challengeText, "login");
  if (!challenge) return jsonResponse({ error: "Hyrja skadoi. Kërkoni një kod të ri." }, 400);

  const passkey = await env.DB.prepare("SELECT * FROM passkeys WHERE credential_id = ? AND user_id = ?")
    .bind(String(body.id || ""), challenge.user_id)
    .first();
  if (!passkey) return jsonResponse({ error: "Ky passkey nuk njihet për këtë llogari." }, 400);

  let verified;
  try {
    verified = await verifyAssertion(response, {
      challenge: challengeText,
      origins: getAllowedOrigins(env),
      rpId: rpIdForOrigin(request.headers.get("Origin")),
      jwk: JSON.parse(passkey.public_key),
      signCount: Number(passkey.sign_count || 0),
    });
  } catch (error) {
    console.error("passkey assertion rejected", error.message);
    return jsonResponse({ error: "Passkey nuk u verifikua." }, 400);
  }
  await env.DB.prepare("UPDATE passkeys SET sign_count = ?, last_used_at = datetime('now') WHERE id = ?")
    .bind(verified.signCount, passkey.id)
    .run();

  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND email_verified = 1")
    .bind(challenge.user_id)
    .first();
  if (!user) return jsonResponse({ error: "Llogaria nuk u gjet." }, 400);
  return signedInResponse(user, env);
}

async function handleLogin(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "login", env);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email || !isValidEmail(email)) return jsonResponse({ error: "Email i pavlefshëm." }, 400);

  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE email=? AND email_verified=1"
  )
    .bind(email)
    .first();
  if (!user) {
    // Same response as a successful send to avoid email enumeration.
    return jsonResponse({ success: true, message: "Kodi u dërgua në emailin tuaj." });
  }

  const cooldown = await checkCodeCooldown(email, env);
  if (cooldown !== null) {
    return jsonResponse(
      { error: `Ju lutemi prisni ${cooldown}s para se të dërgoni kodin përsëri.`, retryAfter: cooldown },
      429
    );
  }

  const code = await upsertVerificationCode(email, env);
  const sent = await sendEmail(
    email,
    "Kodi i hyrjes — E-Studenti",
    codeEmailHtml(code),
    env,
    env.RESEND_VERIFY_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
  );
  if (!sent) return jsonResponse({ error: "Emaili nuk mund të dërgohej." }, 502);

  return jsonResponse({ success: true, message: "Kodi u dërgua në emailin tuaj." });
}

async function handleMe(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ user: null });
  return jsonResponse({
    user: {
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      is_moderator: userIsModerator(user),
    },
  });
}

async function handleReport(request, env, ctx) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "report", env);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const materialId = Number(body.material_id);
  const reason = String(body.reason || "").trim();

  if (!Number.isFinite(materialId) || materialId <= 0) {
    return jsonResponse({ error: "ID i materialit nuk është i vlefshëm." }, 400);
  }
  if (!reason) {
    return jsonResponse({ error: "Arsyeja e raportimit kërkohet." }, 400);
  }
  if (reason.length > 500) {
    return jsonResponse({ error: "Arsyeja është shumë e gjatë." }, 400);
  }

  const material = await env.DB.prepare(
    "SELECT id FROM materials WHERE id = ?"
  )
    .bind(materialId)
    .first();
  if (!material) {
    return jsonResponse({ error: "Materiali nuk ekziston." }, 404);
  }

  const reporter = await getUserFromRequest(request, env);
  const reporterId = reporter ? reporter.id : null;
  // One report per person per material. Signed-in people are told apart by
  // account; anonymous ones by a salted hash of their address (never the address).
  const reporterKey = reporter
    ? `u:${reporter.id}`
    : `a:${await hashVisitorIdentity(visitorClientIp(request), "", env.HASH_SECRET || env.JWT_SECRET)}`;

  const insertReport = () =>
    env.DB.prepare(
      "INSERT OR IGNORE INTO reports (material_id, reporter_id, reason, reporter_key) VALUES (?, ?, ?, ?)"
    )
      .bind(materialId, reporterId, reason, reporterKey)
      .run();
  let inserted;
  try {
    inserted = await insertReport();
  } catch (error) {
    if (String(error.message || error).includes("no such table")) {
      await ensureReportsTable(env);
      inserted = await insertReport();
    } else {
      throw error;
    }
  }

  // Already reported by this person: nothing new to count, and no reason to
  // tell them so. They get the same answer as a first report.
  if (Number(inserted?.meta?.changes || 0) > 0) {
    const nudge = notifyIfFlagged(env, materialId);
    if (ctx?.waitUntil) ctx.waitUntil(nudge);
    else await nudge;
  }

  return jsonResponse({ success: true });
}

/** One vote per person: account for the signed-in, salted address hash otherwise (as reports). */
async function voterKey(request, env) {
  const user = await getUserFromRequest(request, env);
  return user
    ? `u:${user.id}`
    : `a:${await hashVisitorIdentity(visitorClientIp(request), "", env.HASH_SECRET || env.JWT_SECRET)}`;
}

/**
 * "Was this useful?" for one material: the totals and the visitor's own vote
 * (true, false or null), so the buttons show what they chose.
 */
async function handleMaterialRating(request, url, env) {
  const materialId = Number(url.searchParams.get("material_id"));
  if (!Number.isInteger(materialId) || materialId <= 0) {
    return jsonResponse({ error: "ID i materialit nuk është i vlefshëm." }, 400);
  }
  const [material, mine] = await Promise.all([
    env.DB.prepare("SELECT helpful_count, unhelpful_count FROM materials WHERE id = ? AND status = 'approved'")
      .bind(materialId)
      .first(),
    voterKey(request, env).then((key) =>
      env.DB.prepare("SELECT helpful FROM material_votes WHERE material_id = ? AND voter_key = ?")
        .bind(materialId, key)
        .first()
    ),
  ]);
  if (!material) return jsonResponse({ error: "Materiali nuk ekziston." }, 404);
  return jsonResponse({
    helpful: Number(material.helpful_count || 0),
    unhelpful: Number(material.unhelpful_count || 0),
    mine: mine ? Boolean(mine.helpful) : null,
  });
}

/** Casts, changes (helpful: true/false) or withdraws (helpful: null) a vote. */
async function handleRateMaterial(request, env) {
  const limited = await checkRateLimit(request, "rate_material", env);
  if (limited) return limited;
  const body = await request.json().catch(() => ({}));
  const materialId = Number(body.material_id);
  if (!Number.isInteger(materialId) || materialId <= 0) {
    return jsonResponse({ error: "ID i materialit nuk është i vlefshëm." }, 400);
  }
  if (![true, false, null].includes(body.helpful)) {
    return jsonResponse({ error: "Vota nuk është e vlefshme." }, 400);
  }
  const material = await env.DB.prepare("SELECT id FROM materials WHERE id = ? AND status = 'approved'")
    .bind(materialId)
    .first();
  if (!material) return jsonResponse({ error: "Materiali nuk ekziston." }, 404);

  const key = await voterKey(request, env);
  const vote =
    body.helpful === null
      ? env.DB.prepare("DELETE FROM material_votes WHERE material_id = ? AND voter_key = ?").bind(materialId, key)
      : env.DB.prepare(
          `INSERT INTO material_votes (material_id, voter_key, helpful) VALUES (?, ?, ?)
           ON CONFLICT(material_id, voter_key) DO UPDATE SET helpful = excluded.helpful`
        ).bind(materialId, key, body.helpful ? 1 : 0);
  // Recounted rather than incremented, so a repeated or changed vote can never
  // drift the totals.
  const recount = env.DB.prepare(
    `UPDATE materials SET
       helpful_count = (SELECT COUNT(*) FROM material_votes WHERE material_id = ?1 AND helpful = 1),
       unhelpful_count = (SELECT COUNT(*) FROM material_votes WHERE material_id = ?1 AND helpful = 0)
     WHERE id = ?1`
  ).bind(materialId);
  await env.DB.batch([vote, recount]);
  const row =
    (await env.DB.prepare("SELECT helpful_count, unhelpful_count FROM materials WHERE id = ?").bind(materialId).first()) || {};
  return jsonResponse({
    helpful: Number(row.helpful_count || 0),
    unhelpful: Number(row.unhelpful_count || 0),
    mine: body.helpful,
  });
}

/** Votes "not useful" from this many people, outnumbering "useful", put a file before the moderator. */
const LOW_RATED_MIN_VOTES = 3;

/** Moderator: materials students found unhelpful, worst first. */
async function handleLowRated(request, env) {
  const user = await getUserFromRequest(request, env);
  if (!userIsModerator(user)) return jsonResponse({ error: "Nuk keni leje." }, 403);
  const { results } = await env.DB.prepare(
    `SELECT id, title, faculty, subject, type, helpful_count, unhelpful_count
     FROM materials
     WHERE status = 'approved' AND unhelpful_count >= ? AND unhelpful_count > helpful_count
     ORDER BY unhelpful_count - helpful_count DESC, unhelpful_count DESC
     LIMIT 50`
  )
    .bind(LOW_RATED_MIN_VOTES)
    .all();
  const slugIndex = await loadSlugIndexCached(env);
  return jsonResponse({
    materials: (results || []).map((row) => ({ ...row, slug: slugIndex.byId.get(row.id) || null })),
  });
}

/** Distinct people with an open report against a material needed to flag it. */
const REPORT_ALERT_THRESHOLD = 3;
/** Fewest hours between reminders about a file that is still flagged. */
const REPORT_REMINDER_HOURS = 24;
const SITE_URL = "https://e-studenti.com";

/** Open reports counted by person, not by row. */
const OPEN_REPORT_PEOPLE = "COUNT(DISTINCT COALESCE(r.reporter_key, 'legacy:' || r.id))";

async function countOpenReporters(env, materialId) {
  const row = await env.DB.prepare(
    `SELECT ${OPEN_REPORT_PEOPLE} AS people FROM reports r WHERE r.material_id = ? AND r.status = 'pending'`
  )
    .bind(materialId)
    .first();
  return Number(row?.people || 0);
}

/** Published materials with enough open reports, optionally just one. */
async function loadFlaggedMaterials(env, materialId = null) {
  const result = await env.DB.prepare(
    `SELECT m.id, m.title, m.faculty, m.subject, ${OPEN_REPORT_PEOPLE} AS people,
            a.notified_at, a.reminded_at
     FROM reports r
     JOIN materials m ON m.id = r.material_id AND m.status = 'approved'
     LEFT JOIN report_alerts a ON a.material_id = m.id
     WHERE r.status = 'pending' ${materialId ? "AND m.id = ?" : ""}
     GROUP BY m.id
     HAVING people >= ${REPORT_ALERT_THRESHOLD}
     ORDER BY people DESC, m.id`
  )
    .bind(...(materialId ? [materialId] : []))
    .all();
  const flagged = result.results || [];
  for (const item of flagged) {
    const reasons = await env.DB.prepare(
      `SELECT reason, COUNT(*) AS n FROM reports
       WHERE material_id = ? AND status = 'pending' GROUP BY reason ORDER BY n DESC`
    )
      .bind(item.id)
      .all();
    item.reasons = reasons.results || [];
  }
  return flagged;
}

function reportAlertEmail(items, { reminder }) {
  const rows = items
    .map((item) => {
      const reasons = item.reasons
        .map((r) => `${escapeHtml(r.reason)} (${Number(r.n)})`)
        .join(", ");
      return `<li style="margin-bottom:12px"><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(
        getFacultyLabel(item.faculty)
      )}${item.subject && item.subject !== "//" ? `, ${escapeHtml(item.subject)}` : ""}<br>
        ${Number(item.people)} persona e kanë raportuar${reasons ? `: ${reasons}` : ""}</li>`;
    })
    .join("");
  return `
    <p>${
      reminder
        ? "Këto materiale janë ende të publikuara dhe kanë 3 ose më shumë raporte të hapura:"
        : items.length === 1
          ? "Një material i publikuar ka marrë 3 ose më shumë raporte nga persona të ndryshëm:"
          : "Këto materiale të publikuara kanë marrë 3 ose më shumë raporte nga persona të ndryshëm:"
    }</p>
    <ul>${rows}</ul>
    <p><a href="${SITE_URL}/llogaria/moderim?tab=raportet">Hap raportet në Moderim</a> — mund ta lini të publikuar, ta ktheni në shqyrtim ose ta fshini.</p>`;
}

function getFacultyLabel(code) {
  return String(code || "").toUpperCase();
}

/**
 * Emails the moderator when a published material reaches enough reports from
 * different people. Sent once per material (and again after the reports were
 * handled and it is flagged anew); if the email fails the cron job tries again.
 */
async function notifyIfFlagged(env, materialId) {
  try {
    const flagged = await loadFlaggedMaterials(env, materialId);
    if (flagged.length === 0) return;
    await env.DB.prepare("INSERT OR IGNORE INTO report_alerts (material_id) VALUES (?)")
      .bind(materialId)
      .run();
    // Claim the nudge before sending, so two reports arriving together send one
    // email; give the claim back if the email fails so the hourly job retries.
    const claim = await env.DB.prepare(
      "UPDATE report_alerts SET notified_at = datetime('now') WHERE material_id = ? AND notified_at IS NULL"
    )
      .bind(materialId)
      .run();
    if (!Number(claim.meta?.changes || 0)) return;
    const sent = await sendEmail(
      MODERATOR_EMAIL,
      `[E-Studenti] ${flagged[0].title} ka ${flagged[0].people} raporte`,
      reportAlertEmail(flagged, { reminder: false }),
      env,
      env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
    );
    if (!sent) {
      await env.DB.prepare("UPDATE report_alerts SET notified_at = NULL WHERE material_id = ?")
        .bind(materialId)
        .run();
    }
  } catch (error) {
    // The report itself is already saved; the hourly job retries the email.
    console.error("report alert failed", error);
  }
}

/**
 * Hourly: send any alert that failed earlier, and at most one reminder a day
 * listing files that are still published with 3+ open reports.
 */
/** Unhandled errors within the last two clock hours that make the hourly job email. */
const ERROR_ALERT_THRESHOLD = 10;
/** Fewest hours between two error alerts, so a long outage is one email, not one per hour. */
const ERROR_ALERT_EVERY_HOURS = 6;

const utcHour = (date) => date.toISOString().slice(0, 13);

/** Counts an unhandled error. Never throws: the database may be what failed. */
async function recordWorkerError(env, action, error) {
  try {
    await env.DB.prepare(
      `INSERT INTO worker_errors (hour, count, last_action, last_message) VALUES (?, 1, ?, ?)
       ON CONFLICT(hour) DO UPDATE SET count = count + 1, last_action = excluded.last_action,
         last_message = excluded.last_message`
    )
      .bind(utcHour(new Date()), String(action).slice(0, 60), String(error?.message || error).slice(0, 300))
      .run();
  } catch (failure) {
    console.error("could not record error", failure);
  }
}

/** Hourly: emails the moderator when unhandled errors spike, at most once per window. */
export async function sendErrorAlert(env, now = new Date()) {
  if (!env.DB) return { sent: false };
  try {
    const hours = [utcHour(new Date(now.getTime() - 3600_000)), utcHour(now)];
    const { results } = await env.DB.prepare(
      "SELECT hour, count, last_action, last_message FROM worker_errors WHERE hour IN (?, ?) ORDER BY hour"
    )
      .bind(...hours)
      .all();
    const total = (results || []).reduce((sum, row) => sum + Number(row.count || 0), 0);
    if (total < ERROR_ALERT_THRESHOLD) return { sent: false };

    const last = await env.DB.prepare("SELECT sent_at FROM ops_alerts WHERE name = 'errors'").first();
    if (last && now.getTime() - Date.parse(last.sent_at) < ERROR_ALERT_EVERY_HOURS * 3600_000) {
      return { sent: false };
    }
    const latest = results[results.length - 1];
    const ok = await sendEmail(
      MODERATOR_EMAIL,
      `[E-Studenti] ${total} gabime të API-së në dy orët e fundit`,
      `<p>API ka kthyer ${total} gabime të brendshme (500) në dy orët e fundit.</p>
       <p>I fundit: <strong>${escapeHtml(latest.last_action)}</strong> — ${escapeHtml(latest.last_message)}</p>
       <p>Detajet janë te Cloudflare → Workers → r2-catalog-manager → Logs.</p>`,
      env
    );
    if (!ok) return { sent: false };
    await env.DB.prepare(
      `INSERT INTO ops_alerts (name, sent_at) VALUES ('errors', ?)
       ON CONFLICT(name) DO UPDATE SET sent_at = excluded.sent_at`
    )
      .bind(now.toISOString())
      .run();
    return { sent: true };
  } catch (error) {
    console.error("error alert failed", error);
    return { sent: false };
  }
}

export async function sendReportAlerts(env, now = new Date()) {
  if (!env.DB) return { sent: 0 };
  let flagged;
  try {
    flagged = await loadFlaggedMaterials(env);
  } catch (error) {
    console.error("report alerts unavailable", error);
    return { sent: 0 };
  }
  const from = env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM;
  const hoursSince = (stamp) =>
    stamp ? (now.getTime() - Date.parse(`${String(stamp).replace(" ", "T")}Z`)) / 3600_000 : Infinity;

  for (const item of flagged) {
    await env.DB.prepare("INSERT OR IGNORE INTO report_alerts (material_id) VALUES (?)").bind(item.id).run();
  }

  const unsent = flagged.filter((item) => !item.notified_at);
  const due = flagged.filter(
    (item) =>
      item.notified_at &&
      hoursSince(item.notified_at) >= REPORT_REMINDER_HOURS &&
      hoursSince(item.reminded_at) >= REPORT_REMINDER_HOURS
  );

  let sent = 0;
  if (unsent.length > 0) {
    const ok = await sendEmail(
      MODERATOR_EMAIL,
      `[E-Studenti] ${unsent.length} material${unsent.length > 1 ? "e" : ""} me 3+ raporte`,
      reportAlertEmail(unsent, { reminder: false }),
      env,
      from
    );
    if (ok) {
      sent += 1;
      for (const item of unsent) {
        await env.DB.prepare("UPDATE report_alerts SET notified_at = datetime('now') WHERE material_id = ?")
          .bind(item.id)
          .run();
      }
    }
  }
  if (due.length > 0) {
    const ok = await sendEmail(
      MODERATOR_EMAIL,
      `[E-Studenti] Kujtesë: ${due.length} material${due.length > 1 ? "e" : ""} me 3+ raporte`,
      reportAlertEmail(due, { reminder: true }),
      env,
      from
    );
    if (ok) {
      sent += 1;
      for (const item of due) {
        await env.DB.prepare("UPDATE report_alerts SET reminded_at = datetime('now') WHERE material_id = ?")
          .bind(item.id)
          .run();
      }
    }
  }
  return { sent };
}

async function handleReports(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const result = await env.DB.prepare(
    `SELECT
       r.id, r.reason, r.status, r.created_at,
       m.id    AS material_id,
       m.title AS material_title,
       m.university AS material_university,
       m.faculty AS material_faculty,
       m.subject AS material_subject,
       m.r2_url  AS material_url,
       m.file_type AS material_file_type,
       m.status  AS material_status,
       (SELECT COUNT(DISTINCT COALESCE(x.reporter_key, 'legacy:' || x.id))
          FROM reports x WHERE x.material_id = r.material_id AND x.status = 'pending') AS open_reports,
       u.name    AS reporter_name,
       u.surname AS reporter_surname,
       u.email   AS reporter_email
     FROM reports r
     JOIN materials m ON r.material_id = m.id
     LEFT JOIN users u ON r.reporter_id = u.id
     WHERE r.status = 'pending'
     ORDER BY open_reports DESC, r.material_id, r.created_at DESC`
  ).all();

  return jsonResponse({
    reports: result.results || [],
    flag_threshold: REPORT_ALERT_THRESHOLD,
  });
}

async function handleResolveReport(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const body = await request.json().catch(() => ({}));
  const reportId = Number(body.report_id);
  const action = String(body.action || "");

  if (!Number.isFinite(reportId) || reportId <= 0) {
    return jsonResponse({ error: "ID i raportit nuk është i vlefshëm." }, 400);
  }
  if (!["resolve", "dismiss"].includes(action)) {
    return jsonResponse({ error: "Veprimi nuk është i vlefshëm." }, 400);
  }

  const status = action === "resolve" ? "resolved" : "dismissed";
  const result = await env.DB.prepare("UPDATE reports SET status = ? WHERE id = ? AND status = 'pending'")
    .bind(status, reportId)
    .run();

  if (!result.meta.changes) {
    return jsonResponse({ error: "Raporti nuk u gjet ose është trajtuar tashmë." }, 404);
  }

  // Once handling has brought the file below the threshold, forget its alert so
  // a later wave of reports nudges again.
  const handled = await env.DB.prepare("SELECT material_id FROM reports WHERE id = ?").bind(reportId).first();
  if (handled?.material_id && (await countOpenReporters(env, handled.material_id)) < REPORT_ALERT_THRESHOLD) {
    await env.DB.prepare("DELETE FROM report_alerts WHERE material_id = ?").bind(handled.material_id).run();
  }
  return jsonResponse({ success: true });
}

async function handleLogout(request, env) {
  if (env.DB) {
    await ensureTokenVersionColumn(env);
    const user = await getUserFromRequest(request, env);
    if (user) {
      try {
        await env.DB.prepare(
          "UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id = ?"
        )
          .bind(user.id)
          .run();
      } catch {
        // non-fatal — cookie is still cleared
      }
    }
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Set-Cookie": clearAuthCookieHeader(),
    },
  });
}

const MAX_SEARCH_LENGTH = 100;

/** Search text, trimmed and bounded so a query cannot be arbitrarily long. */
function capSearchTerm(value) {
  return String(value || "").trim().slice(0, MAX_SEARCH_LENGTH);
}

/** SQL WHERE fragment, or nothing at all when no filter is active. */
function whereClause(conditions) {
  return conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
}

/** A filter that accepts one value or a comma-separated list (the sidebar sends several). */
function listParam(url, name, max = 20) {
  return String(url.searchParams.get(name) || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, max);
}

/** Bound parameters a bare text search adds; anything beyond that means filters are set too. */
function baseParamsForSearchOnly(q) {
  return buildPublicSearchClause(q).params.length;
}

const MAX_SEARCH_MISSES_SHOWN = 50;

/**
 * Counts a search that found nothing, so the moderator can see what students
 * look for and do not find. Only the folded words are stored, and each address
 * adds at most a few an hour, so the list cannot be flooded from one place.
 */
async function recordSearchMiss(request, env, q) {
  const query = foldSearchText(q).replace(/\s+/g, " ").trim().slice(0, 100);
  if (query.length < 2) return;
  try {
    const limited = await checkRateLimit(request, "search_miss", env);
    if (limited) return;
    await env.DB.prepare(
      `INSERT INTO search_misses (query) VALUES (?)
       ON CONFLICT(query) DO UPDATE SET count = count + 1, last_seen = datetime('now')`
    )
      .bind(query)
      .run();
  } catch (error) {
    console.error("recording a search miss failed", error);
  }
}

/** Moderator: the most frequent searches with no results in the last 90 days. */
async function handleSearchMisses(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);
  const rows = await env.DB.prepare(
    `SELECT query, count, first_seen, last_seen FROM search_misses
     WHERE dismissed = 0 AND last_seen > datetime('now', '-90 days')
     ORDER BY count DESC, last_seen DESC LIMIT ?`
  )
    .bind(MAX_SEARCH_MISSES_SHOWN)
    .all();
  return jsonResponse({ misses: rows.results || [] });
}

async function handleDismissSearchMiss(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  const query = String(body.query || "").slice(0, 100);
  const result = await env.DB.prepare("UPDATE search_misses SET dismissed = 1 WHERE query = ?").bind(query).run();
  if (!Number(result.meta?.changes || 0)) return jsonResponse({ error: "Nuk u gjet." }, 404);
  return jsonResponse({ success: true });
}

async function handleMaterials(request, url, env) {
  const faculties = listParam(url, "faculty").map((value) => value.toUpperCase());
  const types = listParam(url, "type");
  const levels = listParam(url, "niveli").concat(listParam(url, "study_level"));
  const subjectSlugs = listParam(url, "subjects");
  const universities = listParam(url, "university");
  const q = capSearchTerm(url.searchParams.get("q") || url.searchParams.get("search"));
  const userFilter = url.searchParams.get("user");
  const sortParam = url.searchParams.get("sort") || "newest";
  const sort = ["views", "downloads", "helpful"].includes(sortParam) ? sortParam : "newest";
  const page = Math.min(1000, Math.max(1, Math.floor(Number(url.searchParams.get("page"))) || 1));
  const requestedLimit = Number(url.searchParams.get("limit")) || 50;
  const limit = Math.min(100, Math.max(1, requestedLimit));
  const offset = (page - 1) * limit;

  // Public catalog is always D1 SQL pagination. R2 metadata is orphan-only (slug miss).
  if (!env.DB) {
    if (userFilter === "me") return jsonResponse({ error: "Unauthorized" }, 401);
    return jsonResponse({
      materials: [],
      entries: [],
      typeCounts: {},
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
      },
    });
  }

  const baseParams = [];
  // Every approved material is listed, including RAR archives and rows still
  // waiting for their uploader to claim them (LEFT JOIN below). Materials under
  // review or rejected are visible only to their owner (?user=me).
  const baseWhere = [];
  if (userFilter !== "me") baseWhere.push("m.status = 'approved'");

  if (faculties.length) {
    baseWhere.push(`m.faculty IN (${faculties.map(() => "?").join(",")})`);
    baseParams.push(...faculties);
  }
  if (universities.length) {
    baseWhere.push(`m.university IN (${universities.map(() => "?").join(",")})`);
    baseParams.push(...universities);
  }
  if (subjectSlugs.length) {
    // A subject is a faculty plus every spelling stored for it.
    const groups = (await loadSubjectGroupsCached(env)).filter((g) => subjectSlugs.includes(g.slug));
    const clauses = [];
    const bound = [];
    for (const group of groups) {
      const names = group.variants.map((v) => v.name).slice(0, 20);
      clauses.push(`(m.university = ? AND m.faculty = ? AND m.subject IN (${names.map(() => "?").join(",")}))`);
      bound.push(group.university, group.faculty, ...names);
    }
    // Unknown slugs match nothing, rather than silently showing everything.
    baseWhere.push(clauses.length && bound.length <= 40 ? `(${clauses.join(" OR ")})` : "0 = 1");
    if (clauses.length && bound.length <= 40) baseParams.push(...bound);
  }
  if (q) {
    const search = buildPublicSearchClause(q);
    baseWhere.push(search.clause);
    baseParams.push(...search.params);
  }
  const validLevels = levels.filter((level) => STUDY_LEVEL_VALUES.includes(level));
  if (validLevels.length) {
    baseWhere.push(`COALESCE(m.study_level, 'bachelor') IN (${validLevels.map(() => "?").join(",")})`);
    baseParams.push(...validLevels);
  }
  if (userFilter === "me") {
    const user = await getUserFromRequest(request, env);
    if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
    baseWhere.push("m.user_id = ?");
    baseParams.push(user.id);
  }

  const where = [...baseWhere];
  const params = [...baseParams];
  if (types.length) {
    where.push(`m.type IN (${types.map(() => "?").join(",")})`);
    params.push(...types);
  }

  const countStatement = env.DB.prepare(
    `SELECT COUNT(*) as total
     FROM materials m LEFT JOIN users u ON m.user_id = u.id
     ${whereClause(where)}`
  );

  const typeCountsStatement = env.DB.prepare(
    `SELECT m.type, COUNT(*) as count
     FROM materials m LEFT JOIN users u ON m.user_id = u.id
     ${whereClause(baseWhere)}
     GROUP BY m.type
     ORDER BY m.type ASC`
  );

  const orderBy =
    sort === "views"
      ? "m.view_count DESC, m.created_at DESC"
      : sort === "downloads"
        ? "m.download_count DESC, m.created_at DESC"
        : sort === "helpful"
          ? "m.helpful_count - m.unhelpful_count DESC, m.helpful_count DESC, m.created_at DESC"
          : "m.created_at DESC";

  const statement = env.DB.prepare(
    `SELECT m.*, TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) as uploader_name,
            (CASE WHEN COALESCE(u.trust_revoked, 0) = 0
                 AND (SELECT COUNT(*) FROM materials t WHERE t.user_id = m.user_id AND t.status = 'approved') >= ${TRUSTED_APPROVED_UPLOADS}
                THEN 1 ELSE 0 END) AS uploader_trusted
     FROM materials m LEFT JOIN users u ON m.user_id = u.id
     ${whereClause(where)}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`
  );
  // Independent reads: one round trip's latency instead of four in a row.
  const [countResult, typeCountsResult, result, slugIndex] = await Promise.all([
    params.length ? countStatement.bind(...params).first() : countStatement.first(),
    baseParams.length ? typeCountsStatement.bind(...baseParams).all() : typeCountsStatement.all(),
    statement.bind(...params, limit, offset).all(),
    loadSlugIndexCached(env),
  ]);
  const total = Number(countResult?.total || 0);
  if (total === 0 && q && page === 1 && userFilter !== "me" && params.length === baseParamsForSearchOnly(q)) {
    await recordSearchMiss(request, env, q);
  }
  const typeCounts = {};
  for (const row of typeCountsResult.results || []) {
    typeCounts[row.type || "Të pa klasifikuara"] = Number(row.count || 0);
  }

  const rawMaterials = (result.results || []).map((material) => {
    const slug = slugIndex.byId.get(material.id);
    return slug ? { ...material, slug } : material;
  });
  const isOwnerView = userFilter === "me";
  const materials = isOwnerView
    ? rawMaterials
    : rawMaterials.map((material) => sanitizeMaterialForPublic(material));
  return jsonResponse({
    materials,
    entries: rawMaterials.map((material) =>
      isOwnerView
        ? materialToLegacyEntry(material)
        : materialToPublicLegacyEntry(material, normalizeUploaderName)
    ),
    typeCounts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: offset + rawMaterials.length < total,
    },
  });
}

async function handleMaterial(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isFinite(id)) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  const material = await env.DB.prepare(
    `SELECT m.*, TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) as uploader_name
     FROM materials m LEFT JOIN users u ON m.user_id = u.id
     WHERE m.id=?`
  )
    .bind(id)
    .first();
  if (
    !material ||
    (Number(material.user_id) !== Number(user.id) && !userIsModerator(user))
  ) {
    return jsonResponse({ error: "Nuk keni leje." }, 403);
  }
  return jsonResponse({ material });
}

async function handlePublicMaterial(url, env) {
  const slug = String(url.searchParams.get("slug") || "").trim();
  if (!slug) return jsonResponse({ error: "Slug mungon." }, 400);

  let match = null;
  if (env.DB) {
    // Resolve the slug to an id through the cached index, then read one row,
    // instead of loading the whole catalogue to search it.
    const id = (await loadSlugIndexCached(env)).bySlug.get(slug);
    if (id) {
      match = await env.DB.prepare(
        `SELECT m.*, TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) as uploader_name,
                (CASE WHEN COALESCE(u.trust_revoked, 0) = 0
                 AND (SELECT COUNT(*) FROM materials t WHERE t.user_id = m.user_id AND t.status = 'approved') >= ${TRUSTED_APPROVED_UPLOADS}
                THEN 1 ELSE 0 END) AS uploader_trusted
         FROM materials m LEFT JOIN users u ON m.user_id = u.id
         WHERE m.id = ? AND m.status = 'approved'`
      )
        .bind(id)
        .first();
    }
  }

  // Legacy rows that exist only in R2 metadata (not imported into D1).
  if (!match && env.METADATA_BUCKET) {
    const orphans = await loadR2Orphans(env);
    match = findMaterialBySlug(orphans, slug);
  }

  if (!match) return jsonResponse({ error: "Materiali nuk u gjet." }, 404);

  const material = sanitizeMaterialForPublic(match);
  material.slug = slug;
  return jsonResponse({
    material,
    entry: materialToPublicLegacyEntry(match, normalizeUploaderName),
  });
}

function materialToLegacyEntry(material) {
  return materialToPublicLegacyEntry(material, normalizeUploaderName);
}

async function handleContributors(env) {
  if (!env.DB) {
    return jsonResponse({ contributors: [] });
  }

  const result = await env.DB.prepare(
    `SELECT u.name, u.surname, u.created_at, COUNT(m.id) as material_count,
            MIN(m.faculty) as faculty
     FROM users u
     JOIN materials m ON m.user_id = u.id
     WHERE COALESCE(m.is_anonymous, 0) = 0 AND m.status = 'approved'
     GROUP BY u.id
     HAVING COUNT(m.id) > 0
     ORDER BY material_count DESC, u.name ASC, u.surname ASC`
  ).all();
  return jsonResponse({ contributors: result.results || [] });
}

/**
 * Whether a new upload is published at once or waits for a moderator.
 * Trusted = moderator, or enough approved materials already.
 */
async function uploadReviewStatus(user, env) {
  if (userIsModerator(user)) return { status: "approved", queueFull: false };
  const row = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending
     FROM materials WHERE user_id = ?`
  )
    .bind(user.id)
    .first();
  const approved = Number(row?.approved || 0);
  const pending = Number(row?.pending || 0);
  if (approved >= TRUSTED_APPROVED_UPLOADS && !user.trust_revoked) {
    return { status: "approved", queueFull: false };
  }
  return { status: "pending", queueFull: pending >= MAX_PENDING_PER_USER };
}

const CLIENT_UPLOAD_ID = /^[A-Za-z0-9-]{8,64}$/;
const CONTENT_HASH = /^[0-9a-f]{64}$/;

function normalizeClientUploadId(value) {
  const id = String(value || "").trim();
  return CLIENT_UPLOAD_ID.test(id) ? id : null;
}

function normalizeContentHash(value) {
  const hash = String(value || "").trim().toLowerCase();
  return CONTENT_HASH.test(hash) ? hash : null;
}

async function findUploadByClientId(env, userId, clientUploadId) {
  return env.DB.prepare(
    `SELECT id, title, faculty, department, subject, teacher, type, file_type, file_size, r2_url, status
     FROM materials WHERE user_id = ? AND client_upload_id = ?`
  )
    .bind(userId, clientUploadId)
    .first();
}

function existingUploadResponse(existing) {
  return jsonResponse({
    success: true,
    duplicate: true,
    status: existing.status,
    material: {
      id: existing.id,
      title: existing.title,
      faculty: existing.faculty,
      department: existing.department,
      subject: existing.subject,
      teacher: existing.teacher,
      type: existing.type,
      file_type: existing.file_type,
      file_size: existing.file_size,
      r2_url: existing.r2_url,
    },
  });
}

/**
 * The bucket holding a material's file. Files waiting for review live in the
 * private PENDING_BUCKET when it is bound; everything else (and every file when
 * it is not bound) is in the public MY_BUCKET behind media.e-studenti.com.
 */
function bucketFor(material, env) {
  return material?.storage === "pending" && env.PENDING_BUCKET ? env.PENDING_BUCKET : env.MY_BUCKET;
}

function materialFileKey(material) {
  return material.file_key || publicUrlToKey(material.r2_url);
}

/**
 * Moves a material's file to the public or the private bucket and records
 * where it is. Copy, then repoint the row, then delete the old copy, so a
 * failure part-way never leaves the row pointing at a missing object.
 */
async function moveMaterialFile(env, material, to) {
  if (!env.PENDING_BUCKET || !env.MY_BUCKET) return false;
  const from = material.storage === "pending" ? "pending" : "public";
  if (from === to) return true;
  const key = materialFileKey(material);
  if (!key) return false;
  const source = from === "pending" ? env.PENDING_BUCKET : env.MY_BUCKET;
  const target = to === "pending" ? env.PENDING_BUCKET : env.MY_BUCKET;
  const object = await source.get(key);
  if (!object) throw new Error(`file ${key} missing from the ${from} bucket`);
  await target.put(key, object.body, { httpMetadata: object.httpMetadata });
  await env.DB.prepare("UPDATE materials SET storage = ? WHERE id = ?").bind(to, material.id).run();
  await source.delete(key).catch(() => {});
  material.storage = to;
  return true;
}

async function handleUpload(request, env) {
  if (!env.DB) return databaseUnavailableResponse();

  // Authentication runs before the rate limit so the limit can be keyed to the
  // account. Keying it to the IP punished shared connections — a faculty behind
  // one campus NAT spends a single budget between everyone on it — and it
  // capped a legitimate batch of files from one person at ten. Requests without
  // a valid token still cost nothing: getUserFromRequest returns before it
  // touches the database when the cookie is missing or the signature is bad.
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  const limited = await checkRateLimit(request, "upload", env, `user:${user.id}`);
  if (limited) return limited;

  // Decided before the body is read, so a user whose queue is full is turned
  // away without buffering a file.
  const review = await uploadReviewStatus(user, env);

  // A retry of an upload that already went through (its response was lost) gets
  // the existing row back rather than a second copy. Checked before the queue
  // limit so a retry is never refused for a file that is already stored. The id
  // travels in the query string so this needs no body parsing.
  const clientUploadId = normalizeClientUploadId(
    new URL(request.url).searchParams.get("client_upload_id")
  );
  if (clientUploadId) {
    const existing = await findUploadByClientId(env, user.id, clientUploadId);
    if (existing) return existingUploadResponse(existing);
  }

  if (review.queueFull) {
    return jsonResponse(
      {
        code: "pending_limit",
        error: `Keni ${MAX_PENDING_PER_USER} materiale në pritje të shqyrtimit. Prisni që të aprovohen para se të ngarkoni më shumë.`,
      },
      429
    );
  }

  // Rejected before the body is buffered: parsing an oversized upload can push
  // the isolate past its memory limit, and a killed isolate returns a Cloudflare
  // error page without CORS headers, which the browser surfaces as
  // "Failed to fetch" rather than as the message below.
  const declaredSize = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(declaredSize) && declaredSize > MAX_UPLOAD_BODY_SIZE) {
    return jsonResponse({ error: "Skedari tejkalon 50MB." }, 413);
  }

  const form = await request.formData();
  const titleCheck = validateMaterialTextField(form.get("title"), "Titulli", { maxLen: 200 });
  if (!titleCheck.ok) return jsonResponse({ error: titleCheck.error }, 400);
  const subjectCheck = validateMaterialTextField(form.get("subject"), "Lënda", { maxLen: 200 });
  if (!subjectCheck.ok) return jsonResponse({ error: subjectCheck.error }, 400);
  const teacherCheck = validateMaterialTextField(form.get("teacher") || "//", "Profesori", {
    maxLen: 200,
    allowEmpty: true,
  });
  if (!teacherCheck.ok) return jsonResponse({ error: teacherCheck.error }, 400);
  const departmentCheck = validateMaterialTextField(form.get("department") || "//", "Departamenti", {
    maxLen: 200,
    allowEmpty: true,
  });
  if (!departmentCheck.ok) return jsonResponse({ error: departmentCheck.error }, 400);

  const title = titleCheck.value;
  const university = String(form.get("university") || DEFAULT_UNIVERSITY).trim();
  const faculty = String(form.get("faculty") || "").trim().toUpperCase();
  const department = departmentCheck.value || "//";
  let subject = subjectCheck.value;
  const teacher = teacherCheck.value || "//";
  const type = String(form.get("type") || "").trim();
  const isAnonymous = form.get("is_anonymous") === "1" ? 1 : 0;
  const studyLevelRaw = String(form.get("study_level") || "bachelor").trim().toLowerCase();
  const studyLevel = STUDY_LEVEL_VALUES.includes(studyLevelRaw)
    ? studyLevelRaw
    : "bachelor";
  const file = form.get("file");

  if (!title || !faculty || !subject || !type || !file || typeof file === "string") {
    return jsonResponse({ error: "Plotësoni të gjitha fushat e detyrueshme." }, 400);
  }
  if (!isValidPlacement(university, faculty)) {
    return jsonResponse({ error: "Universiteti ose fakulteti nuk njihet." }, 400);
  }
  if (!MATERIAL_TYPES.includes(type)) {
    return jsonResponse({ error: "Lloji i materialit nuk njihet." }, 400);
  }
  // Reuse the spelling already in use for this subject, if there is one.
  subject = await canonicalSubject(env, faculty, subject, university);

  const ext = extFromFilename(file.name);
  const validation = await validateFile(file, ext);
  if (!validation.ok) return jsonResponse({ error: validation.error }, 400);

  // The key is public (it is the file's URL), so it must not identify the
  // uploader: it used to embed the numeric user id, which let anonymous uploads
  // be grouped with each other and with the same person's named ones. A full
  // random UUID also keeps two same-named uploads in the same millisecond from
  // sharing a key, which would make the second R2 put replace the first.
  const requestId = await openRequestId(env, form.get("request_id"));

  const fileKey = newMaterialKey(file.name);
  const contentType = contentTypeForExtension(ext);
  // The file is handed to R2 as a Blob rather than an ArrayBuffer so the body is
  // not copied a second time in memory.
  // Held for review: kept out of the public bucket until a moderator approves.
  const storage = review.status === "pending" && env.PENDING_BUCKET ? "pending" : "public";
  await (storage === "pending" ? env.PENDING_BUCKET : env.MY_BUCKET).put(fileKey, file, {
    httpMetadata: { contentType },
  });

  const r2Url = keyToPublicUrl(fileKey);
  let insert;
  try {
    insert = await env.DB.prepare(
      `INSERT INTO materials
        (user_id, title, university, faculty, department, subject, teacher, type, file_key, file_type, file_size, r2_url, is_anonymous, study_level, content_hash, client_upload_id, request_id, storage, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
      .bind(
        user.id, title, university, faculty, department, subject, teacher, type, fileKey, ext, file.size,
        r2Url, isAnonymous, studyLevel, normalizeContentHash(form.get("content_hash")),
        clientUploadId, requestId, storage, review.status
      )
      .run();
  } catch (error) {
    // Two requests carrying the same client id raced; the other one won. Remove
    // the object this one wrote and answer with the row that exists.
    if (clientUploadId && String(error.message || error).includes("UNIQUE")) {
      await bucketFor({ storage }, env).delete(fileKey).catch(() => {});
      const existing = await findUploadByClientId(env, user.id, clientUploadId);
      if (existing) return existingUploadResponse(existing);
    }
    throw error;
  }

  // Invalidate public catalog cache after upload
  await catalogChanged(env, { publicChange: review.status === "approved" });
  if (requestId && review.status === "approved") {
    await fulfillRequestForMaterial(env, insert.meta.last_row_id).catch((error) =>
      console.error("request fulfilment failed", error)
    );
  }

  return jsonResponse({
    success: true,
    status: review.status,
    material: {
      id: insert.meta.last_row_id,
      title,
      faculty,
      department,
      subject,
      teacher,
      type,
      file_type: ext,
      file_size: file.size,
      r2_url: r2Url,
    },
  });
}

/** Subjects (courses) with published materials, cached like the slug index. */
async function loadSubjectGroupsCached(env) {
  const now = Date.now();
  if (subjectGroupsCache.groups && now - subjectGroupsCache.at < D1_CATALOG_CACHE_TTL_MS) {
    return subjectGroupsCache.groups;
  }
  const result = await env.DB.prepare(
    "SELECT id, university, faculty, subject, type, teacher, created_at FROM materials WHERE status = 'approved'"
  ).all();
  const groups = groupSubjects(result.results || []);
  subjectGroupsCache = { at: now, groups };
  return groups;
}

/**
 * The spelling to store for a typed subject: if the faculty already has that
 * subject (ignoring case, accents and punctuation) its existing name is reused,
 * so new uploads stop adding variants.
 */
async function canonicalSubject(env, faculty, typed, university = DEFAULT_UNIVERSITY) {
  const name = normalizeSubjectName(typed);
  if (!isRealSubject(name)) return name || typed;
  try {
    const key = subjectKey(name);
    const match = (await loadSubjectGroupsCached(env)).find(
      (group) => group.university === university && group.faculty === faculty && group.key === key
    );
    return match ? match.name : name;
  } catch {
    return name;
  }
}

/** Public list of subjects, optionally for one faculty. */
async function handleSubjects(url, env) {
  if (!env.DB) return jsonResponse({ subjects: [] });
  const faculty = String(url.searchParams.get("faculty") || "").toUpperCase();
  const university = String(url.searchParams.get("university") || "");
  const groups = await loadSubjectGroupsCached(env);
  return jsonResponse({
    subjects: groups
      .filter((group) => (!faculty || group.faculty === faculty) && (!university || group.university === university))
      .map(({ slug, university: uni, faculty: code, name, count, types }) => ({
        slug,
        university: uni,
        faculty: code,
        name,
        count,
        types,
      })),
  });
}

const SUBJECT_PAGE_LIMIT = 300;

/** One subject with its published materials, exams first, newest first within a type. */
async function handleSubjectPublic(url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const slug = String(url.searchParams.get("slug") || "").trim();
  if (!slug) return jsonResponse({ error: "Slug mungon." }, 400);

  const group = (await loadSubjectGroupsCached(env)).find((g) => g.slug === slug);
  if (!group) return jsonResponse({ error: "Lënda nuk u gjet." }, 404);

  const rows = [];
  for (let i = 0; i < group.ids.length && rows.length < SUBJECT_PAGE_LIMIT; i += 90) {
    const ids = group.ids.slice(i, i + 90);
    const result = await env.DB.prepare(
      `SELECT m.*, TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) as uploader_name,
              (CASE WHEN COALESCE(u.trust_revoked, 0) = 0
                 AND (SELECT COUNT(*) FROM materials t WHERE t.user_id = m.user_id AND t.status = 'approved') >= ${TRUSTED_APPROVED_UPLOADS}
                THEN 1 ELSE 0 END) AS uploader_trusted
       FROM materials m LEFT JOIN users u ON m.user_id = u.id
       WHERE m.status = 'approved' AND m.id IN (${ids.map(() => "?").join(",")})`
    )
      .bind(...ids)
      .all();
    rows.push(...(result.results || []));
  }
  rows.sort(
    (a, b) =>
      typeRank(a.type) - typeRank(b.type) ||
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
  );

  const slugIndex = await loadSlugIndexCached(env);
  const materials = rows.slice(0, SUBJECT_PAGE_LIMIT).map((row) => {
    const withSlug = { ...row, slug: slugIndex.byId.get(row.id) || row.slug };
    return sanitizeMaterialForPublic(withSlug);
  });
  return jsonResponse({
    subject: {
      slug: group.slug,
      university: group.university,
      faculty: group.faculty,
      name: group.name,
      count: group.count,
      teachers: group.teachers,
      types: group.types,
    },
    materials,
  });
}

/** Moderator: every subject with each spelling in use, for merging. */
async function handleSubjectAdmin(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);
  const result = await env.DB.prepare(
    "SELECT id, university, faculty, subject, type, teacher FROM materials"
  ).all();
  const groups = groupSubjects(result.results || []).map(
    ({ slug, university, faculty, key, name, count, variants }) => ({ slug, university, faculty, key, name, count, variants })
  );
  return jsonResponse({ subjects: groups });
}

/**
 * Moderator: give every material of a subject (in any state) one name. Pointing
 * it at a name that already exists merges the two subjects.
 */
async function handleRenameSubject(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const university = String(body.university || DEFAULT_UNIVERSITY).trim();
  const faculty = String(body.faculty || "").trim().toUpperCase();
  const key = String(body.key || "").trim();
  if (!isValidPlacement(university, faculty) || !key) {
    return jsonResponse({ error: "Fakulteti ose lënda nuk është e vlefshme." }, 400);
  }
  const check = validateMaterialTextField(body.to, "Emri i lëndës", { maxLen: MAX_SUBJECT_LENGTH });
  const target = normalizeSubjectName(check.value);
  if (!check.ok || !isRealSubject(target)) {
    return jsonResponse({ error: check.error || "Emri i lëndës nuk është i vlefshëm." }, 400);
  }

  const spellings = (
    (
      await env.DB.prepare("SELECT DISTINCT subject FROM materials WHERE university = ? AND faculty = ?")
        .bind(university, faculty)
        .all()
    ).results || []
  )
    .map((row) => row.subject)
    .filter((subject) => isRealSubject(subject) && subjectKey(subject) === key);
  if (spellings.length === 0) return jsonResponse({ error: "Lënda nuk u gjet." }, 404);

  const result = await env.DB.prepare(
    `UPDATE materials SET subject = ?, updated_at = datetime('now')
     WHERE university = ? AND faculty = ? AND subject IN (${spellings.map(() => "?").join(",")})`
  )
    .bind(target, university, faculty, ...spellings)
    .run();
  await catalogChanged(env);
  return jsonResponse({ success: true, updated: Number(result.meta?.changes || 0) });
}

const MAX_HASHES_PER_CHECK = 50;

/**
 * Which of the given file hashes already exist as published materials (or as
 * the caller's own, whatever their status). Lets the upload page warn about
 * duplicates before anything is sent. Hashes are supplied by the browser, so the
 * answer is a hint: it can be wrong, and it only ever reveals titles that are
 * public or already belong to the caller.
 */
async function handleCheckDuplicates(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "check_duplicates", env, `user:${user.id}`);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const hashes = [
    ...new Set(
      (Array.isArray(body.hashes) ? body.hashes : []).map(normalizeContentHash).filter(Boolean)
    ),
  ].slice(0, MAX_HASHES_PER_CHECK);
  if (hashes.length === 0) return jsonResponse({ duplicates: [] });

  const rows = await env.DB.prepare(
    `SELECT id, title, content_hash, user_id, status
     FROM materials
     WHERE content_hash IN (${hashes.map(() => "?").join(",")})
       AND (status = 'approved' OR user_id = ?)
     ORDER BY id`
  )
    .bind(...hashes, user.id)
    .all();

  const slugIndex = await loadSlugIndexCached(env);
  const seen = new Set();
  const duplicates = [];
  for (const row of rows.results || []) {
    if (seen.has(row.content_hash)) continue;
    seen.add(row.content_hash);
    duplicates.push({
      hash: row.content_hash,
      id: row.id,
      title: row.title,
      status: row.status,
      own: Number(row.user_id) === Number(user.id),
      slug: slugIndex.byId.get(row.id) || null,
    });
  }
  return jsonResponse({ duplicates });
}

const CONTACT_PAGE_SIZE = 50;

/** Contact-form messages, newest first. Moderator only. */
async function handleContactMessages(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const page = Math.max(1, Math.floor(Number(url.searchParams.get("page"))) || 1);
  try {
    const [countRow, result] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total FROM contact_messages").first(),
      env.DB.prepare(
        `SELECT id, sender_name, subject, message, created_at
         FROM contact_messages
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`
      )
        .bind(CONTACT_PAGE_SIZE, (page - 1) * CONTACT_PAGE_SIZE)
        .all(),
    ]);
    return jsonResponse({
      messages: result.results || [],
      total: Number(countRow?.total || 0),
      page,
      limit: CONTACT_PAGE_SIZE,
    });
  } catch (error) {
    // The table is created on the first submission; before that there is nothing to show.
    if (String(error.message || error).includes("no such table")) {
      return jsonResponse({ messages: [], total: 0, page, limit: CONTACT_PAGE_SIZE });
    }
    throw error;
  }
}

async function handleDeleteContactMessage(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isFinite(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);

  const result = await env.DB.prepare("DELETE FROM contact_messages WHERE id = ?").bind(id).run();
  if (!Number(result.meta?.changes || 0)) {
    return jsonResponse({ error: "Mesazhi nuk u gjet." }, 404);
  }
  return jsonResponse({ success: true });
}

/**
 * Everything the site holds about the signed-in user: their profile, the
 * materials and links they submitted, and the reports they filed. Nothing about
 * other people, and no internal moderation notes or safety-scan results.
 */
async function handleExportAccount(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "export_account", env, `user:${user.id}`);
  if (limited) return limited;

  const rows = async (sql) => {
    try {
      return (await env.DB.prepare(sql).bind(user.id).all()).results || [];
    } catch (error) {
      if (String(error.message || error).includes("no such table")) return [];
      throw error;
    }
  };

  const [materials, resourceLinks, reports, requests, follows, votes] = await Promise.all([
    rows(
      `SELECT id, title, faculty, department, subject, teacher, type, study_level,
              file_type, file_size, r2_url, is_anonymous, status, rejection_reason,
              view_count, download_count, created_at, updated_at
       FROM materials WHERE user_id = ? ORDER BY id`
    ),
    rows(
      `SELECT id, url, resolved_url, title, description, category, faculty, subject,
              is_anonymous, status, rejection_reason, created_at
       FROM resource_links WHERE user_id = ? ORDER BY id`
    ),
    rows(
      `SELECT material_id, reason, status, created_at
       FROM reports WHERE reporter_id = ? ORDER BY id`
    ),
    rows(
      `SELECT university, faculty, subject, type, details, status, created_at, fulfilled_at
       FROM material_requests WHERE user_id = ? ORDER BY id`
    ),
    rows("SELECT subject_slug, created_at FROM subject_follows WHERE user_id = ? ORDER BY created_at"),
    rows("SELECT material_id, helpful, created_at FROM material_votes WHERE voter_key = 'u:' || ? ORDER BY created_at"),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    account: {
      name: user.name,
      surname: user.surname,
      email: user.email,
      created_at: user.created_at,
    },
    materials,
    resource_links: resourceLinks,
    reports_submitted: reports,
    material_requests: requests,
    followed_subjects: follows,
    material_votes: votes,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="e-studenti-te-dhenat.json"',
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Closes the signed-in user's account.
 *
 * Published materials and approved links stay up, relabelled "Anonim", and can
 * no longer be edited or deleted by their former owner (a moderator still can).
 * Anything never published (pending or rejected) is deleted, along with the
 * profile data: name, email, outstanding codes and report authorship. The user
 * row itself is kept as an empty shell so the remaining rows keep a valid owner,
 * and its email is replaced so the address can sign up again as a new account.
 */
async function handleDeleteAccount(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "delete_account", env, `user:${user.id}`);
  if (limited) return limited;

  if (userIsModerator(user)) {
    return jsonResponse({ error: "Llogaria e moderatorit nuk mund të fshihet këtu." }, 403);
  }
  const body = await request.json().catch(() => ({}));
  if (normalizeEmail(body.confirm_email) !== normalizeEmail(user.email)) {
    return jsonResponse({ error: "Shkruani emailin tuaj saktësisht për ta konfirmuar." }, 400);
  }

  // Files that were never public go with the account.
  const unpublished = await env.DB.prepare(
    "SELECT file_key, r2_url, storage FROM materials WHERE user_id = ? AND status != 'approved'"
  )
    .bind(user.id)
    .all();

  // The batch is atomic, so a missing table would undo the whole deletion.
  await ensureReportsTable(env);

  const placeholderEmail = `deleted-${user.id}@deleted.invalid`;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM materials WHERE user_id = ? AND status != 'approved'").bind(user.id),
    env.DB.prepare("UPDATE materials SET is_anonymous = 1 WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM resource_links WHERE user_id = ? AND status != 'approved'").bind(user.id),
    env.DB.prepare("UPDATE resource_links SET is_anonymous = 1 WHERE user_id = ?").bind(user.id),
    env.DB.prepare("UPDATE reports SET reporter_id = NULL WHERE reporter_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM subject_follows WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM material_request_votes WHERE user_id = ?").bind(user.id),
    // The votes still count, but no longer lead back to the account.
    env.DB.prepare(
      "UPDATE material_votes SET voter_key = 'gone:' || lower(hex(randomblob(8))) WHERE voter_key = ?"
    ).bind(`u:${user.id}`),
    env.DB.prepare("UPDATE material_requests SET status = 'removed' WHERE user_id = ? AND status = 'open'").bind(user.id),
    env.DB.prepare("DELETE FROM verification_codes WHERE email = ?").bind(user.email),
    env.DB.prepare(
      `UPDATE users
       SET name = 'Anonim', surname = NULL, email = ?, email_verified = 0,
           is_moderator = 0, token_version = COALESCE(token_version, 0) + 1
       WHERE id = ?`
    ).bind(placeholderEmail, user.id),
  ]);

  for (const row of unpublished.results || []) {
    const bucket = bucketFor(row, env);
    const key = materialFileKey(row);
    if (bucket && key) await bucket.delete(key).catch(() => {});
  }
  await catalogChanged(env);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Set-Cookie": clearAuthCookieHeader(),
    },
  });
}

/**
 * Takes a published material off the site and puts it back in the review queue
 * (Moderim → Në pritje), where it can be approved again or rejected. Its reports
 * stay open until they are dealt with.
 */
async function handleUnpublishMaterial(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isFinite(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);

  const result = await env.DB.prepare(
    `UPDATE materials
     SET status = 'pending', rejection_reason = NULL, reviewed_at = NULL, reviewed_by = NULL
     WHERE id = ? AND status = 'approved'`
  )
    .bind(id)
    .run();
  if (!Number(result.meta?.changes || 0)) {
    return jsonResponse({ error: "Materiali nuk është i publikuar." }, 404);
  }
  await hideMaterialFile(env, id);
  await catalogChanged(env);
  return jsonResponse({ success: true, status: "pending" });
}

/** Best effort: a material taken off the site stops being reachable at its public URL. */
async function hideMaterialFile(env, id) {
  try {
    const material = await env.DB.prepare("SELECT id, file_key, r2_url, storage FROM materials WHERE id = ?")
      .bind(id)
      .first();
    if (material) await moveMaterialFile(env, material, "pending");
  } catch (error) {
    console.error("moving file to private storage failed", id, error);
  }
}

/** Withdraw (or restore) an uploader's trust: their uploads go back to review. */
async function handleSetUserTrust(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const userId = Number(body.user_id);
  if (!Number.isFinite(userId) || userId <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);

  const revoked = body.revoked === true || body.revoked === 1 ? 1 : 0;
  const result = await env.DB.prepare("UPDATE users SET trust_revoked = ? WHERE id = ?")
    .bind(revoked, userId)
    .run();
  if (!Number(result.meta?.changes || 0)) return jsonResponse({ error: "Përdoruesi nuk u gjet." }, 404);
  return jsonResponse({ success: true, trust_revoked: Boolean(revoked) });
}

const REKEY_BATCH_SIZE = 10;

/**
 * One-off migration for objects stored under materials/<user id>/…: copies each
 * to an opaque key, repoints the row, then deletes the original. Moderator-only
 * and resumable — call repeatedly with `after_id` set to the previous
 * `next_after_id` until `done` is true. The batch is small to stay inside the
 * Worker's subrequest limit. Old URLs stop working once their object is deleted.
 */
async function handleRekeyMaterials(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);
  if (!env.MY_BUCKET) return jsonResponse({ error: "Storage unavailable." }, 503);

  const body = await request.json().catch(() => ({}));
  const afterId = Math.max(0, Number(body.after_id) || 0);

  const rows = await env.DB.prepare(
    `SELECT id, file_key FROM materials
     WHERE id > ?
       AND file_key GLOB 'materials/[0-9]*/*'
       AND substr(file_key, 11, instr(substr(file_key, 11), '/') - 1) NOT GLOB '*[^0-9]*'
     ORDER BY id
     LIMIT ?`
  )
    .bind(afterId, REKEY_BATCH_SIZE)
    .all();
  const candidates = rows.results || [];

  const migrated = [];
  const skipped = [];
  for (const row of candidates) {
    const oldKey = String(row.file_key || "");
    if (!LEGACY_USER_KEY.test(oldKey)) continue;
    try {
      const object = await env.MY_BUCKET.get(oldKey);
      if (!object) {
        skipped.push({ id: row.id, reason: "missing_object" });
        continue;
      }
      const newKey = `materials/${crypto.randomUUID()}/${oldKey.split("/").pop()}`;
      await env.MY_BUCKET.put(newKey, object.body, { httpMetadata: object.httpMetadata });
      const update = await env.DB.prepare(
        "UPDATE materials SET file_key = ?, r2_url = ? WHERE id = ? AND file_key = ?"
      )
        .bind(newKey, keyToPublicUrl(newKey), row.id, oldKey)
        .run();
      if (!Number(update.meta?.changes || 0)) {
        // The row changed under us; do not leave an unreferenced copy behind.
        await env.MY_BUCKET.delete(newKey).catch(() => {});
        skipped.push({ id: row.id, reason: "row_changed" });
        continue;
      }
      await env.MY_BUCKET.delete(oldKey).catch(() => {});
      migrated.push(row.id);
    } catch (error) {
      console.error("rekey failed", row.id, error);
      skipped.push({ id: row.id, reason: "error" });
    }
  }

  if (migrated.length) await catalogChanged(env);

  const last = candidates.length ? candidates[candidates.length - 1].id : afterId;
  return jsonResponse({
    migrated,
    skipped,
    next_after_id: last,
    done: candidates.length < REKEY_BATCH_SIZE,
  });
}

async function handleEdit(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isFinite(id)) return jsonResponse({ error: "ID i pavlefshëm." }, 400);

  const material = await env.DB.prepare("SELECT * FROM materials WHERE id=?")
    .bind(id)
    .first();
  if (!material || (Number(material.user_id) !== Number(user.id) && !userIsModerator(user))) {
    return jsonResponse({ error: "Nuk keni leje." }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const titleCheck = validateMaterialTextField(body.title, "Titulli", { maxLen: 200 });
  if (!titleCheck.ok) return jsonResponse({ error: titleCheck.error }, 400);
  const subjectCheck = validateMaterialTextField(body.subject, "Lënda", { maxLen: 200 });
  if (!subjectCheck.ok) return jsonResponse({ error: subjectCheck.error }, 400);
  const teacherCheck = validateMaterialTextField(body.teacher || "//", "Profesori", {
    maxLen: 200,
    allowEmpty: true,
  });
  if (!teacherCheck.ok) return jsonResponse({ error: teacherCheck.error }, 400);
  const departmentCheck = validateMaterialTextField(body.department || "//", "Departamenti", {
    maxLen: 200,
    allowEmpty: true,
  });
  if (!departmentCheck.ok) return jsonResponse({ error: departmentCheck.error }, 400);

  const title = titleCheck.value;
  const university = String(body.university || material.university || DEFAULT_UNIVERSITY).trim();
  const faculty = String(body.faculty || "").trim().toUpperCase();
  const department = departmentCheck.value || "//";
  let subject = subjectCheck.value;
  const teacher = teacherCheck.value || "//";
  const type = String(body.type || "").trim();
  const studyLevelRaw = String(body.study_level || material.study_level || "bachelor")
    .trim()
    .toLowerCase();
  const studyLevel = STUDY_LEVEL_VALUES.includes(studyLevelRaw)
    ? studyLevelRaw
    : "bachelor";

  if (!title || !faculty || !subject || !type) {
    return jsonResponse({ error: "Plotësoni të gjitha fushat e detyrueshme." }, 400);
  }
  // Same allowlists as upload: faculty and type feed public filters and slugs.
  if (!isValidPlacement(university, faculty)) {
    return jsonResponse({ error: "Universiteti ose fakulteti nuk njihet." }, 400);
  }
  if (!MATERIAL_TYPES.includes(type)) {
    return jsonResponse({ error: "Lloji i materialit nuk njihet." }, 400);
  }
  subject = await canonicalSubject(env, faculty, subject, university);

  // An owner who edits a rejected material is resubmitting it for review. An
  // owner whose new uploads would still be held for review gets the same
  // treatment for edits to a published one: otherwise a harmless first version
  // could be approved and then renamed to anything without a moderator seeing it.
  const isOwnerEdit = Number(material.user_id) === Number(user.id) && !userIsModerator(user);
  const resubmit =
    isOwnerEdit &&
    (material.status === "rejected" ||
      (material.status === "approved" && (await uploadReviewStatus(user, env)).status === "pending"));

  await env.DB.prepare(
    `UPDATE materials
     SET title=?, university=?, faculty=?, department=?, subject=?, teacher=?, type=?, study_level=?, updated_at=datetime('now'),
         status = CASE WHEN ? THEN 'pending' ELSE status END,
         rejection_reason = CASE WHEN ? THEN NULL ELSE rejection_reason END
     WHERE id=?`
  )
    .bind(title, university, faculty, department, subject, teacher, type, studyLevel, resubmit ? 1 : 0, resubmit ? 1 : 0, id)
    .run();

  if (resubmit && material.status === "approved") await hideMaterialFile(env, id);
  await catalogChanged(env);

  return jsonResponse({ success: true, status: resubmit ? "pending" : material.status });
}

async function handleModeratorMaterials(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const page = Math.max(1, Math.floor(Number(url.searchParams.get("page"))) || 1);
  const status = url.searchParams.get("status");
  const filterStatus = ["pending", "approved", "rejected"].includes(status) ? status : null;
  const typeParam = url.searchParams.get("type");
  const filterType = MATERIAL_TYPES.includes(typeParam) ? typeParam : null;
  const LIMIT = 50;
  const offset = (page - 1) * LIMIT;
  const conditions = [];
  const params = [];
  if (filterStatus) {
    conditions.push("m.status = ?");
    params.push(filterStatus);
  }
  if (filterType) {
    conditions.push("m.type = ?");
    params.push(filterType);
  }
  const where = whereClause(conditions);

  // pending_owner_email predates the migrations and is missing from fresh
  // databases, so retry without it rather than failing the whole page.
  const listMaterials = (ownerColumn) =>
    env.DB.prepare(
      `SELECT m.id, m.title, m.university, m.faculty, m.subject, m.type, m.file_type,
              m.r2_url, m.created_at, m.is_anonymous, m.study_level,
              m.status, m.rejection_reason, m.file_size,
              ${ownerColumn}
              m.user_id AS uploader_id,
              u.trust_revoked AS uploader_trust_revoked,
              (SELECT COUNT(*) FROM materials t WHERE t.user_id = m.user_id AND t.status = 'approved') AS uploader_approved,
              u.name AS uploader_name, u.surname AS uploader_surname,
              u.email AS uploader_email
       FROM materials m
       LEFT JOIN users u ON m.user_id = u.id
       ${where}
       ORDER BY m.created_at ${filterStatus === "pending" ? "ASC" : "DESC"}
       LIMIT ? OFFSET ?`
    )
      .bind(...params, LIMIT, offset)
      .all();

  const [countRow, result] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM materials m ${where}`)
      .bind(...params)
      .first(),
    listMaterials("m.pending_owner_email,").catch((error) => {
      if (String(error.message || error).includes("pending_owner_email")) {
        return listMaterials("");
      }
      throw error;
    }),
  ]);

  return jsonResponse({
    materials: result.results || [],
    total: Number(countRow?.total || 0),
    page,
    limit: LIMIT,
  });
}

const MAX_RETYPE_CHANGES = 100;

/**
 * Moderator: move materials to another type in one go, e.g. to sort the backlog
 * filed under "Të tjera". Body: { changes: [{ id, type }] }. Every change is
 * checked before any is applied, and they are applied together.
 */
async function handleRetypeMaterials(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const changes = Array.isArray(body.changes) ? body.changes : [];
  if (changes.length === 0 || changes.length > MAX_RETYPE_CHANGES) {
    return jsonResponse({ error: `Dërgoni 1–${MAX_RETYPE_CHANGES} ndryshime.` }, 400);
  }
  const seen = new Set();
  for (const change of changes) {
    const id = Number(change?.id);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) {
      return jsonResponse({ error: "ID i pavlefshëm ose i përsëritur." }, 400);
    }
    if (!MATERIAL_TYPES.includes(change?.type)) {
      return jsonResponse({ error: "Lloji i materialit nuk njihet." }, 400);
    }
    seen.add(id);
  }

  const results = await env.DB.batch(
    changes.map(({ id, type }) =>
      env.DB.prepare("UPDATE materials SET type = ?, updated_at = datetime('now') WHERE id = ?").bind(type, Number(id))
    )
  );
  const updated = results.reduce((sum, result) => sum + Number(result.meta?.changes || 0), 0);
  if (updated) await catalogChanged(env);
  return jsonResponse({ success: true, updated });
}

// ── Material requests ("Kërkesat") ────────────────────────────────────────

const REQUEST_PAGE_SIZE = 50;
const MAX_REQUEST_DETAILS = 300;
/** Votes are emailed when a request is fulfilled; this bounds one fulfilment. */
const MAX_FULFILMENT_EMAILS = 50;

/** One request as the public sees it: no requester identity, only counts. */
function publicRequest(row, viewerId, slugIndex) {
  return {
    id: row.id,
    university: row.university,
    faculty: row.faculty,
    subject: row.subject,
    type: row.type || null,
    details: row.details || "",
    status: row.status,
    votes: Number(row.votes || 0),
    voted: Boolean(row.voted),
    own: viewerId != null && Number(row.user_id) === Number(viewerId),
    created_at: row.created_at,
    fulfilled_at: row.fulfilled_at || null,
    material_slug: row.fulfilled_material_id ? slugIndex.byId.get(row.fulfilled_material_id) || null : null,
  };
}

/** Open requests (most wanted first) or recently fulfilled ones. Public. */
async function handleRequests(request, url, env) {
  if (!env.DB) return jsonResponse({ requests: [] });
  const status = url.searchParams.get("status") === "fulfilled" ? "fulfilled" : "open";
  const faculty = String(url.searchParams.get("faculty") || "").trim().toUpperCase();
  const university = String(url.searchParams.get("university") || "").trim();
  const page = Math.min(100, Math.max(1, Math.floor(Number(url.searchParams.get("page"))) || 1));
  const viewer = await getUserFromRequest(request, env);
  const viewerId = viewer ? viewer.id : null;

  const where = ["r.status = ?"];
  const params = [status];
  if (faculty) {
    where.push("r.faculty = ?");
    params.push(faculty);
  }
  if (university) {
    where.push("r.university = ?");
    params.push(university);
  }
  const order = status === "open" ? "votes DESC, r.created_at DESC" : "r.fulfilled_at DESC";
  const [rows, countRow, slugIndex] = await Promise.all([
    env.DB.prepare(
      `SELECT r.*,
              (SELECT COUNT(*) FROM material_request_votes v WHERE v.request_id = r.id) AS votes,
              EXISTS (SELECT 1 FROM material_request_votes v WHERE v.request_id = r.id AND v.user_id = ?) AS voted
       FROM material_requests r
       WHERE ${where.join(" AND ")}
       ORDER BY ${order}
       LIMIT ? OFFSET ?`
    )
      .bind(viewerId ?? -1, ...params, REQUEST_PAGE_SIZE, (page - 1) * REQUEST_PAGE_SIZE)
      .all(),
    env.DB.prepare(`SELECT COUNT(*) AS total FROM material_requests r WHERE ${where.join(" AND ")}`)
      .bind(...params)
      .first(),
    loadSlugIndexCached(env),
  ]);
  const total = Number(countRow?.total || 0);
  return jsonResponse({
    requests: (rows.results || []).map((row) => publicRequest(row, viewerId, slugIndex)),
    pagination: { page, total, hasNextPage: page * REQUEST_PAGE_SIZE < total },
  });
}

/**
 * Asks for a missing material. An open request for the same subject and type is
 * not duplicated: the asker's vote is added to it instead, so demand collects in
 * one place.
 */
async function handleCreateRequest(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "create_request", env, `user:${user.id}`);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const university = String(body.university || DEFAULT_UNIVERSITY).trim();
  const faculty = String(body.faculty || "").trim().toUpperCase();
  if (!isValidPlacement(university, faculty)) {
    return jsonResponse({ error: "Universiteti ose fakulteti nuk njihet." }, 400);
  }
  const subjectCheck = validateMaterialTextField(body.subject, "Lënda", { maxLen: MAX_SUBJECT_LENGTH });
  if (!subjectCheck.ok) return jsonResponse({ error: subjectCheck.error }, 400);
  const type = body.type ? String(body.type) : null;
  if (type && !MATERIAL_TYPES.includes(type)) {
    return jsonResponse({ error: "Lloji i materialit nuk njihet." }, 400);
  }
  const detailsCheck = validateMaterialTextField(body.details, "Përshkrimi", {
    maxLen: MAX_REQUEST_DETAILS,
    allowEmpty: true,
  });
  if (!detailsCheck.ok) return jsonResponse({ error: detailsCheck.error }, 400);
  const subject = await canonicalSubject(env, faculty, subjectCheck.value, university);

  const open = await env.DB.prepare(
    `SELECT id, subject FROM material_requests
     WHERE status = 'open' AND university = ? AND faculty = ? AND COALESCE(type, '') = ?`
  )
    .bind(university, faculty, type || "")
    .all();
  const existing = (open.results || []).find((row) => subjectKey(row.subject) === subjectKey(subject));
  let requestId = existing?.id;
  if (!requestId) {
    const insert = await env.DB.prepare(
      `INSERT INTO material_requests (user_id, university, faculty, subject, type, details)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(user.id, university, faculty, subject, type, detailsCheck.value || null)
      .run();
    requestId = insert.meta.last_row_id;
  }
  await env.DB.prepare("INSERT OR IGNORE INTO material_request_votes (request_id, user_id) VALUES (?, ?)")
    .bind(requestId, user.id)
    .run();
  return jsonResponse({ success: true, id: requestId, merged: Boolean(existing) });
}

/** Adds or withdraws the caller's "me too" on an open request. */
async function handleVoteRequest(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "vote_request", env, `user:${user.id}`);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  const row = await env.DB.prepare("SELECT status FROM material_requests WHERE id = ?").bind(id).first();
  if (!row || row.status !== "open") return jsonResponse({ error: "Kërkesa nuk është e hapur." }, 404);

  const vote = body.vote !== false;
  await env.DB.prepare(
    vote
      ? "INSERT OR IGNORE INTO material_request_votes (request_id, user_id) VALUES (?, ?)"
      : "DELETE FROM material_request_votes WHERE request_id = ? AND user_id = ?"
  )
    .bind(id, user.id)
    .run();
  const count = await env.DB.prepare("SELECT COUNT(*) AS votes FROM material_request_votes WHERE request_id = ?")
    .bind(id)
    .first();
  return jsonResponse({ success: true, voted: vote, votes: Number(count?.votes || 0) });
}

/** Takes a request down: its author can withdraw it, the moderator can remove any. */
async function handleRemoveRequest(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  const result = userIsModerator(user)
    ? await env.DB.prepare("UPDATE material_requests SET status = 'removed' WHERE id = ? AND status = 'open'")
        .bind(id)
        .run()
    : await env.DB.prepare(
        "UPDATE material_requests SET status = 'removed' WHERE id = ? AND status = 'open' AND user_id = ?"
      )
        .bind(id, user.id)
        .run();
  if (!Number(result.meta?.changes || 0)) return jsonResponse({ error: "Kërkesa nuk u gjet." }, 404);
  return jsonResponse({ success: true });
}

/** The open request an upload claims to answer, or null. */
async function openRequestId(env, value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  const row = await env.DB.prepare("SELECT id FROM material_requests WHERE id = ? AND status = 'open'")
    .bind(id)
    .first();
  return row ? row.id : null;
}

/**
 * Called once a material is published. If it answers an open request, the
 * request is closed and everyone who asked for it is told where to find it.
 */
export async function fulfillRequestForMaterial(env, materialId) {
  const material = await env.DB.prepare(
    "SELECT id, title, request_id FROM materials WHERE id = ? AND status = 'approved'"
  )
    .bind(materialId)
    .first();
  if (!material?.request_id) return { fulfilled: false };
  const claimed = await env.DB.prepare(
    `UPDATE material_requests
     SET status = 'fulfilled', fulfilled_material_id = ?, fulfilled_at = datetime('now')
     WHERE id = ? AND status = 'open'`
  )
    .bind(material.id, material.request_id)
    .run();
  if (!Number(claimed.meta?.changes || 0)) return { fulfilled: false };

  invalidateCatalogCaches();
  const slug = (await loadSlugIndexCached(env)).byId.get(material.id);
  const link = slug ? `${SITE_URL}/materialet/${slug}` : `${SITE_URL}/kerkesat`;
  const voters = await env.DB.prepare(
    `SELECT u.email FROM material_request_votes v JOIN users u ON u.id = v.user_id
     WHERE v.request_id = ? AND u.email_verified = 1
     LIMIT ?`
  )
    .bind(material.request_id, MAX_FULFILMENT_EMAILS)
    .all();
  const html = `<p>Materiali që kërkuat është tani në E-Studenti: <strong>${escapeHtml(material.title)}</strong>.</p>
    <p><a href="${link}">Hape materialin</a></p>
    <p style="color:#4a5568;font-size:13px">E morët këtë email sepse kërkuat ose mbështetët këtë material te Kërkesat.</p>`;
  let sent = 0;
  for (const { email } of voters.results || []) {
    try {
      if (await sendEmail(email, "Materiali që kërkuat u ngarkua — E-Studenti", html, env, env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM)) {
        sent += 1;
      }
    } catch (error) {
      console.error("request fulfilment email failed", error);
    }
  }
  return { fulfilled: true, sent };
}

// ── Subject follows and the weekly digest ────────────────────────────────

const MAX_FOLLOWS_PER_USER = 50;
const SUBJECT_SLUG = /^[a-z0-9-]{1,160}$/;
const MAX_DIGEST_ITEMS = 15;

async function digestUnsubscribeSignature(userId, env) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.HASH_SECRET || env.JWT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`digest-unsubscribe:${userId}`));
  return hexFromBuffer(mac).slice(0, 32);
}

/** Follows or unfollows a subject page for the weekly email. */
async function handleFollowSubject(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const limited = await checkRateLimit(request, "follow_subject", env, `user:${user.id}`);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const slug = String(body.slug || "").trim();
  if (!SUBJECT_SLUG.test(slug)) return jsonResponse({ error: "Lënda nuk u gjet." }, 400);

  if (body.follow === false) {
    await env.DB.prepare("DELETE FROM subject_follows WHERE user_id = ? AND subject_slug = ?")
      .bind(user.id, slug)
      .run();
    return jsonResponse({ success: true, following: false });
  }
  const exists = (await loadSubjectGroupsCached(env)).some((group) => group.slug === slug);
  if (!exists) return jsonResponse({ error: "Lënda nuk u gjet." }, 404);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM subject_follows WHERE user_id = ?")
    .bind(user.id)
    .first();
  if (Number(count?.n || 0) >= MAX_FOLLOWS_PER_USER) {
    return jsonResponse({ error: `Mund të ndiqni deri në ${MAX_FOLLOWS_PER_USER} lëndë.` }, 400);
  }
  await env.DB.prepare("INSERT OR IGNORE INTO subject_follows (user_id, subject_slug) VALUES (?, ?)")
    .bind(user.id, slug)
    .run();
  return jsonResponse({ success: true, following: true });
}

/** The subjects the signed-in user follows, with their current names. */
async function handleMyFollows(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
  const [rows, groups] = await Promise.all([
    env.DB.prepare("SELECT subject_slug, created_at FROM subject_follows WHERE user_id = ? ORDER BY created_at")
      .bind(user.id)
      .all(),
    loadSubjectGroupsCached(env),
  ]);
  const bySlug = new Map(groups.map((group) => [group.slug, group]));
  return jsonResponse({
    follows: (rows.results || []).map((row) => {
      const group = bySlug.get(row.subject_slug);
      return {
        slug: row.subject_slug,
        name: group?.name || null,
        faculty: group?.faculty || null,
        university: group?.university || null,
      };
    }),
  });
}

/** One-click unsubscribe from the digest email; signed, so no sign-in is needed. */
async function handleUnsubscribeDigest(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "unsubscribe_digest", env);
  if (limited) return limited;
  const body = await request.json().catch(() => ({}));
  const userId = Number(body.u);
  if (!Number.isInteger(userId) || userId <= 0) return jsonResponse({ error: "Lidhja nuk është e vlefshme." }, 400);
  const expected = await digestUnsubscribeSignature(userId, env);
  if (!timingSafeEqual(String(body.s || ""), expected)) {
    return jsonResponse({ error: "Lidhja nuk është e vlefshme." }, 400);
  }
  const result = await env.DB.prepare("DELETE FROM subject_follows WHERE user_id = ?").bind(userId).run();
  return jsonResponse({ success: true, removed: Number(result.meta?.changes || 0) });
}

function digestEmailHtml(items, unsubscribeUrl) {
  const list = items
    .map(
      (item) =>
        `<li style="margin:0 0 10px"><a href="${item.link}" style="color:#8B3A3A;font-weight:600">${escapeHtml(item.title)}</a><br><span style="color:#4a5568;font-size:13px">${escapeHtml(item.subject)} · ${escapeHtml(item.type)}</span></li>`
    )
    .join("");
  return `<div style="font-family:Inter,Arial,sans-serif;color:#1a2332;line-height:1.5;max-width:560px">
    <h1 style="font-size:22px">Materiale të reja në lëndët që ndiqni</h1>
    <ul style="padding-left:18px">${list}</ul>
    <p style="color:#4a5568;font-size:13px">E merrni këtë email një herë në javë sepse ndiqni këto lëndë në E-Studenti.
    <a href="${unsubscribeUrl}" style="color:#4a5568">Çregjistrohu nga të gjitha</a>.</p>
  </div>`;
}

/**
 * Weekly email of new materials in followed subjects, sent from the hourly cron
 * on Monday morning (UTC) at most once a week. The run is claimed in the
 * database before anything is sent, so overlapping invocations cannot double it.
 */
export async function sendSubjectDigest(env, now = new Date()) {
  if (!env.DB) return { sent: 0, reason: "no_db" };
  if (now.getUTCDay() !== 1 || now.getUTCHours() < 7) return { sent: 0, reason: "not_due" };
  const stamp = now.toISOString().slice(0, 19).replace("T", " ");
  const weekAgo = new Date(now.getTime() - 6 * 86400_000).toISOString().slice(0, 19).replace("T", " ");
  const state = await env.DB.prepare("SELECT last_sent_at FROM digest_state WHERE id = 1").first();
  const claim = await env.DB.prepare(
    "UPDATE digest_state SET last_sent_at = ? WHERE id = 1 AND (last_sent_at IS NULL OR last_sent_at < ?)"
  )
    .bind(stamp, weekAgo)
    .run();
  if (!Number(claim.meta?.changes || 0)) return { sent: 0, reason: "already_sent" };

  const since =
    state?.last_sent_at || new Date(now.getTime() - 7 * 86400_000).toISOString().slice(0, 19).replace("T", " ");
  const [fresh, follows, slugIndex] = await Promise.all([
    env.DB.prepare(
      `SELECT id, title, university, faculty, subject, type FROM materials
       WHERE status = 'approved' AND COALESCE(reviewed_at, created_at) > ?
       ORDER BY COALESCE(reviewed_at, created_at) DESC`
    )
      .bind(since)
      .all(),
    env.DB.prepare(
      `SELECT f.user_id, f.subject_slug, u.email FROM subject_follows f
       JOIN users u ON u.id = f.user_id WHERE u.email_verified = 1`
    ).all(),
    loadSlugIndexCached(env),
  ]);

  const bySubject = new Map();
  for (const material of fresh.results || []) {
    if (!isRealSubject(material.subject)) continue;
    const slug = subjectSlug(material.faculty, material.subject, material.university);
    if (!bySubject.has(slug)) bySubject.set(slug, []);
    const materialSlug = slugIndex.byId.get(material.id);
    bySubject.get(slug).push({
      title: material.title,
      subject: material.subject,
      type: material.type,
      link: materialSlug ? `${SITE_URL}/materialet/${materialSlug}` : `${SITE_URL}/lenda/${slug}`,
    });
  }
  if (bySubject.size === 0) return { sent: 0, reason: "nothing_new" };

  const perUser = new Map();
  for (const follow of follows.results || []) {
    const items = bySubject.get(follow.subject_slug);
    if (!items) continue;
    if (!perUser.has(follow.user_id)) perUser.set(follow.user_id, { email: follow.email, items: [] });
    perUser.get(follow.user_id).items.push(...items);
  }

  let sent = 0;
  for (const [userId, { email, items }] of perUser) {
    const unsubscribeUrl = `${SITE_URL}/llogaria/ndjekjet?u=${userId}&s=${await digestUnsubscribeSignature(userId, env)}`;
    try {
      const ok = await sendEmail(
        email,
        `${items.length} materiale të reja në lëndët tuaja — E-Studenti`,
        digestEmailHtml(items.slice(0, MAX_DIGEST_ITEMS), unsubscribeUrl),
        env,
        env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
      );
      if (ok) sent += 1;
    } catch (error) {
      console.error("digest email failed", userId, error);
    }
  }
  return { sent };
}

/** Approve or reject a material waiting in the review queue. */
async function handleReviewMaterial(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const decision = String(body.decision || "").trim();
  const reason = String(body.reason || "").trim();

  if (!Number.isFinite(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  if (!["approve", "reject"].includes(decision)) {
    return jsonResponse({ error: "Vendimi nuk është i vlefshëm." }, 400);
  }
  if (decision === "reject" && (reason.length < 5 || reason.length > 300)) {
    return jsonResponse({ error: "Jepni një arsye refuzimi (5–300 karaktere)." }, 400);
  }

  const status = decision === "approve" ? "approved" : "rejected";
  // The status guard makes a double click or two moderators acting at once
  // harmless: only the first decision on a pending item takes effect.
  const result = await env.DB.prepare(
    `UPDATE materials
     SET status = ?, rejection_reason = ?, reviewed_at = datetime('now'), reviewed_by = ?
     WHERE id = ? AND status = 'pending'`
  )
    .bind(status, decision === "reject" ? reason : null, user.id, id)
    .run();
  if (!Number(result.meta?.changes || 0)) {
    return jsonResponse({ error: "Materiali nuk u gjet ose është shqyrtuar tashmë." }, 404);
  }

  if (decision === "approve") {
    const material = await env.DB.prepare("SELECT id, file_key, r2_url, storage FROM materials WHERE id = ?")
      .bind(id)
      .first();
    try {
      await moveMaterialFile(env, material, "public");
    } catch (error) {
      // Not published without its file: put the decision back so it can be retried.
      console.error("publishing file failed", id, error);
      await env.DB.prepare(
        "UPDATE materials SET status = 'pending', reviewed_at = NULL, reviewed_by = NULL WHERE id = ?"
      )
        .bind(id)
        .run();
      return jsonResponse({ error: "Skedari nuk mund të publikohej. Provoni përsëri." }, 500);
    }
  }

  await catalogChanged(env);
  if (decision === "approve") {
    await fulfillRequestForMaterial(env, id).catch((error) => console.error("request fulfilment failed", error));
  }

  // Best effort: the decision stands even if the email cannot be sent.
  try {
    const row = await env.DB.prepare(
      `SELECT m.title, u.email FROM materials m JOIN users u ON u.id = m.user_id WHERE m.id = ?`
    )
      .bind(id)
      .first();
    if (row?.email) {
      const title = escapeHtml(row.title);
      const html =
        decision === "approve"
          ? `<p>Materiali juaj <strong>${title}</strong> u aprovua dhe tani është publik në E-Studenti. Faleminderit!</p>`
          : `<p>Materiali juaj <strong>${title}</strong> nuk u aprovua.</p><p><strong>Arsyeja:</strong> ${escapeHtml(
              reason
            )}</p><p>Mund ta ndryshoni materialin te "Materiale të mia" dhe ta ridërgoni për shqyrtim.</p>`;
      await sendEmail(
        row.email,
        decision === "approve" ? "Materiali u aprovua — E-Studenti" : "Materiali nuk u aprovua — E-Studenti",
        html,
        env,
        env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
      );
    }
  } catch (error) {
    console.error("review notification failed", error);
  }

  return jsonResponse({ success: true, status });
}

async function handleDeleteMaterial(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isFinite(id) || id <= 0) return jsonResponse({ error: "ID i pavlefshëm." }, 400);

  const material = await env.DB.prepare("SELECT * FROM materials WHERE id = ?").bind(id).first();
  if (!material) return jsonResponse({ error: "Materiali nuk u gjet." }, 404);

  if (Number(material.user_id) !== Number(user.id) && !userIsModerator(user)) {
    return jsonResponse({ error: "Nuk keni leje." }, 403);
  }

  try {
    await env.DB.prepare("DELETE FROM reports WHERE material_id = ?").bind(id).run();
    await env.DB.prepare("DELETE FROM material_votes WHERE material_id = ?").bind(id).run();
  } catch {
    // reports table may not exist yet — non-fatal
  }

  // Row first, file second: if the file delete fails the leftover object is
  // invisible, whereas the other order could leave a listed row with no file.
  await env.DB.prepare("DELETE FROM materials WHERE id = ?").bind(id).run();

  const bucket = bucketFor(material, env);
  if (bucket) {
    const key = materialFileKey(material);
    if (key) await bucket.delete(key).catch(() => {});
  }

  await catalogChanged(env);

  return jsonResponse({ success: true });
}

async function handleContact(request, env) {
  const limited = await checkRateLimit(request, "contact", env);
  if (limited) return limited;

  const body = await request.json().catch(() => ({}));
  const senderName = String(body.senderName || "").trim();
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();

  if (
    !senderName ||
    !subject ||
    senderName.length > 100 ||
    subject.length > 200 ||
    message.length < 10 ||
    message.length > 2000
  ) {
    return jsonResponse(
      { error: "Plotësoni emrin, subjektin dhe mesazhin 10-2000 karaktere." },
      400
    );
  }

  let saved = false;
  if (env.DB) {
    try {
      await env.DB.prepare(
        "INSERT INTO contact_messages (sender_name, subject, message) VALUES (?,?,?)"
      )
        .bind(senderName, subject, message)
        .run();
      saved = true;
    } catch (error) {
      if (String(error.message || error).includes("no such table")) {
        await ensureContactMessagesTable(env);
        await env.DB.prepare(
          "INSERT INTO contact_messages (sender_name, subject, message) VALUES (?,?,?)"
        )
          .bind(senderName, subject, message)
          .run();
        saved = true;
      } else {
        throw error;
      }
    }
  }

  let sent = false;
  if (env.ADMIN_EMAIL) {
    const html = `
      <p><strong>Dërgues:</strong> ${escapeHtml(senderName)}</p>
      <p><strong>Subjekti:</strong> ${escapeHtml(subject)}</p>
      <p><strong>Mesazhi:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
      <hr>
      <small>Dërguar përmes formularit të kontaktit të E-Studenti. Për përgjigje direkte, përdorni Instagram: @estudenti.hub.</small>
    `;
    sent = await sendEmail(
      env.ADMIN_EMAIL,
      `[E-Studenti] ${subject}`,
      html,
      env,
      env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
    );
  }

  if (!saved && !sent) {
    return jsonResponse(
      { error: "Mesazhi nuk mund të ruhej. Ju lutemi shkruani në Instagram: @estudenti.hub." },
      503
    );
  }

  return jsonResponse({
    success: true,
    message:
      "Mesazhi u pranua. Për përgjigje direkte, shkruani në Instagram: @estudenti.hub.",
  });
}

async function handleResourceLinks(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();

  const faculty = url.searchParams.get("faculty");
  const category = url.searchParams.get("category");
  const q = capSearchTerm(url.searchParams.get("q") || url.searchParams.get("search"));
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));
  const offset = (page - 1) * limit;

  const where = ["r.status = 'approved'"];
  const params = [];

  if (faculty) {
    where.push("r.faculty = ?");
    params.push(faculty.toUpperCase());
  }
  if (category && RESOURCE_CATEGORIES.includes(category)) {
    where.push("r.category = ?");
    params.push(category);
  }
  if (q) {
    const search = buildResourceSearchClause(q);
    where.push(search.clause);
    params.push(...search.params);
  }

  const [countRow, result] = await Promise.all([
    env.DB.prepare(
      `SELECT COUNT(*) AS total
       FROM resource_links r
       JOIN users u ON r.user_id = u.id
       WHERE ${where.join(" AND ")}`
    )
      .bind(...params)
      .first(),
    env.DB.prepare(
    `SELECT r.id, r.url, r.resolved_url, r.resolved_domain, r.was_shortened,
            r.title, r.description, r.category, r.faculty, r.subject,
            r.is_anonymous, r.created_at,
            TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) AS submitter_name
     FROM resource_links r
     JOIN users u ON r.user_id = u.id
     WHERE ${where.join(" AND ")}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all(),
  ]);

  const links = (result.results || []).map((link) => sanitizeResourceLinkForPublic(link));
  const total = Number(countRow?.total || 0);

  return jsonResponse({
    links,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      hasNextPage: offset + links.length < total,
    },
  });
}

async function handleSubmitResourceLink(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "resource_link", env);
  if (limited) return limited;

  const user = await getUserFromRequest(request, env);
  if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const titleCheck = validateMaterialTextField(body.title, "Titulli", { maxLen: 200 });
  if (!titleCheck.ok) return jsonResponse({ error: titleCheck.error }, 400);
  const subjectCheck = validateMaterialTextField(body.subject, "Lënda", { maxLen: 200, allowEmpty: true });
  if (!subjectCheck.ok) return jsonResponse({ error: subjectCheck.error }, 400);
  const title = titleCheck.value;
  const description = String(body.description || "").trim();
  const category = String(body.category || "").trim();
  const faculty = String(body.faculty || "").trim().toUpperCase().slice(0, 20);
  const subject = subjectCheck.value || "//";
  const isAnonymous = body.is_anonymous === true || body.is_anonymous === 1 ? 1 : 0;
  const rawUrl = String(body.url || "").trim();

  if (!title || !description || !faculty || !rawUrl) {
    return jsonResponse({ error: "Plotësoni të gjitha fushat e detyrueshme." }, 400);
  }
  if (description.length < 10 || description.length > 1000) {
    return jsonResponse({ error: "Përshkrimi duhet të jetë 10–1000 karaktere." }, 400);
  }
  if (!RESOURCE_CATEGORIES.includes(category)) {
    return jsonResponse({ error: "Kategoria nuk është e vlefshme." }, 400);
  }

  const resolved = await resolveResourceUrl(rawUrl);
  if (!resolved.ok) return jsonResponse({ error: resolved.error }, 400);

  const safeBrowsing = await checkSafeBrowsing(resolved.resolved_url, env);
  const safetyFlags = {
    was_shortened: Boolean(resolved.was_shortened),
    original_domain: extractDomainFromUrl(resolved.url),
    resolved_domain: resolved.resolved_domain,
    safe_browsing: safeBrowsing,
  };

  const insert = await env.DB.prepare(
    `INSERT INTO resource_links
      (user_id, url, resolved_url, resolved_domain, was_shortened, title, description,
       category, faculty, subject, is_anonymous, status, safety_flags)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,'pending',?)`
  )
    .bind(
      user.id,
      resolved.url,
      resolved.resolved_url,
      resolved.resolved_domain,
      resolved.was_shortened,
      title,
      description,
      category,
      faculty,
      subject,
      isAnonymous,
      JSON.stringify(safetyFlags)
    )
    .run();

  return jsonResponse({
    success: true,
    message:
      "Lidhja u dërgua për moderim. Do të shfaqet publikisht vetëm pas aprovimit.",
    id: insert.meta.last_row_id,
  });
}

function extractDomainFromUrl(urlString) {
  try {
    return new URL(urlString).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

async function handleModeratorResourceLinks(request, url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const status = url.searchParams.get("status") || "pending";
  const allowed = ["pending", "approved", "rejected", "all"];
  const filterStatus = allowed.includes(status) ? status : "pending";

  const where = filterStatus === "all" ? "1=1" : "r.status = ?";
  const params = filterStatus === "all" ? [] : [filterStatus];

  const result = await env.DB.prepare(
    `SELECT r.*,
            TRIM(COALESCE(u.name, '') || ' ' || COALESCE(u.surname, '')) AS submitter_name,
            u.email AS submitter_email
     FROM resource_links r
     JOIN users u ON r.user_id = u.id
     WHERE ${where}
     ORDER BY r.created_at DESC
     LIMIT 100`
  )
    .bind(...params)
    .all();

  const links = (result.results || []).map((link) => ({
    ...link,
    safety_flags: parseSafetyFlags(link.safety_flags),
  }));

  return jsonResponse({ links });
}

async function handleModerateResourceLink(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const decision = String(body.decision || "").trim();
  const rejectionReason = String(body.rejection_reason || "").trim();

  if (!Number.isFinite(id) || id <= 0) {
    return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  }
  if (!["approve", "reject"].includes(decision)) {
    return jsonResponse({ error: "Vendimi nuk është i vlefshëm." }, 400);
  }
  if (decision === "reject" && (rejectionReason.length < 5 || rejectionReason.length > 300)) {
    return jsonResponse({ error: "Jepni një arsye refuzimi (5–300 karaktere)." }, 400);
  }

  const link = await env.DB.prepare("SELECT * FROM resource_links WHERE id=?").bind(id).first();
  if (!link) return jsonResponse({ error: "Lidhja nuk u gjet." }, 404);
  if (link.status !== "pending") {
    return jsonResponse({ error: "Kjo lidhje është trajtuar tashmë." }, 400);
  }

  const status = decision === "approve" ? "approved" : "rejected";
  // Guarded like handleReviewMaterial: of two concurrent decisions, only the
  // first applies (and only it sends the owner an email).
  const update = await env.DB.prepare(
    `UPDATE resource_links
     SET status=?, rejection_reason=?, moderator_id=?, reviewed_at=datetime('now')
     WHERE id=? AND status = 'pending'`
  )
    .bind(status, decision === "reject" ? rejectionReason : null, user.id, id)
    .run();
  if (!Number(update.meta?.changes || 0)) {
    return jsonResponse({ error: "Kjo lidhje është trajtuar tashmë." }, 400);
  }

  // Best effort: the decision stands even if the email cannot be sent.
  try {
    const owner = await env.DB.prepare("SELECT email FROM users WHERE id = ?")
      .bind(link.user_id)
      .first();
    if (owner?.email) {
      const title = escapeHtml(link.title);
      const html =
        decision === "approve"
          ? `<p>Lidhja juaj <strong>${title}</strong> u aprovua dhe tani shfaqet te Burime shtesë. Faleminderit!</p>`
          : `<p>Lidhja juaj <strong>${title}</strong> nuk u aprovua.</p><p><strong>Arsyeja:</strong> ${escapeHtml(
              rejectionReason
            )}</p>`;
      await sendEmail(
        owner.email,
        decision === "approve" ? "Lidhja u aprovua — E-Studenti" : "Lidhja nuk u aprovua — E-Studenti",
        html,
        env,
        env.RESEND_CONTACT_FROM || env.RESEND_FROM || DEFAULT_RESEND_FROM
      );
    }
  } catch (error) {
    console.error("resource link notification failed", error);
  }

  return jsonResponse({ success: true, status });
}

// ── Erasmus+ ─────────────────────────────────────────────────────────────────

const ERASMUS_CALL_COLUMNS =
  "id, university, title, url, host, country, published_on, deadline, note, source, status, created_at, reviewed_at";

/**
 * The public Erasmus page: published calls from the past year, closed ones
 * included for two months so students see what each university offers, the
 * Erasmus Mundus catalogue, and when each was last read.
 */
async function handleErasmus(env) {
  if (!env.DB) return databaseUnavailableResponse();
  const [calls, programmes, sync] = await Promise.all([
    env.DB.prepare(
      `SELECT id, university, title, url, host, country, published_on, deadline, note
       FROM erasmus_calls
       WHERE status = 'published'
         AND (deadline IS NULL OR deadline >= date('now', '-60 days'))
         AND COALESCE(published_on, substr(created_at, 1, 10)) >= date('now', '-365 days')
       ORDER BY COALESCE(published_on, substr(created_at, 1, 10)) DESC, id DESC
       LIMIT 300`
    ).all(),
    env.DB.prepare("SELECT project_id, name, acronym, site_url FROM erasmus_programmes ORDER BY name LIMIT 500").all(),
    env.DB.prepare("SELECT source, last_ok_at FROM erasmus_sync").all(),
  ]);
  const lastOk = (rows) => rows.map((r) => r.last_ok_at).filter(Boolean).sort().at(-1) || null;
  const syncRows = sync.results || [];
  const response = jsonResponse({
    calls: calls.results || [],
    programmes: programmes.results || [],
    calls_checked_at: lastOk(syncRows.filter((r) => r.source !== "mundus")),
    programmes_checked_at: lastOk(syncRows.filter((r) => r.source === "mundus")),
  });
  response.headers.set("Cache-Control", "public, max-age=300");
  return response;
}

async function handleModeratorErasmus(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const [drafts, published, sync] = await Promise.all([
    env.DB.prepare(
      `SELECT ${ERASMUS_CALL_COLUMNS} FROM erasmus_calls WHERE status = 'draft'
       ORDER BY COALESCE(published_on, substr(created_at, 1, 10)) DESC, id DESC LIMIT 200`
    ).all(),
    env.DB.prepare(
      `SELECT ${ERASMUS_CALL_COLUMNS} FROM erasmus_calls WHERE status = 'published'
       ORDER BY COALESCE(reviewed_at, created_at) DESC LIMIT 100`
    ).all(),
    env.DB.prepare("SELECT source, last_run_at, last_ok_at, found, last_error FROM erasmus_sync ORDER BY source").all(),
  ]);
  return jsonResponse({ drafts: drafts.results || [], published: published.results || [], sync: sync.results || [] });
}

/**
 * The moderator's one action on calls. Without an id it adds a call (published
 * at once, from a site the sync cannot read); with an id and the call's fields
 * it corrects and sets its status; with an id and only a status it publishes,
 * dismisses or unpublishes it as it is.
 */
async function handleSaveErasmusCall(request, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const user = await getUserFromRequest(request, env);
  if (!user || !userIsModerator(user)) return jsonResponse({ error: "Unauthorized" }, 401);

  const body = await request.json().catch(() => ({}));
  const status = String(body.status || "published");
  if (!ERASMUS_STATUSES.includes(status)) return jsonResponse({ error: "Statusi nuk është i vlefshëm." }, 400);
  const id = body.id === undefined || body.id === null ? null : Number(body.id);
  if (id !== null && !(Number.isInteger(id) && id > 0)) return jsonResponse({ error: "ID i pavlefshëm." }, 400);
  const hasFields = body.title !== undefined || id === null;

  let call = null;
  if (hasFields) {
    const checked = validateErasmusCall(body);
    if ("error" in checked) return jsonResponse({ error: checked.error }, 400);
    call = checked.call;
  }

  if (id === null) {
    const insert = await env.DB.prepare(
      `INSERT OR IGNORE INTO erasmus_calls
        (fingerprint, source, university, title, url, host, country, published_on, deadline, note, status, moderator_id, reviewed_at)
       VALUES (?, 'manual', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(call.url, call.university, call.title, call.url, call.host, call.country, call.published_on, call.deadline, call.note, status, user.id)
      .run();
    if (!Number(insert.meta?.changes || 0)) {
      return jsonResponse({ error: "Kjo thirrje është shtuar tashmë. Gjeni dhe ndryshoni atë ekzistuese." }, 409);
    }
    return jsonResponse({ success: true, id: insert.meta.last_row_id });
  }

  const existing = await env.DB.prepare("SELECT id FROM erasmus_calls WHERE id = ?").bind(id).first();
  if (!existing) return jsonResponse({ error: "Thirrja nuk u gjet." }, 404);

  if (call) {
    await env.DB.prepare(
      `UPDATE erasmus_calls
       SET university = ?, title = ?, url = ?, host = ?, country = ?, published_on = ?, deadline = ?, note = ?,
           status = ?, moderator_id = ?, reviewed_at = datetime('now')
       WHERE id = ?`
    )
      .bind(call.university, call.title, call.url, call.host, call.country, call.published_on, call.deadline, call.note, status, user.id, id)
      .run();
  } else {
    await env.DB.prepare("UPDATE erasmus_calls SET status = ?, moderator_id = ?, reviewed_at = datetime('now') WHERE id = ?")
      .bind(status, user.id, id)
      .run();
  }
  return jsonResponse({ success: true, id });
}

/**
 * Streams a file from the media domain so previews are same-origin.
 *
 * Anonymous by necessity — previews work for logged-out visitors — so there is
 * no account to meter. Two things keep that from being an open, unbounded pipe
 * through the Worker: responses are served from the edge cache, which costs
 * neither a subrequest nor a database write, and a cold request is rate limited
 * by address.
 */
async function handleProxy(request, url, env) {
  const target = url.searchParams.get("url");
  if (!target) return jsonResponse({ error: "Missing url" }, 400);
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return jsonResponse({ error: "Invalid url" }, 400);
  }
  if (parsed.origin !== MEDIA_BASE || parsed.protocol !== "https:") {
    return jsonResponse({ error: "URL not allowed" }, 403);
  }

  // The media URL itself is the cache key, so a lookup happens before the
  // redirect walk. `caches` is absent under the unit-test runner.
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(parsed.toString(), { method: "GET" });
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const limited = await checkRateLimit(request, "proxy", env);
  if (limited) return limited;

  let current = parsed.toString();
  for (let hop = 0; hop < 3; hop += 1) {
    const res = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("Location");
      if (!location) return jsonResponse({ error: "Invalid redirect" }, 502);
      let next;
      try {
        next = new URL(location, current);
      } catch {
        return jsonResponse({ error: "Invalid redirect" }, 502);
      }
      if (next.origin !== MEDIA_BASE || next.protocol !== "https:") {
        return jsonResponse({ error: "URL not allowed" }, 403);
      }
      current = next.toString();
      continue;
    }
    const response = new Response(res.body, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        // The body is user-supplied and served from the API origin, which holds
        // the session cookie. If a browser ever renders it as a document it must
        // be inert: no scripts, unique opaque origin.
        "Content-Security-Policy": "sandbox; default-src 'none'",
      },
    });
    // Only successes are stored; an error page cached for five minutes would
    // outlast whatever caused it. put() consumes a body, hence the clone.
    if (cache && response.status === 200) {
      try {
        await cache.put(cacheKey, response.clone());
      } catch {
        // A response the cache refuses is still fine to return.
      }
    }
    return response;
  }
  return jsonResponse({ error: "Too many redirects" }, 502);
}

async function handleTrackView(request, env) {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "track_view", env);
  if (limited) return limited;
  const result = await trackMaterialEvent(request, env, "view");
  return jsonResponse(result);
}

async function handleTrackDownload(request, env) {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  if (!env.DB) return databaseUnavailableResponse();
  const limited = await checkRateLimit(request, "track_download", env);
  if (limited) return limited;
  const result = await trackMaterialEvent(request, env, "download");
  return jsonResponse(result);
}

async function handleRedirectMaterial(request, url, env, eventType) {
  if (request.method !== "GET") return jsonResponse({ error: "Method not allowed" }, 405);
  if (!env.DB) return databaseUnavailableResponse();

  const materialId = Number(url.searchParams.get("id"));
  if (!Number.isFinite(materialId) || materialId <= 0) {
    return jsonResponse({ error: "Invalid material id" }, 400);
  }

  const rateLimitKey = eventType === "view" ? "track_view" : "track_download";
  const limited = await checkRateLimit(request, rateLimitKey, env);
  if (limited) return limited;

  const material = await env.DB.prepare(
    "SELECT id, title, r2_url, file_key, file_type, status, user_id, storage FROM materials WHERE id = ?"
  )
    .bind(materialId)
    .first();
  if (!material) {
    return jsonResponse({ error: "Material not found" }, 404);
  }
  // Under review or rejected: only the owner and moderators may open the file.
  if (material.status !== "approved") {
    const viewer = await getUserFromRequest(request, env);
    const allowed =
      viewer && (Number(viewer.id) === Number(material.user_id) || userIsModerator(viewer));
    if (!allowed) return jsonResponse({ error: "Material not found" }, 404);
    if (material.storage === "pending" && env.PENDING_BUCKET) {
      return streamPrivateFile(env, material, eventType === "download");
    }
  }

  let targetUrl = String(material.r2_url || "");
  if (!isAllowedMediaUrl(targetUrl)) {
    const key = material.file_key || publicUrlToKey(targetUrl);
    if (!key || key.includes("..")) {
      return jsonResponse({ error: "Material not found" }, 404);
    }
    targetUrl = keyToPublicUrl(key);
  }
  if (!isAllowedMediaUrl(targetUrl)) {
    return jsonResponse({ error: "Material not found" }, 404);
  }

  await trackMaterialEventById(request, env, eventType, materialId);
  return Response.redirect(targetUrl, 302);
}

/**
 * A file that is not public, streamed to its owner or the moderator. It comes
 * from the API origin, which holds the session cookie, so it is served inert:
 * sandboxed, never sniffed, never cached.
 */
async function streamPrivateFile(env, material, asDownload) {
  const key = materialFileKey(material);
  const object = key ? await env.PENDING_BUCKET.get(key) : null;
  if (!object) return jsonResponse({ error: "Material not found" }, 404);
  const name = `${sanitizeFilename(material.title || "material")}.${material.file_type || extFromKey(key)}`;
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType || contentTypeForExtension(material.file_type),
      "Content-Disposition": `${asDownload ? "attachment" : "inline"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}

async function handleViewMaterial(request, url, env) {
  return handleRedirectMaterial(request, url, env, "view");
}

async function handleDownloadMaterial(request, url, env) {
  return handleRedirectMaterial(request, url, env, "download");
}

async function handleSiteStatistics(url, env) {
  if (!env.DB) return databaseUnavailableResponse();
  const period = url.searchParams.get("period") || "7d";
  const payload = await loadSiteStats(env, period);
  return jsonResponse(payload);
}

/** Days of view/download events kept; the longest statistics window is 365. */
const STAT_EVENT_RETENTION_DAYS = 400;

/**
 * Hourly housekeeping. Rate-limit counters, verification codes and per-visitor
 * stat events are written on every request and would otherwise grow forever.
 */
async function pruneExpiredRows(env) {
  const now = Math.floor(Date.now() / 1000);
  const statements = [
    ["DELETE FROM rate_limits WHERE reset_at < ?", [now]],
    ["DELETE FROM verification_codes WHERE expires_at < ?", [new Date().toISOString()]],
    ["DELETE FROM search_misses WHERE last_seen < datetime('now', '-180 days')", []],
    ["DELETE FROM worker_errors WHERE hour < ?", [utcHour(new Date(Date.now() - 30 * 86400_000))]],
    [
      `DELETE FROM material_stat_events WHERE created_at < datetime('now', '-${STAT_EVENT_RETENTION_DAYS} days')`,
      [],
    ],
  ];
  for (const [sql, params] of statements) {
    try {
      await env.DB.prepare(sql).bind(...params).run();
    } catch (error) {
      console.error("prune failed", sql, error);
    }
  }
}

const POST_ONLY_ACTIONS = new Set([
  "register",
  "verify",
  "login",
  "logout",
  "contact",
  "upload",
  "edit",
  "report",
  "resolve-report",
  "delete-material",
  "rekey-materials",
  "review-material",
  "retype-materials",
  "unpublish-material",
  "set-user-trust",
  "check-duplicates",
  "rename-subject",
  "delete-contact-message",
  "delete-account",
  "submit-resource-link",
  "moderate-resource-link",
  "create-request",
  "vote-request",
  "remove-request",
  "follow-subject",
  "unsubscribe-digest",
  "passkey-register-options",
  "passkey-register",
  "delete-passkey",
  "passkey-login",
  "dismiss-search-miss",
  "rate-material",
  "track-view",
  "track-download",
  "save-erasmus-call",
]);

const worker = {
  async scheduled(_event, env, ctx) {
    if (!env.DB) return;
    ctx.waitUntil(refreshSiteStats(env));
    ctx.waitUntil(pruneExpiredRows(env));
    ctx.waitUntil(triggerRebuildIfDue(env));
    ctx.waitUntil(sendReportAlerts(env));
    ctx.waitUntil(sendErrorAlert(env));
    ctx.waitUntil(sendSubjectDigest(env).catch((error) => console.error("digest failed", error)));
  },

  async fetch(request, env, ctx) {
    if (!isAllowedOrigin(request, env)) {
      return withCors(jsonResponse({ error: "Origin not allowed" }, 403), request, env);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const action = url.searchParams.get("action") || "materials";
    const accountActions = [
      "register",
      "verify",
      "login",
      "me",
      "material",
      "upload",
      "edit",
      "reports",
      "resolve-report",
      "moderator-materials",
      "delete-material",
      "rekey-materials",
      "review-material",
      "retype-materials",
      "unpublish-material",
      "set-user-trust",
      "check-duplicates",
      "subject-admin",
      "rename-subject",
      "contact-messages",
      "delete-contact-message",
      "export-account",
      "delete-account",
      "submit-resource-link",
      "moderator-resource-links",
      "moderate-resource-link",
      "create-request",
      "vote-request",
      "remove-request",
      "follow-subject",
      "my-follows",
      "passkey-register-options",
      "passkey-register",
      "passkeys",
      "delete-passkey",
      "search-misses",
      "dismiss-search-miss",
      "low-rated",
      "moderator-erasmus",
      "save-erasmus-call",
    ];
    const publicActions = [
      "materials",
      "material-public",
      "subjects",
      "subject-public",
      "resource-links",
      "contributors",
      "proxy",
      "register",
      "verify",
      "login",
      "contact",
      "get",
      "logout",
      "report",
      "track-view",
      "track-download",
      "view-material",
      "download-material",
      "site-statistics",
      "me",
      "requests",
      "unsubscribe-digest",
      "passkey-login",
      "material-rating",
      "rate-material",
      "erasmus",
    ];

    // Actions that change state are POST only. The session cookie is SameSite=Lax,
    // which browsers still send on a cross-site top-level GET navigation, and
    // such a request carries no Origin header — so a GET must never act.
    if (POST_ONLY_ACTIONS.has(action) && request.method !== "POST") {
      return withCors(jsonResponse({ error: "Method not allowed" }, 405), request, env);
    }

    try {
      if (accountActions.includes(action) && !env.DB) {
        return withCors(databaseUnavailableResponse(), request, env);
      }

      // Without a signing secret every token fails to verify and codes hash to a
      // known value; say so in the logs instead of failing obscurely.
      if ((accountActions.includes(action) || action === "logout") && !env.JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return withCors(
          jsonResponse({ error: "Shërbimi nuk është konfiguruar siç duhet." }, 503),
          request,
          env
        );
      }

      if (!publicActions.includes(action)) {
        const user = await getUserFromRequest(request, env);
        if (!user) {
          return withCors(jsonResponse({ error: "Unauthorized" }, 401), request, env);
        }
      }

      let response;
      switch (action) {
        case "materials":
        case "get":
          response = await handleMaterials(request, url, env);
          break;
        case "material-public":
          response = await handlePublicMaterial(url, env);
          break;
        case "contributors":
          response = await handleContributors(env);
          break;
        case "register":
          response = await handleRegister(request, env);
          break;
        case "verify":
          response = await handleVerify(request, env);
          break;
        case "login":
          response = await handleLogin(request, env);
          break;
        case "contact":
          response = await handleContact(request, env);
          break;
        case "upload":
          response = await handleUpload(request, env);
          break;
        case "edit":
          response = await handleEdit(request, url, env);
          break;
        case "material":
          response = await handleMaterial(request, url, env);
          break;
        case "proxy":
          response = await handleProxy(request, url, env);
          break;
        case "me":
          response = await handleMe(request, env);
          break;
        case "logout":
          response = await handleLogout(request, env);
          break;
        case "report":
          response = await handleReport(request, env, ctx);
          break;
        case "reports":
          response = await handleReports(request, env);
          break;
        case "resolve-report":
          response = await handleResolveReport(request, env);
          break;
        case "moderator-materials":
          response = await handleModeratorMaterials(request, url, env);
          break;
        case "delete-material":
          response = await handleDeleteMaterial(request, env);
          break;
        case "subjects":
          response = await handleSubjects(url, env);
          break;
        case "subject-public":
          response = await handleSubjectPublic(url, env);
          break;
        case "subject-admin":
          response = await handleSubjectAdmin(request, env);
          break;
        case "rename-subject":
          response = await handleRenameSubject(request, env);
          break;
        case "check-duplicates":
          response = await handleCheckDuplicates(request, env);
          break;
        case "contact-messages":
          response = await handleContactMessages(request, url, env);
          break;
        case "delete-contact-message":
          response = await handleDeleteContactMessage(request, env);
          break;
        case "export-account":
          response = await handleExportAccount(request, env);
          break;
        case "delete-account":
          response = await handleDeleteAccount(request, env);
          break;
        case "unpublish-material":
          response = await handleUnpublishMaterial(request, env);
          break;
        case "set-user-trust":
          response = await handleSetUserTrust(request, env);
          break;
        case "review-material":
          response = await handleReviewMaterial(request, env);
          break;
        case "retype-materials":
          response = await handleRetypeMaterials(request, env);
          break;
        case "rekey-materials":
          response = await handleRekeyMaterials(request, env);
          break;
        case "resource-links":
          response = await handleResourceLinks(request, url, env);
          break;
        case "submit-resource-link":
          response = await handleSubmitResourceLink(request, env);
          break;
        case "moderator-resource-links":
          response = await handleModeratorResourceLinks(request, url, env);
          break;
        case "moderate-resource-link":
          response = await handleModerateResourceLink(request, env);
          break;
        case "track-view":
          response = await handleTrackView(request, env);
          break;
        case "track-download":
          response = await handleTrackDownload(request, env);
          break;
        case "view-material":
          response = await handleViewMaterial(request, url, env);
          break;
        case "download-material":
          response = await handleDownloadMaterial(request, url, env);
          break;
        case "requests":
          response = await handleRequests(request, url, env);
          break;
        case "create-request":
          response = await handleCreateRequest(request, env);
          break;
        case "vote-request":
          response = await handleVoteRequest(request, env);
          break;
        case "remove-request":
          response = await handleRemoveRequest(request, env);
          break;
        case "follow-subject":
          response = await handleFollowSubject(request, env);
          break;
        case "my-follows":
          response = await handleMyFollows(request, env);
          break;
        case "unsubscribe-digest":
          response = await handleUnsubscribeDigest(request, env);
          break;
        case "passkey-register-options":
          response = await handlePasskeyRegisterOptions(request, env);
          break;
        case "passkey-register":
          response = await handlePasskeyRegister(request, env);
          break;
        case "passkeys":
          response = await handlePasskeys(request, env);
          break;
        case "delete-passkey":
          response = await handleDeletePasskey(request, env);
          break;
        case "passkey-login":
          response = await handlePasskeyLogin(request, env);
          break;
        case "search-misses":
          response = await handleSearchMisses(request, env);
          break;
        case "dismiss-search-miss":
          response = await handleDismissSearchMiss(request, env);
          break;
        case "material-rating":
          response = await handleMaterialRating(request, url, env);
          break;
        case "rate-material":
          response = await handleRateMaterial(request, env);
          break;
        case "low-rated":
          response = await handleLowRated(request, env);
          break;
        case "site-statistics":
          response = await handleSiteStatistics(url, env);
          break;
        case "erasmus":
          response = await handleErasmus(env);
          break;
        case "moderator-erasmus":
          response = await handleModeratorErasmus(request, env);
          break;
        case "save-erasmus-call":
          response = await handleSaveErasmusCall(request, env);
          break;
        default:
          response = jsonResponse({ error: "Invalid action" }, 400);
      }
      return withCors(response, request, env);
    } catch (error) {
      console.error(error);
      if (env.DB) {
        const counted = recordWorkerError(env, action, error);
        if (ctx?.waitUntil) ctx.waitUntil(counted);
        else await counted;
      }
      return withCors(
        jsonResponse({ error: "Ndodhi një gabim i brendshëm." }, 500),
        request,
        env
      );
    }
  },
};

export default worker;

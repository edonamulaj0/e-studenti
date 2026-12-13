"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Pencil, Plus, XCircle } from "lucide-react";
import { WORKER_URL } from "../../lib/worker-url";
import { ERASMUS_COUNTRY_LABELS, ERASMUS_SOURCES, formatDay } from "../../lib/erasmus";
import { DEFAULT_UNIVERSITY, UNIVERSITIES, universityName } from "../../lib/placement";
import { useT } from "../../components/Preferences";

const FIELDS = ["university", "title", "url", "host", "country", "published_on", "deadline", "note"];
const blank = { university: DEFAULT_UNIVERSITY, title: "", url: "", host: "", country: "", published_on: "", deadline: "", note: "" };
const toForm = (call) => Object.fromEntries(FIELDS.map((f) => [f, call?.[f] ?? blank[f]]));
const sourceUniversity = (id) => ERASMUS_SOURCES.find((s) => s.id === id)?.university;

async function fetchModeratorErasmus() {
  const res = await fetch(`${WORKER_URL}/?action=moderator-erasmus`, { credentials: "include" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Lista nuk u ngarkua.");
  return body;
}

/** The fields of one call, as the moderator reviews, corrects or writes it. */
function CallEditor({ initial, submitLabel, onSubmit, onDismiss, busy }) {
  const t = useT();
  const [form, setForm] = useState(() => toForm(initial));
  const set = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }));
  const input = "input-srh py-2 text-sm";

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Universiteti")}
          <select value={form.university} onChange={set("university")} className={input} required>
            {UNIVERSITIES.map((u) => (
              <option key={u.slug} value={u.slug}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Lidhja e thirrjes")}
          <input type="url" value={form.url} onChange={set("url")} className={input} required placeholder="https://" />
        </label>
      </div>
      <label className="grid gap-1 text-xs font-semibold text-gray-600">
        {t("Titulli")}
        <input value={form.title} onChange={set("title")} className={input} required minLength={5} maxLength={300} />
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Universiteti pritës")}
          <input value={form.host} onChange={set("host")} className={input} maxLength={150} placeholder="p.sh. University of Vechta" />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Vendi")}
          <input value={form.country} onChange={set("country")} className={input} maxLength={60} list="erasmus-countries" />
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Publikuar më")}
          <input type="date" value={form.published_on} onChange={set("published_on")} className={input} />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Afati")}
          <input type="date" value={form.deadline} onChange={set("deadline")} className={input} />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-gray-600">
          {t("Shënim (opsional)")}
          <input value={form.note} onChange={set("note")} className={input} maxLength={200} placeholder="p.sh. 2 vende" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          {t(submitLabel)}
        </button>
        {onDismiss && (
          <button
            type="button"
            disabled={busy}
            onClick={onDismiss}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" aria-hidden />
            {t("Hidhe poshtë")}
          </button>
        )}
      </div>
    </form>
  );
}

function SyncStatus({ sync }) {
  const t = useT();
  const byId = new Map(sync.map((row) => [row.source, row]));
  const ids = [...ERASMUS_SOURCES.map((s) => s.id), "mundus"];
  return (
    <details className="mb-6 rounded-2xl border border-gray-200 bg-surface p-4" open={sync.some((r) => r.last_error)}>
      <summary className="cursor-pointer text-sm font-bold text-navy-900">
        {t("Burimet që lexohen automatikisht")}
        {sync.some((r) => r.last_error) && (
          <span className="ml-2 rounded-full bg-warning-amber/20 px-2 py-0.5 text-xs text-warning-text">
            {t("{n} me problem", { n: sync.filter((r) => r.last_error).length })}
          </span>
        )}
      </summary>
      <ul className="mt-3 grid gap-2 text-sm">
        {ids.map((id) => {
          const row = byId.get(id);
          const name = id === "mundus" ? "Erasmus Mundus" : universityName(sourceUniversity(id)) || id;
          return (
            <li key={id} className="flex flex-wrap items-baseline justify-between gap-2 border-t border-gray-100 pt-2">
              <span className="font-semibold text-navy-900">{name}</span>
              {!row ? (
                <span className="text-gray-500">{t("Ende pa u lexuar")}</span>
              ) : row.last_error ? (
                <span className="inline-flex items-center gap-1 text-warning-text">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                  {row.last_error}
                  {row.last_ok_at && ` · ${t("e fundit me sukses {date}", { date: formatDay(row.last_ok_at) })}`}
                </span>
              ) : (
                <span className="text-gray-500">
                  {t("{n} njoftime · {date}", { n: row.found, date: formatDay(row.last_ok_at) })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        {t("Lexohen çdo mëngjes. UP, UBT dhe universitetet e tjera shtohen me dorë më poshtë.")}
      </p>
    </details>
  );
}

/**
 * Erasmus+ calls: drafts the daily sync found on universities' sites, to
 * publish (corrected if needed) or dismiss; calls added by hand from sites the
 * sync cannot read; and what is on the public page now.
 */
export default function ErasmusPanel({ onCountChange }) {
  const t = useT();
  const [data, setData] = useState({ drafts: [], published: [], sync: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const show = useCallback(
    (body) => {
      setData({ drafts: body.drafts || [], published: body.published || [], sync: body.sync || [] });
      onCountChange?.((body.drafts || []).length);
    },
    [onCountChange]
  );

  // Loading starts true; a reload after a save keeps the list on screen.
  const load = useCallback(() => fetchModeratorErasmus().then(show), [show]);

  useEffect(() => {
    fetchModeratorErasmus()
      .then(show)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [show]);

  const save = async (body, key, done) => {
    setError("");
    setNotice("");
    setBusyId(key);
    try {
      const res = await fetch(`${WORKER_URL}/?action=save-erasmus-call`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || "Ruajtja dështoi.");
      setNotice(done);
      setEditingId(null);
      await load();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data.sync.length && !data.drafts.length) {
    return <div className="h-40 animate-pulse rounded-2xl bg-surface" role="status" aria-busy="true" />;
  }

  return (
    <>
      <datalist id="erasmus-countries">
        {ERASMUS_COUNTRY_LABELS.map((label) => (
          <option key={label} value={label} />
        ))}
      </datalist>

      <SyncStatus sync={data.sync} />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl border border-burgundy-600/20 bg-burgundy-50 p-3 text-sm font-semibold text-burgundy-600">
          {t(error)}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-2xl border border-success-green/30 bg-success-green/10 p-3 text-sm font-semibold text-success-text">
          {t(notice)}
        </p>
      )}

      <div className="mb-8">
        {adding ? (
          <div className="rounded-2xl border border-gray-200 bg-surface p-5">
            <h2 className="mb-1 font-bold text-navy-900">{t("Shto një thirrje")}</h2>
            <p className="mb-4 text-sm text-gray-600">
              {t("Për thirrjet nga UP, UBT (Facebook) ose universitete që nuk lexohen automatikisht. Publikohet menjëherë.")}
            </p>
            <CallEditor
              key={formKey}
              initial={blank}
              submitLabel="Publiko"
              busy={busyId === "new"}
              onSubmit={async (form) => {
                if (await save({ ...form, status: "published" }, "new", "Thirrja u publikua.")) {
                  setFormKey((k) => k + 1);
                  setAdding(false);
                }
              }}
              onDismiss={() => setAdding(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {t("Shto një thirrje")}
          </button>
        )}
      </div>

      <h2 className="mb-1 text-lg font-bold text-navy-900">
        {t("Në pritje")} ({data.drafts.length})
      </h2>
      <p className="mb-4 text-sm text-gray-600">
        {t("Gjetur automatikisht. Kontrolloni thirrjen, plotësoni afatin dhe universitetin pritës nëse mungojnë, pastaj publikojeni.")}
      </p>
      {data.drafts.length === 0 ? (
        <p className="mb-10 rounded-2xl border border-gray-200 bg-surface p-6 text-center text-gray-600">
          {t("Asnjë thirrje në pritje.")}
        </p>
      ) : (
        <ul className="mb-10 grid gap-4">
          {data.drafts.map((draft) => (
            <li key={draft.id} className="rounded-2xl border border-gray-200 bg-surface p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-gray-500">
                <span>
                  {universityName(draft.university)}
                  {draft.published_on && ` · ${formatDay(draft.published_on)}`}
                </span>
                <a href={draft.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-burgundy-600 hover:underline">
                  {t("Hap faqen")}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
              <CallEditor
                initial={draft}
                submitLabel="Publiko"
                busy={busyId === draft.id}
                onSubmit={(form) => save({ ...form, id: draft.id, status: "published" }, draft.id, "Thirrja u publikua.")}
                onDismiss={() => save({ id: draft.id, status: "dismissed" }, draft.id, "Thirrja u hodh poshtë.")}
              />
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-4 text-lg font-bold text-navy-900">
        {t("Në faqe")} ({data.published.length})
      </h2>
      {data.published.length === 0 ? (
        <p className="rounded-2xl border border-gray-200 bg-surface p-6 text-center text-gray-600">{t("Asnjë thirrje e publikuar.")}</p>
      ) : (
        <ul className="grid gap-2">
          {data.published.map((call) => (
            <li key={call.id} className="rounded-2xl border border-gray-200 bg-surface p-4">
              {editingId === call.id ? (
                <CallEditor
                  initial={call}
                  submitLabel="Ruaj"
                  busy={busyId === call.id}
                  onSubmit={(form) => save({ ...form, id: call.id, status: "published" }, call.id, "Ndryshimet u ruajtën.")}
                  onDismiss={() => setEditingId(null)}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">{call.host || call.title}</p>
                    <p className="text-xs text-gray-500">
                      {universityName(call.university)}
                      {call.deadline ? ` · ${t("Afati: {date}", { date: formatDay(call.deadline) })}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(call.id)}
                      className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 hover:text-navy-900"
                      aria-label={t("Ndrysho")}
                      title={t("Ndrysho")}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === call.id}
                      onClick={() => save({ id: call.id, status: "dismissed" }, call.id, "Thirrja u hoq nga faqja.")}
                      className="rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      {t("Hiqe nga faqja")}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

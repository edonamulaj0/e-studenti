"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  FileText,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Layers,
  Link2,
  Mail,
  PackageCheck,
  BookOpen,
  EyeOff,
  ShieldOff,
  BadgeCheck,
  Tags,
  Fingerprint,
  SearchX,
  ThumbsDown,
  Globe,
} from "lucide-react";
import { WORKER_URL, materialViewUrl } from "../../lib/worker-url";
import { safeHref } from "../../lib/file-preview";
import { matchesSearch } from "../../lib/search-text";
import RetypePanel from "./RetypePanel";
import PasskeysPanel from "./PasskeysPanel";
import SearchMissesPanel from "./SearchMissesPanel";
import LowRatedPanel from "./LowRatedPanel";
import ErasmusPanel from "./ErasmusPanel";
import { fetchCurrentUser } from "../../lib/auth";
import { getFacultyName } from "../../lib/material-options";
import { universityShort } from "../../lib/placement";
import { getResourceCategoryLabel } from "../../lib/resource-options";
import { useT } from "../../components/Preferences";
import AdminShell from "./AdminShell";
import { BTN, INPUT, Badge, Card, EmptyState, LoadingRows, Meta, Notice, joinMeta } from "./admin-ui";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("sq-AL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ModerimPage() {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(() => {
    const t = searchParams.get("tab");
    if (t === "materialet") return "materialet";
    if (t === "burime") return "burime";
    if (t === "pritje") return "pritje";
    if (t === "mesazhe") return "mesazhe";
    if (t === "lendet") return "lendet";
    if (t === "kategorite") return "kategorite";
    if (t === "siguria") return "siguria";
    if (t === "kerkimet") return "kerkimet";
    if (t === "vleresimet") return "vleresimet";
    if (t === "erasmus") return "erasmus";
    return "raportet";
  });
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState(null);
  // Bumped by "Rifresko" so a panel that loads its own data starts again.
  const [panelKey, setPanelKey] = useState(0);
  const [globalError, setGlobalError] = useState("");

  // ── Reports ────────────────────────────────────────────────────────────
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [resolving, setResolving] = useState(null);

  // ── Materials ──────────────────────────────────────────────────────────
  const [materials, setMaterials] = useState([]);
  const [materialsTotal, setMaterialsTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // ── Resource links ─────────────────────────────────────────────────────
  const [resourceLinks, setResourceLinks] = useState([]);
  const [resourceLinksLoading, setResourceLinksLoading] = useState(false);
  const [moderatingLinkId, setModeratingLinkId] = useState(null);
  const [rejectReasons, setRejectReasons] = useState({});

  // ── Review queue ───────────────────────────────────────────────────────
  const [pending, setPending] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [pendingReasons, setPendingReasons] = useState({});

  // ── Contact messages ───────────────────────────────────────────────────
  const [messages, setMessages] = useState([]);
  const [messagesTotal, setMessagesTotal] = useState(0);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [confirmDeleteMessageId, setConfirmDeleteMessageId] = useState(null);

  // ── Flagged files and uploader trust ───────────────────────────────────
  const [flagThreshold, setFlagThreshold] = useState(3);
  const [unpublishingId, setUnpublishingId] = useState(null);

  // ── Subjects ───────────────────────────────────────────────────────────
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState("");
  const [renaming, setRenaming] = useState(null);
  const [renameTo, setRenameTo] = useState("");

  // ── Erasmus: drafts waiting, counted on the tab ─────────────────────────
  const [erasmusDrafts, setErasmusDrafts] = useState(0);

  const LIMIT = 50;
  const totalPages = Math.max(1, Math.ceil(materialsTotal / LIMIT));

  const loadResourceLinks = useCallback(async () => {
    setResourceLinksLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=moderator-resource-links&status=pending`, {
        credentials: "include",
      });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setResourceLinks(data.links || []);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setResourceLinksLoading(false);
    }
  }, [router]);

  const loadPending = useCallback(async () => {
    setPendingLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=moderator-materials&status=pending`, {
        credentials: "include",
      });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setPending(data.materials || []);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setPendingLoading(false);
    }
  }, [router]);

  const loadMessages = useCallback(async () => {
    setMessagesLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=contact-messages`, { credentials: "include" });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setMessages(data.messages || []);
      setMessagesTotal(data.total || 0);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setMessagesLoading(false);
    }
  }, [router]);

  const deleteMessage = async (id) => {
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=delete-contact-message`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Fshirja dështoi.");
      setMessages((current) => current.filter((item) => item.id !== id));
      setMessagesTotal((total) => Math.max(0, total - 1));
      setConfirmDeleteMessageId(null);
    } catch (err) {
      setGlobalError(err.message || "Fshirja dështoi.");
    }
  };

  const reviewMaterial = async (id, decision) => {
    setReviewingId(id);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=review-material`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, decision, reason: pendingReasons[id] || "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Veprimi dështoi.");
      setPending((current) => current.filter((item) => item.id !== id));
      setPendingReasons((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch (err) {
      setGlobalError(err.message || "Veprimi dështoi.");
    } finally {
      setReviewingId(null);
    }
  };

  const moderateResourceLink = async (id, decision) => {
    setModeratingLinkId(id);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=moderate-resource-link`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          decision,
          rejection_reason: rejectReasons[id] || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Veprimi dështoi.");
      setResourceLinks((current) => current.filter((link) => link.id !== id));
      setRejectReasons((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch (err) {
      setGlobalError(err.message || "Veprimi dështoi.");
    } finally {
      setModeratingLinkId(null);
    }
  };

  // ── Load reports when tab is active ───────────────────────────────────
  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=reports`, { credentials: "include" });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setReports(data.reports || []);
      if (data.flag_threshold) setFlagThreshold(data.flag_threshold);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setReportsLoading(false);
    }
  }, [router]);

  const loadSubjects = useCallback(async () => {
    setSubjectsLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=subject-admin`, { credentials: "include" });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setSubjects(data.subjects || []);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setSubjectsLoading(false);
    }
  }, [router]);

  const renameSubject = async (subject) => {
    const to = renameTo.trim();
    if (!to) return;
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=rename-subject`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ university: subject.university, faculty: subject.faculty, key: subject.key, to }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Riemërtimi dështoi.");
      setRenaming(null);
      setRenameTo("");
      loadSubjects();
    } catch (err) {
      setGlobalError(err.message || "Riemërtimi dështoi.");
    }
  };

  const unpublish = async (materialId) => {
    setUnpublishingId(materialId);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=unpublish-material`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: materialId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Veprimi dështoi.");
      setReports((prev) =>
        prev.map((r) => (r.material_id === materialId ? { ...r, material_status: "pending" } : r))
      );
      loadPending();
    } catch (err) {
      setGlobalError(err.message || "Veprimi dështoi.");
    } finally {
      setUnpublishingId(null);
    }
  };

  const setTrust = async (userId, revoked) => {
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=set-user-trust`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, revoked }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Veprimi dështoi.");
      setMaterials((prev) =>
        prev.map((m) => (m.uploader_id === userId ? { ...m, uploader_trust_revoked: revoked ? 1 : 0 } : m))
      );
    } catch (err) {
      setGlobalError(err.message || "Veprimi dështoi.");
    }
  };

  // ── Load materials when tab is active ─────────────────────────────────
  const loadMaterials = useCallback(async (p) => {
    setMaterialsLoading(true);
    setGlobalError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=moderator-materials&page=${p}`, {
        credentials: "include",
      });
      if (res.status === 401) { router.push("/llogaria/hyr"); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
      setMaterials(data.materials || []);
      setMaterialsTotal(data.total || 0);
    } catch (err) {
      setGlobalError(err.message || "Ngarkimi dështoi.");
    } finally {
      setMaterialsLoading(false);
    }
  }, [router]);

  // Each tab loads its data when it is opened.
  const loadTab = useCallback((which, materialsPage) => {
    if (which === "raportet") loadReports();
    if (which === "materialet") { setSearch(""); loadMaterials(materialsPage); }
    if (which === "burime") loadResourceLinks();
    if (which === "pritje") loadPending();
    if (which === "mesazhe") loadMessages();
    if (which === "lendet") loadSubjects();
  }, [loadReports, loadMaterials, loadResourceLinks, loadPending, loadMessages, loadSubjects]);

  const openTab = (next) => {
    if (next === tab) return;
    setTab(next);
    // Keep the section in the address, so a reload or a shared link opens it.
    window.history.replaceState(null, "", next === "raportet" ? window.location.pathname : `?tab=${next}`);
    if (ready) loadTab(next, page);
  };

  const goToPage = (next) => {
    setPage(next);
    loadMaterials(next);
  };

  // ── Auth guard, then the first tab and the counts shown on other tabs ──
  const [initialTab] = useState(tab);
  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser().then((user) => {
      if (cancelled) return;
      if (!user) { router.push("/llogaria/hyr"); return; }
      if (!user.is_moderator) { router.push("/"); return; }
      setMe(user);
      setReady(true);
      loadTab(initialTab, 1);
      if (initialTab !== "pritje") loadPending();
      if (initialTab !== "mesazhe") loadMessages();
      if (initialTab !== "erasmus") {
        fetch(`${WORKER_URL}/?action=moderator-erasmus`, { credentials: "include" })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => data && setErasmusDrafts((data.drafts || []).length))
          .catch(() => {});
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router, initialTab, loadTab, loadPending, loadMessages]);

  // ── Resolve report ─────────────────────────────────────────────────────
  const resolve = async (reportId, action) => {
    setResolving(reportId);
    try {
      const res = await fetch(`${WORKER_URL}/?action=resolve-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ report_id: reportId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Veprimi dështoi.");
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      setGlobalError(err.message || "Veprimi dështoi.");
    } finally {
      setResolving(null);
    }
  };

  const resolveMaterialReports = async (items, action) => {
    for (const report of items) {
      // One at a time: a file has only a few reports, and the alert bookkeeping stays consistent.
      await resolve(report.id, action);
    }
  };

  // ── Delete material ────────────────────────────────────────────────────
  const deleteMaterial = async (id) => {
    setDeletingId(id);
    try {
      const res = await fetch(`${WORKER_URL}/?action=delete-material`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Fshirja dështoi.");
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      setMaterialsTotal((n) => n - 1);
      setConfirmDeleteId(null);
    } catch (err) {
      setGlobalError(err.message || "Fshirja dështoi.");
    } finally {
      setDeletingId(null);
    }
  };

  // ── Client-side search filter ──────────────────────────────────────────
  const filtered = search.trim()
    ? materials.filter((m) => {
        return matchesSearch(
          search,
          m.title,
          m.subject,
          m.type,
          m.uploader_email,
          `${m.uploader_name || ""} ${m.uploader_surname || ""}`
        );
      })
    : materials;

  // Reports grouped by file, the most-reported first (the Worker sorts them so).
  const reportGroups = [];
  for (const r of reports) {
    let group = reportGroups.find((g) => g.material_id === r.material_id);
    if (!group) {
      group = { material_id: r.material_id, first: r, items: [] };
      reportGroups.push(group);
    }
    group.items.push(r);
  }

  const shownSubjects = subjectFilter.trim()
    ? subjects.filter((s) => matchesSearch(subjectFilter, s.name))
    : subjects;

  // ── Sections, grouped by purpose ───────────────────────────────────────
  const groups = [
    {
      label: "Radha e punës",
      items: [
        { key: "pritje", label: "Në pritje", icon: PackageCheck, count: pending.length, attention: true, description: "Ngarkimet e reja që presin aprovim para se të publikohen." },
        { key: "raportet", label: "Raportet", icon: ShieldAlert, count: reportGroups.length, attention: true, description: "Materialet e raportuara nga studentët, të renditura sipas sa persona i raportuan." },
        { key: "burime", label: "Burime", icon: Link2, count: resourceLinks.length, attention: true, description: "Lidhjet e dërguara nga studentët që presin shqyrtim." },
        { key: "erasmus", label: "Erasmus", icon: Globe, count: erasmusDrafts, attention: true, description: "Thirrjet e gjetura nga kontrolli i përditshëm dhe ato që shtoni vetë." },
        { key: "mesazhe", label: "Mesazhe", icon: Mail, count: messagesTotal, description: "Mesazhet nga formulari i kontaktit." },
      ],
    },
    {
      label: "Përmbajtja",
      items: [
        { key: "materialet", label: "Materialet", icon: Layers, count: materialsTotal, description: "Të gjitha materialet e platformës." },
        { key: "lendet", label: "Lëndët", icon: BookOpen, description: "Lëndët shkruhen me dorë, kështu që e njëjta lëndë mund të ketë disa shkrime. Riemërto një lëndë për të bashkuar të gjitha shkrimet e saj nën një emër." },
        { key: "kategorite", label: "Kategoritë", icon: Tags },
      ],
    },
    {
      label: "Cilësia",
      items: [
        { key: "kerkimet", label: "Kërkimet", icon: SearchX },
        { key: "vleresimet", label: "Vlerësimet", icon: ThumbsDown },
      ],
    },
    {
      label: "Llogaria",
      items: [{ key: "siguria", label: "Siguria", icon: Fingerprint }],
    },
  ];

  const PANEL_TABS = ["kategorite", "siguria", "kerkimet", "erasmus", "vleresimet"];
  const refreshing =
    (tab === "pritje" && pendingLoading) ||
    (tab === "raportet" && reportsLoading) ||
    (tab === "burime" && resourceLinksLoading) ||
    (tab === "mesazhe" && messagesLoading) ||
    (tab === "materialet" && materialsLoading) ||
    (tab === "lendet" && subjectsLoading);
  const refresh = () => {
    if (PANEL_TABS.includes(tab)) setPanelKey((k) => k + 1);
    else loadTab(tab, page);
  };

  return (
    <AdminShell groups={groups} active={tab} onSelect={openTab} user={me} onRefresh={ready ? refresh : null} refreshing={refreshing}>
      {globalError && <Notice>{t(globalError)}</Notice>}

      {!ready ? (
        <LoadingRows count={3} />
      ) : (
        <>
          {/* ── REVIEW QUEUE ───────────────────────────────────────────── */}
          {tab === "pritje" &&
            (pendingLoading ? (
              <LoadingRows />
            ) : pending.length === 0 ? (
              <EmptyState icon={CheckCircle2} title={t("Asnjë material në pritje")} text={t("Të gjitha ngarkimet janë shqyrtuar.")} />
            ) : (
              <div className="grid gap-3">
                {pending.map((item) => {
                  const reason = pendingReasons[item.id] || "";
                  const busy = reviewingId === item.id;
                  return (
                    <Card
                      key={item.id}
                      tone="warning"
                      aside={
                        <>
                          <label className="sr-only" htmlFor={`reject-reason-${item.id}`}>
                            {t("Arsyeja e refuzimit për {title}", { title: item.title })}
                          </label>
                          <input
                            id={`reject-reason-${item.id}`}
                            value={reason}
                            maxLength={300}
                            onChange={(e) => setPendingReasons((current) => ({ ...current, [item.id]: e.target.value }))}
                            placeholder={t("Arsyeja e refuzimit (e nevojshme për të refuzuar)")}
                            className={`${INPUT} w-full max-w-md`}
                          />
                        </>
                      }
                      actions={
                        <>
                          <button type="button" disabled={busy || reason.trim().length < 5} onClick={() => reviewMaterial(item.id, "reject")} className={BTN.dangerOutline}>
                            <XCircle className="h-4 w-4" aria-hidden />
                            {t("Refuzo")}
                          </button>
                          <button type="button" disabled={busy} onClick={() => reviewMaterial(item.id, "approve")} className={BTN.success}>
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                            {t("Aprovo")}
                          </button>
                        </>
                      }
                    >
                      <Meta>
                        #{item.id} · {formatDate(item.created_at)} · {item.file_type?.toUpperCase()}
                      </Meta>
                      <h2 className="font-sans mt-1 font-bold leading-snug text-navy-900">{item.title}</h2>
                      <p className="mt-1 text-sm text-gray-600">
                        {joinMeta(universityShort(item.university), getFacultyName(item.faculty), item.subject, t(item.type))}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {t("Ngarkuar nga {name}", { name: `${item.uploader_name || ""} ${item.uploader_surname || ""}`.trim() || "—" })}
                        {item.uploader_email ? ` (${item.uploader_email})` : ""}
                        {item.is_anonymous ? t(" · postim anonim") : ""}
                      </p>
                      <a
                        href={materialViewUrl(item.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-burgundy-600 hover:underline"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden />
                        {t("Hap skedarin")}
                      </a>
                    </Card>
                  );
                })}
              </div>
            ))}

          {/* ── REPORTS ────────────────────────────────────────────────── */}
          {tab === "raportet" &&
            (reportsLoading ? (
              <LoadingRows />
            ) : reports.length === 0 ? (
              <EmptyState icon={CheckCircle2} title={t("Asnjë raport i hapur")} text={t("Të gjitha raportet janë trajtuar.")} />
            ) : (
              <div className="grid gap-3">
                {reportGroups.map((group) => {
                  const first = group.first;
                  const people = first.open_reports;
                  const flagged = people >= flagThreshold;
                  const busy = group.items.some((r) => resolving === r.id);
                  return (
                    <Card
                      key={group.material_id}
                      tone={flagged ? "danger" : "warning"}
                      aside={
                        flagged ? (
                          <Badge tone="danger">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                            {t("{n} persona e kanë raportuar", { n: people })}
                          </Badge>
                        ) : (
                          <Badge tone="warning">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                            {people === 1
                              ? t("1 person · pragu është {m}", { m: flagThreshold })
                              : t("{n} persona · pragu është {m}", { n: people, m: flagThreshold })}
                          </Badge>
                        )
                      }
                      actions={
                        <>
                          <button type="button" onClick={() => resolveMaterialReports(group.items, "dismiss")} disabled={busy} className={BTN.outline}>
                            <XCircle className="h-4 w-4" aria-hidden />
                            {t("Largo")}
                          </button>
                          {first.material_status === "approved" && (
                            <button type="button" onClick={() => unpublish(group.material_id)} disabled={unpublishingId === group.material_id} className={BTN.danger}>
                              <EyeOff className="h-4 w-4" aria-hidden />
                              {t("Hiq nga publikimi")}
                            </button>
                          )}
                          <button type="button" onClick={() => resolveMaterialReports(group.items, "resolve")} disabled={busy} className={BTN.success}>
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                            {t("Zgjidh")}
                          </button>
                        </>
                      }
                    >
                      <div className="flex items-start gap-3">
                        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-navy-700" aria-hidden />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold leading-snug text-navy-900">{first.material_title}</p>
                            {first.material_status !== "approved" && <Badge>{t("Nuk është i publikuar")}</Badge>}
                          </div>
                          <p className="mt-0.5 text-sm text-gray-600">
                            {joinMeta(universityShort(first.material_university), getFacultyName(first.material_faculty), first.material_subject)}
                          </p>
                          {first.material_url && (
                            <a
                              href={first.material_status === "approved" ? safeHref(first.material_url) : materialViewUrl(first.material_id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-burgundy-600 hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                              {t("Hap materialin")}
                            </a>
                          )}
                        </div>
                      </div>
                      <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200 text-sm">
                        {group.items.map((report) => (
                          <li key={report.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                            <span className="font-semibold text-navy-900">{t(report.reason)}</span>
                            <span className="text-xs text-gray-600">
                              {report.reporter_email
                                ? `${report.reporter_name || ""} ${report.reporter_surname || ""}`.trim() || report.reporter_email
                                : t("Anonim")}{" "}
                              · {formatDate(report.created_at)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  );
                })}
              </div>
            ))}

          {/* ── RESOURCE LINKS ─────────────────────────────────────────── */}
          {tab === "burime" &&
            (resourceLinksLoading ? (
              <LoadingRows />
            ) : resourceLinks.length === 0 ? (
              <EmptyState icon={CheckCircle2} title={t("Asnjë lidhje në pritje")} text={t("Të gjitha dërgesat janë trajtuar.")} />
            ) : (
              <div className="grid gap-3">
                {resourceLinks.map((link) => {
                  const flags = link.safety_flags || {};
                  const safeBrowsing = flags.safe_browsing || {};
                  const hasThreats = (safeBrowsing.matches || []).length > 0;
                  return (
                    <Card
                      key={link.id}
                      tone={hasThreats ? "danger" : "default"}
                      aside={
                        <input
                          type="text"
                          aria-label={t("Arsye refuzimi (nëse refuzoni)")}
                          placeholder={t("Arsye refuzimi (nëse refuzoni)")}
                          value={rejectReasons[link.id] || ""}
                          onChange={(e) => setRejectReasons((current) => ({ ...current, [link.id]: e.target.value }))}
                          className={`${INPUT} w-full max-w-md`}
                        />
                      }
                      actions={
                        <>
                          <button type="button" onClick={() => moderateResourceLink(link.id, "reject")} disabled={moderatingLinkId === link.id} className={BTN.dangerOutline}>
                            <XCircle className="h-4 w-4" aria-hidden />
                            {t("Refuzo")}
                          </button>
                          <button type="button" onClick={() => moderateResourceLink(link.id, "approve")} disabled={moderatingLinkId === link.id} className={BTN.success}>
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                            {t("Aprovo")}
                          </button>
                        </>
                      }
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-sans font-bold text-navy-900">{link.title}</h2>
                        <Badge>{t(getResourceCategoryLabel(link.category))}</Badge>
                      </div>
                      {link.description && <p className="mt-1 text-sm text-gray-600">{link.description}</p>}
                      <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
                        <dt className="font-semibold text-navy-900">{t("Origjinal:")}</dt>
                        <dd className="min-w-0">
                          <a href={safeHref(link.url)} target="_blank" rel="noopener noreferrer" className="break-all text-burgundy-600 hover:underline">
                            {link.url}
                          </a>
                        </dd>
                        <dt className="font-semibold text-navy-900">{t("Destinacion:")}</dt>
                        <dd className="min-w-0">
                          <a href={safeHref(link.resolved_url)} target="_blank" rel="noopener noreferrer" className="break-all text-burgundy-600 hover:underline">
                            {link.resolved_url}
                          </a>
                        </dd>
                      </dl>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge>{t("Domeni: {domain}", { domain: link.resolved_domain })}</Badge>
                        {(flags.was_shortened || link.was_shortened) && <Badge tone="warning">{t("URL e shkurtuar")}</Badge>}
                        {hasThreats && <Badge tone="danger">Safe Browsing: {safeBrowsing.matches.map((m) => m.threatType).join(", ")}</Badge>}
                        {safeBrowsing.checked && !hasThreats && <Badge tone="success">{t("Safe Browsing: pa alarme")}</Badge>}
                      </div>
                      <p className="mt-3 text-xs text-gray-600">
                        {getFacultyName(link.faculty)}
                        {link.subject && link.subject !== "//" ? ` · ${link.subject}` : ""}
                        {" · "}
                        {link.submitter_name}
                        {link.submitter_email ? ` (${link.submitter_email})` : ""}
                        {link.is_anonymous ? t(" · anonim publikisht") : ""}
                        {" · "}
                        {formatDate(link.created_at)}
                      </p>
                    </Card>
                  );
                })}
              </div>
            ))}

          {/* ── MESSAGES ───────────────────────────────────────────────── */}
          {tab === "mesazhe" &&
            (messagesLoading ? (
              <LoadingRows />
            ) : messages.length === 0 ? (
              <EmptyState icon={Mail} title={t("Asnjë mesazh")} text={t("Mesazhet nga formulari i kontaktit shfaqen këtu.")} />
            ) : (
              <div className="grid gap-3">
                {messages.map((item) => (
                  <Card
                    key={item.id}
                    aside={t("Nga {name}", { name: item.sender_name })}
                    actions={
                      confirmDeleteMessageId === item.id ? (
                        <>
                          <span className="text-sm font-semibold text-gray-600">{t("Jeni i sigurt?")}</span>
                          <button type="button" onClick={() => setConfirmDeleteMessageId(null)} className={BTN.outline}>
                            {t("Anulo")}
                          </button>
                          <button type="button" onClick={() => deleteMessage(item.id)} className={BTN.danger}>
                            {t("Konfirmo fshirjen")}
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteMessageId(item.id)} className={BTN.dangerOutline}>
                          <Trash2 className="h-4 w-4" aria-hidden />
                          {t("Fshi")}
                        </button>
                      )
                    }
                  >
                    <Meta>
                      #{item.id} · {formatDate(item.created_at)}
                    </Meta>
                    <h2 className="font-sans mt-1 font-bold leading-snug text-navy-900">{item.subject}</h2>
                    <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-gray-700">{item.message}</p>
                  </Card>
                ))}
              </div>
            ))}

          {/* ── MATERIALS ──────────────────────────────────────────────── */}
          {tab === "materialet" && (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label={t("Kërko sipas titullit, lëndës, ose email-it...")}
                  placeholder={t("Kërko sipas titullit, lëndës, ose email-it...")}
                  className={`${INPUT} pl-9`}
                />
              </div>

              {materialsLoading ? (
                <LoadingRows count={4} height="h-24" />
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={search ? t("Asnjë rezultat") : t("Nuk ka materiale")}
                  text={search ? t("Provoni me terma të tjerë.") : t("Platforma nuk ka materiale ende.")}
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-surface shadow-sm">
                  <ul className="divide-y divide-gray-200">
                    {filtered.map((m) => (
                      <li key={m.id} className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge>#{m.id}</Badge>
                            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{t(m.type)}</span>
                            {m.pending_owner_email && <Badge tone="warning">{t("Në pritje — {email}", { email: m.pending_owner_email })}</Badge>}
                          </div>
                          <p className="mt-1 truncate font-bold text-navy-900">{m.title}</p>
                          <p className="mt-0.5 truncate text-xs text-gray-600">
                            {joinMeta(universityShort(m.university), getFacultyName(m.faculty), m.subject)}
                            {" · "}
                            {m.pending_owner_email
                              ? ""
                              : `${`${m.uploader_name || ""} ${m.uploader_surname || ""}`.trim() || m.uploader_email || t("Pa emër")}${m.uploader_email ? ` (${m.uploader_email})` : ""} · `}
                            {formatDate(m.created_at)}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {confirmDeleteId === m.id ? (
                            <>
                              <span className="text-sm font-semibold text-gray-600">{t("Jeni i sigurt?")}</span>
                              <button type="button" onClick={() => setConfirmDeleteId(null)} className={BTN.outline}>
                                {t("Anulo")}
                              </button>
                              <button type="button" onClick={() => deleteMaterial(m.id)} disabled={deletingId === m.id} className={BTN.danger}>
                                {deletingId === m.id ? t("Duke fshirë...") : t("Po, fshi")}
                              </button>
                            </>
                          ) : (
                            <>
                              {m.r2_url && (
                                <a
                                  href={m.status === "approved" ? safeHref(m.r2_url) : materialViewUrl(m.id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={BTN.outline}
                                  title={t("Hap")}
                                >
                                  <ExternalLink className="h-4 w-4" aria-hidden />
                                  {t("Hap")}
                                </a>
                              )}
                              {m.uploader_id && !m.pending_owner_email && (
                                <button
                                  type="button"
                                  onClick={() => setTrust(m.uploader_id, !m.uploader_trust_revoked)}
                                  title={
                                    m.uploader_trust_revoked
                                      ? t("Ky përdorues ka humbur besimin: çdo ngarkim shqyrtohet. Kliko për ta rikthyer.")
                                      : t("Ngarkime të miratuara: {n}. Kliko për të hequr besimin.", { n: m.uploader_approved ?? 0 })
                                  }
                                  className={m.uploader_trust_revoked ? BTN.dangerOutline : BTN.outline}
                                >
                                  {m.uploader_trust_revoked ? <ShieldOff className="h-4 w-4" aria-hidden /> : <BadgeCheck className="h-4 w-4" aria-hidden />}
                                  {m.uploader_trust_revoked ? t("Pa besim") : t("Hiq besimin")}
                                </button>
                              )}
                              <Link href={`/llogaria/ndrysho?id=${m.id}&from=moderim`} className={BTN.outline}>
                                <Pencil className="h-4 w-4" aria-hidden />
                                {t("Ndrysho")}
                              </Link>
                              <button type="button" onClick={() => setConfirmDeleteId(m.id)} aria-label={t("Fshi")} title={t("Fshi")} className={BTN.dangerOutline}>
                                <Trash2 className="h-4 w-4" aria-hidden />
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!search && totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-600">{t("Faqja {page} nga {total}", { page, total: totalPages })}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(Math.max(1, page - 1))}
                      disabled={page === 1 || materialsLoading}
                      aria-label={t("Faqja e mëparshme")}
                      className={BTN.icon}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages || materialsLoading}
                      aria-label={t("Faqja tjetër")}
                      className={BTN.icon}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── SUBJECTS ───────────────────────────────────────────────── */}
          {tab === "lendet" && (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
                <input
                  type="search"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  aria-label={t("Kërko lëndë")}
                  placeholder={t("Kërko lëndë…")}
                  className={`${INPUT} pl-9`}
                />
              </div>
              {subjectsLoading ? (
                <LoadingRows count={4} height="h-16" />
              ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-surface shadow-sm">
                  <ul className="divide-y divide-gray-200">
                    {shownSubjects.map((subject) => {
                      const id = `${subject.university}|${subject.faculty}|${subject.key}`;
                      const editing = renaming === id;
                      return (
                        <li key={id} className="px-4 py-3 md:px-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-navy-900">
                                {subject.name}{" "}
                                <span className="text-sm font-normal text-gray-600">
                                  · {joinMeta(universityShort(subject.university), getFacultyName(subject.faculty), subject.count)}
                                </span>
                              </p>
                              {subject.variants.length > 1 && (
                                <p className="mt-0.5 text-xs text-warning-text">
                                  {t("Shkrime: {list}", { list: subject.variants.map((v) => `${v.name} (${v.count})`).join(", ") })}
                                </p>
                              )}
                            </div>
                            {!editing && (
                              <button type="button" onClick={() => { setRenaming(id); setRenameTo(subject.name); }} className={BTN.outline}>
                                <Pencil className="h-4 w-4" aria-hidden />
                                {t("Riemërto")}
                              </button>
                            )}
                          </div>
                          {editing && (
                            <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); renameSubject(subject); }}>
                              <input
                                value={renameTo}
                                onChange={(e) => setRenameTo(e.target.value)}
                                aria-label={t("Emri i ri për {name}", { name: subject.name })}
                                maxLength={200}
                                className={`${INPUT} flex-1`}
                              />
                              <button type="button" onClick={() => setRenaming(null)} className={BTN.outline}>
                                {t("Anulo")}
                              </button>
                              <button type="submit" className={BTN.primary}>
                                {t("Ruaj")}
                              </button>
                            </form>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* ── PANELS WITH THEIR OWN DATA ─────────────────────────────── */}
          {tab === "kategorite" && <RetypePanel key={panelKey} />}
          {tab === "siguria" && <PasskeysPanel key={panelKey} />}
          {tab === "kerkimet" && <SearchMissesPanel key={panelKey} />}
          {tab === "erasmus" && <ErasmusPanel key={panelKey} onCountChange={setErasmusDrafts} />}
          {tab === "vleresimet" && <LowRatedPanel key={panelKey} />}
        </>
      )}
    </AdminShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModerimPage />
    </Suspense>
  );
}

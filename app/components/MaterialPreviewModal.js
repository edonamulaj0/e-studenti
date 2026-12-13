"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Download,
  ExternalLink,
  Loader2,
  AlertCircle,
  FileText,
} from "lucide-react";
import ModalOverlay from "./ModalOverlay";
import PdfCanvasViewer from "./PdfCanvasViewer";
import { WORKER_URL, materialDownloadUrl } from "../lib/worker-url";
import {
  blockUnsafeLinkClick,
  cleanSheetHtml,
  getPreviewKind,
  sanitizePreviewLinks,
  scopePreviewStyles,
} from "../lib/file-preview";
import { useT } from "./Preferences";
import { useLatest } from "../lib/use-client";

function proxyUrl(fileUrl) {
  return `${WORKER_URL}/?action=proxy&url=${encodeURIComponent(fileUrl)}`;
}

export default function MaterialPreviewModal({ isOpen, onClose, material }) {
  const t = useT();
  // The outcome of loading one file; `key` says which, so a different file
  // reads as still loading without resetting anything.
  const [loaded, setLoaded] = useState({ key: "", status: "loading", sheets: null });
  const [sheetChoice, setSheetChoice] = useState({ key: "", name: "" });

  const containerRef = useRef(null);
  const onCloseRef = useLatest(onClose);

  const kind = material ? getPreviewKind(material.fileType) : "unsupported";
  const fileUrl = material?.r2Url || "";
  const downloadHref = material?.id ? materialDownloadUrl(material.id) : fileUrl;
  const loadKey = `${material?.id ?? ""}|${fileUrl}`;
  const current = loaded.key === loadKey ? loaded : null;

  // PDFs are handled by PdfCanvasViewer, which fetches and renders on its own
  // and reports its own loading and error states.
  let status = current ? current.status : "loading"; // idle | loading | ready | error | unsupported
  if (!fileUrl) status = "idle";
  else if (kind === "unsupported" || kind === "archive") status = "unsupported";
  else if (kind === "pdf") status = "ready";

  const sheets = current?.sheets ?? null; // { XLSX, workbook, names }
  const sheetNames = sheets?.names ?? [];
  const activeSheet = sheetChoice.key === loadKey ? sheetChoice.name : sheetNames[0] || "";
  const setActiveSheet = (name) => setSheetChoice({ key: loadKey, name });

  // The workbook is user-supplied, so only an allowlisted rebuild of its
  // table (plain-text cells, no links or attributes) is ever injected.
  const sheetHtml = useMemo(() => {
    const sheet = sheets && activeSheet ? sheets.workbook.Sheets[activeSheet] : null;
    return sheet ? cleanSheetHtml(sheets.XLSX.utils.sheet_to_html(sheet)) : "";
  }, [sheets, activeSheet]);

  // Scale wide documents/slides down so they fit the modal width (no h-scroll).
  const applyFitToWidth = useCallback(() => {
    const container = containerRef.current;
    const content = container?.firstElementChild;
    if (!container || !content) return;
    content.style.zoom = "";
    const natural = content.scrollWidth;
    const avail = container.clientWidth;
    if (natural > 0 && avail > 0 && natural > avail) {
      content.style.zoom = String(avail / natural);
    }
  }, []);

  // On mobile, the "back" gesture should close the modal and keep the user on
  // the materials page instead of navigating away in browser history.
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return undefined;
    const handlePop = () => onCloseRef.current?.();
    window.history.pushState({ preview: true }, "");
    window.addEventListener("popstate", handlePop);
    return () => {
      window.removeEventListener("popstate", handlePop);
      if (window.history.state && window.history.state.preview) {
        window.history.back();
      }
    };
  }, [isOpen, onCloseRef]);

  useEffect(() => {
    if (!isOpen || !material || !fileUrl) return undefined;

    if (kind === "unsupported" || kind === "archive" || kind === "pdf") return undefined;

    let cancelled = false;
    let sheets = null;

    (async () => {
      try {
        // Fetch through the worker proxy (same-origin) so browsers like Brave
        // and X-Frame-Options can't block embedding the file.
        const res = await fetch(proxyUrl(fileUrl), { cache: "no-cache" });
        if (!res.ok) throw new Error(`fetch ${res.status}`);
        const buffer = await res.arrayBuffer();
        if (cancelled) return;
        if (!buffer || buffer.byteLength === 0) throw new Error("empty file");

        if (kind === "docx") {
          const docx = await import("docx-preview");
          if (cancelled || !containerRef.current) return;
          containerRef.current.innerHTML = "";
          await docx.renderAsync(buffer, containerRef.current, undefined, {
            className: "docx",
            inWrapper: true,
            breakPages: true,
            ignoreLastRenderedPageBreak: false,
          });
          scopePreviewStyles(containerRef.current, "docx");
          sanitizePreviewLinks(containerRef.current);
        } else if (kind === "sheet") {
          const XLSX = await import("xlsx");
          if (cancelled) return;
          const workbook = XLSX.read(new Uint8Array(buffer), { type: "array" });
          sheets = { XLSX, workbook, names: workbook.SheetNames || [] };
        } else if (kind === "pptx") {
          const { PptxViewer } = await import("@aiden0z/pptx-renderer/browser");
          if (cancelled || !containerRef.current) return;
          containerRef.current.innerHTML = "";
          await PptxViewer.open(buffer, containerRef.current, {
            listOptions: { windowed: true },
          });
          sanitizePreviewLinks(containerRef.current);
        }

        if (!cancelled) {
          setLoaded({ key: loadKey, status: "ready", sheets });
          if (kind === "docx" || kind === "pptx") {
            requestAnimationFrame(() => applyFitToWidth());
          }
        }
      } catch (err) {
        console.error("Preview render error:", err);
        if (!cancelled) setLoaded({ key: loadKey, status: "error", sheets: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the material id, not the object, so a re-render with the same material does not re-fetch the file
  }, [isOpen, material?.id, kind, fileUrl, loadKey, applyFitToWidth]);

  // Re-fit documents/slides when the viewport (modal) width changes.
  useEffect(() => {
    if (!isOpen || (kind !== "docx" && kind !== "pptx")) return undefined;
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => applyFitToWidth());
    observer.observe(container);
    return () => observer.disconnect();
  }, [isOpen, kind, status, applyFitToWidth]);

  if (!isOpen || !material) return null;

  const showSpinner = status === "loading";

  return (
    <ModalOverlay open={isOpen} onClose={onClose} className="p-0! sm:p-4!">
      <div
        className="preview-modal-height flex w-full max-w-[1600px] flex-col overflow-hidden border border-srh-cream bg-surface shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-srh-cream px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2
              id="preview-modal-title"
              className="truncate font-playfair text-lg font-bold text-srh-navy sm:text-xl"
            >
              {material.title}
            </h2>
            <p className="mt-0.5 text-xs text-srh-navy/70">
              {material.fileType?.toUpperCase() || "PDF"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-srh-navy/70 transition-colors hover:bg-srh-blush/20 hover:text-srh-navy"
              title={t("Hap në skedë të re")}
              aria-label={t("Hap në skedë të re")}
            >
              <ExternalLink className="h-5 w-5" />
            </a>
            <a
              href={downloadHref}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="rounded-lg p-2 text-srh-navy/70 transition-colors hover:bg-srh-blush/20 hover:text-srh-navy"
              title={t("Shkarko")}
              aria-label={t("Shkarko")}
            >
              <Download className="h-5 w-5" />
            </a>
            <button
              type="button"
              data-autofocus
              onClick={onClose}
              className="rounded-lg p-2 text-srh-navy/70 transition-colors hover:bg-srh-blush/20 hover:text-srh-navy"
              title={t("Mbyll")}
              aria-label={t("Mbyll")}
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          className="relative flex-1 overflow-hidden bg-srh-paper"
          onClickCapture={blockUnsafeLinkClick}
        >
          {showSpinner && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-srh-paper">
              <Loader2 className="mb-4 h-10 w-10 animate-spin text-srh-crimson" />
              <p className="text-srh-navy/70">{t("Duke ngarkuar parapamjen...")}</p>
            </div>
          )}

          {status === "error" && (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <AlertCircle className="mb-4 h-12 w-12 text-srh-crimson" />
              <p className="max-w-md text-srh-navy/70">
                {t("Nuk mund të shfaqet parapamja e këtij skedari. Provoni ta hapni në skedë të re ose ta shkarkoni.")}
              </p>
            </div>
          )}

          {status === "unsupported" && (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <FileText className="mb-4 h-12 w-12 text-srh-navy/70" />
              <p className="max-w-md text-srh-navy/70">
                {t("Ky format skedari nuk mund të shfaqet online. Ju lutemi hapeni në skedë të re ose shkarkojeni për ta parë.")}
              </p>
            </div>
          )}

          {/* PDF: rendered to canvases, the only approach mobile browsers support */}
          {kind === "pdf" && (
            <PdfCanvasViewer url={proxyUrl(fileUrl)} title={material.title} />
          )}

          {/* DOCX / PPTX: rendered imperatively into this container */}
          {(kind === "docx" || kind === "pptx") && (
            <div className="h-full w-full overflow-auto">
              {/* contain: paint keeps file-controlled fixed/absolute boxes inside the preview */}
              <div ref={containerRef} className="mx-auto min-h-full w-full contain-[paint]" />
            </div>
          )}

          {/* Spreadsheets: sheet tabs + HTML table */}
          {kind === "sheet" && status === "ready" && (
            <div className="flex h-full flex-col">
              {sheetNames.length > 1 && (
                <div className="flex flex-wrap gap-1 border-b border-srh-cream bg-surface px-3 py-2">
                  {sheetNames.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setActiveSheet(name)}
                      className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                        name === activeSheet
                          ? "bg-srh-crimson text-white"
                          : "text-srh-navy/70 hover:bg-srh-blush/20"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <div
                className="sheet-preview flex-1 overflow-auto bg-surface p-4"
                dangerouslySetInnerHTML={{ __html: sheetHtml }}
              />
            </div>
          )}
        </div>
      </div>
    </ModalOverlay>
  );
}

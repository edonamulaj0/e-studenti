"use client";

import { useEffect, useState } from "react";
import { WORKER_URL } from "./worker-url";
import { prepareMaterial } from "./material-detail";
import { useClientValue } from "./use-client";

/**
 * Material pages are generated at build time, so one uploaded since then has no
 * page and lands here. If the address is /materialet/<slug> (or /lenda/<slug> for a
 * subject), ask the API for it and show the page instead of the 404.
 */
const LOAD_TIMEOUT_MS = 8000;

function readAddress(pathname) {
  const match = pathname.match(/^\/(materialet|lenda)\/([^/]+)\/?$/);
  if (!match) return { slug: "", isSubject: false };
  try {
    return { slug: decodeURIComponent(match[2]), isSubject: match[1] === "lenda" };
  } catch {
    return { slug: "", isSubject: false };
  }
}

export function useLateMaterial() {
  // null while prerendering and hydrating: "checking" is also what the
  // prerendered 404.html contains, so nothing misleading is painted before we
  // know whether this address is a material.
  const pathname = useClientValue(() => window.location.pathname, null);
  const { slug, isSubject } = pathname === null ? { slug: "", isSubject: false } : readAddress(pathname);
  const [result, setResult] = useState({ slug: "", phase: "idle", material: null, subject: null });

  useEffect(() => {
    if (!slug) return undefined;
    let cancelled = false;
    const settle = (phase, material = null, subject = null) => {
      if (!cancelled) setResult({ slug, phase, material, subject });
    };
    // Never leave the skeleton up indefinitely if the API hangs.
    const giveUp = setTimeout(() => settle("idle"), LOAD_TIMEOUT_MS);
    const action = isSubject ? "subject-public" : "material-public";
    fetch(`${WORKER_URL}/?action=${action}&slug=${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isSubject && data?.subject) settle("found", null, data);
        else if (!isSubject && data?.material) settle("found", prepareMaterial(data.material, slug));
        else settle("idle");
      })
      .catch(() => settle("idle"));
    return () => {
      cancelled = true;
      clearTimeout(giveUp);
    };
  }, [slug, isSubject]);

  if (pathname === null) return { phase: "checking", material: null, subject: null, slug: "" };
  if (!slug) return { phase: "idle", material: null, subject: null, slug: "" };
  if (result.slug !== slug) return { phase: "loading", material: null, subject: null, slug };
  return result;
}

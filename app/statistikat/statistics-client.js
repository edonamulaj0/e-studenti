"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  BarChart3,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Users,
} from "lucide-react";
import { WORKER_URL } from "../lib/worker-url";
import { getFacultyName } from "../lib/material-options";
import { formatStatCount } from "../lib/track-material";
import { useLang, useT } from "../components/Preferences";

// The chart library is large and only needed once figures arrive, so it loads
// then, in its own file, instead of with the page.
const FacultyChart = dynamic(() => import("./charts").then((m) => m.FacultyChart), { ssr: false });
const TrendChart = dynamic(() => import("./charts").then((m) => m.TrendChart), { ssr: false });

const TRACKING_SINCE_LABEL = "gushti 2026";

const PERIOD_OPTIONS = [
  { value: "24h", label: "24 orët e fundit" },
  { value: "7d", label: "7 ditët e fundit" },
  { value: "30d", label: "30 ditët e fundit" },
  { value: "365d", label: "Vitin e fundit" },
];

function StatCard({ icon: Icon, label, value, tone = "navy" }) {
  const t = useT();
  const tones = {
    navy: "bg-navy-100 text-navy-800",
    burgundy: "bg-burgundy-50 text-burgundy-600",
    blue: "bg-info-blue/10 text-info-text",
    green: "bg-success-green/10 text-success-text",
  };
  return (
    <div className="surface-card p-6">
      <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl ${tones[tone]}`}>
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <p className="text-sm font-semibold uppercase tracking-widest text-gray-500">{t(label)}</p>
      <p className="mt-2 font-display text-3xl font-bold text-navy-900">
        {formatStatCount(value ?? 0)}
      </p>
    </div>
  );
}

function formatBucketLabel(bucket, period, locale = "sq-AL") {
  if (!bucket) return "";
  if (period === "24h") {
    const date = new Date(`${bucket.replace(" ", "T")}:00:00Z`);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
    }
  }
  if (period === "365d" && /^\d{4}-\d{2}$/.test(bucket)) {
    const [year, monthNum] = bucket.split("-");
    const date = new Date(Number(year), Number(monthNum) - 1, 1);
    return date.toLocaleDateString(locale, { month: "short", year: "numeric" });
  }
  const date = new Date(`${bucket}T12:00:00`);
  if (!Number.isNaN(date.getTime())) {
    return date.toLocaleDateString(locale, { day: "numeric", month: "short" });
  }
  return bucket;
}

export default function StatisticsClient() {
  const t = useT();
  const lang = useLang();
  const locale = lang === "en" ? "en-GB" : "sq-AL";
  const [period, setPeriod] = useState("7d");
  // The last answer, and which period it is for: while another period loads,
  // the previous figures stay in memory but are not shown.
  const [result, setResult] = useState({ period: null, payload: null, error: "" });
  const loading = result.period !== period;
  const payload = result.payload;
  const error = loading ? "" : result.error;

  useEffect(() => {
    let cancelled = false;
    fetch(`${WORKER_URL}/?action=site-statistics&period=${encodeURIComponent(period)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Ngarkimi dështoi.");
        if (!cancelled) setResult({ period, payload: data, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setResult({ period, payload: null, error: err.message || "Nuk mund të ngarkohen statistikat." });
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const stats = payload?.stats;
  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.value === period)?.label || period;
  const trackingLabel = payload?.tracking_since_label || TRACKING_SINCE_LABEL;

  const facultyChartData = useMemo(
    () =>
      (stats?.activity_by_faculty || []).map((row) => ({
        faculty: getFacultyName(row.faculty),
        views: row.total_views,
        materials: row.material_count,
      })),
    [stats]
  );

  const trendChartData = useMemo(
    () =>
      (stats?.trend || []).map((row) => ({
        label: formatBucketLabel(row.bucket, period, locale),
        bucket: row.bucket,
        views: row.before_tracking ? 0 : row.views,
        downloads: row.before_tracking ? 0 : row.downloads,
        before_tracking: Boolean(row.before_tracking),
      })),
    [stats, period, locale]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="rounded-2xl border border-navy-100 bg-navy-100/40 px-4 py-3 text-sm text-navy-800 lg:max-w-2xl">
          {t("Statistikat numërohen që nga {date}.", { date: t(trackingLabel) })}
        </p>

        <div className="flex flex-wrap gap-2">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPeriod(option.value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                period === option.value
                  ? "bg-burgundy-600 text-white"
                  : "bg-surface text-navy-800 ring-1 ring-navy-100 hover:bg-burgundy-50"
              }`}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="surface-card h-36 animate-pulse bg-navy-100/40" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="surface-card p-8 text-center">
          <BarChart3 className="mx-auto mb-4 h-12 w-12 text-burgundy-600" />
          <p className="text-gray-600">{t(error)}</p>
        </div>
      )}

      {!loading && !error && stats && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard icon={FileText} label="Ngarkime" value={stats.headline?.total_materials} tone="navy" />
            <StatCard icon={Eye} label="Shikime" value={stats.headline?.total_views} tone="blue" />
            <StatCard icon={Download} label="Shkarkime" value={stats.headline?.total_downloads} tone="burgundy" />
            <StatCard icon={Users} label="Përdorues të rinj" value={stats.headline?.total_users} tone="green" />
            <StatCard icon={GraduationCap} label="Fakultete aktive" value={stats.headline?.total_faculties} tone="navy" />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="surface-card p-6 md:p-7">
              <h2 className="mb-5 text-2xl font-semibold text-navy-900">{t("Kontribuesit më aktivë")}</h2>
              {(stats.top_contributors || []).length === 0 ? (
                <p className="text-gray-600">{t("Ende nuk ka të dhëna publike për këtë periudhë.")}</p>
              ) : (
                <ol className="space-y-3">
                  {stats.top_contributors.map((contributor, index) => (
                    <li
                      key={`${contributor.name}-${index}`}
                      className="flex items-center justify-between gap-4 rounded-2xl bg-navy-100/35 px-4 py-3"
                    >
                      <div>
                        <p className="font-semibold text-navy-900">
                          {index + 1}. {contributor.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {t("{n} materiale", { n: contributor.material_count })} ·{" "}
                          {formatStatCount(contributor.total_views)} {t("shikime")}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-burgundy-600">
                        {formatStatCount(contributor.total_downloads)} {t("shk.")}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="surface-card p-6 md:p-7">
              <h2 className="mb-5 text-2xl font-semibold text-navy-900">{t("Materialet më të shikuara")}</h2>
              {(stats.most_viewed_materials || []).length === 0 ? (
                <p className="text-gray-600">{t("Ende nuk ka shikime të regjistruara për këtë periudhë.")}</p>
              ) : (
                <ol className="space-y-3">
                  {stats.most_viewed_materials.map((material, index) => (
                    <li key={material.id} className="rounded-2xl bg-navy-100/35 px-4 py-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-navy-900">
                            {index + 1}.{" "}
                            {material.slug ? (
                              <Link
                                href={`/materialet/${material.slug}`}
                                className="hover:text-burgundy-600"
                              >
                                {material.title}
                              </Link>
                            ) : (
                              material.title
                            )}
                          </p>
                          <p className="text-sm text-gray-500">
                            {getFacultyName(material.faculty)}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-info-text">
                          {formatStatCount(material.view_count)} {t("shik.")}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <section className="surface-card p-6 md:p-7">
            <h2 className="mb-5 text-2xl font-semibold text-navy-900">{t("Aktiviteti sipas fakultetit")}</h2>
            {facultyChartData.length === 0 ? (
              <p className="text-gray-600">{t("Ende nuk ka të dhëna për fakultetet në këtë periudhë.")}</p>
            ) : (
              <div className="h-80 w-full">
                <FacultyChart data={facultyChartData} />
              </div>
            )}
          </section>

          {trendChartData.length > 0 && (
            <TrendChart
              data={trendChartData}
              period={period}
              periodLabel={periodLabel}
              hasPreTrackingGap={Boolean(stats.has_pre_tracking_gap)}
              preTrackingMessage={stats.pre_tracking_message}
            />
          )}

          {payload?.computed_at && (
            <p className="text-center text-xs text-gray-500">
              {t("Përditësuar:")} {new Date(payload.computed_at).toLocaleString(locale)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatStatCount } from "../lib/track-material";
import { useT } from "../components/Preferences";

export function FacultyChart({ data }) {
  const t = useT();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="faculty" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" height={70} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="views" name={t("Shikime")} fill="#2563eb" radius={[6, 6, 0, 0]} />
        <Bar dataKey="materials" name={t("Materiale")} fill="#8B3A3A" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function TrendTooltip({ active, payload, label, preTrackingMessage }) {
  const t = useT();
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (point?.before_tracking) {
    return (
      <div className="rounded-xl border border-gray-200 bg-surface px-3 py-2 text-sm shadow-md">
        <p className="font-semibold text-gray-500">{label}</p>
        <p className="text-gray-500">{t(preTrackingMessage || "Nuk ka të dhëna para kësaj kohe")}</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-gray-200 bg-surface px-3 py-2 text-sm shadow-md">
      <p className="mb-1 font-semibold text-navy-900">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: {formatStatCount(entry.value)}
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data, period, periodLabel, hasPreTrackingGap, preTrackingMessage }) {
  const t = useT();
  const firstTrackedIndex = data.findIndex((point) => !point.before_tracking);
  const lastPreTrackingIndex = firstTrackedIndex > 0 ? firstTrackedIndex - 1 : -1;
  const preTrackingStartLabel = lastPreTrackingIndex >= 0 ? data[0]?.label : null;
  const preTrackingEndLabel = lastPreTrackingIndex >= 0 ? data[lastPreTrackingIndex]?.label : null;
  const trackingStartLabel =
    firstTrackedIndex >= 0 ? data[firstTrackedIndex]?.label : null;

  return (
    <section className="surface-card p-6 md:p-7">
      <h2 className="mb-5 text-2xl font-semibold text-navy-900">
        {t("Trendi")} ({t(periodLabel).toLowerCase()})
      </h2>
      {hasPreTrackingGap && (
        <p className="mb-4 text-sm text-gray-500">
          {t(preTrackingMessage || "Nuk ka të dhëna para kësaj kohe")}
        </p>
      )}
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} allowDecimals={false} width={36} />
            {hasPreTrackingGap && preTrackingStartLabel && preTrackingEndLabel && (
              <ReferenceArea
                x1={preTrackingStartLabel}
                x2={preTrackingEndLabel}
                fill="#cbd5e1"
                fillOpacity={0.55}
                strokeOpacity={0}
                ifOverflow="visible"
              />
            )}
            {hasPreTrackingGap && trackingStartLabel && (
              <ReferenceLine
                x={trackingStartLabel}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
            )}
            <Tooltip
              content={
                <TrendTooltip preTrackingMessage={preTrackingMessage} />
              }
            />
            <Line
              type="monotone"
              dataKey="views"
              name={t("Shikime")}
              stroke="#2563eb"
              strokeWidth={2}
              dot={false}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="downloads"
              name={t("Shkarkime")}
              stroke="#8B3A3A"
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

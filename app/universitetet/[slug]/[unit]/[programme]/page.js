import { notFound } from "next/navigation";
import courses from "../../../../data/courses.json";
import { professionsFor } from "../../../../lib/career-programmes";
import { programmes } from "../../../../lib/directory";
import { getProgrammeBySlug, getUniversity, getUnit, plainName, programmeSlug, unitOf } from "../../../../lib/units";
import ProgrammeClient from "./programme-client";

export const dynamicParams = false;

export function generateStaticParams() {
  return programmes.map((p) => ({ slug: p.uni, unit: unitOf(p).slug, programme: programmeSlug(p) }));
}

export async function generateMetadata({ params }) {
  const { slug, unit: unitSlug, programme: programmeId } = await params;
  const university = getUniversity(slug);
  const programme = getProgrammeBySlug(slug, programmeId);
  if (!university || !programme) return {};
  const uni = plainName(university);
  return {
    title: `${programme.name} (${programme.degree}) — ${university.short || uni}`,
    description: `${programme.name} në ${uni}: ${programme.ects} ECTS, ${programme.campus}${
      courses[programme.id] ? ", me planin mësimor sipas viteve" : ""
    }. Kuota, akreditimi dhe materialet e studentëve.`,
    alternates: { canonical: `https://e-studenti.com/universitetet/${slug}/${unitSlug}/${programmeId}` },
  };
}

export default async function Page({ params }) {
  const { slug, unit: unitSlug, programme: programmeId } = await params;
  const programme = getProgrammeBySlug(slug, programmeId);
  if (!programme || !getUnit(slug, unitSlug)) notFound();
  return (
    <ProgrammeClient
      id={programme.id}
      unitSlug={unitSlug}
      curriculum={courses[programme.id] || null}
      professions={professionsFor([programme])}
    />
  );
}

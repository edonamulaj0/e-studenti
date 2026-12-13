import { notFound } from "next/navigation";
import { professionsFor } from "../../../lib/career-programmes";
import { universities } from "../../../lib/directory";
import { getUniversity, getUnit, plainName, unitsOf } from "../../../lib/units";
import UnitClient from "./unit-client";

export const dynamicParams = false;

export function generateStaticParams() {
  return universities.flatMap((u) => unitsOf(u.slug).map((unit) => ({ slug: u.slug, unit: unit.slug })));
}

export async function generateMetadata({ params }) {
  const { slug, unit: unitSlug } = await params;
  const university = getUniversity(slug);
  const unit = getUnit(slug, unitSlug);
  if (!university || !unit) return {};
  const where = university.short || plainName(university);
  return {
    title: `${unit.name} — ${where}`,
    description: `${unit.programmes.length} programe të akredituara te ${unit.name}, ${plainName(university)}: nivelet, kreditet ECTS, kuotat dhe materialet e studentëve.`,
    alternates: { canonical: `https://e-studenti.com/universitetet/${slug}/${unitSlug}` },
  };
}

export default async function Page({ params }) {
  const { slug, unit: unitSlug } = await params;
  const unit = getUnit(slug, unitSlug);
  if (!unit) notFound();
  return <UnitClient slug={slug} unitSlug={unitSlug} professions={professionsFor(unit.programmes)} />;
}

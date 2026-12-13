import { notFound } from "next/navigation";
import { PROFESSIONS, getProfession } from "../../lib/careers";
import { programmesFor } from "../../lib/career-programmes";
import ProfessionClient from "./profession-client";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROFESSIONS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const profession = getProfession(slug);
  if (!profession) return {};
  return {
    title: profession.name[0],
    description: `${profession.summary[0]} Çfarë bën, çfarë aftësish duhen dhe ku studiohet në Kosovë.`,
    alternates: { canonical: `https://e-studenti.com/profesionet/${slug}` },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const profession = getProfession(slug);
  if (!profession) notFound();
  return <ProfessionClient slug={slug} programmes={programmesFor(profession)} />;
}

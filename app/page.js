import HomeClient from "./home-client";
import { fetchMaterialsPage } from "./lib/fetch-materials";
import { getFacultyName } from "./lib/material-options";
import JsonLd, { organizationJsonLd, websiteJsonLd } from "./components/JsonLd";
import { programmes, universities } from "./lib/directory";

export const metadata = {
  title: {
    absolute:
      "E-Studenti — Materiale, Provime dhe Burime për Studentët në Kosovë",
  },
  description:
    "Platformë komunitare me materiale studimore, afate, ligjërata dhe burime për studentët e universiteteve në Kosovë. Shfletoni, shkarkoni dhe kontribuoni.",
  alternates: {
    canonical: "https://e-studenti.com",
  },
};

export default async function Home() {
  // Real, recent uploads for the "Të rejat" list; if the API is unreachable at build
  // time the list shows its empty note.
  const data = await fetchMaterialsPage({ page: 1, limit: 4 });
  const latest = (data?.materials || [])
    .filter((material) => material.slug)
    .map((material) => ({
      id: material.id,
      slug: material.slug,
      title: material.title,
      faculty: getFacultyName(material.faculty),
      subject: material.subject,
    }));

  // Figures for the home page, counted from the data the site already ships.
  const stats = {
    universities: universities.length,
    programmes: programmes.length,
    materials: data?.pagination?.total || 0,
  };

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <HomeClient latest={latest} stats={stats} />
    </>
  );
}

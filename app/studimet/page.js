import SectionHub from "../components/SectionHub";

export const metadata = {
  title: "Studimet",
  description: "Për studentët: materialet për çdo lëndë, kërkesat, burimet shtesë, dhe banimi me mensën në Qendrën e Studentëve.",
  alternates: { canonical: "https://e-studenti.com/studimet" },
};

export default function Page() {
  return <SectionHub groupKey="studimet" />;
}

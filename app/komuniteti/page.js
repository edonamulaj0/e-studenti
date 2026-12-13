import SectionHub from "../components/SectionHub";

export const metadata = {
  title: "Komuniteti",
  description: "Grupi në Viber, ambasadorët, kush jemi dhe si na kontakton.",
  alternates: { canonical: "https://e-studenti.com/komuniteti" },
};

export default function Page() {
  return <SectionHub groupKey="komuniteti" />;
}

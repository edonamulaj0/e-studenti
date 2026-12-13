import ProfessionsClient from "./professions-client";

export const metadata = {
  title: "Profesionet",
  description:
    "Çfarë bën një mjek, një programues, një jurist apo një arkitekt, çfarë aftësish duhen, dhe cilat programe në Kosovë të çojnë aty.",
  alternates: { canonical: "https://e-studenti.com/profesionet" },
};

export default function Page() {
  return <ProfessionsClient />;
}

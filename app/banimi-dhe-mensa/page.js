import HousingClient from "./housing-client";

export const metadata = {
  title: "Banimi dhe mensa",
  description:
    "Konviktet dhe mensa e Qendrës së Studentëve në Prishtinë: çmimi (35 € në muaj), kush mund të aplikojë, si ndahen vendet, afatet dhe lirimi nga pagesa.",
  alternates: { canonical: "https://e-studenti.com/banimi-dhe-mensa" },
};

export default function Page() {
  return <HousingClient />;
}

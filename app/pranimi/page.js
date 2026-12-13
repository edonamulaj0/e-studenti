import SectionHub from "../components/SectionHub";

export const metadata = {
  title: "Pranimi",
  description: "Për maturantët: testi i interesave, profesionet, universitetet dhe programet në Kosovë, dhe provimet pranuese të viteve të kaluara.",
  alternates: { canonical: "https://e-studenti.com/pranimi" },
};

export default function Page() {
  return <SectionHub groupKey="pranimi" />;
}

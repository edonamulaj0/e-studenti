import SectionHub from "../components/SectionHub";

export const metadata = {
  title: "Mundësitë",
  description: "Studime jashtë: thirrjet Erasmus+ të universiteteve të Kosovës dhe programet master Erasmus Mundus.",
  alternates: { canonical: "https://e-studenti.com/mundesite" },
};

export default function Page() {
  return <SectionHub groupKey="mundesite" />;
}

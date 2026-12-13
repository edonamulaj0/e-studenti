import TestClient from "./test-client";

export const metadata = {
  title: "Testi i interesave",
  description:
    "36 pyetje të shkurtra që tregojnë çfarë lloj pune të përshtatet, me profesionet dhe programet në Kosovë që lidhen me to. Falas, pa llogari, pa ruajtur përgjigjet.",
  alternates: { canonical: "https://e-studenti.com/testi" },
};

export default function Page() {
  return <TestClient />;
}

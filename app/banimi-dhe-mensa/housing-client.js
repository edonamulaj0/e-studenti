"use client";

import { ArrowUpRight } from "lucide-react";
import Photo from "../components/Photo";
import Section from "../components/Section";
import ViberIcon, { VIBER_URL } from "../components/ViberIcon";
import { useT } from "../components/Preferences";
import { PHOTOS } from "../lib/photos";

// Everything here comes from the Student Center's own notices (linked below).
// Points and bonuses are from the 2025/26 call, the last one that published them;
// price, places and dates are from the 2026/27 call. Check both every September.
const UPDATED = "13.12.2026";

const FACTS = [
  { value: "35 €", label: "në muaj: 20 € banimi dhe 15 € ushqimi" },
  { value: "~4.000", label: "studentë pranohen në vitin 2026/27" },
  { value: "25 km", label: "larg Prishtinës, të paktën, për të aplikuar" },
  { value: "Shtator", label: "kur hapet konkursi, çdo vit" },
];

const WHO = [
  "Studentët e rregullt në studime themelore (bachelor) të Universitetit të Prishtinës.",
  "Që e kanë vendbanimin 25 km ose më larg nga Prishtina.",
  "Mund të aplikosh edhe vetëm për mensë, me të njëjtat kritere.",
  "Kush ka shkelur rregullat e Qendrës së Studentëve nuk pranohet.",
];

// Opening hours from students who eat there (December 2026); the Center does not publish them.
const MEAL_HOURS = [
  { label: "Mesditë", value: "10:00–14:00" },
  { label: "Mbrëmje", value: "17:00–20:00" },
];

const POINTS = [
  { label: "Nota mesatare", value: "5–15 pikë" },
  { label: "Largësia nga Prishtina", value: "1–10 pikë" },
  { label: "Vendbanimi jashtë Kosovës", value: "15 pikë" },
];

const BONUSES = [
  { label: "Fëmijë i dëshmorit", value: "+10" },
  { label: "Student me aftësi të kufizuara", value: "+6" },
  { label: "Fëmijë i invalidit të luftës", value: "+5" },
  { label: "Fëmijë i të burgosurit politik", value: "+4" },
  { label: "Student që merr asistencë sociale", value: "+4" },
  { label: "Fëmijë i veteranit të luftës", value: "+3" },
  { label: "Dy a më shumë anëtarë të familjes në konvikt", value: "+3" },
];

const CALENDAR = [
  { date: "14–18.09.2026", text: "Aplikimi online, deri në ora 16:00 të ditës së fundit." },
  { date: "25.09.2026", text: "Rezultatet." },
  { date: "28–29.09.2026", text: "Ankesat." },
  { date: "01.10.2026", text: "Rezultatet pas ankesave." },
  { date: "12–13.11.2026", text: "Vendosja e studentëve nga lista e pritjes." },
  { date: "14–16.12.2026", text: "Aplikimi për lirim nga pagesa, në konviktin ku banon." },
];

const EXEMPT_WHO = [
  "Fëmijët e dëshmorëve.",
  "Fëmijët e invalidëve të luftës së UÇK-së, me invaliditet 20% e më shumë.",
  "Studentët që marrin asistencë sociale.",
  "Studentët me nevoja të veçanta.",
  "Studentët që kanë dy ose më shumë anëtarë të familjes në konvikt.",
];

const EXEMPT_DOCS = [
  "Kërkesë me shkrim.",
  "Fotokopje e kartelës së konviktit.",
  "Për fëmijët e invalidëve: vërtetimi për shkallën e invaliditetit, nga Zyra e Qeverisë për kategoritë e dala nga lufta.",
  "Për anëtarët e familjes: edhe kartela e konviktit e vëllait ose motrës.",
];

const LINKS = [
  {
    href: "https://app.qendrastudenteve.com/",
    label: "Apliko online",
    text: "Sistemi i Qendrës së Studentëve, ku aplikohet për konvikt dhe mensë.",
  },
  {
    href: "https://qs.rks-gov.net/njoftimet/",
    label: "Njoftimet e Qendrës",
    text: "Rezultatet, listat e pritjes dhe çdo afat i ri dalin këtu.",
  },
  {
    href: "https://qs.rks-gov.net/2026/09/11/komunikate-10/",
    label: "Konkursi 2026/27",
    text: "Çmimi, numri i vendeve dhe afatet e këtij viti.",
  },
  {
    href: "https://qs.rks-gov.net/2025/09/15/konkurs-16/",
    label: "Konkursi 2025/26",
    text: "Pikët, kategoritë dhe dokumentet, të shpjeguara të plota.",
  },
  {
    href: "https://qs.rks-gov.net/2026/12/11/njoftim-135/",
    label: "Lirimi nga pagesa 2026/27",
    text: "Kush ka të drejtë dhe çfarë dokumentesh duhen.",
  },
];

/** A list with small dots, used for every plain list on the page. */
function Dots({ items }) {
  const t = useT();
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 leading-relaxed text-gray-700">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-600" aria-hidden />
          {t(item)}
        </li>
      ))}
    </ul>
  );
}

/** Heading on the left, content on the right: the same split as the home page. */
function Split({ id, title, text, children, className }) {
  const t = useT();
  return (
    <Section id={id} className={className}>
      <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">{t(title)}</h2>
          {text && <p className="mt-3 max-w-sm leading-relaxed text-gray-600">{t(text)}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </Section>
  );
}

/** Label and value rows between thin lines. */
function Rows({ rows }) {
  const t = useT();
  return (
    <dl className="divide-y divide-gray-200 border-y border-gray-200">
      {rows.map((row) => (
        <div key={row.label} className="flex min-h-[56px] items-center justify-between gap-6 py-3">
          <dt className="text-gray-700">{t(row.label)}</dt>
          <dd className="shrink-0 font-bold tabular-nums text-navy-900">{t(row.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function HousingClient() {
  const t = useT();
  return (
    <div className="bg-cream-50">
      <section className="border-b border-gray-200/80 px-6 pb-16 pt-14 md:px-12 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">
              {t("Për studentët e UP-së")}
            </p>
            <h1 className="page-title mt-4">{t("Banimi dhe mensa")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
              {t(
                "Qendra e Studentëve në Prishtinë ka konvikte dhe mensë për studentët e Universitetit të Prishtinës që vijnë nga larg. Këtu është gjithçka që duhet ta dish para se të aplikosh."
              )}
            </p>
            <p className="mt-4 text-sm text-gray-500">
              {t("Përditësuar më {date}. Burimet janë te lidhjet zyrtare më poshtë.", { date: UPDATED })}
            </p>
          </div>
          <Photo photo={PHOTOS.canteen} priority />
        </div>
      </section>

      <Section>
        <ul className="grid gap-x-8 gap-y-10 border-y border-gray-200 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((fact) => (
            <li key={fact.value}>
              <p className="font-display text-4xl font-bold text-navy-900 md:text-5xl">{t(fact.value)}</p>
              <p className="mt-2 leading-relaxed text-gray-600">{t(fact.label)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Split id="banimi" title="Kush mund të aplikojë" className="pt-0 md:pt-0">
        <Dots items={WHO} />
      </Split>

      <Split
        id="mensa"
        title="Mensa"
        text="Ushqimi kushton 15 € në muaj. Mensa është e hapur dy herë në ditë."
        className="pt-0 md:pt-0"
      >
        <h3 className="font-sans text-lg font-bold text-navy-900">{t("Orari")}</h3>
        <div className="mt-3">
          <Rows rows={MEAL_HOURS} />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-gray-500">
          {t("Orari na u tregua nga studentët që hanë aty, sepse Qendra nuk e publikon. Mund të ndryshojë gjatë pushimeve dhe afateve të provimeve.")}
        </p>
      </Split>

      <Split
        title="Si ndahen vendet"
        text="Vendet u jepen studentëve me më shumë pikë. Kështu i numëroi konkursi i fundit që i publikoi të plota (2025/26)."
        className="bg-surface/60"
      >
        <h3 className="font-sans text-lg font-bold text-navy-900">{t("Pikët bazë")}</h3>
        <div className="mt-3">
          <Rows rows={POINTS} />
        </div>

        <h3 className="mt-10 font-sans text-lg font-bold text-navy-900">{t("Pranim direkt")}</h3>
        <p className="mt-2 leading-relaxed text-gray-700">
          {t(
            "Pa marrë parasysh pikët, pranohen studentët 25 km e më larg me notë mesatare 9,00 e më shumë në Mjekësi, Fakultetin Teknik dhe Matematikë e Shkenca Natyrore, ose 9,50 e më shumë në fakultetet e tjera."
          )}
        </p>

        <h3 className="mt-10 font-sans text-lg font-bold text-navy-900">{t("Pikë shtesë")}</h3>
        <div className="mt-3">
          <Rows rows={BONUSES} />
        </div>

        <h3 className="mt-10 font-sans text-lg font-bold text-navy-900">{t("Dokumentet")}</h3>
        <div className="mt-3">
          <Dots
            items={[
              "Nota, largësia, invaliditeti i prindit dhe asistenca sociale llogariten vetë nga sistemi. Nuk ke nevojë t'i ngarkosh.",
              "Për kategoritë e tjera ngarkon vërtetimin përkatës në sistem gjatë aplikimit.",
              "Nëse aplikon vëllai ose motra pas teje, ata shkruajnë numrin tënd personal në fushën e caktuar.",
            ]}
          />
        </div>
      </Split>

      <Split
        title="Kalendari i vitit"
        text="Datat e vitit akademik 2026/27. Çdo vit konkursi hapet rreth mesit të shtatorit."
      >
        <ol className="divide-y divide-gray-200 border-y border-gray-200">
          {CALENDAR.map((step) => (
            <li key={step.date} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <span className="font-bold tabular-nums text-burgundy-600">{step.date}</span>
              <span className="leading-relaxed text-gray-700">{t(step.text)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">
          {t("Fletëpagesat duhet të paguhen në afat. Përndryshe e humb vendin.")}
        </p>
      </Split>

      <Split
        id="lirimi"
        title="Lirimi nga pagesa"
        text="Studentët që banojnë në konvikt mund të kërkojnë të mos e paguajnë. Për 2026/27 aplikohet më 14–16 dhjetor 2026."
        className="bg-surface/60"
      >
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="font-sans text-lg font-bold text-navy-900">{t("Kush ka të drejtë")}</h3>
            <div className="mt-3">
              <Dots items={EXEMPT_WHO} />
            </div>
          </div>
          <div>
            <h3 className="font-sans text-lg font-bold text-navy-900">{t("Çfarë dorëzon")}</h3>
            <div className="mt-3">
              <Dots items={EXEMPT_DOCS} />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-600">
              {t("I dorëzon te personi zyrtar në konviktin ku banon.")}
            </p>
          </div>
        </div>
      </Split>

      <Split id="lidhjet" title="Lidhjet zyrtare" text="Kontrollo gjithmonë njoftimin e fundit të Qendrës para se të aplikosh.">
        <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-surface p-5 transition-colors hover:border-burgundy-600/50"
              >
                <span className="flex items-center justify-between gap-3 font-semibold text-navy-900 group-hover:text-burgundy-600">
                  {t(link.label)}
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-burgundy-600" aria-hidden />
                </span>
                <span className="mt-1.5 text-sm leading-relaxed text-gray-600">{t(link.text)}</span>
              </a>
            </li>
          ))}
          <li>
            <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-surface p-5">
              <span className="font-semibold text-navy-900">{t("Qendra e Studentëve")}</span>
              <span className="mt-1.5 text-sm leading-relaxed text-gray-600">
                {t("Rr. Agim Ramadani, Prishtinë")}
                <br />
                <a href="tel:+38338223951" className="font-semibold text-burgundy-600 hover:underline">
                  038 223 951
                </a>
                {" · "}
                {t("E hënë–e premte, 08:00–16:00")}
              </span>
            </div>
          </li>
        </ul>
      </Split>

      <Section className="pt-0 md:pt-0">
        <div className="flex flex-col gap-8 rounded-3xl bg-ink p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight text-white md:text-4xl">
              {t("Di diçka që mungon këtu?")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-white/75 md:text-lg">
              {t(
                "Sa racione jepen në ditë dhe çfarë ka zakonisht në menu nuk janë publikuar. Nëse ha në mensë ose banon në konvikt, na trego në Viber dhe e shtojmë."
              )}
            </p>
          </div>
          <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber shrink-0 px-6">
            <ViberIcon className="h-5 w-5" />
            {t("Na shkruaj në Viber")}
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
        <p className="mt-8 text-sm leading-relaxed text-gray-500">
          {t(
            "E-Studenti nuk është Qendra e Studentëve. Studion në një universitet tjetër publik? Pyet zyrën e studentëve të universitetit tënd për banimin."
          )}
        </p>
      </Section>
    </div>
  );
}

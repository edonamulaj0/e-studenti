"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Github, Instagram, Send } from "lucide-react";
import { WORKER_URL } from "../lib/worker-url";
import { PHOTOS } from "../lib/photos";
import ViberIcon, { VIBER_URL } from "../components/ViberIcon";
import Photo from "../components/Photo";
import Section from "../components/Section";
import { useT } from "../components/Preferences";
import { useSearchParam } from "../lib/use-client";

const GITHUB_URL = "https://github.com/edonamulaj0/e-studenti";
const INSTAGRAM_URL = "https://www.instagram.com/estudenti.hub";

const SUBJECTS = ["Raportoj material", "Kërkesë heqjeje", "Problem teknik", "Bashkëpunim", "Tjetër"];

/** The path a material takes, from a student's notes to everyone's screen. */
const STEPS = [
  {
    title: "Studentët ngarkojnë",
    text: "Shënime, ushtrime dhe provime nga lëndët që i kanë kaluar, me emrin e tyre ose anonimisht.",
  },
  {
    title: "Moderatorët kontrollojnë",
    text: "Materialet e reja shikohen para se të dalin: a lexohen, a janë te lënda e duhur, a lejohen të ndahen. Çdo raportim kontrollohet.",
  },
  {
    title: "Të gjithë i marrin falas",
    text: "Për t'i parë dhe shkarkuar nuk të duhet llogari. Llogaria duhet vetëm për të ngarkuar dhe për të ndjekur lëndët.",
  },
];

/** What an ambassador does, in the order they usually start. */
const AMBASSADOR_TASKS = [
  "Sjell materialet dhe provimet e viteve të kaluara nga fakulteti yt.",
  "Kontrollon materialet e reja të lëndëve që i njeh.",
  "Na tregon kur ndryshon diçka: afatet, konkursi, oraret.",
];

const PRINCIPLES = [
  {
    title: "Falas, përgjithmonë",
    text: "Pa reklama, pa abonime dhe pa shitje të dhënash. Kjo nuk ndryshon.",
  },
  {
    title: "Jo zyrtare",
    text: "Jemi studentë. Asnjë universitet nuk na mbështet dhe ne nuk flasim në emër të tyre.",
  },
  {
    title: "Kodi i hapur",
    text: "Kushdo mund ta lexojë kodin në GitHub dhe të shohë si punon faqja.",
    href: GITHUB_URL,
    linkLabel: "Shiko kodin",
    external: true,
  },
  {
    title: "Autorët vendosin",
    text: "Nëse një material është yti dhe do që ta heqim, e heqim sa më shpejt.",
    href: "/informacione?subject=K%C3%ABrkes%C3%AB%20heqjeje#kontakt",
    linkLabel: "Kërko heqjen",
  },
];

/** People who uploaded materials, read live; the web contributor is added by hand. */
function useContributors() {
  const [contributors, setContributors] = useState(null);
  useEffect(() => {
    let active = true;
    fetch(`${WORKER_URL}/?action=contributors`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => active && setContributors(Array.isArray(data?.contributors) ? data.contributors : []))
      .catch(() => active && setContributors([]));
    return () => {
      active = false;
    };
  }, []);
  if (contributors === null) return null;
  return [
    ...contributors.filter((c) => `${c.name || ""} ${c.surname || ""}`.trim() !== "Leart Lama"),
    { name: "Leart", surname: "Lama", webNote: "Kontriboi në web" },
  ];
}

function ContactForm() {
  const t = useT();
  const [senderName, setSenderName] = useState("");
  // Links elsewhere can pick the subject, e.g. ?subject=Bashkëpunim#kontakt
  const requested = useSearchParam("subject");
  const [chosenSubject, setSubject] = useState(null);
  const subject = chosenSubject ?? (SUBJECTS.includes(requested) ? requested : SUBJECTS[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch(`${WORKER_URL}/?action=contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, subject, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Dërgimi dështoi.");
      setStatus("success");
      setSenderName("");
      setSubject(SUBJECTS[0]);
      setMessage("");
    } catch (err) {
      setStatus("error");
      setError(err.message || "Dërgimi dështoi.");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-3xl border border-gray-200 bg-surface p-6 md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-900">{t("Emri juaj")}</span>
          <input required value={senderName} onChange={(e) => setSenderName(e.target.value)} className="input-srh" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-900">{t("Subjekti")}</span>
          <select required value={subject} onChange={(e) => setSubject(e.target.value)} className="input-srh">
            {SUBJECTS.map((item) => (
              <option key={item} value={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-900">{t("Mesazhi")}</span>
        <textarea
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
          className="input-srh min-h-[150px] resize-y py-3"
        />
        <span className="mt-1 block text-right text-xs text-gray-500">{message.length}/2000</span>
      </label>

      {status === "success" && (
        <p role="status" className="rounded-2xl border border-success-green/20 bg-success-green/10 p-4 font-semibold text-success-text">
          {t("Mesazhi juaj u pranua. Për përgjigje direkte, na shkruani në Instagram: @estudenti.hub.")}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-2xl border border-burgundy-600/20 bg-burgundy-50 p-4 font-semibold text-burgundy-600">
          {t(error)}
        </p>
      )}

      <button type="submit" disabled={status === "sending"} className="btn-primary w-full text-base sm:w-auto sm:px-8">
        <Send className="h-5 w-5" aria-hidden />
        {status === "sending" ? t("Duke dërguar...") : t("Dërgo mesazhin")}
      </button>
    </form>
  );
}

/** A channel to reach us: one row each, the same height. */
function Channel({ href, icon: Icon, label, value }) {
  const t = useT();
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex min-h-[72px] items-center gap-4 py-3"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-600">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-wider text-gray-500">{label}</span>
          <span className="block truncate font-semibold text-navy-900 group-hover:text-burgundy-600">{t(value)}</span>
        </span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-burgundy-600" aria-hidden />
      </a>
    </li>
  );
}

export default function InformacionePage() {
  const t = useT();
  const contributors = useContributors();

  return (
    <div className="bg-cream-50">
      {/* Who we are, in two sentences */}
      <section className="border-b border-gray-200/80 px-6 pb-16 pt-14 md:px-12 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="page-kicker mb-5">{t("Rreth nesh")}</p>
            <h1 className="page-title">{t("Nga studentët, për studentët.")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
              {t(
                "E-Studenti nisi sepse materialet e mira humbnin nëpër grupe dhe telefona. Tani i mbledhim në një vend, bashkë me gjithçka që të duhet për të zgjedhur dhe për të përfunduar studimet."
              )}
            </p>
            <p className="mt-4 text-sm text-gray-500">
              {t("Faqe komunitare, jo e lidhur zyrtarisht me asnjë universitet.")}
            </p>
          </div>
          <Photo photo={PHOTOS.philosophy} priority />
        </div>
      </section>

      {/* How a material gets here */}
      <Section title="Si funksionon" text="Çdo material kalon nëpër të njëjtat tre hapa.">
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t-2 border-navy-900 pt-6">
              <p className="font-display text-4xl font-bold tabular-nums text-burgundy-600">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-sans text-xl font-bold text-navy-900">{t(step.title)}</h3>
              <p className="mt-2 leading-relaxed text-gray-600">{t(step.text)}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* The people: ambassadors wanted, and everyone who has shared so far */}
      <Section id="ekipi" title="Njerëzit" className="bg-surface/60">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="font-sans text-xl font-bold text-navy-900">{t("Bëhu ambasador")}</h3>
            <p className="mt-2 leading-relaxed text-gray-600">
              {t("Në çdo fakultet duam një student që i njeh lëndët dhe njerëzit. Ambasadori:")}
            </p>
            <ul className="mt-4 space-y-3">
              {AMBASSADOR_TASKS.map((task) => (
                <li key={task} className="flex gap-3 leading-relaxed text-gray-700">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-600" aria-hidden />
                  {t(task)}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber px-6">
                <ViberIcon className="h-5 w-5" />
                {t("Na shkruaj në Viber")}
              </a>
              <Link
                href="/ambasadoret"
                className="inline-flex items-center gap-1.5 font-bold text-burgundy-600 hover:underline"
              >
                {t("Më shumë")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-sans text-xl font-bold text-navy-900">{t("Kontribuesit")}</h3>
            <p className="mt-2 leading-relaxed text-gray-600">
              {t("Faleminderit studentëve dhe profesorëve që kanë ndarë burime.")}
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {contributors === null
                ? [0, 1, 2, 3].map((i) => (
                    <li key={i} className="h-[76px] animate-pulse rounded-2xl bg-gray-200" aria-hidden />
                  ))
                : contributors.map((c, index) => (
                    <li
                      key={`${c.name}-${c.surname}-${index}`}
                      className="flex min-h-[76px] items-center gap-4 rounded-2xl border border-gray-200 bg-surface p-4"
                    >
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white"
                        aria-hidden
                      >
                        {c.name?.[0]}
                        {c.surname?.[0]}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-navy-900">
                          {c.name} {c.surname}
                        </span>
                        <span className="block truncate text-sm text-gray-600">
                          {c.webNote
                            ? t(c.webNote)
                            : `${c.faculty || t("Fakulteti")} · ${t("{n} materiale", { n: c.material_count })}`}
                        </span>
                      </span>
                    </li>
                  ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* What does not change */}
      <Section title="Parimet tona">
        <ul className="grid gap-x-12 gap-y-10 border-t border-gray-200 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((item) => (
            <li key={item.title}>
              <h3 className="font-sans text-lg font-bold text-navy-900">{t(item.title)}</h3>
              <p className="mt-2 leading-relaxed text-gray-600">{t(item.text)}</p>
              {item.href &&
                (item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline"
                  >
                    {t(item.linkLabel)}
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline"
                  >
                    {t(item.linkLabel)}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                ))}
            </li>
          ))}
        </ul>
        <p className="mt-10 text-sm text-gray-600">
          {t("Rregullat e plota:")}{" "}
          <Link href="/kushtet" className="font-semibold text-burgundy-600 hover:underline">
            {t("Kushtet")}
          </Link>
          {" · "}
          <Link href="/privatesia" className="font-semibold text-burgundy-600 hover:underline">
            {t("Privatësia")}
          </Link>
          {" · "}
          <Link href="/statistikat" className="font-semibold text-burgundy-600 hover:underline">
            {t("Statistikat")}
          </Link>
        </p>
      </Section>

      {/* Contact: the quick channels beside the form */}
      <Section id="kontakt" className="pt-0 md:pt-0">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">{t("Kontakti")}</h2>
            <p className="mt-3 max-w-sm leading-relaxed text-gray-600">
              {t("Për përgjigje të shpejtë, na shkruaj në Instagram. Formulari është për raportime dhe kërkesa.")}
            </p>
            <ul className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
              <Channel href={INSTAGRAM_URL} icon={Instagram} label="Instagram" value="@estudenti.hub" />
              <Channel href={VIBER_URL} icon={ViberIcon} label="Viber" value="Bashkohu në grup" />
              <Channel href={GITHUB_URL} icon={Github} label="GitHub" value="Kodi i faqes" />
            </ul>
          </div>
          <ContactForm />
        </div>
      </Section>
    </div>
  );
}

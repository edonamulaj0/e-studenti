"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import Section from "../components/Section";
import { useLang, useT } from "../components/Preferences";
import { ANSWERS, MAX_SCORE, PROFESSIONS, QUESTIONS, TYPES, fitOf, pick, scoreAnswers } from "../lib/careers";
import { ProfessionCard } from "../profesionet/professions-client";
import { PAGES, PER_PAGE, useTestProgress } from "./saved-progress";

/** One statement and its three answers, as a real radio group. */
function Question({ question, number, value, onAnswer }) {
  const lang = useLang();
  return (
    <fieldset className="border-b border-gray-200 py-6 last:border-b-0">
      <legend className="float-left w-full text-lg font-semibold leading-snug text-navy-900">
        <span className="mr-2 tabular-nums text-gray-400">{number}.</span>
        {pick(question.text, lang)}
      </legend>
      <div className="clear-both grid grid-cols-3 gap-2 pt-4">
        {ANSWERS.map((answer) => {
          const checked = value === answer.value;
          return (
            <label
              key={answer.value}
              className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-burgundy-600/20 ${
                checked
                  ? "border-burgundy-600 bg-burgundy-600 text-white"
                  : "border-gray-200 bg-surface text-navy-900 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name={question.id}
                value={answer.value}
                checked={checked}
                onChange={() => onAnswer(question.id, answer.value)}
                className="sr-only"
              />
              {pick(answer.label, lang)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Results({ answers, onRestart }) {
  const t = useT();
  const lang = useLang();
  const ranked = scoreAnswers(answers);
  const scores = Object.fromEntries(ranked.map((r) => [r.type, r.score]));
  const top = ranked.slice(0, 3);
  const matches = [...PROFESSIONS]
    .map((p) => ({ p, fit: fitOf(p.code, scores) }))
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 6)
    .map((m) => m.p);

  return (
    <>
      <Section>
        <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t("Rezultati yt")}</p>
        <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-navy-900 md:text-5xl">
          {top.map((r) => pick(TYPES[r.type].name, lang)).join(" · ")}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-gray-600">
          {t("Këto janë tre llojet e interesave që të përshkruajnë më mirë, nga më i forti.")}
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[2fr_1fr]">
          <ol className="grid gap-6 md:grid-cols-3">
            {top.map((r, i) => (
              <li key={r.type} className="border-t-2 border-navy-900 pt-5">
                <p className="font-display text-3xl font-bold tabular-nums text-burgundy-600">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 font-sans text-xl font-bold text-navy-900">{pick(TYPES[r.type].name, lang)}</h3>
                <p className="mt-2 leading-relaxed text-gray-600">{pick(TYPES[r.type].text, lang)}</p>
                <Link
                  href={`/profesionet?lloji=${r.type}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline"
                >
                  {t("Profesionet")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>

          <div>
            <h3 className="font-sans text-lg font-bold text-navy-900">{t("Të gjashtë llojet")}</h3>
            <dl className="mt-4 space-y-3">
              {ranked.map((r) => (
                <div key={r.type}>
                  <div className="flex justify-between text-sm">
                    <dt className="font-semibold text-navy-900">{pick(TYPES[r.type].name, lang)}</dt>
                    <dd className="tabular-nums text-gray-600">
                      {r.score} / {MAX_SCORE}
                    </dd>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200" aria-hidden>
                    <div className="h-full rounded-full bg-burgundy-600" style={{ width: `${(r.score / MAX_SCORE) * 100}%` }} />
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      <Section title="Profesionet që të përshtaten" className="bg-surface/60">
        <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((p) => (
            <li key={p.slug}>
              <ProfessionCard profession={p} />
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link href="/profesionet" className="btn-primary px-6">
            {t("Të gjitha profesionet")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <button type="button" onClick={onRestart} className="btn-outline px-6">
            <RotateCcw className="h-4 w-4" aria-hidden />
            {t("Bëje përsëri")}
          </button>
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-gray-500">
          {t(
            "Testi të orienton, nuk vendos për ty. Bazohet në gjashtë llojet e interesave të Holland-it, që përdoren gjerësisht në këshillimin për karrierë. Përgjigjet ruhen vetëm në këtë pajisje, që të mos humbin kur del nga faqja, dhe nuk na dërgohen neve."
          )}
        </p>
      </Section>
    </>
  );
}

export default function TestClient() {
  const t = useT();
  // -1: the introduction; 0…PAGES-1: a page of questions; PAGES: the results.
  // Saved on this device, so leaving the page and coming back picks up where you were.
  const { page, answers, setPage, answer, reset } = useTestProgress();
  const topRef = useRef(null);

  const go = (next) => {
    setPage(next);
    topRef.current?.scrollIntoView({ block: "start" });
  };
  const startOver = () => {
    reset(0);
    topRef.current?.scrollIntoView({ block: "start" });
  };
  const questions = page >= 0 && page < PAGES ? QUESTIONS.slice(page * PER_PAGE, (page + 1) * PER_PAGE) : [];
  const pageDone = questions.every((q) => answers[q.id] !== undefined);
  const answered = Object.keys(answers).length;

  return (
    <div className="bg-cream-50" ref={topRef}>
      <section className="scroll-mt-24 border-b border-gray-200/80 px-6 pb-14 pt-14 md:px-12 md:pb-20 md:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t("Pranimi")}</p>
          <h1 className="page-title mt-4">{t("Testi i interesave")}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
            {t(
              "Për secilën veprimtari, thuaj sa do të të pëlqente ta bësh. Mos mendo sa mirë e bën apo sa paguhet, vetëm nëse të pëlqen."
            )}
          </p>
          {page === -1 && (
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" onClick={() => go(0)} className="btn-primary px-6">
                {t("Fillo testin")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <p className="text-sm text-gray-600">
                {t("{n} pyetje · rreth 5 minuta · pa llogari", { n: QUESTIONS.length })}
              </p>
            </div>
          )}
        </div>
      </section>

      {page >= 0 && page < PAGES && (
        <Section>
          <div className="mx-auto max-w-3xl">
            <div className="flex items-center justify-between text-sm font-semibold text-gray-600">
              <span>{t("Hapi {n} nga {total}", { n: page + 1, total: PAGES })}</span>
              <span className="tabular-nums">
                {answered} / {QUESTIONS.length}
              </span>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"
              role="progressbar"
              aria-label={t("Përparimi")}
              aria-valuemin={0}
              aria-valuemax={QUESTIONS.length}
              aria-valuenow={answered}
            >
              <div
                className="h-full rounded-full bg-burgundy-600 transition-[width]"
                style={{ width: `${(answered / QUESTIONS.length) * 100}%` }}
              />
            </div>

            <div className="mt-6">
              {questions.map((q, i) => (
                <Question
                  key={q.id}
                  question={q}
                  number={page * PER_PAGE + i + 1}
                  value={answers[q.id]}
                  onAnswer={answer}
                />
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => go(page - 1)}
                className="btn-outline px-5"
                disabled={page === 0}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {t("Prapa")}
              </button>
              <button type="button" onClick={() => go(page + 1)} disabled={!pageDone} className="btn-primary px-6 disabled:opacity-40">
                {page === PAGES - 1 ? t("Shiko rezultatin") : t("Vazhdo")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {!pageDone && <p className="mt-3 text-right text-sm text-gray-500">{t("Përgjigju të gjashtave për të vazhduar.")}</p>}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-5 text-sm text-gray-500">
              <span>{t("Përgjigjet ruhen në këtë pajisje. Mund të dalësh dhe të vazhdosh më vonë.")}</span>
              {answered > 0 && (
                <button type="button" onClick={startOver} className="font-semibold text-burgundy-600 hover:underline">
                  {t("Fillo nga e para")}
                </button>
              )}
            </div>
          </div>
        </Section>
      )}

      {page === PAGES && (
        <Results
          answers={answers}
          onRestart={startOver}
        />
      )}
    </div>
  );
}

import { T } from "../components/Preferences";

export const metadata = {
  title: "Politika e privatësisë",
  description:
    "Politika e privatësisë për E-Studenti: çfarë të dhënash mbledhim, si funksionon postimi anonim, shërbimet e treta dhe të drejtat tuaja.",
  alternates: {
    canonical: "https://e-studenti.com/privatesia",
  },
};

const sections = [
  {
    title: "Kush jemi",
    text: "E-Studenti është një platformë komunitare e ndërtuar nga studentë — shërbim jozyrtar, i palidhur me asnjë universitet, dhe iniciativë jofitimprurëse.",
  },
  {
    title: "Çfarë mbledhim",
    text: "Materialet dhe burimet publike mund të shfletohen pa llogari. Kur krijoni llogari, ruajmë emrin, mbiemrin (nëse jepet) dhe emailin për hyrje, verifikim dhe menaxhim të përmbajtjes që dërgoni. Kur ngarkoni materiale ose dërgoni lidhje burimesh, ruajmë metadatat e përmbajtjes, lidhjet e skedarëve/faqeve dhe identitetin e dërguesit (i fshehur publikisht nëse zgjidhni anonimitet).",
  },
  {
    title: "Si funksionon postimi anonim",
    text: "Kur zgjidhni postim anonim për materiale ose lidhje, emri juaj shfaqet publikisht si \"Anonim\" dhe emri real përjashtohet nga kërkimi dhe përgjigjet publike të API-së. Kjo nuk është anonimitet absolut: moderatorët mund ta shohin identitetin real vetëm për moderim, raportime dhe trajtim abuzimi.",
  },
  {
    title: "Lidhjet e jashtme (Burime shtesë)",
    text: "Lidhjet e dërguara në /burime ruhen me URL origjinale dhe të zgjidhura (pas shkurtimeve). Vetëm lidhjet e aprovuara shfaqen publikisht. Ne nuk kontrollojmë përmbajtjen e faqeve të jashtme pas publikimit — përdoruesit njoftohen para se të dalin nga platforma.",
  },
  {
    title: "Kërkesat dhe lëndët që ndiqni",
    text: "Kur bëni ose mbështetni një kërkesë për material, ruajmë kërkesën dhe votën tuaj; publikisht shfaqet vetëm lënda dhe numri i votave, kurrë emri juaj. Kur kërkesa plotësohet, ju dërgojmë një email me lidhjen. Nëse ndiqni një lëndë, ju dërgojmë një email në javë me materialet e reja; çdo email ka një lidhje për t'u çregjistruar menjëherë, dhe lëndët i menaxhoni te \"Lëndët që ndiqni\".",
  },
  {
    title: "Shërbimet e treta",
    text: "Përdorim Cloudflare (Workers, D1, R2, Pages) për hostim, ruajtje skedarësh dhe siguri. Email-et e verifikimit dërgohen përmes Resend. Nëse është konfiguruar, Google Safe Browsing mund të kontrollojë URL-të e dërguara për alarme sigurie — vetëm si flamur moderimi, jo bllokim automatik. Statistika të përgjithshme hostimi (vizita, lloji shfletuesi) mund të përdoren për mirëmbajtje.",
  },
  {
    title: "Ruajtja, shkarkimi dhe fshirja",
    text: "Te \"Materiale të mia\" mund të shkarkoni një kopje të të dhënave tuaja (profili, materialet dhe lidhjet që keni dërguar, raportet që keni bërë) dhe ta fshini llogarinë vetë. Fshirja heq emrin, mbiemrin dhe emailin tuaj dhe fshin përgjithmonë çdo material ose lidhje që nuk është publikuar. Materialet dhe lidhjet e publikuara mbeten të dukshme si \"Anonim\" dhe nuk mund të ndryshohen ose fshihen më nga ju — vetëm një moderator mund t'i heqë; për heqje shkruani në formularin e kontaktit ose Instagram @estudenti.hub.",
  },
  {
    title: "Pa monetizim / pa shitje të dhënash",
    text: "Monetizimi nuk do të ndodhë kurrë — as tani, as në të ardhmen. E-Studenti mbetet jofitimprurës dhe falas: nuk shesim të dhëna personale te palë të treta, nuk shfaqim reklama, nuk kërkojmë abonime dhe nuk e përdorim platformën për fitim financiar në asnjë formë. Ky angazhim është i përhershëm.",
  },
  {
    title: "Statistikat e përdorimit",
    text: "Për të treguar performancën e platformës, shfaqim statistika publike agregate (shikime, shkarkime, kontribues më aktivë, aktivitet sipas fakultetit) në faqen /statistikat. Këto statistika janë gjithmonë të agreguara — nuk shfaqim kurrë se cili përdorues specifik ka shikuar apo shkarkuar një material të caktuar. Materialet e postuara në mënyrë anonime nuk shfaqin kurrë emrin real të kontribuesit, as në këtë faqe. Që një shikim të mos numërohet dy herë, shfletuesi krijon një numër të rastësishëm për seancën, i cili nuk lidhet me llogarinë tuaj dhe fshihet kur mbyllni skedën. Statistikat numërohen që nga gushti 2026.",
  },
  {
    title: "Çfarë ruhet në pajisjen tuaj",
    text: "Disa zgjedhje ruhen vetëm në shfletuesin tuaj dhe nuk na dërgohen neve: tema (e çelët ose e errët), gjuha, pamja e listës së materialeve dhe përgjigjet e testit të interesave, që të mos humbin kur dilni nga faqja. Programi i parë që zgjidhni për krahasim ruhet vetëm derisa ta mbyllni skedën. Kur jeni të kyçur, shfletuesi mban një cookie hyrjeje (HttpOnly) që ju mban brenda; ajo fshihet kur dilni. Nuk përdorim cookie reklamash apo gjurmimi. Këto të dhëna i fshini kur pastroni të dhënat e faqes në shfletues; përgjigjet e testit i fshini edhe me \"Fillo nga e para\".",
  },
  {
    title: "Kontakt për privatësi",
    text: "Për pyetje, kërkesa aksesi ose fshirjeje të dhënash, përdorni formularin e kontaktit te /informacione#kontakt ose shkruani në Instagram: @estudenti.hub.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="page-shell">
      <div className="section-shell max-w-4xl">
        <header className="mb-10">
          <p className="page-kicker mb-4">
            <T>Ligjore</T>
          </p>
          <h1 className="page-title mb-4">
            <T>Politika e privatësisë</T>
          </h1>
          <p className="page-subtitle max-w-2xl">
            <T>Si trajtojmë të dhënat tuaja në E-Studenti — thjesht, transparent dhe vetëm për funksionimin e platformës.</T>
          </p>
          <p className="mt-3 text-sm text-gray-500">
            <T>Përditësuar më 13 dhjetor 2026.</T>
          </p>
        </header>

        <div className="grid gap-5">
          {sections.map((section) => (
            <section key={section.title} className="surface-card p-6 md:p-7">
              <h2 className="mb-3 text-2xl font-semibold text-navy-900">
                <T>{section.title}</T>
              </h2>
              <p className="leading-relaxed text-gray-600"><T>{section.text}</T></p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
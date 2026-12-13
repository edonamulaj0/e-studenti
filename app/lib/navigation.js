// The site's sections, in one place. The navbar, its mobile menu, the section
// pages, the home page and the footer all read this list, so they always name
// and order things alike.
import { VIBER_URL } from "../components/ViberIcon";

/**
 * @typedef {{ href: string, label: string, text: string, details?: string, external?: boolean }} NavLink
 * @typedef {{ key: string, href: string, label: string, audience: string, text: string, intro: string, links: NavLink[] }} NavGroup
 */

/** @type {NavGroup[]} */
export const NAV_GROUPS = [
  {
    key: "pranimi",
    href: "/pranimi",
    label: "Pranimi",
    audience: "Për maturantët",
    text: "Ku mund të studiosh, si krahasohen programet dhe si të përgatitesh për provimin pranues.",
    intro:
      "Para se të zgjedhësh: zbulo çfarë të intereson, shiko profesionet që lidhen me të, gjej programet që të çojnë aty dhe përgatitu për provimin pranues.",
    links: [
      {
        href: "/testi",
        label: "Testi i interesave",
        text: "36 pyetje të shkurtra që tregojnë çfarë lloj pune të përshtatet.",
        details:
          "Përgjigju për aktivitete të përditshme dhe merr tre llojet e interesave që të përshkruajnë më mirë, me profesionet që u përshtaten. Zgjat rreth 5 minuta, dhe përgjigjet mbeten vetëm në pajisjen tënde.",
      },
      {
        href: "/profesionet",
        label: "Profesionet",
        text: "Çfarë bën një infermier, një programues apo një jurist, dhe ku studiohet.",
        details:
          "Për çdo profesion: çfarë bën gjatë ditës, çfarë aftësish kërkon dhe cilat programe në Kosovë të çojnë aty.",
      },
      {
        href: "/universitetet",
        label: "Universitetet",
        text: "Universitetet publike dhe private, me fakultetet, programet dhe lëndët e tyre.",
        details:
          "Të gjitha institucionet e akredituara në Kosovë. Hap një universitet për fakultetet e tij, pastaj një fakultet për programet, dhe një program për lëndët sipas vitit.",
      },
      {
        href: "/krahaso",
        label: "Krahaso programet",
        text: "Disa programe krah për krah: niveli, kreditet ECTS, kuota, kampusi.",
        details: "Zgjidh dy programe dhe shiko ku ndryshojnë, rresht për rresht.",
      },
      {
        href: "/materialet?type=Provime%20Pranuese",
        label: "Provime pranuese",
        text: "Provimet e viteve të kaluara, të ndara nga ata që i kanë dhënë.",
        details:
          "Mënyra më e mirë për t'u përgatitur: shiko si duken pyetjet e vërteta të viteve të kaluara, sipas fakultetit.",
      },
    ],
  },
  {
    key: "studimet",
    href: "/studimet",
    label: "Studimet",
    audience: "Për studentët",
    text: "Materialet për çdo lëndë, nga studentët që e kanë kaluar para teje, dhe ku të banosh.",
    intro:
      "Gjithçka që të duhet gjatë studimeve: materialet e lëndëve, ndihma nga studentët e tjerë, dhe banimi me mensën.",
    links: [
      {
        href: "/materialet",
        label: "Materialet",
        text: "Ligjërata, ushtrime, afate dhe provime, sipas fakultetit dhe lëndës.",
        details:
          "Shënime, ushtrime dhe provime të ndara nga studentët. Filtro sipas universitetit, fakultetit, nivelit, llojit ose lëndës.",
      },
      {
        href: "/kerkesat",
        label: "Kërkesat",
        text: "Kërko një material që mungon, ose ndihmo dikë që e kërkon.",
        details: "Nëse nuk e gjen një material, kërkoje këtu. Dikush që e ka mund ta ngarkojë për ty.",
      },
      {
        href: "/burime",
        label: "Burime shtesë",
        text: "Video, libra dhe faqe të dobishme, të zgjedhura nga studentët.",
        details: "Lidhje drejt kurseve, videove dhe librave jashtë faqes, të kontrolluara nga moderatorët.",
      },
      {
        href: "/llogaria/ngarko",
        label: "Ngarko material",
        text: "Ndaj shënimet e tua. Mund t'i ngarkosh edhe në mënyrë anonime.",
        details: "Ndihmo studentët pas teje. Mund të ngarkosh me emrin tënd ose anonimisht.",
      },
      {
        href: "/banimi-dhe-mensa",
        label: "Banimi dhe mensa",
        text: "Konviktet dhe mensa e Qendrës së Studentëve: çmimi, kushtet, afatet.",
        details:
          "Kush mund të banojë në konvikt, sa kushton, si ndahen vendet dhe kur hapet konkursi, me lidhjet zyrtare.",
      },
    ],
  },
  {
    key: "mundesite",
    href: "/mundesite",
    label: "Mundësitë",
    audience: "Për studime jashtë",
    text: "Një semestër në një universitet evropian, ose një master me bursë.",
    intro: "Studimet nuk mbarojnë në Kosovë. Këtu janë thirrjet për të studiuar një semestër ose një master jashtë.",
    links: [
      {
        href: "/erasmus",
        label: "Thirrjet Erasmus+",
        text: "Thirrjet për mobilitet të universiteteve të Kosovës, të kontrolluara çdo ditë.",
        details:
          "Thirrjet e hapura për një semestër jashtë, nga universitetet e Kosovës, me afatin dhe lidhjen te thirrja zyrtare.",
      },
      {
        href: "/erasmus#mundus",
        label: "Erasmus Mundus",
        text: "Programe master në disa vende të Evropës, shpesh me bursë të plotë.",
        details: "Masterë të përbashkët në dy ose më shumë vende evropiane, shpesh me bursë që mbulon gjithçka.",
      },
    ],
  },
  {
    key: "komuniteti",
    href: "/komuniteti",
    label: "Komuniteti",
    audience: "Për të gjithë",
    text: "Kush e mban gjallë E-Studenti dhe ku mund të pyesësh.",
    intro: "E-Studenti e mbajnë gjallë studentët. Këtu gjen ku të pyesësh, kush jemi dhe si të bëhesh pjesë.",
    links: [
      {
        href: VIBER_URL,
        external: true,
        label: "Grupi në Viber",
        text: "Pyet për lëndët, provimet apo konkursin dhe merr njoftimet e reja.",
        details: "Vendi më i shpejtë për të pyetur. Aty dalin edhe njoftimet e reja.",
      },
      {
        href: "/ambasadoret",
        label: "Ambasadorët",
        text: "Studentët që e përfaqësojnë E-Studenti në fakultetin dhe universitetin e tyre.",
        details: "Kush janë, çfarë bëjnë dhe si mund të bëhesh njëri prej tyre.",
      },
      {
        href: "/informacione",
        label: "Rreth nesh",
        text: "Kush jemi, si funksionon platforma dhe si i trajtojmë materialet.",
        details: "Pse e nisëm, si kontrollohen materialet dhe parimet që nuk ndryshojnë.",
      },
      {
        href: "/statistikat",
        label: "Statistikat",
        text: "Sa materiale janë ndarë, sa shikohen e shkarkohen, dhe ku.",
        details: "Materialet, shikimet, shkarkimet, kontribuesit më aktivë dhe aktiviteti sipas fakultetit, pa të dhëna për persona.",
      },
      {
        href: "/rreth-nesh/pyetje-te-shpeshta",
        label: "Pyetje të shpeshta",
        text: "Përgjigjet për pyetjet që na bëhen më shpesh.",
        details: "Llogaria, ngarkimi, anonimiteti dhe raportimet, të shpjeguara shkurt.",
      },
      {
        href: "/informacione#kontakt",
        label: "Kontakti",
        text: "Na shkruaj për një gabim, një ide, ose për t'u bërë pjesë e ekipit.",
        details: "Formulari për raportime dhe kërkesa, dhe lidhjet për Instagram dhe Viber.",
      },
    ],
  },
];

/** The account menu; `moderator` links show only to moderators. */
export const ACCOUNT_LINKS = [
  { href: "/llogaria/materiale-e-mia", label: "Materialet e mia" },
  { href: "/llogaria/ngarko", label: "Ngarko material" },
  { href: "/llogaria/ndjekjet", label: "Lëndët që ndiqni" },
  { href: "/llogaria/moderim", label: "Moderimi", moderator: true },
];

export const getGroup = (key) => NAV_GROUPS.find((group) => group.key === key) || null;

/**
 * Whether the page at `pathname` belongs to this group (it lights up in the bar).
 * A link with a query, like Provime pranuese (/materialet?type=…), is a filtered
 * view of another group's page, so it does not claim that page.
 */
export function groupIsActive(group, pathname) {
  if (!pathname || pathname === "/") return false;
  if (pathname === group.href) return true;
  return group.links.some((link) => {
    if (link.external || link.href.includes("?")) return false;
    const path = link.href.split("#")[0];
    return pathname === path || pathname.startsWith(`${path}/`);
  });
}

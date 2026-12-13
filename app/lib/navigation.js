// The site's sections, in one place. The navbar, its mobile menu, the home page
// and the footer all read this list, so they always name and order things alike.
import { VIBER_URL } from "../components/ViberIcon";

/**
 * @typedef {{ href: string, label: string, text: string, external?: boolean }} NavLink
 * @typedef {{ key: string, label: string, audience: string, text: string, links: NavLink[] }} NavGroup
 */

/** @type {NavGroup[]} */
export const NAV_GROUPS = [
  {
    key: "pranimi",
    label: "Pranimi",
    audience: "Për maturantët",
    text: "Ku mund të studiosh, si krahasohen programet dhe si të përgatitesh për provimin pranues.",
    links: [
      {
        href: "/universitetet",
        label: "Universitetet",
        text: "Universitetet publike dhe private, me programet dhe kuotat e tyre.",
      },
      {
        href: "/krahaso",
        label: "Krahaso programet",
        text: "Disa programe krah për krah: niveli, kreditet ECTS, kuota, kampusi.",
      },
      {
        href: "/materialet?type=Provime%20Pranuese",
        label: "Provime pranuese",
        text: "Provimet e viteve të kaluara, të ndara nga ata që i kanë dhënë.",
      },
      {
        href: "/fakultetet",
        label: "Fakultetet e UP-së",
        text: "14 fakultetet e Universitetit të Prishtinës, me lëndët e tyre.",
      },
    ],
  },
  {
    key: "studimet",
    label: "Studimet",
    audience: "Për studentët",
    text: "Materialet për çdo lëndë, nga studentët që e kanë kaluar para teje.",
    links: [
      {
        href: "/materialet",
        label: "Materialet",
        text: "Ligjërata, ushtrime, afate dhe provime, sipas fakultetit dhe lëndës.",
      },
      {
        href: "/kerkesat",
        label: "Kërkesat",
        text: "Kërko një material që mungon, ose ndihmo dikë që e kërkon.",
      },
      {
        href: "/burime",
        label: "Burime shtesë",
        text: "Video, libra dhe faqe të dobishme, të zgjedhura nga studentët.",
      },
      {
        href: "/llogaria/ngarko",
        label: "Ngarko material",
        text: "Ndaj shënimet e tua. Mund t'i ngarkosh edhe në mënyrë anonime.",
      },
    ],
  },
  {
    key: "mundesite",
    label: "Mundësitë",
    audience: "Për studime jashtë",
    text: "Një semestër në një universitet evropian, ose një master me bursë.",
    links: [
      {
        href: "/erasmus",
        label: "Thirrjet Erasmus+",
        text: "Thirrjet për mobilitet të universiteteve të Kosovës, të kontrolluara çdo ditë.",
      },
      {
        href: "/erasmus#mundus",
        label: "Erasmus Mundus",
        text: "Programe master në disa vende të Evropës, shpesh me bursë të plotë.",
      },
    ],
  },
  {
    key: "komuniteti",
    label: "Komuniteti",
    audience: "Për të gjithë",
    text: "Kush e mban gjallë E-Studenti dhe ku mund të pyesësh.",
    links: [
      {
        href: VIBER_URL,
        external: true,
        label: "Grupi në Viber",
        text: "Pyet për lëndët, provimet apo konkursin dhe merr njoftimet e reja.",
      },
      {
        href: "/informacione",
        label: "Rreth nesh",
        text: "Kush jemi, si funksionon platforma dhe si i trajtojmë materialet.",
      },
      {
        href: "/rreth-nesh/pyetje-te-shpeshta",
        label: "Pyetje të shpeshta",
        text: "Përgjigjet për pyetjet që na bëhen më shpesh.",
      },
      {
        href: "/informacione#kontakt",
        label: "Kontakti",
        text: "Na shkruaj për një gabim, një ide, ose për t'u bërë pjesë e ekipit.",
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

/**
 * Whether the page at `pathname` belongs to this group (it lights up in the bar).
 * A link with a query, like Provime pranuese (/materialet?type=…), is a filtered
 * view of another group's page, so it does not claim that page.
 */
export function groupIsActive(group, pathname) {
  if (!pathname || pathname === "/") return false;
  return group.links.some((link) => {
    if (link.external || link.href.includes("?")) return false;
    const path = link.href.split("#")[0];
    return pathname === path || pathname.startsWith(`${path}/`);
  });
}

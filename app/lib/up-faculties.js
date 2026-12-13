// The University of Prishtina's faculties: what the accreditation list does not say.
// Keyed by the faculty code materials are filed under (shared/material-options.mjs).
// Moved here from the old /fakultetet pages; programmes come from the directory data.

/** @type {Record<string, { description: string, departments: string[], email?: string, phone?: string, website?: string }>} */
export const UP_FACULTY_DETAILS = {
  ART: {
    description: "Fakulteti i Arteve ofron programe në artet e bukura, muzikë, dramë dhe disiplina të tjera krijuese, duke nxitur shprehjen artistike dhe zhvillimin kulturor.",
    departments: ["Artet e Bukura", "Artet Dramatike", "Artet Muzikore"],
    email: "arte@uni-pr.edu",
    phone: "+383 38 247 129",
    website: "http://arte.uni-pr.edu/",
  },
  ECON: {
    description: "Fakulteti i Ekonomisë ofron programe në ekonomi, administrim biznesi, menaxhim dhe fusha të tjera të lidhura me të, duke i përgatitur studentët për karriera në sektorët e biznesit dhe ekonomisë.",
    departments: ["Banka dhe Financa", "Menaxhment", "Marketing", "Ekonomiks", "Kontabilitet", "Ekonomi e aplikuar dhe menaxhment"],
    email: "ekonomiku@uni-pr.edu",
    phone: "+383 38 228 966",
    website: "http://ekonomiku.uni-pr.edu/",
  },
  EDU: {
    description: "Fakulteti i Edukimit ofron programe trajnimi për mësues dhe edukative, duke përgatitur edukatorë për nivele të ndryshme të sistemit arsimor.",
    departments: ["Edukimi në Fëmijëri të Hershme (0-6 vjeç)", "Edukimi Fillor", "Pedagogji e Përgjithshme"],
    email: "edukimi@uni-pr.edu",
    phone: "+383 38 229 201",
    website: "http://edukimi.uni-pr.edu/",
  },
  FA: {
    description: "Fakulteti i Arkitekturës përqendrohet posaçërisht në disiplinat e dizajnit arkitektonik, planifikimit urban dhe dizajnit mjedisor.",
    departments: ["Arkitekturë"],
    email: "arkitektura@uni-pr.edu",
    phone: "+383 38 224 751",
    website: "http://fa.uni-pr.edu/",
  },
  FBV: {
    description: "Fakulteti i Bujqësisë dhe Veterinarisë ofron arsim në shkencat bujqësore, mjekësinë veterinare dhe fusha të tjera që mbështesin zhvillimin rural.",
    departments: ["Prodhim bimor", "Ekonomia e bujqësisë", "Prodhimtari shtazore", "Teknologji ushqimore me bioteknologji"],
    email: "fbv@uni-pr.edu",
    phone: "+383 38 603 668",
    website: "http://fbv.uni-pr.edu/",
  },
  FEFS: {
    description: "FEFS ofron programe në edukim fizik, menaxhim sportiv, kineziologji dhe disiplina të lidhura me sportin dhe aktivitetin fizik.",
    departments: ["Edukim Fizik dhe Sport"],
    email: "fefs@uni-pr.edu",
    phone: "+383 38 243 747",
    website: "http://fefs.uni-pr.edu/",
  },
  FFL: {
    description: "Fakulteti i Filologjisë i është kushtuar studimit të gjuhës, letërsisë dhe kulturës. Ofron programe të larmishme që mbulojnë gjuhë të ndryshme, teori letrare dhe studime kulturore, duke nxitur të menduarit kritik dhe aftësitë e komunikimit.",
    departments: ["Gjuhë Shqipe", "Letërsi Shqipe", "Gjuhë dhe Letërsi Angleze", "Gjuhë dhe Letërsi Gjermane", "Gjuhë dhe Letërsi Frënge", "Orientalistikë", "Gjuhë dhe Letërsi Turke", "Gazetari"],
    email: "filologjia@uni-pr.edu",
    phone: "+383 38 222 970",
    website: "http://filologjia.uni-pr.edu/",
  },
  FFZ: {
    description: "Fakulteti i Filozofisë ofron programe në filozofi, psikologji, sociologji dhe disiplina të lidhura me shkencat humane, duke nxitur të menduarit kritik dhe kërkimin në shkencat shoqërore.",
    departments: ["Histori", "Sociologji", "Filozofi", "Psikologji", "Shkenca politike", "Punë Sociale", "Antropologji"],
    email: "filozofiku@uni-pr.edu",
    phone: "+383 38 224 783",
    website: "http://filozofiku.uni-pr.edu/",
  },
  FIEK: {
    description: "Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike ofron programe në inxhinieri elektrike, inxhinieri kompjuterike, telekomunikacion dhe teknologji informacioni.",
    departments: ["Inxhinieri Kompjuterike dhe Softuerike", "Elektronikë, Automatikë dhe Robotikë", "Teknologjitë e Informacionit dhe Komunikimit", "Elektroenergjetikë"],
    email: "fiek@uni-pr.edu",
    phone: "+383 38 554 896",
    website: "https://fiek.uni-pr.edu",
  },
  FIM: {
    description: "Fakulteti i Inxhinierisë Mekanike ofron arsim në inxhinieri mekanike, inxhinieri industriale dhe disiplina teknike të lidhura me to.",
    departments: ["Prodhimtari dhe Inxhinieri Industriale", "Termoenergjetikë dhe Energji të Ripërtëritshme", "Dizajn inxhinierik dhe Automjete", "Komunikacion dhe transport", "Mekatronikë"],
    email: "fim@uni-pr.edu",
    phone: "+383 38 552 126",
    website: "http://fim.uni-pr.edu/",
  },
  FIN: {
    description: "",
    departments: ["Konstruksione", "Hidroteknikë", "Gjeodezi", "Inxhinieri e Ambientit"],
    email: "fin@uni-pr.edu",
    phone: "+383 38 554 899",
    website: "http://fin.uni-pr.edu/",
  },
  FSHMN: {
    description: "Fakulteti i Shkencave Matematikore dhe Natyrore siguron arsim dhe hulumtim në matematikë, fizikë, kimi, biologji dhe disiplina shkencore të lidhura.",
    departments: ["Matematikë", "Fizikë", "Kimi", "Biologji", "Gjeografi"],
    email: "fshmn@uni-pr.edu",
    phone: "+383 38 249 872",
    website: "http://fshmn.uni-pr.edu/",
  },
  LAW: {
    description: "Fakulteti Juridik siguron një edukim gjithëpërfshirës juridik, duke mbuluar degë të ndryshme të ligjit, teori juridike dhe praktikë, duke përgatitur studentët për karrierë në profesionin juridik.",
    departments: ["Juridik"],
    email: "juridiku@uni-pr.edu",
    phone: "+383 38 229 063",
    website: "http://juridiku.uni-pr.edu/",
  },
  MED: {
    description: "",
    departments: ["Mjekësi e përgjithshme", "Stomatologji", "Farmaci", "Fizioterapi", "Infermieri"],
    email: "mjekesia@uni-pr.edu",
    phone: "+383 38 512 221",
    website: "http://mjekesia.uni-pr.edu/",
  },
};

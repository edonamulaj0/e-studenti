// The interest test and the professions it points to.
//
// The test follows Holland's six interest types (RIASEC), a model career
// counsellors use widely. The questions are our own, written for students in
// Kosovo; they orient, they do not diagnose. Every text is [Albanian, English].

/** @typedef {[string, string]} Text */

/** Picks the text for the language: [sq, en] → one string. */
export const pick = (text, lang) => (Array.isArray(text) ? text[lang === "en" ? 1 : 0] : text);

export const TYPE_ORDER = ["R", "I", "A", "S", "E", "C"];

/** @type {Record<string, { name: Text, text: Text }>} */
export const TYPES = {
  R: {
    name: ["Praktik", "Hands-on"],
    text: [
      "Të pëlqen të punosh me duar, me vegla e makina, ose jashtë në natyrë. Preferon një rezultat që shihet dhe preket.",
      "You like working with your hands, with tools and machines, or outdoors. You prefer results you can see and touch.",
    ],
  },
  I: {
    name: ["Hulumtues", "Investigative"],
    text: [
      "Të pëlqen të kuptosh si funksionojnë gjërat: të vëzhgosh, të analizosh dhe të zgjidhësh probleme me mendim.",
      "You like understanding how things work: observing, analysing and solving problems by thinking them through.",
    ],
  },
  A: {
    name: ["Artistik", "Artistic"],
    text: [
      "Të pëlqen të krijosh, me fjalë, imazhe, tinguj ose forma. Ndihesh mirë kur ke liri të shprehësh ide.",
      "You like creating, with words, images, sounds or shapes. You feel at home when you are free to express ideas.",
    ],
  },
  S: {
    name: ["Social", "Social"],
    text: [
      "Të pëlqen të punosh me njerëz: t'i mësosh, t'i ndihmosh, të kujdesesh për ta dhe t'i dëgjosh.",
      "You like working with people: teaching them, helping them, caring for them and listening to them.",
    ],
  },
  E: {
    name: ["Sipërmarrës", "Enterprising"],
    text: [
      "Të pëlqen të udhëheqësh, të bindësh të tjerët dhe të nisësh gjëra të reja. Rreziku dhe përgjegjësia nuk të trembin.",
      "You like leading, persuading others and starting new things. Risk and responsibility don't scare you.",
    ],
  },
  C: {
    name: ["Organizues", "Organised"],
    text: [
      "Të pëlqen rregulli: të dhënat, numrat, planet dhe procedurat e qarta. Puna jote është e saktë dhe e besueshme.",
      "You like order: data, numbers, plans and clear procedures. Your work is accurate and dependable.",
    ],
  },
};

/** 36 activities, six per type, mixed so the same type never comes twice in a row. */
const BY_TYPE = {
  R: [
    ["Të rregullosh një pajisje ose një makinë kur prishet", "Fixing a device or a machine when it breaks"],
    ["Të ndërtosh ose të montosh diçka me duart e tua", "Building or assembling something with your own hands"],
    ["Të punosh jashtë, në natyrë ose në terren", "Working outside, in nature or out in the field"],
    ["Të përdorësh vegla, makineri ose instrumente", "Using tools, machinery or instruments"],
    ["Të kujdesesh për bimë ose kafshë", "Looking after plants or animals"],
    ["Të punosh me instalime elektrike, motorë ose aparate", "Working with wiring, engines or appliances"],
  ],
  I: [
    ["Të zgjidhësh probleme të vështira matematikore", "Solving hard maths problems"],
    ["Të bësh eksperimente në laborator", "Doing experiments in a lab"],
    ["Të lexosh si funksionon trupi i njeriut, natyra ose universi", "Reading about how the human body, nature or the universe works"],
    ["Të gjesh shkakun e një problemi duke e analizuar hap pas hapi", "Finding the cause of a problem by analysing it step by step"],
    ["Të shkruash një program kompjuterik që zgjidh një problem", "Writing a computer program that solves a problem"],
    ["Të analizosh të dhëna dhe të nxjerrësh përfundime", "Analysing data and drawing conclusions from it"],
  ],
  A: [
    ["Të vizatosh, të pikturosh ose të dizajnosh", "Drawing, painting or designing"],
    ["Të shkruash tregime, poezi ose artikuj", "Writing stories, poems or articles"],
    ["Të luash muzikë, të këndosh ose të aktrosh", "Playing music, singing or acting"],
    ["Të fotografosh ose të xhirosh video", "Taking photos or shooting video"],
    ["Të dizajnosh rroba, hapësira ose objekte", "Designing clothes, spaces or objects"],
    ["Të dalësh me ide të reja kur të tjerët kanë ngecur", "Coming up with new ideas when others are stuck"],
  ],
  S: [
    ["T'i shpjegosh një shoku një mësim që nuk e kupton", "Explaining a lesson to a friend who doesn't get it"],
    ["Të kujdesesh për njerëz të sëmurë ose të moshuar", "Caring for people who are ill or elderly"],
    ["Të dëgjosh dikë që ka një problem dhe ta këshillosh", "Listening to someone with a problem and advising them"],
    ["Të punosh me fëmijë", "Working with children"],
    ["Të organizosh aktivitete vullnetare në lagje ose në shkollë", "Organising volunteer activities in your neighbourhood or school"],
    ["Të punosh në grup më shumë se vetëm", "Working in a group rather than alone"],
  ],
  E: [
    ["Të nisësh biznesin tënd", "Starting your own business"],
    ["Të bindësh të tjerët për një ide", "Persuading others about an idea"],
    ["Të udhëheqësh një grup ose një projekt", "Leading a group or a project"],
    ["Të shesësh një produkt ose një shërbim", "Selling a product or a service"],
    ["Të flasësh para një publiku", "Speaking in front of an audience"],
    ["Të marrësh vendime kur ka rrezik", "Making decisions when there is risk"],
  ],
  C: [
    ["Të mbash në rregull dokumente, skedarë ose arkiva", "Keeping documents, files or archives in order"],
    ["Të punosh me numra, tabela dhe buxhete", "Working with numbers, spreadsheets and budgets"],
    ["Të ndjekësh rregulla dhe procedura të qarta", "Following clear rules and procedures"],
    ["Të kontrollosh një tekst ose një llogari për gabime", "Checking a text or an account for mistakes"],
    ["Të planifikosh orarin dhe detyrat e një jave", "Planning the schedule and tasks of a week"],
    ["Të punosh në zyrë, me detyra të përcaktuara mirë", "Working in an office, with well-defined tasks"],
  ],
};

/** @type {{ id: string, type: string, text: Text }[]} */
export const QUESTIONS = Array.from({ length: 6 }, (_, round) =>
  TYPE_ORDER.map((type, i) => {
    // Rotate the order each round so the pages don't all start with the same type.
    const key = TYPE_ORDER[(i + round) % 6];
    return { id: `${key}${round + 1}`, type: key, text: BY_TYPE[key][round] };
  })
).flat();

/** The three answers, and what each adds to its type's score. */
export const ANSWERS = [
  { value: 2, label: ["Më pëlqen", "I'd like it"] },
  { value: 1, label: ["Ndoshta", "Maybe"] },
  { value: 0, label: ["Nuk më pëlqen", "Not for me"] },
];

export const MAX_SCORE = 12; // six questions, two points each

/** Scores per type from { questionId: value }, highest first (ties keep RIASEC order). */
export function scoreAnswers(answers) {
  const scores = Object.fromEntries(TYPE_ORDER.map((type) => [type, 0]));
  for (const q of QUESTIONS) scores[q.type] += answers[q.id] ?? 0;
  return TYPE_ORDER.map((type) => ({ type, score: scores[type] })).sort((a, b) => b.score - a.score);
}

/**
 * How well a profession fits the scores: its first type counts most.
 * @param {string} code e.g. "IS"
 * @param {Record<string, number>} scores
 */
export function fitOf(code, scores) {
  const weights = [3, 2, 1];
  return [...code].reduce((sum, type, i) => sum + (scores[type] || 0) * weights[i], 0);
}

/**
 * @typedef {{
 *   slug: string, name: Text, code: string, summary: Text,
 *   tasks: Text[], skills: Text[], note?: Text, keywords: string[], exclude?: string[]
 * }} Profession
 * `keywords` match the names of study programmes (lowercase, no diacritics);
 * a name that also contains one of `exclude` does not count.
 */

/** @type {Profession[]} */
export const PROFESSIONS = [
  {
    slug: "mjek",
    name: ["Mjek", "Doctor"],
    code: "IS",
    summary: [
      "Diagnostikon dhe trajton sëmundjet, nga kontrolli i parë deri te shërimi.",
      "Diagnoses and treats illness, from the first check-up to recovery.",
    ],
    tasks: [
      ["Ekzaminon pacientët dhe kërkon analiza.", "Examines patients and orders tests."],
      ["Vendos diagnozën dhe përshkruan trajtimin.", "Makes the diagnosis and prescribes treatment."],
      ["Ndjek pacientët bashkë me infermierët dhe specialistët.", "Follows patients together with nurses and specialists."],
    ],
    skills: [
      ["Njohuri të thella të biologjisë dhe kimisë", "Deep knowledge of biology and chemistry"],
      ["Qetësi nën presion", "Calm under pressure"],
      ["Komunikim i qartë me pacientët", "Clear communication with patients"],
    ],
    note: [
      "Studimet e mjekësisë zgjasin gjashtë vjet, pastaj vjen specializimi.",
      "Medical school takes six years, followed by specialisation.",
    ],
    keywords: ["mjekesi e pergjithshme"],
  },
  {
    slug: "stomatolog",
    name: ["Stomatolog", "Dentist"],
    code: "IR",
    summary: ["Kujdeset për shëndetin e dhëmbëve dhe të gojës.", "Looks after the health of teeth and mouth."],
    tasks: [
      ["Kontrollon dhe pastron dhëmbët.", "Checks and cleans teeth."],
      ["Mbush, trajton dhe nxjerr dhëmbë.", "Fills, treats and extracts teeth."],
      ["Këshillon pacientët për higjienën e gojës.", "Advises patients on oral hygiene."],
    ],
    skills: [
      ["Dorë e sigurt dhe precizion", "A steady hand and precision"],
      ["Njohuri mjekësore", "Medical knowledge"],
      ["Durim me pacientët", "Patience with patients"],
    ],
    keywords: ["stomatologji", "higjiene dentare", "teknik dentar"],
  },
  {
    slug: "infermier",
    name: ["Infermier", "Nurse"],
    code: "SI",
    summary: [
      "Kujdeset për pacientët çdo ditë, në spital, në klinikë ose në shtëpi.",
      "Cares for patients every day, in hospital, in a clinic or at home.",
    ],
    tasks: [
      ["Jep terapinë dhe ndjek gjendjen e pacientit.", "Gives treatment and monitors the patient's condition."],
      ["Ndihmon mjekun gjatë procedurave.", "Assists the doctor during procedures."],
      ["Mëson pacientin dhe familjen si të kujdesen.", "Teaches patients and families how to care for themselves."],
    ],
    skills: [
      ["Empati", "Empathy"],
      ["Përgjegjësi", "Responsibility"],
      ["Gatishmëri për punë me turne", "Readiness for shift work"],
    ],
    keywords: ["infermieri", "kujdesi shendetesor"],
  },
  {
    slug: "fizioterapeut",
    name: ["Fizioterapeut", "Physiotherapist"],
    code: "SR",
    summary: [
      "Ndihmon njerëzit ta rikthejnë lëvizjen pas lëndimeve, operacioneve ose sëmundjeve.",
      "Helps people move again after injuries, surgery or illness.",
    ],
    tasks: [
      ["Vlerëson si lëviz pacienti.", "Assesses how the patient moves."],
      ["Harton një plan ushtrimesh.", "Draws up an exercise plan."],
      ["Punon me pacientin seancë pas seance.", "Works with the patient session by session."],
    ],
    skills: [
      ["Njohja e trupit të njeriut", "Knowing the human body"],
      ["Aftësi për të motivuar", "Motivating others"],
      ["Durim", "Patience"],
    ],
    keywords: ["fizioterapi", "ergoterapi", "logopedi"],
  },
  {
    slug: "farmacist",
    name: ["Farmacist", "Pharmacist"],
    code: "IC",
    summary: ["Jep barnat dhe shpjegon si merren në mënyrë të sigurt.", "Dispenses medicines and explains how to take them safely."],
    tasks: [
      ["Kontrollon recetat.", "Checks prescriptions."],
      ["Shpjegon dozat dhe efektet anësore.", "Explains doses and side effects."],
      ["Mban barnat në rregull dhe në kushtet e duhura.", "Keeps medicines in order and properly stored."],
    ],
    skills: [
      ["Saktësi", "Accuracy"],
      ["Njohuri kimie", "Knowledge of chemistry"],
      ["Komunikim me njerëzit", "Talking with people"],
    ],
    keywords: ["farmaci"],
  },
  {
    slug: "teknik-laboratori",
    name: ["Teknik laboratori", "Lab technician"],
    code: "IR",
    summary: ["Bën analizat që mjekët i përdorin për diagnozë.", "Runs the tests doctors use to make a diagnosis."],
    tasks: [
      ["Merr dhe përpunon mostrat.", "Takes and processes samples."],
      ["Punon me aparatura laboratorike.", "Works with lab equipment."],
      ["Kontrollon që rezultatet të jenë të sakta.", "Checks that results are accurate."],
    ],
    skills: [
      ["Saktësi", "Accuracy"],
      ["Punë me instrumente", "Working with instruments"],
      ["Rregull dhe pastërti", "Order and cleanliness"],
    ],
    keywords: ["laborator", "biokimi", "biomjekesi", "radiologji"],
  },
  {
    slug: "psikolog",
    name: ["Psikolog", "Psychologist"],
    code: "SI",
    summary: [
      "Ndihmon njerëzit të kuptojnë dhe të përballojnë mendimet, ndjenjat dhe sjelljet e tyre.",
      "Helps people understand and cope with their thoughts, feelings and behaviour.",
    ],
    tasks: [
      ["Bisedon me njerëzit dhe vlerëson gjendjen e tyre.", "Talks with people and assesses how they are doing."],
      ["Përdor teste psikologjike.", "Uses psychological tests."],
      ["Punon në shkolla, klinika, organizata ose kompani.", "Works in schools, clinics, organisations or companies."],
    ],
    skills: [
      ["Dëgjim i vëmendshëm", "Careful listening"],
      ["Mendim analitik", "Analytical thinking"],
      ["Ruajtja e fshehtësisë", "Keeping confidences"],
    ],
    keywords: ["psikologji"],
  },
  {
    slug: "punonjes-social",
    name: ["Punonjës social", "Social worker"],
    code: "SE",
    summary: [
      "Mbështet familjet dhe njerëzit në vështirësi të marrin ndihmën që u takon.",
      "Supports families and people in difficulty to get the help they are entitled to.",
    ],
    tasks: [
      ["Viziton familjet dhe vlerëson nevojat.", "Visits families and assesses their needs."],
      ["I lidh me shërbimet dhe institucionet.", "Connects them with services and institutions."],
      ["Ndjek rastet derisa të zgjidhen.", "Follows cases until they are resolved."],
    ],
    skills: [
      ["Empati", "Empathy"],
      ["Këmbëngulje", "Persistence"],
      ["Njohja e ligjeve dhe e shërbimeve", "Knowing the laws and services"],
    ],
    keywords: ["pune sociale", "mireqenia sociale", "mireqenie e femijeve"],
  },
  {
    slug: "mesues",
    name: ["Mësues", "Teacher"],
    code: "SA",
    summary: [
      "Mëson nxënësit dhe i ndihmon të rriten, në shkollë fillore ose të mesme.",
      "Teaches pupils and helps them grow, in primary or secondary school.",
    ],
    tasks: [
      ["Përgatit dhe mban orët mësimore.", "Prepares and teaches lessons."],
      ["Vlerëson nxënësit.", "Assesses pupils."],
      ["Bashkëpunon me prindërit dhe kolegët.", "Works with parents and colleagues."],
    ],
    skills: [
      ["Shpjegim i qartë", "Explaining clearly"],
      ["Durim", "Patience"],
      ["Organizim", "Organisation"],
    ],
    note: [
      "Për shkollën fillore studiohet Edukimi Fillor. Për shkollën e mesme studion vetë lëndën, p.sh. Matematikë ose Gjuhë Angleze.",
      "For primary school you study Primary Education. For secondary school you study the subject itself, such as Maths or English.",
    ],
    keywords: ["edukimi fillor", "edukim fillor", "programi fillor", "teknologjia arsimore"],
  },
  {
    slug: "edukator-parashkollor",
    name: ["Edukator parashkollor", "Preschool teacher"],
    code: "SA",
    summary: [
      "Kujdeset dhe mëson fëmijët nga mosha 0 deri në 6 vjeç, në çerdhe dhe kopshte.",
      "Cares for and teaches children aged 0 to 6, in nurseries and kindergartens.",
    ],
    tasks: [
      ["Organizon lojëra dhe aktivitete që mësojnë.", "Organises games and activities that teach."],
      ["Ndjek si zhvillohet çdo fëmijë.", "Follows how each child develops."],
      ["Flet çdo ditë me prindërit.", "Talks with parents every day."],
    ],
    skills: [
      ["Durim dhe ngrohtësi", "Patience and warmth"],
      ["Kreativitet", "Creativity"],
      ["Energji", "Energy"],
    ],
    keywords: ["parashkollor", "femijeri te hershme"],
  },
  {
    slug: "zhvillues-softueri",
    name: ["Zhvillues softueri", "Software developer"],
    code: "IC",
    summary: [
      "Shkruan programet dhe aplikacionet që përdorim çdo ditë.",
      "Writes the programs and apps we use every day.",
    ],
    tasks: [
      ["Shkruan dhe teston kod.", "Writes and tests code."],
      ["Gjen dhe ndreq gabimet.", "Finds and fixes bugs."],
      ["Punon në ekip me dizajnerë dhe klientë.", "Works in a team with designers and clients."],
    ],
    skills: [
      ["Mendim logjik", "Logical thinking"],
      ["Anglisht", "English"],
      ["Mësim i vazhdueshëm", "Constant learning"],
    ],
    note: [
      "Shumë kompani në Kosovë punojnë për klientë jashtë vendit, prandaj anglishtja vlen sa programimi.",
      "Many companies in Kosovo work for clients abroad, so English counts as much as coding.",
    ],
    keywords: ["kompjuterik", "softuer", "programim", "informatik", "informacionit", "zhvillim i softuerit"],
  },
  {
    slug: "analist-i-te-dhenave",
    name: ["Analist i të dhënave", "Data analyst"],
    code: "IC",
    summary: [
      "Kthen të dhënat në përgjigje: çfarë po ndodh, pse, dhe çfarë duhet bërë.",
      "Turns data into answers: what is happening, why, and what to do about it.",
    ],
    tasks: [
      ["Mbledh dhe pastron të dhëna.", "Collects and cleans data."],
      ["Bën analiza dhe grafikë.", "Runs analyses and builds charts."],
      ["U shpjegon përfundimet të tjerëve.", "Explains the findings to others."],
    ],
    skills: [
      ["Matematikë dhe statistikë", "Maths and statistics"],
      ["Excel, SQL ose Python", "Excel, SQL or Python"],
      ["Shpjegim i qartë", "Explaining clearly"],
    ],
    keywords: ["shkenca kompjuterike", "analitika", "inteligjenc", "matematike", "sistemet e informacionit", "fintech"],
  },
  {
    slug: "specialist-sigurie-kibernetike",
    name: ["Specialist i sigurisë kibernetike", "Cybersecurity specialist"],
    code: "IC",
    summary: [
      "Mbron sistemet dhe të dhënat e një organizate nga sulmet.",
      "Protects an organisation's systems and data from attacks.",
    ],
    tasks: [
      ["Kërkon dobësi në sisteme para se t'i gjejnë sulmuesit.", "Looks for weaknesses before attackers find them."],
      ["Ndjek dhe reagon ndaj incidenteve.", "Monitors and responds to incidents."],
      ["U mëson kolegëve si të mbrohen.", "Teaches colleagues how to stay safe."],
    ],
    skills: [
      ["Njohuri të rrjeteve dhe sistemeve", "Knowing networks and systems"],
      ["Kureshtje", "Curiosity"],
      ["Përgjegjësi", "Responsibility"],
    ],
    keywords: ["siguri kibernetike", "telekomunikim", "shkenca kompjuterike"],
  },
  {
    slug: "inxhinier-elektrik",
    name: ["Inxhinier elektrik", "Electrical engineer"],
    code: "RI",
    summary: [
      "Projekton dhe mirëmban sisteme elektrike, nga rrjeti i energjisë te pajisjet elektronike.",
      "Designs and maintains electrical systems, from the power grid to electronic devices.",
    ],
    tasks: [
      ["Projekton instalime dhe qarqe.", "Designs installations and circuits."],
      ["Mbikëqyr punimet dhe testimet.", "Supervises work and testing."],
      ["Kujdeset për sigurinë dhe efikasitetin e energjisë.", "Looks after safety and energy efficiency."],
    ],
    skills: [
      ["Matematikë dhe fizikë", "Maths and physics"],
      ["Saktësi", "Accuracy"],
      ["Zgjidhje problemesh", "Problem solving"],
    ],
    keywords: ["elektro", "elektronik", "energji", "automatik", "mekatronik", "inxhinierise elektrike"],
  },
  {
    slug: "inxhinier-mekanik",
    name: ["Inxhinier mekanik", "Mechanical engineer"],
    code: "RI",
    summary: ["Projekton makina, motorë dhe sisteme prodhimi.", "Designs machines, engines and production systems."],
    tasks: [
      ["Vizaton dhe llogarit pjesë e makina.", "Draws and calculates parts and machines."],
      ["Teston prototipe.", "Tests prototypes."],
      ["Përmirëson proceset në fabrikë.", "Improves processes in a factory."],
    ],
    skills: [
      ["Matematikë dhe fizikë", "Maths and physics"],
      ["Mendim hapësinor", "Spatial thinking"],
      ["Programe vizatimi si CAD", "Drawing software such as CAD"],
    ],
    keywords: ["mekanik", "prodhimtari", "mekatronik", "termoenergjetik", "dizajn inxhinierik", "industriale"],
  },
  {
    slug: "inxhinier-ndertimi",
    name: ["Inxhinier ndërtimi", "Civil engineer"],
    code: "RC",
    summary: [
      "Projekton dhe mbikëqyr ndërtesa, rrugë, ura dhe rrjete uji.",
      "Designs and oversees buildings, roads, bridges and water networks.",
    ],
    tasks: [
      ["Llogarit konstruksionin që të jetë i sigurt.", "Calculates structures so they are safe."],
      ["Mbikëqyr punimet në terren.", "Supervises work on site."],
      ["Planifikon kostot dhe afatet.", "Plans costs and deadlines."],
    ],
    skills: [
      ["Matematikë", "Maths"],
      ["Përgjegjësi", "Responsibility"],
      ["Organizim i punës", "Organising work"],
    ],
    keywords: ["ndertim", "konstruktiv", "hidroteknik", "infrastruktur", "gjeodezi", "trafikut"],
  },
  {
    slug: "arkitekt",
    name: ["Arkitekt", "Architect"],
    code: "AR",
    summary: [
      "Projekton ndërtesa dhe hapësira ku njerëzit jetojnë dhe punojnë.",
      "Designs buildings and spaces where people live and work.",
    ],
    tasks: [
      ["Bën skica dhe modele.", "Makes sketches and models."],
      ["Harton projektin me programe kompjuterike.", "Draws up the project with computer software."],
      ["Bashkëpunon me inxhinierët dhe klientin.", "Works with engineers and the client."],
    ],
    skills: [
      ["Ndjenjë për formën dhe hapësirën", "A sense of form and space"],
      ["Vizatim", "Drawing"],
      ["Njohuri teknike", "Technical knowledge"],
    ],
    keywords: ["arkitektur", "enterier", "interier", "hapesirave te brendshme"],
  },
  {
    slug: "dizajner-grafik",
    name: ["Dizajner grafik", "Graphic designer"],
    code: "AE",
    summary: [
      "Krijon logo, postera, faqe interneti dhe imazhe që përcjellin një mesazh.",
      "Creates logos, posters, websites and images that carry a message.",
    ],
    tasks: [
      ["Dëgjon çfarë do klienti.", "Listens to what the client wants."],
      ["Krijon disa ide dhe i përmirëson.", "Creates several ideas and refines them."],
      ["Përgatit punën për print ose për ekran.", "Prepares the work for print or screen."],
    ],
    skills: [
      ["Kreativitet", "Creativity"],
      ["Programe si Figma, Illustrator ose Photoshop", "Tools like Figma, Illustrator or Photoshop"],
      ["Pranimi i kritikës", "Taking feedback"],
    ],
    keywords: ["dizajn grafik", "dizajn i komunikimit", "multimedia", "media digjitale", "artet vizuale", "arte vizuele", "dizajn mode", "dizajn i modes"],
  },
  {
    slug: "gazetar",
    name: ["Gazetar", "Journalist"],
    code: "AS",
    summary: [
      "Mbledh informacion, verifikon faktet dhe tregon çfarë ndodh.",
      "Gathers information, checks the facts and reports what is happening.",
    ],
    tasks: [
      ["Bën intervista dhe kërkon burime.", "Interviews people and looks for sources."],
      ["Shkruan, filmon ose regjistron lajme.", "Writes, films or records stories."],
      ["Verifikon çdo fakt para publikimit.", "Checks every fact before publishing."],
    ],
    skills: [
      ["Shkrim i mirë", "Good writing"],
      ["Kureshtje", "Curiosity"],
      ["Paanshmëri", "Fairness"],
    ],
    keywords: ["gazetari", "media dhe komunikim", "komunikim masiv", "produksion medial"],
  },
  {
    slug: "perkthyes",
    name: ["Përkthyes", "Translator"],
    code: "AC",
    summary: [
      "Kthen tekste dhe biseda nga një gjuhë në tjetrën, me saktësi.",
      "Turns texts and conversations from one language into another, accurately.",
    ],
    tasks: [
      ["Përkthen dokumente, libra ose faqe.", "Translates documents, books or websites."],
      ["Interpreton në takime dhe konferenca.", "Interprets at meetings and conferences."],
      ["Kontrollon terminologjinë e saktë.", "Checks the right terminology."],
    ],
    skills: [
      ["Njohje e thellë e dy gjuhëve", "Deep knowledge of two languages"],
      ["Saktësi", "Accuracy"],
      ["Kulturë e gjerë", "Broad general knowledge"],
    ],
    keywords: ["perkthim", "gjuhe angleze", "gjuhe dhe letersi", "gjuhe gjermane"],
  },
  {
    slug: "jurist",
    name: ["Jurist", "Lawyer"],
    code: "ES",
    summary: [
      "Këshillon, përfaqëson dhe mbron njerëz e kompani në çështje ligjore.",
      "Advises, represents and defends people and companies in legal matters.",
    ],
    tasks: [
      ["Lexon dhe interpreton ligje e kontrata.", "Reads and interprets laws and contracts."],
      ["Përgatit dokumente ligjore.", "Prepares legal documents."],
      ["Përfaqëson klientët para gjykatës ose institucioneve.", "Represents clients in court or before institutions."],
    ],
    skills: [
      ["Argumentim", "Making an argument"],
      ["Lexim i kujdesshëm", "Careful reading"],
      ["Shkrim i saktë", "Precise writing"],
    ],
    note: [
      "Për të punuar si avokat, pas studimeve duhet edhe provimi i jurisprudencës.",
      "To work as a lawyer, you also need to pass the bar exam after your studies.",
    ],
    keywords: ["juridik"],
  },
  {
    slug: "kontabilist",
    name: ["Kontabilist", "Accountant"],
    code: "CE",
    summary: [
      "Mban llogaritë e një kompanie dhe kujdeset që numrat të jenë të saktë.",
      "Keeps a company's accounts and makes sure the numbers are right.",
    ],
    tasks: [
      ["Regjistron hyrjet dhe daljet e parave.", "Records money coming in and going out."],
      ["Përgatit pasqyrat financiare dhe tatimet.", "Prepares financial statements and taxes."],
      ["Këshillon për shpenzimet.", "Advises on spending."],
    ],
    skills: [
      ["Saktësi", "Accuracy"],
      ["Excel", "Excel"],
      ["Besueshmëri", "Trustworthiness"],
    ],
    keywords: ["kontabilitet", "financ", "banka"],
  },
  {
    slug: "menaxher",
    name: ["Menaxher biznesi", "Business manager"],
    code: "ES",
    summary: [
      "Nis ose drejton një biznes: njerëzit, paratë dhe planet.",
      "Starts or runs a business: the people, the money and the plans.",
    ],
    tasks: [
      ["Vendos qëllimet dhe planin.", "Sets the goals and the plan."],
      ["Drejton dhe motivon ekipin.", "Leads and motivates the team."],
      ["Ndjek shitjet dhe shpenzimet.", "Keeps track of sales and costs."],
    ],
    skills: [
      ["Udhëheqje", "Leadership"],
      ["Vendimmarrje", "Decision-making"],
      ["Komunikim", "Communication"],
    ],
    keywords: ["menaxh", "biznes", "ndermarres", "ekonomiks", "ekonomi e aplikuar", "ekonomi e pergjithshme"],
    exclude: ["prodhimtari", "bujqesi", "agro", "hoteleri", "turiz", "patundshm", "emergjenc", "mjedisit"],
  },
  {
    slug: "specialist-marketingu",
    name: ["Specialist marketingu", "Marketing specialist"],
    code: "EA",
    summary: [
      "Gjen si ta njohin dhe ta duan njerëzit një produkt ose një shërbim.",
      "Finds ways for people to discover and love a product or service.",
    ],
    tasks: [
      ["Planifikon fushata në rrjete sociale dhe jashtë tyre.", "Plans campaigns on social media and beyond."],
      ["Shkruan tekste dhe zgjedh imazhe.", "Writes copy and picks images."],
      ["Mat çfarë funksionoi dhe çfarë jo.", "Measures what worked and what didn't."],
    ],
    skills: [
      ["Kreativitet", "Creativity"],
      ["Kuptim i njerëzve", "Understanding people"],
      ["Analizë e rezultateve", "Analysing results"],
    ],
    keywords: ["marketing"],
  },
  {
    slug: "menaxher-turizmi",
    name: ["Menaxher në turizëm dhe hoteleri", "Tourism and hospitality manager"],
    code: "ES",
    summary: [
      "Organizon hotele, udhëtime dhe përvoja që mysafirët i mbajnë mend.",
      "Organises hotels, trips and experiences guests remember.",
    ],
    tasks: [
      ["Kujdeset për mysafirët dhe rezervimet.", "Looks after guests and bookings."],
      ["Drejton stafin.", "Manages staff."],
      ["Promovon vendin dhe ofertat.", "Promotes the place and its offers."],
    ],
    skills: [
      ["Gjuhë të huaja", "Foreign languages"],
      ["Mikpritje", "Hospitality"],
      ["Organizim", "Organisation"],
    ],
    keywords: ["turiz", "hoteleri"],
  },
  {
    slug: "administrate-publike",
    name: ["Zyrtar në administratën publike", "Public administration officer"],
    code: "CE",
    summary: [
      "Punon në komuna, ministri dhe agjenci, që shërbimet publike të funksionojnë.",
      "Works in municipalities, ministries and agencies to keep public services running.",
    ],
    tasks: [
      ["Përgatit vendime dhe raporte.", "Prepares decisions and reports."],
      ["Shqyrton kërkesat e qytetarëve.", "Handles citizens' requests."],
      ["Zbaton ligjet dhe procedurat.", "Applies laws and procedures."],
    ],
    skills: [
      ["Njohja e ligjeve", "Knowing the law"],
      ["Organizim", "Organisation"],
      ["Shkrim zyrtar", "Formal writing"],
    ],
    keywords: ["administrat", "administrim publik", "shkenca politike", "shkence politike"],
  },
  {
    slug: "diplomat",
    name: ["Diplomat", "Diplomat"],
    code: "SE",
    summary: [
      "Përfaqëson vendin dhe ndërton marrëdhënie me shtete dhe organizata.",
      "Represents the country and builds relations with states and organisations.",
    ],
    tasks: [
      ["Merr pjesë në takime dhe negociata.", "Takes part in meetings and negotiations."],
      ["Shkruan analiza dhe raporte.", "Writes analyses and reports."],
      ["Ndihmon qytetarët jashtë vendit.", "Helps citizens abroad."],
    ],
    skills: [
      ["Gjuhë të huaja", "Foreign languages"],
      ["Takt", "Tact"],
      ["Njohja e politikës ndërkombëtare", "Knowing international politics"],
    ],
    keywords: ["marredhenie nderkombetare", "diplomaci", "studime europiane"],
  },
  {
    slug: "agronom",
    name: ["Agronom", "Agronomist"],
    code: "RI",
    summary: [
      "Ndihmon fermerët të prodhojnë më shumë dhe më mirë, duke e ruajtur tokën.",
      "Helps farmers grow more and better while protecting the soil.",
    ],
    tasks: [
      ["Analizon tokën dhe kulturat.", "Analyses soil and crops."],
      ["Këshillon për mbjelljen, ujitjen dhe mbrojtjen e bimëve.", "Advises on planting, irrigation and plant protection."],
      ["Punon në terren dhe në laborator.", "Works in the field and in the lab."],
    ],
    skills: [
      ["Njohuri biologjie", "Knowledge of biology"],
      ["Punë në natyrë", "Working outdoors"],
      ["Këshillim praktik", "Giving practical advice"],
    ],
    keywords: ["prodhim bimor", "prodhimit bimor", "agrikultur", "agrobiznes", "bujqesi", "pyjeve"],
  },
  {
    slug: "veteriner",
    name: ["Veteriner", "Vet"],
    code: "IR",
    summary: [
      "Kujdeset për shëndetin e kafshëve, nga kafshët shtëpiake te fermat.",
      "Looks after the health of animals, from pets to farm animals.",
    ],
    tasks: [
      ["Ekzaminon dhe trajton kafshët.", "Examines and treats animals."],
      ["Vaksinon dhe parandalon sëmundjet.", "Vaccinates and prevents disease."],
      ["Kontrollon sigurinë e ushqimit me origjinë shtazore.", "Checks the safety of food from animals."],
    ],
    skills: [
      ["Dashuri për kafshët", "Love of animals"],
      ["Njohuri mjekësore", "Medical knowledge"],
      ["Qetësi", "Calm"],
    ],
    keywords: ["veterinar", "prodhim shtazor"],
  },
  {
    slug: "teknolog-ushqimor",
    name: ["Teknolog ushqimor", "Food technologist"],
    code: "IR",
    summary: [
      "Kujdeset që ushqimi të jetë i sigurt, i shijshëm dhe i cilësisë.",
      "Makes sure food is safe, tasty and of good quality.",
    ],
    tasks: [
      ["Kontrollon cilësinë në fabrikë dhe në laborator.", "Checks quality in the factory and the lab."],
      ["Zhvillon produkte të reja.", "Develops new products."],
      ["Zbaton standardet e higjienës.", "Applies hygiene standards."],
    ],
    skills: [
      ["Kimi dhe biologji", "Chemistry and biology"],
      ["Saktësi", "Accuracy"],
      ["Punë me procedura", "Working with procedures"],
    ],
    keywords: ["ushqim", "bioteknologji"],
  },
  {
    slug: "zyrtar-sigurie",
    name: ["Zyrtar sigurie", "Security officer"],
    code: "RS",
    summary: [
      "Mbron njerëzit dhe pronën, dhe vepron kur ka emergjenca.",
      "Protects people and property, and acts in emergencies.",
    ],
    tasks: [
      ["Patrullon dhe parandalon rreziqet.", "Patrols and prevents risks."],
      ["Reagon në emergjenca.", "Responds to emergencies."],
      ["Bashkëpunon me policinë dhe shërbimet e tjera.", "Works with the police and other services."],
    ],
    skills: [
      ["Kondicion fizik", "Physical fitness"],
      ["Gjakftohtësi", "Composure"],
      ["Disiplinë", "Discipline"],
    ],
    keywords: ["siguri publike", "sigurise", "emergjencave"],
  },
  {
    slug: "trajner-sporti",
    name: ["Trajner sporti", "Sports coach"],
    code: "SR",
    summary: [
      "Stërvit sportistë dhe mëson të tjerët të lëvizin e të jetojnë shëndetshëm.",
      "Trains athletes and teaches others to move and live healthily.",
    ],
    tasks: [
      ["Planifikon stërvitjet.", "Plans training sessions."],
      ["Ndjek përparimin e secilit.", "Tracks each person's progress."],
      ["Motivon ekipin para dhe gjatë garave.", "Motivates the team before and during competitions."],
    ],
    skills: [
      ["Njohja e trupit dhe e stërvitjes", "Knowing the body and training"],
      ["Udhëheqje", "Leadership"],
      ["Motivim", "Motivating others"],
    ],
    keywords: ["sportit", "dhe sport", "ne sport", "edukimi fizik", "kulture fizike", "fitnes"],
    exclude: ["transport"],
  },
];

export const getProfession = (slug) => PROFESSIONS.find((p) => p.slug === slug) || null;

// English for the section pages (Pranimi, Studimet, Mundësitë, Komuniteti), the
// interest test and professions, Banimi dhe mensa, and Ambasadorët. The test's
// questions and the professions carry their own English in shared/careers.mjs.
const sections = {
  // Menu and section pages
  "Hap {label}": "Open {label}",
  "Gjithçka te {label}": "Everything in {label}",
  "Pjesët e tjera": "The other sections",
  "Shko te faqja": "Go to the page",
  Hape: "Open",
  "Para se të zgjedhësh: zbulo çfarë të intereson, shiko profesionet që lidhen me të, gjej programet që të çojnë aty dhe përgatitu për provimin pranues.":
    "Before you choose: find out what interests you, see the professions that go with it, find the programmes that lead there and prepare for the entrance exam.",
  "Materialet për çdo lëndë, nga studentët që e kanë kaluar para teje, dhe ku të banosh.":
    "Materials for every subject, from students who passed it before you, and where to live.",
  "Gjithçka që të duhet gjatë studimeve: materialet e lëndëve, ndihma nga studentët e tjerë, dhe banimi me mensën.":
    "Everything you need while studying: materials for your subjects, help from other students, and housing with the canteen.",
  "Studimet nuk mbarojnë në Kosovë. Këtu janë thirrjet për të studiuar një semestër ose një master jashtë.":
    "Your studies don't have to end in Kosovo. Here are the calls to study a semester or a master's abroad.",
  "E-Studenti e mbajnë gjallë studentët. Këtu gjen ku të pyesësh, kush jemi dhe si të bëhesh pjesë.":
    "Students keep E-Studenti alive. Here you find where to ask, who we are and how to take part.",
  "Testi i interesave": "Interest test",
  "36 pyetje të shkurtra që tregojnë çfarë lloj pune të përshtatet.": "36 short questions that show what kind of work suits you.",
  "Përgjigju për aktivitete të përditshme dhe merr tre llojet e interesave që të përshkruajnë më mirë, me profesionet që u përshtaten. Zgjat rreth 5 minuta, dhe përgjigjet mbeten vetëm në pajisjen tënde.":
    "Answer about everyday activities and get the three interest types that describe you best, with the professions that suit them. It takes about 5 minutes, and your answers stay on your device.",
  Profesionet: "Professions",
  "Çfarë bën një infermier, një programues apo një jurist, dhe ku studiohet.":
    "What a nurse, a programmer or a lawyer does, and where to study for it.",
  "Për çdo profesion: çfarë bën gjatë ditës, çfarë aftësish kërkon dhe cilat programe në Kosovë të çojnë aty.":
    "For each profession: what the day looks like, what skills it takes and which programmes in Kosovo lead there.",
  "Të gjitha institucionet e akredituara në Kosovë, me programet, nivelin, kreditet ECTS, kuotat dhe qytetin ku mësohet.":
    "Every accredited institution in Kosovo, with its programmes, level, ECTS credits, quotas and the city where it is taught.",
  "Zgjidh dy programe dhe shiko ku ndryshojnë, rresht për rresht.": "Pick two programmes and see where they differ, line by line.",
  "Mënyra më e mirë për t'u përgatitur: shiko si duken pyetjet e vërteta të viteve të kaluara, sipas fakultetit.":
    "The best way to prepare: see what the real questions from past years look like, by faculty.",
  "Çdo fakultet i UP-së me lëndët sipas vitit dhe materialet që studentët kanë ndarë për to.":
    "Every UP faculty with its subjects by year and the materials students have shared for them.",
  "Shënime, ushtrime dhe provime të ndara nga studentët. Filtro sipas universitetit, fakultetit, nivelit, llojit ose lëndës.":
    "Notes, exercises and exams shared by students. Filter by university, faculty, level, type or subject.",
  "Nëse nuk e gjen një material, kërkoje këtu. Dikush që e ka mund ta ngarkojë për ty.":
    "If you can't find a material, request it here. Someone who has it can upload it for you.",
  "Lidhje drejt kurseve, videove dhe librave jashtë faqes, të kontrolluara nga moderatorët.":
    "Links to courses, videos and books outside the site, checked by moderators.",
  "Ndihmo studentët pas teje. Mund të ngarkosh me emrin tënd ose anonimisht.":
    "Help the students after you. You can upload under your name or anonymously.",
  "Banimi dhe mensa": "Housing and canteen",
  "Konviktet dhe mensa e Qendrës së Studentëve: çmimi, kushtet, afatet.":
    "The Student Center's dorms and canteen: price, conditions, deadlines.",
  "Kush mund të banojë në konvikt, sa kushton, si ndahen vendet dhe kur hapet konkursi, me lidhjet zyrtare.":
    "Who can live in the dorms, what it costs, how places are given out and when the call opens, with the official links.",
  "Thirrjet e hapura për një semestër jashtë, nga universitetet e Kosovës, me afatin dhe lidhjen te thirrja zyrtare.":
    "Open calls for a semester abroad from Kosovo's universities, with the deadline and a link to the official call.",
  "Masterë të përbashkët në dy ose më shumë vende evropiane, shpesh me bursë që mbulon gjithçka.":
    "Joint master's degrees in two or more European countries, often with a scholarship that covers everything.",
  "Vendi më i shpejtë për të pyetur. Aty dalin edhe njoftimet e reja.": "The quickest place to ask. New announcements go there too.",
  Ambasadorët: "Ambassadors",
  "Studentët që e përfaqësojnë E-Studenti në fakultetin e tyre.": "The students who represent E-Studenti in their faculty.",
  "Kush janë, çfarë bëjnë dhe si mund të bëhesh njëri prej tyre.": "Who they are, what they do and how you can become one.",
  "Pse e nisëm, si kontrollohen materialet dhe parimet që nuk ndryshojnë.":
    "Why we started, how materials are checked and the principles that don't change.",
  "Llogaria, ngarkimi, anonimiteti dhe raportimet, të shpjeguara shkurt.": "Accounts, uploading, anonymity and reports, explained briefly.",
  "Formulari për raportime dhe kërkesa, dhe lidhjet për Instagram dhe Viber.":
    "The form for reports and requests, and the links to Instagram and Viber.",

  // Banimi dhe mensa
  "Për studentët e UP-së": "For UP students",
  "Qendra e Studentëve në Prishtinë ka konvikte dhe mensë për studentët e Universitetit të Prishtinës që vijnë nga larg. Këtu është gjithçka që duhet ta dish para se të aplikosh.":
    "The Student Center in Prishtina has dorms and a canteen for University of Prishtina students who come from far away. Here is everything you need to know before you apply.",
  "Përditësuar më {date}. Burimet janë te lidhjet zyrtare më poshtë.": "Updated on {date}. The sources are the official links below.",
  "në muaj: 20 € banimi dhe 15 € ushqimi": "a month: €20 housing and €15 food",
  "studentë pranohen në vitin 2026/27": "students admitted in 2026/27",
  "larg Prishtinës, të paktën, për të aplikuar": "from Prishtina, at least, to apply",
  Shtator: "September",
  "kur hapet konkursi, çdo vit": "when the call opens, every year",
  "Kush mund të aplikojë": "Who can apply",
  "Studentët e rregullt në studime themelore (bachelor) të Universitetit të Prishtinës.":
    "Full-time first-degree (bachelor) students of the University of Prishtina.",
  "Që e kanë vendbanimin 25 km ose më larg nga Prishtina.": "Whose home is 25 km or more from Prishtina.",
  "Mund të aplikosh edhe vetëm për mensë, me të njëjtat kritere.": "You can also apply for the canteen only, with the same criteria.",
  "Kush ka shkelur rregullat e Qendrës së Studentëve nuk pranohet.": "Anyone who has broken the Student Center's rules is not admitted.",
  "Si ndahen vendet": "How places are given out",
  "Vendet u jepen studentëve me më shumë pikë. Kështu i numëroi konkursi i fundit që i publikoi të plota (2025/26).":
    "Places go to the students with the most points. This is how the last call that published them in full (2025/26) counted them.",
  "Pikët bazë": "Base points",
  "Nota mesatare": "Grade average",
  "Largësia nga Prishtina": "Distance from Prishtina",
  "Vendbanimi jashtë Kosovës": "Home outside Kosovo",
  "5–15 pikë": "5–15 points",
  "1–10 pikë": "1–10 points",
  "15 pikë": "15 points",
  "Pranim direkt": "Direct admission",
  "Pa marrë parasysh pikët, pranohen studentët 25 km e më larg me notë mesatare 9,00 e më shumë në Mjekësi, Fakultetin Teknik dhe Matematikë e Shkenca Natyrore, ose 9,50 e më shumë në fakultetet e tjera.":
    "Regardless of points, students living 25 km or more away are admitted with a grade average of 9.00 or more in Medicine, the Faculty of Technical Sciences and Mathematics and Natural Sciences, or 9.50 or more in other faculties.",
  "Pikë shtesë": "Extra points",
  "Fëmijë i dëshmorit": "Child of a martyr",
  "Student me aftësi të kufizuara": "Student with a disability",
  "Fëmijë i invalidit të luftës": "Child of a war invalid",
  "Fëmijë i të burgosurit politik": "Child of a political prisoner",
  "Student që merr asistencë sociale": "Student receiving social assistance",
  "Fëmijë i veteranit të luftës": "Child of a war veteran",
  "Dy a më shumë anëtarë të familjes në konvikt": "Two or more family members in the dorms",
  Dokumentet: "Documents",
  "Nota, largësia, invaliditeti i prindit dhe asistenca sociale llogariten vetë nga sistemi. Nuk ke nevojë t'i ngarkosh.":
    "Your grades, distance, a parent's war-invalid status and social assistance are worked out by the system. You don't need to upload them.",
  "Për kategoritë e tjera ngarkon vërtetimin përkatës në sistem gjatë aplikimit.":
    "For the other categories you upload the matching certificate in the system when you apply.",
  "Nëse aplikon vëllai ose motra pas teje, ata shkruajnë numrin tënd personal në fushën e caktuar.":
    "If your brother or sister applies after you, they enter your personal ID number in the field for it.",
  "Kalendari i vitit": "The year's calendar",
  "Datat e vitit akademik 2026/27. Çdo vit konkursi hapet rreth mesit të shtatorit.":
    "Dates for the 2026/27 academic year. The call opens around mid-September every year.",
  "Aplikimi online, deri në ora 16:00 të ditës së fundit.": "Online applications, until 16:00 on the last day.",
  "Rezultatet.": "Results.",
  "Ankesat.": "Complaints.",
  "Rezultatet pas ankesave.": "Results after complaints.",
  "Vendosja e studentëve nga lista e pritjes.": "Students from the waiting list move in.",
  "Aplikimi për lirim nga pagesa, në konviktin ku banon.": "Applications for a fee waiver, at the dorm where you live.",
  "Fletëpagesat duhet të paguhen në afat. Përndryshe e humb vendin.": "Payment slips must be paid on time. Otherwise you lose your place.",
  "Lirimi nga pagesa": "Fee waiver",
  "Studentët që banojnë në konvikt mund të kërkojnë të mos e paguajnë. Për 2026/27 aplikohet më 14–16 dhjetor 2026.":
    "Students living in the dorms can ask not to pay. For 2026/27, you apply on 14–16 December 2026.",
  "Kush ka të drejtë": "Who is eligible",
  "Fëmijët e dëshmorëve.": "Children of martyrs.",
  "Fëmijët e invalidëve të luftës së UÇK-së, me invaliditet 20% e më shumë.": "Children of KLA war invalids with a disability of 20% or more.",
  "Studentët që marrin asistencë sociale.": "Students receiving social assistance.",
  "Studentët me nevoja të veçanta.": "Students with special needs.",
  "Studentët që kanë dy ose më shumë anëtarë të familjes në konvikt.": "Students with two or more family members in the dorms.",
  "Çfarë dorëzon": "What to hand in",
  "Kërkesë me shkrim.": "A written request.",
  "Fotokopje e kartelës së konviktit.": "A copy of your dorm ID card.",
  "Për fëmijët e invalidëve: vërtetimi për shkallën e invaliditetit, nga Zyra e Qeverisë për kategoritë e dala nga lufta.":
    "For children of war invalids: the certificate of the disability rating, from the Government Office for war categories.",
  "Për anëtarët e familjes: edhe kartela e konviktit e vëllait ose motrës.": "For family members: also your brother's or sister's dorm ID card.",
  "I dorëzon te personi zyrtar në konviktin ku banon.": "Hand them to the responsible official at the dorm where you live.",
  "Lidhjet zyrtare": "Official links",
  "Kontrollo gjithmonë njoftimin e fundit të Qendrës para se të aplikosh.": "Always check the Center's latest notice before you apply.",
  "Apliko online": "Apply online",
  "Sistemi i Qendrës së Studentëve, ku aplikohet për konvikt dhe mensë.": "The Student Center's system, where you apply for the dorms and canteen.",
  "Njoftimet e Qendrës": "The Center's notices",
  "Rezultatet, listat e pritjes dhe çdo afat i ri dalin këtu.": "Results, waiting lists and every new deadline are posted here.",
  "Konkursi 2026/27": "The 2026/27 call",
  "Çmimi, numri i vendeve dhe afatet e këtij viti.": "This year's price, number of places and deadlines.",
  "Konkursi 2025/26": "The 2025/26 call",
  "Pikët, kategoritë dhe dokumentet, të shpjeguara të plota.": "Points, categories and documents, explained in full.",
  "Lirimi nga pagesa 2026/27": "Fee waiver 2026/27",
  "Kush ka të drejtë dhe çfarë dokumentesh duhen.": "Who is eligible and which documents are needed.",
  "Qendra e Studentëve": "Student Center",
  "Rr. Agim Ramadani, Prishtinë": "Agim Ramadani St., Prishtina",
  "E hënë–e premte, 08:00–16:00": "Monday–Friday, 08:00–16:00",
  "Di diçka që mungon këtu?": "Know something that's missing here?",
  "Orari i mensës dhe sa racione jepen në ditë nuk janë publikuar në faqen e Qendrës. Nëse banon në konvikt, na trego në Viber dhe e shtojmë.":
    "The canteen's hours and how many meals it serves a day aren't published on the Center's site. If you live in the dorms, tell us on Viber and we'll add it.",
  "Na shkruaj në Viber": "Message us on Viber",
  "E-Studenti nuk është Qendra e Studentëve. Studion në një universitet tjetër publik? Pyet zyrën e studentëve të universitetit tënd për banimin.":
    "E-Studenti is not the Student Center. Studying at another public university? Ask your university's student office about housing.",

  // Ambasadorët
  "Në çdo fakultet, një student që e njeh nga brenda. Ambasadorët sjellin materialet, i kontrollojnë dhe na tregojnë çfarë ndryshon, që faqja të jetë e saktë për të gjithë.":
    "In every faculty, a student who knows it from the inside. Ambassadors bring in materials, check them and tell us what changes, so the site stays accurate for everyone.",
  "Bëhu ambasador: na shkruaj në Viber": "Become an ambassador: message us on Viber",
  "Çfarë bën një ambasador": "What an ambassador does",
  "Sjell materialet": "Brings in materials",
  "Mbledh shënimet, ushtrimet dhe provimet e viteve të kaluara nga fakulteti yt dhe i ngarkon, ose i ndihmon shokët t'i ngarkojnë.":
    "Collects notes, exercises and past exams from your faculty and uploads them, or helps classmates upload them.",
  "I kontrollon": "Checks them",
  "Shikon materialet e reja të lëndëve që i njeh: a janë te lënda e duhur, a janë të plota, a janë të lexueshme.":
    "Looks at new materials for the subjects you know: are they under the right subject, complete and readable.",
  "Na mban në dijeni": "Keeps us posted",
  "Na tregon kur ndryshon diçka në fakultet: afatet, oraret, konkurset, dhe ndihmon kur dikush pyet në Viber.":
    "Tells us when something changes in the faculty: deadlines, timetables, calls, and helps when someone asks on Viber.",
  "Ambasadorët tanë": "Our ambassadors",
  "Po i zgjedhim ambasadorët e parë. Asnjë fakultet nuk e ka ende të vetin, kështu që mund të jesh ti.":
    "We're choosing our first ambassadors. No faculty has one yet, so it could be you.",
  "Një student për çdo fakultet të Universitetit të Prishtinës. Fakultetet pa ambasador presin dikë.":
    "One student for each University of Prishtina faculty. Faculties without one are waiting for someone.",
  "Çfarë fiton": "What you get",
  "Emri yt shfaqet në këtë faqe, me fakultetin tënd.": "Your name appears on this page, with your faculty.",
  "Përvojë e vërtetë në një projekt studentor, që mund ta shkruash në CV.": "Real experience on a student project that you can put on your CV.",
  "Bëhesh pjesë e ekipit që vendos çfarë shtohet më pas në faqe.": "You join the team that decides what gets added to the site next.",
  "Kërkojmë ambasador": "Looking for an ambassador",
  "Do të bëhesh ambasador?": "Want to become an ambassador?",
  "Na shkruaj në Viber me emrin, fakultetin dhe vitin e studimeve. Të përgjigjemi atje.":
    "Message us on Viber with your name, faculty and year of study. We'll reply there.",
  "Më shumë": "More",

  // Interest test and professions
  "Për secilën veprimtari, thuaj sa do të të pëlqente ta bësh. Mos mendo sa mirë e bën apo sa paguhet, vetëm nëse të pëlqen.":
    "For each activity, say how much you would enjoy doing it. Don't think about how good you are at it or what it pays, only whether you'd like it.",
  "Fillo testin": "Start the test",
  "{n} pyetje · rreth 5 minuta · pa llogari": "{n} questions · about 5 minutes · no account",
  "Hapi {n} nga {total}": "Step {n} of {total}",
  Përparimi: "Progress",
  Prapa: "Back",
  Vazhdo: "Continue",
  "Shiko rezultatin": "See your result",
  "Përgjigju të gjashtave për të vazhduar.": "Answer all six to continue.",
  "Rezultati yt": "Your result",
  "Këto janë tre llojet e interesave që të përshkruajnë më mirë, nga më i forti.":
    "These are the three interest types that describe you best, strongest first.",
  "Të gjashtë llojet": "All six types",
  "Profesionet që të përshtaten": "Professions that suit you",
  "Të gjitha profesionet": "All professions",
  "Bëje përsëri": "Take it again",
  "Testi të orienton, nuk vendos për ty. Bazohet në gjashtë llojet e interesave të Holland-it, që përdoren gjerësisht në këshillimin për karrierë. Përgjigjet ruhen vetëm në këtë pajisje, që të mos humbin kur del nga faqja, dhe nuk na dërgohen neve.":
    "The test points you in a direction; it doesn't decide for you. It is based on Holland's six interest types, widely used in career guidance. Your answers are saved only on this device, so they aren't lost when you leave the page, and are never sent to us.",
  "Përgjigjet ruhen në këtë pajisje. Mund të dalësh dhe të vazhdosh më vonë.":
    "Your answers are saved on this device. You can leave and carry on later.",
  "Fillo nga e para": "Start over",
  "Çfarë bën dikush gjatë ditës në këtë punë, çfarë aftësish duhen, dhe cilat programe në Kosovë të çojnë aty.":
    "What someone in this job does during the day, what skills it takes, and which programmes in Kosovo lead there.",
  "Nuk e di nga t'ia nisësh?": "Not sure where to start?",
  "Testi i interesave të tregon cilat profesione të përshtaten, në rreth 5 minuta.":
    "The interest test shows which professions suit you, in about 5 minutes.",
  "Bëj testin": "Take the test",
  "Lloji i interesit": "Interest type",
  "Mungon një profesion? Na e thuaj në Viber dhe e shtojmë.": "Missing a profession? Tell us on Viber and we'll add it.",
  "Ku ndodhesh": "You are here",
  "Çfarë bën": "What they do",
  "Aftësitë që duhen": "Skills you need",
  "Për kë është": "Who it suits",
  "Ku studiohet në Kosovë": "Where to study it in Kosovo",
  "{n} programe bachelor që të çojnë drejt këtij profesioni.": "{n} bachelor's programmes that lead to this profession.",
  "Nuk gjetëm një program me këtë emër. Shiko universitetet për programe të ngjashme.":
    "We didn't find a programme by this name. Look through the universities for similar ones.",
  "Të gjitha universitetet": "All universities",
  "Profesione të ngjashme": "Similar professions",
  "Të përshtatet?": "Does it suit you?",
  "Bëj testin e interesave dhe shiko sa përputhet ky profesion me atë që të pëlqen.":
    "Take the interest test and see how well this profession matches what you enjoy.",
  "Hyr":
    "Sign in",
  "Fushat e studimit":
    "Fields of study",
  "Hap një fakultet për programet, departamentet, kontaktin dhe materialet e tij.":
    "Open a faculty for its programmes, departments, contacts and materials.",
  "Lista zyrtare e akreditimit nuk i ndan programet e këtij institucionit sipas fakulteteve, ndaj i kemi grupuar sipas fushës së studimit.":
    "The official accreditation list does not sort this institution's programmes by faculty, so we have grouped them by field of study.",
  "Të gjitha programet":
    "All programmes",
  "Ku të çojnë këto studime":
    "Where these studies lead",
  "Profesione që lidhen me programet e mësipërme. Hap njërin për të parë çfarë bën gjatë ditës.":
    "Professions linked to the programmes above. Open one to see what the work involves day to day.",
  "Fakultetet e tjera":
    "Other faculties",
  "Fushat e tjera":
    "Other fields",
  "Plani mësimor":
    "Curriculum",
  "Ku të çon ky program":
    "Where this programme leads",
  "Programe të tjera këtu":
    "Other programmes here",
  "Fakultet":
    "Faculty",
  "Fushë studimi":
    "Field of study",
  "Materialet e fakultetit":
    "Faculty materials",
  "Materialet e kësaj fushe":
    "Materials in this field",
  "1 fushë studimi":
    "1 field of study",
  "{n} fusha studimi":
    "{n} fields of study",
  "Mensa":
    "Canteen",
  "Ushqimi kushton 15 € në muaj. Mensa është e hapur dy herë në ditë.":
    "Meals cost €15 a month. The canteen opens twice a day.",
  "Orari":
    "Hours",
  "Mesditë":
    "Midday",
  "Mbrëmje":
    "Evening",
  "Orari na u tregua nga studentët që hanë aty, sepse Qendra nuk e publikon. Mund të ndryshojë gjatë pushimeve dhe afateve të provimeve.":
    "Students who eat there gave us these hours, as the Center does not publish them. They may change during holidays and exam periods.",
  "Sa racione jepen në ditë dhe çfarë ka zakonisht në menu nuk janë publikuar. Nëse ha në mensë ose banon në konvikt, na trego në Viber dhe e shtojmë.":
    "How many meals are served a day and what is usually on the menu are not published. If you eat at the canteen or live in the dorms, tell us on Viber and we will add it.",
  "Platformë komunitare për studentët në Kosovë: nga zgjedhja e programit, te materialet e lëndëve, te banimi dhe Erasmus.":
    "A community platform for students in Kosovo: from choosing a programme, to course materials, to housing and Erasmus.",
  "Pyet në grupin në Viber":
    "Ask in the Viber group",
  "Ke një pyetje?":
    "Have a question?",
  "Të gjitha faqet":
    "All pages",
  "Jo e lidhur zyrtarisht me asnjë universitet.":
    "Not officially affiliated with any university.",
  "Haxhi Zeka, Pejë":
    "Haxhi Zeka, Peja",
  "Ukshin Hoti, Prizren":
    "Ukshin Hoti, Prizren",
  "Konviktet":
    "Dorms",
  "Mensa dhe orari":
    "Canteen and hours",
  "Si aplikohet":
    "How to apply",
  "Universitetet publike dhe private, me fakultetet, programet dhe lëndët e tyre.":
    "Public and private universities, with their faculties, programmes and courses.",
  "Të gjitha institucionet e akredituara në Kosovë. Hap një universitet për fakultetet e tij, pastaj një fakultet për programet, dhe një program për lëndët sipas vitit.":
    "Every accredited institution in Kosovo. Open a university for its faculties, then a faculty for its programmes, and a programme for its courses by year.",
  "Studentët që e përfaqësojnë E-Studenti në fakultetin dhe universitetin e tyre.":
    "The students who represent E-Studenti at their faculty and university.",
  "Sa materiale janë ndarë, sa shikohen e shkarkohen, dhe ku.":
    "How many materials have been shared, how often they are viewed and downloaded, and where.",
  "Materialet, shikimet, shkarkimet, kontribuesit më aktivë dhe aktiviteti sipas fakultetit, pa të dhëna për persona.":
    "Materials, views, downloads, the most active contributors and activity by faculty, with no data on individuals.",
  "Hyrja e Fakultetit Filozofik në kampusin e Universitetit të Prishtinës":
    "The entrance of the Faculty of Philosophy on the University of Prishtina campus",
  "Në çdo fakultet dhe universitet, një student që e njeh nga brenda. Ambasadorët sjellin materialet, i kontrollojnë dhe na tregojnë çfarë ndryshon, që faqja të jetë e saktë për të gjithë.":
    "At every faculty and university, a student who knows it from the inside. Ambassadors bring in materials, check them and tell us what changes, so the site stays accurate for everyone.",
  "Një student për çdo fakultet të Universitetit të Prishtinës, dhe një për çdo universitet tjetër. Vendet bosh presin dikë.":
    "One student for each faculty of the University of Prishtina, and one for every other university. The empty spots are waiting for someone.",
  "Emri yt shfaqet në këtë faqe dhe në faqen e fakultetit tënd.":
    "Your name appears on this page and on your faculty's page.",
  "Universitetet e tjera":
    "Other universities",
  "Universiteti yt?":
    "Your university?",
  "Kërkojmë ambasador për çdo universitet tjetër":
    "We are looking for an ambassador at every other university",
  "Hap programin":
    "Open the programme",
  "Ambasadori:":
    "Ambassador:",
  "Ambasadori ynë këtu:":
    "Our ambassador here:",
  "Fakultet i {uni}.":
    "A faculty of {uni}.",
  "Programet e {uni} në këtë fushë. Lista zyrtare e akreditimit nuk i ndan sipas fakulteteve.":
    "{uni}'s programmes in this field. The official accreditation list does not sort them by faculty.",
  "Programe":
    "Programmes",
  "Programet":
    "Programmes",
  "Ambasadori":
    "Ambassador",
  "e njeh këtë fakultet nga brenda. Pyete në grupin në Viber.":
    "knows this faculty from the inside. Ask them in the Viber group.",
  "Ende askush. Studion këtu? Bëhu ambasadori i parë.":
    "Nobody yet. Do you study here? Become the first ambassador.",
  "Rreth ambasadorëve":
    "About ambassadors",
  "Viti {n}":
    "Year {n}",
  "Pa vit të caktuar":
    "No set year",
  "Semestri {n}":
    "Semester {n}",
  "zgjedhore":
    "elective",
  "Sipas faqes së institucionit. Lëndët mund të kenë ndryshuar që atëherë.":
    "As listed on the institution's website. The courses may have changed since.",
  "Nuk e kemi ende planin mësimor të këtij programi. Nëse studion këtu, na dërgo listën e lëndëve në Viber dhe e shtojmë.":
    "We do not have this programme's curriculum yet. If you study here, send us the list of courses on Viber and we will add it.",
};

export default sections;

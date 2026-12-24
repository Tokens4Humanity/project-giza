/* Everything on the board. To add a piece, add an object to a zone.
   kind: evidence | idea | gap      status: see STATUS_LABELS      src: keys of SOURCES (gaps may have none) */
const T = "https://www.orient-mediterranee.com/wp-content/uploads/2022/04/1705_tallet.pdf";
const SOURCES = {
  tallet: ["Tallet 2017, Les papyrus de la mer Rouge I, Annex I", "Scholarly edition", "Annex read. The book itself was not.", T],
  bsfe17: ["Tallet 2017, The logbooks of Khufu’s reign (P. Jarf A–F), BSFE 198", "Journal article, in French", "Read in full, in French, by AI", "https://www.persee.fr/doc/bsfe_0037-9379_2017_num_198_1_1260"],
  bsfe14: ["Tallet 2014, Papyri of the time of Khufu at Wadi al-Jarf, BSFE 188", "Journal article, in French", "Relevant passages read by AI", "https://www.persee.fr/doc/bsfe_0037-9379_2014_num_188_1_1208"],
  crai:   ["Tallet 2013, The Red Sea papyri, CRAI 157-2", "Preliminary report, in French", "Relevant passages read by AI", "https://www.persee.fr/doc/crai_0065-0536_2013_num_157_2_95268"],
  arch:   ["Weiss 2022, Journeys of the Pyramid Builders, Archaeology", "Magazine report", "Read in full", "https://archaeology.org/issues/july-august-2022/features/egypt-wadi-el-jarf-port-papyri/"],
  aera:   ["AERA, Khufu’s 30-Year Jubilee", "Research institute article", "Read", "https://aeraweb.org/khufus-30-year-jubilee/"],
  taka:   ["Takahashi and Nishisaka 2016, Orient 59-1", "Journal article, in Japanese", "Read in full, translated by AI", "https://www.jstage.jst.go.jp/article/jorient/59/1/59_2/_article/-char/en"],
  takar:  ["Takahashi, research summary (Sasakawa grant)", "Grant report, in Japanese", "Read in full, translated by AI", "https://www.jss.or.jp/ikusei/sasakawa/shoureishou/data/2602.pdf"],
  jaei:   ["Yoshimura and Kurokochi 2013, JAEI 5:1", "Excavators’ brief report", "Read in full", "https://journals.librarypublishing.arizona.edu/jaei/article/1046/galley/1041/download/"],
  dubray: ["Dubray and Choi 2026, preprint v2", "Preprint, not peer reviewed", "Parts read", "https://doi.org/10.20944/preprints202609.1287.v2"],
  ledger: ["Our movement ledger and transport test", "Our analysis", "research/ledger.csv, research/transport.py", "../README.md"],
};
Object.assign(SOURCES, {
  spar:   ["Sparavigna, Timekeeping at Akhet Khufu (arXiv 2411.08061)", "Preprint", "Opening parts read; not used on the board", "https://arxiv.org/pdf/2411.08061"],
  wkd:    ["Wikipedia, Diary of Merer", "Encyclopedia", "Used to find other sources; no piece rests on it", "https://en.wikipedia.org/wiki/Diary_of_Merer"],
  wkg:    ["Wikipedia, Great Pyramid of Giza", "Encyclopedia", "Relieving chamber section, as a summary; the names were not checked against Reisner 1931", "https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza"],
  wkk:    ["Wikipedia, Khufu", "Encyclopedia", "Read in part; its source for the western pit dates was not checked", "https://en.wikipedia.org/wiki/Khufu"],
  issue:  ["Tokens4Humanity, project-giza, issue 11", "Project issue", "Read", "https://github.com/Tokens4Humanity/project-giza/issues/11"],
});
const STATUS_LABELS = { text: "In the text", restored: "Restored text", scholar: "Scholarly interpretation", ours: "Our inference", assumed: "Assumption", open: "Open" };

const piece = (id, kind, status, title, body, src = [], extra = {}) => ({ id, kind, status, title, body, src, ...extra });

const ZONES = [
{ id: "merer", col: 0, row: 0, title: "Merer and his team", lead: "Merer was an official with the title of inspector, in charge of a work team in the reign of Khufu. He is known from the team’s logbook.", pieces: [
  piece("m-team", "evidence", "scholar", "Size of the team", "About 40 men, estimated from the bread ration recorded in the logbook. Tallet’s preliminary reports of 2013 and 2014 used a figure of 200 for a phyle.", ["tallet", "bsfe17", "bsfe14"]),
  piece("m-ankh", "evidence", "restored", "Ankhhaf", "The logbook names Ankhhaf as the director of Ro-She Khufu. The bust shown here represents Ankhhaf.", ["tallet"], { img: "photos/ankhhaf.jpg" }),
  piece("m-group", "evidence", "scholar", "Organisation", "Merer’s division (phyle) was one of four in “The Escort Team of ‘The Uraeus of Khufu Is Its Prow’”.", ["arch"]),
  piece("m-face", "gap", "open", "Other records of Merer", "We found no portrait of him. Whether other documents name him remains to be checked."),
]},
{ id: "papyri", col: 1, row: 0, title: "The papyri", lead: "Daily logbooks written on papyrus, found in 2013 at Wadi al-Jarf on the Red Sea coast.", pieces: [
  piece("p-a", "evidence", "restored", "Papyrus A", "Records journeys and work on a dyke. The connected sections we read do not mention stone or cargo.", ["tallet", "ledger"]),
  piece("p-b", "evidence", "text", "Papyrus B", "Records stone extracted at Tura North and Tura South and shipped to Akhet-Khufu.", ["tallet"]),
  piece("p-six", "evidence", "scholar", "Six logbooks, A to F", "Tallet identifies at least six logbooks, covering about one year. A and B record the work towards Giza; C to F record a structure in the Delta, supplies for the royal residence and work on the Red Sea coast.", ["bsfe17"]),
  piece("p-book", "gap", "open", "The full publications", "We have not consulted the commentary, plates or additional fragments in Tallet 2017 (MIFAO 136), or the later volume on the other papyri (MIFAO 145, 2021)."),
]},
{ id: "route", col: 2, row: 0, title: "The route", lead: "Transport from the quarries at Tura to the foot of the Giza plateau.", map: true, pieces: [
  piece("r-year", "evidence", "scholar", "The team’s year", "Tallet’s proposed sequence: dyke in July and August, stone transport from September to November, work in the Delta in November and December, supplies from January to March, Red Sea coast in April and May.", ["bsfe17", "arch"]),
  piece("r-west", "idea", "scholar", "A western branch of the Nile", "Its course would have followed approximately the present Bahr el-Libeini.", ["tallet"]),
  piece("r-roshe", "gap", "open", "Location of Ro-She Khufu", "Tallet considers Nazlet el-Sissi. The position on this map is schematic.", ["tallet"]),
]},
{ id: "stone", col: 0, row: 1, title: "Destination of the stone", lead: "The logbook gives Akhet-Khufu as the destination but does not say where the blocks were used (project issue #11).", pieces: [
  piece("s-log", "evidence", "text", "Shipment to Akhet-Khufu", "Stone from Tura. The connected entries record neither unloading nor placement.", ["tallet"]),
  piece("s-words", "evidence", "text", "The words for days 26 and 27", "Transliteration published in 2013: the boats leave Tura loaded with stone (m jnr) for Akhet-Khufu, and Merer sleeps there. The entries give no number, size or type of stone and no word for unloading.", ["crai"]),
  piece("s-time", "idea", "ours", "Short stay at the destination", "Stone is hauled at Tura on whole days, while on arrival the boats leave again the next morning or the same day. Unloading may have involved other workers. Tallet already notes that unloading falls within this interval.", ["tallet", "crai"]),
  piece("s-gang", "gap", "open", "Team names on stones", "A first comparison found no team name in common. Wadi al-Jarf: the Uraeus of Khufu Is Its Prow; escorts of Khnum-Khufu (second part uncertain); Known of the Double Golden Horus; Great is the Lion. Relieving chambers: names built on Medjedu, Khufu and Khnum-Khufu. Boat pits and other blocks remain to be compared.", ["bsfe14", "bsfe17", "wkg"]),
  piece("s-unload", "idea", "scholar", "Where the blocks may have been unloaded", "Tallet cites Mark Lehner’s identification of the present site of Khafre’s valley temple and the Sphinx as the most logical unloading spot, and notes that unloading is only exceptionally mentioned. This is a proposal: the connected entries do not record the place.", ["tallet"]),
  piece("s-mark", "evidence", "scholar", "Quarry marks on the boat pit blocks", "The earlier marks name the pyramid or a temple, and the later ones name the boat.", ["taka"], { img: "photos/first-boat.jpg", cred: "The first boat. Alena Belova for Exhibo, CC BY-SA 4.0" }),
  piece("s-date", "evidence", "scholar", "Date in the western pit", "A mark gives the 14th cattle count, first month of Shemu. AERA has compared it with the logbook, dated to the year after the 13th count.", ["aera"]),
  piece("s-dj", "evidence", "scholar", "Royal names on the cover stones", "In the second pit, Djedefre’s name occurs 11 times and Khufu’s 4 times.", ["jaei"], { img: "photos/djedefre.jpg", cred: "Shonagon, CC0, Louvre E 12626" }),
  piece("s-casing", "idea", "scholar", "Casing of the Great Pyramid", "Tallet considers this the main use of the Tura limestone, while noting that it was not the only one.", ["tallet", "bsfe14"]),
  piece("s-pits", "idea", "scholar", "Cover of a boat pit", "Lehner suggests that the casing was complete by then and that the blocks covered a pit.", ["arch"]),
  piece("s-merer", "gap", "open", "Link with Merer’s team", "No evidence shows that the team carried these blocks. We found no laboratory analysis of their origin.", ["taka"]),
  piece("s-three", "gap", "open", "Three further dates", "A report published by Waseda University in 2011 should list them. We could not access it."),
]},
{ id: "numbers", col: 1, row: 1, title: "Transport capacity", lead: "The logbook allows the duration of a few journeys to be measured. It does not record the load.", estimate: true, pieces: [
  piece("n-int", "evidence", "restored", "Intervals between departures", "Two intervals between loaded departures can be read, of 3 and 5 days. There are 5 deliveries in 27 days.", ["ledger", "tallet"]),
  piece("n-200", "idea", "scholar", "About 200 blocks per month", "Estimate based on 70 to 80 t per boat and blocks of 2.5 t.", ["tallet"]),
  piece("n-31", "idea", "scholar", "About 3 boats for the casing", "Simulation with a single value for each input, including 30 blocks per boat, a 4-day round trip and a build of 27.5 years.", ["dubray"]),
  piece("n-range", "idea", "assumed", "Estimate with ranges: 2 to 8 teams", "Median of 3.9 teams. We chose the ranges, and some rest on weak sources.", ["ledger"]),
  piece("n-load", "gap", "open", "Load per journey", "This input affects the result most. Evidence about the boats could narrow it.", ["ledger"]),
]},
{ id: "dyke", col: 2, row: 1, title: "Work on the dyke", lead: "Days 11 to 17 of papyrus A record work at Ro-She Khufu.", pieces: [
  piece("d-work", "evidence", "restored", "“Lifting the piles of the dyke”", "Day 13 mentions 15(?) phyles of workers.", ["tallet"]),
  piece("d-flood", "idea", "scholar", "Opening for the flood", "Tallet suggests that the barrier was lifted to open a seasonal channel to the basins at Giza when the flood arrived.", ["tallet", "bsfe17"]),
  piece("d-fix", "idea", "ours", "Repair", "The entries would also be compatible with repair work.", ["ledger"]),
  piece("d-test", "gap", "open", "Sources to consult", "Tallet’s commentary on section AII and Lehner’s reconstruction of the basins."),
]},
{ id: "returns", col: 3, row: 1, title: "Unrecorded returns", lead: "In some sequences the team departs again without a recorded return.", pieces: [
  piece("v-a", "evidence", "text", "Papyrus A, days 4 and 5", "The team leaves Tura for Giza and leaves Tura again the following day.", ["tallet", "ledger"]),
  piece("v-b", "evidence", "restored", "Papyrus B, days 3 and 5", "The boats leave loaded on day 3 and are being loaded at Tura North again on day 5.", ["tallet", "ledger"]),
  piece("v-men", "idea", "scholar", "Short journeys to collect workers", "Tallet suggests that the rapid returns carried workers from the Tura quarries for the dyke operation, which involved 15 phyles, about 600 men.", ["tallet", "bsfe17"]),
  piece("v-split", "idea", "ours", "Division of the team", "One entry mentions loading 5 boats, so they may not all have sailed together.", ["ledger"]),
  piece("v-check", "gap", "open", "Verification of the hieratic", "The day numbers and restorations need to be checked against the original text."),
]},
];
/* [from, to, type] with type: supports | against | maybe */
const LINKS = [
  ["s-unload","s-log","maybe"],
  ["m-team","m-group","supports"], ["p-b","p-a","maybe"],
  ["s-log","s-casing","maybe"], ["s-words","s-time","supports"], ["s-mark","s-log","maybe"], ["s-mark","s-pits","supports"], ["s-pits","s-casing","against"],
  ["s-date","s-pits","maybe"], ["s-dj","s-pits","maybe"], ["s-merer","s-pits","maybe"],
  ["n-int","n-31","supports"], ["n-load","n-200","maybe"], ["n-int","n-range","supports"],
  ["d-work","d-flood","supports"], ["d-work","d-fix","maybe"],
  ["v-a","v-men","supports"], ["v-b","v-split","maybe"],
  ["p-a","d-work","supports"],
];

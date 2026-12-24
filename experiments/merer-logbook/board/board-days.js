/* The logbook entry by entry. Summaries are our paraphrases of the English translation in Tallet 2017,
   Annex I. Each entry points to the page of the open PDF that contains it.
   certainty: clear / restored / lost (as classified in research/ledger.csv) */
const PDF_PAGES = { 149: 5, 150: 6, 151: 7 };   // printed page -> page of the PDF file
const SECTIONS = [   // [section, papyrus, printed page, [day, summary, certainty, printed page if different]]
["AI","A",149,[
 ["1","A day spent; the place is lost.","lost"],["2","A day spent; the place is lost.","lost"],
 ["3","Departure, perhaps from the royal palace, upriver to Tura. Night at Tura.","restored"],
 ["4","Leaves Tura in the morning, downriver to Akhet-Khufu. The place of the night is not stated.","clear"],
 ["5","Leaves Tura in the afternoon for Akhet-Khufu.","clear"],
 ["6","Leaves Akhet-Khufu, upriver to Tura.","clear"],["7","A departure in the morning; the place is lost.","lost"],
 ["8","Leaves Tura, downriver to Akhet-Khufu. Night there.","clear"],
 ["9","Leaves Akhet-Khufu and sails upriver. The place of the night is not stated.","clear"],["10","Leaves Tura and moors at Akhet-Khufu. Aper-teams may be mentioned.","restored"]]],
["AII","A",149,[
 ["11","Work on the dyke of Ro-She Khufu.","restored"],["12","Work on the dyke of Ro-She Khufu.","restored"],
 ["13","Work on the dyke with 15(?) phyles of aper-teams.","restored"],["14","Work on the dyke.","restored"],
 ["15","At Ro-She Khufu; the activity is lost.","lost"],["16","At Ro-She Khufu, possibly with a noble.","restored"],
 ["17","Lifting the piles of the dyke.","restored"],["18","The activity is lost.","lost"],["19","Lost.","lost"],
 ["20","Mentions a rudder(?) and aper-teams.","lost"]]],
["BI","B",150,[
 ["25","Hauling stones at Tura South. Night there.","restored"],
 ["26","Leaves Tura South loaded with stone for Akhet-Khufu. Night at She-Khufu.","restored"],
 ["27","Sails from She-Khufu to Akhet-Khufu with stone. Night there.","clear"],
 ["28","Leaves Akhet-Khufu, upriver to Tura South.","clear"],
 ["29","Hauling stones at Tura South.","clear"],["30","Hauling stones at Tura South.","clear"]]],
["BII","B",150,[
 ["1","An officer leaves for Heliopolis to fetch food; the Elite is at Tura.","restored"],
 ["2","Hauling stones at Tura North. Night there.","clear"],
 ["3","Leaves Tura North loaded with stone for Akhet-Khufu.","clear"],
 ["4","Bread arrives from Heliopolis, 40 sacks and a large measure. The Elite hauls stones at Tura North.","restored"],
 ["5","Loading stones at Tura North. Night at Tura.","clear"],
 ["6","Downriver towards Akhet-Khufu. Night at Ro-She Khufu.","clear"],
 ["7","Sails to Akhet-Khufu, then towards Tura North, towing.","clear"],
 ["8","Sails from Ro-She Khufu towards Tura North.","restored"],
 ["9","A departure; the place is lost. Only the words “of Khufu” remain.","lost"],["10","Lost.","lost"]]],
["BIII","B",150,[
 ["13","Mentions She-Khufu(?). Night at Tura South.","restored"],["14","Hauling stones. Night at Tura South.","restored"],
 ["15","Hauling stones at Tura South. Night there.","restored"],
 ["16","Loading a boat with stone, then downriver. Night at She-Khufu.","restored"],
 ["17","Sails to Akhet-Khufu and returns to She-Khufu for the night.","restored"],
 ["18","A voyage; night at Tura.","restored"],["19","Hauling stones at Tura South(?).","restored"],
 ["20","Hauling stones at Tura South(?); loads 5 boats. Night at Tura.","restored"]]],
["BIV","B",150,[
 ["21","Loading a transport boat at Tura North and leaving in the afternoon.","clear"],
 ["22","Night at Ro-She Khufu, then to Akhet-Khufu. Night at the Chapels of Akhet-Khufu.","clear"],
 ["23","The director of 10 spends the day and night at Ro-She Khufu with a naval section.","clear"],
 ["24","Hauling (stones or boats) with the Elite, the aper-teams and Ankhhaf, director of Ro-She Khufu.","restored","150–151"],
 ["25","Hauling stones at Tura. Night at Tura North.","clear",151],["26","A voyage; the rest is lost.","lost",151]]],
["BX","B",151,[
 ["x+1","Downriver to the bank of the point of She-Khufu.","restored"],["x+2","A voyage from Akhet-Khufu; Ro-She Khufu is named.","lost"],
 ["x+3","Loading(?); Tura North.","lost"],["x+4","Loaded with stone; Ro-She Khufu is named.","restored"],
 ["x+5","Ro-She Khufu; leaves Akhet-Khufu.","restored"],["x+6","A voyage to or from Tura.","lost"],
 ["x+7","Hauling stones at Tura North.","restored"],["x+8","Hauling stones at Tura North.","restored"],
 ["x+9","Stones; Tura North.","lost"],["x+10","Stones; Tura North.","lost"],["x+11","A departure in the afternoon(?).","lost"]]],
["BY","B",151,[
 ["x+1","Tura North. Night there.","lost"],["x+2","A voyage. Night at Tura North.","restored"],["x+3","Loading or hauling stones.","lost"],
 ["x+4","A night; the place is lost.","lost"],["x+5","Loading a boat.","restored"],["x+6","A voyage; Ro-She Khufu(?).","lost"],
 ["x+7","A voyage. Night at Ro-She Khufu.","restored"],["x+8","Lost.","lost"]]],
];
const LOGBOOK = SECTIONS.flatMap(([sec, papyrus, sectionPage, days]) => days.map(([d, text, certainty, p]) => {
  const page = p || sectionPage;
  return { id: sec + "-" + d, sec, papyrus, day: d, text, certainty, page, pdf: PDF_PAGES[parseInt(page)] };
}));
/* which entries each piece of the board rests on */
const PIECE_ENTRIES = {
  "m-ankh": ["BIV-24"], "p-b": ["BI-26","BII-3"], "s-log": ["BI-26","BI-27","BII-3"],
  "n-int": ["BI-26","BII-3","BII-6","BIII-16","BIV-21"],
  "p-a": ["AI-4","AI-8","AII-11","AII-17"],
  "d-work": ["AII-11","AII-12","AII-13","AII-14","AII-17"], "d-flood": ["AII-17"], "d-fix": ["AII-11","AII-17"],
  "v-a": ["AI-4","AI-5"], "v-b": ["BII-3","BII-5"], "v-men": ["AI-4","AI-5","AI-8"], "v-split": ["BIII-20"], "v-check": ["AI-5","BII-5"],
};

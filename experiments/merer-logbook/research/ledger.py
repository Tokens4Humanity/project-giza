"""Movement ledger of Merer's logbook. Source: Tallet 2017 (MIFAO 136), Annex I, English translation
by Colin Clement, pp.149-151. Paraphrased. Run: python3 ledger.py  (writes ledger.csv, prints checks)."""
import csv
# section, day, from, to, night, cargo_or_task, certainty (clear / restored / lost)
# TURA = Tura, not specified North or South; TN, TS; AK Akhet-Khufu; SHE She-Khufu; RS Ro-She Khufu
R = """
AI|1||||spends the day, place lost|lost
AI|2||||spends the day, place lost|lost
AI|3|royal palace?|TURA|TURA||restored
AI|4|TURA|AK|unstated||clear
AI|5|TURA|AK|||clear
AI|6|AK|TURA|||clear
AI|7|lost||||lost
AI|8|TURA|AK|AK||clear
AI|9|AK|upriver|unstated||clear
AI|10|TURA|AK||aper-teams mentioned, reading unclear|restored
AII|11|||| dyke of Ro-She Khufu|restored
AII|12|||| dyke of Ro-She Khufu|restored
AII|13|||| dyke, with 15(?) phyles of aper-teams|restored
AII|14|||| dyke|restored
AII|15|||| in Ro-She Khufu|lost
AII|16|||| in Ro-She Khufu, with a noble?|restored
AII|17|||| lifting the piles of the dyke|restored
AII|18|||||lost
AII|19|||||lost
AII|20|||| rudder?, aper-teams|lost
BI|25|||TS|hauling stone|restored
BI|26|TS|AK|SHE|stone|restored
BI|27|SHE|AK|AK|stone|clear
BI|28|AK|TS|||clear
BI|29|||TS|hauling stone|clear
BI|30|||TS|hauling stone|clear
BII|1||||food fetched from Heliopolis by another man|restored
BII|2|||TN|hauling stone|clear
BII|3|TN|AK||stone|clear
BII|4||||bread arrives; Elite hauls in TN (Merer's own action lost)|restored
BII|5|||TURA|loading stone at TN|clear
BII|6|TN?|AK|RS||clear
BII|7|RS?|AK then TN|lost|towing|clear
BII|8|RS|TN|||restored
BII|9|lost||||lost
BII|10|||||lost
BIII|13||SHE?|TS||restored
BIII|14|||TS|hauling stone|restored
BIII|15|||TS|hauling stone|restored
BIII|16|TS?|downriver|SHE|loading stone|restored
BIII|17|SHE|AK|SHE||restored
BIII|18|||TS||restored
BIII|19|||TS?|hauling stone|restored
BIII|20|||TURA|hauling stone, loads 5 craft|restored
BIV|21|TN|||loading a craft|clear
BIV|22|TURA|AK|AK chapels||clear
BIV|23|||RS|another officer's section|clear
BIV|24||||hauling with Elite, aper-teams and Ankhhaf|restored
BIV|25|||TN|hauling stone|clear
BIV|26||lost|||lost
"""
rows = [l.split("|") for l in R.strip().split("\n")]
with open("ledger.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow("section day from to night cargo_or_task certainty".split())
    w.writerows([[c.strip() for c in r] for r in rows])

def area(p):
    p = p.strip().rstrip("?")
    return {"TS": "Tura", "TN": "Tura", "TURA": "Tura", "AK": "Giza", "AK chapels": "Giza", "SHE": "Giza", "RS": "Giza", "upriver": "Tura"}.get(p)

print("Days that do not follow from the last recorded position (A, and BI-BIV in order):")
last = None
for s, d, a, b, n, *_ in rows:
    start = area(a) or area(n)      # a day spent in one place also fixes a position
    if start and last and start != last[0]:
        print(f"  {s} {d}: is at or leaves {a or n}, but last heading was {last[1]} ({last[2]})")
    end = n if area(n) else b.split(" then ")[-1]
    if n.strip() == "lost": last = None          # night unreadable: position unknown
    elif area(end): last = (area(end), end, f"{s} {d}")
    if s == "AII": last = None
loaded = [f"{r[0]} {r[1]}" for r in rows if r[5].strip() == "stone" and r[3] == "AK"]
print("Entries saying stone is being sailed to Akhet-Khufu:", loaded)
print("Entries mentioning unloading:", [r for r in rows if "unload" in r[5]])
print("Papyrus A entries mentioning stone:", sum("stone" in r[5] for r in rows if r[0].startswith("A")))

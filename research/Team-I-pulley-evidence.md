# Project GIZA | Did Khufu inherit pulley technology?

**Team I · Timber crane / T-007 · Evidence review and model sensitivity**
**Status:** Open. Independent review pending. Scope: Egyptian evidence before and around the building of the Great Pyramid, Fourth Dynasty, roughly 26th century BCE. This is a targeted source review, not a worldwide invention chronology.

**Finding:** I found no securely dated pre-Khufu Egyptian object, depiction or text in the sources reviewed that demonstrates a rotating grooved wheel on an axle used with a rope. I found no pre-Khufu evidence for a moving pulley block or a four-part lifting tackle either. This is not proof that none existed. Earlier rope-and-timber craftsmanship is well documented. Team I’s wheels and mechanical advantage remain hypotheses.

## What Rigby actually says

[Jennifer (Kali) Rigby, *Building the Great Pyramid at Giza: Investigating Ramp Models*](https://archaeology.brown.edu/sites/default/files/papers/Rigby2016.pdf), 13 pages, Brown University hosting. Secondary synthesis; the filename is not itself a publication date.

- **Pages 3–5:** Reviews a straight ramp and an external spiral, including material demand, survey visibility, traffic and casing. Page 4 confuses grade with angle: 8% is arctan(0.08) ≈ 4.57°, not 8–12°.
- **Pages 6–7:** Describes Houdin’s proposal to use an external ramp for the lower section and heavy beams, then rely on a roughly six-foot-wide internal spiral. Its reported **7% grade is about 4°**, not Team B’s 7° recessed lane. The two routes must not be treated as the same design.
- **Pages 7–9:** Proposed wooden cranes assist **90° corner turns** at exposed openings. A shaduf is a pivoted lever, not a pulley. Rigby separately describes Old Kingdom bearing stones for changing rope direction, citing Dieter Arnold, *Building in Egypt* (1991), p. 282. That passage is a lead, not a verified object record here. Neither a pole-mounted stone nor a directional change demonstrates a rotating axle. “Old Kingdom” alone cannot establish “before Khufu.”
- **Pages 8–11:** The notch, adjoining room and density anomalies are clues with competing interpretations. Rigby does not demonstrate a continuous internal route or identify excavated lifting tackle. The paper never uses the word *pulley*. The crane inference is not an independent archaeological observation.

## Evidence register | observation versus inference

| Record | Date and context | What it supports and what it does not |
|---|---|---|
| **P-01 · Before Khufu** | [Schuster, *This Old Boat*, Archaeology, 2000](https://archive.archaeology.org/online/news/abydos.html), Abydos boat graves, paragraphs on associated pottery and sewn construction. | Reports a roughly 75 ft wooden hull with planks lashed through mortises. Strong evidence for rope and substantial timber assembly. Exact royal association uncertain. No lifting wheel identified. |
| **P-02 · Possibly contemporary** | Hatnub quarry P, [2019 excavation report, §1.1 ¶3, fig. 1](https://doi.org/10.4000/baefe.1028) and [2021 report, ¶¶4–8, 55](https://doi.org/10.4000/baefe.6305). | Central ramp, stairs, post sockets, notches and a packing stone. Excavators discuss possible enlargement in Khufu’s reign. Earlier quarry activity does not establish the age of every fitting. Rope use is an interpretation; these observations are not a wheel, axle or tackle. |
| **P-03 · Giza, broad dating** | Rigby pp. 7–8, citing [Arnold p. 282](https://books.google.com/books?id=0JFRWFI5gHMC&pg=PA282). | Bearing-stone lead. Verify original illustration, excavation locus, wear and chronology before coding a pre-Khufu device. No independent page verification in this review. |
| **P-04 · Giza, modern reconstruction** | [Scheuring, 2025, *npj Heritage Science*, fig. 2 and discussion of the Antechamber](https://doi.org/10.1038/s40494-025-02018-w). | Grooves and recesses are architectural observations. Their use for construction instead of portcullis operation is disputed. The author explicitly proposes rope sliding over **non-rotating** polished logs. Four parallel ropes sharing a load do not by themselves yield 4:1 mechanical advantage. |
| **P-05 · Later written account** | [Herodotus, *Histories* II.125](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Herodotus/2b*.html#125), fifth century BCE, about two millennia later. | Godley translates the short-timber devices as levers. The author reports alternatives for moving them between courses. No wheel, axle, or rope path specified. Not an eyewitness construction record. |
| **P-06 · Kahun lead** | [Petrie, *Tools and Weapons* (1917), p. 60 §179, plate LXXV, nos. 143–144](https://archive.org/details/toolsweaponsillu00petr/page/60/mode/2up). | Petrie lists wooden pulleys, including no. 144 from Kahun. This passage does not securely date no. 144. Do not date an individual object solely by the town’s founding. The frequently repeated Twelfth Dynasty attribution needs an independently checked object context; even that dynasty postdates Khufu. |
| **P-07 · Later museum record** | Metropolitan Museum, Lisht North, cemetery debris, [22.1.707](https://www.metmuseum.org/art/collection/search/568565), [catalog data](https://collectionapi.metmuseum.org/public/collection/v1/objects/568565). | Catalogued as *Pulley*, wood, length 10 cm, New Kingdom, ca. 1550–1300 BCE. A positive later catalog record, not necessarily the earliest, not evidence of a construction crane or load rating. No image in the data inspected. |
| **P-08 · Uncertain identification** | Met, Lisht North, [15.3.1118](https://www.metmuseum.org/art/collection/search/568556), [catalog data](https://collectionapi.metmuseum.org/public/collection/v1/objects/568556). | *Pulley?*, wood, diameter 15.5 cm, ca. 1300–1080 BCE. Preserve the museum’s question mark. |

## Why this matters to the 73.3 m crane

A stationary post changes direction and adds sliding friction. A wheel fixed to the tower can reduce that friction but still gives **1:1** in an ideal single-line lift. Mechanical advantage comes from the number and orientation of rope segments acting on the moving load. A moving guide need not rotate, but sliding friction can erase much of the gain.

**Reproducible screen:** `node twin/guide-screen.js`. Same 2,500 kg stone, 200 kg tray, gravity 9.81 m/s², 2.5% guide breakaway allowance, 48 workers at 200 N each (9.60 kN total), assumed 12 kN hauling line. Required support is 27.149 kN. This is an onset-of-lift calculation, not a full-cycle or safety test.

| Arrangement | Required pull | Minimum workers | 48-worker force gate |
|---|---:|---:|---|
| Single ideal redirect | 27.15 kN | 136 | Fail |
| Two ideal supporting strands | 13.57 kN | 68 | Fail |
| Four ideal strands | 6.79 kN | 34 | Pass |
| Team I rotating wheels, 1.8% assumed loss per wheel | 7.36 kN | 37 | Pass |
| Same four strands, non-rotating guides, μ = 0.02 | 8.18 kN | 41 | Pass |
| Same, μ = 0.04 | 9.80 kN | 49 | Fail |
| Same, μ = 0.10 | 16.39 kN | 82 | Fail; line limit also exceeded |

The sliding alternative retains the **unverified moving tackle** and substitutes non-rotating contact surfaces for wheels. For the exact route in `twin/reeve.js`, cumulative wraps from the crew to the four supporting legs are 1.5π, 2.5π, 3.5π and 4.5π radians. Under an ideal capstan model at impending sliding, support per unit pull is the sum of exp(−μθ) across the four legs. The modeled 48-worker limit occurs at **μ ≈ 0.0377**. This is a design requirement, not a measured ancient friction coefficient. It is not the sledge friction setting. A full lift also needs about 293.2 m of line travel. Rope mass, wear, braking, safety margins and temporary works remain unverified.

## Decision for the competition

Keep Team I as a speculative engineering trial, not an attested Old Kingdom technology. Separate a **corner-turn trial** for the internal-ramp team: compare a lever, a fixed guide and a moving tackle under the same opening and load. Require the crew to turn the loaded sled, remove the apparatus and close the opening. Distinguish a 90° rope redirection from actually rotating the stone.

**What would change the judgment?** A securely pre-Khufu find with an identified axle, grooved rotating wheel and associated housing or diagnostic wear, or an unambiguous dated depiction of that assembly. For a 4:1 claim, require separate evidence of the return path and a traveling load block. For a practical alternative, measure rope-on-guide friction and wear under representative conditions and compare them with the calculated threshold. These are different questions.

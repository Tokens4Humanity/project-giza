# Merer's logbook: a research board (issue #11)

![The research board: seven zones of evidence, hypotheses and open questions](img/board.png)

A single board for what the logbook of inspector Merer records about the transport of stone to Giza, what scholars infer from it, and what remains open. It is meant to be added to: each piece is one object in `board/board-data.js`, with its sources.

Status: provisional. Not reviewed by an Egyptologist.

## The board

```sh
cd experiments/merer-logbook/board
python3 -m http.server   # then open http://localhost:8000
```

| Zone | Question it gathers |
|---|---|
| Merer and his team | Who kept the record |
| The papyri | What papyri A and B contain, and the other logbooks |
| The route | Which places were visited, day by day |
| Destination of the stone | What the text says, and where interpretation begins |
| Transport capacity | How much could be moved, with adjustable assumptions |
| Work on the dyke | What days 11 to 17 record |
| Unrecorded returns | Sequences that do not close |
| The logbook, entry by entry | The translated connected entries, summarised, with page links |
| Sources consulted | Each source and how much of it was read |

Every piece is marked as evidence, hypothesis or open question, and carries a label for its certainty: in the text, restored, scholarly interpretation, our inference, assumption or open. Lines between pieces mean supports, contradicts or may relate.

![The route: a day-by-place diagram beside a map](img/route.png)

Keyboard: `Tab` moves between zones, arrows or `WASD` move inside a zone, `Enter` opens a piece, `Esc` closes it, `Home` shows the whole board.

The map, typeface and photographs are stored with the board, so it opens without a network connection. Links to publications need one.

## Question

Can a named delivery destination be separated from an inferred installation point?

## Answer

Yes. Papyrus Jarf B, days 26 and 27, records stone sailing to Akhet-Khufu. It does not record where the stone went after arrival.

Transliteration of the two days, published by Tallet (*CRAI* 157-2, 2013, p. 1023):

> J26a [nʿ]t [s]ḥḏ Mrr ḥnʿ sꜣ⸗f m R-ʿw [rsj] 26b [ꜣ]ṯp m j[nr r] ꜣḫt-Ḫwfw sḏrt Š?-Ḫwfw
>
> J27a [nʿt ? m ?] Š-[Ḫwfw] sqdwt r ꜣḫt-Ḫwfw ꜣṯp 27b m jnr sḏrt m ꜣḫt-Ḫwfw

The line above is Egyptological transliteration, the standard way of writing hieratic in Latin letters with added signs. Square brackets mark restored text and question marks an uncertain reading.

Translation (Tallet 2017, Annex I, p. 150, English by Colin Clement):

> [Day 26]: Inspector Merer casts off with his phyle from Tura [South], loaded with stone, for Akhet-Khufu; spends the night at She-Khufu. Day 27: sets sail from She-Khufu, sails towards Akhet-Khufu, loaded with stone, spends the night at Akhet-Khufu.

| Recorded | Not recorded |
|---|---|
| Stone (*jnr*) loaded at Tura South | Number, size or weight of blocks |
| Akhet-Khufu as destination | Type of stone (limestone is inferred from the quarry) |
| Boats still loaded while sailing there | Mooring place within the funerary complex |
| Night of day 27 spent there | Unloading, and who did it |
| | Place where the stone was set |

Tallet considers the pyramid casing the most probable but not exclusive use of this limestone (p. 151). That is an interpretation, not part of the entry. He notes that unloading is mentioned only exceptionally and cites Fragment B 22 (p. 152), which was not read for this work. On the same page he cites Mark Lehner’s identification of the present site of Khafre’s valley temple and the Sphinx as the most logical unloading spot. That is a proposal: the connected entries do not record the place.

## Other observations

- **Unrecorded returns.** Papyrus A, days 4 and 5, and papyrus B, days 3 and 5, have the team leaving or loading at Tura again with no return recorded between. Tallet explains the quick turnarounds in papyrus A; we do not know whether the book discusses the case in papyrus B. No novelty is claimed.
- **A point to check in `research/sources.json`.** It says that logbooks Jarf A and B document deliveries. The translated connected sections of A mention no stone or cargo. The additional fragments of A were not read.
- **Team names.** A first comparison of names at Wadi al-Jarf with those in the relieving chambers found none in common. The chamber names come from an encyclopedia summary.

## Files

- `board/`: the board. `node check.js` verifies that every non-open piece has a source and that every link and entry resolves.
- `research/ledger.py` and `ledger.csv`: movement ledger built from the English translation, with checks.
- `research/transport.py`: transport estimate over assumed ranges.
- `img/`: screenshots of the board.

Run the scripts with `python3` inside `research/`; `ledger.py` rewrites `ledger.csv`.

## Limits

- Of Tallet's 2017 edition only the annex and abstracts were read, not the commentary, plates or additional fragments.
- The hieratic was not checked. Transliteration and translation are those of the published authors.
- The transport estimate rests on assumed ranges. The logbook gives no load per journey.
- No new reading or discovery is claimed.

## Sources

- P. Tallet, *Les papyrus de la mer Rouge I*, IFAO, 2017, [annex and abstracts](https://www.orient-mediterranee.com/wp-content/uploads/2022/04/1705_tallet.pdf).
- P. Tallet, [*CRAI* 157-2, 2013](https://www.persee.fr/doc/crai_0065-0536_2013_num_157_2_95268); [*BSFE* 188, 2014](https://www.persee.fr/doc/bsfe_0037-9379_2014_num_188_1_1208); [*BSFE* 198, 2017](https://www.persee.fr/doc/bsfe_0037-9379_2017_num_198_1_1260).

The board lists the remaining sources and how much of each was consulted.

## Rights

Code is offered under Apache 2.0 and the original prose under CC BY 4.0, following `LICENSING.md`. Exceptions, with no grant from this contribution:

- the quoted translation and transliteration belong to their authors and publisher;
- `ledger.csv` and the day summaries are derived from Tallet's edition;
- typeface: Manrope, SIL Open Font License 1.1 (`board/fonts/OFL.license`);
- map data: Terrain Tiles (SRTM, USGS) and OpenStreetMap contributors (ODbL);
- photographs keep their own licences (`board/photos/CREDITS.md`) and appear in the screenshots: the bust of Ankhhaf (Implacable18, CC0), the first boat of Khufu (Alena Belova, CC BY-SA 4.0) and the head of Djedefre (Shonagon, CC0).

No PDF, page image or papyrus photograph is included.

## AI assistance

Claude (Anthropic) located and read the sources, including translating the French and Japanese ones, and wrote the text and code under the contributor's direction.

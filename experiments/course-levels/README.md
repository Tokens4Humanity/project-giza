# Petrie's course levels, read a second time

**Status: provisional, needs human review.**
Claim label: Documentary reading, with volumes calculated for an ideal solid.
No historical claim is made.

[The twin notes](../../docs/15-twin.md) call the 203 levels in the 3D model a first reading of a historical plate.
They asked for a second transcription, a comparison with the southwest corner and notes on ambiguous readings.
This folder supplies all three and feeds [the page that draws every course](../../web/courses.html).

## Results

1. **Thick courses keep coming back.** At the northeast corner, course 34 is 0.67 m thick and course 35 is 1.26 m. Only course 1 is thicker there, at 1.49 m. At the southwest corner course 2 is thicker too.
2. **Seven courses are at least 25 cm thicker than the one below:** 22, 35, 67, 90, 98, 118 and 144. The same cut-off at the southwest corner gives 22, 35, 90, 98 and 118.
3. **The two corners agree on most courses.** Thickness is within 5 cm in 188 of the 201 courses levelled at both. The median difference is 1.3 cm and the largest is 12 cm, at course 7.
4. **Half of the ideal volume lies below the top of course 35,** 30.2 m up. About nine tenths lie below the top of course 101.
5. **Thirteen levels differ from the 3D model,** by up to 5 cm. No share of the volume moves by more than 0.04 points.

Petrie saw the first result himself.
[Section 146 of his book](https://archive.org/details/cu31924012038927/page/n222/mode/1up) describes "remarkably thick courses, which start out afresh as the beginning of a new diminishing series".
He thought they might mark simple fractions of the base area.
That idea is not tested here.

## Sources

W. M. Flinders Petrie, *The Pyramids and Temples of Gizeh*, 1883, Plate VIII.
Levels are in inches above the pavement, at the northeast and southwest corners.

| Courses | Scan |
|---|---|
| 1 to 80 | [Cornell copy](https://archive.org/details/cu31924012038927/page/n306/mode/1up), sharp, but the foldout is cut near course 81 |
| 81 to 203 | [Birdsall's copy](https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html), 2922 × 690 pixels, the one this project already cites |

The scans are not stored here.
[plate8.csv](plate8.csv) holds the numbers, the earlier value where it differs, and a note on each hard reading.
Petrie gives no southwest level for courses 202 and 203, so those cells are empty.

## Thirteen differences from the 3D model

Northeast levels in inches.
[twin/model.js](../../twin/model.js) is unchanged.
Its levels also feed the browser bundles, the block counts in [experiments/gc](../gc/README.md) and the event order, so a correction needs its own review.

| Course | 3D model | Second reading | Difference | Reading |
|---:|---:|---:|---:|---|
| 36 | 1229.5 | 1228.5 | -2.5 cm | Clear |
| 50 | 1697.0 | 1697.6 | +1.5 cm | Clear |
| 73 | 2317.8 | 2317.6 | -0.5 cm | Clear |
| 74 | 2348.6 | 2348.0 | -1.5 cm | Last digit is a blob, 0 or 8 |
| 89 | 2710.5 | 2710.8 | +0.8 cm | Last digit could pass for 5, settled by the text of the book |
| 105 | 3201.5 | 3201.1 | -1.0 cm | Last digit could be 1 or 5 |
| 125 | 3721.6 | 3722.6 | +2.5 cm | Clear |
| 135 | 3955.3 | 3953.3 | -5.1 cm | Fourth digit could be 3 or 5 |
| 137 | 3997.3 | 3999.3 | +5.1 cm | Smeared by a fold, fourth digit could be 7 or 9 |
| 157 | 4462.1 | 4463.1 | +2.5 cm | Smeared by a fold, fourth digit could be 2 or 3 |
| 159 | 4505.0 | 4505.3 | +0.8 cm | Clear |
| 160 | 4528.8 | 4526.8 | -5.1 cm | Clear |
| 175 | 4845.7 | 4845.4 | -0.8 cm | Clear |

The change at 160 has one visible effect.
The model makes course 161 the thinnest of all, at 47 cm.
On the plate it is 53 cm, and the thinnest are 171, 174 and 187, at 50 cm.

## How the reading was checked

**Against the text of the book.**
Petrie repeats some levels in print, away from the plate.

- Section 146 puts the 50th course at 1697.6 inches. That is the second reading, not the model's 1697.0. It also puts the 25th at 885.0, as both readings do.
- The same page lists 14 mean levels of the two corners. The second reading gives all of them within 0.05 inches, which is the rounding. The means at courses 73 and 89 are 2317.8 and 2711.2. The model's levels would make them 2317.9 and 2711.1.
- [Section 25](https://www.ronaldbirdsall.com/gizeh/petrie/c6.html) gives 5407.9 and 5409.2 for course 201. Section 32 gives 38.1 and 39.1 for the thickness of course 19. Both match.

**Against another reading of the plate.**
[A table published in 2006](https://www.cheops-pyramide.ch/khufu-pyramid/stonecourses-pyramid.html) gives the northeast thickness of every course in centimetres.
This reading agrees with it in 202 of 203 courses.
The exception is course 166, printed there as 65.5 cm. The plate gives 53.8 cm.

**Against the drawing on the plate.**
Petrie also drew each course as a bar.
Four lines across it mark the thickness at the four corners, without naming the corner.
A correct reading should have a line at its height.
We measured the lines in pixels, to about 0.1 inches.
Inches:

| Courses | Nearest line | Second reading | 3D model |
|---|---|---|---|
| 36, 37 | 41.2, 38.1 | 41.1, 38.2 | 42.1, 37.2 |
| 50, 51 | 28.0, 26.5 | 28.0, 26.6 | 27.4, 27.2 |
| 74, 75 | 30.4, 28.9 | 30.4, 29.0 | 30.8, 28.4 |
| 89, 90 | 22.9, 38.5 | 22.7, 38.5 | 22.4, 38.8 |
| 105, 106 | 26.3, 24.9 | 26.4, 25.0 | 26.8, 24.6 |
| 125, 126 | 24.8, 23.0 | 24.8, 23.0 | 23.8, 24.0 |
| 135, 136 | 21.1, 23.7 | 21.2, 23.7 | 23.2, 21.7 |
| 137, 138 | 22.3, 25.7 | 22.3, 25.7 | 20.3, 27.7 |
| 157, 158 | 21.1, 21.5 | 21.2, 21.6 | 20.2, 22.6 |
| 160, 161 | 21.5, 20.7 | 21.5, 20.7 | 23.8, 18.7 |

All ten pairs support the second reading.
The support is weakest at 105, where the model's values lie 0.2 inches from the lines of other corners.
The line for 159 also fits, at 20.6 inches against 20.6 here and 20.3 in the model.
The lines cannot settle 73 or 175, where the change is too small.
At the southwest corner they settled the levels of courses 101, 157 and 162.
The lines are supporting evidence only. In a few courses, such as 95, 110 and 124 at the southwest corner, they disagree with digits that are clear. We kept the digits.

Course 70 is a misprint on the plate, 100 inches too high in both columns.
The CSV holds the corrected level, as the 3D model does.

## Limits

- Two scans, read by an AI model. Six levels are marked doubtful: 74, 105, 121, 135, 137 and 157. The page says so when a thickness rests on one of them.
- These are the exposed core courses. Almost all of the casing is gone, so its courses may have differed.
- Two corners do not describe a whole course. Petrie measured the thickness at all four, but prints levels for two. The page draws the northeast corner and lists both.
- The cut-off of 25 cm is our choice. A lower one adds more courses. In section 146 Petrie names courses 1, 35, 44, 67, 74, 90, 98, 116, 144, 164 and 180 as thick.
- The volume is that of an ideal solid, 230.3 m wide and 146.6 m tall. It counts chambers, and rock that nobody laid.
- The rock changes the answer a lot. If the 600,000 m³ core [discussed in chapter 11](../../docs/11-bedrock.md) were real, the first 35 courses would hold 35% of the laid stone, not 50%. Half of it would be reached in course 47. That core is a scenario, not a measurement, and the chapter finds it hard to fit below 12.5 m.
- A share of volume is not a share of time or work. The steady rate on the page fills level layers, which is a simplification.
- [The lifting lab](../../web/lift.html) answers how much is left at each height on a smooth pyramid. Both pages use the same formula.

## Run it

From the repository root, with no packages to install:

```sh
python3 experiments/course-levels/courses.py          # rebuild the table in web/courses.html
python3 experiments/course-levels/courses.py --check  # fail if the table is out of date
python3 experiments/course-levels/test_courses.py     # levels, volumes and table
node experiments/course-levels/test_model.cjs         # the page's arithmetic
node experiments/course-levels/test_page.mjs          # the page in headless Chrome
```

The last one needs Node 22.12 or newer and Chrome.
Set `CHROME` to the browser's path if it is not found.
Add a folder name to save a screenshot of every test.

The expected values come from the numbers that Petrie repeats in his text, the table of 2006 and the lines on the plate, or were worked by hand.

## Credits

Measurements: W. M. Flinders Petrie, 1883.
Scans: Cornell University Library through the Internet Archive, and Ronald Birdsall.
Second reading, page and tests: Tadeu Tupinambá with Claude Opus 5.6.
The model read both scans, measured the lines and wrote the code.
No person has checked the readings yet.

# GC · Gabriel’s workshop

In [his book](https://www.amazon.co.uk/dp/B0GF1WMPGM) (ASIN B0GF1WMPGM), **Gabriel Correa Soares** proposes starting with the builders’ tools. Could a small crew reuse a winding drum and a few lever assemblies from the quarry to the last lift? If those tools work on different surfaces, perhaps the choice of machinery explains more of the labor problem than the shape of the road. GC records his proposal and reported prototype work. Igor suggested the drum-and-ramp comparison. Project Giza supplied the dimensions where uncertain, the calculations and these reconstructions. The attribution describes the origin of this proposal in the project. Historical priority remains unexamined.

[Igor Marinelli’s buried capstan](capstan.md) tests the loads on a rotating wooden post set directly in sand. Open **Sled** and choose **Try Igor’s buried capstan** to explore the cutaway.

## Small pyramids first

Gabriel proposes that builders stacked bricks in small stepped piles and applied the same pattern to limestone at Khufu. In his proposed sequence, teams build neighboring piles, fill the lanes to a common level, then repeat on a smaller footprint above. Both the brick storage practice and its connection to Khufu remain hypotheses.

Open `web/gc.html` in a browser with `gc.js` in the same folder. Select **Small pyramids**. Press Play or use the two arrows to inspect each completed stage. Pale stone marks the initial piles and ochre marks the later infill. Both colors represent the same material.

In **Heavy load**, select **Detail** and scrub the pose to inspect an opposing lever pair and its sling. **Save GLB** exports the selected inputs and animated parts.

The six active scenes show prescribed motion even for failed cases. The results panel gives the mechanical test separately. The studies provide no safe working load, proof of use at Giza or authorization for human trials. Separate calculations preserve the project's earlier checks for comparison. Their assumed dimensions and failure cases do not describe Gabriel’s actual rig.

## What changes when the tool changes?

**EXP-GC-01 · Sled and ramp.** Compare a 2,500 kg block on a 150 kg sled moving 3 m with a sliding coefficient of 0.20. Both methods assume people walking at 0.4 m/s with a limit of 200 N each. A direct pull uses the smallest integer crew meeting the force requirement. The drum uses four operators, 3 m handles, a 5 cm effective winding radius and 75% efficiency. We assume ideal coordination, room for the crew and constant speed.

| Road | Resistance | Direct pull | Drum | Direct person-minutes | Drum person-minutes |
|---|---:|---:|---:|---:|---:|
| Level | 5.20 kN | 26 people | 4 at 28.9 N each | 3.25 | 30 |
| 7° | 8.33 kN | 42 people | 4 at 46.3 N each | 5.25 | 30 |

Demand is total weight × (sin θ + μ cos θ). Available pull is crew × effort × handle radius × efficiency / winding radius. At 60× ideal leverage each operator walks 180 m. Increasing winding radius to 20 cm on the 7° road cuts that walk to 45 m and raises effort to 185 N. The direct crew needs room, traction and aligned ropes. The drum needs an anchor, a roughly 6 m circle and a winding system. Neither setup cost is included. Friction is a proxy for the surface, with no geological material assigned. Eight matched jobs in [results.json](results.json) vary slope and friction. This test cannot rank geology against tools across the whole build.

A **100 m sensitivity test** winds ten turns per layer, adding 38 mm to radius per layer. One drum reaches 91.99 m on level ground and 39.58 m at 7° before the next layer exceeds 200 N per operator. Two perfectly synchronized drums reach 100 m in the calculation. The required storage envelope, rope bending, anchor reaction, footing and strength remain unverified. The animation uses fixed-radius wraps. A constant-radius comparison would require separate rope handling. At 7° the modeled spindle transmits 416 N·m, about 8.9 MPa nominal shear for a solid 31 mm core radius. This value needs comparison with measured material properties and joint geometry.

## Can it lift and reset?

**EXP-GC-02 · Paired lift.** Two four-person drums each pull two 5.64 m arms with 0.94 m short ends. Four tips share the 2.5 t load. The nominal ratio is 6 × 60. The line angle varies as the lever rotates. We calculate the change in rope length per metre of vertical motion, apply 80% lever and 75% drum efficiencies and check the work integral against weight × rise.

- One 65 cm stroke requires 15.94 kJ at the block, about 26.57 kJ at the handles. Each drum takes in 3.785 m, just over 12 turns. Each operator walks 227 m in 9.46 minutes. Peak handle effort is 28.2 N. This is a fixed-radius estimate. A ten-turn spool would already enter a second layer.
- A 20 cm circular beam under a quarter of the load sees 5.76 kN·m nominal bending moment and 7.34 MPa nominal stress. Arm weight, joint slip, unequal sharing, shock, rope stretch and out-of-plane stability are unresolved. The animation idealizes guides and slings.
### Separate comparisons from Project Giza

Gabriel reported raising one end of an unweighed concrete block with a reduced rig. He mentions an iron bar substituting for a timber. The dimensions, weights, taper and bearing locations are unknown. The archived two-pole calculation in the data table is an idealized control. A separate, older sled transfer design was explicitly retired by Gabriel.

Gabriel described several adjustable frames at different heights, shortening the uphill legs and reusing a single base drive by switching the rope between arms. The following comparison uses fixed geometry. It cannot evaluate that relay.

The [203 rows](courses.csv) use the twin’s provisional manual transcription of [Petrie, Plate VIII](https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html), northeast corner, inches converted to metres. These are survey levels, separate from laser observations. They cannot establish internal courses, construction platforms or original tread depth. Subtract adjacent levels to get rise. The model estimates setback as rise × 115.15 / 146.6 from the twin’s ideal face. The comparison uses consecutive local rises. Empty footing values mark the end of the record.

| Stroke | Rises covered in one stroke | Total strokes if every course requires a stop |
|---|---:|---:|
| 60 cm | 80 | 330 |
| 65 cm | 104 | 303 |
| 70 cm | 133 | 274 |

At 65 cm, 98 courses require two strokes and the first, about 1.49 m high, requires three. Total strokes count partial moves rounded up independently at each level, assuming an intermediate hold exists. The frame head is 5.10 m above the lower foot. With the lower foot at the tread edge and 5.08 m span across the slope, all 192 evaluable upper foot positions reach or exceed the head. Turning the frame to a 4.30 m span leaves 80 of 194 below the head. Only 28 of those also meet the single-stroke requirement. These results depend on placement, frame geometry and the inferred setbacks. They do not establish secure footing, pad clearance, lateral transfer or a continuous route.

## The compact carrier

**EXP-GC-03 · Four pairs of levers.** Gabriel’s compact transport design shows two timber runners, four posts along each side, eight opposed arms and four attachment stations on a central beam. This is a different rig from his separate hanging-crew concept. That earlier experiment is archived.

The reconstruction places the four stations 2.70 m apart along a 10.45 × 1.49 × 1.43 m beam. Pivot centers are 2.46 m high and 2.06 m from the centerline. The starting angle of 26°, 1.65 m short arms, 3:1 ratio, equal sharing and 75% efficiency are modeling choices. The reference gives no calibrated scale or time series. Each short end connects to a sling with a link of constant length. The four slings lift together, hold and return. The replay makes no horizontal advance. Gravity alone cannot supply the commanded handle movement.

For a 60 t load and 45 cm rise the handles descend 1.22 m. Peak vertical force is **37.39 kN per handle** and peak link tension is **90.01 kN**. Raising the beam adds 264.87 kJ of potential energy. Idealized inputs at the specified efficiency total 353.16 kJ. These are demands. An actuator, anchor reactions, resistance of the wood and rope, holding and recovery still require independent evaluation. Mass is independent of the drawing dimensions when using the slider.

For each angle, the horizontal shift of the short tip changes the vertical projection of the link. Subtract that projection from tip height to locate the load. The derivative of load rise with respect to downward handle travel gives the force ratio by virtual work. The calculation samples 201 angles. Regression tests integrate this relation independently over nine stroke and ratio combinations. See [carrier.js](../../twin/gc/carrier.js).

## Joining the stacks at Khufu’s scale

**EXP-GC-04 · Construction order and quarry.** The original 49.2 m demonstration used one repeated 1.172 × 1.172 × 0.735 m block. The current model uses the [digital twin](../../twin/model.js) with a 230.30 m square base and 146.60 m reconstructed height. The course data come from the project’s provisional transcription of Petrie’s northeast survey. The first 203 courses reach 138.47572 m. Fourteen equal estimated rises bridge the remaining 8.12428 m. These are modeling choices for the missing summit.

[Klemm and Klemm, p. 84 and figure 86](https://gizamedia.rc.fas.harvard.edu/documents/klemm-klemm_stones_gizeh.pdf#page=22) describe horizontal masonry with differing widths. [Lehner’s discussion of core masonry](https://gizamedia.rc.fas.harvard.edu/documents/lehner_treasures_032-045.pdf#page=12) describes substantial irregularity. The recorded heights constrain the layers. Width and depth throughout the volume are unknown. The model alternates a target 1.30 × 1.10 m plan between courses, fitting an integral number of stones across each patch. The displayed nominal dimensions include the joint. Rendered blocks leave a narrow visual seam in plan. No joint thickness measurement is implied.

Gabriel showed rows of piles, followed by infill and another row of piles above. Choosing 12 per side yields these default dimensions.

| Feature | Value |
|---|---:|
| First array | 144 piles |
| First pile footprint | 17.058 × 17.058 m |
| First pile height | 10.8585 m across courses 1–10 |
| Initial clear lane | 2.328 m |
| Nominal first-course stone within a pile | 1.312 × 1.066 × 1.488 m |
| Second array | 121 piles across courses 11–25 |
| Final array | One pile across courses 193–217 |

Each pile uses the twin’s base-to-height ratio. Starting at a recorded joint, choose the highest next joint that leaves at least one metre between first-course footprints. The one-metre minimum is an adjustable design assumption in [terraces.js](../../twin/gc/terraces.js). The outside corners of each course at its bed follow the ideal slope. The last course of each stack retains a finite top block. The next array uses one fewer pile per side. Infill completes each course from the bottom upward. Orange distinguishes the later stones.

The [course table](masonry.csv) gives every bed elevation, rise, envelope and pile width, nominal plan dimensions within the pile, and the number of initial and later placements. The default model contains 650 small pyramids, 807,283 pile blocks and 1,503,988 infill blocks. The combined 2,311,271 is a count in an idealized solid envelope. It includes the volume of bedrock, passages and chambers. It cannot establish the archaeological block count or demonstrate that the pyramid was built in stages like these.

Automated tests check the ratios, recorded levels, complete coverage of the nominal footprints, nesting of each new course and the endpoint at the summit. The viewer omits rendering fully enclosed panels once their surface is covered. The GLB and Blender files keep all panels and share identical geometry between repeated parts. Access to the narrowing channels, local bearing at seams, actual bonding and tool clearance remain untested. The next comparison should determine whether workers could reach each infill position and measure extra handling against continuous courses.

For the separate quarry study Gabriel suggested thermal cracking and wooden wedges. The animation presupposes separation. A 1.4 × 0.8 × 1 m block at 2,400 kg/m³ weighs 2,688 kg and has 4.12 m² across its four buried faces. No fracture or thermal prediction is made.

## What could a crew communicate and measure?

[Old Egyptian](https://www.ucl.ac.uk/museums-static/digitalegypt/literature/language/development.html) and the [journal of Merer](https://www.orient-mediterranee.com/les-papyrus-de-la-mer-rouge-i-le-journal-de-merer-p-jarf-a-et-b/) give historical context. The latter records an organized crew transporting limestone during Khufu’s reign. It supports organized logistics. It supplies no operating commands for these devices.

Try three modern cues, *pull*, *hold* and *release*, and require acknowledgement at each end. In the timing sensitivity, two waits of ten seconds per stroke and two minutes per reset increase a hypothetical 73.3 m serial lift from 17.82 to 22.18 hours. This assumes 113 full strokes, 112 resets and eight operators, with no travel, rig moves or parallel work. The waits are assumptions. No ancient wording or measured response time is implied.

[Old Kingdom area records](https://www.ucl.ac.uk/museums-static/digitalegypt/weights/area.html) document measurement in cubits. As a practical reconstruction, repeat a short cord six times to set the long arm, mark the drum and count turns. A rise of one for eight horizontal lengths approximates 7.1°. [Surviving Egyptian slope problems](https://www.ucl.ac.uk/museums-static/digitalegypt/pyramids/angle.html) are later. Their methods cannot simply be assigned to Khufu’s crew. The calculus and SI units in our checks are modern analysis.

## Reproduce the calculations

The [screen](screen.csv) contains 1,146 deterministic combinations. Counts describe the chosen grid, with no probability interpretation. The separate [results](results.json) include baseline inputs, matched controls, the 100 m sensitivity, serial timing and course comparisons. There is no random seed.

| Experiment | Cases | Within stated condition | Condition |
|---|---:|---:|---|
| Level sled | 288 | 205 | Available line pull covers demand |
| Ramp | 480 | 228 | Same at 75% drive efficiency |
| Paired lift | 72 | 57 | Each drum covers peak line pull |
| Two-pole control | 54 | 6 | Pole moment reaches tipping threshold |
| Fixed-frame control | 72 | 29 | Head above uphill feet and one stroke covers rise |
| Compact carrier | 180 | — | Demand only, from 15.25 to 140.22 kN peak per handle |

Input units are kg for mass, tonnes for tonnes, kg/m³ for density, cm for radius, diameter, length, depth, stroke, rise and run, degrees for grade and turn, percent for efficiency. Crew is per drum. Ratios and friction are dimensionless. Positive force margins indicate surplus. The signed shortfall in the screen is rise minus stroke, clipped to zero in the course table. Blanks indicate inapplicable or unknown quantities.

From the repository root, use Node 22 to generate a standalone HTML viewer and six animated GLBs. The last command requires Blender and creates editable scenes from the GLBs.

```sh
cd twin
npm ci
npm run test:gc
npm run gc
cd ..
blender -b --factory-startup --python-exit-code 1 --python twin/gc/blender.py
```

Rebuilds go to `.local/work/gc/`. Edit [mechanics.js](../../twin/gc/mechanics.js) for assumptions and [models.js](../../twin/gc/models.js) for geometry. Run `node twin/gc/sweep.js` from the root to regenerate the tables after changes. Tests compare against the tables, verify 1,000 virtual-work samples, check moving geometry and exercise failure cases. Blender plays frames 0 through 240 at 30 fps for the tools and 0 through 1,380 for the default construction sequence. Changing metadata alone does not recalculate motion.

**Next test.** On an instrumented, guarded scale model using inert weights, measure actual line take-up, handle force, anchor movement and creep during a hold. Require a second lift after reset without losing the first rise. Compare the same job with a direct pull and record setup and recovery time. Reject that configuration if the fixture slips, the measured effort exceeds the assumed limit or the hold fails. Separately search for repeated socket or bearing wear consistent with the proposed stations, with controls for unrelated marks. No such trace is claimed here.

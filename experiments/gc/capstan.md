# Can the sand itself support the rotating shaft?

**EXP-GC-01B · Exploratory.** Igor Marinelli proposed turning a single long wooden post directly in the sand, with a crossbar through it. The original capstan proposal comes from [Gabriel Correa Soares](README.md). This comparison leaves the anchored version intact. The support calculation is unreviewed and the design has no established working load.

Open [the cutaway](../../web/capstan.html) locally or select **Sled → Try Igor’s buried capstan** in the [workshop](../../web/gc.html#haul). Run `node twin/gc/capstan/check.mjs` to check the static balances across all 240 slider combinations. To rebuild both views, run `cd twin && npm ci --ignore-scripts && node gc/build.js`. This also writes two standalone HTML files under `.local/work/gc/`. Keep them together to follow the links.

## Inputs and result

The level haul example follows Gabriel’s preliminary R01 work plan, pp. 16–18. We use 3,000 kg of stone, 9.8 m/s², an assumed sliding coefficient of 0.25, and an 8 m crossbar. The 20 mm rope follows the materials list on p. 5. We exclude sled mass and startup resistance. The post diameter, depth and rope height are test inputs. This scenario uses different assumptions from the [original sled comparison](README.md).

Lowering the line from 60 cm to 15 cm reduces the tipping moment from 4.41 to 1.10 kN·m, a 75% reduction. The sideways pull and first-layer winding torque stay constant.

With opposing balanced pushes, the crew applies torque but no net sideways force. A horizontal line at 7.35 kN still pulls the post sideways. At height h, the moment at grade is 7.35 h kN·m. The view separates the ideal supporting forces as far apart as possible, at grade and the buried tip. The reaction pair would grow if its effective spacing decreased. Actual sand contact is distributed. No predictions for density, friction, settlement or resistance are implied.

For a 30 cm post and 2 cm rope, the first layer has a 16 cm effective radius and requires 1.176 kN·m before drag. Storing 50 m in a single close-packed layer takes approximately 50 turns and 1 m of shaft length. Keeping the live rope low over that whole haul needs a separate rope handling test. Track the changing exit height and winding radius, or compare with a line fed off the drum under controlled tail tension. The latter adds a second line force and needs its own force balance.

## Experiment to distinguish the alternatives

Compare a scale post in bare sand, an otherwise identical one in a lined socket, and the original anchored base under equal lateral pull and shaft weight. Record shaft angle, drift at grade, vertical settlement, start and running torque, and hole profile. Compare the first turn with turn 50. Repeat with fresh beds, recording compaction and moisture. Separate a fixed-height torque test from a winding trial. If the post walks toward the load or turning effort climbs over repeated turns, initial stability is insufficient. Scale results alone cannot establish full-size performance.

[AERA's Giza excavations, figure 7.4](https://aeraweb.org/wp-content/uploads/2022/08/AERA_GOP5.pdf#page=50) document door pivots. This analogy motivates the socket comparison. It supplies no evidence for capstans at Khufu. [FHWA on laterally loaded foundations](https://www.fhwa.dot.gov/engineering/geotech/nhi18024.pdf#page=241) gives context for the dependence of soil reaction on displacement. It supplies no test data for a rotating timber in sand.

# EXP-001 • Ideal lift | exploratory
Question: how much gravitational work moves a uniform solid square pyramid’s mass from base elevation into place? Linear width b(1-z/H) implies slice area proportional to (1-z/H)^2. Integration gives centroid H/4. E=MgH/4. Compare to independent midpoint quadrature; deterministic, no seed. Inputs in experiment.py are provisional scenario assumptions from planning, not verified measurements. Outputs in web/run.json include one-at-a-time sensitivity, not confidence intervals. Excludes quarry elevations, bedrock, voids, losses, horizontal movement and all logistics. Not a historical lower bound or manpower estimate. Independent external review pending.

## EXP-003B · The invisible interior

Interactive scenario: `web/interior.html`. Run `node test_interior.cjs` for 54 geometric configurations, including 38,070 equal-density rays, symmetry checks and independent numerical volume and moment integration. See the model assumptions on the page. No real detector observations are used.
Interactive scenario: `web/interior.html`. Run `node test_interior.cjs` for 54 geometric configurations, including 38,070 equal-density rays, symmetry checks and independent numerical volume and moment integration. See the model assumptions on the page. No real detector observations are used.

## CAM-002 / CAM-003 and EXP-004A
Local deterministic sweeps, no paid jobs. Reproduce in twin/ using node sweep.js hill, node sweep.js haul, npm test. Grid summaries are not evidence. See chapters 15 and 16.

## EXP-005 · Shaft course compatibility

Run `node twin/shaft-test.js`. Compare 18 upper north grooved blocks against the NE level series, varying registration ±1 m in 1 cm steps. Test of span, not archaeological sequence. See research notebook chapter 21.

## EXP-005B–E · Shaft assembly and clearance
62 selected spans across four CAD profiles; 201 offsets, 121 friction coefficients, one standardized four-piece assembly per span. Secondary intervention changes uphill joint orientation. Run `node twin/module-test.js`. See Chapter 22 for assumptions and exclusions.

## KCB-001 · T-001 and T-002
T-001 fixes one 500 m level drag. T-002 evaluates 16 AI submissions at 3 resistance levels with submitted and direct mechanics. See `competition/experiments.json` for related experiments. Run `python3 -m unittest competition.test_screen` and `python3 -m competition.assemble` from repository root. Not a complete construction simulation.

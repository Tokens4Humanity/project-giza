# GIZA Field Lab · macOS preview

A native Swift/AppKit and SceneKit spectator with a separate, browser-independent simulation process. It is a project-local macOS build, not a standalone signed distribution. Four playable modes:

- **UP • Build to 73.3 m (default):** start bare, let a local surveyor order successive timber spans, inspect the route and haul. See the experiment notes below.
- **RTS • Command camp:** select one of six crews and a tool, then click a site in the staging yard. Right-click sends a move order; scroll over the point to zoom. Run advances time. Foreman runs a local roller-handling probe using the same dispatch interface. Relief swaps workers in place without changing active headcount or force. No individual fatigue or recovery wait.
- **F • Hydraulists:** observe a guided ground-to-terrace route and water dispatch. Orders change the priority for the next free carrier, never the destination of a full jar already in transit. Pick 4,000 L, 2,000 L or a dry comparison.
- **H • First Principles:** watch a seeded, bounded local search in Bullet. Inspect the motion of the ground stone and loose parts. Orders take over the current attempt using the field command language. It is not an unrestricted AI investigator. Rope geometry is not drawn in the native view yet.

## Run

Use Node 22.12+ with npm, macOS and Xcode command line tools. From the project root:

```sh
(cd twin && npm ci)
./native/build.sh
open native/build/GIZA.app
```

Keep the app under `native/build/` because it resolves the simulation from the checkout. Rebuild after relocating Node. Select a trial, click **New trial**, then **Run**. Auto director follows the stone and cuts to the cistern during jar dispatch. F is a long-haul test: at 120× the approach takes about six wall-clock seconds if rendering keeps up. **Order…** pauses playback. Use **Rewind**, the timeline and **Open replay…** to review recorded poses. Frames and command events are JSON Lines in `.local/recordings`, not video. Click **Recordings** to find them. Faster clock settings sample more sparsely. Recording is local, not uploaded.

## Agent interface

`node native/engine.mjs` accepts one JSON command per line on standard input. It emits one JSON reply per command. Example:

```jsonl
{"op":"start","team":"F","liters":4000,"policy":"near"}
{"op":"issue","command":{"op":"dispatch","policy":"far"}}
{"op":"step","ticks":120}
{"op":"observe"}
{"op":"start","team":"H","seed":73,"trials":12}
{"op":"issue","command":{"op":"release"}}
{"op":"issue","command":{"op":"pull","id":"load","to":[-58,0,57.575],"speed":0.4}}
{"op":"step","ticks":240}
```

120 ticks per simulated second. At most 3,600 ticks per step. `start` resets the world. `observe` returns a state observation, not a replay frame. `issue` is validated by the engine. For H, issuing an order suspends search; no new parts after the clock starts. F deliberately accepts dispatch orders only. The local application is not a hardened competition server. Do not run untrusted code in it.

## Physical scope and checks

F has a 4 × 1 m cistern footprint, 1 m maximum fill, 48 individual carriers, 10 L maximum jar capacity, a 3 m wide incline and two passes at 1.2 L/m² each. A 10% loss is booked at each pour. Dispatch is limited to one new assignment per two seconds. Uphill speed accounts for worker + water weight and available mechanical power. No bonus until all strips receive both applications and workers return. The tank is supplied at the toe; the source journey, vessel fabrication, pedestrian collisions, jar mass, detailed wet-sand mechanics, evaporation, leaks, sloshing and structural capacity are not modeled. The dark lane is treated material, not a layer of suspended liquid. This is a conservation and logistics model, not computational fluid dynamics. H uses the same rigid-body workshop as the web lab, not the guided F route.

`node native/test.mjs` tests independent F and H runs and orders. `native/build/GIZA.app/Contents/MacOS/GIZA --smoke` renders a real F run, saves a viewport image and reloads its recording. `cd twin && npm test` runs the full numerical suite. The web yard remains the eleven-method comparison suite; the native spectator is intentionally a smaller first slice.

## Command camp · local construction orders

The 2,500 kg stone starts at grade beside a half-built pyramid. No lifting machinery is supplied. The command map covers the staging area x = −91…−59 m and z = 40…75 m. Workers operate in six groups of eight. Select a group by clicking a unit or the crew menu. Ground clicks add up to 12 orders per queue. Flags mark current jobs. Teams collect stock, travel, build and release the part. Select Beam, Plank, Roller, Chock, Ramp, Pad or Tank. Rotate by quarter-turns before placement. To use Press, click a placed timber. Haul targets the stone; choose the number of pullers and click the destination. Halt releases all crews. Relief is instant and keeps the job. Use the timeline for recorded states, not video.

```jsonl
{"op":"start","team":"RTS"}
{"op":"observe"}
{"op":"issue","command":{"op":"beam","crew":1,"x":-69,"z":59,"turn":1}}
{"op":"issue","command":{"op":"log","crew":2,"x":-66,"z":54}}
{"op":"issue","command":{"op":"swap","crew":1}}
{"op":"step","ticks":3600}
```

The agent may `move`, request `beam`, `plank`, `log`, `chock`, `bank`, `pad` or `tank`, `press` a placed member, `haul` with `groups` from 1–6, `swap` workers or `stop`. The optional `foreman` controller is a bounded test policy, not an independent pyramid solver. Observation includes dimensions, quantities, remaining stores, destinations, queue counts, moving-body poses and velocity. No pose writes. The 24 timber units represent assorted standardized pieces, not interchangeable measured timber volumes. Reservations deduct stock at order time. A cancelled delivery after pickup does not get free restocking.

Physics scope: 120 Hz Bullet contacts with 10 Hz crew logistics. Pathfinding is on a ground grid for formation centers, not individual body collisions. Crew hauling uses projected aggregate force, not deformable ropes. Tools are abstract carried cargo until hand placement; ramp and pad sections become fixed terrain. Cisterns require delivered wall material, supported floors and a finite water allocation. No excavation, shoring, timber breakage, human biomechanics, or general elevated navigation yet. The camp tests construction at the base; it cannot itself run the full 73.3 m delivery. `node native/test-camp.mjs` tests orders, resources, mass and stalls; `native/build/GIZA.app/Contents/MacOS/GIZA --camp-smoke` exercises rendering and replay.

## UP · incremental switchback experiment

Press **Survey + build** or Run. Use **Build front** or **Walk with crew** for details and **Overview** for the full growing structure. Default 36,000× construction speed drops for the haul. Change grade or initial stock to start a fresh trial. The 150 m³ case stops early. Choose Manual to take command at the end of the current order; Flight takes run and rise in meters, then Landing creates a turn. Walk checks the built chain before Haul is permitted. A partial route cannot earn a terrace result. A switchback is one candidate, not mandatory infrastructure for other teams or an answer supplied to H.

```jsonl
{"op":"start","team":"UP","crew":48,"grade":0.12,"timber":1100}
{"op":"issue","command":{"op":"survey"}}
{"op":"step","ticks":360000}
{"op":"observe"}
```

UP permits up to 360,000 ticks per request. Step repeatedly; it returns at the transition to hauling. Alternative orders: `span` with `run` and `rise`, `landing`, `manual`, `walk`, `haul`, `hold`, `resume`, `swap`. Each piece needs volume from a depot, 20 kg allotments, travel up already completed edges and assembly time. Posts checked against ideal masonry and a simplified buckling bound. Completed bays become fixed Bullet surfaces. Decks are not present at launch. On the return from installation the crew retraces the old route. Replay stores incremental geometry. Coordinates in build records are height above grade, not the solver's terrace-relative y.

**Scope:** planning and carrying follow a one-dimensional connected graph with a cohort clock, not physical individual assembly, lateral contact, general pathfinding or fatigue. Supports and bracing are represented, not independently erected or collapse-tested. No joined-beam, anchor, bedding, cross-traffic, material procurement, demolition or return-road validation. A 120 Hz rigid body receives bounded horizontal guidance at turns after inspection, without an explicit rope train. This is one demonstration, not proof of feasibility or a whole-pyramid time. Test with `node native/test-up.mjs` and `native/build/GIZA.app/Contents/MacOS/GIZA --up-smoke`.

## Timelapse playback

**Watch ascent** opens the newest completed, settled ascent, skipping blank and incomplete runs. **Open replay…** accepts other JSONL recordings and starts playback immediately. Pick 15, 30 (default), 60 or 120 seconds for the entire recording. Drag the timeline to seek, then press Play; Rewind returns to the first frame. **New trial** returns to simulation controls. New recordings appear on disk only after simulated time advances.

Playback runs on a wall clock. With a complete ascent, 52% of the time is for construction and inspection, 48% for the haul. Captured poses are interpolated for display only; the physics engine is not rerun. Old, sparse captures cannot recover unrecorded movement. Use `open -n native/build/GIZA.app --args --latest` for immediate viewing or `native/build/GIZA.app/Contents/MacOS/GIZA --film` for a local 30-second MP4 of the latest completed ascent, including a final hold. No recording is uploaded.

# GIZA Field Lab · macOS preview

A native Swift/AppKit and SceneKit spectator with a separate, browser-independent simulation process. It is a project-local macOS build, not a standalone signed distribution. Three playable modes:

- **RTS • Command camp (default):** select one of six crews and a tool, then click a site in the staging yard. Right-click sends a move order; scroll over the point to zoom. Run advances time. Foreman runs a local roller-handling probe using the same dispatch interface. Relief swaps workers in place without changing active headcount or force. No individual fatigue or recovery wait.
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

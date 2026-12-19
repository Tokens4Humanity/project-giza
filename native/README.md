# GIZA Field Lab · macOS preview

A native Swift/AppKit and SceneKit spectator with a separate, browser-independent simulation process. It is a project-local macOS build, not a standalone signed distribution. Two playable modes:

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

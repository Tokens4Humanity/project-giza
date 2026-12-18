# 05 · The cost of a haul · EXP-002

**Model, documented from the local transport prototype.** The calculation starts with a loaded sledge. It does not yet model extraction, loading or a measured Giza road. D is horizontal distance, s is rise/run (5% means 0.05), μ is effective sliding resistance, and the rope pulls parallel to the surface at constant speed.

- Path length = D√(1+s²).
- Required pull = mg(μ+s)/√(1+s²).
- Work = mgD(μ+s), split between friction μmgD and elevation mgsD.

**Illustration.** At 2,500 kg including sledge, D = 500 m, μ = 0.20 and s = 0.05, the load rises 25 m. Steady pull is 6.124 kN. Friction consumes 2.4525 MJ and lift 0.6131 MJ. At an assumed 200 N per person the force equivalent is 31 pullers. Starting resistance, fatigue, road construction and returns are excluded. This is not an observed crew.

## Two different comparisons

On this route friction accounts for 80% of work. Separately, sliding the same mass **183.25 m** on level ground at μ = 0.20 costs as much as the ideal 36.65 m lift in Chapter 4. Mass cancels only under the same effective coefficient.

For a fixed rise, making a ramp gentler lowers required pull but lengthens the route and increases frictional work. This motivates testing road preparation against larger teams. The numerical sweep of 270 local cases checked equations, not ancient conditions. [Evidence needed](08-tests.md): surface behavior, sustained traction and actual routes.

---

[Notebook](README.md) · [Previous: The first lift calculation · EXP-001](04-lift.md) · [Next: From quarry to course](06-materials.md)

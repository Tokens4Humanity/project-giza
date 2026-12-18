# 05 · The cost of a haul · EXP-002

**Model, documented from the local transport prototype.** The calculation starts with a loaded sledge. It does not yet model extraction, loading or a measured Giza road. D is horizontal distance, s is rise/run (5% means 0.05), μ is effective sliding resistance, and the rope pulls parallel to the surface at constant speed.

- Path length = D√(1+s²).
- Required pull = mg(μ+s)/√(1+s²).
- Work = mgD(μ+s), split between friction μmgD and elevation mgsD.

**Illustration.** At 2,500 kg including sledge, D = 500 m, μ = 0.20 and s = 0.05, the load rises 25 m. Steady pull is 6.124 kN. Friction consumes 2.4525 MJ and lift 0.6131 MJ. At an assumed 200 N per person the force equivalent is 31 pullers. Starting resistance, fatigue, road construction and returns are excluded. This is not an observed crew.

## Two different comparisons

On this route friction accounts for 80% of work. Separately, sliding the same mass **183.25 m** on level ground at μ = 0.20 costs as much as the ideal 36.65 m lift in Chapter 4. Mass cancels only under the same effective coefficient.

For a fixed rise, making a ramp gentler lowers required pull but lengthens the route and increases frictional work. This motivates testing road preparation against larger teams. The numerical sweep of 270 local cases checked equations, not ancient conditions. [Evidence needed](08-tests.md): surface behavior, sustained traction and actual routes.

## The ramp designer’s dilemma

Suppose the destination is fixed at 30 m above the starting point. Compare a long shallow road with a short steep one. For a grade s, the horizontal run is 30/s. The vertical component of work is identical on every row; only the horizontal distance changes the friction bill. The crew column uses 200 N per puller, perfect coordination, a 2,500 kg load and μ = 0.20.

| Grade | Horizontal run | Pullers | Total work |
|---:|---:|---:|---:|
| 2% | 1,500 m | 27 | 8.09 MJ |
| 5% | 600 m | 31 | 3.68 MJ |
| 10% | 300 m | 37 | 2.21 MJ |
| 15% | 200 m | 43 | 1.72 MJ |
| 20% | 150 m | 49 | 1.47 MJ |

```text
30 m rise       gentle: many steps, smaller steady force
      /|        steep:  fewer steps, larger steady force
     / |        both:   same change in gravitational energy
    /  |
   /___|        Horizontal run = rise / grade
```

The steep road wins a competition scored only on ideal mechanical work. It might lose if too few pullers fit, traction fails, or a loaded stop cannot be secured. The shallow road might require more material than can be supplied. Neither answer follows from the angle alone.

### Should some of the hauling crew maintain the road instead?

Reducing μ from 0.30 to 0.20 saves about 1.23 MJ on each 500 m horizontal run under the same loading assumptions. Over 1,000 such hauls the saving is about 1.23 GJ. Compare that with the labor and resources spent hauling water, preparing the surface and repairing damage. The comparison has to be in common units: total labor-hours, for example, rather than liters of water against joules of mechanical work.

[Fall et al. (2014)](https://doi.org/10.1103/PhysRevLett.112.175502) is an experimental lead for wet and dry sand. The model coefficient above is an assumption, not a value extracted from that paper for Giza.

---

[Notebook](README.md) · [Previous: The first lift calculation · EXP-001](04-lift.md) · [Next: From quarry to course](06-materials.md)

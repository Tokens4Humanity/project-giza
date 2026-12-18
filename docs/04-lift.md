# 04 · The first lift calculation · EXP-001

**Assumptions.** A uniform, solid pyramid 146.6 m high, base side 230.3 m, mass 5.9 billion kg. All material begins at foundation level. No bedrock, chambers, losses or temporary works. These are reference inputs, not a new survey.

The area of a slice at elevation z is proportional to (1−z/H)². Its first moment divided by total volume gives a mean height of H/4 = **36.65 m**. Thus:

- Volume = b²H/3 ≈ 2.592 million m³.
- Gravitational work = MgH/4 ≈ **2.121 TJ**.
- Spread over 60,000 working hours, that is **9.82 kW** of useful average lifting power. It is not a workforce estimate.

Work per meter of height varies as z(1−z/H)². It peaks at H/3, about **48.87 m**. A peak in that quantity need not be a peak in difficulty, injuries, calendar time or congestion.

## Correction: minimum relative to what?

The opening proposal called this the minimum possible work. It is only the ideal gravitational component for the stated initial condition. For each transported piece use mg(final elevation − initial elevation). An in-place rock core has no delivery cost. A lower quarry increases lifting work; a higher source can decrease it. Summed elevation changes also conceal uphill and downhill segments if descending energy cannot be recovered.

[Python implementation](../experiment.py) · [Seven reference cases](../web/run.json). A 10,000-slice numerical check tests the mathematics, not the archaeology.

## Why the center of mass is not halfway up

A thin slice near the bottom is heavy but travels very little vertically in this model. A slice at the apex travels far but contains vanishingly little stone. To find the balance point, imagine weighing each horizontal slice and multiplying by its height.

```text
At height z, slice area A(z) = b²(1 − z/H)²

Total volume        ∫ A(z) dz       = b²H/3
First moment        ∫ z A(z) dz     = b²H²/12
Mean height         moment / volume = H/4

All integrals run from the base to the apex.
```

### A calculation that sounds wrong at first

At an illustrative 75 watts of sustained useful mechanical output per person, 9,821 watts corresponds to about **131 person-equivalents**. It emphatically does not follow that a crew of 131 could build the pyramid. An ideal motor that delivers precisely the right amount of energy over twenty years can still fail to move a single stone if it cannot develop the required force. We have calculated neither starting traction nor crew spacing.

| Hypothetical common source relative to base | Mean change in height | Ideal increase in potential energy |
|---:|---:|---:|
| +10 m | 26.65 m | 1.54 TJ |
| 0 m | 36.65 m | 2.12 TJ |
| −10 m | 46.65 m | 2.70 TJ |
| −20 m | 56.65 m | 3.28 TJ |
| −30 m | 66.65 m | 3.86 TJ |

This deliberately unrealistic common-source table isolates the effect of changing one variable. It does not say the quarry averaged 30 m below the foundation. If a stone descends and must then be raised again, the net change in potential energy can be small while useful work demanded from the crew is large.

**Next accounting rule:** record positive lifts, controlled descents and actual recovered work separately. A counterweight that first had to be hauled uphill is not a free source of power.

---

[Notebook](README.md) · [Previous: How to test a theory](03-method.md) · [Next: The cost of a haul · EXP-002](05-haul.md)

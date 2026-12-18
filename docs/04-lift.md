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

---

[Notebook](README.md) · [Previous: How to test a theory](03-method.md) · [Next: The cost of a haul · EXP-002](05-haul.md)

# Project GIZA — Mission Control

Explore how the height of Khufu’s Great Pyramid changes the amount of stone placed and the gravitational work required. Move the height slider or compare seven scenarios for mass, height and schedule.

**EXP-001 is an idealized model, not a reconstruction of the actual construction method.** It assumes uniform density and material starting at base elevation. See [the experiment registry](experiments/registry.md) for limitations and [the research charter](docs/CHARTER.md) for the evidence protocol.

## [Read the research notebook](docs/README.md)

Follow the investigation from the original construction challenge to quarry evidence, draft animals and alternative construction sequences. The notebook covers more hypotheses than this public prototype implements.

## Run locally

Python 3.12, standard library only. From the repository root:

```sh
python3 experiment.py
python3 -m http.server 8714 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8714/ in a browser. The first command compares the analytical model to 10,000 horizontal slices for each scenario and regenerates `web/run.json`. A relative discrepancy above 1e-7 fails the check.

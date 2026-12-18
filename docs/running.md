# Run locally

Python 3.12, standard library only. From the repository root:

```sh
python3 experiment.py
python3 -m http.server 8714 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8714/ in a browser. The first command compares the analytical model to 10,000 horizontal slices for each scenario and regenerates `web/run.json`. A relative discrepancy above 1e-7 fails the check.

Visit `/interior.html` for EXP-003B or follow the 3D interior link. The 3D page also works directly in a browser without a server.

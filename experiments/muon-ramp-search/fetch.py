"""Download the published figure from the arXiv source of 1711.01576. It is not stored in this repository."""
import hashlib, io, os, tarfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SHA = "897ad88cda1b47048a875454127feebe6d4274e2b095925f6144bdf26c46fb8e"

if __name__ == "__main__":
    blob = urllib.request.urlopen("https://arxiv.org/e-print/1711.01576", timeout=120).read()
    data = tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz").extractfile("figures/fig_3.pdf").read()
    if hashlib.sha256(data).hexdigest() != SHA: raise SystemExit("fig_3.pdf differs from the version analysed")
    os.makedirs(os.path.join(HERE, "raw"), exist_ok=True)
    open(os.path.join(HERE, "raw/fig_3.pdf"), "wb").write(data); print("ok")

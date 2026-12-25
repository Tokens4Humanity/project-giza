"""Read the relative muon yield from the lossless images in Fig. 3 of arXiv 1711.01576 (source file fig_3.pdf)."""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.join(HERE, "raw/fig_3.pdf")
PANEL = {("H2", 1): 15, ("H1", 1): 16, ("H1", 2): 17, ("H2", 2): 19}
FRAME = {("H2", 1): (520, 1118, 327, 901), ("H1", 1): (525, 1126, 331, 909), ("H1", 2): (519, 1114, 325, 897), ("H2", 2): (524, 1122, 330, 905)}
GREY = [5, 12, 22, 34, 45, 57, 71, 82, 97, 109, 124, 136, 151, 166, 180, 195, 211, 225, 241, 255]
VALUE = 0.815 + 0.03 * np.arange(20)
DIV = {"H1": 150, "H2": 100}


def read(det, stage):
    import pymupdf
    doc = pymupdf.open(PDF); xref = PANEL[det, stage]
    pix = pymupdf.Pixmap(doc, xref)
    if pix.colorspace.n != 3: pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[..., 0].astype(float)
    left, right, top, bottom = FRAME[det, stage]
    return np.interp(a[top:bottom, left:right], GREY, VALUE), FRAME[det, stage]


def binned(det, stage, t):
    img, _ = read(det, stage)
    h, w = img.shape
    x = ((np.arange(w) + 0.5) / w * 240 - 120) / DIV[det]; y = (120 - (np.arange(h) + 0.5) / h * 240) / DIV[det]
    b = t[1] - t[0]; n = t.size
    ix = np.floor((x - t[0]) / b + 0.5).astype(int); iy = np.floor((y - t[0]) / b + 0.5).astype(int)
    X, Y = np.meshgrid(ix, iy); ok = (X >= 0) & (X < n) & (Y >= 0) & (Y < n)
    s = np.zeros((n, n)); c = np.zeros((n, n))
    np.add.at(s, (Y[ok], X[ok]), img[ok]); np.add.at(c, (Y[ok], X[ok]), 1)
    return s / np.maximum(c, 1)


if __name__ == "__main__":
    for k in PANEL: print(k, read(*k)[1])

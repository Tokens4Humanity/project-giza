"""Grid of tunnel cells behind the four faces, their muon templates, and random interiors."""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../muon-ramp-search"))
import model as M
import step2 as T
import survey as S
from step1 import highpass

DEPTH, SIZE = 10.0, (2.0, 2.5)
Z0, DZ, ROWS, PER_FACE = 50.0, 2.5, 24, 16
COLS = 4 * PER_FACE
FACES = "NESW"


def half(z):
    """Half-length of the line 10 m behind a face at height z."""
    return M.R * (1 - (z + SIZE[1]) / M.H) - DEPTH


def cell_length(row):
    return 2 * half(Z0 + DZ * row) / PER_FACE


def operator():
    """Templates of every cell in H1 and H2: as the detector would see them, and high-passed and masked as in the ramp search.

    Returns raw (cells x bins), high-passed (cells x bins) and the weights of the bins. Cached; the rim is kept when KEEP_RIM is set.
    """
    path = os.path.join(HERE, "operator-rim.npz" if os.environ.get("KEEP_RIM") else "operator.npz")
    if not os.path.exists(path):
        weights = np.concatenate([T.W[d.name].ravel() for d in T.D])
        raw = np.zeros((ROWS * COLS, weights.size), np.float32)
        a = np.zeros_like(raw)
        for row in range(ROWS):
            z = Z0 + DZ * row
            h, out = half(z), M.R * (1 - (z + SIZE[1]) / M.H) - DEPTH
            for col in range(COLS):
                face, k = FACES[col // PER_FACE], col % PER_FACE
                lo = -h + 2 * h * k / PER_FACE
                p, dv = M.box((lo, lo + 2 * h / PER_FACE), (out - SIZE[0], out), (z, z + SIZE[1]), 0.25)
                seen = [d.signal(S.turn(p, face), dv) for d in T.D]
                raw[row * COLS + col] = np.concatenate([q.ravel() for q in seen])
                a[row * COLS + col] = np.concatenate([highpass(q, T.W[d.name]).ravel() for q, d in zip(seen, T.D)])
        np.savez_compressed(path, raw=raw, a=a, w=weights.astype(np.float32))
    pack = np.load(path)
    return pack["raw"], pack["a"], pack["w"]


def split(row):
    """A row of bins back into one image for each detector."""
    out, at = {}, 0
    for d in T.D:
        n = d.n0.size
        out[d.name] = row[at:at + n].reshape(d.n0.shape)
        at += n
    return out


def paint(grid, face, u, z, metres=1.0):
    """Add `metres` of tunnel at a point behind a face."""
    row = int((z - Z0) // DZ)
    if not 0 <= row < ROWS:
        return
    h = half(Z0 + DZ * row)
    if abs(u) > h:
        return
    k = min(int((u / h + 1) / 2 * PER_FACE), PER_FACE - 1)
    grid[row, (face % 4) * PER_FACE + k] += metres / cell_length(row)


def run(grid, face, u, z, sense, grade, length, turn=True, step=1.0):
    """A tunnel that advances along the faces, climbing at `grade`. At a corner it turns onto the next face, or stops."""
    done = 0.0
    while done < length and Z0 - DZ < z < Z0 + DZ * ROWS:
        paint(grid, face, u, z, step)
        u += sense * step
        z += grade * step
        done += step
        if abs(u) > half(max(z, Z0)):
            if not turn:
                break
            face, u = face + sense, -sense * half(max(z, Z0))
    return face, u, z


def interior(rng):
    """A random interior of the kinds used for training: empty, spirals, and straight runs or sections on one face."""
    grid = np.zeros((ROWS, COLS), np.float32)
    if rng.random() < 0.3:
        return grid
    for _ in range(rng.integers(1, 3)):
        face, z = int(rng.integers(4)), rng.uniform(Z0, Z0 + DZ * ROWS - 5)
        sense = int(rng.choice([-1, 1]))
        if rng.random() < 0.5:
            run(grid, face, rng.uniform(-1, 1) * half(z), z, sense, rng.uniform(0.04, 0.10), rng.uniform(60, 500))
        else:
            run(grid, face, rng.uniform(-1, 1) * half(z), z, sense, rng.uniform(-0.10, 0.10), rng.uniform(20, 140), turn=False)
    return np.clip(grid, 0, 1)


def switchback(rng, faces=(0, 1)):
    """A kind never used for training: a ramp that zigzags up one face in three to five legs."""
    grid = np.zeros((ROWS, COLS), np.float32)
    face, z = int(rng.choice(faces)), rng.uniform(Z0 + 5, Z0 + 30)
    sense, grade = int(rng.choice([-1, 1])), rng.uniform(0.08, 0.15)
    u = -sense * 0.8 * half(z)
    for _ in range(rng.integers(3, 6)):
        _, u, z = run(grid, face, u, z, sense, grade, 1.6 * half(z), turn=False)
        u = float(np.clip(u, -half(max(z, Z0)) + 1, half(max(z, Z0)) - 1))
        sense = -sense
    return np.clip(grid, 0, 1)

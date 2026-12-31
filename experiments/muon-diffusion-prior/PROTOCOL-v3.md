# Third step: can the agreement rule still find a tunnel under noise as loud as the real images? Written 2026-12-30, before the run

A reviewer noted that the second version passes its noise tests (T1, T5) partly by construction: an answer that needs more than half of the samples to agree rarely claims anything. Only T0 shows that the rule keeps real signal, and T0 used the simulated noise, not the wider scatter of the real images. This step closes that gap. Everything not named here is as in `PROTOCOL-v2.md`. Nothing is tuned.

**T6, tunnels under loud noise.** 40 new interiors of the trained kinds (seeds 11000 to 11039, the same rule of size as T0). Image = simulated image plus a second, independent image of noise only (seeds 11500 to 11539) times the square root of (1.61 squared minus 1), so that the scatter of the noise is 1.61 times the simulated one. The sampler is told that the error is 1.61 times wider, as on the real images. 16 samples an image; the answer is the cells claimed by more than half of them.

- **Pass:** at least half of the true cells that carry signal are in the answers (the rule of T0), and at most a quarter of the claimed cells are false.
- **Fail:** otherwise. Then the empty answer on the real images says nothing, because the method would also miss a tunnel that is there.
- The baseline is told the wider error too (its penalty times 1.61 squared), and is reported beside it.
- Also reported: answers that hold a claimed tunnel, of 40.

**T2 of the second version** (a kind never seen, seeds 8000 to 8039) was named in `PROTOCOL-v2.md` and had not been run. It is run now, with its rule of one half.

**What may be said about the pyramid** does not change: see `PROTOCOL-v2.md`. If T6 passes, the empty answer may be described as "no tunnel of the trained kinds, of the size and place the test covers, was claimed"; it is still not proof of absence.

"""Prints the two versions and the third step from result-*.json, each test against the rule written in its protocol."""
import json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def images(name):
    path = os.path.join(HERE, "result-%s.json" % name)
    return json.load(open(path))["images"] if os.path.exists(path) else None


def total(rows, who, key):
    return sum(r[who][key] for r in rows)


def found(rows, who="diffusion"):
    """Share of true cells with signal that are found: over all images together, and the mean of the images."""
    each = [r[who]["found of those"] / r[who]["true cells with signal"] for r in rows if r[who]["true cells with signal"]]
    return total(rows, who, "found of those") / total(rows, who, "true cells with signal"), float(np.mean(each))


def samples(rows):
    return sum(r["samples with a claimed tunnel"] for r in rows), sum(r["samples"] for r in rows)


def counts(name, rows):
    """The counts of a simulated test, where the true interior is known."""
    sizes = [r["size of the image in errors"] for r in rows]
    print("%s: %d images, image size %.1f to %.1f errors" % (name, len(rows), min(sizes), max(sizes)))
    for who in ("diffusion", "baseline"):
        signal, claimed, false = total(rows, who, "true cells with signal"), total(rows, who, "claimed"), total(rows, who, "claimed and false")
        share = " (%.1f%%; mean over images %.1f%%)" % tuple(100 * v for v in found(rows, who)) if signal else ""
        print("  %-9s found %d of %d true cells with signal%s; claimed %d, false %d (%s), not next to a true cell %d; images with any claimed cell %d" % (
            who, total(rows, who, "found of those"), signal, share, claimed, false, "%.1f%%" % (100 * false / claimed) if claimed else "none",
            total(rows, who, "claimed and not next to a true cell"), sum(r[who]["claimed"] > 0 for r in rows)))
    work = os.path.join(HERE, "work-%s.npz" % name)
    if total(rows, "diffusion", "true cells with signal") and os.path.exists(work):
        pack = np.load(work)
        truth = pack["truth"] > 0.5
        print("  of all true cells, with or without signal, the diffusion answers hold %d of %d (%.1f%%)" % ((truth & (pack["share"] > 0.5)).sum(), truth.sum(), 100 * (truth & (pack["share"] > 0.5)).mean() / truth.mean()))
    with_tunnel, drawn = samples(rows)
    print("  single samples with a claimed tunnel: %d of %d (%.1f%%); images where the baseline claims a tunnel: %d of %d; claimed cells by face N E S W: %s" % (
        with_tunnel, drawn, 100 * with_tunnel / drawn, sum(r["baseline claims a tunnel"] for r in rows), len(rows), np.sum([r["claimed cells by face, diffusion"] for r in rows], 0).tolist()))


def real(name, row):
    """The published images. Nobody knows the true interior, so no claim is counted as true or false."""
    cells = row["diffusion"]["claimed"]
    tunnel = row.get("answer claims a tunnel", False if cells < 4 else None)
    print("%s: the published images, %d samples" % (name, row["samples"]))
    print("  diffusion answer: %d cells claimed by more than half of the samples (by face N E S W: %s); claimed tunnel in the answer: %s%s" % (
        cells, row["claimed cells by face, diffusion"], {True: "yes", False: "no", None: "not recorded"}[tunnel],
        "; largest share of samples on one cell %.1f%%" % (100 * row["largest share on a cell"]) if "largest share on a cell" in row else ""))
    print("  single samples with a claimed tunnel: %d of %d (%.1f%%)" % (row["samples with a claimed tunnel"], row["samples"], 100 * row["samples with a claimed tunnel"] / row["samples"]))
    print("  baseline: %d cells claimed; claims a tunnel: %s" % (row["baseline"]["claimed"], "yes" if row["baseline claims a tunnel"] else "no"))
    return tunnel


def verdict(rule, seen, state):
    print("  RULE: %s\n  SEEN: %s\n  -> %s" % (rule, seen, state))


def gate(rows, rule):
    if not rows:
        return None
    share, mean = found(rows)
    ok = min(share, mean) >= 0.5
    verdict(rule, "%.1f%% over all images together, %.1f%% as the mean of the images" % (100 * share, 100 * mean), "PASS" if ok else "FAIL")
    return ok


def first():
    print("=" * 100 + "\nFIRST VERSION. Rules: PROTOCOL.md. A single sample is read for invented tunnels.\n" + "=" * 100)
    prior = os.path.join(HERE, "result-prior.json")
    prior = json.load(open(prior)) if os.path.exists(prior) else None
    free = prior["with a claimed tunnel"] / prior["samples"] if prior else None
    if prior:
        print("no image at all: %d of %d samples have a claimed tunnel (%.1f%%); claimed cells per sample %.1f; share of cells claimed by face N E S W %s" % (
            prior["with a claimed tunnel"], prior["samples"], 100 * free, prior["claimed cells per sample"], prior["by face"]))
    t0, t1, t2, t3 = (images(n) for n in ("t0", "t1", "t2", "t3"))
    ok0 = ok1 = None
    if t0:
        counts("t0", t0)
        ok0 = gate(t0, "T0 gate: pass if, on average, at least half of the true cells that carry signal are found")
    if t1:
        counts("t1", t1)
        a, b = samples(t1)
        ok1 = a / b <= 0.05
        verdict("T1: 'invents tunnels' if more than 5% of samples of noise-only images have a claimed tunnel",
                "%d of %d samples (%.1f%%)%s" % (a, b, 100 * a / b, "; with no image at all %.1f%%" % (100 * free) if prior else ""), "PASS" if ok1 else "FAIL: invents tunnels")
    if t2:
        counts("t2", t2)
        share, mean = found(t2)
        verdict("T2: 'finds an unseen kind' if at least half of the true cells that carry signal are found",
                "%.1f%% over all images together, %.1f%% as the mean of the images; baseline %.1f%%" % (100 * share, 100 * mean, 100 * found(t2, "baseline")[0]), "PASS" if min(share, mean) >= 0.5 else "FAIL: does not find the unseen kind")
    if t3:
        counts("t3", t3)
        a, b = samples(t3)
        cells = total(t3, "diffusion", "claimed")
        verdict("T3 has no pass mark. Expected: nothing found, and samples with a claimed tunnel equal to the share with no image at all",
                "%d cells claimed in the answers; %.1f%% of samples have a claimed tunnel%s" % (cells, 100 * a / b, ", against %.1f%% with no image at all and %.1f%% on noise only (T1)" % (100 * free, 100 * samples(t1)[0] / samples(t1)[1]) if prior and t1 else ""),
                "nothing found, as expected; samples with a tunnel %.1f%%, not the expected %.1f%%" % (100 * a / b, 100 * free) if prior and not cells and abs(a / b - free) > 0.05 else "see the counts")
    for name in ("t4", "t4-rim"):
        rows = images(name)
        if rows:
            real(name + (" (rim kept)" if "rim" in name else " (rim removed)"), rows[0])
    allowed = bool(ok0 and ok1)
    verdict("the protocol allows a statement about the pyramid only if T0 passes and T1 is at or below 5%",
            "T0 %s, T1 %s" % tuple({True: "passed", False: "failed", None: "not run"}[v] for v in (ok0, ok1)),
            "a claimed tunnel could be named as a candidate" if allowed else "NOTHING may be said about the pyramid from the first version")


def second():
    print("\n" + "=" * 100 + "\nSECOND VERSION. Rules: PROTOCOL-v2.md, written after the first version was run. The answer is what more than\nhalf of the samples agree on. New seeds. A second attempt, not a confirmation.\n" + "=" * 100)
    tuning = json.load(open(os.path.join(HERE, "tuning.json")))
    print("step size, on the tuning set (8 samples an image): " + "; ".join("%s: found %.1f%%, false %.1f%%, score %.3f" % (k, 100 * v[1], 100 * v[2], v[0]) for k, v in tuning["diffusion"].items()))
    print("  frozen: step %s; baseline penalty %s and threshold %s" % (tuning["chosen"]["step"], tuning["chosen"]["penalty"], tuning["chosen"]["cut"]))
    ok = {}
    t0 = images("t0-v2")
    if t0:
        counts("t0-v2", t0)
        ok["T0"] = gate(t0, "T0 gate: pass if at least half of the true cells that carry signal are in the answers")
    for name, title in (("t1", "T1, noise only"), ("t5", "T5, noise as loud as the real images")):
        rows = images(name + "-v2")
        if not rows:
            print("%s-v2: not run" % name)
            continue
        counts(name + "-v2", rows)
        with_tunnel = sum(r["answer claims a tunnel"] for r in rows)
        ok[name.upper()] = with_tunnel <= 2
        verdict("%s: 'invents tunnels' if more than 2 of the %d answers hold a claimed tunnel" % (title, len(rows)),
                "%d of %d answers hold a claimed tunnel; %d of %d hold any claimed cell; the largest share of samples on one cell is %.1f%%; the baseline claims a tunnel in %d of %d" % (
                    with_tunnel, len(rows), sum(r["diffusion"]["claimed"] > 0 for r in rows), len(rows), 100 * max(r["largest share on a cell"] for r in rows), sum(r["baseline claims a tunnel"] for r in rows), len(rows)),
                "PASS" if ok[name.upper()] else "FAIL: invents tunnels")
    print("  NOTE: these two passes are partly automatic. An answer that needs more than half of the samples rarely claims anything: samples drawn\n"
          "  with no image at all claim a given cell about 1.4% of the time (result-prior.json), so they would pass too. In T5 the baseline was not told\n"
          "  that the error is wider; told it, it claims a tunnel in 2 of 40 and not 40 of 40 (fair_baseline.py, fair-baseline.out).")
    t2 = images("t2-v2")
    if t2:
        counts("t2-v2", t2)
        print("  run after the review of the second version, together with the third step; named in PROTOCOL-v2.md")
        share, mean = found(t2)
        verdict("T2: 'finds an unseen kind' if at least half of the true cells that carry signal are found",
                "%.1f%% over all images together, %.1f%% as the mean of the images; baseline %.1f%%; %d of %d answers hold a claimed tunnel" % (100 * share, 100 * mean, 100 * found(t2, "baseline")[0], sum(r["answer claims a tunnel"] for r in t2), len(t2)),
                "PASS" if min(share, mean) >= 0.5 else "FAIL: does not find the unseen kind")
    else:
        print("t2-v2: NOT RUN in the second version. The failure of T2 in the first version stands.")
    print("t3 was not run again.")
    tunnels = []
    for name in ("t4-v2", "t4-rim-v2"):
        rows = images(name)
        if rows:
            tunnels.append(real(name + (" (rim kept)" if "rim" in name else " (rim removed)"), rows[0]))
    allowed = all(ok.get(k) for k in ("T0", "T1", "T5"))
    verdict("the protocol allows a statement about the pyramid only if T0 passes and both T1 and T5 stay at or below 2 of 40",
            ", ".join("%s %s" % (k, {True: "passed", False: "failed", None: "not run"}[ok.get(k)]) for k in ("T0", "T1", "T5")),
            ("the condition is met. %s. The protocol permits nothing more. See the third step for what the answer is worth" % ("A claimed tunnel is a candidate only" if any(tunnels) else "No candidate exists")) if allowed else "NOTHING may be said about the pyramid")
    return any(tunnels)


def third(candidate):
    print("\n" + "=" * 100 + "\nTHIRD STEP. Rules: PROTOCOL-v3.md, written after a review of the second version and before this run.\nCan the rule of agreement still find a tunnel under noise as loud as the real images? Nothing is tuned.\n" + "=" * 100)
    t6 = images("t6-v2")
    if not t6:
        print("t6-v2: not run")
        return
    counts("t6-v2", t6)
    print("  here the baseline is told the wider error (its penalty times 1.61 squared), as the sampler is")
    share, mean = found(t6)
    claimed, false = total(t6, "diffusion", "claimed"), total(t6, "diffusion", "claimed and false")
    base_claimed = total(t6, "baseline", "claimed")
    ok = min(share, mean) >= 0.5 and false <= 0.25 * claimed
    verdict("T6, tunnels of the trained kinds under noise 1.61 times wider: pass if at least half of the true cells that carry signal are in the answers and at most a quarter of the claimed cells are false",
            "%.1f%% found over all images together, %.1f%% as the mean of the images; %.1f%% of claimed cells false; %d of %d answers hold a claimed tunnel. Told baseline: %.1f%% found, %.1f%% false, a tunnel in %d of %d" % (
                100 * share, 100 * mean, 100 * false / claimed, sum(r["answer claims a tunnel"] for r in t6), len(t6),
                100 * found(t6, "baseline")[0], 100 * total(t6, "baseline", "claimed and false") / base_claimed, sum(r["baseline claims a tunnel"] for r in t6), len(t6)),
            "PASS" if ok else "FAIL: under noise this loud the answers hold under half of a true tunnel")
    if not candidate:
        print("  CONSEQUENCE (PROTOCOL-v3.md): " + ("the empty answer may be described as 'no tunnel of the trained kinds, of the size and place the test covers, was claimed'; it is still not proof of absence" if ok else
              "the empty answer on the real images says nothing, because the method would also miss a tunnel that is there"))


if __name__ == "__main__":
    first()
    third(second())

#!/usr/bin/env python3
"""Vibration stick-slip feeder: conditional basin + decisive measurement.

Question, not a proven mechanism: can a harmonically driven substrate
rectify friction well enough to lift a 2,500 kg stone up a 10% grade more
efficiently than human traction, once the actuator pays for everything?

Currency (same for every arm): eta = P_potential / P_in(r), where
P_in(r) = mean(P_actuator+) - r * mean(|P_actuator-|), P_actuator =
F_actuator . v_substrate, measured on the coupled substrate (finite mass,
finite stiffness, reaction included). r is the fraction of returned energy
the drive recovers. Human-traction benchmark in the same currency:
eta_h = 1 / (1 + mu/grade) = 0.333 at mu=0.20, grade=0.10.

The candidate below was re-evolved (differential evolution, seed 99,
598 candidates x 18 rows = 10,764 T=8 s evaluations) against a
pre-declared kill bar: 12 combined scenarios (zeta x kc x mu together,
including combinations that killed earlier candidates, plus the
substrate/actuator frontier alpha=0.10, ka=0.7 combined with them),
1%-of-range gene perturbation inside the fitness, and peak actuator
force magnitude (including the start transient) <= 75 kN as a hard
constraint. An earlier candidate with higher nominal eta (0.514) was
rejected because it failed fresh-seed perturbation outside the fitness
(6/8, one sample descending); this one passes 7/8 fresh and 39/40 at
1%. This script does not re-run the search; it reproduces the
candidate, the combined-scenario table, the fresh perturbation check,
the cliffs and the ramp-scale account. Deterministic; needs numpy and
a C compiler (compiles core.c on first run).

Status: provisional, needs review, replication pending. Simulated result
only; no historical inference. Several premises are invented (see
README.md); every number here is conditional on them.
"""
import ctypes, csv, math, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# genes: log10 f[Hz], At[m], An[m], phase_n, h2t, phase_2t, h3t, phase_3t,
#        h2n, phase_2n, log10 alpha, log10 ka, log10 Q
CANDIDATE = np.array([0.9089470912959746, 0.009403008668346154,
    0.003114475187416763, -1.4999963507443752, 0.3275716564695419,
    -3.065285400436171, 0.07450306526674144, 0.23285226424291552,
    0.03515766246015417, 1.083795282334251, -1.3336740828475646,
    0.18597948392926628, 0.8599537568157631])
# Declared plausibility bounds (premises, not discoveries); also the
# ranges the 1% perturbation is a fraction of.
BOUNDS = [(0.3, 1.3), (0, 0.01), (0, 0.01), (-math.pi, math.pi),
          (-0.8, 0.8), (-math.pi, math.pi), (-0.5, 0.5),
          (-math.pi, math.pi), (-0.8, 0.8), (-math.pi, math.pi),
          (math.log10(0.03), math.log10(0.10)),
          (math.log10(0.7), math.log10(2.0)), (math.log10(3), 2.0)]
LO = np.array([b[0] for b in BOUNDS]); HI = np.array([b[1] for b in BOUNDS])
KEYS = ['v','eta','eta_h','Ppot','Pin','Ppos','Pneg','Pfric','Pdamp',
        'contact','track_mm','Fa_kN','Fa_all_kN','Npeak_kN','xmin','resid']

def load_core():
    so = os.path.join(HERE, 'core.so')
    if not os.path.exists(so):
        src = os.path.join(HERE, 'core.c')
        for extra in (['-fopenmp'], []):
            cmd = ['cc','-O3','-shared','-fPIC'] + extra + [src,'-o',so,'-lm']
            if subprocess.run(cmd).returncode == 0:
                break
        else:
            sys.exit('could not compile core.c; install a C compiler')
    lib = ctypes.CDLL(so)
    lib.sim_batch.argtypes = [ctypes.c_void_p]*2 + [ctypes.c_int] + \
        [ctypes.c_double]*3 + [ctypes.c_int, ctypes.c_void_p]
    return lib

LIB = load_core()

def sim(X, scen=None, T=8.0, dt=5e-5, r=0.8):
    """Coupled stone+substrate, RK4. Scenario defaults are the declared
    nominal premises; kc and zeta are invented (README.md)."""
    X = np.atleast_2d(np.asarray(X, float)); n = len(X)
    s = dict(zeta=0.08, mu=0.20, grade=0.10, mass=2500., kc=8.9e5,
             cap=5.0, ramp=0.5, v0=0.005, alpha_abs=np.nan, Ka_abs=np.nan,
             vx0=0.0, phase0=0.0)
    if scen: s.update(scen)
    order = ['zeta','mu','grade','mass','kc','cap','ramp','v0',
             'alpha_abs','Ka_abs','vx0','phase0']
    S = np.empty((n, 12))
    for i, k in enumerate(order):
        v = np.asarray(s[k], float)
        S[:, i] = float(v) if v.ndim == 0 else v
    out = np.empty((n, 16))
    LIB.sim_batch(X.ctypes.data, S.ctypes.data, n, T, dt, r, 1, out.ctypes.data)
    return {k: out[:, i] for i, k in enumerate(KEYS)}

def row(scen=None, **kw):
    d = sim(CANDIDATE, scen, **kw)
    return {k: float(d[k][0]) for k in KEYS}

# The 12 combined kill-bar scenarios: (name, zeta, kc multiplier, mu,
# substrate kg override, Ka override, friction smoothing v0).
# FRONT = substrate/actuator frontier alpha=0.10 (250 kg), ka=0.7.
FRONT = (250., 0.7 * 2500 * 8.9e5)
COMBINED = [('nominal', .08, 1., .20, np.nan, np.nan, .005),
            ('killer zeta.04/kc.3/mu.16', .04, .3, .16, np.nan, np.nan, .005),
            ('frontier+zeta.04+mu.16', .04, 1., .16, *FRONT, .005),
            ('frontier+mu.16+kc.3+v0.025', .08, .3, .16, *FRONT, .025),
            ('zeta.04', .04, 1., .20, np.nan, np.nan, .005),
            ('kc.3+mu.16', .08, .3, .16, np.nan, np.nan, .005),
            ('zeta.15/kc3', .15, 3., .20, np.nan, np.nan, .005),
            ('zeta.06/kc.5/mu.18', .06, .5, .18, np.nan, np.nan, .005),
            ('zeta.10/kc2/mu.18', .10, 2., .18, np.nan, np.nan, .005),
            ('zeta.04/kc3/mu.16', .04, 3., .16, np.nan, np.nan, .005),
            ('zeta.15/kc.3/mu.16', .15, .3, .16, np.nan, np.nan, .005),
            ('frontier alone', .08, 1., .20, *FRONT, .005)]

def main():
    rows = []
    def add(name, d):
        rows.append(dict(case=name, **{k: round(d[k], 4) for k in
                       ('v','eta','eta_h','Pin','Ppos','Pneg','contact',
                        'Fa_all_kN','resid')}))
        print(f"{name:34s} v={d['v']:+.3f} eta={d['eta']:.3f} "
              f"(traction {d['eta_h']:.3f}) Pin={d['Pin']:.0f}W "
              f"P+={d['Ppos']:.0f} P-={d['Pneg']:.0f} "
              f"contact={d['contact']:.2f} Fa={d['Fa_all_kN']:.1f}kN "
              f"resid={d['resid']:+.1f}W")
    print('candidate: f=%.2f Hz At=%.2f mm An=%.2f mm alpha=%.3f '
          'ka=%.2f Q=%.1f' % (10**CANDIDATE[0], CANDIDATE[1]*1000,
          CANDIDATE[2]*1000, 10**CANDIDATE[10], 10**CANDIDATE[11],
          10**CANDIDATE[12]))
    nom = row(); add('nominal r=0.8', nom)
    for r in (0.0, 0.5, 1.0):
        add(f'recovery r={r}', row(r=r))
    r_star = (nom['Ppos'] - 3*nom['Ppot']) / abs(nom['Pneg'])
    print(f'recovery needed to tie traction: r* = {r_star:.3f}')
    add('window T=16', row(T=16.0))
    add('dt=1.25e-5', row(dt=1.25e-5))
    print('-- combined kill-bar scenarios (12) --')
    worst = 9; vmin = 9; famax = 0
    for name, z, kcm, mu, aabs, kaabs, v0 in COMBINED:
        d = row(dict(zeta=z, kc=kcm*8.9e5, mu=mu,
                     alpha_abs=aabs, Ka_abs=kaabs, v0=v0))
        worst = min(worst, d['eta'] - d['eta_h'])
        vmin = min(vmin, d['v']); famax = max(famax, d['Fa_all_kN'])
        add(name, d)
    print(f'worst combined margin over traction: {worst:+.3f}; '
          f'min v {vmin:.3f} m/s; max peak force {famax:.1f} kN')
    print('-- fresh perturbation, outside the fitness --')
    # Kill-bar check: 8 simultaneous 1%-of-range perturbations, seed
    # 20261223 (fresh; the fitness used different offsets).
    rng = np.random.default_rng(20261223)
    pert = rng.normal(0, 0.01, (8, 13)) * (HI - LO)
    d = sim(np.clip(CANDIDATE + pert, LO, HI))
    ok = ((d['eta'] > d['eta_h']) & (d['v'] >= 0.10)
          & (d['Fa_all_kN'] <= 75)).sum()
    print(f"1% fresh seed 20261223: {ok}/8 pass (eta>traction, "
          f"v>=0.10, Fa<=75 kN); eta range "
          f"{d['eta'].min():.3f}-{d['eta'].max():.3f}, "
          f"min v {d['v'].min():+.3f}, max Fa {d['Fa_all_kN'].max():.1f} kN "
          f"(the failing sample transports but spikes force in capture)")
    rows.append(dict(case='perturbation 1% fresh 8', v=round(float(d['v'].min()), 4),
                     eta=round(float(d['eta'].min()), 4), eta_h=round(1/3, 4),
                     Pin='', Ppos='', Pneg='', contact='',
                     Fa_all_kN=round(float(d['Fa_all_kN'].max()), 4), resid=''))
    # Wider sample, seed 1234, eps ladder (same draw order as the stress run).
    rng = np.random.default_rng(1234)
    for eps in (0.001, 0.01, 0.02, 0.03):
        P = np.clip(CANDIDATE + rng.normal(0, eps, (40, 13)) * (HI - LO), LO, HI)
        d = sim(P)
        ok = ((d['eta'] > 1/3) & (d['v'] >= 0.10)
              & (d['Fa_all_kN'] <= 75)).sum()
        print(f"perturbation {eps:.1%} seed 1234: {ok}/40 pass, "
              f"median eta {np.median(d['eta']):.3f}, "
              f"descending {(d['v'] < 0).sum()}")
        rows.append(dict(case=f'perturbation {eps:.1%} 40 pass {ok}/40',
                         v='', eta=round(float(np.median(d['eta'])), 4),
                         eta_h=round(1/3, 4), Pin='', Ppos='', Pneg='',
                         contact='', Fa_all_kN='', resid=''))
    print('-- cliffs (failures included) --')
    for mu in (0.10, 0.12, 0.14):
        add(f'mu={mu}', row(dict(mu=mu)))
    add('kc x0.03 (invented premise)', row(dict(kc=0.03*8.9e5)))
    add('kc x0.05', row(dict(kc=0.05*8.9e5)))
    add('kc x10', row(dict(kc=10*8.9e5)))
    add('no start ramp', row(dict(ramp=0.0)))
    add('start ramp 0.05 s', row(dict(ramp=0.05)))
    add('start ramp 0.25 s', row(dict(ramp=0.25)))
    add('force cap 1.5x weight/axis', row(dict(cap=1.5)))
    add('force cap 2x weight/axis', row(dict(cap=2.0)))
    y = CANDIDATE.copy(); y[[4,6,8]] = 0
    d = sim(y); add('no harmonics', {k: float(d[k][0]) for k in KEYS})
    y = CANDIDATE.copy(); y[2] = 0
    d = sim(y); add('no normal drive', {k: float(d[k][0]) for k in KEYS})
    print('-- ramp-scale account (declared premises, not simulated) --')
    H, grade = 73.3, 0.10
    L = H / math.sin(math.atan(grade))
    transit_min = L / nom['v'] / 60
    print(f'slope length {L:.0f} m; transit {transit_min:.1f} min at '
          f"v={nom['v']:.3f} m/s; stones on ramp at 8 min dispatch: "
          f'{transit_min/8:.1f}; active mechanical power '
          f"{transit_min/8*nom['Pin']/1000:.1f} kW at r=0.8")
    seg = 2.0  # declared premise: one actuator per 2 m of ramp
    ms = 10**CANDIDATE[10] * 2500
    print(f'segment premise {seg:.0f} m: {L/seg:.0f} actuator units along '
          f'the {L:.0f} m slope, {1/seg:.1f} actuators/m, moving substrate '
          f'{ms:.0f} kg per segment ({ms/seg:.0f} kg/m, '
          f'{ms/seg*L/1000:.0f} t over the slope), net mechanical power '
          f"{nom['Pin']/seg:.0f} W/m on occupied segments at r=0.8 "
          f"(P+ {nom['Ppos']/seg:.0f} W/m). Segment length, handoff "
          'between segments and the power source are not modelled; '
          'recovery r>=r* needs a regenerative drive nobody has named '
          'for a pre-industrial setting. At an assumed sustained '
          f"75 W/person, net input is {nom['Pin']/75:.0f} people per "
          f"stone before conversion losses, vs "
          f"{nom['Ppot']/(1/3)/75:.0f} for traction at the same speed -- "
          'and that advantage exists only with recovery.')
    with open(os.path.join(HERE, 'results.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader()
        w.writerows(rows)
    print('wrote results.csv')

if __name__ == '__main__':
    main()

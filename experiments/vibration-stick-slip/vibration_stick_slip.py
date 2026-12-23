#!/usr/bin/env python3
"""Vibration stick-slip feeder: conditional basin + decisive measurement.
Question, not a proven mechanism (see README.md for currency, premises,
cliffs and bench protocol). Reproduces the corrected-evaluator candidate, the 12
combined kill-bar scenarios, fresh perturbation and cliffs; the search
is not re-run. Deterministic; needs numpy and a C compiler."""
import ctypes, csv, math, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# genes: log10 f[Hz], At[m], An[m], phase_n, h2t, phase_2t, h3t, phase_3t,
#        h2n, phase_2n, log10 alpha, log10 ka, log10 Q
CANDIDATE = np.array([0.9495382743309789, 0.00956022353603775, 0.0031496477012044445, -1.6424651885096202, 0.31962894134488357, -3.0676772216435477, 0.07784399425837715, 0.06886446676708202, -0.027590106287466727, 1.138672250603051, -1.377630379274663, 0.2380961108910341, 1.0349596300025288])
# Declared plausibility bounds (premises, not discoveries); also the
# ranges the 1% perturbation is a fraction of.
BOUNDS = [(0.3, 1.3), (0, 0.01), (0, 0.01), (-math.pi, math.pi),
          (-0.8, 0.8), (-math.pi, math.pi), (-0.5, 0.5),
          (-math.pi, math.pi), (-0.8, 0.8), (-math.pi, math.pi),
          (math.log10(0.03), math.log10(0.10)),
          (math.log10(0.7), math.log10(2.0)), (math.log10(3), 2.0)]
LO = np.array([b[0] for b in BOUNDS]); HI = np.array([b[1] for b in BOUNDS])
KEYS = ['v','eta','eta_h','Ppot','Pin','Ppos','Pneg','Pfric','Pdamp','contact','Fa_all_kN','resid','Nmin_kN','penmin_um']

def load_core():
    so = os.path.join(HERE, 'core.so')
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(os.path.join(HERE, 'core.c')):
        src = os.path.join(HERE, 'core.c')
        for extra in (['-fopenmp'], []):
            cmd = ['cc','-O3','-shared','-fPIC'] + extra + [src,'-o',so,'-lm']
            if subprocess.run(cmd).returncode == 0:
                break
        else:
            sys.exit('could not compile core.c; install a C compiler')
    lib = ctypes.CDLL(so)
    lib.sim_batch.argtypes = [ctypes.c_void_p]*2 + [ctypes.c_int] + [ctypes.c_double]*3 + [ctypes.c_void_p]
    return lib

LIB = load_core()

def sim(X, scen=None, T=8.0, dt=5e-5, r=0.8):
    """Coupled stone+substrate, RK4. Scenario defaults are the declared
    nominal premises; kc and zeta are invented (README.md)."""
    X = np.atleast_2d(np.asarray(X, float)); n = len(X)
    if X.shape[1] != 13: raise ValueError('genes must have 13 columns')
    if not 0.0 <= r <= 1.0: raise ValueError('recovery r must be in [0, 1]')
    s = dict(zeta=0.08, mu=0.20, grade=0.10, mass=2500., kc=8.9e5,
             cap=5.0, ramp=0.5, v0=0.005, alpha_abs=np.nan, Ka_abs=np.nan,
             vx0=0.0, phase0=0.0)
    if scen:
        unknown = set(scen) - set(s)
        if unknown: raise ValueError(f'unknown scenario keys: {sorted(unknown)}')
        s.update(scen)
    order = ['zeta','mu','grade','mass','kc','cap','ramp','v0',
             'alpha_abs','Ka_abs','vx0','phase0']
    S = np.empty((n, 12))
    for i, k in enumerate(order):
        v = np.asarray(s[k], float)
        S[:, i] = float(v) if v.ndim == 0 else v
    out = np.empty((n, len(KEYS)))
    LIB.sim_batch(X.ctypes.data, S.ctypes.data, n, T, dt, r, out.ctypes.data)
    return {k: out[:, i] for i, k in enumerate(KEYS)}

def row(scen=None, **kw):
    d = sim(CANDIDATE, scen, **kw)
    return {k: float(d[k][0]) for k in KEYS}

# The 12 combined kill-bar scenarios: (name, zeta, kc multiplier, mu,
# substrate kg override, Ka override, friction smoothing v0).
# Ka is ABSOLUTE (ka x M x nominal kc) and does not scale with scenario
# kc; the search fitness co-varied Ka with kc, this revalidation does not.
# FRONT = substrate/actuator frontier alpha=0.10 (250 kg), Ka = 0.7 x M x nominal kc.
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
                       ('v','eta','eta_h','Pin','Ppos','Pneg','contact','Fa_all_kN','resid')}))
        print(f"{name:34s} v={d['v']:+.3f} eta={d['eta']:.3f} (traction {d['eta_h']:.3f}) "
              f"Pin={d['Pin']:.0f}W P+={d['Ppos']:.0f} P-={d['Pneg']:.0f} "
              f"contact={d['contact']:.2f} Fa={d['Fa_all_kN']:.1f}kN resid={d['resid']:+.1f}W")
    print('candidate: f=%.2f Hz At=%.2f mm An=%.2f mm alpha=%.3f ka=%.2f Q=%.1f'
          % (10**CANDIDATE[0], CANDIDATE[1]*1000, CANDIDATE[2]*1000,
             10**CANDIDATE[10], 10**CANDIDATE[11], 10**CANDIDATE[12]))
    nom = row(); add('nominal r=0.8', nom)
    print(f"nominal contact margin: Nmin={nom['Nmin_kN']:.2f} kN "
          f"({100*nom['Nmin_kN']/(2500*9.81/1000):.0f}% of weight), "
          f"penmin={nom['penmin_um']:.2f} um -- permanent but marginal")
    for r in (0.0, 0.5, 1.0):
        add(f'recovery r={r}', row(r=r))
    r_star = (nom['Ppos'] - 3*nom['Ppot']) / abs(nom['Pneg'])
    print(f'recovery needed to tie traction: r* = {r_star:.3f}')
    add('window T=16 (integer cycles)', row(T=16.0))  # measurement window is whole cycles; eta must not move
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
    print(f"1% fresh seed 20261223: {ok}/8 pass (eta>traction, v>=0.10, Fa<=75 kN); "
          f"eta range {d['eta'].min():.3f}-{d['eta'].max():.3f}, min v {d['v'].min():+.3f}, "
          f"max Fa {d['Fa_all_kN'].max():.1f} kN (failing sample spikes force in capture)")
    rows.append(dict(case='perturbation 1% fresh 8', v=round(float(d['v'].min()),4),
                     eta=round(float(d['eta'].min()),4), eta_h=round(1/3,4), Pin='', Ppos='',
                     Pneg='', contact='', Fa_all_kN=round(float(d['Fa_all_kN'].max()),4), resid=''))
    # Wider sample, seed 1234, eps ladder (same draw order as the stress run).
    rng = np.random.default_rng(1234)
    for eps in (0.001, 0.01, 0.02, 0.03):
        P = np.clip(CANDIDATE + rng.normal(0, eps, (40, 13)) * (HI - LO), LO, HI)
        d = sim(P)
        ok = ((d['eta'] > 1/3) & (d['v'] >= 0.10)
              & (d['Fa_all_kN'] <= 75)).sum()
        print(f"perturbation {eps:.1%} seed 1234: {ok}/40 pass, "
              f"median eta {np.median(d['eta']):.3f}, descending {(d['v'] < 0).sum()}")
        rows.append(dict(case=f'perturbation {eps:.1%} 40 pass {ok}/40', v='',
                         eta=round(float(np.median(d['eta'])),4), eta_h=round(1/3,4),
                         Pin='', Ppos='', Pneg='', contact='', Fa_all_kN='', resid=''))
    print('-- cliffs (failures included) --')
    for mu in (0.10, 0.12, 0.125, 0.13, 0.135, 0.14):
        add(f'mu={mu}', row(dict(mu=mu)))
    ka_nom = 10**CANDIDATE[11] * 2500 * 8.9e5  # absolute actuator stiffness, N/m
    print(f'actuator stiffness Ka = {ka_nom:.3g} N/m absolute (ka is only a ratio '
          f'against nominal invented kc; Ka does not scale with scenario kc)')
    for name, scen in [('kc x0.01, Ka fixed', dict(kc=0.01*8.9e5)),
                       ('kc x0.03, Ka fixed', dict(kc=0.03*8.9e5)),
                       ('kc x0.05, Ka fixed', dict(kc=0.05*8.9e5)),
                       ('kc x10, Ka fixed', dict(kc=10*8.9e5)),
                       ('kc x100, Ka fixed', dict(kc=100*8.9e5)),
                       ('Ka x0.01 (cliff)', dict(Ka_abs=0.01*ka_nom)),
                       ('Ka x0.02', dict(Ka_abs=0.02*ka_nom)),
                       ('Ka x0.03', dict(Ka_abs=0.03*ka_nom)),
                       ('Ka x0.1', dict(Ka_abs=0.1*ka_nom)),
                       ('no start ramp', dict(ramp=0.0)), ('start ramp 0.05 s', dict(ramp=0.05)),
                       ('start ramp 0.10 s', dict(ramp=0.10)),
                       ('start ramp 0.15 s', dict(ramp=0.15)),
                       ('start ramp 0.25 s', dict(ramp=0.25)),
                       ('force cap 1.5x weight/axis', dict(cap=1.5)),
                       ('force cap 2x weight/axis', dict(cap=2.0)),
                       ('grade 15%', dict(grade=0.15)),
                       ('v0=0.10', dict(v0=0.10))]:
        add(name, row(scen))
    y = CANDIDATE.copy(); y[[4,6,8]] = 0
    d = sim(y); add('no harmonics', {k: float(d[k][0]) for k in KEYS})
    y = CANDIDATE.copy(); y[2] = 0
    d = sim(y); add('no normal drive', {k: float(d[k][0]) for k in KEYS})
    print('-- ramp-scale account (declared premises, not simulated) --')
    L = 73.3 / math.sin(math.atan(0.10)); transit = L / nom['v'] / 60
    seg = 2.0  # declared premise: one actuator per 2 m of ramp
    ms = 10**CANDIDATE[10] * 2500
    print(f"slope {L:.0f} m; transit {transit:.1f} min; stones on ramp at 8 min dispatch: "
          f"{transit/8:.1f}; active power {transit/8*nom['Pin']/1000:.1f} kW at r=0.8; "
          f"{L/seg:.0f} actuator units, substrate {ms:.0f} kg/segment "
          f"({ms/seg*L/1000:.0f} t over slope), net {nom['Pin']/seg:.0f} W/m occupied "
          f"(P+ {nom['Ppos']/seg:.0f} W/m). Segment handoff and power source not modelled; "
          f"recovery r>=r* needs a regenerative drive nobody has named pre-industrially. "
          f"At 75 W/person: {nom['Pin']/75:.0f} people/stone vs {nom['Ppot']/(1/3)/75:.0f} "
          f"traction at same speed -- only with recovery.")
    with open(os.path.join(HERE, 'results.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader()
        w.writerows(rows)
    print('wrote results.csv')

if __name__ == '__main__':
    main()

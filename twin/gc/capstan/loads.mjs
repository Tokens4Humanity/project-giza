// Igor's rotating round post, GC R01 stone-only haul. SI units.
// Equal opposing pushes at the crossbar ends give a pure couple, no net horizontal force.
export function loads(h, depth) {
  if (!Number.isFinite(depth) || depth <= 0 || !Number.isFinite(h) || h < 0)
    throw new RangeError('Check geometry');
  const force = 3000 * 9.8 * 0.25,
    moment = force * h;
  // The soil is idealized by two opposing horizontal resultants and no independent resisting couple.
  // Maximum possible spacing is depth. Real resultants usually sit inside these limits.
  const lower = moment / depth,
    upper = force + lower;
  return { h, depth, force, moment, lower, upper, total: upper + lower, ropeTorque: force * 0.16 };
}

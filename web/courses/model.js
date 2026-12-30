// Numbers behind courses.html. Heights in metres above the pavement, volume as a share of the ideal pyramid.
const model = (() => {
  const H = 146.6, R = 230.3 / 2, INCH = 0.0254;
  const below = (z) => 1 - (1 - z / H) ** 3;
  const heightOf = (share) => H * (1 - Math.cbrt(1 - share));
  const halfWidth = (z) => R * (1 - z / H);

  // Levels in inches as text, first course first, "3997.3 ?" when the digits are hard to read. Index 0 is the pavement.
  // A thickness rests on two levels, so one doubtful level affects two courses.
  function build(levels) {
    const tops = [0, ...levels.map((level) => parseFloat(level) * INCH)];
    const hard = [false, ...levels.map((level) => String(level).includes("?"))];
    return tops.map((top, n) => ({ n, top, base: tops[n - 1] ?? 0, thick: n ? top - tops[n - 1] : 0, doubtful: hard[n] || Boolean(hard[n - 1]) }));
  }
  // The course whose top is closest to z, and the course that contains z.
  const nearest = (courses, z) => courses.slice(1).reduce((best, c) => Math.abs(c.top - z) < Math.abs(best.top - z) ? c : best);
  const containing = (courses, z) => courses.slice(1).find((c) => c.top >= z) ?? courses.at(-1);
  // Courses at least `step` metres thicker than the one below.
  const returns = (courses, step = 0.25) => courses.filter((c) => c.n > 1 && c.thick - courses[c.n - 1].thick >= step);

  // The top is missing, so the last course must not round up to 100%.
  function percent(share) {
    const value = share * 100;
    return value.toFixed(value > 99.9 ? 2 : value > 99 ? 1 : 0) + "%";
  }
  return { H, R, below, heightOf, halfWidth, build, nearest, containing, returns, percent };
})();
if (typeof module !== "undefined") module.exports = model;

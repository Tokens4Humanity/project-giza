import { roof } from "./plate.js";
import { at, beams, levels, topIndex, below, H } from "./model.js";
export function haul(
  { length, depth, density, mu, grade, effort, sledge },
  index,
) {
  const beam = beams[index],
    volume = beam.mean * length * depth,
    mass = volume * density,
    weight = (mass + sledge) * 9810,
    slope = grade / 100,
    rise = roof;
  const run = rise / slope,
    travel = Math.hypot(run, rise),
    force = (weight * (mu + slope)) / Math.hypot(1, slope);
  return {
    volume,
    mass,
    run,
    travel,
    force,
    crew: Math.ceil(force / effort),
    work: (force * travel) / 1e6,
    bearing: (length - 5.23) / 2,
  };
}
export const rig = {
  length: 8,
  depth: 1.5,
  density: 2.7,
  mu: 0.2,
  grade: 10,
  effort: 200,
  sledge: 2,
};
// Ordinal sequence, explicitly NOT a chronology. Dependencies and stable object IDs survive exports.
export function schedule(west = true) {
  const events = [];
  const add = (id, title, z, group, extra = {}) =>
    events.push({
      id,
      title,
      z,
      group,
      after: events.at(-1)?.id ?? null,
      ...extra,
    });
  add("foundation", "Pavement datum", 0, "foundation");
  for (let i = 1; i <= topIndex; i++) {
    const z = at(i),
      prev = at(i - 1);
    if (prev < roof && z >= roof) {
      add("seat", "Prepare wall bearings", roof, "bearing");
      for (let n = 0; n < 9; n++) {
        const j = west ? 8 - n : n;
        add(beams[j].id, `Seat beam ${j + 1}`, roof, "beam", { beam: j + 1 });
      }
    }
    add(
      "course-" + i,
      i === topIndex ? "Reconstructed summit" : `NE level ${i}`,
      z,
      "course",
      {
        course: i,
        gross_m3: below(z) - below(prev),
        basis:
          i === topIndex
            ? "ideal cap, unknown courses"
            : "Petrie VIII · provisional NE",
      },
    );
  }
  let frame = 0;
  return events.map((row, i) => {
    // Preview ticks are screen frames, not estimates of labor or elapsed history.
    const duration = i === 0 ? 0 : row.group === "beam" ? 19 : 3;
    const firstFrame = frame;
    frame += duration;
    return { ...row, step: i, previewStart: firstFrame, previewEnd: frame };
  });
}

// Conceptual external road, rectangular cross-section with vertical retaining sides.
// Subtract the wedge occupied by the pyramid itself. Does not include any lateral apron.
export function ramp(grade, z = roof, width = 12) {
  const run = (z * 100) / grade,
    foot = 115.15 * (1 - z / H) + run;
  return {
    run,
    foot,
    width,
    fill: (width * z * (foot - 115.15)) / 2,
    travel: Math.hypot(z, run),
  };
}

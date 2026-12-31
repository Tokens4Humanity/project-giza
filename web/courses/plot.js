// The picture in courses.html: half the pyramid at true scale, and beside it the thickness of each course.
const plot = (() => {
  const { H, heightOf, halfWidth, returns } = model;
  const px = (v) => +v.toFixed(2);
  const line = (kind, x1, y1, x2, y2) => `<path class="${kind}" d="M${px(x1)} ${px(y1)}L${px(x2)} ${px(y2)}"/>`;
  const text = (x, y, words, anchor = "start", kind = "") =>
    `<text class="${kind}" x="${px(x)}" y="${px(y)}" dy=".35em" text-anchor="${anchor}">${words}</text>`;

  // Pale limestone at half a metre, dark brown at a metre and a half.
  const STOPS = [[0.48, 191, 132, 61], [0.75, 172, 94, 38], [1.05, 136, 60, 26], [1.45, 87, 32, 13]];
  function tone(thick) {
    const i = Math.max(1, STOPS.findIndex(([t]) => t >= thick) + 1 || STOPS.length) - 1;
    const [low, high] = [STOPS[Math.max(0, i - 1)], STOPS[i]];
    const mix = low === high ? 0 : (thick - low[0]) / (high[0] - low[0]);
    return `rgb(${[1, 2, 3].map((c) => Math.round(low[c] + (high[c] - low[c]) * mix)).join()})`;
  }

  // `size` is small (phones), medium (tablets) or wide (the words sit beside the slope).
  function layout(width, tallest, size) {
    const small = size === "small", wide = size === "wide";
    const top = small ? 14 : 22, foot = 34, gap = small ? 9 : 20;
    const axis = width * (small ? 0.63 : wide ? 0.59 : 0.52);
    const labels = small ? 34 : wide ? 130 : 54;
    const scale = Math.min((axis - labels) / halfWidth(0), tallest / H);
    const base = top + H * scale, zero = axis + gap;
    // Room on the right for the longest bar and what is written after it.
    const perMetre = (width - zero - (small ? 28 : wide ? 196 : 128)) / 1.5;
    return { width, small, wide, top, axis, scale, base, zero, perMetre, height: base + foot,
      y: (z) => base - z * scale, reach: (z) => halfWidth(z) * scale };
  }

  function draw(svg, courses, tallest, size) {
    const at = layout(svg.getBoundingClientRect().width, tallest, size);
    const { width, small, wide, top, axis, scale, base, zero, perMetre, y, reach } = at;
    const last = courses.at(-1), measured = courses.slice(1);
    const rise = (c) => c.thick - courses[c.n - 1].thick, peaks = returns(courses).sort((a, b) => rise(b) - rise(a));
    const middle = (c) => y((c.top + c.base) / 2), end = (c) => zero + c.thick * perMetre;
    svg.setAttribute("viewBox", `0 0 ${width} ${at.height}`);
    svg.style.height = at.height + "px";

    const face = `M${px(axis)} ${px(y(last.top))}H${px(axis - reach(last.top))}L${px(axis - reach(0))} ${px(base)}H${px(axis)}z`;
    // Neighbors share the exact same edge, so no hairline opens between them.
    const band = (c, kind, x, w) => `<rect class="${kind}" x="${px(x)}" y="${px(y(c.top))}" width="${px(w)}" height="${px(px(y(c.base)) - px(y(c.top)))}" fill="${tone(c.thick)}"/>`;
    const rule = (m) => line("grid", zero + m * perMetre, top + 20, zero + m * perMetre, base + 6);
    const unit = (m, words) => text(zero + m * perMetre, base + 21, words, "middle");
    // The number sits under its line and the word runs on, clear of "1 m" on a narrow page.
    const longest = text(zero + 1.5 * perMetre - 17, base + 21, "1.5 m thick");
    svg.innerHTML = `<defs>
        <clipPath id="face"><path d="${face}"/></clipPath>
        <clipPath id="under"><rect id="fill" x="0" width="${px(width)}" y="0" height="0"/></clipPath>
      </defs>
      ${small ? rule(1) + unit(1, "1 m thick") : [0.5, 1].map((m) => rule(m) + unit(m, m + " m")).join("") + rule(1.5) + longest}
      ${text(axis, base + 21, "Half the pyramid", "end")}
      <path class="rest" d="${face}"/>
      <path class="joints" d="${measured.map((c) => `M${px(axis - reach(c.top))} ${px(y(c.top))}H${px(axis)}`).join("")}"/>
      <g clip-path="url(#under)"><g clip-path="url(#face)">${measured.map((c) => band(c, "stone", axis - reach(c.base), reach(c.base))).join("")}</g></g>
      ${measured.map((c) => band(c, "bar", zero, c.thick * perMetre)).join("")}
      ${tenths.map((share) => line("tenth", axis - reach(heightOf(share)), y(heightOf(share)), axis, y(heightOf(share)))).join("")}
      <path class="lost" d="M${px(axis - reach(last.top))} ${px(y(last.top))}L${px(axis)} ${px(y(H))}V${px(y(last.top))}"/>
      ${small ? "" : text(axis - 14, y(H) + 1, `Top ${(H - last.top).toFixed(1)} m is lost`, "end")}
      <g id="marks"></g>`;
    const fill = svg.querySelector("#fill"), marks = svg.querySelector("#marks");

    // Where a label can start beside height `at` without covering a neighbouring bar.
    const clearOf = (level, half) => Math.max(...measured.filter((c) => y(c.top) < level + half && y(c.base) > level - half).map(end), zero);

    // Tenths of the volume on the slope. The one under the handle steps aside.
    function scaleMarks(z) {
      const level = y(z), handle = axis - reach(z);
      return tenths.map((share) => {
        const own = y(heightOf(share)), x = axis - reach(heightOf(share)), away = Math.abs(own - level);
        const words = Math.round(share * 100) + "%" + (share === (wide ? 0.1 : 0.9) ? " of volume" : "");
        if (small && (share === 0.2 || share === 0.4 || (away < 18 && away > 4))) return "";
        return away < 22 ? text(Math.min(x, handle) - (small ? 17 : 23), own, words, "end")
          : line("tick", x - 8, own, x - 1, own) + text(x - (small ? 12 : 15), own, words, "end");
      }).join("");
    }
    // Total height, broken at the chosen level and around its own numbers.
    function dimension(z, from) {
      const x = width - 30, level = y(z), tip = y(H);
      const span = (a, b, words) => b - a > 40
        ? line("dim", x, a, x, (a + b) / 2 - 12) + line("dim", x, (a + b) / 2 + 12, x, b) + text(x, (a + b) / 2, words, "middle")
        : line("dim", x, a, x, b);
      return line("level far", from, level, x + 8, level) + span(tip, level, (H - z).toFixed(1) + " m") + span(level, base, z.toFixed(1) + " m")
        + line("dim", x - 8, tip + 7, x + 8, tip - 7) + line("dim", x - 8, base + 7, x + 8, base - 7) + line("level", x - 8, level + 7, x + 8, level - 7);
    }

    // `z` is the level of the line, `chosen` the course it is in, `hovered` a second course to name.
    function show(z, chosen, hovered) {
      const level = y(z), beside = Math.min(base - 10, middle(chosen));
      fill.setAttribute("y", px(level));
      fill.setAttribute("height", px(base - level));
      const taken = [beside];
      let live = line("level", axis - reach(z), level, axis, level) + line("level", zero, level, end(chosen), level);
      const start = small ? end(chosen) + 7 : clearOf(beside, 8) + 12;
      live += `<text class="now" x="${px(start)}" y="${px(beside)}" dy=".35em">${small ? chosen.n : `Course ${chosen.n}<tspan class="size" dx="8">${chosen.thick.toFixed(2)} m</tspan>`}</text>`;
      if (hovered && Math.abs(middle(hovered) - beside) > 17) {
        taken.push(middle(hovered));
        live += `<rect class="peek" x="${px(zero)}" y="${px(y(hovered.top))}" width="${px(end(hovered) - zero)}" height="${px(hovered.thick * scale)}"/>`
          + text(clearOf(middle(hovered), 8) + 12, middle(hovered), `Course ${hovered.n}<tspan dx="6">${hovered.thick.toFixed(2)} m</tspan>`);
      }
      // Numbers for the courses where thick stone returns. The sharpest return wins when two would touch.
      const named = peaks.filter((c) => {
        const free = taken.every((other) => Math.abs(other - middle(c)) >= (small ? 12 : other === beside ? 20 : 15));
        if (free) taken.push(middle(c));
        return free;
      });
      const highest = Math.max(...named.map((c) => c.n));
      for (const c of named) {
        live += text((small ? end(c) - 2 : clearOf(middle(c), 4)) + 8, middle(c) - 2, !small && c.n === highest ? "Course " + c.n : c.n, "start", "peak");
      }
      marks.innerHTML = scaleMarks(z) + live;
      if (wide) marks.insertAdjacentHTML("beforeend", dimension(z, start + marks.querySelector(".now").getComputedTextLength() + 10));
      return { x: axis - reach(z), y: level };
    }
    return { show, small,
      heightAt: (level) => (base - level) / scale,
      onStone: (x, z) => z > 0 && z < last.top && x > axis - reach(z) && x < zero + 1.6 * perMetre };
  }
  const tenths = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => n / 10);
  return { draw };
})();

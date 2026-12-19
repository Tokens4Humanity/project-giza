(() => {
  const D = window.GizaRounds,
    $ = (id) => document.getElementById(id),
    txt = (id, t) => ($(id).textContent = t);
  function el(parent, tag, t, css) {
    let n = document.createElement(tag);
    if (css) n.className = css;
    if (t != null) n.textContent = t;
    parent.append(n);
    return n;
  }
  const local = !!document.querySelector('.top .brand[href="/"]'),
    path = (id) =>
      local
        ? "/" + id
        : {
            lift: "./index.html",
            twin: "./twin.html",
            ideas: "https://github.com/igmarinelli/project-giza/issues",
            modules: "./modules.html",
          }[id];
  $("trail").href = $("learn").href = path("lift");
  $("ideas").href = path("ideas");
  if (!local) txt("ideas", "Discuss on GitHub ↗");
  const drawings = [
    "M10 75H39L199 17H231 M40 75H200V17",
    "M9 74H208Q232 72 208 61L57 40Q34 28 58 27L208 14",
    "M18 75L103 11H143L221 75Z M58 73L115 31L161 31",
    "M17 74H65V58H117V41H165V24H220 M18 61L75 40 M70 44L64 57",
    "M10 72L148 19H186V68 M148 19V10 M173 68H198V49H173Z",
    "M8 62Q20 52 32 62T56 62T80 62T104 62T128 62T152 62T176 62T200 62T224 62 M29 41L53 55H137L160 41Z M53 38V20H119V38Z",
    "M12 74L117 40H160V26H187V13H225 M118 74V40 M182 74V29",
    "M7 74H55L213 19 M117 68L165 51 M165 51V64 M165 51L154 43",
  ];
  let picked = "A",
    rival = "B",
    tab = "teams";
  const version = () => +$("version").value,
    mu = () => +$("friction").value,
    team = (k) => D.teams.find((t) => t.id === k),
    round = (k) => team(k).versions[version()],
    caseFor = (k) =>
      round(k).results.find(
        (c) => c.mu === mu() && c.assist === $("assist").checked,
      );
  function page(name) {
    tab = name;
    for (const b of document.querySelectorAll("[data-page]")) {
      const active = b.dataset.page === name;
      b.setAttribute("aria-pressed", active);
      $(b.dataset.page).hidden = !active;
    }
    if (name === "compare") render();
    if (name === "evidence") atlas();
    const url = new URL(location.href);
    url.hash =
      name === "teams" ? "" : name === "compare" ? picked : "view-" + name;
    try {
      history.replaceState(null, "", url.href);
    } catch {}
  }
  function bring(id) {
    $(id).scrollIntoView({ block: "start" });
  }
  function pick(k, detail) {
    if (rival === k) rival = picked === k ? (k === "A" ? "B" : "A") : picked;
    picked = k;
    page("compare");
    if (detail) {
      bring("teamName");
      $("teamName").focus({ preventScroll: true });
    } else bring("compare");
  }
  function modelName(k) {
    return {
      A: "Straight ramp",
      B: "Outer turn",
      C: "Embedded route",
      D: "Lever stages",
      E: "Counterweight",
      F: "Water assistance",
      G: "Hybrid",
      H: "Open brief",
    }[k];
  }
  D.teams.forEach((t, i) => {
    const b = el($("teamGrid"), "button", null, "teamcard");
    b.id = "team" + t.id;
    b.onclick = () => pick(t.id, true);
    b.innerHTML = `<svg viewBox="0 0 236 85" aria-hidden="true"><path d="M4 75H231 M46 75L117 6L191 75" fill="none" stroke="#557176" stroke-dasharray="3 4"/><path d="${drawings[i]}" fill="none" stroke="${t.id === "F" ? "#93dcff" : "#f6c984"}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="17" cy="16" r="4" fill="#99ddc9"/></svg>`;
    el(b, "small", `${t.id} · ${t.name.toUpperCase()}`);
    el(b, "strong", t.title);
    el(b, "span", t.question);
    el(b, "em", "Inspect proposal →");
    $("filter").add(new Option(`${t.id} · ${t.name}`, t.id));
  });
  for (const b of document.querySelectorAll("[data-page]"))
    b.onclick = () => page(b.dataset.page);
  function datum(k, a) {
    const n = el($(k), "p");
    el(n, "b", a[0].replaceAll("_", " ") + ": ");
    n.append(document.createTextNode(String(a[1])));
  }
  Object.entries(D.benchmark).forEach((a) => datum("rules", a));
  for (const j of D.record) {
    const tr = $("historyRows").insertRow();
    for (const value of [
      j.team,
      j.version,
      j.role,
      j.model,
      j.ended.slice(0, 19).replace("T", " "),
    ])
      tr.insertCell().textContent = value;
  }
  const leg = $("lessonArena");
  let animation;
  function demonstrate(i) {
    leg.hidden = false;
    const a = $("loadMark");
    animation?.cancel();
    const poses = [
      "translate(35px,174px)",
      "translate(177px,174px)",
      "translate(339px,88px)",
    ];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    animation = a.animate(
      [{ transform: poses[i] }, { transform: poses[i + 1] }],
      { duration: reduced ? 1 : 1300, fill: "forwards" },
    );
    txt("leg", i ? "T–002 · THE FIRST RISE" : "T–001 · THE APPROACH");
    txt(
      "demoCopy",
      i
        ? "Now the routes diverge. A long ramp reduces the force but increases work against friction. Compare A and C, then raise friction to 0.30. Which has less room to spare?"
        : "Everyone starts with the same level road. At μ = 0.20, sliding resistance is a fifth of the load’s weight: 4,905 N. Divide by 200 N per person and round up: 25 pullers just to keep moving.",
    );
    txt("demoNext", i ? "Compare A and C →" : "Show the climb →");
    $("demoNext").onclick = () => {
      if (!i) return demonstrate(1);
      $("version").value = 1;
      $("friction").value = 0.2;
      $("assist").checked = true;
      rival = "C";
      pick("A", false);
    };
    bring("intro");
  }
  $("demo").onclick = () => demonstrate(0);
  $("jump").onclick = () => pick(picked, false);
  function describe(k, r) {
    if (r.status === "fails") return r.issues.join(" ");
    if ((k === "C" && !version()) || (k === "E" && !version()))
      return "External ramp fallback; not the assigned approach.";
    if ("EF".includes(k)) return "Only the dry route is scored here.";
    if (k === "G" && $("assist").checked)
      return "The submitted gearing is disputed. See the correction below.";
    return r.status === "conditional"
      ? "This result relies on an unverified multiplier or efficiency."
      : "Force fits the benchmark. Space, reset and throughput remain open.";
  }
  function card(k) {
    const t = team(k),
      r = caseFor(k),
      box = el($("cards"), "div", null, "box"),
      p = round(k).proposal;
    el(box, "small", `${k} / ${t.name.toUpperCase()}`);
    el(box, "h3", p.title);
    el(box, "p", describe(k, r), r.status === "in range" ? "yes" : "warn");
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 410 169");
    svg.setAttribute(
      "aria-label",
      "Unrolled route profile. Distances in meters; height exaggerated.",
    );
    svg.setAttribute("role", "img");
    box.append(svg);
    function mark(tag, attrs, t) {
      const m = document.createElementNS(ns, tag);
      for (const [k, x] of Object.entries(attrs)) m.setAttribute(k, x);
      if (t) m.textContent = t;
      svg.append(m);
      return m;
    }
    const X = (x) => 36 + (344 * x) / 250,
      Y = (y) => 136 - 10.7 * y;
    for (const z of [0, 5, 10]) {
      mark("path", {
        d: `M36 ${Y(z)}H388`,
        stroke: "#445e60",
        "stroke-dasharray": "3 4",
      });
      mark(
        "text",
        { x: 5, y: Y(z) + 4, fill: "#b2c9c9", "font-size": 12 },
        z + "m",
      );
    }
    const pts = [[36, 136]];
    for (const ev of r.events) {
      const pt = [X(ev.x1), Y(ev.z1)];
      mark("line", {
        x1: X(ev.x0),
        y1: Y(ev.z0),
        x2: pt[0],
        y2: pt[1],
        stroke: ev.kind === "lift" ? "#93dcff" : "#ffca7c",
        "stroke-width": 3,
      });
      pts.push(pt);
    }
    for (const [x, y] of pts)
      mark("circle", { cx: x, cy: y, r: 3.5, fill: "#fcf3dc" });
    for (const x of [0, 125, 250])
      mark(
        "text",
        {
          x: X(x),
          y: 160,
          "text-anchor": "middle",
          fill: "#bed1d0",
          "font-size": 12,
        },
        x + " m",
      );
    el(
      box,
      "p",
      "Route unrolled · gold = slide, blue = lift. Height exaggerated.",
      "fine",
    );
    const info = el(box, "div", null, "metric");
    info.textContent =
      r.status === "fails"
        ? "Outside the test"
        : `${r.peak} peak · ${(r.work_J / 1e6).toFixed(3)} MJ`;
    const list = el(box, "ol");
    for (const ev of r.events) {
      const s = p.stages[ev.id - 1];
      const li = el(
        list,
        "li",
        `${ev.name} · ${s.run_m} m along, ${s.rise_m} m up. `,
      );
      el(
        li,
        "span",
        `${ev.crew} pullers${ev.crew > 60 ? " · exceeds cap" : ""}`,
        ev.crew > 60 ? "warn" : "yes",
      );
    }
    if (k !== picked)
      el(box, "button", "Inspect " + k + " instead").onclick = () =>
        pick(k, true);
  }
  function details(title, obj) {
    const wrap = el($("files"), "details");
    el(wrap, "summary", title);
    for (const [k, v] of Object.entries(obj)) {
      el(wrap, "small", k.toUpperCase().replaceAll("_", " "));
      el(wrap, "p", typeof v === "string" ? v : JSON.stringify(v));
    }
  }
  function render() {
    const ref = D.control.find(
      (r) =>
        r.events &&
        r.events[0].pull_N.toFixed(1) === (2500 * 9.81 * mu()).toFixed(1),
    );
    txt(
      "control",
      `At μ = ${mu().toFixed(2)}: ${ref.peak} puller-equivalents · ${(ref.work_J / 1e6).toFixed(3)} MJ. This control is identical for all eight teams. It cannot pick a winner.`,
    );
    $("rows").replaceChildren();
    $("rival").replaceChildren();
    const counts = { "in range": 0, conditional: 0, fails: 0 };
    for (const t of D.teams) {
      const k = t.id,
        r = caseFor(k),
        tr = $("rows").insertRow();
      counts[r.status]++;
      if ([picked, rival].includes(k)) tr.className = "active";
      const b = el(
        tr.insertCell(),
        "button",
        `${k} · ${modelName(k)}${"EF".includes(k) ? " *" : ""}`,
      );
      b.onclick = () => pick(k, true);
      const col = tr.insertCell();
      col.textContent = r.peak;
      const bar = el(col, "span", null, "bar"),
        fill = el(bar, "i");
      fill.style.width = Math.min(100, (100 * r.peak) / 130) + "%";
      if (r.peak > 60) fill.style.background = "#f49572";
      tr.insertCell().textContent = r.run + " m";
      tr.insertCell().textContent =
        r.status === "fails" ? "—" : (r.work_J / 1e6).toFixed(3) + " MJ";
      const status = tr.insertCell();
      status.textContent = r.status;
      status.className = r.status === "in range" ? "yes" : "warn";
      tr.insertCell().textContent = round(k).review.verdict;
      if (k !== picked) $("rival").add(new Option(`${k} · ${t.name}`, k));
    }
    $("rival").value = rival;
    txt(
      "summaryText",
      `${counts["in range"]} in range · ${counts.conditional} conditional · ${counts.fails} outside the test. No full construction plan has passed validation.`,
    );
    txt("teamName", `${picked} vs. ${rival}`);
    $("cards").replaceChildren();
    card(picked);
    card(rival);
    const t = team(picked),
      v = round(picked),
      p = v.proposal;
    txt("recordTitle", `${t.name} · ${v.version}`);
    if (local) $("ideas").href = "/ideas#challenge-" + picked + "-" + v.version;
    txt("check", v.audit);
    txt("needed", t.required);
    txt("prediction", p.prediction);
    txt("falsifier", p.falsifier);
    $("steps").replaceChildren();
    for (const step of p.whole_build) el($("steps"), "li", step);
    $("files").replaceChildren();
    details(
      "Screen inputs · M = force multiplier, η = efficiency",
      Object.fromEntries(
        p.stages.map((s, i) => [
          "Stage " + (i + 1),
          `${s.kind} · ${s.run_m} m horizontal · ${s.rise_m} m rise · M ${s.M} · η ${s.eta} · ${s.mechanism}`,
        ]),
      ),
    );
    details("Independent AI review · unverified", v.review);
    details("Original submission text · not a verified source", {
      concept: p.concept,
      T001_plan: p.T001_plan,
      ...Object.fromEntries(
        p.stages.map((s, i) => ["stage " + (i + 1), s.mechanism]),
      ),
      geometry: p.geometry,
      workforce: p.workforce,
      materials: p.materials,
      energy_reset: p.energy_reset,
      handoff: p.handoff,
      teardown: p.teardown,
      uncertainty: p.uncertainty,
      next_test: p.next_test,
    });
    details(
      "Model provenance",
      Object.fromEntries(
        D.record
          .filter((x) => x.team === picked && v.version === x.version)
          .map((x) => [
            x.role,
            `${x.model} · ${x.ended} · artifact SHA-256 ${x.sha256}`,
          ]),
      ),
    );
  }
  for (const k of ["version", "assist", "friction"]) $(k).onchange = render;
  $("rival").onchange = () => {
    rival = $("rival").value;
    render();
  };
  $("save").onclick = () => {
    const rows = [
      [
        "team",
        "version",
        "mu",
        "claim_mode",
        "status",
        "peak",
        "run_m",
        "rise_m",
        "provisional_input_J",
      ],
    ];
    for (const t of D.teams) {
      const r = caseFor(t.id);
      rows.push([
        t.id,
        round(t.id).version,
        mu(),
        $("assist").checked ? "submitted" : "direct",
        r.status,
        r.peak,
        r.run,
        r.rise,
        r.status === "fails" ? "" : r.work_J,
      ]);
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([rows.map((x) => x.join(",")).join("\r\n")], {
        type: "text/csv",
      }),
    );
    a.download = "KCB-001-T002.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };
  function atlas() {
    const k = $("filter").value,
      q = $("find").value.toLowerCase().trim();
    const matches = (v) =>
      (!k || v.teams.includes(k)) &&
      JSON.stringify(v).toLowerCase().includes(q);
    const entries = D.evidence.filter(matches),
      labs = D.experiments.filter(matches);
    txt(
      "totals",
      `${entries.length} SOURCE RECORDS · ${labs.length} INVESTIGATIONS`,
    );
    $("eList").replaceChildren();
    $("xList").replaceChildren();
    for (const v of [...entries, ...labs]) {
      const n = el(v.claim ? $("eList") : $("xList"), "div", null, "reference");
      el(n, "small", v.id + " · " + (v.kind || v.purpose));
      el(n, "p", v.claim || v.name);
      const link = el(n, "a", (v.locator || "Notebook") + " ↗");
      link.href = v.source;
      link.target = "_blank";
      link.rel = "noreferrer";
      el(n, "span", " · " + v.teams.join(" "), "chip");
    }
  }
  $("find").oninput = atlas;
  $("filter").onchange = atlas;
  $("viewEvidence").onclick = () => {
    $("filter").value = picked;
    $("find").value = "";
    page("evidence");
    bring("evidence");
  };
  const target = location.hash.slice(1).replace(/^view-/, "") || "teams";
  if (/^[A-H]$/.test(target)) pick(target, false);
  else
    page(
      ["compare", "evidence", "archive"].includes(target) ? target : "teams",
    );
})();

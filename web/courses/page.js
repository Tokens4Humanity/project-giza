// Reads the 203 levels from the table on the page, then keeps the words, the picture and the slider on one course.
(() => {
  const get = (id) => document.getElementById(id);
  const courses = model.build(Array.from(document.querySelectorAll("#courses tbody tr"), (row) => row.cells[1].textContent));
  const range = get("range"), stage = get("stage"), svg = get("plot"), grip = get("grip"), play = get("play");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), lead = document.querySelector(".lead");
  const last = courses.at(-1), FILL_MS = 14000;
  let course = courses[+range.value], z = course.top, hovered = null, chosen = false, picture, drawn = 0, timer = 0;

  function show() {
    const { n, thick, doubtful } = course, share = model.percent(model.below(z));
    get("thick").textContent = thick.toFixed(2) + "\u00a0m";
    get("which").textContent = `is the thickness of course\u00a0${n}. ` + (doubtful ? "One of its levels is hard to read. " : "") + (n > 1
      ? `The one below it is ${courses[n - 1].thick.toFixed(2)}\u00a0m.` : `The one above it is ${courses[2].thick.toFixed(2)}\u00a0m.`);
    get("share").textContent = share;
    const handle = picture.show(z, course, hovered);
    grip.style.transform = `translate(${handle.x}px, ${handle.y}px)`;
    range.value = n;
    range.setAttribute("aria-valuetext", `Course ${n}, ${thick.toFixed(2)} metres thick, top at ${course.top.toFixed(1)} metres, ${model.percent(model.below(course.top))} of the volume below${doubtful ? ", one of its levels is hard to read" : ""}`);
  }
  function draw() {
    const width = drawn = svg.getBoundingClientRect().width;
    // style.css lifts the words over the picture where there is room for both.
    const wide = getComputedStyle(lead).position === "absolute";
    const size = wide ? "wide" : width < 560 ? "small" : "medium";
    const tallest = Math.max(440, Math.min(660, innerHeight - (wide ? 232 : 330)));
    picture = plot.draw(svg, courses, tallest, size);
    show();
  }
  function choose(next) {
    if (timer) stop();
    course = next;
    z = course.top;
    chosen = true;
    show();
    label();
  }
  const step = (by) => choose(courses[Math.max(1, Math.min(last.n, course.n + by))]);

  // Equal time for equal volume, so the line crawls at the base and races near the top.
  function stop() {
    cancelAnimationFrame(timer);
    clearTimeout(timer);
    timer = 0;
    label();
  }
  function label() {
    play.setAttribute("aria-pressed", timer > 0);
    get("action").textContent = timer ? "Pause" : z === last.top ? "Fill it again" : "Fill it at a steady rate";
  }
  function start() {
    const full = model.below(last.top);
    let share = chosen && z < last.top ? model.below(z) : 0, before = performance.now();
    chosen = true;
    hovered = null;
    const move = (to) => {
      share = Math.min(full, to);
      z = share === full ? last.top : model.heightOf(share);
      course = model.containing(courses, z);
      show();
      if (share === full) stop();
      return share < full;
    };
    const glide = (now) => {
      const next = share + (now - before) / FILL_MS;
      before = now;
      if (move(next)) timer = requestAnimationFrame(glide);
    };
    // Reduced motion: ten still pictures, one more tenth of the volume in each.
    const hop = () => { if (move(Math.floor(share * 10 + 1.001) / 10)) timer = setTimeout(hop, FILL_MS / 10); };
    move(share);
    timer = calm.matches ? setTimeout(hop, FILL_MS / 20) : requestAnimationFrame(glide);
    label();
  }
  play.addEventListener("click", () => timer ? stop() : start());

  // A mouse drags anywhere on the picture. A finger drags the handle or taps a level, and scrolls elsewhere.
  const place = (event) => {
    const box = svg.getBoundingClientRect();
    return { x: event.clientX - box.left, z: picture.heightAt(event.clientY - box.top) };
  };
  const pick = (event) => choose(model.nearest(courses, place(event).z));
  let dragging = false, touched = null;
  stage.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    if (event.pointerType === "touch" && !grip.contains(event.target)) {
      touched = event.clientY;
      return;
    }
    event.preventDefault();
    dragging = true;
    hovered = null;
    stage.setPointerCapture(event.pointerId);
    range.focus({ preventScroll: true });
    pick(event);
  });
  stage.addEventListener("pointermove", (event) => {
    if (dragging) return pick(event);
    if (event.pointerType !== "mouse" || timer) return;
    const { x, z: level } = place(event);
    const found = picture.onStone(x, level) ? model.containing(courses, level) : null;
    if (found === hovered) return;
    hovered = found;
    show();
  });
  stage.addEventListener("pointerup", (event) => {
    if (!dragging && touched !== null && Math.abs(event.clientY - touched) < 8) pick(event);
    dragging = false;
    touched = null;
  });
  stage.addEventListener("pointercancel", () => { dragging = false; touched = null; });
  stage.addEventListener("pointerleave", () => {
    if (!hovered) return;
    hovered = null;
    show();
  });
  range.addEventListener("input", () => choose(courses[+range.value]));
  range.addEventListener("keydown", (event) => {
    const by = { PageUp: 10, PageDown: -10 }[event.key];
    if (!by) return;
    event.preventDefault();
    step(by);
  });

  // The phone menu works as on the homepage.
  const menu = document.querySelector(".menu"), nav = get("nav");
  document.documentElement.classList.add("enhanced");
  menu.hidden = false;
  const openMenu = (open) => menu.setAttribute("aria-expanded", nav.classList.toggle("active", open));
  menu.addEventListener("click", () => openMenu(!nav.classList.contains("active")));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !nav.classList.contains("active")) return;
    openMenu(false);
    menu.focus();
  });

  addEventListener("resize", draw);
  // A new scrollbar changes the width without a resize event.
  new ResizeObserver(() => { if (svg.getBoundingClientRect().width !== drawn) requestAnimationFrame(draw); }).observe(stage);
  document.fonts.ready.then(draw);
  draw();
  label();
})();

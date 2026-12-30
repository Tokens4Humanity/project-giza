// SPDX-License-Identifier: Apache-2.0
// Opens web/courses.html in a real Chrome and uses it the way a visitor would.
// No package to install: node experiments/course-levels/test_page.mjs [folder for screenshots]
// Set CHROME to the path of the browser if it is not found.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch, serve } from "./browser.mjs";

const shots = process.argv[2];
const site = await serve(new URL("../../web/", import.meta.url));
const browser = await launch();
const tests = [];
const test = (name, view, run) => tests.push({ name, view, run });
const desktop = { width: 1280, height: 800 };
const phone = { width: 390, height: 844, touch: true };

// What a visitor and a screen reader get, read back from the page.
const state = (page) => page.evaluate(`({
  n: Number(document.getElementById("range").value),
  thick: document.getElementById("thick").textContent.replace("\u00a0", " "),
  share: document.getElementById("share").textContent,
  text: document.querySelector(".lead").innerText.replace(/\\s+/g, " "),
  spoken: document.getElementById("range").getAttribute("aria-valuetext"),
  playing: document.getElementById("play").getAttribute("aria-pressed") === "true",
})`);
const middle = (page, selector) => page.evaluate(`(() => {
  const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, width: b.width, height: b.height };
})()`);
// Screen position of a level. The first bar starts at the pavement and the last one ends 138.48 m up.
const levelY = async (page, metres) => {
  const [foot, top] = await page.evaluate(`(() => {
    const bars = [...document.querySelectorAll("#plot .bar")].map((bar) => bar.getBoundingClientRect());
    return [bars[0].bottom, bars.at(-1).top];
  })()`);
  return foot + (top - foot) * metres / 138.48;
};

test("opens on course 35 with thickness first", desktop, async (page) => {
  const s = await state(page);
  assert.equal(s.n, 35);
  assert.equal(s.thick, "1.26 m");
  assert.equal(s.share, "50%");
  assert.match(s.text, /1\.26 m .*The one below it is 0\.67 m.* 50% .*natural rock/);
  assert.match(s.spoken, /^Course 35, 1\.26 metres thick, top at 30\.2 metres, 50% of the volume below/);
});

test("a mouse drag sets the course at the pointer, up to the last one measured", desktop, async (page) => {
  const grip = await middle(page, "#grip");
  // Course 101 ends 78.5 m up and has 90% of the volume below it. It is 33.5 in = 0.85 m thick.
  await page.drag(grip, { x: grip.x + 40, y: await levelY(page, 78.5) });
  let s = await state(page);
  assert.equal(s.n, 101);
  assert.equal(s.share, "90%");
  assert.equal(s.thick, "0.85 m");
  await page.drag(await middle(page, "#grip"), { x: grip.x, y: -200 });
  s = await state(page);
  assert.equal(s.n, 203);
  assert.equal(s.share, "99.98%");
});

test("the keyboard reaches every course and stops at both ends", desktop, async (page) => {
  await page.evaluate(`document.getElementById("play").focus()`);
  await page.key("Tab");
  assert.equal(await page.evaluate("document.activeElement.id"), "range");
  const seen = [];
  for (const key of ["ArrowUp", "ArrowRight", "ArrowDown", "PageUp", "PageDown", "Home", "ArrowDown", "End", "ArrowUp"]) {
    await page.key(key);
    seen.push((await state(page)).n);
  }
  assert.deepEqual(seen, [36, 37, 36, 46, 36, 1, 1, 203, 203]);
});

test("words, slider and picture agree with the table for every course", desktop, async (page) => {
  const rows = await page.evaluate(`[...document.querySelectorAll("tbody tr")].map((row) => {
    const range = document.getElementById("range"), [n, , top, thick, , below] = [...row.cells].map((c) => c.textContent);
    range.value = n;
    range.dispatchEvent(new Event("input", { bubbles: true }));
    const bar = document.querySelectorAll("#plot .bar")[n - 1].getBoundingClientRect();
    return { n, top: +top, thick: +thick, below: parseFloat(below), share: parseFloat(document.getElementById("share").textContent),
      shown: document.getElementById("thick").innerText.replace("\u00a0", " "), spoken: range.getAttribute("aria-valuetext"), bar: { y: bar.top, w: bar.width, h: bar.height } };
  })`);
  assert.equal(rows.length, 203);
  // One scale for all bars: 146.6 m tall and the same length for every metre of thickness.
  const [perMetre, first] = [rows[0].bar.w / 1.48844, rows[0]];
  const height = (first.bar.y - rows[202].bar.y) / (138.476 - 1.488);
  for (const { n, top, thick, below, share, shown, spoken, bar } of rows) {
    assert.equal(shown, thick.toFixed(2) + " m");
    assert.ok(spoken.startsWith(`Course ${n}, ${shown.slice(0, -2)} metres thick`), spoken);
    assert.ok(Math.abs(Number(spoken.match(/top at ([\d.]+)/)[1]) - top) <= 0.056, spoken);
    assert.ok(Math.abs(share - below) <= 0.56, `course ${n}: ${share} and ${below}`);
    assert.ok(Math.abs(bar.w / perMetre - thick) < 0.01, `length of bar ${n}`);
    assert.ok(Math.abs(bar.h / height - thick) < 0.02, `height of bar ${n}`);
    assert.ok(Math.abs((first.bar.y - bar.y) / height + 1.488 - top) < 0.02, `place of bar ${n}`);
  }
});

test("a thickness that rests on a doubtful level says so", desktop, async (page) => {
  const doubtful = await page.evaluate(`[...document.querySelectorAll("tbody tr")].map((row) => row.cells[0].textContent).filter((n) => {
    const range = document.getElementById("range");
    range.value = n;
    range.dispatchEvent(new Event("input", { bubbles: true }));
    const words = [document.querySelector(".lead").innerText, range.getAttribute("aria-valuetext")].filter((t) => t.includes("hard to read"));
    if (words.length === 1) throw new Error("course " + n + " says so in one place only");
    return words.length;
  }).join()`);
  // Levels 74, 105, 121, 135, 137 and 157 are doubtful. Each one bounds two courses.
  assert.equal(doubtful, "74,75,105,106,121,122,135,136,137,138,157,158");
});

test("equal time gives equal volume, and pause holds the level", desktop, async (page) => {
  await page.click("#play");
  const samples = [];
  for (let i = 0; i < 5; i++) {
    await page.wait(900);
    samples.push(await page.evaluate(`[performance.now(), parseFloat(document.getElementById("share").textContent)]`));
  }
  const rates = samples.slice(1).map(([t, v], i) => (v - samples[i][1]) / (t - samples[i][0]) * 1000);
  for (const rate of rates) assert.ok(Math.abs(rate - 100 / 14) < 1.6, `points a second: ${rates}`);
  await page.click("#play");
  const held = await state(page);
  await page.wait(400);
  assert.equal(held.playing, false);
  assert.deepEqual(await state(page), held);
});

test("playing ends at the last measured course", desktop, async (page) => {
  await page.evaluate(`document.getElementById("range").focus()`);
  await page.key("End");
  for (let i = 0; i < 9; i++) await page.key("PageDown");
  await page.click("#play");
  await page.wait(3500);
  const s = await state(page);
  assert.equal(s.playing, false);
  assert.equal(s.n, 203);
});

test("with reduced motion the level moves in still steps", { ...desktop, calm: true }, async (page) => {
  await page.click("#play");
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    seen.add((await state(page)).n);
    await page.wait(100);
  }
  await page.click("#play");
  assert.ok(seen.size >= 2 && seen.size <= 4, `courses shown in 3 s: ${[...seen]}`);
});

test("a finger drags the handle, taps a level and still scrolls the page", phone, async (page) => {
  const grip = await middle(page, "#grip");
  assert.ok(grip.width >= 40 && grip.height >= 40, "handle is a full touch target");
  await page.swipe(grip, { x: grip.x, y: await levelY(page, 78.5) });
  assert.equal((await state(page)).n, 101);
  assert.equal(await page.evaluate("scrollY"), 0);
  const plot = await middle(page, "#plot");
  await page.tap({ x: plot.x, y: await levelY(page, 30.2) });
  assert.equal((await state(page)).n, 35);
  await page.swipe({ x: plot.x, y: plot.y + 60 }, { x: plot.x, y: plot.y - 200 });
  await page.wait(300);
  assert.ok(await page.evaluate("scrollY") > 50, "page did not scroll");
  assert.equal((await state(page)).n, 35);
});

test("the table opens from the keyboard and keeps the missing corner blank", desktop, async (page) => {
  await page.evaluate(`document.querySelector("details summary").focus()`);
  await page.key("Enter");
  assert.equal(await page.evaluate(`document.querySelector("details").open`), true);
  const [last, all] = await page.evaluate(`(() => {
    const rows = [...document.querySelectorAll("tbody tr")].map((r) => [...r.cells].map((c) => c.innerText));
    return [rows.at(-1), rows.length];
  })()`);
  assert.equal(all, 203);
  assert.equal(last[4], "not given");
});

test("a screen reader gets one named slider and no loose chart text", desktop, async (page) => {
  const nodes = await page.accessibility();
  const sliders = nodes.filter((n) => n.role === "slider");
  assert.equal(sliders.length, 1);
  assert.equal(sliders[0].name, "Course");
  assert.ok(!nodes.some((n) => n.name === "Half the pyramid"), "chart labels are exposed");
  assert.ok(nodes.some((n) => n.role === "heading" && n.level === 1));
});

test("without scripts the words, the source and the table remain and nothing overlaps", { ...desktop, scripts: false }, async (page) => {
  await page.click("details summary");
  const { parts, overlap } = await page.evaluate(`(() => {
    const parts = ["h1", "#thick", "#share", "#play", "#grip", "figcaption", "tbody tr:last-child"].map((s) => [s, document.querySelector(s).getBoundingClientRect()]);
    const [lead, caption] = [".lead", "figcaption"].map((s) => document.querySelector(s).getBoundingClientRect());
    return { parts: parts.filter(([, b]) => b.height).map(([s]) => s), overlap: lead.bottom - caption.top };
  })()`);
  // No dead button, no loose handle.
  assert.deepEqual(parts, ["h1", "#thick", "#share", "figcaption", "tbody tr:last-child"]);
  assert.ok(overlap <= 0, `overlap of ${overlap} px`);
});

test("the words keep clear of the source while the picture is missing", { ...desktop, block: ["*/courses/page.js"] }, async (page) => {
  page.errors.length = 0;
  const { overlap, grip } = await page.evaluate(`(() => {
    const [lead, caption, grip] = [".lead", "figcaption", "#grip"].map((s) => document.querySelector(s).getBoundingClientRect());
    return { overlap: lead.bottom - caption.top, grip: grip.height };
  })()`);
  assert.ok(overlap <= 0, `overlap of ${overlap} px`);
  assert.equal(grip, 0, "a loose handle");
});

test("Escape closes the phone menu and returns to its button", phone, async (page) => {
  const open = () => page.evaluate(`[document.getElementById("nav").offsetHeight > 0, document.querySelector(".menu").getAttribute("aria-expanded"), document.activeElement.className]`);
  await page.tap(await middle(page, ".menu"));
  assert.deepEqual((await open()).slice(0, 2), [true, "true"]);
  await page.evaluate(`document.querySelector("#nav a").focus()`);
  await page.key("Escape");
  assert.deepEqual(await open(), [false, "false", "menu"]);
});

test("the picture follows the window without errors", desktop, async (page) => {
  await page.evaluate(`{ window.trouble = []; addEventListener("error", (event) => trouble.push(event.message)); }`);
  // The last step narrows the page alone, as a new scrollbar does.
  for (const [width, height] of [[900, 700], [1280, 800], [390, 844], [1280, 800], []]) {
    await (width ? page.resize(width, height) : page.evaluate(`document.body.style.paddingRight = "60px"`));
    await page.wait(200);
    const [drawn, room] = await page.evaluate(`[+document.getElementById("plot").getAttribute("viewBox").split(" ")[2], document.getElementById("stage").clientWidth]`);
    assert.ok(Math.abs(drawn - room) < 1, `${drawn} drawn in ${room} px`);
  }
  assert.deepEqual(await page.evaluate("trouble"), []);
});

for (const width of [320, 390, 640, 768, 1024, 1280, 1600]) {
  test(`nothing overflows or collides at ${width} px`, { width, height: 844, touch: width < 800 }, async (page) => {
    // The first and last courses, and three whose names come close to a marked one.
    for (const course of [35, 1, 101, 128, 203]) {
      await page.evaluate(`{ const range = document.getElementById("range"); range.value = ${course}; range.dispatchEvent(new Event("input", { bubbles: true })); }`);
      const { over, hits } = await page.evaluate(`(() => {
        const label = (el) => el.id || el.textContent.trim().slice(0, 24);
        const items = [...document.querySelectorAll("#plot text"), ...document.querySelectorAll("h1, .fact strong, .fact span, #play")]
          .filter((el) => el.textContent.trim()).map((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const b = (el.id === "play" ? el : range).getBoundingClientRect();
            return { name: label(el), l: b.left, r: b.right, t: b.top + 2, b: b.bottom - 2, el };
          });
        const hits = [];
        for (const [i, a] of items.entries()) {
          if (a.l < -0.5 || a.r > innerWidth + 0.5) hits.push([a.name, "outside the window"]);
          for (const c of items.slice(i + 1)) {
            if (a.el.contains(c.el) || c.el.contains(a.el)) continue;
            if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) hits.push([a.name, c.name]);
          }
        }
        return { over: document.documentElement.scrollWidth - innerWidth, hits };
      })()`);
      assert.ok(over <= 0, `sideways scroll of ${over} px`);
      assert.deepEqual(hits, [], `at course ${course}`);
    }
  });
}

test("the two volume pages link to each other and reach the same share", desktop, async (page) => {
  assert.ok(await page.evaluate(`!!document.querySelector('main a[href="lift.html"]')`));
  await page.open(site.url + "lift.html");
  assert.ok(await page.evaluate(`!!document.querySelector('main a[href="./courses.html"]')`));
  await page.evaluate(`new Promise((ready) => { const look = () => document.getElementById("lesson") ? ready() : setTimeout(look, 30); look(); })`);
  // Half the height on both pages: 1 - (1/2) cubed = 87.5%.
  await page.evaluate(`(() => { const h = document.getElementById("height"); h.value = 50; h.dispatchEvent(new Event("input")); })()`);
  assert.equal(await page.evaluate(`document.getElementById("volume").textContent`), "87.50%");
});

let failed = 0;
if (shots) await mkdir(shots, { recursive: true });
for (const { name, view, run } of tests) {
  const page = await browser.page(view);
  try {
    await page.open(site.url + "courses.html");
    await run(page);
    assert.deepEqual(page.errors, [], "errors in the console");
    console.log("ok    " + name);
  } catch (error) {
    failed++;
    console.log("FAIL  " + name + "\n      " + String(error.message).replace(/\n/g, "\n      "));
  }
  if (shots) await writeFile(`${shots}/${name.replace(/[^a-z0-9]+/gi, "-")}.png`, await page.screenshot());
  await page.close();
}
console.log(`${tests.length - failed} of ${tests.length} passed in ${browser.version}`);
await browser.close();
await site.close();
process.exitCode = failed ? 1 : 0;

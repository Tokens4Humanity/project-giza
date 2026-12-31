// SPDX-License-Identifier: Apache-2.0
// Worked examples for web/courses/model.js. Run node experiments/course-levels/test_model.cjs
const assert = require("node:assert/strict");
const m = require("../../web/courses/model.js");
const near = (a, b, gap = 1e-4) => assert.ok(Math.abs(a - b) <= gap, `${a} is not ${b}`);

// Three courses of 50, 20 and 40 inches: tops at 1.27, 1.778 and 2.794 m.
const three = m.build([50, 70, 110]);
near(three[1].top, 1.27);
near(three[2].thick, 0.508);
near(three[3].thick, 1.016);
near(three[3].base, 1.778);

// One doubtful level bounds two courses. Plain numbers are never doubtful.
assert.deepEqual(m.build(["50.0", "70.0 ?", "110.0", "120.0"]).filter((c) => c.doubtful).map((c) => c.n), [2, 3]);
near(m.build(["50.0", "70.0 ?"])[2].thick, 0.508);
assert.ok(!three.some((c) => c.doubtful));

// Halfway up, one eighth of the volume is left. At the base there is none below, at the tip all of it.
assert.equal(m.below(m.H / 2), 0.875);
assert.equal(m.below(0), 0);
assert.equal(m.below(m.H), 1);
near(m.halfWidth(m.H / 2), 230.3 / 4);
// Half of the volume: 1 - cube root of 0.5 = 0.2063 of the height, 30.24 m.
near(m.heightOf(0.5), 30.2435);
// Ten equal parts get taller toward the top: the last one starts at 1 - cube root of 0.1.
near(m.heightOf(0.9), 146.6 * 0.535841, 1e-3);

// The nearest top wins, the pavement is not a course and nothing lies above the last one.
assert.equal(m.nearest(three, 1.4).n, 1);
assert.equal(m.nearest(three, 1.6).n, 2);
assert.equal(m.nearest(three, -5).n, 1);
assert.equal(m.nearest(three, 90).n, 3);
assert.equal(m.containing(three, 1.4).n, 2);
assert.equal(m.containing(three, 90).n, 3);

// 40 inches after 20 is a return of 51 cm. The first course has nothing below it to compare.
assert.deepEqual(m.returns(three).map((c) => c.n), [3]);
assert.deepEqual(m.returns(three, 0.6), []);

// The measured courses end below the tip, so they must never read 100%.
assert.equal(m.percent(0.49892), "50%");
assert.equal(m.percent(0.9931), "99.3%");
assert.equal(m.percent(0.99983), "99.98%");
assert.equal(m.percent(0), "0%");
console.log("Course model: worked examples passed");

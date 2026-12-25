import { loads } from './loads.mjs';
import assert from 'node:assert/strict';
const eq = (a, b) => assert(Math.abs(a - b) < 1e-7);
let n = 0;
for (let d = 5; d <= 20; d++)
  for (let y = 2; y <= 16; y++) {
    const v = loads(0.05 * y, d / 10);
    n++;
    eq(v.ropeTorque, 1176);
    eq(v.upper - v.lower, v.force);
    eq(v.lower * v.depth, v.force * v.h);
    eq(v.total, v.force * (1 + (2 * v.h) / v.depth));
    assert(v.total > loads(v.h, v.depth + 0.1).total);
  }
eq(loads(0.15, 1).moment / loads(0.6, 1).moment, 0.25);
eq(loads(0, 1).total, 7350);
eq(loads(0.15, 1).moment, 1102.5);
eq(loads(0.6, 1).total, 16170);
eq(loads(0.15, 1).total, 9555);
assert.throws(() => loads(0.15, 0));
console.log(n, 'force and moment balances verified');

// node scripts/check-motion.mjs : the camera never jumps in position or speed, never enters the globe, and progress alone decides every value.
import assert from 'node:assert/strict';
import { P, SCENES, makeCamera, headAt, shapeAt, skyAt, sunAt, dot, norm } from '../src/timeline.js';

const N = 20000, deg = 180 / Math.PI;
for (const phone of [false, true]) {
  const cam = makeCamera(phone), f = (i) => cam(i / N), d = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
  const view = (c) => norm(c.look.map((v, k) => v - c.pos[k]));
  let top = 0, low = Infinity, minAlt = Infinity, turn = 0, jump = 0;
  const speed = [];
  for (let i = 0; i < N; i += 1) { const a = f(i), b = f(i + 1); speed.push(d(a.pos, b.pos) * N); minAlt = Math.min(minAlt, Math.hypot(...a.pos) - 1); turn = Math.max(turn, Math.acos(Math.min(1, dot(view(a), view(b)))) * deg * N); }
  for (let i = 1; i < N; i += 1) jump = Math.max(jump, Math.abs(speed[i] - speed[i - 1]));
  top = Math.max(...speed); low = Math.min(...speed);
  console.log(phone ? 'phone  ' : 'desktop', { topSpeed: +top.toFixed(2), slowest: +low.toFixed(3), biggestStepInSpeed: +jump.toFixed(4), lowestAltitude: +minAlt.toFixed(3), fastestTurnDegPerScreen: +(turn / SCENES.reduce((n, s) => n + s.len, 0)).toFixed(1) });
  assert(minAlt > 0.06, 'camera too low'); assert(low > 0, 'camera stops dead'); assert(jump < top * 0.01, 'speed jumps');
  for (let s = 2; s <= 8; s += 1) { // across each scene border, finely
    const e = 1e-5, p = P(s), v = (x) => cam(x + e).pos.map((q, k) => (q - cam(x - e).pos[k]) / (2 * e));
    assert(d(cam(p - 1e-9).pos, cam(p + 1e-9).pos) < 1e-6, `position jump at scene ${s}`);
    const gap = d(v(p - 2e-5), v(p + 2e-5)); assert(gap < top * 0.005, `speed jump at scene ${s}: ${gap}`);
  }
}
const once = [...Array(500)].map((_, i) => JSON.stringify([headAt(i / 499), shapeAt(i / 499), skyAt(i / 499), sunAt(i / 499)]));
const back = [...Array(500)].map((_, i) => 499 - i).map((i) => JSON.stringify([headAt(i / 499), shapeAt(i / 499), skyAt(i / 499), sunAt(i / 499)])).reverse();
assert.deepEqual(once, back);
console.log('motion checks passed');

// The film as data: every value here is a pure function of progress p (0 to 1).
// No DOM and no three.js, so scripts/check-motion.mjs can run it in Node.

export const PLACES = {
  chalus: [36.655, 51.42], kl: [3.139, 101.687],
  cities: [[1.352, 103.82], [-33.869, 151.209], [35.676, 139.65], [12.972, 77.595], [37.567, 126.978], [50.11, 8.682], [51.507, -0.128], [48.857, 2.352]],
  frankfurt: [50.11, 8.682],
};

// Scroll length of each scene, in viewports.
export const SCENES = [
  { id: 'dusk', len: 1.1 }, { id: 'chalus', len: 1.3 }, { id: 'move', len: 2.4 }, { id: 'kuala-lumpur', len: 1.7 },
  { id: 'account', len: 2.2 }, { id: 'cities', len: 3.2 }, { id: 'building', len: 4.2 }, { id: 'sunrise', len: 3 },
];
const total = SCENES.reduce((n, s) => n + s.len, 0);
const starts = SCENES.map((_, i) => SCENES.slice(0, i).reduce((n, s) => n + s.len, 0) / total);
// P(3, 0.5) is the middle of scene 3. Scenes count from 1, as in the brief.
export const P = (scene, f = 0) => starts[scene - 1] + (SCENES[scene - 1].len / total) * f;
export const TOTAL_SCREENS = total;

const DEG = Math.PI / 180;
export const geo = ([lat, lng], alt = 0) => {
  const a = lat * DEG, b = lng * DEG, r = 1 + alt;
  return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)];
};
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

// Natural cubic spline: position, speed and acceleration are all continuous.
export function spline(xs, ys) {
  const n = xs.length, h = [], m = new Array(n).fill(0), c = new Array(n).fill(0), d = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i += 1) h[i] = xs[i + 1] - xs[i];
  for (let i = 1; i < n - 1; i += 1) {
    const k = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1];
    c[i] = h[i] / k;
    d[i] = (6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]) - h[i - 1] * d[i - 1]) / k;
  }
  for (let i = n - 2; i > 0; i -= 1) m[i] = d[i] - c[i] * m[i + 1];
  return (x) => {
    const v = clamp(x, xs[0], xs[n - 1]);
    let i = 0;
    while (i < n - 2 && v > xs[i + 1]) i += 1;
    const a = (xs[i + 1] - v) / h[i], b = (v - xs[i]) / h[i];
    return a * ys[i] + b * ys[i + 1] + (((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h[i] ** 2) / 6;
  };
}

// A value that rests on its keys and eases between them.
export const track = (keys) => (p) => {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (p < keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * smooth(keys[i - 1][0], keys[i][0], p);
  }
  return keys[keys.length - 1][1];
};

// A point beside the line's level stretch past Kuala Lumpur: distance along it, distance to the side, altitude.
const beside = (s, off, alt) => {
  const K0 = geo(PLACES.kl), H0 = norm(cross(cross(geo(PLACES.chalus), K0), K0)), S0 = norm(cross(K0, H0));
  const on = K0.map((v, i) => v * Math.cos(s) + H0[i] * Math.sin(s));
  const d = norm(on.map((v, i) => v * Math.cos(off) - S0[i] * Math.sin(off)));
  return [Math.asin(d[1]) / DEG, Math.atan2(d[0], d[2]) / DEG, alt];
};
// The same for the last leg: u runs 0 at Kuala Lumpur to 1 at Frankfurt, side is towards the south.
const west = (u, off, alt) => {
  const a = geo(PLACES.kl), b = geo(PLACES.frankfurt), w = Math.acos(dot(a, b)) * u, n = norm(cross(a, b)), h = cross(n, a);
  const d = norm(a.map((v, i) => (v * Math.cos(w) + h[i] * Math.sin(w)) * Math.cos(off) + n[i] * Math.sin(off)));
  return [Math.asin(d[1]) / DEG, Math.atan2(d[0], d[2]) / DEG, alt];
};
// Camera keys: [scene, fraction], where it is (lat, lng, altitude in Earth radii),
// what it looks at, the lens, and how far the frame is shifted (fractions of half
// a screen) to leave clear sky for type. `phone` overrides for portrait screens.
export const CAMERA = [
  { at: [1, 0], pos: [23.5, 71, 0.34], look: [39, 50, 0.0], fov: 34, shift: [0.16, -0.36], phone: { look: [38, 52, 0], fov: 46, shift: [0.0, 0.2] } },
  { at: [1, 0.7], pos: [24.6, 68, 0.31], look: [39.3, 50, 0.0], fov: 34, shift: [0.16, -0.34], phone: { look: [38.4, 52, 0], fov: 46, shift: [0.0, 0.22] } },
  { at: [2, 0.35], pos: [34.0, 52.6, 0.1], look: [38.3, 51.3, 0.0], fov: 42, shift: [0.16, -0.16], phone: { pos: [33, 53.4, 0.17], look: [38.4, 51.2, 0], fov: 46, shift: [0.05, 0.42] } },
  { at: [2, 0.8], pos: [33.6, 53.4, 0.1], look: [38.0, 52, 0.0], fov: 42, shift: [0.16, -0.16], phone: { pos: [32.4, 54.4, 0.17], look: [38, 52, 0], fov: 46, shift: [0.05, 0.42] } },
  { at: [3, 0.2], pos: [25, 60, 0.17], look: [30, 68, 0.02], fov: 40, shift: [0.05, -0.18], phone: { fov: 54, shift: [0, 0.4] } },
  { at: [3, 0.5], pos: [13, 72, 0.2], look: [19, 83, 0.02], fov: 40, shift: [0.05, -0.32], phone: { fov: 54, shift: [0, 0.4] } },
  { at: [3, 0.8], pos: [0, 87, 0.2], look: [7, 98, 0.02], fov: 40, shift: [0.05, -0.32], phone: { fov: 54, shift: [0, 0.4] } },
  { at: [4, 0.25], pos: beside(0.10, 0.24, 0.15), look: beside(0.13, 0, 0.05), fov: 38, shift: [0, -0.36], phone: { fov: 54, shift: [0, 0.25] } },
  { at: [4, 0.8], pos: beside(0.16, 0.24, 0.14), look: beside(0.19, 0, 0.05), fov: 38, shift: [0, -0.36], phone: { fov: 54, shift: [0, 0.25] } },
  { at: [5, 0.25], pos: beside(0.36, 0.17, 0.092), look: beside(0.39, 0, 0.056), fov: 38, shift: [0, -0.24], phone: { fov: 54, shift: [0, 0.3] } },
  { at: [5, 0.68], pos: beside(0.42, 0.17, 0.1), look: beside(0.45, 0, 0.05), fov: 38, shift: [0, -0.2], phone: { fov: 54, shift: [0, 0.3] } },
  { at: [5, 0.95], pos: beside(0.4, 0.2, 0.19), look: beside(0.4, 0.03, 0.02), fov: 38, shift: [0, -0.12], phone: { fov: 54, shift: [0, 0.3] } },
  { at: [6, 0.14], pos: [-8, 102, 0.8], look: [3, 101, 0], up: 'north', fov: 37, shift: [0.2, -0.06], phone: { pos: [-8, 102, 1.0], fov: 48, shift: [0, 0.4] } },
  { at: [6, 0.32], pos: [17, 74, 2.15], look: [17, 73, 0], up: 'north', fov: 40, shift: [0.44, 0], phone: { pos: [17, 74, 4.1], look: [17, 73, 0], fov: 46, shift: [0, 0.32] } },
  { at: [6, 0.64], pos: [21, 69, 2.2], look: [21, 69, 0], up: 'north', fov: 40, shift: [0.46, 0], phone: { pos: [21, 69, 4.2], look: [21, 69, 0], fov: 46, shift: [0, 0.32] } },
  { at: [6, 0.95], pos: [23, 67, 2.2], look: [23, 68, 0], up: 'north', fov: 40, shift: [0.46, 0], phone: { pos: [23, 67, 4.2], look: [23, 68, 0], fov: 46, shift: [0, 0.32] } },
  { at: [7, 0.22], pos: [2, 84, 0.9], look: [26, 82, 0.1], fov: 38, shift: [0, -0.42], phone: { fov: 50, shift: [0, -0.5] } },
  { at: [7, 0.5], pos: [0, 87, 0.82], look: [28, 84, 0.14], fov: 38, shift: [0, -0.5], phone: { fov: 50, shift: [0, -0.6] } },
  { at: [7, 0.8], pos: [-1, 89, 0.75], look: [30, 86, 0.2], fov: 38, shift: [0, -0.5], phone: { fov: 50, shift: [0, -0.76] } },
  { at: [8, 0.1], pos: west(0.06, 0.34, 0.42), look: west(0.2, 0, 0.03), fov: 38, shift: [0, -0.2], phone: { pos: west(0.06, 0.36, 0.5), look: west(0.15, 0, 0.03), fov: 50, shift: [0, -0.16] } },
  { at: [8, 0.28], pos: west(0.4, 0.3, 0.3), look: west(0.46, 0.02, 0.03), fov: 40, shift: [0, -0.2], phone: { look: west(0.4, 0, 0.03), fov: 50, shift: [0, -0.16] } },
  { at: [8, 0.48], pos: west(0.88, 0.24, 0.2), look: west(0.84, 0, 0.02), fov: 40, shift: [0, -0.3], phone: { fov: 52, shift: [0, -0.4] } },
  { at: [8, 0.72], pos: west(1.09, 0.13, 0.12), look: west(0.965, 0.0, 0.01), fov: 40, shift: [0.04, -0.42], phone: { fov: 52, shift: [0, -0.5] } },
  { at: [8, 1], pos: west(1.1, 0.125, 0.115), look: west(0.97, 0.0, 0.01), fov: 40, shift: [0.04, -0.42], phone: { fov: 52, shift: [0, -0.5] } },
];

export function makeCamera(phone, keys = CAMERA) {
  const k = keys.map((key) => ({ ...key, ...(phone ? key.phone : null) }));
  const xs = k.map((q) => P(...q.at));
  const dirs = k.map((q) => geo(q.pos)), looks = k.map((q) => geo(q.look, q.look[2]));
  const axis = (list) => [0, 1, 2].map((i) => spline(xs, list.map((v) => v[i])));
  const dir = axis(dirs), look = axis(looks), north = spline(xs, k.map((q) => (q.up ? 1 : 0)));
  const alt = spline(xs, k.map((q) => Math.log(q.pos[2]))), fov = spline(xs, k.map((q) => q.fov));
  const sx = spline(xs, k.map((q) => q.shift[0])), sy = spline(xs, k.map((q) => q.shift[1]));
  return (p) => {
    const up = norm(dir.map((f) => f(p))), altitude = Math.exp(alt(p));
    const n = clamp(north(p), 0, 1);
    return { pos: up.map((v) => v * (1 + altitude)), up: norm([up[0] * (1 - n), up[1] * (1 - n) + n, up[2] * (1 - n)]), altitude, look: look.map((f) => f(p)), fov: fov(p), shift: [sx(p), sy(p)] };
  };
}

// The sun: latitude and longitude of the point directly beneath it. It only ever moves west.
const sunLng = track([[P(1), -26.5], [P(2, 0.9), -38], [P(3, 0.75), -100], [P(7, 0.95), -125], [P(8, 0.8), -266], [1, -267]]);
const sunLat = track([[P(1), -17], [P(7, 0.9), -12], [P(8, 0.8), -4], [1, -4]]);
export const sunAt = (p) => geo([sunLat(p), sunLng(p)]);
// 0 dusk, 1 night, 2 first light, 3 morning.
export const skyAt = track([[P(2, 0.6), 0], [P(3, 0.7), 1], [P(8, 0.22), 1], [P(8, 0.52), 2], [P(8, 0.76), 3]]);

// The line. `head` is how much of it is drawn; `shape` is which form it holds:
// 0 the journey, 1 eight cities, 2 the Job Agent wiring, 3 the stroke under the product,
// 4 the first stretch towards Europe, 5 the whole of it.
export const headAt = track([[P(1), 0.05], [P(2, 0.85), 0.08], [P(3, 0.86), 0.5], [P(4, 0.12), 0.51], [P(4, 0.72), 0.74], [P(5, 0.02), 0.77], [P(5, 0.8), 0.95], [P(6, 0), 0.97], [P(6, 0.14), 1], [1, 1]]);
export const shapeAt = track([[P(6, 0.02), 0], [P(6, 0.28), 1], [P(7, 0), 1], [P(7, 0.17), 2], [P(7, 0.51), 2], [P(7, 0.62), 3], [P(7, 0.87), 3], [P(8, 0.06), 4], [P(8, 0.62), 5], [1, 5]]);
// The wires close up into one before they fold away.
export const bulgeAt = track([[P(7, 0.47), 1], [P(7, 0.53), 0]]);
// Eight strands are drawn finer than one.
export const widthAt = track([[P(6, 0), 1], [P(6, 0.25), 0.62], [P(7, 0.02), 0.62], [P(7, 0.17), 0.3], [P(7, 0.47), 0.3], [P(7, 0.56), 0.8], [P(8, 0.1), 1]]);
// Job Agent's signal, as a share of the wiring. It waits at the approval step (0.5).
export const signalAt = track([[P(7, 0.17), 0], [P(7, 0.29), 0.5], [P(7, 0.4), 0.5], [P(7, 0.48), 1]]);
// The braid relaxes while it is out of frame, so the fan opens from a clean line.
export const relaxAt = track([[P(5, 0.45), 0], [P(5, 0.95), 1]]);
export const kmAt = (p) => Math.round(6337 * clamp((headAt(p) - 0.08) / 0.418));

// Line geometry: STRANDS strands of POINTS points for every shape that lives on the globe.
export const STRANDS = 8, POINTS = 260;
const slerp = (a, b, t) => {
  const w = Math.acos(clamp(dot(a, b), -1, 1));
  const s = Math.sin(w);
  return a.map((v, i) => (Math.sin((1 - t) * w) * v + Math.sin(t * w) * b[i]) / s);
};
const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
const BASE = 0.002;
const A = geo(PLACES.chalus), K = geo(PLACES.kl), F = geo(PLACES.frankfurt);
const heading = norm(cross(cross(A, K), K)); // direction of travel on arrival in Kuala Lumpur

export const journeyPoint = (t, strand, braid = 1) => {
  if (t <= 0.5) {
    const u = t * 2;
    return slerp(A, K, u).map((v) => v * (1 + BASE + 0.05 * Math.sin(Math.PI * u) ** 2));
  }
  const u = (t - 0.5) * 2, s = u * 0.62; // 0.62 rad past Kuala Lumpur, at altitude
  const up = norm(K.map((v, i) => v * Math.cos(s) + heading[i] * Math.sin(s)));
  const side = norm(cross(K, heading));
  const r = 1 + BASE + 0.055 * smooth(0, 0.34, u);
  const open = smooth(0.06, 0.16, u) * (1 - smooth(0.4, 0.5, u)) * 0.017 * braid;
  const turn = u * Math.PI * 2 * 5.5 + (strand < STRANDS / 2 ? 0 : Math.PI);
  return up.map((v, i) => v * (r + open * Math.sin(turn)) + side[i] * open * Math.cos(turn));
};
export const citiesPoint = (t, strand) => {
  if (t <= 0.5) return journeyPoint(t, strand, 0);
  const u = (t - 0.5) * 2, C = geo(PLACES.cities[strand]), w = angle(K, C);
  return slerp(K, C, u).map((v) => v * (1 + BASE + (0.02 + 0.075 * w) * Math.sin(Math.PI * u)));
};
// Kuala Lumpur to Europe, ending short of Frankfurt.
const SHORT = 0.968;
export const westPoint = (t, reach) => {
  const u = t * reach * SHORT;
  return slerp(K, F, u).map((v) => v * (1 + BASE + 0.02 * Math.sin(Math.PI * Math.min(1, u)) ** 2 + 0.007 * smooth(0.6, 0.95, u)));
};

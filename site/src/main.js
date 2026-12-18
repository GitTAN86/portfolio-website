import './live.js'; // first: it may replace the words before anything reads them
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SCENES, P, clamp, smooth, skyAt, signalAt, kmAt, STRANDS } from './timeline.js';
import { buildType } from './type.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const canvas = $('#film'), film = $('.film'), nav = $('.nav'), foot = $('.foot'), approveBtn = $('[data-approve]'), km = $('[data-km]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)'), portrait = matchMedia('(max-aspect-ratio: 1/1)');
const query = new URLSearchParams(location.search);

let mode = 'loading', scene = null, type = null;
let target = 0, p = 0, intro = 0, approvedAt = null, approved = 0, raf = 0, last = 0, dirty = true;

// ---- scroll: native, always. Lenis only carries the visitor along when they follow an anchor.
const lenis = new Lenis({ smoothWheel: false, syncTouch: false, autoRaf: false });
const goTo = (progress, immediate) => {
  const y = progress * ScrollTrigger.maxScroll(window);
  if (immediate || mode === 'still') window.scrollTo({ top: y, behavior: 'instant' }); else { lenis.scrollTo(y, { duration: 2.4, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) }); wake(); }
};
$$('[data-end], [data-start]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault(); goTo(a.hasAttribute('data-end') ? 1 : 0);
  if (a.hasAttribute('data-end')) $('#t8').focus({ preventScroll: true });
}));

// ---- everything on screen that is not the canvas, as a function of progress
function applyType(v) {
  type.tl.time(v);
  type.beats.forEach((b) => b.el.classList.toggle('is-on', v >= b.start && v < b.end + b.out));
  foot.classList.toggle('is-on', v > P(8, 0.86));
  km.textContent = kmAt(v).toLocaleString(root.lang);
  // The name and links change ink as the sky turns light, and step out for the moment neither would read.
  const sky = skyAt(v), gap = clamp(Math.abs(sky - 2.25) / 0.1 - 1);
  root.classList.toggle('is-morning', sky > 2.25);
  nav.style.opacity = gap; film.style.setProperty('--scrim', 0.92 * clamp(2.1 - sky)); film.style.setProperty('--roles', 0.85 * smooth(P(5, 0.02), P(5, 0.14), v) * (1 - smooth(P(5, 0.78), P(5, 0.86), v))); film.style.setProperty('--ground', 1 - smooth(P(6, 0.93), P(7, 0.1), v));
  if (v < P(7, 0.1) && approvedAt !== null) resetApproval();
  const passed = signalAt(v) > 0.55 || approvedAt !== null;
  syncApproval(passed);
}
const approveText = approveBtn.textContent, kmText = km.textContent;
function syncApproval(done) {
  if (done === approveBtn.hasAttribute('aria-disabled')) return;
  if (done) approveBtn.setAttribute('aria-disabled', 'true'); else approveBtn.removeAttribute('aria-disabled');
  approveBtn.textContent = done ? approveBtn.dataset.done : approveText;
}
function resetApproval() { approvedAt = null; approved = 0; }
approveBtn.addEventListener('click', () => { if (approveBtn.hasAttribute('aria-disabled')) return; if (mode === 'still') { syncApproval(true); return; } approvedAt = performance.now(); applyType(p); wake(); });

// ---- the loop: runs only while something is still moving
function frame(now) {
  raf = 0;
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
  lenis.raf(now);
  const was = p;
  p += (target - p) * (1 - Math.exp(-dt * 7.5)); // settles in about half a second at any frame rate
  if (Math.abs(target - p) < 0.00002) p = target;
  if (intro < 1) intro = Math.min(1, intro + dt / 2.2);
  if (approvedAt !== null && approved < 1) { const t = clamp((now - approvedAt) / 1500); approved = t * t * (3 - 2 * t); dirty = true; }
  if (p !== was || dirty || intro < 1) {
    applyType(p);
    scene.render(p, { intro: 1 - (1 - intro) ** 3, approved });
    measure(dt); dirty = false;
  }
  if (p !== target || intro < 1 || (approvedAt !== null && approved < 1) || lenis.isScrolling === 'smooth') wake();
}
function wake() { if (mode === 'live' && !raf && !document.hidden) { if (performance.now() - last > 200) last = performance.now(); raf = requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else { dirty = true; wake(); } });

// Lower the pixel ratio when frames run long.
let slow = 0, seen = 0;
function measure(dt) {
  seen += 1; if (seen < 20) return;
  slow = slow * 0.94 + (dt > 0.021 ? 0.06 : 0);
  if (slow > 0.5 && scene.dpr > 1) { const r = Math.max(1, scene.dpr - 0.25); scene.resize(film.clientWidth, film.clientHeight, r); slow = 0; seen = 0; dirty = true; }
}

// ---- shapes that follow the page: the wiring runs through its labels, the frame runs round the product
function layoutShapes() {
  const w = film.clientWidth, h = film.clientHeight, at = (x, y) => [(x / w) * 2 - 1, 1 - (y / h) * 2, 0, 0];
  const stage = $('#building .stage').getBoundingClientRect(), rel = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top - stage.top, r: r.right, b: r.bottom - stage.top }; };
  const nodes = $$('[data-node]').map((n) => { const r = rel(n); return [(r.l + r.r) / 2, r.t]; });
  const vertical = Math.abs(nodes[4][0] - nodes[0][0]) < Math.abs(nodes[4][1] - nodes[0][1]), spread = vertical ? 15 : 22, over = w * 0.08;
  // Six stretches: in from one edge of the screen, through the five stations, out of the other.
  const ends = vertical ? [[-over, nodes[0][1] - 52], [w + over, nodes[4][1] + 52]] : [[-over, nodes[0][1]], [w + over, nodes[4][1]]];
  const stops = [ends[0], ...nodes, ends[1]];
  const bend = (a, b, c, k) => [0, 1].map((j) => (1 - k) ** 2 * a[j] + 2 * k * (1 - k) * b[j] + k * k * c[j]);
  scene.setShape(2, (t, s) => {
    const f = Math.min(5.9999, t * 6), i = Math.floor(f), k = f - i, inner = i > 0 && i < 5;
    const off = inner ? ((s - (STRANDS - 1) / 2) / ((STRANDS - 1) / 2)) * spread * Math.sin(Math.PI * k) ** 2 : 0;
    const a = stops[i], c = stops[i + 1], corner = i === 0 ? [c[0], a[1]] : i === 5 ? [a[0], c[1]] : [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const [nx, ny] = at(...bend(a, corner, c, k));
    return vertical ? [nx, ny, (off / w) * 2, 0] : [nx, ny, 0, (-off / h) * 2];
  });
  const btn = approveBtn.getBoundingClientRect();
  scene.setWait(0.5 - ((vertical ? btn.height / (2 * (nodes[4][1] - nodes[0][1])) : btn.width / (2 * (nodes[4][0] - nodes[0][0]))) + 0.012) * (4 / 6));
  // Under the product: one long stroke, rising a little as it crosses.
  const box = rel($('.shot')), y = box.b + (vertical ? 13 : 20), drop = vertical ? 0 : 46, long = (Math.hypot(w, h) * 1.2 - w) / 2; // long enough to reach past every edge while it turns
  scene.setShape(3, (t) => { const x = -long + t * (w + 2 * long), k = clamp(x / Math.max(1, box.l)); return at(x, y + drop * (1 - k * k * (3 - 2 * k))); });
}

// ---- the still film: the page lays itself out over one frame per scene, and only the pictures fade
function goStill() {
  if (mode === 'still') return;
  mode = 'still'; cancelAnimationFrame(raf); raf = 0;
  const here = P(1) < p && SCENES.findLast((_, i) => p >= P(i + 1));
  type?.destroy(); type = null; progress.kill();
  root.classList.remove('is-live', 'is-morning'); root.classList.add('is-still');
  nav.removeAttribute('style'); km.textContent = kmText; resetApproval(); syncApproval(false);
  const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } }), { rootMargin: '25% 0px' });
  $$('.scene').forEach((s) => { s.classList.add('keep-motion'); seen.observe(s); });
  if (here) document.getElementById(here.id).scrollIntoView({ behavior: 'instant' });
}

function rebuild() {
  if (mode === 'still') return;
  const keep = p;
  type?.destroy();
  type = buildType();
  ScrollTrigger.refresh(); ScrollTrigger.update();
  if (mode === 'live') layoutShapes();
  applyType(keep); dirty = true; wake();
}

async function goLive() {
  try {
    const { createScene } = await import('./scene.js');
    scene = createScene(canvas, { phone: portrait.matches, width: film.clientWidth, height: film.clientHeight, base: root.lang === 'en' ? './' : '../' });
  } catch { goStill(); return; }
  const fit = () => scene.resize(film.clientWidth, film.clientHeight, Math.min(2, devicePixelRatio || 1));
  fit();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); goStill(); });
  try { await Promise.all([scene.ready, document.fonts.ready]); } catch { goStill(); return; }
  if (mode === 'still') return;
  mode = 'live'; p = target;
  if (target > 0.01) intro = 1;
  layoutShapes(); applyType(p);
  scene.render(p, { intro: 0 });
  requestAnimationFrame(() => { root.classList.add('is-live'); wake(); });
  let width = film.clientWidth, timer = 0;
  addEventListener('resize', () => { fit(); dirty = true; wake(); clearTimeout(timer); timer = setTimeout(() => { if (width !== film.clientWidth) { width = film.clientWidth; rebuild(); } else layoutShapes(); dirty = true; wake(); }, 160); });
  portrait.addEventListener('change', () => scene.setPhone(portrait.matches));
  scene.sharpen(() => { dirty = true; wake(); }).then(() => root.classList.add('is-sharp')).catch(() => {}); // the sharper maps are a bonus
}

// ---- start
type = buildType();
// Progress is read from the page itself, so a change of layout can never leave it stale.
const onScroll = () => { target = clamp(window.scrollY / Math.max(1, ScrollTrigger.maxScroll(window))); if (mode === 'live') wake(); else if (type) { p = target; applyType(p); } };
const progress = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: onScroll, onRefresh: onScroll });
ScrollTrigger.addEventListener('scrollEnd', onScroll);
applyType(0);
root.classList.add('is-ready');
// Changing language keeps the visitor's place in the story.
const place = sessionStorage.getItem('place'); sessionStorage.removeItem('place');
$$('.langs a').forEach((a) => a.addEventListener('click', () => sessionStorage.setItem('place', window.scrollY / Math.max(1, ScrollTrigger.maxScroll(window)))));
// Keyboard: a focused control brings its own scene into view.
document.addEventListener('focusin', (e) => {
  if (!type) return;
  const beat = e.target.closest?.('[data-beat]'), found = beat && type.beats.find((b) => b.el === beat);
  if (found && !beat.classList.contains('is-on') && e.target.matches(':focus-visible')) goTo(found.focus, true);
});
document.fonts.ready.then(() => { if (mode !== 'live') rebuild(); });
reduced.addEventListener('change', () => { if (reduced.matches) goStill(); });
const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
if (reduced.matches || query.has('still') || !hasGL()) goStill(); else goLive();
if (place) goTo(+place, true);

// For scripts/capture.mjs and the motion checks: hold the film on any frame.
if (query.has('film')) window.film = { P, SCENES, get p() { return p; }, get mode() { return mode; }, get scene() { return scene; }, hold(v, opts) { target = p = v; intro = 1; applyType(v); scene.render(v, { intro: 1, ...opts }); scene.gl.finish(); } };

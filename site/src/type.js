// The type's part of the master timeline. Built from data-beat="in,out" (fractions of the scene),
// data-line (headline, arrives by masked line) and data-fade (everything else, opacity only).
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { P, TOTAL_SCREENS } from './timeline.js';

gsap.registerPlugin(SplitText);
const show = (n) => Math.round(n).toLocaleString(document.documentElement.lang);
const screens = (n) => n / TOTAL_SCREENS; // a length in viewports of scroll, as progress

export function buildType() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const splits = [], beats = [];
  document.querySelectorAll('[data-beat]').forEach((beat) => {
    const n = +beat.closest('[data-scene]').dataset.scene, [a, b] = beat.dataset.beat.split(',').map(Number);
    const start = a === 0 ? -1 : P(n, a), end = b > 1 ? 2 : P(n, b);
    const own = (sel) => [...(beat.matches(sel) ? [beat] : []), ...beat.querySelectorAll(sel)];
    beats.push({ el: beat, start, end, out: screens(0.16), focus: a === 0 ? 0 : b > 1 ? 1 : start + (end - start) * 0.5 });
    if (start >= 0) {
      own('[data-line]').forEach((el) => {
        const at = start + screens(0.06) * (+el.dataset.line || 0);
        const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
        split.masks.forEach((m) => m.classList.add('line-mask'));
        splits.push(split);
        tl.fromTo(split.lines, { yPercent: 118 }, { yPercent: 0, duration: screens(0.3), ease: 'power3.out', stagger: screens(0.05) }, at);
      });
      own('[data-fade]').forEach((el) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: screens(0.18) }, start + screens(0.08) + screens(0.06) * (+el.dataset.fade || 0)));
    }
    if (end < 1) tl.fromTo(beat, { opacity: 1 }, { opacity: 0, duration: screens(0.16), immediateRender: false }, end);
    own('[data-count]').forEach((el) => {
      const [from, to] = el.dataset.count.split(',').map(Number), v = { n: from };
      tl.fromTo(v, { n: from }, { n: to, duration: (end - start) * 0.45, ease: 'power2.out', onUpdate: () => { el.textContent = show(v.n); } }, start + screens(0.06));
    });
  });
  tl.fromTo('.foot', { opacity: 0 }, { opacity: 1, duration: screens(0.14) }, P(8, 0.86));
  tl.set({}, {}, 1); // exactly one unit long: time is progress
  return {
    tl, beats,
    destroy() {
      tl.revert(); splits.forEach((s) => s.revert());
      document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = show(el.dataset.count.split(',')[1]); }); // never leave a counter part-way
    },
  };
}

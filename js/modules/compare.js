/* Before/after slider. The "before" photo is revealed by two opposite
   translations (outer mask + inner counter-move), so each frame only
   changes transforms: no clip-path, no layout, no repaint. */
import { $, clamp, hasGsap, reduceMotion } from './dom.js';
import { t, onLangChange } from './i18n.js';

export function initCompare() {
  const ba = $('#ba');
  const before = $('.ba-before', ba), inner = $('.ba-before-inner', ba), handle = $('.ba-handle', ba);
  const range = $('.ba-range', ba);
  let pos = 50, touched = false, demo = null, glide = null, dragging = false;

  const render = () => {
    before.style.transform = `translate3d(${pos - 100}%,0,0)`;
    inner.style.transform = `translate3d(${100 - pos}%,0,0)`;
    handle.style.transform = `translate3d(${pos}%,0,0)`;
  };
  const setPos = (v) => {
    pos = clamp(v, 0, 100);
    render();
    range.value = pos;
    range.setAttribute('aria-valuetext', t('ba_value').replace('{n}', Math.round(pos)));
  };
  const fromX = (x) => { const r = ba.getBoundingClientRect(); setPos(((x - r.left) / r.width) * 100); };
  const takeOver = () => { touched = true; demo?.kill(); demo = null; };

  ba.addEventListener('pointerdown', (e) => {
    takeOver(); dragging = true; ba.classList.add('is-drag');
    ba.setPointerCapture(e.pointerId);
    if (hasGsap() && !reduceMotion) {
      // the handle glides to the press point, then follows the pointer 1:1
      const r = ba.getBoundingClientRect(), o = { v: pos };
      glide = window.gsap.to(o, { v: ((e.clientX - r.left) / r.width) * 100, duration: 0.35, ease: 'power3.out', onUpdate: () => setPos(o.v) });
    } else fromX(e.clientX);
  });
  ba.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    glide?.kill(); glide = null;
    fromX(e.clientX);
  });
  const end = (e) => { dragging = false; ba.classList.remove('is-drag'); try { ba.releasePointerCapture(e.pointerId); } catch (_) {} };
  ba.addEventListener('pointerup', end);
  ba.addEventListener('pointercancel', end);
  range.addEventListener('input', () => { takeOver(); setPos(parseFloat(range.value)); });
  onLangChange(() => setPos(pos));
  setPos(50);

  /** A short sweep the first time the slider comes into view. */
  function playDemo() {
    if (touched || !hasGsap() || reduceMotion) return;
    const o = { v: 50 };
    demo = window.gsap.timeline({ onComplete: () => { demo = null; } })
      .to(o, { v: 82, duration: 1.2, ease: 'power2.inOut', onUpdate: () => setPos(o.v) })
      .to(o, { v: 18, duration: 1.5, ease: 'power2.inOut', onUpdate: () => setPos(o.v) })
      .to(o, { v: 50, duration: 1.0, ease: 'power2.inOut', onUpdate: () => setPos(o.v) });
  }
  return { playDemo, element: ba };
}

/* "Drag" cursor over draggable areas (mouse/trackpad only).
   Follows the pointer with a light spring; moves with transform only. */
import { $, $$, finePointer, reduceMotion, root } from './dom.js';

export function initCursor() {
  if (!finePointer || reduceMotion) return;
  root.classList.add('has-cursor');
  const cursor = $('.cursor');
  let x = 0, y = 0, tx = 0, ty = 0, inside = false, raf = 0;

  const loop = () => {
    x += (tx - x) * 0.24; y += (ty - y) * 0.24;
    cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(loop) : 0;
  };
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });

  $$('.drag-zone').forEach((zone) => {
    zone.addEventListener('pointerenter', (e) => { x = tx = e.clientX; y = ty = e.clientY; inside = true; cursor.classList.add('is-on'); });
    zone.addEventListener('pointerleave', () => { inside = false; cursor.classList.remove('is-on'); });
    zone.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  });
  addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  // controls inside a drag zone get the normal pointer back
  $$('.viewer-ui').forEach((ui) => {
    ui.addEventListener('pointerenter', () => cursor.classList.remove('is-on'));
    ui.addEventListener('pointerleave', () => { if (inside) cursor.classList.add('is-on'); });
  });
}

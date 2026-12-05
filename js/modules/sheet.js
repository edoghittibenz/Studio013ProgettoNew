/* Mobile navigation in the thumb zone: a bottom dock (Menu / Call / Quote)
   and a bottom sheet that can be dragged down to close. */
import { $, $$ } from './dom.js';
import { stopScroll, startScroll } from './smooth.js';

let sheet, panel, trigger, lastFocus = null;

export function closeSheet() {
  if (!sheet || sheet.hidden || !sheet.classList.contains('is-open')) return;
  sheet.classList.remove('is-open');
  trigger.setAttribute('aria-expanded', 'false');
  startScroll();
  const done = () => { sheet.hidden = true; sheet.style.removeProperty('--drag'); };
  panel.addEventListener('transitionend', done, { once: true });
  setTimeout(done, 600); // fallback if transitions are disabled
  lastFocus?.focus({ preventScroll: true });
}

function openSheet() {
  lastFocus = document.activeElement;
  sheet.hidden = false;
  void panel.offsetHeight; // commit the closed state so the slide-in animates
  sheet.classList.add('is-open');
  trigger.setAttribute('aria-expanded', 'true');
  stopScroll();
  $('.sheet-nav a', sheet)?.focus({ preventScroll: true });
}

export function initSheet() {
  sheet = $('#sheet'); panel = $('.sheet-panel', sheet); trigger = $('#dock-menu');
  const dock = $('.dock');
  trigger.addEventListener('click', () => (sheet.classList.contains('is-open') ? closeSheet() : openSheet()));
  $$('[data-sheet-close]', sheet).forEach((el) => el.addEventListener('click', closeSheet));
  $$('[data-lang]', sheet).forEach((b) => b.addEventListener('click', () => setTimeout(closeSheet, 180)));

  // Escape closes; Tab stays inside the open sheet
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    const f = $$('a, button', panel).filter((el) => el.offsetParent !== null);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // drag the grip/header down to dismiss
  let startY = 0, dy = 0, dragging = false;
  const grabZone = [$('.sheet-grip', sheet), $('.sheet-head', sheet)];
  grabZone.forEach((z) => z.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true; startY = e.clientY; dy = 0; sheet.classList.add('is-dragging');
    z.setPointerCapture(e.pointerId);
  }));
  grabZone.forEach((z) => z.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.setProperty('--drag', dy + 'px');
  }));
  const release = () => {
    if (!dragging) return;
    dragging = false; sheet.classList.remove('is-dragging');
    if (dy > 90) closeSheet(); else sheet.style.setProperty('--drag', '0px');
  };
  grabZone.forEach((z) => { z.addEventListener('pointerup', release); z.addEventListener('pointercancel', release); });

  // the dock slides in once the page has settled; the quote button shows where you are
  const showDock = () => dock.classList.add('is-on');
  if (document.documentElement.classList.contains('js-intro')) setTimeout(showDock, 3200); else requestAnimationFrame(showDock);
  // while typing, the virtual keyboard would cover the field: the dock steps aside
  const fields = 'input:not([type=radio]):not([type=checkbox]), textarea, select';
  document.addEventListener('focusin', (e) => { if (e.target.matches?.(fields)) dock.classList.add('is-typing'); });
  document.addEventListener('focusout', (e) => { if (e.target.matches?.(fields)) dock.classList.remove('is-typing'); });
  window.visualViewport?.addEventListener('resize', () => {
    const keyboard = window.visualViewport.height < window.innerHeight * 0.75;
    dock.classList.toggle('is-typing', keyboard && document.activeElement?.matches?.(fields));
  });

  const quote = $('#preventivo'), cta = $('.dock-cta');
  new IntersectionObserver(([en]) => cta.classList.toggle('is-here', en.isIntersecting), { threshold: 0.15 }).observe(quote);

}

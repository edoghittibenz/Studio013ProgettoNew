/* Smooth scrolling (Lenis, optional) and anchor navigation.
   Pinned sections live inside a ScrollTrigger pin-spacer: anchors
   scroll to the spacer so the section starts at its first frame. */
import { $$, reduceMotion, hasGsap } from './dom.js';

let lenis = null;
export const getLenis = () => lenis;
export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();

export function initSmooth() {
  if (!reduceMotion && window.Lenis && hasGsap()) {
    lenis = new window.Lenis({ duration: 1.1, easing: (x) => 1 - Math.pow(1 - x, 3.4), smoothWheel: true });
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => lenis.raf(time * 1000));
    window.gsap.ticker.lagSmoothing(0);
  }
  return lenis;
}

export function scrollToTarget(target, { offset = -72 } = {}) {
  const el = target && target.parentElement?.classList.contains('pin-spacer') ? target.parentElement : target;
  if (lenis) lenis.scrollTo(el || 0, { offset: el ? offset : 0, duration: 1.3 });
  else if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

/** Every in-page link goes through the same scroll; hooks let menus close first. */
export function initAnchors(beforeNavigate = () => {}) {
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id.length > 1 ? document.querySelector(id) : null;
    if (!target && id !== '#top') return;
    e.preventDefault();
    beforeNavigate();
    scrollToTarget(target, { offset: id === '#preventivo' ? 0 : -72 });
  }));
}

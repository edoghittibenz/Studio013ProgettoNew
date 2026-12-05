/* Header: transparent over the hero, a floating capsule afterwards.
   Hides while scrolling down, returns on the slightest scroll up,
   and marks the link of the section in view. */
import { $, $$ } from './dom.js';

export function initHeader() {
  const header = $('.site-header');
  const hero = $('.hero');
  let lastY = window.scrollY, ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const pastHero = y > hero.offsetHeight * 0.72 - 80;
    header.classList.toggle('is-solid', y > 24);   // the hero is white: the capsule appears as soon as you move
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (goingDown && y > hero.offsetHeight) header.classList.add('is-hidden');
    else if (goingUp || !pastHero) header.classList.remove('is-hidden');
    lastY = y;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  // keep the header visible while keyboard focus is inside it
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  // current-section highlight
  const links = $$('.header-nav a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const link = map.get(en.target.id);
      if (link && en.isIntersecting) links.forEach((l) => l.classList.toggle('is-current', l === link));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

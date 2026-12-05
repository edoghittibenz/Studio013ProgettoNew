/* Opening sequence: the logo's square draws itself like a stand footprint inside
   the hero frame, the stand photo fades in inside it, then the square opens to fill the frame.
   The opening is a scale mask (outer scale + inverse inner scale), so the
   whole sequence runs on transform/opacity. */
import { $, root, reduceMotion } from './dom.js';
import { stopScroll, startScroll } from './smooth.js';

export function runIntro() {
  const { gsap, ScrollTrigger } = window;
  const mask = $('.hero-mask'), inner = $('.hero-img');
  const frame = $('.intro-frame'), rect = $('.intro-frame rect');
  const header = $('.site-header');

  return new Promise((resolve) => {
    if (!root.classList.contains('js-intro')) { resolve(); return; }
    window.__introStarted = true;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    stopScroll();

    // the square is already centred by CSS (42vmin): read it, never move it
    const W = mask.offsetWidth || innerWidth, H = mask.offsetHeight || innerHeight;
    const s = frame.getBoundingClientRect().width;

    // k: 0 = square window, 1 = full screen.  z: photo zoom inside the window.
    const st = { k: 0, z: 1.3 };
    const apply = () => {
      const sx = s / W + (1 - s / W) * st.k, sy = s / H + (1 - s / H) * st.k;
      mask.style.transform = `scale(${sx},${sy})`;
      inner.style.transform = `scale(${st.z / sx},${st.z / sy})`;
    };
    apply();

    gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: () => {
        root.classList.remove('js-intro');
        mask.style.transform = ''; inner.style.transform = '';
        gsap.set(['.hero-title .line > span', '.hero-foot', '.hero-caption', header, mask, frame], { clearProps: 'all' });
        startScroll();
        ScrollTrigger.refresh();
        resolve();
      },
    })
      .to(rect, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' })
      .to(mask, { opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.2')
      .add('open', '+=0.1')
      .to(st, { k: 1, duration: 1.25, onUpdate: apply }, 'open')
      .to(st, { z: 1, duration: 1.6, ease: 'power3.out', onUpdate: apply }, 'open')
      .to(frame, { opacity: 0, duration: 0.45, ease: 'power2.out' }, 'open')
      .to('.hero-title .line > span', { y: 0, yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 'open+=0.6')
      .fromTo('.hero-foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 'open+=1')
      .to([header, '.hero-caption'], { opacity: 1, duration: 0.8, ease: 'power2.out' }, 'open+=1.1');
  });
}

/** Light parallax as the hero scrolls away (transform/opacity). */
export function heroParallax() {
  if (reduceMotion) return;
  const { gsap } = window;
  gsap.to('.hero-img img', { yPercent: 6, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

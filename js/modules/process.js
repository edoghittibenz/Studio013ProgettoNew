/* "Come nasce uno stand": pinned on desktop. Plan → live 3D model → finished
   stand. Each frame is revealed by a translate mask (outer up, inner down),
   the 3D model only renders while it can be seen. Frames wait at 102%, not
   100%, so sub-pixel rounding never shows a hairline of the next frame. */
import { $, $$ } from './dom.js';
import { pauseViewer } from './viewer.js';

export function initProcessMotion(mm) {
  const { gsap } = window;
  // pinned only where the whole section fits in the window; otherwise it scrolls like the rest
  mm.add('(min-width: 64rem) and (min-height: 42rem) and (prefers-reduced-motion: no-preference)', () => {
    const sec = $('.process'); sec.classList.add('is-pinned');
    const steps = $$('.step', sec), frames = $$('.pm', sec);
    const innerOf = (f) => $('.pm-inner', f);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: sec, start: 'top top', end: '+=260%', pin: true, scrub: 0.8, anticipatePin: 1,
        onUpdate: ({ progress: p }) => {
          const k = p < 0.3 ? 0 : p < 0.66 ? 1 : 2;
          steps.forEach((s, i) => s.classList.toggle('is-active', i === k));
          pauseViewer(p < 0.2 || p > 0.86);
        },
      },
    });
    tl.to('.process-bar span', { scaleX: 1, ease: 'none', duration: 3 }, 0)
      .fromTo(innerOf(frames[0]), { scale: 1 }, { scale: 1.05, ease: 'none', duration: 1 }, 0)
      // step 2: the live 3D model slides up over the plan
      .fromTo(frames[1], { yPercent: 102 }, { yPercent: 0, ease: 'power3.inOut', duration: 0.7, immediateRender: true }, 0.7)
      .fromTo(innerOf(frames[1]), { yPercent: -102 }, { yPercent: 0, ease: 'power3.inOut', duration: 0.7, immediateRender: true }, 0.7)
      // step 3: the finished stand
      .fromTo(frames[2], { yPercent: 102 }, { yPercent: 0, ease: 'power3.inOut', duration: 0.7, immediateRender: true }, 1.95)
      .fromTo(innerOf(frames[2]), { yPercent: -102, scale: 1.12 }, { yPercent: 0, scale: 1, ease: 'power3.inOut', duration: 0.9, immediateRender: true }, 1.95);
    pauseViewer(true);

    return () => {
      sec.classList.remove('is-pinned'); pauseViewer(false);
      gsap.set([...frames, ...frames.map(innerOf)], { clearProps: 'transform' });
      steps.forEach((s, i) => s.classList.toggle('is-active', i === 0));
    };
  });
}

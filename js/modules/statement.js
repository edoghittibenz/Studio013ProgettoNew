/* Statement: words light up in reading order as the paragraph scrolls by
   (opacity only). Re-split when the language changes. */
import { $, $$, esc } from './dom.js';
import { onLangChange } from './i18n.js';

export function initStatementMotion() {
  const { gsap } = window;
  const el = $('.statement-text');
  let tween = null;
  const build = () => {
    tween?.scrollTrigger?.kill(); tween?.kill();
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
    tween = gsap.fromTo($$('.w', el), { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: 0.6 },
    });
  };
  build();
  onLangChange(build);
}

/* Image skeletons and scroll reveals.
   - .skeleton > img : shimmer until the image has decoded, then a soft fade-in
   - [data-reveal]   : fades/translates in once (transform + opacity only) */
import { $$, reduceMotion } from './dom.js';

export function markWhenLoaded(img) {
  const box = img.parentElement;
  const done = () => box.classList.add('is-loaded');
  if (img.complete && img.naturalWidth) { done(); return; }
  img.addEventListener('load', () => (img.decode ? img.decode().catch(() => {}).then(done) : done()), { once: true });
  img.addEventListener('error', done, { once: true });
}

export function initSkeletons(scope = document) {
  $$('.skeleton > img', scope).forEach(markWhenLoaded);
}

export function initReveal() {
  const items = $$('[data-reveal]');
  if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => io.observe(el));
}

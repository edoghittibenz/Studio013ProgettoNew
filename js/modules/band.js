/* Photographic band: the photo drifts slightly inside its frame while it crosses
   the screen (transform only). */
export function initBandMotion() {
  const { gsap } = window;
  const img = document.querySelector('.band-img img');
  if (!img) return;
  gsap.fromTo(img, { yPercent: -3.5, scale: 1.09 }, {
    yPercent: 3.5, scale: 1.09, ease: 'none',
    scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true },
  });
}

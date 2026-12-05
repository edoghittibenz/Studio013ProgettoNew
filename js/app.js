/* =====================================================================
   Studio013, entry point.
   Order matters: read the Italian text before anything rewrites it,
   build dynamic content, wire interactions, apply the saved language,
   then start motion (only if GSAP loaded and motion is allowed).
   ===================================================================== */
import { root, hasGsap, reduceMotion } from './modules/dom.js';
import { initI18n, applySavedLang, onLangChange } from './modules/i18n.js';
import { initSmooth, initAnchors } from './modules/smooth.js';
import { initHeader } from './modules/header.js';
import { initSheet, closeSheet } from './modules/sheet.js';
import { initSkeletons, initReveal } from './modules/media.js';
import { initCompare } from './modules/compare.js';
import { initViewer } from './modules/viewer.js';
import { initProjects } from './modules/projects.js';
import { initForm } from './modules/form.js';
import { initCursor } from './modules/cursor.js';
import { runIntro, heroParallax } from './modules/intro.js';
import { initProcessMotion } from './modules/process.js';
import { initStatementMotion } from './modules/statement.js';
import { initBandMotion } from './modules/band.js';

// 1. content + interactions (work with or without GSAP)
initI18n();
initProjects();
initSmooth();
initAnchors(closeSheet);
initHeader();
initSheet();
initSkeletons();
initReveal();
const compare = initCompare();
initViewer();
initForm();
initCursor();
applySavedLang();

// 2. motion
if (!hasGsap()) {
  root.classList.remove('js-intro');
} else {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  runIntro().then(heroParallax);
  initProcessMotion(mm);
  if (!reduceMotion) { initStatementMotion(); initBandMotion(); }

  ScrollTrigger.create({ trigger: compare.element, start: 'top 70%', once: true, onEnter: compare.playDemo });

  // late layout changes (fonts, images, language) → recalculate pin positions
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
  onLangChange(() => ScrollTrigger.refresh());
}

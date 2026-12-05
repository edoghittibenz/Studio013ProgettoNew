/* Interactive 3D stand (three.js bundle, ~150 KB gzipped) loaded on demand:
   only when the "Render 3D" step comes within 800px of the viewport. */
import { $, $$ } from './dom.js';
import { t, onLangChange } from './i18n.js';

let api = null, paused = false;

/** The process timeline pauses rendering while the model is covered. */
export function pauseViewer(v) { paused = v; api?.setPaused(v); }

function supportsWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; }
}

export function initViewer() {
  const viewer = $('#viewer'), note = $('#viewer-note');
  // no WebGL or a failed load: show the project's render instead, with a short note
  const showError = (key) => {
    note.dataset.i = key; note.textContent = t(key);
    viewer.classList.add('is-loaded', 'is-fallback');
  };
  if (!supportsWebGL()) { showError('m_err_webgl'); return; }

  const lazy = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    lazy.disconnect();
    import('../stand3d.js').then(({ mount }) => {
      api = mount(viewer, { onReady: () => viewer.classList.add('is-ready', 'is-loaded') });
      api.setPaused(paused);
      const views = $$('[data-view]', viewer);
      views.forEach((b) => b.addEventListener('click', () => {
        views.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        api.setView(b.dataset.view);
      }));
      $$('[data-zoom]', viewer).forEach((b) => b.addEventListener('click', () => api.zoom(+b.dataset.zoom)));
    }).catch(() => showError('m_err_load'));
  }, { rootMargin: '800px 0px' });
  lazy.observe(viewer);
  onLangChange(() => { if (note.dataset.i) note.textContent = t(note.dataset.i); });
}

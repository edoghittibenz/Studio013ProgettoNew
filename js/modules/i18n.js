/* Language engine: IT (default, read from the HTML), EN, HR.
   Elements opt in with data-i (text), data-ih (HTML), data-ia (aria-label),
   data-ip (placeholder), data-ialt (alt). The choice is remembered. */
import DICT from './translations.js';
import { $, $$, root } from './dom.js';

const STORAGE_KEY = 's013-lang';
const listeners = new Set();
let current = 'it';

/** Read the Italian source text once, so switching back restores it exactly. */
function captureItalian() {
  const it = DICT.it;
  $$('[data-i]').forEach((el) => { it[el.dataset.i] ??= el.textContent; });
  $$('[data-ih]').forEach((el) => { it[el.dataset.ih] ??= el.innerHTML; });
  $$('[data-ia]').forEach((el) => { it[el.dataset.ia] ??= el.getAttribute('aria-label'); });
  $$('[data-ip]').forEach((el) => { it[el.dataset.ip] ??= el.getAttribute('placeholder'); });
  $$('[data-ialt]').forEach((el) => { it[el.dataset.ialt] ??= el.getAttribute('alt'); });
}

export const t = (key) => DICT[current]?.[key] ?? DICT.it[key] ?? key;
export const lang = () => current;
export const onLangChange = (fn) => listeners.add(fn);

export function setLang(next, { save = true } = {}) {
  current = DICT[next] ? next : 'it';
  root.lang = current;
  $$('[data-i]').forEach((el) => { el.textContent = t(el.dataset.i); });
  $$('[data-ih]').forEach((el) => { el.innerHTML = t(el.dataset.ih); });
  $$('[data-ia]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.ia)));
  $$('[data-ip]').forEach((el) => el.setAttribute('placeholder', t(el.dataset.ip)));
  $$('[data-ialt]').forEach((el) => el.setAttribute('alt', t(el.dataset.ialt)));
  document.title = t('meta_title');
  $('meta[name=description]')?.setAttribute('content', t('meta_desc'));
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === current)));
  if (save) { try { localStorage.setItem(STORAGE_KEY, current); } catch (_) { /* private mode */ } }
  listeners.forEach((fn) => fn(current));
}

export function initI18n() {
  captureItalian();
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
}

/** Apply the language saved on a previous visit (flag set before first paint). */
export function applySavedLang() {
  const saved = root.getAttribute('data-lang-pending');
  if (saved) setLang(saved, { save: false });
}

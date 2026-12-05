/* Quote form: inline validation in the current language, then a pre-filled
   email to info@studio013.it. (Swap the mailto for a POST to your backend
   or a form service when one is available; see sendRequest below.) */
import { $ } from './dom.js';
import { t, lang } from './i18n.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sendRequest(subject, body) {
  // Production: replace with fetch('/api/quote', { method: 'POST', body: JSON.stringify({...}) })
  window.location.href = `mailto:info@studio013.it?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function initForm() {
  const form = $('#form'), err = $('#form-error'), done = $('#form-done');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const missing = [];
    [['nome', 'err_name'], ['azienda', 'err_company'], ['email', 'err_email']].forEach(([name, key]) => {
      const v = (d[name] || '').trim();
      const ok = name === 'email' ? EMAIL.test(v) : v.length > 1;
      form.elements[name].setAttribute('aria-invalid', String(!ok));
      if (!ok) missing.push(t(key));
    });
    if (!d.privacy) missing.push(t('err_privacy'));

    if (missing.length) {
      const list = missing.length > 1 ? `${missing.slice(0, -1).join(', ')} ${t('err_and')} ${missing.at(-1)}` : missing[0];
      err.textContent = `${t('err_intro')} ${list}.`;
      err.hidden = false;
      (form.querySelector('[aria-invalid="true"]') || form.elements.privacy).focus();
      return;
    }
    err.hidden = true;

    const choice = (name) => form.querySelector(`input[name="${name}"]:checked`)?.nextElementSibling.textContent.trim() || '-';
    const body = [
      t('mail_head'), '',
      `${t('mail_type')}: ${choice('tipo')}`, `${t('mail_size')}: ${choice('mq')}`, `${t('mail_fair')}: ${d.fiera || '-'}`, '',
      `${t('mail_name')}: ${d.nome}`, `${t('mail_company')}: ${d.azienda}`, `Email: ${d.email}`, `${t('mail_phone')}: ${d.telefono || '-'}`, '',
      `${t('mail_notes')}:`, d.messaggio || '-', '', `[${lang().toUpperCase()}]`,
    ].join('\n');
    try { sendRequest(`${t('mail_subject')} – ${d.azienda}`, body); } catch (_) { /* mail app unavailable */ }
    done.hidden = false;
    done.focus();
  });

  // clear an error as soon as the field is edited
  form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid'); });
}

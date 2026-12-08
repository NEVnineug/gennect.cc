/* Gennect — page behaviour: header, menu, reveal, calculator, cases,
   lead form + lead modal. Exposes window.GN for js/demos.js. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const T = JSON.parse($('#i18n').textContent);
  const isUk = T.lang === 'uk';
  const FORM_ENDPOINT = 'https://app.gennect.cc/api/leads';
  const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, isUk ? ' ' : ',');

  /* ------------------------------------------------------------ header */
  const header = $('[data-header]');
  const sticky = $('[data-sticky-cta]');
  const hero = $('.hero');
  const contact = $('#contact');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (sticky) {
      const pastHero = hero.getBoundingClientRect().bottom < 0;
      const atForm = contact.getBoundingClientRect().top < window.innerHeight;
      sticky.hidden = false;
      sticky.classList.toggle('is-hidden', !pastHero || atForm);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('[data-burger]');
  const mnav = $('[data-mobile-nav]');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    mnav.hidden = !open;
    if (open) header.classList.add('is-scrolled'); else onScroll();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  mnav.addEventListener('click', (e) => { if (e.target.closest('a, button')) setMenu(false); });

  /* ------------------------------------------------------------ reveal */
  const revealTargets = $$('.sec-head, .pain__card, .bridge, .pipe__step, .feature, .extra, .split__col, .cmp, .case, .calc, .steps li, .qa, .contact__card');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealTargets.forEach((el) => { el.classList.add('reveal'); io.observe(el); });
  }

  /* ------------------------------------------------------------ calculator */
  // Same model as the previous site: per device 3 TikTok accounts posting
  // 360/month and 4 YouTube channels posting 240/month; ~500k views/device/month.
  const CALC = {
    tiers: [{ at: 20, pct: 5 }, { at: 40, pct: 7.5 }, { at: 60, pct: 10 }, { at: 80, pct: 12.5 }, { at: 100, pct: 15 }],
    ttPosts: 360, ytPosts: 240, views: 500000, ttAcc: 3, ytAcc: 4,
  };
  const calc = $('[data-calc]');
  let calcValue = 50;
  if (calc) {
    const range = $('[data-calc-range]', calc);
    const out = (k) => $(`[data-calc-${k}]`, calc);
    const update = (n) => {
      n = Math.max(1, Math.min(100, Math.round(n)));
      calcValue = n;
      range.value = n;
      range.style.setProperty('--fill', ((n - 1) / 99) * 100 + '%');
      let pct = 0;
      CALC.tiers.forEach((t) => { if (n >= t.at) pct = t.pct; });
      out('count').textContent = n;
      out('discount').textContent = pct ? `−${String(pct).replace('.', isUk ? ',' : '.')}% ${T.calc.discount}` : T.calc.noDiscount;
      out('geo').textContent = `${Math.min(5, Math.ceil(n / 20))} ${T.calc.geo}`;
      out('views').textContent = fmt(n * CALC.views);
      out('tt').textContent = fmt(n * CALC.ttPosts);
      out('yt').textContent = fmt(n * CALC.ytPosts);
      out('total').textContent = fmt(n * (CALC.ttPosts + CALC.ytPosts));
      out('accounts').textContent = fmt(n * (CALC.ttAcc + CALC.ytAcc));
      $$('[data-calc-quick]', calc).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.calcQuick) === n)));
    };
    range.addEventListener('input', () => update(Number(range.value)));
    $$('[data-calc-quick]', calc).forEach((b) => b.addEventListener('click', () => update(Number(b.dataset.calcQuick))));
    $('[data-calc-cta]', calc).addEventListener('click', (e) => openLead(T.calc.offer.replace('{n}', calcValue), e.currentTarget, true));
    update(calcValue);
  }

  /* ------------------------------------------------------------ cases */
  const cases = $('[data-cases]');
  if (cases) {
    const step = (dir) => {
      const card = cases.firstElementChild;
      const w = card.getBoundingClientRect().width + 16;
      const atEnd = cases.scrollLeft + cases.clientWidth >= cases.scrollWidth - 4;
      if (dir > 0 && atEnd) cases.scrollTo({ left: 0, behavior: 'smooth' });
      else if (dir < 0 && cases.scrollLeft <= 4) cases.scrollTo({ left: cases.scrollWidth, behavior: 'smooth' });
      else cases.scrollBy({ left: dir * w, behavior: 'smooth' });
    };
    $('[data-cases-prev]').addEventListener('click', () => step(-1));
    $('[data-cases-next]').addEventListener('click', () => step(1));
  }

  /* ------------------------------------------------------------ modals */
  // Generic open/close with focus trap and focus return. Used by both the
  // lead modal (here) and the demo modal (js/demos.js).
  const openModals = [];
  function openModal(el, opener) {
    el.hidden = false;
    document.body.classList.add('is-locked');
    openModals.push({ el, opener: opener || document.activeElement });
    const focusable = el.querySelector('[data-demo-body], input, button:not([data-modal-close])');
    setTimeout(() => (focusable || el).focus({ preventScroll: true }), 30);
  }
  function closeModal(el) {
    const i = openModals.findIndex((m) => m.el === el);
    if (i < 0) return;
    const [{ opener }] = openModals.splice(i, 1);
    el.hidden = true;
    el.dispatchEvent(new CustomEvent('modal:close'));
    if (!openModals.length) document.body.classList.remove('is-locked');
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  $$('[data-modal]').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target.closest('[data-modal-close]')) closeModal(m); });
  });
  document.addEventListener('keydown', (e) => {
    const top = openModals[openModals.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(top.el); return; }
    if (e.key !== 'Tab') return;
    const f = $$('a[href], button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), [tabindex="0"]', top.el)
      .filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ------------------------------------------------------------ lead form */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^\+?[\d\s\-().]{6,25}$/;
  const validPhone = (v) => {
    // Accept a Telegram @username too, since the label invites it.
    if (/^@[a-zA-Z0-9_]{4,32}$/.test(v)) return true;
    if (!PHONE_RE.test(v)) return false;
    const d = v.replace(/\D/g, '');
    return d.length >= 7 && d.length <= 15;
  };
  const validate = (input) => {
    const v = input.value.trim();
    if (!v) return false;
    if (input.type === 'email') return EMAIL_RE.test(v);
    if (input.type === 'tel') return validPhone(v);
    return true;
  };

  // Binds submit handling to a .lead-form. `getOffer` returns the context
  // string sent as `selectedOffer` (which popup / package the lead came from).
  function bindLeadForm(form, getOffer, onDone) {
    const fields = $$('input[required]', form);
    const err = $('[data-form-error]', form);
    const submit = $('button[type="submit"]', form);
    const submitText = submit.innerHTML;
    const trap = $('[data-trap]', form);
    const openedAt = Date.now();
    const done = form.nextElementSibling && form.nextElementSibling.matches('[data-form-done]') ? form.nextElementSibling : null;
    const paint = (input) => {
      const ok = validate(input);
      input.closest('.field').classList.toggle('is-invalid', !ok && input.dataset.touched === '1');
      input.setAttribute('aria-invalid', String(!ok && input.dataset.touched === '1'));
      return ok;
    };
    fields.forEach((input) => {
      input.addEventListener('blur', () => { if (input.value.trim()) input.dataset.touched = '1'; paint(input); });
      input.addEventListener('input', () => paint(input));
    });
    const succeed = () => {
      form.hidden = true;
      if (done) done.hidden = false;
      if (onDone) onDone();
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      fields.forEach((f) => { f.dataset.touched = '1'; });
      const flags = fields.map(paint);
      if (flags.includes(false)) { fields[flags.indexOf(false)].focus(); return; }
      if (trap.value || Date.now() - openedAt < 1500) { succeed(); return; } // drop obvious bots
      const val = (n) => form.elements[n].value.trim();
      const payload = {
        name: val('name').slice(0, 120),
        email: val('email').slice(0, 190),
        contact: val('contact').slice(0, 40),
        lang: T.lang,
        selectedOffer: String((getOffer && getOffer()) || form.elements.selectedOffer.value || '').slice(0, 80),
      };
      submit.disabled = true;
      submit.textContent = T.lead.sending;
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST', credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('bad status');
        succeed();
      } catch {
        err.textContent = T.lead.error;
        err.hidden = false;
      } finally {
        submit.disabled = false;
        submit.innerHTML = submitText;
      }
    });
  }

  $$('#contact [data-lead-form]').forEach((f) => bindLeadForm(f, () => (isUk ? 'Форма внизу сторінки' : 'Bottom form')));

  const leadModal = $('#lead-modal');
  const leadForm = $('[data-lead-form]', leadModal);
  const leadOfferText = $('[data-lead-offer-text]', leadModal);
  let leadOffer = '';
  bindLeadForm(leadForm, () => leadOffer);
  // `showOffer`: print the offer under the title (calculator package), or keep
  // it as hidden context only (header / FAQ buttons).
  function openLead(offer, opener, showOffer) {
    leadOffer = offer || '';
    leadOfferText.textContent = offer && showOffer ? `${T.lead.offerPrefix} ${offer}` : '';
    leadOfferText.hidden = !(offer && showOffer);
    leadForm.hidden = false;
    leadForm.nextElementSibling.hidden = true;
    openModal(leadModal, opener);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lead-open]');
    if (b) openLead(b.dataset.offer || '', b);
  });

  window.GN = { T, $, $$, fmt, openModal, closeModal, bindLeadForm, openLead, CALC };
})();

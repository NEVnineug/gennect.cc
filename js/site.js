/* Gennect — page behaviour: header, menu, reveal, calculator, cases,
   lead form + lead modal. Exposes window.GN for js/demos.js. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const T = JSON.parse($('#i18n').textContent);
  const isUk = T.lang === 'uk';
  const FORM_ENDPOINT = 'https://app.gennect.cc/api/leads';
  // Online payment: set this to the backend endpoint that creates a payment
  // for an order and answers { paymentUrl }. The backend prices the order;
  // the page never sends or shows prices. While it is empty, orders go to
  // FORM_ENDPOINT as leads and a manager sends the payment link.
  // Request body: { name, email, contact, lang, order: { tiktok, youtube,
  // months, niche, brand, website, discountPercent? }, campaign? }. The
  // configurator sends discountPercent (volume tiers in DISCOUNTS below) as a
  // hint only: the backend must apply the same tiers itself.
  // It must live on https://app.gennect.cc
  // (Content-Security-Policy connect-src in src/render.mjs).
  const CHECKOUT_ENDPOINT = '';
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

  /* ------------------------------------------------------------ order / calculator */
  // Per-account model, from the previous site's per-phone numbers
  // (3 TikTok + 4 YouTube per phone, 360 + 240 posts and ~500k views a month):
  // a TikTok account posts ~120 videos/month, a YouTube channel ~60;
  // views per month are averaged from client cases.
  const RATES = {
    tt: { posts: 120, views: 80000 },
    yt: { posts: 60, views: 65000 },
    accountsPerGeo: 140, maxGeo: 5,
  };
  const MAX_ACC = 1000;
  // Volume discount by total accounts (TikTok + YouTube): [from, percent].
  // Shown in the configurator; the final price is computed server-side.
  const DISCOUNTS = [[10, 5], [20, 7.5], [30, 10], [40, 12.5], [50, 15]];
  const discountFor = (n) => DISCOUNTS.reduce((d, [from, p]) => (n >= from ? p : d), 0);
  const nextDiscount = (n) => DISCOUNTS.find(([from]) => n < from) || null;
  // List price, USD per account per month (before the volume discount).
  // Shown in the configurator; the backend must charge the same.
  const PRICES = { tt: 15, yt: 20 };
  const price = (o = order) => {
    const base = o.tt * PRICES.tt + o.yt * PRICES.yt;
    const discount = discountFor(o.tt + o.yt);
    const save = Math.round(base * discount) / 100;
    return { base, discount, save, total: Math.round((base - save) * 100) / 100 };
  };
  const money = (v) => {
    const cents = Math.round(Math.abs(v) * 100);
    const int = Math.floor(cents / 100), c = cents % 100;
    return (v < 0 ? '−' : '') + '$' + fmt(int) + (c ? (isUk ? ',' : '.') + String(c).padStart(2, '0') : '');
  };
  // One shared order; every builder on the page (and in the checkout popup)
  // edits and displays it.
  const order = { tt: 6, yt: 4, months: 1 };
  const listeners = new Set();
  const stats = (o = order) => {
    const accounts = o.tt + o.yt;
    return {
      accounts,
      posts: o.tt * RATES.tt.posts + o.yt * RATES.yt.posts,
      views: o.tt * RATES.tt.views + o.yt * RATES.yt.views,
      discount: discountFor(accounts),
      geo: accounts ? Math.max(1, Math.min(RATES.maxGeo, Math.ceil(accounts / RATES.accountsPerGeo))) : 0,
    };
  };
  const setOrder = (patch, skip) => {
    Object.assign(order, patch);
    order.tt = Math.max(0, Math.min(MAX_ACC, Math.round(order.tt) || 0));
    order.yt = Math.max(0, Math.min(MAX_ACC, Math.round(order.yt) || 0));
    listeners.forEach((fn) => fn(skip));
  };
  const onOrder = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  const orderSummary = () => T.calc.offer.replace('{tt}', order.tt).replace('{yt}', order.yt).replace('{m}', order.months);

  // Binds a builder ([data-ob] controls) and/or outputs ([data-ob-out])
  // inside `root`. Returns an unsubscribe function.
  function mountOrder(root) {
    const q = (sel) => $$(sel, root);
    const render = (skip) => {
      const st = stats();
      ['tt', 'yt'].forEach((id) => {
        q(`[data-ob-input="${id}"]`).forEach((el) => { if (el !== skip) el.value = order[id]; });
        q(`[data-ob-range="${id}"]`).forEach((el) => {
          el.value = Math.min(300, order[id]);
          el.style.setProperty('--fill', (Math.min(300, order[id]) / 300) * 100 + '%');
        });
      });
      q('[data-ob-preset]').forEach((b) => {
        const [tt, yt] = b.dataset.obPreset.split(',').map(Number);
        b.setAttribute('aria-pressed', String(tt === order.tt && yt === order.yt));
      });
      q('[data-ob-term]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.obTerm) === order.months)));
      q('[data-ob-err]').forEach((el) => { el.hidden = st.accounts > 0; });
      const out = (k, v) => q(`[data-ob-out="${k}"]`).forEach((el) => { el.textContent = v; });
      out('views', fmt(st.views));
      out('posts', fmt(st.posts));
      out('accounts', fmt(st.accounts));
      out('geo', st.geo);
      out('term', order.months > 1 ? T.calc.termTotal.replace('{m}', order.months).replace('{v}', fmt(st.views * order.months)) : '');
      q('[data-buy]').forEach((b) => { b.disabled = st.accounts < 1; });
    };
    root.addEventListener('click', (e) => {
      const step = e.target.closest('[data-ob-step]');
      if (step) setOrder({ [step.dataset.obStep]: order[step.dataset.obStep] + Number(step.dataset.d) });
      const preset = e.target.closest('[data-ob-preset]');
      if (preset) { const [tt, yt] = preset.dataset.obPreset.split(',').map(Number); setOrder({ tt, yt }); }
      const term = e.target.closest('[data-ob-term]');
      if (term) setOrder({ months: Number(term.dataset.obTerm) });
    });
    root.addEventListener('input', (e) => {
      const r = e.target.closest('[data-ob-range]');
      if (r) setOrder({ [r.dataset.obRange]: Number(r.value) });
      const i = e.target.closest('[data-ob-input]');
      // While typing, keep the caret: update everything except this field.
      if (i && i.value !== '') setOrder({ [i.dataset.obInput]: parseInt(i.value, 10) || 0 }, i);
    });
    root.addEventListener('focusout', (e) => {
      if (e.target.closest('[data-ob-input]')) setOrder({}); // normalise empty / out-of-range input
    });
    listeners.add(render);
    render();
    return () => listeners.delete(render);
  }
  const calc = $('[data-calc]');
  if (calc) mountOrder(calc);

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
  async function postJSON(url, body) {
    const res = await fetch(url, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('bad status');
    return res.json().catch(() => ({}));
  }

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
  // `send(payload)` replaces the default POST to the leads endpoint (used by
  // checkout); returning 'redirect' skips the success state.
  function bindLeadForm(form, getOffer, onDone, send) {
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
      submit.textContent = form.dataset.sending || T.lead.sending;
      try {
        if (send) {
          if ((await send(payload)) === 'redirect') return;
        } else {
          await postJSON(FORM_ENDPOINT, payload);
        }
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

  window.GN = { T, $, $$, fmt, openModal, closeModal, bindLeadForm, openLead, postJSON, FORM_ENDPOINT, CHECKOUT_ENDPOINT, order, stats, mountOrder, orderSummary, DISCOUNTS, discountFor, nextDiscount, onOrder, setOrder, PRICES, price, money };
})();

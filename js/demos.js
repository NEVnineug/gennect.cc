/* Gennect — interactive demo popups ("Протестувати" buttons).
 *
 * Each module is a list of steps. A step is an object:
 *   render(body, s, api)  draws the step into the modal body; may return a
 *                         cleanup function (timers, listeners)
 *   ready(s)              optional; false disables "Next"
 *   next                  optional label for the Next button
 *   lead                  true for the final contact step (own submit button)
 * `s` is the module's state object, shared by its steps. api.refresh()
 * re-checks ready(), api.next() advances.
 *
 * To add a module: add strings under `demo.<id>` in src/content/*.mjs, add
 * an entry to MODULES below, and a card in the hub (demo.hub.cards).
 */
(() => {
  'use strict';
  const { T, $, $$, fmt, openModal, bindLeadForm, postJSON, FORM_ENDPOINT, CHECKOUT_ENDPOINT, order, stats, mountOrder, orderSummary } = window.GN;
  const D = T.demo;
  const L = T.lead;

  const modal = $('#demo-modal');
  const body = $('[data-demo-body]', modal);
  const foot = $('[data-demo-foot]', modal);
  const btnBack = $('[data-demo-back]', modal);
  const btnNext = $('[data-demo-next]', modal);
  const elModule = $('[data-demo-module]', modal);
  const elStep = $('[data-demo-step]', modal);
  const elProgress = $('[data-demo-progress]', modal);
  const nextHTML = btnNext.innerHTML;

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    flame: svg('<path d="M12 22c4 0 7-2.7 7-6.8 0-3.7-2.6-6.2-4.3-8.2-.3 2-1.3 3.3-2.7 3.8.4-3.3-1-6.6-3.5-8.8C8.6 6 5 9 5 15.2 5 19.3 8 22 12 22z"/>', true),
    play: svg('<path d="M8 5.5v13l11-6.5z"/>', true),
    link: svg('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    report: svg('<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
    content: svg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1L20 20M8.1 15.9L20 4"/>'),
    autopost: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    analytics: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    health: svg('<path d="M12 3l8 3v6c0 4.5-3.3 8.3-8 9-4.7-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
    profile: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  };
  const logo = 'assets/logo-mark.png';
  const logoSrc = () => (document.querySelector('.logo img') || {}).getAttribute?.('src') || logo;

  const head = (title, sub) => `<div class="d-head"><h2 id="demo-title">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
  const options = (items, selected, attr = 'aria-pressed', cls = '') =>
    `<div class="d-options ${cls}" role="group">${items.map(([v, label, small]) => `<button type="button" class="d-opt" data-v="${esc(v)}" ${attr}="${v === selected}">${label}${small ? `<small>${small}</small>` : ''}</button>`).join('')}</div>`;
  const chips = (items, isOn, role = '') =>
    `<div class="d-chips"${role ? ` role="${role}"` : ''}>${items.map(([v, label]) => `<button type="button" class="d-chip" data-v="${esc(v)}" aria-pressed="${isOn(v)}">${label}</button>`).join('')}</div>`;
  // Click on a [data-v] button inside `root` → cb(value, button)
  const onPick = (root, sel, cb) => root.addEventListener('click', (e) => {
    const b = e.target.closest(sel + ' [data-v]');
    if (b) cb(b.dataset.v, b);
  });
  const press = (root, sel, value) => $$(sel + ' [data-v]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === value)));

  // Deterministic pseudo-random numbers so charts look the same each time.
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const compact = (n) => {
    const uk = T.lang === 'uk';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, '').replace('.', uk ? ',' : '.') + (uk ? ' млн' : 'M');
    if (n >= 1e4) return Math.round(n / 1e3) + (uk ? ' тис.' : 'K');
    return fmt(n);
  };

  /* ================================================================ contact form */
  function formHTML({ submit, sending = '', doneTitle, doneText, doneSteps }) {
    return `<form class="lead-form" novalidate data-lead-form${sending ? ` data-sending="${esc(sending)}"` : ''}>
            <input type="hidden" name="selectedOffer" value="">
            <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" data-trap></label></div>
            <div class="field"><label for="d-name">${L.name}</label><input class="input" id="d-name" name="name" type="text" autocomplete="name" maxlength="120" required placeholder="${esc(L.namePh)}"><small class="field__err">${L.errRequired}</small></div>
            <div class="field"><label for="d-email">${L.email}</label><input class="input" id="d-email" name="email" type="email" autocomplete="email" maxlength="190" required placeholder="${esc(L.emailPh)}"><small class="field__err">${L.errEmail}</small></div>
            <div class="field"><label for="d-phone">${L.phone}</label><input class="input" id="d-phone" name="contact" type="tel" autocomplete="tel" maxlength="40" required placeholder="${esc(L.phonePh)}"><small class="field__err">${L.errPhone}</small></div>
            <p class="form-error" role="alert" hidden data-form-error></p>
            <button class="btn btn--primary btn--lg btn--block" type="submit">${submit}</button>
            <p class="form-note">${L.note}</p>
          </form>
          <div class="form-done" hidden data-form-done>
            <span class="form-done__ico">${I.check}</span>
            <h3>${doneTitle}</h3>
            <p>${doneText}</p>
            <ol class="d-next">${doneSteps.map((t) => `<li>${t}</li>`).join('')}</ol>
          </div>`;
  }
  const finish = () => { foot.hidden = true; elProgress.style.width = '100%'; };

  /* ================================================================ lead step */
  function leadStep(moduleId) {
    return {
      lead: true,
      render(root, s) {
        const summary = MODULES[moduleId].summary(s);
        const offer = `Demo ${moduleId}: ${summary}`;
        root.innerHTML = `${head(D.lead.title, D.lead.sub)}
          ${summary ? `<p class="d-sum"><b>${D.lead.summary}:</b> ${esc(summary)}</p>` : ''}
          ${formHTML({ submit: D.toLead, doneTitle: L.doneTitle, doneText: L.doneText, doneSteps: D.lead.doneSteps })}`;
        bindLeadForm($('form', root), () => offer, finish);
      },
    };
  }

  /* ================================================================ hub */
  const HUB = [{
    render(root) {
      const C = D.hub.cards;
      root.innerHTML = `${head(D.hub.title, D.hub.sub)}
        <div class="d-hub">${Object.keys(C).map((id) => `<button type="button" class="d-opt" data-module="${id}">${I[id]}<span>${C[id][0]}</span><small>${C[id][1]}</small></button>`).join('')}</div>
        <button type="button" class="d-link" data-lead-only>${D.hub.leadOnly}</button>`;
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-module]');
        if (b) start(b.dataset.module, { fromHub: true });
        if (e.target.closest('[data-lead-only]')) start('checkout', { fromHub: true });
      }, { once: false });
    },
  }];

  /* ================================================================ modules */
  const MODULES = {
    /* ---------------- Купівля: пакет → ніша → контакти й оплата */
    checkout: {
      name: () => D.checkout.name,
      summary: (s) => [orderSummary(), (D.content.niches[s.niche] || '').replace(/^\S+\s/, ''), s.brand].filter(Boolean).join(' · '),
      steps: () => {
        const K = D.checkout;
        return [
          {
            ready: () => stats().accounts > 0,
            render(root, s, api) {
              root.innerHTML = head(K.pkgTitle, K.pkgSub) + '<div class="d-order"></div>';
              const box = $('.d-order', root);
              box.appendChild($('#tpl-order').content.cloneNode(true));
              const off = mountOrder(box);
              box.addEventListener('click', () => api.refresh());
              box.addEventListener('input', () => api.refresh());
              return off;
            },
          },
          {
            ready: (s) => !!s.niche,
            render(root, s, api) {
              root.innerHTML = `${head(K.nicheTitle, K.nicheSub)}
                ${options(Object.entries(D.content.niches), s.niche)}
                <div class="d-row">
                  <div><label class="d-label" for="d-cbrand">${K.brandLabel}</label><input class="input" id="d-cbrand" maxlength="40" placeholder="${esc(K.brandPh)}" value="${esc(s.brand || '')}"></div>
                  <div><label class="d-label" for="d-csite">${K.siteLabel}</label><input class="input" id="d-csite" maxlength="120" placeholder="${esc(K.sitePh)}" value="${esc(s.site || '')}"></div>
                </div>`;
              onPick(root, '.d-options', (v) => { s.niche = v; press(root, '.d-options', v); api.refresh(); });
              $('#d-cbrand', root).addEventListener('input', (e) => { s.brand = e.target.value.trim(); });
              $('#d-csite', root).addEventListener('input', (e) => { s.site = e.target.value.trim(); });
            },
          },
          {
            lead: true,
            render(root, s) {
              const st = stats();
              const niche = (D.content.niches[s.niche] || '').replace(/^\S+\s/, '');
              const pkg = [`TikTok ${order.tt}`, `YouTube ${order.yt}`, K.months.replace('{m}', order.months), niche, s.brand].filter(Boolean).map(esc).join(' · ');
              root.innerHTML = `${head(K.payTitle, K.paySub)}
                <p class="d-sum"><b>${K.summary}:</b> ${pkg}<br><span class="muted">${T.lang === 'uk' ? '≈' : '≈'} ${fmt(st.views)} ${T.lang === 'uk' ? 'переглядів / міс' : 'views / month'} · ${fmt(st.posts)} ${T.lang === 'uk' ? 'публікацій / міс' : 'posts / month'}</span></p>
                ${formHTML({ submit: K.pay, sending: K.sending, doneTitle: K.doneTitle, doneText: K.doneText, doneSteps: K.doneSteps })}`;
              const offer = () => MODULES.checkout.summary(s);
              bindLeadForm($('form', root), offer, finish, async (payload) => {
                if (CHECKOUT_ENDPOINT) {
                  const { selectedOffer, ...contact } = payload;
                  const data = await postJSON(CHECKOUT_ENDPOINT, {
                    ...contact,
                    order: { tiktok: order.tt, youtube: order.yt, months: order.months, niche: s.niche || '', brand: s.brand || '', website: s.site || '' },
                  });
                  if (data && typeof data.paymentUrl === 'string' && data.paymentUrl.startsWith('https://')) {
                    window.location.href = data.paymentUrl;
                    return 'redirect';
                  }
                  return;
                }
                await postJSON(FORM_ENDPOINT, payload);
              });
            },
          },
        ];
      },
    },

    direct: {
      name: () => D.lead.title,
      summary: () => '',
      steps: () => [leadStep('direct')],
    },

    /* ---------------- AI-нарізка і монтаж */
    content: {
      name: () => D.content.name,
      summary: (s) => [D.content.niches[s.niche]?.replace(/^\S+\s/, ''), s.brand].filter(Boolean).join(' · '),
      steps: () => {
        const C = D.content;
        return [
          {
            ready: (s) => !!s.niche,
            render(root, s, api) {
              root.innerHTML = head(C.nicheTitle, C.nicheSub) + options(Object.entries(C.niches).map(([k, v]) => [k, v]), s.niche);
              onPick(root, '.d-options', (v) => { s.niche = v; press(root, '.d-options', v); api.refresh(); setTimeout(api.next, 220); });
            },
          },
          {
            render(root, s, api) {
              s.style = s.style || 'corner';
              root.innerHTML = `${head(C.brandTitle, C.brandSub)}
                <div><label class="d-label" for="d-brand">${C.brandLabel}</label><input class="input" id="d-brand" maxlength="24" placeholder="${esc(C.brandPh)}" value="${esc(s.brand || '')}"></div>
                <div><span class="d-label">${C.styleLabel}</span>${chips(Object.entries(C.styles), (v) => v === s.style)}</div>`;
              const input = $('#d-brand', root);
              input.addEventListener('input', () => { s.brand = input.value.trim(); });
              input.addEventListener('keydown', (e) => { if (e.key === 'Enter') api.next(); });
              onPick(root, '.d-chips', (v) => { s.style = v; press(root, '.d-chips', v); });
              setTimeout(() => input.focus(), 50);
            },
          },
          {
            ready: (s) => s.processed,
            render(root, s, api) {
              const brand = s.brand || 'YourBrand';
              const niche = (C.niches[s.niche] || '').replace(/^\S+\s/, '');
              root.innerHTML = `${head(C.procTitle, C.procSub)}
                <ul class="d-tasks">${C.tasks.map((t) => `<li class="d-task"><span class="d-task__ico"></span><span>${esc(t.replace('{niche}', niche).replace('{brand}', brand))}</span></li>`).join('')}</ul>`;
              const items = $$('.d-task', root);
              let i = 0;
              const tick = () => {
                if (i > 0) { items[i - 1].classList.remove('is-active'); items[i - 1].classList.add('is-done'); items[i - 1].firstElementChild.innerHTML = I.check; }
                if (i < items.length) { items[i].classList.add('is-active'); i += 1; timer = setTimeout(tick, s.processed ? 0 : 850); }
                else { s.processed = true; api.refresh(); timer = setTimeout(api.next, 600); }
              };
              let timer = setTimeout(tick, 250);
              return () => clearTimeout(timer);
            },
          },
          {
            next: D.toLead,
            render(root, s) {
              const brand = esc(s.brand || 'YourBrand');
              const hooks = C.hooks[s.niche] || C.hooks.other;
              const scores = [94, 89, 86];
              const brandEl = s.style === 'bottom'
                ? `<div class="clip__brand clip__brand--bottom"><img src="${logoSrc()}" alt="" width="12" height="12">${brand}</div>`
                : s.style === 'corner' ? `<div class="clip__brand"><img src="${logoSrc()}" alt="" width="14" height="14">${brand}</div>` : '';
              root.innerHTML = `${head(C.resTitle, C.resSub)}
                <div class="d-clips">${hooks.map((h, i) => `<div class="clip clip--${i}">
                  <div class="clip__score">${I.flame}${scores[i]}</div>${brandEl}
                  <div class="clip__cap${s.style === 'caption' ? ' clip__cap--brand' : ''}">${esc(h)}${s.style === 'caption' ? `<br><b>${brand}</b>` : ''}</div></div>`).join('')}</div>`;
            },
          },
          leadStep('content'),
        ];
      },
    },

    /* ---------------- Автопостинг */
    autopost: {
      name: () => D.autopost.name,
      summary: (s) => [D.autopost.platforms[s.pf]?.[0], s.devices && `${s.devices} ${T.lang === 'uk' ? 'акаунтів' : 'accounts'}`].filter(Boolean).join(' · '),
      steps: () => {
        const A = D.autopost;
        // Posts per account per month (see RATES in site.js); "both" = half and half.
        const perAccount = { tiktok: 120, youtube: 60, both: 90 };
        const peak = [2, 1, 1, 1, 2, 3, 5, 7, 8, 7, 6, 7, 8, 7, 6, 7, 8, 10, 12, 13, 12, 10, 6, 3];
        return [
          {
            ready: (s) => !!s.pf,
            render(root, s, api) {
              root.innerHTML = head(A.pfTitle, A.pfSub) + options(Object.entries(A.platforms).map(([k, v]) => [k, v[0], v[1]]), s.pf, 'aria-pressed', 'd-options--wide');
              onPick(root, '.d-options', (v) => { s.pf = v; press(root, '.d-options', v); api.refresh(); setTimeout(api.next, 220); });
            },
          },
          {
            render(root, s) {
              s.devices = s.devices || 10;
              s.mode = s.mode || 'even';
              root.innerHTML = `${head(A.scaleTitle, A.scaleSub)}
                <div class="d-box">
                  <div class="d-range-row"><span>${A.devices}</span><b data-dev>${s.devices}</b></div>
                  <input class="range" type="range" min="1" max="300" value="${s.devices}" aria-label="${esc(A.devices)}" data-range>
                  <p class="muted" style="margin-top:10px">≈ <b data-acc></b> ${A.accounts}</p>
                </div>
                <div><span class="d-label">${A.modeLabel}</span>${chips(Object.entries(A.modes), (v) => v === s.mode)}</div>`;
              const r = $('[data-range]', root);
              const upd = () => {
                s.devices = Number(r.value);
                r.style.setProperty('--fill', ((s.devices - 1) / 299) * 100 + '%');
                $('[data-dev]', root).textContent = s.devices;
                $('[data-acc]', root).textContent = fmt(Math.max(1, Math.round((s.devices * perAccount[s.pf || 'both']) / 30)));
              };
              r.addEventListener('input', upd); upd();
              onPick(root, '.d-chips', (v) => { s.mode = v; press(root, '.d-chips', v); });
            },
          },
          {
            next: D.toLead,
            render(root, s) {
              const month = s.devices * perAccount[s.pf];
              const day = Math.round(month / 30);
              const weights = s.mode === 'peak' ? peak : peak.map((_, i) => 6 + ((i * 7) % 3));
              const max = Math.max(...weights);
              const names = ['@brand.daily', 'Brand Shorts', '@brand.tips', '@brand.best', 'Brand Clips', '@brand.top', '@brand.news'];
              root.innerHTML = `${head(A.resTitle, A.resSub)}
                <div class="d-stats">
                  <div class="d-stat"><b>${fmt(day)}</b><span>${A.perDay}</span></div>
                  <div class="d-stat"><b>${fmt(month)}</b><span>${A.perMonth}</span></div>
                  <div class="d-stat"><b>${fmt(s.devices)}</b><span>${A.accountsTotal}</span></div>
                </div>
                <div class="d-box"><div class="hours">${weights.map((w, i) => `<i style="--h:${Math.round((w / max) * 100)}%" title="${i}:00 · ${Math.round((day * w) / weights.reduce((a, b) => a + b, 0))}"></i>`).join('')}</div>
                <div class="hours__axis" style="margin-top:6px"><span>00:00</span><span>12:00</span><span>23:59</span></div></div>
                <div><span class="d-label">${A.queue}</span><div class="queue" data-queue></div></div>`;
              const q = $('[data-queue]', root);
              const pf = (i) => (s.pf === 'both' ? (i % 3 === 1 ? 'youtube' : 'tiktok') : s.pf);
              const icon = (p) => document.querySelector(`.pf--${p}`)?.outerHTML || '';
              let t0 = new Date(); t0.setSeconds(0); t0.setMinutes(Math.floor(t0.getMinutes() / 5) * 5);
              let off = 0;
              const draw = () => {
                const interval = Math.max(1, Math.round(1440 / day * 60)); // seconds between posts
                q.innerHTML = [0, 1, 2, 3, 4].map((k) => {
                  const idx = off + k;
                  const t = new Date(t0.getTime() + idx * interval * 1000);
                  const st = k < 2 ? 'done' : k === 2 ? 'live' : 'next';
                  return `<div class="queue__row"><span class="queue__time">${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}</span>${icon(pf(idx))}<span class="queue__acc">${names[idx % names.length]}</span><span class="status status--${st}">${A.status[st]}</span></div>`;
                }).join('');
              };
              draw();
              const timer = setInterval(() => { off += 1; draw(); }, 1600);
              return () => clearInterval(timer);
            },
          },
          leadStep('autopost'),
        ];
      },
    },

    /* ---------------- Аналітика */
    analytics: {
      name: () => D.analytics.name,
      summary: (s) => (s.goals || []).map((g) => D.analytics.goals[g]).join(', '),
      steps: () => {
        const A = D.analytics;
        const daily = { tiktok: 520000, youtube: 330000 };
        return [
          {
            render(root, s) {
              s.pf = s.pf || 'all';
              s.period = s.period || '30';
              root.innerHTML = `${head(A.dashTitle, A.dashSub)}
                <div class="d-toolbar">
                  <div class="d-tabs" data-pf>${Object.entries(A.platforms).map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === s.pf}">${v}</button>`).join('')}</div>
                  <div class="d-tabs" data-period>${Object.entries(A.periods).map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === s.period}">${v}</button>`).join('')}</div>
                </div>
                <div class="d-kpis" data-kpis></div>
                <div class="d-box"><span class="d-label">${A.chart}</span><div class="d-chart" data-chart></div></div>
                <div class="d-box d-top" data-top></div>`;
              const draw = () => {
                const days = Number(s.period);
                const base = s.pf === 'all' ? daily.tiktok + daily.youtube : daily[s.pf];
                const r = rng(days * 7 + s.pf.length);
                const series = Array.from({ length: days }, (_, i) => base * (0.7 + (i / days) * 0.5) * (0.8 + r() * 0.4));
                const total = series.reduce((a, b) => a + b, 0);
                const bucket = days > 45 ? 3 : 1;
                const bars = [];
                for (let i = 0; i < series.length; i += bucket) bars.push(series.slice(i, i + bucket).reduce((a, b) => a + b, 0));
                const max = Math.max(...bars);
                const k = [['views', total, '+18%'], ['likes', total * 0.065, '+15%'], ['profile', total * 0.021, '+11%'], ['subs', total * 0.002, '+9%']];
                $('[data-kpis]', root).innerHTML = k.map(([key, v, d]) => `<div class="d-stat"><span>${A.kpis[key]}</span><b>${compact(v)}</b><em>${d}</em></div>`).join('');
                $('[data-chart]', root).innerHTML = bars.map((b) => `<i style="--h:${Math.round((b / max) * 100)}%"></i>`).join('');
                $('[data-top]', root).innerHTML = `<div class="clip clip--0"></div><div><span>${A.top}</span><b>${compact(Math.max(...series) * 3.1)}</b></div>`;
              };
              root.addEventListener('click', (e) => {
                const b = e.target.closest('.d-tabs [data-v]');
                if (!b) return;
                const group = b.parentElement;
                if (group.hasAttribute('data-pf')) s.pf = b.dataset.v; else s.period = b.dataset.v;
                $$('[data-v]', group).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
                draw();
              });
              draw();
            },
          },
          {
            ready: (s) => (s.goals || []).length > 0,
            render(root, s, api) {
              s.goals = s.goals || ['views', 'subs'];
              root.innerHTML = head(A.goalsTitle, A.goalsSub) + chips(Object.entries(A.goals), (v) => s.goals.includes(v));
              onPick(root, '.d-chips', (v, b) => {
                s.goals = s.goals.includes(v) ? s.goals.filter((g) => g !== v) : [...s.goals, v];
                b.setAttribute('aria-pressed', String(s.goals.includes(v)));
                api.refresh();
              });
            },
          },
          {
            next: D.toLead,
            render(root, s) {
              const order = Object.keys(A.goals).filter((g) => s.goals.includes(g));
              root.innerHTML = `${head(A.reportTitle, A.reportSub)}
                <div class="d-report"><div class="d-report__h"><img src="${logoSrc()}" alt="" width="22" height="22">${A.reportHead}</div>
                <div class="d-report__grid">${order.map((g, i) => `<div style="animation-delay:${i * 90}ms"><span>${A.goals[g]}</span><b>${A.reportVals[g][0]}</b><small>${A.reportVals[g][1]}</small></div>`).join('')}</div></div>`;
            },
          },
          leadStep('analytics'),
        ];
      },
    },

    /* ---------------- Моніторинг акаунтів */
    health: {
      name: () => D.health.name,
      summary: () => D.health.name,
      steps: () => {
        const H = D.health;
        return [
          {
            render(root, s) {
              const N = 48;
              const warm = new Set([5, 17, 22, 34, 41]);
              s.cells = s.cells || Array.from({ length: N }, (_, i) => (warm.has(i) ? 'warm' : 'ok'));
              root.innerHTML = `${head(H.gridTitle, H.gridSub)}
                <div class="d-health">
                  <div class="d-box" style="display:grid;gap:14px">
                    <div class="health-grid" data-grid></div>
                    <div class="d-counts" data-counts></div>
                    <button type="button" class="btn btn--primary" data-sim>${H.simulate}</button>
                  </div>
                  <div><span class="d-label">${H.log}</span><ul class="d-log" data-log><li class="is-idle">${H.logIdle}</li></ul></div>
                </div>`;
              const grid = $('[data-grid]', root);
              const draw = () => {
                grid.innerHTML = s.cells.map((c) => `<i class="cell cell--${c}"></i>`).join('');
                const n = (k) => s.cells.filter((c) => c === k || (k === 'ok' && c === 'new')).length;
                $('[data-counts]', root).innerHTML = ['ok', 'warm', 'warn'].map((k) => `<span class="lg lg--${k}"><i></i>${H.legend[k]}: <b>${n(k)}</b></span>`).join('');
              };
              draw();
              const timers = [];
              const sim = $('[data-sim]', root);
              const log = $('[data-log]', root);
              sim.addEventListener('click', () => {
                sim.disabled = true;
                const candidates = s.cells.map((c, i) => (c === 'ok' ? i : -1)).filter((i) => i >= 0);
                const idx = candidates[Math.floor(Math.random() * candidates.length)];
                const acc = `@brand.${['tips', 'daily', 'best', 'news', 'top'][idx % 5]}${idx}`;
                const acc2 = `@brand.reserve${(idx * 7) % 90 + 10}`;
                log.innerHTML = '';
                const say = (k) => { const li = document.createElement('li'); li.textContent = H.events[k].replace('{acc}', acc).replace('{acc2}', acc2); log.appendChild(li); };
                s.cells = s.cells.map((c) => (c === 'new' ? 'ok' : c));
                s.cells[idx] = 'warn'; draw(); say(0);
                timers.push(setTimeout(() => say(1), 900));
                timers.push(setTimeout(() => { s.cells[idx] = 'new'; draw(); say(2); }, 1900));
                timers.push(setTimeout(() => { say(3); sim.disabled = false; }, 2800));
              });
              return () => timers.forEach(clearTimeout);
            },
          },
          {
            next: D.toLead,
            render(root) {
              root.innerHTML = `${head(H.warmTitle, H.warmSub)}
                <ol class="d-warm">${H.warmSteps.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join('')}</ol>`;
            },
          },
          leadStep('health'),
        ];
      },
    },

    /* ---------------- Профіль, що продає */
    profile: {
      name: () => D.profile.name,
      summary: (s) => [s.brand, s.offerText].filter(Boolean).join(' · '),
      steps: () => {
        const P = D.profile;
        const phone = (s) => {
          const brand = esc(s.brand || P.brandPh);
          const handle = '@' + (s.brand || P.brandPh).toLowerCase().replace(/[^a-z0-9а-яіїєґ_.]/gi, '').slice(0, 20) + '.official';
          return `<div class="phone"><div class="phone__notch"></div><div class="prof">
            <div class="prof__ava"><img src="${logoSrc()}" alt="" width="40" height="40"></div>
            <b class="prof__name">${brand}</b><span class="prof__handle">${esc(handle)}</span>
            <div class="prof__stats"><div><b>48</b><span>${P.stats[0]}</span></div><div><b>52,4K</b><span>${P.stats[1]}</span></div><div><b>1,6M</b><span>${P.stats[2]}</span></div></div>
            <p class="prof__bio">${P.official} ${brand}<br>🎁 ${esc(s.offerText || P.offers.discount)}</p>
            <span class="prof__link">${I.link}${esc(s.link || P.linkPh)}</span>
            <div class="prof__grid">${['1.2M', '840K', '2.6M', '410K', '96K', '1.1M'].map((v, i) => `<i class="t t--${i}"><span>${I.play}${v}</span></i>`).join('')}</div>
          </div></div>`;
        };
        return [
          {
            render(root, s, api) {
              root.innerHTML = `${head(P.brandTitle, P.brandSub)}
                <div class="d-profile">
                  <div class="d-fields">
                    <div><label class="d-label" for="d-pbrand">${P.brandLabel}</label><input class="input" id="d-pbrand" maxlength="24" placeholder="${esc(P.brandPh)}" value="${esc(s.brand || '')}"></div>
                    <div><label class="d-label" for="d-plink">${P.linkLabel}</label><input class="input" id="d-plink" maxlength="40" placeholder="${esc(P.linkPh)}" value="${esc(s.link || '')}"></div>
                  </div>
                  <div data-phone>${phone(s)}</div>
                </div>`;
              const b = $('#d-pbrand', root), l = $('#d-plink', root);
              const upd = () => { s.brand = b.value.trim(); s.link = l.value.trim(); $('[data-phone]', root).innerHTML = phone(s); };
              b.addEventListener('input', upd); l.addEventListener('input', upd);
              [b, l].forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') api.next(); }));
              setTimeout(() => b.focus(), 50);
            },
          },
          {
            next: D.toLead,
            render(root, s) {
              s.offerKey = s.offerKey || 'discount';
              s.offerText = s.offerText || P.offers[s.offerKey];
              root.innerHTML = `${head(P.offerTitle, P.offerSub)}
                <div class="d-profile">
                  <div class="d-fields">
                    ${chips(Object.entries(P.offers), (v) => v === s.offerKey)}
                    <div><label class="d-label" for="d-poffer">${P.customLabel}</label><input class="input" id="d-poffer" maxlength="60" placeholder="${esc(P.customPh)}"></div>
                  </div>
                  <div data-phone>${phone(s)}</div>
                </div>`;
              const custom = $('#d-poffer', root);
              onPick(root, '.d-chips', (v) => { s.offerKey = v; s.offerText = P.offers[v]; custom.value = ''; press(root, '.d-chips', v); $('[data-phone]', root).innerHTML = phone(s); });
              custom.addEventListener('input', () => {
                const v = custom.value.trim();
                s.offerKey = v ? 'custom' : 'discount';
                s.offerText = v || P.offers.discount;
                press(root, '.d-chips', s.offerKey);
                $('[data-phone]', root).innerHTML = phone(s);
              });
            },
          },
          leadStep('profile'),
        ];
      },
    },
  };

  /* ================================================================ runner */
  let flow = null;
  let bodyRef = body; // replaced by a fresh element on every step

  function render() {
    if (flow.cleanup) { flow.cleanup(); flow.cleanup = null; }
    const step = flow.steps[flow.i];
    const isHub = flow.id === 'hub';
    const total = flow.steps.length;
    elModule.textContent = isHub ? D.hub.name : MODULES[flow.id].name();
    elStep.textContent = isHub || total < 2 ? '' : D.step.replace('{n}', flow.i + 1).replace('{total}', total);
    elProgress.style.width = isHub ? '0%' : ((flow.i + 1) / total) * 100 + '%';

    // Fresh body element each step so listeners from the previous step go away.
    const fresh = bodyRef.cloneNode(false);
    bodyRef.replaceWith(fresh);
    bodyRef = fresh;
    flow.cleanup = step.render(fresh, flow.state, api) || null;
    fresh.scrollTop = 0;
    fresh.focus({ preventScroll: true });

    foot.hidden = isHub;
    btnBack.hidden = flow.i === 0 && !flow.fromHub;
    btnNext.hidden = !!step.lead;
    btnNext.innerHTML = step.next ? step.next : nextHTML;
    api.refresh();
  }
  const api = {
    refresh() {
      const step = flow.steps[flow.i];
      btnNext.disabled = step.ready ? !step.ready(flow.state) : false;
    },
    next() {
      if (!flow || btnNext.disabled || flow.i >= flow.steps.length - 1) return;
      flow.i += 1;
      render();
    },
  };

  function start(id, { fromHub = false } = {}) {
    if (id === 'hub') flow = { id, steps: HUB, i: 0, state: {}, fromHub: false };
    else flow = { id, steps: MODULES[id].steps(), i: 0, state: {}, fromHub };
    render();
  }

  btnNext.addEventListener('click', api.next);
  btnBack.addEventListener('click', () => {
    if (flow.i > 0) { flow.i -= 1; render(); }
    else if (flow.fromHub) start('hub');
  });
  modal.addEventListener('modal:close', () => { if (flow && flow.cleanup) flow.cleanup(); flow = null; });

  document.addEventListener('click', (e) => {
    const buy = e.target.closest('[data-buy]');
    if (buy && !buy.disabled) {
      const wasOpen = !modal.hidden;
      start('checkout');
      if (!wasOpen) openModal(modal, buy);
      return;
    }
    const b = e.target.closest('[data-demo-open]');
    if (!b) return;
    const id = b.dataset.demoOpen;
    start(id in MODULES ? id : 'hub');
    openModal(modal, b);
  });
})();

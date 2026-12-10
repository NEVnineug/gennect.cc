/* Gennect — client dashboard demo (app/index.html).
 *
 * Four screens instead of the old eleven: Overview, Videos, Accounts,
 * Campaign. The campaign comes from the configurator (localStorage
 * "gn:campaign"); everything else is demo data generated from it, so the
 * page works on its own. A switch in the demo bar shows the dashboard on
 * day 1 (accounts warming up) or after a month of posting.
 */
(() => {
  'use strict';
  const T = JSON.parse(document.getElementById('i18n').textContent);
  const A = T.app;
  const isUk = T.lang === 'uk';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, isUk ? ' ' : ',');
  const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n))).replace('.', isUk ? ',' : '.');
  const num = (p) => p.toLocaleString(isUk ? 'uk-UA' : 'en-US', { maximumFractionDigits: 2 });
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : ''));
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z"/>', true),
    eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>'),
    click: svg('<path d="M9 9l11 4-5 2-2 5z"/><path d="M5 3v3M3 5h3M5.5 9.5l-2 2"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    link: svg('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    alert: svg('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17h.01"/>'),
    flame: svg('<path d="M12 22c4 0 7-2.7 7-6.8 0-3.7-2.6-6.2-4.3-8.2-.3 2-1.3 3.3-2.7 3.8.4-3.3-1-6.6-3.5-8.8C8.6 6 5 9 5 15.2 5 19.3 8 22 12 22z"/>'),
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.3 2.2 1.6 3.8 3.9 4v3.2c-1.5 0-2.9-.4-4-1.2v6.3a5.8 5.8 0 11-5.8-5.8c.3 0 .6 0 .9.1v3.3a2.6 2.6 0 102 2.5V3z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 00-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  };
  const pf = (p) => `<span class="pf pf--${p}">${I[p]}</span>`;
  const label = (s) => String(s).replace(/^\S+\s/, ''); // strip leading emoji

  /* ------------------------------------------------------------ campaign */
  const KEY = 'gn:campaign';
  const UI_KEY = 'gn:app-ui';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const DISCOUNTS = [[10, 5], [20, 7.5], [30, 10], [40, 12.5], [50, 15]]; // keep in sync with js/site.js
  const discountFor = (n) => DISCOUNTS.reduce((d, [from, p]) => (n >= from ? p : d), 0);
  const COLORS = ['#FFC800', '#FFFFFF', '#FF4D4D', '#3DDC84', '#4D7CFF', '#111111'];
  const HUE = { auto: 210, finance: 150, edu: 262, beauty: 330, food: 22, games: 285, realty: 190, other: 45 };
  const RATES = { tt: { posts: 120, views: 80000 }, yt: { posts: 60, views: 65000 } }; // as on the site
  const WARM = 14;

  const camp = Object.assign({
    brand: '', site: '', niche: 'edu', nicheOwn: '', geoOwn: '', bio: '', geo: ['ua'], tt: 6, yt: 4, months: 1,
    topics: [], off: [], template: 'plate',
    cta: { mode: 'gen', text: '', color: COLORS[0], pos: 'bottom', img: null },
  }, read(KEY) || {});
  if (!T.topics[camp.niche]) camp.niche = 'other';
  if (!T.templates[camp.template]) camp.template = 'plate';
  const styleImg = (k) => T.logo.replace(/logo-mark\.png.*$/, '') + 'styles/' + T.templates[k][2] + '.jpg';
  if (!camp.topics.length) camp.topics = T.topics[camp.niche].slice(0, 3).map((t) => t[0]);
  camp.off = camp.off || [];
  camp.cta = Object.assign({ mode: 'gen', text: '', color: COLORS[0], pos: 'bottom', img: null }, camp.cta || {});
  const save = () => write(KEY, camp);

  const ui = Object.assign({ stage: 'month', auto: true, tab: 'planned' }, read(UI_KEY) || {});
  const saveUi = () => write(UI_KEY, ui);
  const live = () => ui.stage === 'month';

  const brandName = () => camp.brand || (isUk ? 'Ваш бренд' : 'Your brand');
  const slug = () => (camp.brand.toLowerCase().replace(/[^a-z0-9а-яіїєґ_.]/gi, '').slice(0, 18)) || (isUk ? 'вашбренд' : 'yourbrand');
  const activeTopics = () => camp.topics.filter((t) => !camp.off.includes(t));
  const ctaText = () => camp.cta.text || T.ctaDefault;

  /* ------------------------------------------------------------ demo data */
  // Seeded so the numbers stay put between visits and re-renders.
  function rng(seed) {
    let a = 0;
    for (const ch of seed) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0);
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  let cache = null;
  function data() {
    const sig = [ui.stage, camp.brand, camp.niche, camp.tt, camp.yt, activeTopics().join('|')].join('#');
    if (cache && cache.sig === sig) return cache;
    const r = rng(sig);
    const total = camp.tt + camp.yt;
    const monthViews = camp.tt * RATES.tt.views + camp.yt * RATES.yt.views;
    const monthPosts = camp.tt * RATES.tt.posts + camp.yt * RATES.yt.posts;

    // accounts
    const accounts = [];
    for (let i = 0; i < camp.tt; i++) accounts.push({ pf: 'tiktok', name: '@' + slug() + (i ? '.' + (i + 1) : '') });
    for (let i = 0; i < camp.yt; i++) accounts.push({ pf: 'youtube', name: `${brandName()} ${A.accounts.channel} ${i + 1}` });
    const weights = accounts.map(() => 0.4 + r() * 1.3);
    const wsum = weights.reduce((a, b) => a + b, 0) || 1;
    accounts.forEach((a, i) => {
      if (!live()) { Object.assign(a, { status: 'warm', day: 1, views: 0, followers: 0 }); return; }
      const v = (monthViews * weights[i]) / wsum;
      Object.assign(a, { status: 'live', views: v, followers: Math.round(v * (0.008 + r() * 0.012)) + 40 });
    });
    if (live() && accounts.length >= 5) { const a = accounts[2]; a.status = 'attention'; a.views *= 0.25; a.followers = Math.round(a.followers * 0.4); }

    // views per day (30 days, growing as accounts gain trust)
    let series = [];
    if (live()) {
      const raw = Array.from({ length: 30 }, (_, i) => (0.55 + (0.9 * i) / 29) * (0.84 + r() * 0.32));
      const s = raw.reduce((a, b) => a + b, 0);
      series = raw.map((x) => Math.round((x / s) * monthViews));
      series[29] += monthViews - series.reduce((a, b) => a + b, 0); // exact monthly total
    }
    const views = series.reduce((a, b) => a + b, 0);
    const followers = accounts.reduce((a, b) => a + b.followers, 0);
    const clicks = Math.round(views * (0.0036 + r() * 0.0014));

    // videos
    const topics = activeTopics().length ? activeTopics() : camp.topics;
    const liveAcc = accounts.filter((a) => a.status !== 'attention');
    const published = [];
    if (live()) {
      for (let i = 0; i < 18; i++) {
        const big = r() < 0.18;
        const v = Math.round((big ? 120000 + r() * 520000 : 2500 + r() * 38000));
        published.push({
          id: 'p' + i, topic: topics[i % topics.length], n: 40 - i, acc: liveAcc[i % liveAcc.length],
          views: v, likes: Math.round(v * (0.04 + r() * 0.05)), clicks: Math.round(v * (0.003 + r() * 0.003)),
          hours: 2 + i * 5 + Math.round(r() * 3),
        });
      }
    }
    const SLOTS = ['10:00', '13:30', '16:00', '19:00', '21:30'];
    const planned = Array.from({ length: 8 }, (_, i) => ({
      id: 'q' + i, topic: topics[(i + 2) % topics.length], n: live() ? 41 + i : i + 1,
      acc: liveAcc[(i + 1) % liveAcc.length] || accounts[0],
      day: live() ? (i < 4 ? 0 : 1) : null, time: SLOTS[i % SLOTS.length],
    }));
    cache = { sig, accounts, series, views, followers, clicks, monthPosts, published, planned, posts: live() ? Math.round(monthPosts * 0.97) : 0 };
    return cache;
  }
  // per-session edits on top of the generated lists
  const skipped = new Set();
  const approved = new Set();
  const own = []; // own videos added by link

  /* ------------------------------------------------------------ shared UI */
  const view = $('[data-view]');
  const toastEl = $('[data-toast]');
  let toastT;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.hidden = false;
    toastEl.classList.remove('is-on'); void toastEl.offsetWidth; toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.hidden = true; }, 2800);
  }

  // modal
  const modal = $('[data-modal]');
  const mPanel = $('[data-modal-panel]');
  let mOpener = null;
  function openModal(html, labelText, cls = '') {
    mOpener = document.activeElement;
    mPanel.className = 'app-modal__panel ' + cls;
    mPanel.setAttribute('aria-label', labelText);
    mPanel.innerHTML = `<button class="round round--sm app-modal__x" type="button" data-close aria-label="${esc(A.videos.close)}">${I.x}</button>${html}`;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    ($('input, button:not(.app-modal__x)', mPanel) || $('.app-modal__x', mPanel)).focus();
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    mPanel.innerHTML = '';
    document.body.classList.remove('is-locked');
    if (mOpener) mOpener.focus();
  }
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); if (!help.hidden) toggleHelp(false); }
    if (e.key === 'Tab' && !modal.hidden) {
      const f = $$('button, input, [href]', mPanel).filter((x) => !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ------------------------------------------------------------ video thumb */
  // A small vertical "phone frame" of a video in the campaign's template.
  function thumb(v, { big = false, stat = true } = {}) {
    const hue = HUE[camp.niche] ?? 45;
    const t = camp.template;
    const cta = camp.cta.mode === 'upload' && camp.cta.img
      ? `<span class="vt__cta vt__cta--img vt__cta--${camp.cta.pos}"><img src="${camp.cta.img}" alt=""></span>`
      : `<span class="vt__cta vt__cta--${camp.cta.pos}" style="--c:${camp.cta.color};--ink:${['#FFFFFF', '#FFC800', '#3DDC84'].includes(camp.cta.color) ? '#111' : '#fff'}"><img src="${T.logo}" alt="" width="12" height="12">${esc(ctaText())}</span>`;
    return `<div class="vt tpl-${t}${big ? ' vt--big' : ''}" style="--hue:${hue + ((v.n * 23) % 60)}">
      <span class="vt__bg"><i></i><i></i></span>
      <img class="vt__media" src="${styleImg(t)}" alt="" loading="lazy">
      ${t === 'hook' ? `<span class="vt__hook">${esc(v.topic)}</span>` : ''}
      ${t === 'captions' ? `<span class="vt__caps">${esc(v.topic)}</span>` : ''}
      ${t === 'clean' ? `<span class="vt__logo"><img src="${T.logo}" alt="" width="12" height="12">${esc(brandName())}</span>` : ''}
      ${t === 'brandbar' ? `<span class="vt__bar"><img src="${T.logo}" alt="" width="14" height="14"><b>${esc(brandName())}</b></span>` : ''}
      ${cta}
      ${stat && v.views ? `<span class="vt__views">${I.play}${short(v.views)}</span>` : ''}
      ${v.acc ? `<span class="vt__pf">${pf(v.acc.pf)}</span>` : ''}
    </div>`;
  }
  function openVideo(v) {
    openModal(`<div class="vprev">${thumb(v, { big: true, stat: false })}
      <div class="vprev__meta"><p class="eyebrow">${A.videos.preview}</p><h2 class="h3">${esc(v.topic)} · #${v.n}</h2>
      <p class="vprev__acc">${pf(v.acc.pf)}${esc(v.acc.name)}</p>
      ${v.views ? `<dl class="vstats">${[[I.eye, v.views, A.videos.views], [I.heart, v.likes, A.videos.likes], [I.click, v.clicks, A.videos.clicks]].map(([ic, n, l]) => `<div>${ic}<dt>${l}</dt><dd>${fmt(n)}</dd></div>`).join('')}</dl>` : ''}
      </div></div>`, A.videos.preview, 'app-modal__panel--video');
  }

  /* ------------------------------------------------------------ chart */
  // Single series (views per day), so no legend; hover shows the exact day.
  function chart(series) {
    const H = A.home;
    if (!series.length) {
      return `<div class="chart chart--empty"><div class="chart__ghost" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i style="--h:${10 + ((i * 37) % 30)}%"></i>`).join('')}</div><p>${I.clock}${fill(H.chartEmpty, { d: WARM - 1 })}</p></div>`;
    }
    const max = Math.max(...series);
    const top = Math.ceil(max / 10000) * 10000 || 10;
    const W = 600, Hh = 200;
    const pts = series.map((v, i) => [(i / (series.length - 1)) * W, Hh - (v / top) * Hh]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = `${line} L${W} ${Hh} L0 ${Hh} Z`;
    const today = new Date();
    const dateOf = (i) => { const d = new Date(today); d.setDate(d.getDate() - (series.length - 1 - i)); return d; };
    const dLabel = (d) => d.toLocaleDateString(isUk ? 'uk-UA' : 'en-US', { day: 'numeric', month: 'short' });
    const ticks = [0, 0.5, 1].map((k) => `<span style="--y:${(1 - k) * 100}%">${short(top * k)}</span>`).join('');
    const xt = [0, 7, 14, 21, 29].map((i) => `<span style="--x:${(i / 29) * 100}%">${dLabel(dateOf(i))}</span>`).join('');
    const rows = series.map((v, i) => `<tr><td>${dLabel(dateOf(i))}</td><td>${fmt(v)}</td></tr>`).join('');
    return `<div class="chart" data-chart='${JSON.stringify(series)}'>
      <div class="chart__plot">
        <div class="chart__y" aria-hidden="true">${ticks}</div>
        <svg class="chart__svg" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="${esc(H.chart)}: ${fmt(series[0])} → ${fmt(series[series.length - 1])}">
          <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC800" stop-opacity=".28"/><stop offset="1" stop-color="#FFC800" stop-opacity="0"/></linearGradient></defs>
          <path d="${area}" fill="url(#cg)"/>
          <path d="${line}" fill="none" stroke="#FFC800" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        </svg>
        <div class="chart__hover" data-hover aria-hidden="true"><i class="chart__x"></i><i class="chart__dot"></i><div class="chart__tip"><b></b><span></span></div></div>
      </div>
      <div class="chart__xl" aria-hidden="true">${xt}</div>
      <button type="button" class="chart__tbtn" data-table-toggle aria-expanded="false">${H.chartTable}</button>
      <table class="chart__table" hidden><thead><tr><th>${H.day}</th><th>${H.views}</th></tr></thead><tbody>${rows}</tbody></table>
    </div>`;
  }
  function bindChart(root) {
    const c = $('[data-chart]', root);
    if (!c) return;
    const series = JSON.parse(c.dataset.chart);
    const plot = $('.chart__plot', c);
    const hov = $('[data-hover]', c);
    const top = Math.ceil(Math.max(...series) / 10000) * 10000 || 10;
    const today = new Date();
    const move = (x) => {
      const r = plot.getBoundingClientRect();
      const i = Math.max(0, Math.min(series.length - 1, Math.round(((x - r.left) / r.width) * (series.length - 1))));
      const d = new Date(today); d.setDate(d.getDate() - (series.length - 1 - i));
      hov.style.setProperty('--x', (i / (series.length - 1)) * 100 + '%');
      hov.style.setProperty('--y', (1 - series[i] / top) * 100 + '%');
      hov.classList.toggle('is-left', i > series.length * 0.7);
      $('b', hov).textContent = fmt(series[i]);
      $('span', hov).textContent = d.toLocaleDateString(isUk ? 'uk-UA' : 'en-US', { weekday: 'short', day: 'numeric', month: 'long' });
      hov.classList.add('is-on');
    };
    plot.addEventListener('pointermove', (e) => move(e.clientX));
    plot.addEventListener('pointerdown', (e) => move(e.clientX));
    plot.addEventListener('pointerleave', () => hov.classList.remove('is-on'));
    const tb = $('[data-table-toggle]', c);
    tb.addEventListener('click', () => {
      const t = $('table', c);
      t.hidden = !t.hidden;
      tb.setAttribute('aria-expanded', String(!t.hidden));
      tb.textContent = t.hidden ? A.home.chartTable : A.home.chartHide;
    });
  }

  /* ------------------------------------------------------------ helpers */
  const when = (v) => {
    if (v.day == null) return A.videos.waitsWarm;
    return `${v.day === 0 ? A.videos.today : A.videos.tomorrow}, ${v.time}`;
  };
  const ago = (h) => (h < 24 ? fill(A.videos.ago.h, { n: h }) : fill(A.videos.ago.d, { n: Math.round(h / 24) }));
  const plannedList = () => [...own, ...data().planned.filter((v) => !skipped.has(v.id))];
  const head = (title, sub) => `<header class="v-head"><h2 class="v-title">${title}</h2>${sub ? `<p class="v-sub">${sub}</p>` : ''}</header>`;

  /* ------------------------------------------------------------ views */
  const VIEWS = {
    home() {
      const H = A.home;
      const d = data();
      const total = camp.tt + camp.yt;
      const step = live() ? 3 : 1;
      const kpi = live()
        ? [[d.views, fmt(Math.round(d.views / Math.max(1, total)))], [d.followers, fmt(Math.round(d.followers * 0.31))], [d.clicks, num(Math.round((d.clicks / Math.max(1, d.views)) * 1000) / 10)], [d.posts, fmt(Math.round(d.posts / 30))]]
        : null;
      const next = plannedList().slice(0, 4);
      const top = [...d.published].sort((a, b) => b.views - a.views).slice(0, 3);
      const hour = new Date().getHours();
      return `
        <section class="hello">
          <h2 class="hello__t">${A.hello[Math.floor(((hour + 2) % 24) / 6)]}, <em>${esc(brandName())}</em></h2>
          <p class="hello__s">${I.check}${A.nothingToDo}</p>
        </section>
        <section class="card journey" aria-label="${H.journey}">
          <h3 class="card__t">${H.journey}</h3>
          <ol class="journey__steps">${H.steps.map(([t, s], i) => {
            const state = i < step ? 'done' : i === step ? 'cur' : 'todo';
            const sub = live() ? H.stepsDone[i] : fill(s, { d: 1 });
            return `<li class="is-${state}"><span class="journey__dot">${state === 'done' ? I.check : i + 1}</span><b>${t}</b><small>${sub}</small>${i === 1 && !live() ? `<span class="journey__bar"><i style="width:${(1 / WARM) * 100}%"></i></span>` : ''}</li>`;
          }).join('')}</ol>
        </section>
        <section class="kpis4">${H.kpis.map(([l, s], i) => `<div class="card kpi4">
          <span class="kpi4__l">${l}</span>
          <b class="kpi4__v">${kpi ? fmt(kpi[i][0]) : '—'}</b>
          <small class="kpi4__s">${kpi ? fill(H.hints[i], { v: kpi[i][1] }) : `${s} · ${H.kpiSoon}`}</small>
        </div>`).join('')}</section>
        <div class="home-grid">
          <section class="card">
            <div class="card__h"><div><h3 class="card__t">${H.chart}</h3><small class="card__s">${H.chartSub}</small></div><span class="chip">${H.demoData}</span></div>
            ${chart(d.series)}
          </section>
          <section class="card">
            <div class="card__h"><h3 class="card__t">${H.next}</h3><a class="card__link" href="#videos">${H.allVideos}${I.arrow}</a></div>
            <ul class="nextlist">${next.map((v) => `<li><button type="button" class="nextlist__th" data-video="${v.id}" aria-label="${esc(A.videos.preview)}">${thumb(v, { stat: false })}</button><div><b>${esc(v.topic)}</b><small>${pf(v.acc.pf)}${esc(v.acc.name)}</small><small class="nextlist__w">${I.clock}${when(v)}</small></div></li>`).join('')}</ul>
          </section>
        </div>
        <section class="card">
          <div class="card__h"><h3 class="card__t">${H.top}</h3></div>
          ${top.length ? `<ul class="tops">${top.map((v, i) => `<li><button type="button" data-video="${v.id}" aria-label="${esc(A.videos.preview)}">${thumb(v, { stat: false })}</button><span class="tops__n">${i + 1}</span>
            <div class="tops__b"><b>${esc(v.topic)}</b><small>${pf(v.acc.pf)}${esc(v.acc.name)}</small>
            <dl class="vstats vstats--col">${[[I.eye, v.views, A.videos.views], [I.heart, v.likes, A.videos.likes], [I.click, v.clicks, A.videos.clicks]].map(([ic, n, l]) => `<div>${ic}<dd>${fmt(n)}</dd><dt>${l}</dt></div>`).join('')}</dl></div></li>`).join('')}</ul>` : `<p class="empty">${I.flame}${H.topEmpty}</p>`}
        </section>`;
    },

    videos() {
      const V = A.videos;
      const d = data();
      const list = ui.tab === 'planned' ? plannedList() : d.published;
      const card = (v) => {
        const planned = ui.tab === 'planned';
        const isApproved = approved.has(v.id);
        const status = v.own ? `<span class="chip chip--accent">${V.cutting}</span>` : planned ? `<span class="chip">${I.clock}${when(v)}</span>` : `<span class="chip">${ago(v.hours)}</span>`;
        return `<li class="vcard">
          <button type="button" class="vcard__th" data-video="${v.id}" aria-label="${esc(V.preview)}: ${esc(v.topic)}">${thumb(v)}</button>
          <div class="vcard__b">
            <b class="vcard__t">${esc(v.topic)} <span>#${v.n}</span></b>
            <small class="vcard__acc">${pf(v.acc.pf)}${esc(v.acc.name)}</small>
            ${status}
            ${!planned ? `<dl class="vstats vstats--sm">${[[I.eye, v.views], [I.heart, v.likes], [I.click, v.clicks]].map(([ic, n]) => `<div>${ic}<dd>${short(n)}</dd></div>`).join('')}</dl>` : ''}
            ${planned && !v.own ? `<div class="vcard__act">
              ${!ui.auto ? (isApproved ? `<span class="vcard__ok">${I.check}${V.approved}</span>` : `<button type="button" class="btn btn--primary btn--sm" data-approve="${v.id}">${I.check}${V.approve}</button>`) : ''}
              <button type="button" class="btn btn--ghost btn--sm" data-skip="${v.id}">${V.skip}</button>
            </div>` : ''}
          </div>
        </li>`;
      };
      const empty = ui.tab === 'published' && !list.length;
      return `${head(V.title, V.sub)}
        <section class="card vtools">
          <form class="addlink" data-addlink novalidate>
            <label for="addlink" class="d-label">${V.add}</label>
            <div class="addlink__row"><span class="addlink__ic">${I.link}</span><input class="input" id="addlink" name="url" type="url" inputmode="url" placeholder="${esc(V.addPh)}" autocomplete="off"><button class="btn btn--primary" type="submit">${I.plus}${V.addBtn}</button></div>
            <p class="form-error" data-addlink-err hidden>${V.addErr}</p>
          </form>
          <label class="switch">
            <input type="checkbox" data-auto ${ui.auto ? 'checked' : ''}>
            <span class="switch__ui" aria-hidden="true"></span>
            <span><b>${V.auto}</b><small>${ui.auto ? V.autoOn : V.autoOff}</small></span>
          </label>
        </section>
        <div class="d-tabs vtabs" role="tablist">${Object.entries(V.tabs).map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${ui.tab === k}" aria-pressed="${ui.tab === k}">${l} <span>${k === 'planned' ? plannedList().length : d.published.length}</span></button>`).join('')}</div>
        ${empty ? `<p class="empty card">${I.clock}${fill(V.emptyPublished, { d: WARM - 1 })}</p>` : `<ul class="vgrid">${list.map(card).join('')}</ul>`}`;
    },

    accounts() {
      const C = A.accounts;
      const d = data();
      const total = camp.tt + camp.yt;
      const disc = discountFor(total);
      const LIMIT = 12;
      const showAll = view.dataset.all === '1';
      const rows = (showAll ? d.accounts : d.accounts.slice(0, LIMIT)).map((a) => {
        const st = a.status === 'warm' ? `<span class="st st--warm"><i></i>${fill(C.warm, { d: a.day })}</span><span class="acc__bar"><i style="width:${(a.day / WARM) * 100}%"></i></span>`
          : a.status === 'attention' ? `<span class="st st--att">${I.alert}${C.attention}</span><small class="acc__hint">${C.attentionHint}</small>`
          : `<span class="st st--live"><i></i>${C.live}</span>`;
        return `<li class="acc${a.status === 'attention' ? ' acc--att' : ''}">
          <div class="acc__name">${pf(a.pf)}<b>${esc(a.name)}</b></div>
          <div class="acc__st">${st}</div>
          <div class="acc__n"><small>${C.cols[2]}</small><b>${a.followers ? fmt(a.followers) : '—'}</b></div>
          <div class="acc__n"><small>${C.cols[3]}</small><b>${a.views ? fmt(a.views) : '—'}</b></div>
        </li>`;
      }).join('');
      return `${head(C.title, C.sub)}
        <section class="acc-sum">
          <div class="card"><span class="kpi4__l">${C.total}</span><b class="kpi4__v">${total}</b><small class="kpi4__s">${pf('tiktok')} ${camp.tt} · ${pf('youtube')} ${camp.yt}</small></div>
          <div class="card"><span class="kpi4__l">${C.discount}</span><b class="kpi4__v ${disc ? 'is-ok' : ''}">${disc ? '−' + num(disc) + '%' : '0%'}</b><small class="kpi4__s">${disc ? C.discountSub : C.noDiscount}</small></div>
          <button type="button" class="card acc-add" data-add-acc>${I.plus}<b>${C.add}</b><small>${A.accounts.modal.sub}</small></button>
        </section>
        <section class="card acc-list">
          <div class="acc acc--head" aria-hidden="true">${C.cols.map((c) => `<span>${c}</span>`).join('')}</div>
          <ul>${rows}</ul>
          ${!showAll && d.accounts.length > LIMIT ? `<button type="button" class="btn btn--ghost btn--sm acc-more" data-all>${fill(C.showAll, { n: d.accounts.length })}</button>` : ''}
        </section>`;
    },

    campaign() {
      const C = A.campaign;
      const total = camp.tt + camp.yt;
      const disc = discountFor(total);
      const pay = new Date(); pay.setDate(pay.getDate() + (live() ? 16 : 30));
      const all = [...new Set([...T.topics[camp.niche].map((t) => t[0]), ...camp.topics])];
      const sample = { topic: activeTopics()[0] || all[0], n: 7, acc: null };
      return `${head(C.title, C.sub)}
        <div class="camp-grid">
          <section class="card camp-brand">
            <h3 class="card__t">${C.brand}</h3>
            <div class="field"><label for="c-brand">${C.name}</label><input class="input" id="c-brand" data-c="brand" maxlength="60" value="${esc(camp.brand)}" placeholder="${esc(brandName())}"></div>
            <div class="field"><label for="c-bio">${C.bio}</label><textarea class="input" id="c-bio" data-c="bio" maxlength="120" rows="2" placeholder="${esc(C.bioPh)}">${esc(camp.bio)}</textarea></div>
            <div class="field"><label for="c-site">${C.site}</label><input class="input" id="c-site" data-c="site" maxlength="120" value="${esc(camp.site)}" placeholder="example.com"></div>
            <div class="camp-tags"><span class="d-label">${C.niche}</span><span class="chip">${esc(camp.niche === 'other' && camp.nicheOwn ? camp.nicheOwn : label(T.niches[camp.niche] || ''))}</span><span class="d-label">${C.geo}</span>${camp.geo.map((g) => `<span class="chip">${esc(g === 'world' && camp.geoOwn ? '🌍 ' + camp.geoOwn : T.geos[g] || g)}</span>`).join('')}</div>
          </section>
          <section class="card camp-plan">
            <h3 class="card__t">${C.plan}</h3>
            <p class="camp-plan__line">${pf('tiktok')}${pf('youtube')}<b>${fill(C.planLine, { tt: camp.tt, yt: camp.yt })}</b>${disc ? `<span class="chip chip--ok">−${num(disc)}%</span>` : ''}</p>
            <dl class="camp-plan__dl"><div><dt>${C.monthly}</dt><dd>${fill(T.months, { m: camp.months })}</dd></div><div><dt>${C.nextPay}</dt><dd>${pay.toLocaleDateString(isUk ? 'uk-UA' : 'en-US', { day: 'numeric', month: 'long' })}</dd></div></dl>
            <div class="camp-plan__act"><button type="button" class="btn btn--ghost btn--sm" data-invoices>${C.invoices}</button><button type="button" class="btn btn--ghost btn--sm" data-add-acc>${I.plus}${A.accounts.add}</button></div>
            <button type="button" class="camp-plan__pause" data-pause>${C.pause}</button>
          </section>
          <section class="card camp-topics">
            <h3 class="card__t">${C.topics}</h3><p class="card__s">${C.topicsSub}</p>
            <div class="d-chips">${all.map((t) => {
              const on = camp.topics.includes(t) && !camp.off.includes(t);
              return `<button type="button" class="d-chip" data-topic="${esc(t)}" aria-pressed="${on}">${on ? I.check : I.plus}${esc(t)}</button>`;
            }).join('')}</div>
            <form class="addlink addlink--topic" data-addtopic><div class="addlink__row"><input class="input" name="t" maxlength="60" placeholder="${esc(C.addTopicPh)}" aria-label="${esc(C.addTopic)}"><button class="btn btn--ghost" type="submit">${I.plus}${C.addTopic}</button></div></form>
          </section>
          <section class="card camp-look">
            <h3 class="card__t">${C.template}</h3>
            <div class="camp-look__row">
              <div class="camp-look__pv">${thumb(sample, { stat: false })}</div>
              <div class="camp-look__opts">
                <div class="tpl-opts" role="radiogroup" aria-label="${esc(C.template)}">${Object.entries(T.templates).map(([k, [n, , , , tags]]) => `<button type="button" role="radio" class="tpl-opt" data-tpl="${k}" aria-checked="${camp.template === k}"><img src="${styleImg(k)}" alt="" loading="lazy"><span><b>${n}</b><small>${tags.join(' · ')}</small></span></button>`).join('')}</div>
                <h4 class="d-label camp-look__h">${C.cta}</h4>
                ${camp.cta.mode === 'upload' && camp.cta.img ? `<p class="card__s">${C.ctaImg}</p>` : `
                <div class="field"><label for="c-cta">${C.ctaText}</label><input class="input" id="c-cta" data-cta maxlength="50" value="${esc(camp.cta.text)}" placeholder="${esc(T.ctaDefault)}"></div>
                <span class="d-label">${C.color}</span>
                <div class="st-swatches">${COLORS.map((c) => `<button type="button" class="st-swatch" data-color="${c}" style="--c:${c}" aria-pressed="${c === camp.cta.color}" aria-label="${c}"></button>`).join('')}</div>`}
              </div>
            </div>
          </section>
        </div>`;
    },
  };

  /* ------------------------------------------------------------ binding */
  const BIND = {
    home(root) { bindChart(root); },
    videos(root) {
      $('[data-auto]', root).addEventListener('change', (e) => { ui.auto = e.target.checked; saveUi(); render(); });
      $('[data-addlink]', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = $('input', e.target);
        const ok = /^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|tiktok\.com|twitch\.tv|kick\.com|instagram\.com|drive\.google\.com)\/\S+/i.test(inp.value.trim());
        $('[data-addlink-err]', root).hidden = ok;
        inp.setAttribute('aria-invalid', String(!ok));
        if (!ok) { inp.focus(); return; }
        const d = data();
        const u = new URL(inp.value.trim());
        own.unshift({ id: 'own' + own.length, own: true, topic: (u.hostname.replace(/^www\./, '') + u.pathname).slice(0, 34), n: own.length + 1, acc: d.accounts[0], day: null });
        ui.tab = 'planned';
        toast(A.videos.added);
        render();
      });
    },
    accounts() {},
    campaign(root) {
      let t;
      const later = () => { clearTimeout(t); t = setTimeout(() => { save(); cache = null; toast(A.campaign.saved); refreshMe(); }, 700); };
      $$('[data-c]', root).forEach((inp) => inp.addEventListener('input', () => { camp[inp.dataset.c] = inp.value.trim(); later(); }));
      const ctaIn = $('[data-cta]', root);
      if (ctaIn) ctaIn.addEventListener('input', () => { camp.cta.text = ctaIn.value.trim(); repaintSample(root); later(); });
      $('[data-addtopic]', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = $('input', e.target);
        const v = inp.value.trim();
        if (!v) return;
        if (!camp.topics.includes(v)) camp.topics.push(v);
        camp.off = camp.off.filter((x) => x !== v);
        save(); cache = null; toast(A.campaign.saved); render(); $('[data-addtopic] input').focus();
      });
    },
  };
  function repaintSample(root) {
    const pv = $('.camp-look__pv', root);
    if (pv) pv.innerHTML = thumb({ topic: activeTopics()[0] || camp.topics[0], n: 7, acc: null }, { stat: false });
  }

  // delegated clicks (survive re-renders)
  view.addEventListener('click', (e) => {
    const t = e.target;
    const vid = t.closest('[data-video]');
    if (vid) {
      const id = vid.dataset.video;
      const v = [...plannedList(), ...data().published].find((x) => x.id === id);
      if (v) openVideo(v);
      return;
    }
    const tab = t.closest('[data-tab]');
    if (tab) { ui.tab = tab.dataset.tab; saveUi(); render(); return; }
    const sk = t.closest('[data-skip]');
    if (sk) { skipped.add(sk.dataset.skip); toast(A.videos.skipped); render(); return; }
    const ap = t.closest('[data-approve]');
    if (ap) { approved.add(ap.dataset.approve); toast(A.videos.approvedToast); render(); return; }
    if (t.closest('[data-all]')) { view.dataset.all = '1'; render(); return; }
    if (t.closest('[data-add-acc]')) { addAccounts(); return; }
    if (t.closest('[data-invoices]')) { toast(A.campaign.invoicesToast); return; }
    if (t.closest('[data-pause]')) { toggleHelp(true); toast(A.campaign.pauseToast); return; }
    const tp = t.closest('[data-topic]');
    if (tp) {
      const v = tp.dataset.topic;
      const on = tp.getAttribute('aria-pressed') === 'true';
      if (on) { if (activeTopics().length <= 1) return; camp.off.push(v); }
      else { camp.off = camp.off.filter((x) => x !== v); if (!camp.topics.includes(v)) camp.topics.push(v); }
      save(); cache = null; toast(A.campaign.saved); render(); return;
    }
    const tpl = t.closest('[data-tpl]');
    if (tpl) { camp.template = tpl.dataset.tpl; save(); toast(A.campaign.saved); render(); return; }
    const col = t.closest('[data-color]');
    if (col) {
      camp.cta.color = col.dataset.color; save();
      $$('[data-color]', view).forEach((x) => x.setAttribute('aria-pressed', String(x === col)));
      repaintSample(view); toast(A.campaign.saved);
    }
  });
  function addAccounts() {
    const M = A.accounts.modal;
    const add = { tt: 0, yt: 0 };
    const total = () => camp.tt + camp.yt + add.tt + add.yt;
    const dTxt = () => { const d = discountFor(total()); return d ? fill(M.discount, { d: '−' + num(d) + '%' }) : A.accounts.noDiscount; };
    const row = (k) => `<div class="addacc__row">${pf(k === 'tt' ? 'tiktok' : 'youtube')}<b>${M[k]}</b>
      <div class="stepper"><button type="button" data-d="-1" data-k="${k}" aria-label="−">${I.minus}</button><output data-out="${k}">+0</output><button type="button" data-d="1" data-k="${k}" aria-label="+">${I.plus}</button></div></div>`;
    openModal(`<h2 class="h3">${M.title}</h2><p class="muted">${M.sub}</p>
      <div class="addacc">${row('tt')}${row('yt')}</div>
      <p class="addacc__sum"><b data-out="total">${fill(M.after, { n: total() })}</b><span data-out="disc">${dTxt()}</span></p>
      <button type="button" class="btn btn--primary btn--lg btn--block" data-send disabled>${M.send}</button>`, M.title, 'app-modal__panel--narrow');
    mPanel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (b) {
        const k = b.dataset.k;
        add[k] = Math.max(0, Math.min(500, add[k] + Number(b.dataset.d)));
        $(`[data-out="${k}"]`, mPanel).textContent = '+' + add[k];
        $('[data-out="total"]', mPanel).textContent = fill(M.after, { n: total() });
        $('[data-out="disc"]', mPanel).textContent = dTxt();
        $('[data-send]', mPanel).disabled = !(add.tt + add.yt);
      }
      if (e.target.closest('[data-send]')) { closeModal(); toggleHelp(true); toast(M.sent); }
    });
  }

  /* ------------------------------------------------------------ manager chat */
  const help = $('[data-help]');
  const helpBtns = $$('[data-help-toggle]');
  function toggleHelp(force) {
    const open = force ?? help.hidden;
    help.hidden = !open;
    helpBtns[0].setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('help-open', open);
    if (open) $('input', help).focus();
  }
  helpBtns.forEach((b) => b.addEventListener('click', () => toggleHelp()));
  $('[data-help-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('input', e.target);
    const v = inp.value.trim();
    if (!v) return;
    const log = $('[data-help-log]');
    log.insertAdjacentHTML('beforeend', `<li class="msg msg--out">${esc(v)}</li>`);
    inp.value = '';
    log.scrollTop = log.scrollHeight;
    setTimeout(() => { log.insertAdjacentHTML('beforeend', `<li class="msg msg--in">${esc(A.help.auto)}</li>`); log.scrollTop = log.scrollHeight; }, 900);
  });

  /* ------------------------------------------------------------ router */
  const titleEl = $('[data-title]');
  const statusEl = $('[data-status]');
  function refreshMe() {
    $$('[data-brand-name]').forEach((el) => { el.textContent = brandName(); });
    titleEl.textContent = brandName();
    $$('[data-ava]').forEach((el) => { el.textContent = brandName().trim().charAt(0).toUpperCase(); });
    $$('[data-plan-line]').forEach((el) => { el.textContent = fill(A.campaign.planLine, { tt: camp.tt, yt: camp.yt }); });
    statusEl.className = 'app-status app-status--' + (live() ? 'live' : 'warm');
    statusEl.innerHTML = `<i></i>${live() ? A.status.live : A.status.warm}`;
    $$('[data-stage]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stage === ui.stage)));
  }
  let current = '';
  function render() {
    const id = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
    if (id !== current) delete view.dataset.all;
    const fresh = id !== current;
    current = id;
    view.innerHTML = VIEWS[id]();
    view.dataset.screen = id;
    BIND[id](view);
    titleEl.textContent = brandName();
    document.title = `${A.nav[id]} · ${A.title}`;
    $$('[data-nav]').forEach((a) => { if (a.dataset.nav === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    refreshMe();
    if (fresh) { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', render);

  // A lead the configurator could not deliver: show it and let the user resend.
  const LEAD_URL = 'https://app.gennect.cc/api/leads';
  const alertEl = $('[data-pending]');
  const pending = read('gn:pending-lead');
  if (pending && alertEl) {
    alertEl.hidden = false;
    const btn = $('[data-pending-retry]', alertEl);
    const text = $('[data-pending-text]', alertEl);
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = A.pending.sending;
      try {
        const res = await fetch(LEAD_URL, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pending) });
        if (!res.ok) throw new Error('bad status');
        try { localStorage.removeItem('gn:pending-lead'); } catch (e) { /* ignore */ }
        alertEl.hidden = true;
        toast(A.pending.ok);
      } catch (e) {
        text.textContent = A.pending.fail;
        btn.disabled = false;
        btn.textContent = A.pending.retry;
      }
    });
  }
  if (/[?&]welcome=1/.test(location.search)) {
    history.replaceState(null, '', location.pathname + location.hash);
    setTimeout(() => toast(A.welcome), 300);
  }
  $$('[data-stage]').forEach((b) => b.addEventListener('click', () => { ui.stage = b.dataset.stage; saveUi(); cache = null; skipped.clear(); approved.clear(); render(); }));
  render();
})();

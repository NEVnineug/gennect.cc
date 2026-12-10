// Page template. Every visible string comes from src/content/<lang>.mjs, so
// the Ukrainian and English pages share one markup.
import { icon, brand } from './icons.mjs';

let B = ''; // relative prefix to the site root ('' or '../')
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const map = (arr, fn) => arr.map(fn).join('');

const platformIcon = (p) => `<span class="pf pf--${p}">${brand[p]}</span>`;

function sectionHead(s, { center = false, id = '' } = {}) {
  return `<header class="sec-head${center ? ' sec-head--center' : ''}">
    <p class="eyebrow">${s.eyebrow}</p>
    <h2 class="h2"${id ? ` id="${id}"` : ''}>${s.title}</h2>
    ${s.sub ? `<p class="lead">${s.sub}</p>` : ''}
  </header>`;
}

/* ------------------------------------------------------------- mockups */

function dashboard(d) {
  const bars = [38, 44, 41, 52, 49, 58, 63, 60, 71, 69, 78, 86];
  return `<div class="dash" aria-hidden="true">
    <div class="dash__top">
      <div class="dash__dots"><i></i><i></i><i></i></div>
      <span class="dash__url">app.gennect.cc</span>
      <span class="dash__live"><i></i>${d.live}</span>
    </div>
    <div class="dash__body">
      <aside class="dash__side">
        <img src="${B}assets/logo-mark.png" alt="" width="28" height="28">
        <span class="is-on">${icon.chart}</span><span>${icon.scissors}</span><span>${icon.calendar}</span><span>${icon.pulse}</span><span>${icon.user}</span>
      </aside>
      <div class="dash__main">
        <div class="dash__head"><b>${d.title}</b><span class="chip">${d.period}</span></div>
        <div class="kpis">
          ${map(d.kpis, (k) => `<div class="kpi"><span>${k[0]}</span><b data-count="${k[1]}">${k[1]}</b><em class="${k[3] === 'neutral' ? '' : 'up'}">${k[2]}</em></div>`)}
        </div>
        <div class="dash__grid">
          <div class="panel panel--chart">
            <div class="panel__h"><span>${d.chart}</span><span class="legend">${platformIcon('tiktok')}TikTok ${platformIcon('youtube')}Shorts</span></div>
            <div class="bars">${map(bars, (h, i) => `<i style="--h:${h}%;--d:${i * 60}ms"><s style="--h2:${Math.round(h * 0.55)}%"></s></i>`)}</div>
          </div>
          <div class="panel panel--feed">
            <div class="panel__h"><span>${d.feed}</span></div>
            ${map(d.feedItems, (f, i) => `<div class="feed-row">${platformIcon(i % 2 ? 'youtube' : 'tiktok')}<span>${f[0]}</span><b>${f[1]}</b></div>`)}
          </div>
        </div>
      </div>
    </div>
    <div class="toast toast--a">${icon.sparkles}<span>${d.toast1}</span></div>
    <div class="toast toast--b">${icon.check}<span>${d.toast2}</span></div>
  </div>`;
}

const visuals = {
  content: (v) => `<div class="mock mock--content" aria-hidden="true">
    <div class="mock__label">${icon.sparkles}${v.label}</div>
    <div class="source">
      <div class="source__thumb">${icon.play}</div>
      <div class="source__meta"><b>${v.source}</b><span>${v.sourceMeta}</span></div>
    </div>
    <div class="timeline"><span style="--l:8%;--w:12%"></span><span style="--l:37%;--w:9%"></span><span style="--l:66%;--w:14%"></span><i></i></div>
    <div class="clips">
      ${map(v.clips, (c, i) => `<div class="clip clip--${i}"><div class="clip__score">${icon.flame}${c[0]}</div><div class="clip__brand"><img src="${B}assets/logo-mark.png" alt="" width="14" height="14">${v.brand}</div><div class="clip__cap">${c[1]}</div></div>`)}
    </div>
  </div>`,

  autopost: (v) => {
    const hours = [3, 2, 2, 3, 5, 7, 9, 10, 9, 8, 8, 9, 10, 9, 8, 9, 10, 11, 12, 12, 11, 9, 6, 4];
    return `<div class="mock mock--autopost" aria-hidden="true">
      <div class="mock__label">${icon.calendar}${v.label}</div>
      <div class="queue">
        ${map(v.queue, (q, i) => `<div class="queue__row"><span class="queue__time">${q[0]}</span>${platformIcon(i % 3 === 1 ? 'youtube' : 'tiktok')}<span class="queue__acc">${q[1]}</span><span class="status status--${q[2]}">${v.status[q[2]]}</span></div>`)}
      </div>
      <div class="hours">${map(hours, (h, i) => `<i style="--h:${h * 8}%" title="${i}:00"></i>`)}</div>
      <div class="hours__axis"><span>00:00</span><span>12:00</span><span>23:59</span></div>
    </div>`;
  },

  analytics: (v) => `<div class="mock mock--analytics" aria-hidden="true">
    <div class="mock__label">${icon.chart}${v.label}</div>
    <div class="mini-kpis">${map(v.kpis, (k) => `<div><span>${k[0]}</span><b>${k[1]}</b><em>${k[2]}</em></div>`)}</div>
    <svg class="spark" viewBox="0 0 300 90" preserveAspectRatio="none">
      <defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFC800" stop-opacity=".35"/><stop offset="1" stop-color="#FFC800" stop-opacity="0"/></linearGradient></defs>
      <path d="M0 78 L25 70 L50 72 L75 60 L100 62 L125 50 L150 54 L175 40 L200 42 L225 30 L250 26 L275 16 L300 10 L300 90 L0 90Z" fill="url(#sg)"/>
      <path class="spark__line" d="M0 78 L25 70 L50 72 L75 60 L100 62 L125 50 L150 54 L175 40 L200 42 L225 30 L250 26 L275 16 L300 10" fill="none" stroke="#FFC800" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="geo">${map(v.geo, (g) => `<div class="geo__row"><span>${g[0]}</span><i style="--w:${g[1]}%"></i><b>${g[1]}%</b></div>`)}</div>
  </div>`,

  health: (v) => {
    const cells = Array.from({ length: 40 }, (_, i) => (i === 13 ? 'warn' : i === 27 ? 'warm' : i % 11 === 5 ? 'warm' : 'ok'));
    return `<div class="mock mock--health" aria-hidden="true">
      <div class="mock__label">${icon.pulse}${v.label}</div>
      <div class="health-grid">${map(cells, (c) => `<i class="cell cell--${c}"></i>`)}</div>
      <div class="health-legend">${map(v.legend, (l) => `<span class="lg lg--${l[0]}"><i></i>${l[1]}</span>`)}</div>
      <div class="alert">${icon.swap}<div><b>${v.alertTitle}</b><span>${v.alertText}</span></div></div>
    </div>`;
  },

  profile: (v) => `<div class="mock mock--profile" aria-hidden="true">
    <div class="phone">
      <div class="phone__notch"></div>
      <div class="prof">
        <div class="prof__ava"><img src="${B}assets/logo-mark.png" alt="" width="40" height="40"></div>
        <b class="prof__name">${v.name}</b>
        <span class="prof__handle">${v.handle}</span>
        <div class="prof__stats">${map(v.stats, (s) => `<div><b>${s[0]}</b><span>${s[1]}</span></div>`)}</div>
        <p class="prof__bio">${v.bio}</p>
        <span class="prof__link">${icon.link}${v.link}</span>
        <div class="prof__grid">${map([0, 1, 2, 3, 4, 5], (i) => `<i class="t t--${i}"><span>${icon.play}${['1.2M', '840K', '2.6M', '410K', '96K', '1.1M'][i]}</span></i>`)}</div>
      </div>
    </div>
  </div>`,
};

/* ------------------------------------------------------------- sections */

function header(c) {
  return `<header class="site-header" data-header>
  <div class="wrap site-header__in">
    <a class="logo" href="./" aria-label="Gennect"><img src="${B}assets/logo-mark.png" alt="" width="32" height="32"><span>Gennect</span></a>
    <nav class="nav" aria-label="${c.nav.label}">${map(c.nav.items, (n) => `<a href="${n[0]}">${n[1]}</a>`)}</nav>
    <div class="site-header__actions">
      <div class="lang" role="group" aria-label="Language">${map(c.langs, (l) => `<a href="${l.href}"${l.current ? ' aria-current="page"' : ''} hreflang="${l.hreflang}">${l.label}</a>`)}</div>
      <button class="btn btn--ghost btn--sm hide-sm" type="button" data-buy>${c.nav.buy}</button>
      <button class="btn btn--primary btn--sm" type="button" data-studio-open>${c.nav.demo}</button>
      <button class="burger" type="button" aria-label="${c.nav.menu}" aria-expanded="false" aria-controls="mobile-nav" data-burger><i></i><i></i></button>
    </div>
  </div>
  <div class="mobile-nav" id="mobile-nav" hidden data-mobile-nav>
    <nav aria-label="${c.nav.label}">${map(c.nav.items, (n) => `<a href="${n[0]}">${n[1]}</a>`)}</nav>
    <button class="btn btn--ghost" type="button" data-buy>${c.nav.buy}</button>
  </div>
</header>`;
}

function hero(c) {
  const h = c.hero;
  return `<section class="hero">
  <video class="hero__orb" autoplay muted loop playsinline preload="metadata" aria-hidden="true" src="${B}assets/hero-orb.mp4"></video>
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="badge"><span class="badge__dot"></span>${h.eyebrow}</p>
      <h1 class="h1">${h.title}</h1>
      <p class="hero__sub">${h.sub}</p>
      <div class="hero__ctas">
        <button class="btn btn--primary btn--lg" type="button" data-studio-open>${icon.play}${h.cta1}</button>
        <a class="btn btn--ghost btn--lg" href="#calculator">${h.cta2}</a>
      </div>
      <p class="hero__note">${icon.check}${h.note}</p>
    </div>
    <div class="hero__visual">${dashboard(h.dash)}</div>
  </div>
  <div class="wrap">
    <ul class="hero__stats">${map(h.stats, (s) => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`)}</ul>
  </div>
</section>`;
}

function trust(c) {
  return `<section class="trust" aria-label="${c.trust.label}">
  <div class="wrap trust__in">
    <p>${c.trust.label}</p>
    <ul>${map(c.cases.items, (k) => `<li>${k.name}</li>`)}</ul>
    <div class="trust__pf">${platformIcon('tiktok')}<span>TikTok</span>${platformIcon('youtube')}<span>YouTube Shorts</span></div>
  </div>
</section>`;
}

function problem(c) {
  const p = c.problem;
  return `<section class="section" id="why">
  <div class="wrap">
    ${sectionHead(p)}
    <div class="pain">
      ${map(p.items, (it, i) => `<article class="pain__card"><span class="pain__n">0${i + 1}</span><h3>${it.t}</h3><p>${it.d}</p></article>`)}
    </div>
    <div class="bridge"><img src="${B}assets/logo-mark.png" alt="" width="36" height="36"><p>${p.bridge}</p></div>
  </div>
</section>`;
}

function pipeline(c) {
  const p = c.pipeline;
  const icons = [icon.target, icon.scissors, icon.calendar, icon.chart];
  return `<section class="section section--tight" id="how">
  <div class="wrap">
    ${sectionHead(p, { center: true })}
    <ol class="pipe">
      ${map(p.steps, (s, i) => `<li class="pipe__step"><span class="pipe__ico">${icons[i]}</span><span class="pipe__n">0${i + 1}</span><h3>${s.t}</h3><p>${s.d}</p></li>`)}
    </ol>
  </div>
</section>`;
}

function features(c) {
  const f = c.features;
  const ico = { content: icon.scissors, autopost: icon.calendar, analytics: icon.chart, health: icon.shield, profile: icon.user };
  return `<section class="section" id="platform">
  <div class="wrap">
    ${sectionHead(f, { center: true })}
    <div class="features">
      ${map(f.items, (it, i) => `<article class="feature${i % 2 ? ' feature--rev' : ''}" id="f-${it.id}">
        <div class="feature__copy">
          <p class="feature__tag">${ico[it.id]}${it.tag}</p>
          <h3 class="h3">${it.title}</h3>
          <p class="feature__desc">${it.desc}</p>
          <ul class="ticks">${map(it.bullets, (b) => `<li>${icon.check}<span>${b}</span></li>`)}</ul>
          ${it.result ? `<p class="feature__result"><b>${it.result[0]}</b>${it.result[1]}</p>` : ''}
          <div class="feature__ctas">
            <button class="btn btn--primary" type="button" data-demo-open="${it.id}">${icon.play}${it.cta}</button>
            <span class="feature__hint">${it.hint}</span>
          </div>
        </div>
        <div class="feature__visual">${visuals[it.id](it.visual)}</div>
      </article>`)}
    </div>
    <div class="extras">
      ${map(f.extras, (e) => `<div class="extra"><span class="extra__ico">${icon[e.icon]}</span><h4>${e.t}</h4><p>${e.d}</p></div>`)}
    </div>
  </div>
</section>`;
}

function managed(c) {
  const m = c.managed;
  return `<section class="section section--alt" id="managed">
  <div class="wrap">
    ${sectionHead(m)}
    <div class="split">
      <div class="split__col split__col--us">
        <h3>${m.us.title}</h3>
        <ul class="ticks">${map(m.us.items, (b) => `<li>${icon.check}<span>${b}</span></li>`)}</ul>
      </div>
      <div class="split__col">
        <h3>${m.you.title}</h3>
        <ul class="ticks ticks--muted">${map(m.you.items, (b) => `<li>${icon.check}<span>${b}</span></li>`)}</ul>
        <div class="split__time">${icon.clock}<span>${m.you.time}</span></div>
      </div>
    </div>
  </div>
</section>`;
}

function compare(c) {
  const m = c.compare;
  return `<section class="section" id="compare">
  <div class="wrap">
    ${sectionHead(m)}
    <div class="cmp" role="table" aria-label="${m.aria}">
      <div class="cmp__head" role="row"><span role="columnheader">${m.adTitle}</span><span role="columnheader">${icon.sparkles}${m.usTitle}</span></div>
      ${map(m.rows, (r) => `<div class="cmp__row" role="row"><span role="cell" class="cmp__bad">${icon.x}${r[0]}</span><span role="cell" class="cmp__good">${icon.check}${r[1]}</span></div>`)}
    </div>
    <div class="center"><button class="btn btn--primary btn--lg" type="button" data-studio-open>${icon.play}${m.cta}</button></div>
  </div>
</section>`;
}

function cases(c) {
  const k = c.cases;
  return `<section class="section section--alt" id="cases">
  <div class="wrap">
    ${sectionHead(k)}
    <div class="cases" data-cases>
      ${map(k.items, (it) => `<article class="case">
        <div class="case__shot"><img src="${B}assets/${it.shot}" alt="${attr(it.shotAlt)}" width="600" height="1012" loading="lazy" decoding="async"></div>
        <div class="case__body">
          <div class="case__top"><b class="case__name">${it.name}</b><span class="chip">${it.niche}</span></div>
          <p class="case__big"><b>${it.big}</b>${it.bigLabel}</p>
          <ul class="case__facts">${map(it.facts, (f) => `<li>${f}</li>`)}</ul>
          <dl class="case__stats">${map(it.stats, (s) => `<div><dt>${s[1]}</dt><dd>${s[0]}</dd></div>`)}</dl>
          <a class="case__link" href="${it.url}" target="_blank" rel="noopener noreferrer">${k.visit}${icon.arrow}</a>
        </div>
      </article>`)}
    </div>
    <div class="cases__nav"><button type="button" class="round" data-cases-prev aria-label="${k.prev}">${icon.arrowLeft}</button><button type="button" class="round" data-cases-next aria-label="${k.next}">${icon.arrow}</button></div>
  </div>
</section>`;
}

// Package builder (TikTok / YouTube account counts + term). Rendered on the
// page and again inside <template id="tpl-order"> for the checkout popup;
// js/site.js mounts every copy and keeps them in sync.
function orderBuilder(k) {
  const row = (id, label, note) => `<div class="ob__pf">
      <div class="ob__row">
        <div class="ob__label">${platformIcon(id === 'tt' ? 'tiktok' : 'youtube')}<div><b>${label}</b><small>${note}</small></div></div>
        <div class="stepper">
          <button type="button" data-ob-step="${id}" data-d="-1" aria-label="−1 ${attr(label)}">−</button>
          <input type="number" inputmode="numeric" min="0" max="1000" data-ob-input="${id}" aria-label="${attr(label)}">
          <button type="button" data-ob-step="${id}" data-d="1" aria-label="+1 ${attr(label)}">+</button>
        </div>
      </div>
      <input type="range" class="range" min="0" max="300" step="1" data-ob-range="${id}" aria-label="${attr(label)}">
    </div>`;
  return `<div class="ob" data-ob>
    ${row('tt', k.ttLabel, k.ttNote)}
    ${row('yt', k.ytLabel, k.ytNote)}
    <div><span class="d-label">${k.presetsLabel}</span><div class="d-chips">${map(k.presets, (p) => `<button type="button" class="d-chip" data-ob-preset="${p[0]},${p[1]}" aria-pressed="false">${p[2]}</button>`)}</div></div>
    <div><span class="d-label">${k.termLabel}</span><div class="d-chips">${map(Object.entries(k.terms), ([m, l]) => `<button type="button" class="d-chip" data-ob-term="${m}" aria-pressed="false">${l}</button>`)}</div>
    <p class="ob__note">${icon.info}${k.termNote}</p></div>
    <p class="form-error" data-ob-err hidden>${k.minErr}</p>
  </div>`;
}

function orderOut(k, { compact = false } = {}) {
  return `<div class="calc__views"><span>${k.viewsLabel}</span><b data-ob-out="views">0</b>${compact ? '' : `<small>${k.viewsNote}</small>`}<em class="calc__term" data-ob-out="term"></em></div>
    <div class="calc__grid">
      <div><span class="pf">${icon.layers}</span><span>${k.posts}</span><b data-ob-out="posts">0</b></div>
      <div><span class="pf">${icon.user}</span><span>${k.accounts}</span><b data-ob-out="accounts">0</b></div>
      <div><span class="pf">${icon.globe}</span><span>${k.geo}</span><b data-ob-out="geo">1</b></div>
      <div><span class="pf">${icon.clock}</span><span>${k.start}</span><b>${k.startVal}</b><small>${k.startNote}</small></div>
    </div>`;
}

function calculator(c) {
  const k = c.calc;
  return `<section class="section" id="calculator">
  <div class="wrap">
    ${sectionHead(k)}
    <div class="calc" data-calc>
      <div class="calc__controls">${orderBuilder(k)}</div>
      <div class="calc__out">
        ${orderOut(k)}
        <button class="btn btn--primary btn--lg btn--block" type="button" data-buy>${k.cta}</button>
        <button class="btn btn--ghost btn--block" type="button" data-lead-open data-offer="${attr(k.consultOffer)}">${k.ctaSecondary}</button>
        <ul class="calc__perks">${map(k.perks, (t) => `<li>${icon.check}${t}</li>`)}</ul>
      </div>
    </div>
  </div>
</section>`;
}

function start(c) {
  const s = c.start;
  return `<section class="section section--alt" id="start">
  <div class="wrap">
    ${sectionHead(s)}
    <ol class="steps">${map(s.steps, (t, i) => `<li><span>0${i + 1}</span><div><h3>${t.t}</h3><p>${t.d}</p></div></li>`)}</ol>
  </div>
</section>`;
}

function faq(c) {
  const f = c.faq;
  return `<section class="section" id="faq">
  <div class="wrap faq">
    <div class="faq__aside">
      ${sectionHead(f)}
      <button class="btn btn--ghost" type="button" data-lead-open data-offer="${attr(f.offer)}">${f.cta}</button>
    </div>
    <div class="faq__list">
      ${map(f.items, (q, i) => `<details class="qa"${i === 0 ? ' open' : ''}><summary>${q[0]}<span class="qa__ico">${icon.plus}</span></summary><div class="qa__a"><p>${q[1]}</p></div></details>`)}
    </div>
  </div>
</section>`;
}

function leadForm(c, idPrefix) {
  const l = c.lead;
  return `<form class="lead-form" novalidate data-lead-form>
    <input type="hidden" name="selectedOffer" value="" data-offer-input>
    <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" data-trap></label></div>
    <div class="field"><label for="${idPrefix}-name">${l.name}</label><input id="${idPrefix}-name" name="name" type="text" autocomplete="name" maxlength="120" required placeholder="${attr(l.namePh)}"><small class="field__err">${l.errRequired}</small></div>
    <div class="field"><label for="${idPrefix}-email">${l.email}</label><input id="${idPrefix}-email" name="email" type="email" autocomplete="email" maxlength="190" required placeholder="${attr(l.emailPh)}"><small class="field__err">${l.errEmail}</small></div>
    <div class="field"><label for="${idPrefix}-phone">${l.phone}</label><input id="${idPrefix}-phone" name="contact" type="tel" autocomplete="tel" maxlength="40" required placeholder="${attr(l.phonePh)}"><small class="field__err">${l.errPhone}</small></div>
    <p class="form-error" role="alert" hidden data-form-error></p>
    <button class="btn btn--primary btn--lg btn--block" type="submit">${l.submit}</button>
    <p class="form-note">${l.note}</p>
  </form>
  <div class="form-done" hidden data-form-done>
    <span class="form-done__ico">${icon.check}</span>
    <h3>${l.doneTitle}</h3>
    <p>${l.doneText}</p>
  </div>`;
}

function contact(c) {
  const k = c.contact;
  return `<section class="section contact" id="contact">
  <div class="wrap contact__in">
    <div class="contact__copy">
      ${sectionHead(k)}
      <ul class="ticks">${map(k.points, (b) => `<li>${icon.check}<span>${b}</span></li>`)}</ul>
    </div>
    <div class="contact__card">${leadForm(c, 'c')}</div>
  </div>
</section>`;
}

function footer(c) {
  const f = c.footer;
  return `<footer class="site-footer">
  <div class="wrap site-footer__in">
    <div>
      <a class="logo" href="./"><img src="${B}assets/logo-mark.png" alt="" width="28" height="28"><span>Gennect</span></a>
      <p>${f.tagline}</p>
    </div>
    <nav aria-label="${c.nav.label}">${map(c.nav.items, (n) => `<a href="${n[0]}">${n[1]}</a>`)}<a href="#contact">${f.contacts}</a></nav>
  </div>
  <div class="wrap site-footer__bottom"><span>© 2026 Gennect. ${f.rights}</span><span>${f.sub}</span></div>
</footer>`;
}

function overlays(c) {
  return `<div class="sticky-cta" data-sticky-cta hidden>
  <button class="btn btn--ghost" type="button" data-studio-open>${icon.play}${c.nav.demo}</button>
  <button class="btn btn--primary" type="button" data-buy>${c.nav.buy}</button>
</div>

<div class="modal" id="demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-title" hidden data-modal="demo">
  <div class="modal__backdrop" data-modal-close></div>
  <div class="modal__panel" role="document">
    <div class="modal__top">
      <div class="modal__meta"><span class="modal__module" data-demo-module></span><span class="modal__step" data-demo-step></span></div>
      <button class="round round--sm" type="button" data-modal-close aria-label="${c.demo.close}">${icon.x}</button>
    </div>
    <div class="progress"><i data-demo-progress></i></div>
    <div class="modal__body" data-demo-body tabindex="-1"></div>
    <div class="modal__foot" data-demo-foot>
      <button class="btn btn--ghost" type="button" data-demo-back>${icon.arrowLeft}${c.demo.back}</button>
      <button class="btn btn--primary" type="button" data-demo-next>${c.demo.next}${icon.arrow}</button>
    </div>
  </div>
</div>

<div class="studio" id="studio" role="dialog" aria-modal="true" aria-labelledby="studio-title" hidden data-modal="studio">
  <div class="studio__backdrop" data-modal-close></div>
  <div class="studio__panel" data-st-panel>
    <section class="studio__left">
      <header class="studio__top">
        <img src="${B}assets/logo-mark.png" alt="" width="34" height="34">
        <div class="studio__meta"><b id="studio-title">${c.studio.name}</b><span data-st-stepof></span></div>
        <button class="round round--sm" type="button" data-modal-close aria-label="${c.studio.close}">${icon.x}</button>
      </header>
      <div class="studio__ready"><span>${c.studio.readiness}</span><b data-st-pct>0%</b><div class="progress"><i data-st-bar></i></div></div>
      <ol class="studio__rail">${map(c.studio.steps, (s, i) => `<li><button type="button" data-st-goto="${i}" disabled><span class="studio__n">${i + 1}</span><span class="studio__ok">${icon.check}</span><em>${s[1]}</em></button></li>`)}</ol>
      <div class="studio__body" data-st-body tabindex="-1"></div>
      <footer class="studio__foot">
        <button class="btn btn--ghost" type="button" data-st-back>${icon.arrowLeft}${c.studio.back}</button>
        <button class="btn btn--ghost studio__pv" type="button" data-st-preview>${icon.eye}${c.studio.preview}</button>
        <div class="studio__sum" data-st-sum hidden aria-live="polite"><b data-st-sum-v></b><small data-st-sum-s></small></div>
        <button class="btn btn--primary" type="button" data-st-next>${c.studio.next}${icon.arrow}</button>
      </footer>
    </section>
    <section class="studio__stage" data-st-stage>
      <button class="btn btn--ghost btn--sm studio__pv-close" type="button" data-st-preview>${icon.x}${c.studio.hidePreview}</button>
      <div class="stage__glow" aria-hidden="true"></div>
      <div class="stage__wrap">
        <ul class="callouts" data-st-why></ul>
        <div class="sphone" aria-hidden="true"><div class="sphone__notch"></div><div class="sphone__screen" data-st-screen></div></div>
        <div class="stage__toast" data-st-toast hidden></div>
      </div>
    </section>
  </div>
</div>

<template id="tpl-order">${orderBuilder(c.calc)}<div class="calc__out calc__out--mini">${orderOut(c.calc, { compact: true })}</div></template>

<div class="modal" id="lead-modal" role="dialog" aria-modal="true" aria-labelledby="lead-title" hidden data-modal="lead">
  <div class="modal__backdrop" data-modal-close></div>
  <div class="modal__panel modal__panel--narrow" role="document">
    <div class="modal__top">
      <div class="modal__meta"><span class="modal__module">${c.lead.modalEyebrow}</span></div>
      <button class="round round--sm" type="button" data-modal-close aria-label="${c.demo.close}">${icon.x}</button>
    </div>
    <div class="modal__body">
      <h2 class="h3" id="lead-title">${c.lead.modalTitle}</h2>
      <p class="muted" data-lead-offer-text></p>
      ${leadForm(c, 'm')}
    </div>
  </div>
</div>`;
}

/* ------------------------------------------------------------- document */

export function renderPage(c, { version }) {
  B = c.base;
  const v = (f) => `${B}${f}?v=${version}`;
  const csp = [
    "default-src 'none'", "base-uri 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "media-src 'self'", "font-src 'self'", 'connect-src https://app.gennect.cc',
    "form-action 'self'", "object-src 'none'", "manifest-src 'self'", 'upgrade-insecure-requests',
  ].join('; ');
  // Strings the scripts need (calculator labels, demo popups, form messages).
  const { js: leadJs, ...leadText } = c.lead;
  const i18n = { lang: c.htmlLang, calc: c.calc.js, demo: c.demo, studio: c.studio, lead: { ...leadText, ...leadJs } };

  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${c.meta.title}</title>
<meta name="description" content="${attr(c.meta.description)}">
<meta name="theme-color" content="#060607">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="https://gennect.cc${c.path}">
<link rel="alternate" hreflang="uk" href="https://gennect.cc/">
<link rel="alternate" hreflang="en" href="https://gennect.cc/en/">
<link rel="alternate" hreflang="x-default" href="https://gennect.cc/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Gennect">
<meta property="og:locale" content="${c.locale}">
<meta property="og:title" content="${attr(c.meta.title)}">
<meta property="og:description" content="${attr(c.meta.description)}">
<meta property="og:url" content="https://gennect.cc${c.path}">
<meta property="og:image" content="https://gennect.cc/${c.meta.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${c.base}favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="${c.base}assets/apple-touch-icon.png">
<link rel="preload" href="${c.base}assets/fonts/manrope-${c.htmlLang === 'uk' ? 'cyrillic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v('css/site.css')}">
</head>
<body>
<a class="skip" href="#main">${c.nav.skip}</a>
${header(c)}
<main id="main">
${hero(c)}
${trust(c)}
${problem(c)}
${pipeline(c)}
${features(c)}
${managed(c)}
${compare(c)}
${cases(c)}
${calculator(c)}
${start(c)}
${faq(c)}
${contact(c)}
</main>
${footer(c)}
${overlays(c)}
<script type="application/json" id="i18n">${json(i18n)}</script>
<script src="${v('js/site.js')}" defer></script>
<script src="${v('js/demos.js')}" defer></script>
<script src="${v('js/studio.js')}" defer></script>
</body>
</html>
`;
}

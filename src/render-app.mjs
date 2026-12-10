// Client dashboard shell (app/index.html, en/app/index.html). The views are
// drawn by js/app.js from the JSON strings embedded below.
import { icon } from './icons.mjs';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const NAV = [['home', 'grid'], ['videos', 'film'], ['accounts', 'user'], ['campaign', 'sliders']];

export function renderApp(c, { version, base }) {
  const A = c.app;
  const v = (f) => `${base}${f}?v=${version}`;
  const csp = [
    "default-src 'none'", "base-uri 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", 'connect-src https://app.gennect.cc',
    "form-action 'none'", "object-src 'none'", 'upgrade-insecure-requests',
  ].join('; ');
  const i18n = {
    lang: c.htmlLang,
    app: A,
    niches: c.demo.content.niches,
    geos: c.studio.basics.geos,
    topics: c.studio.topics.list,
    templates: c.studio.template.items,
    ctaDefault: c.studio.cta.defaultText,
    months: c.demo.checkout.months,
    discount: c.studio.accounts.discount,
    logo: `${base}assets/logo-mark.png`,
  };
  const nav = (cls) => NAV.map(([id, ic]) => `<a class="${cls}" href="#${id}" data-nav="${id}">${icon[ic]}<span>${A.nav[id]}</span></a>`).join('');
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noindex">
<title>${A.title}</title>
<meta name="theme-color" content="#060607">
<meta name="color-scheme" content="dark">
<link rel="icon" href="${base}favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
<link rel="preload" href="${base}assets/fonts/manrope-${c.htmlLang === 'uk' ? 'cyrillic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v('css/site.css')}">
<link rel="stylesheet" href="${v('css/app.css')}">
</head>
<body class="app-body">
<a class="skip" href="#main">${c.nav.skip}</a>
<div class="app-demo" role="note">
  <span class="chip chip--accent">${A.demo.label}</span>
  <p>${A.demo.note}</p>
  <div class="app-seg" role="group" aria-label="${attr(A.demo.label)}">
    <button type="button" data-stage="start">${A.demo.stages.start}</button>
    <button type="button" data-stage="month">${A.demo.stages.month}</button>
  </div>
</div>
<div class="app-alert" data-pending hidden role="status">
  <span class="app-alert__ic" aria-hidden="true">!</span>
  <p data-pending-text>${A.pending.text}</p>
  <button type="button" class="btn btn--primary btn--sm" data-pending-retry>${A.pending.retry}</button>
</div>
<div class="app">
  <aside class="app-side">
    <a class="app-logo" href="${base}${c.path === '/' ? '' : 'en/'}"><img src="${base}assets/logo-mark.png" alt="" width="32" height="32"><b>Gennect</b></a>
    <nav class="app-nav" aria-label="${attr(A.title)}">${nav('app-nav__a')}</nav>
    <div class="app-side__foot">
      <div class="app-me"><span class="app-ava" data-ava></span><div><b data-brand-name></b><small data-plan-line></small></div></div>
      <a class="app-out" href="${base}${c.path === '/' ? '' : 'en/'}">${icon.out}${A.toSite}</a>
    </div>
  </aside>
  <div class="app-main">
    <header class="app-top">
      <img class="app-top__logo" src="${base}assets/logo-mark.png" alt="" width="30" height="30">
      <h1 class="app-top__title" data-title></h1>
      <span class="app-status" data-status></span>
    </header>
    <main class="app-view" id="main" tabindex="-1" data-view></main>
  </div>
</div>
<nav class="app-tabs" aria-label="${attr(A.title)}">${nav('app-tabs__a')}</nav>

<button class="app-help-btn" type="button" data-help-toggle aria-expanded="false">${icon.chat}<span>${A.help.open}</span></button>
<section class="app-help" data-help hidden aria-label="${attr(A.help.title)}">
  <header class="app-help__top">
    <span class="app-ava app-ava--mgr">G</span>
    <div><b>${A.help.title}</b><small><i></i>${A.help.online}</small></div>
    <button class="round round--sm" type="button" data-help-toggle aria-label="${attr(A.videos.close)}">${icon.x}</button>
  </header>
  <ol class="app-help__log" data-help-log aria-live="polite"><li class="msg msg--in">${A.help.hi}</li></ol>
  <form class="app-help__form" data-help-form>
    <input class="input" name="m" maxlength="500" autocomplete="off" placeholder="${attr(A.help.ph)}" aria-label="${attr(A.help.ph)}">
    <button class="btn btn--primary btn--sm" type="submit" aria-label="${attr(A.help.send)}">${icon.send}</button>
  </form>
  <p class="app-help__mail">${A.help.mail}</p>
</section>

<div class="app-modal" data-modal hidden>
  <div class="app-modal__backdrop" data-close></div>
  <div class="app-modal__panel" role="dialog" aria-modal="true" data-modal-panel></div>
</div>
<div class="app-toast" data-toast role="status" hidden></div>

<script type="application/json" id="i18n">${json(i18n)}</script>
<script src="${v('js/app.js')}" defer></script>
</body>
</html>
`;
}

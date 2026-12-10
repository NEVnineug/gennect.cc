/* Gennect — campaign configurator ("Протестувати платформу").
 *
 * Full-screen, step-by-step setup: brand → accounts → topics → template →
 * CTA banner → approve & pay. The left column holds the form, the right
 * column (desktop) or the "Preview" overlay (mobile) shows an animated
 * phone that illustrates what the current step is for.
 *
 * Each step: { id, ready(), render(body), scene() }. render() draws the
 * form once per visit; scene() returns the phone screen HTML and is called
 * again on every change (paint()), so typing never loses focus.
 */
(() => {
  'use strict';
  const GN = window.GN;
  const { T, $, $$, fmt, openModal, closeModal, bindLeadForm, postJSON, FORM_ENDPOINT, CHECKOUT_ENDPOINT, order, stats, mountOrder, DISCOUNTS, discountFor, nextDiscount, onOrder, setOrder, PRICES, price, money } = GN;
  const S = T.studio;
  const L = T.lead;
  const NICHES = T.demo.content.niches;
  const isUk = T.lang === 'uk';

  const root = $('#studio');
  if (!root) return;
  const panel = $('[data-st-panel]', root);
  const elStepOf = $('[data-st-stepof]', root);
  const elPct = $('[data-st-pct]', root);
  const elBar = $('[data-st-bar]', root);
  const btnBack = $('[data-st-back]', root);
  const btnNext = $('[data-st-next]', root);
  const screen = $('[data-st-screen]', root);
  const why = $('[data-st-why]', root);
  const toast = $('[data-st-toast]', root);
  const rail = $$('[data-st-goto]', root);
  let body = $('[data-st-body]', root);
  const nextHTML = btnNext.innerHTML;

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>', true),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>', true),
    share: svg('<path d="M14 4l7 7-7 7v-4c-5 0-8 1.5-10 5 .5-6 3.5-10 10-11z"/>', true),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    link: svg('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z"/>', true),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    spark: svg('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>'),
    upload: svg('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
    edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  };
  const pf = (p) => (document.querySelector(`.pf--${p}`) || {}).outerHTML || '';
  const logo = () => $('.logo img').getAttribute('src');
  const label = (s) => String(s).replace(/^\S+\s/, ''); // strip leading emoji
  const HUE = { auto: 210, finance: 150, edu: 262, beauty: 330, food: 22, games: 285, realty: 190, other: 45 };
  const COLORS = ['#FFC800', '#FFFFFF', '#FF4D4D', '#3DDC84', '#4D7CFF', '#111111'];
  const MIN_TOPICS = 2;
  const CTA_MAX = 50;
  const BIO_MAX = 120;
  const D = S.accounts.discount;
  const PR = S.accounts.price;
  const pctFmt = (p) => '−' + p.toLocaleString(T.lang === 'uk' ? 'uk-UA' : 'en-US') + '%';
  const accWord = (n) => {
    const [one, few, many] = D.forms;
    if (!isUk) return n === 1 ? one : few;
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };

  /* ------------------------------------------------------------ state */
  const blank = () => ({
    i: 0, reached: 0, done: false,
    brand: '', site: '', niche: '', nicheOwn: '', geoOwn: '', geo: [Object.keys(S.basics.geos)[0]],
    deck: null, idx: 0, kept: [], own: [], scanned: false,
    template: 'plate', bio: '',
    cta: { mode: 'gen', text: '', color: COLORS[0], pos: 'bottom', generated: false, generating: false, img: null, err: '' },
  });
  let st = blank();
  const brandName = () => st.brand || S.basics.brandPh;
  const handle = () => '@' + (brandName().toLowerCase().replace(/[^a-z0-9а-яіїєґ_.]/gi, '').slice(0, 18) || 'brand');
  // The niche as the client sees it: their own words when they picked "Other".
  const nicheName = () => (st.niche === 'other' && st.nicheOwn ? st.nicheOwn : label(NICHES[st.niche] || ''));
  // "Other" GEO: the countries the client typed in.
  const geoName = (k) => (k === 'world' && st.geoOwn ? '🌍 ' + st.geoOwn : S.basics.geos[k] || '');
  // Style previews from the Gennect style library (assets/styles/).
  const styleSrc = (k, ext) => logo().replace(/logo-mark\.png.*$/, '') + 'styles/' + S.template.items[k][2] + '.' + ext;
  const topicsFor = () => S.topics.list[st.niche] || S.topics.list.other;
  const currentTopic = () => {
    if (st.deck && st.idx < st.deck.length) return st.deck[st.idx][0];
    return (st.kept[0] || topicsFor()[0][0]);
  };

  /* ------------------------------------------------------------ phone scenes */
  function profileScene() {
    const g = st.geo.map((k) => (k === 'world' && st.geoOwn ? geoName(k) : (S.basics.geos[k] || '').split(' ')[0])).join(' ');
    return `<div class="sc sc--profile">
      <div class="sc-prof__top"><span>${esc(handle())}</span></div>
      <div class="sc-prof__ava"><img src="${logo()}" alt="" width="44" height="44"></div>
      <b class="sc-prof__name hl" data-hl="brand">${esc(brandName())}</b>
      <div class="sc-prof__stats"><div><b>12</b><span>${S.phone.following}</span></div><div><b>0</b><span>${S.phone.followers}</span></div><div><b>0</b><span>${S.phone.likes}</span></div></div>
      <span class="sc-prof__follow">${S.phone.follow}</span>
      <p class="sc-prof__bio"><span class="hl" data-hl="bio">${st.bio ? esc(st.bio) : `${S.phone.official} ${esc(brandName())}${st.niche ? ` · ${esc(nicheName())}` : ''}`}</span><br><span class="hl" data-hl="geo">${g}</span></p>
      <span class="sc-prof__link hl" data-hl="site">${I.link}${esc(st.site || S.basics.sitePh)}</span>
      <div class="sc-prof__grid">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i style="--h:${(HUE[st.niche] ?? 45) + i * 14}"></i>`).join('')}</div>
    </div>`;
  }

  function networkScene() {
    const rows = [];
    for (let i = 0; i < order.tt && rows.length < 7; i++) rows.push(['tiktok', `${handle()}${i ? '.' + (i + 1) : ''}`]);
    for (let i = 0; i < order.yt && rows.length < 7; i++) rows.push(['youtube', `${brandName()} ${isUk ? 'Канал' : 'Channel'} ${i + 1}`]);
    const total = order.tt + order.yt;
    const s = stats();
    return `<div class="sc sc--network">
      <div class="sc-net__head"><b>${S.accounts.network}</b>${s.discount ? `<em class="sc-net__disc" style="--d:0ms">${pctFmt(s.discount)}</em>` : ''}<span>${fmt(total)}</span></div>
      <ul class="sc-net__list">${rows.map((r, i) => `<li style="--d:${i * 70}ms">${pf(r[0])}<span>${esc(r[1])}</span><em class="${i % 3 ? 'warm' : 'live'}">${i % 3 ? S.accounts.warm : S.accounts.active}</em><i style="--p:${30 + ((i * 23) % 60)}%"></i></li>`).join('')}</ul>
      ${total > rows.length ? `<p class="sc-net__more">${S.accounts.more.replace('{n}', fmt(total - rows.length))}</p>` : ''}
      <div class="sc-net__foot"><div><b>${fmt(s.views)}</b><span>${isUk ? 'переглядів / міс' : 'views / month'}</span></div><div><b>${fmt(s.posts)}</b><span>${isUk ? 'роликів / міс' : 'videos / month'}</span></div></div>
    </div>`;
  }

  function videoScene({ scanning = false, live = false, generating = false, play = false } = {}) {
    const hue = HUE[st.niche] ?? 45;
    const topic = currentTopic();
    const t = st.template;
    const c = st.cta;
    let banner = '';
    if (generating) banner = `<div class="sc-cta sc-cta--${c.pos} sc-cta--loading"><span>${S.cta.generating}</span></div>`;
    else if (c.mode === 'upload' && c.img) banner = `<div class="sc-cta sc-cta--${c.pos} sc-cta--img"><img src="${c.img}" alt=""></div>`;
    else if (c.mode === 'gen' && c.generated) {
      const dark = ['#FFFFFF', '#FFC800', '#3DDC84'].includes(c.color);
      banner = `<div class="sc-cta sc-cta--${c.pos}" style="--c:${c.color};--ink:${dark ? '#111' : '#fff'}"><img src="${logo()}" alt="" width="22" height="22"><span>${esc(c.text || S.cta.defaultText)}</span>${I.arrow}</div>`;
    }
    const words = topic.split(' ');
    return `<div class="sc sc--video tpl-${t}${live ? ' is-live' : ''}" style="--hue:${hue}">
      <div class="sc-v__bg"><i></i><i></i><i></i></div>
      ${S.template.items[t] ? (play
        ? `<video class="sc-v__media" src="${styleSrc(t, 'mp4')}" poster="${styleSrc(t, 'jpg')}" autoplay muted loop playsinline></video>`
        : `<img class="sc-v__media" src="${styleSrc(t, 'jpg')}" alt="">`) : ''}
      ${t === 'hook' ? `<div class="sc-v__hook"><b>${esc(topic)}</b><span>${S.template.hookText}</span></div>` : ''}
      <div class="sc-v__tabs"><span>${S.phone.following}</span><b>${S.phone.forYou}</b></div>
      ${t === 'clean' ? `<div class="sc-v__logo"><img src="${logo()}" alt="" width="18" height="18">${esc(brandName())}</div>` : ''}
      ${t === 'captions' ? `<div class="sc-v__caps">${words.map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ')}</div>` : ''}
      ${t === 'brandbar' ? `<div class="sc-v__bar"><img src="${logo()}" alt="" width="20" height="20"><b>${esc(brandName())}</b><span>${esc(st.site || S.basics.sitePh)}</span></div>` : ''}
      ${banner}
      <div class="sc-v__rail"><span class="sc-v__ava"><img src="${logo()}" alt="" width="30" height="30"></span><span>${I.heart}<em>${live ? '128K' : '24K'}</em></span><span>${I.chat}<em>${live ? '1 204' : '311'}</em></span><span>${I.share}<em>${live ? '8 930' : '940'}</em></span></div>
      <div class="sc-v__meta"><b>${esc(handle())}</b><p>${esc(topic)} ${st.niche ? '#' + esc(nicheName().split(/[\s/]/)[0].toLowerCase()) : ''} #${esc(brandName().toLowerCase().replace(/\s+/g, ''))}</p></div>
      <div class="sc-v__progress"><i></i></div>
      ${scanning ? `<div class="sc-scan"><i class="sc-scan__line"></i>${[0, 1, 2, 3].map((i) => `<span class="sc-scan__box" style="--i:${i}"></span>`).join('')}<b>AI</b></div>` : ''}
      ${live ? `<span class="sc-v__live">${S.approve.live}</span><div class="sc-hearts">${[0, 1, 2, 3, 4].map((i) => `<i style="--i:${i}">${I.heart}</i>`).join('')}</div>` : ''}
    </div>`;
  }

  /* ------------------------------------------------------------ form helpers */
  const head = (title, sub) => `<div class="d-head"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
  const chips = (items, on, attr) => `<div class="d-chips">${items.map(([v, l]) => `<button type="button" class="d-chip" ${attr}="${esc(v)}" aria-pressed="${on(v)}">${l}</button>`).join('')}</div>`;

  /* ------------------------------------------------------------ steps */
  const STEPS = [
    {
      id: 'basics',
      ready: () => !!st.niche,
      scene: profileScene,
      render(b) {
        const B = S.basics;
        b.innerHTML = `${head(B.title, B.sub)}
          <div class="d-row">
            <div><label class="d-label" for="st-brand">${B.brand}</label><input class="input" id="st-brand" maxlength="40" placeholder="${esc(B.brandPh)}" value="${esc(st.brand)}"></div>
            <div><label class="d-label" for="st-site">${B.site}</label><input class="input" id="st-site" maxlength="120" placeholder="${esc(B.sitePh)}" value="${esc(st.site)}"></div>
          </div>
          <div><label class="d-label st-lbl" for="st-bio">${B.bio}<small class="st-count" data-bio-n>${st.bio.length} / ${BIO_MAX}</small></label><textarea class="input st-bio" id="st-bio" maxlength="${BIO_MAX}" rows="2" placeholder="${esc(B.bioPh)}">${esc(st.bio)}</textarea><small class="st-hint-s">${B.bioHint}</small></div>
          <div><span class="d-label">${B.niche}</span><div class="d-options">${Object.entries(NICHES).map(([k, v]) => `<button type="button" class="d-opt" data-niche="${k}" aria-pressed="${k === st.niche}">${v}</button>`).join('')}</div>
            <div class="st-own" data-niche-own ${st.niche === 'other' ? '' : 'hidden'}><label class="d-label" for="st-niche-own">${B.nicheOwn}</label><input class="input" id="st-niche-own" maxlength="40" placeholder="${esc(B.nicheOwnPh)}" value="${esc(st.nicheOwn)}"></div></div>
          <div><span class="d-label">${B.geo}</span>${chips(Object.entries(B.geos), (v) => st.geo.includes(v), 'data-geo')}
            <div class="st-own" data-geo-own ${st.geo.includes('world') ? '' : 'hidden'}><label class="d-label" for="st-geo-own">${B.geoOwn}</label><input class="input" id="st-geo-own" maxlength="60" placeholder="${esc(B.geoOwnPh)}" value="${esc(st.geoOwn)}"></div></div>`;
        $('#st-brand', b).addEventListener('input', (e) => { st.brand = e.target.value.trim(); paint('brand'); });
        $('#st-site', b).addEventListener('input', (e) => { st.site = e.target.value.trim(); paint('site'); });
        $('#st-bio', b).addEventListener('input', (e) => { st.bio = e.target.value.replace(/\s+/g, ' ').trim(); $('[data-bio-n]', b).textContent = `${e.target.value.length} / ${BIO_MAX}`; paint('bio'); });
        $('#st-niche-own', b).addEventListener('input', (e) => { st.nicheOwn = e.target.value.trim(); paint(); });
        $('#st-geo-own', b).addEventListener('input', (e) => { st.geoOwn = e.target.value.trim(); paint('geo'); });
        b.addEventListener('click', (e) => {
          const n = e.target.closest('[data-niche]');
          if (n) {
            if (st.niche !== n.dataset.niche) { st.deck = null; st.kept = []; st.own = []; st.scanned = false; }
            st.niche = n.dataset.niche;
            $$('[data-niche]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === n)));
            const own = $('[data-niche-own]', b);
            own.hidden = st.niche !== 'other';
            if (!own.hidden) $('input', own).focus();
            paint();
          }
          const g = e.target.closest('[data-geo]');
          if (g) {
            const v = g.dataset.geo;
            st.geo = st.geo.includes(v) ? st.geo.filter((x) => x !== v) : [...st.geo, v];
            if (!st.geo.length) st.geo = [v];
            $$('[data-geo]', b).forEach((x) => x.setAttribute('aria-pressed', String(st.geo.includes(x.dataset.geo))));
            const own = $('[data-geo-own]', b);
            const wasHidden = own.hidden;
            own.hidden = !st.geo.includes('world');
            if (wasHidden && !own.hidden) $('input', own).focus();
            paint('geo');
          }
        });
      },
    },
    {
      id: 'accounts',
      ready: () => stats().accounts > 0,
      scene: networkScene,
      render(b) {
        b.innerHTML = `${head(S.accounts.title, S.accounts.sub)}<div class="st-order"></div>
          <section class="st-disc" data-disc aria-live="polite">
            <div class="st-disc__top"><span class="d-label">${PR.title}</span>
              <div class="d-tabs st-term" role="group" aria-label="${esc(PR.termLabel)}">${[1, 3, 6].map((m) => `<button type="button" data-ob-term="${m}" aria-pressed="false">${T.demo.checkout.months.replace('{m}', m)}</button>`).join('')}</div>
              <span class="st-disc__badge" data-disc-now></span></div>
            <dl class="st-price">
              <div>${pf('tiktok')}<dt>TikTok · <span data-p-tt-n></span></dt><dd data-p-tt></dd></div>
              <div>${pf('youtube')}<dt>YouTube · <span data-p-yt-n></span></dt><dd data-p-yt></dd></div>
              <div class="st-price__disc" data-p-disc-row><dt data-p-disc-l></dt><dd data-p-disc></dd></div>
              <div class="st-price__total"><dt>${PR.total}<small data-p-sub></small></dt><dd data-p-total></dd></div>
            </dl>
            <div class="st-disc__lad">
              <span class="d-label">${D.title}</span>
              <ol class="st-disc__tiers">${DISCOUNTS.map(([n, p]) => `<li><button type="button" data-disc-tier="${n}" aria-label="${D.tier.replace('{n}', n)}"><b>${pctFmt(p)}</b><span>${n}+</span></button></li>`).join('')}</ol>
              <div class="st-disc__bar"><i data-disc-bar></i></div>
              <p class="st-disc__msg" data-disc-msg></p>
            </div>
          </section>`;
        const box = $('.st-order', b);
        box.appendChild($('#tpl-order').content.cloneNode(true));
        // The term picker lives in the price card here (it changes the total).
        const term = $('.ob [data-ob-term]', box);
        if (term) term.closest('.d-chips').parentElement.remove();
        const disc = $('[data-disc]', b);
        box.appendChild(disc);
        const off = mountOrder(box);
        const max = DISCOUNTS[DISCOUNTS.length - 1][0];
        let lastD = stats().discount;
        const draw = () => {
          const s = stats();
          const n = s.accounts;
          const nx = nextDiscount(n);
          const pr = price();
          $('[data-disc-now]', disc).textContent = s.discount ? pctFmt(s.discount) : '';
          $('[data-p-tt-n]', disc).textContent = PR.line.replace('{n}', order.tt).replace('{p}', money(PRICES.tt));
          $('[data-p-yt-n]', disc).textContent = PR.line.replace('{n}', order.yt).replace('{p}', money(PRICES.yt));
          $('[data-p-tt]', disc).textContent = money(order.tt * PRICES.tt);
          $('[data-p-yt]', disc).textContent = money(order.yt * PRICES.yt);
          $('[data-p-disc-row]', disc).hidden = !s.discount;
          $('[data-p-disc-l]', disc).textContent = PR.discount.replace('{d}', pctFmt(s.discount));
          $('[data-p-disc]', disc).textContent = money(-pr.save);
          $('[data-p-total]', disc).textContent = money(pr.total);
          $('[data-p-sub]', disc).textContent = [n ? PR.perAcc.replace('{v}', money(pr.total / n)) : '', order.months > 1 ? PR.term.replace('{m}', order.months).replace('{v}', money(pr.total * order.months)) : ''].filter(Boolean).join(' · ');
          disc.classList.toggle('is-on', s.discount > 0);
          $$('[data-disc-tier]', disc).forEach((t) => {
            const from = Number(t.dataset.discTier);
            t.classList.toggle('is-got', n >= from);
            t.classList.toggle('is-cur', discountFor(n) === discountFor(from) && n >= from);
          });
          $('[data-disc-bar]', disc).style.width = Math.min(100, (n / max) * 100) + '%';
          $('[data-disc-msg]', disc).textContent = nx
            ? D.next.replace('{n}', fmt(nx[0] - n)).replace('{acc}', accWord(nx[0] - n)).replace('{d}', pctFmt(nx[1]))
            : D.max.replace('{d}', pctFmt(s.discount));
          if (s.discount > lastD) {
            showToast(D.toast.replace('{d}', pctFmt(s.discount)));
            disc.classList.remove('is-pop'); void disc.offsetWidth; disc.classList.add('is-pop');
          }
          lastD = s.discount;
          paint();
        };
        // Tier buttons: scale the current TikTok / YouTube mix to that size.
        disc.addEventListener('click', (e) => {
          const t = e.target.closest('[data-disc-tier]');
          if (!t) return;
          const n = Number(t.dataset.discTier);
          const total = order.tt + order.yt;
          const tt = total ? Math.round((n * order.tt) / total) : n;
          setOrder({ tt, yt: n - tt });
        });
        const offD = onOrder(draw);
        draw();
        return () => { off(); offD(); };
      },
    },
    {
      id: 'topics',
      ready: () => st.kept.length >= MIN_TOPICS,
      scene: () => videoScene({ scanning: !st.scanned }),
      render(b) {
        const P = S.topics;
        if (!st.deck) { st.deck = topicsFor().slice(); st.idx = 0; }
        b.innerHTML = `${head(P.title, P.sub)}<div class="st-topics" data-topics></div>`;
        const box = $('[data-topics]', b);
        const timers = [];
        const draw = () => {
          if (!st.scanned) {
            box.innerHTML = `<div class="st-scan"><div class="st-scan__ring"></div><b data-count>0</b><span>${P.scanning}</span></div>`;
            const el = $('[data-count]', box);
            const t0 = performance.now();
            const tick = () => {
              const k = Math.min(1, (performance.now() - t0) / 1800);
              el.textContent = fmt(Math.round(12480 * k));
              if (k < 1) timers.push(requestAnimationFrame(tick));
              else { st.scanned = true; draw(); paint(); }
            };
            timers.push(requestAnimationFrame(tick));
            return;
          }
          const n = st.deck.length;
          const meta = `<p class="st-topics__meta">${P.scanned.replace('{n}', fmt(12480)).replace('{k}', n)} · <b>${P.picked.replace('{n}', st.kept.length)}</b></p>`;
          if (st.idx < n) {
            const [title, views, ex = []] = st.deck[st.idx];
            box.innerHTML = `${meta}
              <div class="st-cards">
                ${st.deck.slice(st.idx + 1, st.idx + 3).map((_, i) => `<div class="st-card st-card--back" style="--k:${i + 1}"></div>`).reverse().join('')}
                <div class="st-card" data-card style="--hue:${(HUE[st.niche] ?? 45) + st.idx * 18}">
                  <div class="st-card__top"><span class="st-card__n">${st.idx + 1} / ${n}</span><span class="st-card__v">🔥 ${views} ${P.views}</span></div>
                  <b>${esc(title)}</b>
                  ${ex.length ? `<span class="st-card__exl">${P.examples}</span><ul class="st-card__ex">${ex.map((x) => `<li>${I.play}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
                </div>
              </div>
              <div class="st-swipe">
                <button type="button" class="st-swipe__btn st-swipe__btn--skip" data-skip aria-label="${P.skip}">${I.x}<span>${P.skip}</span></button>
                <button type="button" class="st-swipe__btn st-swipe__btn--keep" data-keep aria-label="${P.keep}">${I.check}<span>${P.keep}</span></button>
              </div>
              <p class="st-hint">← ${P.skip} · ${P.keep} →</p>${all()}`;
          } else {
            box.innerHTML = `${meta}
              <p class="st-topics__done">${P.done} <button type="button" class="d-link" data-again>${P.again}</button></p>${all()}
              ${st.kept.length < MIN_TOPICS ? `<p class="form-error">${P.need.replace('{n}', MIN_TOPICS)}</p>` : ''}`;
          }
        };
        // Every topic of the niche at a glance, plus the client's own topics.
        const all = () => `<div class="st-all">
            <span class="d-label">${P.all}</span>
            ${chips([...st.deck.map(([t]) => [t, t]), ...st.own.map((t) => [t, `${esc(t)} <small>· ${P.own}</small>`])], (v) => st.kept.includes(v), 'data-topic')}
            <form class="st-all__add" data-own-topic><input class="input" name="t" maxlength="50" placeholder="${esc(P.ownPh)}" aria-label="${esc(P.ownPh)}"><button type="submit" class="btn btn--ghost btn--sm">${I.plus || '+'} ${P.add}</button></form>
          </div>`;
        box.addEventListener('submit', (e) => {
          const f = e.target.closest('[data-own-topic]');
          if (!f) return;
          e.preventDefault();
          const v = f.t.value.trim().replace(/\s+/g, ' ');
          if (!v) return;
          const known = [...st.deck.map(([t]) => t), ...st.own];
          if (!known.some((t) => t.toLowerCase() === v.toLowerCase())) st.own.push(v);
          if (!st.kept.includes(v)) st.kept.push(v);
          draw(); paint();
          $('[data-own-topic] input', box)?.focus();
        });
        const decide = (keep) => {
          if (!st.scanned || st.idx >= st.deck.length) return;
          const card = $('[data-card]', box);
          const t = st.deck[st.idx][0];
          if (keep && !st.kept.includes(t)) st.kept.push(t);
          card.classList.add(keep ? 'is-keep' : 'is-skip');
          timers.push(setTimeout(() => { st.idx += 1; draw(); paint(); }, 260));
        };
        box.addEventListener('click', (e) => {
          if (e.target.closest('[data-keep]')) decide(true);
          if (e.target.closest('[data-skip]')) decide(false);
          const tp = e.target.closest('[data-topic]');
          if (tp) {
            const v = tp.dataset.topic;
            st.kept = st.kept.includes(v) ? st.kept.filter((x) => x !== v) : [...st.kept, v];
            draw(); paint();
          }
          if (e.target.closest('[data-again]')) { st.idx = 0; draw(); paint(); }
        });
        const onKey = (e) => {
          if (e.target.matches('input, textarea')) return;
          if (e.key === 'ArrowRight') decide(true);
          if (e.key === 'ArrowLeft') decide(false);
        };
        document.addEventListener('keydown', onKey);
        draw();
        return () => { timers.forEach((t) => { clearTimeout(t); cancelAnimationFrame(t); }); document.removeEventListener('keydown', onKey); };
      },
    },
    {
      id: 'template',
      ready: () => !!S.template.items[st.template],
      scene: () => videoScene({ play: true }),
      render(b) {
        const P = S.template;
        const all = Object.entries(P.items);
        let filter = 'all';
        const kindTag = (kind) => `<span class="st-kind st-kind--${kind}">${P.kinds[kind]}</span>`;
        const draw = () => {
          const [n, kind, , d, tags] = P.items[st.template];
          b.innerHTML = `${head(P.title, P.sub)}
            <div class="d-tabs st-lib__tabs" role="group">${['all', 'video', 'track'].map((f) => `<button type="button" data-filter="${f}" aria-pressed="${f === filter}">${P.filters[f]} <small>${f === 'all' ? all.length : all.filter(([, v]) => v[1] === f).length}</small></button>`).join('')}</div>
            <section class="st-lib__info" aria-live="polite">
              <video class="st-lib__mob" src="${styleSrc(st.template, 'mp4')}" poster="${styleSrc(st.template, 'jpg')}" autoplay muted loop playsinline></video>
              <div>
                <div class="st-lib__head"><span class="st-lib__chosen">${P.chosen}</span><b>${n}</b>${kindTag(kind)}</div>
                <p>${d}</p>
                <div class="st-lib__tags">${tags.map((x) => `<span>${x}</span>`).join('')}</div>
                <dl><div><dt>${P.need}</dt><dd>${P.needs[kind]}</dd></div><div><dt>${P.get}</dt><dd>${P.gets[kind]}</dd></div></dl>
              </div>
            </section>
            <div class="st-lib">${all.filter(([, v]) => filter === 'all' || v[1] === filter).map(([k, [nm, kd, , , tg]]) => `<button type="button" class="st-style" data-tpl="${k}" aria-pressed="${k === st.template}">
              <img src="${styleSrc(k, 'jpg')}" alt="" loading="lazy" width="180" height="320">
              ${kindTag(kd)}
              <span class="st-style__txt"><b>${nm}</b><small>${tg.join(' · ')}</small></span></button>`).join('')}</div>`;
        };
        b.addEventListener('click', (e) => {
          const f = e.target.closest('[data-filter]');
          if (f) { filter = f.dataset.filter; draw(); return; }
          const t = e.target.closest('[data-tpl]');
          if (!t) return;
          st.template = t.dataset.tpl;
          draw(); paint();
          // On phones the preview sits above the grid: bring it into view.
          if (matchMedia('(max-width: 760px)').matches) $('.st-lib__info', b).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
        draw();
      },
    },
    {
      id: 'cta',
      ready: () => (st.cta.mode === 'gen' ? st.cta.generated : !!st.cta.img),
      scene: () => videoScene({ generating: st.cta.generating }),
      render(b) {
        const P = S.cta;
        const c = st.cta;
        const timers = [];
        const draw = () => {
          b.innerHTML = `${head(P.title, P.sub)}
            <div class="d-tabs st-tabs" role="tablist">
              <button type="button" role="tab" data-mode="gen" aria-pressed="${c.mode === 'gen'}">${I.spark}${P.tabGen}</button>
              <button type="button" role="tab" data-mode="upload" aria-pressed="${c.mode === 'upload'}">${I.upload}${P.tabUpload}</button>
            </div>
            ${c.mode === 'gen' ? `
              <div><label class="d-label st-lbl" for="st-cta">${P.text}<small class="st-count" data-cta-n>${P.count.replace('{n}', c.text.length).replace('{max}', CTA_MAX)}</small></label><input class="input" id="st-cta" maxlength="${CTA_MAX}" placeholder="${esc(P.textPh)}" value="${esc(c.text)}">
                <div class="st-ideas"><span class="st-ideas__l">${P.examples}:</span>${chips(P.ideas.map((x) => [x, esc(x)]), (v) => v === c.text, 'data-idea')}</div></div>
              <div><span class="d-label">${P.color}</span><div class="st-swatches">${COLORS.map((col) => `<button type="button" class="st-swatch" data-color="${col}" style="--c:${col}" aria-pressed="${col === c.color}" aria-label="${col}"></button>`).join('')}</div></div>
              <div><span class="d-label">${P.pos}</span>${chips(Object.entries(P.positions), (v) => v === c.pos, 'data-pos')}</div>
              <button type="button" class="btn btn--primary" data-gen ${c.generating ? 'disabled' : ''}>${I.spark}${c.generated ? P.regen : P.gen}</button>`
            : `
              <label class="st-drop${c.img ? ' has-img' : ''}">
                <input type="file" accept="image/png,image/jpeg,image/webp" data-file hidden>
                ${c.img ? `<img src="${c.img}" alt=""><b>${P.uploaded}</b>` : `${I.upload}<b>${P.upload}</b><small>${P.uploadHint}</small>`}
              </label>
              ${c.err ? `<p class="form-error">${c.err}</p>` : ''}
              <div><span class="d-label">${P.pos}</span>${chips(Object.entries(P.positions), (v) => v === c.pos, 'data-pos')}</div>`}`;
          const input = $('#st-cta', b);
          const count = () => { const el = $('[data-cta-n]', b); if (el) el.textContent = P.count.replace('{n}', c.text.length).replace('{max}', CTA_MAX); $$('[data-idea]', b).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.idea === c.text))); };
          if (input) input.addEventListener('input', () => { c.text = input.value.trim().slice(0, CTA_MAX); count(); if (c.generated) paint(); });
          const file = $('[data-file]', b);
          if (file) file.addEventListener('change', () => {
            const f = file.files[0];
            if (!f) return;
            if (f.size > 2 * 1024 * 1024) { c.err = P.tooBig; draw(); return; }
            const r = new FileReader();
            r.onload = () => { c.img = r.result; c.err = ''; draw(); paint(); };
            r.readAsDataURL(f);
          });
        };
        b.addEventListener('click', (e) => {
          const m = e.target.closest('[data-mode]');
          if (m) { c.mode = m.dataset.mode; draw(); paint(); }
          const col = e.target.closest('[data-color]');
          if (col) { c.color = col.dataset.color; $$('[data-color]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === col))); paint(); }
          const idea = e.target.closest('[data-idea]');
          if (idea) { c.text = idea.dataset.idea.slice(0, CTA_MAX); const inp = $('#st-cta', b); if (inp) inp.value = c.text; $('[data-cta-n]', b).textContent = P.count.replace('{n}', c.text.length).replace('{max}', CTA_MAX); $$('[data-idea]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === idea))); if (c.generated) paint(); }
          const pos = e.target.closest('[data-pos]');
          if (pos) { c.pos = pos.dataset.pos; $$('[data-pos]', b).forEach((x) => x.setAttribute('aria-pressed', String(x === pos))); paint(); }
          if (e.target.closest('[data-gen]')) {
            c.generating = true; draw(); paint();
            timers.push(setTimeout(() => { c.generating = false; c.generated = true; draw(); paint(); }, 1400));
          }
        });
        draw();
        return () => timers.forEach(clearTimeout);
      },
    },
    {
      id: 'approve',
      lead: true,
      ready: () => false,
      scene: () => videoScene({ live: true }),
      render(b) {
        const P = S.approve;
        const R = P.rows;
        const c = st.cta;
        const tpl = (S.template.items[st.template] || [''])[0];
        const ctaText = c.mode === 'upload' ? P.ctaUploaded : `«${esc(c.text || S.cta.defaultText)}»`;
        const rows = [
          [R.brand, `${esc(brandName())}${st.site ? ` · ${esc(st.site)}` : ''}`, 0],
          ...(st.bio ? [[R.bio, esc(st.bio), 0]] : []),
          [R.niche, esc(nicheName()), 0],
          [R.geo, esc(st.geo.map(geoName).join(', ')), 0],
          [R.accounts, `TikTok ${order.tt} · YouTube ${order.yt} · ${T.demo.checkout.months.replace('{m}', order.months)}`, 1],
          [R.price, `<b>${PR.row.replace('{v}', money(price().total))}</b>${price().discount ? ` · <b class="st-sum__disc">${D.row.replace('{d}', pctFmt(price().discount))}</b>` : ''}${order.months > 1 ? ` · ${PR.term.replace('{m}', order.months).replace('{v}', money(price().total * order.months))}` : ''}`, 1],
          [R.topics, st.kept.map(esc).join(', '), 2],
          [R.template, tpl, 3],
          [R.cta, ctaText, 4],
        ];
        b.innerHTML = `${head(P.title, P.sub)}
          <dl class="st-sum">${rows.map(([k, v, i]) => `<div><dt>${k}</dt><dd>${v}</dd><button type="button" class="st-sum__edit" data-edit="${i}" aria-label="${P.edit}: ${k}">${I.edit}</button></div>`).join('')}</dl>
          <p class="d-sum">${P.forecast.replace('{v}', fmt(stats().views))}</p>
          <h3 class="st-sub">${P.contacts}</h3>
          <form class="lead-form" novalidate data-lead-form data-sending="${esc(P.sending)}">
            <input type="hidden" name="selectedOffer" value="">
            <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" data-trap></label></div>
            <div class="field"><label for="st-name">${L.name}</label><input class="input" id="st-name" name="name" type="text" autocomplete="name" maxlength="120" required placeholder="${esc(L.namePh)}"><small class="field__err">${L.errRequired}</small></div>
            <div class="d-row">
              <div class="field"><label for="st-email">${L.email}</label><input class="input" id="st-email" name="email" type="email" autocomplete="email" maxlength="190" required placeholder="${esc(L.emailPh)}"><small class="field__err">${L.errEmail}</small></div>
              <div class="field"><label for="st-phone">${L.phone}</label><input class="input" id="st-phone" name="contact" type="tel" autocomplete="tel" maxlength="40" required placeholder="${esc(L.phonePh)}"><small class="field__err">${L.errPhone}</small></div>
            </div>
            <p class="form-error" role="alert" hidden data-form-error></p>
            <button class="btn btn--primary btn--lg btn--block" type="submit">${P.submit}</button>
            <p class="form-note">${L.note}</p>
          </form>
          <div class="form-done" hidden data-form-done>
            <div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
            <span class="form-done__ico">${I.check}</span>
            <h3>${P.doneTitle}</h3>
            <p>${P.doneText}</p>
            <ol class="d-next">${P.doneSteps.map((t) => `<li>${t}</li>`).join('')}</ol>
            <div class="st-done-act"><a class="btn btn--primary btn--lg" href="app/" data-open-panel>${P.openPanel}${I.arrow}</a><button type="button" class="btn btn--ghost btn--lg" data-modal-close>${P.closeDone}</button></div>
            <p class="st-done-note"><span class="st-done-spin" aria-hidden="true"></span>${P.opening}</p>
          </div>`;
        b.addEventListener('click', (e) => {
          const ed = e.target.closest('[data-edit]');
          if (ed) go(Number(ed.dataset.edit));
        });
        const summary = () => `Studio: TT ${order.tt} + YT ${order.yt} · ${order.months}m · $${price().total}/mo${stats().discount ? ` -${stats().discount}%` : ''} · ${nicheName()} · ${brandName()}`;
        bindLeadForm($('form', b), summary, () => {
          st.done = true;
          drawSum();
          // Hand the campaign to the dashboard demo (app/), which reads it back.
          try {
            localStorage.setItem('gn:campaign', JSON.stringify({
              brand: st.brand, site: st.site, bio: st.bio, niche: st.niche || 'other', nicheOwn: st.niche === 'other' ? st.nicheOwn : '', geo: st.geo, geoOwn: st.geo.includes('world') ? st.geoOwn : '',
              tt: order.tt, yt: order.yt, months: order.months, topics: st.kept, off: [], template: st.template,
              cta: { mode: c.mode, text: c.text, color: c.color, pos: c.pos, img: c.mode === 'upload' ? c.img : null },
            }));
            localStorage.removeItem('gn:app-ui');
          } catch (e) { /* storage full or disabled: the dashboard falls back to demo defaults */ }
          elPct.textContent = '100%'; elBar.style.width = '100%';
          rail.forEach((r) => r.classList.add('is-done'));
          btnBack.hidden = true;
          $('.sc', screen)?.classList.add('is-celebrate');
          // Short celebration, then straight into the dashboard.
          setTimeout(() => { window.location.href = 'app/?welcome=1'; }, 1400);
        }, async (payload) => {
          if (CHECKOUT_ENDPOINT) {
            const { selectedOffer, ...contact } = payload;
            const data = await postJSON(CHECKOUT_ENDPOINT, {
              ...contact,
              order: { tiktok: order.tt, youtube: order.yt, months: order.months, discountPercent: stats().discount, priceMonthlyUsd: price().total, niche: st.niche === 'other' && st.nicheOwn ? 'other: ' + st.nicheOwn : st.niche, brand: st.brand, website: st.site, bio: st.bio },
              campaign: { geo: st.geo, geoOther: st.geo.includes('world') ? st.geoOwn : '', topics: st.kept, template: st.template, cta: { mode: c.mode, text: c.text || S.cta.defaultText, color: c.color, position: c.pos, image: c.mode === 'upload' ? c.img : null } },
            });
            if (data && typeof data.paymentUrl === 'string' && data.paymentUrl.startsWith('https://')) {
              window.location.href = data.paymentUrl;
              return 'redirect';
            }
            return;
          }
          try { localStorage.removeItem('gn:pending-lead'); } catch (e) { /* ignore */ }
          try {
            await Promise.race([
              postJSON(FORM_ENDPOINT, payload),
              new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000)),
            ]);
          } catch (err) {
            // The lead server did not answer (offline, CORS, timeout). Keep the
            // request so the dashboard can show it and send it again.
            try { localStorage.setItem('gn:pending-lead', JSON.stringify(payload)); } catch (e) { /* ignore */ }
          }
        });
      },
    },
  ];

  /* ------------------------------------------------------------ runner */
  let cleanup = null;
  const pct = () => Math.round((Math.min(st.reached, STEPS.length - 1) / (STEPS.length - 1)) * 100);

  function paint(highlight) {
    const step = STEPS[st.i];
    screen.innerHTML = step.scene();
    if (highlight) $$(`.hl[data-hl="${highlight}"]`, screen).forEach((el) => el.classList.add('is-hl'));
    btnNext.disabled = !step.ready();
  }

  const sumBox = $('[data-st-sum]', root);
  function drawSum() {
    const pr = price();
    sumBox.hidden = st.i < 1 || st.done || pr.base === 0;
    $('[data-st-sum-v]', sumBox).textContent = money(pr.total) + ' ' + PR.month;
    $('[data-st-sum-s]', sumBox).textContent = pr.discount ? pctFmt(pr.discount) : '';
  }
  onOrder(drawSum);

  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    toast.classList.remove('is-on'); void toast.offsetWidth; toast.classList.add('is-on');
  }

  function go(i) {
    if (cleanup) { cleanup(); cleanup = null; }
    const gained = i > st.reached;
    const before = pct();
    st.i = i;
    st.reached = Math.max(st.reached, i);
    const step = STEPS[i];
    const fresh = body.cloneNode(false);
    body.replaceWith(fresh);
    body = fresh;
    cleanup = step.render(body) || null;
    body.scrollTop = 0;
    // phone callouts: why this step matters
    why.innerHTML = (S[step.id].why || []).map((w, k) => `<li class="callout callout--${k}" style="--d:${k * 120}ms"><i></i><span>${w}</span></li>`).join('');
    elStepOf.textContent = S.stepOf.replace('{n}', i + 1).replace('{total}', STEPS.length);
    elPct.textContent = pct() + '%';
    elBar.style.width = pct() + '%';
    rail.forEach((r, k) => {
      r.disabled = k > st.reached;
      r.classList.toggle('is-current', k === i);
      r.classList.toggle('is-done', k < st.reached);
      if (k === i) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current');
    });
    btnBack.hidden = i === 0;
    btnNext.hidden = !!step.lead;
    btnNext.innerHTML = nextHTML;
    paint();
    drawSum();
    if (gained) showToast(S.gained.replace('{p}', pct() - before));
    body.focus({ preventScroll: true });
  }

  btnNext.addEventListener('click', () => { if (!btnNext.disabled && st.i < STEPS.length - 1) go(st.i + 1); });
  btnBack.addEventListener('click', () => { if (st.i > 0) go(st.i - 1); });
  rail.forEach((r) => r.addEventListener('click', () => { if (!r.disabled) go(Number(r.dataset.stGoto)); }));
  $$('[data-st-preview]', root).forEach((b) => b.addEventListener('click', () => panel.classList.toggle('is-preview')));
  root.addEventListener('modal:close', () => {
    if (cleanup) { cleanup(); cleanup = null; }
    panel.classList.remove('is-preview');
    if (st.done) st = blank(); // a finished campaign starts fresh next time
  });

  function open(opener) {
    go(st.done ? 0 : st.i);
    openModal(root, opener);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-studio-open]');
    if (b) open(b);
  });
  GN.openStudio = open;
})();

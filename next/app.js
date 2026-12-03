/* KCompounds concept rebuild · all interactivity in one small file.
   Pages are complete HTML without this script; it only adds search,
   filters, cart and the two tools (price calculator, COA lookup). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pmg = n => n >= 0.1 ? '$' + n.toFixed(2) : n >= 0.01 ? '$' + n.toFixed(3) : '$' + n.toFixed(4);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
  };
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9+]/g, '');
  const B = (document.querySelector('meta[name="kc-base"]') || {}).content || '';
  const FLASK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/></svg>';
  const WHO = `<div class="who"><span class="as-av">${FLASK}</span>Ask the Lab</div>`;
  const askEvt = q => document.dispatchEvent(new CustomEvent('kc-ask', { detail: q || '' }));

  /* theme */
  $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    store.set('kc-theme', root.dataset.theme);
  }));

  /* mobile menu */
  const nav = $('#nav'), menuBtn = $('[data-menu]');
  const menuSet = (open, refocus) => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); if (!open && refocus) menuBtn.focus(); };
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => menuSet(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) menuSet(false, true); });
  }

  /* toast */
  const toastEl = document.createElement('div');
  toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  let toastT;
  const toast = html => { toastEl.innerHTML = html; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 3400); };

  /* ---------- search ---------- */
  let index = null;
  const loadIndex = () => index ? Promise.resolve(index) : fetch(B + '/search.json').then(r => r.json()).then(d => (index = d));
  const search = q => {
    const n = norm(q); if (!n) return [];
    const out = [];
    index.forEach((it, i) => {
      const name = norm(it.n), al = norm(it.a);
      let sc = 0;
      if (name.startsWith(n)) sc = 4; else if (name.includes(n)) sc = 3; else if (al.includes(n)) sc = 2;
      if (sc) out.push([sc, -i, it]);
    });
    const res = out.sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 8).map(x => x[2]);
    if (res.length || !/\s/.test(String(q).trim())) return res;
    // a question: fall back to the compound or supplier words inside it
    const STOPW = /^(who|which|what|where|does|have|sells?|least|most|cheapest|best|from|with|ships?|deliver\w*|labs?|reports?|failed|fail|this|year|suppliers?|price|tested|test|testing|scored?|seller|compare|verify|report|order|than|that|there|their|about|many|much|some|any)$/i;
    const seen = new Set(), more = [];
    q.split(/[\s,?!.]+/).filter(w => norm(w).length >= 4 && !STOPW.test(w)).forEach(w => search(w).forEach(it => { const k = it.t + it.s; if (!seen.has(k)) { seen.add(k); more.push(it); } }));
    return more.slice(0, 4);
  };
  const isQuestion = q => /\?\s*$/.test(q) || /^(who|which|what|where|when|why|how|is|are|does|do|can|should|compare|cheapest|best|verify|any|show|find|list|tell)\b/i.test(q) || /\b\d+\s*[x×]\s*\S/i.test(q) || q.trim().split(/\s+/).length >= 4;
  const askRow = q => `<a class="res res-ask" role="option" href="${B}/assistant/?q=${encodeURIComponent(q)}" data-ask="${esc(q)}"><span class="k">Ask</span><span class="t">“${esc(q)}”</span><span class="m">Answer from the record, with sources →</span></a>`;
  const renderResults = (box, items, q) => {
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    const ask = box.id === 'hero-results', qFirst = ask && isQuestion(q);
    const rows = items.slice(0, qFirst ? 4 : 8).map(it =>
      `<a class="res" role="option" href="${B}${it.t === 'c' ? '/compounds/' : '/suppliers/'}${it.s}/">
        <span class="k">${it.t === 'c' ? 'Compound' : 'Supplier'}</span><span class="t">${esc(it.n)}</span><span class="m">${esc(it.m)}</span></a>`);
    if (ask) { if (qFirst) rows.unshift(askRow(q)); else rows.push(askRow(q)); }
    box.innerHTML = rows.length ? rows.join('')
      : `<div class="res-empty">No compound or supplier matches “${esc(q)}”. Try a code like RT10 or a short name like “reta”.</div>`;
    const first = $('.res', box); if (first) first.setAttribute('aria-selected', 'true');
  };
  const wireSearch = (input, box) => {
    let sel = 0;
    input.addEventListener('focus', loadIndex, { once: true });
    input.addEventListener('input', () => loadIndex().then(() => { sel = 0; renderResults(box, search(input.value), input.value.trim()); }));
    input.addEventListener('keydown', e => {
      const opts = $$('.res', box);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!opts.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        opts.forEach((o, i) => o.setAttribute('aria-selected', i === sel));
        opts[sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (opts[sel] && opts[sel].dataset.ask != null) { box.hidden = true; askEvt(opts[sel].dataset.ask); }
        else if (opts[sel]) location.href = opts[sel].href;
        else if (input.value.trim()) location.href = B + '/catalog/?q=' + encodeURIComponent(input.value.trim());
      }
    });
  };
  const hero = $('#hero-q');
  if (hero) {
    const box = $('#hero-results');
    wireSearch(hero, box);
    document.addEventListener('click', e => { if (!e.target.closest('.hero-search')) box.hidden = true; });
    $$('[data-fill]').forEach(c => c.addEventListener('click', () => { hero.value = c.dataset.fill; hero.focus(); hero.dispatchEvent(new Event('input')); }));
    const askBtn = $('[data-hero-ask]');
    if (askBtn) askBtn.addEventListener('click', () => { const q = hero.value.trim(); box.hidden = true; askEvt(q); });
    // cycle example questions in the placeholder (not while typing, not with reduced motion)
    let cyc = []; try { cyc = JSON.parse(hero.dataset.cycle || '[]'); } catch { }
    if (cyc.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let ci = 0; const base = hero.placeholder;
      setInterval(() => { if (document.activeElement === hero || hero.value) return; ci = (ci + 1) % (cyc.length + 1); hero.placeholder = ci === cyc.length ? base : 'Ask: ' + cyc[ci]; }, 3200);
    }
  }
  const pal = $('#palette');
  if (pal) {
    const pin = $('#pal-q'), pbox = $('#pal-results');
    wireSearch(pin, pbox);
    const open = () => { pal.hidden = false; pin.value = ''; pbox.innerHTML = ''; pbox.hidden = true; loadIndex(); setTimeout(() => pin.focus(), 10); };
    const close = () => { pal.hidden = true; };
    $$('[data-open-search]').forEach(b => b.addEventListener('click', open));
    pal.addEventListener('click', e => { if (e.target === pal) close(); });
    document.addEventListener('keydown', e => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { e.preventDefault(); open(); }
      if (e.key === 'Escape') { close(); closeCart(); }
    });
  }

  /* ---------- cart (bulk deals applied, minimum orders checked) ---------- */
  const trapTab = (e, box) => {
    if (e.key !== 'Tab' || !box) return;
    const f = $$('button, [href], input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])', box).filter(x => !x.disabled && x.getClientRects().length);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!box.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  };
  let cart = store.get('kc-cart' + B, []);
  const drawer = $('#cart'), scrim = $('#scrim');
  const META = (() => { try { return JSON.parse(($('#kc-meta') || {}).textContent || '{}'); } catch { return {}; } })();
  const SM = META.s || {};
  /* ---------- K Points (demo points kept in this browser; in production, TruePay loyalty) ---------- */
  const PTS_KEY = 'kc-points' + B;
  const PT = [['Member', 0, 1], ['Silver', 2500, 1.25], ['Platinum', 7500, 1.5], ['Black', 20000, 2]];
  const ptsToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const ptsGet = () => {
    const d = store.get(PTS_KEY, null);
    if (d && typeof d.bal === 'number') return d;
    const t = ptsToday();
    return { bal: 1250, life: 1250, first: true, revealed: false,
      hist: [{ t: 'Welcome bonus', p: 250, d: t }, { t: 'Verified-buyer review', p: 250, d: t }, { t: 'Independent COA verified', p: 500, d: t }, { t: 'Preview starter points', p: 250, d: t }] };
  };
  const ptsSave = d => { store.set(PTS_KEY, d); paintPts(); };
  const tierOf = life => PT.reduce((a, x) => life >= x[1] ? x : a, PT[0]);
  const nextTier = life => PT.find(x => x[1] > life);
  const nf = n => Number(n).toLocaleString('en-US');
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ptsDay = iso => { const [y, m, d] = String(iso).split('-'); return `${+d} ${MON3[+m - 1]} ${y}`; };
  function paintPts() {
    const d = ptsGet(), t = tierOf(d.life), nx = nextTier(d.life);
    $$('[data-pts-bal]').forEach(e => { e.textContent = nf(d.bal); });
    $$('[data-pts-tier]').forEach(e => { e.textContent = t[0]; });
    $$('[data-pts-next]').forEach(e => { e.textContent = nx ? `${nf(nx[1] - d.life)} points to ${nx[0]}` : 'Top tier reached'; });
    $$('[data-pts-prog]').forEach(e => { e.style.width = nx ? `${Math.max(4, (d.life - t[1]) / (nx[1] - t[1]) * 100).toFixed(1)}%` : '100%'; });
    $$('[data-mcard]').forEach(e => { e.dataset.tier = t[0].toLowerCase(); });
    $$('.tier[data-tier]').forEach(e => e.classList.toggle('on', e.dataset.tier === t[0]));
    const h = $('[data-pts-hist]');
    if (h) h.innerHTML = d.hist.slice().reverse().map(x => `<div class="ph"><span>${esc(x.t)}</span><span class="xs muted">${esc(ptsDay(x.d))}</span><b class="${x.p < 0 ? 'neg' : ''}">${x.p > 0 ? '+' : ''}${nf(x.p)}</b></div>`).join('');
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-copy-ref]')) return;
    const txt = ($('[data-pts-ref]') || {}).textContent || '';
    const ok = () => toast('<b>Referral link copied</b> They start with 500 points; you earn 1,000 when they order.');
    if (navigator.clipboard) navigator.clipboard.writeText('https://' + txt).then(ok, ok); else ok();
  });
  window.addEventListener('storage', e => { if (e.key === PTS_KEY) paintPts(); });
  const TPM = '<span class="tp-logo">True<b>Pay</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  const PM_LABEL = { card: 'Card', wallet: 'Wallet', ach: 'Bank (ACH)', bnpl: 'Pay later', crypto: 'Crypto' };
  const pl = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    check: ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
    lock: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    truck: ic('<path d="M3 6h11v9H3z"/><path d="M14 9h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    tag: ic('<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="8.5" r="1.5"/>'),
    flask: ic('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>'),
    arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    gift: ic('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8Zm0 0c2-4 6-4 6-1.5S15 8 12 8Z"/>'),
    gem: ic('<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M12 21 8 9l4-6 4 6-4 12"/>')
  };
  const lineTotal = (it, q = it.q) => (it.dq && it.dp && q >= it.dq) ? Math.floor(q / it.dq) * it.dp + (q % it.dq) * it.p : it.p * q;
  const groups = (list = cart) => {
    const g = {};
    list.forEach(it => { (g[it.ss] = g[it.ss] || { name: it.s, ss: it.ss, ship: +it.sh || 0, mo: +it.mo || 0, us: it.us !== 0, items: [] }).items.push(it); });
    return Object.values(g).map(x => Object.assign(x, { sub: x.items.reduce((a, it) => a + lineTotal(it), 0) }));
  };
  const totals = (list = cart) => {
    const gs = groups(list);
    const sub = gs.reduce((a, g) => a + g.sub, 0);
    const ship = gs.reduce((a, g) => a + g.ship, 0);
    const sv = list.reduce((a, it) => a + it.p * it.q - lineTotal(it), 0);
    return { gs, sub, ship, save: sv, list: sub + sv, total: sub + ship, n: list.reduce((a, it) => a + it.q, 0) };
  };
  const vialSrc = cs => `${B}/img/v/${encodeURIComponent(cs)}.svg`;
  const supAv = (ss, name) => {
    const m = SM[ss] || {}, ini = String(name || '').split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
    return `<span class="avatar" style="--h:${m.h == null ? 140 : m.h}">${esc(ini)}${m.lg ? `<img src="${esc(m.lg)}" alt="" width="40" height="40" loading="lazy" onerror="this.remove()">` : ''}</span>`;
  };
  const shipBits = ss => { const m = SM[ss] || {}, out = []; if (m.fr) out.push(`ships from ${m.fr}`); if (m.d) out.push(+m.d[0] === +m.d[1] ? `${m.d[1]} day${+m.d[1] === 1 ? '' : 's'}` : `${m.d[0]}–${m.d[1]} days`); return out.join(' · '); };
  const dealNote = it => {
    if (!it.dq || !it.dp) return '';
    const r = it.q % it.dq, need = it.dq - r;
    if (r === 0) return `<div class="ci-deal on">${IC.tag}Bulk price on all ${it.q}: ${it.dq} for ${money(it.dp)}</div>`;
    if (need > 4) return `<div class="ci-deal soft">${IC.tag}<span>Bulk price from ${it.dq}: ${money(it.dp / it.dq)} each instead of ${money(it.p)}</span></div>`;
    const nq = it.q + need, sv = it.p * nq - lineTotal(it, nq);
    return `<div class="ci-deal">${IC.tag}<span>Add ${need} more for the bulk price, ${it.dq} for ${money(it.dp)}${sv > 0.005 ? `, and save ${money(sv)}` : ''}</span>
      <button type="button" class="ci-add" data-q="${need}" data-id="${esc(it.id)}">Add ${need}</button></div>`;
  };
  const itemRow = (it, ctl) => {
    const lt = lineTotal(it), dealOn = lt < it.p * it.q - 0.001, href = `${B}/compounds/${esc(it.cs)}/`;
    return `<div class="ci"><a class="vt ci-v" href="${href}" tabindex="-1" aria-hidden="true"><img src="${vialSrc(it.cs)}" alt="" width="50" height="70" loading="lazy">${ctl ? '' : `<span class="ci-qb">${it.q}</span>`}</a>
      <div class="ci-m"><a class="ci-n" href="${href}">${esc(it.n)}</a><div class="ci-z">${esc(it.z)}</div>${ctl ? dealNote(it) : (dealOn ? `<div class="ci-deal on">${IC.tag}Bulk price applied</div>` : '')}</div>
      <div class="ci-r"><div class="ci-p">${dealOn ? `<s>${money(it.p * it.q)}</s>` : ''}<b>${money(lt)}</b></div>
      ${ctl ? `<div class="ci-ctl"><div class="q"><button type="button" data-q="-1" data-id="${esc(it.id)}" aria-label="One fewer ${esc(it.n)}">−</button><span>${it.q}</span><button type="button" data-q="1" data-id="${esc(it.id)}" aria-label="One more ${esc(it.n)}">+</button></div>
        <button type="button" class="ci-rm" data-rm="${esc(it.id)}" aria-label="Remove ${esc(it.n)}" title="Remove">${IC.trash}</button></div>` : ''}</div></div>`;
  };
  const minBar = g => {
    if (!g.mo) return '';
    if (g.sub >= g.mo) return `<div class="cg-min ok">${IC.check}${money(g.mo)} minimum order met</div>`;
    return `<div class="cg-min"><span>Add <b>${money(g.mo - g.sub)}</b> to reach ${esc(g.name)}’s ${money(g.mo)} minimum order</span><span class="cg-bar"><i style="width:${(g.sub / g.mo * 100).toFixed(1)}%"></i></span></div>`;
  };
  const groupHTML = (g, ctl) => {
    const m = SM[g.ss] || {};
    return `<section class="cg"><header class="cg-h">${supAv(g.ss, g.name)}<div class="cg-id"><a href="${B}/suppliers/${esc(g.ss)}/"><b>${esc(g.name)}</b></a>${m.sc != null ? `<span class="cg-sc${m.sc >= 85 ? ' hi' : ''}" title="Testing Score ${m.sc} · ${esc(m.gr)}">${m.sc}</span>` : ''}<span class="cg-s">${esc(shipBits(g.ss))}</span></div>
      <div class="cg-ship"><span>Shipping</span><b>${money(g.ship)}</b></div></header>
      ${g.items.map(it => itemRow(it, ctl)).join('')}${minBar(g)}${!g.us ? `<div class="cwarn">${esc(g.name)} has no US shipping rate on file</div>` : ''}</section>`;
  };
  const totalsHTML = (t, f) => `<div class="tots">
      <div class="totrow"><span>Items (${t.n})</span><span class="tnum">${money(t.list)}</span></div>
      ${t.save > 0.005 ? `<div class="totrow yes"><span>Bulk deals</span><span class="tnum">−${money(t.save)}</span></div>` : ''}
      <div class="totrow"><span>Shipping · ${pl(t.gs.length, 'shipment')}</span><span class="tnum">${money(t.ship)}</span></div>
      ${f && f.rw ? `<div class="totrow yes"><span>First-order reward</span><span class="tnum">−${money(f.rw)}</span></div>` : ''}
      ${f && f.pr ? `<div class="totrow yes"><span>K Points (${nf(f.pr * 100)})</span><span class="tnum">−${money(f.pr)}</span></div>` : ''}
      <div class="totrow big"><span>Total</span><span class="tnum">${money(f ? f.total : t.total)}</span></div>
      ${f && f.earn ? `<div class="totrow earn"><span>K Points you’ll earn</span><span class="tnum">+${nf(f.earn)}</span></div>` : ''}</div>`;
  // what the buyer actually pays: the reward (once revealed) and any points they chose to use
  const fin = (t, usePts) => {
    const d = ptsGet(), rw = d.first && d.revealed ? Math.min(25, t.ship) : 0;
    const maxUsd = Math.max(0, Math.min(Math.floor(d.bal / 100), Math.floor(t.sub * 0.2)));
    const pr = usePts ? maxUsd : 0, mult = tierOf(d.life)[2];
    return { rw, pr, maxUsd, total: Math.max(0, t.total - rw - pr), earn: Math.floor((t.sub - pr) * mult) + (d.first ? 250 : 0), mult };
  };
  const emptyHTML = () => `<div class="cempty"><div class="ce-art">${(META.pop || []).map(cs => `<img src="${vialSrc(cs)}" alt="" width="50" height="70">`).join('')}</div>
      <b>Your cart is empty</b><p>Add listings from any compound page, or let the Shopping agent build a cart from a plain list.</p>
      <div class="ce-a"><a class="btn btn-pep btn-sm" href="${B}/shop/">Build my cart for me</a><a class="btn btn-ghost btn-sm" href="${B}/deals/">This week’s deals</a></div>
      ${META.sample && META.sample.length ? `<button type="button" class="linkbtn small" data-sample>Or load a sample cart to try checkout</button>` : ''}</div>`;
  const paint = () => {
    const t = totals();
    $$('[data-cart-count]').forEach(el => { el.textContent = t.n; el.hidden = !t.n; });
    $$('[data-cart-sub]').forEach(el => { el.textContent = cart.length ? `${pl(t.n, 'item')} · ${pl(t.gs.length, 'supplier')}` : ''; });
    if (drawer) {
      $('#cart-body').innerHTML = cart.length ? t.gs.map(g => groupHTML(g, true)).join('') : emptyHTML();
      $('#cart-foot').innerHTML = cart.length ? `${totalsHTML(t)}
        <a class="btn btn-pep co-go" href="${B}/checkout/">${IC.lock}Check out · ${money(t.total)}</a>
        ${ptsGet().first ? `<div class="co-gift">${IC.gift}<span><b>A first-order reward is waiting</b> Scratch it at checkout.</span></div>` : ''}
        <div class="co-trust">${TPM}<span>Card, wallets, ACH, pay later or crypto · earn ${nf(fin(t, false).earn)} K Points</span></div>
        <a class="co-alt" href="${B}/shop/?cart=1">${IC.flask}Let the agent look for a cheaper split</a>` : '';
      drawer.classList.toggle('is-empty', !cart.length);
    }
    if (CO) renderCO();
  };
  const save = () => { store.set('kc-cart' + B, cart); paint(); };
  const openCart = () => { if (!drawer) return; document.dispatchEvent(new Event('kc-cart-open')); drawer.classList.add('open'); scrim.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); };
  function closeCart() { if (!drawer) return; drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
  $$('[data-open-cart]').forEach(b => b.addEventListener('click', openCart));
  $$('[data-close-cart]').forEach(b => b.addEventListener('click', closeCart));
  if (scrim) scrim.addEventListener('click', closeCart);
  // the vial flies from the Add button into the cart icon
  const fly = (btn, cs) => {
    if (!btn || matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
    const target = $$('[data-open-cart]').find(x => x.offsetParent); if (!target) return;
    const a = btn.getBoundingClientRect(), z = target.getBoundingClientRect(), size = 46;
    const img = document.createElement('img');
    img.src = vialSrc(cs); img.alt = ''; img.className = 'fly';
    img.style.left = `${a.left + a.width / 2 - size / 2}px`; img.style.top = `${a.top + a.height / 2 - size * 0.7}px`; img.style.width = `${size}px`;
    document.body.appendChild(img);
    const dx = z.left + z.width / 2 - (a.left + a.width / 2), dy = z.top + z.height / 2 - (a.top + a.height / 2);
    const lift = Math.min(140, Math.max(60, Math.abs(dy) * 0.35));
    img.animate([
      { transform: 'translate(0,0) scale(.6) rotate(0deg)', opacity: 0 },
      { transform: 'translate(0,-18px) scale(1) rotate(-6deg)', opacity: 1, offset: 0.18 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - lift}px) scale(.85) rotate(-16deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) scale(.25) rotate(-24deg)`, opacity: 0.4 }
    ], { duration: 820, easing: 'cubic-bezier(.45,0,.25,1)' }).onfinish = () => {
      img.remove(); target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
    };
  };
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const d = add.dataset;
      const ex = cart.find(it => it.id === d.add);
      const line = { id: d.add, n: d.n, s: d.s, ss: d.ss, z: d.z, p: +d.p, sh: +d.sh, q: 1, cs: d.cs, mg: +d.mg || 0, v: +d.v || 1, mo: +d.mo || 0, us: d.us === '0' ? 0 : 1, dq: +d.dq || 0, dp: +d.dp || 0 };
      if (ex) { ex.q++; if (!ex.cs && line.cs) Object.assign(ex, line, { q: ex.q }); }   // a line saved with missing details gets them back
      else cart.push(line);
      save(); fly(add, d.cs);
      toast(`<b>Added</b> ${esc(d.n)} · ${esc(d.z)} <span style="opacity:.7">from ${esc(d.s)}</span>`);
      return;
    }
    // the cart re-renders on every change, so put focus back on the same control (or the next sensible one) for keyboard users
    const keep = (scope, sel) => { if (!scope) return; const el = (sel && scope.querySelector(sel)) || scope.querySelector('[data-q], [data-rm], [data-close-cart], a[href], button'); if (el) el.focus({ preventScroll: true }); };
    const q = e.target.closest('[data-q]');
    if (q) {
      const it = cart.find(x => x.id === q.dataset.id), scope = q.closest('.drawer, main');
      if (it) { it.q += +q.dataset.q; if (it.q <= 0) cart = cart.filter(x => x !== it); save(); keep(scope, it.q > 0 ? `[data-q="${q.dataset.q}"][data-id="${CSS.escape(it.id)}"]` : null); }
      return;
    }
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const it = cart.find(x => x.id === rm.dataset.rm), scope = rm.closest('.drawer, main');
      if (it) { cart = cart.filter(x => x !== it); save(); keep(scope, null); toast(`<b>Removed</b> ${esc(it.n)}`); }
      return;
    }
    if (e.target.closest('[data-sample]') && META.sample) {
      META.sample.forEach(nl => { const ex = cart.find(it => it.id === nl.id); if (!ex) cart.push(Object.assign({}, nl)); });
      save(); toast('<b>Sample cart loaded</b> from the record’s lowest prices');
    }
  });
  window.addEventListener('storage', e => { if (e.key === 'kc-cart' + B) { cart = store.get('kc-cart' + B, []); paint(); } });
  addEventListener('pageshow', e => { if (e.persisted) { cart = store.get('kc-cart' + B, []); paint(); paintPts(); } });

  /* ---------- checkout: review, delivery, payment (TruePay sheet), done ---------- */
  const CO = $('#co');
  const ses = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${WD[d.getDay()]} ${d.getDate()} ${MONS[d.getMonth()]}`; };
  const eta = ss => { const m = SM[ss] || {}; if (!m.d) return 'Delivery time not filed'; return +m.d[0] === +m.d[1] ? `Arrives about ${inDays(+m.d[1])}` : `Arrives ${inDays(+m.d[0])} – ${inDays(+m.d[1])}`; };
  let step = 1, order = null;
  const form = () => { const f = $('[data-co-form]'); const v = k => ((f && f.elements[k] && f.elements[k].value) || '').trim(); return { email: v('email'), name: v('name'), org: v('org'), city: v('city'), state: v('state') }; };
  const confetti = host => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
    const r = host.getBoundingClientRect(), cols = ['#C3FF75', '#FFFFFF', '#9EE25A', '#DCE1DE'];
    for (let i = 0; i < 46; i++) {
      const b = document.createElement('i'); b.className = 'cf';
      b.style.left = `${r.left + r.width / 2}px`; b.style.top = `${r.top + r.height / 2}px`; b.style.background = cols[i % cols.length];
      document.body.appendChild(b);
      const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 180;
      b.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v - 60}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: .7 },
        { transform: `translate(${Math.cos(a) * v * 1.1}px, ${Math.sin(a) * v + 80}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 1200 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  };
  function scratchSync() {
    const box = $('[data-scratch]'); if (!box || !CO) return;
    const d = ptsGet();
    box.hidden = !d.first || !cart.length || !!order;
    if (box.hidden) return;
    box.classList.toggle('revealed', !!d.revealed);
    if (d.revealed) return;
    if (box.dataset.ready) { if (box._draw && (box._redraw || !$('.sc-foil', box).width) && box._draw()) box._redraw = false; return; }   // re-draw the foil once visible again, or for a replay
    box.dataset.ready = '1';
    const cv = $('.sc-foil', box), ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    let lastW = 0;
    const draw = () => {
      const r = box.getBoundingClientRect(); if (!r.width) return false;
      lastW = Math.round(r.width); cv.width = r.width * dpr; cv.height = r.height * dpr;
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
      g.addColorStop(0, '#2B302E'); g.addColorStop(.35, '#8E9592'); g.addColorStop(.5, '#E6EAE8'); g.addColorStop(.65, '#8E9592'); g.addColorStop(1, '#202423');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * .08})`; ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2 * dpr, 1 * dpr); }
      ctx.fillStyle = '#0A0B0B'; ctx.font = `600 ${15 * dpr}px Inter, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('Scratch to reveal your first-order reward', cv.width / 2, cv.height / 2 + 5 * dpr);
      return true;
    };
    box._draw = draw; draw();
    let down = false, n = 0;
    const reveal = () => {
      const dd = ptsGet(); if (dd.revealed) return;
      dd.revealed = true; ptsSave(dd); box.classList.add('revealed'); confetti(box); renderCO();
      toast('<b>Revealed:</b> free shipping on this order, up to $25. It’s applied to your total.');
    };
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
    const scratch = e => {
      const [x, y] = at(e);
      ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, 24 * dpr, 0, Math.PI * 2); ctx.fill();
      if (++n % 8) return;
      const img = ctx.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, tot = 0;
      for (let i = 3; i < img.length; i += 4 * 40) { tot++; if (img[i] < 40) clear++; }
      if (clear / tot > 0.42) reveal();
    };
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); scratch(e); });
    cv.addEventListener('pointermove', e => { if (down) scratch(e); });
    cv.addEventListener('pointerup', () => { down = false; });
    $('[data-scratch-reveal]', box).addEventListener('click', reveal);
    // phones fire resize when the toolbar slides away on scroll: keep the scratching unless the card's width changed (rotation)
    addEventListener('resize', () => { if (!ptsGet().revealed && !box.hidden && Math.round(box.getBoundingClientRect().width) !== lastW) draw(); });
  }
  const renderCO = () => {
    if (!CO) return;
    const t = totals(), empty = !cart.length, f = fin(t, !!($('input[name="pts"]', CO) || {}).checked);
    if (order && !empty) { order = null; ses.set('kc-order' + B, null); step = 1; }
    if (order) step = 4; else if (empty) step = 1;
    $$('.co-steps li').forEach(li => { const n = +li.dataset.sn; li.classList.toggle('on', n === step); li.classList.toggle('done', n < step); });
    $$('.cos', CO).forEach(sec => { const n = +sec.dataset.step; sec.classList.toggle('on', n === step); sec.classList.toggle('done', n < step && !order); sec.classList.toggle('todo', n > step); sec.hidden = order ? n !== 4 : n === 4; });
    const sum = n => $(`[data-sum="${n}"]`, CO);
    sum(1).textContent = `${pl(t.n, 'item')} · ${pl(t.gs.length, 'shipment')} · ${money(f.total)}`;
    const fv = form();
    sum(2).textContent = [fv.org || fv.name, [fv.city, fv.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
    $('#co-review').innerHTML = empty
      ? `<div class="cempty co-empty"><div class="ce-art">${(META.pop || []).map(cs => `<img src="${vialSrc(cs)}" alt="" width="50" height="70">`).join('')}</div><b>Nothing to check out yet</b>
         <p>Add listings from a compound page, or load a sample cart built from the record’s lowest prices.</p>
         <div class="ce-a">${META.sample && META.sample.length ? `<button type="button" class="btn btn-pep btn-sm" data-sample>Load a sample cart</button>` : ''}<a class="btn btn-ghost btn-sm" href="${B}/shop/">Build my cart for me</a></div></div>`
      : t.gs.map(g => groupHTML(g, true)).join('');
    $$('.co-next', CO).forEach(b => { b.disabled = empty; });
    $('#co-ships').innerHTML = t.gs.map((g, i) => `<div class="ship"><span class="ship-n">${i + 1}</span>${supAv(g.ss, g.name)}<div class="ship-m"><b>${esc(g.name)}</b><span>${pl(g.items.reduce((a, it) => a + it.q, 0), 'item')} · ${esc(shipBits(g.ss))}</span></div>
      <div class="ship-r"><b>${esc(eta(g.ss))}</b><span>${money(g.ship)} shipping</span></div></div>`).join('');
    const m = ($('input[name="pm"]:checked', CO) || {}).value || 'card';
    $('[data-pay-label]', CO).textContent = `Pay ${money(f.total)} with TruePay · ${PM_LABEL[m]}`;
    sum(3).textContent = `TruePay · ${PM_LABEL[m]}`;
    const pu = $('[data-pts-use]', CO), pin = $('input[name="pts"]', CO), dd = ptsGet();
    if (pu) {
      pin.disabled = !f.maxUsd; if (!f.maxUsd) pin.checked = false;
      $('[data-pts-use-label]', CO).innerHTML = f.maxUsd ? `Use <b>${nf(f.maxUsd * 100)} K Points</b> for −${money(f.maxUsd)} <small>Balance ${nf(dd.bal)} · ${esc(tierOf(dd.life)[0])}</small>` : `K Points <small>Earn on this order and redeem next time</small>`;
      $('[data-pts-earn]', CO).innerHTML = `${IC.gem}You’ll earn <b>${nf(f.earn)} K Points</b> on this order${f.mult > 1 ? ` (${f.mult}× at ${esc(tierOf(dd.life)[0])})` : ''}${dd.first ? ', including a 250-point first-order bonus' : ''}.`;
    }
    scratchSync();
    const ag = store.get('kc-agent-cart' + B, null), sig = cart.map(it => it.id + 'x' + it.q).sort().join(','), ca = $('[data-co-agent]', CO);
    ca.hidden = !(ag && ag.sig === sig);
    if (ag && ag.sig === sig) ca.innerHTML = `${IC.flask}<div><b>Built by the Shopping agent</b><div class="small muted">${esc(ag.label)} · ${money(t.total)} delivered · ${pl(t.gs.length, 'shipment')}. Every item was in stock and every minimum order is met.</div></div>`;
    $('#co-summary').innerHTML = (order ? orderSummary(order) : (empty ? '<p class="small muted" style="padding:6px 2px">Your order summary appears here.</p>' : `
      <div class="sum-h"><b>Order summary</b><button type="button" class="linkbtn small" data-open-cart-co>Edit cart</button></div>
      <div class="sum-items">${t.gs.map(g => g.items.map(it => itemRow(it, false)).join('')).join('')}</div>${totalsHTML(t, f)}
      <div class="sum-trust"><span class="xs muted">On the record</span>${t.gs.map(g => { const s = SM[g.ss] || {}; return `<div class="st">${supAv(g.ss, g.name)}<span><b>${esc(g.name)}</b><span class="xs muted">${s.sc != null ? `Testing Score ${s.sc} · ${esc(s.gr)}` : esc(s.gr || 'Not scored')} · ${pl(s.rep || 0, 'lab report')}</span></span></div>`; }).join('')}</div>`));
    $$('[data-sum-total]').forEach(el => { el.textContent = money(order ? (order.f ? order.f.total : order.t.total) : f.total); });
    if (order) $('#co-done').innerHTML = doneHTML(order);
  };
  const orderSummary = o => `<div class="sum-h"><b>Order ${esc(o.no)}</b><span class="badge b-pass">Paid · demo</span></div>
    <div class="sum-items">${o.items.map(it => itemRow(it, false)).join('')}</div>${totalsHTML(o.t, o.f)}`;
  const doneHTML = o => `<div class="cd">
    <div class="cd-check" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="m15 27 7 7 15-16"/></svg></div>
    <span class="eyebrow">Order placed · demo</span>
    <h2>Thank you. Your order is in.</h2>
    <p class="cd-lede">Order <b>${esc(o.no)}</b> · ${money(o.f ? o.f.total : o.t.total)} paid with TruePay (${esc(PM_LABEL[o.method] || 'Card')}) in one payment${o.email ? ` · a receipt would go to <b>${esc(o.email)}</b>` : ''}.</p>
    ${o.f ? `<a class="cd-pts" href="${B}/rewards/">${IC.gem}<span><b>+${nf(o.f.earn)} K Points</b> earned${o.f.pr ? ` · ${nf(o.f.pr * 100)} used` : ''}</span><span class="xs">Balance <b data-pts-bal>${nf(ptsGet().bal)}</b> · <span data-pts-tier>${esc(tierOf(ptsGet().life)[0])}</span></span></a>` : ''}
    <div class="cd-ships">${o.t.gs.map(g => `<div class="cd-ship">
      <div class="cd-sh">${supAv(g.ss, g.name)}<div><b>${esc(g.name)}</b><span class="xs muted">${esc(eta(g.ss))} · ${pl(g.items.reduce((a, it) => a + it.q, 0), 'item')}</span></div></div>
      <div class="cd-vials">${g.items.map(it => `<a class="vt xs" href="${B}/compounds/${esc(it.cs)}/" title="${esc(it.n)}"><img src="${vialSrc(it.cs)}" alt="${esc(it.n)}" width="50" height="70"></a>`).join('')}</div>
      <ol class="cd-tl"><li class="done">Paid</li><li class="now">Supplier confirms</li><li>Ships</li><li>Delivered</li></ol></div>`).join('')}</div>
    <div class="cd-lab">${IC.flask}<div><b>Watch your batches</b><p class="small">When a lab report is filed for something in this order, it appears on that compound’s page with the supplier’s Testing Score.</p>
      <div class="cd-links">${[...new Map(o.items.map(it => [it.cs, it])).values()].map(it => `<a class="chip" href="${B}/compounds/${esc(it.cs)}/#reports">${esc(it.n)} reports</a>`).join('')}</div></div></div>
    <div class="cd-a"><button type="button" class="btn btn-ghost" data-demo-again>Run the demo again</button><a class="btn btn-pep" href="${B}/">Back to the record ${IC.arrow}</a></div>
    <p class="xs muted">Concept preview: no payment was taken and no order was sent.</p></div>`;
  if (CO) {
    order = ses.get('kc-order' + B);
    CO.addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (go && !go.disabled && cart.length) {
        step = +go.dataset.go; renderCO();
        const sec = $(`.cos[data-step="${step}"]`, CO); if (sec && sec.getBoundingClientRect().top < 70) sec.scrollIntoView({ block: 'start' });
        return;
      }
      if (e.target.closest('[data-open-cart-co]')) { openCart(); return; }
      if (e.target.closest('[data-sum-toggle]')) { const b = $('[data-sum-toggle]'); const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(on)); CO.classList.toggle('sum-open', on); return; }
      if (e.target.closest('[data-demo-again]') && order) {
        const d = order.ptsBefore ? Object.assign({}, order.ptsBefore, { revealed: false }) : Object.assign(ptsGet(), { first: true, revealed: false });
        ptsSave(d); paintPts();                                                    // undo that order's points; the scratch card shows again
        const sc = $('[data-scratch]'); if (sc) { sc._redraw = true; sc.classList.remove('revealed'); }
        cart = order.items.map(it => Object.assign({}, it)); order = null; ses.set('kc-order' + B, null); step = 1; save(); scrollTo({ top: 0 });
      }
    });
    CO.addEventListener('change', e => { if (e.target.name === 'pm' || e.target.name === 'pts') renderCO(); if (e.target.name === 'ruo') $('[data-ruo]').classList.remove('bad'); });
    CO.addEventListener('input', e => { if (e.target.closest('[data-co-form]')) { const fv = form(); $('[data-sum="2"]', CO).textContent = [fv.org || fv.name, [fv.city, fv.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '); } });
    // TruePay hosted-payment sheet (a concept: nothing is entered, no money moves)
    const sheet = $('#tp-sheet');
    let lastFocus = null, busy = false;
    const curPm = () => ($('input[name="pm"]:checked', CO) || {}).value || 'card';
    const showTab = m => {
      $$('[data-tp-tab]', sheet).forEach(x => x.setAttribute('aria-selected', String(x.dataset.tpTab === m)));
      $$('[data-tp-pane]', sheet).forEach(p => { p.hidden = p.dataset.tpPane !== m; });
      const r = $(`input[name="pm"][value="${m}"]`, CO); if (r && !r.checked) { r.checked = true; renderCO(); }
    };
    const qr = seed => {      // a decorative code for the demo: three finder squares and a seeded pattern
      let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const n = 25, cells = [];
      const finder = (x, y) => (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (finder(x, y)) { const fx = x > n - 8 ? x - (n - 7) : x, fy = y > n - 8 ? y - (n - 7) : y; if (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); continue; }
        h = (h * 1103515245 + 12345) >>> 0; if ((h >>> 16) & 1) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
      }
      return `<svg viewBox="-2 -2 29 29" shape-rendering="crispEdges"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#0E2730">${cells.join('')}</g></svg>`;
    };
    // crypto: USDC is a dollar coin, so its amount is exact; for the others TruePay quotes the amount when the payment is approved
    let coin = 'USDC', coinAmt = 0;
    const paintCoin = () => {
      $$('[data-tp-coin]', sheet).forEach(b => { const on = b.dataset.tpCoin === coin; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      $('[data-tp-due]', sheet).textContent = coin === 'USDC' ? `${coinAmt.toFixed(2)} USDC` : `${money(coinAmt)} in ${coin}`;
    };
    sheet.addEventListener('click', e => { const b = e.target.closest('[data-tp-coin]'); if (b) { coin = b.dataset.tpCoin; paintCoin(); } });
    const sheetOpen = () => {
      const t = totals(), f = fin(t, !!($('input[name="pts"]', CO) || {}).checked);
      $('[data-tp-amt]', sheet).textContent = money(f.total);
      $('[data-tp-sub]', sheet).textContent = `${pl(t.n, 'item')} from ${pl(t.gs.length, 'supplier')}, one payment`;
      const q = Math.round(f.total * 25) / 100;
      $('[data-tp-plan]', sheet).innerHTML = [0, 14, 28, 42].map((dd, i) => `<li><b>${money(i < 3 ? q : f.total - q * 3)}</b><span>${i ? inDays(dd) : 'Today'}</span></li>`).join('');
      coinAmt = f.total; paintCoin();
      $('[data-tp-qr]', sheet).innerHTML = qr('KC' + f.total.toFixed(2));
      showTab(curPm());
      $('[data-tp-proc]', sheet).hidden = true; $('[data-tp-go]', sheet).disabled = false; $('[data-tp-go]', sheet).textContent = `Approve demo payment · ${money(f.total)}`;
      clearTimeout(closeT); lastFocus = document.activeElement; sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('open'));
      document.body.classList.add('tp-on'); $('[data-tp-go]', sheet).focus();
    };
    let closeT = 0;   // a re-open within the close animation cancels the pending hide
    const sheetClose = () => { if (busy) return; sheet.classList.remove('open'); document.body.classList.remove('tp-on'); clearTimeout(closeT); closeT = setTimeout(() => { sheet.hidden = true; }, 220); if (lastFocus) lastFocus.focus(); };
    $('#place-order').addEventListener('click', () => {
      if (!cart.length) { toast('Add something to the cart first.'); return; }
      const ruo = $('input[name="ruo"]', CO);
      if (!ruo.checked) { const r = $('[data-ruo]'); r.classList.remove('bad'); void r.offsetWidth; r.classList.add('bad'); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); ruo.focus({ preventScroll: true }); toast('Please confirm research use only to continue.'); return; }
      sheetOpen();
    });
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('[data-tp-close]')) { sheetClose(); return; }
      const tab = e.target.closest('[data-tp-tab]');
      if (tab) { if (busy) return; showTab(tab.dataset.tpTab); $('[data-tp-go]', sheet).textContent = `Approve demo payment · ${$('[data-tp-amt]', sheet).textContent}`; return; }
      if (e.target.closest('[data-tp-go]') && !busy) {
        busy = true;
        const t = totals(), f = fin(t, !!($('input[name="pts"]', CO) || {}).checked), pm = curPm(), proc = $('[data-tp-proc]', sheet), go = $('[data-tp-go]', sheet);
        const how = { card: `Authorising ${money(f.total)} on the card`, wallet: `Confirming ${money(f.total)} in the wallet`, ach: `Starting a ${money(f.total)} bank transfer`, bnpl: `Approving 4 payments of ${money(f.total / 4)}`, crypto: coin === 'USDC' ? `Receiving ${f.total.toFixed(2)} USDC` : `Receiving ${money(f.total)} in ${coin}` }[pm];
        const stepsTxt = ['Checking prices and stock', how, `Paying ${pl(t.gs.length, 'supplier')} in dollars`];
        proc.innerHTML = stepsTxt.map(x => `<li>${esc(x)}</li>`).join(''); proc.hidden = false; go.disabled = true; go.textContent = 'Processing…';
        const lis = $$('li', proc), fast = matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 620;
        lis.forEach((li, i) => setTimeout(() => { li.classList.add('ok'); if (i === lis.length - 1) setTimeout(finish, fast); }, fast * (i + 1)));
        const finish = () => {
          const fv = form(), no = 'KC-' + Date.now().toString(36).toUpperCase().slice(-6);
          const d = ptsGet(), today = ptsToday(), gain = f.earn;
          order = { no, items: cart.map(it => Object.assign({}, it)), t, f, email: fv.email, method: pm, ptsBefore: JSON.parse(JSON.stringify(d)) };
          if (f.pr) d.hist.push({ t: `Used on order ${no}`, p: -f.pr * 100, d: today });
          if (d.first) d.hist.push({ t: 'First-order bonus', p: 250, d: today });
          d.hist.push({ t: `Order ${no}`, p: gain - (d.first ? 250 : 0), d: today });
          d.bal = d.bal - f.pr * 100 + gain; d.life += gain; d.first = false; d.revealed = false; ptsSave(d);
          ses.set('kc-order' + B, order);
          busy = false; sheetClose();
          cart = []; store.set('kc-agent-cart' + B, null); save();
          scrollTo({ top: 0 });
        };
      }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) sheetClose(); if (!sheet.hidden) trapTab(e, $('.tp-card', sheet) || sheet); });
  }
  paint(); paintPts();

  /* a line under a filtered list when nothing is left to show, with a one-tap reset (instead of a blank space) */
  const emptyNote = (host, show, msg, reset) => {
    let el = host.__empty;
    if (!el) { el = document.createElement('div'); el.className = 'empty f-empty'; el.setAttribute('role', 'status'); (host.closest('.tbl-wrap') || host).after(el); host.__empty = el; }
    el.hidden = !show;
    if (show) { el.innerHTML = `<p>${msg}</p><button type="button" class="btn btn-ghost btn-sm">Clear filters</button>`; $('button', el).onclick = reset; }
  };

  /* ---------- compound page: listing filters ---------- */
  const L = $('[data-listings]');
  if (L) {
    const rows = $$('.lrow[data-id]', L);
    const more = $('[data-more]', L.closest('section'));
    const cnt = $('[data-count]');
    const st = { size: '', ship: '', stock: 'all', sort: 'pmg', limit: 25 };
    const apply = () => {
      let vis = rows.filter(r => {
        const d = r.dataset;
        if (st.size && d.mg !== st.size) return false;
        if (st.ship && !(' ' + d.ship + ' ').includes(' ' + st.ship + ' ')) return false;
        if (st.stock === 'in' && d.in !== '1') return false;
        if (st.stock === 'deal' && d.deal !== '1') return false;
        return true;
      });
      const key = { pmg: r => +r.dataset.pmg, price: r => +r.dataset.price, score: r => -r.dataset.score, size: r => +r.dataset.mg }[st.sort];
      vis.sort((a, b) => (b.dataset.in - a.dataset.in) || key(a) - key(b));
      rows.forEach(r => { r.hidden = true; });
      vis.forEach((r, i) => { L.appendChild(r); r.hidden = i >= st.limit; });
      if (more) { more.hidden = vis.length <= st.limit; more.textContent = `Show all ${vis.length} prices`; }
      if (cnt) cnt.textContent = `${vis.length} of ${rows.length} prices`;
      emptyNote(L, !vis.length, 'No price matches those filters.', () => {
        Object.assign(st, { size: '', ship: '', stock: 'all', limit: 25 });
        $$('[data-f]').forEach(c => { if (c.tagName === 'SELECT') { if (c.dataset.f !== 'sort') c.value = ''; } else c.setAttribute('aria-pressed', String(c.dataset.v === 'all')); });
        apply();
      });
    };
    $$('[data-f]').forEach(c => {
      const ev = c.tagName === 'SELECT' ? 'change' : 'click';
      c.addEventListener(ev, () => {
        if (c.tagName === 'SELECT') st[c.dataset.f] = c.value;
        else { st.stock = c.dataset.v; $$('[data-f="stock"]').forEach(x => x.setAttribute('aria-pressed', x === c)); }
        st.limit = 25; apply();
      });
    });
    if (more) more.addEventListener('click', () => { st.limit = 9999; apply(); });
    apply();
  }
  /* tabs highlight */
  const tabs = $$('.tabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) tabs.forEach(t => t.classList.toggle('on', t.hash === '#' + e.target.id));
    }), { rootMargin: '-140px 0px -60% 0px' });
    tabs.forEach(t => { const s = $(t.hash); if (s) io.observe(s); });
  }

  /* ---------- catalog filters ---------- */
  const C = $('[data-catalog]');
  if (C) {
    const cards = $$('[data-cat]', C);
    const qIn = $('[data-cat-q]'), sortSel = $('[data-cat-sort]'), info = $('[data-cat-count]');
    let cat = '';
    const params = new URLSearchParams(location.search);
    if (params.get('q')) qIn.value = params.get('q');
    if (params.get('cat')) cat = params.get('cat');
    const apply = () => {
      const q = norm(qIn.value);
      let n = 0;
      cards.forEach(c => {
        const ok = (!cat || (cat === 'deals' ? +c.dataset.deals > 0 : c.dataset.cat === cat)) && (!q || norm(c.dataset.name).includes(q));
        c.hidden = !ok; if (ok) n++;
      });
      const k = sortSel.value;
      const f = { pop: c => +c.dataset.pop, name: c => c.dataset.name.toLowerCase(), pmg: c => +c.dataset.pmg || 1e9, reports: c => -c.dataset.reports }[k];
      cards.sort((a, b) => { const x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; }).forEach(c => C.appendChild(c));
      info.textContent = `${n} of ${cards.length} compounds`;
      $$('[data-cat-chip]').forEach(ch => ch.setAttribute('aria-pressed', ch.dataset.catChip === cat));
      emptyNote(C, !n, q ? `No compound matches “${esc(qIn.value.trim())}”${cat ? ' in this research area' : ''}. Try a shorter name or a code like BPC.` : 'No compound in this research area right now.', () => { qIn.value = ''; cat = ''; apply(); qIn.focus(); });
    };
    $$('[data-cat-chip]').forEach(ch => ch.addEventListener('click', () => { cat = ch.dataset.catChip; apply(); }));
    qIn.addEventListener('input', apply); sortSel.addEventListener('change', apply);
    apply();
  }

  /* ---------- supplier table filters ---------- */
  const S = $('[data-suppliers]');
  if (S) {
    const rows = $$('tr[data-ships]', S);
    const ship = $('[data-sf="ship"]'), min = $('[data-sf="min"]'), info = $('[data-sf-count]');
    const apply = () => {
      let n = 0;
      rows.forEach(r => {
        const ok = (!ship.value || (' ' + r.dataset.ships + ' ').includes(' ' + ship.value + ' ')) && (+r.dataset.score >= +min.value);
        r.hidden = !ok; if (ok) n++;
      });
      info.textContent = `${n} of ${rows.length} suppliers`;
      emptyNote(S, !n, 'No supplier matches both filters.', () => { ship.value = ''; min.value = '0'; apply(); history.replaceState(null, '', location.pathname); });
    };
    ship.addEventListener('change', apply); min.addEventListener('change', apply);
    const sp = new URLSearchParams(location.search).get('ship');
    if (sp && [...ship.options].some(o => o.value === sp.toUpperCase())) { ship.value = sp.toUpperCase(); apply(); }
    ship.addEventListener('change', () => history.replaceState(null, '', ship.value ? '?ship=' + ship.value : location.pathname));
  }

  /* ---------- price comparison ---------- */
  const P = $('#compare');
  if (P) {
    fetch(B + '/data/listings.json').then(r => r.json()).then(D => {
      const cSel = $('#cmp-c'), zSel = $('#cmp-z'), qIn = $('#cmp-q'), wSel = $('#cmp-w'), out = $('#cmp-out');
      const params = new URLSearchParams(location.search);
      const order = D.c.map((c, i) => i);
      cSel.innerHTML = order.map(i => `<option value="${i}">${esc(D.c[i][1])}</option>`).join('');
      const want = D.c.findIndex(c => c[0] === (params.get('c') || 'retatrutide'));
      if (want >= 0) cSel.value = want;
      const fillSizes = () => {
        const ci = +cSel.value;
        const sizes = [...new Set(D.l.filter(l => l[0] === ci).map(l => l[2]))].sort((a, b) => a - b);
        const unit = D.c[ci][2] || 'mg';
        zSel.innerHTML = '<option value="">All sizes</option>' + sizes.map(s => `<option value="${s}">${s} ${esc(unit)}</option>`).join('');
      };
      const render = () => {
        const ci = +cSel.value, unit = D.c[ci][2] || 'mg', qty = Math.max(1, +qIn.value || 1);
        let rows = D.l.filter(l => l[0] === ci && l[6] && (!zSel.value || l[2] === +zSel.value)).map(l => {
          const s = D.s[l[1]];
          if (wSel.value && !s[3].includes(wSel.value)) return null;
          const per = l[4] / (l[2] * l[3]);
          return { l, s, per, landed: l[4] * qty + s[4] };
        }).filter(Boolean).sort((a, b) => a.landed / (a.l[2] * a.l[3]) - b.landed / (b.l[2] * b.l[3]));
        if (!rows.length) { out.innerHTML = '<div class="empty">No in-stock listing matches these filters.</div>'; return; }
        const best = rows[0];
        out.innerHTML = `<p class="small muted" style="margin-bottom:12px">Cheapest landed cost for ${qty} kit${qty > 1 ? 's' : ''}: <b style="color:var(--text)">${esc(best.s[1])}</b>, ${best.l[2]} ${esc(unit)} at ${money(best.landed)} delivered (${pmg(best.landed / (best.l[2] * best.l[3] * qty))}/${esc(unit)} including shipping).</p>
        <div class="tbl-wrap tbl-scroll"><table class="tbl"><thead><tr><th>Supplier</th><th>Size</th><th class="r">Kit price</th><th class="r">Per ${esc(unit)}</th><th class="r">Shipping est.</th><th class="r">Delivered × ${qty}</th><th class="r">Per ${esc(unit)} delivered</th><th>Score</th><th></th></tr></thead><tbody>
        ${rows.map((r, i) => `<tr${i === 0 ? ' style="background:var(--pass-bg)"' : ''}><td><a href="${B}/suppliers/${r.s[0]}/"><b>${esc(r.s[1])}</b></a></td><td>${r.l[2]} ${esc(unit)} · ${esc(r.l[10] || r.l[3] + '-vial kit')}</td>
          <td class="r tnum">${r.l[5] ? `<s class="muted small">${money(r.l[5])}</s> ` : ''}${money(r.l[4])}</td><td class="r tnum">${pmg(r.per)}</td><td class="r tnum">${money(r.s[4])}</td>
          <td class="r tnum"><b>${money(r.landed)}</b></td><td class="r tnum" style="color:var(--pass);font-weight:600">${pmg(r.landed / (r.l[2] * r.l[3] * qty))}</td>
          <td class="tnum">${r.s[2] == null ? '—' : r.s[2] + '/100'}</td>
          <td><button class="btn btn-pep btn-xs" data-add="${esc(r.l[7])}" data-n="${esc(D.c[ci][1])}" data-s="${esc(r.s[1])}" data-ss="${esc(r.s[0])}" data-cs="${esc(D.c[ci][0])}" data-mg="${r.l[2]}" data-v="${r.l[3]}" data-mo="${r.s[5] || 0}" data-us="${r.s[6] === 0 ? 0 : 1}"${r.l[8] ? ` data-dq="${r.l[8]}" data-dp="${r.l[9]}"` : ''} data-z="${r.l[2]} ${esc(unit)} · ${esc(r.l[10] || r.l[3] + '-vial kit')}" data-p="${r.l[4]}" data-sh="${r.s[4]}">Add</button></td></tr>`).join('')}
        </tbody></table></div>`;
      };
      cSel.addEventListener('change', () => { fillSizes(); render(); history.replaceState(null, '', '?c=' + D.c[+cSel.value][0]); });
      [zSel, wSel].forEach(el => el.addEventListener('change', render));
      qIn.addEventListener('input', render);
      fillSizes(); render();
    });
  }

  /* ---------- verify COA ---------- */
  const V = $('#verify-form');
  if (V) {
    let DB = null;
    const load = () => DB ? Promise.resolve(DB) : fetch(B + '/data/coas.json').then(r => r.json()).then(d => (DB = d));
    const box = $('#verify-out'), inp = $('#verify-q');
    inp.addEventListener('focus', load, { once: true });
    // every place a lab link can carry the report code: query values, path segments, and routes after '#'
    // (e.g. koveralabs.com/#/verify?code=…); Janoshik-style segments end in '_CODE'; a bare 5-digit number is a KCompounds id
    const keysOf = v => {
      v = v.trim(); const out = [v];
      try {
        const u = new URL(v);
        const add = (path, search) => { path.split('/').filter(Boolean).forEach(p => { try { out.push(decodeURIComponent(p)); } catch { out.push(p); } }); new URLSearchParams(search).forEach(x => out.push(x)); };
        add(u.pathname, u.search);
        if (u.hash) { const [hp, hq = ''] = u.hash.replace(/^#!?\/?/, '').split('?'); add(hp, hq); }
      } catch { }
      out.slice().forEach(x => { if (x.includes('_')) out.push(x.split('_').pop()); if (/^\d{5}$/.test(x)) out.push('coa_' + x); });
      return [...new Set(out.map(x => x.trim()).filter(Boolean))];
    };
    const urlKey = v => v.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
    const run = raw => load().then(D => {
      if (!raw.trim()) return;
      const cands = keysOf(raw), ks = new Set(cands.map(norm).filter(Boolean)), nu = urlKey(raw);
      const k = cands.length > 1 ? cands[cands.length - 1] : cands[0];
      const hit = D.r.find(r => ks.has(norm(r[0])) || ks.has(norm(r[1])) || (r[10] && nu.length > 12 && urlKey(r[10]) === nu));
      if (!hit) {
        box.innerHTML = `<h3><span class="badge b-warn">Not on record</span></h3>
          <p style="margin-top:12px">“${esc(k)}” isn’t among the ${D.r.length.toLocaleString()} reports on file.</p>
          <div class="checks"><div class="check na"><i>?</i>Not filed with KCompounds yet</div><div class="check na"><i>?</i>Laboratory confirmation not checked</div><div class="check na"><i>?</i>Not linked to a listing</div></div>
          <p class="small muted" style="margin-top:16px">Check the laboratory’s own website directly, or ask the supplier to file it. A report that can’t be found on the lab’s site should be treated as unverified.</p>`;
        return;
      }
      const [key, id, si, ci, lab, date, purity, label, meas, result, url] = hit;
      const unit = D.cu[ci] || 'mg';
      const res = result === 'pass' ? '<span class="badge b-pass">Pass</span>' : result === 'fail' ? '<span class="badge b-fail">Fail</span>' : '<span class="badge b-neutral">Inconclusive</span>';
      const fill = meas && label ? (meas / label * 100) : null;
      box.innerHTML = `<h3><span class="badge b-pass">On record</span> ${res}</h3>
        <dl><dt>Report</dt><dd>${esc(key)}</dd><dt>Compound</dt><dd><a href="${B}/compounds/${D.cs[ci]}/">${esc(D.c[ci])}</a></dd>
        <dt>Supplier</dt><dd><a href="${B}/suppliers/${D.ss[si]}/">${esc(D.s[si])}</a></dd><dt>Laboratory</dt><dd>${esc(lab)}</dd><dt>Tested</dt><dd>${esc(dayFmt(date) || date)}</dd>
        <dt>Label vs measured</dt><dd class="tnum">${label != null ? label + ' ' + esc(unit) : '—'} → ${meas != null ? meas + ' ' + esc(unit) : 'not measured'}${fill ? ` <span class="muted">(${fill.toFixed(0)}%)</span>` : ''}</dd>
        <dt>Purity</dt><dd class="tnum">${purity != null ? purity + '%' : 'not reported'}</dd></dl>
        <div class="checks"><div class="check ok"><i>✓</i>Filed on the KCompounds record</div>
        <div class="check ${url ? 'ok' : 'na'}"><i>${url ? '✓' : '?'}</i>${url ? `Laboratory page: <a href="${esc(url)}" target="_blank" rel="noopener nofollow">open at ${esc(lab)}</a>` : 'No public laboratory link'}</div>
        <div class="check ${result === 'fail' ? 'bad' : 'ok'}"><i>${result === 'fail' ? '!' : '✓'}</i>${result === 'fail' ? 'Failed: kept on the record permanently' : 'Result counts toward the Testing Score'}</div></div>`;
    });
    V.addEventListener('submit', e => { e.preventDefault(); run(inp.value); });
    $$('[data-example]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.example; run(b.dataset.example); }));
    const vq = new URLSearchParams(location.search).get('q');
    if (vq) { inp.value = vq; run(vq); }
  }

  /* =====================================================================
     Upgraded version. Follows, delivery country, sign-in and dialogs,
     then the agents: Assistant, Shopping agent, agent demos, deals hub,
     supplier compare and report pages. Everything runs in the browser on
     the snapshot JSON: no network calls beyond this site, nothing sent.
     ===================================================================== */
  const root = document.documentElement;
  const LIVE = 'https://www.kcompounds.com';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayFmt = iso => { if (!iso) return ''; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${+d} ${MON[+m - 1]} ${y}`; };
  const flagOf = cc => (cc && /^[A-Z]{2}$/i.test(cc)) ? String.fromCodePoint(...[...cc.toUpperCase()].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)) : '🌐';
  const dayRange = d => +d[0] === +d[1] ? `${d[1]} day${+d[1] === 1 ? '' : 's'}` : `${d[0]}–${d[1]} days`;
  const plural = (n, w, ws) => `${Number(n).toLocaleString('en-US')} ${n === 1 ? w : (ws || w + 's')}`;
  const listJoin = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const pctTxt = (p, f) => { if (!(p + f)) return '—'; const v = p / (p + f) * 100; return (f && v >= 99.5 ? v.toFixed(1) : v.toFixed(0)) + '%'; };
  const scoreB = sc => sc == null ? '<span class="badge b-neutral">—</span>' : `<span class="badge ${sc >= 85 ? 'b-pass' : sc >= 70 ? 'b-neutral' : 'b-warn'} pill">${sc}</span>`;
  const resB = r => r === 'pass' ? '<span class="badge b-pass">Pass</span>' : r === 'fail' ? '<span class="badge b-fail">Fail</span>' : '<span class="badge b-neutral">Inconclusive</span>';
  const tbl = (heads, rows, cls = '') => `<div class="tbl-wrap tbl-scroll"><table class="tbl as-tbl ${cls}"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ONFAIL = { replace_other_batch: 'replace it from another batch', refund: 'refund you', notify: 'notify buyers', withdraw: 'withdraw the batch', replace: 'replace it', credit: 'give store credit' };
  const CUSTOMS = { reship: 'reships the order', refund: 'refunds the order', none: 'does not cover it' };
  const LOST = { reship: 'reships it', refund: 'refunds it', none: 'does not cover it' };
  const WEIGHT = { full: 'counts in full', half: 'factory report, counts half', none: 'not counted' };
  const SHARE = { every: 'every batch', most: 'most batches', some: 'some batches' };

  /* ---------- "New" markers ---------- */
  // Pitch notes ("What's upgraded on this page") and "New" markers stay hidden until the viewer turns on What's new.
  const setNoNew = (on, say) => {
    if (on) root.dataset.nonew = '1'; else delete root.dataset.nonew;
    store.set('kc-notes', on ? 0 : 1);
    $$('.kc-new').forEach(b => b.setAttribute('aria-pressed', String(!on)));
    if (say) toast(on ? '<b>What’s new is off.</b> The page shows as a visitor would see it.' : '<b>What’s new is on.</b> Upgrades are marked New, and each page lists them at the top.');
  };
  setNoNew(store.get('kc-notes', 0) !== 1);

  /* ---------- small shared behaviours ---------- */
  document.addEventListener('click', e => {
    const demo = e.target.closest('[data-demo]');
    if (demo) { e.preventDefault(); toast(esc(demo.dataset.demo)); return; }
    if (e.target.closest('[data-hide-new]')) { setNoNew(!root.dataset.nonew, true); return; }
    const cp = e.target.closest('[data-copy-link]');
    if (cp) {
      const ok = () => toast('<b>Link copied</b>');
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, () => toast(esc(location.href))); else toast(esc(location.href));
    }
  });
  $$('form[data-nav-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const q = new URLSearchParams(new FormData(f)).toString();
    location.href = f.getAttribute('action') + (q ? '?' + q : '');
  }));

  /* ---------- popovers: account + following, delivery country ---------- */
  const pops = { acct: $('#acct-pop'), ship: $('#ship-pop') };
  const closePops = () => Object.values(pops).forEach(p => { if (p) p.hidden = true; });
  const openPop = name => {
    const p = pops[name]; if (!p) return;
    const wasOpen = !p.hidden; closePops(); if (wasOpen) return;
    p.hidden = false;
    if (nav) { nav.classList.remove('open'); if (menuBtn) menuBtn.setAttribute('aria-expanded', false); }
    const q = $('[data-ship-q]', p); if (q) { q.value = ''; q.dispatchEvent(new Event('input')); setTimeout(() => q.focus(), 20); }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-acct-open]')) { e.preventDefault(); openPop('acct'); return; }
    if (e.target.closest('[data-ship-open]')) { e.preventDefault(); openPop('ship'); return; }
    if (e.target.closest('[data-pop-close]')) { closePops(); return; }
    if (!e.target.closest('.pop')) closePops();
  });

  let ship = store.get('kc-ship', { c: 'US', n: 'United States' });
  const paintShip = () => {
    const f = flagOf(ship.c), us = ship.c === 'US';
    $$('[data-ship-flag]').forEach(el => { el.textContent = f; });
    $$('button[data-ship-open][title]').forEach(el => { el.title = 'Delivering to ' + ship.n; });
    $$('[data-ship-label]').forEach(el => { el.textContent = f + ' ' + ship.n; });
    $$('[data-ship-note]').forEach(el => {
      el.classList.toggle('alt', !us);
      el.innerHTML = us ? `Prices for <b>${f} United States</b> · <button type="button" class="linkbtn" data-ship-open>change</button>`
        : `Showing <b>🇺🇸 US</b> prices and shipping. Prices for <b>${f} ${esc(ship.n)}</b> load from the live record in production · <button type="button" class="linkbtn" data-ship-open>change</button>`;
    });
    $$('[data-ship-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shipPick === ship.c));
    $$('[data-my-country]').forEach(a => { a.href = B + '/assistant/?q=' + encodeURIComponent('Which suppliers deliver to ' + ship.n + '?'); });
    const help = $('[data-ship-help]'); if (help) help.textContent = us ? 'Prices and shipping are shown for this country.' : `Saved. This preview shows US prices; ${ship.n} loads from the live record.`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ship-pick]'); if (!b) return;
    ship = { c: b.dataset.shipPick, n: b.dataset.shipName }; store.set('kc-ship', ship); paintShip(); closePops();
    toast(ship.c === 'US' ? 'Delivering to the <b>United States</b>.' : `<b>${esc(ship.n)}</b> saved. This preview shows US prices; ${esc(ship.n)} prices load from the live record in production.`);
  });
  const shipQ = $('[data-ship-q]');
  if (shipQ) shipQ.addEventListener('input', () => { const q = shipQ.value.trim().toLowerCase(); $$('[data-ship-pick]').forEach(b => { b.hidden = !!q && !b.dataset.shipName.toLowerCase().includes(q); }); });
  paintShip();

  /* ---------- follows (kept on this device) ---------- */
  let follows = store.get('kc-follow', []);
  const paintFollow = () => {
    const keys = new Set(follows.map(f => f.k));
    $$('[data-follow]').forEach(b => b.setAttribute('aria-pressed', keys.has(b.dataset.follow)));
    $$('[data-follow-count]').forEach(el => { el.textContent = follows.length; });
    $$('[data-follow-dot]').forEach(el => { el.hidden = !follows.length; });
    $$('[data-follow-list]').forEach(el => {
      el.innerHTML = follows.length ? `<ul class="flist">${follows.map(f => {
        const [t, slug] = f.k.split(':');
        return `<li><a href="${B}/${t === 'c' ? 'compounds' : 'suppliers'}/${esc(slug)}/"><span class="xs muted">${t === 'c' ? 'Compound' : 'Supplier'}</span>${esc(f.n)}</a><button type="button" class="icon-btn sm" data-unfollow="${esc(f.k)}" aria-label="Stop following ${esc(f.n)}">×</button></li>`;
      }).join('')}</ul>` : '<p class="small muted">Nothing yet. Use <b>+ Follow</b> on a compound or supplier to hear about price drops, restocks and new lab reports.</p>';
    });
  };
  const toggleFollow = (k, n) => {
    const i = follows.findIndex(f => f.k === k);
    if (i >= 0) { follows.splice(i, 1); toast(`Stopped following <b>${esc(n)}</b>`); }
    else { follows.push({ k, n }); toast(`<b>Following ${esc(n)}</b> · price drops, restocks and new reports. Kept on this device.`); }
    store.set('kc-follow', follows); paintFollow(); document.dispatchEvent(new CustomEvent('kc-follow'));
  };
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-follow]');
    if (f) { e.preventDefault(); toggleFollow(f.dataset.follow, f.dataset.fname); return; }
    const u = e.target.closest('[data-unfollow]');
    if (u) { const it = follows.find(x => x.k === u.dataset.unfollow); if (it) toggleFollow(it.k, it.n); }
  });
  paintFollow();

  /* ---------- modals: sign-in (UI only), generic dialog ---------- */
  const modalOpen = el => { if (!el) return; el.hidden = false; const f = $('input, select, .btn', el); setTimeout(() => f && f.focus(), 30); };
  const closeModals = () => $$('.modal').forEach(m => { m.hidden = true; });
  const setSi = up => {
    const t = $('[data-si-title]'); if (!t) return;
    t.textContent = up ? 'Create account' : 'Welcome back';
    $('[data-si-q]').textContent = up ? 'Already have an account?' : 'New around here?';
    $('[data-si-toggle]').textContent = up ? 'Sign in' : 'Create account';
  };
  document.addEventListener('click', e => {
    const si = e.target.closest('[data-signin]');
    if (si) { e.preventDefault(); closePops(); if (nav) nav.classList.remove('open'); setSi(si.dataset.signin === 'up'); modalOpen($('#signin')); return; }
    if (e.target.closest('[data-modal-close]') || e.target.classList.contains('modal')) { closeModals(); return; }
    if (e.target.closest('[data-si-toggle]')) setSi($('[data-si-title]').textContent === 'Welcome back');
  });
  $$('form[data-demo-form]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); f.reset(); closeModals(); toast(esc(f.dataset.demoForm)); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModals(); closePops(); } });
  const dlg = $('#dlg');
  const openDlg = h => { if (!dlg) return; $('[data-dlg-body]', dlg).innerHTML = h; modalOpen(dlg); };

  /* ---------- product Testing Score breakdown (compound pages) ---------- */
  const PD = $('#prec-data');
  if (PD) {
    let pd = null; try { pd = JSON.parse(PD.textContent); } catch { }
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-prec]'); if (!b || !pd) return;
      const r = pd.p[b.dataset.prec]; if (!r) return;
      const circ = 2 * Math.PI * 18, g = r.g;
      const ringH = g == null ? '' : `<div class="ring lg ${g >= 90 ? 't-hi' : g < 75 ? 't-lo' : ''}"><svg viewBox="0 0 44 44"><circle class="trk" cx="22" cy="22" r="18" stroke-width="4" fill="none"/><circle class="val" cx="22" cy="22" r="18" stroke-width="4" fill="none" stroke-dasharray="${(circ * g / 100).toFixed(1)} ${circ.toFixed(1)}"/></svg><b>${g}</b></div>`;
      openDlg(`<span class="eyebrow">${esc(r.n)}</span><h2 id="dlg-t" class="dlg-t">${esc(pd.c)}: Testing Score</h2>
        <div class="bd-top">${ringH}<div><div class="bd-big">${g == null ? 'Not scored yet' : g + '/100'}</div><div class="small muted">The product score for ${esc(r.n)}’s ${esc(pd.c)}. The supplier’s overall score is ${r.sc == null ? '—' : r.sc + '/100'}${r.pv ? ' (provisional)' : ''}.</div></div></div>
        <dl class="bd-dl"><div><dt>Reports counted</dt><dd>${r.r}</dd></div><div><dt>Batches</dt><dd>${r.b}</dd></div><div><dt>Vials tested</dt><dd>${r.v}</dd></div><div><dt>Failed</dt><dd class="${r.f ? 'no' : ''}">${r.f}</dd></div><div><dt>Latest test</dt><dd>${esc(r.nw || '—')}</dd></div><div><dt>Reports on file</dt><dd>${r.all}</dd></div></dl>
        ${r.t.length ? `<p class="small"><b>Tests covered:</b> ${esc(r.t.map(t => t.replace(/_/g, ' ')).join(', '))}</p>` : ''}
        <h3 class="sub-h">Reports behind it</h3>
        ${r.reps.length ? `<ul class="bd-reps">${r.reps.map(x => `<li><a href="${B}/coa/?id=${esc(x[0].replace('coa_', ''))}"><b>${esc(x[1] || 'No test date')}</b></a><span>${esc(x[2] || '')}${x[3] != null ? ' · ' + x[3] + '% purity' : ''}</span>${resB(x[4])}<span class="xs muted">${esc(WEIGHT[x[6]] || '')}${x[5] && x[5] !== 'confirmed' ? ' · lab check: ' + esc(x[5].replace('_', ' ')) : ''}</span></li>`).join('')}</ul>${r.all > r.reps.length ? `<p class="xs muted">Latest ${r.reps.length} of ${r.all}.</p>` : ''}` : '<p class="small muted">No lab report has been filed for this product yet.</p>'}
        <p class="xs muted" style="margin-top:14px">A product score averages its counted reports and adds a bonus for testing depth, up to 100. Reports the factory filed itself count half. <a href="${LIVE}/testing-score-methodology" target="_blank" rel="noopener"><u>Testing Score methodology</u></a></p>`);
    });
  }

  /* ---------- record data for the agents ---------- */
  const toks = s => (String(s || '').toLowerCase().replace(/×/g, ' x ').replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2').match(/[a-z]+|\d+(?:\.\d+)?/g) || []);
  const mkIndex = entries => {
    const m = new Map();
    entries.forEach(([a, id]) => { if (!a.length) return; if (!m.has(a[0])) m.set(a[0], []); m.get(a[0]).push([a, id]); });
    m.forEach(v => v.sort((x, y) => y[0].length - x[0].length));
    return m;
  };
  const scan = (tk, idx) => {
    const out = [];
    for (let i = 0; i < tk.length;) {
      let hit = null;
      for (const [a, id] of (idx.get(tk[i]) || [])) if (a.every((t, j) => tk[i + j] === t)) { hit = [a, id]; break; }
      if (hit) { out.push({ id: hit[1], s: i, e: i + hit[0].length }); i += hit[0].length; } else i++;
    }
    return out;
  };
  const STOPC = new Set(['water', 'cream', 'serum', 'blend', 'mg', 'shred', 'insulin']);
  const GEN = new Set(['peptide', 'peptides', 'pure', 'labs', 'lab', 'bio', 'biotech', 'biotechnology', 'labware', 'research', 'med']);
  const prep = D => {
    const ce = [];
    D.c.forEach((c, i) => [c[1], c[0].replace(/-/g, ' '), ...c[3]].forEach(n => {
      const a = toks(n); if (!a.length || a.join('').length < 3 || (a.length === 1 && STOPC.has(a[0]))) return; ce.push([a, i]);
    }));
    D.cIdx = mkIndex(ce);
    const se = [];
    D.s.forEach((s, i) => {
      const names = [s.n, s.slug.replace(/-/g, ' '), s.n.replace(/([a-z])([A-Z])/g, '$1 $2'), ...String(s.aka || '').split(',').map(x => x.replace(/\.(com|net|org|io)\b.*$/i, ''))];
      const w = toks(s.n); if (w[0] && w[0].length >= 4 && !GEN.has(w[0])) names.push(w[0]);
      names.forEach(n => { const a = toks(n); if (a.length && a.join('').length >= 3 && !(a.length === 1 && GEN.has(a[0]))) se.push([a, i]); });
    });
    D.sIdx = mkIndex(se);
    const ct = [['US', 'United States', ['united states', 'usa', 'america', 'american', 'united states of america', 'u s', 'u s a']], ['CA', 'Canada', ['canada', 'canadian']],
      ['GB', 'United Kingdom', ['uk', 'united kingdom', 'britain', 'great britain', 'england', 'scotland', 'wales', 'british']], ['CN', 'China', ['china', 'chinese']],
      ['AU', 'Australia', ['australia', 'australian']], ['DE', 'Germany', ['germany', 'german']], ['EE', 'Estonia', ['estonia']], ['EU', 'European Union', ['eu', 'europe', 'european union', 'european']],
      ['HK', 'Hong Kong', ['hong kong']], ['NL', 'Netherlands', ['netherlands', 'holland', 'dutch']]];
    $$('[data-ship-pick]').forEach(b => { if (!ct.some(c => c[0] === b.dataset.shipPick)) ct.push([b.dataset.shipPick, b.dataset.shipName, [b.dataset.shipName.toLowerCase()]]); });
    D.ct = ct; D.ctIdx = mkIndex(ct.flatMap((c, i) => c[2].map(n => [toks(n), i])));
    D.sBy = Object.fromEntries(D.s.map((s, i) => [s.slug, i]));
    D.cBy = Object.fromEntries(D.c.map((c, i) => [c[0], i]));
    D.byC = {}; D.l.forEach(l => { (D.byC[l[0]] = D.byC[l[0]] || []).push(l); });
    return D;
  };
  let agP = null, coaP = null;
  const loadAgent = () => agP || (agP = fetch(B + '/data/agent.json').then(r => r.json()).then(prep));
  const loadCoas = () => coaP || (coaP = fetch(B + '/data/coas.json').then(r => r.json()));
  const pmgOf = l => l[4] / (l[2] * l[3]);
  const packOf = l => l[10] ? `${l[3]} ${l[10]}${l[3] > 1 ? 's' : ''}` : (l[3] === 1 ? 'single vial' : `${l[3]}-vial kit`);
  const unitOf = (D, ci) => D.c[ci][2] || 'mg';
  const sizeOf = (D, l) => `${+l[2]} ${unitOf(D, l[0])}`;
  const supH = (D, si) => `/suppliers/${D.s[si].slug}/`;
  const cmpH = (D, ci) => `/compounds/${D.c[ci][0]}/`;
  const dealCost = (l, packs) => (l[8] && l[9] && packs >= l[8]) ? Math.floor(packs / l[8]) * l[9] + (packs % l[8]) * l[4] : packs * l[4];
  const findCountry = (D, raw, tk) => {
    const m = scan(tk, D.ctIdx)[0];
    if (m) return D.ct[m.id];
    if (/\bU\.?S\.?\b/.test(raw) || /\b(to|from|in|into|within|the)\s+us\b/i.test(raw)) return D.ct[0];
    if (/\bmy country\b|\bwhere i live\b|\bto me\b/i.test(raw)) { const c = D.ct.find(x => x[0] === ship.c); return c || [ship.c, ship.n, []]; }
    return null;
  };

  /* ---------- policies, shared by the Assistant and the Support agent ---------- */
  const topicOf = q => /custom|seiz|confiscat|border/.test(q) ? 'customs'
    : /\blost\b|never arriv|didn.?t arriv|did not arriv|not arriv|missing|stolen|damaged/.test(q) ? 'lost'
    : /refund|money back|\breturn/.test(q) ? 'refund'
    : /fail|contamina|underdos|bad (test|result)/.test(q) ? 'failed'
    : /minimum|min order|smallest order/.test(q) ? 'minimum'
    : /\bpay|payment|crypto|bitcoin|\bbtc\b|\beth\b|card|usdt/.test(q) ? 'pay'
    : /test (every|each|all)|every batch|batch test|do (you|they) test/.test(q) ? 'testing'
    : /carrier|track|ship|deliver|how long|arrive/.test(q) ? 'shipping' : null;
  const policy = (D, si, topic) => {
    const s = D.s[si], f = s.f || {}, n = `<b>${esc(s.n)}</b>`, out = [];
    let filed = true;
    const claims = () => { if (f.claim_days) out.push(`Claims must be made within <b>${f.claim_days} days</b>.`); };
    if (topic === 'customs') { if (f.customs) out.push(`${n} states that if customs seizes a parcel, it <b>${CUSTOMS[f.customs] || esc(f.customs)}</b>${f.reship_limit ? ` (up to ${f.reship_limit} reship${f.reship_limit > 1 ? 's' : ''})` : ''}.`); else filed = false; claims(); }
    else if (topic === 'lost') { if (f.lost_parcels) out.push(`If a parcel never arrives, ${n} <b>${LOST[f.lost_parcels] || esc(f.lost_parcels)}</b>.`); else filed = false; if (f.tracking != null) out.push(f.tracking ? 'Every order is tracked.' : 'Orders are not tracked.'); if (f.carriers) out.push(`Carriers: ${esc(f.carriers.join(', '))}.`); claims(); }
    else if (topic === 'refund') { if (f.refund_days) out.push(`${n}’s refund window is <b>${f.refund_days} day${f.refund_days > 1 ? 's' : ''}</b>.`); else filed = false; if (f.refund_choice != null) out.push(f.refund_choice ? 'Refund or reship is your choice.' : 'Whether you get a refund or a reship is the supplier’s choice.'); claims(); }
    else if (topic === 'failed') { if (f.on_fail) out.push(`If a test on your batch fails, ${n} says it will ${esc(listJoin(f.on_fail.map(x => ONFAIL[x] || x.replace(/_/g, ' '))))}.`); else filed = false; if (f.refunds_test_cost != null) out.push(f.refunds_test_cost ? 'It refunds what you paid for an independent test.' : 'It does not refund the cost of an independent test.'); if (f.accepted_labs) out.push(`It accepts independent results from ${esc(listJoin(f.accepted_labs))}.`); if (f.publishes_fails != null) out.push(f.publishes_fails ? 'It publishes failed results.' : 'It does not publish failed results.'); }
    else if (topic === 'minimum') out.push(s.mo ? `${n} has a <b>${money(s.mo)} minimum order</b>.` : `${n} has no minimum order on file.`);
    else if (topic === 'pay') { out.push(s.pay.length ? `${n} takes crypto on ${esc(listJoin(s.pay))}.` : `${n} has no payment methods on file.`); out.push('At checkout in this rebuild, TruePay adds card and bank payment for the whole cart.'); }
    else if (topic === 'testing') { if (f.tested_share) out.push(`${n} says it tests <b>${SHARE[f.tested_share] || esc(f.tested_share)}</b>${f.tests ? ` for ${esc(listJoin(f.tests.map(t => t.replace(/_/g, ' '))))}` : ''}.`); else filed = false; if (f.labs) out.push(`Laboratories it uses: ${esc(listJoin(f.labs))}.`); if (f.purity_min) out.push(`Stated minimum purity: ${f.purity_min}%.`); out.push(`On the record: ${plural(s.rep, 'lab report')}, ${s.ps[0]} of ${s.ps[1]} tested products passing.`); }
    else { out.push(`${n} ships from ${esc(listJoin(s.fr))} to ${s.tn} countries.`); if (s.d && s.d[1]) out.push(`Delivery takes ${dayRange(s.d)}${s.h ? ` after ${s.h} day${s.h > 1 ? 's' : ''} of handling` : ''}.`); out.push(s.us != null ? `US shipping: ${money(s.us)} per order.` : 'No US shipping rate on file.'); if (f.carriers) out.push(`Carriers: ${esc(f.carriers.join(', '))}.`); if (f.tracking != null) out.push(f.tracking ? 'Every order is tracked.' : 'Orders are not tracked.'); }
    if (!filed) { out.unshift(`${n} hasn’t filed a policy on this.`); out.push(`The Support agent would pass the question to ${esc(s.n)} and reply when they answer.`); }
    return out;
  };

  /* ---------- Shopping agent: parse a list, plan the cheapest delivered cart ---------- */
  const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const isN = t => /^\d+(\.\d+)?$/.test(t) || (t in NUMW);
  const nv = t => (t in NUMW) ? NUMW[t] : +t;
  const UNITS = new Set(['mg', 'mcg', 'ug', 'iu', 'ml', 'g']);
  const FILL = ['of', 'x', 'kits', 'kit', 'packs', 'pack', 'vials', 'vial', 'boxes', 'box', 'pcs'];
  const parseList = (text, D) => {
    const raw = String(text || ''), low = raw.toLowerCase(), tk = toks(raw);
    const ms = scan(tk, D.cIdx);
    // 'used' marks tokens the previous item already took after its name ("Tirzepatide 30 mg"), so the next item
    // doesn't read them as its own size or quantity (one item per line: "Tirzepatide 30mg / BPC-157 10mg")
    let used = 0;
    const items = ms.map((m, k) => {
      const prevEnd = k ? ms[k - 1].e : 0, nextStart = k + 1 < ms.length ? ms[k + 1].s : tk.length;
      let qty = null, unit = 'packs', mg = null;
      const b = tk.slice(Math.min(m.s, Math.max(prevEnd, used)), m.s);
      const popFill = () => { while (b.length && FILL.includes(b[b.length - 1])) { if (b.pop().startsWith('vial')) unit = 'vials'; } };
      popFill();
      if (b.length >= 2 && UNITS.has(b[b.length - 1]) && isN(b[b.length - 2])) { mg = nv(b[b.length - 2]); b.length -= 2; popFill(); }
      if (b.length && isN(b[b.length - 1]) && !UNITS.has(b[b.length])) qty = nv(b[b.length - 1]);
      const f = tk.slice(m.e, nextStart);
      for (let i = 0; i < f.length; i++) {
        const t = f[i];
        if (t === 'and') break;
        if (mg == null && isN(t) && UNITS.has(f[i + 1])) { mg = nv(t); i++; used = m.e + i + 1; continue; }
        if (qty == null && t === 'x' && isN(f[i + 1] || '') && !UNITS.has(f[i + 2])) { qty = nv(f[i + 1]); if ((f[i + 2] || '').startsWith('vial')) { unit = 'vials'; i++; } i++; used = m.e + i + 1; continue; }
        if (qty == null && isN(t) && /^(vials?|kits?|packs?|pcs|boxes)$/.test(f[i + 1] || '')) { qty = nv(t); if (f[i + 1].startsWith('vial')) unit = 'vials'; i++; used = m.e + i + 1; continue; }
        if (isN(t) && f[i + 1] === 'x') break;
      }
      return { ci: m.id, mg, qty: Math.max(1, Math.min(99, Math.round(qty || 1))), unit };
    });
    const rules = { obj: 'cheapest', minScore: 0, us: false };
    if (/fewest|fewer shipments|least shipments|one shipment|single (shipment|supplier)|one supplier|same supplier/.test(low)) rules.obj = 'fewest';
    if (/highest[\s-]*scor|best[\s-]*scor|top[\s-]*scor|maximi[sz]e (the )?scor/.test(low)) rules.obj = 'score';
    let m = low.match(/scor\w*\s*(?:of\s*|above\s*|over\s*|at least\s*|>=?\s*)?(\d{2,3})\b/) || low.match(/\b(\d{2})\+/);
    if (m && +m[1] >= 50 && +m[1] <= 100) rules.minScore = +m[1];
    else if (/high[\s-]*scor|top[\s-]*rated|well[\s-]*tested|trusted|reputable/.test(low)) rules.minScore = 85;
    if (/us warehouse|from (the |a )?(us|usa|united states|america)\b|us[\s-]*based|domestic|us stock|ships? from (the )?us\b/.test(low)) rules.us = true;
    return { items, rules };
  };
  const OBJ = { cheapest: 'Cheapest delivered', fewest: 'Fewest shipments', score: 'Highest scores' };
  const planCart = (req, D) => {
    const R = req.rules, dropped = {}, errs = [];
    const why = si => {
      const s = D.s[si];
      if (s.us == null) return 'no US shipping rate on file';
      if (R.minScore && (s.pv || (s.sc || 0) < R.minScore)) return s.pv ? 'provisional score' : `Testing Score under ${R.minScore}`;
      if (R.us && !s.fc.includes('US')) return 'no US warehouse';
      return '';
    };
    const its = req.items.map(it => {
      const c = D.c[it.ci], u = c[2] || 'mg', all = (D.byC[it.ci] || []).filter(l => l[6]);
      let mg = it.mg, note = '';
      if (mg == null) {
        const cnt = {}; all.filter(l => !why(l[1])).forEach(l => { cnt[l[2]] = (cnt[l[2]] || 0) + 1; });
        const best = Object.entries(cnt).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
        if (best) { mg = +best[0]; note = `no size given, so it used ${mg} ${u}, the most widely listed`; }
      }
      const ls = all.filter(l => l[2] === mg), byS = {};
      ls.forEach(l => {
        const r = why(l[1]); if (r) { dropped[l[1]] = r; return; }
        const packs = it.unit === 'vials' ? Math.ceil(it.qty / l[3]) : it.qty, cost = dealCost(l, packs), o = byS[l[1]];
        if (!o || cost < o.cost) byS[l[1]] = { si: l[1], l, packs, cost, deal: cost < packs * l[4] - 1e-9 };
      });
      const sizes = [...new Set(all.map(l => l[2]))].sort((a, b) => a - b);
      return { it, c, u, mg, note, nList: ls.length, nSup: new Set(ls.map(l => l[1])).size, cands: Object.values(byS).sort((a, b) => a.cost - b.cost), sizes };
    });
    its.forEach(x => {
      if (x.cands.length) return;
      if (x.nList) { const rs = [...new Set((D.byC[x.it.ci] || []).filter(l => l[6] && l[2] === x.mg).map(l => why(l[1])).filter(Boolean))]; errs.push(`${x.c[1]} ${x.mg} ${x.u}: every seller is ruled out (${rs.join('; ')}).`); }
      else errs.push(x.sizes.length ? `${x.c[1]}: nothing in stock at ${x.mg} ${x.u}. In stock: ${x.sizes.map(z => z + ' ' + x.u).join(', ')}.` : `${x.c[1]}: nothing in stock right now.`);
    });
    if (errs.length) return { its, errs, R, dropped };
    const n = its.length, K0 = n <= 2 ? 12 : n <= 3 ? 8 : n <= 5 ? 5 : 3;
    const K = Math.max(1, Math.min(K0, Math.floor(Math.pow(60000, 1 / n) + 1e-9))), pick = new Array(n), minSkip = {};   // at most ~60k splits
    const best = { cheapest: null, fewest: null, score: null };
    const better = { cheapest: (a, b) => a.total < b.total - 1e-9, fewest: (a, b) => a.nShip < b.nShip || (a.nShip === b.nShip && a.total < b.total - 1e-9), score: (a, b) => a.minSc > b.minSc || (a.minSc === b.minSc && a.total < b.total - 1e-9) };
    let tried = 0;
    const evalPick = () => {
      tried++;
      const g = new Map();
      for (const c of pick) { const e = g.get(c.si) || { si: c.si, sub: 0, lines: [] }; e.sub += c.cost; e.lines.push(c); g.set(c.si, e); }
      for (const e of g.values()) { const mo = D.s[e.si].mo; if (mo && e.sub < mo - 1e-9) { minSkip[e.si] = mo; return; } }
      let sub = 0, ship = 0, minSc = 101;
      const gs = [...g.values()].map(e => { const s = D.s[e.si]; sub += e.sub; ship += s.us; minSc = Math.min(minSc, s.pv ? 0 : (s.sc || 0)); return { si: e.si, sub: e.sub, lines: e.lines.slice() }; });
      const P = { gs, sub, ship, total: sub + ship, nShip: gs.length, minSc };
      for (const k in better) if (!best[k] || better[k](P, best[k])) best[k] = P;
    };
    const rec = k => { if (k === n) { evalPick(); return; } for (const c of its[k].cands.slice(0, K)) { pick[k] = c; rec(k + 1); } };
    rec(0);
    const A = best[R.obj];
    if (!A) return { its, R, dropped, minSkip, errs: [`No split of this list meets every supplier’s minimum order (${listJoin(Object.keys(minSkip).map(si => `${D.s[si].n} ${money(D.s[si].mo)}`))}). Add more to the list or allow more suppliers.`] };
    let alt = null, altWhy = '';
    if (R.obj === 'cheapest') {
      if (best.fewest && best.fewest.nShip < A.nShip) { alt = best.fewest; altWhy = 'fewest'; }
      else if (best.score && best.score.minSc > A.minSc) { alt = best.score; altWhy = 'score'; }
    } else if (best.cheapest && best.cheapest.total < A.total - 0.005) { alt = best.cheapest; altWhy = 'cheapest'; }
    return { its, A, alt, altWhy, R, dropped, minSkip, tried, errs: [] };
  };
  const explain = (res, D) => {
    const st = [], R = res.R, A = res.A;
    st.push(`Read your list: ${res.its.map(x => `${x.it.qty} ${x.it.unit === 'vials' ? 'vial' : 'pack'}${x.it.qty > 1 ? 's' : ''} of ${esc(x.c[1])} ${x.mg} ${x.u}`).join(', ')}. Rules: ${[OBJ[R.obj].toLowerCase(), R.minScore ? `Testing Score ${R.minScore}+` : '', R.us ? 'US warehouse only' : '', 'in stock', 'delivers to the US'].filter(Boolean).join(' · ')}.`);
    res.its.forEach(x => st.push(`${esc(x.c[1])} ${x.mg} ${x.u}: ${plural(x.nList, 'in-stock listing')} from ${plural(x.nSup, 'supplier')}${x.note ? ` (${esc(x.note)})` : ''}.`));
    const byWhy = {}; Object.entries(res.dropped).forEach(([si, w]) => { (byWhy[w] = byWhy[w] || []).push(D.s[si].n); });
    Object.entries(byWhy).forEach(([w, names]) => st.push(`Left out ${esc(listJoin(names))}: ${esc(w)}.`));
    const deals = A.gs.flatMap(g => g.lines.filter(c => c.deal).map(c => `${c.l[8]} for ${money(c.l[9])} at ${D.s[g.si].n}`));
    st.push(`Compared ${plural(res.tried, 'way')} to split the order, adding each supplier’s US shipping once per order${deals.length ? ` and applying bulk deals (${esc(listJoin(deals))})` : ''}.`);
    const ms = Object.keys(res.minSkip || {});
    if (ms.length) st.push(`Skipped splits that missed a minimum order at ${esc(listJoin(ms.map(si => `${D.s[si].n} (${money(D.s[si].mo)})`)))}.`);
    st.push(`Picked the ${OBJ[R.obj].toLowerCase()} cart: <b>${money(A.total)}</b> in ${plural(A.nShip, 'shipment')}.`);
    if (res.alt) {
      const d = res.alt.total - A.total;
      st.push(`Alternative, ${OBJ[res.altWhy].toLowerCase()}: ${money(res.alt.total)} in ${plural(res.alt.nShip, 'shipment')}, ${d >= 0 ? money(d) + ' more' : money(-d) + ' less'}${res.altWhy === 'score' ? `, lowest supplier score ${res.alt.minSc} instead of ${A.minSc}` : ''}.`);
    } else st.push(R.obj === 'cheapest' ? 'No other split needs fewer shipments or uses higher-scored suppliers.' : 'No cheaper split meets these rules.');
    return st;
  };
  const PLANS = {}; let planSeq = 0;
  const planCard = (P, label, key, D, hl) => {
    const units = new Set(P.gs.flatMap(g => g.lines.map(c => unitOf(D, c.l[0]))));
    const amt = P.gs.reduce((a, g) => a + g.lines.reduce((b, c) => b + c.packs * c.l[3] * c.l[2], 0), 0);
    return `<div class="plan card${hl ? ' hl' : ''}"><div class="plan-h"><span class="badge ${hl ? 'b-pep' : 'b-neutral'}">${esc(label)}</span><b class="plan-t tnum">${money(P.total)}</b></div>
      <div class="small muted">${plural(P.nShip, 'shipment')} · delivered to the US · lowest supplier score ${P.minSc > 100 ? '—' : P.minSc}</div>
      ${P.gs.map(g => { const s = D.s[g.si]; return `<div class="pg"><div class="pg-h"><a href="${B}/suppliers/${s.slug}/"><b>${esc(s.n)}</b></a>${scoreB(s.sc)}<span class="xs muted">${s.fc.map(flagOf).join(' ')}${s.d && s.d[1] ? ` · ${dayRange(s.d)}` : ''}</span></div>
        ${g.lines.map(c => `<div class="pi"><span>${c.packs} × <a href="${B}${cmpH(D, c.l[0])}">${esc(D.c[c.l[0]][1])}</a> ${sizeOf(D, c.l)} · ${packOf(c.l)}${c.deal ? ` <span class="badge b-pep">${c.l[8]} for ${money(c.l[9])}</span>` : ''}</span><span class="tnum">${money(c.cost)}</span></div>`).join('')}
        <div class="pi muted small"><span>US shipping${s.mo ? ` · ${money(s.mo)} minimum met` : ''}</span><span class="tnum">${money(s.us)}</span></div></div>`; }).join('')}
      <div class="plan-tot small"><span>Items ${money(P.sub)} · shipping ${money(P.ship)}</span>${units.size === 1 && amt ? `<span class="tnum">${pmg(P.total / amt)}/${esc([...units][0])} delivered</span>` : ''}</div>
      <div class="plan-acts"><button type="button" class="btn btn-pep btn-sm" data-plan-go="${key}">Check out with this cart</button><button type="button" class="btn btn-ghost btn-sm" data-plan-add="${key}">Add to my cart</button></div></div>`;
  };
  const renderRes = (res, D, compact) => {
    if (res.errs && res.errs.length) return `<div class="card plan-err"><b>The agent couldn’t build this cart.</b><ul>${res.errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul><p class="small muted">Change a size or a rule and run it again.</p></div>`;
    const k = 'p' + Date.now().toString(36) + (++planSeq);
    PLANS[k + 'A'] = { P: res.A, label: OBJ[res.R.obj] };
    if (res.alt) PLANS[k + 'B'] = { P: res.alt, label: OBJ[res.altWhy] };
    const steps = explain(res, D);
    return `<div class="plans${res.alt ? ' two' : ''}">${planCard(res.A, 'Plan A · ' + OBJ[res.R.obj], k + 'A', D, true)}${res.alt ? planCard(res.alt, 'Plan B · ' + OBJ[res.altWhy], k + 'B', D, false) : ''}</div>`
      + (compact ? `<details class="why"><summary>How the agent decided</summary><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol></details>`
        : `<div class="card why-card"><h3>How the agent decided</h3><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`);
  };
  const planLines = (P, D) => {
    const m = new Map();
    P.gs.forEach(g => g.lines.forEach(c => {
      const l = c.l, s = D.s[g.si], cc = D.c[l[0]], e = m.get(l[7]);
      if (e) { e.q += c.packs; return; }
      m.set(l[7], { id: l[7], n: cc[1], s: s.n, ss: s.slug, z: `${+l[2]} ${cc[2] || 'mg'} · ${packOf(l)}`, p: l[4], sh: s.us, q: c.packs, cs: cc[0], mg: l[2], v: l[3], mo: s.mo, us: 1, dq: l[8], dp: l[9] });
    }));
    return [...m.values()];
  };
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-plan-go], [data-plan-add]'); if (!go) return;
    const key = go.dataset.planGo || go.dataset.planAdd, pl = PLANS[key];
    if (!pl) { toast('That cart was planned on an earlier page. Ask again and it will be rebuilt from today’s prices.'); return; }
    loadAgent().then(D => {
      const lines = planLines(pl.P, D);
      if (go.dataset.planGo) {
        cart = lines; save();
        store.set('kc-agent-cart' + B, { sig: cart.map(it => it.id + 'x' + it.q).sort().join(','), label: 'Plan: ' + pl.label.toLowerCase() });
        location.href = B + '/checkout/';
      } else {
        lines.forEach(nl => { const ex = cart.find(it => it.id === nl.id); if (ex) ex.q += nl.q; else cart.push(nl); });
        save(); openCart(); toast(`<b>Added</b> ${plural(lines.length, 'item')} from the agent’s plan`);
      }
    });
  });

  /* ---------- Assistant: a deterministic answer engine over the record ---------- */
  const mkA = () => {
    const src = [], seen = {};
    const A = {
      parts: [], fu: [], trace: '', src,
      cite(t, h, ext) {
        if (!seen[h]) { src.push({ t, h, ext: !!ext }); seen[h] = src.length; }
        return `<a class="cite" href="${ext ? esc(h) : B + h}"${ext ? ' target="_blank" rel="noopener nofollow"' : ''} title="${esc(t)}">${seen[h]}</a>`;
      },
      p(h) { A.parts.push(`<p>${h}</p>`); return A; },
      add(h) { A.parts.push(h); return A; }
    };
    return A;
  };
  const W = {
    price: /cheap|least|lowest|low price|best price|price|cost|per mg|per milligram|delivered|afford|value/,
    deal: /deal|discount|sale|promo|offer|group buy|bulk/,
    best: /best|highest|top|score|trusted|quality|reliable|safest|recommend|who should/,
    fail: /fail|failed|failing/,
    labs: /\blab|report|tested|test\b|tests|coa|certificate|laborator/,
    from: /ship(s|ping|ped)? from|warehouse|based in|located|stock(ed)? in/,
    to: /deliver|ship(s|ping)? to|send(s)? to|shipping to|available in|ship worldwide|international/,
    method: /how .*score|testing score|methodolog|how .*(rank|rated|scored)|score work/,
    compare: /compare|\bvs\b|versus|difference between|better[:,]? .* or /,
    shop: /\b(buy|order|cart|checkout|basket|purchase|get me|i need|i want)\b/
  };
  const ansCheapest = (D, ci, A) => {
    const c = D.c[ci], u = unitOf(D, ci), ls = (D.byC[ci] || []).filter(l => l[6]);
    A.trace = `Read ${plural(ls.length, 'in-stock listing')} for ${c[1]}`;
    if (!ls.length) { A.p(`No supplier has <b>${esc(c[1])}</b> in stock in the ${D.atd} record${A.cite(c[1], cmpH(D, ci))}.`); A.fu.push(`Who has lab reports for ${c[1]}?`); return; }
    const rows = ls.map(l => { const s = D.s[l[1]], amt = l[2] * l[3]; return { l, s, si: l[1], pm: l[4] / amt, dv: s.us != null ? (l[4] + s.us) / amt : null, dl: l[8] ? l[9] / l[8] / amt : null }; }).sort((a, b) => a.pm - b.pm);
    const b = rows[0], d = rows.filter(r => r.dv != null).sort((x, y) => x.dv - y.dv)[0];
    A.p(`The lowest price per ${u} for <b>${esc(c[1])}</b> in stock is <b>${pmg(b.pm)}/${u}</b> from <b>${esc(b.s.n)}</b>: ${sizeOf(D, b.l)} · ${packOf(b.l)} at ${money(b.l[4])}${A.cite(`${c[1]} prices`, cmpH(D, ci) + '#prices')}.`);
    if (d) A.p(d.l === b.l ? `It’s also the cheapest delivered to the US: with ${esc(d.s.n)}’s ${money(d.s.us)} shipping, one pack comes to ${money(d.l[4] + d.s.us)}, <b>${pmg(d.dv)}/${u}</b>${A.cite(d.s.n, supH(D, d.si))}.`
      : `Delivered to the US, counting shipping on one pack, the cheapest is <b>${esc(d.s.n)}</b>: ${sizeOf(D, d.l)} · ${packOf(d.l)} at ${money(d.l[4])} + ${money(d.s.us)} shipping = ${money(d.l[4] + d.s.us)}, <b>${pmg(d.dv)}/${u}</b>${A.cite(d.s.n, supH(D, d.si))}.`);
    const dl = rows.filter(r => r.dl != null && r.dl < b.pm - 1e-9).sort((x, y) => x.dl - y.dl)[0];
    if (dl) A.p(`A bulk deal goes lower: ${esc(dl.s.n)} sells ${dl.l[8]} for ${money(dl.l[9])}, which is <b>${pmg(dl.dl)}/${u}</b>${A.cite('Deals', '/deals/')}.`);
    A.add(tbl(['Supplier', 'Size', 'Price', `Per ${u}`, `Delivered per ${u}, 1 pack`], rows.slice(0, 6).map(r => [`<a href="${B}${supH(D, r.si)}">${esc(r.s.n)}</a> ${scoreB(r.s.sc)}`, `${sizeOf(D, r.l)} · ${packOf(r.l)}`, money(r.l[4]), `<b>${pmg(r.pm)}</b>`, r.dv != null ? pmg(r.dv) : '<span class="muted">no US rate</span>'])));
    A.cite(`Delivered prices for ${c[1]}`, `/price-comparison/?c=${c[0]}`);
    A.fu.push(`Best-scored seller for ${c[1]}?`, `Build a cart: 1 × ${c[1]} ${+b.l[2]} ${u}`, `Who has lab reports for ${c[1]}?`);
  };
  const ansBest = (D, ci, A) => {
    const c = D.c[ci], u = unitOf(D, ci);
    const rows = D.p.filter(p => p[0] === ci && p[2] != null).map(p => { const ls = (D.byC[ci] || []).filter(l => l[6] && l[1] === p[1]); return { p, si: p[1], s: D.s[p[1]], g: p[2], ls, from: ls.length ? Math.min(...ls.map(pmgOf)) : null }; })
      .sort((a, b) => b.g - a.g || b.p[3] - a.p[3]);
    A.trace = `Read ${plural(rows.length, 'scored product')} for ${c[1]}`;
    if (!rows.length) { A.p(`No ${esc(c[1])} product has a Testing Score yet: there are ${plural(c[5], 'lab report')} on file${A.cite(c[1], cmpH(D, ci) + '#reports')}.`); A.fu.push(`Who sells ${c[1]} for the least per mg?`); return; }
    const top = rows[0], ties = rows.filter(r => r.g === top.g), topIn = rows.find(r => r.ls.length);
    A.p(`For <b>${esc(c[1])}</b>, the highest product Testing Score is <b>${top.g}/100</b>${ties.length > 1 ? `, shared by ${plural(ties.length, 'supplier')}. ${esc(top.s.n)} has the most reports behind it` : ` from <b>${esc(top.s.n)}</b>`}: ${plural(top.p[3], 'report')} across ${plural(top.p[4], 'batch', 'batches')}${top.p[5] ? `, ${top.p[5]} failed` : ', none failed'}${A.cite(`${c[1]}: who has tested it`, cmpH(D, ci) + '#suppliers')}. ${top.ls.length ? `In stock from ${pmg(top.from)}/${u}${A.cite(top.s.n, supH(D, top.si))}.` : 'Nothing from it is in stock right now.'}`);
    if (topIn && topIn !== top) A.p(`The best-scored product you can buy now is from <b>${esc(topIn.s.n)}</b>: ${topIn.g}/100, from ${pmg(topIn.from)}/${u}${A.cite(topIn.s.n, supH(D, topIn.si))}.`);
    A.add(tbl(['Supplier', 'Product score', 'Reports', 'Batches', 'Failed', `From / ${u}`], rows.slice(0, 6).map(r => [`<a href="${B}${supH(D, r.si)}">${esc(r.s.n)}</a>`, scoreB(r.g), r.p[3], r.p[4], r.p[5] ? `<b class="no">${r.p[5]}</b>` : '0', r.from != null ? pmg(r.from) : '<span class="muted">not in stock</span>'])));
    A.p('<span class="small muted">A product score covers one supplier’s version of this compound. The supplier’s overall Testing Score is on its profile.</span>');
    A.fu.push(`Who sells ${c[1]} for the least per mg?`, rows[1] ? `Compare ${top.s.n} and ${rows[1].s.n}` : `Who has lab reports for ${c[1]}?`, `Build a cart: 1 × ${c[1]}, score 85+ only`);
  };
  const ansLabs = (D, ci, A) => {
    const c = D.c[ci], rc = D.rc.filter(r => r[0] === ci).sort((a, b) => b[2] - a[2]);
    A.trace = `Read ${plural(c[5], 'report')} for ${c[1]}`;
    if (!c[5]) { A.p(`No lab reports are on file for <b>${esc(c[1])}</b> yet${A.cite(c[1], cmpH(D, ci))}.`); return; }
    A.p(`<b>${esc(c[1])}</b> has <b>${plural(c[5], 'lab report')}</b> on file from ${plural(rc.length, 'supplier')}, tested by ${plural(c[8].length, 'laboratory', 'laboratories')}${A.cite(`${c[1]} lab reports`, cmpH(D, ci) + '#reports')}. Pass rate <b>${pctTxt(c[6], c[7])}</b>${c[7] ? ` (${c[7]} failed)` : ''}.`);
    A.p(`Laboratories: ${esc(listJoin(c[8]))}.`);
    A.add(tbl(['Supplier', 'Reports', 'Pass', 'Fail'], rc.slice(0, 8).map(r => [`<a href="${B}${supH(D, r[1])}">${esc(D.s[r[1]].n)}</a>`, r[2], r[3], r[4] ? `<b class="no">${r[4]}</b>` : '0'])));
    A.fu.push(`Best-scored seller for ${c[1]}?`, `Who sells ${c[1]} for the least per mg?`, 'Which suppliers failed lab testing this year?');
  };
  const ansFails = (D, A, o) => {
    const yr = o.year || D.y;
    let fs = D.f.filter(f => yr === 'all' || f[2].startsWith(yr));
    if (o.si != null) fs = fs.filter(f => f[1] === o.si);
    if (o.ci != null) fs = fs.filter(f => f[0] === o.ci);
    const when = yr === 'all' ? 'on the record' : `in ${yr}`, about = [o.si != null ? D.s[o.si].n : '', o.ci != null ? D.c[o.ci][1] : ''].filter(Boolean).join(' · ');
    A.trace = `Checked ${plural(D.f.length, 'failed report')} on the record`;
    if (!fs.length) {
      A.p(`No failed lab reports ${when}${about ? ' for ' + esc(about) : ''}.${o.si != null ? A.cite(D.s[o.si].n, supH(D, o.si) + '#history') : ''}${o.ci != null ? A.cite(D.c[o.ci][1], cmpH(D, o.ci) + '#reports') : ''}`);
      if (yr !== 'all') A.fu.push(`Failed lab reports ${about ? 'for ' + about + ' ' : ''}ever?`);
      return;
    }
    const by = {}; fs.forEach(f => { (by[f[1]] = by[f[1]] || []).push(f); });
    const ent = Object.entries(by).sort((a, b) => b[1].length - a[1].length);
    A.p(`${when[0].toUpperCase() + when.slice(1)}${about ? ', for ' + esc(about) : ''}: <b>${plural(fs.length, 'failed report')}</b>${o.si == null ? ` from <b>${plural(ent.length, 'supplier')}</b>` : ''}.`);
    A.add(`<ul class="as-list">${ent.map(([si, arr]) => {
      const s = D.s[si], f = arr[0], num = f[4].replace('coa_', '');
      return `<li><b>${esc(s.n)}</b>${A.cite(s.n + ': testing history', supH(D, +si) + '#history')}: ${arr.length} failed${yr === D.y && s.ry ? ` of ${plural(s.ry, 'report')} this year` : ''}. Latest: ${esc(D.c[f[0]][1])}, ${dayFmt(f[2]) || 'no test date'}, ${esc(f[3])}${A.cite('COA ' + num, '/coa/?id=' + num)}.</li>`;
    }).join('')}</ul>`);
    if (o.si == null && o.ci == null) {
      const clean = D.s.filter((s, i) => !by[i] && (yr === D.y ? s.ry : s.rep)).map(s => s.n);
      if (clean.length) A.p(`No failures ${when}: ${esc(listJoin(clean))}.`);
    }
    A.p('<span class="small muted">Failed reports stay on the supplier’s record permanently and count toward its Testing Score.</span>');
    const cleanTop = D.s.map((s, i) => [s, i]).filter(([s, i]) => !s.pv && !by[i]).sort((a, b) => (b[0].sc || 0) - (a[0].sc || 0))[0];
    A.fu.push(cleanTop ? `Compare ${D.s[ent[0][0]].n} and ${cleanTop[0].n}` : '', 'How is the Testing Score worked out?', yr !== 'all' ? 'Which suppliers have ever failed a lab test?' : '');
  };
  const ansShipsFrom = (D, A, ct) => {
    const [cc, cn] = ct, ss = D.s.map((s, i) => [s, i]).filter(([s]) => s.fc.includes(cc));
    A.trace = `Checked the warehouses of ${plural(D.s.length, 'supplier')}`;
    if (!ss.length) { const all = [...new Set(D.s.flatMap(s => s.fr))]; A.p(`No supplier on the record ships from ${esc(cn)}. Warehouses on file: ${esc(listJoin(all))}${A.cite('Suppliers', '/suppliers/')}.`); return; }
    A.p(`<b>${plural(ss.length, 'supplier')}</b> ship from ${cc === 'US' ? 'the ' : ''}${esc(cn)}: ${listJoin(ss.map(([s, i]) => `<b>${esc(s.n)}</b>${A.cite(s.n, supH(D, i))}`))}.`);
    A.add(tbl(['Supplier', 'Testing Score', 'All warehouses', 'Delivery', 'US shipping'], ss.map(([s, i]) => [`<a href="${B}${supH(D, i)}">${esc(s.n)}</a>`, scoreB(s.sc), s.fc.map(flagOf).join(' '), s.d && s.d[1] ? `${dayRange(s.d)}` : '—', s.us != null ? money(s.us) : '<span class="muted">not on file</span>'])));
    A.cite(`Suppliers shipping from ${cn}`, `/suppliers/?ship=${cc}`);
    A.fu.push(`Which suppliers deliver to ${cn}?`, ss[1] ? `Compare ${ss[0][0].n} and ${ss[1][0].n}` : '', 'Which suppliers failed lab testing this year?');
  };
  const ansDeliverTo = (D, A, ct, si) => {
    const [cc, cn] = ct, the = cc === 'US' || cc === 'GB' || cc === 'NL' || cc === 'AE' ? 'the ' : '';
    if (si != null) {
      const s = D.s[si];
      A.trace = `Read ${s.n}’s shipping record`;
      if (cc === 'US') A.p(s.us != null ? `Yes. <b>${esc(s.n)}</b> delivers to the United States: ${money(s.us)} per order${s.d && s.d[1] ? `, ${dayRange(s.d)}` : ''}${A.cite(s.n, supH(D, si) + '#overview')}.` : `<b>${esc(s.n)}</b> has no US shipping rate on file, so the record can’t confirm US delivery${A.cite(s.n, supH(D, si) + '#overview')}.`);
      else A.p(`<b>${esc(s.n)}</b> ships to ${s.tn} countries from ${esc(listJoin(s.fr))}${A.cite(s.n, supH(D, si) + '#overview')}. ${s.fc.includes(cc) ? `It has a warehouse in ${the}${esc(cn)}.` : `The snapshot holds the count, not the list, so ${the}${esc(cn)} can’t be confirmed here; in production I check the live destination list.`}`);
      return;
    }
    A.trace = `Checked the shipping records of ${plural(D.s.length, 'supplier')}`;
    if (cc === 'US') {
      const yes = D.s.map((s, i) => [s, i]).filter(([s]) => s.us != null).sort((a, b) => (b[0].sc || 0) - (a[0].sc || 0)), no = D.s.filter(s => s.us == null).map(s => s.n);
      A.p(`<b>${plural(yes.length, 'supplier')}</b> deliver to the United States, each with a US shipping rate on file:`);
      A.add(tbl(['Supplier', 'Testing Score', 'Ships from', 'US shipping', 'Delivery'], yes.map(([s, i]) => [`<a href="${B}${supH(D, i)}">${esc(s.n)}</a>${A.cite(s.n, supH(D, i))}`, scoreB(s.sc), s.fc.map(flagOf).join(' '), money(s.us), s.d && s.d[1] ? `${dayRange(s.d)}` : '—'])));
      if (no.length) A.p(`${esc(listJoin(no))} ${no.length === 1 ? 'has' : 'have'} no US shipping rate on file.`);
      A.fu.push('Which suppliers ship from the United States?', 'Cheapest Tirzepatide delivered to the US?', 'Compare Tidetron and NovaLabs');
      return;
    }
    const all = D.s.map((s, i) => [s, i]);
    const dom = all.filter(([s]) => s.fc.includes(cc)), ww = all.filter(([s]) => !s.fc.includes(cc) && s.tn >= 200).sort((a, b) => b[0].tn - a[0].tn), few = all.filter(([s]) => !s.fc.includes(cc) && s.tn < 200).sort((a, b) => b[0].tn - a[0].tn);
    A.p(`I can’t confirm ${the}${esc(cn)} for every supplier: the ${D.atd} snapshot holds how many countries each supplier ships to, not the full list. In production I check ${the}${esc(cn)} against each supplier’s live destination list. What the record shows:`);
    const li = arr => listJoin(arr.map(([s, i]) => `<b>${esc(s.n)}</b> (${s.tn})${A.cite(s.n, supH(D, i))}`));
    A.add(`<ul class="as-list">${dom.length ? `<li>Warehouse in ${the}${esc(cn)}, so domestic delivery: ${listJoin(dom.map(([s, i]) => `<b>${esc(s.n)}</b>${A.cite(s.n, supH(D, i))}`))}.</li>` : ''}
      ${ww.length ? `<li>Ship to 200 or more countries, so very likely: ${li(ww)}.</li>` : ''}
      ${few.length ? `<li>Ship to fewer countries, check before ordering: ${li(few)}.</li>` : ''}</ul>`);
    A.p('<span class="small muted">Numbers in brackets are how many countries each supplier ships to.</span>');
    A.fu.push(`Which suppliers ship from ${cn}?`, 'Which suppliers deliver to the United States?', 'Which suppliers failed lab testing this year?');
  };
  const cmpRows = (D, sis) => {
    const S = sis.map(i => D.s[i]), f = s => s.f || {};
    const yn = v => v == null ? '<span class="muted">not filed</span>' : v ? '<span class="yes">Yes</span>' : '<span class="no">No</span>';
    return [
      ['Testing Score', s => s.sc == null ? '—' : `<b>${s.sc}</b>/100${s.pv ? ' <span class="badge b-warn">Provisional</span>' : ''}`, s => s.pv ? null : s.sc, 'hi'],
      ['Average report score', s => s.avg ?? '—', s => s.avg, 'hi'],
      ['Lab reports filed', s => s.rep.toLocaleString('en-US'), s => s.rep, 'hi'],
      ['Reports this year', s => (s.ry || 0).toLocaleString('en-US'), s => s.ry || 0, 'hi'],
      ['Products passing', s => `${s.ps[0]} of ${s.ps[1]}`, s => s.ps[1] ? s.ps[0] / s.ps[1] : null, 'hi'],
      ['Failed reports, all time', s => s.fl, s => s.fl, 'lo'],
      ['Failed this year', s => s.fy, s => s.fy, 'lo'],
      ['Latest report', s => s.lt ? `${esc(s.lt[0])} · ${esc(D.c[s.lt[1]][1])}` : '—'],
      ['Ships from', s => `${s.fc.map(flagOf).join(' ')} ${esc(s.fr.join(', '))}`],
      ['Ships to', s => plural(s.tn, 'country', 'countries'), s => s.tn, 'hi'],
      ['US shipping per order', s => s.us != null ? money(s.us) : '<span class="muted">not on file</span>', s => s.us, 'lo'],
      ['Delivery time', s => s.d && s.d[1] ? `${dayRange(s.d)}` : '—', s => s.d && s.d[1] ? s.d[1] : null, 'lo'],
      ['Minimum order', s => s.mo ? money(s.mo) : 'None', s => s.mo || 0, 'lo'],
      ['Refund window', s => f(s).refund_days ? plural(f(s).refund_days, 'day') : '<span class="muted">not filed</span>', s => f(s).refund_days || null, 'hi'],
      ['Claim window', s => f(s).claim_days ? plural(f(s).claim_days, 'day') : '<span class="muted">not filed</span>', s => f(s).claim_days || null, 'hi'],
      ['Customs seizure', s => f(s).customs ? esc(String(CUSTOMS[f(s).customs] || f(s).customs).replace('the order', '').replace('does not cover it', 'not covered')).trim() : '<span class="muted">not filed</span>'],
      ['Lost parcels', s => f(s).lost_parcels ? esc(String(LOST[f(s).lost_parcels] || f(s).lost_parcels).replace(' it', '').replace('does not cover', 'not covered')) : '<span class="muted">not filed</span>'],
      ['If a test fails', s => f(s).on_fail ? esc(listJoin(f(s).on_fail.map(x => ONFAIL[x] || x))) : '<span class="muted">not filed</span>'],
      ['Publishes failures', s => yn(f(s).publishes_fails)],
      ['Refunds your test cost', s => yn(f(s).refunds_test_cost)],
      ['Tests', s => f(s).tested_share ? esc(SHARE[f(s).tested_share] || f(s).tested_share) : '<span class="muted">not filed</span>'],
      ['Payment', s => s.pay.length ? esc(s.pay.join(', ')) : '<span class="muted">none on file</span>'],
      ['Compounds · listings', s => `${s.nc} · ${s.nl}`, s => s.nl, 'hi'],
      ['Group buy', s => s.gb ? `Open, closes ${esc(s.gb[0])}` : '—'],
    ].map(([label, show, val, dir]) => {
      const vs = S.map(s => (val ? val(s) : null)), nums = vs.filter(v => v != null);
      let bestV = null;
      if (dir && nums.length > 1 && new Set(nums).size > 1) bestV = dir === 'hi' ? Math.max(...nums) : Math.min(...nums);
      return [label, S.map((s, k) => [show(s), bestV != null && vs[k] === bestV])];
    });
  };
  const sharedPrices = (D, sis) => {
    const out = [];
    D.c.forEach((c, ci) => {
      const per = sis.map(si => { const ls = (D.byC[ci] || []).filter(l => l[6] && l[1] === si); return ls.length ? Math.min(...ls.map(pmgOf)) : null; });
      if (per.filter(v => v != null).length >= 2) out.push([ci, per]);
    });
    return out;
  };
  const ansCompare = (D, A, sis) => {
    sis = sis.slice(0, 3);
    const S = sis.map(i => D.s[i]), names = S.map(s => s.n);
    A.trace = `Compared ${listJoin(names)} across ${plural(D.l.length, 'listing')}`;
    const sc = S.map(s => s.pv ? -1 : (s.sc || 0)), hi = Math.max(...sc), top = sc.indexOf(hi), tied = S.filter((s, k) => sc[k] === hi);
    const sh = sharedPrices(D, sis), wins = sis.map(() => 0);
    sh.forEach(([, per]) => { const m = Math.min(...per.filter(v => v != null)); per.forEach((v, k) => { if (v === m) wins[k]++; }); });
    A.p(`${tied.length > 1 ? `<b>${esc(listJoin(tied.map(s => s.n)))}</b> ${tied.length === S.length ? 'are level on' : 'share the top'} Testing Score` : `<b>${esc(S[top].n)}</b> has the higher Testing Score`} (${S.map(s => `${esc(s.n)} ${s.sc ?? '—'}${s.pv ? ', provisional' : ''}`).join(' vs ')})${S.map((s, k) => A.cite(s.n, supH(D, sis[k]))).join('')}. ${S.map(s => `${esc(s.n)} has ${plural(s.rep, 'lab report')} on file (${s.fl} failed)`).join('; ')}.`);
    if (sh.length) A.p(`${S.length === 2 ? 'They both sell' : 'At least two of them sell'} ${plural(sh.length, 'compound')} in stock. Cheapest per mg: ${S.map((s, k) => `${esc(s.n)} on ${wins[k]}`).join(', ')}.`);
    const rows = cmpRows(D, sis).filter(r => ['Testing Score', 'Lab reports filed', 'Products passing', 'Failed this year', 'Ships from', 'US shipping per order', 'Delivery time', 'Minimum order', 'Refund window', 'Customs seizure'].includes(r[0]));
    A.add(tbl(['', ...names.map(esc)], rows.map(([label, cells]) => [`<span class="muted">${label}</span>`, ...cells.map(([v, b]) => b ? `<span class="best">${v}</span>` : v)]), 'cmp-mini'));
    A.cite(`Compare ${listJoin(names)} side by side`, `/compare-suppliers/?s=${S.map(s => s.slug).join(',')}`);
    A.fu.push(`What does ${S[0].n} do if my parcel is seized at customs?`, `Which suppliers deliver to the United States?`, 'Which suppliers failed lab testing this year?');
  };
  const ansDeals = (D, A, ci) => {
    let ls = D.l.filter(l => l[6] && (l[5] || l[8]));
    if (ci != null) ls = ls.filter(l => l[0] === ci);
    const sav = l => { const base = l[5] || l[4], bestK = Math.min(l[4], l[8] ? l[9] / l[8] : Infinity); return 1 - bestK / base; };
    ls.sort((a, b) => sav(b) - sav(a));
    A.trace = `Checked ${plural(D.nb + D.np, 'deal')} on the record`;
    if (ci != null && !ls.length) { A.p(`No bulk deal or price drop on <b>${esc(D.c[ci][1])}</b> right now${A.cite(D.c[ci][1], cmpH(D, ci) + '#prices')}. Follow it and the Price watch agent tells you when one appears.`); A.fu.push(`Who sells ${D.c[ci][1]} for the least per mg?`); return; }
    if (ci == null) A.p(`There are <b>${D.nb} bulk deals</b> and <b>${D.np} price drops</b> on the record${A.cite('Deals hub', '/deals/')}. The biggest savings in stock:`);
    else A.p(`<b>${plural(ls.length, 'deal')}</b> on ${esc(D.c[ci][1])}${A.cite(D.c[ci][1] + ' prices', cmpH(D, ci) + '#prices')}, biggest saving first:`);
    A.add(tbl(['Compound', 'Supplier', 'Deal', 'Saving', 'Per mg after'], ls.slice(0, 6).map(l => {
      const amt = l[2] * l[3], bestK = Math.min(l[4], l[8] ? l[9] / l[8] : Infinity);
      return [`<a href="${B}${cmpH(D, l[0])}">${esc(D.c[l[0]][1])}</a> <span class="xs muted">${sizeOf(D, l)}</span>`, esc(D.s[l[1]].n), [l[5] ? `${money(l[5])} → ${money(l[4])}${l[11] ? ' until ' + esc(l[11]) : ''}` : '', l[8] ? `${l[8]} for ${money(l[9])}` : ''].filter(Boolean).join(' · '), `<b>${(sav(l) * 100).toFixed(0)}%</b>`, pmg(bestK / amt)];
    })));
    A.cite('All deals', '/deals/');
    A.fu.push(ci != null ? `Who sells ${D.c[ci][1]} for the least per mg?` : 'Any deals on Retatrutide?', 'Build a cart: 2 × Retatrutide 20 mg, cheapest delivered', 'Which suppliers failed lab testing this year?');
  };
  const ansTop = (D, A) => {
    const rk = D.s.map((s, i) => ({ s, i })).filter(x => !x.s.pv && x.s.sc != null).sort((a, b) => b.s.sc - a.s.sc || b.s.rep - a.s.rep);
    A.trace = `Ranked ${plural(D.s.length, 'supplier')} by Testing Score`;
    if (!rk.length) { A.p('No supplier has a full Testing Score yet.'); return; }
    const top = rk[0], ties = rk.filter(x => x.s.sc === top.s.sc);
    A.p(ties.length > 1
      ? `<b>${esc(listJoin(ties.map(x => x.s.n)))}</b> share the highest Testing Score on the record, <b>${top.s.sc}/100</b>. ${esc(top.s.n)} has the most lab reports behind it (${plural(top.s.rep, 'report')})${A.cite(top.s.n, supH(D, top.i))}.`
      : `<b>${esc(top.s.n)}</b> has the highest Testing Score on the record: <b>${top.s.sc}/100</b>, from ${plural(top.s.rep, 'lab report')}${A.cite(top.s.n, supH(D, top.i))}.`);
    A.add(tbl(['Supplier', 'Testing Score', 'Lab reports', 'Failed this year'], rk.slice(0, 6).map(x => [`<a href="${B}${supH(D, x.i)}">${esc(x.s.n)}</a>`, scoreB(x.s.sc), x.s.rep.toLocaleString('en-US'), x.s.fy ? `<b class="no">${x.s.fy}</b>` : '0'])));
    A.p('<span class="small muted">Suppliers with fewer than 3 reports are provisional and left out. The best pick for an order also depends on the compound, its price and where it ships: name a compound for that answer.</span>');
    A.cite('Supplier leaderboard', '/suppliers/');
    A.fu.push('Best-scored seller for Retatrutide?', rk[1] ? `Compare ${top.s.n} and ${rk[1].s.n}` : '', 'How does the Testing Score work?');
  };
  const ansSupplier = (D, A, si) => {
    const s = D.s[si];
    A.trace = `Read ${s.n}’s record`;
    A.p(`<b>${esc(s.n)}</b>${s.vf ? ' (verified)' : ''} has a Testing Score of <b>${s.sc ?? '—'}/100</b>${s.pv ? ', provisional because fewer than 3 reports are counted' : ''}, from ${plural(s.rep, 'lab report')} on file; ${s.ps[0]} of ${s.ps[1]} tested products pass${A.cite(s.n, supH(D, si))}.`);
    A.p(`Ships from ${esc(listJoin(s.fr))} to ${plural(s.tn, 'country', 'countries')}${s.d && s.d[1] ? `, ${dayRange(s.d)}` : ''}. ${s.us != null ? `US shipping ${money(s.us)} per order.` : 'No US shipping rate on file.'} ${s.mo ? `Minimum order ${money(s.mo)}.` : 'No minimum order.'}`);
    if (s.lt) A.p(`Latest report: ${esc(D.c[s.lt[1]][1])} on ${esc(s.lt[0])}. Failed reports: ${s.fl} in total, ${s.fy} this year${A.cite(s.n + ': testing history', supH(D, si) + '#history')}.`);
    if (s.flag) A.p(`<span class="no">Flagged: a recent report failed.</span> ${esc(s.flag)}`);
    if (s.gb) A.p(`Group buy open, closes ${esc(s.gb[0])}${A.cite('Deals', '/deals/#group-buys')}.`);
    const other = D.s.findIndex((x, i) => i !== si && !x.pv);
    A.fu.push(`Compare ${s.n} and ${D.s[other].n}`, `What does ${s.n} do if my parcel is seized at customs?`, `Does ${s.n} test every batch?`);
  };
  const ansCompound = (D, A, ci) => {
    const c = D.c[ci], u = unitOf(D, ci), ls = (D.byC[ci] || []).filter(l => l[6]);
    const sups = new Set(ls.map(l => l[1])).size, b = ls.slice().sort((x, y) => pmgOf(x) - pmgOf(y))[0];
    const g = D.p.filter(p => p[0] === ci && p[2] != null).sort((x, y) => y[2] - x[2] || y[3] - x[3])[0];
    A.trace = `Read ${c[1]}’s listings and reports`;
    A.p(`<b>${esc(c[1])}</b> (${esc(c[4])}): ${ls.length ? `${plural(ls.length, 'in-stock listing')} from ${plural(sups, 'supplier')}, from <b>${pmg(pmgOf(b))}/${u}</b> at ${esc(D.s[b[1]].n)}` : 'nothing in stock right now'}${A.cite(c[1], cmpH(D, ci))}. ${plural(c[5], 'lab report')} on file, pass rate ${pctTxt(c[6], c[7])}.${g ? ` Best product score: ${esc(D.s[g[1]].n)}, ${g[2]}/100.` : ''}`);
    A.fu.push(`Who sells ${c[1]} for the least per mg?`, `Best-scored seller for ${c[1]}?`, `Build a cart: 1 × ${c[1]}${b ? ' ' + (+b[2]) + ' ' + u : ''}`);
  };
  const ansMethod = (D, A) => {
    A.trace = 'Read the published methodology';
    A.p(`A supplier’s Testing Score (0 to 100) is the average of its tested products, plus a bonus for how much of its range has a passing test${A.cite('Testing Score methodology', LIVE + '/testing-score-methodology', true)}. Each product’s score comes from lab reports that the laboratory’s own page confirms.`);
    A.p('Under the published rules (version 4.0), a test counts for 180 days, deeper testing earns a bonus, and a report the factory filed itself counts half. Failed results stay on the record and count. Advertising, payment or claims from the supplier never move a score.');
    A.p(`Suppliers with fewer than 3 counted reports are marked provisional${A.cite('Supplier rankings', '/suppliers/')}.`);
    A.fu.push('Which suppliers failed lab testing this year?', 'Best-scored seller for BPC-157?', 'Compare Tidetron and Uther Peptide');
  };
  const ansPolicyAll = (D, A, topic) => {
    const label = { customs: 'Customs seizure', lost: 'Lost parcels', refund: 'Refund window', minimum: 'Minimum order', pay: 'Payment', failed: 'If a test fails', testing: 'Tests', shipping: 'US shipping' }[topic];
    A.trace = `Read the filed policies of ${plural(D.s.length, 'supplier')}`;
    const val = s => { const f = s.f || {}; return topic === 'customs' ? (f.customs ? CUSTOMS[f.customs] : null) : topic === 'lost' ? (f.lost_parcels ? LOST[f.lost_parcels] : null) : topic === 'refund' ? (f.refund_days ? plural(f.refund_days, 'day') : null) : topic === 'minimum' ? (s.mo ? money(s.mo) : 'None') : topic === 'pay' ? (s.pay.length ? s.pay.join(', ') : null) : topic === 'failed' ? (f.on_fail ? listJoin(f.on_fail.map(x => ONFAIL[x] || x)) : null) : topic === 'testing' ? (f.tested_share ? SHARE[f.tested_share] : null) : (s.us != null ? money(s.us) : null); };
    A.p(`${label}, as each supplier filed it:`);
    A.add(tbl(['Supplier', label], D.s.map((s, i) => [`<a href="${B}${supH(D, i)}#overview">${esc(s.n)}</a>${A.cite(s.n + ' policies', supH(D, i) + '#overview')}`, val(s) != null ? esc(val(s)) : '<span class="muted">not filed</span>'])));
    A.p('<span class="small muted">Supplier-stated policies, shown as filed. Ask about one supplier for the full answer.</span>');
    A.fu.push(`What does ${D.s[0].n} do if my parcel is seized at customs?`, 'Which suppliers deliver to the United States?');
  };
  const ansVerify = async (D, A, key) => {
    const C2 = await loadCoas(), k = norm(key), raw = key.trim().toLowerCase();
    const n = (key.match(/^(?:coa[_\s-]*)?(\d{5})$/i) || [])[1];
    const hit = C2.r.find(r => norm(r[0]) === k || r[1] === 'coa_' + n || norm(r[1]) === k || (r[10] && raw.length > 12 && r[10].toLowerCase() === raw));
    A.trace = `Searched ${plural(C2.r.length, 'report')} from every laboratory on file`;
    if (!hit) { A.p(`<b>“${esc(key)}” isn’t on the record.</b> It isn’t among the ${C2.r.length.toLocaleString('en-US')} reports filed with KCompounds${A.cite('Verify COA', '/verify-coa/')}. Check the laboratory’s own website directly, or ask the supplier to file it. A report that can’t be found on the lab’s site should be treated as unverified.`); A.fu.push('Verify report 9QUJ4G6QLFNS', 'Which suppliers failed lab testing this year?'); return; }
    const [rk, id, si, ci, lab, date, purity, label, meas, result, url, , check] = hit, num = id.replace('coa_', ''), u = C2.cu[ci] || 'mg';
    const ck = { confirmed: 'the laboratory’s own page confirms it', unchecked: 'the laboratory check is still queued', not_found: 'it could not be found on the laboratory’s page', unsupported: 'this laboratory has no public verification page' }[check] || 'the laboratory check is pending';
    A.p(`<b>On record · ${result === 'pass' ? '<span class="yes">Pass</span>' : result === 'fail' ? '<span class="no">Fail</span>' : 'Inconclusive or pending'}.</b> Report ${esc(rk || num)}: ${esc(C2.c[ci])} from ${esc(C2.s[si])}, tested by ${esc(lab)}${date ? ' on ' + dayFmt(date) : ''}${A.cite('COA ' + num, '/coa/?id=' + num)}. ${ck[0].toUpperCase() + ck.slice(1)}${url ? A.cite(lab + ' verification page', url, true) : ''}.`);
    if (label != null || purity != null) A.p(`${label != null ? (meas != null ? `Label ${label} ${esc(u)}, measured ${meas} ${esc(u)} (${(meas / label * 100).toFixed(0)}%). ` : `Label ${label} ${esc(u)}; the report gives no measured amount. `) : ''}${purity != null ? `Purity ${purity}%.` : ''}`);
    A.cite(C2.s[si], `/suppliers/${C2.ss[si]}/`); A.cite(C2.c[ci], `/compounds/${C2.cs[ci]}/#reports`);
    A.fu.push(`Best-scored seller for ${C2.c[ci]}?`, `Which suppliers failed lab testing this year?`);
  };
  const answer = async (q, D) => {
    const t0 = performance.now(), A = mkA(), raw = q.trim(), low = raw.toLowerCase(), tk = toks(raw);
    const cms = scan(tk, D.cIdx), sms = scan(tk, D.sIdx);
    const ci = cms[0] ? cms[0].id : null, sis = [...new Set(sms.map(m => m.id))];
    const si = sis.length ? sis[0] : null;
    const used = new Set(); cms.forEach(m => { for (let i = m.s; i < m.e; i++) used.add(tk[i]); });
    const urlM = raw.match(/https?:\/\/\S+/);
    let code = null;
    if (urlM) { try { const uu = new URL(urlM[0]); code = [...uu.searchParams.values()].pop() || uu.pathname.split('/').filter(Boolean).pop(); } catch { code = urlM[0]; } if (code && /_/.test(code)) code = code.split('_').pop(); }
    if (!code) { const m = raw.match(/\bcoa[_\s-]*(\d{5})\b/i) || raw.match(/\b(?:report|record)\s*(?:number|no\.?|#)?\s*(\d{5})\b/i); if (m) code = m[1]; }
    if (!code) { const cand = (raw.match(/\b[A-Za-z0-9][A-Za-z0-9-]{7,}\b/g) || []).filter(w => /\d/.test(w) && /[A-Za-z]/.test(w) && !toks(w).every(t => used.has(t)) && !D.cIdx.has(toks(w)[0])); if (cand.length) code = cand[0]; }
    const topic = topicOf(low), ct = findCountry(D, raw, tk);
    const yr = (low.match(/\b(20\d\d)\b/) || [])[1] || (/last year/.test(low) ? String(+D.y - 1) : /\bever\b|all[\s-]time|of all time|on record/.test(low) ? 'all' : null);
    const hasQty = /\b\d+\s*(x|×)\s*\S|\bx\s*\d+\b|\b\d+\s*(packs?|kits?|vials?)\b/i.test(raw);
    if (code) await ansVerify(D, A, code);
    else if (cms.length && (hasQty || /build (a|my|me a) cart|shopping list/.test(low) || (W.shop.test(low) && !W.price.test(low)))) {
      const pl = parseList(raw, D), res = planCart(pl, D);
      A.trace = `Planned the cart over ${plural(D.l.length, 'listing')}`;
      A.p(res.errs && res.errs.length ? 'I tried to build that cart for you:' : `Here’s the cart I’d build for that list. It counts each supplier’s US shipping once and respects minimum orders${A.cite('Shopping agent', '/shop/?q=' + encodeURIComponent(raw))}.`);
      A.add(renderRes(res, D, true));
      A.fu.push(`Who sells ${D.c[cms[0].id][1]} for the least per mg?`, `Best-scored seller for ${D.c[cms[0].id][1]}?`);
    }
    else if (sis.length >= 2 && (W.compare.test(low) || !ci)) ansCompare(D, A, sis);
    else if (ci != null && W.deal.test(low)) ansDeals(D, A, ci);
    else if (ci != null && W.price.test(low) && !W.fail.test(low)) ansCheapest(D, ci, A);
    else if (ci != null && W.fail.test(low)) ansFails(D, A, { year: yr || 'all', ci, si });
    else if (ci != null && W.best.test(low)) ansBest(D, ci, A);
    else if (ci != null && W.labs.test(low)) ansLabs(D, ci, A);
    else if (ct && W.from.test(low)) ansShipsFrom(D, A, ct);
    else if (W.to.test(low) && (ct || si != null)) ansDeliverTo(D, A, ct || ['US', 'United States'], si);
    else if (si != null && topic && !(topic === 'failed' && !/\b(my|if|what now|what happens|replace|refund)\b/.test(low))) { const s = D.s[si]; A.trace = `Read ${s.n}’s filed policies`; policy(D, si, topic).forEach(p => A.p(p)); A.cite(s.n + ': policies on record', supH(D, si) + '#overview'); A.p('<span class="small muted">Supplier-stated policy, shown as filed.</span>'); A.fu.push(`Compare ${s.n} and ${D.s[si === 0 ? 1 : 0].n}`, `Does ${s.n} test every batch?`); }
    else if (W.fail.test(low)) ansFails(D, A, { year: yr || (si != null ? 'all' : null), si });
    else if (topic && topic !== 'shipping' && /\b(which|who|any|what|list)\b/.test(low)) ansPolicyAll(D, A, topic);
    else if (ct && (W.to.test(low) || W.from.test(low) || /ship/.test(low))) (W.from.test(low) ? ansShipsFrom : ansDeliverTo)(D, A, ct);
    else if (W.deal.test(low)) ansDeals(D, A, null);
    else if (W.method.test(low)) ansMethod(D, A);
    else if (si != null) ansSupplier(D, A, si);
    else if (ci != null) ansCompound(D, A, ci);
    else if (W.best.test(low) && /supplier|vendor|seller|source|company|companies|shop|store|site|lab|who/.test(low)) ansTop(D, A);
    else {
      A.p('<b>I can answer questions about prices, suppliers and lab reports.</b>');
      A.p(`I couldn’t match “${esc(raw)}” to a compound, supplier, country or report number on the record, so I won’t guess. Try one of these:`);
      A.fu.push('Who sells Retatrutide for the least per mg?', 'Which suppliers ship from the United States?', 'Verify report 9QUJ4G6QLFNS');
      A.trace = 'Nothing on the record matched';
    }
    A.ms = Math.max(1, Math.round(performance.now() - t0));
    return A;
  };
  const renderAns = (A, D) => `<div class="msg bot">${WHO}<div class="ans">${A.parts.join('')}</div>
    ${A.src.length ? `<div class="srcs"><div class="pop-t">Sources · ${A.src.length}</div><ol>${A.src.map((s, i) => `<li><a href="${s.ext ? esc(s.h) : B + s.h}"${s.ext ? ' target="_blank" rel="noopener nofollow"' : ''}><span class="n">${i + 1}</span><span class="st">${esc(s.t)}</span><span class="xs muted sh">${s.ext ? esc(s.h.replace(/^https?:\/\//, '').slice(0, 42)) + ' ↗' : 'kcompounds.com' + esc(s.h.split('#')[0])}</span></a></li>`).join('')}</ol></div>` : ''}
    ${A.fu.filter(Boolean).length ? `<div class="quick fu">${A.fu.filter(Boolean).slice(0, 3).map(q => `<button class="chip" type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
    <div class="xs muted meta">${esc(A.trace || '')} · ${A.ms} ms · ${esc(D.atd)} record</div></div>`;

  /* ---------- chat: shared by the Ask the Lab page and the Ask the Lab panel on every page ---------- */
  const chatStore = { get() { try { return JSON.parse(sessionStorage.getItem('kc-chat' + B) || '[]'); } catch { return []; } }, set(v) { try { sessionStorage.setItem('kc-chat' + B, JSON.stringify(v.slice(-12))); } catch { } } };
  const mountChat = ({ form, thread, input, empty, clear, scroller }) => {
    let hist = chatStore.get();
    const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(160, input.scrollHeight) + 'px'; };
    const push = (q, h) => {
      if (empty) empty.hidden = true;
      thread.insertAdjacentHTML('beforeend', `<div class="msg user"><div>${esc(q)}</div></div>`);
      const box = document.createElement('div'); box.className = 'turn';
      box.innerHTML = h || `<div class="msg bot pending">${WHO}<div class="ans"><p class="thinking"><i></i><i></i><i></i><span>Checking the record…</span></p></div></div>`;
      thread.appendChild(box); return box;
    };
    const paint = () => { [...thread.children].forEach(el => { if (el !== empty) el.remove(); }); if (empty) empty.hidden = !!hist.length; hist.forEach(m => push(m.q, m.h)); if (scroller) scroller.scrollTop = scroller.scrollHeight; };
    paint();
    const ask = q => {
      q = String(q || '').trim(); if (!q) return;
      const box = push(q), qEl = box.previousElementSibling;
      if (scroller) scroller.scrollTo({ top: Math.max(0, qEl.offsetTop - 14), behavior: 'smooth' });
      else (qEl || box).scrollIntoView({ block: 'start', behavior: 'smooth' });
      loadAgent().then(D => answer(q, D).then(A => { const h = renderAns(A, D); box.innerHTML = h; hist.push({ q, h }); chatStore.set(hist); }))
        .catch(() => { box.innerHTML = `<div class="msg bot">${WHO}<div class="ans"><p>The record couldn’t be loaded. Please try again.</p></div></div>`; });
    };
    form.addEventListener('submit', e => { e.preventDefault(); const q = input.value; input.value = ''; grow(); ask(q); });
    input.addEventListener('input', grow);
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); } });
    if (clear) clear.addEventListener('click', () => { hist = []; chatStore.set(hist); paint(); input.focus(); });
    return { ask };
  };

  let pageChat = null;
  const ASF = $('#as-form');
  if (ASF) {
    pageChat = mountChat({ form: ASF, thread: $('#as-thread'), input: $('#as-q'), empty: $('[data-as-empty]'), clear: $('[data-as-clear]') });
    const pq = new URLSearchParams(location.search).get('q');
    if (pq) { pageChat.ask(pq); history.replaceState(null, '', location.pathname); }
    loadAgent();
  }

  /* Ask the Lab panel: opens from the floating button, the header flask, any suggested question or the home page Ask bar */
  const LAB = $('#lab'), labBtns = $$('[data-lab-open]');
  let labChat = null, labLast = null;
  const labIsOpen = () => !!LAB && LAB.classList.contains('open');
  const labOpen = q => {
    if (!LAB) { location.href = B + '/assistant/' + (q ? '?q=' + encodeURIComponent(q) : ''); return; }
    if (!labChat) labChat = mountChat({ form: $('#lab-form'), thread: $('#lab-thread'), input: $('#lab-q'), empty: $('[data-chat-empty]', LAB), clear: $('[data-chat-clear]', LAB), scroller: $('#lab-thread') });
    if (!labIsOpen()) {
      labLast = document.activeElement; closeCart(); $$('.results').forEach(r => { r.hidden = true; });
      LAB.classList.add('open'); LAB.setAttribute('aria-hidden', 'false'); document.body.classList.add('lab-on');
      labBtns.forEach(b => b.setAttribute('aria-expanded', 'true'));
    }
    loadAgent();
    if (q) labChat.ask(q); else setTimeout(() => $('#lab-q').focus(), 200);
  };
  const labClose = () => {
    if (!labIsOpen()) return;
    LAB.classList.remove('open'); LAB.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lab-on');
    labBtns.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (labLast && labLast.focus && document.contains(labLast)) labLast.focus();
  };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-lab-open]');
    if (o) { if (!LAB) return; e.preventDefault(); labIsOpen() ? labClose() : labOpen(); return; }
    if (e.target.closest('[data-lab-close]')) { labClose(); return; }
    const a = e.target.closest('[data-ask]');
    if (a) { e.preventDefault(); if (pageChat) pageChat.ask(a.dataset.ask); else labOpen(a.dataset.ask); }
  });
  document.addEventListener('kc-ask', e => { if (pageChat) pageChat.ask(e.detail); else labOpen(e.detail); });
  document.addEventListener('kc-cart-open', labClose);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && labIsOpen()) labClose(); });

  /* ---------- mega menus (wide screens) and expandable sections (phone menu) ---------- */
  const megaMQ = matchMedia('(min-width: 1241px)');
  const megaLinks = $$('[data-mega]'), megaPanels = $$('[data-mega-panel]');
  let megaOn = null, megaT = 0;
  const megaSet = id => {
    clearTimeout(megaT);
    if (megaOn === id) return;
    const fresh = !megaOn;
    megaPanels.forEach(p => { const on = p.dataset.megaPanel === id; p.hidden = !on; p.classList.toggle('anim', on && fresh); });
    megaLinks.forEach(a => a.setAttribute('aria-expanded', String(a.dataset.mega === id)));
    megaOn = id; document.body.classList.toggle('mega-on', !!id);
  };
  const megaLater = (id, ms) => { clearTimeout(megaT); megaT = setTimeout(() => megaSet(id), ms); };
  megaLinks.forEach(a => {
    a.addEventListener('mouseenter', () => { if (megaMQ.matches) megaLater(a.dataset.mega, megaOn ? 40 : 120); });
    a.addEventListener('mouseleave', () => { if (megaMQ.matches) megaLater(null, 220); });
    a.addEventListener('keydown', e => {
      if (!megaMQ.matches || e.key !== 'ArrowDown') return;
      e.preventDefault(); megaSet(a.dataset.mega);
      const f = $('a, input, button', $('#mega-' + a.dataset.mega)); if (f) f.focus();
    });
  });
  megaPanels.forEach(p => {
    p.addEventListener('mouseenter', () => clearTimeout(megaT));
    p.addEventListener('mouseleave', () => megaLater(null, 220));
    p.addEventListener('focusout', e => { const t = e.relatedTarget; if (!t || (!p.contains(t) && !t.closest('[data-mega]'))) megaLater(null, 0); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && megaOn) { const a = $(`[data-mega="${megaOn}"]`); megaSet(null); if (a) a.focus(); } });
  if (megaMQ.addEventListener) megaMQ.addEventListener('change', () => megaSet(null));
  $$('.nav-exp').forEach(b => b.addEventListener('click', () => {
    const sub = b.nextElementSibling, open = sub.hidden;
    $$('.nav-exp').forEach(x => { if (x !== b) { x.setAttribute('aria-expanded', 'false'); x.nextElementSibling.hidden = true; } });
    sub.hidden = !open; b.setAttribute('aria-expanded', String(open));
  }));

  /* ---------- supplier page: picture catalog with research-area filters, search, sort, show more ---------- */
  const SPG = $('[data-spc-grid]');
  if (SPG) {
    const cards = $$('.spc', SPG), more = $('[data-spc-more]'), cnt = $('[data-spc-count]'), LIM = 12;
    const st = { q: '', cat: '', sort: 'pop', all: false };
    const apply = () => {
      const q = st.q.trim().toLowerCase();
      const vis = cards.filter(c => (!q || c.dataset.q.includes(q)) && (!st.cat || (st.cat === 'cheap' ? c.dataset.cheap === '1' : c.dataset.cat === st.cat)));
      const key = { pop: c => +c.dataset.pop, pmg: c => +c.dataset.pmg, rep: c => -c.dataset.rep, name: c => c.dataset.name }[st.sort];
      vis.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
      cards.forEach(c => { c.hidden = true; });
      vis.forEach((c, i) => { SPG.appendChild(c); c.hidden = !st.all && !q && !st.cat && i >= LIM; });
      if (more) more.hidden = !!(st.all || q || st.cat || vis.length <= LIM);
      cnt.textContent = vis.length === cards.length ? (cards.length === 1 ? '1 compound' : `${cards.length} compounds`) : `${vis.length} of ${cards.length} compounds`;
      emptyNote(SPG, !vis.length, q ? `Nothing from this supplier matches “${esc(st.q.trim())}”.` : 'Nothing from this supplier in this research area.', () => {
        st.q = ''; st.cat = ''; $('[data-spc-q]').value = ''; $$('[data-spc-cat]').forEach(x => x.setAttribute('aria-pressed', String(!x.dataset.spcCat))); apply();
      });
    };
    $('[data-spc-q]').addEventListener('input', e => { st.q = e.target.value; apply(); });
    $('[data-spc-sort]').addEventListener('change', e => { st.sort = e.target.value; apply(); });
    $$('[data-spc-cat]').forEach(b => b.addEventListener('click', () => { st.cat = b.dataset.spcCat; $$('[data-spc-cat]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); }));
    if (more) more.addEventListener('click', () => { st.all = true; apply(); });
    apply();
  }

  /* ---------- premium motion: hero tilt, rotating report card, count-up numbers, scroll reveals, vial hand-off between pages ---------- */
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const art = $('[data-tilt]');
  if (art && !RMQ.matches && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const zone = art.closest('.stage') || art;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      art.style.setProperty('--mx', x.toFixed(3)); art.style.setProperty('--my', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    zone.addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.75)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.75)));
      go();
    });
    zone.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
  }
  // the hero vial becomes a real 3D bottle once the page is idle (vial3d.js); the SVG stays if WebGL or the CDN is unavailable
  const hv = $('.ha-vial');
  if (hv && 'WebGLRenderingContext' in window) {
    const go = () => {
      const me = $('script[src*="app.js"]');
      const url = me ? me.src.replace('/app.js', '/vial3d.js') : B + '/vial3d.js';
      import(url).then(m => m.mountVial(hv, { name: hv.dataset.name })).catch(() => { });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1600 }); else setTimeout(go, 700);
  }
  const hf = $('[data-hfeed]');
  if (hf) {
    const items = $$('.hf-i', hf); let k = 0, hold = false;
    hf.addEventListener('pointerenter', () => hold = true); hf.addEventListener('pointerleave', () => hold = false);
    hf.addEventListener('focusin', () => hold = true); hf.addEventListener('focusout', () => hold = false);
    if (items.length > 1) setInterval(() => {
      if (hold || document.hidden) return;
      items[k].classList.remove('on'); k = (k + 1) % items.length; items[k].classList.add('on');
    }, 3800);
  }
  const counts = $$('[data-countup]');
  if (counts.length && !RMQ.matches && 'IntersectionObserver' in window) {
    const fmt = n => n.toLocaleString('en-US');
    const run = el => {
      const end = +el.dataset.countup, t0 = performance.now(), dur = 1500;
      const step = t => { const q = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - q, 4)))); if (q < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
      setTimeout(() => { el.textContent = fmt(end); }, dur + 400);   // lands on the exact figure even if frames were skipped
    };
    const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cio.unobserve(e.target); run(e.target); } }), { threshold: 0.5 });
    counts.forEach(el => cio.observe(el));
  }
  if (!RMQ.matches && 'IntersectionObserver' in window) {
    const below = $$('main > section:not(.stage):not(.mq):not(.phd) > .wrap > *, main > .wrap > *:not(script):not(.tabs)')
      .filter(el => el.getBoundingClientRect().top > innerHeight * 0.9);
    if (below.length) {
      root.classList.add('rv-on');
      const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
      below.forEach(el => { el.classList.add('rv'); rio.observe(el); });
    }
  }
  // the vial you click flies into the compound page header (cross-page view transitions, where supported)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="/compounds/"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const card = a.closest('.card, .mc-top, .dc-id, .mq-i, .ci');
    const v = (a.matches('.vt') && a) || a.querySelector('.vt') || (card && card.querySelector('.vt'));
    if (!v) return;
    $$('.vt').forEach(x => { x.style.viewTransitionName = x === v ? 'kc-vial' : 'none'; });
  }, true);

  /* ---------- films: short animated explainers (home page, each supplier) built from the record ---------- */
  const FILM_ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  const fxd = (i, step = 140) => `style="--d:${i * step}"`;
  const scenes = {
    chaos: s => {
      // a two-column grid with fixed gaps; each name drifts less than half a gap, so names never touch
      const chips = (s.chips || []).slice(0, 12).map((n, i) =>
        `<span class="f-chip" style="--d:${i * 90};--dx:${(i % 2 ? 1 : -1) * 0.5}cqw;--dy:${(i % 3 ? -1 : 1) * 0.4}cqw;--ox:${(i * 37) % 5}cqw"><span class="n">${esc(n)}</span><i>?</i></span>`).join('');
      return `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div><div class="f-vis"><div class="f-chaos">${chips}</div></div>`;
    },
    claims: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis">${(s.items || []).map((c, i) => `<div class="f-claim fx" ${fxd(i, 260)}>${esc(c)}<span class="f-stamp">${esc(s.stamp || 'Unverified')}</span></div>`).join('')}</div>`,
    reports: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.n ? `<div class="f-count fx" ${fxd(3)}>${esc(s.n)}</div>` : ''}</div>
      <div class="f-vis"><div class="f-grid">${(s.items || []).slice(0, 6).map((r, i) => `<div class="f-rep fx" ${fxd(i, 150)}><b>${esc(r[0])}</b><span>${esc(r[1])}</span><em class="f-tag ${r[2] === 'pass' ? 'ok' : 'bad'}">${r[2] === 'pass' ? 'Pass' : 'Fail'}</em></div>`).join('')}</div></div>`,
    score: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis"><div class="f-score fx" ${fxd(1)}><div class="f-ring"><svg viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" style="--off:${(289 * (1 - (s.score || 0) / 100)).toFixed(1)}"/></svg><b>${esc(s.score)}</b></div>
      <div class="f-g">${esc(s.grade || '')}</div><div class="f-n">${esc(s.name || '')}${s.sub ? ' · ' + esc(s.sub) : ''}</div></div></div>`,
    bars: s => {
      const max = Math.max(...(s.rows || []).map(r => r[1]));
      return `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis">${(s.rows || []).map((r, i) => `<div class="f-bar fx${i === 0 ? ' win' : ''}" ${fxd(i, 160)}><span>${esc(r[0])}</span><div class="f-tr"><i style="--w:${Math.max(8, r[1] / max * 72).toFixed(1)}%;--d:${i * 160}"></i><em>${esc(r[2])}</em>${i === 0 ? '<em class="f-tag lime">Lowest</em>' : ''}</div></div>`).join('')}</div>`;
    },
    search: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis"><div class="f-q fx">${FILM_ICONS.search}<span data-type="${esc(s.q || '')}"></span></div>
      ${(s.rows || []).map((r, i) => `<div class="f-card fx" style="--d:${1300 + i * 180}"><b>${esc(r[0])}</b><em class="f-tag ok">${esc(r[1])}</em><span class="f-m">${esc(r[2])}</span></div>`).join('')}</div>`,
    list: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis f-list">${(s.items || []).slice(0, 5).map((r, i) => `<div class="f-card fx" ${fxd(i, 240)}><span class="f-i">${r[0] || ''}</span><span><b>${esc(r[1])}</b>${r[2] ? `<small>${esc(r[2])}</small>` : ''}</span></div>`).join('')}</div>`,
    stat: s => `<div class="f-txt"><span class="f-k fx">${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}</div>
      <div class="f-vis"><div class="f-stat fx" ${fxd(1)}><strong>${esc(s.big)}</strong><span>${esc(s.label || '')}</span>
      ${s.bars ? `<div class="f-sp">${s.bars.map((h, i) => `<i style="--h:${h}%;--d:${i * 60}"></i>`).join('')}</div>` : ''}</div></div>`,
    title: s => `<div class="f-id"><span class="fx">${s.av || ''}</span><span class="f-k fx" ${fxd(1)}>${esc(s.k || '')}</span><h3 class="f-h fx" ${fxd(2)}>${s.h}</h3>
      <div class="f-chips fx" ${fxd(3)}>${(s.chips || []).map(c => `<span${c[0] === '!' ? ' class="warn"' : ''}>${esc(c.replace(/^!/, ''))}</span>`).join('')}</div></div>`,
    end: s => `<div class="f-end"><div class="f-logo fx">KCompounds<i></i></div><h3 class="f-h fx" ${fxd(1)}>${s.h}</h3>${s.s ? `<p class="f-s fx" ${fxd(2)}>${esc(s.s)}</p>` : ''}
      ${s.cta ? `<a class="f-cta fx" ${fxd(3)} href="${esc(s.href ? (s.href[0] === '/' ? B + s.href : s.href) : B + '/')}">${esc(s.cta)} ${FILM_ICONS.arrow}</a>` : ''}${s.note ? `<p class="f-note fx" ${fxd(4)}>${esc(s.note)}</p>` : ''}</div>`
  };
  const mountFilm = el => {
    let F; try { F = JSON.parse(el.dataset.film); } catch { return; }
    const list = F.scenes.filter(s => scenes[s.t]);
    const durs = list.map(s => s.ms || (s.t === 'end' ? 5200 : 4300)), total = durs.reduce((a, b) => a + b, 0);
    const stage = $('.f-stage', el);
    stage.insertAdjacentHTML('beforeend', list.map((s, i) => `<div class="f-sc${s.t === 'title' || s.t === 'end' ? ' solo' : ''}" data-i="${i}" aria-hidden="true">${scenes[s.t](s)}</div>`).join(''));
    el.insertAdjacentHTML('beforeend', `<div class="f-bar-c"><button type="button" class="f-btn" data-f-toggle aria-label="Pause">${FILM_ICONS.pause}</button>
      <div class="f-segs">${list.map((_, i) => `<span class="f-seg" data-f-seek="${i}" title="Scene ${i + 1}"><i></i></span>`).join('')}</div>
      <span class="f-time" data-f-time></span><button type="button" class="f-btn" data-f-replay aria-label="Replay">${FILM_ICONS.replay}</button></div>`);
    const scs = $$('.f-sc', stage), segs = $$('.f-seg', el), tgl = $('[data-f-toggle]', el), time = $('[data-f-time]', el);
    const fmt = ms => `0:${String(Math.floor(ms / 1000)).padStart(2, '0')}`;
    let idx = -1, t0 = 0, elapsed = 0, playing = false, raf = 0, typeT = 0, done = false, userPaused = false, inView = false;
    const typeIn = sc => {
      clearInterval(typeT);
      if (el.__rendering) return;
      const sp = $('[data-type]', sc); if (!sp) return;
      const q = sp.dataset.type; let k = 0; sp.textContent = '';
      setTimeout(() => { typeT = setInterval(() => { sp.textContent = q.slice(0, ++k); if (k >= q.length) clearInterval(typeT); }, 85); }, 500);
    };
    const show = i => {
      idx = i;
      scs.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-hidden', String(j !== i)); });
      segs.forEach((g, j) => { g.classList.toggle('done', j < i); $('i', g).style.width = j < i ? '100%' : '0'; });
      if (scs[i]) typeIn(scs[i]);
    };
    const start = () => durs.slice(0, idx).reduce((a, b) => a + b, 0);
    const tick = now => {
      if (!playing) return;
      const t = elapsed + (now - t0), sStart = start(), local = t - sStart;
      if (local >= durs[idx]) {
        if (idx + 1 < scs.length) { elapsed = sStart + durs[idx]; t0 = now; show(idx + 1); }
        else { playing = false; done = true; el.classList.remove('playing'); tgl.innerHTML = FILM_ICONS.play; tgl.setAttribute('aria-label', 'Play again'); $('i', segs[idx]).style.width = '100%'; time.textContent = `${fmt(total)} / ${fmt(total)}`; return; }
      }
      const sg = segs[idx]; if (sg) $('i', sg).style.width = `${Math.min(100, (t - start()) / durs[idx] * 100)}%`;
      time.textContent = `${fmt(Math.min(t, total))} / ${fmt(total)}`;
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (done) { done = false; elapsed = 0; show(0); }
      if (idx < 0) show(0);
      playing = true; t0 = performance.now(); el.classList.add('started', 'playing');
      tgl.innerHTML = FILM_ICONS.pause; tgl.setAttribute('aria-label', 'Pause');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    };
    const pause = () => {
      if (!playing) return;
      elapsed += performance.now() - t0; playing = false; el.classList.remove('playing');
      tgl.innerHTML = FILM_ICONS.play; tgl.setAttribute('aria-label', 'Play');
    };
    el.addEventListener('click', e => {
      if (e.target.closest('.f-cta')) return;
      const sk = e.target.closest('[data-f-seek]');
      if (sk) { const i = +sk.dataset.fSeek; elapsed = durs.slice(0, i).reduce((a, b) => a + b, 0); done = false; show(i); t0 = performance.now(); if (!playing) play(); return; }
      if (e.target.closest('[data-f-replay]')) { done = false; elapsed = 0; show(0); play(); return; }
      if (e.target.closest('[data-f-toggle]') || e.target.closest('.f-stage')) { if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); } }
    });
    // plays (silently) while it's mostly on screen; pauses when it scrolls away or the tab hides, and picks up again
    // on its own unless the viewer paused it. With reduced motion it waits for a tap.
    const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resume = () => { if (auto && inView && !userPaused && !done && !playing && !document.hidden) play(); };
    new IntersectionObserver(es => es.forEach(e => {
      inView = e.isIntersecting && e.intersectionRatio >= 0.55;
      if (inView) resume(); else if (!e.isIntersecting || e.intersectionRatio < 0.2) pause();
    }), { threshold: [0, 0.2, 0.55] }).observe(el);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else resume(); });
    document.addEventListener('kc-theater-open', () => pause());
    document.addEventListener('kc-theater-close', () => resume());
    time.textContent = `0:00 / ${fmt(total)}`;
    // frame-exact rendering hook, used to export the film as a video: el.__film.prepare(durations), then seek(ms) per frame
    el.__film = {
      prepare(ds) { if (ds && ds.length === durs.length) durs.splice(0, durs.length, ...ds); userPaused = true; pause(); el.__rendering = true; el.classList.add('started', 'rendering'); show(0); return durs.reduce((a, b) => a + b, 0); },
      seek(ms) {
        let acc = 0, i = 0;
        while (i < durs.length - 1 && ms >= acc + durs[i]) { acc += durs[i]; i++; }
        if (i !== idx) show(i);
        void stage.offsetWidth;
        const L = ms - acc;
        stage.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = L; });
        const sp = scs[i] && $('[data-type]', scs[i]);
        if (sp) { const q = sp.dataset.type; sp.textContent = q.slice(0, Math.max(0, Math.min(q.length, Math.floor((L - 500) / 85)))); }
        return i;
      }
    };
  };
  $$('[data-film]').forEach(mountFilm);

  /* ---------- the explainer video in a full-screen player (any [data-watch] button); phones get the 4:5 cut ---------- */
  let th = null, thLast = null;
  const thClose = () => {
    if (!th) return;
    const b = th; th = null; $('video', b).pause(); b.classList.remove('open'); document.body.classList.remove('th-on');
    setTimeout(() => b.remove(), 260); if (thLast) thLast.focus();
    document.dispatchEvent(new Event('kc-theater-close'));
  };
  document.addEventListener('click', e => {
    const w = e.target.closest('[data-watch]');
    if (w) {
      e.preventDefault(); e.stopPropagation();
      const tall = !!w.dataset.watchTall && matchMedia('(max-width: 640px), (max-aspect-ratio: 4/5)').matches;
      const src = B + (tall ? w.dataset.watchTall : w.dataset.watch), poster = B + ((tall ? w.dataset.posterTall : w.dataset.poster) || '');
      thLast = w;                                  // the button that opened it (Safari doesn't focus buttons on click)
      th = document.createElement('div'); th.className = 'theater'; th.setAttribute('role', 'dialog'); th.setAttribute('aria-modal', 'true'); th.setAttribute('aria-label', w.dataset.title || 'Video');
      th.innerHTML = `<div class="th-in${tall ? ' tall' : ''}"><video controls playsinline preload="auto" poster="${esc(poster)}"><source src="${esc(src)}" type="video/mp4"></video>
        <button type="button" class="th-x" aria-label="Close video">×</button></div>`;
      document.body.appendChild(th); document.body.classList.add('th-on');
      document.dispatchEvent(new Event('kc-theater-open'));
      requestAnimationFrame(() => th && th.classList.add('open'));
      const v = $('video', th); v.play().catch(() => { });
      $('.th-x', th).focus();
      return;
    }
    if (th && (e.target === th || e.target.closest('.th-x'))) thClose();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && th) thClose(); if (th) trapTab(e, th); });

  /* ---------- Most compared: one compound at a time ---------- */
  $$('.mc').forEach(mc => {
    const tabs = $$('[role="tab"]', mc);
    const pick = (t, focus) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
    });
  });

  /* ---------- Shopping agent page ---------- */
  const SF = $('#shop-form');
  if (SF) loadAgent().then(D => {
    const qIn = $('#shop-q'), box = $('#shop-items'), out = $('#shop-out');
    let textDirty = false, textMin = 0;
    const rowHTML = it => {
      const c = it.ci != null ? D.c[it.ci] : null;
      const sizes = c ? [...new Set((D.byC[it.ci] || []).filter(l => l[6]).map(l => l[2]))].sort((a, b) => a - b) : [];
      return `<div class="sitem"><input class="inp" list="cmp-names" value="${esc(c ? c[1] : (it.name || ''))}" placeholder="Compound" aria-label="Compound" data-si-c>
        <select class="sel" data-si-z aria-label="Size"><option value="">Any size</option>${sizes.map(z => `<option value="${z}"${z === it.mg ? ' selected' : ''}>${z} ${esc(c[2] || 'mg')}</option>`).join('')}</select>
        <input class="inp" type="number" min="1" max="99" value="${it.qty || 1}" aria-label="Quantity" data-si-q inputmode="numeric">
        <select class="sel" data-si-u aria-label="Counted in"><option value="packs">packs</option><option value="vials"${it.unit === 'vials' ? ' selected' : ''}>vials</option></select>
        <button type="button" class="icon-btn sm" data-si-x aria-label="Remove item">×</button></div>`;
    };
    const setRows = items => { box.innerHTML = (items.length ? items : [{ qty: 1 }]).map(rowHTML).join(''); };
    const readRows = () => $$('.sitem', box).map(r => {
      const name = $('[data-si-c]', r).value.trim(), exact = D.c.findIndex(c => c[1].toLowerCase() === name.toLowerCase()), m = scan(toks(name), D.cIdx)[0];
      return { ci: exact >= 0 ? exact : (m ? m.id : null), name, mg: $('[data-si-z]', r).value ? +$('[data-si-z]', r).value : null, qty: Math.max(1, Math.min(99, +$('[data-si-q]', r).value || 1)), unit: $('[data-si-u]', r).value };
    });
    const getRules = () => ({ obj: ($('input[name="obj"]:checked', SF) || {}).value || 'cheapest', minScore: $('#r-score').checked ? Math.max(85, textMin) : 0, us: $('#r-us').checked });
    const setRules = r => { $$('input[name="obj"]', SF).forEach(x => { x.checked = x.value === r.obj; }); $('#r-score').checked = r.minScore > 0; textMin = r.minScore; $('#r-us').checked = !!r.us; };
    qIn.addEventListener('input', () => { textDirty = true; });
    box.addEventListener('change', e => { textDirty = false; if (e.target.matches('[data-si-c]')) setRows(readRows()); });
    box.addEventListener('click', e => { const x = e.target.closest('[data-si-x]'); if (x) { x.closest('.sitem').remove(); textDirty = false; if (!$('.sitem', box)) setRows([]); } });
    $('#shop-add').addEventListener('click', () => { box.insertAdjacentHTML('beforeend', rowHTML({ qty: 1 })); textDirty = false; const ins = $$('[data-si-c]', box); ins[ins.length - 1].focus(); });
    const run = () => {
      let items;
      if (textDirty || !readRows().some(r => r.ci != null)) { const p = parseList(qIn.value, D); items = p.items; setRows(items); setRules(p.rules); textDirty = false; }
      else items = readRows().filter(i => i.ci != null);
      const unknown = readRows().filter(i => i.ci == null && i.name);
      if (!items.length) { out.innerHTML = `<div class="card plan-err"><b>No compound recognised.</b><p class="small muted" style="margin-top:6px">Try “2 × Retatrutide 20 mg and 1 × BPC-157 10 mg”, or pick a compound under Items.</p></div>`; return; }
      const t0 = performance.now(), res = planCart({ items, rules: getRules() }, D), ms = Math.max(1, Math.round(performance.now() - t0));
      out.innerHTML = renderRes(res, D, false) + (unknown.length ? `<p class="small muted" style="margin-top:10px">Not recognised: ${esc(unknown.map(u => u.name).join(', '))}.</p>` : '')
        + `<p class="xs muted" style="margin-top:10px">Worked out in ${ms} ms from the ${esc(D.atd)} record. Checkout in this preview is a demo: no payment is taken.</p>`;
      if (matchMedia('(max-width: 960px)').matches) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    SF.addEventListener('submit', e => { e.preventDefault(); run(); });
    SF.addEventListener('change', e => { if (e.target.matches('input[name="obj"], #r-score, #r-us') && $('.plan', out)) run(); });
    $$('[data-shop-ex]').forEach(b => b.addEventListener('click', () => { qIn.value = b.dataset.shopEx; textDirty = true; run(); }));
    const P = new URLSearchParams(location.search);
    if (P.get('q')) { qIn.value = P.get('q'); textDirty = true; run(); }
    else if (P.get('cart') && cart.length) { qIn.value = cart.map(it => `${it.q} × ${it.n} ${it.mg || (String(it.z).match(/[\d.]+/) || [''])[0]} mg`).join(' and ') + ', cheapest delivered'; textDirty = true; run(); }
    else setRows([]);
  });

  /* ---------- Agents page demos ---------- */
  const AGS = $('[data-agent-shop]');
  if (AGS) loadAgent().then(D => {
    // 1. shopping
    const runShop = () => { const v = $('#ag-shop').value, p = parseList(v, D), o = $('[data-out-shop]'); o.innerHTML = p.items.length ? renderRes(planCart(p, D), D, true) + `<p class="small" style="margin-top:10px"><a href="${B}/shop/?q=${encodeURIComponent(v)}"><u>Open this in the Shopping agent →</u></a></p>` : '<p class="small">No compound recognised in that list.</p>'; };
    AGS.addEventListener('submit', e => { e.preventDefault(); runShop(); }); runShop();

    // 2. COA agent
    const coaF = $('[data-agent-coa]'), coaO = $('[data-out-coa]');
    const runCoa = () => loadCoas().then(C2 => {
      const typed = $('#ag-coa-k').value.trim(), key = typed || $('#ag-coa').value, k = norm(key), n5 = (key.match(/^(?:coa[_\s-]*)?(\d{5})$/i) || [])[1];
      const r = C2.r.find(x => norm(x[0]) === k || x[1] === 'coa_' + n5 || norm(x[1]) === k);
      if (!r) { coaO.innerHTML = `<ol class="steps live"><li class="bad"><b>Read the certificate.</b> Report “${esc(key)}”.</li><li class="bad"><b>Matched to the record:</b> not on file. In production the agent files it as new, checks the lab’s page, then links it to the supplier’s product.</li></ol>`; return; }
      const [rk, id, si, ci, lab, date, purity, label, meas, result, url, product, check, weight, endo, heavy, steril, vials] = r;
      const u = C2.cu[ci] || 'mg', num = id.replace('coa_', ''), sc = (C2.sc || [])[si] || [], sup = C2.s[si], same = C2.r.filter(x => x[2] === si && x[3] === ci).length;
      const st = [];
      st.push(['ok', 'Read the certificate', `Report ${esc(rk || num)} from ${esc(lab)}: “${esc(product || C2.c[ci])}”${label != null ? `, ${label} ${esc(u)} on the label` : ''}${date ? `, tested ${dayFmt(date)}` : ''}. <span class="muted">In production this is read from the uploaded PDF; here it’s the filed copy.</span>`]);
      st.push(['ok', 'Matched it to the record', `${esc(sup)} › ${esc(C2.c[ci])}, record <a href="${B}/coa/?id=${num}"><u>COA ${num}</u></a>, one of ${plural(same, 'report')} for this product.`]);
      st.push(check === 'confirmed' ? ['ok', 'Checked the laboratory’s page', `${esc(lab)}’s own page confirms the report${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener nofollow"><u>open it</u></a>` : ''}.`]
        : check === 'not_found' ? ['bad', 'Checked the laboratory’s page', `Not found on ${esc(lab)}’s page. Flagged for a person to review.`]
        : check === 'unsupported' ? ['warn', 'Checked the laboratory’s page', `${esc(lab)} has no public verification page, so the check can’t be automated. Flagged for a person.`]
        : ['warn', 'Checked the laboratory’s page', `Not checked yet: queued for ${esc(lab)}’s page.`]);
      if (meas != null && label) {
        const fill = meas / label * 100, lo = sc[2] || 90;
        st.push(fill < lo ? ['bad', 'Compared amounts', `Measured ${meas} ${esc(u)} against ${label} ${esc(u)} on the label (${fill.toFixed(1)}%), under ${sc[2] ? esc(sup) + '’s stated ' : 'a '}${lo}% minimum fill.`]
          : ['ok', 'Compared amounts', `Measured ${meas} ${esc(u)} against ${label} ${esc(u)} on the label (${fill.toFixed(1)}%)${sc[2] ? `, inside ${esc(sup)}’s stated ${sc[2]}–${sc[3] || 110}% range` : ''}.`]);
      } else st.push(['na', 'Compared amounts', 'The report gives no measured amount to compare.']);
      if (purity != null) st.push(sc[1] && purity < sc[1] ? ['bad', 'Checked purity', `${purity}% is under ${esc(sup)}’s stated minimum of ${sc[1]}%.`] : ['ok', 'Checked purity', `${purity}%${sc[1] ? `, meeting ${esc(sup)}’s stated ${sc[1]}% minimum` : ''}.`]);
      else st.push(['na', 'Checked purity', 'Purity isn’t reported on this certificate.']);
      const extra = [endo ? 'endotoxin' : '', heavy ? 'heavy metals' : '', steril ? 'sterility' : ''].filter(Boolean);
      if (extra.length) st.push(['ok', 'Noted extra tests', `Also tested: ${extra.join(', ')}.`]);
      st.push([result === 'fail' ? 'bad' : result === 'pass' ? 'ok' : 'warn', 'Filed it', `Filed as <b>${result === 'pass' ? 'Pass' : result === 'fail' ? 'Fail' : 'Inconclusive'}</b>, ${esc(WEIGHT[weight] || 'weight pending')}${vials > 1 ? `, ${vials} vials tested` : ''}. Kept on the record permanently.`]);
      const flags = st.filter(s => s[0] === 'bad' || s[0] === 'warn').length;
      coaO.innerHTML = `<ol class="steps live">${st.map((s, i) => `<li class="${s[0]}" style="animation-delay:${i * 120}ms"><b>${s[1]}.</b> ${s[2]}</li>`).join('')}</ol>
        <div class="verdict ${flags ? 'warn' : 'ok'}">${flags ? `Filed with ${plural(flags, 'flag')} for a person to review.` : 'Filed. Nothing needs a person.'}</div>`;
    });
    coaF.addEventListener('submit', e => { e.preventDefault(); runCoa(); }); $('#ag-coa').addEventListener('change', () => { $('#ag-coa-k').value = ''; runCoa(); }); runCoa();

    // 3. price and restock watch
    const SAMPLE = [['c:retatrutide', 'Retatrutide'], ['c:tirzepatide', 'Tirzepatide'], ['c:bpc-157', 'BPC-157'], ['s:uther-peptide', 'Uther Peptide'], ['s:lilipeptide', 'Lilipeptide']];
    let wl = null;
    const runWatch = () => {
      const chips = new Map(SAMPLE); follows.forEach(f => chips.set(f.k, f.n));
      if (!wl) wl = new Set(follows.length ? follows.map(f => f.k) : SAMPLE.slice(0, 4).map(x => x[0]));
      $('[data-watch-follows]').innerHTML = [...chips].map(([k, n]) => `<button type="button" class="chip" data-wk="${esc(k)}" aria-pressed="${wl.has(k)}">${k[0] === 'c' ? '' : '🏷 '}${esc(n)}</button>`).join('');
      const al = [], oosAll = D.l.filter(l => !l[6]).length;
      wl.forEach(k => {
        const [t, slug] = k.split(':');
        if (t === 'c' && D.cBy[slug] != null) {
          const ci = D.cBy[slug], c = D.c[ci], ls = D.byC[ci] || [];
          ls.filter(l => l[6] && l[5]).sort((a, b) => (b[5] - b[4]) / b[5] - (a[5] - a[4]) / a[5]).slice(0, 2).forEach(l => al.push(['drop', 'Price drop', `${esc(c[1])} ${sizeOf(D, l)} at ${esc(D.s[l[1]].n)}: ${money(l[5])} → <b>${money(l[4])}</b>${l[11] ? ` until ${esc(l[11])}` : ''}`, cmpH(D, ci) + '#prices']));
          ls.filter(l => l[6] && l[8] && !l[5]).slice(0, 1).forEach(l => al.push(['bulk', 'Bulk deal', `${esc(c[1])} ${sizeOf(D, l)} at ${esc(D.s[l[1]].n)}: ${l[8]} for ${money(l[9])} (${pmg(l[9] / l[8] / (l[2] * l[3]))}/${unitOf(D, ci)})`, '/deals/']));
          const oos = ls.filter(l => !l[6]);
          if (oos.length) al.push(['restock', 'Restock watch', `${plural(oos.length, 'sold-out listing')} of ${esc(c[1])} (${esc(listJoin([...new Set(oos.map(l => D.s[l[1]].n))]))}). You’ll hear the moment one is back.`, cmpH(D, ci) + '#prices']);
        }
        if (t === 's' && D.sBy[slug] != null) {
          const si = D.sBy[slug], s = D.s[si], nd = D.l.filter(l => l[1] === si && l[6] && (l[5] || l[8])).length;
          if (s.lt) al.push(['report', 'New lab report', `${esc(s.n)} filed ${esc(D.c[s.lt[1]][1])} on ${esc(s.lt[0])}.`, supH(D, si) + '#reports']);
          if (s.flag) al.push(['flag', 'Flag', `${esc(s.n)}: a recent report failed. ${esc(s.flag)}`, supH(D, si) + '#history']);
          if (nd) al.push(['bulk', 'Deals', `${plural(nd, 'deal')} live at ${esc(s.n)}.`, '/deals/']);
        }
      });
      $('[data-out-watch]').innerHTML = `<div class="small muted" style="margin-bottom:10px">Watching the whole record: <b>${D.nb}</b> bulk deals · <b>${D.np}</b> price drops · <b>${oosAll}</b> sold-out listings waiting for a restock.</div>
        ${al.length ? `<ul class="alerts">${al.slice(0, 10).map(a => `<li class="al-${a[0]}"><span class="al-k">${a[1]}</span><span>${a[2]}</span><a class="xs" href="${B}${a[3]}">View</a></li>`).join('')}</ul>${al.length > 10 ? `<p class="xs muted">+ ${al.length - 10} more alerts</p>` : ''}` : '<p class="small muted">Nothing to report for this list right now.</p>'}
        <p class="xs muted" style="margin-top:10px">These are the alerts your follow list would get today. In production they arrive by email or push as soon as the record changes.</p>`;
    };
    document.addEventListener('click', e => { const c = e.target.closest('[data-wk]'); if (!c) return; if (wl.has(c.dataset.wk)) wl.delete(c.dataset.wk); else wl.add(c.dataset.wk); runWatch(); });
    document.addEventListener('kc-follow', () => { wl = null; runWatch(); });
    runWatch();

    // 4. supplier onboarding
    const med = {};
    D.c.forEach((c, ci) => { const v = (D.byC[ci] || []).filter(l => l[6]).map(pmgOf).sort((a, b) => a - b); if (v.length >= 3) med[ci] = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; });
    const judge = (ci, pm) => { const m = med[ci]; if (m == null) return ['na', 'No market price yet: first listing, needs a person']; const r = pm / m; return r < 0.35 ? ['bad', `${((1 - r) * 100).toFixed(0)}% under the market median: check for a typo or pack size`] : r > 3 ? ['warn', `${r.toFixed(1)}× the market median: check the price`] : ['ok', 'Ready to list']; };
    const onbF = $('[data-agent-onb]'), onbO = $('[data-out-onb]');
    const runOnb = () => {
      const rows = $('#ag-onb').value.split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 30).map(line => {
        const tk = toks(line), m = scan(tk, D.cIdx)[0];
        let mg = null, vials = 1;
        for (let i = 0; i < tk.length; i++) { if (mg == null && isN(tk[i]) && UNITS.has(tk[i + 1])) mg = +tk[i]; if (tk[i] === 'x' && isN(tk[i + 1] || '')) vials = +tk[i + 1]; if (isN(tk[i]) && /^vials?$/.test(tk[i + 1] || '')) vials = +tk[i]; }
        const pm$ = line.match(/\$\s*([\d,]+(?:\.\d+)?)/), price = pm$ ? +pm$[1].replace(/,/g, '') : null;
        if (!m) return [line, null, '', '', '', '', ['bad', 'Compound not recognised: needs a person']];
        if (!mg || price == null) return [line, D.c[m.id][1], mg ? mg + ' ' + unitOf(D, m.id) : '—', vials, price != null ? money(price) : '—', '', ['warn', 'Size or price missing: needs a person']];
        const pm = price / (mg * vials), j = judge(m.id, pm);
        return [line, D.c[m.id][1], `${mg} ${unitOf(D, m.id)}`, vials > 1 ? `${vials}-vial kit` : 'single vial', money(price), `${pmg(pm)} <span class="xs muted">vs ${med[m.id] != null ? pmg(med[m.id]) : '—'}</span>`, j];
      });
      const ok = rows.filter(r => r[6][0] === 'ok').length;
      onbO.innerHTML = `<p class="small"><b>${plural(ok, 'draft listing')}</b> ready, <b>${rows.length - ok}</b> for a person to check.</p>`
        + tbl(['Compound', 'Size', 'Pack', 'Price', 'Per unit vs market', 'Status'], rows.map(r => [r[1] ? esc(r[1]) : `<span class="muted">${esc(r[0].slice(0, 28))}</span>`, r[2], r[3], r[4], r[5], `<span class="st-${r[6][0]}">${esc(r[6][1])}</span>`]));
    };
    onbF.addEventListener('submit', e => { e.preventDefault(); runOnb(); });
    $('[data-onb-all]').addEventListener('click', () => {
      const fl = D.l.filter(l => l[6] && med[l[0]] != null).map(l => ({ l, r: pmgOf(l) / med[l[0]] })).filter(x => x.r < 0.35 || x.r > 3).sort((a, b) => a.r - b.r);
      const n = D.l.filter(l => l[6]).length;
      onbO.innerHTML = `<p class="small">Checked <b>${n.toLocaleString('en-US')}</b> in-stock listings against each compound’s market median: <b>${plural(fl.length, 'listing')}</b> flagged for a person. A flag isn’t an error: blends, pens and creams can price differently.</p>`
        + (fl.length ? tbl(['Compound', 'Supplier', 'Listing', 'Per unit', 'Market median', 'Flag'], fl.slice(0, 14).map(x => [`<a href="${B}${cmpH(D, x.l[0])}">${esc(D.c[x.l[0]][1])}</a>`, esc(D.s[x.l[1]].n), `${sizeOf(D, x.l)} · ${packOf(x.l)} · ${money(x.l[4])}`, pmg(pmgOf(x.l)), pmg(med[x.l[0]]), x.r < 1 ? `<span class="st-bad">${((1 - x.r) * 100).toFixed(0)}% under</span>` : `<span class="st-warn">${x.r.toFixed(1)}× over</span>`])) + (fl.length > 14 ? `<p class="xs muted">Showing 14 of ${fl.length}.</p>` : '') : '');
    });
    runOnb();

    // 5. support agent
    const supF = $('[data-agent-sup]'), supO = $('[data-out-sup]'), ssel = $('#ag-sup');
    const want = new URLSearchParams(location.search).get('s'); if (want && D.sBy[want] != null) ssel.value = want;
    const runSup = () => {
      const si = D.sBy[ssel.value], typed = $('#ag-supt').value.trim(), qsel = $('#ag-supq'), topic = (typed && topicOf(typed.toLowerCase())) || qsel.value;
      const qtext = typed || qsel.options[qsel.selectedIndex].text, s = D.s[si];
      supO.innerHTML = `<div class="msg user"><div>${esc(qtext)}</div></div><div class="msg bot"><div class="who"><span class="as-av">K</span>Support agent · ${esc(s.n)}</div><div class="ans">${policy(D, si, topic).map(p => `<p>${p}</p>`).join('')}</div>
        <div class="xs muted meta">Answered from ${esc(s.n)}’s filed policies · <a href="${B}${supH(D, si)}#overview"><u>see them</u></a>${typed && !topicOf(typed.toLowerCase()) ? ' · topic not recognised, answered the picked question' : ''}</div></div>`;
    };
    supF.addEventListener('submit', e => { e.preventDefault(); runSup(); });
    [ssel, $('#ag-supq')].forEach(el => el.addEventListener('change', () => { $('#ag-supt').value = ''; runSup(); }));
    runSup();
  });

  /* ---------- Deals hub filters ---------- */
  const DLS = $('[data-deal-list]');
  if (DLS) {
    const rows = $$('.drow', DLS), st = { q: '', k: '', s: '', sort: 'save' }, cnt = $('[data-dcount]');
    const apply = () => {
      const q = st.q.trim().toLowerCase();
      const vis = rows.filter(r => (!q || r.dataset.q.includes(q)) && (!st.k || r.dataset.kind.split(' ').includes(st.k)) && (!st.s || r.dataset.s === st.s));
      const key = { save: r => -r.dataset.save, pmg: r => +r.dataset.pmg, end: r => r.dataset.end, name: r => r.dataset.name }[st.sort];
      vis.sort((a, b) => (b.dataset.in - a.dataset.in) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
      rows.forEach(r => { r.hidden = true; });
      vis.forEach(r => { DLS.appendChild(r); r.hidden = false; });
      cnt.textContent = `${vis.length} of ${rows.length} deals`;
      emptyNote(DLS, !vis.length, q ? `No deal matches “${esc(st.q.trim())}” with these filters.` : 'No deal matches these filters right now.', () => {
        Object.assign(st, { q: '', k: '', s: '' }); $('[data-dq]').value = ''; $('[data-ds]').value = '';
        $$('[data-dk]').forEach(x => x.setAttribute('aria-pressed', String(!x.dataset.dk))); apply();
      });
    };
    $('[data-dq]').addEventListener('input', e => { st.q = e.target.value; apply(); });
    $$('[data-dk]').forEach(b => b.addEventListener('click', () => { st.k = b.dataset.dk; $$('[data-dk]').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); }));
    $('[data-ds]').addEventListener('change', e => { st.s = e.target.value; apply(); });
    $('[data-dsort]').addEventListener('change', e => { st.sort = e.target.value; apply(); });
    const k0 = new URLSearchParams(location.search).get('k');
    if (k0) { const kb = $(`[data-dk="${k0}"]`); if (kb) kb.click(); }
  }

  /* ---------- Compare suppliers ---------- */
  const CSO = $('#cs-out');
  if (CSO) loadAgent().then(D => {
    const sels = $$('[data-cs]'), want = (new URLSearchParams(location.search).get('s') || '').split(',').filter(x => D.sBy[x] != null);
    const order = [...sels[0].options].map(o => o.value);
    sels[0].value = want[0] || order[0];
    sels[1].value = want[1] || order.find(v => v !== sels[0].value);
    sels[2].value = want[2] || '';
    const render = () => {
      const slugs = [...new Set(sels.map(s => s.value).filter(Boolean))], sis = slugs.map(x => D.sBy[x]), S = sis.map(i => D.s[i]);
      history.replaceState(null, '', '?s=' + slugs.join(','));
      if (sis.length < 2) { CSO.innerHTML = '<div class="card empty">Pick at least two different suppliers.</div>'; return; }
      const rows = cmpRows(D, sis), sh = sharedPrices(D, sis), wins = sis.map(() => 0);
      sh.forEach(([, per]) => { const m = Math.min(...per.filter(v => v != null)); per.forEach((v, k) => { if (v === m) wins[k]++; }); });
      const head = `<tr><th class="cs-l"></th>${S.map((s, k) => `<th><a href="${B}${supH(D, sis[k])}"><b>${esc(s.n)}</b></a><div class="xs muted">${s.vf ? 'Verified · ' : ''}${s.fc.map(flagOf).join(' ')}</div><button type="button" class="btn btn-ghost btn-xs follow" data-follow="s:${esc(s.slug)}" data-fname="${esc(s.n)}" aria-pressed="${follows.some(f => f.k === 's:' + s.slug)}"><span class="f-off">+ Follow</span><span class="f-on">✓ Following</span></button></th>`).join('')}</tr>`;
      CSO.innerHTML = `<div class="tbl-wrap tbl-scroll"><table class="tbl cs-tbl"><thead>${head}</thead><tbody>${rows.map(([label, cells]) => `<tr><td class="cs-l">${label}</td>${cells.map(([v, b]) => `<td${b ? ' class="best"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="xs muted" style="margin-top:8px">Green marks the stronger figure where one is clearly better. Policies are as each supplier filed them.</p>
        <h2 style="margin:34px 0 8px">Prices on shared compounds</h2>
        <p class="muted" style="margin-bottom:14px">${sh.length ? `${plural(sh.length, 'compound')} in stock at two or more of them. Lowest price per unit wins: ${S.map((s, k) => `<b>${esc(s.n)}</b> ${wins[k]}`).join(' · ')}.` : 'They don’t have a compound in stock in common.'}</p>
        ${sh.length ? `<div class="tbl-wrap tbl-scroll"><table class="tbl cs-tbl"><thead><tr><th class="cs-l">Compound</th>${S.map(s => `<th>${esc(s.n)}</th>`).join('')}</tr></thead><tbody>${sh.map(([ci, per]) => { const m = Math.min(...per.filter(v => v != null)); return `<tr><td class="cs-l"><a href="${B}${cmpH(D, ci)}">${esc(D.c[ci][1])}</a></td>${per.map(v => `<td${v === m ? ' class="best"' : ''}>${v == null ? '<span class="muted">—</span>' : pmg(v) + '<span class="xs muted">/' + esc(unitOf(D, ci)) + '</span>'}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>` : ''}
        <p class="small" style="margin-top:14px">Buying several of these? <a href="${B}/shop/"><u>The Shopping agent</u></a> picks the cheapest delivered split across suppliers.</p>`;
      paintFollow();
    };
    sels.forEach(s => s.addEventListener('change', render));
    render();
  });

  /* ---------- COA report page ---------- */
  const CPG = $('#coa-page');
  if (CPG) Promise.all([loadCoas(), loadAgent()]).then(([C2, D]) => {
    const id = (new URLSearchParams(location.search).get('id') || '').trim(), n5 = (id.match(/^(?:coa[_\s-]*)?(\d{5})$/i) || [])[1], k = norm(id);
    const hit = id && C2.r.find(r => r[1] === 'coa_' + n5 || norm(r[1]) === k || norm(r[0]) === k);
    if (!hit) {
      CPG.innerHTML = `<div class="page-h"><h1>${id ? 'Not on record' : 'Find a report'}</h1><p>${id ? `“${esc(id)}” isn’t among the ${C2.r.length.toLocaleString('en-US')} reports on file.` : 'Open a report from any compound or supplier page, or look one up.'}</p></div>
        <form class="verify-mini" action="${B}/coa/" method="get" data-nav-form-coa><input class="inp" name="id" placeholder="COA number or report code" aria-label="COA number or report code"><button class="btn btn-pep" type="submit">Open</button></form>
        <p class="small" style="margin-top:12px"><a href="${B}/verify-coa/"><u>Verify a COA by link or code</u></a></p>`;
      const f = $('[data-nav-form-coa]', CPG); f.addEventListener('submit', e => { e.preventDefault(); location.href = B + '/coa/?id=' + encodeURIComponent($('input', f).value.trim()); });
      return;
    }
    const [rk, cid, si, ci, lab, date, purity, label, meas, result, url, product, check, weight, endo, heavy, steril, vials] = hit;
    const num = cid.replace('coa_', ''), u = C2.cu[ci] || 'mg', sname = C2.s[si], cname = C2.c[ci], sc = D.s[D.sBy[C2.ss[si]]] || {};
    document.title = `COA ${num} · ${cname} · KCompounds`;
    const crumb = $('.crumbs [aria-current]'); if (crumb) crumb.textContent = 'COA ' + num;
    const chk = { confirmed: ['b-pass', 'Lab-verified', 'Found on the laboratory’s own page.'], unchecked: ['b-warn', 'Check pending', 'The laboratory check hasn’t run yet.'], not_found: ['b-fail', 'Not found at lab', 'The report couldn’t be found on the laboratory’s page.'], unsupported: ['b-neutral', 'No lab page', 'This laboratory has no public verification page.'] }[check] || ['b-neutral', 'Pending', 'Not checked yet.'];
    const fill = meas != null && label ? meas / label * 100 : null;
    const others = C2.r.filter(r => r[2] === si && r[3] === ci && r[1] !== cid).slice(0, 8);
    const kv = rows => `<dl class="kv">${rows.filter(Boolean).map(([k2, v]) => `<div><dt>${k2}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    CPG.innerHTML = `<div class="coa-h"><div><span class="eyebrow">Lab report <span class="new">New page</span></span><h1>COA ${num} ${resB(result)} <span class="badge ${chk[0]}">${chk[1]}</span></h1>
      <p class="muted">${esc(product || cname)} · from <a href="${B}/suppliers/${C2.ss[si]}/"><u>${esc(sname)}</u></a> · ${esc(lab)}</p></div>
      <div class="coa-acts">${url ? `<a class="btn btn-ghost btn-sm" href="${esc(url)}" target="_blank" rel="noopener nofollow">Check it at the lab ↗</a>` : ''}<button type="button" class="icon-btn" data-copy-link aria-label="Copy link" title="Copy link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button></div></div>
      <div class="stats" style="grid-template-columns:repeat(4,1fr)"><div><b>${esc(lab)}</b><span>laboratory</span></div><div><b class="mono">${esc(rk || '—')}</b><span>test number</span></div><div><b>${date ? dayFmt(date) : '—'}</b><span>tested</span></div><div><b>${result === 'pass' ? 'Pass' : result === 'fail' ? 'Fail' : 'Inconclusive'}</b><span>result</span></div></div>
      <div class="coa-grid"><div class="card"><h3>The report</h3>${kv([
        ['On the label', label != null ? `${label} ${esc(u)}` : '—'], ['Measured', meas != null ? `${meas} ${esc(u)}${fill ? ` <span class="muted">(${fill.toFixed(1)}%)</span>` : ''}` : 'not measured'],
        ['Purity', purity != null ? purity + '%' : 'not reported'], ['Endotoxin', endo ? esc(endo) : 'not tested'], ['Heavy metals', heavy ? 'tested' : 'not tested'], ['Sterility', steril ? 'tested' : 'not tested'],
        ['Vials tested', vials || 1], ['In the Testing Score', esc(WEIGHT[weight] || 'pending')]])}</div>
      <div class="card"><h3>On the record</h3>${kv([
        ['Record', `COA ${num}`], ['Supplier', `<a href="${B}/suppliers/${C2.ss[si]}/"><u>${esc(sname)}</u></a> ${scoreB(sc.sc)}`], ['Compound', `<a href="${B}/compounds/${C2.cs[ci]}/"><u>${esc(cname)}</u></a>`],
        ['Lab check', `<span class="badge ${chk[0]}">${chk[1]}</span> ${chk[2]}`], ['At the laboratory', url ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow"><u>${esc(url.replace(/^https?:\/\//, '').split('/')[0])}</u> ↗</a>` : '—'],
        ['Permanent address', `<span class="xs mono">kcompounds.com/coa/?id=${num}</span>`]])}</div></div>
      <h2 style="margin:34px 0 14px">Other reports for this product</h2>
      ${others.length ? tbl(['Tested', 'Laboratory', 'Purity', 'Result', 'Record'], others.map(r => [r[5] ? dayFmt(r[5]) : '—', esc(r[4]), r[6] != null ? r[6] + '%' : '—', resB(r[9]), `<a href="${B}/coa/?id=${r[1].replace('coa_', '')}"><u>COA ${r[1].replace('coa_', '')}</u></a>`])) : `<div class="card muted">This is the only report for ${esc(sname)}’s ${esc(cname)}.</div>`}
      <p class="ruo">Filed with KCompounds and kept permanently, pass or fail. Open it at the laboratory to see the original. For laboratory research use only.</p>`;
  });

})();

/* KCompounds concept rebuild · the explainer video, inline.
   Starts on its own as soon as it is on screen (muted: every browser blocks sound until the viewer taps), loops
   quietly, and plays from the top with the voiceover on a tap. Phones get the 4:5 cut. The file starts loading
   while the video is still a couple of screens away, so it is already running when you reach it. If the browser
   refuses to autoplay (Low Power Mode, data saver) a play button shows instead. It pauses off screen, in a
   background tab, and while the full-screen player is open. Shared by the cover page and the upgrade. */
(function () {
  var ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/></svg>';
  var ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var tallMQ = matchMedia('(max-width: 640px), (max-aspect-ratio: 4/5)');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  var ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var attr = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };

  function mount(box) {
    var v = box.querySelector('video');
    if (!v || box.__ivid) return;
    box.__ivid = true;
    var d = box.dataset;
    // controls: a play button (only shown if autoplay is refused), the sound pill, full screen (the page's [data-watch] player), progress
    box.insertAdjacentHTML('beforeend', '<button type="button" class="iv-play" aria-label="Play with sound">' + ICON_PLAY + '</button>' +
      '<button type="button" class="iv-snd"></button>' +
      (d.fullWide ? '<button type="button" class="iv-full" aria-label="Watch full screen with sound" data-watch="' + attr(d.fullWide) + '" data-watch-tall="' + attr(d.fullTall) +
        '" data-poster="' + attr(d.fullPoster) + '" data-poster-tall="' + attr(d.fullPosterTall) + '" data-title="' + attr(d.title) + '">' + ICON_FULL + '</button>' : '') +
      '<div class="iv-prog" aria-hidden="true"><i></i></div>');
    var snd = box.querySelector('.iv-snd'), big = box.querySelector('.iv-play'), bar = box.querySelector('.iv-prog i');
    var tall = !!box.dataset.tall && tallMQ.matches;
    box.classList.toggle('tall', tall);
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    var poster = tall ? box.dataset.posterTall : box.dataset.posterWide;
    if (poster) v.poster = poster;
    var src = tall ? box.dataset.tall : box.dataset.wide, loaded = false;
    var load = function () { if (loaded) return; loaded = true; v.preload = 'auto'; v.src = src; v.load(); };

    var sound = false, userPaused = false, held = false, inView = false, raf = 0;
    var paint = function () {
      snd.setAttribute('aria-pressed', String(sound));
      snd.setAttribute('aria-label', sound ? 'Turn the sound off' : 'Play from the start with sound');
      snd.innerHTML = '<span class="ic">' + (sound ? ICON_ON : ICON_OFF) + '</span><span>' + (sound ? 'Sound on' : 'Tap for sound') + '</span>';
      box.classList.toggle('sound', sound);
    };
    var tick = function () {
      if (bar && v.duration) bar.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration) + ')';
      raf = v.paused ? 0 : requestAnimationFrame(tick);
    };
    var go = function () {
      if (userPaused || held || !inView || document.hidden) return;
      if (still && !sound) { load(); box.classList.add('blocked'); return; }   // reduced motion: wait for a tap
      load();
      var p = v.play();
      if (p && p.catch) p.catch(function () { if (v.paused) box.classList.add('blocked'); });
    };
    var withSound = function () {
      load(); sound = true; userPaused = false; box.classList.remove('blocked');
      v.muted = false; v.loop = false; v.currentTime = 0;
      var p = v.play(); if (p && p.catch) p.catch(function () { });
      paint();
    };
    var silent = function () { sound = false; v.muted = true; v.loop = true; paint(); };

    v.addEventListener('playing', function () { box.classList.add('live'); box.classList.remove('blocked', 'paused'); if (!raf) raf = requestAnimationFrame(tick); });
    v.addEventListener('pause', function () { box.classList.toggle('paused', userPaused); });
    // after a run with sound, settle back into the quiet loop
    v.addEventListener('ended', function () { silent(); v.currentTime = 0; go(); });
    snd.addEventListener('click', function (e) { e.stopPropagation(); if (sound) silent(); else withSound(); });
    big.addEventListener('click', function (e) {
      e.stopPropagation();
      if (sound && v.currentTime > 0 && !v.ended) { userPaused = false; go(); } else withSound();   // resume a paused run, or start one
    });
    // tapping the picture: first tap brings the sound in; after that it pauses and resumes
    v.addEventListener('click', function () {
      if (!sound) { withSound(); return; }
      if (v.paused) { userPaused = false; go(); } else { userPaused = true; v.pause(); }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) load(); }, { rootMargin: '200% 0px' }).observe(box);
      new IntersectionObserver(function (es) {
        var e = es[0];
        inView = e.isIntersecting && e.intersectionRatio >= 0.35;
        if (inView) go(); else if (!e.isIntersecting || e.intersectionRatio < 0.1) v.pause();
      }, { threshold: [0, 0.1, 0.35] }).observe(box);
    } else { inView = true; go(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else go(); });
    document.addEventListener('kc-theater-open', function () { held = true; v.pause(); if (sound) silent(); });
    document.addEventListener('kc-theater-close', function () { held = false; go(); });
    paint();
  }

  var all = function () { Array.prototype.forEach.call(document.querySelectorAll('[data-ivid]'), mount); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();

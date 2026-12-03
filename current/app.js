/* KCompounds identical rebuild (version 1). Every page is complete HTML without this file;
   this adds the header, filters, tables, cart, tools and motion. Nothing here sends data anywhere. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const B = (document.querySelector('meta[name="kc-base"]') || {}).content || '';
  const root = document.documentElement;
  root.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const money = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money0 = n => Number.isInteger(n) ? '$' + n.toLocaleString('en-US') : money(n);
  const per = n => n == null ? '—' : (n < 0.01 ? '$' + n.toFixed(3) : '$' + n.toFixed(2));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = s => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return `${+d} ${MONTHS[+m - 1]} ${y}`; };
  const plural = (n, one, many) => n === 1 ? one : (many || one + 's');
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const COUNTRIES = [["AF", "Afghanistan"], ["AX", "Åland Islands"], ["AL", "Albania"], ["DZ", "Algeria"], ["AS", "American Samoa"], ["AD", "Andorra"], ["AO", "Angola"], ["AI", "Anguilla"], ["AG", "Antigua and Barbuda"], ["AR", "Argentina"], ["AM", "Armenia"], ["AW", "Aruba"], ["AU", "Australia"], ["AT", "Austria"], ["AZ", "Azerbaijan"], ["BS", "Bahamas"], ["BH", "Bahrain"], ["BD", "Bangladesh"], ["BB", "Barbados"], ["BY", "Belarus"], ["BE", "Belgium"], ["BZ", "Belize"], ["BJ", "Benin"], ["BM", "Bermuda"], ["BT", "Bhutan"], ["BO", "Bolivia"], ["BA", "Bosnia and Herzegovina"], ["BW", "Botswana"], ["BR", "Brazil"], ["IO", "British Indian Ocean Territory"], ["VG", "British Virgin Islands"], ["BN", "Brunei"], ["BG", "Bulgaria"], ["BF", "Burkina Faso"], ["BI", "Burundi"], ["KH", "Cambodia"], ["CM", "Cameroon"], ["CA", "Canada"], ["CV", "Cape Verde"], ["BQ", "Caribbean Netherlands"], ["KY", "Cayman Islands"], ["CF", "Central African Republic"], ["TD", "Chad"], ["CL", "Chile"], ["CN", "China"], ["CX", "Christmas Island"], ["CC", "Cocos (Keeling) Islands"], ["CO", "Colombia"], ["KM", "Comoros"], ["CK", "Cook Islands"], ["CR", "Costa Rica"], ["CI", "Côte d'Ivoire"], ["HR", "Croatia"], ["CU", "Cuba"], ["CW", "Curaçao"], ["CY", "Cyprus"], ["CZ", "Czechia"], ["CD", "Democratic Republic of the Congo"], ["DK", "Denmark"], ["DJ", "Djibouti"], ["DM", "Dominica"], ["DO", "Dominican Republic"], ["EC", "Ecuador"], ["EG", "Egypt"], ["SV", "El Salvador"], ["GQ", "Equatorial Guinea"], ["ER", "Eritrea"], ["EE", "Estonia"], ["SZ", "Eswatini"], ["ET", "Ethiopia"], ["FK", "Falkland Islands"], ["FO", "Faroe Islands"], ["FJ", "Fiji"], ["FI", "Finland"], ["FR", "France"], ["GF", "French Guiana"], ["PF", "French Polynesia"], ["TF", "French Southern Territories"], ["GA", "Gabon"], ["GM", "Gambia"], ["GE", "Georgia"], ["DE", "Germany"], ["GH", "Ghana"], ["GI", "Gibraltar"], ["GR", "Greece"], ["GL", "Greenland"], ["GD", "Grenada"], ["GP", "Guadeloupe"], ["GU", "Guam"], ["GT", "Guatemala"], ["GG", "Guernsey"], ["GN", "Guinea"], ["GW", "Guinea-Bissau"], ["GY", "Guyana"], ["HT", "Haiti"], ["HN", "Honduras"], ["HK", "Hong Kong"], ["HU", "Hungary"], ["IS", "Iceland"], ["IN", "India"], ["ID", "Indonesia"], ["IR", "Iran"], ["IQ", "Iraq"], ["IE", "Ireland"], ["IM", "Isle of Man"], ["IL", "Israel"], ["IT", "Italy"], ["JM", "Jamaica"], ["JP", "Japan"], ["JE", "Jersey"], ["JO", "Jordan"], ["KZ", "Kazakhstan"], ["KE", "Kenya"], ["KI", "Kiribati"], ["KW", "Kuwait"], ["KG", "Kyrgyzstan"], ["LA", "Laos"], ["LV", "Latvia"], ["LB", "Lebanon"], ["LS", "Lesotho"], ["LR", "Liberia"], ["LY", "Libya"], ["LI", "Liechtenstein"], ["LT", "Lithuania"], ["LU", "Luxembourg"], ["MO", "Macao"], ["MG", "Madagascar"], ["MW", "Malawi"], ["MY", "Malaysia"], ["MV", "Maldives"], ["ML", "Mali"], ["MT", "Malta"], ["MH", "Marshall Islands"], ["MQ", "Martinique"], ["MR", "Mauritania"], ["MU", "Mauritius"], ["YT", "Mayotte"], ["MX", "Mexico"], ["FM", "Micronesia"], ["MD", "Moldova"], ["MC", "Monaco"], ["MN", "Mongolia"], ["ME", "Montenegro"], ["MS", "Montserrat"], ["MA", "Morocco"], ["MZ", "Mozambique"], ["MM", "Myanmar"], ["NA", "Namibia"], ["NR", "Nauru"], ["NP", "Nepal"], ["NL", "Netherlands"], ["NC", "New Caledonia"], ["NZ", "New Zealand"], ["NI", "Nicaragua"], ["NE", "Niger"], ["NG", "Nigeria"], ["NU", "Niue"], ["NF", "Norfolk Island"], ["MK", "North Macedonia"], ["MP", "Northern Mariana Islands"], ["NO", "Norway"], ["OM", "Oman"], ["PK", "Pakistan"], ["PW", "Palau"], ["PS", "Palestine"], ["PA", "Panama"], ["PG", "Papua New Guinea"], ["PY", "Paraguay"], ["PE", "Peru"], ["PH", "Philippines"], ["PN", "Pitcairn Islands"], ["PL", "Poland"], ["PT", "Portugal"], ["PR", "Puerto Rico"], ["QA", "Qatar"], ["CG", "Republic of the Congo"], ["RE", "Réunion"], ["RO", "Romania"], ["RU", "Russia"], ["RW", "Rwanda"], ["BL", "Saint Barthélemy"], ["SH", "Saint Helena"], ["KN", "Saint Kitts and Nevis"], ["LC", "Saint Lucia"], ["MF", "Saint Martin"], ["PM", "Saint Pierre and Miquelon"], ["VC", "Saint Vincent and the Grenadines"], ["WS", "Samoa"], ["SM", "San Marino"], ["ST", "São Tomé and Príncipe"], ["SA", "Saudi Arabia"], ["SN", "Senegal"], ["RS", "Serbia"], ["SC", "Seychelles"], ["SL", "Sierra Leone"], ["SG", "Singapore"], ["SX", "Sint Maarten"], ["SK", "Slovakia"], ["SI", "Slovenia"], ["SB", "Solomon Islands"], ["SO", "Somalia"], ["ZA", "South Africa"], ["GS", "South Georgia and the South Sandwich Islands"], ["KR", "South Korea"], ["SS", "South Sudan"], ["ES", "Spain"], ["LK", "Sri Lanka"], ["SD", "Sudan"], ["SR", "Suriname"], ["SJ", "Svalbard and Jan Mayen"], ["SE", "Sweden"], ["CH", "Switzerland"], ["SY", "Syria"], ["TW", "Taiwan"], ["TJ", "Tajikistan"], ["TZ", "Tanzania"], ["TH", "Thailand"], ["TL", "Timor-Leste"], ["TG", "Togo"], ["TK", "Tokelau"], ["TO", "Tonga"], ["TT", "Trinidad and Tobago"], ["TN", "Tunisia"], ["TR", "Türkiye"], ["TM", "Turkmenistan"], ["TC", "Turks and Caicos Islands"], ["TV", "Tuvalu"], ["UG", "Uganda"], ["UA", "Ukraine"], ["AE", "United Arab Emirates"], ["GB", "United Kingdom"], ["US", "United States"], ["VI", "United States Virgin Islands"], ["UY", "Uruguay"], ["UZ", "Uzbekistan"], ["VU", "Vanuatu"], ["VA", "Vatican City"], ["VE", "Venezuela"], ["VN", "Vietnam"], ["WF", "Wallis and Futuna"], ["EH", "Western Sahara"], ["YE", "Yemen"], ["ZM", "Zambia"], ["ZW", "Zimbabwe"]];
  const CN = Object.fromEntries(COUNTRIES); CN.EU = 'European Union';
  const WH = { AU: 'Australia', CA: 'Canada', CN: 'China', EU: 'European Union', GB: 'United Kingdom', US: 'United States' };
  const flagE = cc => cc === 'EU' ? '\u{1F1EA}\u{1F1FA}' : [...String(cc || '')].map(ch => String.fromCodePoint(0x1F1E6 + ch.charCodeAt(0) - 65)).join('');
  const flag = (cc, name, tip = true) => `<span class="flag" role="img" aria-label="${esc(name || CN[cc] || cc)}"${tip ? ` data-tip="${esc(name || CN[cc] || cc)}" tabindex="0"` : ''}>${flagE(cc)}</span>`;
  const P = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    arrow: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>', external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.7-4.7"/>', file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    arrowUp: '<path d="M12 19.5v-15M6 10.5l6-6 6 6"/>', google: '<path d="M20.5 12.2c0-.6 0-1.2-.2-1.7H12v3.3h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.6-3.9 2.6-6.5Z"/><path d="M12 21c2.4 0 4.5-.8 5.9-2.2L15 16.5c-.8.6-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H4.1V16A9 9 0 0 0 12 21Z"/><path d="M7 13.7a5.4 5.4 0 0 1 0-3.4V8H4.1a9 9 0 0 0 0 8Z"/><path d="M12 6.6c1.3 0 2.5.5 3.4 1.3L18 5.4A9 9 0 0 0 4.1 8L7 10.3c.7-2.1 2.7-3.7 5-3.7Z"/>',
    xlogo: '<path d="M4 4l16 16M20 4 4 20"/>'
  };
  const ico = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const VBADGE = '<span class="vbadge" data-tip-title="Verified partner" data-tip="A verified partner of KCompounds." tabindex="0" aria-label="Verified partner"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-vb"/></svg></span>';
  const json = {};
  const load = name => json[name] || (json[name] = fetch(B + '/data/' + name + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));
  const go = href => { location.href = B + href; };
  window.KC = { $, $$, B, esc, store, money, per, day, plural, norm, load, flag, flagE, ico, CN, WH, toast: null, signin: null, RM };

  /* ---------------------------------------------------------------- tooltips */
  const tipbox = $('.tipbox');
  let tipEl = null;
  const showTip = el => {
    const body = el.getAttribute('data-tip'); if (!body || !tipbox) return;
    const title = el.getAttribute('data-tip-title');
    tipbox.innerHTML = (title ? `<b>${esc(title)}</b>` : '') + esc(body);
    tipbox.hidden = false; tipEl = el;
    const r = el.getBoundingClientRect(), t = tipbox.getBoundingClientRect();
    let x = r.left + r.width / 2 - t.width / 2, y = r.top - t.height - 8;
    if (y < 72) y = r.bottom + 8;
    x = Math.max(8, Math.min(innerWidth - t.width - 8, x));
    tipbox.style.left = x + 'px'; tipbox.style.top = y + 'px';
  };
  const hideTip = () => { if (tipbox) tipbox.hidden = true; tipEl = null; };
  document.addEventListener('pointerover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el && el !== tipEl && e.pointerType !== 'touch') showTip(el); else if (!el && tipEl) hideTip(); });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('focusout', hideTip);
  addEventListener('scroll', hideTip, { passive: true });

  /* ---------------------------------------------------------------- toasts */
  const toastBox = $('.toasts');
  const toast = (title, body, ms = 4200) => {
    if (!toastBox) return;
    const t = document.createElement('div');
    t.className = 'toast glass'; t.setAttribute('role', 'status');
    t.innerHTML = `<b>${esc(title)}</b>${body ? `<p>${esc(body)}</p>` : ''}<button type="button" class="ib" aria-label="Dismiss">${ico('x')}</button>`;
    const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 260); };
    t.querySelector('button').onclick = close;
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.firstElementChild.remove();
    setTimeout(close, ms);
  };
  KC.toast = toast;

  /* ---------------------------------------------------------------- modal */
  const modal = $('[data-modal]'), modalCard = modal && $('.modal-card', modal);
  let modalBack = null, modalClose = null;
  const closeModal = () => { if (!modal || modal.hidden) return; modal.hidden = true; modalCard.innerHTML = ''; if (modalClose) modalClose(); if (modalBack) modalBack.focus(); };
  const openModal = (html, opts = {}) => {
    modalBack = document.activeElement; modalClose = opts.onClose || null;
    modalCard.className = 'modal-card glass' + (opts.narrow ? ' narrow' : '');
    modalCard.setAttribute('aria-label', opts.label || 'Dialog');
    modalCard.innerHTML = `<button type="button" class="ib m-x" data-mclose aria-label="Close">${ico('x')}</button>` + html;
    modal.hidden = false; modalCard.focus();
    return modalCard;
  };
  if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-mclose]')) closeModal(); });
    modal.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = $$('a[href],button:not([disabled]),input,select,textarea', modalCard).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeAll(); } });

  /* ---------------------------------------------------------------- sign-in (UI only) */
  const DEMO_SIGNIN = 'Preview: sign-in connects to your existing account system.';
  const signinHTML = (mode, msg) => `<form class="si" data-si novalidate>
      <span class="wordmark"><svg class="kmark" viewBox="0 0 22 24" aria-hidden="true"><path d="M1 1.5h5.6v8.2L13.8 1.5h7L12 11.4 21.4 22.5h-7.2L8.4 15.6l-1.8 2v4.9H1Z" fill="currentColor"/></svg><span class="wm-t">Compounds</span><i class="bead"></i></span>
      <h2>${mode === 'create' ? 'Create Account' : 'Welcome Back'}</h2>
      ${msg ? `<p class="muted">${esc(msg)}</p>` : ''}
      <div class="si-email"><label for="si-e">Email</label><input class="inp" id="si-e" type="email" placeholder="you@example.com" autocomplete="off"><button type="submit" class="si-go" aria-label="Continue">${ico('arrow')}</button></div>
      <div class="si-or">OR</div>
      <button type="button" class="btn btn-ghost btn-block" data-si-demo>${ico('google')}Continue with Google</button>
      <button type="button" class="btn btn-ghost btn-block" data-si-demo>${ico('xlogo')}Continue with X</button>
      <p class="si-sw">${mode === 'create' ? 'Already have an account? <button type="button" data-si-sw="signin">Sign in</button>' : 'New around here? <button type="button" data-si-sw="create">Create account</button>'}</p>
    </form>`;
  const wireSignin = (box, mode, msg) => {
    box.innerHTML = signinHTML(mode, msg);
    const f = $('[data-si]', box);
    f.addEventListener('submit', e => { e.preventDefault(); const i = $('#si-e', f); if (i) i.value = ''; toast('Preview', DEMO_SIGNIN); });
    $$('[data-si-demo]', f).forEach(b => b.onclick = () => toast('Preview', DEMO_SIGNIN));
    const sw = $('[data-si-sw]', f); if (sw) sw.onclick = () => wireSignin(box, sw.dataset.siSw, msg);
  };
  const signin = (mode = 'signin', msg = '') => {
    const card = openModal('<div class="si-host"></div>', { narrow: true, label: 'Sign in' });
    wireSignin($('.si-host', card), mode, msg);
    const i = $('#si-e', card); if (i) setTimeout(() => i.focus(), 40);
  };
  KC.signin = signin;
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-signin]'); if (!el) return;
    e.preventDefault(); closeAll();
    const v = el.getAttribute('data-signin') || '';
    signin(v === 'create' ? 'create' : 'signin', v && v !== 'create' ? v : '');
  });
  const siStatic = $('[data-signin-static]');
  if (siStatic) wireSignin(siStatic, location.hash === '#create' ? 'create' : 'signin', '');

  /* ---------------------------------------------------------------- popovers: learn, search, ship, drawers */
  const topbar = $('.topbar');
  const learn = $('[data-learn]');
  let learnT;
  const setLearn = open => { if (!learn) return; learn.classList.toggle('open', open); $('button', learn).setAttribute('aria-expanded', open); };
  if (learn) {
    const btn = $('button', learn);
    btn.addEventListener('click', () => setLearn(!learn.classList.contains('open')));
    learn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(learnT); setLearn(true); } });
    learn.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') learnT = setTimeout(() => setLearn(false), 180); });
    learn.addEventListener('focusout', e => { if (!learn.contains(e.relatedTarget)) setLearn(false); });
  }
  function closeAll(except) {
    if (except !== 'learn') setLearn(false);
    if (except !== 'search') closeSearch();
    if (except !== 'ship') closeShip();
    if (except !== 'dd') closeDDs();
    if (except !== 'drawer') closeDrawer();
    if (except !== 'cart') closeCart();
  }
  document.addEventListener('click', e => {
    if (learn && !learn.contains(e.target)) setLearn(false);
    if (shipcard && !shipcard.hidden && !shipcard.contains(e.target) && !e.target.closest('[data-ship-open]')) closeShip();
    if (sform && !sform.hidden && !sform.contains(e.target) && !e.target.closest('[data-search-open]')) closeSearch();
    if (!e.target.closest('.dd')) closeDDs();
  });

  // search
  const sform = $('[data-search]'), sin = sform && $('input', sform), sres = sform && $('.tb-results', sform);
  let sidx = -1;
  function closeSearch() { if (!sform || sform.hidden) return; sform.hidden = true; topbar.classList.remove('searching'); sres.hidden = true; sin.value = ''; }
  const openSearch = () => {
    closeAll('search'); sform.hidden = false; topbar.classList.add('searching'); sin.focus(); load('search').catch(() => { });
  };
  $$('[data-search-open]').forEach(b => b.addEventListener('click', openSearch));
  if (sform) {
    $('[data-search-close]', sform).addEventListener('click', closeSearch);
    const score = (hay, q) => { const h = norm(hay); if (h.startsWith(q)) return 3; if (h.includes(' ' + q)) return 2; if (h.includes(q)) return 1; return 0; };
    const render = async () => {
      const q = norm(sin.value.trim()); sidx = -1;
      if (!q) { sres.hidden = true; sin.setAttribute('aria-expanded', 'false'); return; }
      let D; try { D = await load('search'); } catch (e) { return; }
      const pick = (arr, f, n) => arr.map((x, i) => [f(x), -i, x]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, n).map(x => x[2]);
      const arts = pick(D.a, a => score(a[1], q), 4), comps = pick(D.c, c => Math.max(score(c[1], q), score(c[2], q) ? 1 : 0), 6), sups = pick(D.s, s => Math.max(score(s[1], q), score(s[2], q) ? 1 : 0), 4);
      let h = '';
      if (arts.length) h += '<div class="tr-h">K-Hole (Articles)</div>' + arts.map(a => `<a class="tr-i" role="option" href="https://www.kcompounds.com/articles/${esc(a[0])}" target="_blank" rel="noopener"><span>${esc(a[1])}</span><small>${esc(a[2])}</small></a>`).join('');
      h += `<a class="tr-i" role="option" href="${B}/articles/?q=${encodeURIComponent(sin.value.trim())}"><span>Every article for “${esc(sin.value.trim())}”</span><small>${ico('arrow')}</small></a>`;
      if (comps.length) h += '<div class="tr-h">Compounds</div>' + comps.map(c => `<a class="tr-i" role="option" href="${B}/compounds/${esc(c[0])}/"><span>${esc(c[1])}</span><small>${esc(c[2].split(' ').slice(0, 3).join(', '))}</small></a>`).join('');
      if (sups.length) h += '<div class="tr-h">Suppliers</div>' + sups.map(s => `<a class="tr-i" role="option" href="${B}/suppliers/${esc(s[0])}/"><span>${esc(s[1])}</span></a>`).join('');
      sres.innerHTML = h; sres.hidden = false; sin.setAttribute('aria-expanded', 'true');
    };
    sin.addEventListener('input', render);
    sin.addEventListener('keydown', e => {
      const items = $$('.tr-i', sres);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!items.length) return;
        sidx = (sidx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((x, i) => x.setAttribute('aria-selected', i === sidx)); items[sidx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Escape') closeSearch();
    });
    sform.addEventListener('submit', e => {
      e.preventDefault();
      const items = $$('.tr-i', sres), it = items[sidx >= 0 ? sidx : 0];
      if (it) it.click(); else if (sin.value.trim()) go('/catalog/?q=' + encodeURIComponent(sin.value.trim()));
    });
  }

  // community
  $$('[data-community]').forEach(b => b.addEventListener('click', () => toast('Community', 'Preview: this opens the KCompounds community on Circle.')));

  // mobile drawer
  const drawer = $('#drawer'), dOpen = $('[data-drawer-open]');
  function closeDrawer() { if (!drawer || drawer.hidden) return; drawer.hidden = true; document.body.style.overflow = ''; if (dOpen) { dOpen.setAttribute('aria-expanded', 'false'); } }
  if (drawer && dOpen) {
    $$('.dr-nav a', drawer).forEach((a, i) => a.style.setProperty('--k', i));
    dOpen.addEventListener('click', () => { closeAll('drawer'); drawer.hidden = false; document.body.style.overflow = 'hidden'; dOpen.setAttribute('aria-expanded', 'true'); $('[data-drawer-close]', drawer).focus(); });
    $('[data-drawer-close]', drawer).addEventListener('click', () => { closeDrawer(); dOpen.focus(); });
    $$('a', drawer).forEach(a => a.addEventListener('click', closeDrawer));
  }

  /* ---------------------------------------------------------------- delivery country */
  const shipcard = $('[data-shipcard]');
  let ship = store.get('kc-ship-to', null);
  const shipCC = () => ship || 'US';
  const paintShip = () => {
    const cc = shipCC(), name = CN[cc] || cc;
    $$('[data-ship-flag]').forEach(f => f.textContent = flagE(cc));
    $$('[data-ship-name]').forEach(n => n.textContent = name);
    $$('.ship-btn').forEach(b => { b.setAttribute('aria-label', 'Delivering to ' + name); b.setAttribute('data-tip', 'Delivering to ' + name); });
  };
  function closeShip() { if (shipcard) shipcard.hidden = true; }
  const setShip = cc => {
    ship = cc; store.set('kc-ship-to', cc); paintShip(); closeShip();
    if (cc !== 'US') toast('Delivering to ' + (CN[cc] || cc), 'This preview\'s snapshot carries United States prices and shipping, so the figures shown stay the same.');
    document.dispatchEvent(new CustomEvent('kc:ship', { detail: cc }));
  };
  const shipAsk = () => {
    const cc = shipCC();
    shipcard.innerHTML = `<button type="button" class="ib sc-x" data-sc-x aria-label="Close">${ico('x')}</button>
      <p class="sc-q">${flag(cc, null, false)}<span>Delivering to ${esc(CN[cc] || cc)}?</span></p>
      <p class="sc-p">Prices and shipping are shown for this country.</p>
      <div class="sc-btns"><button type="button" class="btn btn-pep btn-xs" data-sc-yes>Yes</button><button type="button" class="btn btn-ghost btn-xs" data-sc-change>Change</button></div>`;
    $('[data-sc-yes]', shipcard).onclick = () => setShip(cc);
    $('[data-sc-change]', shipcard).onclick = shipPick;
    $('[data-sc-x]', shipcard).onclick = closeShip;
  };
  function shipPick() {
    const cc = shipCC();
    shipcard.innerHTML = `<button type="button" class="ib sc-x" data-sc-x aria-label="Close">${ico('x')}</button><div class="sc-pick"><h3>Delivery country</h3>
      <label class="tsearch">${ico('search')}<input type="search" placeholder="Search countries" aria-label="Search countries" data-sc-q></label>
      <div class="sc-list" role="listbox" aria-label="Countries">${COUNTRIES.map(([c, n]) => `<button type="button" class="sc-opt" role="option" data-cc="${c}" data-n="${esc(norm(n))}" aria-selected="${c === cc}">${flag(c, n, false)}<span>${esc(n)}</span>${c === cc ? ico('check', 'i tick') : ''}</button>`).join('')}</div></div>`;
    const q = $('[data-sc-q]', shipcard);
    q.oninput = () => { const v = norm(q.value.trim()); $$('.sc-opt', shipcard).forEach(o => o.hidden = v && !o.dataset.n.includes(v)); };
    $$('.sc-opt', shipcard).forEach(o => o.onclick = () => setShip(o.dataset.cc));
    $('[data-sc-x]', shipcard).onclick = closeShip;
    setTimeout(() => { q.focus(); const sel = $('.sc-opt[aria-selected="true"]', shipcard); if (sel) sel.scrollIntoView({ block: 'center' }); }, 30);
  }
  if (shipcard) {
    paintShip();
    $$('[data-ship-open]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); const wasOpen = !shipcard.hidden; closeAll('ship');
      if (wasOpen) return closeShip();
      shipcard.hidden = false; (b.classList.contains('ship-btn') ? shipAsk : shipPick)();
    }));
    if (!ship && !document.body.classList.contains('chatpage')) setTimeout(() => { if (shipcard.hidden && !ship && innerWidth > 640) { shipcard.hidden = false; shipAsk(); } }, 1600);
  }

  /* ---------------------------------------------------------------- cookie consent (no analytics are ever loaded in this preview) */
  const consent = $('[data-consent]');
  const cstate = store.get('kc-consent', null);
  const consentBar = () => {
    consent.innerHTML = `<div class="face"><p class="cs-t">Cookies keep you signed in and remember your cart. We only add analytics cookies if you say yes. <a class="linkish" href="${B}/legal/#cookies">Cookie Policy</a></p>
      <div class="cs-btns"><button type="button" class="linkish" data-cs="custom">Customise</button><button type="button" class="btn btn-ghost" data-cs="reject">Reject all</button><button type="button" class="btn btn-ghost" data-cs="accept">Accept all</button></div></div>`;
    wireConsent();
  };
  const consentCustom = () => {
    const cur = store.get('kc-consent', null), on = !!(cur && cur.analytics);
    consent.innerHTML = `<div class="face"><div class="cs-h"><h2>Cookie preferences</h2><button type="button" class="ib" data-cs="close" aria-label="Close">${ico('x')}</button></div>
      <p class="cs-t muted" style="margin:4px 0 10px">Choose which cookies this site may use. You can change this any time from Settings in the footer. <a class="linkish" href="${B}/legal/#cookies">Cookie Policy</a></p>
      <div class="cs-row"><div><b>Strictly necessary</b><small>Keep you signed in, hold your cart and remember these choices.</small></div><span class="cs-on">Always on</span></div>
      <div class="cs-row"><div><b>Analytics</b><small>Anonymous counts of pages and clicks that help us fix what's slow or confusing. This preview never loads them.</small></div><button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="Analytics cookies" data-cs-sw></button></div>
      <div class="cs-btns"><button type="button" class="btn btn-ghost" data-cs="reject">Reject all</button><button type="button" class="btn btn-ghost" data-cs="accept">Accept all</button><button type="button" class="btn btn-deep" data-cs="save">Save choices</button></div>
      <p class="cs-st" data-cs-st>${on ? 1 : 0} of 1 optional category allowed</p></div>`;
    const sw = $('[data-cs-sw]', consent);
    sw.onclick = () => { const v = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', v); $('[data-cs-st]', consent).textContent = `${v ? 1 : 0} of 1 optional category allowed`; };
    wireConsent();
  };
  function wireConsent() {
    $$('[data-cs]', consent).forEach(b => b.onclick = () => {
      const a = b.dataset.cs;
      if (a === 'custom') return consentCustom();
      if (a === 'close') { consent.hidden = true; return; }
      const analytics = a === 'accept' ? true : a === 'reject' ? false : $('[data-cs-sw]', consent).getAttribute('aria-checked') === 'true';
      store.set('kc-consent', { v: a === 'save' ? 'custom' : a === 'accept' ? 'accepted' : 'declined', analytics, at: Date.now() });
      consent.hidden = true;
      toast('Cookie choices saved', analytics ? 'Analytics allowed. This preview has no analytics to load.' : 'Only strictly necessary cookies.');
    });
  }
  if (consent) {
    if (!cstate) setTimeout(() => { consent.hidden = false; consentBar(); }, 900);
    $$('[data-consent-open]').forEach(b => b.addEventListener('click', () => { consent.hidden = false; consentCustom(); }));
  }

  /* ---------------------------------------------------------------- copy link */
  $$('[data-copy-link]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); toast('Link copied', location.href.split('#')[0]); }
    catch (e) { toast('Copy the link', location.href.split('#')[0]); }
  }));

  /* ---------------------------------------------------------------- row links */
  document.addEventListener('click', e => {
    const tr = e.target.closest('tr.rowlink[data-href]');
    if (!tr || e.target.closest('a,button,input,select,textarea,label,.vbadge,.flag')) return;
    const href = B + tr.dataset.href;
    if (e.metaKey || e.ctrlKey) window.open(href, '_blank'); else { leaving(); location.href = href; }
  });
  document.addEventListener('auxclick', e => {
    const tr = e.target.closest('tr.rowlink[data-href]');
    if (tr && e.button === 1 && !e.target.closest('a,button')) window.open(B + tr.dataset.href, '_blank');
  });

  /* ---------------------------------------------------------------- page transitions with a skeleton */
  function leaving() { if (!RM.matches) document.body.classList.add('leaving'); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-signin')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    leaving();
  });
  addEventListener('pageshow', () => document.body.classList.remove('leaving'));

  /* ---------------------------------------------------------------- H1 per-character reveal */
  if (!RM.matches) $$('h1.cube').forEach(h => {
    let k = 0;
    [...h.childNodes].forEach(n => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        const word = document.createElement('span'); word.style.display = 'inline-block'; word.style.whiteSpace = 'nowrap';
        [...w].forEach(ch => { const s = document.createElement('span'); s.className = 'chr'; s.style.setProperty('--k', k++); s.textContent = ch; word.appendChild(s); });
        frag.appendChild(word);
      });
      n.replaceWith(frag);
    });
    h.setAttribute('aria-label', h.textContent.trim()); h.classList.add('cube-split');
  });

  /* ---------------------------------------------------------------- fluid hover (pointer-following highlight) */
  const fluid = box => {
    if (box.__fh) return; box.__fh = true;
    const fh = document.createElement('div'); fh.className = 'fh'; fh.setAttribute('aria-hidden', 'true');
    box.insertBefore(fh, box.firstChild); box.classList.add('fh-ready');
    const horiz = box.classList.contains('mq-track');
    box.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const it = e.target.closest(horiz ? '.ccard' : 'tbody tr'); if (!it || !box.contains(it)) return;
      if (horiz) { fh.style.top = '0'; fh.style.height = '100%'; fh.style.left = it.offsetLeft + 'px'; fh.style.width = it.offsetWidth + 'px'; fh.style.transform = 'none'; }
      else {
        const tb = it.closest('table'); fh.style.width = tb.offsetWidth + 'px';
        fh.style.transform = `translateY(${tb.offsetTop + it.offsetTop}px)`; fh.style.height = it.offsetHeight + 'px';
      }
      fh.classList.add('on');
    });
    box.addEventListener('pointerleave', () => fh.classList.remove('on'));
  };
  if (matchMedia('(hover: hover)').matches) $$('[data-fh]').forEach(fluid);

  /* ---------------------------------------------------------------- buttons: animated labels */
  const rollLabel = (btn, text) => {
    const l = $('.lbl', btn); if (!l) return;
    if (RM.matches) { l.textContent = text; return; }
    l.innerHTML = [...text].map((ch, k) => `<span class="ch" style="--k:${k}">${esc(ch)}</span>`).join('');
  };

  /* ---------------------------------------------------------------- cart */
  const CK = 'kc-cart-v1' + B;
  let cart = store.get(CK, []);
  const cartCount = () => cart.reduce((a, x) => a + x.q, 0);
  const cartSum = () => cart.reduce((a, x) => a + x.p * x.q, 0);
  const groups = () => { const g = {}; cart.forEach(x => (g[x.ss] = g[x.ss] || { name: x.s, slug: x.ss, items: [] }).items.push(x)); return Object.values(g); };
  const saveCart = () => { store.set(CK, cart); paintCart(); };
  const itemRow = (x, cls) => `<div class="${cls}" data-ci="${esc(x.id)}"><div><b>${esc(x.n)}</b><span class="sub">${esc(x.z)}</span></div><span>${money(x.p * x.q)}</span>
      <div class="cdi-r"><div class="qty" role="group" aria-label="Quantity"><button type="button" class="q-m" data-cq="-1" aria-label="One fewer"${x.q <= 1 ? ' disabled' : ''}>${ico('minus')}</button><input class="q-n" value="${x.q}" aria-label="Quantity" readonly><button type="button" class="q-p" data-cq="1" aria-label="One more">${ico('plus')}</button></div><button type="button" class="linkish rm" data-crm>Remove</button></div></div>`;
  function paintCart() {
    const n = cartCount(), sum = cartSum();
    $$('[data-cart-count]').forEach(c => { c.textContent = n; c.hidden = !n; });
    $$('[data-cart-open]').forEach(b => b.setAttribute('aria-label', `Cart, ${n} ${plural(n, 'item')}`));
    $$('[data-cart-items]').forEach(c => c.textContent = `${n} ${plural(n, 'item')}`);
    $$('[data-cart-sub]').forEach(c => c.textContent = money(sum));
    $$('[data-cart-total]').forEach(c => c.textContent = money(sum));
    $$('[data-checkout]').forEach(b => b.disabled = !n);
    const gs = groups();
    const split = gs.length > 1 ? `<p class="split">Your cart has items from ${gs.length} suppliers. Each supplier checks out on its own for now; the rest of your cart stays here.</p>` : '';
    const body = $('[data-cart-body]');
    if (body) body.innerHTML = n ? split + gs.map(g => `<p class="cd-grp">${esc(g.name)}</p>` + g.items.map(x => itemRow(x, 'cdi')).join('')).join('')
      : `<p class="empty">Your cart is empty · <a href="${B}/catalog/">Browse the catalog</a></p>`;
    const page = $('[data-cp-items]');
    if (page) page.innerHTML = n ? split + gs.map(g => `<div class="grp"><div class="grp-h"><a href="${B}/suppliers/${esc(g.slug)}/">${esc(g.name)}</a><span class="muted">${g.items.reduce((a, x) => a + x.q, 0)} ${plural(g.items.reduce((a, x) => a + x.q, 0), 'item')} · ${money(g.items.reduce((a, x) => a + x.p * x.q, 0))}</span></div>${g.items.map(x => itemRow(x, 'citem cdi')).join('')}</div>`).join('')
      : `<p class="empty">Nothing in the cart yet. <a href="${B}/catalog/"><u>Browse the catalog</u></a></p>`;
  }
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-cq]'), rm = e.target.closest('[data-crm]');
    if (!q && !rm) return;
    const id = (q || rm).closest('[data-ci]').dataset.ci, it = cart.find(x => x.id === id); if (!it) return;
    if (rm) cart = cart.filter(x => x !== it); else it.q = Math.max(1, Math.min(99, it.q + (+q.dataset.cq)));
    saveCart();
  });
  const cartEl = $('#cartdrawer'); let scrim = null;
  function closeCart() { if (!cartEl || cartEl.hidden) return; cartEl.hidden = true; if (scrim) { scrim.remove(); scrim = null; } }
  const openCart = () => {
    closeAll('cart'); cartEl.hidden = false; scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.onclick = closeCart; document.body.appendChild(scrim);
    $('[data-cart-close]', cartEl).focus();
  };
  $$('[data-cart-open]').forEach(b => b.addEventListener('click', openCart));
  if (cartEl) $('[data-cart-close]', cartEl).addEventListener('click', closeCart);
  $$('[data-checkout]').forEach(b => b.addEventListener('click', () => {
    const gs = groups();
    openModal(`<div class="tsm"><p class="eyebrow">Preview</p><h2>Checkout is a demo here</h2>
      <p class="muted">On kcompounds.com this opens the supplier's checkout${gs.length > 1 ? `, one supplier at a time (${gs.map(g => esc(g.name)).join(', ')})` : ''}. This preview takes no payment and collects no details.</p>
      <div class="tsm-big" style="margin-top:18px"><b>${money(cartSum())}</b><small>${cartCount()} ${plural(cartCount(), 'item')} · shipping at checkout</small></div>
      <p style="margin-top:18px"><button type="button" class="btn btn-pep" data-mclose>Back to the cart</button></p></div>`, { narrow: true, label: 'Checkout' });
  }));
  // steppers + add to cart
  document.addEventListener('click', e => {
    const b = e.target.closest('.qty .q-m, .qty .q-p');
    if (b && !b.hasAttribute('data-cq')) {
      const box = b.closest('.qty'), inp = $('.q-n', box);
      const v = Math.max(1, Math.min(99, (parseInt(inp.value, 10) || 1) + (b.classList.contains('q-p') ? 1 : -1)));
      inp.value = v; $('.q-m', box).disabled = v <= 1;
    }
    const add = e.target.closest('[data-add]'); if (!add) return;
    const buy = add.closest('.buy'), inp = buy && $('.q-n', buy);
    const qn = Math.max(1, Math.min(99, parseInt(inp && inp.value, 10) || 1));
    const d = add.dataset, before = groups().map(g => g.slug);
    rollLabel(add, 'Adding'); add.disabled = true;
    setTimeout(() => {
      const ex = cart.find(x => x.id === d.add);
      if (ex) ex.q = Math.min(99, ex.q + qn); else cart.push({ id: d.add, n: d.n, s: d.s, ss: d.ss, z: d.z, p: +d.p, q: qn });
      saveCart(); add.classList.add('added'); rollLabel(add, 'Added'); add.disabled = false;
      if (before.length && !before.includes(d.ss)) toast(`${d.s} checks out on its own for now`, 'The rest of your cart can go in one checkout.');
      else toast('Added to the cart', `${d.n} · ${d.z} × ${qn}`);
      setTimeout(() => { add.classList.remove('added'); rollLabel(add, 'Add to cart'); }, 1600);
    }, 380);
  });
  document.addEventListener('change', e => {
    const inp = e.target.closest('.qty .q-n'); if (!inp || inp.readOnly) return;
    const v = Math.max(1, Math.min(99, parseInt(inp.value, 10) || 1)); inp.value = v; $('.q-m', inp.closest('.qty')).disabled = v <= 1;
  });
  addEventListener('storage', e => { if (e.key === CK) { cart = store.get(CK, []); paintCart(); } });
  paintCart();

  /* ---------------------------------------------------------------- tabs */
  $$('[data-tabs]').forEach(sec => {
    const tabs = $$('[data-tab]', sec), panels = tabs.map(t => document.getElementById(t.dataset.tab));
    const show = (id, push) => {
      if (!tabs.some(t => t.dataset.tab === id)) id = tabs[0].dataset.tab;
      tabs.forEach((t, i) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on) panels[i].removeAttribute('data-off'); else panels[i].setAttribute('data-off', ''); });
      if (push) history.replaceState(null, '', id === tabs[0].dataset.tab ? location.pathname + location.search : '#' + id);
      const p = document.getElementById(id); if (p) p.dispatchEvent(new CustomEvent('kc:tab'));
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', e => { e.preventDefault(); show(t.dataset.tab, true); });
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; n.focus(); show(n.dataset.tab, true);
      });
    });
    const h = location.hash.slice(1);
    show(h === 'reports' ? 'lab-reports' : h, false);
    addEventListener('hashchange', () => show(location.hash.slice(1), false));
  });

  /* ---------------------------------------------------------------- score + rows rendered in the browser (mirror the generator's markup) */
  const tier = s => s == null ? 't-none' : s >= 70 ? 't-hi' : s >= 35 ? 't-mid' : 't-lo';
  const ringSvg = (s, size = 16) => `<svg class="ring" viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><circle cx="10" cy="10" r="7.5" class="trk"/><circle cx="10" cy="10" r="7.5" class="val" pathLength="100" stroke-dasharray="${s == null ? 0 : Math.max(0, Math.min(100, s))} 100"/></svg>`;
  const scoreBtn = (s, key) => `<button type="button" class="score ${tier(s)}" data-ts="${esc(key)}" aria-label="Testing Score ${s} out of 100, open the breakdown">${ringSvg(s)}<b>${s}</b><span>/100</span></button>`;
  KC.ringSvg = ringSvg; KC.tier = tier;
  const chkChip = c => c === 'confirmed' ? '<span class="chip-s ok" data-tip="Found on the laboratory&#39;s own page.">Verified</span>'
    : c === 'not_found' ? '<span class="chip-s bad" data-tip="Not found on the laboratory&#39;s own page.">Not found</span>'
      : c === 'unsupported' ? '<span class="chip-s" data-tip="This laboratory has no public page to check against.">No lab page</span>'
        : '<span class="chip-s" data-tip="Not checked at the laboratory yet.">Unchecked</span>';
  const resultCell = r => {
    const head = { pass: '<span class="res ok">Passed</span>', fail: '<span class="res bad">Did not pass</span>', inconclusive: '<span class="res warn">Inconclusive</span>' }[r[8]] || '<span class="res">Not graded</span>';
    const subs = []; if (r[9]) subs.push('Endotoxin tested'); if (r[10]) subs.push('Heavy metals tested'); if (r[11]) subs.push('Sterility tested');
    if (r[17] === 'half') subs.push('Counts half'); else if (r[17] === 'none') subs.push('Not counted');
    return head + subs.slice(0, 2).map(t => `<span class="sub">${t}</span>`).join('');
  };
  const testNo = r => { const m = /\/tests\/(\d+)/.exec(r[14] || ''); return m ? m[1] : ''; };
  const onReport = (r, c) => { const nm = r[13] || c[1]; return esc(nm) + (r[6] && !new RegExp('\\b' + r[6] + '\\s*' + c[2] + '\\b', 'i').test(nm) ? ` · ${r[6]} ${esc(c[2])}` : ''); };
  const reportRowJS = (D, r, i, mode) => {
    const s = D.s[r[1]], c = D.c[r[2]];
    const first = mode === 'compound' ? `<td class="c-sup"><a href="${B}/suppliers/${esc(s[0])}/"><b>${esc(s[1])}</b></a></td>` : `<td class="c-sup"><a href="${B}/compounds/${esc(c[0])}/"><b>${esc(c[1])}</b></a></td>`;
    const on = mode === 'compound' ? (r[6] ? `<td>${r[6]} ${esc(c[2])}</td>` : '<td class="muted">—</td>') : '';
    const lab = r[14] ? `<a class="ext" href="${esc(r[14])}" target="_blank" rel="noopener nofollow" aria-label="Open at ${esc(r[3])}" data-tip="Open it at ${esc(r[3])}">${ico('external')}</a>` : '';
    const q = norm([s[1], c[1], r[3], r[12], r[0]].join(' '));
    return `<tr class="rowlink" style="--i:${Math.min(i, 12)}" data-href="/coa/?id=${r[0]}" data-q="${esc(q)}" data-c="${esc(c[0])}">${first}${on}<td>${esc(r[3])}</td><td class="mono">${esc(testNo(r) || r[12] || '—')}</td><td>${chkChip(r[16])}</td><td class="c-res">${resultCell(r)}</td><td class="sm">${r[4] ? day(r[4]) : '<span class=muted>No date</span>'}</td><td><a href="${B}/coa/?id=${r[0]}">COA ${r[0]}</a></td><td class="c-ext">${lab}</td></tr>`;
  };
  KC.reportRowJS = reportRowJS; KC.testNo = testNo; KC.chkChip = chkChip;

  /* ---------------------------------------------------------------- generic table: search, selects, segments, load-as-you-scroll */
  $$('[data-tablewrap]').forEach(wrap => {
    const tbody = $('[data-rows]', wrap); if (!tbody) return;
    const page = +wrap.dataset.page || 50;
    let rows = $$('tr', tbody), limit = page, matched = rows;
    const q = $('[data-tq]', wrap), count = $('[data-tcount]', wrap), empty = $('[data-tempty]', wrap);
    const sels = $$('[data-tf]', wrap), segs = $$('[data-seg]', wrap);
    const more = document.createElement('div'); more.className = 'tnote'; more.style.textAlign = 'center';
    more.innerHTML = '<button type="button" class="btn btn-ghost btn-sm">Show more</button>';
    const scroller = $('.tscroll', wrap) || wrap;
    scroller.after(more);
    const segVal = name => { const s = segs.find(x => x.dataset.seg === name); if (!s) return ''; const b = $('[aria-pressed="true"]', s); return b ? b.dataset.v : ''; };
    const apply = (keepLimit) => {
      if (!keepLimit) limit = page;
      const words = norm(q ? q.value.trim() : '').split(/\s+/).filter(Boolean);
      const f = {}; sels.forEach(s => f[s.dataset.tf] = s.value);
      const st = segVal('stock'), rep = segVal('rep'), prod = segVal('prod'), deal = segVal('deal');
      matched = rows.filter(r => {
        const d = r.dataset;
        if (words.length && !words.every(w => (d.q || '').includes(w))) return false;
        if (f.mg && d.mg !== f.mg) return false;
        if (f.wh === 'gb' ? d.gb !== '1' : f.wh && !(d.wh || '').split(' ').includes(f.wh)) return false;
        if (f.c && d.c !== f.c) return false;
        if (st === 'in' && d.in !== '1') return false;
        if (st === 'deal' && d.deal !== '1') return false;
        if (rep === '1' && d.rep !== '1') return false;
        if (deal === '1' && d.deal !== '1') return false;
        if (prod === 'in' && d.in !== '1') return false;
        if (prod === 'tested' && d.tested !== '1') return false;
        if (prod === 'noscore' && d.tested === '1') return false;
        if (prod && prod.startsWith('wh:') && !(d.wh || '').split(' ').includes(prod.slice(3))) return false;
        return true;
      });
      const vis = new Set(matched.slice(0, limit));
      let k = 0;
      rows.forEach(r => { const on = vis.has(r); if (on) r.style.setProperty('--i', Math.min(k++, 12)); r.hidden = !on; });
      const total = +wrap.dataset.total || rows.length;
      const shown = wrap.__full || !wrap.dataset.total ? matched.length : (words.length || Object.values(f).some(Boolean) ? matched.length : total);
      if (count) count.textContent = count.dataset.unit ? `${shown.toLocaleString('en-US')} ${count.dataset.unit}` : `${shown.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`;
      if (empty) empty.hidden = matched.length > 0;
      const left = (wrap.__full || !wrap.dataset.total ? matched.length : total) - limit;
      more.hidden = left <= 0;
      if (!more.hidden) $('button', more).textContent = `Show ${Math.min(page, left).toLocaleString('en-US')} more`;
    };
    // supplier lab reports: the page carries the first rows; the full list comes from coa.json
    const needFull = () => {
      if (!wrap.dataset.coaSup || wrap.__full || wrap.__loading || rows.length >= +wrap.dataset.total) return Promise.resolve();
      wrap.__loading = true;
      return load('coa').then(D => {
        const si = D.s.findIndex(s => s[0] === wrap.dataset.coaSup);
        const mine = D.r.filter(r => r[1] === si);
        tbody.innerHTML = mine.map((r, i) => reportRowJS(D, r, i, 'supplier')).join('');
        rows = $$('tr', tbody); wrap.__full = true; apply(true);
      }).catch(() => { wrap.__loading = false; toast('Could not load every report', 'Showing the first ones on this page.'); });
    };
    wrap.__apply = apply;
    if (q) {
      const pre = new URLSearchParams(location.search).get('q');
      if (pre && wrap.closest('.in-t') && !wrap.closest('.tabsec')) q.value = pre;
      q.addEventListener('input', () => { needFull(); apply(); });
    }
    sels.forEach(s => s.addEventListener('change', () => { needFull(); apply(); }));
    segs.forEach(s => s.addEventListener('click', e => {
      const b = e.target.closest('.seg-b'); if (!b) return;
      $$('.seg-b', s).forEach(x => x.setAttribute('aria-pressed', x === b)); apply();
    }));
    $('button', more).addEventListener('click', () => { needFull().then(() => { limit += page; apply(true); }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => {
      if (es[0].isIntersecting && !more.hidden && limit < 400) $('button', more).click();
    }, { rootMargin: '200px' }).observe(more);
    const panel = wrap.closest('.tabp'); if (panel && wrap.dataset.coaSup) { panel.addEventListener('kc:tab', needFull); if (!panel.hasAttribute('data-off')) needFull(); }
    apply();
  });

  /* ---------------------------------------------------------------- Testing Score breakdown modal */
  document.addEventListener('click', async e => {
    const b = e.target.closest('button.score[data-ts]'); if (!b) return;
    const [ss, cs] = b.dataset.ts.split('|');
    const card = openModal('<div class="tsm"><i class="sk w30"></i><i class="sk w60 h44" style="margin-top:12px"></i><i class="sk w90" style="margin-top:12px"></i><i class="sk w80" style="margin-top:12px"></i></div>', { label: 'Testing Score' });
    try {
      const [Pd, D] = await Promise.all([load('prices'), load('coa')]);
      const si = Pd.s.findIndex(s => s[0] === ss), ci = Pd.c.findIndex(c => c[0] === cs);
      const pr = Pd.p[si + ',' + ci], s = Pd.s[si], c = Pd.c[ci];
      const dsi = D.s.findIndex(x => x[0] === ss), dci = D.c.findIndex(x => x[0] === cs);
      const reps = D.r.filter(r => r[1] === dsi && r[2] === dci);
      const tests = (pr[5] || '').split(',').filter(Boolean).map(t => ({ heavy_metals: 'heavy metals' }[t] || t)).join(', ');
      const list = reps.slice(0, 40).map(r => {
        const res = { pass: 'Passed', fail: 'Did not pass', inconclusive: 'Inconclusive' }[r[8]] || 'Not graded';
        const w = { full: 'counts in full', half: 'counts half', none: 'not counted' }[r[17]] || 'not counted yet';
        const t = ['quantity', 'purity'].concat(r[9] ? ['endotoxin'] : [], r[10] ? ['heavy metals'] : [], r[11] ? ['sterility'] : []).join(', ');
        return `<li><span><a href="${B}/coa/?id=${r[0]}">${r[4] ? day(r[4]) : 'No test date'}</a> · ${esc(r[3])}${r[6] ? ' · ' + r[6] + ' ' + esc(c[2]) + ' vial' : ''}</span><b class="${r[8] === 'fail' ? 'res bad' : r[8] === 'pass' ? 'res ok' : 'res warn'}" style="font-weight:400">${res}</b><span class="sub">Tested for ${t} · ${w}${r[16] === 'confirmed' ? ' · verified at the laboratory' : ''}</span></li>`;
      }).join('');
      card.querySelector('.tsm').innerHTML = `<p class="eyebrow">${esc(s[1])}</p><h2>${esc(c[1])}</h2>
        <div class="tsm-big ${tier(pr[0])}">${ringSvg(pr[0], 56)}<div><b>${pr[0]}</b><small>/100</small><div class="muted" style="font-size:13px">Testing Score for this product, which stops at 100</div></div></div>
        <dl class="tsm-grid"><div><dt>Lab reports</dt><dd>${pr[3]}</dd></div><div><dt>Batches</dt><dd>${pr[1]}</dd></div><div><dt>Vials tested</dt><dd>${pr[2]}</dd></div><div><dt>Failed</dt><dd>${pr[4]}</dd></div><div style="grid-column:span 2"><dt>Tests on file</dt><dd style="font-size:14px;line-height:20px">${esc(tests || 'Not recorded')}</dd></div></dl>
        <h3>Counted reports</h3><ul class="tsm-list">${list || '<li class="muted">No reports on file.</li>'}</ul>
        ${reps.length > 40 ? `<p class="tsm-note">Showing the latest 40 of ${reps.length}. <a href="${B}/compounds/${esc(cs)}/#lab-reports"><u>All lab reports</u></a></p>` : ''}
        <p class="tsm-note">Per-report scores and the depth bonus are worked out on kcompounds.com; this preview's snapshot carries the product's score, its batches, vials and reports. <a href="${B}/testing-score-methodology/"><u>How the Testing Score works</u></a></p>`;
    } catch (err) {
      card.querySelector('.tsm').innerHTML = '<p class="muted">The breakdown could not be loaded.</p>';
    }
  });

  /* ---------------------------------------------------------------- glass dropdowns (.dd) */
  let openDD = null;
  function closeDDs() { if (!openDD) return; openDD.classList.remove('open'); $('.dd-pop', openDD).hidden = true; $('.dd-btn', openDD).setAttribute('aria-expanded', 'false'); openDD = null; }
  const DD = dd => {
    const btn = $('.dd-btn', dd), pop = $('.dd-pop', dd), ul = $('ul', pop), multi = dd.hasAttribute('data-multi');
    if (dd.dataset.src === 'countries') ul.insertAdjacentHTML('beforeend', COUNTRIES.map(([c, n]) => `<li role="option" data-v="${c}" aria-selected="false">${ico('check', 'i tick')}${flag(c, n, false)}<span>${esc(n)}</span></li>`).join(''));
    const items = () => $$('li', ul), sum = $('[data-dd-sum]', pop), srch = $('.dd-s input', pop);
    let kb = -1;
    const value = () => multi ? items().filter(li => li.getAttribute('aria-selected') === 'true').map(li => li.dataset.v) : (items().find(li => li.getAttribute('aria-selected') === 'true') || { dataset: { v: '' } }).dataset.v;
    const paint = () => {
      const v = value(), chosen = items().filter(li => li.getAttribute('aria-selected') === 'true' && li.dataset.v);
      const txt = chosen.length === 0 ? '' : chosen.length === 1 ? $('span:last-child', chosen[0]).textContent : `${chosen.length} chosen`;
      const vEl = $('.dd-v', btn);
      if (dd.hasAttribute('data-keep')) vEl.textContent = $('span:last-child', items().find(li => li.getAttribute('aria-selected') === 'true')).textContent;
      else { vEl.textContent = txt; dd.classList.toggle('set', !!txt); }
      if (sum) sum.textContent = chosen.length ? (multi ? `${chosen.length} chosen` : txt) : 'None chosen';
      dd.value = v;
    };
    const pick = (li, fire = true) => {
      if (multi) li.setAttribute('aria-selected', li.getAttribute('aria-selected') !== 'true');
      else { items().forEach(x => x.setAttribute('aria-selected', x === li)); closeDDs(); btn.focus(); }
      paint(); if (fire) dd.dispatchEvent(new CustomEvent('ddchange', { bubbles: true }));
    };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (openDD === dd) return closeDDs();
      closeAll('dd'); closeDDs(); openDD = dd; dd.classList.add('open'); pop.hidden = false; btn.setAttribute('aria-expanded', 'true');
      if (srch) { srch.value = ''; items().forEach(li => li.hidden = false); setTimeout(() => srch.focus(), 20); }
      kb = -1;
    });
    ul.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(li); });
    if (srch) srch.addEventListener('input', () => { const v = norm(srch.value.trim()); items().forEach(li => li.hidden = v && !norm(li.textContent).includes(v)); });
    pop.addEventListener('keydown', e => {
      const vis = items().filter(li => !li.hidden);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); kb = (kb + (e.key === 'ArrowDown' ? 1 : -1) + vis.length) % vis.length; vis.forEach((li, i) => li.classList.toggle('kb', i === kb)); vis[kb].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter' && kb >= 0) { e.preventDefault(); pick(vis[kb]); }
    });
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && openDD !== dd) { e.preventDefault(); btn.click(); } });
    const clr = $('[data-dd-clear]', pop);
    if (clr) clr.addEventListener('click', () => { items().forEach(li => li.setAttribute('aria-selected', !multi && li.dataset.v === '')); paint(); dd.dispatchEvent(new CustomEvent('ddchange', { bubbles: true })); });
    dd.set = v => { items().forEach(li => li.setAttribute('aria-selected', multi ? (v || []).includes(li.dataset.v) : li.dataset.v === v)); paint(); };
    paint();
  };
  $$('.dd').forEach(DD);

  /* ---------------------------------------------------------------- supplier filters + sort (home and /suppliers/) */
  const supTable = $('[data-sup-table]');
  if (supTable) {
    const tbody = $('tbody', supTable), rows = $$('tr', tbody);
    const scope = supTable.closest('.in, .in-t') || document;
    const f = $('[data-sup-filters]', scope), sq = $('[data-sq]', scope), kind = $('[data-seg="supkind"]', scope), sortDD = $('[data-dd="sort"]', scope);
    const note = $('[data-sup-note]', scope), cnt = $('[data-sup-count]', scope), sorted = $('[data-sup-sorted]', scope);
    const dd = n => $(`[data-dd="${n}"]`, f);
    const SORT = {
      score: (a, b) => +a.dataset.rank - +b.dataset.rank,
      sales: (a, b) => +a.dataset.rank - +b.dataset.rank,
      reports: (a, b) => +b.dataset.reports - +a.dataset.reports,
      latest: (a, b) => (b.dataset.latest || '').localeCompare(a.dataset.latest || ''),
      comp: (a, b) => +b.dataset.comp - +a.dataset.comp,
      since: (a, b) => +a.dataset.since - +b.dataset.since || +a.dataset.rank - +b.dataset.rank,
      joined: (a, b) => (b.dataset.joined || '').localeCompare(a.dataset.joined || ''),
      name: (a, b) => a.dataset.name.localeCompare(b.dataset.name)
    };
    const SORTED = { score: 'ranked by Testing Score', sales: 'ranked by Testing Score', reports: 'most lab reports first', latest: 'latest lab report first', comp: 'most compounds first', since: 'trading longest first', joined: 'newest on KCompounds first', name: 'by name, A to Z' };
    const apply = () => {
      const wh = dd('warehouse').value || [], to = dd('to').value, sc = dd('score').value, cp = dd('compound').value, days = dd('days').value;
      const words = norm(sq ? sq.value.trim() : '').split(/\s+/).filter(Boolean);
      const k = kind ? ($('[aria-pressed="true"]', kind) || {}).dataset : null;
      const kv = k ? k.v : '';
      const vis = rows.filter(r => {
        const d = r.dataset;
        if (words.length && !words.every(w => d.name.includes(w))) return false;
        if (wh.length && !wh.some(w => d.wh.split(' ').includes(w))) return false;
        if (to === 'US' && !d.to.split(' ').includes('US')) return false;
        if (sc) { const s = d.score === '' ? null : +d.score; if (sc === 'none' ? s !== null : s === null || (sc === '70' ? s < 70 : sc === '35' ? (s < 35 || s >= 70) : s >= 35)) return false; }
        if (cp && !d.comps.split(' ').includes(cp)) return false;
        if (days && (!d.dmax || +d.dmax > +days)) return false;
        if (kv === 'rep' && +d.reports === 0) return false;
        if (kv === 'gb' && d.gb !== '1') return false;
        return true;
      });
      const sk = sortDD ? sortDD.value || 'score' : 'score';
      rows.slice().sort(SORT[sk]).forEach(r => tbody.appendChild(r));
      let i = 0; rows.forEach(r => { r.hidden = !vis.includes(r); });
      $$('tr:not([hidden])', tbody).forEach(r => r.style.setProperty('--i', Math.min(i++, 12)));
      if (cnt) cnt.textContent = `${vis.length} ${plural(vis.length, 'supplier')}`;
      if (sorted) sorted.textContent = SORTED[sk];
      if (note) {
        const msgs = [];
        if (to && to !== 'US') msgs.push(`This preview's data snapshot records delivery by country for the United States only, so suppliers aren't filtered by delivery to ${CN[to] || to}.`);
        if (!vis.length) msgs.unshift('No suppliers match these filters.');
        note.textContent = msgs.join(' '); note.hidden = !msgs.length;
      }
    };
    scope.addEventListener('ddchange', e => {
      if (e.target === sortDD && sortDD.value === 'sales') toast('Most sales', 'Sales figures aren\'t in this preview\'s data snapshot, so the Testing Score order is used.');
      apply();
    });
    if (sq) sq.addEventListener('input', apply);
    if (kind) kind.addEventListener('click', e => { const b = e.target.closest('.seg-b'); if (!b) return; $$('.seg-b', kind).forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); });
  }

  /* ---------------------------------------------------------------- home: typed headline, ask bar, marquee */
  const typed = $('[data-typed]');
  if (typed && !RM.matches) {
    const words = JSON.parse(typed.dataset.typed), t = $('.typed-t', typed);
    let wi = 0, ci = words[0].length, del = true;
    const tick = () => {
      if (document.hidden) return setTimeout(tick, 600);
      const w = words[wi];
      if (del) { ci--; t.textContent = w.slice(0, Math.max(ci, 0)) || '​'; if (ci <= 0) { del = false; wi = (wi + 1) % words.length; return setTimeout(tick, 260); } return setTimeout(tick, 38); }
      ci++; t.textContent = words[wi].slice(0, ci);
      if (ci >= words[wi].length) { del = true; return setTimeout(tick, 2400); }
      setTimeout(tick, 70 + Math.random() * 50);
    };
    setTimeout(tick, 2400);
  }
  const ask = $('[data-ask]');
  if (ask) {
    const ta = $('textarea', ask), ph = $('.ask-ph', ask), list = JSON.parse(ta.dataset.ph);
    const short = () => innerWidth < 640;
    let pi = 0;
    ask.classList.add('js-ph');
    const showPh = () => { ph.textContent = list[pi][short() ? 1 : 0]; ph.classList.remove('swap'); void ph.offsetWidth; if (!RM.matches) ph.classList.add('swap'); ta.placeholder = list[pi][0]; };
    showPh();
    setInterval(() => { if (document.hidden || ta.value || document.activeElement === ta) return; pi = (pi + 1) % list.length; showPh(); }, 3600);
    const sync = () => { ph.hidden = !!ta.value; ask.classList.toggle('on', document.activeElement === ta || !!ta.value.trim()); };
    ta.addEventListener('input', sync); ta.addEventListener('focus', sync); ta.addEventListener('blur', () => setTimeout(sync, 120));
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask.requestSubmit ? ask.requestSubmit() : ask.submit(); } });
    ask.addEventListener('submit', e => {
      const v = ta.value.trim();
      if (!v) { e.preventDefault(); ta.value = list[pi][0]; sync(); ta.focus(); return; }
      e.preventDefault(); leaving(); go('/chat/?q=' + encodeURIComponent(v));
    });
  }
  const mq = $('[data-marquee]');
  if (mq) {
    const track = $('.mq-track', mq), cards = $$('.ccard', track);
    if (matchMedia('(hover: hover)').matches) fluid(track);
    if (!RM.matches && cards.length) {
      for (let k = 0; k < 2; k++) cards.forEach(c => { const n = c.cloneNode(true); n.setAttribute('aria-hidden', 'true'); n.tabIndex = -1; track.appendChild(n); });
      let setW = 0, pos = 0, v = 60, target = 60, last = 0, hover = false, focus = false, visible = true, userUntil = 0;
      const measure = () => { setW = cards[cards.length - 1].offsetLeft + cards[cards.length - 1].offsetWidth - cards[0].offsetLeft; };
      measure(); addEventListener('resize', measure);
      pos = setW; mq.scrollLeft = pos;
      const wrap = () => { if (pos >= setW * 2) pos -= setW; if (pos < setW * 0.5) pos += setW; };
      const frame = t => {
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
        if (performance.now() < userUntil) { pos = mq.scrollLeft; wrap(); if (Math.abs(mq.scrollLeft - pos) > 1) mq.scrollLeft = pos; }
        else {
          target = (focus || !visible || document.hidden) ? 0 : hover ? 8 : 60;
          v += (target - v) * (1 - Math.exp(-dt / 0.45));
          pos += v * dt; wrap(); mq.scrollLeft = pos;
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      mq.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
      mq.addEventListener('pointerleave', () => { hover = false; });
      mq.addEventListener('focusin', () => focus = true);
      mq.addEventListener('focusout', () => focus = false);
      const user = () => { userUntil = performance.now() + 1200; };
      mq.addEventListener('wheel', user, { passive: true }); mq.addEventListener('touchstart', user, { passive: true }); mq.addEventListener('touchmove', user, { passive: true });
      mq.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { user(); mq.scrollBy({ left: e.key === 'ArrowRight' ? 272 : -272, behavior: 'smooth' }); } });
      // drag to scroll with a mouse
      let drag = null;
      mq.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, s: mq.scrollLeft, moved: false }; });
      addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 4) { drag.moved = true; mq.classList.add('drag'); }
        if (drag.moved) { user(); mq.scrollLeft = drag.s - dx; }
      });
      addEventListener('pointerup', () => { if (drag && drag.moved) setTimeout(() => mq.classList.remove('drag'), 0); drag = null; });
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(mq);
    }
  }

  /* ---------------------------------------------------------------- catalog search prefill handled by the table; articles index */
  const arts = $('[data-articles]');
  if (arts) {
    const grid = $('[data-agrid]', arts), feat = $('.afeat', arts), featCard = $('.acard', feat);
    const q = $('[data-aq]', arts), cat = $('[data-acat]', arts), pager = $('[data-pager]', arts), empty = $('[data-aempty]', arts);
    const twin = featCard.cloneNode(true); twin.classList.remove('feat'); $('.acov', twin).classList.remove('big'); twin.hidden = true; grid.prepend(twin);
    const all = $$('.acard', grid);
    const PER = 12; let pg = 1;
    const pre = new URLSearchParams(location.search).get('q'); if (pre) q.value = pre;
    const apply = keepPage => {
      if (!keepPage) pg = 1;
      const words = norm(q.value.trim()).split(/\s+/).filter(Boolean), c = ($('[aria-pressed="true"]', cat) || { dataset: {} }).dataset.v || '';
      const filtered = !!(words.length || c);
      const list = filtered ? all.filter(a => (!c || a.dataset.cat === c) && words.every(w => norm(a.dataset.q).includes(w))) : all.slice(1);
      const pages = Math.max(1, Math.ceil(list.length / PER));
      pg = Math.min(pg, pages);
      const show = new Set(list.slice((pg - 1) * PER, pg * PER));
      feat.hidden = filtered || pg > 1;
      all.forEach(a => { a.hidden = !show.has(a); });
      empty.hidden = list.length > 0;
      if (pages <= 1) { pager.hidden = true; pager.innerHTML = ''; return; }
      pager.hidden = false;
      const nums = []; for (let i = 1; i <= pages; i++) { if (i <= 2 || i > pages - 2 || Math.abs(i - pg) <= 1) nums.push(i); else if (nums[nums.length - 1] !== 0) nums.push(0); }
      pager.innerHTML = `<button type="button" data-p="${pg - 1}"${pg === 1 ? ' disabled' : ''}>Previous</button>` + nums.map(n => n === 0 ? '<span class="gap">…</span>' : `<button type="button" data-p="${n}"${n === pg ? ' aria-current="page"' : ''}>${n}</button>`).join('') + `<button type="button" data-p="${pg + 1}"${pg === pages ? ' disabled' : ''}>Next</button>`;
    };
    q.addEventListener('input', () => apply());
    cat.addEventListener('click', e => { const b = e.target.closest('.seg-b'); if (!b) return; $$('.seg-b', cat).forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); });
    pager.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; pg = +b.dataset.p; apply(true); arts.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' }); });
    apply();
  }

  /* ---------------------------------------------------------------- supplier details: shipping summary per country */
  const detSel = $('[data-det-cty]');
  if (detSel) {
    const sumEl = $('[data-det-sum]');
    const upd = () => { const cc = detSel.value; sumEl.textContent = cc === 'US' ? sumEl.dataset.us : `This preview's data snapshot carries shipping rates for the United States only, so there is no rate to show for ${CN[cc] || cc}. kcompounds.com shows the rate for every country the supplier delivers to.`; };
    detSel.value = shipCC(); upd(); detSel.addEventListener('change', upd);
  }

  /* ---------------------------------------------------------------- price comparison */
  const cmp = $('[data-compare]');
  if (cmp) {
    const selC = $('[data-cmp="c"]', cmp), selZ = $('[data-cmp="z"]', cmp), selW = $('[data-cmp="w"]', cmp), tb = $('[data-cmp-rows]', cmp), em = $('[data-cmp-empty]', cmp);
    const pre = new URLSearchParams(location.search).get('c');
    if (pre && [...selC.options].some(o => o.value === pre)) selC.value = pre;
    const pack = l => l[10] ? `${l[3]} ${l[10]}${l[3] > 1 ? 's' : ''}` : (l[3] === 1 ? 'single vial' : `${l[3]}-vial kit`);
    const render = async (sizesToo) => {
      let D; try { D = await load('prices'); } catch (e) { return; }
      const ci = D.c.findIndex(c => c[0] === selC.value), c = D.c[ci], unit = c[2];
      const ls = D.l.filter(l => l[0] === ci);
      if (sizesToo) {
        const sizes = [...new Set(ls.map(l => l[2]))].sort((a, b) => a - b);
        selZ.innerHTML = '<option value="">All sizes</option>' + sizes.map(z => `<option value="${z}">${z} ${esc(unit)}</option>`).join('');
      }
      const z = selZ.value, w = selW.value;
      const rows = ls.filter(l => (!z || String(l[2]) === z) && (!w || D.s[l[1]][3].includes(w)))
        .map(l => ({ l, pmg: l[4] / (l[2] * l[3]) })).sort((a, b) => a.pmg - b.pmg);
      tb.innerHTML = rows.map(({ l, pmg }, i) => {
        const s = D.s[l[1]], key = l[1] + ',' + ci, pr = D.p[key], lt = D.lt[key];
        const deal = l[8] ? `<span class="deal">${l[8]} for ${money0(l[9])}</span>` : '';
        let price = `<b class="pr">${money(l[4])}</b>`;
        if (l[5] && l[5] > l[4]) price += `<span class="sub sale">save ${Math.round((1 - l[4] / l[5]) * 100)}%${l[6] ? ' until ' + day(l[6]) : ''}</span>`;
        if (s[5]) price += `<span class="sub">Group buy open until ${day(s[6])}</span>`;
        const ts = pr && pr[0] != null ? scoreBtn(pr[0], s[0] + '|' + c[0]) + `<span class="sub">Reports ${pr[3]} · ${pr[1]} ${plural(pr[1], 'batch', 'batches')}</span><span class="sub">${pr[2]} ${plural(pr[2], 'vial')} tested${pr[4] ? ' · ' + pr[4] + ' failed' : ''}</span>`
          : '<span class="score t-none">No current score</span>' + (lt ? `<span class="sub">${lt[8]} ${plural(lt[8], 'report')} on file</span>` : '<span class="sub">No lab report yet</span>');
        let lr = '<span class="muted">None filed yet</span>';
        if (lt) {
          const t2 = [lt[5] && 'endotoxin', lt[6] && 'heavy metals', lt[7] && 'sterility'].filter(Boolean);
          lr = (lt[2] && +lt[2] !== +l[2] ? `<span class="sub">Tested on the ${lt[2]} ${esc(unit)} vial</span>` : '') +
            `<a class="dt" href="${B}/coa/?id=${lt[0]}" data-tip="${esc(lt[3])}">${lt[1] ? day(lt[1]) : 'No test date'}</a> · <span class="muted">${esc(lt[4] || c[1])}</span><span class="sub">${[lt[2] ? lt[2] + ' ' + unit + ' vial' : '', 'Quantity, purity' + (t2.length ? ', ' + t2.join(', ') : '')].filter(Boolean).join(' · ')}</span>`;
        }
        const buy = l[7] ? `<div class="buy"><div class="qty" role="group" aria-label="Quantity"><button type="button" class="q-m" aria-label="One fewer" disabled>${ico('minus')}</button><input class="q-n" type="text" inputmode="numeric" value="1" aria-label="Quantity" size="2"><button type="button" class="q-p" aria-label="One more">${ico('plus')}</button></div><button type="button" class="btn btn-pep btn-xs add" data-add="${esc(l[11])}" data-n="${esc(c[1])}" data-s="${esc(s[1])}" data-ss="${esc(s[0])}" data-z="${esc(l[2] + ' ' + unit + ' · ' + pack(l))}" data-p="${l[4]}"><span class="lbl">Add to cart</span></button></div>` : '<div class="buy"><span class="oos-l">Out of stock</span></div>';
        return `<tr style="--i:${Math.min(i, 12)}"><td class="c-sup"><a href="${B}/suppliers/${esc(s[0])}/"><b>${esc(s[1])}</b></a>${s[2] ? VBADGE : ''}${deal}</td><td>${l[2]} ${esc(unit)}</td><td>${price}</td><td>${esc(pack(l))}</td><td class="pmg">${per(pmg)}</td><td><span class="flags">${s[3].map(r => flag(r, WH[r])).join('')}</span></td><td class="c-ts">${ts}</td><td class="c-lr">${lr}</td><td class="c-buy">${buy}</td></tr>`;
      }).join('');
      em.hidden = rows.length > 0;
      $$('[data-cmp-unit]', cmp).forEach(x => x.textContent = unit);
      $$('[data-cmp-name]', cmp).forEach(x => x.textContent = c[1]);
      $('[data-cmp-link]', cmp).setAttribute('href', `${B}/compounds/${c[0]}/`);
      const u = new URL(location.href); u.searchParams.set('c', c[0]); history.replaceState(null, '', u);
    };
    selC.addEventListener('change', () => render(true)); selZ.addEventListener('change', () => render(false)); selW.addEventListener('change', () => render(false));
    if (pre) render(true);
  }

  /* ---------------------------------------------------------------- verify COA */
  const vf = $('[data-verify-form]');
  if (vf) {
    const inp = $('#vq', vf), fp = $('[data-fp]', vf), fpName = $('[data-fp-name]', vf), fpClear = $('[data-fp-clear]', vf), err = $('[data-verr]', vf), btn = $('[data-vbtn]', vf), out = $('[data-vout]');
    let file = null;
    const setErr = m => { err.textContent = m || ''; err.hidden = !m; };
    fp.addEventListener('change', () => {
      const f = fp.files[0]; setErr('');
      if (f && f.size > 20 * 1024 * 1024) { setErr('That file is over 20 MB. Choose a smaller PDF.'); fp.value = ''; return; }
      file = f || null; fpName.textContent = file ? file.name : 'Choose the PDF'; fpClear.hidden = !file;
    });
    fpClear.addEventListener('click', () => { fp.value = ''; file = null; fpName.textContent = 'Choose the PDF'; fpClear.hidden = true; });
    const find = (D, raw) => {
      const v = raw.trim(); if (!v) return null;
      const lv = v.toLowerCase();
      let m = /coa[\s_#-]*(\d{3,6})/i.exec(v) || /^(\d{5})$/.exec(v);
      if (m) { const r = D.r.find(r => r[0] === m[1].padStart(5, '0')); if (r) return r; }
      const r1 = D.r.find(r => r[14] && (r[14].toLowerCase() === lv || lv.startsWith(r[14].toLowerCase())));
      if (r1) return r1;
      const keys = D.r.filter(r => r[12]);
      const r2 = keys.find(r => r[12].toLowerCase() === lv) || keys.find(r => r[12].length >= 6 && lv.includes(r[12].toLowerCase()));
      if (r2) return r2;
      const tn = /tests\/(\d+)/.exec(v) || /^(\d{4,7})$/.exec(v);
      if (tn) { const r3 = D.r.find(r => testNo(r) === tn[1]); if (r3) return r3; }
      return null;
    };
    const readPdf = async f => {
      const buf = new Uint8Array(await f.arrayBuffer());
      const latin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
      const text = latin(buf); let extra = '', streams = 0, inflated = 0;
      if (!/^%PDF-/.test(text.slice(0, 1024))) return { text: '', notPdf: true };
      if ('DecompressionStream' in window) {
        const re = /stream\r?\n/g; let m;
        while ((m = re.exec(text)) && streams < 400) {
          const start = m.index + m[0].length, end = text.indexOf('endstream', start); if (end < 0) break;
          streams++;
          try {
            const chunk = buf.subarray(start, end);
            const ds = new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate'));
            const outb = new Uint8Array(await new Response(ds).arrayBuffer());
            extra += '\n' + latin(outb); inflated++;
          } catch (e) { /* not deflate, or truncated */ }
          re.lastIndex = end;
        }
      }
      return { text: text + extra, streams, inflated };
    };
    const verdict = (D, r) => {
      if (!r) return `<div class="verdict no"><h2>NOT ON RECORD</h2><p>Nothing on the record matches that.</p></div>
        <dl class="kvs"><div><dt>What to try</dt><dd>Check the link or key for typing errors, or open the report at the laboratory. A report that isn't on file here may still be genuine; it just hasn't been filed with KCompounds.</dd></div></dl>`;
      const s = D.s[r[1]], c = D.c[r[2]], tn = testNo(r);
      const chk = r[16] === 'confirmed' ? 'Found on the laboratory\'s own record.' : r[16] === 'not_found' ? 'Not found on the laboratory\'s own record.' : r[16] === 'unsupported' ? 'This laboratory has no public record to check.' : 'Not checked at the laboratory yet.';
      return `<div class="verdict"><h2>ON RECORD</h2><p>${esc(s[1])} · ${esc(c[1])} · ${esc(r[3])}</p></div>
        <dl class="kvs">
          <div><dt>Lab check</dt><dd>${chkChip(r[16])}${chk}</dd></div>
          <div><dt>On the record</dt><dd><span class="chip-s ok">On record</span>Filed with KCompounds for ${esc(s[1])}.</dd></div>
          <div><dt>Supplier</dt><dd><a href="${B}/suppliers/${esc(s[0])}/">${esc(s[1])}</a></dd></div>
          <div><dt>On the report</dt><dd>${onReport(r, c)}</dd></div>
          <div><dt>Compound</dt><dd><a href="${B}/compounds/${esc(c[0])}/">${esc(c[1])}</a></dd></div>
          <div><dt>Laboratory</dt><dd>${esc(r[3])}</dd></div>
          ${tn ? `<div><dt>Test number</dt><dd class="mono">${esc(tn)}</dd></div>` : ''}
          ${r[12] ? `<div><dt>Key</dt><dd class="mono">${esc(r[12])}</dd></div>` : ''}
          <div><dt>Result</dt><dd>${resultCell(r)}</dd></div>
          <div><dt>Record</dt><dd><a href="${B}/coa/?id=${r[0]}">COA ${r[0]}</a></dd></div>
          ${r[14] ? `<div><dt>At the laboratory</dt><dd><a href="${esc(r[14])}" target="_blank" rel="noopener nofollow">${esc(r[14].replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a></dd></div>` : ''}
        </dl><p class="vfoot">Filed with KCompounds. Open it at the laboratory to see the original.</p>`;
    };
    const run = async () => {
      setErr('');
      const v = inp.value.trim();
      if (!v && !file) { setErr('Enter a link, number or key, or choose a PDF.'); inp.focus(); return; }
      btn.disabled = true; rollLabel(btn, 'Checking the record');
      out.innerHTML = '<div class="verdict"><i class="sk w60 h44"></i><i class="sk w80" style="margin-top:14px"></i><i class="sk w70" style="margin-top:10px"></i></div>';
      try {
        const D = await load('coa');
        let r = v ? find(D, v) : null;
        if (!r && file) {
          const res = await readPdf(file);
          if (res.notPdf) { setErr('That file isn\'t a PDF.'); }
          else {
            const up = res.text;
            const urls = up.match(/https?:\/\/[^\s)<>"']+/g) || [];
            for (const u of urls) { r = find(D, u); if (r) break; }
            if (!r) { const ks = D.r.filter(x => x[12] && x[12].length >= 6); r = ks.find(x => up.includes(x[12])) || null; }
            if (!r) setErr(res.inflated ? 'No report key or verification link could be read from this PDF. Its text may be drawn as an image. Type the key or paste the link instead.'
              : 'This PDF\'s text is compressed in a way your browser can\'t read here, so no key was found. Type the key or paste the verification link instead.');
          }
        }
        out.innerHTML = verdict(D, r);
        rollLabel(btn, r ? 'Checked' : 'Try again');
      } catch (e) { out.innerHTML = '<p class="empty">The record could not be loaded. Try again.</p>'; rollLabel(btn, 'Try again'); }
      btn.disabled = false;
      setTimeout(() => rollLabel(btn, 'Check the record'), 2200);
    };
    vf.addEventListener('submit', e => { e.preventDefault(); run(); });
    document.addEventListener('click', e => { const ex = e.target.closest('[data-vex]'); if (ex) { inp.value = ex.dataset.vex; run(); } });
    const pre = new URLSearchParams(location.search).get('q'); if (pre) { inp.value = pre; run(); }
  }

  /* ---------------------------------------------------------------- COA page (/coa/?id=) */
  const coaBox = $('[data-coa]');
  if (coaBox) {
    const id = (new URLSearchParams(location.search).get('id') || '').replace(/\D/g, '').padStart(5, '0');
    load('coa').then(D => {
      const r = D.r.find(x => x[0] === id);
      const crumbCur = $('.crumbs [aria-current]');
      if (!r) { coaBox.innerHTML = `<h1>Not on the record</h1><p class="muted" style="margin-top:12px">There is no COA ${esc(id)} on file. <a href="${B}/verify-coa/"><u>Check a report on Verify COA</u></a></p>`; return; }
      const s = D.s[r[1]], c = D.c[r[2]], tn = testNo(r);
      document.title = `COA ${r[0]} · ${c[1]} · KCompounds`;
      if (crumbCur) crumbCur.textContent = 'COA ' + r[0];
      const host = r[14] ? r[14].replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : '';
      const kv = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
      coaBox.innerHTML = `<div class="ph-row" style="margin-top:0"><div><div class="coa-h"><h1>COA ${r[0]}</h1>${chkChip(r[16])}</div>
          <p class="coa-sub"><a href="${B}/compounds/${esc(c[0])}/">${esc(c[1])}</a> · from <a href="${B}/suppliers/${esc(s[0])}/">${esc(s[1])}</a></p></div>
          <div class="coa-act">${r[14] ? `<a class="btn btn-ghost btn-sm" href="${esc(r[14])}" target="_blank" rel="noopener nofollow">Check it at the lab ${ico('external')}</a>` : ''}<button type="button" class="ib ib-b" data-coa-copy data-tip="Copy link" aria-label="Copy link">${ico('link')}</button></div></div>
        <dl class="idstats four"><div><dt>Laboratory</dt><dd><b style="font-size:20px;line-height:28px">${esc(r[3])}</b></dd></div><div><dt>Test number</dt><dd><b style="font-size:20px;line-height:28px">${esc(tn || '—')}</b></dd></div><div><dt>Key</dt><dd><b class="mono" style="font-size:18px;line-height:28px">${esc(r[12] || '—')}</b></dd></div><div><dt>Tested</dt><dd><b style="font-size:20px;line-height:28px">${r[4] ? day(r[4]) : 'No date'}</b></dd></div></dl>
        <div class="coa-cols">
          <section><h2>The report</h2><dl class="kvs">${kv('On the report', onReport(r, c))}${kv('Laboratory', esc(r[3]))}${kv('Test number', tn ? `<span class="mono">${esc(tn)}</span>` : '')}${kv('Key', r[12] ? `<span class="mono">${esc(r[12])}</span>` : '')}
            ${kv('Measured', r[7] != null ? `${r[7]} ${esc(c[2])}${r[6] ? ` of ${r[6]} ${esc(c[2])} on the label` : ''}` : '')}${kv('Purity', r[5] != null ? r[5] + '%' : '')}${kv('Vials tested', r[15])}
            ${kv('Endotoxin', r[9] ? 'Tested, passed' : '')}${kv('Heavy metals', r[10] ? 'Tested' : '')}${kv('Sterility', r[11] ? 'Tested' : '')}${kv('Result', resultCell(r))}
            ${kv('Counts', { full: 'In full toward the Testing Score', half: 'Half toward the Testing Score', none: 'Not toward the Testing Score' }[r[17]] || 'Not counted yet')}</dl>
            ${r[14] ? `<p class="vfoot">Read from the report on ${esc(host)}. <a class="btn btn-ghost btn-sm" style="margin-top:12px" href="${esc(r[14])}" target="_blank" rel="noopener nofollow">Open it at ${esc(r[3])} ${ico('external')}</a></p>` : ''}</section>
          <section><h2>On the record</h2><dl class="kvs">${kv('Record', 'COA ' + r[0])}${kv('Supplier', `<a href="${B}/suppliers/${esc(s[0])}/">${esc(s[1])}</a>`)}${kv('Compound', `<a href="${B}/compounds/${esc(c[0])}/">${esc(c[1])}</a>`)}
            ${kv('Permanent address', `<span class="mono" style="font-size:12px">${esc(location.origin + B + '/coa/?id=' + r[0])}</span>`)}${kv('At the laboratory', r[14] ? `<a href="${esc(r[14])}" target="_blank" rel="noopener nofollow">${esc(host)}</a>` : '')}${kv('Lab check', chkChip(r[16]))}</dl></section>
        </div>`;
      $('[data-coa-copy]', coaBox).onclick = async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied', location.href); } catch (e) { toast('Copy the link', location.href); } };
    }).catch(() => { coaBox.innerHTML = '<p class="empty">The record could not be loaded.</p>'; });
  }

  /* ---------------------------------------------------------------- contact form (sends nothing) */
  const cf = $('[data-contact]');
  if (cf) cf.addEventListener('submit', e => {
    e.preventDefault(); const b = $('button[type=submit]', cf);
    rollLabel(b, 'Sending'); setTimeout(() => { rollLabel(b, 'Send the message'); toast('Preview', 'This form sends nothing. On kcompounds.com it goes to the team.'); $$('input,textarea', cf).forEach(i => i.value = ''); }, 500);
  });
})();

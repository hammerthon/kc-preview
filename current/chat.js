/* KCompounds identical rebuild: the "Ask the record" chat, as a preview.
   Answers come from a small rules engine over /data/chat.json in the browser.
   No language model, no network calls beyond that one file, nothing is sent anywhere. */
(() => {
  'use strict';
  const K = window.KC; if (!K) return;
  const { $, $$, B, esc, store, money, per, day, plural, norm, load, ico, CN } = K;
  const root = $('[data-chat]'); if (!root) return;
  const QUOTA = 5, HK = 'kc-chats-v1' + B, QK = 'kc-chat-used-v1' + B;
  const log = $('[data-ch-log]'), form = $('[data-ch-form]'), ta = $('#ch-q', form), quotaEl = $('[data-ch-quota]'), hist = $('[data-ch-hist]');
  const titleEl = $('[data-ch-title]'), dateEl = $('[data-ch-date]'), emptyEl = $('[data-ch-empty]'), side = $('[data-ch-side]');
  const ICO = {
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
    up: '<path d="M7 10.5v9H4.5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Zm0 0 4-7a2 2 0 0 1 2 2V9h5.6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.4 20H7"/>',
    down: '<path d="M17 13.5v-9h2.5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1Zm0 0-4 7a2 2 0 0 1-2-2V15H5.4a2 2 0 0 1-2.3-2.3l1.2-7A2 2 0 0 1 6.6 4H17"/>',
    again: '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>', caret: '<path d="m9 6 6 6-6 6"/>', dots: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
    sort: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/>'
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
  const FAV = '<span class="fav"><svg viewBox="0 0 22 24" aria-hidden="true"><path d="M1 1.5h5.6v8.2L13.8 1.5h7L12 11.4 21.4 22.5h-7.2L8.4 15.6l-1.8 2v4.9H1Z" fill="currentColor"/></svg></span>';
  let chats = store.get(HK, []), cur = null, newestFirst = true;
  const used = () => store.get(QK, 0);
  const left = () => Math.max(0, QUOTA - used());
  const save = () => store.set(HK, chats.slice(0, 50));
  const uid = () => Math.random().toString(36).slice(2, 12);

  /* ------------------------------------------------------------ the answer engine */
  const compact = s => norm(s).replace(/[^a-z0-9]+/g, '');
  const ALIAS = { us: 'US', usa: 'US', 'u.s.': 'US', 'u.s': 'US', america: 'US', 'the states': 'US', uk: 'GB', britain: 'GB', 'great britain': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', eu: 'EU', europe: 'EU', 'european union': 'EU', holland: 'NL', aus: 'AU', oz: 'AU', prc: 'CN', 'mainland china': 'CN' };
  const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
  const NAME2CC = {}; Object.entries(CN).forEach(([cc, n]) => { NAME2CC[norm(n)] = cc; });
  const findCountry = q => {
    const n = ' ' + norm(q).replace(/[?!.,;:]/g, ' ') + ' ';
    if (/\bmy country\b|\bwhere i live\b|\bto me\b/.test(n)) return store.get('kc-ship-to', 'US') || 'US';
    let best = null;
    Object.entries(NAME2CC).forEach(([name, cc]) => { if (n.includes(' ' + name + ' ') && (!best || name.length > best[0].length)) best = [name, cc]; });
    if (best) return best[1];
    for (const [a, cc] of Object.entries(ALIAS)) if (n.includes(' ' + a + ' ')) return cc;
    return null;
  };
  const findCompound = (D, q) => {
    const cq = compact(q), wq = ' ' + norm(q).replace(/[^a-z0-9+]+/g, ' ') + ' ';
    let best = null;
    D.c.forEach((c, i) => {
      [c.name].concat(c.alias || []).forEach(nm => {
        const k = compact(nm); if (k.length < 3) return;
        const hit = k.length <= 4 ? wq.includes(' ' + norm(nm).replace(/[^a-z0-9+]+/g, ' ').trim() + ' ') : cq.includes(k);
        if (hit && (!best || k.length > best[1] || (k.length === best[1] && D.c[best[0]].rep < c.rep))) best = [i, k.length];
      });
    });
    return best ? best[0] : -1;
  };
  const findSupplier = (D, q) => {
    const cq = compact(q); let best = null;
    D.s.forEach((s, i) => {
      [s.name].concat((s.aka || '').split(',').map(x => x.trim()).filter(Boolean)).forEach(nm => {
        const k = compact(nm); if (k.length < 4) return;
        if (cq.includes(k) && (!best || k.length > best[1])) best = [i, k.length];
      });
    });
    return best ? best[0] : -1;
  };
  const regionOf = name => ({ 'United States': 'US', China: 'CN', 'United Kingdom': 'GB', Canada: 'CA', Australia: 'AU', Germany: 'DE', Estonia: 'EE', 'Hong Kong': 'HK', Netherlands: 'NL' }[name] || '');
  const list = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];

  const answer = (D, q) => {
    const src = [];
    const cite = (t, href) => { let i = src.findIndex(s => s.href === href); if (i < 0) { src.push({ t, href }); i = src.length - 1; } return `<a class="cite" href="${B}${href}" data-tip="${esc(t)}">${i + 1}</a>`; };
    const supCite = i => cite(D.s[i].name, `/suppliers/${D.s[i].slug}/`);
    const sup = i => `<b>${esc(D.s[i].name)}</b>`;
    const n = norm(q), ci = findCompound(D, q), si = findSupplier(D, q), cc = findCountry(q);
    const year = (D.at || '').slice(0, 4);
    const steps = [];
    let html = '', fups = [], kind = 'fallback';
    const has = re => re.test(n);

    if (has(/\bfail|didn'?t pass|did not pass|failing/)) {
      kind = 'fails';
      const thisYear = has(/this year|in 20\d\d|recent/);
      let F = D.f.filter(f => !thisYear || (f[4] || '').startsWith(year));
      if (ci >= 0) F = F.filter(f => f[2] === ci);
      if (si >= 0) F = F.filter(f => f[1] === si);
      steps.push(`Read the question as: lab reports that did not pass${thisYear ? ` in ${year}` : ''}${ci >= 0 ? ' for ' + D.c[ci].name : ''}${si >= 0 ? ' from ' + D.s[si].name : ''}.`, `Checked ${D.total.toLocaleString('en-US')} lab reports on the record.`);
      const by = {}; F.forEach(f => (by[f[1]] = by[f[1]] || []).push(f));
      const ids = Object.keys(by).map(Number).sort((a, b) => by[b].length - by[a].length);
      if (!ids.length) html = `<p>No lab report on the record${ci >= 0 ? ` for <b>${esc(D.c[ci].name)}</b>` : ''}${si >= 0 ? ` from ${sup(si)}` : ''} is marked as failed${thisYear ? ` in ${year}` : ''}.</p>`;
      else {
        const tot = F.length;
        html = `<p><b>${ids.length} ${plural(ids.length, 'supplier')}</b> ${ids.length === 1 ? 'has' : 'have'} lab reports that did not pass${thisYear ? ` dated ${year}` : ''}, ${tot} in all:</p><ul>` + ids.map(i => {
          const fs = by[i].slice().sort((a, b) => (b[4] || '').localeCompare(a[4] || '')), f = fs[0];
          return `<li>${sup(i)}: ${fs.length} ${plural(fs.length, 'report')}; the latest is ${esc(D.c[f[2]].name)}, tested ${f[4] ? day(f[4]) : 'with no date'} by ${esc(f[3])} ${cite('COA ' + f[0], '/coa/?id=' + f[0])} ${supCite(i)}</li>`;
        }).join('') + '</ul><p>Failed results stay on the supplier\'s record next to its other reports.</p>';
      }
      fups = ['Which suppliers have checked lab reports?', 'How is a supplier\'s Testing Score worked out?'];
    } else if (ci >= 0 && has(/least|cheap|lowest|low price|best price|price per|per mg|cost|price/)) {
      kind = 'cheap';
      const c = D.c[ci], L = D.l.filter(l => l[0] === ci).sort((a, b) => a[5] - b[5]);
      steps.push(`Read the question as: the lowest price per ${c.unit} for ${c.name}.`, `Compared ${L.length} in-stock ${plural(L.length, 'price')} from ${new Set(L.map(l => l[1])).size} suppliers.`, 'Sorted by price per ' + c.unit + '.');
      if (!L.length) html = `<p>No supplier has <b>${esc(c.name)}</b> in stock on the record right now ${cite(c.name, `/compounds/${c.slug}/`)}.</p>`;
      else {
        const seen = new Set(), top = L.filter(l => !seen.has(l[1]) && seen.add(l[1])).slice(0, 5), l0 = top[0];
        const pk = l => l[3] === 1 ? 'single vial' : `${l[3]}-vial kit`;
        html = `<p>The lowest price per ${esc(c.unit)} for <b>${esc(c.name)}</b> in stock is <b>${per(l0[5])} / ${esc(c.unit)}</b>, from ${sup(l0[1])}: ${l0[2]} ${esc(c.unit)}, ${pk(l0)}, ${money(l0[4])} ${supCite(l0[1])}.</p>`;
        if (top.length > 1) html += `<p>The next cheapest, one price per supplier:</p><ul>` + top.slice(1).map(l => `<li>${sup(l[1])}: ${per(l[5])} / ${esc(c.unit)} (${l[2]} ${esc(c.unit)}, ${pk(l)}, ${money(l[4])}) ${supCite(l[1])}</li>`).join('') + '</ul>';
        html += `<p>These are the suppliers' own prices for delivery to the United States, before shipping. Every price is on the compound's page ${cite(c.name + ' prices', `/compounds/${c.slug}/`)}.</p>`;
      }
      fups = [`Who has lab reports for ${c.name}?`, `Which labs have tested ${c.name}?`];
    } else if (has(/ships? from|shipping from|warehouse|dispatch(es|ed)? from|sends? from/) && cc) {
      kind = 'from';
      const want = cc === 'EU' ? EU : [cc];
      const ids = D.s.map((s, i) => i).filter(i => D.s[i].from_.some(f => want.includes(regionOf(f))));
      const cname = cc === 'EU' ? 'the European Union' : (cc === 'US' ? 'the United States' : cc === 'GB' ? 'the United Kingdom' : CN[cc] || cc);
      steps.push(`Read the question as: suppliers with a warehouse in ${cname}.`, `Checked where each of ${D.s.length} suppliers ships from.`);
      html = ids.length ? `<p><b>${ids.length} ${plural(ids.length, 'supplier')}</b> ${ids.length === 1 ? 'ships' : 'ship'} from ${esc(cname)}:</p><ul>` + ids.map(i => `<li>${sup(i)}: ships from ${esc(list(D.s[i].from_))}; based in ${esc(list(D.s[i].based))} ${supCite(i)}</li>`).join('') + '</ul>'
        : `<p>No supplier on the record ships from ${esc(cname)}.</p>`;
      fups = ['Which suppliers have checked lab reports?', 'How do I verify a COA?'];
    } else if (has(/deliver|ships? to|shipping to|send to|post to|ship (it )?to/) && (cc || has(/my country/))) {
      kind = 'to';
      const code = cc || 'US', cname = code === 'US' ? 'the United States' : code === 'GB' ? 'the United Kingdom' : CN[code] || code;
      steps.push(`Read the question as: suppliers that deliver to ${cname}.`);
      if (code === 'US') {
        const ids = D.s.map((s, i) => i).filter(i => D.s[i].us != null).sort((a, b) => D.s[a].us - D.s[b].us);
        const no = D.s.map((s, i) => i).filter(i => D.s[i].us == null);
        steps.push('Read each supplier\'s United States shipping rate.');
        html = `<p><b>${ids.length} suppliers</b> have a shipping rate to the United States on file, cheapest first:</p><ul>` + ids.map(i => `<li>${sup(i)}: ${money(D.s[i].us)} per order${D.s[i].dmax ? `, ${D.s[i].dmin} to ${D.s[i].dmax} days` : ''} ${supCite(i)}</li>`).join('') + '</ul>' +
          (no.length ? `<p>${no.map(i => sup(i)).join(' and ')} ${no.length === 1 ? 'has' : 'have'} no United States rate on file.</p>` : '');
      } else {
        const ids = D.s.map((s, i) => i).filter(i => D.s[i].to_n).sort((a, b) => D.s[b].to_n - D.s[a].to_n).slice(0, 6);
        steps.push('Looked for per-country delivery lists in this preview\'s snapshot: it only holds the number of countries each supplier delivers to.');
        html = `<p>This preview's data snapshot doesn't say which countries each supplier delivers to, only how many, so I can't confirm delivery to ${esc(cname)}. kcompounds.com answers this per country.</p><p>The suppliers that deliver most widely:</p><ul>` +
          ids.map(i => `<li>${sup(i)}: delivers to ${D.s[i].to_n} ${plural(D.s[i].to_n, 'country', 'countries')} ${supCite(i)}</li>`).join('') + '</ul>';
      }
      fups = ['Which suppliers ship from the United States?', 'Which suppliers failed lab testing this year?'];
    } else if (ci >= 0 && has(/\blab(s|oratory|oratories)?\b/) && has(/test|which|what|who/) && !has(/reports? for/)) {
      kind = 'labs-c';
      const c = D.c[ci];
      steps.push(`Read the question as: laboratories that have tested ${c.name}.`, `Read ${c.rep} lab ${plural(c.rep, 'report')} for it.`);
      html = c.lab_n.length ? `<p><b>${esc(c.name)}</b> has been tested by <b>${c.lab_n.length} ${plural(c.lab_n.length, 'laboratory', 'laboratories')}</b>, across ${c.rep} lab ${plural(c.rep, 'report')} ${cite(c.name + ' lab reports', `/compounds/${c.slug}/#lab-reports`)}:</p><ul>` +
        c.lab_n.slice(0, 10).map(([lab, k]) => `<li><b>${esc(lab)}</b>: ${k} ${plural(k, 'report')}</li>`).join('') + '</ul>' + (c.lab_n.length > 10 ? `<p>And ${c.lab_n.length - 10} more.</p>` : '')
        : `<p>No laboratory report for <b>${esc(c.name)}</b> is on the record yet ${cite(c.name, `/compounds/${c.slug}/`)}.</p>`;
      fups = [`Who sells ${c.name} for the least per mg?`, 'How do I verify a COA?'];
    } else if (ci >= 0 && has(/reports?|coa|tested|test result|results/)) {
      kind = 'reports-c';
      const c = D.c[ci];
      steps.push(`Read the question as: suppliers with lab reports for ${c.name}.`, `Counted ${c.rep} ${plural(c.rep, 'report')} on the record.`);
      html = c.bys.length ? `<p><b>${c.bys.length} ${plural(c.bys.length, 'supplier')}</b> ${c.bys.length === 1 ? 'has' : 'have'} filed lab reports for <b>${esc(c.name)}</b>, ${c.rep} in all ${cite(c.name + ' lab reports', `/compounds/${c.slug}/#lab-reports`)}:</p><ul>` +
        c.bys.map(([i, k]) => `<li>${sup(i)}: ${k} ${plural(k, 'report')} ${supCite(i)}</li>`).join('') + '</ul>'
        : `<p>No lab report for <b>${esc(c.name)}</b> has been filed yet ${cite(c.name, `/compounds/${c.slug}/`)}.</p>`;
      fups = [`Which labs have tested ${c.name}?`, `Who sells ${c.name} for the least per mg?`];
    } else if (has(/laborator|\blabs\b/) && !has(/score/)) {
      kind = 'labs';
      steps.push('Read the question as: the laboratories behind the reports on file.', `Counted ${D.total.toLocaleString('en-US')} reports by laboratory.`);
      html = `<p>The ${D.total.toLocaleString('en-US')} lab reports on file come from <b>${D.labs.length} laboratories</b> ${cite('Verify COA', '/verify-coa/')}:</p><ul>` + D.labs.map(([lab, k]) => `<li><b>${esc(lab)}</b>: ${k.toLocaleString('en-US')} ${plural(k, 'report')}</li>`).join('') + '</ul>';
      fups = ['How do I verify a COA?', 'Which suppliers have checked lab reports?'];
    } else if (has(/testing score|score/) && has(/how|work|calculat|worked out|mean|what is/)) {
      kind = 'score';
      steps.push('Read the question as: how the Testing Score is worked out.');
      html = `<p>A Testing Score comes from lab reports, by fixed rules ${cite('Testing Score Methodology', '/testing-score-methodology/')}:</p><ul><li>Each product gets a score from its reports: what the laboratory measured against the label, and which extra tests were run.</li><li>A supplier's score is the average of its tested products, plus a bonus for how much of its range has a passing test.</li><li>A test counts for 180 days, and a report from the supplier's own factory counts half.</li><li>Failed results stay on the record and count.</li></ul><p>The full method, with every setting, is on the methodology page.</p>`;
      fups = ['Which suppliers failed lab testing this year?', 'Which suppliers have checked lab reports?'];
    } else if (has(/verify|check (a|my|the|this) (coa|report|certificate)|fake coa|is (my|this) coa/)) {
      kind = 'verify';
      steps.push('Read the question as: how to check a certificate of analysis.');
      html = `<p>Open <b>Verify COA</b> and paste the laboratory's verification link, the report number or the key printed on the certificate, or choose the PDF; it's read in your browser ${cite('Verify COA', '/verify-coa/')}.</p><p>The result keeps three things apart: whether the report is on the record, whether the laboratory's own page confirms it, and who filed it.</p>`;
      fups = ['Which laboratories issued the reports on file?', 'Which suppliers have checked lab reports?'];
    } else if (has(/checked|verified/) && has(/report|coa/)) {
      kind = 'checked';
      const ids = D.s.map((s, i) => i).filter(i => D.s[i].checked).sort((a, b) => D.s[b].checked - D.s[a].checked);
      steps.push('Read the question as: suppliers whose reports were found on the laboratory\'s own page.');
      html = `<p><b>${ids.length} suppliers</b> have lab reports checked at the laboratory, most first:</p><ul>` + ids.map(i => `<li>${sup(i)}: ${D.s[i].checked.toLocaleString('en-US')} of ${D.s[i].reports.toLocaleString('en-US')} reports checked ${supCite(i)}</li>`).join('') + '</ul>';
      fups = ['How do I verify a COA?', 'Which suppliers failed lab testing this year?'];
    } else if (si >= 0) {
      kind = 'supplier';
      const s = D.s[si];
      steps.push(`Read the question as: about ${s.name}.`, 'Read its record.');
      html = `<p>${sup(si)} has a Testing Score of <b>${s.score == null ? 'none yet' : s.score + '/100'}</b>, with ${s.reports.toLocaleString('en-US')} lab ${plural(s.reports, 'report')} on file across ${s.comps} compounds ${supCite(si)}.</p><ul><li>Ships from ${esc(list(s.from_))}; based in ${esc(list(s.based))}.</li>` +
        (s.dmax ? `<li>Delivery in ${s.dmin} to ${s.dmax} days${s.us != null ? `; ${money(s.us)} per order to the United States` : ''}.</li>` : '') +
        (s.latest[0] ? `<li>Latest lab report: ${day(s.latest[0])}, ${esc(s.latest[1])}.</li>` : '') + `<li>${s.checked.toLocaleString('en-US')} of its reports were found on the laboratory's own page.</li></ul>`;
      fups = [`Which suppliers failed lab testing this year?`, 'Which suppliers ship from the United States?'];
    } else if (ci >= 0) {
      kind = 'compound';
      const c = D.c[ci], L = D.l.filter(l => l[0] === ci).sort((a, b) => a[5] - b[5]);
      steps.push(`Read the question as: about ${c.name}.`, 'Read its prices and lab reports.');
      html = `<p><b>${esc(c.name)}</b>: ${c.sup} ${plural(c.sup, 'supplier')} sell or have tested it, with ${c.rep} lab ${plural(c.rep, 'report')} from ${c.labs.length} ${plural(c.labs.length, 'laboratory', 'laboratories')} ${cite(c.name, `/compounds/${c.slug}/`)}.</p>` +
        (L.length ? `<p>In stock from <b>${per(L[0][5])} / ${esc(c.unit)}</b> at ${sup(L[0][1])} ${supCite(L[0][1])}.</p>` : '<p>No supplier has it in stock right now.</p>');
      fups = [`Who sells ${c.name} for the least per mg?`, `Who has lab reports for ${c.name}?`];
    } else {
      steps.push('Looked for a supplier, compound, country or lab report in the question and found none on the record.');
      html = `<p>I can only answer questions about the record: suppliers, compounds, prices and lab reports on KCompounds. Ask about one of them, for example who sells a compound for the least per mg, or which suppliers ship from a country.</p>`;
      fups = ['Who sells Retatrutide for the least per mg?', 'Which suppliers ship from the United States?'];
    }
    return { html, src, fups, steps, kind };
  };

  /* ------------------------------------------------------------ rendering */
  const plain = html => { const d = document.createElement('div'); d.innerHTML = html.replace(/<a class="cite"[^>]*>(\d+)<\/a>/g, '[$1]'); return d.innerText.trim(); };
  const msgHTML = (m, idx) => {
    const qh = `<div class="msg-q"><button type="button" class="ib" data-cpq="${idx}" aria-label="Copy the question" data-tip="Copy">${ic('copy')}</button><div class="bub">${esc(m.q)}</div></div>`;
    if (m.limit) return qh + `<div class="msg-a"><div class="lim">You've used your ${QUOTA} questions as a visitor. <a href="${B}/sign-in/#create" data-signin="create"><u>Sign up for forty a day</u></a>.</div></div>`;
    const a = m.a; if (!a) return qh;
    const shown = a.src.slice(0, 3), more = a.src.length - shown.length;
    const card = (s, i) => `<a class="src" href="${B}${s.href}">${FAV}<span class="n">${i + 1}</span><span class="t">${esc(s.t)}</span></a>`;
    return qh + `<div class="msg-a" data-mi="${idx}">
      <details><summary class="think">${ic('caret')}Thought for ${m.secs}s</summary><ul class="think-b">${a.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul></details>
      <div class="ans">${a.html}</div>
      <div class="acts"><button type="button" class="ib" data-act="copy" aria-label="Copy" data-tip="Copy">${ic('copy')}</button><button type="button" class="ib" data-act="again" aria-label="Ask again" data-tip="Ask again">${ic('again')}</button><button type="button" class="ib" data-act="good" aria-pressed="${m.fb === 'good'}" aria-label="Good" data-tip="Good">${ic('up')}</button><button type="button" class="ib" data-act="wrong" aria-pressed="${m.fb === 'wrong'}" aria-label="Wrong" data-tip="Wrong">${ic('down')}</button></div>
      ${a.src.length ? `<div class="srcs"><div class="srcs-h"><span>${a.src.length} ${plural(a.src.length, 'source')} · ${m.ms}s</span>${more > 0 ? `<button type="button" class="linkish" data-allsrc>Show all ${a.src.length}</button>` : ''}</div>
        <div class="srcs-l">${shown.map(card).join('')}${more > 0 ? `<span class="src-more" data-moresrc>+${more} more · ${a.src.slice(3).every(s => s.href.startsWith('/suppliers/')) ? 'supplier page' : 'pages on the record'}</span>` : ''}</div>
        <div class="srcs-l" data-srcall hidden>${a.src.slice(3).map((s, i) => card(s, i + 3)).join('')}</div></div>` : ''}
      <div class="fups">${a.fups.map(f => `<button type="button" class="chip" data-ch-ask="${esc(f)}">${esc(f)}</button>`).join('')}</div></div>`;
  };
  const paintQuota = () => {
    const l = left();
    quotaEl.innerHTML = l ? `${l} of ${QUOTA} questions left as a visitor · <a href="${B}/sign-in/#create" data-signin="create"><u>Sign up for forty a day</u></a>`
      : `No questions left as a visitor · <a href="${B}/sign-in/#create" data-signin="create"><u>Sign up for forty a day</u></a>`;
    ta.disabled = !l; ta.placeholder = l ? 'Ask about a supplier, a batch or a compound' : 'Sign up to keep asking';
  };
  const paintHist = () => {
    const q = norm(($('[data-ch-q]', side) || {}).value || '').trim();
    const today = new Date().toDateString();
    const items = chats.filter(c => !q || norm(c.title).includes(q)).sort((a, b) => newestFirst ? b.at - a.at : a.at - b.at);
    const groupsOf = { Today: [], Earlier: [] };
    items.forEach(c => groupsOf[new Date(c.at).toDateString() === today ? 'Today' : 'Earlier'].push(c));
    hist.innerHTML = Object.entries(groupsOf).filter(([, v]) => v.length).map(([g, v], gi) => `<div class="chs-g"><span>${g}</span>${gi === 0 ? `<button type="button" class="ib" data-ch-sort aria-label="Sort and filter" data-tip="${newestFirst ? 'Newest first' : 'Oldest first'}" style="width:26px;height:26px">${ic('sort')}</button>` : ''}</div>` +
      v.map(c => `<div class="chs-c${cur && cur.id === c.id ? ' on' : ''}"><a href="${B}/chat/?c=${c.id}" data-open="${c.id}">${esc(c.title)}</a><button type="button" class="ib" data-del="${c.id}" aria-label="More: delete this chat" data-tip="Delete">${ic('dots')}</button></div>`).join('')).join('') ||
      `<p class="muted" style="font-size:13px;padding:8px 10px">${q ? 'No chats match.' : 'Your chats stay in this browser.'}</p>`;
  };
  const paint = () => {
    emptyEl.hidden = !!(cur && cur.msgs.length);
    $$('.msg-q, .msg-a, .thinking', log).forEach(x => x.remove());
    if (cur) {
      log.insertAdjacentHTML('beforeend', cur.msgs.map(msgHTML).join(''));
      titleEl.textContent = cur.title; dateEl.textContent = day(new Date(cur.at).toISOString());
      document.title = cur.title + ' · KCompounds';
    } else { titleEl.textContent = 'New chat'; document.title = 'Chat · KCompounds'; }
    paintHist(); paintQuota();
  };
  const scrollEnd = () => { log.scrollTop = log.scrollHeight; };
  const setURL = () => { const u = new URL(location.href); u.search = cur ? '?c=' + cur.id : ''; history.replaceState(null, '', u); };

  const ask = async (q, reuse) => {
    q = (q || '').trim().slice(0, 400); if (!q) return;
    if (!cur) { cur = { id: uid(), title: q.length > 60 ? q.slice(0, 57) + '…' : q, at: Date.now(), msgs: [] }; chats.unshift(cur); }
    const m = reuse || { q }; if (!reuse) cur.msgs.push(m);
    if (!left()) { m.limit = true; save(); paint(); setURL(); scrollEnd(); return; }
    store.set(QK, used() + 1);
    m.a = null; m.limit = false; save(); paint(); setURL();
    const think = document.createElement('div'); think.className = 'thinking';
    think.innerHTML = '<span>Thinking</span><i class="sk"></i>';
    const host = reuse ? $(`.msg-a[data-mi="${cur.msgs.indexOf(m)}"]`, log) : null;
    if (host) host.replaceWith(think); else log.appendChild(think);
    scrollEnd();
    const t0 = performance.now();
    let D; try { D = await load('chat'); } catch (e) { think.innerHTML = '<p class="muted">The record could not be loaded. Try again.</p>'; return; }
    const res = answer(D, q);
    const wait = K.RM.matches ? 300 : 900 + Math.min(1600, res.src.length * 120) + Math.random() * 500;
    await new Promise(r => setTimeout(r, Math.max(0, wait - (performance.now() - t0))));
    const el = performance.now() - t0;
    m.a = res; m.secs = Math.max(1, Math.round(el / 1000)); m.ms = (el / 1000).toFixed(1);
    save(); paint(); scrollEnd();
  };

  /* ------------------------------------------------------------ events */
  form.addEventListener('submit', e => { e.preventDefault(); const v = ta.value; ta.value = ''; ta.style.height = ''; ask(v); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); } });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(200, ta.scrollHeight) + 'px'; });
  root.addEventListener('click', async e => {
    const t = e.target;
    const askB = t.closest('[data-ch-ask]'); if (askB) { ask(askB.dataset.chAsk); return; }
    const act = t.closest('[data-act]');
    if (act) {
      const mi = +act.closest('[data-mi]').dataset.mi, m = cur.msgs[mi];
      if (act.dataset.act === 'copy') { try { await navigator.clipboard.writeText(plain(m.a.html)); K.toast('Copied', 'The answer is on your clipboard.'); } catch (err) { K.toast('Could not copy', 'Select the text instead.'); } }
      else if (act.dataset.act === 'again') ask(m.q, m);
      else { m.fb = m.fb === act.dataset.act ? null : act.dataset.act; save(); paint(); if (m.fb) K.toast('Thanks', 'In this preview your feedback stays in this browser.'); }
      return;
    }
    const cq = t.closest('[data-cpq]'); if (cq) { try { await navigator.clipboard.writeText(cur.msgs[+cq.dataset.cpq].q); K.toast('Copied', 'The question is on your clipboard.'); } catch (err) { } return; }
    const all = t.closest('[data-allsrc]'); if (all) { const box = all.closest('.srcs'); const h = $('[data-srcall]', box); h.hidden = !h.hidden; const mo = $('[data-moresrc]', box); if (mo) mo.hidden = !h.hidden; all.textContent = h.hidden ? all.textContent.replace('Show fewer', 'Show all') : 'Show fewer'; if (h.hidden) all.textContent = `Show all ${$$('.src', box).length}`; return; }
    const op = t.closest('[data-open]'); if (op) { e.preventDefault(); cur = chats.find(c => c.id === op.dataset.open) || null; paint(); setURL(); scrollEnd(); root.classList.remove('side-open'); return; }
    const del = t.closest('[data-del]'); if (del) { chats = chats.filter(c => c.id !== del.dataset.del); if (cur && cur.id === del.dataset.del) cur = null; save(); paint(); setURL(); K.toast('Chat deleted', 'It was only stored in this browser.'); return; }
    if (t.closest('[data-ch-sort]')) { newestFirst = !newestFirst; paintHist(); return; }
    if (t.closest('[data-ch-new]')) { cur = null; paint(); setURL(); ta.focus(); root.classList.remove('side-open'); return; }
    if (t.closest('[data-ch-collapse]')) { if (innerWidth < 1024) root.classList.toggle('side-open'); else root.classList.toggle('collapsed'); }
  });
  const hq = $('[data-ch-q]', side); if (hq) hq.addEventListener('input', paintHist);

  /* ------------------------------------------------------------ start */
  const params = new URLSearchParams(location.search);
  const q0 = params.get('q'), c0 = params.get('c');
  if (c0) cur = chats.find(c => c.id === c0) || null;
  paint();
  if (q0) { cur = null; ask(q0); }
  else if (cur) scrollEnd();
})();

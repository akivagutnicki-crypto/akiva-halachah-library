/* The Elucidated Talmud Bavli: Akiva Publishing's edition of the Gemara line by line. Each line has its background, its shakla
   v'tarya, the words phrase by phrase, an elucidation, its Rashi, Tosafos and halachah, and a footnote; each amud opens with an
   overview and closes with its maskana and its halachah l'ma'aseh. The lines are the Gemara's own lines in this library, so the
   section is tied, both ways, to the plain Gemara, Rashi and Tosafos. Data: data/etb (tools/build_elucidated_docx.py). */
'use strict';
let ETBIX = null, ETBV = null;   // the masechtos; the open amud: {b, a, A, G, T, X, cur}
async function etbIndex() { if (!ETBIX) ETBIX = await getJSON('data/etb/index.json'); return ETBIX; }
const etbBook = p => ETBIX && ETBIX.books.find(b => b.p === p);
// a phrase's English; where the file sets words off with asterisks (**the Gemara's own words** and what is added), only those are bold
const etbEn = en => en.includes('**') ? esc(en).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*([^\s*][^*]*?)\*/g, '<em>$1</em>') : `<b>${esc(en)}</b>`;
const etbLn = (ed, a, i, d) => etbBook(TOSIX.editions.find(e => e.e === ed)?.p)?.ln?.[ed]?.[a]?.[i + 1] || d.l;   // the line on which the elucidated edition takes up a dibbur
const etbHas = (p, a) => { const b = etbBook(p); return !!b && b.amudim.some(x => x[0] === a); };
const etbHref = (p, a, n) => `#/elucidated/${p}${a ? '/' + a : ''}${n ? '/' + n : ''}`;
const ETB_NAME = 'Elucidated Talmud Bavli', ETB_HE = 'תַּלְמוּד בַּבְלִי הַמְבֹאָר';
// Shekalim is the Yerushalmi's, set out by the dafim on which the Shas prints it: a line's place in the plain text is its perek:halachah:segment (s.y)
const etbYer = p => p.startsWith('jerusalem-talmud-');
const etbKick = p => etbYer(p) ? 'Elucidated Talmud Yerushalmi' : ETB_NAME;
const etbDaf = a => ({ en: `Daf ${a}`, he: `דַּף ${gem(parseInt(a))} ${a.slice(-1) === 'a' ? 'ע״א' : 'ע״ב'}` });
const etbPlain = (p, a, n, s) => { if (!etbYer(p)) return `#/t/${p}/${a}${n ? '/' + n : ''}`; const [k, h, g] = s.y.split(':'); return `#/t/${p}/${k}-${h}/${g}`; };   // the line in the plain Gemara
const etbTitle = b => `Elucidated ${b.n}`;

/* ---------- the section, and a masechta ---------- */
async function etbRoute(p, a, n) {
  await Promise.all([etbIndex(), toc(), tosIndex()]);
  if (p && a) return etbReader(p, a, n);
  S.view = 'etb'; setNav('elucidated'); sidebar();
  if (p) return etbMasechta(p);
  crumbs([['Library', '#/'], [ETB_NAME]]);
  const groups = {}; for (const b of ETBIX.books) (groups[b.g] = groups[b.g] || []).push(b);
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">Akiva Publishing elucidated edition</div><h2>${ETB_NAME}<span class="he">${ETB_HE}</span></h2></div></div>
   <p class="prose">The Gemara line by line, in vocalized Hebrew with English phrase by phrase. Each line has its background, its shakla v’tarya, an elucidation through the meforshim, its Rashi, Tosafos and halachah, and a footnote on the sources. Each amud opens with an overview and closes with its maskana and its halachah l’ma’aseh.${ETBIX.books.some(b => etbYer(b.p)) ? ' Shekalim has no Talmud Bavli: it is the Talmud Yerushalmi, by the dafim on which it is printed in the Shas, with the Korban HaEdah and the Penei Moshe.' : ''}</p>
   ${Object.entries(groups).map(([g, bs]) => `<div class="tt-group"><div class="kick">${esc(g)}</div><div class="tt-books">${bs.map(b => `<a class="tt-book" href="${etbHref(b.p)}"><span class="n">${esc(b.n)}</span><span class="h">${esc(b.he)}</span><span class="c">${etbYer(b.p) ? 'Talmud Yerushalmi · ' : ''}${b.amudim.length} amudim · ${b.segs.toLocaleString()} segments</span></a>`).join('')}</div></div>`).join('')}`;
  window.scrollTo(0, 0);
}
function etbMasechta(p) {
  const b = etbBook(p); if (!b) { $('#view').innerHTML = '<div class="empty">This masechta is not in the elucidated edition yet.</div>'; return; }
  crumbs([['Library', '#/'], [ETB_NAME, '#/elucidated'], [b.n]]);
  const per = []; for (const [a, c, pk] of b.amudim) { if (pk || !per.length) per.push({ pk: pk || [b.n, b.he], as: [] }); per[per.length - 1].as.push([a, c]); }
  const grid = as => { const d = {}; for (const [a, c] of as) (d[a.slice(0, -1)] = d[a.slice(0, -1)] || []).push([a, c]);
    return `<div class="tt-grid bavli">${Object.entries(d).map(([k, xs]) => `<div class="tt-daf"><span class="d">${k}</span><span class="dh">${gem(+k)}</span>${xs.map(([a, c]) => `<a href="${etbHref(p, a)}" title="Daf ${a} · ${c} segments" aria-label="Daf ${a}">${a.slice(-1) === 'a' ? '.' : ':'}</a>`).join('')}</div>`).join('')}</div>`; };
  const link = r => { const m = String(r).match(/\d+[ab]/); return m ? `<a href="${etbHref(p, m[0])}">${esc(r)}</a>` : esc(r); };
  const last = store.get('history', []).find(x => x.h.startsWith(etbHref(p) + '/'));
  $('#view').innerHTML = `<a class="back" href="#/elucidated">← ${ETB_NAME}</a>
   <div class="section-head"><div><div class="kick">Akiva Publishing elucidated edition</div><h2>${esc(etbTitle(b))}<span class="he">${esc(b.he)}</span></h2></div></div>
   <p class="prose">${b.amudim.length} amudim, ${b.segs.toLocaleString()} segments and ${b.phr.toLocaleString()} phrases. A dot opens amud alef, two dots amud beis.${etbYer(p) ? ' This is the Talmud Yerushalmi, by the dafim on which it is printed in the Shas. Its meforshim are the Korban HaEdah and the Penei Moshe.' : ''}</p>
   <div class="etb-go"><a class="btn" href="${last ? last.h : etbHref(p, b.amudim[0][0])}">${last ? 'Continue at ' + esc(last.t.replace(/^.* · /, '')) : 'Begin at Daf ' + b.amudim[0][0]}</a><a class="btn ghost" href="#/talmud/${etbYer(p) ? 'yerushalmi' : 'bavli'}/${p}">The Gemara alone</a>${ETB_DAF.has(p) ? `<a class="btn ghost" href="daf.html?m=${p}#${b.amudim[0][0]}"><b><bdi dir="rtl">צורת הדף</bdi></b> · Tzuras HaDaf ›</a>` : ''}</div>
   ${per.map(x => `<div class="tt-group"><div class="etb-pk"><span>${esc(x.pk[0])}</span><span lang="he" dir="rtl">${esc(x.pk[1])}</span></div>${grid(x.as)}</div>`).join('')}
   <details class="mef etb-about"><summary>About this edition, and its contents${b.ed.sections.length ? ' by section' : ''}</summary><div class="mef-c">
     <p class="etb-t" lang="he" dir="rtl">${esc(b.ed.he)}</p><p><b>${esc(b.ed.title)}</b><br>${esc(b.ed.sub)}</p>${b.ed.about.map(x => `<p>${esc(x)}</p>`).join('')}
     <div class="tw"><table><tr><td>Perek</td><td>פֶּרֶק</td><td>Daf range</td>${b.ed.perakim[0].length > 3 ? '<td>Amudim / segments</td>' : ''}</tr>${b.ed.perakim.map(r => `<tr>${r.map((x, i) => `<td${i === 1 ? ' lang="he" dir="rtl"' : ''}>${i === 2 ? link(x) : esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>
     ${b.ed.sections.length ? `<div class="tw"><table><tr><td>Section</td><td>Daf range</td><td>Perakim</td>${b.ed.sections[0].length > 3 ? '<td>Segments / phrases / links</td>' : ''}</tr>${b.ed.sections.map(r => `<tr>${r.map((x, i) => `<td>${i === 1 ? link(x) : esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}</div></details>`;
  window.scrollTo(0, 0);
}

/* ---------- an amud ---------- */
const etbBox = ([lab, h], cls = '') => `<p class="corr etb-box ${cls}"><span class="en"><b class="etb-lab">${esc(lab)}</b> ${h}</span></p>`;
const ETB_CLS = l => /^Concept/.test(l) ? 'etb-cb' : /^Shakla/.test(l) ? 'etb-sv' : /^Elucidation/.test(l) ? 'etb-el' : '';
function etbLink([t, to]) {
  if (to === 0) return `<span>${esc(t)}</span>`; // words that name no place, as "Aggadic narrative"
  if (!to) return `<span class="etb-no" title="Not in the library">${esc(t)}</span>`;
  if (to.startsWith('r:')) { const [r, u] = to.slice(2).split('|'); return `<a class="s" data-r="${esc(r)}" href="${esc(u)}">${esc(t)}</a>`; }
  const m = to.match(/^#\/(?:rashi|tosafos)\/([\w-]+)\/(\d+[ab])\/(\d+)$/);
  if (m) return `<a class="etb-src" data-etbt="${m[1]}|${m[2]}|${m[3]}" href="${to}">${esc(t)}</a>`;
  return to[0] === '#' ? `<a class="etb-src" href="${esc(to)}">${esc(t)}</a>` : `<a class="etb-src" href="${esc(to)}" target="_blank" rel="noopener">${esc(t)}</a>`;
}
const ETB_MK = [['rsh', '/rashi/rashi'], ['tsf', '/tosafos/tos'], ['rsk', '/rashi/rosh'], ['rsh', '/rashi/rashbam'], ['rsh', 'Korban HaEdah'], ['tsf', 'Penei Moshe'], ['rsk', '/tosafos/ran']]; // (the Korban HaEdah and Penei Moshe on Shekalim, opened from Sefaria; the Ran on Nedarim) Rashi (in Tamid, Nedarim and Nazir the Mefaresh), Tosafos, the Rosh on Tamid, the Rashbam on Pesachim
const etbMark = (p, [k, a, n, lab]) => k === 4 || k === 5 ? `<a class="s etb-mk ${ETB_MK[k][0]}" title="${ETB_MK[k][1]}" data-r="${esc(n)}" href="https://www.sefaria.org/${esc(n.replace(/ (?=\d)/, '.').replace(/ /g, '_').replace(/:/g, '.'))}">${esc(lab)}</a>` : typeof n === 'string' ? `<a class="s etb-mk ${ETB_MK[k][0]}" data-r="${esc(n)}" href="https://www.sefaria.org/${esc(n.replace(/ (\d+[ab]):/, '.$1.').replace(/ /g, '_').replace(/:/g, '.'))}">${esc(lab)}</a>`
  : n ? `<a class="etb-mk ${ETB_MK[k][0]}" data-etbt="${ETB_MK[k][1].split('/')[2]}-${p}|${a}|${n}" href="#${ETB_MK[k][1]}-${p}/${a}/${n}">${esc(lab)}</a>` : `<span class="etb-mk">${esc(lab)}</span>`;
const ETB_BGK = { pasuk: 'Pasuk', sage: 'Sage', word: 'Word', place: 'Place' }, ETB_BGI = { pasuk: '❝', sage: '◉', word: 'א', place: '⌖' };
const etbSup = k => `<sup class="n etb-fn" data-n="${k}" role="button" tabindex="0" aria-label="Note ${k}">${k}</sup>`;
// the phrases of a line. Some amudim have [Rashi] or [Tosafos] typed inside the words, at the very word it is on: the phrase's mark goes there (one typed again opens the line's last such mark)
function etbPhrases(p, ph) {
  const seen = ph.flatMap(x => x[2]).reduceRight((o, m) => (o[m[0]] = m, o), {});
  return ph.map(([he, en, mk, fns, bg], j) => {
    const left = [...mk], put = h => h.replace(/\s*\[(Rashi|Tosafos)\]/g, (x, w) => {
      const k = w === 'Rashi' ? 0 : 1, i = left.findIndex(m => m[0] === k), m = i < 0 ? seen[k] : left.splice(i, 1)[0];
      return m ? etbMark(p, seen[k] = m) : x;
    });
    const H = put(esc(he)), E = put(etbEn(en));
    left.forEach(m => { seen[m[0]] = m; });
    return `${he ? `<span class="he" lang="he" dir="rtl">${H}</span><span class="sep"> — </span>` : ''}<span class="en">${E}</span>${left.map(m => etbMark(p, m)).join('<wbr>')}${(fns || []).map(etbSup).join('')}${(bg || []).map(([t, h, u, k]) => `<button class="etb-bgk${k ? ' k-' + k : ''}" data-bk="${esc(ETB_BGK[k] || 'Background')}" data-bt="${esc(t)}" data-bh="${esc(h)}" data-bu="${esc(u || '')}" title="${esc(ETB_BGK[k] || 'Background')}: ${esc(t)}">${ETB_BGI[k] || 'ⓘ'} ${esc(t)}</button>`).join('')}${j < ph.length - 1 ? '<span class="sep"> — </span>' : ''}<span class="sp"> </span>`;
  });
}
const ETB_DAF = { has: p => !/^jerusalem-/.test(p) };   // every Bavli masechta has the phrase-by-phrase tzuras hadaf page (daf.html)
function etbSeg(b, a, s, i) {
  const n = i + 1, body = s.b.map(x => x ? etbBox(x, ETB_CLS(x[0]))
    : `<p class="etb-tx">${etbPhrases(b.p, s.ph).join('')}${s.fn ? etbSup(s.fn) : ''}</p>`).join('');
  return `${s.pk ? `<div class="etb-pk big"><span>${esc(s.pk[0])}</span><span lang="he" dir="rtl">${esc(s.pk[1])}</span></div>` : ''}<section class="tdib eseg" id="e${n}" data-i="${i}"><p class="h2 etb-h" data-a="e${n}"><span class="etb-ref">${a}:${n}</span><span class="etb-k ${s.k === 'MISHNAH' ? 'mi' : 'ge'}">${{ MISHNAH: 'Mishnah', HADRAN: 'Hadran' }[s.k] || 'Gemara'}</span><span class="etb-ti">${esc(s.t)}</span></p>
   ${body}${s.m.length ? `<div class="etb-m">${s.m.map(([k, ls]) => `<div><b>${esc(k)}</b> ${ls.map(etbLink).join('<i> · </i>')}</div>`).join('')}</div>` : ''}
   <div class="tos-meta"><a class="chip" href="${etbPlain(b.p, a, n, s)}">The Gemara, ${s.y ? 'Yerushalmi ' + s.y : 'line ' + n} ›</a><a class="chip" href="https://www.sefaria.org/${encodeURIComponent(bookOf(b.p).t.replace(/ /g, '_'))}.${s.y ? s.y.replace(/:/g, '.') : a + '.' + n}?lang=bi&amp;with=all" target="_blank" rel="noopener">Sefaria ${s.y || a + ':' + n} ↗</a></div></section>`;
}
async function etbReader(p, a, n) {
  S.view = 'etb'; setNav('elucidated'); sidebar();
  const b = etbBook(p), ix = b ? b.amudim.findIndex(x => x[0] === a) : -1;
  if (ix < 0) { $('#view').innerHTML = '<div class="empty">This amud is not in the elucidated edition yet.</div>'; return; }
  const L = etbDaf(a), base = etbHref(p, a);
  crumbs([['Library', '#/'], [ETB_NAME, '#/elucidated'], [b.n, etbHref(p)], [L.en]]);
  const nav = (j, t) => b.amudim[j] ? `<a href="${etbHref(p, b.amudim[j][0])}">${t}</a>` : '<span></span>';
  const pager = `${nav(ix - 1, '← Daf ' + (b.amudim[ix - 1]?.[0] || ''))}${nav(ix + 1, 'Daf ' + (b.amudim[ix + 1]?.[0] || '') + ' →')}`;
  const eds = TOSIX.editions.filter(e => e.p === p && e.amudim.some(x => x[0] === a)).sort((x, y) => RASHIK(y.k) - RASHIK(x.k));
  $('#view').innerHTML = `<a class="back" href="${etbHref(p)}">← ${esc(etbTitle(b))}</a>
  <div class="r-head"><div><div class="kick">${etbKick(p)}</div><h1>${esc(b.n)} · ${esc(L.en)}</h1><p class="r-sub" lang="he" dir="rtl" style="font-family:var(--he);font-size:22px" id="etbHe">${esc(b.he)} · ${L.he}</p></div>
    <button class="icon-btn" id="etbBm" aria-label="Bookmark">${store.get('bookmarks', []).some(x => x.h === base) ? '★' : '☆'}</button></div>
  <div class="toolbar"><div class="pager tt-pager">${pager}</div><div class="controls">${ETB_DAF.has(p) ? `<a class="chip etb-daf" href="daf.html?m=${p}#${a}"><b><bdi dir="rtl">צורת הדף</bdi> · Tzuras HaDaf ›</b></a>` : ''}<button class="chip" id="etbShiur" type="button">🎧 Shiurim on this amud</button><a class="chip" id="etbGem" href="#/t/${p}/${etbYer(p) ? '1-1' : a}">The Gemara on this amud ›</a>${eds.map(e => `<a class="chip" href="${tosHref(e.e)}/${a}">${esc(KN(e))} ›</a>`).join('')}</div></div>
  <div class="reader" id="reader"><article class="text tos-text etb-text" id="text"><div class="loading">Loading…</div></article><aside class="side-col" id="sideCol"></aside></div>
  <div class="pager">${pager}</div>`;
  applyLang();
  const here = location.hash; let A, G, X, T;
  try {
    if (etbYer(p)) {   // the plain text and its connections lie by perek and halachah: this amud's lines are gathered from them
      A = await getJSON(`data/etb/${p}/${a}.json.gz`); T = []; G = { s: [] }; X = { h: [], c: {}, l: {} };
      const hs = [...new Set(A.d.map(s => s.y.split(':').slice(0, 2).join('-')))], F = {};
      await Promise.all(hs.map(async h => { F[h] = await Promise.all([getJSON(`data/texts/${p}/${h}.json.gz`).catch(() => null), getJSON(`data/x/${p}/${h}.json.gz`).catch(() => null)]); }));
      A.d.forEach((s, i) => { const [k, h, g] = s.y.split(':'), [t, x] = F[k + '-' + h]; G.s[i] = t && t.s[g - 1]; if (!x) return;
        X.h.push(...(x.h || []).filter(r => r[0] === +g).map(r => [i + 1, ...r.slice(1)])); X.c[i + 1] = (x.c || {})[g]; X.l[i + 1] = (x.l || {})[g]; });
    } else [A, G, X, T] = await Promise.all([getJSON(`data/etb/${p}/${a}.json.gz`), getJSON(`data/texts/${p}/${a}.json.gz`).catch(() => null), getJSON(`data/x/${p}/${a}.json.gz`).catch(() => null), tosForAmud(p, a).catch(() => [])]);
  }
  catch (err) { $('#text').innerHTML = `<div class="empty">Could not load (${esc(err.message)}). If you are offline, open it once online first.</div>`; return; }
  if (location.hash !== here) return;
  ETBV = { b, a, A, G, X, T, cur: -1 };
  $('#etbHe').textContent = `${b.he} · ${A.he}`; if (etbYer(p)) $('#etbGem').href = etbPlain(p, a, 1, A.d[0]);
  $('#text').innerHTML = `${A.pk ? `<div class="etb-pk big"><span>${esc(A.pk[0])}</span><span lang="he" dir="rtl">${esc(A.pk[1])}</span></div>` : ''}
   <div class="etb-amud"><p class="corr etb-box etb-bg"><span class="en"><b class="etb-lab">${esc(A.bg[0])}</b> ${A.bg[1]}</span></p>${A.rm ? `<div class="corr etb-box etb-rm"><p class="etb-lab">${esc(A.rm[0])}</p>${A.rm[1].map(([k, h]) => `<p><b>${esc(k)}:</b> ${h}</p>`).join('')}</div>` : ''}${A.cx && A.cx.length ? `<div class="corr etb-box etb-rm etb-cx"><p class="etb-lab">Daf ${esc(a)} — Connections</p>${A.cx.map(([k, h, ls]) => `<p><b>${esc(k)}:</b> ${h}${(ls || []).length ? ' ' + ls.map(etbLink).join('<i> · </i>') : ''}</p>`).join('')}</div>` : ''}${A.x.length ? `<div class="tos-meta">${A.x.map(([t, u]) => `<a class="chip" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</div>` : ''}</div>
   ${A.d.map((s, i) => etbSeg(b, a, s, i)).join('')}
   <section class="etb-end" id="eMaskana"><p class="etb-eh">${esc(A.mk[0])}</p>${A.mk[1] ? etbBox(A.mk[1], 'etb-bl') : ''}<ul>${A.mk[2].map(x => `<li>${x}</li>`).join('')}</ul></section>
   ${A.hl ? `<section class="etb-end hal" id="eHalachah"><p class="etb-eh">${esc(A.hl[0])}</p>${A.hl[1].map(([t, q, h, ls]) => `<div class="etb-hal">${t ? `<p class="etb-ht">${t}</p>` : ''}${q ? `<p class="etb-hs">${q}</p>` : ''}${h ? `<p>${h}</p>` : ''}${ls.length ? `<div class="etb-m"><div><b>Open in Library</b> ${ls.map(etbLink).join('<i> · </i>')}</div></div>` : ''}</div>`).join('')}</section>` : ''}
   ${A.end ? `<div class="etb-hadran"><p lang="he" dir="rtl">${esc(A.end[0])}</p><p>${esc(A.end[1])}</p></div>` : ''}`;
  $('#topCtl').innerHTML = `<select id="etbAmud" aria-label="Daf">${b.amudim.map(([x]) => `<option value="${x}" ${x === a ? 'selected' : ''}>Daf ${x}</option>`).join('')}</select><select id="etbLine" aria-label="Line"><option value="">Line</option>${A.d.map((s, i) => `<option value="e${i + 1}">${i + 1}. ${esc((s.t || s.ph[0][0].replace(/[\u0591-\u05c7]/g, '')).slice(0, 44))}</option>`).join('')}<option value="eMaskana">Maskana and summary</option>${A.hl ? '<option value="eHalachah">Halachah l’ma’aseh</option>' : ''}</select>`;
  followScroll('#text .eseg', el => etbSide(+el.dataset.i));
  const at = n && $('#e' + n);
  if (at) { at.classList.add('sel'); at.scrollIntoView({ block: 'start' }); etbSide(+n - 1); } else { window.scrollTo(0, 0); etbSide(0); }
  const list = store.get('history', []).filter(x => x.h !== base);
  list.unshift({ h: base, t: `${etbKick(p)} · ${b.n} · Daf ${a}`, at: Date.now(), title: b.he + ' ' + L.he }); store.set('history', list.slice(0, 200));
}
/* the side column: the line in view in the Gemara, its Rashi and Tosafos, and its connections; on phones, the bar at the foot */
function etbSide(i) {
  const V = ETBV, side = $('#sideCol'); if (!V || !side || i === V.cur || !V.A.d[i]) return; V.cur = i;
  const n = i + 1, p = V.b.p, G = V.G && V.G.s[i], here = etbPlain(p, V.a, n, V.A.d[i]);
  $$('#text .eseg.on').forEach(x => x.classList.remove('on')); $('#e' + n)?.classList.add('on');
  let h = `<div><div class="kick">The Gemara · ${esc(V.b.n)} ${V.a}, line ${n}</div>${G ? `<a class="tos-gem" href="${here}"><span class="he" lang="he" dir="rtl">${G[0]}</span></a>` : ''}
    <div class="conn"><a href="${here}"><span class="cw">Talmud ${etbYer(p) ? 'Yerushalmi' : 'Bavli'}</span>Open the Gemara at this line ↗</a></div></div>`;
  const bar = [];
  for (const { e, F } of V.T) { const on = F.d.map((d, j) => [d, j]).filter(([d, j]) => etbLn(e.e, V.a, j, d) === n); if (!on.length) continue;
    bar.push(...on.map(([d, j]) => `<button data-etbt="${e.e}|${V.a}|${j + 1}"><b>${esc(KN(e))}</b> <span lang="he" dir="rtl">${d.h}</span></button>`));
    h += `<div><div class="kick">${esc(KN(e))} on this line · ${on.length}</div><div class="conn">${on.map(([d, j]) => `<button data-etbt="${e.e}|${V.a}|${j + 1}"><span class="cw">${esc(d.r.replace(/^.* /, ''))}</span><span lang="he" dir="rtl" style="font-family:var(--he)">${d.h}</span></button>`).join('')}</div></div>`; }
  if (V.X) {
    const hl = (V.X.h || []).filter(x => x[0] === n), cm = (V.X.c || {})[n] || [], ln = (V.X.l || {})[n] || [];
    if (hl.length) h += `<div><div class="kick">In the halachah · ${hl.length}</div><div class="conn">${hl.slice(0, 12).map(x => `<a href="#/read/${x[4]}/${x[3]}/${x[5]}${x[6] ? '/' + x[6] : ''}"><span class="cw">${esc(WORKS[x[3]]?.name || x[3])}</span>${esc(workLabel(x).replace(/^[^·]*· /, ''))} ↗</a>`).join('')}</div></div>`;
    if (cm.length) h += `<div><div class="kick">Meforshim on this line</div><div class="conn">${cm.map(([lab, ref]) => `<button data-ref="${esc(ref)}">${esc(lab)}</button>`).join('')}</div></div>`;
    if (ln.length) h += `<div><div class="kick">Connections of this line</div>${linkGroups(ln)}</div>`;
  }
  side.innerHTML = h + `<div><div class="kick">How to read</div><p class="conn-desc">Scroll: this column follows the line in view. Tap ${etbYer(p) ? 'KE (Korban HaEdah) or PM (Penei Moshe)' : p === 'tamid' ? '[Mefaresh] or [Rosh]' : p === 'nedarim' ? '[Mefaresh], [Ran] or [Tosafos]' : p === 'nazir' ? '[Mefaresh] or [Tosafos]' : V.T.some(x => x.e.k === 'rashbam') ? '[Rashbam] or [Tosafos]' : '[Rashi] or [Tosafos]'} to read it here, a number for its note, and an underlined source to open it beside the text.</p></div>`; side.scrollTop = 0;
  dock(`<span class="k">Line ${n}</span><a href="${here}"><b>Gemara</b> ›</a>${bar.join('')}`);
}
async function etbOpenTos(key) {
  const [ed, a, n] = key.split('|'); await tosIndex(); if (!tosEd(ed)) return;
  const F = await tosFile(ed, a).catch(() => null); if (F && F.d[n - 1]) tosPanel(ed, F, n - 1); else toast('Could not load it. Check your connection.');
}
/* leaving the page closes what was opened over it */
function etbNote(k) {
  if (!ETBV || !ETBV.A.notes[k]) return; const s = ETBV.A.d.findIndex(x => x.fn === k || x.ph.some(q => q[3] && q[3].includes(k)));
  $('#noteTitle').textContent = `${ETBV.b.n} ${ETBV.a}:${s + 1} · Note ${k}`; $('#noteBody').innerHTML = `<p>${ETBV.A.notes[k]}</p>`; $('#noteModal').hidden = false;
}
window.addEventListener('click', e => {
  const fn = e.target.closest('sup.etb-fn'); if (fn) { e.stopPropagation(); etbNote(fn.dataset.n); return; }
  const t = e.target.closest('[data-etbt]'); if (t && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); etbOpenTos(t.dataset.etbt); return; }
  if (e.target.closest('.modal a.s-in')) $('#noteModal').hidden = true;
  if (e.target.closest('#etbBm') && ETBV) { const h = etbHref(ETBV.b.p, ETBV.a); let bm = store.get('bookmarks', []); const was = bm.some(x => x.h === h);
    if (was) bm = bm.filter(x => x.h !== h); else bm.unshift({ h, t: `${etbKick(ETBV.b.p)} · ${ETBV.b.n} · Daf ${ETBV.a}`, at: Date.now() });
    store.set('bookmarks', bm); $('#etbBm').textContent = was ? '☆' : '★'; toast(was ? 'Bookmark removed' : 'Bookmarked'); }
}, true);
document.addEventListener('keydown', e => { const fn = e.key === 'Enter' && e.target.closest && e.target.closest('sup.etb-fn'); if (fn) etbNote(fn.dataset.n); });
document.addEventListener('change', e => {
  if (e.target.id === 'etbAmud' && ETBV) go(etbHref(ETBV.b.p, e.target.value));
  if (e.target.id === 'etbLine' && e.target.value) { $('#' + e.target.value)?.scrollIntoView({ block: 'start' }); }
});

/* ---------- from the plain Gemara, Rashi and Tosafos to the elucidated edition ---------- */
const _srcReaderE = srcReader;
srcReader = async function (pack, chunk, seg) {
  await _srcReaderE(pack, chunk, seg); await etbIndex().catch(() => null);
  if (SRC && etbYer(pack) && SRC.b.p === pack && SRC.chunk === chunk && S.view === 'src' && !$('#etbChip')) {   // the Yerushalmi's halachah -> the dafim that hold it
    const at = etbBook(pack)?.y?.[chunk]; if (!at) return; const da = [...new Set(at.map(x => x.split('/')[0]))];
    $('#view .toolbar')?.insertAdjacentHTML('beforeend', `<div class="controls" id="etbChip">${da.map(a => `<a class="chip" href="${etbHref(pack, a)}">Elucidated: daf ${a} ›</a>`).join('')}</div>`);
    $$('#text .tseg').forEach(x => { const to = at[x.dataset.s - 1]; if (to) x.querySelector('.tbadges')?.insertAdjacentHTML('beforeend', `<a class="tb etb" href="${etbHref(pack)}/${to}">Elucidated ›</a>`); });
    return;
  }
  if (!SRC || SRC.b.k !== 'bavli' || SRC.b.p !== pack || SRC.chunk !== chunk || S.view !== 'src' || !etbHas(pack, chunk) || $('#etbChip')) return;
  $('#view .toolbar')?.insertAdjacentHTML('beforeend', `<div class="controls" id="etbChip"><a class="chip" href="${etbHref(pack, chunk)}">Elucidated: this amud ›</a></div>`);
  $$('#text .tseg').forEach(x => x.querySelector('.tbadges')?.insertAdjacentHTML('beforeend', `<a class="tb etb" href="${etbHref(pack, chunk, x.dataset.s)}">Elucidated ›</a>`));
};
const _tosReaderE = tosReader;
tosReader = async function (ed, amud, n) {
  await etbIndex().catch(() => null); await _tosReaderE(ed, amud, n); const e = tosEd(ed);
  if (e && S.view === 'tos' && TOSV && TOSV.ed === ed && TOSV.F.a === amud && etbHas(e.p, amud) && !$('#etbChip')) $('#view .toolbar .controls')?.insertAdjacentHTML('beforeend', `<a class="chip" id="etbChip" href="${etbHref(e.p, amud)}">Elucidated: this amud ›</a>`);
};
const _tosSideE = tosSide;
tosSide = function (i) {
  const was = TOSV && TOSV.cur; _tosSideE(i); if (!TOSV || TOSV.cur === was || !ETBIX) return;
  const d = TOSV.F.d[i], gem1 = $('#sideCol .tos-gem + .conn'); if (d && d.l && gem1 && etbHas(TOSV.e.p, TOSV.F.a)) gem1.insertAdjacentHTML('beforeend', `<a href="${etbHref(TOSV.e.p, TOSV.F.a, etbLn(TOSV.ed, TOSV.F.a, i, d))}"><span class="cw">${ETB_NAME}</span>This line, elucidated ↗</a>`);
};
const _talmudHomeE = talmudHome;
talmudHome = async function (kind, pack) {
  await etbIndex().catch(() => null); await _talmudHomeE(kind, pack); if (!ETBIX) return;
  if (pack) { const b = etbBook(pack); if (b) $('#view .section-head')?.insertAdjacentHTML('afterend', `<p class="etb-go"><a class="chip" href="${etbHref(pack)}">${esc(etbTitle(b))} ›</a></p>`); }
  else if (!kind || kind === 'bavli' || kind === 'yerushalmi') $('#view .prose')?.insertAdjacentHTML('afterend', `<p class="etb-go"><a class="chip" href="#/elucidated">${ETB_NAME} ›</a></p>`);
};

// a hard word or idea, explained at its phrase: opens in the note window, with the Dafyomi Background page it is drawn from (which opens inside the reader)
document.addEventListener('click', e => { const k = e.target.closest('.etb-bgk'); if (!k) return; e.preventDefault();
  $('#noteTitle').textContent = (k.dataset.bk || 'Background') + ' · ' + k.dataset.bt;
  $('#noteBody').innerHTML = `<p>${esc(k.dataset.bh)}</p>${k.dataset.bu ? `<p class="mef"><a ${k.dataset.bu[0] === '#' || /sefaria\.org/.test(k.dataset.bu) ? '' : ''}href="${esc(k.dataset.bu)}">${/dafyomi/.test(k.dataset.bu) ? 'Dafyomi Background (Kollel Iyun Hadaf)' : /sefaria/.test(k.dataset.bu) ? 'Open the source' : 'Open'} ↗</a></p>` : ''}`;
  $('#noteModal').hidden = false; });

/* ---- Shiur player: play a footnote's shiur inside the reader, and pick up where you stopped ---- */
const SHP = { a: null, src: '', title: '', page: '', yu: null, saveT: 0, closed: false };
function shlMBPage(page) { return /^#\/read\/oc\/mb\/\d+(?:\/|$)/.test(page); }
function shpAllowed(page) { return !shlMBPage(page) || shlMBPage(location.hash); }
function shpKey(src) { return 'shiurpos:' + src; }
function shpGet(k, d) { try { const v = localStorage.getItem('hl:' + k); return v ? JSON.parse(v) : d; } catch { return d; } }
function shpSet(k, v) { try { localStorage.setItem('hl:' + k, JSON.stringify(v)); } catch {} }
async function shpYU() { if (SHP.yu) return SHP.yu; try { SHP.yu = await (await fetch('data/etb/yu_audio.json')).json(); } catch { SHP.yu = {}; } return SHP.yu; }
function shpKind(href) {
  let u = href; try { u = decodeURIComponent(href); } catch {}
  let m = u.match(/yu:(\d+)/) || u.match(/yutorah\.org\/(?:sidebar\/)?lectures?(?:\.cfm)?\/(?:new\/)?(?:lecture\.cfm\/)?(\d+)/);
  if (m) return { yu: m[1] };
  m = u.match(/torahapp\.org\/share\/p\/(OU_\d+)\?e=https?:\/\/(?:www\.)?outorah\.org\/p\/(\d+)/); if (m) return { lm: m[1] + '/e/' + m[2] };
  m = u.match(/(?:torahapp\.org\/share\/p|torahlm\.org\/md\/shiurim)\/([A-Za-z0-9_\-]+)\/e\/([^?#\s]+)/); if (m) return { lm: m[1] + '/e/' + m[2] };
  return null;
}
async function shpResolve(k) {
  if (k.yu) { const A = await shpYU(); return A[k.yu] ? 'https://download.yutorah.org/' + A[k.yu] : ''; }
  const c = shpGet('shiuraudio', {}); if (c[k.lm]) return c[k.lm];
  try { const t = await (await fetch('https://torahlm.org/md/shiurim/' + k.lm)).text(); const m = t.match(/\*\*Audio:\*\*\s*(\S+)/); const s = m ? m[1] : '';
    if (s) { c[k.lm] = s; const ks = Object.keys(c); if (ks.length > 400) delete c[ks[0]]; shpSet('shiuraudio', c); } return s; } catch { return ''; }
}
function shpFmt(t) { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
function shpBar() {
  let b = document.getElementById('shpBar'); if (b) return b;
  b = document.createElement('div'); b.id = 'shpBar'; b.hidden = true;
  b.innerHTML = `<button class="shp-b" data-shp="back" title="Back 15 seconds">↺15</button><button class="shp-b shp-play" data-shp="toggle" title="Play / pause">▶</button><button class="shp-b" data-shp="fwd" title="Forward 30 seconds">30↻</button><div class="shp-mid"><a class="shp-t" target="_blank" rel="noopener"></a><input class="shp-r" type="range" min="0" max="1000" value="0" aria-label="Position"><span class="shp-time"></span></div><button class="shp-b" data-shp="rate" title="Speed">1×</button><button class="shp-b" data-shp="close" title="Close">✕</button>`;
  document.body.appendChild(b); return b;
}
function shpSave(force) {
  const a = SHP.a; if (!a || !SHP.src || (a.readyState === 0 && !a.currentTime)) return; const now = Date.now(); if (!force && now - SHP.saveT < 4000) return; SHP.saveT = now;
  const done = a.duration && a.currentTime > a.duration - 15; shpSet(shpKey(SHP.src), done ? 0 : Math.floor(a.currentTime));
  shpSet('shiurlast', { src: SHP.src, title: SHP.title, page: SHP.page, at: now, t: Math.floor(a.currentTime), d: Math.floor(a.duration || 0) });
}
function shpUI() {
  const b = shpBar(), a = SHP.a;
  b.hidden = !a || SHP.closed || !shpAllowed(SHP.page);
  if (b.hidden) return;
  b.querySelector('.shp-play').textContent = a.paused ? '▶' : '❚❚';
  const t = b.querySelector('.shp-t'); t.target = shlMBPage(SHP.page) ? '_self' : '_blank'; t.textContent = SHP.title; if (SHP.page) t.href = SHP.page; else t.removeAttribute('href');
  b.querySelector('.shp-time').textContent = shpFmt(a.currentTime) + (a.duration ? ' / ' + shpFmt(a.duration) : '');
  if (a.duration && !SHP.drag) b.querySelector('.shp-r').value = Math.round(a.currentTime / a.duration * 1000);
  b.querySelector('[data-shp=rate]').textContent = (a.playbackRate || 1) + '×';
}
let shpRequest = 0;
async function shpLoad(src, title, page, autoplay) {
  if (!shpAllowed(page) || (src.startsWith('mb:') && !shlMBPage(page))) return;
  const ticket = ++shpRequest, managed = src.startsWith('mb:');
  const refresh = managed && (!SHP.until || Date.now() >= SHP.until || SHP.a?.error);
  let stream = src;
  if (managed && (src !== SHP.src || refresh)) {
    if (!shlMBPage(location.hash)) return;
    try { stream = await mbAudio.stream(src.slice(3)); }
    catch { if (ticket === shpRequest && shpAllowed(page)) toast('Could not start this recording. Please try again.'); return; }
    if (ticket !== shpRequest || !shpAllowed(page)) return;
  }
  SHP.closed = false;
  if (!SHP.a) { SHP.a = new Audio(); SHP.a.preload = 'metadata';
    ['timeupdate', 'play', 'pause', 'loadedmetadata', 'ratechange'].forEach(ev => SHP.a.addEventListener(ev, () => { shpUI(); if (ev !== 'loadedmetadata') shpSave(ev !== 'timeupdate'); }));
    SHP.a.addEventListener('error', () => { if (SHP.src && shpAllowed(SHP.page)) toast(SHP.src.startsWith('mb:') ? 'The recording is unavailable. Tap play to retry.' : 'This shiur could not be played here. Use the link to open it.'); });
    window.addEventListener('pagehide', () => shpSave(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) shpSave(true); }); }
  const a = SHP.a; if (SHP.src && SHP.src !== src) shpSave(true);
  if (SHP.src !== src || refresh) {
    if (SHP.seek) a.removeEventListener('loadedmetadata',SHP.seek);
    SHP.src = src;
    if (managed) a.crossOrigin = 'anonymous';
    else if (a.crossOrigin) a.removeAttribute('crossorigin');
    SHP.until = managed ? Date.now() + 55 * 60000 : 0;
    a.src = stream; const pos = shpGet(shpKey(src), 0);
    a.playbackRate = shpGet('shiurrate', 1);
    if (pos > 5) { const seek = () => { try { a.currentTime = pos; } catch {} a.removeEventListener('loadedmetadata', seek); }; SHP.seek = seek; a.addEventListener('loadedmetadata', seek); toast('Resuming at ' + shpFmt(pos)); } }
  SHP.title = title || 'Shiur'; SHP.page = page || ''; shpUI();
  if (autoplay) a.play().catch(() => shpUI());
}
async function shpPlay(btn) {
  if (btn.dataset.src) {
    if (btn.closest('.mb-list')) {
      $('#noteModal').hidden = true;
      if (SHP.src === btn.dataset.src && SHP.a && !SHP.a.paused) { SHP.a.pause(); return; }
    }
    shpLoad(btn.dataset.src, btn.dataset.sht, btn.dataset.shu, true); return;
  }
  const k = JSON.parse(btn.dataset.shk); btn.disabled = true; const old = btn.textContent; btn.textContent = '…';
  const src = await shpResolve(k); btn.disabled = false; btn.textContent = old;
  if (!src) { toast('No audio file is published for this shiur. Use the link to open it.'); btn.remove(); return; }
  shpLoad(src, btn.dataset.sht, btn.dataset.shu, true);
}
function shpDecorate(root) {
  root.querySelectorAll('a[href]').forEach(a => {
    if (a.dataset.shpDone) return; a.dataset.shpDone = 1; const k = shpKind(a.getAttribute('href')); if (!k) return;
    const li = a.closest('li') || a.parentElement; const t = (li ? li.textContent : a.textContent).replace(/\s+/g, ' ').trim().slice(0, 90);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'shp-listen'; b.textContent = '▶ Listen';
    b.dataset.shk = JSON.stringify(k); b.dataset.sht = ((a.textContent || '').replace(/[↗›]/g, '').trim()) || t; b.dataset.shu = a.getAttribute('href');
    a.insertAdjacentElement('afterend', b);
  });
}
new MutationObserver(() => { const nb = document.getElementById('noteBody'); if (nb && !document.getElementById('noteModal').hidden) shpDecorate(nb); })
  .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('click', e => {
  const l = e.target.closest('.shp-listen'); if (l) { e.preventDefault(); e.stopPropagation(); shpPlay(l); return; }
  const c = e.target.closest('[data-shp]'); if (!c || !SHP.a) return; const a = SHP.a;
  switch (c.dataset.shp) {
    case 'toggle': if (a.paused && SHP.src.startsWith('mb:')) shpLoad(SHP.src,SHP.title,SHP.page,true);
      else if (a.paused) a.play().catch(() => {}); else a.pause(); break;
    case 'back': a.currentTime = Math.max(0, a.currentTime - 15); break;
    case 'fwd': a.currentTime = Math.min(a.duration || 1e9, a.currentTime + 30); break;
    case 'rate': { const R = [1, 1.25, 1.5, 1.75, 2, 0.75]; const r = R[(R.indexOf(a.playbackRate) + 1) % R.length]; a.playbackRate = r; shpSet('shiurrate', r); break; }
    case 'close': ++shpRequest; SHP.closed = true; shpSave(true); a.pause(); shpBar().hidden = true; break;
  }
}, true);
document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('shp-r') && SHP.a && SHP.a.duration) { SHP.drag = true; SHP.a.currentTime = e.target.value / 1000 * SHP.a.duration; } });
document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('shp-r')) { SHP.drag = false; shpSave(true); } });
/* a day later: offer the shiur you were in the middle of */
function shpRestore() {
  if (SHP.src) return;
  const L = shpGet('shiurlast', null);
  if (L && L.src && L.t > 5 && (!L.d || L.t < L.d - 15) && Date.now() - L.at < 45 * 864e5) shpLoad(L.src, L.title, L.page, false);
}
window.addEventListener('load', shpRestore);
window.addEventListener('hashchange', () => {
  if (!shlMBPage(location.hash)) ++shpRequest;
  // Detach the old list before a delayed search can populate it on another tab.
  if ($('#noteBody .shs-results')) { $('#noteModal').hidden = true; $('#noteBody').replaceChildren(); }
  if (shlMBPage(SHP.page)) {
    if (!shpAllowed(SHP.page) && !SHP.a.paused) { shpSave(true); SHP.a.pause(); }
    shpUI();
  } else if (shlMBPage(location.hash)) shpRestore();
});

/* ---- Shiurim on this amud: daf shiurim listed live from TorahLM, each checked by its title ---- */
const SHP_FEATURED = ['Moshe Pessin', 'Shalom Rosner'];   // always looked up, and listed first
function shpSefName(p) { return p.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '); }
function shpCover(t, a) {
  const d = parseInt(a), am = a.slice(-1), pos = d * 2 + (am === 'b' ? 1 : 0);
  const re = /(^|[^#\w])(?:daf\s*)?0*(\d{1,3})\s*([ab](?![a-z]))?(?:\s*[-\u2013]\s*0*(\d{1,3})?\s*([ab](?![a-z]))?)?(?!\d)/gi; let m;
  while ((m = re.exec(t))) {
    const pre = t.slice(Math.max(0, m.index - 9), m.index + m[1].length);
    if (/(part|shiur|#|no\.|chapter|perek|siman|ch\.|vol\.?|week|episode|ep\.?)\s*$/i.test(pre)) continue;
    const x = +m[2], a1 = (m[3] || '').toLowerCase(); let y = m[4] ? +m[4] : x, b1 = (m[5] || '').toLowerCase(); if (!m[4] && !m[5]) b1 = a1;
    if (x < 2 || y > 180 || y < x || y - x > 2) continue;
    const lo = x * 2 + (a1 === 'b' ? 1 : 0), hi = y * 2 + (b1 === 'a' ? 0 : 1); if (pos >= lo && pos <= hi) return true;
  }
  return false;
}
/* One panel for every place in the library: the amud (elucidated, Gemara, Tosafos and Rashi views, Yerushalmi Shekalim)
   and the siman (Orach Chaim, Yoreh De'ah, Even HaEzer, Choshen Mishpat). Each shiur is kept only if its title names
   this amud or siman. */
const SHL = 'https://torahlm.org/md/search?type=shiur&limit=20&';
const SHL_SEC = {
  oc: { q: ['q=Orach Chaim siman {n}', 'q=Shulchan Aruch siman {n}'], not: /yoreh|\by\.?\s?d\.?\s?\d|even ha|choshen|chosen mishpat|\bc\.?m\.?\s?\d|\be\.?h\.?\s?\d/i },
  yd: { q: ['q=Yoreh Deah siman {n}', 'q=Yoreh Deah {n}'], need: /yoreh|\by\.?\s?d\b|יורה/i },
  eh: { q: ['q=Even HaEzer siman {n}', 'q=Even HaEzer {n}'], need: /even ha|\be\.?\s?h\b|אבן העזר/i },
  cm: { q: ['q=Choshen Mishpat siman {n}', 'q=Choshen Mishpat {n}'], need: /choshen|chosen|\bc\.?\s?m\b|חושן/i }
};
/* a daf named in transliterated Hebrew letters ("Berachos Chof Beis: Amud Aleph"), as Tosafos with Rabbi Schwartzberg names its shiurim */
const SHL_HEB = { aleph: 1, alef: 1, bais: 2, beis: 2, bet: 2, beit: 2, veis: 2, gimel: 3, gimmel: 3, daled: 4, dalet: 4, hei: 5, hey: 5, heh: 5, vav: 6, vov: 6, zayin: 7, ches: 8, chet: 8, cheis: 8, tes: 9, tet: 9, teis: 9, yud: 10, chof: 20, kaf: 20, chaf: 20, kof: 20, lamed: 30, mem: 40, nun: 50, samech: 60, ayin: 70, pei: 80, peh: 80, fei: 80, tzadi: 90, tzadik: 90, kuf: 100, koof: 100, reish: 200, resh: 200, shin: 300, tav: 400, taf: 400, sof: 400 };
function shlHebDaf(t) {
  const m = t.match(/([A-Za-z' ]+?)\s*(?::|-|–)?\s*Amud\s+(?:aleph|alef|bais|beis|bet|beit)\b/i) || t.match(/([A-Za-z' ]+?)\s*:/); if (!m) return 0;
  const w = m[1].trim().toLowerCase().split(/\s+/); let n = 0;
  for (let i = w.length - 1; i >= 0 && SHL_HEB[w[i].replace(/[^a-z]/g, '')]; i--) n += SHL_HEB[w[i].replace(/[^a-z]/g, '')];
  return n;
}
function shlSiman(t, n) {
  const N = String(n), he = typeof gem === 'function' ? gem(+n) : '';
  if (new RegExp(`(siman|si'?man|simon|סימן|סי'|\\bo\\.?c\\.?|\\by\\.?d\\.?|\\be\\.?h\\.?|\\bc\\.?m\\.?|orach chaim|orach chayim|yoreh de'?ah|even ha'?ezer|choshen mishpat)\\s*[:#]?\\s*${N}(?!\\d)`, 'i').test(t)) return true;
  if (new RegExp(`(^|[^\\w\\d])${N}:\\d`).test(t)) return true;
  if (he && new RegExp(`(סימן|סי')\\s*${he}(?![\\u05D0-\\u05EA])`).test(t.replace(/["'׳״]/g, ''))) return true;
  return false;
}
function shlCtx() {
  const p = decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean);
  const daf = (book, a, yer, pk) => ({ label: `${book} ${a}`, pk, a, urls: [...SHP_FEATURED.map(n => SHL + 'book=' + encodeURIComponent(book) + '&daf=' + a + '&teacher=' + encodeURIComponent(n)), SHL + 'book=' + encodeURIComponent(book) + '&daf=' + a, ...['Tosafos', 'Rashi', 'amud', 'chazara', 'daf yomi', 'iyun', 'shiur'].map(q => SHL + 'book=' + encodeURIComponent(book) + '&daf=' + a + '&q=' + encodeURIComponent(q))],
    ok: x => (shpCover(x.title, a) || shlHebDaf(x.title) === parseInt(a)) && (yer || !/yerushalmi/i.test(x.title)), what: 'this daf' });
  const bk = pk => (typeof bookOf === 'function' && bookOf(pk)) || null;
  if (p[0] === 'elucidated' && p[1] && p[2]) { if (etbYer(p[1])) return /^\d+[ab]$/.test(p[2]) ? daf('Shekalim', p[2], true, 'jerusalem-talmud-shekalim') : null; const b = bk(p[1]); return b ? daf(b.t, p[2], false, b.p) : null; }
  if (p[0] === 't' && p[1] && /^\d+[ab]$/.test(p[2] || '')) { const b = bk(p[1]); return b && b.k === 'bavli' ? daf(b.t, p[2], false, b.p) : null; }
  if (p[0] === 't' && p[1] && /^\d+$/.test(p[2] || '')) { const b = bk(p[1]); if (!b || b.k !== 'rambam') return null; const n = p[2];
    const nm = b.n.replace(/^Hilchos\s+/i, ''), heN = b.he.replace(/^הלכות\s+/, '');
    const w1 = nm.split(/\s+/).find(w => w.replace(/[^a-z]/gi, '').length >= 4) || nm.split(/\s+/)[0];
    const wl = w1.toLowerCase().replace(/[^a-z]/g, ''), wre = new RegExp(wl.split('').map((c, i) => /[aeiouy]/.test(c) ? '' : (c === 's' && i === wl.length - 1 ? '[st]' : c === 'h' && i === wl.length - 1 ? 'h?' : c) + "[aeiouy'’]*").join(''), 'i');
    const heW = heN.split(/\s+/)[0], he = typeof gem === 'function' ? gem(+n) : '';
    const perek = t => new RegExp(`(chapter|perek|ch\\.|פרק)\\s*#?\\s*${n}(?!\\d)|(^|[^\\d:])${n}:\\d`, 'i').test(t) || new RegExp(w1.replace(/[^a-z]/gi, '').slice(0, 4) + `[a-z'’]*\\s*${n}(?!\\d|:)`, 'i').test(t)
      || (he && new RegExp(`(פרק\\s*${he}(?![\\u05D0-\\u05EA])|(^|[^\\u05D0-\\u05EA])${he}:[\\u05D0-\\u05EA])`).test(t.replace(/["'׳״]/g, '')));
    return { label: `${b.n} ${n}`, what: 'this perek',
      urls: [SHL + 'q=' + encodeURIComponent(`Rambam ${nm} chapter ${n}`), SHL + 'q=' + encodeURIComponent(`Rambam ${nm} perek ${n}`), SHL + 'q=' + encodeURIComponent(`רמב"ם ${b.he} פרק ${he}`)],
      ok: x => /rambam|רמב|mishneh torah|hilch|הלכות|maimon|yad ha/i.test(x.title + ' ' + x.series) && (wre.test(x.title) || x.title.replace(/["'׳״]/g, '').includes(heW)) && perek(x.title) }; }
  if ((p[0] === 'tosafos' || p[0] === 'rashi') && p[1] && /^\d+[ab]$/.test(p[2] || '')) { const e = typeof tosEd === 'function' && tosEd(p[1]); const b = e && bk(e.p); return b ? daf(b.t, p[2], false, b.p) : null; }
  if (p[0] === 'read' && SHL_SEC[p[1]] && /^\d+$/.test(p[3] || '')) { const C = SHL_SEC[p[1]], n = p[3], nm = { oc: 'Orach Chaim', yd: "Yoreh De'ah", eh: 'Even HaEzer', cm: 'Choshen Mishpat' }[p[1]];
    const queries = p[1] === 'oc' && p[2] === 'mb' ? ['book=Mishnah Berurah&q={n}', ...C.q] : C.q;
    return { tab: p[2], label: `${nm} ${n}`, urls: queries.map(q => SHL + q.replace('{n}', n).replace(/ /g, '+')), what: 'this siman', ahs: [p[1], +n],
      ok: x => { const t = x.title + ' ' + x.series; return shlSiman(x.title, n) && (C.not ? !C.not.test(x.title) : C.need.test(t)); },
      place: x => shlPlace(p[1], n, x) }; }
  return null;
}
/* where a halachah shiur begins: its siman and se'if, and the work it teaches (Mishnah Berurah, Aruch HaShulchan or Shulchan Aruch) */
function shlPlace(sec, n, x) {
  const t = x.title, ts = t + ' ' + x.series, N = String(n);
  const w = /aruch\s*ha\s*shulchan|arukh\s*ha\s*shulchan|ערוך השולחן/i.test(ts) ? 'ah' : sec === 'oc' && /mishn?a\w*\s*b[e'’]?r[ue]r|\bM\.?B\d*\b|dirshu|משנה ברורה|משנ[״\x22]ב|daf yomi b['’ ]?halach|\bpage\s*\d{1,3}\s*[ab]\b|\bamud\s*\d{1,3}\b/i.test(ts) ? 'mb' : 'sa';
  let sim = n, seif = 0, m;
  const r = t.match(/(?:^|[^\d:.])(\d{1,3})\s*[:.]\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\s*[:.]\s*\d/);
  if (r && +r[1] < n && +r[3] >= n) { sim = +r[1]; seif = +r[2]; }
  else if ((m = t.match(new RegExp(`(?:^|[^\\d:.])${N}\\s*[:.]\\s*(\\d{1,3})(?!\\d)`)))) seif = +m[1];
  else if ((m = t.match(new RegExp(`(?:siman|si'?man|סימן)\\s*${N}\\s*[,-]?\\s*(?:s'?e?'?if|seif|se'if|sif|סעיף|ס')\\s*#?(\\d{1,3})`, 'i')))) seif = +m[1];
  return `#/read/${sec}/${w}/${sim}${seif ? '/s' + seif : ''}`;
}
/* Arukh HaShulchan Yomi (AishDas): the episodes that learn this siman, from the podcast's own list (data/etb/ahs_yomi.json) */
let AHSY = null;
async function ahsYomi(sec, n) {
  try { if (!AHSY) AHSY = await fetch('data/etb/ahs_yomi.json').then(r => r.json()); } catch (e) { return []; }
  const S = { oc: 'o', yd: 'y', eh: 'e', cm: 'c' }[sec], N = { o: 'OC', y: 'YD', e: 'EH', c: 'CM' }[S];
  return AHSY.e.filter(e => e[1] === S && e[2].includes(n)).map(e => { const a = e[2][0], b = e[2][e[2].length - 1];
    return { title: `Arukh HaShulchan Yomi, Day ${e[0]} (${N} ${a}${e[4] ? ':' + e[4] : ''}${b !== a ? '–' + b : ''})`, link: `#/read/${sec}/ah/${a}${e[4] ? '/s' + e[4] : ''}`, inapp: 1, teacher: 'Arukh HaShulchan Yomi', series: 'AishDas · the title opens the Aruch HaShulchan where the shiur begins', au: AHSY.base + e[3] + '.mp3' }; });
}
/* the daf index of shiurim (data/etb/shiurim/<masechta>.json): OUTorah's shiurim by the daf each is filed under, with the amud its title names,
   and Rabbi Pessin's Rashi shiurim; s = [title, teacher, series, audio, page, seconds, kind (T Tosafos, R Rashi)], a = { '2a': [...], '2': [...whole daf] } */
const SHIX = {};
async function shIx(pk) { if (!pk) return null; if (!(pk in SHIX)) SHIX[pk] = fetch('data/etb/shiurim/' + pk + '.json').then(r => r.ok ? r.json() : null).catch(() => null); return SHIX[pk]; }
async function shIxFor(pk, a) {
  const X = await shIx(pk); if (!X) return [];
  const d = String(parseInt(a)), o = [];
  for (const [k, whole] of [[a, 0], [d, 1]]) for (const i of (X.a[k] || [])) { const r = X.s[i];
    o.push({ title: r[0], teacher: r[1], series: r[2], au: r[3], link: r[4], kind: r[6] || '', whole }); }
  return o;
}
/* English shiurim only: no title in Hebrew letters alone, and none marked Yiddish, Hebrew (Ivrit), Spanish or Russian */
function shlEnglish(x) { const t = x.title || ''; return /[A-Za-z]{2}/.test(t) && !/yiddish|\bivrit\b|\bhebrew\b|espa[nñ]ol|spanish|russian|עברית|אידיש/i.test(t + ' ' + (x.series || '')); }
/* Mishnah Berurah Yomi (Dirshu Daf Yomi B'Halacha) from OUTorah, by the siman and se'if each shiur covers (data/etb/shiurim/mb.json) */
let MBY = null;
async function mbIndex() {
  // A general Orach Chaim search can return the very same recording under a generic title.
  if (!MBY) MBY = fetch('data/etb/shiurim/mb.json').then(r => r.json()).then(({ s }) => ({
    rows: s, urls: new Set(s.flatMap(r => [r[3], r[4]]).filter(Boolean))
  })).catch(() => { MBY = null; return null; });
  return MBY;
}
function mbYomi(rows, n) {
  return rows.filter(r => r[6] <= n && n <= r[8]).map(r => ({ title: `${r[0]} (MB ${r[6]}:${r[7]}${r[8] !== r[6] || r[9] !== r[7] ? '–' + (r[8] !== r[6] ? r[8] + ':' : '') + r[9] : ''})`, link: `#/read/oc/mb/${r[6]}/s${r[7]}`, ext: r[4], inapp: 1, teacher: r[1], series: r[2] + ' · the title opens the Mishnah Berurah where the shiur begins', au: r[3] }));
}
// Keep the Reader's own recordings available while other shiurim are being looked up.
async function etbMasterShiurim(book, amud, host) {
  const home = tosHref('tos-' + book), title = esc(masterTosfos[book]);
  const show = (note, label, target = '') => {
    if (!host.isConnected) return;
    host.innerHTML = `<div class="ka-over"><div><b>Master Tosfos · Rabbi Kosman</b><small>${esc(note)}</small></div>
      <a class="chip shs-in" data-master-tosfos data-shp-done="1" href="${home}${target ? '/' + target : ''}">${label}</a></div>`;
  };
  show('Checking this amud…', 'All ' + title);
  try {
    const { groups } = await getJSON('data/tos/' + book + '-audio.json');
    const count = groups.reduce((n, [a, , tracks]) => n + (a === amud ? tracks.length : 0), 0);
    if (count) {
      show(count + (count === 1 ? ' recording' : ' recordings') + ' on this amud', 'Open ' + title + ' ' + amud + ' ›', amud);
      return;
    }
    const order = a => parseInt(a, 10) * 2 + Number(a.endsWith('b'));
    const next = groups.find(([a]) => order(a) > order(amud))?.[0];
    show('No Master Tosfos recording on this amud.', next ? 'Next audio · ' + next + ' ›' : 'All ' + title, next);
  } catch {
    show('The recording list is unavailable right now.', 'Open ' + title);
  }
}

/* ---- Shiurim on a daf, laid out like the daf itself: the Gemara in the middle, Rashi on the right, Tosafos on the left.
   The Gemara: the amud shiurim (Oraysa, Amud HaYomi) and the daf shiurim. Rashi: Rabbi Pessin (the whole daf, both amudim).
   Tosafos: Rabbi Schwartzberg (each amud on its own) and Master Tosfos with Rabbi Kosman, dibbur by dibbur. ---- */
const SH3_MAX = 6;
const DAF_TOP = ['rosner', 'lebowitz|leibowitz', 'schwartzberg', 'stefansky|stefanski', 'bornstein'];
function sh3Item(x) {
  const play = x.au ? `<button type="button" class="shp-listen sh3-play" data-src="${esc(x.au)}" data-sht="${esc(x.title + ' — ' + x.teacher)}" data-shu="${esc(x.link)}" aria-label="Play ${esc(x.title)}" title="Play here">▶</button>`
    : `<a class="sh3-play sh3-out" href="${esc(x.link)}" target="_blank" rel="noopener" data-shp-done="1" aria-label="Open the shiur's page" title="Open the shiur's page">↗</a>`;
  const who = String(x.teacher || '').split(';')[0].trim(), se = String(x.series || '').trim();
  const by = [who, se && se !== who && !/^(all:|oraysa|outorah|torahanytime)/i.test(se) && !se.endsWith(who) ? se : '', x.whole ? 'the whole daf' : ''].filter(Boolean).map(esc).join(' · ');
  return `<li class="sh3-it">${play}<div class="sh3-tx"><a href="${esc(x.link)}" target="_blank" rel="noopener" data-shp-done="1">${esc(x.title)}</a>${by ? `<div class="sh3-by">${by}</div>` : ''}</div></li>`;
}
function sh3List(L, empty) {
  if (!L.length) return empty ? `<p class="sh3-empty">${empty}</p>` : '';
  const a = L.slice(0, SH3_MAX), b = L.slice(SH3_MAX);
  return `<ul class="sh3-list">${a.map(sh3Item).join('')}</ul>` + (b.length ? `<details class="sh3-more"><summary>${b.length} more</summary><ul class="sh3-list">${b.map(sh3Item).join('')}</ul></details>` : '');
}
const sh3Sub = (t, n) => `<div class="sh3-sub">${t}${n ? `<span>${n}</span>` : ''}</div>`;
const sh3Col = (k, he, en, body) => `<section class="sh3-col sh3-${k}" aria-label="${en}"><header class="sh3-hd"><bdi class="he" dir="rtl" lang="he">${he}</bdi><span class="en">${en}</span></header>${body}</section>`;
async function sh3Kosman(book, amud) {
  try {
    const [{ groups }, F] = await Promise.all([getJSON('data/tos/' + book + '-audio.json'), getJSON('data/tos/tos-' + book + '/' + amud + '.json.gz').catch(() => null)]);
    const ns = [...new Set(groups.filter(([a, n]) => a === amud && n > 0).map(([, n]) => n))].sort((x, y) => x - y);
    if (!ns.length) { const order = a => parseInt(a, 10) * 2 + Number(a.endsWith('b')); const nx = groups.find(([a]) => order(a) > order(amud))?.[0];
      return `<p class="sh3-empty">No Master Tosfos recording on this amud.${nx ? ` <a class="shs-in" data-shp-done="1" href="${tosHref('tos-' + book)}/${nx}">Next: ${esc(nx)} ›</a>` : ''}</p>`; }
    const dh = n => { const d = F && F.d && F.d[n - 1]; if (!d) return ''; const t = document.createElement('textarea'); t.innerHTML = String(d.h || '').replace(/<[^>]+>/g, ''); t.innerHTML = t.value; return t.value.split(/\s+/).slice(0, 5).join(' '); };
    return `<ul class="sh3-list sh3-ka">${ns.map(n => `<li class="sh3-it"><a class="sh3-num shs-in" data-shp-done="1" href="${tosHref('tos-' + book)}/${amud}/${n}" title="Open this Tosfos">${n}</a><div class="sh3-tx"><a class="shs-in" data-shp-done="1" href="${tosHref('tos-' + book)}/${amud}/${n}"><bdi dir="rtl" lang="he" class="sh3-dh">${esc(dh(n)) || 'Tosfos ' + n}</bdi></a><kid-audio data-book="${book}" data-k-ref="${amud}:${n}"></kid-audio></div></li>`).join('')}</ul>`;
  } catch (e) { return '<p class="sh3-empty">The Master Tosfos recordings could not be opened right now.</p>'; }
}
async function sh3Render(host, c, L, master) {
  const A = c.a;
  const R = L.filter(x => x.kind === 'R'), T = L.filter(x => x.kind === 'T'), G = L.filter(x => x.kind !== 'R' && x.kind !== 'T');
  const pessin = R.filter(x => /pessin/i.test(x.teacher)), rOther = R.filter(x => !/pessin/i.test(x.teacher));
  pessin.sort((x, y) => (/rashi only/i.test(y.title) ? 1 : 0) - (/rashi only/i.test(x.title) ? 1 : 0));
  const want = c.a.endsWith('a') ? /amud\s*(a|aleph|alef)\b/i : /amud\s*(b|beis|bet|bais)\b/i;
  const sb = T.filter(x => /schwartzberg/i.test(x.teacher)).sort((x, y) => (want.test(y.title) ? 1 : 0) - (want.test(x.title) ? 1 : 0) || (x.whole ? 1 : 0) - (y.whole ? 1 : 0)), tOther = T.filter(x => !/schwartzberg/i.test(x.teacher));
  const dafRank = x => { const t = String(x.teacher || '').toLowerCase(); const i = DAF_TOP.findIndex(n => new RegExp(n).test(t)); return i < 0 ? 99 : i; };
  const amudSeries = x => /amud\s*(ha)?yomi|amud shiur|oraysa|daf academy/i.test(x.series + ' ' + x.teacher + ' ' + x.title);
  const dafSeries = x => /daf\s*yomi|daf biyun|daf hashavua/i.test(x.series) || dafRank(x) < 99;
  const namesAmud = x => new RegExp('(^|[^\\d])0*' + parseInt(A) + '\\s*[ab](?![a-z])|amud\\s*(a|b|aleph|alef|beis|bet|bais)\\b', 'i').test(x.title);
  const isAmud = x => !x.whole && (amudSeries(x) || (!dafSeries(x) && namesAmud(x)));
  const amudL = G.filter(isAmud), dafL = G.filter(x => !isAmud(x)).sort((x, y) => dafRank(x) - dafRank(y));
  const side = c.a.endsWith('a') ? 'Amud Aleph' : 'Amud Beis';
  const amudC = sh3Sub('Amud Yomi · Oraysa', side) + sh3List(amudL, 'No amud shiur found for this amud.'), dafC = sh3Sub('Daf Yomi', 'Daf ' + parseInt(c.a)) + sh3List(dafL, 'No daf shiur found right now.');
  const rashi = sh3Sub('Rabbi Pessin', 'both amudim') + sh3List(pessin, 'No shiur by Rabbi Pessin on this daf.') + (rOther.length ? sh3Sub('More on Rashi') + sh3List(rOther) : '');
  const tosHead = sh3Sub('Rabbi Schwartzberg', side) + sh3List(sb, 'No shiur by Rabbi Schwartzberg on this amud.');
  const kaSlot = master ? sh3Sub('Master Tosfos · Rabbi Kosman', 'each Tosfos') + '<div class="sh3-kaslot"><p class="sh3-empty">Opening…</p></div>' : '';
  const tos = tosHead + kaSlot + (tOther.length ? sh3Sub('More on Tosafos') + sh3List(tOther) : '');
  host.innerHTML = `<div class="sh3 sh3-4">${sh3Col('tos', 'תוספות', 'Tosafos', tos)}${sh3Col('daf', 'דף יומי', 'Daf Yomi', dafC)}${sh3Col('amud', 'עמוד יומי', 'Amud Yomi · Oraysa', amudC)}${sh3Col('rashi', 'רש״י', 'Rashi', rashi)}</div><p class="sh3-foot">▶ plays here and keeps your place · ↗ opens the shiur’s page</p>`;
  host.querySelectorAll('a[href]').forEach(x => x.dataset.shpDone = 1);
  if (master) { const slot = host.querySelector('.sh3-kaslot'), html = await sh3Kosman(c.pk, c.a); if (slot && slot.isConnected) { slot.innerHTML = html; slot.querySelectorAll('a[href]').forEach(x => x.dataset.shpDone = 1); } }
}
async function etbShiurim() {
  const c = shlCtx(); if (!c) return;
  const pgKind = (location.hash.match(/^#\/(tosafos|rashi)\//) || [])[1] || '';
  const master = pgKind !== 'rashi' && typeof masterTosfos !== 'undefined' && Object.hasOwn(masterTosfos, c.pk) && /^\d+[ab]$/.test(c.a);
  $('#noteTitle').textContent = `Shiurim on ${c.label}`;
  const results = document.createElement('div');
  results.className = 'shs-results';
  results.innerHTML = '<p class="loading">Finding shiurim…</p>';
  $('#noteBody').replaceChildren(results);
  $('#noteModal').hidden = false;
  // a siman in the Mishnah Berurah, Aruch HaShulchan, Shulchan Aruch HaRav or Shulchan Aruch: laid out like the page (shiurim3.js)
  const hal = !!(c.ahs && window.Shiurim3 && ['mb', 'ah', 'harav', 'sa'].includes(c.tab));
  $('#noteModal .modal-card').classList.toggle('shs-wide', hal);
  if (hal) { await Shiurim3.render(results, c.ahs[0], c.ahs[1], { work: c.tab, mbOwn: c.tab === 'mb' }); results.querySelectorAll('a[href]').forEach(x => x.dataset.shpDone = 1); return; }
  let mbPanel = false;
  if (c.tab === 'mb' && c.ahs?.[0] === 'oc' && typeof mbAudio !== 'undefined') {
    const host = document.createElement('div');
    results.before(host);
    $('#noteModal .modal-card').scrollTop = 0;
    mbPanel = mbAudio.all(host,c.ahs[1]);
  }
  const three = !!(c.pk && /^\d+[ab]$/.test(c.a || '') && !pgKind && !c.tab && !c.place);
  $('#noteModal .modal-card').classList.toggle('shs-wide', three);
  if (master && !three) {
    const local = document.createElement('div');
    results.before(local);
    etbMasterShiurim(c.pk, c.a, local);
  }
  const T = await Promise.all(c.urls.map((u, i) => new Promise(r => setTimeout(r, i * 180)).then(() => fetch(u)).then(r => r.text()).catch(() => '')));
  const t = T.join('\n'), busy = /Rate limited/i.test(t);
  const seen = new Set(), seenT = new Set();
  let L = [];
  for (const ln of t.split('\n')) {
    const m = ln.match(/^- \*\*\[([^\]]+)\]\(([^)]+)\)\*\*\s*—\s*([^·]*)·\s*([^—(]*)/); if (!m) continue;
    const [, title, link, teacher, series] = m; const x = { title: title.trim(), link, teacher: teacher.trim(), series: series.trim() };
    const tk = (x.title + '|' + x.teacher).toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(link) || seenT.has(tk) || !c.ok(x) || !shlEnglish(x)) continue; seen.add(link); seenT.add(tk);
    x.au = (ln.match(/\[(?:audio|video)\]\(([^)]+)\)/) || [])[1] || ''; if (c.place) { x.ext = x.link; x.link = c.place(x); x.inapp = 1; } L.push(x);
  }
  if (c.pk) { const pg = (location.hash.match(/^#\/(tosafos|rashi)\//) || [])[1], want = pg === 'tosafos' ? 'T' : pg === 'rashi' ? 'R' : '';
    const S = (await shIxFor(c.pk, c.a)).filter(x => !seen.has(x.link) && !L.some(y => y.au && y.au === x.au));
    S.forEach(x => seen.add(x.link)); L.push(...S); L.forEach(x => { const ts = x.title + ' ' + x.series; x.kind = x.kind || (/tosaf|tosf|תוספות/i.test(ts) ? 'T' : /\brashi\b|רש"י/i.test(ts) ? 'R' : ''); x.rank = want && x.kind === want ? 0 : 1; }); }
  // on a daf: Rabbi Lebowitz, Rabbi Rosner, Rabbi Bornstein, Rabbi Schwartzberg, then the amud shiurim (Oraysa, then Amud Hayomi); each one's main shiur before his intro or review
  const DAF_ORDER = ['lebowitz', 'rosner', 'bornstein', 'schwartzberg'];
  const AMUD_ORDER = ['sorscher', 'medlov', 'dahan', 'jungreis', 'sonnenschein', 'oraysa', 'hofstedter', 'greenfeld', 'gabi fried', 'elimelech friedman', 'ralbag', 'daf academy', 'cynamon', 'yoni levin', 'avigdor miller'];
  const fav = x => { const t = x.teacher.toLowerCase(), se = (x.series + ' ' + t).toLowerCase(); const i = DAF_ORDER.findIndex(n => t.includes(n));
    if (i >= 0 && !/amud|oraysa/.test(se)) return i;
    if (/amud shiur|amud hayomi|oraysa/.test(se)) { const j = AMUD_ORDER.findIndex(n => se.includes(n)); return 10 + (j < 0 ? 30 : j); }
    return /pessin/.test(t) ? 50 : -1; };
  const sub = x => { const s = (x.series + ' ' + x.title).toLowerCase(); return /intro|review|chazara|chazarah|5 minute|bites|lomdus|biyun|in practice|halacha/.test(s) ? 2 : /torahanytime|tosaf|tosf/.test(s) ? 1 : 0; };
  L.sort((x, y) => { if ((x.rank ?? 1) !== (y.rank ?? 1)) return (x.rank ?? 1) - (y.rank ?? 1); const fx = fav(x), fy = fav(y); if (fx !== fy) return (fx < 0 ? 99 : fx) - (fy < 0 ? 99 : fy); if (fx >= 0 && sub(x) !== sub(y)) return sub(x) - sub(y); if ((x.whole ? 1 : 0) !== (y.whole ? 1 : 0)) return (x.whole ? 1 : 0) - (y.whole ? 1 : 0); return (y.au ? 1 : 0) - (x.au ? 1 : 0); });
  const tab = c.tab;
  if (c.ahs?.[0] === 'oc') {
    if (tab !== 'mb') L = L.filter(x => !shlMBPage(x.link));
    if (tab === 'mb' || L.length) {
      const mb = await mbIndex();
      if (mb) {
        L = L.filter(x => !mb.urls.has(x.au) && !mb.urls.has(x.ext));
        if (tab === 'mb' && !(await mbPanel)) L.unshift(...mbYomi(mb.rows, c.ahs[1]));
      }
    }
  }
  if (c.ahs && tab !== 'mb' && tab !== 'sa') L.unshift(...await ahsYomi(c.ahs[0], c.ahs[1]));
  /* on the Tosafos and Rashi pages only Tosafos or Rashi shiurim; in the Aruch HaShulchan, Mishnah Berurah and Shulchan Aruch tabs only shiurim on that work */
  const workOf = x => (String(x.link || '').match(/^#\/read\/\w+\/(\w+)\//) || [])[1] || '';
  let only = '';
  if (pgKind === 'tosafos') { L.splice(0, L.length, ...L.filter(x => x.kind === 'T')); only = 'Tosafos '; }
  else if (pgKind === 'rashi') { L.splice(0, L.length, ...L.filter(x => x.kind === 'R')); only = 'Rashi '; }
  else if (c.place && tab) {   // Kitzur Shulchan Aruch shiurim are not on the Shulchan Aruch itself; other works (Shulchan Aruch HaRav, Kaf HaChaim…) list only their own
    const kitzur = x => /kitzur|קיצור/i.test(x.title + ' ' + x.series);
    L.splice(0, L.length, ...L.filter(x => workOf(x) === tab && !kitzur(x)));
    only = ({ ah: 'Aruch HaShulchan', mb: 'Mishnah Berurah', sa: 'Shulchan Aruch' }[tab] || (document.querySelector('.tab.on, .tab[aria-selected=true]')?.textContent || '').trim() || 'matching') + ' '; }
  if (!results.isConnected || $('#noteModal').hidden) return;
  if (mbPanel && await mbPanel) {
    if (!results.isConnected || $('#noteModal').hidden) return;
    if (!L.length) { results.innerHTML = ''; return; }
    only = 'additional Mishnah Berurah ';
  }
  if (three) { await sh3Render(results, c, L, master); return; }
  results.innerHTML = L.length ? `<p class="shs-note">${c.pk ? `${L.length} ${only}shiur${L.length === 1 ? '' : 'im'} on ${c.what}: from OUTorah and TorahAnytime (any whose title names the other amud are left out), Rabbi Pessin's Rashi shiurim, and what TorahLM finds by title.` : `${only ? L.length + ' ' + only + (L.length === 1 ? 'shiur' : 'shiurim') : 'Shiurim'} whose title names ${c.what}.`} ▶ plays here; ${c.place ? 'the title opens the text where the shiur begins, ↗ the shiur’s page' : 'the title opens the shiur'}.</p><ul class="shs-list">${L.map(x => `<li><a href="${esc(x.link)}"${x.inapp ? ' class="shs-in"' : ' target="_blank" rel="noopener"'}>${esc(x.title)}</a>${x.ext ? ` <a class="shs-ext" href="${esc(x.ext)}" target="_blank" rel="noopener" title="Open the shiur's page">↗</a>` : ''}${x.au ? ` <button type="button" class="shp-listen" data-src="${esc(x.au)}" data-sht="${esc(x.title + ' — ' + x.teacher)}" data-shu="${esc(x.link)}">▶ Listen</button>` : ''}<div class="shs-by">${esc(x.teacher)}${x.series && x.series !== x.teacher ? ' · ' + esc(x.series) : ''}${x.whole ? ' · the whole daf' : ''}</div></li>`).join('')}</ul>`
    : busy ? '<p>TorahLM is busy right now. Please try again in a minute.</p>' : `<p>No ${master ? 'other ' : ''}${only}shiurim naming ${c.what} were found right now.</p>`;
  results.querySelectorAll('a[href]').forEach(x => x.dataset.shpDone = 1);
}
document.addEventListener('click', e => {
  if (e.target.closest('#etbShiur')) { e.preventDefault(); etbShiurim(); return; }
  const link = e.target.closest('a.shs-in');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const m = $('#noteModal'); if (m) m.hidden = true;
  if (link.closest('.mb-list') && link.hash === location.hash) {
    e.preventDefault();
    const a = link.hash.split('/')[5];
    if (a) jump(a);
    return;
  }
  if (link.hasAttribute('data-master-tosfos') && link.hash === location.hash) {
    e.preventDefault();
    const overview = $('#view kid-audio[data-page]');
    if (!overview) { go(link.hash); return; }
    overview.scrollIntoView({ block: 'center' });
    overview.querySelector('button, a')?.focus({ preventScroll: true });
  }
}, true);
/* put the 🎧 button on every amud and siman view that does not draw its own */
function shlButton() {
  if (document.getElementById('etbShiur') || !shlCtx()) return;
  const host = document.querySelector('#view .toolbar .controls') || document.querySelector('#view .toolbar'); if (!host) return;
  const what = /#\/read\//.test(location.hash) ? 'siman' : /#\/t\/mishneh-torah/.test(location.hash) ? 'perek' : 'amud';
  host.insertAdjacentHTML('afterbegin', `<button class="chip" id="etbShiur" type="button">🎧 Shiurim on this ${what}</button>`);
}
/* on the Rashi pages, Rabbi Pessin's shiur on the daf (his Rashi-only series first); on the Tosafos pages, Rabbi Schwartzberg's Tosafos shiur on each amud */
const SHL_FEAT = {};
async function shlFeatured() {
  const p = decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean);
  if ((p[0] !== 'rashi' && p[0] !== 'tosafos') || !/^\d+[ab]$/.test(p[2] || '') || document.getElementById('shlFeat')) return;
  const e = typeof tosEd === 'function' && tosEd(p[1]), b = e && typeof bookOf === 'function' && bookOf(e.p); if (!b) return;
  const a = p[2], d = parseInt(a), rashi = p[0] === 'rashi' && /^rashi-/.test(p[1]), tos = p[0] === 'tosafos' && /^tos-/.test(p[1]); if (!rashi && !tos) return;
  const host = document.querySelector('#view .toolbar .controls'); if (!host) return;
  host.insertAdjacentHTML('beforeend', '<span id="shlFeat"></span>');
  const key = (rashi ? 'R' + b.p + ':' + d : 'T' + b.p + ':' + a); let L = SHL_FEAT[key];
  if (!L) {   // the daf index first; TorahLM's search only when the index has none
    const S = (await shIxFor(b.p, a)).filter(x => x.au && (rashi ? x.kind === 'R' && /pessin/i.test(x.teacher) : x.kind === 'T' && !x.whole));
    if (S.length) { L = S; if (tos) L.sort((x, y) => (/schwartzberg/i.test(y.teacher) ? 1 : 0) - (/schwartzberg/i.test(x.teacher) ? 1 : 0)); if (rashi) L.sort((x, y) => (/rashi only/i.test(y.title) ? 1 : 0) - (/rashi only/i.test(x.title) ? 1 : 0)); SHL_FEAT[key] = L; }
  }
  if (!L) {
    const base = SHL + 'book=' + encodeURIComponent(b.t) + '&daf=' + a;
    const t = (await Promise.all((rashi ? [base + '&teacher=Moshe+Pessin'] : [base + '&teacher=Schwartzberg&q=Tosafos', base + '&q=Tosafos', base + '&q=Tosfos']).map((u, i) => new Promise(r => setTimeout(r, i * 180)).then(() => fetch(u)).then(r => r.text()).catch(() => '')))).join('\n'); L = [];
    for (const ln of t.split('\n')) { const m = ln.match(/^- \*\*\[([^\]]+)\]\(([^)]+)\)\*\*\s*—\s*([^·]*)·\s*([^—(]*)/); if (!m) continue;
      const title = m[1].trim(), au = (ln.match(/\[(?:audio|video)\]\(([^)]+)\)/) || [])[1] || '';
      if (!au || !(shpCover(title, a) || shlHebDaf(title) === d) || (tos && !/tosaf|tosf|tosef|תוספות|תוס'/i.test(m[1] + ' ' + m[4]))) continue;
      if (!L.some(x => x.au === au)) L.push({ title, au, link: m[2], teacher: m[3].trim() }); }
    if (rashi) L.sort((x, y) => (/rashi only/i.test(y.title) ? 1 : 0) - (/rashi only/i.test(x.title) ? 1 : 0));
    if (tos) { const want = a.endsWith('a') ? /amud\s+a/i : /amud\s+b/i, sz = x => (/schwartzberg/i.test(x.teacher) ? 2 : 0) + (want.test(x.title) ? 1 : 0); L.sort((x, y) => sz(y) - sz(x)); }
    SHL_FEAT[key] = L;
  }
  const el = document.getElementById('shlFeat'); if (!el || !L.length) return;
  const who = rashi ? 'Rabbi Pessin' : 'Rabbi Schwartzberg';
  el.innerHTML = L.slice(0, rashi ? 1 : 3).map(x => `<button type="button" class="shp-listen shl-feat" data-src="${esc(x.au)}" data-sht="${esc(x.title + ' — ' + x.teacher)}" data-shu="${esc(x.link)}" title="${esc(x.title + ' — ' + x.teacher)}">▶ ${/schwartzberg/i.test(x.teacher) || rashi ? who : esc(x.teacher.split(';')[0])}: ${esc(x.title)}</button>`).join('');
}
new MutationObserver(() => { shlButton(); shlFeatured(); }).observe(document.getElementById('view') || document.body, { childList: true, subtree: false });
window.addEventListener('hashchange', () => setTimeout(() => { shlButton(); shlFeatured(); }, 50));

/* ---- Reader view for Kollel Iyun Hadaf (dafyomi.co.il) pages: fetched live through the library's relay and shown in the
   reader's own fonts and colors, scrolled to the entry the link names, with credit and the original one tap away ---- */
const DY_RELAY = 'https://akiva-publishing-kisvei-rav-tzadok.akivagutnicki.workers.dev/dafyomi-page?p=';
const DY_KEEP = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'OL', 'UL', 'LI', 'TABLE', 'TBODY', 'TR', 'TD', 'TH', 'H1', 'H2', 'H3', 'H4', 'H5', 'BLOCKQUOTE', 'SPAN', 'DIV', 'A', 'SUP', 'SUB', 'DL', 'DT', 'DD']);
function dyClean(src, base) {
  const out = document.createDocumentFragment();
  const walk = (n, into) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { into.appendChild(document.createTextNode(c.nodeValue)); continue; }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName.toUpperCase();
      if (['SCRIPT', 'STYLE', 'IMG', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'NOSCRIPT', 'HEAD', 'TITLE', 'META', 'LINK', 'SVG'].includes(tag)) continue;
      const t = DY_KEEP.has(tag) ? tag : tag === 'FONT' ? 'SPAN' : tag === 'CENTER' ? 'DIV' : null;
      if (!t) { walk(c, into); continue; }
      const el = document.createElement(t);
      const nm = c.getAttribute('name') || c.getAttribute('id'); if (nm) el.id = 'dy-' + nm;
      if (c.getAttribute('dir')) el.setAttribute('dir', c.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr');
      if (t === 'A') { const h = c.getAttribute('href'); if (h && !/^\s*javascript:/i.test(h)) { try { const u = new URL(h, base); if (/^https?:$/.test(u.protocol)) { el.href = u.href; el.target = '_blank'; el.rel = 'noopener'; } } catch {} } }
      if (/[\u05d0-\u05ea]/.test(c.textContent) && !/[A-Za-z]{3}/.test(c.textContent)) el.setAttribute('dir', 'rtl'), el.className = 'dy-he';
      walk(c, el); into.appendChild(el);
    }
  };
  walk(src, out); return out;
}
async function dyReader(url, title) {
  const u = new URL(url), m = $('#webModal'), card = m.querySelector('.web-card');
  let box = document.getElementById('dyReader'); if (!box) { box = document.createElement('div'); box.id = 'dyReader'; box.className = 'dy-reader'; card.appendChild(box); }
  $('#webTitle').textContent = title || 'Dafyomi Background (Kollel Iyun Hadaf)'; $('#webOut').href = url;
  $('#webFrame').hidden = true; $('#webFrame').src = 'about:blank'; box.hidden = false; box.innerHTML = '<p class="loading">Opening the page…</p>'; m.hidden = false;
  try {
    const r = await fetch(DY_RELAY + encodeURIComponent(u.pathname)); if (!r.ok) throw Error(r.status);
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    box.innerHTML = ''; box.appendChild(dyClean(doc.body, 'https://www.dafyomi.co.il' + u.pathname));
    box.insertAdjacentHTML('beforeend', `<p class="dy-credit">From the Kollel Iyun Hadaf of Har Nof (dafyomi.co.il), shown here in reader view. <a href="${esc(url)}" target="_blank" rel="noopener">Open the original page ↗</a></p>`);
    box.querySelectorAll('[style]').forEach(x => x.removeAttribute('style'));
    const id = u.hash ? decodeURIComponent(u.hash.slice(1)) : '';
    const t = id && (box.querySelector('#' + CSS.escape('dy-' + id)));
    if (t) { const blk = t.closest('p,li,tr,div,dd') || t; blk.classList.add('dy-hit'); setTimeout(() => blk.scrollIntoView({ block: 'start' }), 30); } else box.scrollTop = 0;
  } catch (e) { box.hidden = true; $('#webFrame').hidden = false; $('#webFrame').src = url; }
}
if (typeof openWeb === 'function') { const _openWeb = openWeb; openWeb = function (url, title) {
  let h = ''; try { h = new URL(url).hostname; } catch {}
  if (/(^|\.)dafyomi\.co\.il$/.test(h) && /\.html?$/i.test(new URL(url).pathname)) return dyReader(url, title);
  const b = document.getElementById('dyReader'); if (b) b.hidden = true; $('#webFrame').hidden = false; return _openWeb(url, title); }; }
document.addEventListener('click', e => { if (e.target.closest('#webClose')) { const b = document.getElementById('dyReader'); if (b) { b.hidden = true; b.innerHTML = ''; } } }, true);

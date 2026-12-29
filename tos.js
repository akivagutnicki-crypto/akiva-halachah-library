/* Tosafos, the Ran and Rashi: Akiva Publishing's bilingual editions (Tosafos on Shas, Ran on Nedarim, Rashi), read on its own and beside the
   Gemara. Each dibbur is tied to its Gemara line, both ways: the Bavli marks the words each Tosafos begins on and its side
   column follows the line in view with the Tosafos on it; the Tosafos reader's side column follows the dibbur in view with
   its Gemara line and that line's connections. Footnotes open like the halachah works' notes; sources open in the app. */
'use strict';
let TOSIX = null;
async function tosIndex() { if (!TOSIX) TOSIX = await getJSON('data/tos/index.json'); return TOSIX; }
const tosEd = id => TOSIX && TOSIX.editions.find(e => e.e === id);
const tosName = e => e.kn ? e.kn + ' on ' + e.n : e.k === 'ran' ? 'Ran on ' + e.n : e.k === 'rashi' ? 'Rashi on ' + e.n : e.k === 'rashbam' ? 'Rashbam on ' + e.n : 'Tosafos ' + e.n;
const tosHe = e => (e.khe ? e.khe + ' ' : e.k === 'ran' ? 'ר״ן ' : e.k === 'rashi' ? 'רַשִׁ״י ' : e.k === 'rashbam' ? 'רַשְׁבַּ״ם ' : 'תּוֹסָפוֹת ') + e.he;
const KN = e => e.kn ? e.kn : e.k === 'ran' ? 'Ran' : e.k === 'rashi' ? 'Rashi' : e.k === 'rashbam' ? 'Rashbam' : 'Tosafos';         // short name of an edition's commentary
const KIK = e => e.k === 'ran' ? 'The Ran' : KN(e);
const RREF = (e, r) => e.kn ? String(r).replace(/^(Rashi|Rashbam|Commentary of the Rosh) on /, e.kn + ' on ') : r;   // an edition with its own name (the Mefaresh on Nedarim) shows it on its refs
const RASHIK = k => k === 'rashi' || k === 'rashbam' || k === 'rosh';   // Rashi's section also holds the Rashbam and the Rosh (Nedarim)                               // Rashi's section also holds the Rashbam
const RT = e => e && RASHIK(e.k) ? 'rashi' : 'tosafos';                           // its section of the app
const tosHref = id => `#/${RT(tosEd(id))}/${id}`;
const SECTN = sect => sect === 'rashi' ? 'Rashi' : 'Tosafos';
const inSect = (e, sect) => (sect === 'rashi') === RASHIK(e.k);
const tosFile = (ed, a) => getJSON(`data/tos/${ed}/${a}.json.gz`);
const SECT = { introduction: 'Opening', question: 'Question', answer: 'Answer', difficulty: 'Difficulty', resolution: 'Resolution', proof: 'Proof',
  conclusion: 'Conclusion', ruling: 'Ruling', explanation: 'Explanation', objection: 'Objection', alternative: 'Alternative answer', comparison: 'Comparison' };
SECT.bottom_line_halacha = 'Halachah lema’aseh'; SECT.alternative_answer = 'Alternative answer'; SECT.new_shakla = 'New shakla v’taria';
const sectName = t => { t = String(t || '').toLowerCase(); if (SECT[t]) return SECT[t]; t = t.replace(/_/g, ' '); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const masterTosfos = {"kiddushin": "Kiddushin", "makkot": "Makkos", "gittin": "Gittin", "ketubot": "Kesubos", "yevamot": "Yevamos", "bava-metzia": "Bava Metzia", "bava-kamma": "Bava Kamma"};
function audioFor(ed, attrs) {
  const k = ed.slice(4);
  return ed.startsWith('tos-') && Object.hasOwn(masterTosfos, k)
    ? '<kid-audio data-book="' + k + '" ' + attrs + '></kid-audio>' : '';
}
let TOSV = null;   // the open Tosafos amud: {e, F}

/* ---------- one dibbur, in the halachah works' interlinear form ---------- */
function dibburHTML(ed, F, i, opts = {}) {
  const d = F.d[i], e = tosEd(ed);
  const gl = d.l ? `<a class="chip tos-gl" href="#/t/${e.p}/${F.a}/${d.l}">Gemara, line ${d.l} ›</a>` : '';
  let h = `<div class="tdib" id="d${i + 1}" data-i="${i}">
   <p class="h2 tos-dh" data-a="d${i + 1}"><span class="num"><b>[${i + 1}] </b></span><span class="he">${d.h}</span><span class="sep"> — </span><span class="en"><b>${esc(d.e)}</b>${(d.fn || []).map(k => `<sup class="n tn" data-n="${k}">${k}</sup>`).join('')}</span></p>
   <div class="tos-meta"><span class="tos-ref">${esc(RREF(e, d.r))}</span>${opts.reader === false ? `<a class="chip" href="${tosHref(ed)}/${F.a}/${i + 1}">Open in the ${KN(e)} reader ›</a>` : ''}${gl}</div>${audioFor(ed, `data-k-ref="${F.a}:${i + 1}"`)}`;
  const H = F.html ? (x => x) : esc;   // newer editions carry their notes and English as HTML (links, note marks)
  for (const [type, note, ph] of d.s) {
    if (note || type) h += `<p class="corr${/^summary/i.test(type) ? ' tos-sum' : ''}"><span class="en"><i><b>${esc(F.html ? type : sectName(type))}</b></i></span>${note ? `<span class="sep"> — </span><span class="en">${H(note)}</span>` : ''}</p>`;
    if (ph.length) h += `<p>${ph.map(([he, en, fn]) => `<span class="he">${esc(he)}</span><span class="sep"> — </span><span class="en"><b>${H(en)}</b>${fn.map(k => `<sup class="n tn" data-n="${k}">${k}</sup>`).join('')} </span>`).join('')}</p>`;
  }
  if (d.m.length) h += `<details class="mef"${opts.openMef ? ' open' : ''}><summary>Meforshim on this ${KN(e)} · ${d.m.length}</summary>${F.html ? '<p class="conn-desc">Also at their footnote marks in the text.</p>' : ''}${d.m.map(k => `<div class="mef-c"><p class="en">${F.notes[k]}</p></div>`).join('')}</details>`;
  return h + '</div>';
}

/* ---------- the Tosafos section ---------- */
async function tosHome(ed, amud, n, sect = 'tosafos') {
  await tosIndex(); await toc();
  if (ed && amud) return tosReader(ed, amud, n);
  S.view = 'tos'; setNav(sect); sidebar();
  if (ed) { const e = tosEd(ed); if (!e) { $('#view').innerHTML = '<div class="empty">This edition is not in the library.</div>'; return; }
    crumbs([['Library', '#/'], [SECTN(RT(e)), '#/' + RT(e)], [tosName(e)]]);
    const dafs = {}; for (const [a, c] of e.amudim) { const k = a.slice(0, -1); (dafs[k] = dafs[k] || []).push([a, c]); }
    $('#view').innerHTML = `<a class="back" href="#/${RT(e)}">← ${SECTN(RT(e))}</a><div class="section-head"><div><div class="kick">${KIK(e)} · bilingual edition</div><h2>${esc(tosName(e))}<span class="he">${esc(tosHe(e))}</span></h2></div></div>
     <p class="prose">${e.dhs.toLocaleString()} dibburim. Each opens with the Hebrew and English, the analysis phrase by phrase with its footnotes, and the meforshim, beside its line in the Gemara.</p>
     ${audioFor(ed, 'data-page="home"')}
     <div class="tt-grid bavli">${Object.entries(dafs).map(([k, as]) => `<div class="tt-daf"><span class="d">${k}</span><span class="dh">${gem(+k)}</span>${as.map(([a, c]) => `<a href="${tosHref(ed)}/${a}" data-amud="${a}" aria-label="${a}, ${c} dibburim" title="${c} dibburim">${a.slice(-1) === 'a' ? '.' : ':'}</a>`).join('')}</div>`).join('')}</div>`;
    window.scrollTo(0, 0); return; }
  crumbs([['Library', '#/'], [SECTN(sect)]]);
  const order = {}; (await getJSON('data/toc.json')).forEach((b, i) => { if (b.k === 'bavli') order[b.p] = i; });   // Shas order; the Rashbam beside Rashi
  const groups = {}; for (const e of TOSIX.editions.filter(x => inSect(x, sect)).sort((x, y) => (order[x.p] ?? 999) - (order[y.p] ?? 999) || (x.k === 'rashbam') - (y.k === 'rashbam'))) (groups[e.g] = groups[e.g] || []).push(e);
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">Akiva Publishing bilingual edition</div><h2>${sect === 'rashi' ? 'Rashi<span class="he">רַשִׁ״י</span>' : 'Tosafos<span class="he">תּוֹסָפוֹת</span>'}</h2></div></div>
   <p class="prose">${sect === 'rashi' ? 'Rashi on Shas: each Rashi in vocalized Hebrew with every roshei teivos expanded, its Gemara background and an elucidation, Rashi’s words phrase by phrase in English, and footnotes on the sources with their links.' : 'Tosafos on Shas and the Ran on Nedarim: the vocalized Hebrew with English phrase by phrase, an analysis of each dibbur, footnotes on the sources, and the meforshim.'} Every ${sect === 'rashi' ? 'Rashi' : 'dibbur'} is tied to its line in the Gemara, both ways: as you read, the side column follows with the Gemara line and its connections, and in the Gemara its opening words are marked.</p>
   ${sect === 'tosafos' ? '<kid-audio data-page="directory"></kid-audio>' : ''}
   ${Object.entries(groups).map(([g, es]) => `<div class="tt-group"><div class="kick">${esc(g)}</div><div class="tt-books">${es.map(e => `<a class="tt-book" href="${tosHref(e.e)}"><span class="n">${esc(e.kn ? e.kn + ' · ' + e.n : e.k === 'ran' ? 'Ran · ' + e.n : e.k === 'rashbam' ? 'Rashbam · ' + e.n : e.n)}</span><span class="h">${esc(e.khe ? e.khe + ' ' + e.he : e.k === 'ran' ? 'ר״ן ' + e.he : e.k === 'rashbam' ? 'רַשְׁבַּ״ם ' + e.he : e.he)}</span><span class="c">${e.dhs.toLocaleString()} ${e.kn ? 'entries' : e.k === 'rashi' ? 'Rashis' : e.k === 'rashbam' ? 'Rashbams' : 'dibburim'}</span></a>`).join('')}</div></div>`).join('')}`;
  window.scrollTo(0, 0);
}

async function tosReader(ed, amud, n) {
  const e = tosEd(ed); S.view = 'tos'; setNav(RT(e)); sidebar();
  const ix = e ? e.amudim.findIndex(x => x[0] === amud) : -1;
  if (ix < 0) { $('#view').innerHTML = '<div class="empty">No dibbur on this amud.</div>'; return; }
  const b = bookOf(e.p);
  crumbs([['Library', '#/'], [SECTN(RT(e)), '#/' + RT(e)], [tosName(e), tosHref(ed)], ['Daf ' + amud]]);
  const nav = (j, t) => j >= 0 && j < e.amudim.length ? `<a href="${tosHref(ed)}/${e.amudim[j][0]}">${t}</a>` : '<span></span>';
  const pager = `${nav(ix - 1, '← Daf ' + (e.amudim[ix - 1]?.[0] || ''))}${nav(ix + 1, 'Daf ' + (e.amudim[ix + 1]?.[0] || '') + ' →')}`;
  const L = b ? chunkLabel(b, amud) : { en: 'Daf ' + amud, he: '' };
  $('#view').innerHTML = `<a class="back" href="${tosHref(ed)}">← ${esc(tosName(e))}</a>
  <div class="r-head"><div><div class="kick">${KIK(e)} · bilingual edition</div><h1>${esc(tosName(e))} · ${esc(L.en)}</h1><p class="r-sub" lang="he" dir="rtl" style="font-family:var(--he);font-size:22px">${esc(tosHe(e))} · ${L.he}</p></div>
    <button class="icon-btn" id="tosBm" aria-label="Bookmark">${store.get('bookmarks', []).some(x => x.h === `${tosHref(ed)}/${amud}`) ? '★' : '☆'}</button></div>
  <div class="toolbar"><div class="pager tt-pager">${pager}</div><div class="controls"><a class="chip" href="#/t/${e.p}/${amud}">The Gemara on this amud ›</a></div></div>
  ${audioFor(ed, `data-page="${amud}"`)}
  <div class="reader" id="reader"><article class="text tos-text" id="text"><div class="loading">Loading…</div></article><aside class="side-col" id="sideCol"></aside></div>
  <div class="pager">${pager}</div>`;
  applyLang();
  let F, G = null, X = null;
  try { [F, G, X] = await Promise.all([tosFile(ed, amud), getJSON(`data/texts/${e.p}/${amud}.json.gz`).catch(() => null), getJSON(`data/x/${e.p}/${amud}.json.gz`).catch(() => null)]); }
  catch (err) { $('#text').innerHTML = `<div class="empty">Could not load (${esc(err.message)}). If you are offline, open it once online first.</div>`; return; }
  TOSV = { e, ed, F, G, X, cur: -1 };
  $('#text').innerHTML = F.d.map((_, i) => dibburHTML(ed, F, i)).join('');
  $('#topCtl').innerHTML = `<select id="tosAmud" aria-label="Daf">${e.amudim.map(([a]) => `<option ${a === amud ? 'selected' : ''}>${a}</option>`).join('')}</select><select id="tosDib" aria-label="Dibbur"><option value="">Dibbur</option>${F.d.map((d, i) => `<option value="${i + 1}">${i + 1}. ${esc(d.h.replace(/[\u0591-\u05C7]/g, '').split(/\s+/).slice(0, 4).join(' '))}</option>`).join('')}</select>`;
  followScroll('#text .tdib', el => tosSide(+el.dataset.i));
  if (n) { const el = $('#d' + n); if (el) { el.classList.add('sel'); el.scrollIntoView({ block: 'start' }); tosSide(+n - 1); } } else { window.scrollTo(0, 0); tosSide(0); }
  const h = `${tosHref(ed)}/${amud}`, list = store.get('history', []).filter(x => x.h !== h);
  list.unshift({ h, t: `${tosName(e)} · Daf ${amud}`, at: Date.now() }); store.set('history', list.slice(0, 200));
}

/* the side column of the Tosafos reader: the Gemara line of the dibbur in view, with its connections */
function tosSide(i) {
  const V = TOSV; if (!V || i === V.cur || !V.F.d[i]) return; V.cur = i;
  const d = V.F.d[i], e = V.e, side = $('#sideCol'); if (!side) return;
  $$('#text .tdib.on').forEach(x => x.classList.remove('on')); $('#d' + (i + 1))?.classList.add('on');
  let h = `<div><div class="kick">Following · dibbur ${i + 1}</div><p class="conn-desc">${esc(RREF(e, d.r))}</p></div>`;
  if (d.l && V.G && V.G.s[d.l - 1]) {
    const [he, en] = V.G.s[d.l - 1];
    h += `<div><div class="kick">The Gemara · ${esc(e.n)} ${V.F.a}, line ${d.l}</div><a class="tos-gem" href="#/t/${e.p}/${V.F.a}/${d.l}"><span class="he" lang="he" dir="rtl">${he}</span>${en ? `<span class="en">${en}</span>` : ''}</a>
      <div class="conn"><a href="#/t/${e.p}/${V.F.a}/${d.l}"><span class="cw">Talmud Bavli</span>Open the Gemara at this line ↗</a></div></div>`;
    const others = V.F.d.map((x, j) => [x, j]).filter(([x, j]) => x.l === d.l && j !== i);
    if (others.length) h += `<div><div class="kick">More on this line</div><div class="conn">${others.map(([x, j]) => `<a href="${tosHref(V.ed)}/${V.F.a}/${j + 1}"><span class="cw">Dibbur ${j + 1}</span><span lang="he" dir="rtl" style="font-family:var(--he)">${esc(x.h)}</span></a>`).join('')}</div></div>`;
    const sib = TOSIX.editions.filter(x => x.p === e.p && x.e !== V.ed && x.amudim.some(a => a[0] === V.F.a));
    for (const s of sib) h += `<div><div class="kick">${esc(tosName(s))}</div><div class="conn"><a href="${tosHref(s.e)}/${V.F.a}"><span class="cw">${KIK(s)}</span>Daf ${V.F.a} ↗</a></div></div>`;
    if (V.X) {
      const cm = (V.X.c || {})[d.l] || [], ln = (V.X.l || {})[d.l] || [], hl = (V.X.h || []).filter(x => x[0] === d.l);
      if (hl.length) h += `<div><div class="kick">In the halachah · ${hl.length}</div><div class="conn">${hl.slice(0, 12).map(x => `<a href="#/read/${x[4]}/${x[3]}/${x[5]}${x[6] ? '/' + x[6] : ''}"><span class="cw">${esc(WORKS[x[3]]?.name || x[3])}</span>${esc(workLabel(x).replace(/^[^·]*· /, ''))} ↗</a>`).join('')}</div></div>`;
      if (cm.length) h += `<div><div class="kick">Meforshim on this line</div><div class="conn">${cm.map(([lab, ref]) => `<button data-ref="${esc(ref)}">${esc(lab)}</button>`).join('')}</div></div>`;
      if (ln.length) h += `<div><div class="kick">Connections of this line</div>${linkGroups(ln)}</div>`;
    }
  } else h += `<div><p class="conn-desc">This dibbur is not tied to a single line. <a href="#/t/${e.p}/${V.F.a}">Open the amud in the Gemara ↗</a></p></div>`;
  dock(d.l ? `<span class="k">Dibbur ${i + 1}</span><a href="#/t/${e.p}/${V.F.a}/${d.l}"><b>Gemara</b> line ${d.l} ›</a><button data-tosgem="${d.l}">Read the line</button>` : '');
  h += `<div><div class="kick">How to read</div><p class="conn-desc">Scroll: this column follows the dibbur in view. Tap a footnote number for its note, an underlined source to read it beside the text.</p></div>`;
  side.innerHTML = h.replace(/(<div><div class="kick">How to read)/, '<div id="tosHal"></div>$1'); side.scrollTop = 0;
  tosHalachah(e, V.F.a).then(x => { const el = $('#tosHal'); if (el && V.cur === i) el.innerHTML = x; }).catch(() => {});
}
/* the halachah works that cite this commentary on this amud (the Mafteach: "Tosafot on Berakhot", "Rashi on Berakhot", "Ran on Nedarim") */
let MFIX = null;
async function tosHalachah(e, a) {
  if (!MFIX) MFIX = await getJSON('data/mafteach/index.json');
  const b = bookOf(e.p); const name = `${{ ran: 'Ran', rashi: 'Rashi', rashbam: 'Rashbam', rosh: 'Rosh' }[e.k] || 'Tosafot'} on ${b.t}`;
  const info = (MFIX.meforshim || {})[name]; if (!info) return '';
  const L = ((await getJSON(`data/mafteach/meforshim/${info.f}.json.gz`))[a] || []).filter(x => x[3] || !x[4]);
  if (!L.length) return '';
  const seen = new Set(), rows = L.filter(x => { const k = x.slice(0, 4).join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  const WO = ['sa', 'mb', 'ah', 'harav', 'kh', 'heatid'], SO = ['oc', 'yd', 'eh', 'cm', 'zeraim', 'kodashim', 'taharot', 'shonot'];
  rows.sort((p, q) => WO.indexOf(p[0]) - WO.indexOf(q[0]) || SO.indexOf(p[1]) - SO.indexOf(q[1]) || String(p[2]).localeCompare(String(q[2]), 'en', { numeric: true }));
  return `<div><div class="kick">The halachah citing ${KN(e)} on ${esc(e.n)} ${a} · ${rows.length}</div><div class="conn">${rows.slice(0, 16).map(x =>
    `<a href="#/read/${x[1]}/${x[0]}/${x[2]}${x[3] ? '/' + x[3] : ''}"><span class="cw">${esc(WORKS[x[0]]?.name || x[0])}</span>${esc({ oc: 'OC', yd: 'YD', eh: 'EH', cm: 'CM' }[x[1]] || x[1][0].toUpperCase() + x[1].slice(1))} ${esc(String(x[2]).replace(/^h/, '§'))}${x[3] ? ' · ' + esc(x[3].replace(/^s/, 'se\u2019if ').replace(/^k/, 's.k. ').replace(/^o/, 'os ')) : ''}${x[4] ? ' (note)' : ''}</a>`).join('')}${rows.length > 16 ? `<a href="#/mafteach/meforshim/${encodeURIComponent(name)}"><span class="cw">Mafteach</span>All ${rows.length} ›</a>` : ''}</div></div>`;
}

/* ---------- the Bavli: Tosafos on each line, marked, and a side column that follows the line in view ---------- */
async function tosForAmud(p, a) {
  await tosIndex().catch(() => null); if (!TOSIX) return [];
  const eds = TOSIX.editions.filter(e => e.p === p && e.amudim.some(x => x[0] === a));
  eds.sort((x, y) => RASHIK(y.k) - RASHIK(x.k) || (x.k === 'rashi' ? -1 : 0));   // Rashi first, as on the page
  return Promise.all(eds.map(async e => ({ e, F: await tosFile(e.e, a).catch(() => null) }))).then(L => L.filter(x => x.F));
}
async function tosOnBavli() {
  if (!SRC || SRC.b.k !== 'bavli') return;
  const S0 = SRC; const T = await tosForAmud(S0.b.p, S0.chunk); if (SRC !== S0) return;
  S0.tos = T;
  const byLine = {};
  for (const { e, F } of T) F.d.forEach((d, i) => { if (d.l) (byLine[d.l] = byLine[d.l] || []).push({ e, F, i }); });
  S0.tosLine = byLine;
  for (const [l, L] of Object.entries(byLine)) {
    const seg = $('#s' + l); if (!seg) continue;
    const bd = seg.querySelector('.tbadges');
    const by = {}; for (const x of L) (by[x.e.e] = by[x.e.e] || []).push(x);
    for (const [ed, xs] of Object.entries(by).reverse()) bd.insertAdjacentHTML('afterbegin', `<button class="tb tos${RASHIK(xs[0].e.k) ? ' rsh' : ''}" data-tosline="${l}" data-ed="${ed}">${KN(xs[0].e)} · ${xs.length}</button>`);
    const he = seg.querySelector('.heb'); if (!he) continue;
    const W = new Map(); for (const x of L) { const w = x.F.d[x.i].w; if (w) for (let k = w[0]; k <= w[1]; k++) W.set(k, `${x.e.e}|${x.i}`); }
    if (W.size) markTos(he, W);
  }
  if (T.length) {
    $('#sideCol').insertAdjacentHTML('afterbegin', '<div id="tosFollow"></div>');
    followScroll('#text .tseg', el => bavliFollow(+el.dataset.s));
  }
}
function markTos(el, W) {
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
  let wi = -1, inW = false;
  for (const node of nodes) {
    const parts = []; let buf = '', bk = '';
    for (const ch of node.nodeValue) {
      const ws = /\s/.test(ch); if (!ws && !inW) { wi++; inW = true; } if (ws) inW = false;
      const k = ws ? (W.get(wi) && W.get(wi) === W.get(wi + 1) ? W.get(wi) : '') : (W.get(wi) || '');
      if (k !== bk) { if (buf) parts.push([buf, bk]); buf = ''; bk = k; } buf += ch;
    }
    if (buf) parts.push([buf, bk]);
    if (parts.some(x => x[1])) { const f = document.createDocumentFragment();
      for (const [s, k] of parts) { if (k) { const m = document.createElement('mark'); m.className = 'tosm' + (/^rash(i|bam)-/.test(k) ? ' rsm' : ''); m.dataset.t = k; m.textContent = s; f.append(m); } else f.append(s); }
      node.replaceWith(f); }
  }
}
/* the side column follows the line in view: its Tosafos (and Ran), or a note that the line has none */
function bavliFollow(l) {
  const box = $('#tosFollow'); if (!box || !SRC || box.dataset.l === String(l)) return; box.dataset.l = l;
  const L = (SRC.tosLine || {})[l] || [];
  if (!L.length) { const ks = [...new Set((SRC.tos || []).map(x => KN(x.e)))].join(' or '); box.innerHTML = `<div class="kick">${ks} · line ${l}</div><p class="conn-desc">No ${ks} on this line. Keep scrolling: the next one appears here.</p>`; dock(''); return; }
  dock(`<span class="k">Line ${l}</span>${L.map(({ e, F, i }) => `<button data-tosopen="${e.e}|${i}"><b>${KN(e)}</b> <span lang="he" dir="rtl">${F.d[i].h}</span></button>`).join('')}`);
  box.innerHTML = `<div class="kick">On line ${l} · ${L.map(x => KN(x.e)).filter((v, i, a) => a.indexOf(v) === i).join(' and ')}</div>` +
    L.map(({ e, F, i }) => `<div class="tos-card" data-ed="${e.e}" data-i="${i}"><div class="tos-card-h"><span class="cw">${esc(tosName(e))} · ${esc(F.d[i].r.replace(/^.* /, ''))}</span><span class="he" lang="he" dir="rtl">${F.d[i].h}</span><span class="en">${esc(F.d[i].e)}</span></div>
      <p class="tos-card-q" lang="he" dir="rtl">${esc(F.d[i].s.flatMap(s => s[2].map(p => p[0])).join(' ').slice(0, 260))}…</p>
      <div class="tos-card-a"><button class="chip" data-tosopen="${e.e}|${i}">Read it here</button><a class="chip" href="${tosHref(e.e)}/${F.a}/${i + 1}">Open in the ${KN(e)} reader ›</a></div></div>`).join('');
}
/* a Tosafos in the panel, with its footnotes */
let TOSP = null;
function tosPanel(ed, F, i) {
  const e = tosEd(ed);
  if (PCUR && !$('#panel').hidden) PSTACK.push(PCUR);
  PCUR = () => tosPanel(ed, F, i);
  const P = $('#panel'); P.hidden = false; P.className = 'panel mode-' + (S.panelLang || 'both');
  $('#panelKicker').textContent = KIK(e); $('#panelTitle').textContent = F.d[i].r;
  $('#panelTools').innerHTML = `${PSTACK.length ? '<button class="chip" data-pback="1">← Back</button>' : ''}<a class="chip strong" href="${tosHref(ed)}/${F.a}/${i + 1}">Open in the ${KN(e)} reader ›</a>${F.d[i].l ? `<a class="chip" href="#/t/${e.p}/${F.a}/${F.d[i].l}">Gemara, line ${F.d[i].l}</a>` : ''}${['both', 'he', 'en'].map(l => `<button class="chip ${l === (S.panelLang || 'both') ? 'on' : ''}" data-plang="${l}">${{ both: 'Hebrew + English', he: 'Hebrew', en: 'English' }[l]}</button>`).join('')}`;
  TOSP = F; dock('');
  $('#panelBody').innerHTML = `<div class="text tos-text tos-in-panel">${dibburHTML(ed, F, i, { reader: false, openMef: true })}</div>`; $('#panelBody').scrollTop = 0;
}
/* refs to Tosafos or the Ran open this edition: "Tosafot on Shevuot 2a:2", "Ran on Nedarim 2a:1:1" */
async function tosByRef(ref) {
  const m = String(ref).match(/^(Tosafot|Ran|Rashi|Rashbam) on (.+?) (\d+[ab])(?::(\d+))?(?::(\d+))?/); if (!m) return null;
  await tosIndex().catch(() => null); await toc(); if (!TOSIX) return null;
  const b = TOC.find(x => x.t === m[2] && x.k === 'bavli'); if (!b) return null;
  const e = TOSIX.editions.find(x => x.p === b.p && x.k === ({ Ran: 'ran', Rashi: 'rashi', Rashbam: 'rashbam' }[m[1]] || 'tos')); if (!e || !e.amudim.some(a => a[0] === m[3])) return null;
  const F = await tosFile(e.e, m[3]).catch(() => null); if (!F) return null;
  const want = m[4] ? `${m[3]}:${m[4]}` + (m[5] ? `:${m[5]}` : '') : '';
  let i = want ? F.d.findIndex(d => d.r.endsWith(' ' + want) || d.r.includes(' ' + want + ':')) : 0;
  if (i < 0 && m[5]) return null;   // a dibbur this edition does not have: Sefaria's text of it is opened
  return { ed: e.e, F, i: i < 0 ? 0 : i };
}
const _openSourceT = openSource;
openSource = async function (ref, opts = {}) {
  const t = await tosByRef(ref).catch(() => null);
  if (t) return tosPanel(t.ed, t.F, t.i);
  return _openSourceT(ref, opts);
};

/* on narrow screens the side column sits under the text: a bar at the foot of the screen follows instead */
function dock(html) {
  let el = $('#tosDock'); if (!el) { el = document.createElement('div'); el.id = 'tosDock'; document.body.append(el); }
  if (!html || innerWidth > 1100) { el.hidden = true; return; } el.innerHTML = html; el.hidden = false;
}
/* follow the element nearest the top of the view while scrolling */
let FOLLOW = null;
function followScroll(sel, cb) {
  if (FOLLOW) window.removeEventListener('scroll', FOLLOW);
  let t = null;
  FOLLOW = () => { if (t) return; t = requestAnimationFrame(() => { t = null;
    const els = $$(sel); if (!els.length) { window.removeEventListener('scroll', FOLLOW); return; }
    const y = Math.min(innerHeight * 0.33, 240); let best = els[0];
    for (const el of els) { if (el.getBoundingClientRect().top <= y) best = el; else break; }
    cb(best); }); };
  window.addEventListener('scroll', FOLLOW, { passive: true }); setTimeout(FOLLOW, 60);
}

/* clicks (window, capture: before the Gemara reader's own line clicks and the app's note clicks) */
window.addEventListener('click', e => {
  const sup = e.target.closest('sup.tn');
  if (sup) { e.stopPropagation(); const inP = sup.closest('#panel'); const F = inP ? TOSP : (TOSV && TOSV.F); const card = sup.closest('.tdib');
    if (!F) return; const d = F.d[+card.dataset.i];
    $('#noteTitle').textContent = `${d.r} · Note ${sup.dataset.n}`; $('#noteBody').innerHTML = F.notes[sup.dataset.n] || ''; $('#noteModal').hidden = false; return; }
  const tb = e.target.closest('[data-tosline]');
  if (tb && SRC && SRC.tosLine) { e.stopPropagation(); const L = SRC.tosLine[tb.dataset.tosline].filter(x => x.e.e === tb.dataset.ed); if (L[0]) tosPanel(L[0].e.e, L[0].F, L[0].i); return; }
  const tg = e.target.closest('[data-tosgem]');
  if (tg && TOSV) { openSource(`${bookOf(TOSV.e.p).t} ${TOSV.F.a}:${tg.dataset.tosgem}`); return; }
  const op = e.target.closest('[data-tosopen]');
  if (op && SRC && SRC.tos) { const [ed, i] = op.dataset.tosopen.split('|'); const T = SRC.tos.find(x => x.e.e === ed); if (T) tosPanel(ed, T.F, +i); return; }
  const mk = e.target.closest('mark.tosm');
  if (mk && SRC && SRC.tos && !window.getSelection().toString()) { e.stopPropagation(); const [ed, i] = mk.dataset.t.split('|'); const T = SRC.tos.find(x => x.e.e === ed); if (T) tosPanel(ed, T.F, +i); return; }
  if (e.target.closest('#tosBm') && TOSV) { const h = `${tosHref(TOSV.ed)}/${TOSV.F.a}`; let bm = store.get('bookmarks', []);
    if (bm.some(x => x.h === h)) bm = bm.filter(x => x.h !== h); else bm.unshift({ h, t: `${tosName(TOSV.e)} · Daf ${TOSV.F.a}`, at: Date.now() });
    store.set('bookmarks', bm); $('#tosBm').textContent = bm.some(x => x.h === h) ? '★' : '☆'; toast(bm.some(x => x.h === h) ? 'Bookmarked' : 'Bookmark removed'); }
}, true);
document.addEventListener('change', e => {
  if (e.target.id === 'tosAmud' && TOSV) go(`${tosHref(TOSV.ed)}/${e.target.value}`);
  if (e.target.id === 'tosDib' && e.target.value) { const el = $('#d' + e.target.value); if (el) el.scrollIntoView({ block: 'start' }); }
});
/* the Bavli reader: add the Tosafos once its page is drawn; leaving a reader stops the following */
const _srcReaderT = srcReader;
srcReader = async function (...a) { await _srcReaderT(...a); await tosOnBavli().catch(err => console.warn('tosafos', err)); };
window.addEventListener('hashchange', () => { if (FOLLOW) { window.removeEventListener('scroll', FOLLOW); FOLLOW = null; } dock(''); });

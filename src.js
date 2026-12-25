/* The Talmud & Rambam readers: every daf of the Bavli, every halachah of the Yerushalmi and every chapter of the
   Mishneh Torah, with the meforshim of each line, Sefaria's links (Tanach, Mishnah, Talmud, Rambam, halachah, Midrash),
   and the places in the library's works that quote the line: those words are marked in the text. */
'use strict';
let TOC = null;
const KIND = { bavli: { name: 'Talmud Bavli', he: 'תַּלְמוּד בַּבְלִי', unit: 'Daf' }, yerushalmi: { name: 'Talmud Yerushalmi', he: 'תַּלְמוּד יְרוּשַׁלְמִי', unit: 'Halachah' }, rambam: { name: 'Mishneh Torah', he: 'מִשְׁנֵה תּוֹרָה', unit: 'Perek' } };
const CAT_ORDER = ['Tanach', 'Mishnah', 'Tosefta', 'Bavli', 'Yerushalmi', 'Rambam', 'Halachah', 'Midrash', 'Talmud'];
const WORK_SEC = { oc: 'Orach Chaim', yd: "Yoreh De'ah", eh: 'Even HaEzer', cm: 'Choshen Mishpat', zeraim: 'Zeraim', kodashim: 'Kodashim', taharot: 'Taharos', shonot: 'Shonos' };
async function toc() { if (!TOC) TOC = await getJSON('data/toc.json'); return TOC; }
function bookOf(pack) { return TOC.find(b => b.p === pack); }
function gem(n) { const o = [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]; let s = '';
  while (n > 0) { if (n === 15) { s += 'טו'; break; } if (n === 16) { s += 'טז'; break; } for (const [v, l] of o) if (n >= v) { s += l; n -= v; break; } } return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; }
function chunkLabel(b, c) {
  if (b.k === 'bavli') { const m = c.match(/^(\d+)([ab])$/); return { en: `Daf ${c}`, he: `דַּף ${gem(+m[1])} ${m[2] === 'a' ? 'ע״א' : 'ע״ב'}` }; }
  if (b.k === 'yerushalmi') { const [p, h] = c.split('-'); return { en: `Perek ${p}, Halachah ${h}`, he: `פֶּרֶק ${gem(+p)} הֲלָכָה ${gem(+h)}` }; }
  return { en: `Perek ${c}`, he: `פֶּרֶק ${gem(+c)}` };
}
function segLabel(b, c, s) { return b.k === 'rambam' ? `${b.n} ${c}:${s}` : b.k === 'bavli' ? `${b.n} ${c}:${s}` : `Yerushalmi ${b.n} ${c.replace('-', ':')}:${s}`; }
function segRef(b, c, s) { return b.k === 'yerushalmi' ? `${b.t} ${c.replace('-', ':')}:${s}` : `${b.t} ${c}:${s}`; }
/* a Bavli / Yerushalmi / Rambam ref -> its place in these readers */
function srcLoc(ref) {
  if (!TOC) return null;
  let m = ref.match(/^(Jerusalem Talmud .+?) (\d+):(\d+)(?::(\d+))?/);
  if (m) { const b = TOC.find(x => x.t === m[1]); return b ? { p: b.p, c: `${m[2]}-${m[3]}`, s: m[4] || '' } : null; }
  m = ref.match(/^(Mishneh Torah, .+?) (\d+)(?::(\d+))?/);
  if (m) { const b = TOC.find(x => x.t === m[1]); return b ? { p: b.p, c: m[2], s: m[3] || '' } : null; }
  m = ref.match(/^(.+?) (\d+[ab])(?::(\d+))?/);
  if (m) { const b = TOC.find(x => x.t === m[1] && x.k === 'bavli'); return b ? { p: b.p, c: m[2], s: m[3] || '' } : null; }
  return null;
}
/* ---------------- library of the three ---------------- */
async function talmudHome(kind, pack) {
  S.view = 'talmud'; setNav('talmud'); sidebar(); await toc();
  const k = kind && KIND[kind] ? kind : 'bavli';
  if (pack) { const b = bookOf(pack); if (b) return bookView(b); }
  crumbs([['Library', '#/'], ['Talmud & Rambam']]);
  const books = TOC.filter(b => b.k === k); const groups = {};
  for (const b of books) (groups[b.g] = groups[b.g] || []).push(b);
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">The sources of the halachah</div><h2>${KIND[k].name}<span class="he">${KIND[k].he}</span></h2></div></div>
  <div class="tabs tt-tabs">${Object.entries(KIND).map(([kk, x]) => `<a class="tab ${kk === k ? 'on' : ''}" href="#/talmud/${kk}">${x.name}</a>`).join('')}</div>
  <p class="prose">Every line with its meforshim and its connections, the way Sefaria shows them, and with the halachah: the words that the Shulchan Aruch digest, Mishnah Berurah, Aruch HaShulchan, Shulchan Aruch HaRav, Kaf HaChaim and Aruch HaShulchan HeAtid quote are marked in the text. Tap a line or a marked phrase.</p>
  ${Object.entries(groups).map(([g, bs]) => `<div class="tt-group"><div class="kick">${esc(g.replace(/^Seder /, 'Seder ').replace(/^Sefer /, 'Sefer '))}</div><div class="tt-books">${bs.map(b => `<a class="tt-book" href="#/talmud/${k}/${b.p}"><span class="n">${esc(b.n)}</span><span class="h">${esc(b.he)}</span><span class="c">${b.ch.length} ${b.k === 'bavli' ? 'amudim' : b.k === 'yerushalmi' ? 'halachos' : 'perakim'}</span></a>`).join('')}</div></div>`).join('')}`;
  window.scrollTo(0, 0);
}
function bookView(b) {
  crumbs([['Library', '#/'], ['Talmud & Rambam', '#/talmud/' + b.k], [b.n]]);
  let grid;
  if (b.k === 'bavli') { const dafs = {}; for (const c of b.ch) { const d = c.slice(0, -1); (dafs[d] = dafs[d] || []).push(c); }
    grid = Object.entries(dafs).map(([d, cs]) => `<div class="tt-daf"><span class="d">${d}</span><span class="dh">${gem(+d)}</span>${cs.map(c => `<a href="#/t/${b.p}/${c}">${c.slice(-1) === 'a' ? '.' : ':'}</a>`).join('')}</div>`).join('');
  } else if (b.k === 'yerushalmi') { const per = {}; for (const c of b.ch) { const [p] = c.split('-'); (per[p] = per[p] || []).push(c); }
    grid = Object.entries(per).map(([p, cs]) => `<div class="tt-per"><div class="kick">Perek ${p} · ${gem(+p)}</div>${cs.map(c => `<a class="chip" href="#/t/${b.p}/${c}">Halachah ${c.split('-')[1]}</a>`).join('')}</div>`).join('');
  } else grid = `<div class="tt-per">${b.ch.map(c => `<a class="chip" href="#/t/${b.p}/${c}">Perek ${c} · ${gem(+c)}</a>`).join('')}</div>`;
  $('#view').innerHTML = `<a class="back" href="#/talmud/${b.k}">← ${KIND[b.k].name}</a><div class="section-head"><div><div class="kick">${KIND[b.k].name}</div><h2>${esc(b.n)}<span class="he">${esc(b.he)}</span></h2></div></div><div class="tt-grid ${b.k}">${grid}</div>`;
  window.scrollTo(0, 0);
}
/* ---------------- the reader ---------------- */
let SRC = null;
async function srcReader(pack, chunk, seg) {
  S.view = 'src'; setNav('talmud'); sidebar(); await toc();
  const b = bookOf(pack); if (!b || !b.ch.includes(chunk)) { $('#view').innerHTML = '<div class="empty">This text is not in the library.</div>'; return; }
  const ix = b.ch.indexOf(chunk), L = chunkLabel(b, chunk);
  crumbs([['Library', '#/'], ['Talmud & Rambam', '#/talmud/' + b.k], [b.n, `#/talmud/${b.k}/${b.p}`], [L.en]]);
  const nav = (i, t) => i >= 0 && i < b.ch.length ? `<a href="#/t/${b.p}/${b.ch[i]}">${t}</a>` : '<span></span>';
  $('#view').innerHTML = `<a class="back" href="#/talmud/${b.k}/${b.p}">← ${esc(b.n)}</a>
  <div class="r-head"><div><div class="kick">${KIND[b.k].name}</div><h1>${esc(b.n)} · ${esc(L.en)}</h1><p class="r-sub" lang="he" dir="rtl" style="font-family:var(--he);font-size:22px">${esc(b.he)} · ${L.he}</p></div>
    <button class="icon-btn" id="srcBm" aria-label="Bookmark">${store.get('bookmarks', []).some(x => x.h === location.hash.split('/').slice(0, 4).join('/')) ? '★' : '☆'}</button></div>
  <div class="toolbar"><div class="pager tt-pager">${nav(ix - 1, '← ' + esc(ix > 0 ? chunkLabel(b, b.ch[ix - 1]).en : ''))}${nav(ix + 1, esc(ix < b.ch.length - 1 ? chunkLabel(b, b.ch[ix + 1]).en : '') + ' →')}</div>
    </div>
  <div class="reader tt-reader" id="reader"><article class="text tt-text" id="text"><div class="loading">Loading…</div></article><aside class="side-col" id="sideCol"></aside></div>
  <div class="pager">${nav(ix - 1, '← ' + esc(ix > 0 ? chunkLabel(b, b.ch[ix - 1]).en : ''))}${nav(ix + 1, esc(ix < b.ch.length - 1 ? chunkLabel(b, b.ch[ix + 1]).en : '') + ' →')}</div>`;
  applyLang();
  let T, X;
  try { [T, X] = await Promise.all([getJSON(`data/texts/${b.p}/${chunk}.json.gz`), getJSON(`data/x/${b.p}/${chunk}.json.gz`).catch(() => ({ c: {}, l: {}, h: [] }))]); }
  catch (e) { $('#text').innerHTML = `<div class="empty">Could not load this text (${esc(e.message)}). If you are offline, open it once online first.</div>`; return; }
  // the Rambam's meforshim live in the text chunk (n)
  const C = Object.assign({}, X.c || {}); if (T.n) for (const [h, L2] of Object.entries(T.n)) C[h] = (C[h] || []).concat(L2);
  SRC = { b, chunk, T, X, C };
  const H = X.h || [], bySeg = {};
  H.forEach((e, i) => { (bySeg[e[0]] = bySeg[e[0]] || []).push(i); });
  $('#text').innerHTML = T.s.map((s, i) => { const n = i + 1, hc = (bySeg[n] || []).length, cc = (C[n] || []).length, lc = (X.l[n] || []).length;
    return `<div class="tseg" data-s="${n}" id="s${n}"><span class="tnum">${b.k === 'rambam' ? gem(n) : n}</span>${s[0] ? `<div class="heb" lang="he" dir="rtl">${s[0]}</div>` : ''}${s[1] ? `<div class="eng">${s[1]}</div>` : ''}
      <div class="tbadges">${hc ? `<button class="tb hl" data-conn="${n}" title="Quoted in the Halachah Library">◆ ${hc} in the halachah</button>` : ''}${cc ? `<button class="tb" data-conn="${n}">${(C[n] || []).map(x => esc(x[0])).slice(0, 4).join(' · ')}${cc > 4 ? ' +' + (cc - 4) : ''}</button>` : ''}${lc ? `<button class="tb" data-conn="${n}">${lc} connection${lc > 1 ? 's' : ''}</button>` : ''}</div></div>`; }).join('') +
    `<div class="lic">${esc(T.l || '')}</div>`;
  if (b.k === 'yerushalmi') yNotesIn(b.p, chunk, n => $(`#text #s${n} .eng`), () => SRC && SRC.T === T && S.view === 'src', T.s.map(s => s[1]));
  // mark the quoted words
  T.s.forEach((s, i) => { const n = i + 1, ids = (bySeg[n] || []).filter(k => H[k][1] >= 0); if (!ids.length) return;
    const he = $(`#s${n} .heb`); if (!he) return; const W = new Map();
    for (const k of ids) for (let w = H[k][1]; w <= H[k][2]; w++) W.set(w, (W.get(w) || []).concat(k));
    markWords(he, W); });
  $('#topCtl').innerHTML = `<select id="chunkSel" aria-label="${b.k === 'bavli' ? 'Daf' : b.k === 'yerushalmi' ? 'Halachah' : 'Perek'}">${b.ch.map(c => `<option value="${c}" ${c === chunk ? 'selected' : ''}>${esc(chunkLabel(b, c).en)}</option>`).join('')}</select><select id="lineSel" aria-label="Line"><option value="">${b.k === 'rambam' ? 'Halachah' : 'Line'}</option>${T.s.map((x, i) => `<option value="${i + 1}">${b.k === 'rambam' ? gem(i + 1) : i + 1}</option>`).join('')}</select>`;
  srcSide();
  if (seg) { const el = $('#s' + seg); if (el) { el.classList.add('sel'); el.scrollIntoView({ block: 'center' }); } } else window.scrollTo(0, 0);
  rememberSrc(b, chunk, L);
}
function rememberSrc(b, chunk, L) {
  const h = `#/t/${b.p}/${chunk}`; const list = store.get('history', []).filter(x => x.h !== h);
  list.unshift({ h, t: `${KIND[b.k].name} · ${b.n} · ${L.en}`, at: Date.now(), title: b.he + ' ' + L.he }); store.set('history', list.slice(0, 200));
}
/* wrap the words of a passage that the works quote; W: word index -> entry ids */
function markWords(el, W) {
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
  let wi = -1, inW = false;
  const keyOf = i => (W.get(i) || []).join(',');
  for (const node of nodes) {
    const t = node.nodeValue, parts = []; let buf = '', bk = '';
    for (const ch of t) {
      const ws = /\s/.test(ch);
      if (!ws && !inW) { wi++; inW = true; } if (ws) inW = false;
      const k = ws ? (keyOf(wi) && keyOf(wi) === keyOf(wi + 1) ? keyOf(wi) : '') : keyOf(wi);
      if (k !== bk) { if (buf) parts.push([buf, bk]); buf = ''; bk = k; } buf += ch;
    }
    if (buf) parts.push([buf, bk]);
    if (parts.some(p => p[1])) { const f = document.createDocumentFragment();
      for (const [s, k] of parts) { if (k) { const m = document.createElement('mark'); m.className = 'hlx'; m.dataset.h = k; m.textContent = s; f.append(m); } else f.append(s); }
      node.replaceWith(f); }
  }
}
/* side column: what cites this amud as a whole */
function srcSide() {
  const { b, X } = SRC; const whole = (X.h || []).map((e, i) => [e, i]).filter(([e]) => !e[0]);
  const lw = X.l['0'] || [];
  let html = `<div><div class="kick">How to read</div><p class="conn-desc">Tap any line for its meforshim and connections. <mark class="hlx">Marked words</mark> are quoted in the library’s works: tap them to see where.${b.k === 'yerushalmi' ? ' A number in the English opens the translator’s footnote.' : ''}</p></div>`;
  if (whole.length) html += `<div><div class="kick">Cited on this ${b.k === 'bavli' ? 'amud' : b.k === 'yerushalmi' ? 'halachah' : 'perek'}</div><div class="conn">${whole.slice(0, 30).map(([e, i]) => libCard(e, i, true)).join('')}</div>${whole.length > 30 ? `<p class="conn-desc">+${whole.length - 30} more</p>` : ''}</div>`;
  const c0 = SRC.C['0'] || [];
  if (c0.length) html += `<div><div class="kick">Meforshim on the ${b.k === 'bavli' ? 'amud' : 'unit'} (not tied to one line)</div>${c0.map(([lab, ref, cs]) => `<details class="mef"><summary>${esc(lab)} · ${cs.length}</summary><div class="mef-c"><a class="s mef-l" data-r="${esc(ref)}" href="#">${esc(lab)}</a>${cs.map(c => `<p class="he">${c}</p>`).join('')}</div></details>`).join('')}</div>`;
  if (lw.length) html += `<div><div class="kick">Connections of the whole ${b.k === 'bavli' ? 'amud' : 'unit'}</div>${linkGroups(lw)}</div>`;
  $('#sideCol').innerHTML = html;
}
function workLabel(e) { const [, , , w, sec, siman, a] = e; return `${e[11] === 'd' ? 'Shulchan Aruch Digest' : (WORKS[w]?.name || w)} · ${WORK_SEC[sec] || sec} ${/^\d+$/.test(siman) ? siman : label(sec, siman)}${a ? ', ' + anchorLabel(w, a) : ''}`; }
function libCard(e, i, short) {
  const [, , , w, sec, siman, a, he, en, note] = e;
  return `<a class="lib-card" data-i="${i}" href="#/read/${sec}/${w}/${siman}${a ? '/' + a : ''}"><span class="w">${esc(workLabel(e))}${note ? ' · note' : ''}</span>${he && !short ? `<span class="he" lang="he" dir="rtl">${esc(he)}</span>` : ''}${en && !short ? `<span class="en">${esc(en)}</span>` : ''}</a>`;
}
function linkGroups(list) {
  const g = {}; for (const [c, r] of list) (g[c] = g[c] || []).push(r);
  return CAT_ORDER.concat(Object.keys(g).filter(k => !CAT_ORDER.includes(k))).filter(k => g[k]).map(k => `<div class="rel-group">${esc(k)} (${g[k].length})</div><div class="rel">${[...new Set(g[k])].slice(0, 80).map(r => `<button data-ref="${esc(r)}">${esc(niceRef(r))}</button>`).join('')}</div>`).join('');
}
function niceRef(r) { if (typeof mtLabel === 'function' && r.startsWith('Mishneh Torah, ')) return 'Rambam, ' + mtLabel(r); return r.replace(/^Jerusalem Talmud /, 'Yerushalmi ').replace(/^Shulchan Arukh, /, 'Shulchan Aruch, '); }
/* the connections of one line, in the panel */
function srcConnections(n, focus) {
  const { b, chunk, X, C } = SRC; const H = X.h || [];
  $$('.tseg.sel').forEach(x => x.classList.remove('sel')); $('#s' + n)?.classList.add('sel');
  history.replaceState(null, '', `#/t/${b.p}/${chunk}/${n}`);
  const P = $('#panel'); P.hidden = false; P.className = 'panel mode-' + (S.panelLang || 'both'); PSTACK.length = 0;
  $('#panelKicker').textContent = 'Connections'; $('#panelTitle').textContent = segLabel(b, chunk, n);
  $('#panelTools').innerHTML = `${['both', 'he', 'en'].map(l => `<button class="chip ${l === (S.panelLang || 'both') ? 'on' : ''}" data-plang="${l}">${{ both: 'Hebrew + English', he: 'Hebrew', en: 'English' }[l]}</button>`).join('')}<a class="chip" href="https://www.sefaria.org/${encodeURIComponent(segRef(b, chunk, n).replace(/ /g, '_')).replace(/%3A/g, '.')}?lang=bi&with=all" target="_blank" rel="noopener">Open on Sefaria ↗</a>`;
  const mine = H.map((e, i) => [e, i]).filter(([e]) => e[0] === n);
  mine.sort((x, y) => ((focus && focus.includes(y[1]) ? 2 : 0) + (y[0][1] >= 0 ? 1 : 0)) - ((focus && focus.includes(x[1]) ? 2 : 0) + (x[0][1] >= 0 ? 1 : 0)));
  const cm = C[n] || [], ln = X.l[n] || [];
  let html = '';
  if (mine.length) html += `<div class="cx"><div class="cx-h">In the Halachah Library <span>${mine.length}</span></div>${mine.map(([e, i]) => {
    const quote = e[1] >= 0 ? quoteOf(n, e[1], e[2]) : '';
    const what = e[9] ? 'note' : e[11] === 'd' ? 'digest of this se’if' : (e[6] ? anchorLabel(e[3], e[6]).toLowerCase() : 'siman opening');
    return `<div class="cx-lib ${focus && focus.includes(i) ? 'focus' : ''}">${libCard(e, i)}${quote ? `<div class="q">Quotes the Gemara’s words: <span lang="he" dir="rtl">${esc(quote)}</span></div>` : ''}<details class="full" data-i="${i}"${focus && focus.includes(i) && e[7] ? ' data-auto="1"' : ''}><summary>Read the full ${esc(what)}</summary><div class="full-body"><div class="loading">Loading…</div></div></details></div>`; }).join('')}</div>`;
  if (cm.length) html += `<div class="cx"><div class="cx-h">Meforshim <span>${cm.length}</span></div>${cm.map(([lab, ref, cs, ap], j) => `<details class="mef"${j < 2 ? ' open' : ''}><summary>${esc(lab)}${ap ? ' <span class="apx" title="Sefaria has no link for this comment; it was placed on this line by its dibur hamaschil">placed by its dibur hamaschil</span>' : ''}</summary><div class="mef-c"><a class="s mef-l" data-r="${esc(ref)}" href="#">${esc(lab)} · ${esc(ref.replace(/^.* on /, ''))}</a>${cs.map(c => `<p class="he">${c}</p>`).join('')}</div></details>`).join('')}</div>`;
  if (ln.length) html += `<div class="cx"><div class="cx-h">Connections <span>${ln.length}</span></div>${linkGroups(ln)}</div>`;
  if (!html) html = '<div class="empty">No connections are recorded for this line yet.</div>';
  html += `<div class="cx"><button class="chip" data-related="${esc(segRef(b, chunk, n))}">More connections from Sefaria</button></div>`;
  $('#panelBody').innerHTML = html; $('#panelBody').scrollTop = 0;
  $$('#panelBody details.full[data-auto]').forEach(d => { d.open = true; loadFull(d); });
  PCUR = () => srcConnections(n, focus);
}
function quoteOf(n, w0, w1) { const he = $(`#s${n} .heb`); if (!he) return ''; return he.textContent.split(/\s+/).filter(Boolean).slice(w0, w1 + 1).join(' '); }
/* a back button in the panel: sources opened from a connections list return to it */
const PSTACK = []; let PCUR = null;
const _openSource = openSource;
openSource = async function (ref, opts = {}) {
  if (!opts.fromBack && PCUR && !$('#panel').hidden) PSTACK.push(PCUR);
  PCUR = () => openSource(ref, { fromBack: true, matched: opts.matched, ctx: opts.ctx, sl: opts.sl });
  await _openSource(ref, opts);
  await toc().catch(() => {});
  const L = srcLoc(ref), tools = $('#panelTools');
  if (L) tools.insertAdjacentHTML('afterbegin', `<a class="chip strong" href="#/t/${L.p}/${L.c}${L.s ? '/' + L.s : ''}">Open the full page ›</a>`);
  if (PSTACK.length) tools.insertAdjacentHTML('afterbegin', '<button class="chip" data-pback="1">← Back</button>');
};
const _closePanel = closePanel;
closePanel = function () { PSTACK.length = 0; PCUR = null; $$('.tseg.sel').forEach(x => x.classList.remove('sel')); _closePanel(); };
document.addEventListener('click', e => {
  if (e.target.closest('[data-pback]')) { const f = PSTACK.pop(); PCUR = null; if (f) f(); return; }
  if (S.view !== 'src' || !SRC) return;
  if (e.target.closest('a,button:not([data-conn])')) return;
  if (e.target.closest('#panel')) return;
  const mk = e.target.closest('mark.hlx'); const seg = e.target.closest('.tseg'); const bc = e.target.closest('[data-conn]');
  if (bc) { srcConnections(+bc.dataset.conn); return; }
  if (seg && !window.getSelection().toString()) srcConnections(+seg.dataset.s, mk && mk.dataset.h ? mk.dataset.h.split(',').map(Number) : null);
}, true);
document.addEventListener('click', e => { if (e.target.closest('#srcBm') && SRC) {
  const h = `#/t/${SRC.b.p}/${SRC.chunk}`; let bm = store.get('bookmarks', []);
  if (bm.some(x => x.h === h)) bm = bm.filter(x => x.h !== h); else bm.unshift({ h, t: `${KIND[SRC.b.k].name} · ${SRC.b.n} · ${chunkLabel(SRC.b, SRC.chunk).en}`, at: Date.now() });
  store.set('bookmarks', bm); $('#srcBm').textContent = bm.some(x => x.h === h) ? '★' : '☆'; toast(bm.some(x => x.h === h) ? 'Bookmarked' : 'Bookmark removed'); } });
document.addEventListener('click', e => { if (e.target.closest('#panel .lib-card')) closePanel(); });

/* the full passage behind a connection: the whole se'if (or digest of it), or the whole note, from the work's own page */
async function loadFull(d) {
  if (d.dataset.done) return; d.dataset.done = '1';
  const e = (SRC.X.h || [])[+d.dataset.i]; const body = d.querySelector('.full-body');
  try {
    const pg = await getJSON(pageUrl(e[3], e[4], e[5]));
    let html = '';
    if (e[9]) html = pg.notes && pg.notes[e[10]] ? pg.notes[e[10]] : '';
    else {
      const B = pg.blocks; let i0 = e[6] ? B.findIndex(b => b.includes(`data-a="${e[6]}"`)) : 0; if (i0 < 0) i0 = 0;
      let i1 = B.findIndex((b, j) => j > i0 && /data-a="/.test(b) && /^<p class="h2"|^<p data-a="/.test(b)); if (i1 < 0) i1 = B.length;
      let part = B.slice(i0, i1).filter(b => !b.startsWith('<p class="em"') && !b.startsWith('<p class="corr"'));
      if (part.length > 80) part = part.slice(0, 80);
      html = part.map(b => b === B[e[10]] ? b.replace(/^<(p|div)/, '<$1 data-quoted="1"') : b).join('');
    }
    body.innerHTML = html ? `<div class="text full-text">${html}</div><a class="chip" href="#/read/${e[4]}/${e[3]}/${e[5]}${e[6] ? '/' + e[6] : ''}">Open in the reader ›</a>` : '<div class="empty">Not found on the page.</div>';
    PAGE_NOTES_PANEL = pg.notes;
  } catch (err) { body.innerHTML = `<div class="empty">Could not load (${esc(err.message)}).</div>`; }
}
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.full') && d.open) loadFull(d); }, true);

document.addEventListener('change', e => { if (e.target.id === 'lineSel' && e.target.value) { const el = $('#s' + e.target.value); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('sel'); setTimeout(() => el.classList.remove('sel'), 1800); } } });
document.addEventListener('change', e => { if (e.target.id === 'chunkSel' && SRC) go(`#/t/${SRC.b.p}/${e.target.value}`); });

/* the footnotes of the Yerushalmi's translator (Heinrich W. Guggenheimer): kept apart from the English, so the page opens
   without waiting for them, and set in as numbers that open the note. data/yn: line -> [place in the English, number, note, notes inside it] */
const ySup = (pack, chunk, n, i, k) => `<sup class="n yn" data-yn="${pack}/${chunk}/${n}/${i}" role="button" tabindex="0" aria-label="Footnote ${esc(k)}">${esc(k)}</sup>`;
async function yNotesIn(pack, chunk, el, still, en) {
  const N = await getJSON(`data/yn/${pack}/${chunk}.json.gz`).catch(() => null); if (!N || !still()) return;
  const y = scrollY, at = [...document.querySelectorAll('.tseg')].find(e => e.getBoundingClientRect().bottom > 0), t0 = at && at.getBoundingClientRect().top;
  for (const n in N) { const e = el(n), t = en[n - 1]; if (!e || !t) continue; let h = '', p = 0;
    N[n].forEach(([o, k], i) => { h += t.slice(p, o) + ySup(pack, chunk, n, i, k); p = o; }); e.innerHTML = h + t.slice(p); }
  // the numbers can push the lines down a little: keep the line that was being read in its place
  if (at && y > 0 && scrollY === y) { const d = at.getBoundingClientRect().top - t0; if (Math.abs(d) > 1) window.scrollBy(0, d); }
}
async function yNote(at, inner) {
  const [pack, chunk, n, i] = at.split('/'); const N = await getJSON(`data/yn/${pack}/${chunk}.json.gz`).catch(() => null);
  const x = N && N[n] && N[n][i]; if (!x) { toast('Could not load the footnote. Check your connection.'); return; }
  await toc().catch(() => {}); const b = TOC && bookOf(pack), q = inner != null && x[3] ? x[3][inner] : null;
  $('#noteTitle').textContent = `${b ? segLabel(b, chunk, n) : ''} · Footnote ${q ? q[0] : x[1]}`;
  $('#noteBody').innerHTML = `${q ? `<button class="chip" data-yb="${esc(at)}">← Footnote ${esc(x[1])}</button>` : ''}<div class="yn-b" data-yn="${esc(at)}">${q ? q[1] : x[2]}</div><p class="yn-by">Heinrich W. Guggenheimer, The Jerusalem Talmud (CC-BY)</p>`;
  $('#noteModal').hidden = false; const c = $('#noteModal .modal-card'); if (c) c.scrollTop = 0;
}
function yTap(e) {
  const t = e.target.closest && e.target.closest('sup.yn,sup.yn-s,[data-yb]'); if (!t) return false;
  if (t.dataset.yb) yNote(t.dataset.yb); else if (t.classList.contains('yn-s')) yNote(t.closest('.yn-b').dataset.yn, +t.dataset.k); else yNote(t.dataset.yn);
  return true;
}
window.addEventListener('click', e => { if (yTap(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('sup.yn,sup.yn-s')) { e.preventDefault(); yTap(e); } });

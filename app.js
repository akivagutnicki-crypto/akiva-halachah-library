/* set before the first await: true once every deferred script (src.js, tos.js, …) has run */
let DCL = false; document.addEventListener('DOMContentLoaded', () => { DCL = true; }, { once: true });
/* The Halachah Library — Akiva Publishing. Static PWA: data in /data (gzip JSON), sources from the local packs,
   then Sefaria's public API. */
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = { get(k, d) { try { const v = localStorage.getItem('hl:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hl:' + k, JSON.stringify(v)); } catch {} } };
const WORKS = {
  sa: { name: 'Shulchan Aruch', tab: 'Shulchan Aruch & Digest', he: 'שֻׁלְחָן עָרוּךְ', desc: 'Interlinear text, Rema, and the se’if-by-se’if digest' },
  mb: { name: 'Mishnah Berurah', tab: 'Mishnah Berurah', he: 'מִשְׁנָה בְּרוּרָה', desc: 'With Biur Halachah and Sha’ar HaTziyun' },
  ah: { name: 'Aruch HaShulchan', tab: 'Aruch HaShulchan', he: 'עָרוּךְ הַשֻּׁלְחָן', desc: 'Rabbi Yechiel Michel Epstein' },
  harav: { name: 'Shulchan Aruch HaRav', tab: 'Shulchan Aruch HaRav', he: 'שֻׁלְחָן עָרוּךְ הָרַב', desc: 'The Alter Rebbe, with Kuntres Acharon' },
  kh: { name: 'Kaf HaChaim', tab: 'Kaf HaChaim', he: 'כַּף הַחַיִּים', desc: 'With Kol Yaakov' },
  bh: { name: 'Be’er HaGolah', tab: 'Be’er HaGolah', he: 'בְּאֵר הַגּוֹלָה', desc: 'The sources of each ruling' },
  heatid: { name: 'Aruch HaShulchan HeAtid', tab: 'Aruch HaShulchan HeAtid', he: 'עָרוּךְ הַשֻּׁלְחָן הֶעָתִיד', desc: 'Zeraim, Kodashim, Taharos and Hilchos Shonos' },
  mt: { name: 'Mishneh Torah', tab: 'Mishneh Torah (Rambam)', he: 'מִשְׁנֵה תּוֹרָה', desc: 'The Rambam’s halachos for each siman' },
};
const SECTION_WORKS = { oc: ['sa', 'mb', 'ah', 'harav', 'kh', 'bh'], yd: ['sa', 'ah', 'harav', 'kh', 'bh'], eh: ['sa', 'ah', 'bh'], cm: ['sa', 'ah', 'harav', 'bh'],
  zeraim: ['heatid', 'mt'], kodashim: ['heatid', 'mt'], taharot: ['heatid', 'mt'], shonot: ['heatid', 'mt'] };
let CAT = null; const cache = new Map();
const S = { view: 'home', sec: store.get('sec', 'oc'), work: 'sa', siman: null, anchor: null, lang: store.get('lang', 'both') };
/* ---------------- data ---------------- */
async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const p = (async () => {
    const r = await fetch(url); if (!r.ok) throw Error(r.status + ' ' + url);
    if (!url.endsWith('.gz')) return r.json();
    const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(ds).text());
  })();
  cache.set(url, p); p.catch(() => cache.delete(url)); return p;
}
const pageUrl = (w, sec, siman) => `data/pages/${w}-${sec}-${siman}.json.gz`;
/* ---------------- routing ---------------- */
function go(h) { if (location.hash !== h) location.hash = h; else route(); }
function route() {
  const h = decodeURIComponent(location.hash.slice(1) || '/');
  const p = h.split('/').filter(Boolean);
  closeSidebar(); $('#topCtl').innerHTML = '';
  if (p[0] === 'read') { const [, sec, w, siman, anchor] = p; return reader(sec, w, siman, anchor); }
  if (p[0] === 'mafteach') return mafteach(p[1], p[2]);
  if (p[0] === 'talmud') return talmudHome(p[1], p[2]);
  if (p[0] === 't') return srcReader(p[1], p[2], p[3]);
  if (p[0] === 'master-tosfos') return masterTosfosHome();
  if (p[0] === 'tosafos') return tosHome(p[1], p[2], p[3]);
  if (p[0] === 'rashi') return tosHome(p[1], p[2], p[3], 'rashi');
  if (p[0] === 'elucidated') return etbRoute(p[1], p[2], p[3]);
  if (p[0] === 'history') return historyView();
  if (p[0] === 'bookmarks') return bookmarksView();
  if (p[0] === 'about') return aboutView();
  if (p[0] === 'sec') { S.sec = p[1]; store.set('sec', S.sec); }
  return home();
}
function setNav(k) { $$('.side-nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === k)); }
function crumbs(items) { $('#crumbs').innerHTML = items.map((x, i) => (i ? '<span class="sl">/</span>' : '') + (x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>` : `<span>${esc(x[0])}</span>`)).join(''); }
/* ---------------- sidebar ---------------- */
function sidebar() {
  const secs = CAT.order.map(k => `<button data-sec="${k}" class="${k === S.sec ? 'on' : ''}">${esc(CAT.sections[k].short)}</button>`).join('');
  $('#secSwitch').innerHTML = secs;
  const sm = CAT.sections[S.sec].simanim;
  $('#simanNav').innerHTML = Object.keys(sm).map(n => { const x = sm[n];
    return `<a href="#/read/${S.sec}/${firstWork(S.sec, n)}/${n}" data-n="${n}" class="${String(S.siman) === n ? 'on' : ''}"><span class="hn">${esc(x.he || '')}</span><span><span class="st">${esc(label(S.sec, n))}</span><br><span class="ss">${esc(x.t || '')}</span></span></a>`; }).join('');
  filterSimanim(); const on = $('#simanNav a.on'), nav = $('#simanNav'); if (on) nav.scrollTop = on.offsetTop - nav.clientHeight / 2;
}
function filterSimanim() { const q = ($('#simanFind')?.value || '').trim().toLowerCase(); $$('#simanNav a').forEach(a => { a.hidden = !!q && !(a.dataset.n === q || a.textContent.toLowerCase().includes(q)); }); }
document.addEventListener('input', e => { if (e.target.id === 'simanFind') filterSimanim(); });
document.addEventListener('keydown', e => { if (e.target.id === 'simanFind' && e.key === 'Enter') { const a = $$('#simanNav a').find(x => !x.hidden); if (a) { location.hash = a.getAttribute('href'); e.target.value = ''; filterSimanim(); } } });
function label(sec, n) { const m = CAT && CAT.sections[sec] && CAT.sections[sec].simanim[n]; if (m && m.lab) return m.lab; return /^h\d+$/.test(n) ? 'Section ' + n.slice(1) : /^x\d+$/.test(n) ? 'Siman (unnumbered)' : 'Siman ' + n; }
function firstWork(sec, n) { const w = CAT.sections[sec].simanim[n]?.w || []; return SECTION_WORKS[sec].find(k => w.includes(k)) || w[0] || 'sa'; }
function openSidebar() { $('#sidebar').classList.add('open'); $('#scrim').classList.add('on'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('on'); }
/* ---------------- home ---------------- */
function masterSeries() {
  if (typeof masterTosfos === 'undefined') return [];
  return Object.entries(masterTosfos).sort(([a], [b]) => Number(b === 'kiddushin') - Number(a === 'kiddushin'));
}
function masterTosfosHome() {
  S.view = 'master-tosfos'; setNav(S.view); sidebar();
  crumbs([['Library', '#/'], ['Master Tosfos']]);
  $('#view').innerHTML = `
    <div class="section-head"><div><div class="kick">Shiurim with Rabbi Kosman</div>
      <h2>Master Tosfos<span class="he" lang="he" dir="rtl">תוספות</span></h2></div></div>
    <p class="prose">Choose a masechta to find a daf, or press play to follow along in the text. This browser saves your place in each masechta.</p>
    <div class="ka-collection">${masterSeries().map(([book, name]) => `
      <section><h3><a href="${tosHref('tos-' + book)}">${esc(name)} <span>Browse by daf ›</span></a></h3>
      <kid-audio data-page="series" data-book="${book}"></kid-audio></section>`).join('')}</div>`;
  window.scrollTo(0, 0);
}
function home() {
  S.view = 'home'; setNav('home'); sidebar();
  const audio = masterSeries();
  const sec = CAT.sections[S.sec]; crumbs([['Library', '#/'], [sec.name]]);
  const last = store.get('history', [])[0];
  const works = Object.keys(WORKS).filter(k => k !== 'bh' && k !== 'mt').map(k => `<button class="work" data-work="${k}"><div class="wn">${esc(WORKS[k].name)}</div><div class="wh">${WORKS[k].he}</div><div class="wd">${esc(WORKS[k].desc)}</div></button>`).join('');
  const sm = sec.simanim;
  $('#view').innerHTML = `
  <section class="hero"><div>
    <div class="k">● Shas, Tosafos and the Interlinear Halachah Series</div>
    <h1>The Shas and Halachah Library</h1>
    <div class="he">שַׁ״ס · תּוֹסָפוֹת · שֻׁלְחָן עָרוּךְ · מִשְׁנָה בְּרוּרָה · עָרוּךְ הַשֻּׁלְחָן · שֻׁלְחָן עָרוּךְ הָרַב · כַּף הַחַיִּים</div>
    <p>Follow the halachah from the words of the Gemara and Tosafos to the poskim: every source note linked to the Gemara, Rambam and pesukim, with Ein Mishpat and Be’er HaGolah beside every se’if.</p>
    ${audio.length ? `<p><strong><a href="#/master-tosfos" style="color:inherit">▶ Master Tosfos with Rabbi Kosman</a></strong></p>
    <nav class="ka-series" aria-label="Listen to Master Tosfos">${audio.map(([book, title]) => `<a href="${tosHref('tos-' + book)}">${esc(title)}</a>`).join('')}</nav>` : ''}
    <a class="btn ghost hero-tt" href="yomi.html">📅 Today's Learning: Daf Yomi, Amud HaYomi, Mishnah Berurah &amp; Arukh HaShulchan Yomi ›</a>
    <a class="btn ghost hero-tt" href="#/talmud/bavli">Talmud Bavli, Yerushalmi &amp; Rambam ›</a>
    <a class="btn ghost hero-tt" href="#/elucidated">Elucidated Talmud Bavli ›</a>
    <a class="btn ghost hero-tt" href="#/tosafos">Tosafos &amp; the Ran ›</a><a class="btn ghost hero-tt" href="#/rashi">Rashi ›</a>
    <a class="btn" href="${last ? last.h : '#/read/' + S.sec + '/' + firstWork(S.sec, Object.keys(sm)[0]) + '/' + Object.keys(sm)[0]}">${last ? 'Continue learning' : 'Begin learning'}</a>
  </div><div class="works">${works}</div></section>
  ${last ? `<div class="resume"><div><div class="k">Continue your learning</div><div class="t">${esc(last.t)}</div><div class="d">Last read ${new Date(last.at).toLocaleString()}</div></div><a class="btn ghost" href="${last.h}">Continue reading</a></div>` : ''}
  <div class="stats"><span><b>01</b>Phrase-by-phrase interlinear</span><span><b>02</b>Se’if-by-se’if connections between the works</span><span><b>03</b>${CAT.stats.links.toLocaleString()} Sefaria links</span><span><b>04</b>${CAT.stats.notes.toLocaleString()} source notes</span></div>
  <div class="section-head"><div><div class="kick">Explore the collection</div><h2>${esc(sec.name)}<span class="he">${sec.he}</span></h2></div><div class="kick">${Object.keys(sm).length} simanim</div></div>
  <div class="search"><span>⌕</span><input id="q" placeholder="Search titles, shiurim or simanim…" autocomplete="off"></div>
  <div class="results" id="results"></div>
  <div class="cards">${Object.keys(sm).map(n => { const x = sm[n];
    return `<a class="card" href="#/read/${S.sec}/${firstWork(S.sec, n)}/${n}"><div class="top"><span>${esc(label(S.sec, n).toUpperCase())}</span><span class="hn">${esc(x.he || '')}</span></div><h3>${esc(x.t || label(S.sec, n))}</h3><div class="ws"><span>${x.w.filter(w => w !== 'bh').map(w => WORKS[w].name).join(' + ')}</span><span>↗</span></div></a>`; }).join('')}</div>`;
  $('#q').addEventListener('input', e => searchTitles(e.target.value));
}
async function searchTosfos(q, host) {
  const books = masterSeries();
  if (!books.length || q.length < 2 || /^\d/.test(q)) return;
  const daf = q.match(/\b(?:daf\s*)?(\d{1,3})([ab]?)$/);
  const terms = (daf ? q.slice(0, daf.index) : q).trim().replace(/-/g, ' ').split(/\s+/);
  if (!terms[0]) return;
  // Check the reader's own daf list before linking to an amud. Title search works offline too.
  if (daf || /[א-ת]/.test(q)) await tosIndex().catch(() => {});
  if (!host.isConnected || $('#q')?.value.trim().toLowerCase() !== q) return;
  const rows = [];
  for (const [book, title] of books) {
    const ed = 'tos-' + book, entry = tosEd(ed);
    const names = `${book.replace(/-/g, ' ')} ${title} ${entry?.he || ''} ${book === 'kiddushin' ? 'kidushin kedushin' : ''} master tosfos tosafos tosafot rabbi kosman audio shiurim תוספות שיעורים`.toLowerCase();
    if (!terms.every(t => names.includes(t))) continue;
    const amud = daf && entry?.amudim.find(([a]) => daf[2] ? a === daf[1] + daf[2] : a.slice(0, -1) === daf[1])?.[0];
    if (daf && entry && !amud) continue;
    rows.push(`<a class="result" href="${tosHref(ed)}${amud ? '/' + amud : ''}"><div class="rt">Tosfos ${esc(title)}${amud ? ' · ' + amud : ''}</div><div class="rx">▶ Master Tosfos · Rabbi Kosman</div></a>`);
  }
  if (rows.length) {
    host.querySelector('.empty')?.remove();
    host.insertAdjacentHTML('afterbegin', rows.join(''));
  }
}
function searchTitles(qs) {
  const q = qs.trim().toLowerCase(), out = $('#results');
  if (!q) { out.innerHTML = ''; return; }
  const hits = [];
  for (const sk of CAT.order) for (const [n, x] of Object.entries(CAT.sections[sk].simanim)) {
    if (n === q || (x.t || '').toLowerCase().includes(q) || (x.he || '').includes(qs.trim())) hits.push([sk, n, x]);
    if (hits.length > 30) break;
  }
  out.innerHTML = hits.map(([sk, n, x]) => `<a class="result" href="#/read/${sk}/${firstWork(sk, n)}/${n}"><div class="rt">${esc(CAT.sections[sk].name)} · ${esc(label(sk, n))}</div><div class="rx">${esc(x.t || '')}</div></a>`).join('') || '<div class="empty">No matching title. For other sources, use the Mafteach.</div>';
  searchTosfos(q, out);
}
/* ---------------- reader ---------------- */
async function reader(sec, w, siman, anchor) {
  S.view = 'read'; S.sec = sec; S.work = w; S.siman = siman; S.anchor = anchor || null; store.set('sec', sec); setNav('');
  sidebar();
  const secD = CAT.sections[sec], meta = secD.simanim[siman];
  if (!meta) { $('#view').innerHTML = '<div class="empty">This siman is not in the library.</div>'; return; }
  crumbs([['Library', '#/'], [secD.name, '#/sec/' + sec], [label(sec, siman)]]);
  const tabs = SECTION_WORKS[sec].map(k => `<button class="tab ${k === w ? 'on' : ''}" data-tab="${k}" ${meta.w.includes(k) ? '' : 'disabled title="Not in this edition for this siman"'}>${esc(WORKS[k].tab)}</button>`).join('');
  const keys = Object.keys(secD.simanim), ix = keys.indexOf(siman);
  $('#view').innerHTML = `
  <a class="back" href="#/">← All simanim</a>
  <div class="r-head"><div><div class="kick">${esc(secD.name)} · ${esc(WORKS[w].name)}</div><h1>${meta.lab ? esc(meta.t || meta.lab) : esc(label(sec, siman)) + (meta.t ? ' · ' + esc(meta.t) : '')}</h1>${meta.he ? `<p class="r-sub" lang="he" dir="rtl" style="font-family:var(--he);font-size:20px">${esc(meta.heT || '')}</p>` : ''}</div>
    <button class="icon-btn" id="bmBtn" aria-label="Bookmark">${isBookmarked() ? '★' : '☆'}</button></div>
  <div class="toolbar"><div class="tabs" role="tablist">${tabs}</div>
    <div class="controls">${tzDaf(sec, w, siman, anchor)}
    </div></div>
  <div class="reader" id="reader"><article class="text" id="text"><div class="loading">Loading…</div></article>
    <aside class="side-col" id="sideCol"></aside></div>
  <div class="pager">${ix > 0 ? `<a href="#/read/${sec}/${pickWork(sec, keys[ix - 1], w)}/${keys[ix - 1]}">← ${esc(label(sec, keys[ix - 1]))}</a>` : '<span></span>'}${ix < keys.length - 1 ? `<a href="#/read/${sec}/${pickWork(sec, keys[ix + 1], w)}/${keys[ix + 1]}">${esc(label(sec, keys[ix + 1]))} →</a>` : '<span></span>'}</div>`;
  $('#topCtl').innerHTML = `<select id="simSel" aria-label="Siman" title="Siman">${keys.map(n => { const no = secD.simanim[n] && !secD.simanim[n].w.includes(w); return `<option value="${n}" ${n === siman ? 'selected' : ''}${no ? ' style="color:#999"' : ''}>${esc(/^\d+$/.test(n) ? 'Siman ' + n : label(sec, n))}${no ? ' — not in ' + esc(WORKS[w].tab) : ''}</option>`; }).join('')}</select><select id="anSel" aria-label="${ANL[w] || 'Se’if'}"><option value="">${ANL[w] || 'Se’if'}</option></select>`; applyLang();
  $('#text').innerHTML = '<div class="loading">Loading…</div>';
  const article = $('#text');
  try {
    if (w === 'bh') await renderBH(sec, siman);
    else if (w === 'mt') await renderMT(sec, siman);
    else await renderPage(w, sec, siman);
  } catch (e) { if (!article.isConnected) return; $('#text').innerHTML = `<div class="empty">Could not load this text (${esc(e.message)}). If you are offline, open it once online first.</div>`; }
  if (!article.isConnected) return;
  await renderSide(sec, w, siman);
  if (!article.isConnected) return;
  if (anchor) jump(anchor); else window.scrollTo(0, 0);
  remember();
}
/* the phrase-by-phrase page laid out like the printed sefer (mb.html), for the works that have one */
const TZ_WORKS = { mb: 1, sa: 1, kh: 1, ah: 1, harav: 1 };
function tzDaf(sec, w, siman, anchor) {
  if (sec !== 'oc' || !TZ_WORKS[w] || !/^\d+$/.test(siman)) return '';
  const se = (String(anchor || '').match(/^s(\d+)/) || [])[1] || '';
  return `<a class="chip mb-daf" href="mb.html${w === 'sa' || w === 'mb' ? '' : '?w=' + w}#${siman}${se ? ':' + se : ''}"><b><bdi dir="rtl">צורת הדף</bdi> · Tzuras HaDaf ›</b></a>`;
}
const ANL = { sa: 'Se’if', ah: 'Se’if', harav: 'Se’if', heatid: 'Se’if', mb: 'Se’if katan', kh: 'Os', bh: 'Note', mt: 'Halachah' };
function pickWork(sec, siman, w) { const m = CAT.sections[sec].simanim[siman]; return m && m.w.includes(w) ? w : firstWork(sec, siman); }
let PAGE = null;
async function renderPage(w, sec, siman) {
  const host = $('#text');
  const pg = await getJSON(pageUrl(w, sec, siman));
  if (!host.isConnected) return;
  PAGE = pg;
  $('#text').innerHTML = pg.blocks.join('');
  // se'if selector from anchors
  const an = [...$('#text').querySelectorAll('[data-a]')].map(e => e.dataset.a);
  const seen = new Set(); const opts = an.filter(a => !seen.has(a) && seen.add(a));
  const opt = a => `<option value="${a}" ${a === S.anchor ? 'selected' : ''}>${anchorLabel(w, a)}${a[0] === 's' && (w === 'mb' || w === 'kh') ? ' — Shulchan Aruch' : ''}</option>`;
  let html = `<option value="">${ANL[S.work] || 'Se’if'}</option>`;
  if ((w === 'mb' || w === 'kh') && opts.some(a => a[0] !== 's')) {
    // each se'if with its se'ifim katanim (Mishnah Berurah) or osios (Kaf HaChaim) under it
    let grp = null;
    for (const a of opts) { if (a[0] === 's') { if (grp) html += '</optgroup>'; html += `<optgroup label="${anchorLabel(w, a)}">` + opt(a); grp = a; } else { if (!grp) { html += '<optgroup label="—">'; grp = '-'; } html += opt(a); } }
    if (grp) html += '</optgroup>';
  } else html += opts.map(opt).join('');
  $('#anSel').innerHTML = html;
  if (w === 'harav' && typeof haravAudio !== 'undefined') await haravAudio.attach(host, sec, +siman).catch(() => {});   // Daily Halachah (Rabbi Zajac) at the head of the siman
  if (w === 'sa' && typeof saAudio !== 'undefined') await saAudio.attach(host, sec, +siman).catch(() => {});   // Shulchan Aruch Yomi (Rabbi Miller) beside each se'if
  if (w === 'ah' && typeof ahAudio !== 'undefined') await ahAudio.attach(host, sec, +siman).catch(() => {});   // Arukh HaShulchan Yomi beside each se'if
  if (sec === 'oc' && w === 'mb' && typeof mbAudio !== 'undefined') {
    // Audio is optional. The text remains readable while its recording index loads.
    await mbAudio.attach(host,+siman).catch(() => {});
  }
}
function anchorLabel(w, a, sec = S.sec, siman = S.siman) {
  const n = a.slice(1);
  // the Shulchan Aruch HaRav's own sections (Talmud Torah, Birchos HaNehenin, Piskei HaSiddur) count halachos or named sections
  const m = w === 'harav' && CAT && CAT.sections[sec] && CAT.sections[sec].simanim[siman];
  if (m && m.al) { if (m.al === 'Section') return (m.an && m.an[a]) || 'Section ' + n; return (m.al === 'Se’if' ? 'Se’if' : m.al) + ' ' + n; }
  if (a[0] === 'k') return 'S.K. ' + n; if (a[0] === 'o') return 'Os ' + n;
  if (w === 'heatid') return 'Se’if ' + n; return 'Se’if ' + n;
}
let JUMP_Y = null;
function jump(a) {
  const el = $('#text').querySelector(`[data-a="${CSS.escape(a)}"]`);
  if (el) { el.scrollIntoView({ block: 'start' }); JUMP_Y = scrollY; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2300); $('#anSel').value = a; S.anchor = a; renderSide(S.sec, S.work, S.siman); }
  else if (S.anchor === a) { S.anchor = null; history.replaceState(null, '', `#/read/${S.sec}/${S.work}/${S.siman}`); window.scrollTo(0, 0); renderSide(S.sec, S.work, S.siman); }
}
/* switching tabs keeps the reader on the same se'if: the place in view is matched, through the Shulchan Aruch se'if, to the same place in the other work */
const SAME_NUM = new Set(['sa', 'harav', 'kh', 'mb']);
const anNum = a => /^[sb]\d+$/.test(a || '') ? +a.slice(1) : null;
async function switchTab(to) {
  const { sec, siman, work: from } = S; let a = null;
  if (S.anchor && to !== from) a = await mapAnchor(sec, siman, from, S.anchor, to).catch(() => null);
  go(`#/read/${sec}/${to}/${siman}` + (a ? '/' + encodeURIComponent(a) : ''));
}
// the Shulchan Aruch se'if (or, in the HeAtid sections, the HeAtid se'if) that a place in a work belongs to
function groupKey(groups, from, cur, order) {
  const keysOf = a => Object.keys(groups).filter(k => (groups[k][from] || []).includes(a));
  if (from === 'sa' || from === 'heatid') return groups[cur] || !Object.keys(groups).length ? cur : (keysOf(cur)[0] || cur);
  if (from === 'bh') return null;
  // Kaf HaChaim osios and Mishnah Berurah se'ifim katanim sit under the Shulchan Aruch se'if they comment on
  if ((from === 'kh' || from === 'mb') && cur[0] !== 's') { const i = order.indexOf(cur); for (let j = i; j >= 0; j--) if (order[j][0] === 's') return order[j]; }
  const pick = a => { const ks = keysOf(a); if (!ks.length) return null;
    if (SAME_NUM.has(from) && ks.includes(a)) return a;
    return ks.sort((x, y) => (anNum(x) ?? 1e9) - (anNum(y) ?? 1e9))[0]; };
  let k = pick(cur); if (k) return k;
  if (SAME_NUM.has(from) && /^s\d+$/.test(cur)) return cur;
  // a se'if that the connections do not list: the nearest one before it that they do, else after it
  const i = order.indexOf(cur);
  for (let j = i - 1; j >= 0; j--) if ((k = pick(order[j]))) return k;
  return null;
}
async function mapAnchor(sec, siman, from, cur, to) {
  const C = await connFor(sec, siman); const groups = (C && C.groups) || {};
  const order = [...$$('#text [data-a]')].map(e => e.dataset.a);
  let key;
  if (from === 'bh') { const d = await getJSON(`data/bh/${sec}-${siman}.json.gz`); const n = d.notes.find(x => 'b' + x.n === cur); key = n && n.seif ? 's' + n.seif : null; }
  else if (from === 'mt') key = Object.keys(groups).find(k => (groups[k].mt || []).includes(cur)) || null;
  else key = groupKey(groups, from, cur, order);
  if (!key) return null;
  if (to === 'sa' || to === 'heatid') return key;
  if (to === 'bh') { const d = await getJSON(`data/bh/${sec}-${siman}.json.gz`).catch(() => null); const n = d && d.notes.find(x => 's' + x.seif === key); return n ? 'b' + n.n : null; }
  const g = groups[key] || {}, list = g[to] || [];
  if (SAME_NUM.has(to) && (list.includes(key) || (!list.length && !groups[key]))) return key;
  if (list.length) return list.filter(a => a[0] === 's').sort((x, y) => anNum(x) - anNum(y))[0] || list[0];
  // no se'if of this work is linked to it: if exactly one se'if lies between its neighbours' se'ifim, that is the one
  const kn = anNum(key); if (kn == null) return null;
  const nums = k => ((groups[k] || {})[to] || []).map(anNum).filter(n => n != null);
  const ks = Object.keys(groups).filter(k => anNum(k) != null && nums(k).length).sort((x, y) => anNum(x) - anNum(y));
  const prev = ks.filter(k => anNum(k) < kn).pop(), next = ks.find(k => anNum(k) > kn);
  const lo = prev ? Math.max(...nums(prev)) : null, hi = next ? Math.min(...nums(next)) : null;
  // the se'if right after the discussion of the se'if before it, when no Shulchan Aruch se'if claims it and it comes before the next one's
  const linked = new Set(ks.flatMap(nums));
  if (lo != null && hi != null && hi - lo >= 2 && !linked.has(lo + 1)) return 's' + (lo + 1);
  // otherwise the discussion of the se'if before it
  return lo != null ? 's' + lo : null;
}
/* connections for the se'if in view */
async function connFor(sec, siman) { try { return await getJSON(`data/conn/${sec}-${siman}.json.gz`); } catch { return null; } }
async function renderSide(sec, w, siman) {
  const C = await connFor(sec, siman); const side = $('#sideCol'); if (!side) return;
  const cur = S.anchor || ($('#text').querySelector('[data-a]')?.dataset.a) || null;
  let html = '';
  if (C && cur) {
    // find the group (keyed by the Shulchan Aruch se'if, or by the HeAtid se'if) that holds this work's anchor
    const groups = Object.entries(C.groups || {}).filter(([, g]) => (g[w] || []).includes(cur));
    const items = [], xr = [];
    for (const [key, g] of groups) for (const [ow, list] of Object.entries(g)) {
      if (ow === 'xr') { for (const x of list) xr.push(x); continue; }
      if (!WORKS[ow]) continue;
      if (ow === w && list.includes(cur) && list.length === 1) continue;
      for (const a of list) if (!(ow === w && a === cur)) items.push([ow, a, key]);
    }
    const seen = new Set(); const uniq = items.filter(x => { const k = x[0] + x[1]; if (seen.has(k)) return false; seen.add(k); return true; });
    if (uniq.length) html += `<div><div class="kick">Continue the discussion</div><p class="conn-desc">${w === 'mt' ? esc(mtLabel(cur)) + ' is discussed' : 'This ' + anchorLabel(w, cur).toLowerCase()} in the other works.</p><div class="conn">${uniq.slice(0, 18).map(([ow, a]) => ow === 'mt'
      ? `<button data-ref="${esc(a)}"><span class="cw">Rambam</span>${esc(mtLabel(a))}</button>`
      : `<a href="#/read/${sec}/${ow}/${siman}/${a}"><span class="cw">${esc(WORKS[ow].name)}</span>${anchorLabel(ow, a)} ↗</a>`).join('')}</div></div>`;
    // the same halachah in another siman or section: the Shulchan Aruch HaRav's Talmud Torah, Birchos HaNehenin and Piskei HaSiddur, and the Shulchan Aruch se'ifim they belong to
    const xs = [...new Set(xr)].map(x => x.split('|')).filter(([w2, s2, n2]) => WORKS[w2] && CAT.sections[s2] && CAT.sections[s2].simanim[n2]);
    if (xs.length) html += `<div><div class="kick">Also discussed in</div><p class="conn-desc">The same halachah elsewhere in the library.</p><div class="conn">${xs.slice(0, 18).map(([w2, s2, n2, a2]) => `<a href="#/read/${s2}/${w2}/${n2}/${a2}"><span class="cw">${esc(WORKS[w2].name)}</span>${esc(xrLabel(w2, s2, n2, a2))} ↗</a>`).join('')}</div></div>`;
  }
  // the Gemara, Yerushalmi and Rambam behind this se'if (Sefaria's links), each opening in the Talmud & Rambam readers
  const SR = await getJSON(`data/srcs/${sec}-${siman}.json.gz`).catch(() => null);
  if (SR && cur) { const keys = new Set([cur]); if (C) for (const [k, g] of Object.entries(C.groups || {})) if ((g[w] || []).includes(cur)) keys.add(k);
    const refs = [...new Set([...keys].flatMap(k => SR[k] || []))];
    if (refs.length) html += `<div><div class="kick">Sources in the Gemara and Rambam</div><div class="conn">${refs.slice(0, 24).map(r => `<button data-ref="${esc(r)}">${esc(typeof niceRef === 'function' ? niceRef(r) : r)}</button>`).join('')}</div></div>`; }
  if (C && C.em && cur && C.em[cur]) html += `<div><div class="kick">Ein Mishpat</div><div class="conn">${C.em[cur].map(r => `<button data-ref="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>`;
  html += `<div><div class="kick">This library</div><p class="conn-desc">Vocalized Hebrew, English translation and editorial source notes. Tap any underlined source to read it beside the text; tap a note number for its note.</p>
    <p class="conn-desc"><a href="#/mafteach">Find a daf, a Rambam or a pasuk in the Mafteach ↗</a></p></div>`;
  side.innerHTML = html;
}
const SEC_AB = { oc: 'OC', yd: 'YD', eh: 'EH', cm: 'CM' };
function xrLabel(w, sec, siman, a) { const m = CAT.sections[sec].simanim[siman];
  return (m && m.lab ? (m.sl || m.lab) : (SEC_AB[sec] || CAT.sections[sec].short) + ' ' + siman) + ', ' + anchorLabel(w, a, sec, siman); }
function mtLabel(r) { const m = r.match(/^Mishneh Torah, (.+?) (\d+):(\d+)/); return m ? `Hilchos ${CAT.mt[m[1]] || m[1]} ${m[2]}:${m[3]}` : r; }
/* Be'er HaGolah tab */
async function renderBH(sec, siman) {
  const d = await getJSON(`data/bh/${sec}-${siman}.json.gz`);
  $('#text').innerHTML = `<p class="em"><span class="en">Be’er HaGolah on ${esc(CAT.sections[sec].name)} ${esc(siman)} — the sources of each ruling, from Sefaria’s edition. Tap a source to read it.</span></p>` +
    d.notes.map(n => `<p data-a="b${n.n}"><span class="num"><b>(${n.n}) </b></span>${n.seif ? `<a class="s" data-r="Shulchan Arukh, ${esc(CAT.sections[sec].sefaria)} ${esc(siman)}:${n.seif}" href="#">Se’if ${n.seif}</a> · ` : ''}<span class="he">${n.he}</span>${n.links.length ? `<br><span class="en" style="font-size:.8em">${n.links.map(r => `<a class="s" data-r="${esc(r)}" href="https://www.sefaria.org/${encodeURIComponent(r.replace(/ /g, '_'))}">${esc(r)}</a>`).join(' · ')}</span>` : ''}</p>`).join('');
  $('#anSel').innerHTML = `<option value="">${ANL[S.work] || 'Se’if'}</option>` + d.notes.map(n => `<option value="b${n.n}">Note ${n.n}</option>`).join('');
}
/* the Rambam's nosei keilim on one halachah (Raavad, Maggid Mishneh, Kesef Mishneh, Migdal Oz, Lechem Mishneh, Mishneh LaMelech, Ohr Sameach) */
function mefHTML(notes, h, open) {
  const L = notes && notes[h]; if (!L || !L.length) return '';
  return `<details class="mef"${open ? ' open' : ''}><summary>Meforshim on halachah ${h} · ${L.map(x => esc(x[0])).join(' · ')}</summary>` +
    L.map(([lab, ref, cs]) => `<div class="mef-c"><a class="s mef-l" data-r="${esc(ref)}" href="#">${esc(lab)}</a>${cs.map(c => `<p class="he">${c}</p>`).join('')}</div>`).join('') + '</details>';
}
/* Mishneh Torah tab (for HeAtid) */
async function renderMT(sec, siman) {
  const C = await connFor(sec, siman); const refs = C && C.mt ? C.mt : [];
  if (!refs.length) { $('#text').innerHTML = '<div class="empty">No Rambam halachos were matched to this siman.</div>'; return; }
  const blocks = await Promise.all(refs.map(async r => { const t = await sourceText(r).catch(() => null);
    const back = Object.entries(C.groups || {}).filter(([, g]) => (g.mt || []).includes(r)).map(([k]) => k);
    return `<p class="h2" data-a="${esc(r)}"><a class="s" data-r="${esc(r)}" href="#">${esc(mtLabel(r))}</a></p>` +
      (t ? t.segs.map((s, i) => `<p${t.hit === i + 1 ? ' class="mt-hit"' : ''}><span class="num"><b>${i + 1} </b></span><span class="he">${s.he || ''}</span>${s.en ? `<span class="sep"> — </span><span class="en">${s.en}</span>` : ''}</p>` + mefHTML(t.notes, i + 1, false)).join('') : '') +
      (back.length ? `<p class="corr"><span class="en">Discussed in Aruch HaShulchan HeAtid: ${back.map(a => `<a href="#/read/${sec}/heatid/${siman}/${a}">${anchorLabel('heatid', a)}</a>`).join(' · ')}</span></p>` : ''); }));
  $('#text').innerHTML = blocks.join('');
  $('#anSel').innerHTML = `<option value="">${ANL[S.work] || 'Se’if'}</option>` + refs.map(r => `<option value="${esc(r)}">${esc(mtLabel(r))}</option>`).join('');
}
/* ---------------- sources: in-app, local packs, Sefaria ---------------- */
function inApp(ref) {
  const R = [[/^Shulchan Arukh, (Orach Chayim|Yoreh De'ah|Even HaEzer|Choshen Mishpat) (\d+)(?::(\d+))?/, 'sa', m => m[3] ? 's' + m[3] : ''],
    [/^Mishnah Berurah (\d+):(\d+)/, 'mb', m => 'k' + m[2], 'Orach Chayim'],
    [/^Arukh HaShulchan, (Orach Chaim|Yoreh De'ah|Even HaEzer|Choshen Mishpat) (\d+)(?::(\d+))?/, 'ah', m => m[3] ? 's' + m[3] : ''],
    [/^Shulchan Arukh HaRav, (Orach Chayim|Yoreh Deah) (\d+)(?::(\d+))?/, 'harav', m => m[3] ? 's' + m[3] : ''],
    [/^Kaf HaChayim on Shulchan Arukh, (Orach Chayim|Yoreh De'ah) (\d+)(?::(\d+))?/, 'kh', m => m[3] ? 'o' + m[3] : '']];
  const SECS = { 'Orach Chayim': 'oc', 'Orach Chaim': 'oc', "Yoreh De'ah": 'yd', 'Yoreh Deah': 'yd', 'Even HaEzer': 'eh', 'Choshen Mishpat': 'cm' };
  for (const [rx, w, a, fixed] of R) { const m = ref.match(rx); if (!m) continue;
    const sec = SECS[fixed || m[1]]; const siman = fixed ? m[1] : m[2];
    if (CAT.sections[sec]?.simanim[siman]?.w.includes(w)) return { w, sec, siman, a: a(m) };
  }
  return null;
}
/* "#/read/eh/ah/31/s33" -> its place, and a Sefaria-style name for it */
function appLoc(href) {
  const m = href.match(/#\/read\/(oc|yd|eh|cm)\/(sa|ah|mb|harav|kh)\/(\d+)(?:\/([a-z]\d+))?$/); if (!m) return null;
  const [, sec, w, siman, a = ''] = m; if (!CAT.sections[sec]?.simanim[siman]?.w.includes(w)) return null;
  const SN = { oc: 'Orach Chayim', yd: "Yoreh De'ah", eh: 'Even HaEzer', cm: 'Choshen Mishpat' }, n = a ? a.slice(1) : '';
  const ref = w === 'sa' ? `Shulchan Arukh, ${SN[sec]} ${siman}${n ? ':' + n : ''}` : w === 'ah' ? `Arukh HaShulchan, ${sec === 'oc' ? 'Orach Chaim' : SN[sec]} ${siman}${n ? ':' + n : ''}`
    : w === 'mb' ? `Mishnah Berurah ${siman}${n ? ':' + n : ''}` : w === 'harav' ? `Shulchan Arukh HaRav, ${sec === 'yd' ? 'Yoreh Deah' : SN[sec]} ${siman}${n ? ':' + n : ''}` : `Kaf HaChayim on Shulchan Arukh, ${SN[sec]} ${siman}${n ? ':' + n : ''}`;
  return { app: { w, sec, siman, a }, ref };
}
// links to the halachah works from the Gemara, Rashi, Tosafos and the Elucidated Talmud open in the side panel, the way Rashi does
document.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !['etb', 'tos', 'talmud', 'src'].includes(S.view)) return;
  const a = e.target.closest('a[href^="#/read/"]'); if (!a || a.closest('#panel') || a.classList.contains('lib-card')) return;
  const L = appLoc(a.getAttribute('href')); if (!L) return;
  e.preventDefault(); e.stopPropagation(); openSource(L.ref, { app: L.app, title: a.textContent.trim() });
}, true);
async function sourceText(ref) {
  // local pack: CAT.packs maps a title to its pack folder and chunking
  const m = ref.match(/^(.*?) (\d+[ab]?)(?::(\d+))?(?::(\d+))?(?:[-–](?:(\d+[ab]?):)?(\d+))?/);
  if (m && CAT.packs) {
    const pk = CAT.packs[m[1]];
    if (pk) {
      const chunk = pk.t === 'hal' ? `${m[2]}-${m[3] || 1}` : m[2];
      const d = await getJSON(`data/texts/${pk.p}/${chunk}.json.gz`).catch(() => null);
      // the line (Bavli, Rambam) or segment (Yerushalmi) the ref names, and the end of a range in the same unit
      const h0 = pk.t === 'hal' ? (m[4] ? +m[4] : null) : (m[3] ? +m[3] : null);
      let h1 = h0; if (h0 && m[6] && !m[5] && +m[6] >= h0) h1 = +m[6];
      if (d) return { segs: d.s.map((s, i) => ({ he: s[0], en: s[1] || '', n: i + 1 })), hit: h0, hitEnd: h1, lic: d.l, src: 'local', notes: d.n || null, yn: pk.t === 'hal' ? [pk.p, chunk] : null };
    }
  }
  // a commentary on the Gemara (Ramban, Rashba, Maharsha…): the library's own copy for that amud
  const mc = ref.match(/^(.+?) on (.+?) (\d+[ab])(?::(\d+))?/);
  if (mc && CAT.packs && CAT.packs[mc[2]]) {
    const X = await getJSON(`data/x/${CAT.packs[mc[2]].p}/${mc[3]}.json.gz`).catch(() => null), segs = [];
    if (X && X.c) Object.keys(X.c).map(Number).sort((x, y) => x - y).forEach(L => X.c[L].forEach(([nm, rf, t]) => { if (rf === ref || rf.startsWith(ref + ':') || (!mc[4] && rf.startsWith(ref))) (t || []).forEach(x => segs.push({ he: x, en: '' })); }));
    if (segs.length) return { segs, hit: null, hitEnd: null, lic: 'Hebrew text (Sefaria)', src: 'local' };
  }
  // a single line: fetch its whole section and mark the line(s), so the quote is read in its place
  let sec = ref, h0 = null, h1 = null;
  const ms = ref.match(/^(.*\d[ab]?):(\d+)(?:-(\d+))?$/);
  if (ms && /\d/.test(ms[1])) { sec = ms[1]; h0 = +ms[2]; h1 = ms[3] ? +ms[3] : h0; }
  const u = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(sec)}?version=hebrew&version=english&return_format=text_only`;
  let d = await fetch(u).then(r => r.ok ? r.json() : Promise.reject(Error(r.status)));
  const nested = x => Array.isArray(x) && x.some(y => Array.isArray(y));
  if (h0 && (d.versions || []).some(v => nested(v.text))) {          // the section is deeper than one level: show just the ref
    d = await fetch(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=hebrew&version=english&return_format=text_only`).then(r => r.ok ? r.json() : Promise.reject(Error(r.status))); h0 = h1 = null;
  }
  const he = (d.versions || []).find(v => v.language === 'he'), en = (d.versions || []).find(v => v.language === 'en');
  const flat = x => Array.isArray(x) ? x.flat(Infinity) : (x ? [x] : []);
  const H = flat(he && he.text), E = flat(en && en.text);
  const n = Math.max(H.length, E.length);
  if (h0 && h0 > n) { h0 = h1 = null; }
  return { segs: Array.from({ length: n }, (_, i) => ({ he: H[i] || '', en: E[i] || '' })), hit: h0, hitEnd: h1, lic: [he && he.versionTitle, en && en.versionTitle].filter(Boolean).join(' · ') + ' (Sefaria)', src: 'sefaria' };
}
async function openSource(ref, opts = {}) {
  // a Rashi / Tosafos / Rashbam that the library has in its own bilingual edition: open that dibbur, interlinear, in the app
  const rt = ref.match(/^(Rashi|Tosafot|Rashbam) on (.+?) (\d+[ab])(?::\d+)*$/);
  if (rt && CAT.packs && CAT.packs[rt[2]]) {
    const ed = (rt[1] === 'Tosafot' ? 'tos-' : rt[1] === 'Rashbam' ? 'rashbam-' : 'rashi-') + CAT.packs[rt[2]].p;
    const d = await getJSON(`data/tos/${ed}/${rt[3]}.json.gz`).catch(() => null);
    if (d && d.d) { const i = d.d.findIndex(x => x.r === ref || (x.r || '').startsWith(ref + ':')); go(`#/${rt[1] === 'Tosafot' ? 'tosafos' : 'rashi'}/${ed}/${rt[3]}${i >= 0 ? '/' + (i + 1) : ''}`); return; }
  }
  const P = $('#panel'); P.hidden = false; P.className = 'panel ' + (P.classList.contains('big') ? 'big ' : '') + 'mode-' + (S.panelLang || 'both');
  $('#panelKicker').textContent = 'Source'; $('#panelTitle').textContent = ref;
  const url = 'https://www.sefaria.org/' + ref.replace(/ /g, '_').replace(/:/g, '.') + '?lang=bi&with=all';
  const app = opts.app || inApp(ref);
  if (opts.title) $('#panelTitle').textContent = opts.title;
  $('#panelTools').innerHTML = `${['both', 'he', 'en'].map(l => `<button class="chip ${l === (S.panelLang || 'both') ? 'on' : ''}" data-plang="${l}">${{ both: 'Hebrew + English', he: 'Hebrew', en: 'English' }[l]}</button>`).join('')}
    ${app ? `<a class="chip" href="#/read/${app.sec}/${app.w}/${app.siman}/${app.a}">Open in the reader ›</a>` : ''}
    <a class="chip" href="${esc(url)}" target="_blank" rel="noopener">Open on Sefaria ↗</a><button class="chip" data-related="${esc(ref)}">Connections</button>`;
  const body = $('#panelBody'); body.innerHTML = '<div class="loading">Loading…</div>';
  try {
    if (app) {
      const pg = await getJSON(pageUrl(app.w, app.sec, app.siman));
      const div = document.createElement('div'); div.innerHTML = pg.blocks.join('');
      let sel = [];
      if (app.a) { const all = [...div.children]; const i = all.findIndex(e => e.dataset.a === app.a);
        if (i >= 0) { sel.push(all[i]); for (let j = i + 1; j < all.length && !(all[j].dataset.a && all[j].dataset.a[0] === app.a[0]); j++) sel.push(all[j]); } }
      if (!sel.length) sel = [...div.children].slice(0, 12);
      body.innerHTML = `<div class="kick" style="font-family:var(--sans)">${esc(WORKS[app.w].name)} · ${esc(label(app.sec, app.siman))}${app.a ? ' · ' + anchorLabel(app.w, app.a) : ''} — Akiva Publishing edition</div><div class="text" style="font-size:17px">${sel.map(e => e.outerHTML).join('')}</div>`;
      PAGE_NOTES_PANEL = pg.notes;
    } else {
      const t = await sourceText(ref);
      let lo = t.hit, hi = t.hitEnd || t.hit, guess = !!(opts.matched && lo);
      if (!lo && opts.ctx && t.segs.length > 1) { const g = bestSeg(t.segs, opts.ctx); if (g) { lo = hi = g; guess = true; } }
      const inHit = i => lo && i + 1 >= lo && i + 1 <= hi;
      const sl = !lo && opts.sl ? new Set(opts.sl.lines) : null, slFirst = sl ? Math.min(...sl) : 0;
      body.innerHTML = t.segs.map((s, i) => `<div class="seg ${inHit(i) ? 'hit' : ''} ${sl && sl.has(i + 1) ? 'sefline' : ''}" ${lo === i + 1 || slFirst === i + 1 ? 'id="hitSeg"' : ''}>${lo === i + 1 && guess ? '<div class="hit-note">Exact line, found from the quote in the footnote</div>' : ''}${sl && sl.has(i + 1) ? `<div class="hit-note sl">Sefaria links this line to ${esc(opts.sl.label || 'this se’if')}</div>` : ''}${s.he ? `<div class="heb">${s.he}</div>` : ''}${s.en ? `<div class="eng">${s.en}</div>` : ''}${mefHTML(t.notes, i + 1, lo === i + 1)}</div>`).join('') +
        `<div class="lic">${t.src === 'local' ? 'From the library’s source files (Sefaria export). ' : ''}${esc(t.lic || '')}</div>`;
      if (t.yn && typeof yNotesIn === 'function') { const E = [...body.querySelectorAll('.seg')]; await yNotesIn(t.yn[0], t.yn[1], n => E[n - 1] && E[n - 1].querySelector('.eng'), () => E[0] && E[0].isConnected, t.segs.map(x => x.en)); }
      const hit = $('#hitSeg'); if (hit) hit.scrollIntoView({ block: 'start' });
    }
  } catch (e) { body.innerHTML = `<div class="empty">Could not load the text here (${esc(e.message)}). <a href="${esc(url)}" target="_blank" rel="noopener">Open it on Sefaria ↗</a></div>`; }
}
let PAGE_NOTES_PANEL = null;
/* a tapped source stays on this site: a place in one of the library's own works opens there in the reader;
   anything else (Gemara, Yerushalmi, Rambam, Mishnah, pasuk, meforshim) opens in the side panel */
function follow(ref, ctx, matched, sl) {
  $('#noteModal').hidden = true;
  const app = inApp(ref);
  openSource(ref, { ctx, matched, sl });   // the library's own works open in the side panel too, with "Open in the reader ›"
}
/* "Rif (Chullin 3b)": the page is the Rif's own page, not the daf of the Bavli */
function textBefore(a) {
  const blk = a.closest('p, li, div') || a.parentElement; if (!blk) return '';
  const r = document.createRange(); r.setStart(blk, 0); r.setEndBefore(a); return r.toString();
}
function rifRef(a) {
  const ref = a.dataset.r; if (/^Rif /.test(ref)) return ref;
  const m = ref.match(/^([A-Z][A-Za-z' ]+?) (\d+[ab])(?::\d+)?(?:[-–].*)?$/); if (!m || !CAT.packs || !CAT.packs[m[1]] || CAT.packs[m[1]].t !== 'daf') return ref;
  const pre = textBefore(a).replace(/\s+/g, ' ').slice(-70);
  const tail = m[1].split(' ').map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const rx = new RegExp(`(?:\\bRif|\\bAlfasi|רִ?י[״"]?ף|רי"ף)\\s*(?:,\\s*)?\\(?\\s*(?:(?:Hilchos|Hilchot)\\s+\\S+\\s*,?\\s*)?(?:${tail}|${m[1].split(' ').pop()})?\\s*$`, 'i');
  return rx.test(pre) ? `Rif ${m[1]} ${m[2]}` : ref;
}
/* the words around a link: its paragraph (or note), and the paragraph before when the link stands in a line of its own */
function linkContext(a) {
  const blk = a.closest('p, li, .note-body, #noteBody, .seg, div.mef-c') || a.parentElement; if (!blk) return null;
  let he = [...blk.querySelectorAll('.he')].map(x => x.textContent).join(' '), en = [...blk.querySelectorAll('.en')].map(x => x.textContent).join(' ');
  if (!he && !en) en = blk.textContent;
  if (blk.matches('.em, .corr, .mef') || (he + en).length < 80) { let pv = blk.previousElementSibling, k = 0;
    while (pv && k < 3) { if (!pv.matches('.em, .corr, .mef')) { he = [...pv.querySelectorAll('.he')].map(x => x.textContent).join(' ') + ' ' + he; en = [...pv.querySelectorAll('.en')].map(x => x.textContent).join(' ') + ' ' + en; if (!pv.querySelector('.he, .en')) en = pv.textContent + ' ' + en; break; } pv = pv.previousElementSibling; k++; } }
  return { he, en };
}
/* the line of a daf / perek that a passage is talking about: shared Hebrew words in a run, and shared English content words */
const HKEY = w => { w = w.replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]); if (w.length < 3) return null; return w[0] + w.slice(1).replace(/[וי]/g, ''); };
const STOP = new Set('that this with from have which there their they them then than were when what where will would should could about into upon also even only some such other these those because since while after before being been does said says your said must shall here more most very well said rather like just each both many much made make takes take given give gives come comes came first second rule case cases'.split(' '));
function bestSeg(segs, ctx) {
  const strip = h => (h || '').replace(/<[^>]+>/g, ' ');
  const ck = (ctx.he || '').split(/\s+/).map(HKEY).filter(Boolean);
  const ew = t => (strip(t).toLowerCase().match(/[a-z][a-z'’]{3,}/g) || []).map(w => w.replace(/['’]s$/, '')).filter(w => !STOP.has(w));
  const cw = new Set(ew(ctx.en));
  const df = {}; const segW = segs.map(s => { const set = new Set(ew(s.en)); set.forEach(w => df[w] = (df[w] || 0) + 1); return set; });
  const scores = segs.map((s, i) => {
    let he = 0;
    if (ck.length >= 3) { const sk = strip(s.he).split(/\s+/).map(HKEY).filter(Boolean); const pos = {};
      for (let j = 0; j + 1 < sk.length; j++) (pos[sk[j] + ' ' + sk[j + 1]] = pos[sk[j] + ' ' + sk[j + 1]] || []).push(j);
      for (let a = 0; a + 1 < ck.length; a++) for (const j of pos[ck[a] + ' ' + ck[a + 1]] || []) { let n = 2; while (a + n < ck.length && j + n < sk.length && ck[a + n] === sk[j + n]) n++; if (n > he) he = n; } }
    let en = 0; segW[i].forEach(w => { if (cw.has(w)) en += Math.log(1 + segs.length / df[w]); });
    return 0;     // on the fly: nothing is guessed; the precise lines are found ahead of time from the footnotes' quotes
  });
  const order = scores.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  if (!order.length || order[0][0] < 4) return null;
  if (order[1] && order[0][0] < order[1][0] * 1.15) return null;   // no clear winner: leave the whole unit unmarked
  return order[0][1] + 1;
}
async function related(ref) {
  const body = $('#panelBody'); $('#relBox')?.remove(); body.insertAdjacentHTML('beforeend', '<div class="loading" id="relLoad">Loading connections…</div>'); $('#relLoad').scrollIntoView({ block: 'start' });
  try {
    const d = await fetch(`https://www.sefaria.org/api/related/${encodeURIComponent(ref)}`).then(r => r.json());
    const groups = {};
    for (const l of d.links || []) { const c = l.category || 'Other'; (groups[c] = groups[c] || []).push(l.sourceRef || l.ref); }
    $('#relLoad')?.remove();
    body.insertAdjacentHTML('beforeend', '<div id="relBox"><div class="rel-group" id="relHead" style="font-size:14px;letter-spacing:.1em">Connections on Sefaria</div>' + Object.entries(groups).map(([c, rs]) =>
      `<div class="rel-group">${esc(c)} (${rs.length})</div><div class="rel">${[...new Set(rs)].slice(0, 60).map(r => `<button data-ref="${esc(r)}">${esc(r)}</button>`).join('')}</div>`).join('') + '</div>');
    $('#relHead')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) { $('#relLoad').textContent = 'Connections could not be loaded (offline?).'; }
}
function closePanel() { $('#panel').hidden = true; }
/* ---------------- notes ---------------- */
function openNote(id, notes) {
  const n = (notes || PAGE?.notes || {})[id]; if (!n) return;
  $('#noteTitle').textContent = `${WORKS[S.work]?.name || ''} · Note ${id}`;
  $('#noteBody').innerHTML = n; $('#noteModal').hidden = false;
}
/* ---------------- Mafteach ---------------- */
const MF_CATS = [['tanakh', 'Pesukim (Tanach)'], ['mishnah', 'Mishnah'], ['bavli', 'Gemara Bavli'], ['yerushalmi', 'Talmud Yerushalmi'], ['rambam', 'Mishneh Torah (Rambam)'], ['sa', 'Shulchan Aruch (halachah)'], ['meforshim', 'Meforshim']];
async function mafteach(cat, book) {
  S.view = 'mafteach'; setNav('mafteach'); sidebar(); crumbs([['Library', '#/'], ['Mafteach', '#/mafteach'], ...(cat ? [[MF_CATS.find(c => c[0] === cat)?.[1] || cat]] : [])]);
  const idx = await getJSON('data/mafteach/index.json');
  cat = cat || 'bavli';
  const books = idx[cat] || {};
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">Mafteach · index of sources</div><h2>Where is it discussed?</h2></div></div>
   <p class="prose">Every source the six works cite — pasuk, Mishnah, daf, Yerushalmi, Rambam, Shulchan Aruch and meforshim — with each place it is discussed. Choose a book, then a place.</p>
   <div class="mf-cats">${MF_CATS.map(([k, n]) => `<a class="chip ${k === cat ? 'on' : ''}" href="#/mafteach/${k}">${esc(n)}</a>`).join('')}</div>
   <div class="search"><span>⌕</span><input id="mfq" placeholder="Filter books…" autocomplete="off"></div>
   <div class="mf-books" id="mfBooks">${Object.entries(books).sort((a, b) => a[1].o - b[1].o || a[0].localeCompare(b[0])).map(([b, x]) => `<button data-book="${esc(b)}" class="${b === book ? 'on' : ''}">${esc(x.d || b)}<span class="c">${x.n.toLocaleString()}</span></button>`).join('')}</div>
   <div id="mfList">${book ? '<div class="loading">Loading…</div>' : '<div class="empty">Choose a book above.</div>'}</div>`;
  $('#mfq').addEventListener('input', e => { const v = e.target.value.toLowerCase(); $$('#mfBooks button').forEach(b => b.hidden = !b.textContent.toLowerCase().includes(v)); });
  $('#mfBooks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(`#/mafteach/${cat}/${encodeURIComponent(b.dataset.book)}`); });
  if (book) {
    const x = books[book]; const d = await getJSON(`data/mafteach/${cat}/${x.f}.json.gz`);
    const rows = Object.entries(d).sort((a, b) => sortAddr(a[0], b[0]));
    $('#mfList').innerHTML = `<div class="mf-list">${rows.map(([addr, locs]) => { const ref = book + ' ' + addr;
      return `<div class="mf-row"><div class="ref"><a class="s" data-r="${esc(ref)}" href="#">${esc((x.d || book) + ' ' + addr)}</a></div><div class="mf-locs">${locs.slice(0, 80).map(l => `<a href="#/read/${l[1]}/${l[0]}/${l[2]}/${l[3] || ''}">${esc(WORKS[l[0]].name)} · ${esc(CAT.sections[l[1]]?.short || l[1])} ${esc(/^\d+$/.test(l[2]) ? l[2] : label(l[1], l[2]))}${l[3] ? ':' + esc(l[3].slice(1)) : ''}${l[4] ? ' (note)' : ''}</a>`).join('')}${locs.length > 80 ? `<span class="c">+${locs.length - 80} more</span>` : ''}</div></div>`; }).join('')}</div>`;
  }
}
function sortAddr(a, b) {
  const k = s => s.split(/[:.]/).map(p => { const m = p.match(/^(\d+)([ab]?)$/); return m ? +m[1] * 2 + (m[2] === 'b' ? 1 : 0) : 0; });
  const A = k(a), B = k(b); for (let i = 0; i < Math.max(A.length, B.length); i++) { if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) - (B[i] || 0); } return 0;
}
/* ---------------- history, bookmarks ---------------- */
function remember() {
  const t = `${WORKS[S.work].name} · ${CAT.sections[S.sec].name} · ${label(S.sec, S.siman)}${S.anchor ? ' · ' + anchorLabel(S.work, S.anchor) : ''}`;
  const h = location.hash; const list = store.get('history', []).filter(x => x.h !== h);
  list.unshift({ h, t, at: Date.now(), title: CAT.sections[S.sec].simanim[S.siman]?.t || '' }); store.set('history', list.slice(0, 200));
}
function isBookmarked() { return store.get('bookmarks', []).some(b => b.h === location.hash); }
function toggleBookmark() {
  let b = store.get('bookmarks', []); const h = location.hash;
  if (b.some(x => x.h === h)) b = b.filter(x => x.h !== h); else b.unshift({ h, t: `${WORKS[S.work].name} · ${CAT.sections[S.sec].name} · ${label(S.sec, S.siman)}${S.anchor ? ' · ' + anchorLabel(S.work, S.anchor) : ''}`, at: Date.now() });
  store.set('bookmarks', b); $('#bmBtn').textContent = isBookmarked() ? '★' : '☆'; toast(isBookmarked() ? 'Bookmarked' : 'Bookmark removed');
}
function listView(kind, title, items, emptyMsg) {
  setNav(kind); sidebar(); crumbs([['Library', '#/'], [title]]);
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">Your study</div><h2>${title}</h2></div></div>
   <p class="prose">Saved on this device. Open the library on each device you use; your place is kept on each.</p>
   ${items.length ? `<div class="list">${items.map(x => `<a href="${x.h}"><div><div class="lk">${esc(x.title || '')}</div><div class="lt">${esc(x.t)}</div></div><div class="ld">${new Date(x.at).toLocaleString()}</div></a>`).join('')}</div>` : `<div class="empty">${emptyMsg}</div>`}`;
}
function historyView() { listView('history', 'Reading history', store.get('history', []), 'Nothing read yet.'); }
function bookmarksView() { listView('bookmarks', 'My bookmarks', store.get('bookmarks', []), 'Tap ☆ on any siman to bookmark it.'); }
function aboutView() {
  setNav(''); crumbs([['Library', '#/'], ['About']]);
  $('#view').innerHTML = `<div class="section-head"><div><div class="kick">About</div><h2>The Halachah Library</h2></div></div><div class="prose">
  <p>Akiva Publishing’s vocalized phrase-by-phrase interlinear editions of the Shulchan Aruch with its digest, Mishnah Berurah, Aruch HaShulchan, Shulchan Aruch HaRav, Kaf HaChaim with Kol Yaakov, and Aruch HaShulchan HeAtid, with their source notes.</p>
  <p>Sources are linked to Sefaria; the Gemara, Yerushalmi, Rambam, Mishnah and Tanach open beside the text from the library’s own source files, and anything else from Sefaria’s public library. Ein Mishpat lines come from Sefaria’s Ein Mishpat data and the Yerushalmi parallels of those passages; Be’er HaGolah is Sefaria’s edition with its links.</p>
  <p>Translations and notes © Akiva Publishing. Source texts keep their own licenses, shown under each source.</p></div>`;
}
/* ---------------- UI ---------------- */
function applyLang() { $$('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang)); const r = $('#reader'); if (!r) return; r.classList.remove('mode-he', 'mode-en'); if (S.lang !== 'both') r.classList.add('mode-' + S.lang); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 1800); }
function setFont(d) { const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs')) || 20; const v = Math.max(15, Math.min(30, cur + d)); document.documentElement.style.setProperty('--fs', v + 'px'); store.set('fs', v); }
// Dafyomi Background and Outline (and WebShas) open in a window inside the reader, not in another app
const IN_APP = /^https?:\/\/(www\.)?(dafyomi\.co\.il|webshas\.org)\//;
function openWeb(url, title) { $('#webTitle').textContent = title || 'Page'; $('#webOut').href = url; $('#webFrame').src = url; $('#webModal').hidden = false; }
document.addEventListener('click', e => {
  const w = e.target.closest('a[href]'); if (!w || !IN_APP.test(w.href) || e.metaKey || e.ctrlKey || w.id === 'webOut') return;
  e.preventDefault(); e.stopPropagation(); openWeb(w.href, w.textContent.replace(/\s*↗\s*$/, '').trim());
}, true);
document.addEventListener('click', e => {
  const a = e.target.closest('a.s');
  if (a && a.dataset.r) { e.preventDefault(); follow(rifRef(a), linkContext(a), !!a.dataset.m, a.dataset.h ? { lines: a.dataset.h.split(',').map(Number), label: a.dataset.hk || '' } : null); return; }
  const n = e.target.closest('sup.n');
  if (n) { const inPanel = n.closest('#panel'); openNote(n.dataset.n, inPanel ? PAGE_NOTES_PANEL : null); return; }
  const rb = e.target.closest('[data-ref]'); if (rb) { follow(rb.dataset.ref); return; }
  const rel = e.target.closest('[data-related]'); if (rel) { related(rel.dataset.related); return; }
  const pl = e.target.closest('[data-plang]'); if (pl) { S.panelLang = pl.dataset.plang; $('#panel').className = 'panel mode-' + S.panelLang; $$('[data-plang]').forEach(b => b.classList.toggle('on', b === pl)); return; }
  const t = e.target.closest('.tab'); if (t && !t.disabled) { switchTab(t.dataset.tab); return; }
  const sb = e.target.closest('[data-sec]'); if (sb) { S.sec = sb.dataset.sec; store.set('sec', S.sec); go('#/sec/' + S.sec); return; }
  const wk = e.target.closest('[data-work]'); if (wk) { const w = wk.dataset.work; const sec = CAT.order.find(k => SECTION_WORKS[k].includes(w) && Object.values(CAT.sections[k].simanim).some(x => x.w.includes(w)));
    const n = Object.keys(CAT.sections[sec].simanim).find(k => CAT.sections[sec].simanim[k].w.includes(w)); go(`#/read/${sec}/${w}/${n}`); return; }
  const lb = e.target.closest('#langSeg button'); if (lb) { S.lang = lb.dataset.lang; store.set('lang', S.lang); applyLang(); return; }
  if (e.target.closest('#bmBtn')) toggleBookmark();
  if (e.target.closest('#smaller')) setFont(-1); if (e.target.closest('#larger')) setFont(1);
});
document.addEventListener('change', e => {
  if (e.target.id === 'langSel') { S.lang = e.target.value; store.set('lang', S.lang); applyLang(); }
  if (e.target.id === 'simSel') go(`#/read/${S.sec}/${pickWork(S.sec, e.target.value, S.work)}/${e.target.value}`);
  if (e.target.id === 'anSel' && e.target.value) { if (S.work === 'mt' || S.work === 'bh') { const el = $('#text').querySelector(`[data-a="${CSS.escape(e.target.value)}"]`); el?.scrollIntoView(); } else { history.replaceState(null, '', `#/read/${S.sec}/${S.work}/${S.siman}/${e.target.value}`); jump(e.target.value); remember(); } }
});
$('#webClose').onclick = () => { $('#webModal').hidden = true; $('#webFrame').src = 'about:blank'; };
$('#webModal').addEventListener('click', e => { if (e.target.id === 'webModal') $('#webClose').click(); });
document.addEventListener('click', e => { const x = e.target.closest && e.target.closest('a[href]'); if (!x || x.dataset.r || x.dataset.ref || x.closest('.panel-tools')) return; let u; try { u = new URL(x.getAttribute('href'), location.href); } catch (_) { return; }
  if (!/(^|\.)sefaria\.org$/.test(u.hostname)) return; const p = decodeURIComponent(u.pathname.slice(1)); if (!p || p.includes('/') || /^(api|sheets|texts|topics|search|static)$/.test(p)) return;
  const s = p.split('.'), t = s[0].replace(/_/g, ' '); e.preventDefault(); e.stopPropagation(); openSource(s.length > 1 ? t + ' ' + s.slice(1).join(':') : t, { title: x.textContent.trim() || undefined }); }, true);
$('#panelClose').onclick = closePanel; $('#panelBig').onclick = () => { const P = $('#panel'); P.classList.toggle('big'); $('#panelBig').textContent = P.classList.contains('big') ? '⤡' : '⤢'; }; $('#noteClose').onclick = () => $('#noteModal').hidden = true;
$('#noteModal').addEventListener('click', e => { if (e.target.id === 'noteModal') $('#noteModal').hidden = true; });
const drawerMode = () => innerWidth <= 860 || (innerWidth <= 1100 && matchMedia('(orientation: portrait)').matches);
$('#menuBtn').onclick = () => { if (!drawerMode()) { const off = $('#app').classList.toggle('nav-off'); store.set('navOff', off); $('#menuBtn').title = off ? 'Show the side menu' : 'Hide the side menu'; } else openSidebar(); };
if (store.get('navOff', false)) $('#app').classList.add('nav-off');
$('#menuBtn').title = $('#app').classList.contains('nav-off') ? 'Show the side menu' : 'Hide the side menu'; $('#scrim').onclick = closeSidebar;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#noteModal').hidden = true; closePanel(); } });
function isDark() { const cur = document.documentElement.dataset.theme; return cur === 'dark' || (cur !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); }
function themeIcon() { const d = isDark(); $('#themeBtn').textContent = d ? '☀' : '☾'; $('#themeBtn').title = d ? 'Day mode' : 'Night mode'; }
$('#themeBtn').onclick = () => { document.documentElement.dataset.theme = isDark() ? 'light' : 'dark'; store.set('theme', document.documentElement.dataset.theme); themeIcon(); };
// keep the se'if selector and the connections in step with scrolling
let scrollT; window.addEventListener('scroll', () => { if (S.view !== 'read') return; clearTimeout(scrollT); scrollT = setTimeout(() => {
  if (JUMP_Y != null && Math.abs(scrollY - JUMP_Y) < 8) return; JUMP_Y = null;
  // the place in view: the last heading above a line a quarter of the way down the part of the screen the bars leave free
  let top = 0; for (const b of $$('.topbar, #view .toolbar')) { const r = b.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight / 2 && getComputedStyle(b).visibility !== 'hidden') top = Math.max(top, r.bottom); }
  const line = top + Math.max(60, (innerHeight - top) * 0.25);
  const els = $$('#text [data-a]'); let cur = null; for (const el of els) { if (el.getBoundingClientRect().top < line) cur = el.dataset.a; else break; }
  if (cur && cur !== S.anchor) { S.anchor = cur; const sel = $('#anSel'); if (sel) sel.value = cur; history.replaceState(null, '', `#/read/${S.sec}/${S.work}/${S.siman}/${cur}`); renderSide(S.sec, S.work, S.siman); remember(); } }, 250); }, { passive: true });
/* ---------------- PWA ---------------- */
let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
$('#installBtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; };
function offlineStatus() { $('#offlineStatus').textContent = navigator.onLine ? 'Online · pages you open are kept for offline reading' : 'Offline · showing saved pages'; }
window.addEventListener('online', offlineStatus); window.addEventListener('offline', offlineStatus);
/* ---------------- start ---------------- */
(async function init() {
  const th = store.get('theme', null); if (th) document.documentElement.dataset.theme = th;
  const fs = store.get('fs', null); if (fs) document.documentElement.style.setProperty('--fs', fs + 'px');
  offlineStatus(); themeIcon(); applyLang();
  try { CAT = await getJSON('data/catalog.json'); } catch (e) { $('#view').innerHTML = '<div class="empty">The library could not be loaded. Check your connection and reload.</div>'; return; }
  if (!CAT.sections[S.sec]) S.sec = CAT.order[0];
  // src.js and tos.js load after this file: wait for them before the first route (a direct link to #/rashi or #/tosafos)
  if (!DCL) await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));   // deferred scripts run while readyState is already 'interactive'
  window.addEventListener('hashchange', route); route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

/* keep the se'fer tabs reachable: they follow the top bar, hide on scrolling down, return on scrolling up */
(function () {
  const setH = () => { const t = document.querySelector('.topbar'); if (t) document.documentElement.style.setProperty('--tbh', t.offsetHeight + 'px'); };
  setH(); addEventListener('resize', setH); new ResizeObserver(setH).observe(document.querySelector('.topbar'));
  let lastY = scrollY, acc = 0;
  addEventListener('scroll', () => {
    const tb = document.querySelector('#view .toolbar'); if (!tb) { lastY = scrollY; return; }
    const y = scrollY, dy = y - lastY; lastY = y;
    const top = tb.getBoundingClientRect().top, pinned = top <= (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tbh')) || 64) + 1;
    tb.classList.toggle('stuck', pinned && y > 200);
    if (y < 300) { tb.classList.remove('tuck'); acc = 0; return; }
    acc = (Math.sign(dy) === Math.sign(acc) ? acc : 0) + dy;
    if (acc > 40) tb.classList.add('tuck');
    else if (acc < -12) tb.classList.remove('tuck');
  }, { passive: true });
})();

/* On a phone, a tap that lands just beside a footnote number still opens it: look a few pixels around the touch for the nearest footnote marker */
(() => {
  const FN = 'sup.n,sup.tn,sup.etb-fn,sup.yn,sup.yn-s'; let touch = false;
  document.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
  document.addEventListener('click', e => {
    if (!touch || e.__fnNear || e.target.closest(FN + ',a,button,input,select,textarea,label,[data-ref],[data-related],.etb-bgk')) return;
    const sel = window.getSelection && String(window.getSelection()); if (sel && sel.trim()) return;
    const x = e.clientX, y = e.clientY; let best = null, bd = 1e9;
    for (const [dx, dy] of [[0, -14], [0, 14], [-14, 0], [14, 0], [-12, -12], [12, -12], [-12, 12], [12, 12], [0, -24], [0, 24], [-24, 0], [24, 0]]) {
      const el = document.elementFromPoint(x + dx, y + dy), s = el && el.closest && el.closest(FN);
      if (s) { const r = s.getBoundingClientRect(), d = Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y); if (d < bd) { bd = d; best = s; } }
    }
    if (!best || bd > 34) return;
    e.preventDefault(); e.stopPropagation();
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }); ev.__fnNear = 1; best.dispatchEvent(ev);
  }, true);
})();

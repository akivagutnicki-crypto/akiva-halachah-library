/* Shiurim on a siman, laid out like the printed page: the Shulchan Aruch in the middle, the Mishnah Berurah on the right,
   the Aruch HaShulchan and the Shulchan Aruch HaRav on the left. One file for the interlinear reader (inside its
   "Shiurim on this siman" window, with its player) and the Shulchan Aruch Tzuras HaDaf (its own window and a small player).
   Shiurim are found live on TorahLM by the siman their title names; Mishnah Berurah Yomi (Dirshu) and Arukh HaShulchan
   Yomi (AishDas) come from the library's own lists of what each shiur covers. */
(() => {
  'use strict';
  const SHL = 'https://torahlm.org/md/search?type=shiur&limit=20&';
  const SEC = {
    oc: { name: 'Orach Chaim', q: ['q=Orach Chaim siman {n}', 'q=Shulchan Aruch siman {n}', 'q=Mishnah Berurah siman {n}', 'q=Aruch HaShulchan siman {n}', 'q=Shulchan Aruch HaRav siman {n}'], not: /yoreh|\by\.?\s?d\.?\s?\d|even ha|choshen|chosen mishpat|\bc\.?m\.?\s?\d|\be\.?h\.?\s?\d/i },
    yd: { name: "Yoreh De'ah", q: ['q=Yoreh Deah siman {n}', 'q=Yoreh Deah {n}'], need: /yoreh|\by\.?\s?d\b|יורה/i },
    eh: { name: 'Even HaEzer', q: ['q=Even HaEzer siman {n}', 'q=Even HaEzer {n}'], need: /even ha|\be\.?\s?h\b|אבן העזר/i },
    cm: { name: 'Choshen Mishpat', q: ['q=Choshen Mishpat siman {n}', 'q=Choshen Mishpat {n}'], need: /choshen|chosen|\bc\.?\s?m\b|חושן/i }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GEM = n => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], h = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
    let s = h[Math.floor(n / 100)] + t[Math.floor(n % 100 / 10)] + o[n % 10]; return s.replace('יה', 'טו').replace('יו', 'טז'); };
  function names(t, n) {
    const N = String(n), he = GEM(+n);
    if (new RegExp(`(siman|si'?man|simon|סימן|סי'|\\bo\\.?c\\.?|\\by\\.?d\\.?|\\be\\.?h\\.?|\\bc\\.?m\\.?|orach chaim|orach chayim|yoreh de'?ah|even ha'?ezer|choshen mishpat)\\s*[:#]?\\s*${N}(?!\\d)`, 'i').test(t)) return true;
    if (new RegExp(`(^|[^\\w\\d])${N}:\\d`).test(t)) return true;
    return !!(he && new RegExp(`(סימן|סי')\\s*${he}(?![\\u05D0-\\u05EA])`).test(t.replace(/["'׳״]/g, '')));
  }
  const english = x => /[A-Za-z]{2}/.test(x.title) && !/yiddish|\bivrit\b|\bhebrew\b|espa[nñ]ol|spanish|russian|עברית|אידיש/i.test(x.title + ' ' + x.series);
  // which work a shiur teaches, and where in it the shiur begins
  function place(sec, n, x) {
    const t = x.title, ts = t + ' ' + x.series, N = String(n);
    const w = /aruch\s*ha\s*shulchan|arukh\s*ha\s*shulchan|ערוך השולחן/i.test(ts) ? 'ah'
      : /shulchan\s*aruch\s*ha-?\s*rav|shulchan\s*arukh\s*ha-?\s*rav|alter\s*rebbe|\bsa\s*harav\b|שו"?ע\s*הרב|שולחן ערוך הרב|שלחן ערוך הרב/i.test(ts) ? 'harav'
      : sec === 'oc' && /mishn?a\w*\s*b[e'’]?r[ue]r|\bM\.?B\d*\b|dirshu|משנה ברורה|משנ[״"]ב|daf yomi b['’ ]?halach|\bpage\s*\d{1,3}\s*[ab]\b|\bamud\s*\d{1,3}\b/i.test(ts) ? 'mb' : 'sa';
    let sim = n, seif = 0, m;
    const r = t.match(/(?:^|[^\d:.])(\d{1,3})\s*[:.]\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\s*[:.]\s*\d/);
    if (r && +r[1] < n && +r[3] >= n) { sim = +r[1]; seif = +r[2]; }
    else if ((m = t.match(new RegExp(`(?:^|[^\\d:.])${N}\\s*[:.]\\s*(\\d{1,3})(?!\\d)`)))) seif = +m[1];
    return { w, link: `#/read/${sec}/${w}/${sim}${seif ? '/s' + seif : ''}` };
  }
  const kitzur = x => /kitzur|קיצור/i.test(x.title + ' ' + x.series);
  let MBY = null, AHSY = null; const CACHE = {};
  async function gather(sec, n) {
    const key = sec + n; if (CACHE[key]) return CACHE[key];
    return (CACHE[key] = (async () => {
      const S = SEC[sec], out = { sa: [], mb: [], ah: [], harav: [], busy: false };
      const T = await Promise.all(S.q.map((q, i) => new Promise(r => setTimeout(r, i * 180)).then(() => fetch(SHL + q.replace('{n}', n).replace(/ /g, '+'))).then(r => r.text()).catch(() => '')));
      const txt = T.join('\n'); out.busy = /Rate limited/i.test(txt);
      const seen = new Set(), seenT = new Set();
      if (sec === 'oc') { try { MBY = MBY || await fetch('data/etb/shiurim/mb.json').then(r => r.json()); } catch (e) { MBY = null; } }
      const mbUrls = new Set(MBY ? MBY.s.flatMap(r => [r[3], r[4]]).filter(Boolean) : []);
      for (const ln of txt.split('\n')) {
        const m = ln.match(/^- \*\*\[([^\]]+)\]\(([^)]+)\)\*\*\s*—\s*([^·]*)·\s*([^—(]*)/); if (!m) continue;
        const x = { title: m[1].trim(), ext: m[2], teacher: m[3].trim(), series: m[4].trim() };
        const tk = (x.title + '|' + x.teacher).toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(x.ext) || seenT.has(tk) || !names(x.title, n) || !english(x) || kitzur(x)) continue;
        const ts = x.title + ' ' + x.series; if (S.not ? S.not.test(x.title) : !S.need.test(ts)) continue;
        x.au = (ln.match(/\[(?:audio|video)\]\(([^)]+)\)/) || [])[1] || '';
        if (mbUrls.has(x.au) || mbUrls.has(x.ext)) continue;
        seen.add(x.ext); seenT.add(tk); const p = place(sec, n, x); x.link = p.link; out[p.w].push(x);
      }
      if (MBY) out.mb.unshift(...MBY.s.filter(r => r[6] <= n && n <= r[8]).map(r => ({ title: r[0], teacher: r[1], series: r[2], au: r[3], ext: r[4], link: `#/read/oc/mb/${r[6]}/s${r[7]}`, yomi: 1 })));
      try { AHSY = AHSY || await fetch('data/etb/ahs_yomi.json').then(r => r.json()); } catch (e) { AHSY = null; }
      if (AHSY) { const s = { oc: 'o', yd: 'y', eh: 'e', cm: 'c' }[sec], N = { o: 'OC', y: 'YD', e: 'EH', c: 'CM' }[s];
        out.ah.unshift(...AHSY.e.filter(e => e[1] === s && e[2].includes(n)).map(e => { const a = e[2][0], b = e[2][e[2].length - 1];
          return { title: `Arukh HaShulchan Yomi, Day ${e[0]} (${N} ${a}${e[4] ? ':' + e[4] : ''}${b !== a ? '–' + b : ''})`, teacher: 'Rabbi Yosef Gavriel Bechhofer', series: 'Arukh HaShulchan Yomi · AishDas', au: AHSY.base + e[3] + '.mp3', link: `#/read/${sec}/ah/${a}${e[4] ? '/s' + e[4] : ''}`, yomi: 1 }; })); }
      for (const k of ['sa', 'mb', 'ah', 'harav']) out[k].sort((x, y) => (y.yomi ? 1 : 0) - (x.yomi ? 1 : 0) || (y.au ? 1 : 0) - (x.au ? 1 : 0));
      return out;
    })().catch(e => { delete CACHE[key]; throw e; }));
  }

  /* ---------- the columns ---------- */
  const MAX = 6, inReader = () => typeof shpPlay === 'function';
  function item(x) {
    const href = /^https?:/.test(x.link || '') ? x.link : inReader() ? x.link : './' + x.link;
    const play = x.au ? `<button type="button" class="shp-listen sh3-play" data-src="${esc(x.au)}" data-sht="${esc(x.title + ' — ' + x.teacher)}" data-shu="${esc(x.link)}" aria-label="Play ${esc(x.title)}" title="Play here">▶</button>`
      : `<a class="sh3-play sh3-out" href="${esc(x.ext || href)}" target="_blank" rel="noopener" data-shp-done="1" aria-label="Open the shiur's page" title="Open the shiur's page">↗</a>`;
    const who = String(x.teacher || '').split(';')[0].trim(), se = String(x.series || '').trim();
    const by = [who, se && se !== who && !/^(all:|outorah|torahanytime)/i.test(se) && !se.endsWith(who) ? se : ''].filter(Boolean).map(esc).join(' · ');
    return `<li class="sh3-it">${play}<div class="sh3-tx"><a href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ' class="shs-in"'} data-shp-done="1" title="${/^https?:/.test(href) ? 'Open the shiur’s page' : 'Open the text where the shiur begins'}">${esc(x.title)}</a>${by ? `<div class="sh3-by">${by}</div>` : ''}</div></li>`;
  }
  function list(L, empty) {
    if (!L.length) return empty ? `<p class="sh3-empty">${empty}</p>` : '';
    const a = L.slice(0, MAX), b = L.slice(MAX);
    return `<ul class="sh3-list">${a.map(item).join('')}</ul>` + (b.length ? `<details class="sh3-more"><summary>${b.length} more</summary><ul class="sh3-list">${b.map(item).join('')}</ul></details>` : '');
  }
  const sub = (t, n) => `<div class="sh3-sub">${t}${n ? `<span>${n}</span>` : ''}</div>`;
  const col = (k, he, en, body, here) => `<section class="sh3-col sh3-${k}${here ? ' sh3-here' : ''}" aria-label="${en}"><div class="sh3-hd"><bdi class="he" dir="rtl" lang="he">${he}</bdi><span class="en">${en}${here ? ' · open now' : ''}</span></div>${body}</section>`;
  async function render(host, sec, n, opts = {}) {
    const work = opts.work || '';
    host.innerHTML = '<p class="loading sh3-load">Finding shiurim…</p>';
    let G; try { G = await gather(sec, +n); } catch (e) { host.innerHTML = '<p class="sh3-empty">The shiurim could not be looked up right now.</p>'; return; }
    if (!host.isConnected) return;
    const oc = sec === 'oc';
    // one work open: only that work's shiurim — its yomi series beside its other shiurim
    const ONE = { mb: ['מִשְׁנָה בְּרוּרָה', 'Mishnah Berurah', 'Mishnah Berurah Yomi · Dirshu'], ah: ['עָרוּךְ הַשֻּׁלְחָן', 'Aruch HaShulchan', 'Arukh HaShulchan Yomi · Rabbi Bechhofer'], harav: ['שֻׁלְחָן עָרוּךְ הָרַב', 'Shulchan Aruch HaRav', ''], sa: ['שֻׁלְחָן עָרוּךְ', 'Shulchan Aruch', ''] };
    if (ONE[work]) {
      const [he, en, yl] = ONE[work], L = G[work] || [], Y = L.filter(x => x.yomi), O = L.filter(x => !x.yomi), own = work === 'mb' && opts.mbOwn ? '<div class="sh3-mbown"></div>' : '';
      const cols = Y.length && O.length ? [['amud', he, en + ' · ' + (yl.split(' · ')[0] || 'Yomi'), own + sub(yl, SEC[sec].name + ' ' + n) + list(Y)], ['daf', he, en + ' · more shiurim', sub('More shiurim', SEC[sec].name + ' ' + n) + list(O)]]
        : [['amud', he, en, own + (Y.length ? sub(yl, SEC[sec].name + ' ' + n) + list(Y) : sub('Shiurim', SEC[sec].name + ' ' + n) + list(O, 'No ' + en + ' shiur naming this siman was found right now.'))]];
      host.innerHTML = `<div class="sh3 sh3-one sh3-n${cols.length}">${cols.map(c => col(...c)).join('')}</div>${G.busy ? '<p class="sh3-foot">TorahLM is busy, so some shiurim may be missing. Try again in a minute.</p>' : ''}<p class="sh3-foot">▶ plays here and keeps your place · the title opens the text where the shiur begins</p>`;
      if (own && typeof mbAudio !== 'undefined') { const h = host.querySelector('.sh3-mbown'); try { await mbAudio.all(h, +n); } catch (e) {} }
      return;
    }
    const center = col('gem', 'שֻׁלְחָן עָרוּךְ', 'Shulchan Aruch', sub('On the siman', SEC[sec].name + ' ' + n) + list(G.sa, 'No shiur on the Shulchan Aruch of this siman was found right now.'), work === 'sa');
    const right = oc ? col('rashi', 'מִשְׁנָה בְּרוּרָה', 'Mishnah Berurah', '<div class="sh3-mbown"></div>' + sub('Mishnah Berurah Yomi · Dirshu') + list(G.mb.filter(x => x.yomi), 'No Mishnah Berurah Yomi shiur on this siman.') + (G.mb.some(x => !x.yomi) ? sub('More on the Mishnah Berurah') + list(G.mb.filter(x => !x.yomi)) : ''), work === 'mb')
      : col('rashi', 'שֻׁלְחָן עָרוּךְ הָרַב', 'Shulchan Aruch HaRav', list(G.harav, 'No shiur on the Shulchan Aruch HaRav of this siman was found right now.'), work === 'harav');
    const left = col('tos', oc ? 'עָרוּךְ הַשֻּׁלְחָן · שׁוּ״ע הָרַב' : 'עָרוּךְ הַשֻּׁלְחָן', oc ? 'Aruch HaShulchan · SA HaRav' : 'Aruch HaShulchan',
      sub('Aruch HaShulchan') + list(G.ah.filter(x => x.yomi), '') + list(G.ah.filter(x => !x.yomi), G.ah.length ? '' : 'No Aruch HaShulchan shiur on this siman was found right now.')
      + (oc ? sub('Shulchan Aruch HaRav') + list(G.harav, 'No Shulchan Aruch HaRav shiur on this siman was found right now.') : ''), work === 'ah' || (oc && work === 'harav'));
    host.innerHTML = `<div class="sh3 sh3-hal">${left}${center}${right}</div>${G.busy ? '<p class="sh3-foot">TorahLM is busy, so some shiurim may be missing. Try again in a minute.</p>' : ''}<p class="sh3-foot">▶ plays here and keeps your place · the title opens the text where the shiur begins</p>`;
    if (oc && opts.mbOwn && typeof mbAudio !== 'undefined') { const h = host.querySelector('.sh3-mbown'); try { await mbAudio.all(h, +n); } catch (e) {} }
  }

  /* ---------- on the Shulchan Aruch Tzuras HaDaf: its own window and a small player that keeps your place ---------- */
  function modal() {
    let m = document.getElementById('sh3m'); if (m) return m;
    m = document.createElement('div'); m.id = 'sh3m'; m.hidden = true; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="sh3m-card"><div class="sh3m-head"><span class="sh3m-ttl"></span><button type="button" class="sh3m-x" aria-label="Close">✕</button></div><div class="sh3m-body"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.sh3m-x')) m.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) m.hidden = true; });
    return m;
  }
  function open(sec, n, work) {
    const m = modal(); m.querySelector('.sh3m-ttl').textContent = 'Shiurim on ' + SEC[sec].name + ' ' + n; m.hidden = false;
    render(m.querySelector('.sh3m-body'), sec, +n, { work });
  }
  let A = null, BAR = null, CUR = '';
  const fmt = t => !isFinite(t) ? '0:00' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const pos = (k, v) => { try { if (v == null) return +localStorage.getItem('sh3pos:' + k) || 0; localStorage.setItem('sh3pos:' + k, Math.floor(v)); } catch (e) { return 0; } };
  function bar() {
    if (BAR) return BAR;
    BAR = document.createElement('div'); BAR.id = 'sh3bar'; BAR.hidden = true;
    BAR.innerHTML = '<button type="button" data-a="back" aria-label="Back 15 seconds">↺15</button><button type="button" data-a="tog" class="sh3b-tog" aria-label="Play or pause">❚❚</button><button type="button" data-a="fwd" aria-label="Forward 30 seconds">30↻</button><button type="button" data-a="rate" class="sh3b-rate" aria-label="Playback speed" title="Playback speed">1×</button><div class="sh3b-mid"><div class="sh3b-ttl"></div><input type="range" min="0" max="1000" value="0" aria-label="Position"><div class="sh3b-t"></div></div><button type="button" data-a="x" aria-label="Close the player">✕</button>';
    document.body.appendChild(BAR);
    A = new Audio(); A.preload = 'metadata';
    const RATES = [1, 1.25, 1.5, 1.75, 2], rb = BAR.querySelector('.sh3b-rate');
    const setRate = r => { A.playbackRate = r; A.defaultPlaybackRate = r; rb.textContent = (r === 1 ? '1' : String(r)) + '×'; try { localStorage.setItem('sh3rate', r); } catch (e) {} };
    let r0 = 1; try { r0 = +localStorage.getItem('sh3rate') || 1; } catch (e) {} setRate(RATES.includes(r0) ? r0 : 1);
    A.addEventListener('loadeddata', () => { A.playbackRate = A.defaultPlaybackRate; });
    rb.addEventListener('click', e => { e.stopPropagation(); setRate(RATES[(RATES.indexOf(A.playbackRate) + 1) % RATES.length] || 1); });
    addEventListener('pagehide', () => save());
    const r = BAR.querySelector('input'), tt = BAR.querySelector('.sh3b-t'), tog = BAR.querySelector('.sh3b-tog');
    A.addEventListener('timeupdate', () => { if (A.duration) { r.value = A.currentTime / A.duration * 1000; tt.textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration); } if (Math.floor(A.currentTime) % 5 === 0) save(); });
    A.addEventListener('play', () => tog.textContent = '❚❚'); A.addEventListener('pause', () => { tog.textContent = '▶'; save(); });
    A.addEventListener('loadedmetadata', () => { const p = pos(CUR); if (p > 5 && p < A.duration - 5) A.currentTime = p; });
    r.addEventListener('input', () => { if (A.duration) A.currentTime = r.value / 1000 * A.duration; });
    BAR.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'tog') A.paused ? A.play().catch(() => {}) : A.pause(); if (a === 'back') A.currentTime = Math.max(0, A.currentTime - 15); if (a === 'fwd') A.currentTime = Math.min(A.duration || 1e9, A.currentTime + 30); if (a === 'x') { A.pause(); save(); BAR.hidden = true; } });
    return BAR;
  }
  // a place is saved only once the recording has really started (never a 0 from a recording still loading)
  function save() { if (CUR && A && A.readyState >= 1 && A.currentTime > 1) pos(CUR, A.currentTime); }
  function play(src, title, start = true) {
    const b = bar(); b.hidden = false; b.querySelector('.sh3b-ttl').textContent = title || 'Shiur';
    if (CUR === src) { if (start) A.paused ? A.play().catch(() => {}) : A.pause(); return; }
    CUR = src; A.src = src; A.playbackRate = A.defaultPlaybackRate;
    try { localStorage.setItem('sh3last', JSON.stringify({ src, title, at: Date.now() })); } catch (e) {}
    if (start) A.play().catch(() => {}); else b.querySelector('.sh3b-tog').textContent = '▶';
  }
  // the shiur you were in the middle of waits in the player, paused at your place (for up to two weeks)
  if (!inReader()) setTimeout(() => { if (inReader()) return; try { const L = JSON.parse(localStorage.getItem('sh3last') || 'null');
    if (L && L.src && Date.now() - L.at < 14 * 864e5 && pos(L.src) > 5) play(L.src, '↺ ' + (L.title || 'Shiur') + ' · resume at ' + fmt(pos(L.src)), false); } catch (e) {} }, 1500);
  // the reader has its own player (etb.js); elsewhere the ▶ buttons use this one
  document.addEventListener('click', e => {
    if (inReader()) return; const l = e.target.closest('.shp-listen'); if (!l || !l.dataset.src) return;
    e.preventDefault(); e.stopPropagation(); play(l.dataset.src, l.dataset.sht);
  }, true);

  /* ---------- a daf, on the Gemara Tzuras HaDaf: Tosafos | Gemara | Rashi, as in the reader ---------- */
  const DAF_TOP = ['rosner', 'lebowitz|leibowitz', 'schwartzberg', 'stefansky|stefanski', 'bornstein'];
  const MASTER = { kiddushin: 1, makkot: 1, gittin: 1, ketubot: 1, yevamot: 1, 'bava-metzia': 1, 'bava-kamma': 1 };
  function covers(t, a) {
    const d = parseInt(a), am = a.slice(-1), p = d * 2 + (am === 'b' ? 1 : 0);
    const re = /(^|[^#\w])(?:daf\s*)?0*(\d{1,3})\s*([ab](?![a-z]))?(?:\s*[-\u2013]\s*0*(\d{1,3})?\s*([ab](?![a-z]))?)?(?!\d)/gi; let m;
    while ((m = re.exec(t))) {
      const pre = t.slice(Math.max(0, m.index - 9), m.index + m[1].length);
      if (/(part|shiur|#|no\.|chapter|perek|siman|ch\.|vol\.?|week|episode|ep\.?)\s*$/i.test(pre)) continue;
      const x = +m[2], a1 = (m[3] || '').toLowerCase(); let y = m[4] ? +m[4] : x, b1 = (m[5] || '').toLowerCase(); if (!m[4] && !m[5]) b1 = a1;
      if (x < 2 || y > 180 || y < x || y - x > 2) continue;
      const lo = x * 2 + (a1 === 'b' ? 1 : 0), hi = y * 2 + (b1 === 'a' ? 0 : 1); if (p >= lo && p <= hi) return true;
    }
    return false;
  }
  async function gz(u) { const r = await fetch(u); if (!r.ok) throw Error(r.status); return JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text()); }
  async function gatherDaf(pk, book, a) {
    const key = 'daf:' + pk + a; if (CACHE[key]) return CACHE[key];
    return (CACHE[key] = (async () => {
      const L = [], seen = new Set();
      try { const X = await fetch('data/etb/shiurim/' + pk + '.json').then(r => r.ok ? r.json() : null);
        if (X) for (const [k, whole] of [[a, 0], [String(parseInt(a)), 1]]) for (const i of (X.a[k] || [])) { const r = X.s[i]; if (seen.has(r[4])) continue; seen.add(r[4]); L.push({ title: r[0], teacher: r[1], series: r[2], au: r[3], ext: r[4], link: r[4], kind: r[6] || '', whole }); } } catch (e) {}
      const base = SHL + 'book=' + encodeURIComponent(book) + '&daf=' + a;
      const urls = [...['Moshe Pessin', 'Shalom Rosner', 'Schwartzberg'].map(n => base + '&teacher=' + encodeURIComponent(n)), base, ...['Tosafos', 'Rashi', 'amud', 'daf yomi'].map(q => base + '&q=' + encodeURIComponent(q))];
      const T = await Promise.all(urls.map((u, i) => new Promise(r => setTimeout(r, i * 180)).then(() => fetch(u)).then(r => r.text()).catch(() => '')));
      const seenT = new Set(L.map(x => (x.title + '|' + x.teacher).toLowerCase()));
      for (const ln of T.join('\n').split('\n')) {
        const m = ln.match(/^- \*\*\[([^\]]+)\]\(([^)]+)\)\*\*\s*—\s*([^·]*)·\s*([^—(]*)/); if (!m) continue;
        const x = { title: m[1].trim(), ext: m[2], link: m[2], teacher: m[3].trim(), series: m[4].trim() }, tk = (x.title + '|' + x.teacher).toLowerCase();
        x.au = (ln.match(/\[(?:audio|video)\]\(([^)]+)\)/) || [])[1] || '';
        if (seen.has(x.ext) || seenT.has(tk) || !covers(x.title, a) || /yerushalmi/i.test(x.title) || !english(x) || (x.au && L.some(y => y.au === x.au))) continue;
        seen.add(x.ext); seenT.add(tk); L.push(x);
      }
      L.forEach(x => { const ts = x.title + ' ' + x.series; x.kind = x.kind || (/tosaf|tosf|תוספות/i.test(ts) ? 'T' : /\brashi\b|רש"י/i.test(ts) ? 'R' : ''); });
      L.sort((x, y) => (y.au ? 1 : 0) - (x.au ? 1 : 0));
      return L;
    })().catch(e => { delete CACHE[key]; throw e; }));
  }
  async function kosman(pk, a) {
    try {
      const [{ groups }, F] = await Promise.all([fetch('data/tos/' + pk + '-audio.json').then(r => r.json()), gz('data/tos/tos-' + pk + '/' + a + '.json.gz').catch(() => null)]);
      const home = './#/tosafos/tos-' + pk;
      const ns = [...new Set(groups.filter(([x, n]) => x === a && n > 0).map(([, n]) => n))].sort((x, y) => x - y);
      if (!ns.length) return '<p class="sh3-empty">No Master Tosfos recording on this amud.</p>';
      const secs = n => groups.filter(([x, k]) => x === a && k === n).flatMap(g => g[2]).reduce((s, c) => s + (c[4] || 0), 0);
      const dh = n => { const d = F && F.d && F.d[n - 1]; if (!d) return ''; const t = document.createElement('textarea'); t.innerHTML = String(d.h || '').replace(/<[^>]+>/g, ''); t.innerHTML = t.value; return t.value.split(/\s+/).slice(0, 5).join(' '); };
      return `<ul class="sh3-list sh3-ka">${ns.map(n => `<li class="sh3-it"><a class="sh3-num" href="${home}/${a}/${n}" title="Open this Tosfos in the reader">${n}</a><div class="sh3-tx"><a href="${home}/${a}/${n}"><bdi dir="rtl" lang="he" class="sh3-dh">${esc(dh(n)) || 'Tosfos ' + n}</bdi></a><div class="sh3-by"><a class="sh3-kal" href="${home}/${a}/${n}">▶ Listen in the reader</a>${secs(n) ? ' · ' + fmt(secs(n)) : ''}</div></div></li>`).join('')}</ul>`;
    } catch (e) { return '<p class="sh3-empty">The Master Tosfos recordings could not be opened right now.</p>'; }
  }
  async function renderDaf(host, pk, book, a) {
    host.innerHTML = '<p class="loading sh3-load">Finding shiurim…</p>';
    let L; try { L = await gatherDaf(pk, book, a); } catch (e) { host.innerHTML = '<p class="sh3-empty">The shiurim could not be looked up right now.</p>'; return; }
    if (!host.isConnected) return;
    const A = a;
    const R = L.filter(x => x.kind === 'R'), T = L.filter(x => x.kind === 'T'), G = L.filter(x => x.kind !== 'R' && x.kind !== 'T');
    const pessin = R.filter(x => /pessin/i.test(x.teacher)).sort((x, y) => (/rashi only/i.test(y.title) ? 1 : 0) - (/rashi only/i.test(x.title) ? 1 : 0)), rO = R.filter(x => !/pessin/i.test(x.teacher));
    const want = a.endsWith('a') ? /amud\s*(a|aleph|alef)\b/i : /amud\s*(b|beis|bet|bais)\b/i;
    const sb = T.filter(x => /schwartzberg/i.test(x.teacher)).sort((x, y) => (want.test(y.title) ? 1 : 0) - (want.test(x.title) ? 1 : 0) || (x.whole ? 1 : 0) - (y.whole ? 1 : 0)), tO = T.filter(x => !/schwartzberg/i.test(x.teacher));
    const side = a.endsWith('a') ? 'Amud Aleph' : 'Amud Beis';
    const dafRank = x => { const t = String(x.teacher || '').toLowerCase(); const i = DAF_TOP.findIndex(n => new RegExp(n).test(t)); return i < 0 ? 99 : i; };
    const amudSeries = x => /amud\s*(ha)?yomi|amud shiur|oraysa|daf academy/i.test(x.series + ' ' + x.teacher + ' ' + x.title);
    const dafSeries = x => /daf\s*yomi|daf biyun|daf hashavua/i.test(x.series) || dafRank(x) < 99;
    const namesAmud = x => new RegExp('(^|[^\\d])0*' + parseInt(A) + '\\s*[ab](?![a-z])|amud\\s*(a|b|aleph|alef|beis|bet|bais)\\b', 'i').test(x.title);
    const isAmud = x => !x.whole && (amudSeries(x) || (!dafSeries(x) && namesAmud(x)));
    const amudL = G.filter(isAmud), dafL = G.filter(x => !isAmud(x)).sort((x, y) => dafRank(x) - dafRank(y));
    const amudC = sub('Amud Yomi · Oraysa', side) + list(amudL, 'No amud shiur found for this amud.'), dafC = sub('Daf Yomi', 'Daf ' + parseInt(a)) + list(dafL, 'No daf shiur found right now.');
    const rashi = sub('Rabbi Pessin', 'both amudim') + list(pessin, 'No shiur by Rabbi Pessin on this daf.') + (rO.length ? sub('More on Rashi') + list(rO) : '');
    const ka = MASTER[pk] ? sub('Master Tosfos · Rabbi Kosman', 'each Tosfos') + '<div class="sh3-kaslot"><p class="sh3-empty">Opening…</p></div>' : '';
    const tos = sub('Rabbi Schwartzberg', side) + list(sb, 'No shiur by Rabbi Schwartzberg on this amud.') + ka + (tO.length ? sub('More on Tosafos') + list(tO) : '');
    host.innerHTML = `<div class="sh3 sh3-4">${col('tos', 'תוספות', 'Tosafos', tos)}${col('daf', 'דף יומי', 'Daf Yomi', dafC)}${col('amud', 'עמוד יומי', 'Amud Yomi · Oraysa', amudC)}${col('rashi', 'רש״י', 'Rashi', rashi)}</div><p class="sh3-foot">▶ plays here and keeps your place · ↗ opens the shiur’s page</p>`;
    if (MASTER[pk]) { const s = host.querySelector('.sh3-kaslot'), h = await kosman(pk, a); if (s && s.isConnected) s.innerHTML = h; }
  }
  function openDaf(pk, book, a, label) {
    const m = modal(); m.querySelector('.sh3m-ttl').textContent = 'Shiurim on ' + (label || book + ' ' + a); m.hidden = false;
    renderDaf(m.querySelector('.sh3m-body'), pk, book, a);
  }
  window.Shiurim3 = { render, open, gather, openDaf, renderDaf };
})();

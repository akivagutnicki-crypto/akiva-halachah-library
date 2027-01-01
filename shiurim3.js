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
  let MBY = null, AHSY = null, AHSS = null; const CACHE = {};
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
      try { AHSS = AHSS || await fetch('data/etb/ahs_supp.json').then(r => r.json()); } catch (e) { AHSS = null; }
      if (AHSS) { const s = { yd: 'y', eh: 'e' }[sec], N = { y: 'YD', e: 'EH' }[s];   // Rabbi Bechhofer's supplemental cycle: the Aruch HaShulchan the AHS Yomi leaves out (YouTube)
        if (s) out.ah.unshift(...AHSS.e.filter(e => e[1] === s && e[2].some(r => r[0] === n)).map(e => { const f = e[2][0], l = e[2][e[2].length - 1];
          const rg = f[0] === l[0] ? `${f[0]}:${f[1]}${l[2] !== f[1] ? '–' + l[2] : ''}` : `${f[0]}:${f[1]}–${l[0]}:${l[2]}`;
          return { title: `Arukh HaShulchan Yomi Supplemental, Day ${e[0]} (${N} ${rg})`, teacher: 'Rabbi Yosef Gavriel Bechhofer', series: 'Arukh HaShulchan Yomi Supplemental Cycle', yt: e[3], dur: e[4], link: `#/read/${sec}/ah/${f[0]}/s${f[1]}`, yomi: 1, supp: 1 }; })); }
      for (const k of ['sa', 'mb', 'ah', 'harav']) out[k].sort((x, y) => (y.yomi ? 1 : 0) - (x.yomi ? 1 : 0) || (y.au ? 1 : 0) - (x.au ? 1 : 0));
      return out;
    })().catch(e => { delete CACHE[key]; throw e; }));
  }

  /* ---------- the columns ---------- */
  const MAX = 6, inReader = () => typeof shpPlay === 'function';
  function item(x) {
    const href = /^https?:/.test(x.link || '') ? x.link : inReader() ? x.link : './' + x.link;
    const play = x.yt ? `<button type="button" class="sh3-play sh3-yt" data-yt="${esc(x.yt)}" data-ytt="${esc(x.title)}" aria-label="Play ${esc(x.title)}" title="Play the video here">▶</button>`
      : x.au ? `<button type="button" class="shp-listen sh3-play" data-src="${esc(x.au)}" data-sht="${esc(x.title + ' — ' + x.teacher)}" data-shu="${esc(x.link)}" aria-label="Play ${esc(x.title)}" title="Play here">▶</button>`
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
    const root = host;
    host = document.createElement('div');
    if (work === 'mb' && opts.mbOwn && typeof mbAudio !== 'undefined') {
      const shelf = document.createElement('div');
      shelf.className = 'sh3-mbown';
      host.className = 'sh3-siman-extras';
      root.replaceChildren(shelf,host);
      shelf.addEventListener('change', e => {
        if (e.target.matches('.mb-scope')) host.hidden = Number(e.target.value) > 0;
      });
      mbAudio.all(shelf, +n).catch(() => {});
    } else root.replaceChildren(host);
    host.innerHTML = '<p class="loading sh3-load">Finding shiurim…</p>';
    let G; try { G = await gather(sec, +n); } catch (e) { host.innerHTML = '<p class="sh3-empty">Other shiurim could not be loaded right now.</p>'; return; }
    if (!host.isConnected) return;
    const oc = sec === 'oc';
    // one work open: only that work's shiurim — its yomi series beside its other shiurim
    const ONE = { mb: ['מִשְׁנָה בְּרוּרָה', 'Mishnah Berurah', 'Mishnah Berurah Yomi · Dirshu'], ah: ['עָרוּךְ הַשֻּׁלְחָן', 'Aruch HaShulchan', 'Arukh HaShulchan Yomi · Rabbi Bechhofer'], harav: ['שֻׁלְחָן עָרוּךְ הָרַב', 'Shulchan Aruch HaRav', ''], sa: ['שֻׁלְחָן עָרוּךְ', 'Shulchan Aruch', ''] };
    if (ONE[work]) {
      const [he, en, yl] = ONE[work], L = G[work] || [], Y = L.filter(x => x.yomi && !x.supp), Sp = L.filter(x => x.supp), O = L.filter(x => !x.yomi);
      const yc = (Y.length ? sub(yl, SEC[sec].name + ' ' + n) + list(Y) : '') + (Sp.length ? sub('Supplemental Cycle · Rabbi Bechhofer', SEC[sec].name + ' ' + n) + list(Sp) : '');
      const cols = (Y.length || Sp.length) && O.length ? [['amud', he, en + ' · ' + (yl.split(' · ')[0] || 'Yomi'), yc], ['daf', he, en + ' · more shiurim', sub('More shiurim', SEC[sec].name + ' ' + n) + list(O)]]
        : [['amud', he, en, (Y.length || Sp.length ? yc : sub('Shiurim', SEC[sec].name + ' ' + n) + list(O, 'No ' + en + ' shiur naming this siman was found right now.'))]];
      host.innerHTML = `<div class="sh3 sh3-one sh3-n${cols.length}">${cols.map(c => col(...c)).join('')}</div>${G.busy ? '<p class="sh3-foot">TorahLM is busy, so some shiurim may be missing. Try again in a minute.</p>' : ''}<p class="sh3-foot">▶ plays here and keeps your place · the title opens the text where the shiur begins</p>`;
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
    const m = modal(); m.querySelector('.sh3m-card').scrollTop = 0; m.querySelector('.sh3m-ttl').textContent = 'Shiurim on ' + SEC[sec].name + ' ' + n; m.hidden = false;
    render(m.querySelector('.sh3m-body'), sec, +n, { work, mbOwn: sec === 'oc' && work === 'mb' && mbEnabled() });
  }
  let A = null, BAR = null, CUR = '';
  const fmt = t => !isFinite(t) ? '0:00' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  // Stable keys only. A signed URL lives on the media element, never in storage.
  const managed = src => src.startsWith('mb:');
  const mbEnabled = () => typeof mbAudio !== 'undefined' && mbAudio.dafEnabled();
  const outer = () => window.frameElement?.id === 'trf' && parent.Shiurim3?.play ? parent.Shiurim3 : null;
  const isPlaying = src => src === CUR && !!A && !A.paused;
  let request = 0, expires = 0, mbOnly = false, currentTitle = '';
  const rates = [1, 1.25, 1.5, 1.75, 2];
  // The Reader and the printed page share one speed, but keep their own controls.
  function speed(value) {
    try {
      if (rates.includes(value)) localStorage.setItem('hl:shiurrate', value);
      for (const key of ['hl:shiurrate','sh3rate','hl:kid.audio.rate']) {
        const rate = Number(localStorage.getItem(key));
        if (rates.includes(rate)) return rate;
      }
    } catch {}
    return rates.includes(value) ? value : 1;
  }
  function pos(k, v) {
    try {
      const key = 'hl:shiurpos:' + k;
      if (v == null) return Number(localStorage.getItem(key) ?? localStorage.getItem('sh3pos:' + k)) || 0;
      localStorage.setItem(key, Math.floor(v));
    } catch { return 0; }
  }
  function bar() {
    if (BAR) return BAR;
    BAR = document.createElement('div'); BAR.id = 'sh3bar'; BAR.hidden = true;
    BAR.innerHTML = '<button type="button" data-a="back" aria-label="Back 15 seconds">↺15</button><button type="button" data-a="tog" class="sh3b-tog" aria-label="Play or pause">❚❚</button><button type="button" data-a="fwd" aria-label="Forward 30 seconds">30↻</button><button type="button" data-a="rate" class="sh3b-rate" aria-label="Playback speed" title="Playback speed">1×</button><div class="sh3b-mid"><div class="sh3b-ttl"></div><input type="range" min="0" max="1000" value="0" aria-label="Position"><div class="sh3b-t"></div></div><button type="button" data-a="x" aria-label="Close the player">✕</button>';
    document.body.appendChild(BAR);
    A = new Audio(); A.preload = 'metadata';
    A.setAttribute('controlslist','nodownload noremoteplayback');
    A.addEventListener('error', () => { if (CUR && A.error) audioError(); });
    A.addEventListener('ended', () => { if (CUR && A.ended) pos(CUR,0); });
    BAR.querySelector('.sh3b-t').setAttribute('role','status');
    const RATES = rates, rb = BAR.querySelector('.sh3b-rate');
    const setRate = r => { A.playbackRate = r; A.defaultPlaybackRate = r; rb.textContent = (r === 1 ? '1' : String(r)) + '×'; speed(r); };
    setRate(speed());
    A.addEventListener('loadeddata', () => { A.playbackRate = A.defaultPlaybackRate; });
    rb.addEventListener('click', e => { e.stopPropagation(); setRate(RATES[(RATES.indexOf(A.playbackRate) + 1) % RATES.length] || 1); });
    addEventListener('pagehide', () => save());
    const r = BAR.querySelector('input'), tt = BAR.querySelector('.sh3b-t'), tog = BAR.querySelector('.sh3b-tog');
    A.addEventListener('timeupdate', () => { if (A.duration) { r.value = A.currentTime / A.duration * 1000; tt.textContent = fmt(A.currentTime) + ' / ' + fmt(A.duration); } if (Math.floor(A.currentTime) % 5 === 0) save(); });
    A.addEventListener('play', () => tog.textContent = '❚❚'); A.addEventListener('pause', () => { tog.textContent = '▶'; save(); });
    A.addEventListener('loadedmetadata', () => { if (!CUR) return; const p = pos(CUR); if (p > 5 && p < A.duration - 5) A.currentTime = p; });
    r.addEventListener('input', () => { if (A.duration) A.currentTime = r.value / 1000 * A.duration; });
    BAR.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'tog') toggle(); if (a === 'back') A.currentTime = Math.max(0, A.currentTime - 15); if (a === 'fwd') A.currentTime = Math.min(A.duration || 1e9, A.currentTime + 30); if (a === 'x') stop(); });
    return BAR;
  }
  function save() {
    if (CUR && A && A.readyState >= 1 && A.currentTime > 1) pos(CUR, A.ended || A.currentTime > A.duration - 5 ? 0 : A.currentTime);
  }
  function stop() {
    ++request;
    if (A) {
      save(); CUR = ''; expires = 0; mbOnly = false;
      A.pause(); A.removeAttribute('src'); A.load(); BAR.hidden = true;
    }
  }
  function audioError() {
    const b = bar(); b.hidden = false;
    b.querySelector('.sh3b-tog').textContent = '▶';
    b.querySelector('.sh3b-t').textContent = CUR ? 'Unable to play. Tap ▶ to retry.' : 'Reopen Shiurim to retry.';
  }
  function toggle() {
    if (!CUR) return;
    if (!A.paused) { A.pause(); return; }
    if (A.error || !A.hasAttribute('src') || (managed(CUR) && Date.now() >= expires)) {
      play(CUR,currentTitle,true,mbOnly,true); return;
    }
    A.play().catch(e => { if (e.name !== 'AbortError') audioError(); });
  }
  async function play(src, title, start = true, onMB = false, retry = false) {
    const ticketed = managed(src);
    if ((ticketed || onMB) && !mbEnabled()) return;
    if (!ticketed && !/^https?:\/\//i.test(src)) return;
    if (!retry && CUR === src) { if (start) toggle(); return; }
    stop();
    if (start) window.MasterAudio?.stop();
    const seq = request, b = bar();
    CUR = src; currentTitle = (title || 'Shiur').replace(/^(?:↺\s*)+/, '').replace(/(?: · resume at [\d:]+)+$/i,'');
    mbOnly = ticketed || onMB;
    A.defaultPlaybackRate = A.playbackRate = speed();
    b.querySelector('.sh3b-rate').textContent = A.defaultPlaybackRate + '×';
    b.hidden = false;
    b.querySelector('.sh3b-ttl').textContent = currentTitle;
    b.querySelector('.sh3b-tog').textContent = '▶';
    b.querySelector('input').value = 0;
    b.querySelector('.sh3b-t').textContent = start ? 'Loading…' : 'Resume at ' + fmt(pos(src));
    if (start) {
      try { localStorage.setItem('sh3last', JSON.stringify({src,title:currentTitle,mbOnly,scope:scopeNow(),at:Date.now()})); } catch {}
    }
    let stream = src;
    if (ticketed) {
      if (!start) return; // Wait for a tap before requesting a fresh ticket.
      try { stream = await mbAudio.stream(src.slice(3)); }
      catch { if (seq === request) audioError(); return; }
      if (seq !== request || !mbEnabled()) return;
      expires = Date.now() + 55 * 60000;
      A.crossOrigin = 'anonymous';
    } else A.removeAttribute('crossorigin');
    A.src = stream; A.playbackRate = A.defaultPlaybackRate;
    if (start) A.play().catch(e => { if (seq === request && e.name !== 'AbortError') audioError(); });
  }
  // a shiur waits in the player only in its own masechta (Gemara page) or its own work (Shulchan Aruch page)
  function scopeNow() { const q = new URLSearchParams(location.search); let m = q.get('m') || ''; if (!m && /daf\.html/.test(location.pathname)) try { m = localStorage.getItem('akiva:daf:m') || ''; } catch (e) {} return location.pathname + '|' + (/daf\.html/.test(location.pathname) ? 'g:' + m : /mb\.html/.test(location.pathname) ? 'h:' + (q.get('w') || 'mb') : ''); }
  if (!inReader()) setTimeout(() => {
    if (inReader() || request || window.MasterAudio?.busy()) return;
    try {
      let L = JSON.parse(localStorage.getItem('sh3last') || 'null');
      if (L && (L.scope ? L.scope !== scopeNow() : /mb\.html$/.test(location.pathname) && !managed(L.src))) L = null;
      const reader = JSON.parse(localStorage.getItem('hl:shiurlast') || 'null');
      if (mbEnabled() && /^#\/read\/oc\/mb\//.test(reader?.page) && reader.at > (L?.at || 0)) L = {...reader, mbOnly:true};
      if (L?.src && Date.now() - L.at < 14 * 864e5 && pos(L.src) > 5) play(L.src,L.title,false,L.mbOnly);
    } catch {}
  },1500);
  /* a video shiur (the supplemental cycle, on YouTube) plays in a window over the page */
  function video(id, title) {
    let v = document.getElementById('sh3v');
    if (!v) { v = document.createElement('div'); v.id = 'sh3v'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
      v.innerHTML = '<div class="sh3v-card"><div class="sh3v-head"><span class="sh3v-ttl"></span><button type="button" class="sh3v-x" aria-label="Close">✕</button></div><div class="sh3v-box"><iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>';
      document.body.appendChild(v);
      const shut = () => { v.hidden = true; v.querySelector('iframe').src = 'about:blank'; };
      v.addEventListener('click', e => { if (e.target === v || e.target.closest('.sh3v-x')) shut(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !v.hidden) shut(); }); }
    if (isPlaying && isPlaying()) { try { stop(); } catch (e) {} }   // one shiur at a time
    v.querySelector('.sh3v-ttl').textContent = title || 'Shiur';
    v.querySelector('iframe').src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1';
    v.hidden = false;
  }
  document.addEventListener('click', e => {
    const y = e.target.closest('.sh3-yt'); if (!y) return;
    e.preventDefault(); e.stopPropagation(); video(y.dataset.yt, y.dataset.ytt);
  }, true);
  document.addEventListener('click', e => {
    if (inReader()) return;
    const l = e.target.closest('.shp-listen'); if (!l?.dataset.src) return;
    e.preventDefault(); e.stopPropagation();
    const own = !!l.closest('.mb-list') || mbEnabled();
    if (l.closest('#sh3m')) l.closest('#sh3m').hidden = true;
    play(l.dataset.src, l.dataset.sht, true, own);
  }, true);

  /* ---------- a daf, on the Gemara Tzuras HaDaf: Tosafos | Gemara | Rashi, as in the reader ---------- */
  const DAF_TOP = ['rosner', 'lebowitz|leibowitz', 'schwartzberg', 'stefansky|stefanski', 'bornstein'];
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
  // The same per-dibbur component plays in the printed daf and in the Reader.
  async function kosman(pk, a) {
    try {
      const [{rows,next}, F] = await Promise.all([MasterAudio.entries(pk, a),
        gz('data/tos/tos-' + pk + '/' + a + '.json.gz').catch(() => null)]);
      const home = (inReader() ? '' : './') + '#/tosafos/tos-' + pk;
      if (!rows.length) return `<p class="sh3-empty">No Master Tosfos recording on this amud.${next ? ' <a class="shs-in" data-shp-done="1" href="' + home + '/' + next + '">Next audio · ' + esc(next) + ' ›</a>' : ''}</p>`;
      const dh = n => {
        const t = document.createElement('textarea');
        t.innerHTML = String(F?.d?.[n-1]?.h || '').replace(/<[^>]+>/g, '');
        t.innerHTML = t.value;
        return t.value.trim().split(/\s+/).slice(0,5).join(' ');
      };
      return '<ul class="sh3-list sh3-ka">' + rows.map(({n,extra}) => {
        const link = `class="shs-in" data-shp-done="1" href="${home}/${a}${n > 0 ? '/' + n : ''}"`;
        return `<li class="sh3-it"><a class="sh3-num shs-in" data-shp-done="1" href="${home}/${a}${n > 0 ? '/' + n : ''}" title="Open this Tosfos">${n > 0 ? n : '+'}</a><div class="sh3-tx"><a ${link}><bdi dir="rtl" lang="he" class="sh3-dh">${esc(extra || dh(n)) || 'Tosfos ' + n}</bdi></a><kid-audio data-book="${pk}" data-k-ref="${a}:${n}"></kid-audio></div></li>`;
      }).join('') + '</ul>';
    } catch { return '<p class="sh3-empty">The Master Tosfos recordings could not be opened right now.</p>'; }
  }
  async function renderDaf(host, pk, book, a) {
    const root = host;
    host = document.createElement('div');
    root.replaceChildren(host);
    const available = window.MasterAudio?.has(pk);
    const ready = available && kosman(pk,a);
    if (available) {
      const pending = '<p class="sh3-empty">Finding shiurim…</p>';
      const localTos = sub('Master Tosfos · Rabbi Kosman','each Tosfos') + '<div class="sh3-kaslot"></div>';
      host.innerHTML = '<div class="sh3 sh3-4">' + col('tos','תוספות','Tosafos',localTos)
        + col('daf','דף יומי','Daf Yomi',pending) + col('amud','עמוד יומי','Amud Yomi · Oraysa',pending)
        + col('rashi','רש״י','Rashi',pending) + '</div>';
      const local = host.querySelector('.sh3-kaslot');
      ready.then(h => { if (local.isConnected) local.innerHTML = h; });
    }
    if (!available) host.innerHTML = '<p class="loading sh3-load">Finding shiurim…</p>';
    let L; try { L = await gatherDaf(pk, book, a); } catch (e) { L = []; }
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
    const ka = window.MasterAudio?.has(pk) ? sub('Master Tosfos · Rabbi Kosman', 'each Tosfos') + '<div class="sh3-kaslot"><p class="sh3-empty">Opening…</p></div>' : '';
    const tos = ka + sub('Rabbi Schwartzberg', side) + list(sb, 'No shiur by Rabbi Schwartzberg on this amud.') + (tO.length ? sub('More on Tosafos') + list(tO) : '');
    host.innerHTML = `<div class="sh3 sh3-4">${col('tos', 'תוספות', 'Tosafos', tos)}${col('daf', 'דף יומי', 'Daf Yomi', dafC)}${col('amud', 'עמוד יומי', 'Amud Yomi · Oraysa', amudC)}${col('rashi', 'רש״י', 'Rashi', rashi)}</div><p class="sh3-foot">▶ plays here and keeps your place · ↗ opens the shiur’s page</p>`;
    if (available) { const s = host.querySelector('.sh3-kaslot'), h = await ready; if (s && s.isConnected) s.innerHTML = h; }
  }
  function openDaf(pk, book, a, label) {
    const m = modal(); m.querySelector('.sh3m-card').scrollTop = 0; m.querySelector('.sh3m-ttl').textContent = 'Shiurim on ' + (label || book + ' ' + a); m.hidden = false;
    renderDaf(m.querySelector('.sh3m-body'), pk, book, a);
  }
  window.Shiurim3 = { video, render, open, gather, openDaf, renderDaf, kosman, play, stop, isPlaying, outer, speed, rates,
    stopMB() { if (mbOnly) stop(); }, position: k => pos(k), audioError };
})();

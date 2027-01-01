/* Shulchan Aruch · Mishnah Berurah — tzuras hadaf, phrase by phrase (mb.html#<siman>:<se'if>), all of Orach Chaim (simanim 1–697, the six volumes).
   Laid out like the printed Mishnah Berurah: the Shulchan Aruch (with the Rema) across the top, the Mishnah Berurah beside the Biur Halachah,
   the Sha'ar HaTziyun across the bottom, the Be'er HaGolah and the sources in the margins.
   Text from the library's own pages (data/pages/mb-oc-<siman>), Be'er HaGolah from data/bh. Every phrase is its own unit. */
(() => {
  let CZ = null;   // double-tap column zoom: { base } while a column is zoomed to the width of the screen
  // a page brought back from the browser's back-forward memory with nothing drawn is drawn again
  addEventListener('pageshow', e => { if (e.persisted && !document.querySelector('#main .vline, #main .mbempty, #main p')) location.reload(); });
  /* which work sits under the Shulchan Aruch: Mishnah Berurah (default), Kaf HaChaim, Aruch HaShulchan, Shulchan Aruch HaRav */
  const WK = { mb: { n: 'Mishnah Berurah', he: 'מִשְׁנָה בְּרוּרָה', unit: 's.k.' }, kh: { n: 'Kaf HaChaim', he: 'כַּף הַחַיִּים', unit: 'os' }, ah: { n: 'Aruch HaShulchan', he: 'עָרוּךְ הַשֻּׁלְחָן', unit: 'se’if' }, harav: { n: 'Shulchan Aruch HaRav', he: 'שֻׁלְחָן עָרוּךְ הָרַב', unit: 'se’if' } };
  const W = WK[new URLSearchParams(location.search).get('w')] ? new URLSearchParams(location.search).get('w') : 'mb';
  // the Aruch HaShulchan has all four sections: ?s=yd|eh|cm opens Yoreh De'ah, Even HaEzer or Choshen Mishpat, the Shulchan Aruch of that section in the middle
  const SEC = W === 'ah' && /^(yd|eh|cm)$/.test(new URLSearchParams(location.search).get('s') || '') ? new URLSearchParams(location.search).get('s') : 'oc';
  const LAST = { oc: 697, yd: 403, eh: 178, cm: 427 }[SEC], OC = SEC === 'oc';
  const SECN = { oc: 'Orach Chayim', yd: "Yoreh De(?:'|&#x27;)ah", eh: 'Even HaEzer', cm: 'Choshen Mishpat' }[SEC], SECHE = { oc: 'אוֹרַח חַיִּים', yd: 'יוֹרֶה דֵּעָה', eh: 'אֶבֶן הָעֵזֶר', cm: 'חֹשֶׁן מִשְׁפָּט' }[SEC];
  const COLS = W === 'mb' ? ['s', 'b', 't', 'm', 'h', 'z'] : ['s', 'c'];
  const NAME = { s: 'Shulchan Aruch', m: 'Mishnah Berurah', h: 'Biur Halachah', z: "Sha'ar HaTziyun", c: WK[W].n, b: "Ba'er Heitev", t: "Sha'arei Teshuvah" };
  const HE = { s: 'שֻׁלְחָן עָרוּךְ', m: 'מִשְׁנָה בְּרוּרָה', h: 'בֵּאוּר הֲלָכָה', z: 'שַׁעַר הַצִּיּוּן', c: WK[W].he, b: 'בְּאֵר הֵיטֵב', t: 'שַׁעֲרֵי תְשׁוּבָה' };
  const KP = 'akiva:mb:' + (W === 'mb' ? '' : W + ':') + (OC ? '' : SEC + ':');
  /* the running heading of the printed page: which hilchos each siman belongs to */
  const HIL = [[1, "הִלְכוֹת הַנְהָגַת אָדָם בַּבֹּקֶר"], [8, "הִלְכוֹת צִיצִית"], [25, "הִלְכוֹת תְּפִלִּין"], [46, "הִלְכוֹת בִּרְכוֹת הַשַּׁחַר וּשְׁאָר בְּרָכוֹת"], [58, "הִלְכוֹת קְרִיאַת שְׁמַע"], [89, "הִלְכוֹת תְּפִלָּה"], [128, "הִלְכוֹת נְשִׂיאַת כַּפַּיִם"], [131, "הִלְכוֹת נְפִילַת אַפַּיִם"], [132, "הִלְכוֹת תְּפִלָּה"], [135, "הִלְכוֹת קְרִיאַת סֵפֶר תּוֹרָה"], [150, "הִלְכוֹת בֵּית הַכְּנֶסֶת"], [157, "הִלְכוֹת נְטִילַת יָדַיִם"], [166, "הִלְכוֹת בְּצִיעַת הַפַּת"], [169, "הִלְכוֹת דְּבָרִים הַנּוֹהֲגִים בַּסְּעוּדָה"], [181, "הִלְכוֹת מַיִם אַחֲרוֹנִים"], [182, "הִלְכוֹת בִּרְכַּת הַמָּזוֹן"], [202, "הִלְכוֹת בִּרְכַּת הַפֵּרוֹת"], [216, "הִלְכוֹת בִּרְכַּת הָרֵיחַ"], [217, "הִלְכוֹת בִּרְכַּת הַבְּשָׂמִים"], [218, "הִלְכוֹת בִּרְכַּת הַנִּסִּים"], [219, "הִלְכוֹת בִּרְכוֹת הוֹדָאוֹת"], [232, "הִלְכוֹת תְּפִלַּת הַמִּנְחָה"], [235, "הִלְכוֹת קְרִיאַת שְׁמַע וּתְפִלַּת עַרְבִית"], [240, "הִלְכוֹת צְנִיעוּת"], [242, "הִלְכוֹת שַׁבָּת"], [396, "הִלְכוֹת תְּחוּמִין"], [408, "הִלְכוֹת עֵרוּבֵי תְחוּמִין"], [417, "הִלְכוֹת רֹאשׁ חֹדֶשׁ"], [429, "הִלְכוֹת פֶּסַח"], [495, "הִלְכוֹת יוֹם טוֹב"], [530, "הִלְכוֹת חֹל הַמּוֹעֵד"], [549, "הִלְכוֹת תִּשְׁעָה בְּאָב וּשְׁאָר תַּעֲנִיּוֹת"], [551, "הִלְכוֹת תִּשְׁעָה בְּאָב"], [554, "הִלְכוֹת תִּשְׁעָה בְּאָב וּשְׁאָר תַּעֲנִיּוֹת"], [555, "הִלְכוֹת תִּשְׁעָה בְּאָב"], [562, "הִלְכוֹת תַּעֲנִית"], [581, "הִלְכוֹת רֹאשׁ הַשָּׁנָה"], [604, "הִלְכוֹת יוֹם הַכִּפּוּרִים"], [625, "הִלְכוֹת סֻכָּה"], [645, "הִלְכוֹת לוּלָב"], [670, "הִלְכוֹת חֲנֻכָּה"], [685, "הִלְכוֹת מְגִלָּה"], [689, "הִלְכוֹת מְגִלָּה וּפוּרִים"], [692, "הִלְכוֹת מְגִלָּה"], [694, "הִלְכוֹת מְגִלָּה וּפוּרִים"]];
  const hilOf = n => { if (!OC) return SECHE; let h = HIL[0][1]; for (const [a, t] of HIL) if (n >= a) h = t; return h; };
  const $ = id => document.getElementById(id);
  const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let siman = 0, seif = 0, PG = null, SEIFS = [], U = { s: [], m: [], h: [], z: [], c: [], b: [], t: [] }, cur = { col: 's', i: 0 }, last = { s: 0, m: 0, h: 0, z: 0, c: 0, b: 0, t: 0 }, NOTES = {};

  async function gz(url, tries = 3) {
    try {
      let r;   // a dropped connection or a busy server is tried again, so a page never stays empty
      for (let k = 0; ; k++) { try { r = await fetch(url); if (r.ok || r.status === 404 || k >= tries - 1) break; } catch (e) { if (k >= tries - 1) throw e; } await new Promise(z => setTimeout(z, 400 * (k + 1))); }
      if (!r.ok) return null;
      const buf = await r.arrayBuffer(), b = new Uint8Array(buf);
      if (b[0] === 0x1f && b[1] === 0x8b) return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      return JSON.parse(new TextDecoder().decode(buf));
    } catch { return null; }
  }
  const noNik = t => (t || '').replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');
  const GEMT = n => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], h = ['', 'ק', 'ר', 'ש', 'ת'];
    let s = ''; while (n >= 400) { s += 'ת'; n -= 400; } if (n >= 100) { s += h[Math.floor(n / 100)]; n %= 100; }
    if (n === 15) return s + 'טו'; if (n === 16) return s + 'טז'; return s + t[Math.floor(n / 10)] + o[n % 10]; };
  const GV = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  const gval = t => [...noNik(t)].reduce((n, c) => n + (GV[c] || 0), 0);
  const lett = n => { const s = GEMT(n); return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; };
  function mk(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const strip = h => (h || '').replace(/<[^>]+>/g, '').trim();

  /* ---------- reading one block of the library page into phrases ---------- */
  function spans(html) {
    const d = document.createElement('div'); d.innerHTML = html; const p = d.firstElementChild; if (!p) return [];
    const kids = [...p.children].filter(e => e.tagName === 'SPAN' && /\b(he|en)\b/.test(e.className));
    const out = []; let hk = -1;
    for (let k = 0; k < kids.length; k++) {
      const e = kids[k];
      if (e.classList.contains('he')) {
        hk++; const nx = kids[k + 1];
        const prev = out[out.length - 1], n2 = kids[k + 2], n3 = kids[k + 3];
        if (nx && nx.classList.contains('he') && n2 && n2.classList.contains('en') && n3 && n3.classList.contains('en') && !/^[\s()\[\].,:;׃]*$/.test(nx.textContent)) { out.push({ he: e.innerHTML, en: n2.innerHTML, hk }); out.push({ he: nx.innerHTML, en: n3.innerHTML, hk: ++hk }); k += 3; continue; }   // he, he, en, en (the Kaf HaChaim's os headings)
        if (nx && nx.classList.contains('en') && /^[\s()\[\].,:;׃]*$/.test(e.textContent) && prev && prev.he != null && prev.en == null && prev.hk > 0) { prev.en = nx.innerHTML; k++; continue; }   // a stray "(" carrying the English of the citation before it
        if (nx && nx.classList.contains('en')) { out.push({ he: e.innerHTML, en: nx.innerHTML, hk }); k++; }
        else out.push({ he: e.innerHTML, en: null, hk });
      } else out.push({ he: null, en: e.innerHTML, hk: -1 });
    }
    return out;
  }
  const isLabel = p => p.he != null && (p.en == null ? strip(p.he).length <= 8 : /^סעיף( קטן)? [א-ת"׳״']+$/.test(noNik(strip(p.he)).trim()));
  const nlab = k => String(k).split(':').pop();
  const enOf = (h, src) => { const ns = [...(h || '').matchAll(/data-n="(\d+)"/g)].map(m => (src || 'mb') + ':' + m[1]); return { en: (h || '').replace(/<sup class="n"[^>]*>.*?<\/sup>/g, '').replace(/<a [^>]*>(.*?)<\/a>/g, '$1').replace(/<\/?b>/g, ''), ns }; };

  /* the whole siman → se'ifim, each with its Shulchan Aruch text, Mishnah Berurah se'ifim katanim (each with its Sha'ar HaTziyun), Biur Halachah items */
  function parse(pg) {
    const B = pg.blocks, S = []; let cur = null, sk = null, inBH = false, bh = null;
    B.forEach((b, bi) => {
      const a = (b.match(/data-a="([a-z])(\d+)"/) || []);
      if (/^<p class="h1"/.test(b)) { inBH = /בֵּאוּר הֲלָכָה|באור הלכה|ביאור הלכה/.test(b); return; }
      if (inBH) {
        if (/^<p class="h2"/.test(b)) { const t = noNik(strip(b)), m = t.match(/על סעיף ([א-ת"׳״']+)/), e = t.match(/Se.if [^(]*\((\d+)\)/); const n = m ? gval(m[1].replace(/["׳״']/g, '')) : e ? +e[1] : 0; bh = S.find(x => x.n === n) || null; return; }
        if (bh) bh.bh.push({ bi, html: b, star: /^<p><span class="en"><b>\*<\/b>/.test(b) });
        return;
      }
      if (a[1] === 's') { cur = { n: +a[2], bi, sa: null, em: [], mb: [], bh: [] }; S.push(cur); sk = null; return; }
      if (!cur) return;
      if (/^<p class="em"/.test(b)) { cur.em.push(b); return; }
      if (a[1] === 'k') { sk = { n: +a[2], bi, html: b, z: [] }; cur.mb.push(sk); return; }
      if (/שַׁעַר הַצִּיּוּן/.test(b.slice(0, 160))) { if (sk) sk.z.push({ bi, html: b }); return; }
      if (/^<p><span class="en"><b>\*\s*<\/b>/.test(b)) { cur.bh.push({ bi, html: b, star: true }); return; }
      if (/^<p class="h2"/.test(b)) return;   // "Mishnah Berurah on Se'if N"
      if (!cur.sa && /^<p>/.test(b)) cur.sa = { bi, html: b };
    });
    return S;
  }

  function parseSA(pg) {   // the Shulchan Aruch's own page: "Se'if N", its Ein Mishpat, a heading, then the text phrase by phrase
    const S = []; let cur = null;
    (pg ? pg.blocks : []).forEach((b, bi) => {
      const a = b.match(/data-a="s(\d+)"/);
      if (/^<p class="h1"/.test(b)) return;
      if (a && /^<p class="h2"/.test(b)) { cur = { n: +a[1], bi, sa: null, em: [], mb: [], bh: [] }; S.push(cur); return; }
      if (!cur) return;
      if (/^<p class="em"/.test(b)) { cur.em.push(b); return; }
      if (!cur.sa && /^<p>/.test(b) && b.includes('<span class="he">') && !/^<p><span class="en"><b>[IVX]+\./.test(b)) cur.sa = { bi, html: b };
    });
    return S;
  }
  /* markers inside the text: (א) Mishnah Berurah in the Shulchan Aruch, * Biur Halachah, (א) Sha'ar HaTziyun in the Mishnah Berurah */
  function markSA(he, mbL, st) {
    he = he.replace(/\(([א-ת]{1,3})\)/g, (all, l) => mbL[l] ? '<span class="mkr m" data-k="' + mbL[l] + '">(' + l + ')</span>' : all);
    return he.replace(/\*/g, () => '<span class="mkr h" data-k="' + (st.n++) + '">*</span>');
  }
  const markMB = (he, zL) => he.replace(/\(([א-ת]{1,3})\)/g, (all, l) => zL[l] ? '<span class="mkr z" data-k="' + l + '">(' + l + ')</span>' : all);


  /* find the Shulchan Aruch phrase a commentary's opening words quote */
  const qnorm = w => w[0] + w.slice(1).replace(/[וי]/g, '');
  const qwords = t => noNik(strip(t)).replace(/^\s*\(?[א-ת]{1,3}\)\s*/, '').replace(/^\s*אות [^:]{1,8}:\s*/, '').replace(/^\s*(סעיף [^\s:,.]{1,8}|שם)(\s*בהג[^\s,.:]*)?\s*[,.:]?\s*/, '').replace(/[^\u05D0-\u05EA ]/g, ' ').split(/\s+/).filter(w => w && !/^(וכולי|וכוליה|וכו|וגו|כו|בהגהה|בהגה)$/.test(w)).map(qnorm);
  function saFind(he) {
    const flat = []; U.s.forEach((u, i) => qwords(u.he).forEach(w => flat.push([w, i])));
    const q0 = qwords(he); if (!q0.length) return null;
    for (const L of [3, 2]) { const q = q0.slice(0, L); if (q.length < Math.min(L, q0.length)) continue; for (let k = 0; k < flat.length; k++) if (q.every((w, j) => flat[k + j] && flat[k + j][0] === w)) return flat[k][1]; }
    return null;
  }
  const addMk = (i, cls, n, txt, dc, word) => {   // the marker goes right before the word it refers to, as in the print (else at the start of the phrase)
    const m = mk('span', 'mkr ' + cls, txt); m.dataset.k = n; if (dc) m.dataset.c = dc; const h = U.s[i].el.firstChild;
    if (word) { const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let t;
      while ((t = tw.nextNode())) { if (t.parentElement.closest('.mkr')) continue; const re = /[\u05D0-\u05EA\u0591-\u05C7"׳״']+/g; let mm;
        while ((mm = re.exec(t.nodeValue))) { const w = noNik(mm[0]).replace(/[^\u05D0-\u05EA]/g, ''); if (w && qnorm(w) === word) { const after = t.splitText(mm.index); after.parentNode.insertBefore(m, after); after.parentNode.insertBefore(document.createTextNode(' '), after); return; } } } }
    h.insertBefore(m, h.firstChild); h.insertBefore(document.createTextNode(' '), m.nextSibling); };

  const cnik = () => document.body.classList.contains('cnik'), snik = () => !document.body.classList.contains('nonik');
  function phrase(col, host, u) {
    const e = mk('span', 'ph' + (u.dh ? ' dh' : '') + (u.rema ? ' rema' : ''));
    const raw = u.mh || u.he, shown = col === 's' ? (snik() ? raw : noNik(raw)) : cites(cnik() ? raw : noNik(raw));
    e.appendChild(mk('span', 'h', shown)); e.firstChild.dataset.v = raw;
    e.appendChild(mk('span', 'gloss', u.en || ''));
    u.el = e; u.col = col; u.i = U[col].length; e.dataset.c = col; e.dataset.i = u.i;
    U[col].push(u); host.appendChild(e); host.appendChild(document.createTextNode(' '));
  }

  // When the Biur Halachah runs longer than the Mishnah Berurah beside it, its remainder continues across the full width
  // under the Mishnah Berurah (as a single commentary fills the page in the print) instead of leaving the space under the Mishnah Berurah empty.
  /* two commentaries side by side as in the print: the shorter keeps its column, the longer runs beside it and then continues across the full width */
  function pairFlow(Rt, Lt) {
    if (!Rt || !Lt) return; const w = Rt.parentElement;
    [Rt, Lt].forEach(e => { e.classList.remove('flR', 'flL', 'flow'); e.style.minHeight = ''; });
    w.classList.remove('paired');
    if (document.body.classList.contains('reflow')) return;
    const ER = !Rt.querySelector('.ph'), EL = !Lt.querySelector('.ph');
    if (ER && EL) return;
    w.classList.add('paired');   // measure both at half width
    const hR = Rt.offsetHeight, hL = Lt.offsetHeight; w.classList.remove('paired');
    const short = hR <= hL ? Rt : Lt, long = short === Rt ? Lt : Rt;
    short.classList.add(short === Rt ? 'flR' : 'flL'); long.classList.add('flow');
    if (w.firstElementChild !== short) w.insertBefore(short, w.firstElementChild);
  }
  function balance() {
    const b = document.querySelector('.btw'); if (b) pairFlow(b.querySelector('.btc.b'), b.querySelector('.btc.t'));
    const w = document.querySelector('.mbw'); if (w) pairFlow(w.querySelector('.mbc'), w.querySelector('.bhc'));
  }
  function build(S) {
    const main = $('main'); main.innerHTML = ''; U = { s: [], m: [], h: [], z: [], c: [], b: [], t: [] };
    const mbL = {}; S.mb.forEach(k => { mbL[GEMT(k.n)] = k.n; });
    const zL = {}; S.mb.forEach(k => k.z.forEach(z => spans(z.html).forEach(p => { const m = p.he && p.he.match(/^<b>\(([א-ת]{1,3})\)\s*<\/b>/); if (m) zL[m[1]] = 1; })));
    // Shulchan Aruch
    const sat = mk('div', 'sat'); sat.dataset.c = 's'; sat.tabIndex = 0; main.appendChild(sat);
    if (S.sa) {
      let rema = false; const st = { n: 0 };
      for (const p of spans(S.sa.html)) {
        if (p.he == null) continue;
        if (!sat.querySelector('.ph') && isLabel(p)) { sat.appendChild(mk('span', 'seifl', GEMT(S.n))); sat.appendChild(document.createTextNode(' ')); continue; }
        if (p.en == null) p.en = '';
        if (/^הגה/.test(noNik(strip(p.he)))) rema = true;
        const { en, ns } = enOf(p.en);
        const mh = markSA(p.he, mbL, st), mbs = [...mh.matchAll(/class="mkr m" data-k="(\d+)"/g)].map(m => +m[1]), bhs = [...mh.matchAll(/class="mkr h" data-k="(\d+)"/g)].map(m => +m[1]);
        phrase('s', sat, { first: !sat.querySelector('.ph') || (rema && !sat.querySelector('.ph.rema, [data-rema]') && !sat.__rm && (sat.__rm = 1)), he: p.he, mh, en, ns, bi: S.sa.bi, hk: p.hk, blk: 0, rema, mbs, bhs, ctx: (rema ? 'Rema' : 'Shulchan Aruch') + ' · se’if ' + S.n });
      }
    } else sat.appendChild(mk('div', 'mbempty', 'No Shulchan Aruch text for this se’if.'));
    main.appendChild(mk('div', 'btw'));
    // Mishnah Berurah beside the Biur Halachah
    const w = mk('div', 'mbw'); main.appendChild(w);
    const bhc = mk('div', 'bhc cm'); bhc.dataset.c = 'h'; bhc.tabIndex = 0; w.appendChild(bhc);
    if (S.bh.length) bhc.appendChild(mk('div', 'colh', HE.h));
    let sn = 0;
    S.bh.forEach((it, k) => {
      const box = mk('div', 'bhi'); bhc.appendChild(box); if (it.star) box.appendChild(mk('span', 'star', '*'));
      const star = it.star ? sn++ : null;
      const lab = spans(it.html).find(x => x.he != null && x.en == null); if (lab && !it.star) box.appendChild(mk('b', 'bhlab', strip(lab.he) + ' '));
      let first = true;
      for (const p of spans(it.html)) { if (p.he == null || p.en == null) continue; const { en, ns } = enOf(p.en);
        phrase('h', box, { he: p.he, en, ns, bi: it.bi, hk: p.hk, blk: k, star, dh: first && it.star, first, ctx: 'Biur Halachah · ד״ה ' + noNik(strip(spans(it.html).find(x => x.he && x.en) ? spans(it.html).find(x => x.he && x.en).he : '')) }); first = false; }
    });
    const mbc = mk('div', 'mbc cm'); mbc.dataset.c = 'm'; mbc.tabIndex = 0; w.appendChild(mbc);
    if (S.mb.length) mbc.appendChild(mk('div', 'colh', HE.m)); else mbc.appendChild(mk('div', 'mbempty', 'No Mishnah Berurah on this se’if.'));
    const zEnt = [];
    S.mb.forEach(k => {
      const box = mk('span', 'sk'); mbc.appendChild(box); mbc.appendChild(document.createTextNode(' '));
      let first = true, dib = '';
      for (const p of spans(k.html)) {
        if (p.he == null) continue;
        if (first && isLabel(p)) { const s = mk('span', 'skn', '(' + GEMT(k.n) + ')'); s.dataset.sk = k.n; box.appendChild(s); box.appendChild(document.createTextNode(' ')); continue; }
        if (p.en == null) p.en = '';
        const { en, ns } = enOf(p.en); if (first) dib = noNik(strip(p.he));
        const mh = markMB(p.he, zL), zs = [...mh.matchAll(/class="mkr z" data-k="([^"]+)"/g)].map(m => m[1]);
        phrase('m', box, { he: p.he, mh, en, ns, bi: k.bi, hk: p.hk, blk: k.n, dh: first, first, zs, ctx: 'Mishnah Berurah · s.k. ' + k.n + (dib ? ' · ד״ה ' + dib : '') }); first = false;
      }
      k.z.forEach(z => zEnt.push(Object.assign({ sk: k.n }, z)));
    });
    // Sha'ar HaTziyun
    const zt = mk('div', 'zt cm'); zt.dataset.c = 'z'; zt.tabIndex = 0;
    if (zEnt.length) { main.appendChild(zt); zt.appendChild(mk('div', 'colh', HE.z)); }
    zEnt.forEach(z => { let L = null;
      for (const p of spans(z.html)) { if (p.he == null || p.en == null || /שַׁעַר הַצִּיּוּן/.test(p.he)) continue;
        const m = p.he.match(/^<b>\(([א-ת]{1,3})\)\s*<\/b>/); if (m) L = m[1];
        const { en, ns } = enOf(p.en);
        phrase('z', zt, { he: m ? p.he.replace(m[0], '<span class="zl">(' + m[1] + ')</span> ') : p.he, en, ns, bi: z.bi, hk: p.hk, blk: L, sk: z.sk, first: !!m, ctx: "Sha'ar HaTziyun (" + (L || '') + ')' }); }
    });
    // simanim whose Shulchan Aruch text carries no markers: place each se'if katan (and Biur Halachah) by the words it quotes
    let pI = null;
    S.mb.forEach(k => { if (U.s.some(u => u.mbs.includes(k.n))) return; const d = U.m.find(u => u.blk === k.n && u.dh); if (!d) return;
      let i = saFind(d.he); if (i == null && /^\s*שם(?=[\s,.:]|$)/.test(noNik(strip(d.he)))) i = pI; if (i == null) return; pI = i; U.s[i].mbs.push(k.n); addMk(i, 'm', k.n, '(' + GEMT(k.n) + ')'); });
    if (!U.s.some(u => u.bhs.length)) { let st = 0; const used = new Set(U.h.filter(u => u.star != null).map(u => u.star));
      [...new Set(U.h.filter(u => u.star != null).map(u => u.star))].forEach(b => { const d = U.h.find(u => u.star === b && u.dh); if (!d) return; const i = saFind(d.he); if (i == null) return; U.s[i].bhs.push(b); addMk(i, 'h', b, '*'); }); }
    // footnote marks at the end of each unit that has notes are shown in the pop-up and the notes pane
  }



  /* Ba'er Heitev and Sha'arei Teshuvah (Sefaria; Hebrew only), between the Shulchan Aruch and the Mishnah Berurah as in the print */
  function hePhrases(he) {
    const out = []; const m = he.match(/^\s*<b>(.*?)<\/b>\s*/);
    if (m) { out.push({ he: '<b>' + m[1].trim() + '</b>', dh: true }); he = he.slice(m[0].length); }
    const parts = he.replace(/<(?!\/?b>)[^>]+>/g, ' ').split(/(?<=[.:,;])\s+/);
    for (const p of parts) { const w = p.trim().split(/\s+/).filter(Boolean); for (let k = 0; k < w.length; k += 7) { const c = w.slice(k, w.length - k <= 9 ? w.length : k + 7); out.push({ he: c.join(' ') }); if (w.length - k <= 9) break; } }
    return out;
  }
  function buildBT(S, X) {
    const wrap = $('main').querySelector('.btw'); if (!wrap) return;
    wrap.innerHTML = ''; if (!X) return;
    const flat = []; U.s.forEach((u, i) => qwords(u.he).forEach(w => flat.push([w, i])));
    const placeIn = it => { const x = it.x.map(qnorm), p = it.p.map(qnorm);
      let best = null; for (let k = 0; k < flat.length; k++) { if (!x.length || flat[k][0] !== x[0]) continue; let sc = 1; if (x[1] && flat[k + 1] && flat[k + 1][0] === x[1]) sc++; if (p.length && flat[k - 1] && flat[k - 1][0] === p[p.length - 1]) sc += 2; if (!best || sc > best[0]) best = [sc, flat[k][1]]; }
      return best ? best[1] : (p.length ? (() => { for (let k = flat.length - 1; k >= 0; k--) if (flat[k][0] === p[p.length - 1]) return flat[k][1]; return null; })() : null); };
    for (const key of ['b', 't']) {
      const items = (X[key] || []).filter(it => it.s === S.n);
      const col = mk('div', 'btc cm ' + key); col.dataset.c = key; col.tabIndex = 0; wrap.appendChild(col);
      col.appendChild(mk('div', 'colh', HE[key]));
      if (!items.length) { col.appendChild(mk('div', 'mbempty', '—')); continue; }
      items.forEach(it => {
        const box = mk('span', 'bti'); col.appendChild(box); col.appendChild(document.createTextNode(' '));
        const L = key === 'b' ? '(' + GEMT(it.n) + ')' : '[' + GEMT(it.n) + ']';
        const lab = mk('span', 'skn', L); lab.dataset.bt = key; lab.dataset.n = it.n; box.appendChild(lab); box.appendChild(document.createTextNode(' '));
        const i = placeIn(it);
        hePhrases(it.he).forEach((p, k) => phrase(key, box, { he: p.he, en: k === 0 && it.en ? strip(it.en) : '', ns: [], src: 'mbx', blk: it.n, dh: !!p.dh, first: k === 0, sa: i, ctx: NAME[key] + ' · ' + L + (it.how === 'words' ? ' · placed by the words it quotes' : it.how === 'follows' ? ' · placed after the note before it' : '') }));
        if (i != null) { U.s[i][key === 'b' ? 'bts' : 'sts'] = (U.s[i][key === 'b' ? 'bts' : 'sts'] || []).concat(it.n); addMk(i, key === 'b' ? 'bt' : 'st', it.n, L, key, it.x.length ? qnorm(it.x[0]) : null); }
      });
    }
    wrap.appendChild(mk('div', 'btsrc', "Ba'er Heitev (Torat Emet) and Sha'arei Teshuvah (Maginei Eretz, Lemberg 1893) from Sefaria · Hebrew only for now"));
  }

  /* ---------- Kaf HaChaim, Aruch HaShulchan, Shulchan Aruch HaRav under the Shulchan Aruch ---------- */
  const corrOf = (b, si) => [...b.matchAll(new RegExp(SECN + ' (\\d+):(\\d+)', 'g'))].filter(m => +m[1] === si).map(m => +m[2]);
  const KH_SPELLED = { 'אלף': 1, 'בית': 2, 'גימל': 3, 'דלת': 4, 'הא': 5, 'וו': 6, 'זין': 7, 'חית': 8, 'טית': 9, 'יוד': 10, 'כף': 20, 'למד': 30, 'מם': 40, 'נון': 50, 'סמך': 60, 'עין': 70, 'פא': 80, 'צדי': 90, 'קוף': 100 };
  function khOsNum(b, prev) {
    const st = noNik(strip(b.slice(0, 220))).trim();
    const m = st.match(/^(?:אות\s+)?\(?([א-ת]{1,3})[׳״"']?\)?(?=[\s:.,(]|$)/);
    if (m) { const tok = m[1]; if (KH_SPELLED[tok]) return KH_SPELLED[tok]; const v = gval(tok); if (v >= 1 && v <= 400) return v; }
    return prev + 1;
  }
  function isKhMeta(b) {
    const st = noNik(strip(b.slice(0, 200))).trim();
    if (!st) return true;
    if (/כף החיים/.test(st.slice(0, 80))) return true;
    if (/^סימן [א-ת"׳״']+.*(חלק|סעיף)/.test(st)) return true;
    if (/^(Kaf HaChaim|Shulchan Aruch|Volume |Siman \d+)/.test(st)) return true;
    return false;
  }
  function parseKH(pg) {   // the Kaf HaChaim page holds the Shulchan Aruch se'if and then its osios (including un-anchored <p> osios)
    const S = []; let cur = null, inKH = false, lastOs = 0;
    pg.blocks.forEach((b, bi) => {
      const a = b.match(/data-a="([a-z])(\d+)"/) || [];
      if (/^<p class="h1"/.test(b)) return;
      if (a[1] === 's') { cur = { n: +a[2], bi, sa: null, em: [], items: [] }; S.push(cur); inKH = false; return; }
      if (!cur) return;
      if (/^<p class="em"/.test(b)) { cur.em.push(b); return; }
      if (a[1] === 'o') { lastOs = +a[2]; cur.items.push({ n: lastOs, bi, html: b, src: W }); inKH = true; return; }
      if (/^<p>/.test(b)) {
        if (/כַּף הַחַיִּים/.test(b.slice(0, 140)) || /כף החיים/.test(noNik(b.slice(0, 140)))) { inKH = true; return; }
        if (!cur.sa && !inKH) { cur.sa = { bi, html: b, src: W }; return; }
        if (!isKhMeta(b) && b.includes('<span class="he">')) { lastOs = khOsNum(b, lastOs); cur.items.push({ n: lastOs, bi, html: b, src: W }); }
      }
    });
    return S;
  }
  function parseOwn(pg, mbS, si) {   // Aruch HaShulchan / Shulchan Aruch HaRav: their own se'ifim, each "Corresponds to" Shulchan Aruch se'ifim
    const items = []; let it = null;
    pg.blocks.forEach((b, bi) => {
      const a = b.match(/data-a="s(\d+)"/);
      if (/^<p class="h1"/.test(b) || /^<p class="em"/.test(b)) return;
      if (/^<p class="corr"/.test(b)) { if (it) it.corr.push(...corrOf(b, si)); return; }
      if (W === 'ah' && a) { it = { n: +a[1], bi, html: b, src: W, corr: [] }; items.push(it); return; }
      if (W === 'harav') { if (a && /^<p class="h2"/.test(b)) { it = { n: +a[1], bi: null, html: '', src: W, corr: [] }; items.push(it); return; } if (it && !it.html && /^<p>/.test(b)) { it.bi = bi; it.html = b; } }
    });
    const S = mbS.map(x => ({ n: x.n, bi: x.bi, sa: x.sa && Object.assign({ src: 'mb' }, x.sa), em: x.em, items: [] }));
    let prev = S[0];
    for (const x of items.filter(x => x.html)) {
      const hit = S.filter(y => x.corr.includes(y.n));
      if (hit.length) { hit.forEach(y => y.items.push(x)); prev = hit[0]; } else if (prev) prev.items.push(x);
    }
    return S;
  }
  function buildC(S) {
    const main = $('main'); main.innerHTML = ''; U = { s: [], m: [], h: [], z: [], c: [], b: [], t: [] };
    const sat = mk('div', 'sat'); sat.dataset.c = 's'; sat.tabIndex = 0; main.appendChild(sat);
    if (S.sa) {
      let rema = false;
      for (const p of spans(S.sa.html)) {
        if (p.he == null) continue;
        if (!sat.querySelector('.ph') && isLabel(p)) { sat.appendChild(mk('span', 'seifl', GEMT(S.n))); sat.appendChild(document.createTextNode(' ')); continue; }
        if (p.en == null) p.en = '';
        if (/^הגה/.test(noNik(strip(p.he)))) rema = true;
        const { en, ns } = enOf(p.en, S.sa.src);
        const mh = S.sa.src === 'mb' ? p.he.replace(/\s?\([א-ת]{1,3}\)(?=\s|$|[,.:;])/g, '').replace(/\s?\*/g, '') : p.he;   // the Mishnah Berurah's own markers do not belong on this page
        phrase('s', sat, { first: !sat.querySelector('.ph') || (rema && !sat.querySelector('.ph.rema, [data-rema]') && !sat.__rm && (sat.__rm = 1)), he: p.he, mh, en, ns, bi: S.sa.bi, hk: p.hk, src: S.sa.src, blk: 0, rema, mbs: [], bhs: [], cs: [], ctx: (rema ? 'Rema' : 'Shulchan Aruch') + ' · se’if ' + S.n });
      }
    } else sat.appendChild(mk('div', 'mbempty', 'No Shulchan Aruch text for this se’if.'));
    const cm = mk('div', 'cm cmc'); cm.dataset.c = 'c'; cm.tabIndex = 0; main.appendChild(cm);
    cm.appendChild(mk('div', 'colh', HE.c));
    if (!S.items.length) cm.appendChild(mk('div', 'mbempty', 'No ' + WK[W].n + ' on this se’if.'));
    S.items.forEach((it, k) => {
      const box = mk('div', 'ci'); cm.appendChild(box);
      if (W === 'ah' && window.AhVid) AhVid.into(box, SEC, siman, it.n);   // ▶ where a video shiur of Rabbi Bechhofer begins
      box.appendChild(mk('span', 'skn', W === 'kh' ? 'אוֹת ' + lett(it.n) : lett(it.n))); box.appendChild(document.createTextNode(' '));
      let first = true, dib = '';
      for (const p of spans(it.html)) {
        if (p.he == null) continue;
        if (W === 'kh' && first && /^אות /.test(noNik(strip(p.he)))) continue;   // "אות א׳: סעיף א׳" heading
        if (p.en == null) { if (first && strip(p.he).length <= 8) continue; p.en = ''; }
        const { en, ns } = enOf(p.en, it.src); if (first) dib = noNik(strip(p.he));
        phrase('c', box, { he: p.he, en, ns, bi: it.bi, hk: p.hk, src: it.src, blk: it.n, dh: W === 'kh' && first, first, corr: it.corr || [S.n], ctx: WK[W].n + ' · ' + WK[W].unit + ' ' + it.n + (W === 'kh' && dib ? ' · ד״ה ' + dib : '') });
        first = false;
      }
    });
    // the Kaf HaChaim's os quotes the words of the Shulchan Aruch it explains: link it to that phrase
    if (W === 'kh') {
      const words = qwords;
      const sw = U.s.map(u => words(u.he));
      const flat = []; sw.forEach((ws, i) => ws.forEach(w => flat.push([w, i])));
      let prevI = null;
      const put = (n, i) => { U.c.filter(u => u.blk === n).forEach(u => u.sa = i); U.s[i].cs.push(n); const m = mk('span', 'mkr m', '(' + GEMT(n) + ')'); m.dataset.c = 'c'; m.dataset.k = n; const h = U.s[i].el.firstChild; h.insertBefore(m, h.firstChild); h.insertBefore(document.createTextNode(' '), m.nextSibling); prevI = i; };
      [...new Set(U.c.map(u => u.blk))].forEach(n => {
        const d = U.c.find(u => u.blk === n && u.dh); if (!d) return;
        const same = /^\s*(\(?[א-ת]{1,3}\)\s*)?שם(?=[\s,.:]|$)/.test(noNik(strip(d.he)));
        const q0 = words(d.he); if (!q0.length) { if (same && prevI != null) put(n, prevI); return; }
        const hit = [3, 2].map(L => q0.slice(0, L)).map(q => { for (let k = 0; k < flat.length; k++) if (q.length && q.every((w, j) => flat[k + j] && flat[k + j][0] === w)) return k; return -1; }).find(k => k >= 0);
        if (hit != null) put(n, flat[hit][1]); else if (same && prevI != null) put(n, prevI);
      });
    }
  }

  /* ---------- margins: Be'er HaGolah and the sources of the se'if ---------- */
  function margins(S, BH) {
    // the Be'er HaGolah stands in a narrow column beside the Shulchan Aruch only; the edition's sources and the se'if list go at the foot of the page
    $('mgR').innerHTML = ''; $('mgL').innerHTML = '';
    const sat = $('main').querySelector('.sat'); if (!sat) return;
    const top = mk('div', 'satop'); sat.parentNode.insertBefore(top, sat);
    const bg = BH ? (BH.notes || []).filter(x => x.seif === S.n) : [];
    const g = mk('aside', 'bhgc', bg.map(x => '<span class="e bg"><b class="m">' + GEMT(x.n) + '</b> ' + x.he + (x.links && x.links.length ? ' ' + x.links.map(r => '<a href="' + sUrl(r) + '" data-ref="' + r.replace(/"/g, '&quot;') + '" title="' + r + '">↗</a>').join('') : '') + '</span>').join(' '));
    top.appendChild(g); top.appendChild(sat);
    const em = S.em.map(b => { const d = document.createElement('div'); d.innerHTML = b; d.querySelectorAll('a').forEach(a => { if (a.dataset.r) { a.dataset.ref = a.dataset.r; a.target = '_blank'; } }); return '<span class="e">' + d.firstElementChild.innerHTML.replace(/<span class="sep"> — <\/span>/g, ' ') + '</span>'; });
    const sib = SEIFS.map(x => '<a href="#' + siman + ':' + x + '" class="' + (x === seif ? 'on' : '') + '">' + GEMT(x) + '</a>').join(' ');
    $('main').appendChild(mk('div', 'pgfoot', (em.length ? '<div>' + em.join(' · ') + '</div>' : '') + '<div class="sfl"><b>סְעִיפִים:</b> ' + sib + '</div>' + ($('main').querySelector('.btw .btsrc') ? '<div class="src">' + $('main').querySelector('.btw .btsrc').textContent + '</div>' : '')));
    const bs = $('main').querySelector('.btw .btsrc'); if (bs) bs.remove();
  }
  /* ---------- sources open in the side panel ---------- */
  let TOC = [], PACKS = {};
  const ready = Promise.all([gz('data/toc.json'), gz('data/packs.json')]).then(([t, p]) => { TOC = t || []; PACKS = p || {}; });
  const TN = { 'בראשית': 'Genesis', 'שמות': 'Exodus', 'ויקרא': 'Leviticus', 'במדבר': 'Numbers', 'דברים': 'Deuteronomy', 'יהושע': 'Joshua', 'שופטים': 'Judges', 'ישעיה': 'Isaiah', 'ישעיהו': 'Isaiah', 'ירמיה': 'Jeremiah', 'ירמיהו': 'Jeremiah', 'יחזקאל': 'Ezekiel', 'הושע': 'Hosea', 'יואל': 'Joel', 'עמוס': 'Amos', 'מיכה': 'Micah', 'זכריה': 'Zechariah', 'מלאכי': 'Malachi', 'תהלים': 'Psalms', 'תהילים': 'Psalms', 'משלי': 'Proverbs', 'איוב': 'Job', 'שיר השירים': 'Song of Songs', 'רות': 'Ruth', 'איכה': 'Lamentations', 'קהלת': 'Ecclesiastes', 'אסתר': 'Esther', 'דניאל': 'Daniel', 'עזרא': 'Ezra', 'נחמיה': 'Nehemiah' };
  const TNK = Object.keys(TN).sort((x, y) => y.length - x.length);
  function heCite(c) {
    c = c.trim().replace(/\s+/g, ' '); let m;
    for (const bk of TNK) if (c.startsWith(bk + ' ')) {
      const r = c.slice(bk.length + 1).trim(), en = TN[bk];
      if ((m = r.match(/^([א-ת]{1,3})["״׳']?\s*[: ]\s*([א-ת]{1,3})["״׳']?$/))) return en + ' ' + gval(m[1]) + ':' + gval(m[2]);
      if ((m = r.match(/^פרק ([א-ת]{1,3})["״׳']?(?: פסוק ([א-ת]{1,3})["״׳']?)?$/))) return en + ' ' + gval(m[1]) + (m[2] ? ':' + gval(m[2]) : '');
      return null;
    }
    return null;
  }
  const cites = h => h.replace(/\(([^()<>]{2,40})\)/g, (all, c) => { const r = heCite(noNik(c)); return r ? '(<span class="cite" data-ref="' + r + '" data-lbl="' + noNik(c).replace(/"/g, '&quot;') + '">' + c + '</span>)' : all; });
  const SECS = { 'Orach Chayim': 'oc', "Yoreh De'ah": 'yd', 'Even HaEzer': 'eh', 'Choshen Mishpat': 'cm' };
  const sUrl = r => 'https://www.sefaria.org/' + encodeURIComponent(r.replace(/ /g, '_')).replace(/%3A/g, '.').replace(/%2C/g, ',') + '?lang=bi';
  function resolve(r) {
    let m;
    if ((m = r.match(/^#\/read\/(\w+)\/(\w+)\/(\d+)(?:\/([a-z])(\d+))?/))) return { k: 'app', sec: m[1], w: m[2], si: +m[3], an: m[4] ? m[4] + m[5] : '' };
    if ((m = r.match(/^Shulchan Arukh, (.+?) (\d+)(?::(\d+))?/)) && SECS[m[1]]) return { k: 'sa', sec: SECS[m[1]], si: +m[2], se: m[3] ? +m[3] : 0 };
    if ((m = r.match(/^(Rashi|Tosafot|Tosafos|Rashbam) on (.+?) (\d+[ab])(?::\d+)*$/)) && PACKS[m[2]] && PACKS[m[2]].t === 'daf') return { k: 'com', who: m[1] === 'Tosafos' ? 'Tosafot' : m[1], p: PACKS[m[2]].p, a: m[3], t: m[2] };
    if ((m = r.match(/^(.+?) (\d+[ab])(?::(\d+)(?:-(\d+))?)?$/)) && PACKS[m[1]] && PACKS[m[1]].t === 'daf') return { k: 'txt', p: PACKS[m[1]].p, ch: m[2], a: +(m[3] || 0), b: +(m[4] || m[3] || 0), t: m[1], daf: 1 };
    if ((m = r.match(/^(.+?) (\d+)(?::(\d+)(?:-(\d+))?)?$/)) && PACKS[m[1]] && PACKS[m[1]].t === 'chap') return { k: 'txt', p: PACKS[m[1]].p, ch: m[2], a: +(m[3] || 0), b: +(m[4] || m[3] || 0), t: m[1] };
    return null;
  }
  const TABS = [];
  function panel() {
    let p = $('side'); if (p) return p;
    p = mk('aside', ''); p.id = 'side'; p.setAttribute('aria-label', 'Source');
    p.innerHTML = '<div class="sdh"><button class="sdbk" title="Back">‹</button><div class="sdk"></div><button class="sdz" title="Expand to the page">⤢</button><button class="sdx" title="Close (Esc)">✕</button></div><div class="sdt"></div><div class="sdtt"></div><div class="sda"></div><div class="sdb"></div>';
    document.body.appendChild(p); p.querySelector('.sdx').onclick = () => sideOff(); p.querySelector('.sdbk').onclick = () => sideOff();
    p.querySelector('.sdz').onclick = () => { p.classList.toggle('big'); p.querySelector('.sdz').textContent = p.classList.contains('big') ? '⤡' : '⤢'; placeSide(); }; return p;
  }
  /* phone / tablet: a source opens as a box in the pop-up's place, as wide and tall as it; ⤢ fills the page */
  function placeSide() {
    const p = $('side'); if (!p) return; const box = innerWidth < 1100; document.body.classList.toggle('sbox', box);
    const S = ['left', 'top', 'width', 'max-height', 'height', 'right', 'bottom'];
    if (!box || !p.classList.contains('on')) { S.forEach(k => p.style.removeProperty(k)); return; }
    const VV = window.visualViewport, ZM = !!(window.PinFix && PinFix.zoomed()), DE = document.documentElement;   // pinch-zoomed: laid out as at normal zoom; pinfix.js draws it at that size on screen
    const vx = ZM || !VV ? 0 : VV.offsetLeft, vy = ZM || !VV ? 0 : VV.offsetTop, vw = ZM ? DE.clientWidth : VV ? VV.width : innerWidth, vh = ZM ? DE.clientHeight : VV ? VV.height : innerHeight;
    p.style.setProperty('--sfs', (+store.get('akiva:daf:pfs', 1) * (vw < 600 ? .8 : .9)).toFixed(3));
    const pop = $('pop'), pr = pop && !pop.hidden && !ZM ? pop.getBoundingClientRect() : null; let L, T, W, H;
    if (p.classList.contains('big')) { L = vx + 8; T = vy + 8; W = vw - 16; H = vh - 16; }
    else if (pr && pr.width > 150) { W = Math.max(pr.width, Math.min(260, vw - 24)); L = Math.max(vx + 8, Math.min(pr.left - (W - pr.width) / 2, vx + vw - 8 - W)); H = Math.max(pr.height, Math.min(260, vh - 16)); T = Math.max(vy + 8, Math.min(pr.top, vy + vh - 8 - H)); }
    else { W = Math.min(560, vw - 24, Math.max(300, vw * .6)); H = Math.min(vh * .6, Math.max(240, vh * .45)); L = vx + (vw - W) / 2; T = vy + vh * .2; }
    p.style.setProperty('left', L + 'px', 'important'); p.style.setProperty('top', T + 'px', 'important'); p.style.setProperty('width', W + 'px', 'important');
    p.style.setProperty('max-height', H + 'px', 'important'); p.style.setProperty('height', p.classList.contains('big') ? H + 'px' : 'auto', 'important'); p.style.setProperty('right', 'auto', 'important'); p.style.setProperty('bottom', 'auto', 'important');
  }
  addEventListener('resize', () => placeSide()); if (window.visualViewport) { let zz = visualViewport.scale > 1.03; visualViewport.addEventListener('resize', () => { const z = visualViewport.scale > 1.03; if (z !== zz) { zz = z; placeSide(); } }); }
  function sideOff() { const p = $('side'); if (p) p.classList.remove('on'); document.body.classList.remove('sdon'); placeSide(); setTimeout(() => bubble(curU()), 260); }
  function showTab(t) {
    const p = panel(); const was = p.classList.contains('on'); p.classList.add('on'); document.body.classList.add('sdon'); if (!was) setTimeout(() => bubble(curU()), 260);
    TABS.forEach(x => x.on = x === t);
    p.querySelector('.sdk').textContent = t.kind;
    p.querySelector('.sdtt').innerHTML = '<span class="he">' + t.title + '</span>';
    p.querySelector('.sdt').innerHTML = TABS.map((x, i) => '<button class="tb' + (x.on ? ' on' : '') + '" data-i="' + i + '">' + x.short + ' <span data-x="' + i + '">×</span></button>').join('');
    p.querySelectorAll('.sdt .tb').forEach(bt => bt.onclick = e => { const i = +bt.dataset.i; if (e.target.dataset.x != null) { TABS.splice(i, 1); if (!TABS.length) return sideOff(); return showTab(TABS[Math.min(i, TABS.length - 1)]); } showTab(TABS[i]); });
    const mode = store.get('akiva:daf:sdmode', 'both');
    p.querySelector('.sda').innerHTML = t.acts + ['both|Hebrew + English', 'he|Hebrew', 'en|English'].map(x => { const [k, l] = x.split('|'); return '<button class="md' + (mode === k ? ' on' : '') + '" data-m="' + k + '">' + l + '</button>'; }).join('');
    p.querySelectorAll('.sda .md').forEach(bt => bt.onclick = () => { store.set('akiva:daf:sdmode', bt.dataset.m); showTab(t); });
    const body = p.querySelector('.sdb'); body.className = 'sdb m-' + mode; body.innerHTML = t.html; body.scrollTop = 0;
    body.querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; }); placeSide();
  }
  const fmtEn = t => '<span class="lit">' + (t || '').replace(/(\([^)]*\)|\[[^\]]*\])/g, '</span><span class="add">$1</span><span class="lit">') + '</span>';

  /* every link stays in the app: a text the library lacks comes from Sefaria into the box; any other page opens in the box too */
  async function sefHtml(ref) {
    try { const d = await fetch('https://www.sefaria.org/api/v3/texts/' + encodeURIComponent(ref) + '?version=hebrew&version=english&return_format=text_only').then(r => r.ok ? r.json() : Promise.reject(r.status));
      const he = (d.versions || []).find(v => v.language === 'he'), en = (d.versions || []).find(v => v.language === 'en');
      const fl = x => Array.isArray(x) ? x.flat(Infinity) : (x ? [x] : []), H = fl(he && he.text), E = fl(en && en.text), n = Math.max(H.length, E.length);
      if (!n) return null;
      return Array.from({ length: n }, (_, i) => '<p class="seg">' + (H[i] ? '<span class="he blk">' + H[i] + '</span>' : '') + (E[i] ? '<span class="en blk">' + E[i] + '</span>' : '') + '</p>').join('') + '<div class="dyc">' + [he && he.versionTitle, en && en.versionTitle].filter(Boolean).join(' · ') + ' (Sefaria)</div>';
    } catch (e) { return null; } }
  function sefRef(u) { const p = decodeURIComponent(u.pathname.slice(1)); if (!p || /^(api|sheets|texts|topics|search|static|login|profile|collections|community|calendars|translations|updates)(\/|$)/.test(p) || p.includes('/')) return null;
    const s = p.split('.'), t = s[0].replace(/_/g, ' '); return s.length > 1 ? t + ' ' + s.slice(1).join(':') : t; }
  function webTab(url, label) {
    const had = TABS.find(x => x.ref === url); if (had) return showTab(had);
    const q = url.replace(/"/g, '%22'), host = new URL(url).hostname.replace(/^www\./, '');
    const t = { ref: url, kind: host, title: label || host, short: label || host, original: false, acts: '<a class="pill" href="' + q + '">Open in the browser ↗</a>',
      html: '<iframe src="' + q + '" style="width:100%;height:60vh;border:0;background:#fff" referrerpolicy="no-referrer" loading="lazy"></iframe><div class="dyc">If the page stays blank, that site does not let itself be shown inside another app; “Open in the browser ↗” opens it.</div>' };
    TABS.push(t); if (TABS.length > 6) TABS.shift(); showTab(t);
  }

  /* a meforash on a pasuk that TorahCloud carries (Malbim, Ramban, Radak, Metzudos…): TorahCloud's Hebrew and English in the box, as on the interlinear side; Sefaria's copy below it */
  async function tcPop(ref, label, anchor) {
    const TC = window.AkivaTorahCloud; const loc = TC && TC.mode !== 'off' ? TC.locate(ref) : null; if (!loc) return false;
    const had = TABS.find(x => x.ref === ref); if (had) { if (typeof panel === 'function' && anchor !== undefined) panel()._anc = anchor || null; showTab(had); return true; }
    const t = { ref, kind: 'TorahCloud', title: label || TC.shownTitle(loc), short: label || loc.name, acts: '<a class="pill" href="' + TC.pageUrl(loc) + '">Open on TorahCloud ↗</a><a class="pill" href="' + sUrl(ref) + '">Sefaria ↗</a>', html: '<p class="muted">Opening ' + TC.shownTitle(loc) + '…</p>' };
    if (anchor !== undefined) panel()._anc = anchor || null; TABS.push(t); if (TABS.length > 6) TABS.shift(); showTab(t);
    const host = document.createElement('div'); let ok = false; try { ok = await TC.fill(host, loc, () => true); } catch (e) { ok = false; }
    const sef = await sefHtml(ref);
    t.html = (ok ? host.outerHTML + (sef ? '<details class="tc-also"><summary>The same source from Sefaria</summary>' + sef + '</details>' : '') : (sef || host.outerHTML));
    if (t.on) showTab(t); return true;
  }

  /* a daf of the Gemara from the Elucidated edition, phrase by phrase (the lines a source names, or the whole amud) */
  const nwd = t => noNik((t || '').replace(/<[^>]+>/g, ' ')).replace(/[^\u05D0-\u05EA ]/g, ' ').split(' ').filter(Boolean);
  async function gemInter(p, ch, a, b) {
    const [E, T] = await Promise.all([gz('data/etb/' + p + '/' + ch + '.json.gz'), gz('data/texts/' + p + '/' + ch + '.json.gz')]);
    if (!E || !E.d) return null;
    const phr = E.d.flatMap(s => (s.ph || []).map(x => [x, s]));
    if (!a || !T) return phr;
    const stream = []; T.s.forEach((ln, i) => nwd(ln[0]).forEach(w => stream.push([w, i + 1])));
    let pos = 0; const out = [];
    for (const [x, s] of phr) { let li = null; for (const w of nwd(x[0])) for (let k = pos; k < Math.min(pos + 8, stream.length); k++) if (stream[k][0] === w) { if (li == null) li = stream[k][1]; pos = k + 1; break; }
      if (li != null && li >= a && li <= b) out.push([x, s]); }
    return out.length ? out : phr;
  }
  const inter2 = (he, en) => '<span class="he">' + he + '</span>' + (en ? '<span class="sep"> — </span><span class="en">' + fmtEn(en) + '</span>' : '');
  async function srcPop(ref, label) {
    await ready;
    if (await tcPop(ref, label)) return;
    const R = resolve(ref);
    if (!R) { const had0 = TABS.find(x => x.ref === ref); if (had0) return showTab(had0);
      const t0 = { ref, kind: 'Source · Sefaria', title: label || ref, short: label || ref, acts: '<a class="pill" href="' + sUrl(ref) + '">Sefaria ↗</a>', html: '<p class="muted">Loading…</p>' };
      TABS.push(t0); if (TABS.length > 6) TABS.shift(); showTab(t0);
      t0.html = (await sefHtml(ref)) || '<p>This text could not be loaded here.</p>'; if (t0.on) showTab(t0); return; }
    const had = TABS.find(x => x.ref === ref); if (had) return showTab(had);
    const sef = '<a class="pill" href="' + sUrl(ref) + '">Sefaria ↗</a>';
    const t = { ref, kind: '', title: label || ref, short: label || ref, acts: '', html: '<p class="muted">Loading…</p>' };
    TABS.push(t); if (TABS.length > 6) TABS.shift(); showTab(t);
    const part = (pg, i0, i1) => { const x = pg.blocks.slice(i0, i1).join(''); const ns = [...new Set([...x.matchAll(/data-n="(\d+)"/g)].map(m => m[1]))];
      return '<div class="sad">' + x + '</div>' + (ns.length ? '<div class="nh">NOTES</div>' + ns.map(n => pg.notes && pg.notes[n] ? '<div class="fnx" data-n="' + n + '"><b>' + n + '.</b> ' + pg.notes[n] + '</div>' : '').join('') : ''); };
    if (R.k === 'app' || R.k === 'sa') {
      const w = R.k === 'sa' ? 'sa' : R.w, an = R.k === 'sa' ? (R.se ? 's' + R.se : '') : R.an;
      const WN = { sa: 'Shulchan Aruch digest', ah: 'Aruch HaShulchan', mb: 'Mishnah Berurah', harav: 'Shulchan Aruch HaRav', kh: 'Kaf HaChaim', heatid: 'Aruch HaShulchan HeAtid' };
      t.kind = (WN[w] || w) + ' · Akiva Publishing edition'; t.acts = '<a class="pill dark" href="./#/read/' + R.sec + '/' + w + '/' + R.si + (an ? '/' + an : '') + '">Open in the library ›</a>' + (R.k === 'sa' ? sef : '');
      const pg = await gz('data/pages/' + w + '-' + R.sec + '-' + R.si + '.json.gz');
      if (!pg) t.html = '<p>This siman is not in the library yet.</p>';
      else { const bl = pg.blocks; let i0 = 0, i1 = Math.min(bl.length, 14);
        if (an) { const j = bl.findIndex(b => b.includes('data-a="' + an + '"')); if (j >= 0) { i0 = j; const n = bl.findIndex((b, k) => k > j && /^<p class="h[12]"/.test(b)); i1 = n > 0 ? n : Math.min(bl.length, j + 14); } }
        t.html = part(pg, i0, i1); }
    } else if (R.k === 'com') {   // Rashi / Tosafos / Rashbam: the library's own bilingual edition, phrase by phrase
      const ed = (R.who === 'Tosafot' ? 'tos-' : R.who === 'Rashbam' ? 'rashbam-' : 'rashi-') + R.p, HEW = { Rashi: 'רש״י', Tosafot: 'תוספות', Rashbam: 'רשב״ם' }, bk = TOC.find(b => b.p === R.p) || {};
      t.kind = (R.who === 'Tosafot' ? 'Tosafos' : R.who) + ' · Akiva Publishing edition'; if (!label) t.title = t.short = HEW[R.who] + ' · ' + (bk.he || R.t) + ' ' + R.a;
      t.acts = '<a class="pill dark" href="./#/' + (R.who === 'Tosafot' ? 'tosafos' : 'rashi') + '/' + ed + '/' + R.a + '">Open in the reader ›</a>' + sef;
      const F = await gz('data/tos/' + ed + '/' + R.a + '.json.gz');
      const ds = F && F.d ? F.d.filter(d => d.r === ref || (d.r || '').startsWith(ref + ':') || (d.r && ref.startsWith(d.r + ':'))) : [];
      t.html = ds.length ? ds.map(d => '<p class="ilin"><span class="he"><b>' + d.h + '</b></span><span class="sep"> — </span><span class="en"><b>' + fmtEn(d.e) + '</b></span> ' + (d.s || []).map(sc => (sc[2] || []).map(p => inter2(p[0], p[1])).join(' ')).join(' ') + '</p>').join('')
        : ((await sefHtml(ref)) || '<p>This dibbur is not in the library yet.</p>');
    } else {
      const bk = TOC.find(b => b.p === R.p) || {};
      t.kind = R.daf ? 'Gemara' : /^Mishneh Torah/.test(R.t) ? 'Rambam · Mishneh Torah' : /^Mishnah/.test(R.t) ? 'Mishnah' : 'Tanach'; t.short = t.title;
      t.acts = (R.daf ? '<a class="pill dark" href="./#/t/' + R.p + '/' + R.ch + '">With meforshim ›</a>' : '<a class="pill dark" href="./#/t/' + R.p + '/' + R.ch + '">Open in the library ›</a>') + sef;
      if (R.daf && !label) t.title = t.short = (bk.he || R.t) + ' ' + R.ch;
      let gi = null; if (R.daf) { const ph = await gemInter(R.p, R.ch, R.a, R.b); if (ph) { let last = null; gi = ph.map(([x, s]) => (s !== last ? (last = s, '<div class="sct">' + (s.k === 'MISHNAH' ? 'Mishnah' : 'Gemara') + ' · ' + s.t + '</div>') : '') + inter2(x[0], x[1])).join(' '); gi = '<p class="ilin">' + gi.replace(/<div class="sct">/g, '</p><div class="sct">').replace(/(<\/div>)(?=<span class="he">)/g, '$1<p class="ilin">') + '</p>'; t.kind = 'Gemara · Elucidated edition'; t.acts = '<a class="pill dark" href="./#/elucidated/' + R.p + '/' + R.ch + '">Elucidated ›</a><a class="pill" href="./#/t/' + R.p + '/' + R.ch + '">With meforshim ›</a>' + sef; } }
      const pack = gi ? null : await gz('data/texts/' + R.p + '/' + R.ch + '.json.gz');
      t.html = gi ? gi : pack ? pack.s.map((x, k) => [k + 1, x]).filter(([k]) => !R.a || (k >= R.a && k <= R.b)).map(([k, x]) => '<p class="seg"><span class="he blk">' + x[0] + '</span>' + (x[1] ? '<span class="en blk">' + x[1] + '</span>' : '') + '</p>').join('') : '<p>Not in the library yet.</p>';
    }
    if (t.on) showTab(t);
  }
  const interHref = () => './#/read/' + SEC + '/' + (W === 'mb' && /^(sa|bh)$/.test(new URLSearchParams(location.search).get('r') || '') ? new URLSearchParams(location.search).get('r') : W) + '/' + siman + (seif ? '/s' + seif : '');
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#tzInter'); if (!a) return; e.preventDefault(); location.href = interHref(); }, true);
  document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('#tzInter')) $('tzInter').href = interHref(); }, { passive: true });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.sh3btn'); if (!b || !window.Shiurim3) return; e.preventDefault(); e.stopPropagation(); Shiurim3.open(SEC, siman, W); }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.dataset.ref || a.dataset.dy || a.classList.contains('pill') || a.classList.contains('elu') || a.closest('#sh3m')) return;
    let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { return; }
    if (!/^https?:$/.test(u.protocol) || u.origin === location.origin) return;
    if (/(^|\.)sefaria\.org$/.test(u.hostname)) { const ref = sefRef(u); if (ref) { e.preventDefault(); e.stopPropagation(); srcPop(ref, a.textContent.trim()); return; } }
    e.preventDefault(); e.stopPropagation(); webTab(u.href, a.textContent.trim());
  }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-ref]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); srcPop(a.dataset.ref, a.dataset.lbl || '');
  }, true);

  /* ---------- links between the texts ---------- */
  const curU = () => U[cur.col] && U[cur.col][cur.i];
  const blkU = (c, b) => U[c].filter(u => u.blk === b);
  function linked(u) {
    if (!u) return [];
    if (u.col === 'c' || u.col === 'b' || u.col === 't') return u.sa != null ? [{ c: 's', i: u.sa }] : [];
    if (u.col === 's' && W !== 'mb') return (u.cs || []).map(b => ({ c: 'c', b }));
    if (u.col === 's') return [...(u.bts || []).map(b => ({ c: 'b', b })), ...(u.sts || []).map(b => ({ c: 't', b })), ...u.mbs.map(b => ({ c: 'm', b })), ...u.bhs.map(b => { const v = U.h.find(w => w.star === b); return v ? { c: 'h', b: v.blk } : null; }).filter(Boolean)].filter(x => blkU(x.c, x.b).length);
    if (u.col === 'm') { const out = []; const sa = U.s.find(v => v.mbs.includes(u.blk)); if (sa) out.push({ c: 's', i: sa.i }); u.zs.forEach(l => { if (blkU('z', l).length) out.push({ c: 'z', b: l }); });
      if (u.dh && !U.m.some(v => v.blk === u.blk && v.zs.length)) [...new Set(U.z.filter(z => z.sk === u.blk).map(z => z.blk))].forEach(l => out.push({ c: 'z', b: l }));   // no markers in the text: the Sha'ar HaTziyun printed after this se'if katan
      return out; }
    if (u.col === 'h') { const sa = u.star != null && U.s.find(v => v.bhs.includes(u.star)); return sa ? [{ c: 's', i: sa.i }] : []; }
    if (u.col === 'z') { const m = U.m.find(v => v.zs.includes(u.blk)) || U.m.find(v => v.blk === u.sk && v.dh); return m ? [{ c: 'm', i: m.i }] : []; }
    return [];
  }
  const firstOf = l => l.i != null ? l.i : (blkU(l.c, l.b)[0] || {}).i;
  const lbl = (c, b) => c === 'b' ? 'באה״ט (' + GEMT(b) + ')' : c === 't' ? 'שע״ת [' + GEMT(b) + ']' : c === 'c' ? (W === 'kh' ? 'כה״ח אות ' : WK[W].he + ' ') + GEMT(b) : c === 'm' ? 'מ״ב ס״ק ' + GEMT(b) : c === 'h' ? 'בה״ל ד״ה ' + noNik(strip((blkU('h', b)[0] || {}).he || '')).split(' ').slice(0, 4).join(' ') : c === 'z' ? 'שעה״צ (' + b + ')' : 'שו״ע';
  function card(u) {
    const cc = $('cc'); cc.innerHTML = '';
    for (const l of linked(u)) { const i = firstOf(l); if (i == null) continue;
      const bt = mk('button', 'bc', l.c === 's' ? '↩ שו״ע: ' + noNik(strip(U.s[i].he)) : l.c === 'm' && u.col === 'z' ? '↩ מ״ב: ' + noNik(strip(U.m[i].he)) : lbl(l.c, l.b) + ' ←');
      bt.onclick = () => { $('pop').dataset.min = ''; select(l.c, i); }; cc.appendChild(bt); }
  }

  /* ---------- the pop-up ---------- */
  const SHOW = Object.assign({ com: 1, bt: 1, zt: 1, fn: 1, nk: 0, cp: 0 }, (() => { try { return JSON.parse(localStorage.getItem('akiva:mb:popshow') || '{}'); } catch { return {}; } })());
  const LBL = { com: 'Mishnah Berurah & Biur Halachah', bt: "Ba'er Heitev & Sha'arei Teshuvah", zt: "Sha'ar HaTziyun", fn: 'Footnotes (sources)', nk: 'Commentary with nikkud', cp: 'Compact: English only' };
  const pn = t => SHOW.nk ? t : noNik(t);
  function popSet() {
    const p = $('pset'); p.innerHTML = Object.keys(LBL).map(k => '<label><input type="checkbox" data-k="' + k + '"' + (SHOW[k] ? ' checked' : '') + '> ' + LBL[k] + '</label>').join('');
    p.querySelectorAll('input').forEach(i => i.onchange = () => { SHOW[i.dataset.k] = i.checked ? 1 : 0; store.set('akiva:mb:popshow', JSON.stringify(SHOW)); bubble(curU()); });
  }
  const cut = (h, n) => { const w = noNik(strip(h)).split(/\s+/); return w.length > n ? w.slice(0, n).join(' ') + ' …' : w.join(' '); };
  function refBox(c, b, i) {
    const list = i != null ? [U[c][i]] : blkU(c, b); if (!list.length) return '';
    const head = c === 'b' || c === 't' ? HE[c] + ' ' + (c === 'b' ? '(' + GEMT(b != null ? b : list[0].blk) + ')' : '[' + GEMT(b != null ? b : list[0].blk) + ']') : c === 'c' ? HE.c + ' · ' + (W === 'kh' ? 'אוֹת ' : '') + GEMT(b != null ? b : list[0].blk) : c === 'm' ? 'מִשְׁנָה בְּרוּרָה · ס״ק ' + GEMT(b) : c === 'h' ? 'בֵּאוּר הֲלָכָה' : c === 'z' ? 'שַׁעַר הַצִּיּוּן (' + b + ')' : 'שֻׁלְחָן עָרוּךְ';
    const titleOnly = c === 'm' || c === 'h' || c === 'c' || c === 'b' || c === 't';   // from the Shulchan Aruch: only the heading of the note (its opening words)
    const he = titleOnly ? '<b>' + pn(strip(list[0].he)) + '</b>' : list.map(v => v.dh ? '<b>' + pn(strip(v.he)) + '</b>' : pn(strip(v.he))).join(' ');
    const en = c === 'z' ? list.map(v => v.en).join(' ') : list[0].en;
    return '<div class="ref" data-c="' + c + '" data-i="' + list[0].i + '"><span class="bl">' + NAME[c] + ' ←</span><span class="he">' + head + ' — ' + he + '</span><div class="en">' + fmtEn(c === 'z' ? en : list[0].en) + '</div></div>';
  }
  function bubble(u) {
    const pop = $('pop');
    if (!u || !document.body.classList.contains('bub') || pop.dataset.min === '1') { pop.hidden = true; document.body.classList.remove('popopen'); return; }
    pop.classList.toggle('compact', !!SHOW.cp);
    const notes = SHOW.fn && u.ns.length ? '<div class="nh">NOTES</div>' + u.ns.map(n => NOTES[n] ? '<div class="nt"><b>' + nlab(n) + '.</b> ' + NOTES[n] + '</div>' : '').join('') : '';
    let refs = '';
    const head = u.col === 's' || u.dh || (u.first && u.col !== 'm' && u.col !== 'h');   // the opening words of a note carry its link back; the phrases after them show only their translation
    for (const l of linked(u)) { if (!head && (l.c === 's' || (u.col === 'z' && l.c === 'm') || ((u.col === 'b' || u.col === 't' || u.col === 'c') && l.c === 's'))) continue; if ((l.c === 'm' || l.c === 'h' || l.c === 'c') && !SHOW.com) continue; if ((l.c === 'b' || l.c === 't') && !SHOW.bt) continue; if (l.c === 'z' && !SHOW.zt) continue; if (l.c === 's' && u.col !== 'z') { refs += refBox('s', null, l.i); continue; } refs += l.i != null ? refBox(l.c, null, l.i) : refBox(l.c, l.b); }
    if (SHOW.cp) $('popb').innerHTML = '<div class="cpt">' + fmtEn(u.en) + '</div>';
    else $('popb').innerHTML = '<div class="bh">' + (u.first && u.ctx ? '<div class="sct">' + u.ctx + '</div>' : '') + '<span class="he">' + (u.col === 's' ? (snik() ? strip(u.he) : noNik(strip(u.he))) : pn(strip(u.he))) + '</span>' + (u.en ? ' — ' + fmtEn(u.en) : ' <span class="muted" style="font-size:.7em">· Hebrew only for now</span>') + '</div>' + (refs ? '<div class="cm2">' + refs + '</div>' : '') + notes;
    $('popb').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    $('popb').querySelectorAll('.ref').forEach(x => x.onclick = () => select(x.dataset.c, +x.dataset.i));
    pop.hidden = false; document.body.classList.add('popopen');
    const visEl = (document.body.classList.contains('vilna-on') && document.querySelector('#vdaf .ph[data-c="' + u.col + '"][data-i="' + u.i + '"]')) || u.el;
    const page = document.querySelector('.page').getBoundingClientRect(), r = visEl.getClientRects()[0] || visEl.getBoundingClientRect();
    const w = SHOW.cp ? Math.min(Math.max(240, Math.min(520, (u.en || '').length * 8.5 + 60)), page.width - 24) : Math.min(pop.classList.contains('big') ? 820 : 560, page.width - 24);
    pop.style.width = w + 'px';
    let x = r.left + r.width / 2 - page.left - w / 2; x = Math.max(12, Math.min(page.width - w - 12, x)); pop.style.left = x + 'px';
    const dk = $('dock').getBoundingClientRect(), floor = (dk.height ? Math.min(innerHeight, dk.top) : innerHeight) - 14, roomB = floor - r.bottom - 14, roomA = r.top - 60 - 14;
    const up = roomB < 260 && roomA > roomB;
    $('popb').style.maxHeight = Math.max(140, Math.min(innerHeight * .56, (up ? roomA : roomB) - 60)) + 'px';
    pop.classList.toggle('up', up);
    pop.style.top = (up ? r.top - page.top - pop.offsetHeight - 12 : r.bottom - page.top + 12) + 'px';
    pop.style.setProperty('--ax', (r.left + r.width / 2 - page.left - x) + 'px');
  }
  function show(u) {
    bubble(u);
    $('pk').innerHTML = NAME[u.col] + ' · ' + u.ctx.replace(/^[^·]+· /, '');
    $('pe').innerHTML = u.en ? fmtEn(u.en) : '<span class="muted">' + noNik(strip(u.he)) + ' · Hebrew only for now</span>';
    $('pl').innerHTML = '';
    $('pn').innerHTML = u.ns.map(n => NOTES[n] ? '<div>' + NOTES[n] + '</div>' : '').join('');
    $('pn').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    card(u);
  }

  /* zoomed in: move the view only when the phrase leaves a comfortable band, and then by just enough, so stepping
     phrase to phrase does not nudge the page each time */
  function zoomPan(el) {
    const V = window.visualViewport; if (!V || !el) return false;
    const r = el.getBoundingClientRect(), k = V.scale, hb = document.querySelector('header');
    const top = V.offsetTop + (hb && hb.classList.contains('vvbar') ? hb.offsetHeight / k : 0) + 8, hi = V.offsetTop + V.height * .62;
    let moved = false;
    if (r.top < top || r.bottom > hi) { window.scrollBy(0, r.top - (top + V.height * .1)); moved = true; }
    // sideways only when the phrase's beginning (its right edge, in Hebrew) is off screen, or the whole phrase is, and then by as little as needed
    if (r.right > V.offsetLeft + V.width - 4 || r.right < V.offsetLeft + 24 || r.left > V.offsetLeft + V.width - 24) { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); moved = true; }
    return moved;
  }
  function select(c, i, o = {}) {
    if (!U[c] || !U[c].length) return false;
    i = Math.max(0, Math.min(U[c].length - 1, i));
    document.querySelectorAll('.ph.sel,.ph.lk').forEach(e => e.classList.remove('sel', 'lk'));
    cur = { col: c, i }; last[c] = i;
    const u = U[c][i]; document.querySelectorAll('.ph[data-c="' + c + '"][data-i="' + i + '"]').forEach(e => e.classList.add('sel'));
    // only the tapped phrase is marked; the rest of its note and the text it links to stay unshaded
    show(u); trSync(u); noteSync(u);
    if (o.scroll !== false) {
      const scEl = (document.body.classList.contains('vilna-on') && document.querySelector('#vdaf .ph[data-c="' + c + '"][data-i="' + i + '"]')) || u.el;
      if (VIEW === 'split') { scEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => bubble(curU()), 450); }
      else if (window.visualViewport && visualViewport.scale > 1.05) { if (zoomPan(scEl)) setTimeout(() => bubble(curU()), 120); }
      else { const r = scEl.getBoundingClientRect(), dock = matchMedia('(max-width:900px)').matches ? innerHeight * .4 : document.body.classList.contains('bub') ? innerHeight * .55 : $('dock').getBoundingClientRect().top;
        if (r.top < 70 || r.bottom > dock - 10) { window.scrollBy({ top: r.top - (dock + 50) / 2, behavior: 'smooth' }); setTimeout(() => bubble(curU()), 450); } }
    }
    return true;
  }
  function move(d) {
    const n = cur.i + d;
    if (n >= 0 && n < U[cur.col].length) return select(cur.col, n);
    if (cur.col === 's' || !U.s.length) turn(d > 0 ? 1 : -1, d > 0 ? null : 'end');
  }
  function moveBlk(d) {
    const u = curU(); if (!u) return; const arr = U[cur.col];
    if (cur.col === 's') return d > 0 ? toCol('m') : null;
    if (d > 0) { const n = arr.find(v => v.i > u.i && v.blk !== u.blk); if (n) select(cur.col, n.i); }
    else { const first = arr.find(v => v.blk === u.blk); if (first.i < cur.i) return select(cur.col, first.i); const p = [...arr].reverse().find(v => v.i < first.i); if (p) select(cur.col, arr.find(v => v.blk === p.blk).i); }
  }
  function toCol(c) {
    if (!U[c].length || c === cur.col) return;
    const l = linked(curU()).find(x => x.c === c);
    if (l) return select(c, firstOf(l));
    select(c, last[c] || 0);
  }

  /* ---------- the translation page (the library's own interlinear page), alone or beside the page ---------- */
  let VIEW = store.get('akiva:mb:view', 'daf'), trWin = null, fromTr = false;
  if (VIEW === 'tr') VIEW = 'daf';   // the Tzuras HaDaf always opens on the page itself; the translation-only view is not restored
  let DSIDE = store.get('akiva:mb:dside', 'all');
  let PANE = store.get(KP + 'pane', 'w');   // w: the work's own interlinear page in the library · sa: the Shulchan Aruch digest
  if (PANE !== 'sa') PANE = 'w';
  const mbVisible = () => W === 'mb' && (VIEW === 'daf' || PANE === 'w' || (VIEW === 'split' && DSIDE !== 'sa'));
  function syncMB() {
    $('mbShiurim').hidden = !mbVisible();
    if (W !== 'mb' || mbVisible()) return;
    if ($('sh3m')) $('sh3m').hidden = true;
    window.Shiurim3?.stopMB?.();
  }
  if (W === 'mb' && typeof mbAudio !== 'undefined') {
    syncMB();
    mbAudio.setDaf({active:mbVisible, siman:() => siman, seif:() => seif, load:gz});
    // Keep the current layout and player when jumping from a recording to the text.
    document.addEventListener('click', async e => {
      const a = e.target.closest('#sh3m .mb-list a[data-seif]');
      if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !mbVisible()) return;
      const dest = /^#\/read\/oc\/mb\/(\d+)(?:\/([sk])(\d+))?$/.exec(a.hash);
      if (!dest) return;
      e.preventDefault();
      $('sh3m').hidden = true;
      const n = +dest[1], f = +a.dataset.seif, k = dest[2] === 'k' ? +dest[3] : 0;
      if (siman !== n || seif !== (f || SEIFS[0])) await load(n, f);
      if (siman !== n || (f && seif !== f) || !mbVisible()) return;
      if (VIEW === 'split' && DSIDE === 'sa' && k) setDside('all');
      const unit = k ? U.m.find(u => u.blk === k) : DSIDE === 'mb' && VIEW === 'split' ? U.m[0] : U.s[0];
      if (unit) select(unit.col, unit.i);
    });
  }
  const firstAn = () => { if (W === 'mb') return 's' + seif; const u = U.c[0]; return u ? (W === 'kh' ? 'o' : 's') + u.blk : (W === 'kh' ? 's' + seif : ''); };
  const trf = () => $('trf');
  const trWant = () => PANE === 'sa' ? '#/read/' + SEC + '/sa/' + siman + '/s' + seif : '#/read/' + SEC + '/' + W + '/' + siman + (firstAn() ? '/' + firstAn() : '');
  function trGo(h) { const f = trf(); if (!f.getAttribute('src')) f.src = './' + h; else if (trWin && trWin.location.hash !== h) trWin.location.hash = h; }
  function trHook() {
    const f = trf(); trWin = f.contentWindow; const d = f.contentDocument; if (!d || d.__mbHooked) return; d.__mbHooked = 1;
    const st = d.createElement('style'); st.textContent = '.dafsel{background:#fff176!important;border-radius:4px;box-shadow:0 0 0 2px #e2c044}.mb-daf{display:none!important}';
    d.head.appendChild(st);
    const app = d.getElementById('app'); if (app) app.classList.add('nav-off');
    d.addEventListener('click', e => {
      if (PANE !== 'w' || e.target.closest('a,button,sup.n,summary,details')) return;
      const sp = e.target.closest('span.he, span.en'); if (!sp) return;
      let he = sp; while (he && !(he.classList && he.classList.contains('he'))) he = he.previousElementSibling;
      const p = sp.closest('p'), tx = d.getElementById('text'); if (!p || !tx || p.parentElement !== tx || !he) return;
      const bi = [...tx.children].filter(x => x.tagName === 'P').indexOf(p), hk = [...p.children].filter(x => x.matches('span.he')).indexOf(he);
      for (const c of COLS) { const u = U[c].find(v => (v.src || 'mb') === W && v.bi === bi && v.hk === hk); if (u) { fromTr = true; $('pop').dataset.min = ''; select(c, u.i); fromTr = false; return; } }
    }, true);
  }
  async function trSync(u) {
    if (VIEW === 'daf') return;
    const want = trWant(), base = want.replace(/\/[so]\d+$/, '');
    if (!trWin || !trWin.location.hash.startsWith(base)) trGo(want);
    if (PANE !== 'w' || !u || (u.src || 'mb') !== W) return;
    for (let t = 0; t < 30; t++) {
      const d = trf().contentDocument, tx = d && d.getElementById('text');
      if (tx && tx.children.length && trWin.location.hash.startsWith(base)) {
        d.querySelectorAll('.dafsel').forEach(x => x.classList.remove('dafsel'));
        const p = [...tx.children].filter(x => x.tagName === 'P')[u.bi]; if (!p) return;
        const he = [...p.children].filter(x => x.matches('span.he'))[u.hk];
        if (he) { he.classList.add('dafsel'); let en = he.nextElementSibling; while (en && !en.classList.contains('en')) en = en.nextElementSibling; if (en) en.classList.add('dafsel'); }
        if (!fromTr) (he || p).scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      await new Promise(r => setTimeout(r, 250));
    }
  }
  function noteSync(u) {
    if (VIEW !== 'split' || !u) return;
    document.querySelectorAll('#nlist .nn.on').forEach(x => x.classList.remove('on'));
    const n = u.ns.length && $('nlist').querySelector('.nn[data-n="' + u.ns[0] + '"]');
    if (n) { u.ns.forEach(k => { const e = $('nlist').querySelector('.nn[data-n="' + k + '"]'); if (e) e.classList.add('on'); }); const L = $('nlist'); L.scrollTo({ top: n.offsetTop - L.offsetTop - 8, behavior: 'smooth' }); }
  }
  function setView(v) {
    VIEW = v; store.set('akiva:mb:view', v); setTimeout(fit, 400);
    syncMB();
    document.body.classList.toggle('split', v === 'split'); document.body.classList.toggle('tr', v === 'tr');
    document.querySelectorAll('.seg3 button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    document.documentElement.style.setProperty('--hdr', document.querySelector('header').offsetHeight + 'px');
    setTimeout(() => { const u = curU(); if (u) { bubble(u); trSync(u); } else if (v !== 'daf' && siman) trGo(trWant()); }, 350);
  }
  function setDside(d) {
    DSIDE = d; store.set('akiva:mb:dside', d); setTimeout(() => { renderVilna(); fit(); }, 30);
    syncMB();
    ['sa', 'mb'].forEach(c => document.body.classList.toggle('only-' + c, d === c));
    document.querySelectorAll('#dside button').forEach(b => b.classList.toggle('on', b.dataset.d === d));
    setTimeout(() => { if (d === 'sa' && cur.col !== 's') select('s', last.s || 0); else if (d === 'mb' && W === 'mb' && (cur.col === 's' || cur.col === 'h') && U.m.length) select('m', last.m || 0); else if (d === 'mb' && W !== 'mb' && cur.col === 's' && U.c.length) select('c', last.c || 0); else { const u = curU(); if (u) { u.el.scrollIntoView({ block: 'center' }); bubble(u); } } }, 80);
  }
  function paneBtns() { syncMB(); document.querySelectorAll('#pane button').forEach(b => b.classList.toggle('on', b.dataset.p === PANE)); }


  /* ---------- authentic printed Tzuras HaDaf engine (data/vilna/{mb,kh}-oc-v{N}.json.gz) ---------- */
  const VCACHE = {};
  const MB_ENDS = [127, 241, 344, 428, 529, 697];
  const KH_ENDS = [88, 156, 241, 318, 428, 494, 580, 697];
  function vilnaVolOf(w, si) {
    const arr = w === 'mb' ? MB_ENDS : w === 'kh' ? KH_ENDS : null;
    if (!arr) return 0;
    for (let i = 0; i < arr.length; i++) if (si <= arr[i]) return i + 1;
    return arr.length;
  }
  async function vilnaFetch(w, si) {
    const v = vilnaVolOf(w, si); if (!v) return null;
    const key = w + ':' + v;
    if (VCACHE[key] === undefined) VCACHE[key] = await gz('data/vilna/' + w + '-oc-v' + v + '.json.gz');
    return VCACHE[key] && VCACHE[key].seifim ? VCACHE[key].seifim[si + ':' + seif] || null : null;
  }
  let CUR_VLAY = null;
  function vilnaAllowed() {
    if (!CUR_VLAY || (W !== 'mb' && W !== 'kh')) return false;
    if (document.body.classList.contains('reflow') || document.body.classList.contains('inter')) return false;
    if (VIEW === 'split' && DSIDE !== 'all') return false;
    if (W === 'mb' && document.body.classList.contains('nobt') && (CUR_VLAY.L.b || CUR_VLAY.L.t)) return false;
    return true;
  }
  function colDomTokens(col) {
    const selMap = { s: '#mflow .sat', b: '#mflow .btc.b', t: '#mflow .btc.t', m: '#mflow .mbc', h: '#mflow .bhc', z: '#mflow .zt', c: '#mflow .cmc' };
    const root = document.querySelector(selMap[col]); if (!root) return [];
    const toks = [];
    function walk(node, phInfo) {
      if (node.nodeType === 3) {
        const parts = node.nodeValue.split(/(\s+)/);
        for (const p of parts) {
          if (!p || /^\s+$/.test(p)) continue;
          toks.push({ text: p, ph: phInfo });
        }
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.classList.contains('colh') || node.classList.contains('mbempty') || node.classList.contains('gloss')) return;
      if (node.classList.contains('mkr') || node.classList.contains('skn') || node.classList.contains('seifl') || node.classList.contains('sl') || node.classList.contains('star') || node.classList.contains('zl') || node.classList.contains('bhlab')) {
        toks.push({ html: node.outerHTML, ph: phInfo });
        return;
      }
      if (node.classList.contains('ph')) {
        const info = { c: node.dataset.c, i: node.dataset.i, cls: node.className };
        const h = node.firstElementChild;
        if (h) walk(h, info);
        return;
      }
      if (node.classList.contains('cite')) {
        toks.push({ html: node.outerHTML, ph: phInfo });
        return;
      }
      for (const ch of node.childNodes) walk(ch, phInfo);
    }
    walk(root, null);
    return toks;
  }
  function renderLineToks(slice) {
    let out = '', openKey = null;
    const closePh = () => { if (openKey) { out += '</span></span>'; openKey = null; } };
    for (let k = 0; k < slice.length; k++) {
      const tk = slice[k], key = tk.ph ? tk.ph.c + ':' + tk.ph.i : null;
      if (key !== openKey) {
        closePh();
        if (key) {
          out += '<span class="' + tk.ph.cls.replace(/\b(sel|lk)\b/g, '').trim() + '" data-c="' + tk.ph.c + '" data-i="' + tk.ph.i + '"><span class="h">';
          openKey = key;
        }
      }
      if (k > 0) out += ' ';
      out += tk.html != null ? tk.html : tk.text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    }
    closePh();
    return out;
  }
  function renderVilna() {
    const main = $('main'); if (!main) return;
    const oldV = $('vdaf'); if (oldV) oldV.remove();
    const flow = $('mflow');
    if (!vilnaAllowed()) {
      document.body.classList.remove('vilna-on');
      if (flow) flow.style.display = '';
      balance();
      return;
    }
    const DW = 1000, lay = CUR_VLAY;
    const vd = mk('div', 'vdaf'); vd.id = 'vdaf';
    vd.style.height = Math.ceil(lay.h * DW) + 'px';
    // Be'er HaGolah in its right-hand margin box
    const bhSrc = flow ? flow.querySelector('.bhgc') : null;
    if (lay.bh && bhSrc) {
      const [bx, by, bw, bh] = lay.bh;
      const box = mk('aside', 'vbhg', bhSrc.innerHTML);
      box.style.left = (bx * 100).toFixed(3) + '%';
      box.style.top = (by * DW).toFixed(1) + 'px';
      box.style.width = (bw * 100).toFixed(3) + '%';
      vd.appendChild(box);
    }
    // Printed horizontal & vertical rules
    (lay.hr || []).forEach(([ry, rx, rw]) => {
      const r = mk('div', 'vhr');
      r.style.top = (ry * DW).toFixed(1) + 'px';
      r.style.left = (rx * 100).toFixed(3) + '%';
      r.style.width = (rw * 100).toFixed(3) + '%';
      vd.appendChild(r);
    });
    (lay.vr || []).forEach(([rx, ry0, ry1]) => {
      const r = mk('div', 'vvr');
      r.style.left = (rx * 100).toFixed(3) + '%';
      r.style.top = (ry0 * DW).toFixed(1) + 'px';
      r.style.height = ((ry1 - ry0) * DW).toFixed(1) + 'px';
      vd.appendChild(r);
    });
    // Printed column headers
    (lay.hd || []).forEach(([col, hx, hy, hw, hh, txt]) => {
      const h = mk('div', 'vhdr v-' + col, txt);
      h.style.left = (hx * 100).toFixed(3) + '%';
      h.style.top = (hy * DW).toFixed(1) + 'px';
      h.style.width = (hw * 100).toFixed(3) + '%';
      h.style.height = (hh * DW).toFixed(1) + 'px';
      vd.appendChild(h);
    });
    // Line-for-line placed text for each column
    const FS_MAP = { s: 23.5, b: 15.5, t: 15.5, m: 17.8, h: 15.8, z: 14.2, c: 17.2 };
    for (const [col, lines] of Object.entries(lay.L || {})) {
      const toks = colDomTokens(col);
      let pos = 0;
      lines.forEach((ln, idx) => {
        const [lx, ly, lw, lh, nw, just] = ln;
        const isLast = idx === lines.length - 1;
        const take = isLast ? toks.length - pos : Math.min(nw, toks.length - pos);
        if (take <= 0) return;
        const slice = toks.slice(pos, pos + take);
        pos += take;
        const div = mk('div', 'vline v-' + col + (just && !isLast ? ' vj' : ''), renderLineToks(slice));
        div.dataset.c = col;
        div.style.left = (lx * 100).toFixed(3) + '%';
        div.style.top = (ly * DW).toFixed(1) + 'px';
        div.style.width = (lw * 100).toFixed(3) + '%';
        div.style.height = (lh * DW).toFixed(1) + 'px';
        div.style.fontSize = (FS_MAP[col] || 17) + 'px';
        div.style.lineHeight = (lh * DW).toFixed(1) + 'px';
        vd.appendChild(div);
      });
    }
    const simt = main.querySelector('.simt');
    const foot = main.querySelector('.pgfoot');
    if (flow) flow.style.display = 'none';
    if (foot) main.insertBefore(vd, foot);
    else main.appendChild(vd);
    document.body.classList.add('vilna-on');
    // a line our words make too long for its printed width is set a little smaller, so it never runs into the next column
    vd.querySelectorAll('.vline').forEach(d => { if (d.scrollWidth > d.clientWidth + 1) { const f = parseFloat(d.style.fontSize); d.style.fontSize = Math.max(f * .55, f * d.clientWidth / d.scrollWidth - .2).toFixed(1) + 'px'; d.classList.remove('vj'); } });
    // Re-apply selection highlight onto visible Vilna fragments
    const u = curU();
    if (u) {
      document.querySelectorAll('.ph.sel').forEach(e => e.classList.remove('sel'));
      document.querySelectorAll('.ph[data-c="' + u.col + '"][data-i="' + u.i + '"]').forEach(e => e.classList.add('sel'));
    }
  }



  /* the simanim each work does not have (from the library's own files), so the page can say so before you reach one */
  const MISS_R = {"ah": ({ oc: "76-77,80-81,84-85,466,530,634", yd: "123-182,263,268-296,331-332", eh: "12,43,66-118,158", cm: "59,83,97-98,103,156,405" })[SEC], "harav": "53,63,132-154,157,169-173,175-176,208-211,216-242,247,249,279,283-285,291,304,322,398-401,409-428,530-581,630,632-635,652-697", "kh": "32-36,39,42"};
  const MISS = {}; for (const [w, r] of Object.entries(MISS_R)) { const s = MISS[w] = new Set(); r.split(',').forEach(x => { const [a, b] = x.split('-').map(Number); for (let i = a; i <= (b || a); i++) s.add(i); }); }
  const lacks = (w, si) => !!(MISS[w] && MISS[w].has(+si));
  /* the works under the Shulchan Aruch as tabs, as in the interlinear reader: each opens at the same siman and se'if;
     a work that does not have this siman is greyed out */
  const WT = [['mb', 'מִשְׁנָה בְּרוּרָה', 'Mishnah Berurah'], ['kh', 'כַּף הַחַיִּים', 'Kaf HaChaim'], ['ah', 'עָרוּךְ הַשֻּׁלְחָן', 'Aruch HaShulchan'], ['harav', 'שׁוּ״ע הָרַב', 'SA HaRav']];
  const HAS = {};
  const has = (w, si) => w === 'mb' ? Promise.resolve(true) : (HAS[w + si] ??= fetch('data/pages/' + w + '-' + SEC + '-' + si + '.json.gz', { method: 'HEAD' }).then(r => r.ok).catch(() => true));
  function wtabs() {
    const host = $('wtabs'); if (!host) return;
    const href = w => 'mb.html' + (w === 'mb' ? '' : '?w=' + w) + (OC || w !== 'ah' ? '' : '&s=' + SEC) + '#' + siman + (seif ? ':' + seif : '');
    if (!host.firstChild) host.innerHTML = WT.map(([w, he, en]) => `<a data-w="${w}"${w === W ? ' class="on" aria-current="page"' : ''} title="${en}"><bdi dir="rtl" lang="he">${he}</bdi><span class="wten"> ${en}</span></a>`).join('');
    const si = siman;
    host.querySelectorAll('a').forEach(a => { const w = a.dataset.w, en = WT.find(x => x[0] === w)[2], off = w !== W && (!OC || lacks(w, si)); a.href = href(w); a.classList.toggle('off', off); a.title = off ? (OC ? en + ' does not have siman ' + si : en + ' is on Orach Chaim only') : en + ' · siman ' + si; a.setAttribute('aria-disabled', off); });
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#wtabs a'); if (!a) return; e.preventDefault(); if (a.classList.contains('on') || a.classList.contains('off')) return; location.href = a.href; }, true);

  function mbEmpty(si) {
    const nm = W === 'mb' ? 'Mishnah Berurah' : WK[W].n;
    let pv = si - 1; while (pv >= 1 && lacks(W, pv)) pv--; let nx = si + 1; while (nx <= LAST && lacks(W, nx)) nx++;
    const others = WT.filter(([w]) => w !== W && !lacks(w, si));
    return '<div class="mbempty"><b>' + nm + ' does not have siman ' + si + '.</b>' + (W === 'harav' ? '<br><small>The Shulchan Aruch HaRav covers only some simanim.</small>' : '') +
      '<div class="mbe-go">' + (pv >= 1 ? '<a href="#' + pv + '" data-go="' + pv + '">‹ Siman ' + pv + '</a>' : '') + (nx <= LAST ? '<a href="#' + nx + '" data-go="' + nx + '">Siman ' + nx + ' ›</a>' : '') + '</div>' +
      (others.length ? '<div class="mbe-oth">This siman in: ' + others.map(([w, he, en]) => '<a href="mb.html' + (w === 'mb' ? '' : '?w=' + w) + '#' + si + '">' + en + '</a>').join(' · ') + '</div>' : '') + '</div>';
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.mbe-go a'); if (!a) return; e.preventDefault(); load(+a.dataset.go, 0); }, true);
  /* ---------- loading a se'if ---------- */
  let CACHE = {};
  async function load(si, se, keep) {
    if (W === 'mb' && $('sh3m')) $('sh3m').hidden = true;
    si = Math.max(1, Math.min(LAST, si | 0 || 1));
    const tok = si + ':' + se; load.tok = tok;
    const XP = W === 'mb' ? (CACHE[si] && CACHE[si].mbx !== undefined ? CACHE[si].mbx : gz('data/mbx/' + SEC + '-' + si + '.json.gz')) : null;
    const need = W === 'mb' ? ['mb'] : W === 'kh' ? ['kh'] : [OC ? 'mb' : 'sa', W];
    const got = await Promise.all([...need.map(w => CACHE[si] && CACHE[si][w] !== undefined ? CACHE[si][w] : gz('data/pages/' + w + '-' + SEC + '-' + si + '.json.gz')), CACHE[si] && CACHE[si].bh !== undefined ? CACHE[si].bh : gz('data/bh/' + SEC + '-' + si + '.json.gz')]);
    if (load.tok !== tok) return;
    const P = {}; need.forEach((w, k) => P[w] = got[k]); const bh = got[need.length];
    const pg = P[W === 'kh' ? 'kh' : OC ? 'mb' : 'sa'];
    if (!pg || (W !== 'mb' && !P[W])) { siman = si; $('siman').value = si; $('main').innerHTML = mbEmpty(si); seif = 0; SEIFS = []; wtabs(); return; }
    const mbx = await XP; if (load.tok !== tok) return;
    CACHE = { [si]: Object.assign({ bh, mbx }, P) };
    NOTES = {}; need.forEach(w => Object.entries(P[w].notes || {}).forEach(([n, h]) => NOTES[w + ':' + n] = h));
    const S = W === 'mb' ? parse(pg) : W === 'kh' ? parseKH(pg) : parseOwn(P[W], OC ? parse(pg) : parseSA(pg), si);
    SEIFS = S.map(x => x.n);
    if (!SEIFS.length) { $('main').innerHTML = '<div class="mbempty">No se’ifim found in siman ' + si + '.</div>'; return; }
    if (se === 'last') se = SEIFS[SEIFS.length - 1];
    if (!SEIFS.includes(+se)) se = SEIFS[0];
    siman = si; seif = +se; PG = pg;
    store.set(KP + 'pos', siman + ':' + seif);
    if (location.hash.slice(1) !== siman + ':' + seif) history.replaceState(null, '', location.search + '#' + siman + ':' + seif);
    wtabs();
    $('siman').value = siman;
    const ss = $('seif'); ss.innerHTML = ''; SEIFS.forEach(n => ss.appendChild(new Option('סעיף ' + lett(n) + ' · ' + n, n))); ss.value = seif;
    const S0 = S.find(x => x.n === seif);
    const hp = W === 'mb' || W === 'kh' ? pg : OC ? P.mb : P.sa, h1 = strip(hp.blocks[0] || '').split('—');
    $('ti').textContent = hilOf(siman) + ' סִימָן ' + GEMT(siman);
    $('dl').textContent = 'בְּאֵר הַגּוֹלָה';
    $('en').innerHTML = 'O.C. ' + siman + ':' + seif + ' ' + (W === 'kh' ? '' : '<a class="elu sh3btn" href="#" role="button" title="Shiurim on this siman">🎧 Shiurim</a>');
    if (W === 'mb') { build(S0); buildBT(S0, mbx); } else buildC(S0); margins(S0, bh);
    const mflow = mk('div', 'mflow'); mflow.id = 'mflow';
    const footEl = $('main').querySelector('.pgfoot');
    while ($('main').firstChild && $('main').firstChild !== footEl) mflow.appendChild($('main').firstChild);
    $('main').insertBefore(mflow, footEl);
    // the siman's title line opens its first se'if, as in the print
    if (seif === SEIFS[0]) { const hs = [...hp.blocks[0].matchAll(/<span class="he">(.*?)<\/span>/g)].map(m => strip(m[1]).trim()).filter(t => !/^(הִלְכוֹת|הלכות|סִימָן|סימן)/.test(noNik(t)));
      if (hs[0]) $('main').insertBefore(mk('div', 'simt', '<b>' + GEMT(siman) + '</b> ' + hs[0].replace(/,\s*(וּבוֹ|ובו)/, '. $1') + ':'), $('main').firstChild); }
    // each commentary's first note opens with the se'if letter
    ['.btc.b .bti', '.btc.t .bti', '.mbc .sk', '.bhc .bhi', '.cmc .ci'].forEach(q => { const e = $('main').querySelector(q); if (e) e.insertBefore(mk('b', 'sl', GEMT(seif) + ' '), e.firstChild); });
    const z0 = $('main').querySelector('.zt .ph'); if (z0) z0.parentNode.insertBefore(mk('b', 'sl', GEMT(seif) + ' '), z0);
    CUR_VLAY = await vilnaFetch(W, siman); if (load.tok !== tok) return;
    renderVilna(); setTimeout(fit, 30);
    // notes pane: the se'if's notes in order
    const ns = []; COLS.forEach(c => U[c].forEach(u => u.ns.forEach(n => { if (!ns.includes(n)) ns.push(n); })));
    $('nlist').innerHTML = ns.map(n => NOTES[n] ? '<div class="nn" data-n="' + n + '"><b>' + nlab(n) + '.</b> ' + NOTES[n] + '</div>' : '').join('') || '<p class="muted">No notes on this se’if.</p>';
    $('nlist').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    $('nlist').querySelectorAll('.nn').forEach(n => n.onclick = e => { if (e.target.closest('a')) return; for (const c of COLS) { const v = U[c].find(w => w.ns.includes(n.dataset.n)); if (v) { $('pop').dataset.min = ''; return select(c, v.i); } } });
    last = { s: 0, m: 0, h: 0, z: 0, c: 0, b: 0, t: 0 };
    if (keep == null) $('pop').dataset.min = '1';
    if (VIEW !== 'daf') trGo(trWant());
    const c0 = DSIDE === 'mb' && W !== 'mb' && U.c.length ? 'c' : DSIDE === 'mb' && U.m.length ? 'm' : U.s.length ? 's' : COLS.find(c => U[c].length);
    if (c0) select(c0, keep === 'end' ? U[c0].length - 1 : 0, { scroll: false });
    window.scrollTo({ top: 0 }); const pgEl = document.querySelector('.page'); if (VIEW === 'split') pgEl.scrollTop = 0;
  }
  async function turn(d, keep) {
    const k = SEIFS.indexOf(seif) + d;
    if (SEIFS[k] != null) return load(siman, SEIFS[k], keep);
    let s2 = siman + d; while (s2 >= 1 && s2 <= LAST && lacks(W, s2)) s2 += d; if (s2 < 1 || s2 > LAST) return;
    return load(s2, d > 0 ? 0 : 'last', keep);
  }

  /* ---------- mouse, trackpad, touch, keyboard ---------- */
  document.addEventListener('click', e => {
    const m = e.target.closest && e.target.closest('.mkr');
    if (m) { e.stopPropagation(); const c = m.dataset.c || (m.classList.contains('m') ? 'm' : m.classList.contains('h') ? 'h' : 'z'); if (c === 'c' || c === 'b' || c === 't') { const v = blkU(c, +m.dataset.k)[0]; if (v) { $('pop').dataset.min = ''; select(c, v.i); } return; } const c0 = m.classList.contains('m') ? 'm' : m.classList.contains('h') ? 'h' : 'z'; const v = c === 'h' ? U.h.find(w => w.star === +m.dataset.k) : blkU(c, c === 'z' ? m.dataset.k : +m.dataset.k)[0]; if (v) { $('pop').dataset.min = ''; select(c, v.i); } return; }
    const k = e.target.closest && e.target.closest('.skn'); if (k && k.dataset.bt) { const v = blkU(k.dataset.bt, +k.dataset.n)[0]; if (v) { $('pop').dataset.min = ''; select(k.dataset.bt, v.i); } return; } if (k) { const v = blkU('m', +k.dataset.sk)[0]; if (v) { $('pop').dataset.min = ''; select('m', v.i); } return; }
    const p = e.target.closest && e.target.closest('.ph'); if (p && window.PinFix && PinFix.justZoomed()) return;   // the tap that ends a pinch is not a choice of phrase
    if (p) { $('pop').dataset.min = ''; select(p.dataset.c, +p.dataset.i, { scroll: false }); }
  });
  document.addEventListener('focusin', e => { const c = e.target.closest && e.target.closest('[data-c]'); if (c && !c.classList.contains('ph') && c.dataset.c !== cur.col) toCol(c.dataset.c); });
  let wx = 0, wt = 0, lock = 0;
  /* double-tap a word: its column (the Shulchan Aruch, or the column of the commentary it stands in) grows to the width of the screen; double-tap again: back */
  function colZoom(p) {
    const mn = $('main'), bodyEl = document.querySelector('.mbpage .body');
    const box = el => {
      const ln = el.closest('.vline');
      if (ln) { const r0 = ln.getBoundingClientRect(), c = [...ln.classList].find(x => /^v-/.test(x)); let L = r0.left, R = r0.right;
        if (c) document.querySelectorAll('.vline.' + c).forEach(v => { const r = v.getBoundingClientRect(); if (Math.abs(r.top - r0.top) < r0.height * 5 && r.right > r0.left && r.left < r0.right) { L = Math.min(L, r.left); R = Math.max(R, r.right); } });
        return { left: L, width: R - L }; }
      const ct = el.closest('.sat,.cm') || el, r = ct.getBoundingClientRect(), cs = getComputedStyle(ct), cc = parseInt(cs.columnCount) || 1;
      if (cc < 2) return { left: r.left, width: r.width };
      const gap = parseFloat(cs.columnGap) || 16, w = (r.width - gap * (cc - 1)) / cc, pr = el.getBoundingClientRect();
      const i = Math.max(0, Math.min(cc - 1, Math.floor((pr.left - r.left) / (w + gap)))); return { left: r.left + i * (w + gap), width: w };
    };
    if (CZ) {
      mn.style.zoom = CZ.base; document.body.classList.remove('colzoom'); CZ = null; if (bodyEl) bodyEl.scrollLeft = 0;
      requestAnimationFrame(() => { if (p && p.isConnected) window.scrollBy(0, p.getBoundingClientRect().top - innerHeight * .35); });
      return;
    }
    if (!p || !bodyEl) return;
    const bw = bodyEl.getBoundingClientRect().width, b = box(p), k = Math.min(4, (bw - 24) / b.width);
    if (k < 1.08) return;
    CZ = { base: mn.style.zoom || '', w: innerWidth };
    document.body.classList.add('colzoom');
    mn.style.zoom = ((parseFloat(CZ.base) || 1) * k).toFixed(4);
    const place = () => { const r = box(p), br = bodyEl.getBoundingClientRect(), zb = parseFloat(bodyEl.style.zoom) || 1; bodyEl.scrollBy({ left: (r.left - br.left - 12) / zb }); const q = p.getBoundingClientRect(); if (q.top < 60 || q.bottom > innerHeight - 60) p.scrollIntoView({ block: 'center', inline: 'nearest' }); };
    requestAnimationFrame(place); setTimeout(place, 250); setTimeout(place, 650);   // again once the two-column commentary has settled at its new width
  }
  let tap0 = { t: 0, x: 0, y: 0, p: null }; const phOf0 = t => t.closest && t.closest('.ph');
  document.addEventListener('click', e => {
    // a second tap soon after, near the first, is a double tap — even when it lands on the translation sheet the first tap opened
    const now = Date.now(), dbl = now - tap0.t < 500 && Math.hypot(e.clientX - tap0.x, e.clientY - tap0.y) < 40;
    if (dbl && (tap0.p || CZ)) {
      e.stopImmediatePropagation(); e.preventDefault(); const p = tap0.p && tap0.p.isConnected ? tap0.p : phOf0(e.target); tap0.t = 0;
      const pop = $('pop'); pop.hidden = true; document.body.classList.remove('popopen');
      colZoom(p); return;
    }
    if (e.target.closest && e.target.closest('#pop,#side,#dock,header,#ctl,#phnav,#sh3m,#sh3v,#sh3bar,#wtabs,a,button,select,.mkr')) { tap0.t = 0; return; }
    tap0 = { t: now, x: e.clientX, y: e.clientY, p: phOf0(e.target) };
  }, true);
  window.addEventListener('wheel', e => {
    if (e.target.closest?.('#sh3bar,#sh3m') || CZ || e.ctrlKey) return;   // a zoomed column scrolls sideways; a trackpad pinch is not a swipe
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return;
    const now = Date.now(); if (now < lock) return; if (now - wt > 250) wx = 0; wt = now; wx += e.deltaX;
    if (Math.abs(wx) > 90) { turn(wx > 0 ? 1 : -1); wx = 0; lock = now + 900; }
  }, { passive: true });
  let tx = null, ty = 0;
  window.addEventListener('touchstart', e => { tx = e.target.closest?.('#sh3bar,#sh3m') ? null : e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', e => { if (tx == null || CZ) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('keydown', e => {
    if (e.target.closest?.('#sh3bar,#sh3m,.sh3btn') || $('sh3m')?.hidden === false) return;
    if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const help = $('help');
    if (help.classList.contains('on')) { if (e.key === 'Escape' || e.key === '?') help.classList.remove('on'); return; }
    if (e.key === 'Escape') { const sd = $('side'); if (sd && sd.classList.contains('on')) sideOff(); else $('pmin').click(); e.preventDefault(); return; }
    const k = e.key; let used = true;
    if (/^(Arrow|Tab|Home|End|Enter| )/.test(k) || /^[1-6]$/.test(k)) $('pop').dataset.min = '';
    if (k === 'ArrowLeft') move(1);
    else if (k === 'ArrowRight') move(-1);
    else if (k === 'ArrowDown') moveBlk(1);
    else if (k === 'ArrowUp') moveBlk(-1);
    else if (k === 'Tab') { const order = COLS.filter(c => U[c].length); toCol(order[(order.indexOf(cur.col) + (e.shiftKey ? order.length - 1 : 1)) % order.length]); }
    else if (/^[1-6]$/.test(k)) { const KM = W === 'mb' ? 'smhzbt' : 'sc'; if (KM[+k - 1]) toCol(KM[+k - 1]); }
    else if (k === ']' || k === 'PageDown') turn(1);
    else if (k === '[' || k === 'PageUp') turn(-1);
    else if (k === 'Home') select(cur.col, 0);
    else if (k === 'End') select(cur.col, U[cur.col].length - 1);
    else if (k === 'e' || k === 'E') $('inter').click();
    else if (k === 'f' || k === 'F') $('font').click();
    else if (k === 'w' || k === 'W') $('reflow').click();
    else if (k === 'k' || k === 'K') $('cnik').click();

    else if (k === 'n' || k === 'N') $('nik').click();
    else if (k === 'c' || k === 'C') { SHOW.com = SHOW.com ? 0 : 1; store.set('akiva:mb:popshow', JSON.stringify(SHOW)); bubble(curU()); }
    else if (k === 'i' || k === 'I') setView(VIEW === 'tr' ? 'daf' : 'tr');
    else if (k === 's' || k === 'S') setView(VIEW === 'split' ? 'daf' : 'split');
    else if (k === 'd' || k === 'D') setView('daf');
    else if (k === '+' || k === '=') size(1);
    else if (k === '-' || k === '_') size(-1);
    else if (k === '?') help.classList.add('on');
    else if (k === 'Enter' || k === ' ') select(cur.col, cur.i);
    else used = false;
    if (used) e.preventDefault();
  });

  /* ---------- controls ---------- */
  /* the work switch and its labels */
  $('wk').value = W; $('wk').onchange = () => { location.href = 'mb.html' + ($('wk').value === 'mb' ? '' : '?w=' + $('wk').value) + '#' + siman + ':' + seif; };
  $('ttl').textContent = 'Shulchan Aruch · ' + WK[W].n; document.title = 'Shulchan Aruch · ' + WK[W].n + ' — tzuras hadaf | Shas & Halachah Library';
  $('panew').textContent = WK[W].n; $('dsidew').textContent = noNik(WK[W].he);
  $('back').href = './#/read/' + SEC + '/' + W + '/1';
  if (W !== 'mb') { const o = { s: 'Shulchan Aruch', c: WK[W].n }; document.querySelectorAll('#help kbd').forEach(k => { if (k.textContent === '3' || k.textContent === '4') k.remove(); }); }
  const simSel = $('siman');
  for (let n = 1; n <= LAST; n++) { const o = new Option('סימן ' + lett(n) + ' · ' + n + (lacks(W, n) ? ' — not in ' + WK[W].n : ''), n); if (lacks(W, n)) o.style.color = '#999'; simSel.appendChild(o); }
  simSel.onchange = () => { load(+simSel.value, 0); simSel.blur(); };
  $('seif').onchange = () => { load(siman, +$('seif').value); $('seif').blur(); };
  $('pp').onclick = () => move(-1); $('np').onclick = () => move(1);
  $('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
  const refresh = () => { document.querySelectorAll('#mflow .ph').forEach(e => { const c = e.dataset.c, h = e.firstChild, v = h.dataset.v; h.innerHTML = c === 's' ? (snik() ? v : noNik(v)) : cites(cnik() ? v : noNik(v)); }); renderVilna(); fit(); bubble(curU()); };
  const tog = (id, cls, k, on) => { const b = $(id), set = v => { document.body.classList.toggle(cls, on ? v : !v); b.setAttribute('aria-pressed', v); store.set(k, v ? '1' : '0'); };
    set(store.get(k, on ? '0' : '1') === '1'); b.onclick = () => { set(b.getAttribute('aria-pressed') !== 'true'); refresh(); const u = curU(); u && u.el.scrollIntoView({ block: 'center' }); }; };
  tog('inter', 'inter', 'akiva:mb:inter', true);
  if (store.get('akiva:mb:rashifont2', null) === null) store.set('akiva:mb:rashifont2', '0'); tog('font', 'plainfont', 'akiva:mb:rashifont2', false);   // square vocalized type by default, as in the Oz Vehadar
  tog('reflow', 'reflow', 'akiva:mb:reflow', true); $('reflow').addEventListener('click', fit);
  if (store.get('akiva:mb:bubble', null) === null) store.set('akiva:mb:bubble', '1');
  store.set('akiva:mb:bubble', '1');   // the pop-up is the only display now (the bottom bar is gone)
  tog('bubb', 'bub', 'akiva:mb:bubble', true);
  tog('nik', 'nonik', 'akiva:mb:nonik', true);
  if (store.get('akiva:mb:cnik2', null) === null) store.set('akiva:mb:cnik2', '1'); tog('cnik', 'cnik', 'akiva:mb:cnik2', true);
  tog('btb', 'nobt', 'akiva:mb:nobt', true); if (W !== 'mb') $('btb').hidden = true;
  trf().addEventListener('load', trHook);
  const root = document.documentElement;
  const setP = p => { p = Math.max(.2, Math.min(.8, p)); root.style.setProperty('--pf', p + 'fr'); root.style.setProperty('--tf', (1 - p) + 'fr'); return p; };
  let SP = setP(+store.get('akiva:mb:splitp', .5));
  let SDIR = store.get('akiva:mb:splitdir', 'auto');
  const stacked = () => SDIR === 'stack' || (SDIR === 'auto' && innerWidth < 900 && innerHeight > innerWidth);
  const applyDir = () => { const st = stacked(); document.body.classList.toggle('stack', st); $('sdir').textContent = st ? '⇆' : '⇅'; $('sdir').title = st ? 'Side by side' : 'Stacked (page on top)'; };
  applyDir();
  $('sdir').onclick = () => { SDIR = stacked() ? 'side' : 'stack'; store.set('akiva:mb:splitdir', SDIR); applyDir(); setTimeout(() => bubble(curU()), 120); };
  window.addEventListener('resize', () => { if (SDIR === 'auto') applyDir(); });
  if (store.get('akiva:mb:swap', '0') === '1') document.body.classList.add('swap');
  $('sswap').onclick = () => { const on = document.body.classList.toggle('swap'); store.set('akiva:mb:swap', on ? '1' : '0'); setTimeout(() => bubble(curU()), 120); };
  if (innerHeight < 500 && store.get('akiva:mb:nsmall', null) === null) document.body.classList.add('nsmall');
  const NB = +store.get('akiva:mb:notesh', 0); if (NB) $('npane').style.flexBasis = NB + 'px';
  function drag(el, mv0, done) { el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); document.body.classList.add('dragging');
    const mv = ev => mv0(ev), up = () => { el.removeEventListener('pointermove', mv); document.body.classList.remove('dragging'); done(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); }); }
  drag($('vsplit'), e => { const r = document.querySelector('main').getBoundingClientRect(); const sw = document.body.classList.contains('swap'); SP = setP(document.body.classList.contains('stack') ? (sw ? r.bottom - e.clientY : e.clientY - r.top) / r.height : (sw ? e.clientX - r.left : r.right - e.clientX) / r.width); },
    () => { store.set('akiva:mb:splitp', SP); bubble(curU()); });
  drag($('hsplit'), e => { const r = $('trcol').getBoundingClientRect(); const b = Math.max(44, Math.min(r.height - 120, r.bottom - e.clientY)); $('npane').style.flexBasis = b + 'px'; document.body.classList.remove('nsmall'); },
    () => store.set('akiva:mb:notesh', parseInt($('npane').style.flexBasis) || 0));
  if (store.get('akiva:mb:nsmall', '0') === '1') document.body.classList.add('nsmall');
  $('ntog').onclick = () => { const on = document.body.classList.toggle('nsmall'); store.set('akiva:mb:nsmall', on ? '1' : '0'); };
  document.querySelectorAll('.seg3 button').forEach(b => b.onclick = () => setView(b.dataset.view));
  document.querySelectorAll('#dside button').forEach(b => b.onclick = () => setDside(b.dataset.d)); setDside(DSIDE);
  paneBtns(); document.querySelectorAll('#pane button').forEach(b => b.onclick = () => { PANE = b.dataset.p; store.set(KP + 'pane', PANE); paneBtns(); trGo(trWant()); const u = curU(); if (u) trSync(u); });
  setView(VIEW);
  $('menu').onclick = () => { const h = document.querySelector('header'); h.classList.toggle('open'); $('menu').setAttribute('aria-expanded', h.classList.contains('open')); document.documentElement.style.setProperty('--hdr', h.offsetHeight + 'px'); };
  window.addEventListener('resize', () => document.documentElement.style.setProperty('--hdr', document.querySelector('header').offsetHeight + 'px'));
  const FONTS = [['frank', 'Frank Ruhl', '"Frank Ruhl Libre","Noto Serif Hebrew",serif', 'Frank+Ruhl+Libre:wght@400;500;700'], ['david', 'David', '"David Libre","David","Noto Serif Hebrew",serif', 'David+Libre:wght@400;500;700'], ['noto', 'Noto Serif Hebrew', '"Noto Serif Hebrew","Frank Ruhl Libre",serif', 'Noto+Serif+Hebrew:wght@400;500;700'], ['rashi', 'Rashi script', '"Noto Rashi Hebrew","Frank Ruhl Libre",serif', 'Noto+Rashi+Hebrew:wght@400;500;700'], ['heebo', 'Heebo (sans)', '"Heebo","Noto Sans Hebrew",sans-serif', 'Heebo:wght@400;500;700'], ['rubik', 'Rubik (sans)', '"Rubik","Noto Sans Hebrew",sans-serif', 'Rubik:wght@400;500;700']];
  const fsel = $('hefont'); FONTS.forEach(f => fsel.appendChild(new Option(f[1], f[0])));
  const setFont = id => { const f = FONTS.find(x => x[0] === id) || FONTS[0]; if (!document.querySelector('link[data-f="' + f[0] + '"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.f = f[0]; l.href = 'https://fonts.googleapis.com/css2?family=' + f[3] + '&display=swap'; document.head.appendChild(l); }
    document.documentElement.style.setProperty('--he', f[2]); fsel.value = f[0]; store.set('akiva:hefont', f[0]); };
  setFont(store.get('akiva:hefont', 'frank')); fsel.onchange = () => { setFont(fsel.value); fsel.blur(); };
  let pfs = +store.get('akiva:daf:pfs', 1); const psize = d => { pfs = Math.max(.8, Math.min(1.6, Math.round((pfs + d) * 10) / 10)); $('pop').style.setProperty('--pfs', pfs); store.set('akiva:daf:pfs', pfs); };
  psize(0); $('psm').onclick = () => { psize(-.1); bubble(curU()); }; $('pbg').onclick = () => { psize(.1); bubble(curU()); };
  const dockH = () => document.documentElement.style.setProperty('--dockh', $('dock').offsetHeight + 'px');
  new ResizeObserver(dockH).observe($('dock')); window.addEventListener('orientationchange', () => setTimeout(() => bubble(curU()), 300));
  $('pgear').onclick = () => { const p = $('pset'); p.hidden = !p.hidden; if (!p.hidden) popSet(); };
  $('bubb').addEventListener('click', () => { $('pop').dataset.min = ''; select(cur.col, cur.i, { scroll: false }); });
  /* ▲▼ on the right side, as on the Gemara Tzuras HaDaf: phrase to phrase on a touch screen, with a mouse or a trackpad; ✕ closes the pop-up, ⤢ widens it */
  { const nav = mk('div', '', '<button id="phx" title="Close the pop-up" aria-label="Close the pop-up">✕</button><button id="phup" title="Previous phrase (→)" aria-label="Previous phrase">▲</button><button id="phbig" title="Expand the pop-up to the page" aria-label="Expand the pop-up">⤢</button><button id="phdn" title="Next phrase (←)" aria-label="Next phrase">▼</button>'); nav.id = 'phnav'; document.body.appendChild(nav);
    $('phup').onclick = () => { $('pop').dataset.min = ''; move(-1); }; $('phdn').onclick = () => { $('pop').dataset.min = ''; move(1); };
    $('phx').onclick = () => { $('pop').dataset.min = '1'; bubble(curU()); };
    $('phbig').onclick = () => { const p = $('pop'); p.dataset.min = ''; p.classList.toggle('big'); $('phbig').textContent = p.classList.contains('big') ? '⤡' : '⤢'; bubble(curU()); };
    // middle of the right side of what is on screen, the same size however far the page is zoomed
    const place = () => { const V = window.visualViewport; if (!V) return; const k = 1 / V.scale;
      nav.style.left = (V.offsetLeft + V.width - 58 * k) + 'px'; nav.style.top = (V.offsetTop + V.height / 2 - 100 * k) + 'px'; nav.style.transform = 'scale(' + k.toFixed(4) + ')'; };
    place(); if (window.visualViewport) { visualViewport.addEventListener('resize', place); visualViewport.addEventListener('scroll', place); }
    window.addEventListener('scroll', place, { passive: true });
    let vt; if (window.visualViewport) visualViewport.addEventListener('resize', () => { clearTimeout(vt); vt = setTimeout(() => { if (!$('pop').hidden) bubble(curU()); }, 250); }); }
  $('pmin').onclick = () => { $('pop').dataset.min = '1'; $('pop').hidden = true; document.body.classList.remove('popopen'); };
  $('pbig').onclick = () => { $('pop').classList.toggle('big'); bubble(curU()); };
  window.addEventListener('resize', () => setTimeout(() => bubble(curU()), 120));
  // A narrow screen (a phone, or a tablet held upright) keeps the page layout: lay it out at a full page width and scale it to fit; pinch to zoom in. Reflow (W) runs the text in one column instead.
  function fit() {
    // The page keeps the printed proportions at every size: it is laid out at one page width and scaled to fit (pinch to zoom in). Reflow (W) runs the text in one column instead.
    const bd = document.querySelector('.mbpage .body'), t = document.querySelector('.mbpage .top'); if (!bd) return;
    if (CZ && CZ.w === innerWidth) return;   // a double-tapped column stays zoomed until the window itself changes size
    bd.style.zoom = ''; bd.style.width = ''; if (t) t.style.zoom = '';
    CZ = null; document.body.classList.remove('colzoom'); const mn0 = $('main'); if (mn0) mn0.style.zoom = '';
    document.body.classList.toggle('narrowpg', document.querySelector('.page').clientWidth < 720);
    if (document.body.classList.contains('reflow') || (VIEW === 'split' && DSIDE !== 'all')) { balance(); return; }
    const DW = 1000, avail = bd.clientWidth, z = Math.min(avail / DW, 1.3);
    bd.style.width = DW + 'px'; bd.style.zoom = z.toFixed(4); if (t) t.style.zoom = Math.max(Math.min(z, 1), 0.6).toFixed(3);
    balance();
  }
  let fz; new ResizeObserver(() => { clearTimeout(fz); fz = setTimeout(fit, 60); }).observe(document.querySelector('.page'));
  let fs = +store.get('akiva:mb:fs', 24);
  const size = d => { fs = Math.max(12, Math.min(48, fs + d)); root.style.setProperty('--fs', fs + 'px'); root.style.setProperty('--cfs', Math.round(fs * .66) + 'px'); store.set('akiva:mb:fs', fs); setTimeout(() => bubble(curU()), 50); };
  const ZS = [75, 85, 100, 115, 130, 150, 175, 200], zs = $('zoom'); ZS.forEach(z => zs.appendChild(new Option(z + '%', z)));
  zs.value = ZS.reduce((a, z) => Math.abs(z - fs / 24 * 100) < Math.abs(a - fs / 24 * 100) ? z : a, 100);
  zs.onchange = () => { fs = Math.round(24 * zs.value / 100); size(0); zs.blur(); };
  size(0); $('smaller').onclick = () => size(-1); $('bigger').onclick = () => size(1);
  const th = store.get('akiva:theme', 'light'); document.documentElement.dataset.theme = th;
  $('theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('akiva:theme', t); };
  $('hbtn').onclick = () => $('help').classList.add('on'); $('hclose').onclick = () => $('help').classList.remove('on');
  $('help').onclick = e => { if (e.target.id === 'help') $('help').classList.remove('on'); };
  const fromHash = () => { const m = location.hash.slice(1).match(/^(\d+)(?::(\d+))?/); return m ? [+m[1], +(m[2] || 0)] : null; };
  window.addEventListener('hashchange', () => { const h = fromHash(); if (h && (h[0] !== siman || h[1] !== seif)) load(h[0], h[1]); });
  const h0 = fromHash() || (store.get(KP + 'pos', '1:1').split(':').map(Number));
  load(h0[0], h0[1]);
})();

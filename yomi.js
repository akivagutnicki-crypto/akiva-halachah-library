/* Today's Learning (yomi.html#YYYY-MM-DD): the day's Daf Yomi, Dirshu Amud HaYomi, Dirshu Daf HaYomi B'Halacha
   (Mishnah Berurah) and AishDas Arukh HaShulchan Yomi, each opening in the interlinear page or the Tzuras HaDaf,
   with the day's shiurim. The schedule (data/yomi.json.gz) was calculated with Hebcal's learning calendars for
   2025–2033: [civil-day index from start] → [Hebrew date en, he, daf yomi, amud yomi, MB reading, AH reading]. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  try { const t = localStorage.getItem('akiva:theme'); const v = t && t[0] === '"' ? JSON.parse(t) : t; if (v === 'dark') document.documentElement.dataset.theme = 'dark'; } catch (e) {}
  async function gz(u) {
    for (let k = 0; k < 3; k++) {
      try { const r = await fetch(u); if (!r.ok) return null; const b = new Uint8Array(await r.clone().arrayBuffer());
        return b[0] === 0x1f && b[1] === 0x8b ? await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json() : await r.json(); }
      catch (e) { await new Promise(z => setTimeout(z, 400 * (k + 1))); }
    }
    return null;
  }
  // Hebcal's masechta names → the library's masechtos
  const MAS = { 'Berachot': ['berakhot', 'Berachos', 'ברכות', 'Berakhot'], 'Shabbat': ['shabbat', 'Shabbos', 'שבת', 'Shabbat'], 'Eruvin': ['eruvin', 'Eruvin', 'עירובין', 'Eruvin'], 'Pesachim': ['pesachim', 'Pesachim', 'פסחים', 'Pesachim'],
    'Shekalim': ['jerusalem-talmud-shekalim', 'Shekalim', 'שקלים', '', 1], 'Yoma': ['yoma', 'Yoma', 'יומא', 'Yoma'], 'Sukkah': ['sukkah', 'Sukkah', 'סוכה', 'Sukkah'], 'Beitzah': ['beitzah', 'Beitzah', 'ביצה', 'Beitzah'],
    'Rosh Hashana': ['rosh-hashanah', 'Rosh Hashanah', 'ראש השנה', 'Rosh Hashanah'], 'Taanit': ['taanit', 'Taanis', 'תענית', 'Taanit'], 'Megillah': ['megillah', 'Megillah', 'מגילה', 'Megillah'], 'Moed Katan': ['moed-katan', 'Moed Katan', 'מועד קטן', 'Moed Katan'],
    'Chagigah': ['chagigah', 'Chagigah', 'חגיגה', 'Chagigah'], 'Yevamot': ['yevamot', 'Yevamos', 'יבמות', 'Yevamot'], 'Ketubot': ['ketubot', 'Kesubos', 'כתובות', 'Ketubot'], 'Nedarim': ['nedarim', 'Nedarim', 'נדרים', 'Nedarim'],
    'Nazir': ['nazir', 'Nazir', 'נזיר', 'Nazir'], 'Sotah': ['sotah', 'Sotah', 'סוטה', 'Sotah'], 'Gitin': ['gittin', 'Gittin', 'גיטין', 'Gittin'], 'Kiddushin': ['kiddushin', 'Kiddushin', 'קידושין', 'Kiddushin'],
    'Baba Kamma': ['bava-kamma', 'Bava Kamma', 'בבא קמא', 'Bava Kamma'], 'Baba Metzia': ['bava-metzia', 'Bava Metzia', 'בבא מציעא', 'Bava Metzia'], 'Baba Batra': ['bava-batra', 'Bava Basra', 'בבא בתרא', 'Bava Batra'],
    'Sanhedrin': ['sanhedrin', 'Sanhedrin', 'סנהדרין', 'Sanhedrin'], 'Makkot': ['makkot', 'Makkos', 'מכות', 'Makkot'], 'Shevuot': ['shevuot', 'Shevuos', 'שבועות', 'Shevuot'], 'Avodah Zarah': ['avodah-zarah', 'Avodah Zarah', 'עבודה זרה', 'Avodah Zarah'],
    'Horayot': ['horayot', 'Horayos', 'הוריות', 'Horayot'], 'Zevachim': ['zevachim', 'Zevachim', 'זבחים', 'Zevachim'], 'Menachot': ['menachot', 'Menachos', 'מנחות', 'Menachot'], 'Chullin': ['chullin', 'Chullin', 'חולין', 'Chullin'],
    'Bechorot': ['bekhorot', 'Bechoros', 'בכורות', 'Bekhorot'], 'Arachin': ['arakhin', 'Arachin', 'ערכין', 'Arakhin'], 'Temurah': ['temurah', 'Temurah', 'תמורה', 'Temurah'], 'Keritot': ['keritot', 'Kerisos', 'כריתות', 'Keritot'],
    'Meilah': ['meilah', "Me'ilah", 'מעילה', 'Meilah'], 'Kinnim': ['', 'Kinnim', 'קינים', ''], 'Tamid': ['tamid', 'Tamid', 'תמיד', 'Tamid'], 'Midot': ['', 'Middos', 'מדות', ''], 'Niddah': ['niddah', 'Niddah', 'נדה', 'Niddah'] };
  const HEN = n => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], h = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
    return (h[Math.floor(n / 100)] + t[Math.floor(n % 100 / 10)] + o[n % 10]).replace('יה', 'טו').replace('יו', 'טז'); };
  const MB_ENDS = [127, 241, 344, 428, 529, 697], mbVol = si => MB_ENDS.findIndex(e => si <= e) + 1;
  const AHSEC = { 'Orach Chaim': ['oc', 'o', 'Orach Chaim'], "Yoreh De'ah": ['yd', 'y', "Yoreh De'ah"], 'Yoreh Deah': ['yd', 'y', "Yoreh De'ah"], 'Even HaEzer': ['eh', 'e', 'Even HaEzer'], 'Choshen Mishpat': ['cm', 'c', 'Choshen Mishpat'] };

  let Y = null, MBS = null, AHS = null, idx = 0, todayIdx = 0;
  const ymd = i => { const d = new Date(Date.UTC(2025, 0, 1) + i * 864e5); return d.toISOString().slice(0, 10); };
  const idxOf = s => Math.round((Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - Date.UTC(2025, 0, 1)) / 864e5);
  function localToday() { const n = new Date(); return Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2025, 0, 1)) / 864e5); }

  const card = (k, he, body) => `<section class="card"><div class="k"><span>${k}</span><bdi class="he" dir="rtl" lang="he">${he}</bdi></div>${body}</section>`;
  const shiurBtn = (attrs) => `<button type="button" class="sh" ${attrs}>🎧 Shiurim</button>`;
  function gemCard(kind, he, e, amud) {
    if (!e) return card(kind, he, '<p class="none">No reading on this day.</p>');
    const M = MAS[e[0]] || ['', e[0], '', ''], [slug, name, hn, book, yer] = M;
    const a = amud ? String(e[1]) : e[1] + 'a', num = parseInt(a), side = a.slice(-1);
    const label = name + ' ' + (amud ? num + side : num), heLabel = hn + ' ' + HEN(num) + (amud ? (side === 'a' ? '.' : ':') : '');
    let go = '';
    if (slug && !yer) go = `<a class="main" href="./#/elucidated/${slug}/${a}">Interlinear</a><a href="daf.html?m=${slug}#${a}"><span class="he">צורת הדף</span></a>` + shiurBtn(`data-daf="${slug}" data-book="${esc(book)}" data-a="${a}" data-label="${esc(label)}"`);
    else if (slug) go = `<a class="main" href="./#/elucidated/${slug}">Interlinear</a>`;
    return card(kind, he, `<div class="what">${esc(label)}<bdi class="hw" dir="rtl" lang="he">${heLabel}</bdi></div>` + (yer ? '<div class="sub">Shekalim is learned from the Yerushalmi.</div>' : !slug ? '<div class="sub">This masechta is not in the library yet.</div>' : '') + `<div class="go">${go}</div>`);
  }
  function mbCard(r) {
    const he = 'דף היומי בהלכה';
    if (!r) return card('Daf HaYomi B\'Halacha · Dirshu', he, '<p class="none">No reading on this day.</p>');
    const [b, e, page, review] = r, [si, se] = b.split(':').map(Number), vol = mbVol(si);
    const rng = 'Mishnah Berurah ' + b + (e ? '–' + (e.split(':')[0] == si ? e.split(':')[1] : e) : '');
    const audio = (MBS || []).filter(x => /dirshu/i.test(x[2]) && new RegExp('^MB\\s*' + vol + '\\s+' + page + '\\b', 'i').test(x[0]));
    const play = audio.slice(0, 2).map(x => `<button type="button" class="play shp-listen" data-src="${esc(x[3])}" data-sht="${esc(x[0] + ' — ' + x[1])}">▶ ${esc(x[1].replace(/^Rabbi\s+/, 'R\' ').split(',')[0])}</button>`).join('');
    return card('Daf HaYomi B\'Halacha · Dirshu', he, `<div class="what">${esc(rng)}<bdi class="hw" dir="rtl" lang="he">משנה ברורה ${HEN(si)}${se ? ' ' + HEN(se) : ''}</bdi></div><div class="sub">Volume ${vol}, page ${esc(page)}${review ? ' · <span class="rev">Review day</span>' : ''}</div>` +
      `<div class="go"><a class="main" href="./#/read/oc/mb/${si}${se ? '/s' + se : ''}">Interlinear</a><a href="mb.html#${si}${se ? ':' + se : ''}"><span class="he">צורת הדף</span></a>${play}${shiurBtn(`data-sec="oc" data-si="${si}" data-w="mb"`)}</div>`);
  }
  function ahCard(r) {
    const he = 'ערוך השולחן היומי';
    if (!r) return card('Arukh HaShulchan Yomi · AishDas', he, '<p class="none">No reading on this day.</p>');
    const [sec, s, secName] = AHSEC[r[0]] || ['', '', r[0]], m = String(r[1]).match(/^(\d+)\.(\d+)/), si = m ? +m[1] : +r[1], se = m ? +m[2] : 0;
    const shown = secName + ' ' + String(r[1]).replace(/\./g, ':');
    // the recording whose day covers this se'if (the AishDas recordings follow their first cycle's division of the days)
    const cand = (AHS && AHS.e || []).filter(x => x[1] === s && x[2].includes(si) && (x[2][0] < si || !se || (x[4] || 1) <= se));
    const day = cand.length ? cand[cand.length - 1] : null;
    const play = day ? `<button type="button" class="play shp-listen" data-src="${esc(AHS.base + day[3] + '.mp3')}" data-sht="Arukh HaShulchan Yomi, Day ${esc(day[0])} — Rabbi Yosef Gavriel Bechhofer">▶ Rabbi Bechhofer</button>` : '';
    return card('Arukh HaShulchan Yomi · AishDas', he, `<div class="what">${esc(shown)}<bdi class="hw" dir="rtl" lang="he">ערוך השולחן ${HEN(si)}${se ? ' ' + HEN(se) : ''}</bdi></div>` +
      `<div class="go"><a class="main" href="./#/read/${sec}/ah/${si}${se ? '/s' + se : ''}">Interlinear</a>${sec === 'oc' ? `<a href="mb.html?w=ah#${si}${se ? ':' + se : ''}"><span class="he">צורת הדף</span></a>` : ''}${play}${shiurBtn(`data-sec="${sec}" data-si="${si}" data-w="ah"`)}</div>`);
  }
  function show(i) {
    if (!Y) return;
    idx = Math.max(0, Math.min(Y.d.length - 1, i));
    const row = Y.d[idx], date = new Date(Date.UTC(2025, 0, 1) + idx * 864e5);
    $('civ').textContent = date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
    $('heb').textContent = row[1]; $('pick').value = ymd(idx); $('today').hidden = idx === todayIdx;
    $('cards').innerHTML = gemCard('Daf Yomi', 'דף היומי', row[2], false) + gemCard('Amud HaYomi · Dirshu', 'עמוד היומי', row[3], true) + mbCard(row[4]) + ahCard(row[5]);
    const h = idx === todayIdx ? '' : '#' + ymd(idx); if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
  }
  $('prev').onclick = () => show(idx - 1); $('next').onclick = () => show(idx + 1); $('today').onclick = () => show(todayIdx);
  $('pick').onchange = () => { if ($('pick').value) show(idxOf($('pick').value)); };
  addEventListener('keydown', e => { if (e.target.closest('input')) return; if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.sh'); if (!b || !window.Shiurim3) return;
    if (b.dataset.daf) Shiurim3.openDaf(b.dataset.daf, b.dataset.book, b.dataset.a, b.dataset.label);
    else Shiurim3.open(b.dataset.sec, +b.dataset.si, b.dataset.w);
  });
  (async () => {
    const [y, m, a] = await Promise.all([gz('data/yomi.json.gz'), fetch('data/etb/shiurim/mb.json').then(r => r.json()).catch(() => null), fetch('data/etb/ahs_yomi.json').then(r => r.json()).catch(() => null)]);
    if (!y) { $('cards').innerHTML = '<p class="none">The schedule could not be loaded. Please try again.</p>'; return; }
    Y = y; MBS = m && m.s; AHS = a; todayIdx = localToday();
    const h = location.hash.slice(1); show(/^\d{4}-\d{2}-\d{2}$/.test(h) ? idxOf(h) : todayIdx);
  })();
  // opening the page again on another day goes to that day (unless a day was chosen in the address)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Y && !location.hash) { const t = localToday(); if (t !== todayIdx) { todayIdx = t; show(t); } } });
})();

/* Tzuras HaDaf — phrase by phrase, for the masechtos set up below (daf.html?m=<masechta>#<amud>).
   Gemara from the Elucidated Talmud (data/etb/<m>), Rashi and Tosafos from the bilingual editions (data/tos/rashi-<m>, tos-<m>), margins from data/daf/<m>.
   Every phrase is its own unit: hover/click/keys select one phrase and show its English, context and notes. */
(() => {
  let CZ = null;   // double-tap column zoom: { base } while a column is zoomed to the width of the screen
  // a page brought back from the browser's back-forward memory with nothing drawn is drawn again
  addEventListener('pageshow', e => { if (e.persisted && !document.querySelector('#daf .vline, #daf .ph, #daf p')) location.reload(); });
  const MAS = {"berakhot":{"n":"Berachos","he":"ברכות","t":"Berachos","a":["2a","64a"]},"shabbat":{"n":"Shabbos","he":"שבת","t":"Shabbos","a":["2a","157b"]},"eruvin":{"n":"Eruvin","he":"עירובין","t":"Eruvin","a":["2a","105a"]},"pesachim":{"n":"Pesachim","he":"פסחים","t":"Pesachim","a":["2a","121b"]},"rosh-hashanah":{"n":"Rosh Hashanah","he":"ראש השנה","t":"Rosh Hashanah","a":["2a","35a"]},"yoma":{"n":"Yoma","he":"יומא","t":"Yoma","a":["2a","88a"]},"sukkah":{"n":"Sukkah","he":"סוכה","t":"Sukkah","a":["2a","56b"]},"beitzah":{"n":"Beitzah","he":"ביצה","t":"Beitzah","a":["2a","40b"]},"taanit":{"n":"Taanis","he":"תענית","t":"Taanis","a":["2a","31a"]},"megillah":{"n":"Megillah","he":"מגילה","t":"Megillah","a":["2a","32a"]},"moed-katan":{"n":"Moed Katan","he":"מועד קטן","t":"Moed Katan","a":["2a","29a"]},"chagigah":{"n":"Chagigah","he":"חגיגה","t":"Chagigah","a":["2a","27a"]},"yevamot":{"n":"Yevamos","he":"יבמות","t":"Yevamos","a":["2a","122b"]},"ketubot":{"n":"Kesubos","he":"כתובות","t":"Kesubos","a":["2a","112b"]},"nedarim":{"n":"Nedarim","he":"נדרים","t":"Nedarim","a":["2a","91b"]},"nazir":{"n":"Nazir","he":"נזיר","t":"Nazir","a":["2a","66b"]},"sotah":{"n":"Sotah","he":"סוטה","t":"Sotah","a":["2a","49b"]},"gittin":{"n":"Gittin","he":"גיטין","t":"Gittin","a":["2a","90b"]},"kiddushin":{"n":"Kiddushin","he":"קִדּוּשִׁין","t":"Kiddushin","a":["2a","82b"]},"bava-kamma":{"n":"Bava Kamma","he":"בבא קמא","t":"Bava Kamma","a":["2a","119b"]},"bava-metzia":{"n":"Bava Metzia","he":"בבא מציעא","t":"Bava Metzia","a":["2a","119a"]},"bava-batra":{"n":"Bava Basra","he":"בבא בתרא","t":"Bava Basra","a":["2a","176b"]},"sanhedrin":{"n":"Sanhedrin","he":"סנהדרין","t":"Sanhedrin","a":["2a","113b"]},"makkot":{"n":"Makkos","he":"מכות","t":"Makkos","a":["2a","24b"]},"shevuot":{"n":"Shevuos","he":"שבועות","t":"Shevuos","a":["2a","49b"]},"avodah-zarah":{"n":"Avodah Zarah","he":"עבודה זרה","t":"Avodah Zarah","a":["2a","76b"]},"horayot":{"n":"Horayos","he":"הוריות","t":"Horayos","a":["2a","14a"]},"zevachim":{"n":"Zevachim","he":"זבחים","t":"Zevachim","a":["2a","120b"]},"menachot":{"n":"Menachos","he":"מנחות","t":"Menachos","a":["2a","110a"]},"chullin":{"n":"Chullin","he":"חולין","t":"Chullin","a":["2a","142a"]},"bekhorot":{"n":"Bechoros","he":"בכורות","t":"Bechoros","a":["2a","61a"]},"arakhin":{"n":"Arachin","he":"ערכין","t":"Arachin","a":["2a","34a"]},"temurah":{"n":"Temurah","he":"תְּמוּרָה","t":"Temurah","a":["2a","34a"]},"keritot":{"n":"Kerisos","he":"כריתות","t":"Kerisos","a":["2a","28b"]},"meilah":{"n":"Me'ilah","he":"מעילה","t":"Me'ilah","a":["2a","22a"]},"tamid":{"n":"Tamid","he":"תמיד","t":"Tamid","a":["25b","33b"]},"niddah":{"n":"Niddah","he":"נדה","t":"Niddah","a":["2a","73a"]}};   // every Bavli masechta in the Elucidated Talmud: first and last amud
  const qm = new URLSearchParams(location.search).get('m');
  const P = MAS[qm] ? qm : (MAS[(() => { try { return localStorage.getItem('akiva:daf:m'); } catch { return ''; } })()] ? localStorage.getItem('akiva:daf:m') : 'kiddushin');
  const M = MAS[P];
  try { localStorage.setItem('akiva:daf:m', P); } catch {}
  if (qm !== P) history.replaceState(null, '', '?m=' + P + location.hash);
  const AMUDIM = [];
  { const [f, l] = M.a, fd = parseInt(f, 10), ld = parseInt(l, 10); for (let d = fd; d <= ld; d++) { if (!(d === fd && f.endsWith('b'))) AMUDIM.push(d + 'a'); if (!(d === ld && l.endsWith('a'))) AMUDIM.push(d + 'b'); } }
  const COLS = ['g', 'r', 't'];
  const NAME = { g: 'Gemara', r: 'Rashi', t: 'Tosafos' };
  const HE = { g: 'גְּמָרָא', r: 'רַשִׁ״י', t: 'תּוֹסָפוֹת' };
  const KEY = 'akiva:daf:' + P;
  const $ = id => document.getElementById(id);
  const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

  let amud = null, U = { g: [], r: [], t: [] }, colEl = {}, cur = { col: 'g', i: 0 }, last = { g: 0, r: 0, t: 0 }, rev = {}, notes = { r: {}, t: {} };

  async function gz(url, tries = 3) {
    try {
      let r;   // a dropped connection or a busy server is tried again, so a page never stays empty
      for (let k = 0; ; k++) { try { r = await fetch(url); if (r.ok || r.status === 404 || k >= tries - 1) break; } catch (e) { if (k >= tries - 1) throw e; } await new Promise(z => setTimeout(z, 400 * (k + 1))); }
      if (!r.ok) return null;
      const buf = await r.arrayBuffer();
      const b = new Uint8Array(buf);
      if (b[0] === 0x1f && b[1] === 0x8b) return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      return JSON.parse(new TextDecoder().decode(buf));
    } catch { return null; }
  }
  const dafHe = a => { const n = parseInt(a, 10), g = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ'];
    let s = t[Math.floor(n / 10)] + g[n % 10]; s = s.replace('יה', 'טו').replace('יו', 'טז'); return 'דף ' + (s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳') + (a.endsWith('a') ? ' ע״א' : ' ע״ב'); };

  const noNik = t => (t || '').replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');
  function mk(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function phrase(col, host, u) {
    const e = mk('span', 'ph' + (u.dh ? ' dh' : ''));
    const gh = u.pk ? u.he.replace(/^(\S+)/, '<span class="pkw">$1</span>') : u.he;
    e.appendChild(mk('span', 'h', col === 'g' ? (document.body.classList.contains('nonik') ? noNik(gh) : gh) : cites(document.body.classList.contains('cnik') ? u.he : noNik(u.he))));
    if (col === 'g') e.firstChild.dataset.v = gh;
    e.appendChild(mk('span', 'gloss', u.en || ''));
    u.el = e; u.col = col; u.i = U[col].length; e.dataset.c = col; e.dataset.i = u.i;
    U[col].push(u); host.appendChild(e); host.appendChild(document.createTextNode(' '));
  }

  function buildGem(etb, host) {
    if (!etb) { host.appendChild(mk('div', 'empty', 'No Gemara for this amud.')); return; }
    const ps = PEREK.find(x => x[0] === amud), want = ps ? noNik(ps[1].split('—').pop().trim()).split(' ')[0] : null;
    let marked = false;
    let k = null;
    etb.d.forEach((s, b) => {
      if (s.k !== k && (s.k === 'MISHNAH' || s.k === 'GEMARA')) { host.appendChild(mk('span', 'lbl', s.k === 'MISHNAH' ? 'מַתְנִי׳' : 'גְּמָ׳')); k = s.k; }
      (s.ph || []).forEach((p, pi, arr) => phrase('g', host, { pk: want && !marked && s.k === 'MISHNAH' && noNik(p[0]).startsWith(want) ? (marked = true) : false, he: p[0], en: p[1], refs: p[2] || [], bgs: p[4] || [], blk: b, ctx: s.t, kind: s.k, first: pi === 0, last: pi === arr.length - 1 }));
    });
  }

  /* The meforshim on Rashi and Tosafos (Maharsha, Maharam, Rashash, Pnei Yehoshua, R' Akiva Eiger …) from the amud's commentary file
     (data/x): each comment names the dibbur it explains (בד"ה / בתוס' ד"ה / ברש"י ד"ה, בא"ד for "in the same dibbur") and quotes the words;
     it is attached to the phrase of that Rashi or Tosafos holding those words. */
  const MFN = { 'Maharsha': 'מהרש״א', 'Maharam': 'מהר״ם', 'Rashash': 'רש״ש', 'Penei Yehoshua': 'פני יהושע', 'Maharshal': 'מהרש״ל', "R' Akiva Eiger": 'רבי עקיבא איגר', 'Chokhmat Shlomo': 'חכמת שלמה', 'Maharsha (Aggados)': 'מהרש״א (אגדות)' };
  const pl = t => noNik((t || '').replace(/<[^>]+>/g, ' ')).replace(/[״]/g, '"').replace(/[׳]/g, "'");
  const toks = t => pl(t).replace(/[^\u05D0-\u05EA"' ]/g, ' ').split(/\s+/).filter(Boolean);
  const core = w => w.replace(/["']/g, '');
  /* does a quotation (with its abbreviations) match the words of the text starting at position j? returns how many quote words matched */
  function qmatch(q, tw, j) {
    let n = 0, k = j;
    for (const w of q) {
      if (k >= tw.length) break;
      if (/^(כו|וכו|וכו'|כו')$/.test(w)) break;
      const c = core(w);
      if (/["]/.test(w) && c.length >= 2 && c.length <= 5) {   // ש"מ = שמע מינה: the initials of the next words
        if ([...c].every((ch, i) => tw[k + i] && core(tw[k + i])[0] === ch)) { k += c.length; n++; continue; }
        if (/^[דובלמהכש]/.test(c) && c.length >= 3 && tw[k] && core(tw[k]).startsWith(c.slice(0, 2)) && [...c.slice(2)].every((ch, i) => tw[k + 1 + i] && core(tw[k + 1 + i])[0] === ch)) { k += c.length - 1; n++; continue; }   // דר"א = דרבי אליעזר
        if (core(tw[k]) === c) { k++; n++; continue; }
        break;
      }
      const a = core(tw[k]);
      if (a === c || (a.length > 3 && c.length > 3 && (a.startsWith(c) || c.startsWith(a))) || a.replace(/^ו/, '') === c.replace(/^ו/, '')) { k++; n++; continue; }
      break;
    }
    return n;
  }
  function meforshim(X) {
    if (!X || !X.c) return;
    const dibs = c => [...new Set(U[c].map(u => u.blk))].map(b => ({ c, b, units: blkPhrases(c, b) }));
    const D = { r: dibs('r'), t: dibs('t') };
    const last = {};
    const lines = Object.keys(X.c).map(Number).sort((a, b) => a - b);
    for (const L of lines) for (const [name, ref, texts, lab] of X.c[L]) {
      if (!MFN[name]) continue;
      for (const t of texts) {
        const p = pl(t).trim();
        let m, col = null, rest = p, cont = false;
        if ((m = p.match(/^(שם\s+)?בא"ד\s*/))) { cont = true; rest = p.slice(m[0].length); }
        else if ((m = p.match(/^(שם\s+)?(ב?תוס(פות|')?\s*(ב?ד"ה)?|ב?תד"ה)\s*/))) { col = 't'; rest = p.slice(m[0].length); }
        else if ((m = p.match(/^(שם\s+)?(ב?פ?רש"י|ב?פירש"י|בפרשב"ם|רשב"ם|פרשב"ם)\s*(ב?ד"ה)?\s*/))) { col = 'r'; rest = p.slice(m[0].length); }
        else if (name === 'Maharsha' && (m = p.match(/^(שם\s+)?בד"ה\s*/))) { col = 't'; rest = p.slice(m[0].length); }
        else continue;
        const q = toks(rest);
        let target = null, quote = q;
        if (cont) { target = last[name]; }
        else {
          const cut = q.findIndex(w => /^(כו|וכו)'?$/.test(w)); const dh = cut > 0 ? q.slice(0, cut) : q.slice(0, 4); quote = cut > 0 ? q.slice(cut + 1) : [];
          let best = null;
          for (const d of D[col]) { const tw = toks(d.units.map(u => u.he).join(' ')); const n = qmatch(dh, tw, 0); if (n >= Math.min(2, dh.length) && (!best || n > best.n)) best = { d, n }; }
          target = best && best.d;
        }
        if (!target) continue;
        last[name] = target;
        // the phrase holding the quoted words (else the dibbur's opening)
        let u = target.units[0];
        if (quote.length) {
          const all = []; target.units.forEach(v => toks(v.he).forEach(w => all.push([w, v])));
          const tw = all.map(x => x[0]);
          for (let j = 0; j < tw.length; j++) if (qmatch(quote.slice(0, 3), tw, j) >= Math.min(2, quote.length)) { u = all[j][1]; break; }
        }
        (u.mf ||= []).push({ n: MFN[name], h: t });
      }
    }
    for (const c of ['r', 't']) U[c].forEach(u => { if (u.mf && u.el && !u.el.querySelector('.mfm')) u.el.appendChild(mk('sup', 'mfm', '°')); });
  }

  function buildCom(col, data, host, from = 0, to = Infinity, split = null) {
    if (!data || !data.d || !data.d.length) { host.appendChild(mk('div', 'empty', 'No ' + NAME[col] + ' on this amud.')); return; }
    notes[col] = data.notes || {};
    let acc = 0;
    data.d.forEach((x, b) => {
      if (b < from || b >= to) return;
      lastM = null;
      let blk = mk('span', 'dhblk');
      // one commentary over both sides: once half the text is placed, carry on in the left column, mid-dibbur if need be
      const carry = t => { acc += (t || '').length; if (split && acc >= split.at) { host.appendChild(blk); host.appendChild(document.createTextNode(' ')); host = split.h2; split = null; blk = mk('span', 'dhblk'); } };
      const sum = x.s.filter(s => (!s[2] || !s[2].length) && s[1]).map(s => [s[0] || (col === 'r' ? 'Rashi' : 'Tosafos'), s[1]]);
      phrase(col, blk, { he: x.h, en: x.e, dh: true, blk: b, ctx: 'dibbur hamaschil', sum, fns: [] });
      blk.appendChild(document.createTextNode(' – ')); carry(x.h);
      x.s.forEach(s => (s[2] || []).forEach((p, pi) => (carry(p[0]), phrase(col, blk, { he: p[0], en: p[1], fns: p[2] || [], blk: b, sum, sec: s[0] || s[1] ? [s[0], s[1]] : null, first: pi === 0, ctx: s[0] ? s[0] + (s[1] && s[1].includes(':') ? ' — ' + s[1].split(':')[0] : '') : '' }))));
      host.appendChild(blk); host.appendChild(document.createTextNode(' '));
    });
  }

  const GEMT = n => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], h = ['', 'ק', 'ר', 'ש', 'ת'];
    let s = ''; if (n >= 400) { s += 'ת'; n -= 400; } if (n >= 100) { s += h[Math.floor(n / 100)]; n %= 100; }
    if (n === 15) return s + 'טו'; if (n === 16) return s + 'טז'; return s + t[Math.floor(n / 10)] + o[n % 10]; };
  const RMB = { 'Marriage': 'אישות', 'Divorce': 'גירושין', 'Forbidden Intercourse': 'איסורי ביאה', 'Sales': 'מכירה', 'Slaves': 'עבדים', 'Rebels': 'ממרים', 'Kings and Wars': 'מלכים', 'Sabbath': 'שבת', 'Trespass': 'מעילה', 'Sacrifices Rendered Unfit': 'פסולי המוקדשין', 'Offerings for Unintentional Transgressions': 'שגגות', 'Substitution': 'תמורה', 'Firstlings': 'בכורות', 'Heave Offerings': 'תרומות', 'Second Tithes and Fourth Year\'s Fruit': 'מעשר שני ונטע רבעי', 'Tithes': 'מעשרות', 'Diverse Species': 'כלאים', 'Gifts to the Poor': 'מתנות עניים', 'First Fruits and other Gifts to Priests Outside the Sanctuary': 'ביכורים', 'Foreign Worship and Customs of the Nations': 'עבודה זרה', 'Repentance': 'תשובה', 'Torah Study': 'תלמוד תורה', 'Human Dispositions': 'דעות', 'Mourning': 'אבל', 'Sanhedrin and the Penalties within their Jurisdiction': 'סנהדרין', 'Testimony': 'עדות', 'Plaintiff and Defendant': 'טוען ונטען', 'Agents and Partners': 'שלוחין ושותפין', 'Creditor and Debtor': 'מלוה ולוה', 'Inheritances': 'נחלות', 'Gifts': 'זכיה ומתנה', 'Ownerless Property and Gifts': 'זכיה ומתנה', 'Neighbors': 'שכנים', 'Theft': 'גניבה', 'Robbery and Lost Property': 'גזילה ואבידה', 'Damages to Property': 'נזקי ממון', 'Murderer and the Preservation of Life': 'רוצח ושמירת נפש', 'Oaths': 'שבועות', 'Vows': 'נדרים', 'Nazariteship': 'נזירות', 'Appraisals and Devoted Property': 'ערכין וחרמין', 'Leavened and Unleavened Bread': 'חמץ ומצה', 'Forbidden Foods': 'מאכלות אסורות', 'Ritual Slaughter': 'שחיטה', 'Virgin Maiden': 'נערה בתולה', 'Levirate Marriage and Release': 'יבום וחליצה', 'Woman Suspected of Infidelity': 'סוטה', 'Fringes': 'ציצית', 'Tefillin, Mezuzah and the Torah Scroll': 'תפילין ומזוזה וספר תורה', 'Prayer and the Priestly Blessing': 'תפלה וברכת כהנים', 'Circumcision': 'מילה', 'Entrance into the Sanctuary': 'ביאת המקדש', 'Vessels of the Sanctuary and Those Who Serve Therein': 'כלי המקדש', 'Sale': 'מכירה', 'Hiring': 'שכירות', 'Borrowing and Deposit': 'שאלה ופקדון', 'Lulav': 'שופר וסוכה ולולב', 'Shofar, Sukkah and Lulav': 'שופר וסוכה ולולב' };
  const SEC = { 'Orach Chayim': 'או״ח', 'Yoreh De\'ah': 'יו״ד', 'Even HaEzer': 'אה״ע', 'Choshen Mishpat': 'חו״מ' };
  function heApp(r) {
    const m = r.match(/^#\/read\/(\w+)\/(\w+)\/(\d+)(?:\/([a-z])(\d+))?/); if (!m) return r;
    const W = { sa: 'שו״ע', ah: 'ערוה״ש', mb: 'מ״ב', harav: 'שו״ע הרב', kh: 'כף החיים', heatid: 'ערוה״ש העתיד' }, SC = { oc: 'או״ח', yd: 'יו״ד', eh: 'אה״ע', cm: 'חו״מ', kodashim: 'קדשים', zeraim: 'זרעים', taharot: 'טהרות', shonot: 'שונות' };
    const u = { s: 'סע׳', k: 'ס״ק', o: 'אות' }[m[4]] || '';
    return (W[m[2]] || m[2]) + ' ' + (SC[m[1]] || '') + ' סי׳ ' + GEMT(+m[3]) + (m[5] ? ' ' + u + ' ' + GEMT(+m[5]) : '');
  }
  function heRef(k, r) {
    let m;
    if ((m = r.match(/^Mishneh Torah, (.+?) (\d+):(\d+)/))) return 'רמב״ם ' + (RMB[m[1]] ? 'הל׳ ' + RMB[m[1]] : m[1]) + ' פ״' + GEMT(+m[2]) + ' ה״' + GEMT(+m[3]);
    if ((m = r.match(/^Shulchan Arukh, (.+?) (\d+)(?::(\d+))?/))) return 'שו״ע ' + (SEC[m[1]] || m[1]) + ' סי׳ ' + GEMT(+m[2]) + (m[3] ? ' סע׳ ' + GEMT(+m[3]) : '');
    if ((m = r.match(/^Tur, (.+?) (\d+)/))) return 'טור ' + (SEC[m[1]] || m[1]) + ' סי׳ ' + GEMT(+m[2]);
    if ((m = r.match(/^Sefer Mitzvot Gadol, (Positive|Negative) Commandments (\d+)/))) return 'סמ״ג ' + (m[1] === 'Positive' ? 'עשין ' : 'לאוין ') + GEMT(+m[2]);
    return null;
  }
  const sUrl = r => 'https://www.sefaria.org/' + encodeURIComponent(r.replace(/ /g, '_')).replace(/%3A/g, '.').replace(/%2C/g, ',') + '?lang=bi';
  function margins(mg, a, etb) {
    const inner = a.endsWith('a') ? $('mgR') : $('mgL'), outer = a.endsWith('a') ? $('mgL') : $('mgR');
    inner.innerHTML = ''; outer.innerHTML = '';
    if (!mg) return;
    const mark = (list, cls, fmt) => list.forEach((e, k) => { const u = U.g[e.p]; if (!u) return; const s = mk('span', 'mk ' + cls, fmt(k)); s.dataset.k = cls + k; u.el.insertBefore(s, u.el.firstChild); });
    if (!isNiddah || !pageMap || NMODE !== 'print') mark(mg.em, 'em', k => GEMT(k + 1)); mark(mg.ms, 'ms', k => '(' + GEMT(k + 1) + ')');
    const sec = (host, title, html) => { const d = mk('div', 'sec', '<h4>' + title + '</h4>' + html); host.appendChild(d); return d; };
    const ent = (e, k, cls, body) => '<div class="e" data-p="' + e.p + '" data-k="' + cls + k + '">' + body + '</div>';
    const link = (r, he) => r.startsWith('#/read/') ? '<a href="./' + r + '" data-ref="' + r + '" data-lbl="' + (he || heApp(r)) + '">' + (he || heApp(r)) + '</a>' : '<a href="' + sUrl(r) + '" data-ref="' + r.replace(/"/g, '&quot;') + '"' + (he ? ' data-lbl="' + he + '"' : '') + ' title="' + r.replace(/"/g, '&quot;') + '">' + (he || r) + '</a>';
    const hl = etb && etb.hl && etb.hl[1] || [];
    const hlLink = ([lab, to]) => typeof to !== 'string' ? '' : to.startsWith('r:') ? link(to.slice(2).split('|')[0], lab) : to.startsWith('#/read/') ? '<a href="./' + to + '" data-ref="' + to + '" data-lbl="' + lab.replace(/"/g, '&quot;') + '">' + lab + '</a>' : '';
    if (!mg.em.length && hl.length) sec(outer, 'עין משפט<br>נר מצוה', hl.map((x, k) => '<div class="e"><span class="m">' + GEMT(k + 1) + '</span><b>' + x[0] + '</b><br>' + (x[3] || []).map(hlLink).filter(Boolean).join(' · ') + '</div>').join(''));
    else sec(outer, 'עין משפט<br>נר מצוה', mg.em.length ? mg.em.map((e, k) => ent(e, k, 'em', '<span class="m">' + GEMT(k + 1) + '</span>' + e.r.map(([kk, r]) => link(r, heRef(kk, r))).join(' · '))).join('') : '<div class="na">—</div>');
    sec(inner, 'מסורת הש״ס', mg.ms.length ? mg.ms.map((e, k) => ent(e, k, 'ms', '<span class="m">(' + GEMT(k + 1) + ')</span>' + e.r.map(([kk, r, he]) => link(r, he)).join(' · '))).join('') : '<div class="na">—</div>');
    if (P !== 'tamid') sec(inner, 'הגהות הב״ח', '<div class="na">not yet available digitally</div>');
    if (P !== 'tamid' || mg.gh.length) sec(inner, 'גליון הש״ס', mg.gh.length ? mg.gh.map(t => '<div class="e">' + t + '</div>').join('') : '<div class="na">—</div>');
    if (P === 'tamid') tamidMargins(a, inner, outer, sec);
    if (mg.rid.length) sec(inner, 'תוספות רי״ד', mg.rid.map((e, k) => ent(e, k, 'rid', '<div class="rid">' + e.t.join(' ') + '</div>')).join(''));
    for (const h of [inner, outer]) h.querySelectorAll('.e[data-p]').forEach(x => x.addEventListener('click', ev => { if (ev.target.closest('a')) return; $('pop').dataset.min = ''; select('g', +x.dataset.p); }));
  }
  /* Tamid: the meforshim printed in its margins — Rabbeinu Gershom (Vilna, from Sefaria), the Peirush HaRosh (the library's own edition) and the Ra'avad */
  const TMC = {};
  function tamidMargins(a, inner, outer, sec) {
    const rg = sec(inner, 'רבינו גרשום', '<div class="na">…</div>');
    sec(inner, 'פירוש הראב״ד', '<div class="na">not yet available digitally</div>');
    sec(outer, 'הגהות הב״ח', '<div class="na">not yet available digitally</div>');
    sec(outer, 'שיטה מקובצת', '<div class="na">not yet available digitally</div>');
    const ro = sec(outer, 'פירוש הרא״ש', '<div class="na">…</div>');
    const fill = (box, html) => { const b = box.querySelector('.na'); if (b) b.outerHTML = html; };
    (TMC['rg' + a] ||= fetch('https://www.sefaria.org/api/v3/texts/' + encodeURIComponent('Rabbeinu Gershom on Tamid ' + a) + '?version=hebrew&return_format=text_only').then(r => r.ok ? r.json() : null).catch(() => null))
      .then(d => { const v = d && (d.versions || []).find(x => x.language === 'he'); const t = v ? [v.text].flat(Infinity).filter(Boolean) : [];
        fill(rg, t.length ? t.map(x => { const i = x.indexOf('.'); return '<div class="e tmc">' + (i > 0 && i < 60 ? '<b>' + x.slice(0, i + 1) + '</b>' + x.slice(i + 1) : x) + '</div>'; }).join('') + '<div class="tmsrc">Vilna · Sefaria</div>' : '<div class="na">—</div>'); });
    (TMC['ro' + a] ||= gz('data/tos/rosh-tamid/' + a + '.json.gz'))
      .then(F => { const D = F && F.d || [];
        fill(ro, D.length ? D.map((d, k) => { const ph = (d.s || []).flatMap(x => Array.isArray(x[2]) ? x[2].map(p => p[0]) : []).join(' ');
          return '<div class="e tmc"><a href="./#/tosafos/rosh-tamid/' + a + '/' + (k + 1) + '"><b>' + (d.h || '') + '</b></a>' + (ph ? ' ' + ph : '') + '</div>'; }).join('') : '<div class="na">—</div>'); });
  }
  /* ---------- sources: Shulchan Aruch digest, Rambam, Gemara, Tanach, Mishnah open in their own pop-ups ---------- */
  let TOC = [], PACKS = {}, HEM = {}, lastM = null; const P_T = M.t;
  let PEREK = [];
  const ready = Promise.all([gz('data/toc.json'), gz('data/packs.json'), gz('data/etb/index.json')]).then(([t, p, ei]) => { const bk = ei && ei.books.find(x => x.p === P); PEREK = bk ? bk.amudim.filter(x => x[2]).map(x => [x[0], x[2][1]]) : []; TOC = t || []; PACKS = p || {}; for (const b of TOC) if (b.k === 'bavli') HEM[b.he] = b.t; Object.assign(HEM, { 'ב"ק': 'Bava Kamma', 'ב"מ': 'Bava Metzia', 'ב"ב': 'Bava Batra', 'ע"ז': 'Avodah Zarah', 'ר"ה': 'Rosh Hashanah', 'מו"ק': 'Moed Katan', 'בבא קמא': 'Bava Kamma', 'נדה': 'Niddah', 'נידה': 'Niddah', 'גטין': 'Gittin', 'כתובות': 'Ketubot', 'קדושין': 'Kiddushin', 'עירובין': 'Eruvin', 'ערובין': 'Eruvin', 'בכורות': 'Bekhorot', 'מנחות': 'Menachot', 'חולין': 'Chullin', 'זבחים': 'Zevachim' }); });
  const TN = { 'בראשית': 'Genesis', 'שמות': 'Exodus', 'ויקרא': 'Leviticus', 'במדבר': 'Numbers', 'דברים': 'Deuteronomy', 'יהושע': 'Joshua', 'שופטים': 'Judges', 'שמואל א': 'I Samuel', 'שמואל ב': 'II Samuel', 'מלכים א': 'I Kings', 'מלכים ב': 'II Kings', 'ישעיה': 'Isaiah', 'ישעיהו': 'Isaiah', 'ירמיה': 'Jeremiah', 'ירמיהו': 'Jeremiah', 'יחזקאל': 'Ezekiel', 'הושע': 'Hosea', 'יואל': 'Joel', 'עמוס': 'Amos', 'עובדיה': 'Obadiah', 'יונה': 'Jonah', 'מיכה': 'Micah', 'נחום': 'Nahum', 'חבקוק': 'Habakkuk', 'צפניה': 'Zephaniah', 'חגי': 'Haggai', 'זכריה': 'Zechariah', 'מלאכי': 'Malachi', 'תהלים': 'Psalms', 'תהילים': 'Psalms', 'משלי': 'Proverbs', 'איוב': 'Job', 'שיר השירים': 'Song of Songs', 'רות': 'Ruth', 'איכה': 'Lamentations', 'קהלת': 'Ecclesiastes', 'אסתר': 'Esther', 'דניאל': 'Daniel', 'עזרא': 'Ezra', 'נחמיה': 'Nehemiah', 'דברי הימים א': 'I Chronicles', 'דברי הימים ב': 'II Chronicles' };
  const GV = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  const gval = t => [...t].reduce((n, c) => n + (GV[c] || 0), 0);
  const nq = t => t.replace(/[״׳"']/g, '"').replace(/\s+/g, ' ').trim();
  const TNK = () => Object.keys(TN).sort((x, y) => y.length - x.length);
  function heCite(c) {
    c = c.trim().replace(/\s+/g, ' '); let m;
    for (const bk of TNK()) if (c.startsWith(bk + ' ')) {
      const r = c.slice(bk.length + 1).trim(), en = TN[bk];
      if ((m = r.match(/^([א-ת]{1,3})["״׳']?\s*:\s*([א-ת]{1,3})["״׳']?$/))) return en + ' ' + gval(m[1]) + ':' + gval(m[2]);
      if ((m = r.match(/^פרק ([א-ת]{1,3})["״׳']?(?: פסוק ([א-ת]{1,3})["״׳']?)?$/))) return en + ' ' + gval(m[1]) + (m[2] ? ':' + gval(m[2]) : '');
      if ((m = r.match(/^([א-ת]{1,3})["״׳']?$/))) return en + ' ' + gval(m[1]);
      return null;
    }
    m = c.match(/(?:^|\s)(?:דף\s+|ד["״׳']\s*)?([א-ת"״׳']{1,5}?)\s*(\.|:|ע["״]א|ע["״]ב)(?=\s|$|[,;])/);
    if (!m) return null;
    const d = gval(m[1].replace(/["״׳']/g, '')); if (d < 2 || d > 180) return null;
    const pre = c.slice(0, m.index).trim(), loc = /^(לקמן|לעיל)/.test(pre);
    const rest = pre.replace(/^(לקמן|לעיל)\s*/, '').replace(/^(מסכת|במסכת)\s+/, '').trim();
    let t = !rest ? (loc ? P_T : (lastM || P_T)) : rest === 'שם' ? (lastM || P_T) : (HEM[rest] || HEM[nq(rest)] || null);
    if (!t) return null;
    lastM = t;
    return t + ' ' + d + (m[2] === '.' || /א$/.test(m[2]) ? 'a' : 'b');
  }
  const cites = h => h.replace(/\(([^()<>]{2,60})\)/g, (all, c) => { const r = heCite(c); return r ? '(<span class="cite" data-ref="' + r + '" data-lbl="' + c.replace(/"/g, '&quot;') + '">' + c + '</span>)' : all; });
  const SECS = { 'Orach Chayim': 'oc', "Yoreh De'ah": 'yd', 'Even HaEzer': 'eh', 'Choshen Mishpat': 'cm' };
  function resolve(r) {
    let m;
    if ((m = r.match(/^#\/read\/(\w+)\/(\w+)\/(\d+)(?:\/([a-z])(\d+))?/))) return { k: 'app', sec: m[1], w: m[2], si: +m[3], an: m[4] ? m[4] + m[5] : '' };
    if ((m = r.match(/^Shulchan Arukh, (.+?) (\d+)(?::(\d+))?/)) && SECS[m[1]]) return { k: 'sa', sec: SECS[m[1]], si: +m[2], se: m[3] ? +m[3] : 0 };
    if ((m = r.match(/^(Rashi|Tosafot|Rashbam) on (.+?) (\d+[ab])(?::(\d+))?(?::(\d+))?/)) && PACKS[m[2]] && PACKS[m[2]].t === 'daf') return { k: 'com', c: m[1] === 'Tosafot' ? 't' : 'r', who: m[1], t: m[2], p: PACKS[m[2]].p, a: m[3], seg: m[4] ? +m[4] : 0, ref: r };
    if ((m = r.match(/^(.+?) on (.+?) (\d+[ab])(?::(\d+))?/)) && PACKS[m[2]] && PACKS[m[2]].t === 'daf') return { k: 'mef', who: m[1], t: m[2], p: PACKS[m[2]].p, a: m[3], seg: m[4] ? +m[4] : 0, ref: r };
    if ((m = r.match(/^(Jerusalem Talmud .+?) (\d+):(\d+)(?::(\d+)(?:-(\d+))?)?/)) && PACKS[m[1]]) return { k: 'txt', p: PACKS[m[1]].p, ch: m[2] + '-' + m[3], a: +(m[4] || 0), b: +(m[5] || m[4] || 0), t: m[1] };
    if ((m = r.match(/^(.+?) (\d+[ab])(?::(\d+)(?:-(\d+))?)?/)) && PACKS[m[1]] && PACKS[m[1]].t === 'daf') return { k: 'txt', p: PACKS[m[1]].p, ch: m[2], a: +(m[3] || 0), b: +(m[4] || m[3] || 0), t: m[1], daf: 1 };
    if ((m = r.match(/^(.+?) (\d+)(?::(\d+)(?:-(\d+))?)?$/)) && PACKS[m[1]] && PACKS[m[1]].t === 'chap') return { k: 'txt', p: PACKS[m[1]].p, ch: m[2], a: +(m[3] || 0), b: +(m[4] || m[3] || 0), t: m[1] };
    return null;
  }
  /* side panel (like the app's Rashi panel): one tab per source, interlinear, Hebrew / English / both */
  const TABS = [];
  const nw = t => noNik((t || '').replace(/<[^>]+>/g, ' ')).replace(/[^\u05D0-\u05EA ]/g, ' ').split(' ').filter(Boolean);
  async function gemInter(p, ch, a, b) {
    const [E, T] = await Promise.all([gz('data/etb/' + p + '/' + ch + '.json.gz'), gz('data/texts/' + p + '/' + ch + '.json.gz')]);
    if (!E || !T) return null;
    const phr = E.d.flatMap(s => (s.ph || []).map(x => [x, s]));
    if (!a) return phr;
    const stream = []; T.s.forEach((ln, i) => nw(ln[0]).forEach(w => stream.push([w, i + 1])));
    let pos = 0; const out = [];
    for (const [x, s] of phr) { let li = null; for (const w of nw(x[0])) for (let k = pos; k < Math.min(pos + 8, stream.length); k++) if (stream[k][0] === w) { if (li == null) li = stream[k][1]; pos = k + 1; break; }
      if (li != null && li >= a && li <= b) out.push([x, s]); }
    return out.length ? out : null;
  }
  function panel() {
    let p = $('side'); if (p) return p;
    p = mk('aside', ''); p.id = 'side'; p.setAttribute('aria-label', 'Source');
    p.innerHTML = '<div class="sdh"><button class="sdbk" title="Back to the phrase">‹</button><div class="sdk"></div><button class="sdz" title="Expand to the page">⤢</button><button class="sdx" title="Close (Esc)">✕</button></div><div class="sdt"></div><div class="sdtt"></div><div class="sda"></div><div class="sdb"></div>';
    document.body.appendChild(p);
    p.querySelector('.sdx').onclick = () => sideOff(); p.querySelector('.sdbk').onclick = () => sideOff();
    p.querySelector('.sdz').onclick = () => { p.classList.toggle('big'); p.querySelector('.sdz').textContent = p.classList.contains('big') ? '⤡' : '⤢'; placeSide(); };
    return p;
  }
  /* phone / tablet: a source opens as a box like the translation pop-up — over the pop-up, as wide as it, its type at the page's scale; ⤢ fills the page */
  function placeSide() {
    const p = $('side'); if (!p) return;
    const fp = document.body.classList.contains('fitpage'), box = fp || innerWidth < 1100;
    document.body.classList.toggle('sbox', box);
    const S = ['left', 'top', 'width', 'max-height', 'height', 'right', 'bottom'];
    if (!box || !p.classList.contains('on')) { S.forEach(k => p.style.removeProperty(k)); return; }
    const VV = window.visualViewport, ZM = !!(window.PinFix && PinFix.zoomed()), DE = document.documentElement;   // pinch-zoomed: laid out as at normal zoom; pinfix.js draws it at that size on screen
    const vx = ZM || !VV ? 0 : VV.offsetLeft, vy = ZM || !VV ? 0 : VV.offsetTop, vw = ZM ? DE.clientWidth : VV ? VV.width : innerWidth, vh = ZM ? DE.clientHeight : VV ? VV.height : innerHeight;
    const pz = fp ? (parseFloat(document.querySelector('.body').style.zoom) || 1) : 1, pf0 = +store.get('akiva:daf:pfs', 1);
    p.style.setProperty('--sfs', (pf0 * (fp ? Math.max(.55, Math.min(1, pz * 1.25)) : .9)).toFixed(3));
    const pop = $('pop'), pr = pop && !pop.hidden && !ZM ? pop.getBoundingClientRect() : null;
    let L, T, W, H;
    const ar = !ZM && !pr && p._anc && p._anc.isConnected ? p._anc.getBoundingClientRect() : null;
    if (p.classList.contains('big')) { L = vx + 8; T = vy + 8; W = vw - 16; H = vh - 16; }
    else if (pr && pr.width > 150) {   // like ArtScroll: the source opens in the pop-up's own place, as wide and as tall as it
      W = Math.max(pr.width, Math.min(240, vw - 24)); L = pr.left - (W - pr.width) / 2; L = Math.max(vx + 8, Math.min(L, vx + vw - 8 - W));
      H = Math.max(pr.height, Math.min(240, vh - 16)); T = Math.max(vy + 8, Math.min(pr.top, vy + vh - 8 - H));
    } else {   // a link in the margin: a box under the link (or over it), sized to the screen
      W = Math.min(560, vw - 24, Math.max(300, vw * .55)); H = Math.min(vh * .6, Math.max(240, vh * .45));
      L = ar ? ar.left + ar.width / 2 - W / 2 : vx + (vw - W) / 2; L = Math.max(vx + 8, Math.min(L, vx + vw - 8 - W));
      T = ar ? (ar.bottom + 10 + H <= vy + vh - 8 ? ar.bottom + 10 : ar.top - 10 - H) : vy + vh * .2; T = Math.max(vy + 8, Math.min(T, vy + vh - 8 - H));
    }
    p.style.setProperty('left', L + 'px', 'important'); p.style.setProperty('top', T + 'px', 'important'); p.style.setProperty('width', W + 'px', 'important');
    p.style.setProperty('max-height', H + 'px', 'important'); p.style.setProperty('height', p.classList.contains('big') ? H + 'px' : 'auto', 'important');
    p.style.setProperty('right', 'auto', 'important'); p.style.setProperty('bottom', 'auto', 'important');
  }
  addEventListener('resize', () => placeSide()); if (window.visualViewport) { let zz = visualViewport.scale > 1.03; visualViewport.addEventListener('resize', () => { const z = visualViewport.scale > 1.03; if (z !== zz) { zz = z; placeSide(); } }); }
  function sideOff() { const p = $('side'); if (p) p.classList.remove('on'); document.body.classList.remove('sdon'); placeSide(); setTimeout(() => { layout(); bubble(U[cur.col][cur.i]); }, 260); }
  function showTab(t) {
    const p = panel(); const was = p.classList.contains('on'); p.classList.add('on'); document.body.classList.add('sdon'); if (!was && !document.body.classList.contains('sbox') && !document.body.classList.contains('fitpage') && innerWidth >= 1100) setTimeout(() => { layout(); bubble(U[cur.col][cur.i]); }, 260);
    TABS.forEach(x => x.on = x === t);
    p.querySelector('.sdk').textContent = t.kind;
    p.querySelector('.sdtt').innerHTML = '<span class="he">' + t.title + '</span>';
    p.querySelector('.sdt').innerHTML = TABS.map((x, i) => '<button class="tb' + (x.on ? ' on' : '') + '" data-i="' + i + '">' + x.short + ' <span data-x="' + i + '">×</span></button>').join('');
    p.querySelectorAll('.sdt .tb').forEach(bt => bt.onclick = e => { const i = +bt.dataset.i; if (e.target.dataset.x != null) { TABS.splice(i, 1); if (!TABS.length) return sideOff(); return showTab(TABS[Math.min(i, TABS.length - 1)]); } showTab(TABS[i]); });
    const mode = store.get('akiva:daf:sdmode', 'both');
    p.querySelector('.sda').innerHTML = t.original ? '' : t.acts + ['both|Hebrew + English', 'he|Hebrew', 'en|English'].map(x => { const [k, l] = x.split('|'); return '<button class="md' + (mode === k ? ' on' : '') + '" data-m="' + k + '">' + l + '</button>'; }).join('');
    p.querySelectorAll('.sda .md').forEach(bt => bt.onclick = () => { store.set('akiva:daf:sdmode', bt.dataset.m); showTab(t); });
    const body = p.querySelector('.sdb'); body.className = 'sdb m-' + mode; body.innerHTML = t.html; body.scrollTop = 0; placeSide();
    body.querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    body.querySelectorAll('sup.n').forEach(n => n.onclick = () => { const d = body.querySelector('.fnx[data-n="' + n.dataset.n + '"]'); if (d) d.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  }
  function comUnit(R) {
    const X = U.g._X; let txt = '';
    if (X && X.c) for (const L of Object.keys(X.c)) for (const [nm, rf, texts] of X.c[L]) if (!txt && (rf === R.ref || rf.startsWith(R.ref + ':'))) txt = texts[0] || '';
    const dh = toks(txt).slice(0, 4); if (!dh.length) return null;
    const d = U[R.c].filter(u => u.dh).find(u => qmatch(dh, toks(blkPhrases(R.c, u.blk).map(v => v.he).join(' ')), 0) >= Math.min(2, dh.length));
    return d || null;
  }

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
  async function srcPop(ref, anchor, label) {
    await ready;
    if (await tcPop(ref, label, anchor)) return;
    const R = resolve(ref);
    if (!R) { const had0 = TABS.find(x => x.ref === ref); if (had0) return showTab(had0);
      const t0 = { ref, kind: 'Source · Sefaria', title: label || ref, short: label || ref, acts: '<a class="pill" href="' + sUrl(ref) + '">Sefaria ↗</a>', html: '<p class="muted">Loading…</p>' };
      panel()._anc = anchor || null; TABS.push(t0); if (TABS.length > 6) TABS.shift(); showTab(t0);
      t0.html = (await sefHtml(ref)) || '<p>This text could not be loaded here.</p>'; if (t0.on) showTab(t0); return; }
    if (R.k === 'com' && R.p === P && R.a === amud) { const u = comUnit(R); if (u) { $('pop').dataset.min = ''; select(u.col, u.i); return; } }
    const had = TABS.find(x => x.ref === ref); if (had) { panel()._anc = anchor || null; return showTab(had); }
    const sef = '<a class="pill" href="' + sUrl(ref) + '">Sefaria ↗</a>';
    const t = { ref, kind: '', title: label || ref, short: label || ref, acts: '', html: '<p class="muted">Loading…</p>' };
    panel()._anc = anchor || null; TABS.push(t); if (TABS.length > 6) TABS.shift(); showTab(t);
    const inter = (he, en) => '<span class="he">' + he + '</span>' + (en ? '<span class="sep"> — </span><span class="en">' + fmtEn(en) + '</span>' : '');
    if (R.k === 'com' || R.k === 'mef') {
      const X2 = await gz('data/x/' + R.p + '/' + R.a + '.json.gz');
      const bk = TOC.find(b => b.p === R.p) || {}, dafLbl = (bk.he || R.t) + ' ' + GEMT(parseInt(R.a)) + (R.a.endsWith('a') ? '.' : ':');
      const items = []; if (X2 && X2.c) Object.keys(X2.c).map(Number).sort((x, y) => x - y).forEach(L => X2.c[L].forEach(([nm, rf, texts]) => { if (rf === R.ref || rf.startsWith(R.ref + ':') || (!R.seg && rf.startsWith(R.ref))) items.push([nm, rf, texts]); }));
      const HEN = Object.assign({ Rashi: 'רש״י', Tosafos: 'תוספות', Tosafot: 'תוספות', Rashbam: 'רשב״ם', Ramban: 'רמב״ן', Rashba: 'רשב״א', Ritva: 'ריטב״א', Ran: 'ר״ן', Meiri: 'מאירי', 'Rabbeinu Chananel': 'רבינו חננאל', 'Shitah Mekubetzes': 'שיטה מקובצת', 'Tosafos Rid': 'תוספות רי״ד', 'Rabbeinu Gershom': 'רבינו גרשום', Steinsaltz: 'שטיינזלץ' }, MFN);
      const who = items[0] ? items[0][0] : R.who;
      t.kind = (HEN[who] ? HEN[who] + ' · ' : '') + who; t.title = label || ((HEN[who] || who) + ' — ' + dafLbl); t.short = t.title;
      t.acts = (R.p === P ? '<a class="pill dark" href="#' + R.a + '">Open this amud ›</a>' : '<a class="pill dark" href="daf.html?m=' + R.p + '#' + R.a + '">Tzuras HaDaf of this amud ›</a>');
      if (R.k === 'com') {   // Rashi / Tosafos on another amud: the dibbur from the edition, Hebrew and English phrase by phrase
        const ed = await gz('data/tos/' + (R.c === 't' ? 'tos-' : R.who === 'Rashbam' ? 'rashbam-' : 'rashi-') + R.p + '/' + R.a + '.json.gz');
        const dh = items[0] ? toks(items[0][2][0] || '').slice(0, 4) : [];
        const d = ed && ed.d ? (ed.d.find(x => qmatch(dh, toks(x.h), 0) >= Math.min(2, dh.length)) || null) : null;
        if (d) t.html = '<p class="ilin"><span class="he"><b>' + d.h + '</b></span><span class="sep"> — </span><span class="en">' + fmtEn(d.e) + '</span> ' + d.s.map(sc => (sc[2] || []).map(p => inter(p[0], p[1])).join(' ')).join(' ') + '</p>';
      }
      if (!t.html || /Loading/.test(t.html)) t.html = items.length ? items.map(([nm, rf, texts]) => '<div class="sct">' + (HEN[nm] || nm) + '</div>' + texts.map(x => '<p class="seg"><span class="he blk">' + x + '</span></p>').join('')).join('') : '<p>This commentary is not in the library for this amud yet.</p>';
    } else if (R.k === 'app') {
      const WN = { sa: 'Shulchan Aruch digest', ah: 'Aruch HaShulchan', mb: 'Mishnah Berurah', harav: 'Shulchan Aruch HaRav', kh: 'Kaf HaChaim', heatid: 'Aruch HaShulchan HeAtid' };
      t.kind = (WN[R.w] || R.w) + ' · Akiva Publishing edition'; t.title = label || ref; t.short = t.title;
      t.acts = '<a class="pill dark" href="./' + ref + '">Open in the library ›</a>';
      const pg = await gz('data/pages/' + R.w + '-' + R.sec + '-' + R.si + '.json.gz');
      if (!pg) t.html = '<p>This siman is not in the library yet.</p>';
      else { const bl = pg.blocks; let i0 = 0, i1 = Math.min(bl.length, 14);
        if (R.an) { const j = bl.findIndex(b => b.includes('data-a="' + R.an + '"')); if (j >= 0) { i0 = j; const n = bl.findIndex((b, k) => k > j && /data-a="[a-z]\d+"/.test(b) && /^<p class="h[12]"/.test(b)); i1 = n > 0 ? n : Math.min(bl.length, j + 14); } }
        const part = bl.slice(i0, i1).join(''); const ns = [...new Set([...part.matchAll(/data-n="(\d+)"/g)].map(m => m[1]))];
        t.html = '<div class="sad">' + part + '</div>' + (ns.length ? '<div class="nh">NOTES</div>' + ns.map(n => pg.notes && pg.notes[n] ? '<div class="fnx" data-n="' + n + '"><b>' + n + '.</b> ' + pg.notes[n] + '</div>' : '').join('') : ''); }
    } else if (R.k === 'sa') {
      t.kind = 'Shulchan Aruch · comprehensive digest'; t.title = label || heRef('Halachah', ref) || ref; t.short = t.title;
      t.acts = '<a class="pill dark" href="./#/read/' + R.sec + '/sa/' + R.si + '">Open in the library ›</a>' + sef;
      const pg = await gz('data/pages/sa-' + R.sec + '-' + R.si + '.json.gz');
      if (!pg) t.html = '<p>This siman is not in the library yet.</p>';
      else { const bl = pg.blocks; let i0 = 0, i1 = bl.length;
        if (R.se) { i0 = bl.findIndex(b => b.includes('data-a="s' + R.se + '"')); if (i0 < 0) i0 = 0; else { const n = bl.findIndex((b, k) => k > i0 && /^<p class="h[12]"/.test(b)); if (n > 0) i1 = n; } }
        const part = bl.slice(i0, i1).join(''); const ns = [...new Set([...part.matchAll(/data-n="(\d+)"/g)].map(m => m[1]))];
        t.html = '<div class="sad">' + part + '</div>' + (ns.length ? '<div class="nh">NOTES</div>' + ns.map(n => pg.notes && pg.notes[n] ? '<div class="fnx" data-n="' + n + '"><b>' + n + '.</b> ' + pg.notes[n] + '</div>' : '').join('') : ''); }
    } else {
      const bk = TOC.find(b => b.p === R.p) || {};
      if (R.t.startsWith('Mishneh Torah')) { t.kind = 'Rambam · Mishneh Torah'; t.title = label || heRef('Rambam', ref) || ref; t.acts = '<a class="pill dark" href="./#/t/' + R.p + '/' + R.ch + '">Open in the library ›</a>' + sef; }
      else if (R.daf) { t.kind = 'Gemara'; t.title = label || ((bk.he || R.t) + ' ' + GEMT(parseInt(R.ch)) + (R.ch.endsWith('a') ? '.' : ':')); t.acts = (R.p === P ? '<a class="pill dark" href="#' + R.ch + '">Open this daf ›</a>' : '<a class="pill dark" href="./#/elucidated/' + R.p + '/' + R.ch + '">Elucidated ›</a>') + '<a class="pill" href="./#/t/' + R.p + '/' + R.ch + '">With meforshim ›</a>' + sef; }
      else { t.kind = /^Mishnah/.test(R.t) ? 'Mishnah' : 'Tanach'; t.title = label || ref; t.acts = sef; }
      t.short = t.title;
      let html = null;
      if (R.daf) { const ph = await gemInter(R.p, R.ch, R.a, R.b); if (ph) { let last = null; html = ph.map(([x, s]) => (s !== last ? (last = s, '<div class="sct">' + (s.k === 'MISHNAH' ? 'Mishnah' : 'Gemara') + ' · ' + s.t + '</div>') : '') + inter(x[0], x[1])).join(' '); html = '<p class="ilin">' + html.replace(/<div class="sct">/g, '</p><div class="sct">').replace(/(<\/div>)(?=<span class="he">)/g, '$1<p class="ilin">') + '</p>'; } }
      if (!html) { const pack = await gz('data/texts/' + R.p + '/' + R.ch + '.json.gz');
        html = pack ? pack.s.map((x, k) => [k + 1, x]).filter(([k]) => !R.a || (k >= R.a && k <= R.b)).map(([k, x]) => '<p class="seg"><span class="he blk">' + x[0] + '</span>' + (x[1] ? '<span class="en blk">' + x[1] + '</span>' : '') + '</p>').join('') : '<p>Not in the library yet.</p>'; }
      t.html = html;
    }
    if (t.on) showTab(t);
  }
  document.addEventListener('click', e => { const d = e.target.closest && e.target.closest('[data-dy]'); if (!d) return; e.preventDefault(); e.stopPropagation(); openDy(d.dataset.dy, d.dataset.lbl); }, true);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#tzInter'); if (!a) return; e.preventDefault(); location.href = interD(); }, true);
  document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('#tzInter')) $('tzInter').href = interD(); }, { passive: true });
  function interD() { const bk = new URLSearchParams(location.search).get('back'); return './' + (bk && /^#\/(tosafos|rashi|t)\/[\w-]+$/.test(bk) ? bk : '#/elucidated/' + P) + '/' + amud; }
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('#shiur3') || !window.Shiurim3) return; e.preventDefault(); const bk = TOC.find(b => b.p === P) || {}; Shiurim3.openDaf(P, bk.t || P_T, amud, (bk.t || P_T) + ' ' + amud); }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.dataset.ref || a.dataset.dy || a.classList.contains('pill') || a.classList.contains('elu') || a.closest('#sh3m')) return;
    let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { return; }
    if (!/^https?:$/.test(u.protocol) || u.origin === location.origin) return;
    if (/(^|\.)dafyomi\.co\.il$/.test(u.hostname)) { e.preventDefault(); e.stopPropagation(); openDy(u.href, a.textContent.trim()); return; }
    if (/(^|\.)sefaria\.org$/.test(u.hostname)) { const ref = sefRef(u); if (ref) { e.preventDefault(); e.stopPropagation(); srcPop(ref, a, a.textContent.trim()); return; } }
    e.preventDefault(); e.stopPropagation(); webTab(u.href, a.textContent.trim());
  }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-ref]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); srcPop(a.dataset.ref, a, a.dataset.lbl || '');
  }, true);

  /* ---------- the translation page (the Elucidated Talmud page itself), alone or split beside the daf ---------- */
  let VIEW = store.get('akiva:daf:view', 'daf'), trWin = null, fromTr = false;
  if (VIEW === 'tr') VIEW = 'daf';   // the Tzuras HaDaf always opens on the daf itself; the translation-only view is never restored (the Interlinear switch is the way to the interlinear page)
  if (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 1100 && VIEW === 'split') VIEW = 'daf';   // a phone or tablet opens on the full daf; Split only when chosen
  let DSIDE = store.get('akiva:daf:dside', 'daf');   // the daf side in Split: the tzuras hadaf, or one text alone
  function setDside(d) {
    DSIDE = d; store.set('akiva:daf:dside', d);
    ['g', 'r', 't'].forEach(c => document.body.classList.toggle('only-' + c, d === c));
    document.querySelectorAll('#dside button').forEach(b => b.classList.toggle('on', b.dataset.d === d));
    setTimeout(() => { layout(); if (d !== 'daf' && U[d] && U[d].length && cur.col !== d) select(d, last[d] || 0); else { const u = U[cur.col] && U[cur.col][cur.i]; if (u) { u.el.scrollIntoView({ block: 'center' }); bubble(u); } } }, 80);
  }
  const trf = () => $('trf');
  /* which text the translation side shows: Gemara (Elucidated), Rashi, Tosafos, or follow the column that was clicked */
  let PANE = store.get('akiva:daf:pane', 'follow'), paneKind = 'g';
  const ROUTE = { g: '#/elucidated/' + P, r: '#/rashi/rashi-' + P, t: '#/tosafos/tos-' + P };
  function trWant(a, kind, dib) { return ROUTE[kind] + '/' + a + (kind !== 'g' && dib ? '/' + dib : ''); }
  function trGo(h) { const f = trf(); if (!f.getAttribute('src')) f.src = './' + h; else if (trWin && trWin.location.hash !== h) trWin.location.hash = h; }
  function trAmud(a) {
    if (VIEW === 'daf') return;
    const cur0 = trWin && trWin.location.hash.match(/^#\/(elucidated|rashi|tosafos)\/[\w-]+\/(\d+[ab])/);
    if (cur0 && cur0[2] === a) return;
    trGo(trWant(a, PANE === 'follow' ? paneKind : PANE));
  }
  function paneBtns() { document.querySelectorAll('#pane button').forEach(b => b.classList.toggle('on', b.dataset.p === PANE)); }
  function trHook() {
    const f = trf(); trWin = f.contentWindow; const d = f.contentDocument; if (!d || d.__dafHooked) return; d.__dafHooked = 1;
    const st = d.createElement('style'); st.textContent = '.dafsel{background:#fff176!important;border-radius:4px;box-shadow:0 0 0 2px #e2c044}.dafseg{outline:2px solid #e2c044;outline-offset:6px;border-radius:12px}.etb-daf{display:none!important}';
    d.head.appendChild(st);
    const app = d.getElementById('app'); if (app) app.classList.add('nav-off');
    trWin.addEventListener('hashchange', () => { const m = trWin.location.hash.match(/^#\/(?:elucidated|rashi|tosafos)\/(?:rashi-|rashbam-|tos-)?([\w-]+)\/(\d+[ab])/); if (m && m[1] === P && m[2] !== amud) load(m[2]); });
    d.addEventListener('click', e => {
      if (e.target.closest('a,button,sup,summary,details')) return;
      const sp = e.target.closest('.he, .en'); if (!sp) return;
      let he = sp; while (he && !(he.classList && he.classList.contains('he'))) he = he.previousElementSibling;
      if (!he && sp.parentElement) { he = sp.parentElement.previousElementSibling; }
      const sec = sp.closest('section.eseg'), dib = sp.closest('.tdib');
      let col, blk, list;
      if (sec) { col = 'g'; blk = +sec.dataset.i; list = [...sec.querySelectorAll('.etb-tx .he')]; }
      else if (dib) { col = /#\/rashi\//.test(trWin.location.hash) ? 'r' : 't'; blk = +dib.dataset.i; list = [...dib.querySelectorAll('.he')]; }
      else return;
      const k = Math.max(0, list.indexOf(he)), u = U[col].filter(v => v.blk === blk)[k];
      if (u) { fromTr = true; $('pop').dataset.min = ''; select(col, u.i); fromTr = false; }
    });
  }
  async function trSync(u) {
    noteSync(u);
    if (VIEW === 'daf' || !u) return;
    // what to show: the clicked column (Follow) or the chosen text
    let kind = PANE === 'follow' ? u.col : PANE, blk = null, k = 0;
    if (kind === 'g') { const g = u.col === 'g' ? u : (rev[u.col + (u.blk + 1)] || []).map(i => U.g[i])[0]; if (g) { blk = g.blk; k = U.g.filter(v => v.blk === g.blk).indexOf(g); } }
    else if (u.col === kind) { blk = u.blk; k = U[kind].filter(v => v.blk === u.blk).indexOf(u); }
    else if (u.col === 'g') { const l = linked(u).find(x => x.c === kind); if (l) { blk = l.b; k = 0; } }
    else { const g = (rev[u.col + (u.blk + 1)] || []).map(i => U.g[i])[0], l = g && linked(g).find(x => x.c === kind); if (l) { blk = l.b; k = 0; } }
    paneKind = kind;
    const want = trWant(amud, kind, blk != null ? blk + 1 : null);
    const d0 = trf().contentDocument, old = d0 && (d0.querySelector('section.eseg') || d0.querySelector('.tdib'));
    let nav = false;
    if (!trWin || !trWin.location.hash.startsWith(want.replace(/\/\d+$/, '')) || (kind !== 'g' && blk != null && trWin.location.hash !== want)) { nav = !!(trWin && trWin.location.hash.replace(/\/\d+$/, '') !== want.replace(/\/\d+$/, '')); trGo(want); }
    if (blk == null) return;
    for (let t = 0; t < 30; t++) {
      const d = trf().contentDocument; if (!d) return;
      const box = kind === 'g' ? d.querySelector('section.eseg[data-i="' + blk + '"]') : d.getElementById('d' + (blk + 1));
      const fresh = !nav || !old || !old.isConnected;
      if (box && fresh && (kind === 'g' || trWin.location.hash.includes(ROUTE[kind].slice(1) + '/'))) {
        d.querySelectorAll('.dafsel').forEach(x => x.classList.remove('dafsel')); d.querySelectorAll('.dafseg').forEach(x => x.classList.remove('dafseg'));
        const he = (kind === 'g' ? box.querySelectorAll('.etb-tx .he') : box.querySelectorAll('.he'))[k];
        if (he) { he.classList.add('dafsel'); let en = he.nextElementSibling; while (en && !en.classList.contains('en')) en = en.nextElementSibling; if (en) en.classList.add('dafsel'); }
        else box.classList.add('dafseg');
        if (!fromTr) (he || box).scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      await new Promise(r => setTimeout(r, 250));
    }
  }
  function noteSync(u) {
    if (VIEW !== 'split') return;
    const g = u.col === 'g' ? u : (rev[u.col + (u.blk + 1)] || []).map(i => U.g[i])[0];
    document.querySelectorAll('#nlist .nn.on').forEach(x => x.classList.remove('on'));
    const n = g && $('nlist').querySelector('.nn[data-b="' + g.blk + '"]');
    if (n) { n.classList.add('on'); const L = $('nlist'); L.scrollTo({ top: n.offsetTop - L.offsetTop - 8, behavior: 'smooth' }); }
  }
  function setView(v) {
    VIEW = v; store.set('akiva:daf:view', v);
    document.body.classList.toggle('split', v === 'split'); document.body.classList.toggle('tr', v === 'tr');
    document.querySelectorAll('.seg3 button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    document.documentElement.style.setProperty('--hdr', document.querySelector('header').offsetHeight + 'px');
    if (v !== 'daf' && amud) trAmud(amud);
    setTimeout(() => { layout(); const u = U[cur.col] && U[cur.col][cur.i]; if (u) { bubble(u); trSync(u); } }, 350);
  }

  // The Niddah print geometry contains word offsets and column transitions only.
  // Always bind to this edition's phrase objects, including every dibbur and its notes.
  const isNiddah = P === 'niddah';
  const nidIndex = isNiddah ? gz('data/daf/niddah-vagshal-v1.json.gz') : Promise.resolve(null);
  let pageMap = null, NMODE = store.get('akiva:daf:niddah:mode', store.get('akiva:daf:niddah:print', '1') === '1' ? 'print' : 'auto'), printed = NMODE === 'print';
  const nMode = $('nmode');
  // every other masechta: Vilna (the library's layouts) / TorahApp (the print's own line breaks, live) / Calculated
  const NOTOS = P === 'tamid', LKEY = NOTOS ? 'akiva:daf:layout:' + P : 'akiva:daf:layout';   // Tamid (only the Mefaresh, no Tosafos) keeps its own choice of layout
  let LMODE = isNiddah ? null : store.get(LKEY, 'vilna');
  if (!isNiddah) {
    nMode.innerHTML = '<option value="vilna">Vilna</option><option value="tlm">Vilna print (TorahApp)</option><option value="auto">Calculated</option>';
    nMode.title = 'Tzuras HaDaf version'; nMode.hidden = false; nMode.value = LMODE;
    nMode.onchange = () => { LMODE = nMode.value; store.set(LKEY, LMODE); nMode.blur(); $('pmin').click(); if (amud) load(amud); };
  }
  if (isNiddah) {
    document.body.classList.add('nid');
    nMode.hidden = false;
    nMode.value = NMODE;
    nMode.onchange = () => {
      NMODE = nMode.value; printed = NMODE === 'print';
      store.set('akiva:daf:niddah:mode', NMODE); store.set('akiva:daf:niddah:print', printed ? '1' : '0');
      
      if (NMODE !== 'auto') {
        ['inter', 'reflow'].forEach(id => { if ($(id).getAttribute('aria-pressed') === 'true') $(id).click(); });
        if (VIEW === 'tr') setView('daf');
        if (VIEW === 'split' && DSIDE !== 'daf') setDside('daf');
      }
      $('pmin').click(); nMode.blur();
      if (amud) load(amud); else layout();   // the margins differ by view, so the amud is rebuilt
      document.querySelector('.page').scrollTo(0, 0); window.scrollTo(0, 0);
    };
  }
  // The running title changes on the printed leaf, sometimes after the new chapter opens.
  const nidTitles = [
    ['2a','שמאי פרק ראשון'], ['13a','כל היד פרק שני'], ['21b','המפלת חתיכה פרק שלישי'],
    ['32a','בנות כותים פרק רביעי'], ['40a','יוצא דופן פרק חמישי'], ['48b','בא סימן פרק ששי'],
    ['55a','דם הנדה פרק שביעי'], ['57b','הרואה כתם פרק שמיני'],
    ['59b','האשה שהיא עושה פרק תשיעי'], ['65a','תינוקת פרק עשירי']
  ];
  function nidMargins(a, d, marginArt) {
    const right = $('mgR'), left = $('mgL'), isA = a.endsWith('a');
    const outer = isA ? left : right, inner = isA ? right : left;
    const orig = [...inner.querySelectorAll('.sec'), ...outer.querySelectorAll('.sec')];
    const extra = $('nidlinks'); extra.replaceChildren();
    function details(title, node) {
      const box = mk('details', 'nextra'); const titleEl = mk('summary');
      titleEl.textContent = title; box.append(titleEl, node); extra.appendChild(box);
    }
    for (const block of orig) {
      const title = block.querySelector('h4').textContent;
      if (block.querySelector('.na') || title.startsWith('גליון')) { block.remove(); continue; }
      if (title.startsWith('עין')) {
        block.querySelector('h4').remove();
        details('קישורי הלכה · Halachah links', block);
      } else if (title.startsWith('תוספות')) {
        block.querySelector('h4').remove(); details('תוספות רי״ד', block);
      } else if (title.startsWith('מסורת') && marginArt && marginArt.ms) {
        block.querySelector('h4').remove(); details('מסורת הש״ס · קישורים', block);
      }
    }
    function add(host, id, title, content, kind, cls, full = content) {
      const sec = mk('section', 'sec nmargin ' + cls);
      const button = mk('button', 'nsource');
      button.type = 'button'; button.title = title + ' · ' + a;
      button.setAttribute('aria-label', button.title);
      if (!cls.includes('facsimile')) button.appendChild(mk('h4', '', title));
      const text = mk('span', 'ncontent', content); button.appendChild(text);
      sec.appendChild(button); host.appendChild(sec);
      button.onclick = () => {
        $('pmin').click();
        const ref = 'niddah:' + a + ':' + id;
        let tab = TABS.find(q => q.ref === ref);
        if (!tab) {
          tab = { ref, kind: kind + ' · Niddah ' + a, title, short: title + ' ' + a,
            original: true, acts: '', html: '<div class="nread" dir="rtl">' + full + '</div>' };
          TABS.push(tab); if (TABS.length > 6) TABS.shift();
        }
        showTab(tab);
      };
      return sec;
    }
    const printSection = (host, id, label) => {
      const src = marginArt && marginArt[id];
      if (!src) return;
      add(host, id, label, '<img loading="eager" alt="' + label + '" src="data:image/png;base64,' + src + '">', 'וילנא · נהרדעא · וגשל', 'facsimile');
    };
    printSection(outer, 'em', 'עין משפט נר מצוה');
    printSection(inner, 'ms', 'מסורת הש״ס');
    const parts = ts => ts.map(t => '<span>' + t + '</span>').join(' ');
    const room = (d.g.length*35.2 + (a==='2a'?394:146) + (d.paired + (d.left?.[3]||0) + (d.right?.[3]||0))*31);
    const low = a==='2a' || (marginArt?.msH || 0) > room*.65;
    if (d.gilyon) {
      const notes = add(low ? extra : inner, 'gh', 'גליון הש״ס', parts(d.gilyon), 'Vilna · Sefaria', low ? 'gh nbelow' : 'gh');
      if (low) extra.prepend(notes);
    }
    if (d.rosh) {
      const blocks = parts(d.rosh), origin = 'Vilna 1883 · Sefaria';
      const available = host => Math.max(160, room - 90 - (host===outer ? marginArt?.emH||0 : (marginArt?.msH||0)+(low || !d.gilyon ? 0 : 70+parts(d.gilyon).length)));
      const show = (host, text, continuation) => {
        const sec = add(host,'rosh',continuation ? 'תוספות הרא״ש · המשך' : 'תוספות הרא״ש',text,origin,'rosh',blocks);
        sec.style.setProperty('--space', Math.max(6,Math.floor(available(host)/19.68))*19.68+'px');
      };
      const first = a==='2a'?inner:outer, second = first===inner?outer:inner;
      // Carry a long commentary to the opposite margin, preferring a dibbur boundary.
      if (blocks.length > available(first)*.87 && available(second)>360) {
        const target = blocks.length * available(first)/(available(first)+available(second));
        let cut = 0, distance = Infinity;
        const boundaries = /<\/span>|\s/g;
        let match, bold = false;
        while ((match=boundaries.exec(blocks))) {
          const pos = boundaries.lastIndex;
          const score = Math.abs(pos-target)+(match[0]==='</span>'?0:blocks.length*.13);
          if (score<distance && pos>blocks.length*.13 && pos<blocks.length*.87) { cut=pos; distance=score; }
        }
        if (cut) {
          const before=blocks.slice(0,cut),after=blocks.slice(cut);
          const open=before.lastIndexOf('<span>')>before.lastIndexOf('</span>');
          bold=before.lastIndexOf('<b>')>before.lastIndexOf('</b>');
          show(first, before+(bold?'</b>':'')+(open?'</span>':''),false);
          show(second,(open?'<span>':'')+(bold?'<b>':'')+after,true);
        } else show(first,blocks,false);
      } else show(first,blocks,false);
    }
    const credit = mk('div', 'nidcredit');
    credit.textContent = ('Niddah ' + a + ' · Nehardea / Vagshal' + (a==='49a'?' · Moznaim / HebrewBooks.org':'')) +
      '  ·  Tosfos HaRosh and Gilyon HaShas from the Vilna editions via Sefaria';
    extra.append(credit);
  }

  function measureDaf(map, daf) {
    if (!map || !map.g || !U.g.length || !document.querySelector('.page').clientWidth) return false;
    const tokens = {};
    for (const k of COLS) {
      tokens[k] = U[k].flatMap(u => {
        const h = (u.el0 || u.el).querySelector('.h');
        const words = h.textContent.trim().split(/\s+/).filter(Boolean);
        return words.map(word => ({u, word}));
      });
    }
    const right = amud.endsWith('a') ? 'r' : 't', left = right === 'r' ? 't' : 'r';
    const sides = [[left, map.left, false, map.l], [right, map.right, true, map.r]];
    const lastCut = q => q[q.length - 1];
    // A future text revision can change word counts. Show the full calculated daf until remeasured.
    if (lastCut(map.g) !== tokens.g.length || sides.some(([c,v]) => v ? lastCut(v[4]) !== tokens[c].length : tokens[c].length)) return false;
    const screen = document.querySelector('.body'), pg = document.querySelector('.page');
    const width = Math.max(1, pg.clientWidth - parseFloat(getComputedStyle(pg).paddingLeft) - parseFloat(getComputedStyle(pg).paddingRight));
    const W = 1200, p = 31, h = 35.2, start = amud === '2a' ? 394 : 146;
    const scale = width / 1576 * (fs / 24);
    document.body.classList.add('measured');
    screen.style.zoom = scale.toFixed(5);
    screen.querySelectorAll('.rosh').forEach(sec => {
      const content = sec.querySelector('.ncontent');
      if (!content) return;
      sec.classList.remove('nshort');
      const isLong = content.scrollHeight > parseFloat(sec.style.getPropertyValue('--space'))+3;
      sec.classList.toggle('nshort', isLong);
      let more = sec.querySelector('.more');
      if (isLong && !more) content.after(mk('span','more','לקריאה מלאה ↗'));
      if (!isLong && more) more.remove();
    });
    const old = daf.querySelector('.nprint');
    const id = [amud,document.body.classList.contains("cnik"), document.body.classList.contains('nonik'),document.body.classList.contains('plainfont'), $('hefont').value,document.fonts && document.fonts.status].join('/');
    if (old && old.dataset.key === id && old.dataset.fonts === String(fontEpoch)) {
      daf.style.height = old.dataset.height; return true;
    }
    vilnaOff(daf);
    const sheet = mk('div','vilna nprint'); sheet.dataset.key = id; sheet.dataset.fonts = String(fontEpoch);
    daf.appendChild(sheet); daf.classList.add('vl'); daf.classList.remove('layered');
    const rows = [];
    const top = j => start + j*h + (map.h != null && j>map.h ? 16 : 0);
    // The small word under the last line points to the next amud. Keep it outside the Gemara text.
    const cueWord = ({'2a':'כיון','49a':'רבי'})[amud];
    if (cueWord) {
      const cue = mk('button','catchword',cueWord);
      cue.type='button'; cue.style.top=top(map.g.length)+'px';
      cue.title='לעמוד הבא · '+AMUDIM[AMUDIM.indexOf(amud)+1];
      cue.onclick=()=>turn(1);
      sheet.appendChild(cue);
    }
    const bottom = top(map.g.length) + (cueWord ? 29 : 13);
    let end = bottom, tailStart = bottom + map.paired*p;
    function line(c, from, to, x0, x1, y, pitch, cls = '') {
      if (from >= to) return;
      const row = mk('div','vline '+c+' '+cls), ink = mk('span','ink');
      row.style.cssText = 'left:' + (x0*W) + 'px;top:' + y + 'px;width:' + ((x1-x0)*W) + 'px;height:' + pitch + 'px;line-height:' + pitch + 'px;';
      row.appendChild(ink); sheet.appendChild(row); end = Math.max(end, y+pitch);
      let current = null, part;
      for (let k = from; k < to; k++) {
        const {u,word} = tokens[c][k];
        if (u !== current) {
          current = u;
          if (k>from) ink.append(' ');
          const e = mk('span','ph piece'+(u.dh?' dh':''));
          e.dataset.c=c; e.dataset.i=u.i;
          part = mk('span','h'); e.appendChild(part); ink.appendChild(e);
          if (!u.els) {
            u.els=[]; u.el=e;
            u.el0.querySelectorAll(':scope > .mk,:scope > .h > .mk').forEach(m => e.insertBefore(m.cloneNode(true),part));
          }
          u.els.push(e);
        }
        part.textContent += (part.textContent ? ' ' : '')+word;
      }
      rows.push({row,ink,n:to-from,cls,pitch});
    }
    if (amud==='2a') {
      line('g',0,1,.3,.7,132,39,'mishnah');
      line('g',1,2,.34,.66,184,181,'opener');
    }
    map.g.forEach((to,j) => {
      const x0 = j>=map.l ? 0 : .298, x1 = j>=map.r ? 1 : .702;
      line('g',j?map.g[j-1]:(amud==='2a'?2:0),to,x0,x1,top(j),h,j===map.h?'hadran':'');
    });
    for (const [c,v,isRight,k] of sides) {
      if (!v) continue;
      const [head,n,pair,tail,cuts] = v;
      let j=0;
      const add = (fraction,y,pitch) => {
        line(c,j?cuts[j-1]:0,cuts[j],isRight?1-fraction:0,isRight?1:fraction,y,pitch);
        j++;
      };
      for (let z=0; z<head;z++) add(.486,z*p,p);
      const sectionHeight = top(k)-4*p-5;
      const step = Math.min(32,sectionHeight/Math.max(1,n));
      for (let z=0;z<n;z++) add(.262,4*p+z*step,step);
      for (let z=0;z<pair;z++) add(.486,bottom+z*p,p);
      for (let z=0;z<tail;z++) { add(1,tailStart,p); tailStart+=p; }
    }
    // The bilingual text includes short English continuations with no Hebrew token.
    // Keep them reachable by keyboard and by a small note marker beside the preceding phrase.
    COLS.forEach(c=>U[c].forEach((u,i)=>{
      if (!u.els) {
        const prev = U[c][i-1]?.els, next = U[c][i+1]?.els;
        const anchor = prev?.[prev.length-1] || next?.[0];
        if (!anchor) return;
        const note = mk('sup','ph piece fnm enonly','⁎');   // invisible: the English-only phrase stays reachable by keyboard, with no mark on the Hebrew
        note.dataset.c=c; note.dataset.i=i; note.title=u.en || '';
        if (prev) anchor.after(note); else anchor.before(note);
        u.el=note; u.els=[note]; return;
      }
      const last=u.els[u.els.length-1];
      u.el0.querySelectorAll(':scope > .fnm,:scope > .mfm').forEach(m=>last.appendChild(m.cloneNode(true)));
      if (c!=='g') u.els.forEach(e=>{const s=e.querySelector('.h');s.innerHTML=cites(s.innerHTML);});
      if (c===cur.col && u.i===cur.i) u.els.forEach(e=>e.classList.add('sel'));
      if (c!=='g' && u.dh && cur.col==='g' && U.g[cur.i] && U.g[cur.i].refs.some(([x,a,b])=>a===amud && (x===0?'r':'t')===c && b===u.blk+1)) u.els.forEach(e=>e.classList.add('lk'));
    }));
    // Measure a single batch, justify by word gaps, and constrain each line to its own physical column.
    rows.forEach(v=>{v.w=v.ink.getBoundingClientRect().width;v.max=v.row.getBoundingClientRect().width;});
    for(const {row,ink,w,max,n,cls} of rows) {
      if(!w || !max || cls==='opener' || cls==='mishnah') continue;
      if(w>max) ink.style.transform='scaleX('+((max-.35)/w).toFixed(5)+')';
      else if(n>1 && cls!=='hadran') ink.style.wordSpacing=Math.min(16,Math.max(0,(max-w-.75)/(n-1)/scale))+'px';
    }
    daf.style.minHeight=''; sheet.dataset.height=daf.style.height=Math.ceil(end+6)+'px';
    return true;
  }
  let fontEpoch=0;
  if (isNiddah && document.fonts) document.fonts.addEventListener('loadingdone',()=>{fontEpoch++; layout();});

  function layout() {
    const pgw = document.querySelector('.page').clientWidth; document.body.classList.toggle('narrowdaf', VIEW === 'split' && pgw < 820);
    const daf = $('daf'), g = colEl.g; if (!g) return;
    if (CZ && CZ.w === innerWidth) return;   // a double-tapped column stays zoomed until the window itself changes size
    CZ = null; document.body.classList.remove('colzoom');
    daf.style.zoom = ''; daf.style.width = ''; daf.classList.remove('fit');
    const topEl = document.querySelector('.top'); if (topEl) topEl.style.zoom = '';
    const bodyEl = document.querySelector('.body'); document.body.classList.remove('fitpage'); if (!document.body.classList.contains('measured')) bodyEl.style.zoom = '';
    if (isNiddah) {
      if (printed && vilnaOk() && VIEW !== 'tr' && measureDaf(pageMap, daf)) return;
      document.body.classList.remove('measured');
      document.querySelector('.body').style.zoom = '';
      if (VIEW === 'tr') return;
    }
    if (document.body.classList.contains('reflow') || document.body.classList.contains('ipage') || (VIEW === 'split' && DSIDE !== 'daf')) { vilnaOff(daf); daf.style.minHeight = ''; daf.style.height = ''; daf.classList.remove('layered'); return; }
    // A narrow screen (a phone, or a tablet held upright) keeps the tzuras hadaf: lay the page out at a full daf width and scale it to fit; pinch to zoom in.
    // a phone or tablet: the whole page — the daf with its margins (Ein Mishpat, Mesoras HaShas, Tosafos Rid, Gilyon …) — at one fixed width,
    // scaled to fit the screen upright or sideways; pinching zooms it all, the pop-up with it
    const FW = 1320, pgEl = document.querySelector('.page'), pcs = getComputedStyle(pgEl), pav = pgEl.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
    const fitOn = VIEW === 'daf' && !document.body.classList.contains('inter') && pav < FW - 10;
    if (fitOn) { document.body.classList.add('fitpage'); const z = (pav / FW).toFixed(4); bodyEl.style.zoom = z; if (topEl) topEl.style.zoom = z; }
    const DW = 860, avail = daf.clientWidth;
    let W = avail;
    if (!fitOn && avail < DW - 20) { daf.style.width = DW + 'px'; daf.style.zoom = (avail / DW).toFixed(4); daf.classList.add('fit'); W = DW; if (topEl) topEl.style.zoom = Math.max(avail / DW, 0.6).toFixed(3); }
    if (vilnaOk() && (isNiddah ? NMODE === 'vilna' : LMODE !== 'auto') && vilna(daf, W, VLC[P + '/' + amud + '/' + (LMODE || '')])) return;
    vilnaOff(daf);
    if (colEl.r && colEl.t && !daf.querySelector('.half.cont')) { tzLayers(daf, W); return; }
    daf.classList.remove('layered');
    const gw = Math.round(W * 0.47), lh = parseFloat(getComputedStyle(daf.querySelector('.half')).lineHeight) || 28;
    const top = Math.round(lh * 4 + 24);
    g.style.width = gw + 'px'; g.style.left = Math.round((W - gw) / 2) + 'px'; g.style.top = top + 'px';
    const side = Math.round(gw / 2 + 2 - 14 + 16);
    daf.querySelectorAll('.half').forEach(h => { h.querySelector('.sa').style.height = top + 'px'; const sb = h.querySelector('.sb'); sb.style.width = side + 'px'; sb.style.height = (g.offsetHeight + 12) + 'px'; });
    daf.style.height = ''; daf.style.minHeight = (Math.max(top + g.offsetHeight, ...[...daf.querySelectorAll('.half')].map(h => h.offsetTop + h.offsetHeight)) + 10) + 'px';   // never keep the height of the layout shown before (it cut the page off)
  }


  /* ---------- the Vilna page, line for line ----------
     The layout of each printed amud — which column each line of the Gemara, Rashi and Tosafos stands in, and where every line breaks —
     comes live from TorahApp's Daf Layout API (torahlm.org/daf/api; fetched when shown, never stored, credited with a link on the page).
     Our own phrases are poured into those lines, so every phrase stays a unit to tap, with its pop-up, English and notes. */
  const VLC = {};
  // masechtos TorahLM doesn't have: line positions read from the Vagshal (Vilna) print, with the app's own words on each line
  const LOCAL_LAYOUT = {};   // Niddah uses measureDaf with its own word offsets.
  const VLB = {};   // whole-masechta layout files (data/vilna/<masechta>.json.gz): Niddah's "Vilna" option
  function vilnaFetch(a) {
    const k = P + '/' + a + '/' + (LMODE || ''); if (k in VLC) return Promise.resolve(VLC[k]);
    const tlm = () => fetch('https://torahlm.org/json/daf/' + P.replace(/-/g, '_') + '/' + a).then(r => r.ok ? r.json() : null).then(j => j && j.data && j.data.blocks ? Object.assign({ _attr: j.attribution }, j.data) : null).catch(() => null);
    if (LMODE === 'tlm') return tlm().then(pg => pg || (VLB[P] ||= gz('data/vilna/' + P + '.json.gz' + (P === 'tamid' ? '?v=t2' : ''))).then(b => b && b[a] && b[a].blocks ? Object.assign({ _attr: { local: 1 } }, b[a]) : null)).then(pg => (VLC[k] = pg));
    // the library's own Vilna layout for the masechta (data/vilna/<masechta>.json.gz) first; an amud it lacks comes live from TorahApp
    if (!VLB[P]) VLB[P] = gz('data/vilna/' + P + '.json.gz' + (P === 'tamid' ? '?v=t2' : ''));
    return VLB[P].then(b => {
      const pg = b && b[a];
      if (pg && pg.blocks) return (VLC[k] = pg._attr ? pg : Object.assign({ _attr: { local: 1 } }, pg));
      if (isNiddah) return (VLC[k] = null);
      return fetch('https://torahlm.org/json/daf/' + P.replace(/-/g, '_') + '/' + a).then(r => r.ok ? r.json() : null).then(j => (VLC[k] = j && j.data && j.data.blocks ? Object.assign({ _attr: j.attribution }, j.data) : null)).catch(() => (VLC[k] = null));
    });
  }
  const vilnaOk = () => !document.body.classList.contains('inter') && !document.body.classList.contains('reflow') && !document.body.classList.contains('ipage') && !(VIEW === 'split' && DSIDE !== 'daf');
  function vilnaOff(daf) {
    daf.classList.remove('vl');   // also when the page was rebuilt for another amud
    const v = daf.querySelector('.vilna'); if (!v) return;
    v.remove();
    ['g', 'r', 't'].forEach(c => U[c].forEach(u => { if (u.el0) { u.el = u.el0; u.els = null; } }));
  }
  const vnorm = w => noNik(w).replace(/[^\u05D0-\u05EA"'״׳]/g, '').replace(/[״]/g, '"').replace(/[׳]/g, "'");
  const vcore = w => w.replace(/["']/g, '');
  function vilna(daf, W, page) {
    if (!page) return false;
    const bkOf = b => { const src = (((b.sections[0] || {}).lines || [])[0] || {}).sourceRanges; return src && src[0] && src[0][0] || ''; };
    // Rashi, or the Rashbam; on a masechta without Rashi (Tamid) the Mefaresh stands in its place
    const hasR = (page.blocks || []).some(b => /^rashbam_on|^rashi_on/.test(bkOf(b)));
    const colOf = b => { const bk = bkOf(b);
      return b.role === 'gemara' ? 'g' : /^rashbam_on|^rashi_on/.test(bk) ? 'r' : /^tosafot_on/.test(bk) ? 't' : !hasR && /^(mefaresh|meforash|mefaresh_on|commentary)/i.test(bk) || (!hasR && P === 'tamid' && b.role === 'commentary') ? 'r' : null; };
    const blocks = (page.blocks || []).map(b => ({ b, c: colOf(b) })).filter(x => x.c && U[x.c] && U[x.c].length);
    if (!blocks.length || !blocks.some(x => x.c === 'g')) return false;
    vilnaOff(daf);
    const Hf = page.heightOfWidth * W;
    const box = mk('div', 'vilna'); daf.appendChild(box); daf.classList.add('vl'); daf.classList.remove('layered');
    let maxB = 0;
    const start = {}, lastOf = {}; blocks.forEach((x, k) => lastOf[x.c] = k);   // a text set in two blocks (TorahApp's Mefaresh on Tamid: one per side) goes on from where the first left off
    for (const [bi, { b, c }] of blocks.entries()) {
      // our words, in order, each remembering its phrase
      const T = [];
      U[c].forEach(u => { const src = u.el0 || u.el, h = src.querySelector('.h'); const txt = (h ? h.textContent : src.textContent).replace(/\s+/g, ' ').trim();
        txt.split(' ').filter(Boolean).forEach(w => T.push({ u, w, n: vcore(vnorm(w)) })); });
      // the printed lines, with their words (abbreviations expanded where the page gives them)
      const L = [];
      b.sections.forEach(sec => { const pitch = (sec.bottom - sec.top) * Hf / Math.max(1, sec.lineCount), pl = page.placements[sec.placement] || [0, 1];
        sec.lines.forEach((ln, i) => { const ws = (ln.text || '').split(/\s+/).filter(Boolean); const ex = {}; (ln.abbreviations || []).forEach(a => ex[a.word] = (a.expansion || '').split(/\s+/));
          const words = []; ws.forEach((w, k) => (ex[k] ? ex[k] : [w]).forEach(x => words.push(vnorm(x))));
          L.push({ ln, sec, words, y: sec.top * Hf + i * pitch, pitch, x0: pl[0] * W, x1: pl[1] * W }); }); });
      // match the printed lines to our words: the last printed word of each line found among the next few of ours
      let p = start[c] || 0;
      const eq = (a, bw) => { const x = vcore(a); if (!x || !bw) return false; return x === bw || (x.length > 3 && bw.length > 3 && (x.startsWith(bw) || bw.startsWith(x))) || x.replace(/^ו/, '') === bw.replace(/^ו/, ''); };
      L.forEach((l, li) => {
        l.from = p; if (l.ln.status === 'catchword' || l.ln.status === 'other_text') { l.to = p; return; }
        let q = p, hit = false;
        for (const w of l.words) {
          if (/"/.test(w) && vcore(w).length >= 2 && vcore(w).length <= 5) {   // an abbreviation in the print: its letters open our next words
            const c2 = vcore(w); let k = -1;
            for (let j = q; j < Math.min(T.length, q + 6); j++) { if ([...c2].every((ch, i2) => T[j + i2] && T[j + i2].n[0] === ch)) { k = j; break; } if (eq(w, T[j].n)) { k = j; break; } }
            if (k >= 0) { q = k + (eq(w, T[k].n) ? 1 : c2.length); hit = true; }
            continue;
          }
          for (let j = q; j < Math.min(T.length, q + 7); j++) if (eq(w, T[j].n)) { q = j + 1; hit = true; break; }
        }
        if (!hit) q = Math.min(T.length, p + l.words.length);
        l.to = Math.max(p, q); p = l.to;
      });
      const realLines = L.filter(l => l.ln.status !== 'catchword' && l.ln.status !== 'other_text');
      if (bi === lastOf[c] && realLines.length && p < T.length && !(page.carry && page.carry[c])) realLines[realLines.length - 1].to = T.length;   // anything left joins the last line
      start[c] = p;
      // draw each line, its words grouped back into their phrases
      L.forEach(l => {
        const d = mk('div', 'vline ' + c); d.style.cssText = 'top:' + l.y.toFixed(1) + 'px;right:' + (W - l.x1).toFixed(1) + 'px;width:' + (l.x1 - l.x0).toFixed(1) + 'px;height:' + l.pitch.toFixed(1) + 'px;line-height:' + l.pitch.toFixed(1) + 'px;font-size:' + (l.pitch * (c === 'g' ? .74 : .72)).toFixed(1) + 'px';
        const al = l.ln.textAlignment; if (al === 'center') d.classList.add('vc'); else if (al === 'left' || l.ln.status === 'catchword') d.classList.add('vleft'); else if (al === 'right') d.classList.add('vright');
        if (l.ln.openingBox) d.classList.add('vpk');
        if (l.ln.status === 'catchword') { d.textContent = l.ln.text; d.classList.add('vcw'); box.appendChild(d); maxB = Math.max(maxB, l.y + l.pitch); return; }
        if (l.ln.status === 'other_text') { d.textContent = l.ln.text; d.classList.add('vprev'); d.title = 'Continued from the previous amud'; box.appendChild(d); maxB = Math.max(maxB, l.y + l.pitch); return; }
        let run = null;
        for (let k = l.from; k < l.to; k++) {
          const t = T[k];
          if (!run || run.u !== t.u) { run = { u: t.u, ws: [] }; const sp = mk('span', 'ph piece' + (t.u.dh ? ' dh' : '')); sp.dataset.c = t.u.col; sp.dataset.i = t.u.i; run.el = sp; run.h = mk('span', 'h', ''); sp.appendChild(run.h);
            (t.u.els ||= []).push(sp); if (t.u.els.length === 1) { t.u.el = sp; (t.u.el0.querySelectorAll(':scope > .mk, :scope > .h > .mk') || []).forEach(m => sp.insertBefore(m.cloneNode(true), sp.firstChild)); }
            d.appendChild(sp); d.appendChild(document.createTextNode(' ')); }
          run.h.textContent += (run.h.textContent ? ' ' : '') + t.w;   // the words go in the phrase's text, never inside a margin marker
        }
        box.appendChild(d); maxB = Math.max(maxB, l.y + l.pitch);
      });
    }
    // the end marks of each phrase (footnote numbers, meforshim) go on its last piece; Tosafos and Rashi citations stay tappable
    ['g', 'r', 't'].forEach(c => U[c].forEach(u => { if (!u.els) { u.els = null; return; } const lastP = u.els[u.els.length - 1];
      (u.el0.querySelectorAll(':scope > .fnm, :scope > .mfm') || []).forEach(m => lastP.appendChild(m.cloneNode(true)));
      if (c !== 'g') u.els.forEach(e => { const h = e.querySelector('.h'); h.innerHTML = cites(h.textContent); }); }));
    // squeeze any line our letters make too long for its column
    box.querySelectorAll('.vline').forEach(d => { if (d.scrollWidth > d.clientWidth + 1) { const f = parseFloat(d.style.fontSize); d.style.fontSize = Math.max(f * .5, f * d.clientWidth / d.scrollWidth - .2).toFixed(1) + 'px'; } });
    daf.style.minHeight = ''; daf.style.height = Math.ceil(maxB + 10) + 'px';
    { const a = page._attr || {}; const esc2 = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      const notes = [].concat(page.superMargin || [], page.unplaced || []).map(n => '<div class="vlnote" dir="rtl">' + esc2(n.text || '') + '</div>').join('');   // text the Vilna prints outside the lines (e.g. Tosafos in Nedarim's margin): part of the page
      const cr = mk('div', 'vlcred', notes + (a.local ? esc2(a.credit || 'Vilna Tzuras HaDaf · Shas & Halachah Library') : 'Made by <a href="' + esc2(a.link || 'https://torahapp.org') + '" target="_blank" rel="noopener">TorahApp</a>. Experimental: this layout may have mistakes; please email torahapp.org@gmail.com for corrections.')); cr.style.top = Math.ceil(maxB + 6) + 'px'; box.appendChild(cr); daf.style.height = Math.ceil(maxB + 28) + 'px'; }
    return true;
  }

  /* The printed tzuras hadaf on every amud with both Rashi and Tosafos: the Gemara and the two commentaries are three layers laid over
     one another, each shaped by invisible spacers (the method of the open-source daf-renderer, MIT, Dan Jutan & Shaun Regenbaum).
     The spacer heights come from measuring the real text, so each amud takes the shape it has in the Vilna page:
       double-wrap  — the Gemara is short: both commentaries wrap around it, then run side by side, and the longer finishes across the page;
       stairs       — one commentary ends beside the Gemara: the Gemara widens into its place, the other commentary continues under it;
       double-extend — the Gemara is long: it widens under both commentaries. */
  function tzLayers(daf, W) {
    daf.classList.add('layered'); daf.style.setProperty('--W', W + 'px');
    const R = daf.querySelector('.half.r'), L = daf.querySelector('.half.l'), G = colEl.g;
    const PH = 26, PV = 8, gw = Math.round(W * 0.47), sw = Math.round((W - gw) / 2) - PH / 2, BIG = 99999;
    const sp = (host, cls) => { let e = host.querySelector(':scope > .' + cls); if (!e) { e = mk('div', 'tzsp ' + cls); host.insertBefore(e, host.firstChild); } return e; };
    // spacers: each commentary — start (top band: its own half), mid (the side column beside the Gemara), end (its half under the Gemara)
    const H = {}; [[R, 'left'], [L, 'right']].forEach(([h, opp]) => {
      h.querySelectorAll(':scope > .sa, :scope > .sb').forEach(x => x.style.display = 'none');
      const se = sp(h, 'tze'), sm = sp(h, 'tzm'), ss = sp(h, 'tzs');   // inserted in reverse: start, mid, end
      Object.assign(ss.style, { float: opp, width: (W / 2 + PH / 2) + 'px', clear: 'none' });
      Object.assign(sm.style, { float: opp, width: (W - sw) + 'px', clear: 'both', marginTop: PV + 'px' });
      Object.assign(se.style, { float: opp, width: (W / 2 + PH / 2) + 'px', clear: 'both' });
      H[h === R ? 'r' : 'l'] = { ss, sm, se };
    });
    // the Gemara: a full-width start spacer, then one side spacer beside each commentary's side column
    const gl = sp(G, 'tzgl'), gr = sp(G, 'tzgr'), gs = sp(G, 'tzgs');
    Object.assign(gs.style, { display: 'block', width: W + 'px', float: 'none' });
    Object.assign(gr.style, { float: 'right', width: (sw + PH) + 'px', clear: 'none' });
    Object.assign(gl.style, { float: 'left', width: (sw + PH) + 'px', clear: 'none' });
    const lh = parseFloat(getComputedStyle(R).lineHeight) || 28, h3 = R.querySelector('h3');
    const S = Math.round((h3 ? h3.offsetHeight : 0) + 4 * lh);
    const set = (hr, hl, er, el) => {
      H.r.ss.style.height = H.l.ss.style.height = S + 'px'; gs.style.height = (S + PV) + 'px';
      H.r.sm.style.height = Math.max(0, hr) + 'px'; gr.style.height = Math.max(0, hr) + 'px';
      H.l.sm.style.height = Math.max(0, hl) + 'px'; gl.style.height = Math.max(0, hl) + 'px';
      H.r.se.style.height = Math.max(0, er) + 'px'; H.l.se.style.height = Math.max(0, el) + 'px';
    };
    const bot = h => { const ps = h.querySelectorAll('.ph'), p = ps[ps.length - 1]; if (!p) return 0; let y = 0, e = p; y = p.offsetTop + p.offsetHeight; return y; };
    const top0 = S + PV;
    // 1. each text in its narrow place: the Gemara in the middle column, each commentary in its side column
    set(BIG, BIG, 0, 0);
    const mainH = bot(G) - top0, side = { r: bot(R) - top0, l: bot(L) - top0 };
    let shape;
    if (mainH <= side.r && mainH <= side.l) {
      // double-wrap: the commentaries beside the Gemara all the way down; then side by side until the shorter ends
      set(mainH, mainH, BIG, BIG);
      const after = top0 + mainH + PV, er = bot(R) - after, el = bot(L) - after, e = Math.max(0, Math.min(er, el));
      set(mainH, mainH, e, e); shape = 'double-wrap';
    } else {
      const shortK = side.r <= side.l ? 'r' : 'l', longK = shortK === 'r' ? 'l' : 'r';
      const sh = Math.max(0, side[shortK]);
      const hs = { r: BIG, l: BIG }; hs[shortK] = sh; set(hs.r, hs.l, 0, 0);
      const main2 = bot(G) - top0;
      if (main2 <= side[longK]) { hs[longK] = main2; set(hs.r, hs.l, 0, 0); shape = 'stairs'; }
      else { set(Math.max(0, side.r), Math.max(0, side.l), 0, 0); shape = 'double-extend'; }
    }
    daf.dataset.shape = shape;
    daf.style.minHeight = ''; daf.style.height = (Math.max(bot(R), bot(L), bot(G)) + 12) + 'px';
  }
  let rz, rzW = innerWidth; window.addEventListener('resize', () => { if (innerWidth === rzW) return; rzW = innerWidth; clearTimeout(rz); rz = setTimeout(layout, 80); });   // the address bar coming and going changes only the height: no new layout
  document.fonts && document.fonts.ready.then(() => layout());

  async function load(a, keep) {
    if (!AMUDIM.includes(a)) a = AMUDIM[0];
    amud = a; store.set(KEY, a); if (location.hash.slice(1) !== a) history.replaceState(null, '', '#' + a);
    $('amud').value = a; trAmud(a);
    const snippets = isNiddah ? gz('data/daf/niddah-print-v1/' + Math.floor(AMUDIM.indexOf(a)/6) + '.json.gz') : null;
    let [etb, ra, to, mg, X] = await Promise.all([gz(`data/etb/${P}/${a}.json.gz`), gz(`data/tos/rashi-${P}/${a}.json.gz`), gz(`data/tos/tos-${P}/${a}.json.gz`), gz(`data/daf/${P}/${a}.json.gz`), gz(`data/x/${P}/${a}.json.gz`)]);
    // Bava Basra from 29a and Pesachim's tenth perek have the Rashbam in Rashi's place
    let rb = false; if (P === 'bava-batra' || P === 'pesachim') { const x = await gz(`data/tos/rashbam-${P}/${a}.json.gz`); if (x && x.d && x.d.length) { ra = x; rb = true; } }
    ROUTE.r = '#/rashi/' + (rb ? 'rashbam-' : 'rashi-') + P;
    NAME.r = rb ? 'Rashbam' : 'Rashi'; HE.r = rb ? 'רַשְׁבַּ״ם' : 'רַשִׁ״י';
    await ready;
    const [index, art] = await Promise.all([nidIndex, snippets]);
    if (amud !== a) return;
    pageMap = index && index[a];
    U = { g: [], r: [], t: [] }; rev = {};
    const n = parseInt(a, 10), idxA = AMUDIM.indexOf(a), cur_pk = PEREK.filter(x => AMUDIM.indexOf(x[0]) <= idxA).pop(), pk = cur_pk ? cur_pk[1].split('—').pop().trim() : '';
    $('ti').textContent = pk + '   ' + (cur_pk ? cur_pk[1].split('—')[0].trim() : '') + '   ' + M.he;
    $('dl').textContent = dafHe(a).split(' ')[1].replace(/[׳״]/g, '') + (a.endsWith('a') ? '.' : ':');
    if (pageMap) {
      document.body.classList.toggle('amuda', a.endsWith('a'));
      const heading = nidTitles.filter(([from]) => AMUDIM.indexOf(from)<=idxA).pop();
      if (heading) $('ti').textContent = heading[1]+' נדה';
      if (a==='2a' || a==='73a') $('dl').textContent = $('dl').textContent.replace(/\.$/, '');
    }
    $('en').innerHTML = a.toUpperCase() + '';
    const daf = $('daf'); daf.innerHTML = '';
    const has = x => !!(x && x.d && x.d.length);
    if (has(ra) !== has(to)) {
      // Only one commentary on this amud (Tamid has no Tosafos, some amudim no Rashi): as in the print, it fills both
      // sides around the Gemara, starting on the right and continuing on the left.
      const c = has(ra) ? 'r' : 't', data = c === 'r' ? ra : to;
      const len = x => (x.h || '').length + x.s.reduce((n, sct) => n + (sct[2] || []).reduce((m, p) => m + (p[0] || '').length, 0), 0);
      const tot = data.d.reduce((n, x) => n + len(x), 0);
      const hs = [0, 1].map(k => { const h = mk('div', 'half ' + (k === 0 ? 'r' : 'l')); h.dataset.c = c; h.tabIndex = 0;
        h.appendChild(mk('div', 'sa')); h.appendChild(mk('div', 'sb'));
        if (k === 0) h.appendChild(mk('h3', '', HE[c])); else h.classList.add('cont');
        daf.appendChild(h); return h; });
      colEl[c] = hs[0];
      buildCom(c, data, hs[0], 0, Infinity, { h2: hs[1], at: tot / 2 });
      const other = c === 'r' ? 't' : 'r'; colEl[other] = null;
    } else {
    const order = a.endsWith('a') ? ['r', 't'] : ['t', 'r']; // Rashi toward the binding (right on amud a, left on amud b)
    order.forEach((c, k) => {
      const h = mk('div', 'half ' + (k === 0 ? 'r' : 'l')); h.dataset.c = c; h.tabIndex = 0;
      h.appendChild(mk('div', 'sa')); h.appendChild(mk('div', 'sb'));
      h.appendChild(mk('h3', '', HE[c]));
      colEl[c] = h; daf.appendChild(h);
      buildCom(c, c === 'r' ? ra : to, h);
    });
    }
    const g = mk('div', 'gem'); g.dataset.c = 'g'; g.tabIndex = 0; colEl.g = g; daf.appendChild(g);
    buildGem(etb, g); U.g._etb = etb;
    $('nlist').innerHTML = etb ? etb.d.map((x, b) => x.fn && etb.notes && etb.notes[x.fn] ? '<div class="nn" data-b="' + b + '"><b>' + x.fn + '.</b> ' + etb.notes[x.fn] + '</div>' : '').join('') || '<p class="muted">No notes on this amud.</p>' : '';
    $('nlist').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    $('nlist').querySelectorAll('.nn').forEach(n => n.onclick = e => { if (e.target.closest('a')) return; const v = U.g.find(w => w.blk === +n.dataset.b); if (v) { $('pop').dataset.min = ''; select('g', v.i); } });
    margins(mg, a, etb);
    if (isNiddah) {
      $('nidlinks').replaceChildren();
      if (pageMap && NMODE === 'print') nidMargins(a, pageMap, art && art[a]);   // the Vagshal view shows the print's own margins; Vilna and Calculated keep the linked text ones
    }
    U.g._X = X;
    try { meforshim(X); } catch (e) { console.warn('meforshim', e); }
    // footnote numbers stay off the Hebrew of the daf; the note, with its number, is in the pop-up
    ['g', 'r', 't'].forEach(c => U[c].forEach(u => { u.el0 = u.el; u.els = null; }));
    if (isNiddah ? NMODE === 'vilna' : LMODE !== 'auto') vilnaFetch(a).then(pg => { if (amud === a && pg) layout(); });
    layout();
    // links Gemara phrase → dibbur (and back)
    U.g.forEach(u => u.refs.forEach(([k, am, idx]) => { if (am !== a) return; const c = k === 0 ? 'r' : 't'; (rev[c + idx] ||= []).push(u.i); }));
    last = { g: 0, r: 0, t: 0 };
    if (keep == null) $('pop').dataset.min = '1'; // no pop-up until the reader clicks, taps or uses the keys
    const startCol = keep && U[keep.col].length ? keep.col : 'g';
    select(startCol, keep === 'end' ? U.g.length - 1 : 0, { scroll: false });
    if (isNiddah) document.querySelector('.page').scrollTo(0,0);
    window.scrollTo({ top: 0 });
  }

  const blkPhrases = (c, b) => U[c].filter(u => u.blk === b);
  function linked(u) {
    if (u.col === 'g') return u.refs.filter(r => r[1] === amud).map(([k, , idx]) => { const c = k === 0 ? 'r' : 't'; return { c, b: idx - 1 }; }).filter(x => U[x.c].some(v => v.blk === x.b));
    return (rev[u.col + (u.blk + 1)] || []).map(i => ({ c: 'g', i }));
  }

  const fmtEn = t => '<span class="lit">' + (t || '').replace(/(\([^)]*\)|\[[^\]]*\])/g, '</span><span class="add">$1</span><span class="lit">') + '</span>';
  const dhText = (c, b) => blkPhrases(c, b).map(v => v.dh ? '<b>' + v.he + '</b> –' : (v === U[cur.col][cur.i] ? '<span class="cur">' + v.he + '</span>' : v.he)).join(' ');
  function card(u) {
    const cc = $('cc'); cc.innerHTML = '';
    const items = u.col === 'g' ? linked(u).filter(l => l.c !== 'g') : [];
    for (const { c, b } of items) { const dh = U[c].find(v => v.blk === b && v.dh); const bt = mk('button', 'bc', (c === 'r' ? 'רש״י' : 'תוספות') + ' ד״ה ' + noNik(dh ? dh.he : '') + ' ←'); bt.onclick = () => select(c, dh.i); cc.appendChild(bt); }
    if (u.col !== 'g') { const g = rev[u.col + (u.blk + 1)] || []; if (g.length) { const bt = mk('button', 'bc', '↩ גמ׳: ' + noNik(U.g[g[0]].he)); bt.onclick = () => select('g', g[0]); cc.appendChild(bt); } }
  }
  const SHOW = Object.assign({ cm2: 0, bg: 1, sv: 1, el: 1, com: 1, fn: 1, mf: 1, sm: 1, ks: 1, nk: 0, bk: 1, dy: 1, cp: 0 }, (() => { try { return JSON.parse(localStorage.getItem('akiva:daf:popshow') || '{}'); } catch { return {}; } })());
  const LBL = { cm2: 'Rashi & Tosafos text in the Gemara pop-up', mf: 'Meforshim on Rashi & Tosafos', bg: 'Concept Background', sv: "Shakla v'Tarya", el: 'Elucidation & Meforshim Flow', fn: 'Footnotes', sm: 'Rashi/Tosafos summary', ks: 'Kasha / Teirutz', nk: 'Rashi/Tosafos with nikkud', bk: 'Sages & concepts', dy: 'Kollel Iyun Hadaf background', cp: 'Compact: English only' };
  const pn = t => SHOW.nk ? t : noNik(t);
  function popSet() {
    const p = $('pset'); p.innerHTML = Object.keys(LBL).map(k => '<label><input type="checkbox" data-k="' + k + '"' + (SHOW[k] ? ' checked' : '') + '> ' + LBL[k] + '</label>').join('');
    p.querySelectorAll('input').forEach(i => i.onchange = () => { SHOW[i.dataset.k] = i.checked ? 1 : 0; store.set('akiva:daf:popshow', JSON.stringify(SHOW)); bubble(U[cur.col][cur.i]); });
  }
  /* sages and concepts on the phrase, with the Kollel Iyun Hadaf (dafyomi.co.il) background entry it points to */
  const DY_RELAY = 'https://akiva-publishing-kisvei-rav-tzadok.akivagutnicki.workers.dev/dafyomi-page?p=';
  const DYC = {};
  function bgHtml(u) {
    if (!SHOW.bk || !u.bgs || !u.bgs.length) return '';
    return '<div class="nh">' + (u.bgs.some(g => g[3] === 'sage') && u.bgs.every(g => g[3] === 'sage') ? 'SAGES' : 'BACKGROUND') + '</div>' + u.bgs.map((g, k) => '<div class="nt bg1"><b>' + g[0] + '</b>' + (g[3] === 'sage' ? ' <span class="muted">(sage)</span>' : '') + ' — ' + g[1]
      + (g[2] && SHOW.dy ? '<div class="dy" data-k="' + k + '"></div><button class="dyb" data-dy="' + g[2] + '" data-lbl="' + g[0].replace(/"/g, '&quot;') + '">Kollel Iyun Hadaf background ›</button>' : '') + '</div>').join('');
  }
  async function dyEntry(url) {
    const u = new URL(url), id = decodeURIComponent(u.hash.slice(1));
    if (!/^\d+$/.test(id)) return null;   // only a numbered entry; an amud-level link stays a link
    const page = DYC[u.pathname] || (DYC[u.pathname] = fetch(DY_RELAY + encodeURIComponent(u.pathname)).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => new DOMParser().parseFromString(t, 'text/html')));
    const doc = await page;
    const a = doc.querySelector('a[name="' + id + '"], [id="' + id + '"]'); if (!a) return null;
    let blk = a; while (blk.parentElement && blk.parentElement !== doc.body && !/^(P|TR|LI|DIV|TD)$/.test(blk.tagName)) blk = blk.parentElement;
    const isHead = n => n !== blk && n.querySelector && n.querySelector('a[name]') && /^\d+$/.test(n.querySelector('a[name]').getAttribute('name') || '');
    const parts = [blk]; let n = blk.nextElementSibling;
    while (n && parts.length < 14 && !isHead(n)) { parts.push(n); n = n.nextElementSibling; }
    const clean = el => el.textContent.replace(/\s+/g, ' ').trim();
    const out = parts.map(clean).filter(Boolean);
    return out.length ? out : null;
  }
  async function fillDy(u) {
    if (!SHOW.dy || !u.bgs) return;
    for (const el of $('popb').querySelectorAll('.dy')) {
      const g = u.bgs[+el.dataset.k];
      try { const t = await dyEntry(g[2]); if (U[cur.col][cur.i] !== u || !t) continue;
        el.innerHTML = '<div class="dyh">' + t[0].replace(/</g, '&lt;') + '</div>' + t.slice(1, 4).map(x => '<p>' + x.replace(/</g, '&lt;') + '</p>').join('') + (t.length > 4 ? '<p class="muted">…</p>' : '');
      } catch {}
    }
  }
  /* the Kollel Iyun Hadaf page in the side panel, in this page's look, scrolled to the entry */
  async function openDy(url, label) {
    const u = new URL(url), id = decodeURIComponent(u.hash.slice(1));
    const had = TABS.find(x => x.ref === url); if (had) return showTab(had);
    const t = { ref: url, kind: 'Dafyomi Background · Kollel Iyun Hadaf', title: label || 'Background', short: label || 'Background', acts: '<a class="pill" href="' + url + '">Original page ↗</a>', html: '<p class="muted">Opening the page…</p>' };
    TABS.push(t); if (TABS.length > 6) TABS.shift(); showTab(t);
    try {
      const page = DYC[u.pathname] || (DYC[u.pathname] = fetch(DY_RELAY + encodeURIComponent(u.pathname)).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(x => new DOMParser().parseFromString(x, 'text/html')));
      const doc = await page, box = document.createElement('div');
      const KEEP = /^(P|BR|B|STRONG|I|EM|U|OL|UL|LI|TABLE|TBODY|TR|TD|TH|H1|H2|H3|H4|H5|BLOCKQUOTE|SPAN|DIV|SUP|SUB|DL|DT|DD)$/;
      const walk = (n, into) => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { into.appendChild(document.createTextNode(c.nodeValue)); continue; } if (c.nodeType !== 1) continue;
        const tag = c.tagName.toUpperCase(); if (/^(SCRIPT|STYLE|IMG|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|NOSCRIPT|HEAD|TITLE|META|LINK|SVG)$/.test(tag)) continue;
        const nm = c.getAttribute('name') || c.getAttribute('id');
        const T = KEEP.test(tag) ? tag : tag === 'FONT' ? 'SPAN' : tag === 'CENTER' ? 'DIV' : tag === 'A' ? 'SPAN' : null;
        if (!T) { walk(c, into); continue; } const el = document.createElement(T); if (nm) el.id = 'dy-' + nm;
        if (/[\u05d0-\u05ea]/.test(c.textContent) && !/[A-Za-z]{3}/.test(c.textContent)) { el.setAttribute('dir', 'rtl'); el.className = 'he'; }
        walk(c, el); into.appendChild(el); } };
      walk(doc.body, box);
      t.html = '<div class="dyp">' + box.innerHTML + '</div><p class="dyc">From the Kollel Iyun Hadaf of Har Nof (dafyomi.co.il), shown in reader view. <a href="' + url + '">Open the original page ↗</a></p>';
    } catch (e) { t.html = '<p>The page could not be loaded here. <a href="' + url + '">Open it on dafyomi.co.il ↗</a></p>'; }
    if (t.on) { showTab(t); const hit = id && document.querySelector('#side #' + CSS.escape('dy-' + id)); if (hit) { const blk = hit.closest('p,li,tr,div,dd') || hit; blk.classList.add('dy-hit'); setTimeout(() => blk.scrollIntoView({ block: 'start' }), 40); } }
  }
  function bubble(u) {
    const pop = $('pop');
    if (!u || !document.body.classList.contains('bub') || pop.dataset.min === '1') { pop.hidden = true; document.body.classList.remove('popopen'); return; }
    pop.classList.toggle('compact', !!SHOW.cp);
    const S = U.g._etb && u.col === 'g' ? U.g._etb.d[u.blk] : null;
    const boxKind = t => /Background/i.test(t) ? 'bg' : /Shakla/i.test(t) ? 'sv' : 'el';
    const box = x => x && SHOW[boxKind(x[0])] ? '<div class="bx ' + boxKind(x[0]) + '"><div class="bt">' + x[0] + '</div>' + x[1] + '</div>' : '';
    const bl = S ? (S.b || []) : [], cut = bl.indexOf(0);
    let before = S && u.first ? (cut < 0 ? bl : bl.slice(0, cut)).map(box).join('') : '', after = S && u.last && cut >= 0 ? bl.slice(cut + 1).map(box).join('') : '';
    if (u.col !== 'g') {
      const cbox = (t, x, cls) => '<div class="bx ' + cls + '">' + (t ? '<div class="bt">' + t + '</div>' : '') + x + '</div>';
      before = (SHOW.sm && u.sum && u.dh ? u.sum.map(([t, x]) => cbox(t, x, 'bg')).join('') : '') + (SHOW.ks && u.sec && u.sec[1] && u.first ? cbox(u.sec[0], u.sec[1], 'sv') : '');
    }
    const noteG = S && u.last && U.g._etb.notes && U.g._etb.notes[S.fn] ? '<div class="nt"><b>' + S.fn + '.</b> ' + U.g._etb.notes[S.fn] + '</div>' : '';
    const nn = (u.fns || []).map(f => notes[u.col][f]).filter(Boolean).map(n => '<div class="nt">' + n + '</div>').join('');
    const items = u.col === 'g' ? linked(u).filter(l => l.c !== 'g') : [];
    const com = !SHOW.cm2 ? '' : items.map(({ c, b }) => '<div class="bk" data-c="' + c + '" data-b="' + b + '"><span class="bl">' + (c === 'r' ? 'רש״י' : 'תוספות') + ' ←</span>' + blkPhrases(c, b).map(v => v.dh ? '<b>' + pn(v.he) + '</b> –' : cites(pn(v.he))).join(' ') + '</div>').join('');
    const mfs = SHOW.mf && u.mf && u.mf.length ? '<div class="nh">MEFORSHIM · מְפָרְשִׁים</div>' + u.mf.map(x => '<div class="nt mf"><b>' + x.n + ':</b> <span class="he">' + x.h + '</span></div>').join('') : '';
    const fns = SHOW.fn && (noteG || nn) ? '<div class="nh">NOTES' + (S && u.last && S.fn ? ' · ' + S.fn : '') + '</div>' + noteG + nn : '';
    if (SHOW.cp) { $('popb').innerHTML = '<div class="cpt">' + fmtEn(u.en) + '</div>'; } else
    $('popb').innerHTML = before
      + '<div class="bh">' + (S && u.first ? '<div class="sct">' + (S.k === 'MISHNAH' ? 'Mishnah' : 'Gemara') + ' · ' + S.t + '</div>' : '') + '<span class="he' + (u.dh ? ' dhu' : '') + '">' + (u.col === 'g' ? (document.body.classList.contains('nonik') ? noNik(u.he) : u.he) : pn(u.he)) + '</span> — ' + fmtEn(u.en) + '</div>'
      + bgHtml(u)
      + after
      + (com ? '<div class="cm2">' + com + '</div>' : '')
      + fns + mfs;
    fillDy(u);
    $('popb').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    $('popb').querySelectorAll('.bk').forEach(x => x.onclick = () => select(x.dataset.c, U[x.dataset.c].find(v => v.blk === +x.dataset.b).i));
    pop.hidden = false; document.body.classList.add('popopen');
    const page = document.querySelector('.page').getBoundingClientRect();
    // a phrase broken over two printed lines: the pop-up goes under (or over) all of it, never on its second part
    const rs = (u.els || [u.el]).flatMap(e => [...e.getClientRects()]).filter(q => q.width || q.height);
    const r0 = rs[0] || u.el.getBoundingClientRect();
    const r = rs.length > 1 ? { left: r0.left, width: r0.width, top: Math.min(...rs.map(q => q.top)), bottom: Math.max(...rs.map(q => q.bottom)) } : r0;
    // the part of the page on screen (after a pinch-zoom it is smaller than the window): the pop-up fits in it, under the phrase
    const VV = window.visualViewport, vx = VV ? VV.offsetLeft : 0, vy = VV ? VV.offsetTop : 0, vw = VV ? VV.width : innerWidth, vh = VV ? VV.height : innerHeight;
    const w = Math.min(SHOW.cp ? Math.min(Math.max(240, Math.min(520, (u.en || '').length * 8.5 + 60)), page.width - 24) : Math.min(pop.classList.contains('big') ? 820 : 560, page.width - 24), vw - 20);
    if (window.PinFix && PinFix.zoomed()) {   // pinch-zoomed: the pop-up keeps its normal size, at the foot of what is on screen (pinfix.js), as the bar at the top does
      ['position', 'right', 'bottom', 'left', 'top', 'width'].forEach(p => pop.style.removeProperty(p)); $('popb').style.removeProperty('max-height');
      pop.style.setProperty('--pfs', (+store.get('akiva:daf:pfs', 1) * (innerWidth < 600 ? .85 : 1)).toFixed(3)); pop.classList.remove('up'); PinFix.apply(); return;
    }
    const fp = document.body.classList.contains('fitpage'), imp = fp ? 'important' : '';
    // on a small screen the pop-up's type is scaled to the screen too (a pinch enlarges it with the page)
    // phone / tablet: the pop-up is part of the scaled page — its type at the page's scale, its width the column the phrase is in (⤢ widens it to the page)
    const pz = fp ? (parseFloat(document.querySelector('.body').style.zoom) || 1) : 1;
    const pf0 = +store.get('akiva:daf:pfs', 1); pop.style.setProperty('--pfs', fp ? (pf0 * Math.max(.5, Math.min(1, pz * 1.25))).toFixed(3) : pf0);
    let colR = null; if (fp && !pop.classList.contains('big')) { const ce = u.el.closest('.vline') || u.el.closest('.gem,.half') || null; if (ce) colR = ce.getBoundingClientRect(); }
    const w2 = colR ? Math.min(w, Math.max(colR.width, 170)) : w;
    pop.style.setProperty('width', w2 + 'px', imp); if (fp) { pop.style.setProperty('position', 'absolute', 'important'); pop.style.setProperty('right', 'auto', 'important'); pop.style.setProperty('bottom', 'auto', 'important'); }
    else ['position', 'right', 'bottom', 'left', 'top', 'width'].forEach(p => pop.style.getPropertyPriority(p) && pop.style.removeProperty(p));
    if (!fp) pop.style.width = w2 + 'px';
    let x = colR ? colR.left + colR.width / 2 - page.left - w2 / 2 : r.left + r.width / 2 - page.left - w2 / 2; x = Math.max(12, vx - page.left + 10, Math.min(page.width - w2 - 12, vx + vw - page.left - w2 - 10, x));
    pop.style.setProperty('left', (x + (isNiddah ? document.querySelector('.page').scrollLeft : 0)) + 'px', imp);
    const dk = $('dock').getBoundingClientRect(), floor = Math.min(vy + vh, dk.height ? dk.top : Infinity) - 14, roomB = floor - r.bottom - 14, roomA = r.top - Math.max(vy, 60) - 14;
    const up = roomB < 260 && roomA > roomB;
    $('popb').style.setProperty('max-height', Math.max(120, Math.min(vh * .56, (up ? roomA : roomB) - 60)) + 'px', imp);
    pop.classList.toggle('up', up);
    pop.style.setProperty('top', ((up ? r.top - page.top - pop.offsetHeight - 12 : r.bottom - page.top + 12) + (isNiddah ? document.querySelector('.page').scrollTop : 0)) + 'px', imp);
    pop.style.setProperty('--ax', (r.left + r.width / 2 - page.left - x) + 'px');
  }
  function show(u, preview) {
    if (!u) return;
    if (!preview) bubble(u);
    $('pk').innerHTML = NAME[u.col] + (u.ctx ? ' · ' + u.ctx : '') + (u.col === 'g' && u.kind === 'MISHNAH' ? ' (Mishnah)' : '');
    $('pe').innerHTML = fmtEn(u.en);
    const pl = $('pl'); pl.innerHTML = '';
    if (u.col === 'g') u.refs.filter(r => r[1] !== amud).forEach(([k, am, idx, nm]) => { const bt = mk('button', '', (nm || NAME[k ? 't' : 'r']) + ' ' + am + ' #' + idx); bt.onclick = () => load(am, { col: k ? 't' : 'r' }); pl.appendChild(bt); });
    const nn = (u.fns || []).map(f => notes[u.col][f]).filter(Boolean);
    $('pn').innerHTML = nn.map(n => '<div>' + n + '</div>').join('');
    $('pn').querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; if (x.dataset.r && resolve(x.dataset.r)) x.dataset.ref = x.dataset.r; });
    if (!preview) card(u);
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
    if (!U[c].length) return false;
    i = Math.max(0, Math.min(U[c].length - 1, i));
    document.querySelectorAll('.ph.sel,.ph.lk').forEach(e => e.classList.remove('sel', 'lk'));
        cur = { col: c, i }; last[c] = i;
    const u = U[c][i]; (u.els || [u.el]).forEach(e => e.classList.add('sel'));
    // only the tapped phrase is marked; on a Gemara phrase, the dibbur hamaschil of the Rashi / Tosafos on it lights up with it
    if (c === 'g') for (const l of linked(u)) if (l.c !== 'g') { const dh = U[l.c].find(v => v.blk === l.b && v.dh); if (dh) (dh.els || [dh.el]).forEach(e => e.classList.add('lk')); }
    document.querySelectorAll('.mg .e.on,#nidlinks .e.on').forEach(e => e.classList.remove('on'));
    if (c === 'g') document.querySelectorAll('.e[data-p="' + i + '"]').forEach(e => e.classList.add('on'));
    show(u); trSync(u);
    if (o.scroll !== false && VIEW === 'split') { u.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => bubble(U[cur.col][cur.i]), 450); } else if (o.scroll !== false && window.visualViewport && visualViewport.scale > 1.05) { if (zoomPan(u.el)) setTimeout(() => bubble(U[cur.col][cur.i]), 120); }
    else if (o.scroll !== false) { const r = u.el.getBoundingClientRect(), dock = matchMedia('(max-width:900px)').matches ? innerHeight * .4 : document.body.classList.contains('bub') ? innerHeight * .55 : $('dock').getBoundingClientRect().top; if (r.top < 70 || r.bottom > dock - 10) { window.scrollBy({ top: r.top - (dock + 50) / 2, behavior: 'smooth' }); setTimeout(() => bubble(U[cur.col][cur.i]), 450); } }
    return true;
  }

  function move(d) {
    const n = cur.i + d;
    if (n >= 0 && n < U[cur.col].length) return select(cur.col, n);
    if (cur.col === 'g') { const k = AMUDIM.indexOf(amud) + (d > 0 ? 1 : -1); if (AMUDIM[k]) load(AMUDIM[k], d > 0 ? null : 'end'); }
  }
  function moveBlk(d) {
    const u = U[cur.col][cur.i]; const arr = U[cur.col];
    if (d > 0) { const n = arr.find(v => v.blk > u.blk); if (n) select(cur.col, n.i); }
    else { const first = arr.find(v => v.blk === u.blk); if (first.i < cur.i) return select(cur.col, first.i); const p = arr.filter(v => v.blk === u.blk - 1)[0]; if (p) select(cur.col, p.i); }
  }
  function toCol(c) {
    if (!U[c].length || c === cur.col) return;
    const l = linked(U[cur.col][cur.i]).find(x => x.c === c);
    if (l) return select(c, l.i != null ? l.i : U[c].find(v => v.blk === l.b).i);
    select(c, last[c]);
  }
  const turn = d => { const k = AMUDIM.indexOf(amud) + d; if (AMUDIM[k]) load(AMUDIM[k]); };

  // mouse / trackpad
  const phOf = t => t.closest && t.closest('.ph');
  document.addEventListener('click', e => { const mkr = e.target.closest && e.target.closest('.mk'); if (mkr) { const t = document.querySelector('.e[data-k="' + mkr.dataset.k + '"]'); if (t) { const d = t.closest('details'); if (d) d.open = true; t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
    const p = phOf(e.target); if (p && window.PinFix && PinFix.justZoomed()) return;   // the tap that ends a pinch is not a choice of phrase
    if (p) { $('pop').dataset.min = ''; select(p.dataset.c, +p.dataset.i, { scroll: false }); } });
  /* double-tap a word: its column (Gemara, Rashi or Tosafos) grows to the width of the screen, as in ArtScroll; double-tap again: back */
  function colZoom(p) {
    const daf = $('daf'), bodyEl = document.querySelector('.body');
    // the column's width where the word stands: on the Vilna page, the widest nearby line of the same column that overlaps this one (a line beside the opening box is short)
    const box = el => { const ln = el.closest('.vline'); if (!ln) return (el.closest('.gem,.half') || el).getBoundingClientRect();
      const r0 = ln.getBoundingClientRect(), c = ln.classList[1]; let L = r0.left, R = r0.right;
      daf.querySelectorAll('.vline.' + c).forEach(v => { const r = v.getBoundingClientRect(); if (Math.abs(r.top - r0.top) < r0.height * 5 && r.right > r0.left && r.left < r0.right && !v.classList.contains('vpk')) { L = Math.min(L, r.left); R = Math.max(R, r.right); } });
      return { left: L, right: R, width: R - L, top: r0.top }; };
    if (CZ) {
      daf.style.zoom = CZ.base; document.body.classList.remove('colzoom'); CZ = null; bodyEl.scrollLeft = 0;
      requestAnimationFrame(() => { if (p && p.isConnected) window.scrollBy(0, p.getBoundingClientRect().top - innerHeight * .35); });
      return;
    }
    if (!p) return;
    const bw = bodyEl.getBoundingClientRect().width, b = box(p), k = Math.min(4, (bw - 24) / b.width);
    if (k < 1.08) return;
    CZ = { base: daf.style.zoom || '', w: innerWidth };
    document.body.classList.add('colzoom');   // the daf scrolls sideways inside its frame; the page keeps its width
    daf.style.zoom = ((parseFloat(CZ.base) || 1) * k).toFixed(4);
    requestAnimationFrame(() => { const r = box(p), br = bodyEl.getBoundingClientRect(); const zb = parseFloat(bodyEl.style.zoom) || 1; bodyEl.scrollBy({ left: (r.left - br.left - 12) / zb }); /* in the frame's own scale: a phone or tablet shows the page scaled down */ window.scrollBy(0, p.getBoundingClientRect().top - innerHeight * .35); });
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
    if (e.target.closest && e.target.closest('#pop,#side,#dock,header,#ctl,#phnav,#sh3m,#sh3v,#sh3bar,a,button,select')) { tap0.t = 0; return; }
    tap0 = { t: now, x: e.clientX, y: e.clientY, p: phOf0(e.target) };
  }, true);
  document.addEventListener('focusin', e => { const c = e.target.closest && e.target.closest('.half,.gem'); if (c && c.dataset.c !== cur.col) toCol(c.dataset.c); });
  const panDaf = e => {
    if (CZ) return true;   // a column is zoomed: a sideways swipe moves along the line, not to the next amud
    if (e.target.closest?.('#ka-player,#sh3bar,#sh3m,#shiur3') || $('sh3m')?.hidden === false) return true;
    if (!isNiddah) return false;
    const pg = document.querySelector('.page');
    return e.ctrlKey || (e.touches && e.touches.length > 1) || window.visualViewport?.scale > 1.02 ||
      pg.scrollWidth > pg.clientWidth + 2 || e.target.closest?.('#side,#pop,#nidlinks,#scanbox');
  };
  let wx = 0, wt = 0, lock = 0;
  window.addEventListener('wheel', e => {
    if (panDaf(e)) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return;
    const now = Date.now(); if (now < lock) return; if (now - wt > 250) wx = 0; wt = now; wx += e.deltaX;
    if (Math.abs(wx) > 90) { turn(wx > 0 ? 1 : -1); wx = 0; lock = now + 900; }
  }, { passive: true });
  let tx = null, ty = 0;
  window.addEventListener('touchstart', e => { if (panDaf(e)) { tx=null; return; } tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', e => { if (tx == null || panDaf(e)) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); }, { passive: true });

  // keyboard
  document.addEventListener('keydown', e => {
    if (e.target.closest?.('#ka-player,#sh3bar,#sh3m,#shiur3') || $('sh3m')?.hidden === false) return true;
    if (isNiddah && e.key!=='Escape' && e.target.closest?.('.nsource,.catchword,summary,#side,#nidlinks')) return;
    if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const help = $('help');
    if (help.classList.contains('on')) { if (e.key === 'Escape' || e.key === '?') help.classList.remove('on'); return; }
    if (e.key === 'Escape') { const sd = $('side'); if (sd && sd.classList.contains('on')) sideOff(); else $('pmin').click(); e.preventDefault(); return; }
    const k = e.key; let used = true;
    if (/^(Arrow|Tab|Home|End|Enter| )/.test(k) || /^[123grtGRT]$/.test(k)) $('pop').dataset.min = '';
    if (k === 'ArrowLeft') move(1);
    else if (k === 'ArrowRight') move(-1);
    else if (k === 'ArrowDown') moveBlk(1);
    else if (k === 'ArrowUp') moveBlk(-1);
    else if (k === 'Tab') { const order = COLS.filter(c => U[c].length); toCol(order[(order.indexOf(cur.col) + (e.shiftKey ? order.length - 1 : 1)) % order.length]); }
    else if (k === '1' || k === 'g' || k === 'G') toCol('g');
    else if (k === '2' || k === 'r' || k === 'R') toCol('r');
    else if (k === '3' || k === 't' || k === 'T') toCol('t');
    else if (k === ']' || k === 'PageDown') turn(1);
    else if (k === '[' || k === 'PageUp') turn(-1);
    else if (k === 'Home') select(cur.col, 0);
    else if (k === 'End') select(cur.col, U[cur.col].length - 1);
    else if (k === 'e' || k === 'E') $('inter').click();
    else if (k === 'f' || k === 'F') $('font').click();
    else if (k === 'w' || k === 'W') $('reflow').click();
    else if (k === 'k' || k === 'K') $('cnik').click();

    else if (k === 'n' || k === 'N') $('nik').click();
    else if (k === 'c' || k === 'C') { SHOW.cm2 = SHOW.cm2 ? 0 : 1; store.set('akiva:daf:popshow', JSON.stringify(SHOW)); bubble(U[cur.col][cur.i]); }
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

  // controls
  const sel = $('amud');
  AMUDIM.forEach(a => sel.appendChild(new Option(M.n + ' ' + a + ' · ' + dafHe(a), a)));
  sel.onchange = () => { load(sel.value); sel.blur(); };
  $('pp').onclick = () => move(-1); $('np').onclick = () => move(1);
  $('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
  const tog = (id, cls, k, on, initial = !on) => { const b = $(id), set = v => { document.body.classList.toggle(cls, on ? v : !v); b.setAttribute('aria-pressed', v); store.set(k, v ? '1' : '0'); };
    set(store.get(k, initial ? '1' : '0') === '1');
    b.onclick = () => {
      set(b.getAttribute('aria-pressed') !== 'true');
      // Refresh the source before measuring and caching the new vocalization.
      if (id === 'nik') document.querySelectorAll('.gem .ph .h[data-v]').forEach(h => {
        h.innerHTML = document.body.classList.contains('nonik') ? noNik(h.dataset.v) : h.dataset.v;
      });
      layout();
      const u = U[cur.col][cur.i];
      if (u && id==='nik' && !$('pop').hidden) bubble(u);
      u && u.el.scrollIntoView({ block: 'center' });
    };
  };
  tog('inter', 'inter', isNiddah ? KEY+':inter' : 'akiva:daf:inter', true);
  tog('font', 'plainfont', isNiddah ? KEY+':rashifont' : 'akiva:daf:rashifont', false);
  tog('reflow', 'reflow', isNiddah ? KEY+':reflow' : 'akiva:daf:reflow', true);
  if (store.get('akiva:daf:bubble', null) === null) store.set('akiva:daf:bubble', '1');
  store.set('akiva:daf:bubble', '1');   // the pop-up is the only display now (the bottom bar is gone)
  tog('bubb', 'bub', 'akiva:daf:bubble', true);
  tog('nik', 'nonik', isNiddah ? KEY+':nonik' : 'akiva:daf:nonik', true, isNiddah);
  tog('cnik', 'cnik', isNiddah ? KEY+':cnik' : 'akiva:daf:cnik', true);
  $('cnik').addEventListener('click', () => { const keep = { col: cur.col, i: cur.i }; load(amud, keep).then(() => select(keep.col, keep.i, { scroll: false })); });
  { const ms = $('mas'); ms.innerHTML = ''; Object.entries(MAS).forEach(([k, v]) => ms.appendChild(new Option(v.n, k))); }
  $('mas').value = P; $('mas').onchange = () => { location.href = 'daf.html?m=' + $('mas').value; };
  $('back').href = './#/elucidated/' + P; $('ttl').textContent = 'Tzuras HaDaf · ' + M.n; document.title = 'Tzuras HaDaf — ' + M.n + ' | Shas & Halachah Library';
  trf().addEventListener('load', trHook);
  /* draggable dividers: daf | translation, and translation / notes */
  const root = document.documentElement;
  const setP = p => { p = Math.max(.2, Math.min(.8, p)); root.style.setProperty('--pf', p + 'fr'); root.style.setProperty('--tf', (1 - p) + 'fr'); return p; };
  let SP = setP(+store.get('akiva:daf:splitp', .5));
  let SDIR = store.get('akiva:daf:splitdir', 'auto');   // auto | side | stack
  const stacked = () => SDIR === 'stack' || (SDIR === 'auto' && innerWidth < 900 && innerHeight > innerWidth);
  const applyDir = () => { const st = stacked(); document.body.classList.toggle('stack', st); if (st && innerHeight < 1000 && store.get('akiva:daf:nsmall', null) === null && !+store.get('akiva:daf:notesh', 0)) document.body.classList.add('nsmall'); $('sdir').textContent = st ? '⇆' : '⇅'; $('sdir').title = st ? 'Side by side' : 'Stacked (daf on top)'; };
  applyDir();
  $('sdir').onclick = () => { SDIR = stacked() ? 'side' : 'stack'; store.set('akiva:daf:splitdir', SDIR); applyDir(); setTimeout(() => { layout(); const u = U[cur.col][cur.i]; if (u) bubble(u); }, 120); };
  window.addEventListener('resize', () => { if (SDIR === 'auto') applyDir(); });
  if (store.get('akiva:daf:swap', '0') === '1') document.body.classList.add('swap');
  $('sswap').onclick = () => { const on = document.body.classList.toggle('swap'); store.set('akiva:daf:swap', on ? '1' : '0'); setTimeout(() => { layout(); const u = U[cur.col][cur.i]; if (u) bubble(u); }, 120); };
  if (innerHeight < 500 && store.get('akiva:daf:nsmall', null) === null && !+store.get('akiva:daf:notesh', 0)) document.body.classList.add('nsmall');
  const NB = +store.get('akiva:daf:notesh', 0); if (NB) $('npane').style.flexBasis = NB + 'px';
  function drag(el, move, done) { el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); document.body.classList.add('dragging');
    const mv = ev => move(ev), up = () => { el.removeEventListener('pointermove', mv); document.body.classList.remove('dragging'); done(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); }); }
  let lt = 0;
  drag($('vsplit'), e => { const r = document.querySelector('main').getBoundingClientRect(); const sw = document.body.classList.contains('swap'); SP = setP(document.body.classList.contains('stack') ? (sw ? r.bottom - e.clientY : e.clientY - r.top) / r.height : (sw ? e.clientX - r.left : r.right - e.clientX) / r.width); if (Date.now() - lt > 120) { lt = Date.now(); layout(); } },
    () => { store.set('akiva:daf:splitp', SP); layout(); const u = U[cur.col][cur.i]; if (u) bubble(u); });
  drag($('hsplit'), e => { const r = $('trcol').getBoundingClientRect(); const b = Math.max(44, Math.min(r.height - 120, r.bottom - e.clientY)); $('npane').style.flexBasis = b + 'px'; document.body.classList.remove('nsmall'); },
    () => store.set('akiva:daf:notesh', parseInt($('npane').style.flexBasis) || 0));
  if (store.get('akiva:daf:nsmall', '0') === '1') document.body.classList.add('nsmall');
  $('ntog').onclick = () => { const on = document.body.classList.toggle('nsmall'); store.set('akiva:daf:nsmall', on ? '1' : '0'); };
  document.querySelectorAll('.seg3 button').forEach(b => b.onclick = () => setView(b.dataset.view));
  document.querySelectorAll('#dside button').forEach(b => b.onclick = () => setDside(b.dataset.d)); setDside(DSIDE);
  paneBtns(); document.querySelectorAll('#pane button').forEach(b => b.onclick = () => { PANE = b.dataset.p; store.set('akiva:daf:pane', PANE); paneBtns(); const u = U[cur.col] && U[cur.col][cur.i]; if (u) trSync(u); else trAmud(amud); });
  setView(VIEW);
  $('menu').onclick = () => { const h = document.querySelector('header'); h.classList.toggle('open'); $('menu').setAttribute('aria-expanded', h.classList.contains('open')); document.documentElement.style.setProperty('--hdr', h.offsetHeight + 'px'); };
  window.addEventListener('resize', () => document.documentElement.style.setProperty('--hdr', document.querySelector('header').offsetHeight + 'px'));
  const FONTS = [['frank', 'Frank Ruhl', '"Frank Ruhl Libre","Noto Serif Hebrew",serif', 'Frank+Ruhl+Libre:wght@400;500;700'], ['david', 'David', '"David Libre","David","Noto Serif Hebrew",serif', 'David+Libre:wght@400;500;700'], ['noto', 'Noto Serif Hebrew', '"Noto Serif Hebrew","Frank Ruhl Libre",serif', 'Noto+Serif+Hebrew:wght@400;500;700'], ['rashi', 'Rashi script', '"Noto Rashi Hebrew","Frank Ruhl Libre",serif', 'Noto+Rashi+Hebrew:wght@400;500;700'], ['heebo', 'Heebo (sans)', '"Heebo","Noto Sans Hebrew",sans-serif', 'Heebo:wght@400;500;700'], ['rubik', 'Rubik (sans)', '"Rubik","Noto Sans Hebrew",sans-serif', 'Rubik:wght@400;500;700']];
  const fsel = $('hefont'); FONTS.forEach(f => fsel.appendChild(new Option(f[1], f[0])));
  const setFont = id => { const f = FONTS.find(x => x[0] === id) || FONTS[0]; if (!document.querySelector('link[data-f="' + f[0] + '"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.f = f[0]; l.href = 'https://fonts.googleapis.com/css2?family=' + f[3] + '&display=swap'; document.head.appendChild(l); }
    document.documentElement.style.setProperty('--he', f[2]); fsel.value = f[0]; store.set('akiva:hefont', f[0]); setTimeout(layout, 300); document.fonts && document.fonts.ready.then(() => layout()); };
  setFont(store.get('akiva:hefont', 'frank')); fsel.onchange = () => { setFont(fsel.value); fsel.blur(); };
  let pfs = +store.get('akiva:daf:pfs', 1); const psize = d => { pfs = Math.max(.5, Math.min(1.6, Math.round((pfs + d) * 10) / 10)); $('pop').style.setProperty('--pfs', pfs); store.set('akiva:daf:pfs', pfs); };
  psize(0); $('psm').onclick = () => { psize(-.1); bubble(U[cur.col][cur.i]); }; $('pbg').onclick = () => { psize(.1); bubble(U[cur.col][cur.i]); };
  const dockH = () => document.documentElement.style.setProperty('--dockh', $('dock').offsetHeight + 'px');
  new ResizeObserver(dockH).observe($('dock')); window.addEventListener('orientationchange', () => setTimeout(() => { layout(); bubble(U[cur.col][cur.i]); }, 300));
  $('pgear').onclick = () => { const p = $('pset'); p.hidden = !p.hidden; if (!p.hidden) popSet(); };
  $('bubb').addEventListener('click', () => { $('pop').dataset.min = ''; select(cur.col, cur.i, { scroll: false }); });
  /* up / down buttons beside the page: previous and next phrase, by tap or click (the keys do the same) */
  { const nav = mk('div', '', '<button id="phx" title="Close the pop-up" aria-label="Close the pop-up">✕</button><button id="phup" title="Previous phrase (→)" aria-label="Previous phrase">▲</button><button id="phbig" title="Expand the pop-up to the page" aria-label="Expand the pop-up">⤢</button><button id="phdn" title="Next phrase (←)" aria-label="Next phrase">▼</button>'); nav.id = 'phnav'; document.body.appendChild(nav);
    $('phup').onclick = () => { $('pop').dataset.min = ''; move(-1); }; $('phdn').onclick = () => { $('pop').dataset.min = ''; move(1); };
    $('phx').onclick = () => { $('pop').dataset.min = '1'; bubble(U[cur.col][cur.i]); };
    $('phbig').onclick = () => { const p = $('pop'); p.dataset.min = ''; p.classList.toggle('big'); $('phbig').textContent = p.classList.contains('big') ? '⤡' : '⤢'; bubble(U[cur.col][cur.i]); };
    // middle of the right side of what is on screen, the same size however far the page is zoomed
    const place = () => { const V = window.visualViewport; if (!V) return; const k = 1 / V.scale;
      nav.style.left = (V.offsetLeft + V.width - 58 * k) + 'px'; nav.style.top = (V.offsetTop + V.height / 2 - 100 * k) + 'px'; nav.style.transform = 'scale(' + k.toFixed(4) + ')'; };
    place(); if (window.visualViewport) { visualViewport.addEventListener('resize', place); visualViewport.addEventListener('scroll', place); }
    window.addEventListener('scroll', place, { passive: true });
    let vt; if (window.visualViewport) visualViewport.addEventListener('resize', () => { clearTimeout(vt); vt = setTimeout(() => { if (!$('pop').hidden) bubble(U[cur.col][cur.i]); }, 250); }); }
  $('pmin').onclick = () => { $('pop').dataset.min = '1'; $('pop').hidden = true; document.body.classList.remove('popopen'); };
  $('pbig').onclick = () => { $('pop').classList.toggle('big'); bubble(U[cur.col][cur.i]); };
  window.addEventListener('resize', () => setTimeout(() => bubble(U[cur.col][cur.i]), 120));
  let fs = +store.get('akiva:daf:fs', 24);
  const size = d => { fs = Math.max(12, Math.min(48, fs + d)); document.documentElement.style.setProperty('--fs', fs + 'px'); document.documentElement.style.setProperty('--cfs', Math.round(fs * .62) + 'px'); layout(); store.set('akiva:daf:fs', fs); };
  const ZS = [75, 85, 100, 115, 130, 150, 175, 200], zs = $('zoom'); ZS.forEach(z => zs.appendChild(new Option(z + '%', z)));
  zs.value = ZS.reduce((a, z) => Math.abs(z - fs / 24 * 100) < Math.abs(a - fs / 24 * 100) ? z : a, 100);
  zs.onchange = () => { fs = Math.round(24 * zs.value / 100); size(0); zs.blur(); };
  size(0); $('smaller').onclick = () => size(-1); $('bigger').onclick = () => size(1);
  const th = store.get('akiva:theme', 'light'); document.documentElement.dataset.theme = th;
  $('theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('akiva:theme', t); };
  $('hbtn').onclick = () => $('help').classList.add('on'); $('hclose').onclick = () => $('help').classList.remove('on');
  $('help').onclick = e => { if (e.target.id === 'help') $('help').classList.remove('on'); };
  window.addEventListener('hashchange', () => { const a = location.hash.slice(1); if (a && a !== amud) load(a); });

  load(location.hash.slice(1) || store.get(KEY, AMUDIM[0]));

  /* the printed page, scanned: Shas.org's Daf PDF API (HebrewBooks.org scans, all of Shas incl. Niddah), loaded live, with its credit */
  const SHASORG = { berakhot: 'berachos', shabbat: 'shabbos', taanit: 'taanis', ketubot: 'kesubos', yevamot: 'yevamos', 'bava-batra': 'bava-basra', makkot: 'makkos', shevuot: 'shevuos', horayot: 'horayos', menachot: 'menachos', bekhorot: 'bechoros', arakhin: 'arachin', keritot: 'kereisos' };
  function openScan() {
    const m = /^(\d+)([ab])$/.exec(amud); if (!m) return;
    const u = 'https://www.shas.org/daf-pdf/api/?masechta=' + (SHASORG[P] || P) + '&daf=' + m[1] + '&amud=' + m[2];
    document.getElementById('scanfr').src = u; document.getElementById('scanout').href = u;
    document.getElementById('scantl').textContent = 'Printed page — ' + ((MAS[P] || {}).n || P) + ' ' + amud;
    document.getElementById('scanbox').hidden = false;
  }
  const closeScan = () => { document.getElementById('scanbox').hidden = true; document.getElementById('scanfr').src = 'about:blank'; };
  document.addEventListener('click', e => { const id = e.target.id; if (id === 'scan') openScan(); else if (id === 'scanx' || id === 'scanbox') closeScan(); });
})();

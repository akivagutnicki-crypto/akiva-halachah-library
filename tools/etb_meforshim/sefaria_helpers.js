// Sefaria-tab helpers for the meforshim checks (inject on a www.sefaria.org page)
window.TX = window.TX || {}; window.ERR = window.ERR || {}; window.AMUD = window.AMUD || {}; window.F = window.F || {};
window.strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/[\u0591-\u05C7]/g, '');
window.nv = w => w.replace(/[^\u05D0-\u05EA]/g, '').replace(/ך/g, 'כ').replace(/ם/g, 'מ').replace(/ן/g, 'נ').replace(/ף/g, 'פ').replace(/ץ/g, 'צ');
const flat = a => Array.isArray(a) ? a.flatMap(flat) : [String(a || '')];
window.getT = async r => {
  if (r in TX) return TX[r];
  for (let t = 0; t < 3; t++) {
    try {
      const res = await fetch('/api/v3/texts/' + encodeURIComponent(r.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':') + '?version=source');
      if (res.status === 404 || res.status === 400) { ERR[r] = 'http' + res.status; return TX[r] = ''; }
      const j = await res.json();
      if (j.error) { ERR[r] = j.error; return TX[r] = ''; }
      const v = (j.versions || [])[0]; const s = v ? flat(v.text).join(' ') : '';
      if (!strip(s).trim()) ERR[r] = 'empty';
      return TX[r] = strip(s);
    } catch (e) { await new Promise(z => setTimeout(z, 1000)); }
  }
  ERR[r] = 'neterr'; return TX[r] = '';
};
window.getAmud = async (M, a) => {
  const key = M + '.' + a; if (AMUD[key]) return AMUD[key];
  for (let t = 0; t < 3; t++) {
    try {
      const j = await (await fetch('/api/v3/texts/' + key + '?version=source')).json();
      const arr = (j.versions && j.versions[0] && j.versions[0].text) || [];
      return AMUD[key] = arr.map(x => ' ' + strip(String(x)).split(/\s+/).map(nv).filter(Boolean).join(' ') + ' ');
    } catch (e) { await new Promise(z => setTimeout(z, 1000)); }
  }
  return AMUD[key] = [];
};
const STOP = new Set(['גמ', 'גמרא', 'מתני', 'מתניתינ', 'שמ', 'באד', 'דה', 'תוס', 'תוספות', 'רשי', 'בגמ', 'בגמרא', 'במתני', 'ועוד', 'אמר', 'והא', 'וכו', 'כו', 'וגו']);
window.dhOf = raw => { let s = strip(raw || ''); s = s.replace(/^[\s\(\[]*(ד"ה|ד״ה|בד"ה|תוס'|רש"י|גמ'|גמרא|מתני'|שם|בא"ד)\s*/g, ''); const ws = s.split(/\s+/).slice(0, 14); const out = []; for (const w of ws) { if (/כו'|וכו|וגו'|\.|:|—|–/.test(w)) { const c = w.replace(/(וכו'?|כו'|וגו'?)$/, ''); const n = nv(c); if (n && !STOP.has(n)) out.push(n); break } const n = nv(w); if (!n) continue; if (out.length == 0 && STOP.has(n)) continue; out.push(n); if (out.length >= 6) break } return out };
const LEAD = new Set(['רש', 'ד', 'ה', 'דה', 'תב', 'בא', 'באד', 'גמ', 'גמרא', 'מתנ', 'מתני', 'שמ', 'תוס', 'בדה', 'ע', 'בגמ', 'במתנ']);
window.dhOf2 = raw => { const d = dhOf(raw); while (d.length && LEAD.has(d[0])) d.shift(); return d };
window.locate3 = async (M, a, N, raw) => { const dh = dhOf2(raw); if (dh.length < 2) return [null, 'shortdh']; const L = await getAmud(M, a); for (let off = 0; off <= 1; off++) { for (let n = dh.length - off; n >= 2; n--) { const seq = ' ' + dh.slice(off, off + n).join(' ') + ' '; const hits = []; L.forEach((t, i) => { if (t.includes(seq)) hits.push(i + 1) }); if (hits.length) { if (hits.length > 1) return [null, 'multi']; if (n < 3 && !(dh.length == 2 && dh.every(w => w.length >= 3))) return [null, 'weak']; return [hits[0], 'ok'] } } } return [null, 'nomatch'] };
// judge: '' keeps the entry on line k; any other string is the reason it fails there
window.mkJudge = (M, heRe) => { const RE = new RegExp(heRe); const onRe = new RegExp('_(?:on|to)_' + M + '[_.](\\d+[ab])[.:](\\d+)');
  return async (k, r) => {
    const [a, ln] = k.split(':'); const raw = await getT(r); if (!raw || !raw.trim()) return 'noresolve';
    const m = r.match(onRe);
    if (m) return (m[1] == a && +m[2] == +ln) ? '' : 'otherline';
    const L = await getAmud(M, a); const g = L[+ln - 1]; if (!g) return 'noline';
    const ws = raw.split(/\s+/).map(nv).filter(w => w.length >= 2);
    for (let i = 0; i + 3 <= ws.length; i++) { const seq = ' ' + ws.slice(i, i + 3).join(' ') + ' '; if (seq.replace(/ /g, '').length >= 9 && g.includes(seq)) return '' }
    if (RE.test(raw)) return '';
    return 'noquote';
  } };
window.evalJ2 = async (path, pack, M, J) => { const X = (await (await fetch('https://raw.githubusercontent.com/akivagutnicki-crypto/akiva-halachah-library/main/' + path + '?t=' + Date.now())).json())[pack]; const items = []; let idx = 0;
  for (const [k, v] of Object.entries(X)) for (const s of v.sections) for (const it of s.entries) { let r = null, book = false; if (it.url.includes('sefaria.org/')) r = decodeURIComponent(it.url.split('sefaria.org/')[1].split('?')[0]); else { const b = it.url.match(/torahapp\.org\/share\/book\/([^/]+)(?:\/s\/([^/]+))?\/r\/([^?#]+)/); if (b) { r = decodeURIComponent(b[1]) + (b[2] ? ', ' + decodeURIComponent(b[2]).replace(/_/g, ' ') : '') + ' ' + decodeURIComponent(b[3]); book = true } } if (r) items.push({ k, cat: s.cat, r, book, idx }); idx++ }
  const out = { n: items.length, total: idx, drop: [], why: {}, rew: [], move: [], done: 0 }; window.CUR2 = out; let i = 0; const re = new RegExp('_on_' + M + '[_.](\\d+[ab])[.:](\\d+)');
  const w = async () => { while (i < items.length) { const x = items[i++]; let why; try { why = await J(x.k, x.r) } catch (e) { why = 'err' } if (why && why != 'noresolve' && !x.book) { const m = x.r.match(re); if (m) { try { const raw = await getT(x.r); const o = await locate3(M, m[1], +m[2], raw); if (o[0]) { const tk = m[1] + ':' + o[0]; if (tk == x.k) why = ''; else { out.move.push(x.idx + '=' + tk); why = 'moved' } } } catch (e) { } } } if (why) { out.drop.push(x.idx); const kk = why.slice(0, 20) + '|' + x.cat; out.why[kk] = (out.why[kk] || 0) + 1 } else if (x.book) out.rew.push(x.idx + '=' + x.r.replace(/ /g, '_')); out.done++ } };
  await Promise.all(Array.from({ length: 6 }, w)); return out };
// drop set as 4 bits a char ('a'..'p'), groups of 6
window.exportRes = (R, name) => { const D = new Set(R.drop); let s = ''; for (let i = 0; i < R.total; i += 4) { let n = 0; for (let j = 0; j < 4; j++) if (D.has(i + j)) n |= 8 >> j; s += 'abcdefghijklmnop'[n] } const g = s.match(/.{1,6}/g).join(' '); const parts = g.match(/.{1,950}/g); window['EX_' + name] = { parts }; return [R.total, R.drop.length, R.move.length, parts.length] };
// link job: Sefaria's own links decide the line. K keep, D drop, (a:l) move
const enc = n => { let s = ''; while (n > 0) { s = 'abcdefghijklmnopqrstuvwxyz'[n % 26] + s; n = Math.floor(n / 26) } return s };
window.rle = A => { let o = ''; for (let i = 0; i < A.length;) { const v = A[i]; if (v == 'K' || v == 'D') { let j = i; while (j < A.length && A[j] == v) j++; const n = j - i; o += v + (n > 1 ? enc(n) : ''); i = j } else { o += '(' + v + ')'; i++ } } return o };
window.runLJ = (file, MS) => { const LJ = { fin: false, res: [], done: 0 }; window.LJN = LJ; (async () => {
  const J = await (await fetch('https://raw.githubusercontent.com/akivagutnicki-crypto/akiva-halachah-library/main/tools/etb_meforshim/staging/' + file + '?t=' + Date.now())).json(); LJ.n = J.length; LJ.res = new Array(J.length);
  const M = MS.replace(/ /g, '_'); const re = new RegExp('^' + MS.replace(/_/g, ' ') + ' (\\d+[ab]):(\\d+)'); let i = 0;
  const w = async () => { while (i < J.length) { const q = i++; const [p, k, r, md] = J[q]; let v = md == 'a' ? 'K' : 'D';
    try { const L = await (await fetch('/api/links/' + encodeURIComponent(r.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':') + '?with_text=0')).json();
      const segs = new Set(); for (const l of (Array.isArray(L) ? L : [])) { for (const x of [l.ref, l.anchorRef, ...(l.expandedRefs || []), ...(l.anchorRefExpanded || [])]) { const m = String(x || '').match(re); if (m) segs.add(m[1] + ':' + m[2]) } }
      if (segs.size) { if (segs.has(k)) v = 'K'; else if (segs.size == 1) v = [...segs][0]; else { const am = [...segs].filter(s => s.split(':')[0] == k.split(':')[0]); v = am.length == 1 ? am[0] : 'D' } }
    } catch (e) { }
    LJ.res[q] = v; LJ.done++ } };
  await Promise.all(Array.from({ length: 6 }, w)); LJ.fin = true })(); return 'started' };
'helpers ok';

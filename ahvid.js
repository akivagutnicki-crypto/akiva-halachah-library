/* Rabbi Bechhofer's video shiurim in the text of the Aruch HaShulchan: a ▶ at the se'if where each shiur begins —
   the Arukh HaShulchan Yomi (data/etb/ahs_yomi.json, all four sections) and its Supplemental Cycle (data/etb/ahs_supp.json).
   The ▶ opens the video window of shiurim3.js (.sh3-yt). Used by the interlinear reader (index.html) and the Tzuras HaDaf (mb.html). */
window.AhVid = (() => {
  'use strict';
  let Y = null, S = null, P = null;
  const load = () => P || (P = Promise.all([
    fetch('data/etb/ahs_yomi.json').then(r => r.json()).then(d => Y = d).catch(() => null),
    fetch('data/etb/ahs_supp.json').then(r => r.json()).then(d => S = d).catch(() => null)]));
  const SL = { oc: 'o', yd: 'y', eh: 'e', cm: 'c' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function starts(sec, si) {   // se'if -> the shiurim that begin there
    const s = SL[sec], m = {}; si = +si;
    if (Y) Y.e.forEach(e => { if (e[1] === s && +e[2][0] === si) (m[+e[4] || 1] ||= []).push({ k: 'AHS Yomi', d: e[0], id: e[3] }); });
    if (S) S.e.forEach(e => { if (e[1] === s && e[2][0][0] === si) (m[e[2][0][1]] ||= []).push({ k: 'Supplemental', d: e[0], id: e[3] }); });
    return m;
  }
  const chips = L => L.map(v => `<button type="button" class="ahv sh3-yt" data-yt="${esc(v.id)}" data-ytt="${esc('Arukh HaShulchan Yomi' + (v.k === 'Supplemental' ? ' Supplemental' : '') + ', Day ' + v.d + ' — Rabbi Bechhofer')}" title="Rabbi Bechhofer's shiur begins here — play the video">▶ ${v.k} · Day ${esc(v.d)}</button>`).join('');
  // the Tzuras HaDaf: into one se'if's box
  async function into(box, sec, si, n) {
    await load(); const L = starts(sec, si)[+n]; if (!L || !box.isConnected || box.querySelector('.ahv')) return;
    const w = document.createElement('span'); w.className = 'ahvw'; w.innerHTML = chips(L); box.insertBefore(w, box.firstChild);
  }
  // the interlinear reader: after each se'if heading of an Aruch HaShulchan page
  let busy = false;
  async function reader() {
    const m = (location.hash || '').match(/^#\/read\/(oc|yd|eh|cm)\/ah\/(\d+)/); if (!m || busy) return;
    busy = true; try {
      await load(); const st = starts(m[1], m[2]), T = document.getElementById('text'); if (!T) return;
      for (const [n, L] of Object.entries(st)) {
        const h = T.querySelector(`[data-a="s${n}"]`); if (!h || (h.nextElementSibling && h.nextElementSibling.classList.contains('ahvw'))) continue;
        const w = document.createElement('p'); w.className = 'ahvw'; w.innerHTML = chips(L); h.after(w);
      }
    } finally { busy = false; }
  }
  if (!/mb\.html$|daf\.html$|yomi\.html$/.test(location.pathname)) {   // the reader draws its page later: watch for it, only on an Aruch HaShulchan page
    let t = 0; const q = () => { if (!/^#\/read\/(oc|yd|eh|cm)\/ah\//.test(location.hash)) return; clearTimeout(t); t = setTimeout(reader, 150); };
    addEventListener('hashchange', q);
    const go = () => { new MutationObserver(q).observe(document.body, { childList: true, subtree: true }); q(); };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go();
  }
  return { load, starts, into, reader };
})();

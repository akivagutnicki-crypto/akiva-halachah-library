/* One switch between the interlinear page and the Tzuras HaDaf, in the same place on every page that has both:
   the Elucidated Gemara, the Gemara with meforshim, Rashi and Tosafos (→ daf.html at the amud), and a siman of the
   Shulchan Aruch, Mishnah Berurah, Kaf HaChaim, Aruch HaShulchan or Shulchan Aruch HaRav (→ mb.html at the se'if you
   are reading). The other page opens in the same tab, at the same place, with a soft cross-fade. */
(() => {
  'use strict';
  const TZW = { mb: 'mb', bh: 'mb', sa: 'mb', kh: 'kh', ah: 'ah', harav: 'harav' };
  function parts() { return decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean); }
  // the se'if at the top of the screen, so the Tzuras HaDaf opens where you are reading
  function seifNow() {
    const els = [...document.querySelectorAll('#text [data-a^="s"]')]; let best = null;
    for (const e of els) { const t = e.getBoundingClientRect().top; if (t <= 140) best = e; else break; }
    const a = (best || els[0] || {}).dataset?.a || ''; const m = a.match(/^s(\d+)/); return m ? +m[1] : 0;
  }
  function target() {
    const p = parts();
    if (p[0] === 'read' && /^(yd|eh|cm)$/.test(p[1]) && p[2] === 'ah' && /^\d+$/.test(p[3] || '')) {   // the Aruch HaShulchan in the other sections
      const se = seifNow() || +((p[4] || '').match(/^s(\d+)/) || [])[1] || 0; return 'mb.html?w=ah&s=' + p[1] + '#' + p[3] + (se ? ':' + se : '');
    }
    if (p[0] === 'read' && p[1] === 'oc' && TZW[p[2]] && /^\d+$/.test(p[3] || '')) {
      const w = TZW[p[2]], se = seifNow() || +((p[4] || '').match(/^s(\d+)/) || [])[1] || 0;
      const q = w === 'mb' ? (p[2] !== 'mb' ? '?r=' + p[2] : '') : '?w=' + w; return 'mb.html' + q + '#' + p[3] + (se ? ':' + se : '');
    }
    if (p[0] === 'elucidated' && p[1] && /^\d+[ab]$/.test(p[2] || '') && !/^jerusalem-/.test(p[1])) return 'daf.html?m=' + p[1] + '#' + p[2];
    if (p[0] === 't' && p[1] && /^\d+[ab]$/.test(p[2] || '') && typeof bookOf === 'function') { const b = bookOf(p[1]); if (b && b.k === 'bavli') return 'daf.html?m=' + p[1] + '&back=' + encodeURIComponent('#/t/' + p[1]) + '#' + p[2]; }
    if ((p[0] === 'rashi' || p[0] === 'tosafos') && p[1] && /^\d+[ab]$/.test(p[2] || '')) {
      const e = typeof tosEd === 'function' && tosEd(p[1]); const pk = e && e.p ? e.p : p[1].replace(/^(tos|rashi|rashbam)-/, '');
      if (pk && !/^jerusalem-/.test(pk)) return 'daf.html?m=' + pk + '&back=' + encodeURIComponent('#/' + p[0] + '/' + p[1]) + '#' + p[2];
    }
    return '';
  }
  function ensure() {
    const host = document.querySelector('#view .toolbar .controls') || document.querySelector('#view .toolbar');
    const t = target();
    document.querySelectorAll('#view .mb-daf, #view .etb-daf').forEach(x => x.remove());   // the old one-way chips
    let sw = document.getElementById('tzsw');
    if (!host || !t) { if (sw) sw.remove(); return; }
    if (!sw || !host.contains(sw)) {
      if (sw) sw.remove();
      host.insertAdjacentHTML('afterbegin', '<span class="tzsw" id="tzsw" role="group" aria-label="Page view"><a class="on" aria-current="page">Interlinear</a><a class="tzgo" href="' + t + '"><bdi dir="rtl" lang="he">צורת הדף</bdi><span class="tzen"> · Tzuras HaDaf</span></a></span>');
      sw = document.getElementById('tzsw');
    }
    sw.querySelector('.tzgo').setAttribute('href', t);
  }
  // the address is worked out again at the moment of the tap, so it carries the se'if on screen now
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#tzsw .tzgo'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const t = target(); if (t) { e.preventDefault(); location.href = t; } }, true);
  const pre = new Set();
  const warm = e => { const a = e.target.closest && e.target.closest('#tzsw .tzgo'); if (!a) return; const u = a.getAttribute('href').split('#')[0]; if (pre.has(u)) return; pre.add(u); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l); };
  document.addEventListener('pointerover', warm, { passive: true }); document.addEventListener('touchstart', warm, { passive: true });
  let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; ensure(); }); }).observe(document.getElementById('view') || document.body, { childList: true, subtree: true });
  addEventListener('hashchange', () => setTimeout(ensure, 60));
  setTimeout(ensure, 300);
})();

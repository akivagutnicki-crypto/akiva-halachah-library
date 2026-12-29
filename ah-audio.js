/* Aruch HaShulchan: each Arukh HaShulchan Yomi episode (AishDas) beside the se'ifim (ois) it learns, in the Aruch HaShulchan tab only.
   An episode runs from its first siman and se'if to the se'if where the next episode of that section begins. */
const ahAudio = (() => {
  'use strict';
  const SEC = { oc: 'o', yd: 'y', eh: 'e', cm: 'c' }, NAME = { o: 'OC', y: 'YD', e: 'EH', c: 'CM' };
  let ranges = null;
  async function load() {
    if (ranges) return ranges;
    const D = await getJSON('data/etb/ahs_yomi.json'); ranges = {};
    for (const s of 'oyec') {
      const E = D.e.filter(e => e[1] === s).sort((a, b) => +a[0] - +b[0]);
      ranges[s] = E.map((e, i) => {
        const a = e[2][0], f = e[4] || 1, nx = E[i + 1]; let b = e[2][e[2].length - 1], g = 999;
        if (nx && nx[2][0] === b) { const h = nx[4] || 1; if (h > 1) g = h - 1; else if (b > a) b -= 1; }   // up to the se'if before the next episode begins
        return { day: e[0], s: a, f, e: Math.max(a, b), g: b < a ? 999 : g, au: D.base + e[3] + '.mp3' };
      });
    }
    return ranges;
  }
  const covers = (r, n, f) => !(n < r.s || n > r.e || (n === r.s && f < r.f) || (n === r.e && f > r.g));
  const enabled = (sec, n) => new RegExp('^#/read/' + sec + '/ah/' + n + '(?:/|$)').test(decodeURIComponent(location.hash));
  const ref = (s, r) => `${NAME[s]} ${r.s}:${r.f}${r.e !== r.s ? '–' + r.e + (r.g < 999 ? ':' + r.g : '') : r.g < 999 && r.g !== r.f ? '–' + r.g : ''}`;
  function open(sec, n, f, list) {
    const s = SEC[sec];
    $('#noteTitle').textContent = `Aruch HaShulchan · ${NAME[s]} ${n} · Se’if ${f}`;
    const body = document.createElement('div'); body.className = 'shs-results mb-list';
    body.innerHTML = `<h3>Arukh HaShulchan Yomi <span>${list.length}</span></h3><ul>${list.map(r => {
      const t = `Arukh HaShulchan Yomi, Day ${r.day} (${ref(s, r)})`, pos = shpGet(shpKey(r.au), 0);
      return `<li><div><b>Arukh HaShulchan Yomi · Day ${esc(String(r.day))}</b><a class="shs-in" data-shp-done="1" href="#/read/${sec}/ah/${r.s}/s${r.f}">${esc(ref(s, r))} · opens where the shiur begins</a></div>
        <button type="button" class="shp-listen" data-src="${esc(r.au)}" data-sht="${esc(t)}" data-shu="#/read/${sec}/ah/${r.s}/s${r.f}">▶ ${pos > 5 ? 'Resume ' + shpFmt(pos) : 'Listen'}</button></li>`; }).join('')}</ul>
      <p class="shs-note">From AishDas’s Arukh HaShulchan Yomi podcast.</p>`;
    $('#noteBody').replaceChildren(body); $('#noteModal').hidden = false;
  }
  async function attach(host, sec, n) {
    const s = SEC[sec]; if (!s) return;
    const R = (await load())[s].filter(r => r.s <= n && r.e >= n);
    if (!R.length || !host.isConnected || !enabled(sec, n)) return;
    // one player per episode, at the se'if where it begins (or the siman's first se'if when it began in an earlier siman)
    const P = {}; for (const p of host.querySelectorAll('p[data-a]')) { const m = /^s(\d+)$/.exec(p.dataset.a); if (m && !P[m[1]]) P[m[1]] = p; }
    const first = Math.min(...Object.keys(P).map(Number));
    for (const r of R) {
      const f = r.s === n ? r.f : first, p = P[f]; if (!p || p.querySelector(`.mb-at[data-day="${r.day}"]`)) continue;
      const to = r.e > n ? 'end of siman' : r.g < 999 ? (r.g === f ? '' : '–' + r.g) : '–end';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mb-at mb-exact'; btn.dir = 'ltr'; btn.dataset.day = r.day;
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.textContent = `▶ AH Yomi · Day ${r.day} · Se’if ${f}${to === 'end of siman' ? ' to end of siman' : to}`;
      btn.setAttribute('aria-label', 'Arukh HaShulchan Yomi, Day ' + r.day + ', ' + ref(s, r));
      btn.addEventListener('click', () => open(sec, n, f, [r]));
      p.append(btn);
    }
  }
  return { attach };
})();

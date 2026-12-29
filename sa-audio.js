/* Shulchan Aruch: Rabbi Yosef Miller's Shulchan Aruch Yomi (OU series 8062), one player per shiur at the se'if where it begins,
   in the Shulchan Aruch tab only. Rows: [section, siman, se'if, to siman, to se'if, audio, title, seconds, OU id] */
const saAudio = (() => {
  'use strict';
  let IX = null;
  const load = async () => IX || (IX = await getJSON('data/etb/shiurim/sa_miller.json'));
  const enabled = (sec, n) => new RegExp('^#/read/' + sec + '/sa/' + n + '(?:/|$)').test(decodeURIComponent(location.hash));
  const NAME = { oc: 'OC', yd: 'YD', eh: 'EH', cm: 'CM' };
  const ref = r => `${NAME[r[0]]} ${r[1]}:${r[2]}${r[3] !== r[1] ? '–' + r[3] + ':' + r[4] : r[4] !== r[2] ? '–' + r[4] : ''}`;
  function open(sec, n, f, r, D) {
    const t = `${D.series} · ${ref(r)}`, pos = shpGet(shpKey(r[5]), 0);
    $('#noteTitle').textContent = `Shulchan Aruch · ${NAME[sec]} ${n} · Se’if ${f}`;
    const body = document.createElement('div'); body.className = 'shs-results mb-list';
    body.innerHTML = `<h3>${esc(D.teacher)} <span>1</span></h3><ul><li><div><b>${esc(r[6])}</b><a class="shs-in" data-shp-done="1" href="#/read/${sec}/sa/${r[1]}/s${r[2]}">${esc(ref(r))}${r[7] ? ' · ' + shpFmt(r[7]) : ''} · opens where the shiur begins</a>
      <span><a href="https://outorah.org/p/${r[8]}" target="_blank" rel="noopener">OU Torah page</a></span></div>
      <button type="button" class="shp-listen" data-src="${esc(r[5])}" data-sht="${esc(D.teacher + ' · ' + t)}" data-shu="#/read/${sec}/sa/${r[1]}/s${r[2]}">▶ ${pos > 5 ? 'Resume ' + shpFmt(pos) : 'Listen'}</button></li></ul>
      <p class="shs-note">From ${esc(D.series)}, ${esc(D.teacher)}.</p>`;
    $('#noteBody').replaceChildren(body); $('#noteModal').hidden = false;
  }
  async function attach(host, sec, n) {
    let D; try { D = await load(); } catch { return; }
    const R = D.e.filter(r => r[0] === sec && r[1] <= n && r[3] >= n);
    if (!R.length || !host.isConnected || !enabled(sec, n)) return;
    const P = {}; for (const p of host.querySelectorAll('p[data-a]')) { const m = /^s(\d+)$/.exec(p.dataset.a); if (m && !P[m[1]]) P[m[1]] = p; }
    const keys = Object.keys(P).map(Number); if (!keys.length) return; const first = Math.min(...keys);
    for (const r of R) {
      let f = r[1] === n ? r[2] : first; if (!P[f]) f = keys.filter(k => k >= f).sort((a, b) => a - b)[0] ?? first;
      const p = P[f]; if (!p || p.querySelector(`.mb-at[data-ou="${r[8]}"]`)) continue;
      const to = r[3] > n ? ' to end of siman' : r[4] !== f ? '–' + r[4] : '';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mb-at mb-exact'; btn.dir = 'ltr'; btn.dataset.ou = r[8];
      btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-label', 'Shulchan Aruch Yomi, Rabbi Yosef Miller, ' + ref(r));
      btn.textContent = r[1] < n ? `▶ SA Yomi · R’ Miller · from ${r[1]}:${r[2]}, through ${r[3] > n ? 'this siman' : 'se’if ' + r[4]}` : `▶ SA Yomi · R’ Miller · Se’if ${f}${to}`;
      btn.addEventListener('click', () => open(sec, n, f, r, D));
      p.append(btn);
    }
  }
  return { attach };
})();

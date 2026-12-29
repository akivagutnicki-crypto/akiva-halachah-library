/* Shulchan Aruch HaRav: Rabbi Avraham Meyer Zajac's Daily Halachah (Chabad.org video), one class per siman,
   shown at the head of that siman in the Shulchan Aruch HaRav tab only. */
const haravAudio = (() => {
  'use strict';
  let IX = null;
  async function attach(host, sec, n) {
    if (sec !== 'oc') return;
    try { if (!IX) IX = await getJSON('data/etb/shiurim/harav_zajac.json'); } catch { return; }
    const L = IX.s[n]; if (!L || !host.isConnected || !/^#\/read\/oc\/harav\//.test(location.hash) || host.querySelector('.harav-sh')) return;
    const box = document.createElement('div'); box.className = 'harav-sh'; box.dir = 'ltr';
    box.innerHTML = L.map(([t, u]) => `<a class="mb-at mb-exact" href="${esc(u)}" target="_blank" rel="noopener" title="Opens the class on Chabad.org">▶ Daily Halachah · ${esc(IX.teacher)} · Siman ${n}${t ? ' · ' + esc(t) : ''}</a>`).join(' ');
    const first = host.querySelector('p[data-a]');
    if (first) first.before(box); else host.prepend(box);
  }
  return { attach };
})();

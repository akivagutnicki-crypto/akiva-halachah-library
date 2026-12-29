/* Mishnah Berurah. Rows are indexed once per 25 simanim, with inclusive
   siman, se'if and optional se'if katan bounds. A part number is not an SK. */
const mbAudio = (() => {
  'use strict';
  const series = ['Mishnah Berurah · By se’if', 'Rabbi Fishman', 'Rabbi Tzvi Thaler',
    'Rabbi Moshe Chaim Kahan', 'Rabbi Moshe Chaim Kahan', 'Rabbi Asher Eisenberger'];
  const service = 'https://akiva-publishing-kisvei-rav-tzadok.akivagutnicki.workers.dev/tosfos-playback/';
  const enabled = n => shlMBPage(location.hash) && +location.hash.split('/')[4] === +n;
  async function load(n) {
    const rows = await getJSON('data/mb-audio/' + Math.floor((n - 1) / 25) + '.json');
    return rows.filter(r => r[0] <= n && r[2] >= n);
  }
  function covers([s,f,e,g], n, seif) {
    if (n < s || n > e || !seif) return false;
    if (n === s && (!f || seif < f)) return false;
    if (n === e && (!g || seif > g)) return false;
    return true;
  }
  function at(rows, n, f, k) {
    return rows.filter(r => covers(r,n,f) && (!k || !r[4] || (k >= r[4] && k <= r[5])));
  }
  const place = (s,f,k) => 'Siman ' + s + (f ? ' · Se’if ' + f : '') + (k ? ' · S.K. ' + k : '');
  function label([s,f,e,g,k,j]) {
    if (s !== e) return place(s,f) + ' – ' + place(e,g);
    if (k) return place(s,f,k) + (k !== j ? '–' + j : '');
    return place(s,f) + (g && f && g !== f ? '–' + g : '');
  }
  function buttonFor(row, n, seif, sk) {
    const [s,f,e,g,k,j,kind,caption,media,who,ext,source,secs] = row;
    const name = kind < 0 ? who : series[kind];
    const src = kind < 0 ? media : 'mb:' + media;
    const ref = label(row), title = kind < 0 ? caption : ref + (caption ? ' · ' + caption : '');
    const here = seif && covers(row,n,seif);
    const anchor = here ? (sk ? 'k'+sk : 's'+seif) : k ? 'k'+k : f ? 's'+f : '';
    const href = '#/read/oc/mb/' + (here ? n : s) + (anchor ? '/' + anchor : '');
    const t = shpGet(shpKey(src),0);
    const meta = kind < 0 ? ref + (secs > 0 ? ' · ' + shpFmt(secs) : '') : title;
    const act = SHP.src === src && SHP.a && !SHP.a.paused ? 'Pause' : t > 5 ? 'Resume ' + shpFmt(t) : 'Listen';
    return `<li><div><b>${esc(name)}</b><a class="shs-in" data-shp-done="1" href="${href}">${esc(meta)}</a>
      ${kind < 0 ? '<span>' + esc(caption) + '</span>' : ''}</div>
      <button type="button" class="shp-listen" data-src="${esc(src)}" data-sht="${esc(name + ' · ' + title)}" data-shu="${href}"
        aria-label="${esc(act + ' · ' + name + ' · ' + title)}">${act === 'Pause' ? 'Ⅱ' : '▶'} ${esc(act)}</button></li>`;
  }
  function draw(host, list, n, f, k) {
    const section = (name, rows) => !rows.length ? '' :
      `<h3>${esc(name)} <span>${rows.length}</span></h3><ul>${rows.map(r => buttonFor(r,n,f,k)).join('')}</ul>`;
    const exact = [], own = [], range = [], general = [];
    for (const row of list) {
      const [s,a,e,b,x] = row;
      (x ? exact : !a && !b ? general : s === e && a && a === b ? own : range).push(row);
    }
    host.classList.add('mb-list');
    host.innerHTML = section(k ? 'On se’if katan ' + k : 'By se’if katan',exact)
      + section(f ? 'On se’if ' + f : 'By se’if',own)
      + section(f ? 'Shiurim that include this se’if' : 'Covering several se’ifim',range)
      + section('By siman or printed page',general);
  }
  function open(n,f,k,rows) {
    if (!enabled(n)) return;
    const body = document.createElement('div');
    body.className = 'shs-results';
    draw(body,rows,n,f,k);
    $('#noteTitle').textContent = 'Mishnah Berurah · ' + place(n,f,k);
    $('#noteBody').replaceChildren(body);
    $('#noteModal').hidden = false;
    $('#noteModal .modal-card').scrollTop = 0;
    $('#noteClose').focus({preventScroll:true});
  }
  async function attach(host,n) {
    const rows = await load(n);
    if (!host.isConnected || !enabled(n)) return;
    let f = 0;
    for (const p of host.querySelectorAll('p[data-a]')) {
      const m = /^([sk])(\d+)$/.exec(p.dataset.a);
      if (!m) continue;
      if (m[1] === 's') f = +m[2];
      const k = m[1] === 'k' ? +m[2] : 0;
      if (!f || !+m[2] || p.querySelector('.mb-at')) continue;
      const list = at(rows,n,f,k);
      if (!list.length) continue;
      const seif = f, exact = k && list.some(r => r[4]);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mb-at' + (exact ? ' mb-exact' : ''); btn.dir = 'ltr';
      btn.setAttribute('aria-haspopup','dialog');
      btn.setAttribute('aria-label','Shiurim for ' + place(n,seif,k) + (k && !exact ? ' · related se’if recordings' : ''));
      btn.textContent = '▶ ' + (exact ? 'S.K. ' + k : k ? 'Se’if ' + seif : list.length + (list.length === 1 ? ' shiur' : ' shiurim'));
      btn.addEventListener('click',() => open(n,seif,k,list));
      p.append(btn);
    }
  }
  async function all(host,n) {
    try {
      const rows = await load(n);
      if (!enabled(n) || !host.isConnected) return false;
      draw(host,rows,n,0,0);
      return true;
    } catch { return false; }
  }
  async function stream(id) {
    if (!/^[a-f0-9]{20}$/.test(id)) throw Error('Invalid recording');
    const suffix = 'mishnah-berurah/' + id;
    const r = await fetch(service+'start/'+suffix,{method:'POST',credentials:'omit',cache:'no-store'});
    if (!r.ok) throw Error('Unavailable');
    return service+'stream/'+suffix+'?'+(await r.text());
  }
  return {attach, all, stream};
})();

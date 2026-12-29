/* Mishnah Berurah. Each recording has inclusive siman and se'if bounds. Fields
   4–5 are reserved for S.K. numbers explicitly supplied by the speaker.
   Optional trailing metadata uses u for a se'if with only one S.K., or p for
   text located on the recorded amud, as [siman, se'if, first SK, last SK].
   A page reference indicates text location, not a timestamp or a full transcript. */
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
  function refs(r) {
    const [s,f,,,k,j] = r, extra = r[r.length - 1];
    if (k) return [[s,f,k,j]];
    if (extra?.u) return [[s,f,extra.u,extra.u]];
    return extra?.p || [];
  }
  function at(rows,n,f,k) {
    return rows.filter(r => covers(r,n,f) && (!k ||
      refs(r).some(([s,a,x,y]) => s === n && a === f && x <= k && k <= y)));
  }
  const place = (s,f,k) => 'Siman ' + s + (f ? ' · Se’if ' + f : '') + (k ? ' · S.K. ' + k : '');
  const span = (a,b) => a === b ? String(a) : a + '–' + b;
  function label([s,f,e,g,k,j]) {
    if (s !== e) return place(s,f) + ' – ' + place(e,g);
    if (k) return place(s,f,span(k,j));
    return place(s,f && g ? span(f,g) : f);
  }
  const hrefFor = (n,f,k) => '#/read/oc/mb/' + n + (k ? '/k' + k : f ? '/s' + f : '');
  function buttonFor(row, n, seif, sk) {
    const [s,f,,,k,,kind,caption,media,who,,,secs] = row;
    const name = kind < 0 ? who : series[kind];
    const src = kind < 0 ? media : 'mb:' + media;
    const ref = label(row), title = kind < 0 ? caption : ref + (caption ? ' · ' + caption : '');
    const matches = refs(row).filter(([m,a]) => m === n && (!seif || seif === a));
    const first = matches[0];
    const here = seif && covers(row,n,seif);
    const href = first ? hrefFor(n, first[1], sk || first[2]) :
      here ? hrefFor(n, seif) : hrefFor(s, f, k);
    const t = shpGet(shpKey(src),0);
    const meta = kind < 0 ? ref + (secs > 0 ? ' · ' + shpFmt(secs) : '') : title;
    const act = SHP.src === src && SHP.a && !SHP.a.paused ? 'Pause' : t > 5 ? 'Resume ' + shpFmt(t) : 'Listen';
    const anchors = k ? '' : matches.map(([m,a,x,y]) =>
      `<a class="shs-in mb-jump" data-shp-done="1" href="${hrefFor(m,a,x)}">Se’if ${a} · S.K. ${span(x,y)}</a>`).join('');
    const where = sk ? place(n,seif,sk) : '';
    const playerTitle = where && !k ? name + ' · ' + where + ' · ' + (caption || 'Se’if ' + seif) : name + ' · ' + title;
    return `<li><div><b>${esc(name)}</b><a class="shs-in" data-shp-done="1" href="${href}">${esc(meta)}</a>
      ${kind < 0 ? '<span>' + esc(caption) + '</span>' : ''}${anchors ? '<div class="mb-links">' + anchors + '</div>' : ''}</div>
      <button type="button" class="shp-listen" data-src="${esc(src)}" data-sht="${esc(playerTitle)}" data-shu="${href}"
        aria-label="${esc(act + ' · ' + name + ' · ' + title)}">${act === 'Pause' ? 'Ⅱ' : '▶'} ${esc(act)}</button></li>`;
  }
  function draw(host, list, n, f, k) {
    const section = (name, rows, help) => !rows.length ? '' :
      `<h3>${esc(name)} <span>${rows.length}</span></h3>${help ? '<p class="mb-help">' + esc(help) + '</p>' : ''}<ul>${rows.map(r => buttonFor(r,n,f,k)).join('')}</ul>`;
    const exact = [], sole = [], printed = [], own = [], range = [], general = [];
    for (const row of list) {
      const [s,a,e,b,x] = row, extra = row[row.length - 1];
      (x ? exact : extra?.u ? sole : extra?.p ? printed : !a && !b ? general : s === e && a && a === b ? own : range).push(row);
    }
    host.classList.add('mb-list');
    host.innerHTML = section(k ? 'On se’if katan ' + k : 'By se’if katan',exact)
      + section(f ? 'On se’if ' + f : 'By se’if',own)
      + section(f ? 'Se’if ' + f + ' has one se’if katan' : 'Se’ifim with one se’if katan',sole)
      + section(f ? 'Shiurim that include this se’if' : 'Covering several se’ifim',range)
      + section('By printed page',printed, 'The links show where the text appears on the printed page. A shiur may cover part of the page.')
      + section('By siman or printed page',general);
  }
  function open(n,f,k,rows) {
    if (!enabled(n)) return;
    const body = document.createElement('div');
    body.className = 'shs-results';
    draw(body,rows,n,f,k);
    if (!k) {
      // The text index belongs to the se’if. It makes no claim about a speaker’s coverage.
      const links = [];
      let parent = 0;
      for (const el of document.querySelectorAll('#text p[data-a]')) {
        const a = el.dataset.a;
        if (/^s\d+$/.test(a)) parent = +a.slice(1);
        if (parent === f && a !== 'k0' && /^k\d+$/.test(a)) {
          const i = +a.slice(1);
          links.push(`<a class="shs-in mb-jump" data-shp-done="1" href="${hrefFor(n,f,i)}" aria-label="Go to se’if katan ${i}">${i}</a>`);
        }
      }
      if (links.length) body.insertAdjacentHTML('afterbegin',
        `<nav class="mb-links mb-toc" aria-label="Se’if katan in the text"><b>Go to S.K.</b>${links.join('')}</nav>`);
    }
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
      const onlyPages = k && list.every(r => r[r.length - 1]?.p);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mb-at' + (exact ? ' mb-exact' : ''); btn.dir = 'ltr';
      btn.setAttribute('aria-haspopup','dialog');
      btn.title = 'Shiurim for ' + place(n,seif,k) + (onlyPages ? ' · printed page' : '');
      btn.setAttribute('aria-label',btn.title);
      btn.textContent = '▶ ' + (k ? 'S.K. ' + k + (onlyPages ? ' · by page' : '') : list.length + (list.length === 1 ? ' shiur' : ' shiurim'));
      btn.addEventListener('click',() => open(n,seif,k,list));
      // S.K. paragraphs can run for several screens. Keep the button by the opening words.
      if (k) p.prepend(btn);
      else p.append(btn);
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

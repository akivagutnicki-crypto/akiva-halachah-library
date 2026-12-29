/* Master Tosfos. The browser receives time-limited audio streams only.
   Playback position stays local, separately for each masechta and part. */
(() => {
  'use strict';
  const home = book => '#/tosafos/tos-' + book;
  const books = new Map();
  const order = a => parseInt(a, 10) * 2 + Number(a.endsWith('b'));
  const posKey = t => (t.book === 'kiddushin' ? '' : t.book + '.') + t.id;
  const lastKey = k => k === 'kiddushin' ? 'last' : 'last.' + k;
  const rates = [1, 1.25, 1.5, 1.75, 2];
  const prefix = 'kid.audio.';
  const read = (k, d) => store.get(prefix + k, d);
  const write = (k, v) => store.set(prefix + k, v);
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const service = 'https://akiva-publishing-kisvei-rav-tzadok.akivagutnicki.workers.dev/tosfos-playback/';
  const loc = t => home(t.book) + '/' + t.a + (t.n > 0 ? '/' + t.n : '');
  const label = t => t.a + ' · ' + (t.n > 0 ? 'Tosfos ' + t.n : t.extra || 'Additional shiur') + (t.parts > 1 ? ' · Part ' + t.p : '');
  const attr = t => 'data-k-play="' + t.index + '" data-k-book="' + t.book + '"';
  const left = t => read('pos.' + posKey(t), 0);
  let toggle, timeline, elapsed, total;
  let active, bar, media, status, speed, controller, attempt = 0, ready = false;
  let moving = false, lastSave = 0;
  const last = book => { const id = read(lastKey(book), ''); return books.get(book)?.queue.find(t => t.id === id); };
  // Strip obsolete private links before routing. They are never used or sent.
  function legacyLink() {
    const book = Object.keys(masterTosfos).find(k => location.hash.startsWith(home(k) + '/listen/'));
    if (book) history.replaceState(null, '', location.pathname + location.search + home(book));
  }
  legacyLink();
  window.addEventListener('hashchange', legacyLink, true);
  function indexLibrary(book, data) {
    const byRef = new Map(), queue = [];
    for (const [a, n, clips, aliases = []] of data.groups) {
      const list = [], ref = a + ':' + n;
      byRef.set(ref, list);
      // A time cue points into the first part. Keep the complete group in the queue.
      for (const alias of aliases) byRef.set(alias, list);
      for (const [id, pack, offset, length, secs] of clips) {
        const t = { book, a, n, id, pack, offset, length, secs, p: list.length + 1, parts: clips.length, index: queue.length,
          extra: data.extras?.[ref], warning: data.warnings?.[ref],
          offsetTime: data.starts?.[id] || 0, skip: data.silence?.[id] };
        list.push(t); queue.push(t);
      }
    }
    for (const [ref, refs] of Object.entries(data.combined || {})) {
      const clips = refs.flatMap(r => byRef.get(r) || []);
      if (clips.length) byRef.set(ref, clips);
    }
    for (const ref of Object.keys(data.cues || {})) {
      const parts = byRef.get(ref);
      if (parts?.length > 1) byRef.set(ref, parts.slice(0, 1));
    }
    const byAmud = new Map();
    for (const [ref, tracks] of byRef) {
      const a = ref.split(':')[0];
      if (!byAmud.has(a)) byAmud.set(a, new Set());
      for (const t of tracks) byAmud.get(a).add(t);
    }
    books.set(book, { byRef, byAmud, queue, catalog: data });
  }
  async function init(book) {
    if (!book || books.has(book)) return;
    const data = await getJSON('data/tos/' + book + '-audio.json');
    if (!books.has(book)) indexLibrary(book, data);
  }
  function seriesNav(book) {
    return '<nav class="ka-series" aria-label="Masechtos with shiurim">' +
      Object.entries(masterTosfos).map(([k, title]) => `<a href="${home(k)}"${k === book ? ' aria-current="page"' : ''}>${esc(title)}</a>`).join('') + '</nav>';
  }
  function trackRow(tracks, note = '', cue = 0) {
    return `<div class="ka-tracks"><span>${tracks[0].extra ? '<bdi dir="rtl" lang="he">' + esc(tracks[0].extra) + '</bdi>' : 'Rabbi Kosman'}</span>${tracks.map((t, j) => {
      const pos = left(t), playing = active === t && media && !media.paused;
      return `<button class="chip" ${attr(t)} ${cue ? 'data-k-cue="' + cue + '"' : ''} aria-label="${playing ? 'Pause' : 'Play'} ${esc(label(t))}${cue ? ' at ' + fmt(Math.round(cue)) : ''}" aria-pressed="${!!playing}"><span aria-hidden="true">${playing ? '❚❚' : '▶'}</span> ${tracks.length > 1 ? 'Part ' + (j + 1) : playing ? 'Pause' : cue ? 'Listen from ' + fmt(Math.round(cue)) : 'Listen'} · ${fmt(Math.round(t.secs - t.offsetTime))}${pos && !cue && !playing ? ' · Resume ' + fmt(Math.max(0, Math.round(pos - t.offsetTime))) : ''}</button>`;
    }).join('')}${note ? '<small class="ka-alert">' + esc(note) + '</small>' : ''}</div>`;
  }
  function refresh() { document.querySelectorAll('kid-audio').forEach(el => el.paint()); }
  class KidAudio extends HTMLElement {
    connectedCallback() { this.paint(); }
    async paint() {
      const {page, kRef: ref, book} = this.dataset;
      const directory = page === 'directory', series = page === 'series', all = series || page === 'home';
      const nav = directory || page === 'home' ? seriesNav(book) : '';
      try { await init(book); } catch {
        this.innerHTML = '<button class="chip" data-k-reload>Reload shiurim</button>';
        return;
      }
      if (!this.isConnected) return;
      if (directory) {
        this.innerHTML = '<div class="ka-directory"><b><a href="#/master-tosfos">▶ Master Tosfos with Rabbi Kosman</a></b><small>Choose a masechta to listen by daf and Tosfos.</small></div>' + nav;
        return;
      }
      const { queue, byRef, byAmud, catalog } = books.get(book);
      if (page) {
        const prev = last(book);
        const tracks = all ? queue : [...(byAmud.get(page) || [])].sort((l,r) => l.index-r.index);
        if (page === 'home') {
          for (const a of document.querySelectorAll('.tt-daf a[data-amud]')) {
            const count = byAmud.get(a.dataset.amud)?.size || 0;
            const info = count ? count + (count === 1 ? ' recording' : ' recordings') : 'Text only';
            a.classList.toggle('ka-has', !!count);
            a.title = a.dataset.amud + ' · ' + info;
            a.setAttribute('aria-label', a.title);
          }
        }
        const resume = prev && (all || prev.a === page) ? prev : tracks[0];
        const available = tracks.length ? tracks.length.toLocaleString() + (tracks.length === 1 ? ' recording' : ' recordings') : 'No recording on this amud';
        const next = !tracks.length && queue.find(t => order(t.a) > order(page));
        const extra = all ? [] : tracks.filter(t => t.n <= 0 && t.p === 1);
        this.innerHTML = `<div class="ka-over"><div>${series ? '' : '<b>Rabbi Kosman · Master Tosfos</b>'}<small>${available}${all ? ' · ' + catalog.groups.length.toLocaleString() + ' shiurim' : ''}</small></div>
         ${resume ? `<button class="chip ka-start" ${attr(resume)}>${prev === resume ? 'Resume ' + esc(label(resume)) + (left(resume) ? ' at ' + fmt(Math.max(0, Math.round(left(resume) - resume.offsetTime))) : '') : all ? 'Play from ' + resume.a : 'Play this amud'}</button>` : next ? `<a class="chip" href="${loc(next)}">Next audio · ${next.a} ›</a>` : ''}
         </div>${nav}${page === 'home' ? '<p class="ka-legend">A gold line marks an amud with audio. Open the amud to listen by Tosfos.</p>' : ''}` +
         (extra.length ? '<div class="ka-extra"><b>Additional shiurim on this amud</b>' + extra.map(t => trackRow(byRef.get(t.a + ':' + t.n), t.warning)).join('') + '</div>' : '');
        return;
      }
      const tracks = byRef.get(ref);
      const related = catalog.related?.[ref];
      if (!tracks && related) {
        const [k, a, n, detail] = related;
        this.innerHTML = `<small class="ka-empty">No separate recording for this Tosfos. <a href="${home(k)}/${a}/${n}">Related shiur · ${esc(masterTosfos[k])} ${esc(a)} · Tosfos ${n} ↗</a> ${esc(detail)}</small>`;
        return;
      }
      const note = book === 'kiddushin' && ref === '63a:3' ? 'Part of the explanation is missing in the original recording. Playback skips the damaged audio after 1:08.' : tracks?.[0].warning;
      const cue = catalog.cues?.[ref] || 0;
      this.innerHTML = tracks ? trackRow(tracks, catalog.warnings?.[ref] || note, cue) : '<small class="ka-empty">No separate recording for this Tosfos</small>';
    }
  }
  customElements.define('kid-audio', KidAudio);
  function sync() {
    const start = active?.offsetTime || 0;
    const d = Math.max(0, (Number.isFinite(media.duration) ? media.duration : active?.secs || 0) - start);
    const t = Math.max(0, media.currentTime - start);
    const playing = !media.paused && !media.ended;
    toggle.textContent = playing ? '❚❚' : '▶';
    toggle.setAttribute('aria-label', playing ? 'Pause recording' : 'Play recording');
    timeline.disabled = !ready || !d;
    timeline.max = String(d || 1);
    if (!timeline.matches(':active')) timeline.value = String(Math.min(t, d));
    elapsed.textContent = fmt(t);
    total.textContent = fmt(d);
    timeline.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(d));
  }
  function save(force) {
    if (!ready || !active || media.ended || moving) return;
    if (!force && Date.now() - lastSave < 1000) return;
    lastSave = Date.now();
    write('pos.' + posKey(active), media.currentTime);
    write(lastKey(active.book), active.id);
  }
  function release() {
    save(true);
    ready = false; moving = false; ++attempt;
    controller?.abort();
    if (media) { media.pause(); media.removeAttribute('src'); media.load(); }
    active = null;
  }
  function close() {
    release();
    if (bar) bar.hidden = true;
    document.body.classList.remove('ka-open');
    refresh();
  }
  function silenceOtherPlayer() {
    if (typeof SHP !== 'undefined' && SHP.a) {
      SHP.a.pause();
      const panel = document.getElementById('shpBar');
      if (panel) panel.hidden = true;
    }
  }
  function createBar() {
    bar = document.createElement('section');
    bar.id = 'ka-player'; bar.setAttribute('aria-label', 'Master Tosfos audio');
    bar.innerHTML = `<div class="ka-top"><a href="#/tosafos"></a><button data-k-close aria-label="Close player">✕</button></div>
      <div class="ka-row"><button data-k-step="-1" aria-label="Previous recording">‹</button>
      <button data-k-toggle aria-label="Play recording">▶</button>
      <audio hidden crossorigin="anonymous" preload="metadata" controlslist="nodownload noplaybackrate noremoteplayback" disableremoteplayback></audio>
      <div class="ka-time"><span data-elapsed>0:00</span><input type="range" aria-label="Position in recording" min="0" max="1" value="0" step="0.1"><span data-total>0:00</span></div>
      <button data-k-step="1" aria-label="Next recording">›</button>
      <select aria-label="Playback speed">${rates.map(v => `<option value="${v}">${v}×</option>`).join('')}</select></div>
      <div class="ka-status" role="status"></div>`;
    document.body.append(bar);
    media = bar.querySelector('audio'); status = bar.querySelector('.ka-status');
    speed = bar.querySelector('select');
    toggle = bar.querySelector('[data-k-toggle]');
    timeline = bar.querySelector('input');
    elapsed = bar.querySelector('[data-elapsed]');
    total = bar.querySelector('[data-total]');
    timeline.oninput = () => {
      if (!active || !ready) return;
      moving = true;
      media.currentTime = active.offsetTime + Number(timeline.value);
      elapsed.textContent = fmt(Number(timeline.value));
    };
    media.addEventListener('contextmenu', e => e.preventDefault());
    const rate = read('rate', 1);
    speed.value = String(rates.includes(rate) ? rate : 1);
    speed.onchange = () => { media.playbackRate = Number(speed.value); write('rate', media.playbackRate); };
    media.addEventListener('timeupdate', () => {
      if (ready && active?.skip && !moving && media.currentTime >= active.skip[0] && media.currentTime < active.skip[1]) {
        moving = true; media.currentTime = active.skip[1];
      }
      sync(); save(false);
    });
    media.addEventListener('seeked', () => { moving = false; sync(); save(true); });
    media.addEventListener('pause', () => { save(true); sync(); if (ready) refresh(); });
    media.addEventListener('playing', () => { silenceOtherPlayer(); status.textContent = ''; sync(); refresh(); });
    media.addEventListener('error', () => { if (active && media.hasAttribute('src')) { save(true); ready = false; sync(); retry(); } });
    media.addEventListener('ended', () => {
      if (!active || !media.ended) return;
      ready = false;
      write('pos.' + posKey(active), 0);
      const next = books.get(active.book).queue[active.index + 1];
      if (next) play(next, location.hash.startsWith(home(active.book) + '/'));
      else { sync(); write(lastKey(active.book), ''); status.textContent = 'End of ' + masterTosfos[active.book]; refresh(); }
    });
    window.addEventListener('pagehide', () => save(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  }
  function retry() {
    status.innerHTML = 'Unable to load this recording. <button data-k-retry>Try again</button>';
  }
  async function streamFor(t, signal) {
    const path = t.book + '/' + encodeURIComponent(t.id);
    const r = await fetch(service + 'start/' + path, {
      method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal
    });
    if (!r.ok) throw Error('Unavailable');
    const ticket = new URLSearchParams(await r.text());
    if (!ticket.has('until') || !ticket.has('sig')) throw Error('Playback ticket unavailable');
    return service + 'stream/' + path + '?' + ticket;
  }
  function follow(t) {
    if (location.hash === '#/master-tosfos') { go(loc(t)); return; }
    if (!location.hash.startsWith(home(t.book))) return;
    if (t.n > 0 && location.hash.split('/')[3] === t.a) {
      const el = document.querySelector('#text #d' + t.n);
      if (el) {
        history.replaceState(null, '', loc(t));
        document.querySelectorAll('#text .tdib.sel').forEach(node => node.classList.remove('sel'));
        el.classList.add('sel'); el.scrollIntoView({ block: 'start' }); return;
      }
    }
    go(loc(t));
  }
  async function play(t, jump, cue = 0) {
    if (!t) return;
    if (!bar) createBar();
    release(); silenceOtherPlayer();
    const token = attempt;
    active = t; controller = new AbortController();
    bar.hidden = false; document.body.classList.add('ka-open');
    const link = bar.querySelector('a');
    link.textContent = masterTosfos[t.book] + ' ' + label(t) + ' · Rabbi Kosman';
    link.href = loc(t);
    bar.querySelectorAll('[data-k-step]').forEach(b => { b.disabled = !books.get(t.book).queue[t.index + Number(b.dataset.kStep)]; });
    sync(); status.textContent = 'Loading audio…';
    if (jump) follow(t);
    refresh();
    try {
      const stream = await streamFor(t, controller.signal);
      if (attempt !== token) return;
      media.onloadedmetadata = () => {
        if (attempt !== token || media.currentSrc !== stream) return;
        const pos = Math.max(t.offsetTime, cue || left(t));
        if (pos > 0 && pos < media.duration) { moving = true; media.currentTime = pos; }
        media.playbackRate = Number(speed.value);
        ready = true; sync();
        write(lastKey(t.book), t.id);
        if (status.textContent === 'Loading audio…') status.textContent = '';
      };
      media.src = stream;
      media.playbackRate = Number(speed.value);
      await media.play().catch(e => {
        if (attempt !== token || e.name === 'AbortError') return;
        if (e.name === 'NotAllowedError') status.textContent = 'Tap play to listen.';
        else retry();
      });
    } catch { if (attempt === token) retry(); }
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('kToggle' in d && active) {
      if (!ready || media.ended) play(active, false);
      else if (media.paused) media.play().catch(retry);
      else media.pause();
    } else if ('kPlay' in d) {
      const t = books.get(d.kBook)?.queue[Number(d.kPlay)];
      if (t && t === active && ready && !media.ended) {
        const overview = b.closest('[data-page]');
        if (overview) follow(t);
        if (Number(d.kCue) && (media.paused || Number(d.kCue) > media.currentTime)) {
          moving = true; media.currentTime = Number(d.kCue);
          if (media.paused) media.play().catch(retry);
        } else if (media.paused) media.play().catch(() => {});
        else if (!overview) media.pause();
      } else play(t, !!b.closest('[data-page]'), Number(d.kCue) || 0);
    } else if ('kStep' in d && active) play(books.get(active.book).queue[active.index + Number(d.kStep)], true);
    else if ('kRetry' in d) play(active, false);
    else if ('kClose' in d || (active && b.matches('.shp-listen,[data-shp="toggle"]'))) close();
    else if ('kReload' in d) refresh();
  }, true);
})();

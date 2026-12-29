/* Rabbi Kosman, Master Tosfos. The reader uses text order, independent of the order on the original discs.
   The access link carries a fragment only. Keep the listening key non-exportable in this browser. */
(() => {
  'use strict';
  const home = '#/tosafos/tos-kiddushin';
  const rates = [1, 1.25, 1.5, 1.75, 2];
  const prefix = 'kid.audio.';
  const read = (k, d) => store.get(prefix + k, d);
  const write = (k, v) => store.set(prefix + k, v);
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const fingerprint = 'A66fvL5dipWH6pmwBuhsIZ626ClMAWc0xRFjqL10iUE=';
  const loc = t => home + '/' + t.a + '/' + t.n;
  const label = t => t.a + ' · Tosfos ' + t.n + (t.parts > 1 ? ' · Part ' + t.p : '');
  const attr = t => 'data-k-play="' + t.index + '"';
  const left = t => read('pos.' + t.id, 0);
  let key, pendingKey, catalog, queue = [], byRef = new Map(), message = '';
  let active, bar, media, status, speed, blobUrl, controller, attempt = 0, ready = false;
  let moving = false, lastSave = 0;
  const last = () => { const id = read('last', ''); return queue.find(t => t.id === id); };
  function saveKey(op, value) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('akiva-kiddushin', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('listening');
      req.onerror = req.onblocked = reject;
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction('listening', op === 'get' ? 'readonly' : 'readwrite');
          const table = tx.objectStore('listening');
          const r = op === 'put' ? table.put(value, 'key') : table[op]('key');
          tx.oncomplete = () => resolve(r.result);
          tx.onabort = tx.onerror = reject;
        } catch (e) { reject(e); } finally { db.close(); }
      };
    });
  }
  async function unlock(input) {
    const code = input.replace(/\s/g, '').split('/listen/').pop();
    if (!/^[\w-]{43}$/.test(code)) throw Error('Check your listening code.');
    const raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
    if (btoa(String.fromCharCode(...hash)) !== fingerprint) throw Error('Check your listening code.');
    key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    raw.fill(0);
    message = '';
    try { await saveKey('put', key); } catch { message = 'Access lasts for this tab. Reopen your listening link next time.'; }
  }
  function takeLink() {
    if (!location.hash.startsWith(home + '/listen/')) return;
    const input = location.hash;
    history.replaceState(null, '', location.pathname + location.search + home);
    return unlock(input).catch(() => { message = 'Reopen your listening link or enter the code below.'; });
  }
  pendingKey = takeLink();
  window.addEventListener('hashchange', () => {
    const p = takeLink();
    if (p) { pendingKey = p; refresh(); }
  }, true);
  function indexLibrary(data) {
    const refs = new Map(), tracks = [];
    for (const [a, n, clips, aliases = []] of data.groups) {
      const list = [];
      refs.set(a + ':' + n, list);
      for (const alias of aliases) refs.set(alias, list);
      for (const [id, pack, offset, length, secs] of clips) {
        const t = { a, n, id, pack, offset, length, secs, p: list.length + 1, parts: clips.length, index: tracks.length };
        list.push(t); tracks.push(t);
      }
    }
    queue = tracks; byRef = refs; catalog = data;
  }
  async function init() {
    if (!pendingKey) pendingKey = saveKey('get').then(k => { key = k; }).catch(() => {});
    await pendingKey;
    if (key && !catalog) {
      const data = await getJSON('data/tos/kiddushin-audio.json');
      if (key && !catalog) indexLibrary(data);
    }
  }
  function refresh() { document.querySelectorAll('kid-audio').forEach(el => el.paint()); }
  class KidAudio extends HTMLElement {
    connectedCallback() { this.paint(); }
    async paint() {
      const page = this.dataset.page, ref = this.dataset.ref;
      try { await init(); } catch {
        if (page) this.innerHTML = '<button class="chip" data-k-reload>Reload Kiddushin audio</button>';
        return;
      }
      if (!this.isConnected) return;
      const info = message ? '<span role="status">' + esc(message) + '</span>' : '';
      if (!key) {
        this.innerHTML = page ? `<details class="ka-access" ${message ? 'open' : ''}><summary>▶ &nbsp; Listen to Rabbi Kosman <span>Private audio</span></summary><p>Use your private listening link or enter the code once in this browser.</p>
          <form><label>Listening code <input type="password" autocomplete="off" required spellcheck="false"></label><button type="submit" class="chip">Open audio</button></form>${info}</details>` : '';
        return;
      }
      if (page) {
        const all = page === 'home', prev = last();
        const tracks = all ? queue : queue.filter(t => t.a === page);
        const resume = prev && (all || prev.a === page) ? prev : tracks[0];
        const available = tracks.length ? tracks.length + (tracks.length === 1 ? ' recording' : ' recordings') : 'No recording on this amud';
        const next = !tracks.length && queue.find(t => parseInt(t.a) > parseInt(page));
        this.innerHTML = `<div class="ka-over"><div><b>Rabbi Kosman · Master Tosfos</b><small>${available}${all ? ' · ' + catalog.groups.length + ' shiurim' : ''}</small></div>
        ${resume ? `<button class="chip ka-start" ${attr(resume)}>${prev === resume ? 'Resume ' + label(resume) + (left(resume) ? ' at ' + fmt(left(resume)) : '') : all ? 'Play from 2a' : 'Play this amud'}</button>` : next ? `<a class="chip" href="${loc(next)}">Next audio · ${next.a} ›</a>` : ''}
        ${all ? '<button class="ka-lock" data-k-lock>Lock audio</button>' : ''}${info}</div>`;
        return;
      }
      const tracks = byRef.get(ref);
      this.innerHTML = tracks ? `<div class="ka-tracks"><span>Rabbi Kosman</span>${tracks.map(t => {
        const pos = left(t), playing = active === t && media && !media.paused;
        return `<button class="chip" ${attr(t)} aria-label="${playing ? 'Pause' : 'Play'} ${label(t)}" aria-pressed="${!!playing}"><span aria-hidden="true">${playing ? '❚❚' : '▶'}</span> ${t.parts > 1 ? 'Part ' + t.p : playing ? 'Pause' : 'Listen'} · ${fmt(t.secs)}${pos && !playing ? ' · Resume ' + fmt(pos) : ''}</button>`;
      }).join('')}${ref === '63a:3' ? '<small class="ka-alert">Part of the explanation is missing in the original recording. Playback skips the damaged audio after 1:08.</small>' : ''}</div>` : '<small class="ka-empty">No separate recording for this Tosfos</small>';
    }
  }
  customElements.define('kid-audio', KidAudio);
  document.addEventListener('submit', async e => {
    const form = e.target.closest('kid-audio form');
    if (!form) return;
    e.preventDefault();
    pendingKey = unlock(form.querySelector('input').value).catch(() => { message = 'Check the listening code in your private link.'; });
    form.reset(); await pendingKey; refresh();
  });
  function save(force) {
    if (!ready || !active || media.ended || moving) return;
    if (!force && Date.now() - lastSave < 1000) return;
    lastSave = Date.now();
    write('pos.' + active.id, media.currentTime);
    write('last', active.id);
  }
  function release() {
    save(true);
    ready = false; moving = false; ++attempt;
    controller?.abort();
    if (media) { media.pause(); media.removeAttribute('src'); media.load(); }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = null; active = null;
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
    bar.id = 'ka-player'; bar.setAttribute('aria-label', 'Kiddushin audio');
    bar.innerHTML = `<div class="ka-top"><a href="${home}"></a><button data-k-close aria-label="Close player">✕</button></div>
      <div class="ka-row"><button data-k-step="-1" aria-label="Previous recording">‹</button>
      <audio controls preload="metadata" controlslist="nodownload noplaybackrate" aria-label="Rabbi Kosman"></audio>
      <button data-k-step="1" aria-label="Next recording">›</button>
      <select aria-label="Playback speed">${rates.map(v => `<option value="${v}">${v}×</option>`).join('')}</select></div>
      <div class="ka-status" role="status"></div>`;
    document.body.append(bar);
    media = bar.querySelector('audio'); status = bar.querySelector('.ka-status');
    speed = bar.querySelector('select');
    const rate = read('rate', 1);
    speed.value = String(rates.includes(rate) ? rate : 1);
    speed.onchange = () => { media.playbackRate = Number(speed.value); write('rate', media.playbackRate); };
    media.addEventListener('timeupdate', () => save(false));
    media.addEventListener('seeked', () => { moving = false; save(true); });
    media.addEventListener('pause', () => { save(true); if (ready) refresh(); });
    media.addEventListener('playing', () => { silenceOtherPlayer(); status.textContent = ''; refresh(); });
    media.addEventListener('error', () => { if (active && media.hasAttribute('src')) { ready = false; retry(); } });
    media.addEventListener('ended', () => {
      if (!active || !media.ended) return;
      ready = false;
      write('pos.' + active.id, 0);
      const next = queue[active.index + 1];
      if (next) play(next, !!location.hash.match(/^#\/tosafos\/tos-kiddushin\//));
      else { write('last', ''); status.textContent = 'End of Kiddushin'; refresh(); }
    });
    window.addEventListener('pagehide', () => save(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  }
  function retry() {
    status.innerHTML = 'Unable to load this recording. <button data-k-retry>Try again</button>';
  }
  // A host can honor the byte range or return an entire small pack. Only the requested MP3 is opened.
  async function readClip(t, signal) {
    const name = String(t.pack).padStart(3, '0') + '.bin';
    const base = 'https://raw.githubusercontent.com/akivagutnicki-crypto/akiva-halachah-library/' + catalog.revision + '/kiddushin/' + Math.floor((t.pack - 1) / 18) + '/';
    const end = t.offset + t.length;
    const opts = { signal, credentials: 'omit', referrerPolicy: 'no-referrer' };
    let r = await fetch(base + name, { ...opts, headers: { Range: 'bytes=' + t.offset + '-' + (end - 1) } }).catch(() => null);
    if (!r?.ok && !signal.aborted) r = await fetch(base + name, opts);
    if (!r?.ok) throw Error('Unavailable');
    let bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length !== t.length) bytes = bytes.subarray(t.offset, end);
    if (bytes.length !== t.length) throw Error('Incomplete');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }
  function follow(t) {
    if (!location.hash.startsWith(home)) return;
    if (location.hash.split('/')[3] === t.a) {
      const el = document.querySelector('#text #d' + t.n);
      if (el) {
        history.replaceState(null, '', loc(t));
        document.querySelectorAll('#text .tdib.sel').forEach(node => node.classList.remove('sel'));
        el.classList.add('sel'); el.scrollIntoView({ block: 'start' }); return;
      }
    }
    go(loc(t));
  }
  async function play(t, jump) {
    if (!key || !t) return;
    if (!bar) createBar();
    release(); silenceOtherPlayer();
    const token = attempt;
    active = t; controller = new AbortController();
    bar.hidden = false; document.body.classList.add('ka-open');
    const link = bar.querySelector('a');
    link.textContent = 'Kiddushin ' + label(t) + ' · Rabbi Kosman';
    link.href = loc(t);
    bar.querySelectorAll('[data-k-step]').forEach(b => { b.disabled = !queue[t.index + Number(b.dataset.kStep)]; });
    status.textContent = 'Loading audio…';
    if (jump) follow(t);
    refresh();
    try {
      const mp3 = await readClip(t, controller.signal);
      if (attempt !== token) return;
      blobUrl = URL.createObjectURL(new Blob([mp3], {type: 'audio/mpeg'}));
      media.onloadedmetadata = () => {
        if (attempt !== token || media.currentSrc !== blobUrl) return;
        const pos = left(t);
        if (pos > 0 && pos < media.duration) { moving = true; media.currentTime = pos; }
        media.playbackRate = Number(speed.value);
        ready = true;
        write('last', t.id);
        if (status.textContent === 'Loading audio…') status.textContent = '';
      };
      media.src = blobUrl;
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
    if ('kPlay' in d) {
      const t = queue[Number(d.kPlay)];
      if (t && t === active && ready && !media.ended) {
        const overview = b.closest('[data-page]');
        if (overview) follow(t);
        if (media.paused) media.play().catch(() => {});
        else if (!overview) media.pause();
      } else play(t, !!b.closest('[data-page]'));
    } else if ('kStep' in d && active) play(queue[active.index + Number(d.kStep)], true);
    else if ('kRetry' in d) play(active, false);
    else if ('kClose' in d || (active && b.matches('.shp-listen,[data-shp="toggle"]'))) close();
    else if ('kReload' in d) refresh();
    else if ('kLock' in d) {
      key = null; message = ''; close();
      try { await saveKey('delete'); } catch { message = 'Clear site data to remove stored access on this device.'; }
      refresh();
    }
  }, true);
})();

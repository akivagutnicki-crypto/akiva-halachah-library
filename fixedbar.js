/* Keeps the bar at the top of the page (its menu, tabs and switch) the same size and in view while the page is
   pinch-zoomed, as in a native reading app: only the page grows; the bar is drawn at the top of what you see,
   at its normal size. Back at normal zoom it returns to its place. <script src="fixedbar.js" data-bar="header"> */
(() => {
  'use strict';
  const V = window.visualViewport, sel = (document.currentScript && document.currentScript.dataset.bar) || 'header';
  if (!V) return;
  const PROPS = ['position', 'left', 'top', 'right', 'width', 'transform', 'transform-origin', 'z-index', 'margin'];
  let bar = null, ph = null, on = false, raf = 0;
  function apply() {
    raf = 0;
    if (!bar || !bar.isConnected) { bar = document.querySelector(sel); if (!bar) return; }
    const k = V.scale;
    if (k > 1.03) {
      if (!on) { ph = ph || document.createElement('div'); ph.className = 'vvbar-ph'; ph.style.height = bar.offsetHeight + 'px'; bar.before(ph); on = true; bar.classList.add('vvbar'); }
      const s = bar.style, set = (p, v) => s.setProperty(p, v, 'important');
      set('position', 'fixed'); set('left', V.offsetLeft + 'px'); set('top', V.offsetTop + 'px'); set('right', 'auto'); set('margin', '0');
      set('width', (V.width * k) + 'px'); set('transform', 'scale(' + (1 / k) + ')'); set('transform-origin', '0 0'); set('z-index', '2999');
    } else if (on) {
      on = false; if (ph) ph.remove(); PROPS.forEach(p => bar.style.removeProperty(p)); bar.classList.remove('vvbar');
    }
  }
  const q = () => { if (!raf) raf = requestAnimationFrame(apply); };
  V.addEventListener('resize', q); V.addEventListener('scroll', q); addEventListener('scroll', q, { passive: true });
  addEventListener('hashchange', q);
})();

/* While the page is pinch-zoomed, the translation pop-up and the source box keep their normal size and stay in view, as the
   bar at the top does (fixedbar.js): only the page grows. Each one keeps the place and size it has at normal zoom, mapped onto
   the part of the page on screen. Used by the Tzuras HaDaf pages. <script src="pinfix.js"> */
(() => {
  'use strict';
  const V = window.visualViewport; if (!V) return;
  const SEL = ['#pop', '#side'];
  let raf = 0; const seen = new WeakSet(); let mo = null, ro = null;
  function apply() {
    raf = 0;
    const k = V.scale, z = k > 1.03;
    if (document.body.classList.contains('vvz') !== z) document.body.classList.toggle('vvz', z);
    for (const s of SEL) {
      const el = document.querySelector(s); if (!el) continue;
      if (!seen.has(el) && mo) { seen.add(el); mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] }); if (ro) ro.observe(el); }   // the source box is made the first time it opens
      const pos = el.hidden ? '' : getComputedStyle(el).position;
      if (!z || pos !== 'fixed') { if (el.dataset.pf) { el.style.removeProperty('transform'); el.style.removeProperty('transform-origin'); el.style.removeProperty('transition'); delete el.dataset.pf; } continue; }
      el.style.setProperty('transition', 'none', 'important'); el.style.setProperty('transform', 'none', 'important');   // no slide-in while zoomed: it would be measured mid-way
      const r = el.getBoundingClientRect();   // where it stands at normal zoom (in the layout viewport)
      el.style.setProperty('transform-origin', (-r.left) + 'px ' + (-r.top) + 'px', 'important');
      el.style.setProperty('transform', 'translate(' + V.offsetLeft + 'px,' + V.offsetTop + 'px) scale(' + (1 / k) + ')', 'important');
      el.dataset.pf = '1';
    }
  }
  const q = () => { if (!raf) raf = requestAnimationFrame(apply); };
  V.addEventListener('resize', q); V.addEventListener('scroll', q); addEventListener('scroll', q, { passive: true }); addEventListener('resize', q);
  const watch = () => {
    mo = new MutationObserver(q); ro = window.ResizeObserver ? new ResizeObserver(q) : null;
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true });
    q();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watch); else watch();
  window.PinFix = { apply: q, zoomed: () => V.scale > 1.03 };
})();

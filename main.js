// Split screen: computer science on the left, trumpet on the right.
// On the landing the seam follows the cursor, so the side you move toward grows; choosing a side opens it and
// folds the other into a strip you can click to switch back.
(function () {
  const stage = document.getElementById('stage');
  const views = { cs: 'cs', research: 'cs', projects: 'cs', music: 'music' };

  function show(view, push) {
    if (!view || !(view in { home: 1, cs: 1, music: 1 })) view = 'home';
    stage.dataset.view = view;
    document.body.dataset.view = view;
    if (view === 'home') { if (typeof rest === 'function' && marks) setSeam(marks.gap); } else document.body.dataset.squeeze = '';
    document.querySelectorAll('.half').forEach(h => {
      const open = h.id === view;
      h.querySelector('.inner').scrollTop = open ? h.querySelector('.inner').scrollTop : 0;
      h.querySelector('.room').inert = !open;
    });
    if (push) history.pushState(null, '', view === 'home' ? location.pathname : '#' + view);
  }

  function fromHash() {
    const id = location.hash.slice(1);
    const view = views[id] || 'home';
    show(view, false);
    const target = id && id !== view ? document.getElementById(id) : null;
    if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 700);
  }

  // Clicking anywhere on a side from the landing opens it.
  document.querySelectorAll('.half').forEach(h => {
    h.addEventListener('click', e => {
      if (stage.dataset.view !== 'home') return;
      if (e.target.closest('a[href^="http"], a[href^="mailto"], a[href$=".pdf"]')) return;
      e.preventDefault();
      show(h.id, true);
    });
  });

  // The seam is tied to the name: at rest it sits in the gap between "Ananth"
  // and "Raman"; moving the cursor to one side carries it out to the name's
  // far edge, so that side's color covers the whole name.
  const nameText = document.querySelector('.name-a .name').firstChild;
  let marks = null;  // { left, gap, right } as percentages of the window width
  function measure() {
    if (innerWidth <= 760) { marks = null; return; }
    const r = document.createRange(), t = nameText.textContent, sp = t.indexOf(' ');
    r.setStart(nameText, 0); r.setEnd(nameText, sp);
    const a = r.getBoundingClientRect();
    r.setStart(nameText, sp + 1); r.setEnd(nameText, t.length);
    const b = r.getBoundingClientRect();
    const pct = v => v / innerWidth * 100;
    marks = { left: pct(a.left) - 1.5, gap: pct((a.right + b.left) / 2), right: pct(b.right) + 1.5 };
    // how wide each side must be to show its description in full
    const need = (sel, side) => { const d = document.querySelector(sel); return pct(d.offsetWidth + 2 * (parseFloat(getComputedStyle(d)[side]) || 0)); };
    marks.csNeed = need('.cs .door', 'left'); marks.musicNeed = need('.music .door', 'right');
  }
  function setSeam(seam) {
    document.body.style.setProperty('--lean', seam.toFixed(2) + '%');
    // A side narrower than its label fades the label out rather than cutting it off.
    document.body.dataset.squeeze = !marks ? '' : seam < marks.csNeed ? 'cs' : seam > 100 - marks.musicNeed ? 'music' : '';
  }
  function rest() { if (marks) setSeam(marks.gap); else { document.body.style.removeProperty('--lean'); document.body.dataset.squeeze = ''; } }

  // Listen on the whole page so the header, which sits above the stage, doesn't reset it.
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || stage.dataset.view !== 'home' || !marks) return;
    const x = e.clientX / innerWidth;  // 0 = left edge, 1 = right edge
    // In the middle third the seam drifts gently (a quarter of its travel), so both
    // descriptions stay in view; past it, it moves faster out to the name's edge.
    const calm = 1 / 6, gentle = 0.25, d = Math.abs(x - 0.5);
    let k;
    if (d <= calm) k = gentle * (d / calm);
    else { const t = Math.min(1, (d - calm) / (0.5 - calm - 0.04)); k = gentle + (1 - gentle) * t * t * (3 - 2 * t); }
    // cursor left -> computer science grows -> seam moves right, to the name's right edge
    const seam = x < 0.5 ? marks.gap + k * (marks.right - marks.gap)
                         : marks.gap - k * (marks.gap - marks.left);
    setSeam(seam);
  });
  // Only return to rest when the cursor leaves the window.
  document.documentElement.addEventListener('mouseleave', () => { if (stage.dataset.view === 'home') rest(); });
  addEventListener('resize', () => { measure(); if (stage.dataset.view === 'home') rest(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { measure(); if (stage.dataset.view === 'home') rest(); });

  document.querySelectorAll('[data-go]').forEach(el => {
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); show(el.dataset.go, true); });
  });

  addEventListener('keydown', e => { if (e.key === 'Escape' && stage.dataset.view !== 'home') show('home', true); });
  addEventListener('popstate', fromHash);
  fromHash();
})();

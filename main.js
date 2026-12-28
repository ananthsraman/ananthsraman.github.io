// Split screen: computer science on the left, trumpet on the right.
// On the landing the seam follows the cursor, so the side you move toward grows; choosing a side opens it and
// folds the other into a strip you can click to switch back.
(function () {
  const stage = document.getElementById('stage');
  const views = { cs: 'cs', research: 'cs', projects: 'cs', music: 'music' };

  function show(view, push, how) {
    document.body.dataset.enter = how || '';
    if (!view || !(view in { home: 1, cs: 1, music: 1 })) view = 'home';
    stage.dataset.view = view;
    document.body.dataset.view = view;
    if (view === 'home') {
      rest();
      // back on the split: the side under the cursor slides over, as if it had just moved there
      if (lastMove) setTimeout(() => document.dispatchEvent(new PointerEvent('pointermove', { clientX: lastMove.clientX, clientY: lastMove.clientY, pointerType: 'mouse' })), 60);
    } else document.body.dataset.squeeze = '';
    // the header's Email link: Juilliard while the trumpet side is open, Columbia otherwise
    document.querySelectorAll('.bar nav a[href^="mailto:"]').forEach(a => {
      a.href = 'mailto:' + (view === 'music' ? 'ananth.raman@juilliard.edu' : 'ar4727@columbia.edu');
    });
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
  let marks = null, zone = 'mid';  // { left, gap, right } as percentages of the window width
  function measure() {
    if (innerWidth <= 760) { marks = null; return; }
    const r = document.createRange(), t = nameText.textContent, sp = t.indexOf(' ');
    r.setStart(nameText, 0); r.setEnd(nameText, sp);
    const a = r.getBoundingClientRect();
    r.setStart(nameText, sp + 1); r.setEnd(nameText, t.length);
    const b = r.getBoundingClientRect();
    const pct = v => v / innerWidth * 100;
    // Toward a side, the seam travels all the way until the other side is just the
    // folded strip, previewing the open view (it used to stop at the name's edges).
    const strip = pct(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edge')) || 64);
    marks = { left: strip, gap: pct((a.right + b.left) / 2), right: 100 - strip };
    // how wide each side must be to show its description in full
    const need = (sel, side) => { const d = document.querySelector(sel); return pct(d.offsetWidth + 2 * (parseFloat(getComputedStyle(d)[side]) || 0)); };
    marks.csNeed = need('.cs .door', 'left'); marks.musicNeed = need('.music .door', 'right');
  }
  function setSeam(seam) {
    document.body.style.setProperty('--lean', seam.toFixed(2) + '%');
    // A side narrower than its label fades the label out rather than cutting it off.
    document.body.dataset.squeeze = !marks ? '' : seam < marks.csNeed ? 'cs' : seam > 100 - marks.musicNeed ? 'music' : '';
  }
  function rest() { zone = 'mid'; document.body.dataset.zone = 'mid';
    if (marks) setSeam(marks.gap); else { document.body.style.removeProperty('--lean'); document.body.dataset.squeeze = ''; } }

  // Listen on the whole page so the header, which sits above the stage, doesn't reset it.
  let lastMove = null;
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') lastMove = e;
    if (e.pointerType !== 'mouse' || stage.dataset.view !== 'home' || !marks) return;
    const x = e.clientX / innerWidth;  // 0 = left edge, 1 = right edge
    // Three zones: the middle third shows both sides; entering the left or right
    // third sends that side all the way across on its own. A small overlap at the
    // boundaries keeps it from flickering when the cursor sits right on one.
    const pad = 0.02;
    if (e.clientY < document.querySelector('.bar-a').offsetHeight) return;  // the header doesn't switch sides
    if (x < 1 / 3 - pad) zone = 'cs';
    else if (x > 2 / 3 + pad) zone = 'music';
    else if (x > 1 / 3 + pad && x < 2 / 3 - pad) zone = 'mid';
    // otherwise the cursor is in a boundary band: keep the current zone
    document.body.dataset.zone = zone;
    const seam = zone === 'cs' ? marks.right : zone === 'music' ? marks.left : marks.gap;
    setSeam(seam);
  });
  // Once a side has slid over, scrolling down opens it, straight into its content.
  // For a moment after, further wheel movement is held so a trackpad flick
  // doesn't carry the content past its top while it slides in.
  let holdUntil = 0;
  addEventListener('wheel', e => {
    if (Date.now() < holdUntil) { e.preventDefault(); return; }
    if (stage.dataset.view !== 'home' || !marks || zone === 'mid' || e.deltaY <= 4) return;
    e.preventDefault();
    holdUntil = Date.now() + 800;
    show(zone, true, 'scroll');
  }, { passive: false });

  // Each side has a slim scroll indicator. On the landing it appears when that side
  // slides over, sized to the side's real content and nudging down as a hint; once
  // the side is open, the same indicator tracks the scroll position.
  function sizeCues() {
    document.querySelectorAll('.half').forEach(h => {
      const inner = h.querySelector('.inner'), room = h.querySelector('.room');
      const ratio = Math.min(1, inner.clientHeight / Math.max(1, room.offsetHeight));
      h.style.setProperty('--cue-size', (ratio * 100).toFixed(2) + '%');
      h.dataset.scrolls = ratio < 0.98 ? 'yes' : 'no';
    });
  }
  document.querySelectorAll('.half').forEach(h => {
    const inner = h.querySelector('.inner');
    inner.addEventListener('scroll', () => {
      const max = inner.scrollHeight - inner.clientHeight;
      h.style.setProperty('--cue-pos', max > 0 ? (inner.scrollTop / max).toFixed(4) : 0);
    }, { passive: true });
  });
  addEventListener('resize', sizeCues);
  addEventListener('load', sizeCues);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(sizeCues);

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

/* a concert moves from Upcoming to Past the day after it happens */
(function () {
  var up = document.getElementById('upcoming'), past = document.getElementById('past');
  if (!up || !past) return;
  var d = new Date();
  var today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  Array.prototype.slice.call(up.children).forEach(function (li) {
    if (li.dataset.date < today) past.insertBefore(li, past.firstChild);
  });
  if (!up.children.length) { up.previousElementSibling.remove(); up.remove(); }
})();

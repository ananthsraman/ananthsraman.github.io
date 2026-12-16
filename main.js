// Split screen: computer science on the left, trumpet on the right.
// Hovering a side leans the seam toward it; choosing a side opens it and
// folds the other into a strip you can click to switch back.
(function () {
  const stage = document.getElementById('stage');
  const views = { cs: 'cs', research: 'cs', projects: 'cs', music: 'music' };

  function show(view, push) {
    if (!view || !(view in { home: 1, cs: 1, music: 1 })) view = 'home';
    stage.dataset.view = view;
    document.body.dataset.view = view;
    delete stage.dataset.lean;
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
    h.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && stage.dataset.view === 'home') stage.dataset.lean = h.id;
    });
  });
  stage.addEventListener('pointerleave', () => delete stage.dataset.lean);

  document.querySelectorAll('[data-go]').forEach(el => {
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); show(el.dataset.go, true); });
  });

  addEventListener('keydown', e => { if (e.key === 'Escape' && stage.dataset.view !== 'home') show('home', true); });
  addEventListener('popstate', fromHash);
  fromHash();
})();

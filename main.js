// House lights: dim the hall, leave the stand light on.
(function () {
  const root = document.documentElement;
  const btn = document.getElementById('lights');
  const label = document.getElementById('lights-label');

  function sync() {
    const down = root.classList.contains('dark');
    btn.setAttribute('aria-pressed', String(down));
    label.textContent = down ? 'Lights up' : 'House lights';
    btn.setAttribute('aria-label', down ? 'Bring the house lights up (light theme)' : 'Dim the house lights (dark theme)');
  }

  btn.addEventListener('click', () => {
    root.classList.toggle('dark');
    try { localStorage.setItem('house', root.classList.contains('dark') ? 'down' : 'up'); } catch (e) {}
    sync();
  });
  sync();
})();

// Tuning A: the oboe gives an A before the concert starts, so here is one.
(function () {
  const btn = document.getElementById('tune');
  let ctx = null, voice = null;

  function stop() {
    if (!voice) return;
    const t = ctx.currentTime;
    voice.gain.gain.cancelScheduledValues(t);
    voice.gain.gain.setValueAtTime(voice.gain.gain.value, t);
    voice.gain.gain.linearRampToValueAtTime(0, t + 0.25);
    voice.oscs.forEach(o => o.stop(t + 0.3));
    voice = null;
    btn.classList.remove('playing');
  }

  function play() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, len = 3.2;

    // A reedy tone: a few harmonics through a gentle filter, with a slow vibrato.
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.12);
    gain.gain.setValueAtTime(0.16, t + len - 0.6);
    gain.gain.linearRampToValueAtTime(0, t + len);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 2600; filter.Q.value = 0.7;
    filter.connect(gain); gain.connect(ctx.destination);

    const vib = ctx.createOscillator(); vib.frequency.value = 5.2;
    const vibAmt = ctx.createGain(); vibAmt.gain.setValueAtTime(0, t); vibAmt.gain.linearRampToValueAtTime(7, t + 0.9);
    vib.connect(vibAmt);

    const partials = [[1, 1], [2, .55], [3, .38], [4, .16], [5, .1]];
    const oscs = partials.map(([n, amp]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 440 * n;
      vibAmt.connect(o.detune);
      const g = ctx.createGain(); g.gain.value = amp / 2.2;
      o.connect(g); g.connect(filter); o.start(t); o.stop(t + len + 0.05);
      return o;
    });
    vib.start(t); vib.stop(t + len + 0.05);
    oscs.push(vib);

    voice = { gain, oscs };
    btn.classList.add('playing');
    oscs[0].onended = () => { if (voice && voice.oscs === oscs) { voice = null; btn.classList.remove('playing'); } };
  }

  btn.addEventListener('click', () => (voice ? stop() : play()));
})();

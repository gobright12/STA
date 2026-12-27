// All voices are synthesized locally. Only a user gesture can start the audio context.
const sound = (() => {
  let context, master, player, mode = 'home';
  let enabled = true, musicEnabled = true;
  try {
    enabled = localStorage.getItem('sta-audio') !== 'off';
    musicEnabled = (localStorage.getItem('sta-music') ?? localStorage.getItem('sta-audio')) !== 'off';
  } catch {}
  const last = {};
  const cues = {
    swing: [190, 50, .11, 'triangle'], shot: [810, 140, .09, 'sine'],
    loot: [790, 1140, .08, 'sine'], hurt: [134, 39, .24, 'sawtooth'],
    dash: [135, 510, .14, 'triangle'], warning: [520, 360, .24, 'triangle'],
    thunder: [128, 31, .43, 'sawtooth'], flame: [310, 65, .32, 'triangle'],
    bell: [660, 657, .75, 'sine'], arrival: [145, 52, 1.15, 'sawtooth'],
    level: [392, 494, 587, 784], evolve: [392, 523, 659, 784, 1047],
    clear: [330, 392, 494, 587, 784, 988], defeat: [294, 247, 196, 147],
    flute: [659, 784, 880, 988], buy: [659, 880], start: [220, 330, 440],
  };
  function tone(from, to, duration, shape, volume, offset = 0) {
    const t = context.currentTime + offset;
    const osc = context.createOscillator(), envelope = context.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    envelope.gain.setValueAtTime(.0001, t);
    envelope.gain.exponentialRampToValueAtTime(volume, t + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(envelope).connect(master);
    osc.start(t);
    osc.stop(t + duration + .01);
  }
  function play(id) {
    if (!context || !enabled || document.hidden) return;
    const t = context.currentTime;
    if (t - last[id] < (id === 'loot' ? .15 : .065)) return;
    last[id] = t;
    const cue = cues[id];
    if (typeof cue[3] === 'string') tone(...cue, cue[3] === 'sawtooth' ? .045 : .095);
    else cue.forEach((note, i) => tone(note, note, .34, 'sine', .12, i * .095));
  }
  function refreshMusic() {
    player?.(musicEnabled && !document.hidden ? mode : '');
  }
  function music(next) {
    if (next === mode) return;
    mode = next;
    refreshMusic();
  }
  function unlock() {
    if ((!enabled && !musicEnabled) || !window.AudioContext) return;
    if (!context) {
      try { context = new AudioContext(); } catch { return; }
      master = context.createGain();
      master.gain.value = enabled ? 1 : 0;
      master.connect(context.destination);
      player = createSequencer(context, context.destination);
      refreshMusic();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function toggle(musicOnly) {
    if (musicOnly) musicEnabled = !musicEnabled;
    else enabled = !enabled;
    try {
      localStorage.setItem('sta-audio', enabled ? 'on' : 'off');
      localStorage.setItem('sta-music', musicEnabled ? 'on' : 'off');
    } catch {}
    unlock();
    if (master) master.gain.value = enabled ? 1 : 0;
    refreshMusic();
    if (!musicOnly) play('buy');
  }
  document.addEventListener('visibilitychange', refreshMusic);
  return { unlock, play, music, toggle, get enabled() { return enabled; }, get musicEnabled() { return musicEnabled; } };
})();

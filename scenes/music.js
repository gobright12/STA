// Four voices on a sixteenth-note grid. Notes use scale degrees, dots are rests.
const chipScores = {
  home: { bpm: 116, root: 60, chords: [0, 4, 5, 3, 0, 2, 3, 4],
    lines: ['135.6.53', '2.57.5.2', '6135.3.1', '4.63.2..', '35.8.765', '3.572.3.', '46.8.654', '2.3.5...'] },
  shelter: { bpm: 86, root: 62, chords: [0, 2, 3, 4, 5, 2, 3, 0],
    lines: ['3.5..3.2', '1..3.5..', '4.6.8.65', '2...5...', '6.3..1.2', '3..5.32.', '4.6.5.2.', '1.......'] },
  manhattan: { bpm: 125, root: 57, minor: true, chords: [0, 5, 2, 6, 0, 3, 5, 4],
    lines: ['1.351.35', '6..5.31.', '3.587.53', '2.72.75.', '8.5.3.21', '4.61.24.', '6.58.65.', '232.5...'] },
  harbor: { bpm: 132, root: 59, minor: true, chords: [0, 3, 6, 2, 5, 3, 0, 4],
    lines: ['5..31.35', '4.6..4.2', '7..52.72', '3.5..8.7', '6.8.6.53', '4..26.42', '1.3.5.83', '2.5.75..'] },
  thames: { bpm: 138, root: 55, minor: true, chords: [0, 4, 5, 3, 0, 6, 3, 4],
    lines: ['8.5.3.51', '7.5.2.57', '6.3.1.36', '4.2.64.2', '135.8.53', '257.9.75', '46.86.42', '5.3.2...'] },
  boss: { bpm: 158, root: 57, minor: true, chords: [0, 0, 5, 6, 0, 3, 5, 4],
    lines: ['1.15.135', '8.78.531', '6.63.618', '7257.52.', '8.85.813', '46.46.84', '6.858.65', '252.575.'] },
};

function createSequencer(ctx, output) {
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .16), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  let seed = 17;
  for (let i = 0; i < samples.length; i++) {
    seed = seed * 16807 % 2147483647;
    samples[i] = seed / 1073741824 - 1;
  }
  const positions = {};
  let current = '', timer, bus, step, nextTime;
  function voice(shape, hz, t, duration, volume) {
    const env = ctx.createGain();
    const node = shape === 'noise' ? ctx.createBufferSource() : ctx.createOscillator();
    if (shape === 'noise') node.buffer = noise;
    else {
      node.type = shape;
      node.frequency.setValueAtTime(hz, t);
      if (shape === 'sine') node.frequency.exponentialRampToValueAtTime(39, t + duration);
    }
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + .004);
    env.gain.exponentialRampToValueAtTime(.0001, t + duration);
    node.connect(env).connect(bus);
    node.start(t);
    node.stop(t + duration);
  }
  function schedule() {
    const score = chipScores[current];
    const length = 15 / score.bpm;
    const scale = score.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const pitch = (degree, octave = 0) => 440 * 2 ** ((score.root - 69 + scale[degree % 7]) / 12 + Math.floor(degree / 7) + octave);
    const intense = current === 'boss';
    const calm = current === 'shelter';
    nextTime = Math.max(nextTime, ctx.currentTime + .005);
    while (nextTime < ctx.currentTime + .12) {
      const t = nextTime;
      const bar = Math.floor(step / 16) % 8;
      const variation = Math.floor(step / 128) % 2;
      const beat = step % 16;
      const root = score.chords[bar];
      const note = Number(score.lines[bar][beat / 2]);
      if (note) {
        const up = variation && (bar === 2 || bar === 6) ? 2 : 0;
        voice('square', pitch(note - 1 + up), t, length * (calm ? 5 : 3.3), .031);
      }
      if (beat % 4 === 0 || (intense && beat % 4 === 3)) {
        voice('triangle', pitch(root + (beat === 8 ? 4 : 0), -2), t, length * 5, .13);
      }
      if ((intense || variation ? beat % 2 : beat % 4) === 1) {
        const degree = root + [0, 2, 4, 7, 4, 2, 7, 4][Math.floor(beat / 2)];
        voice('square', pitch(degree, -1), t, length * 1.8, .014);
      }
      if (beat === 0 || beat === 8 || (!calm && beat === 10) || (intense && beat === 3)) {
        voice('sine', 146, t, .17, .095);
      }
      if (beat % 8 === 4) voice('noise', 0, t, .14, calm ? .015 : .051);
      else if (!calm && beat % 4 === 2) voice('noise', 0, t, .052, .024);
      if (bar === 7 && beat > 12 && !calm) voice('triangle', pitch(16 - beat), t, length, .05);
      step = (step + 1) % 256;
      nextTime += length;
    }
  }
  return function switchTrack(name) {
    if (name === current) return;
    clearInterval(timer);
    if (bus) {
      positions[current] = step;
      const old = bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, .012);
      setTimeout(() => old.disconnect(), 110);
      bus = null;
    }
    current = name;
    if (!current) return;
    bus = ctx.createGain();
    bus.connect(output);
    step = positions[name] ?? 0;
    nextTime = ctx.currentTime + .02;
    schedule();
    timer = setInterval(schedule, 40);
  };
}

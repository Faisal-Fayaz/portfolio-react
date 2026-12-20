// A small, original four-chord loop, started only by a visitor's click.
let player: AudioContext | undefined;
let timer: number | undefined;

const chords = [
  [50, 57, 61, 64, 69],
  [45, 52, 59, 61, 64],
  [47, 54, 57, 62, 66],
  [43, 50, 57, 59, 66],
];

export function stopMusic() {
  window.clearInterval(timer);
  void player?.close();
  player = undefined;
}

export async function startMusic() {
  const ctx = new AudioContext();
  player = ctx;
  await ctx.resume();
  if (ctx !== player) return;
  const master = ctx.createGain();
  master.gain.value = 0.17;
  master.connect(ctx.destination);
  function tone(note: number, at: number, duration: number, loudness: number) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = note > 60 ? 'triangle' : 'sine';
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(loudness, at + 0.055);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env).connect(master);
    osc.start(at);
    osc.stop(at + duration);
  }

  let beat = 0;
  let nextBeat = ctx.currentTime;
  function schedule() {
    nextBeat = Math.max(ctx.currentTime, nextBeat);
    while (nextBeat < ctx.currentTime + 0.3) {
      const chord = chords[Math.floor(beat / 8) % chords.length];
      if (beat % 8 === 0) tone(chord[0], nextBeat, 5, 0.54);
      const voice = [1, 2, 3, 4, 2, 3, 1, -1][beat % 8];
      if (voice > 0) tone(chord[voice], nextBeat, 2.7, 0.24);
      if (beat % 16 === 6) tone(chord[2] + 12, nextBeat, 2, 0.13);
      nextBeat += 0.44;
      beat++;
    }
  }
  schedule();
  timer = window.setInterval(schedule, 150);
}

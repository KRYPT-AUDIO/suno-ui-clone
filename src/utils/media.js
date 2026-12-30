// The original sample artwork and audio links are dead, so both are generated
// locally from a song's id.
export const seedFrom = (text) =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const durationFor = (id) => 24 + (seedFrom(id) % 21);

export const formatTime = (seconds) => {
  const s = Math.floor(seconds || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const artFor = (id) => {
  // Kept within the brand's violet and cyan.
  const h = 245 + (seedFrom(id) % 30);
  const h2 = 186 + ((seedFrom(id) >>> 5) % 20);
  return {
    backgroundImage: [
      `radial-gradient(circle at 25% 20%, hsl(${h} 85% 68%), transparent 55%)`,
      `radial-gradient(circle at 80% 75%, hsl(${h2} 80% 55%), transparent 60%)`,
      `linear-gradient(135deg, hsl(${h} 45% 28%), hsl(${h2} 50% 18%))`,
    ].join(','),
  };
};

export const makeWav = (id) => {
  const rate = 22050;
  const length = durationFor(id) * rate;
  const view = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at, s) =>
    [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, length * 2, true);

  const seed = seedFrom(id);
  const beat = 60 / (90 + (seed % 60));
  const root = 110 * 2 ** ((seed % 8) / 12);
  const steps = [0, 3, 7, 10, 12, 10, 7, 3];
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    const inBeat = t % beat;
    const step = steps[(Math.floor(t / (beat / 2)) + seed) % steps.length];
    const kick =
      Math.sin(2 * Math.PI * (50 * inBeat - 3 * Math.exp(-inBeat * 30))) *
      Math.exp(-inBeat * 12);
    const note =
      Math.sin(2 * Math.PI * root * 2 ** (step / 12) * t) *
      Math.exp(-(t % (beat / 2)) * 6);
    view.setInt16(44 + i * 2, (kick * 0.5 + note * 0.22) * 32767, true);
  }
  return new Blob([view], { type: 'audio/wav' });
};

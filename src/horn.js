// Two vibrating reeds, with a slight pitch rise and mains-frequency flutter.
export function gymHorn(rate = 44100) {
  const data = new Float32Array(Math.round(rate * 1.6));
  const tau = 2 * Math.PI;
  function reed(p) {
    return (
      Math.sin(p) +
      0.68 * Math.sin(2 * p + 0.4) +
      0.46 * Math.sin(3 * p) +
      0.35 * Math.sin(5 * p) +
      0.24 * Math.sin(7 * p) +
      0.13 * Math.sin(9 * p)
    );
  }
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const phase = t - 0.0018 * (1 - Math.exp(-t / 0.025));
    const raw = reed(tau * 405 * phase) + 0.86 * reed(tau * 483 * phase);
    const env = Math.min(1, t / 0.009, (1.6 - t) / 0.075);
    data[i] =
      0.89 *
      env *
      Math.tanh(1.35 * raw) *
      (0.94 + 0.06 * Math.sin(tau * 120 * t));
  }
  return data;
}
export function prepareHorn(ctx) {
  const samples = gymHorn(ctx.sampleRate);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

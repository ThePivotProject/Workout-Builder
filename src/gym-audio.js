import { prepareHorn } from "./horn";
export function gymAudio() {
  let ctx, horn;
  return {
    async enable() {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      horn ??= prepareHorn(ctx);
    },
    play(honk = false) {
      if (ctx?.state !== "running") return;
      if (honk) {
        const source = ctx.createBufferSource();
        source.buffer = horn;
        source.connect(ctx.destination);
        source.start();
        return;
      }
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = 880;
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      tone.connect(gain);
      gain.connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.24);
    },
    close() {
      ctx?.close();
    },
  };
}

// Listening. The microphone stays on this device: the sound goes to a small speech model
// (Shruti, 53 MB per language) that runs here, in a worker, and nothing is uploaded.
const TAP = `class T extends AudioWorkletProcessor{process(i){const c=i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('tap',T)`;

export class Mic {
  constructor() { this.state = 'off'; this.jobs = new Map(); this.id = 0; }

  /** Load the listener for a language. onProgress gets 0..1. */
  load(lang, onProgress = () => {}) {
    if (this.lang === lang && this.loading) return this.loading;
    this.worker?.terminate(); this.lang = lang; this.jobs.clear();
    this.worker = new Worker(new URL('./ear-worker.js', import.meta.url), { type: 'module' });
    this.loading = new Promise((ok, no) => {
      this.worker.onmessage = ({ data: m }) => {
        if (m.type === 'progress') onProgress(m.p);
        else if (m.type === 'ready') ok();
        else if (m.type === 'text') { this.jobs.get(m.id)?.(m); this.jobs.delete(m.id); }
        else if (m.type === 'error') { if (m.id) { this.jobs.get(m.id)?.({ text: '', error: m.error }); this.jobs.delete(m.id); } else no(new Error(m.error)); }
      };
      this.worker.onerror = (e) => no(new Error(e.message || 'the listener could not start'));
      this.worker.postMessage({ type: 'load', lang });
    });
    this.loading.catch(() => { this.loading = null; });
    return this.loading;
  }

  /** Call off a download that is under way. */
  abort() { this.worker?.terminate(); this.loading = this.lang = null; }

  async open(ctx) {
    if (this.node) return;
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    this.rate = ctx.sampleRate; this.src = ctx.createMediaStreamSource(this.stream); this.node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1 });
    this.src.connect(this.node); const mute = ctx.createGain(); mute.gain.value = 0; this.node.connect(mute); mute.connect(ctx.destination);
    this.node.port.onmessage = (e) => this.onChunk?.(e.data);
  }
  close() { this.cancel?.(); this.stream?.getTracks().forEach((t) => t.stop()); this.src?.disconnect(); this.node?.disconnect(); this.node = this.stream = null; }

  /**
   * Record one answer: starts when someone speaks, ends after a pause.
   * Resolves with 16 kHz samples, or null if nobody spoke or it was cancelled.
   */
  record({ onLevel = () => {}, patience = 12, pause = 1.0, longest = 14 } = {}) {
    return new Promise((ok) => {
      const pre = [], keep = []; let floor = 0.004, loud = 0, quiet = 0, talking = false, t = 0, spoken = 0;
      const finish = (yes) => { this.onChunk = null; this.cancel = null; onLevel(0); if (!yes || spoken < 0.18) return ok(null); const n = keep.reduce((s, c) => s + c.length, 0), x = new Float32Array(n); let o = 0; for (const c of keep) { x.set(c, o); o += c.length; } ok(this.#to16k(x)); };
      this.cancel = () => finish(false); this.finish = () => finish(true);
      this.onChunk = (c) => {
        const dt = c.length / this.rate; t += dt; let e = 0; for (const v of c) e += v * v; e = Math.sqrt(e / c.length); onLevel(Math.min(1, e * 9));
        const on = e > Math.max(0.0085, floor * 3.2);
        if (!talking) { floor = Math.min(floor * 1.002 + 1e-6, floor * 0.97 + e * 0.03 + 1e-6); pre.push(c); while (pre.length * dt > 0.35) pre.shift(); loud = on ? loud + dt : Math.max(0, loud - dt); if (loud > 0.07) { talking = true; keep.push(...pre); spoken = loud; } else if (t > patience) finish(false); return; }
        keep.push(c); if (on) { quiet = 0; spoken += dt; } else quiet += dt;
        if (quiet > pause || t > longest + patience || keep.length * dt > longest) finish(true);
      };
    });
  }

  async #to16k(x) {
    if (this.rate === 16000) return x;
    const n = Math.ceil(x.length * 16000 / this.rate), O = new OfflineAudioContext(1, n, 16000), b = O.createBuffer(1, x.length, this.rate); b.copyToChannel(x, 0);
    const s = O.createBufferSource(); s.buffer = b; s.connect(O.destination); s.start(); return (await O.startRendering()).getChannelData(0).slice();
  }

  async read(samples) { await this.loading; const id = ++this.id; return new Promise((ok) => { this.jobs.set(id, ok); this.worker.postMessage({ type: 'hear', id, samples }, [samples.buffer]); }); }
}

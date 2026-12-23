// Everything you hear. Speech is played from pre-made clips; wood, cord, beads and the
// sitar string are made on the spot.
export class Voice {
  constructor(base = 'voice/') { this.base = base; this.packs = new Map(); this.index = new Map(); this.level = 0; this.who = null; this.muted = true; this.turn = 0; }

  /** Must be called from a tap or a key press at least once. */
  wake(anyway = false) {
    if (this.muted && !anyway && !this.ctx) return;       // sound is off until someone asks for it
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      this.ctx = new A();
      this.out = this.ctx.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.connect(this.ctx.destination);
      this.say = this.ctx.createGain(); this.say.gain.value = 1.5; this.an = this.ctx.createAnalyser(); this.an.fftSize = 512; this.say.connect(this.an); this.an.connect(this.out); this.buf = new Uint8Array(512);
      this.fx = this.ctx.createGain(); this.fx.gain.value = 0.5; this.fx.connect(this.out);
      const n = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  async #pack(lang, machine) {
    const key = `${lang}/${machine}`;
    if (!this.packs.has(key)) this.packs.set(key, (async () => {
      if (!this.index.has(lang)) this.index.set(lang, fetch(`${this.base}${lang}/index.json`).then((r) => { if (!r.ok) throw new Error('no voice'); return r.json(); }));
      const [ix, data] = await Promise.all([this.index.get(lang), fetch(`${this.base}${key}.mp3`).then((r) => { if (!r.ok) throw new Error('no voice'); return r.arrayBuffer(); })]);
      return { clips: ix[machine], sound: await this.ctx.decodeAudioData(data) };
    })().catch((e) => { this.packs.delete(key); this.index.delete(lang); throw e; }));
    return this.packs.get(key);
  }
  /** Fetch ahead of time so the first question starts at once. */
  ready(lang, machine) { if (this.ctx) return Promise.allSettled([this.#pack(lang, machine), this.#pack(lang, 'common')]); }

  stop() { this.turn++; try { this.src?.stop(); } catch { /* already over */ } this.src = null; this.who = null; this.level = 0; this.done?.(); this.done = null; }

  /**
   * Say clips one after another. Each is a name in the machine's file, or 'common:why'.
   * Resolves true when all is said, false if interrupted or if there is no sound.
   */
  async speak(lang, machine, names, { who = 'doll', gap = 0.09 } = {}) {
    this.stop(); const turn = this.turn;
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return false;
    try {
      for (const name of names) {
        const common = name.startsWith('common:'), key = common ? name.slice(7) : name;
        const p = await this.#pack(lang, common ? 'common' : machine);
        if (turn !== this.turn) return false;
        const at = p.clips[key]; if (!at) continue;
        const s = this.ctx.createBufferSource(); s.buffer = p.sound; s.connect(this.say); this.src = s; this.who = who;
        s.start(this.ctx.currentTime + 0.01, Math.max(0, at[0] - 0.02), at[1] + 0.09);
        await new Promise((ok) => { this.done = ok; s.onended = ok; });
        if (turn !== this.turn) return false;
        await new Promise((ok) => setTimeout(ok, gap * 1000));
        if (turn !== this.turn) return false;
      }
    } catch { if (turn === this.turn) this.who = null; return false; }
    this.who = null; this.level = 0; return true;
  }

  tick() {
    if (!this.an || !this.who) { this.level *= 0.7; return; }
    this.an.getByteTimeDomainData(this.buf); let s = 0; for (const v of this.buf) s += (v - 128) ** 2;
    this.level = Math.min(1, Math.sqrt(s / this.buf.length) / 26);
  }

  #hit(f, q, len, gain, when = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(b); b.connect(g); g.connect(this.fx); s.start(t, Math.random() * 0.3, len + 0.02);
  }
  #tone(f0, f1, len, gain, type = 'sine', when = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + len + 0.03);
  }
  click(R, v) { const now = performance.now(); if (now - (this.lc ?? 0) < 28) return; this.lc = now; this.#hit(1500 - R * 8, 9, 0.05, Math.min(0.9, 0.18 + v / 900)); }
  cord() { this.#hit(700, 2, 0.16, 0.4); this.#tone(150, 96, 0.3, 0.55, 'triangle', 0.34); this.#hit(420, 6, 0.1, 1, 0.36); }
  snap() { this.#hit(2600, 3, 0.05, 0.9); this.#tone(320, 70, 0.4, 0.3, 'triangle'); }
  beads(n) { const k = Math.min(34, 3 + n / 12); for (let i = 0; i < k; i++) this.#hit(2600 + Math.random() * 3200, 16, 0.05, 0.35, 0.12 + Math.random() * 0.85); }
  thud() { this.#tone(120, 60, 0.22, 0.8, 'sine'); this.#hit(500, 4, 0.06, 0.6); }
  bell() { [1245, 2496, 3738].forEach((f, i) => this.#tone(f, f * 0.999, 1.1 - i * 0.3, 0.2 / (i + 1))); }
  glad() { [523, 659, 784, 1047].forEach((f, i) => this.#tone(f, f * 0.998, 0.7, 0.16, 'triangle', i * 0.09)); }

  /** A plucked string (Karplus-Strong), bright and buzzing like a sitar's. */
  pluck(freq, loud) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const c = this.ctx, r = c.sampleRate, n = Math.round(r * 2.2), b = c.createBuffer(1, n, r), d = b.getChannelData(0), N = r / freq, L = Math.floor(N), z = new Float32Array(L + 1);
    for (let i = 0; i < L; i++) z[i] = (Math.random() * 2 - 1) * (i < L * 0.18 ? 1 : 0.45);
    let p = 0, prev = 0; const fr = N - L;
    for (let i = 0; i < n; i++) { const a = z[p], q = z[(p + 1) % L], x = a * (1 - fr * 0.5) + q * fr * 0.5, y = (x * 0.52 + prev * 0.48) * 0.9975; prev = x; d[i] = Math.tanh((a + 0.25 * Math.max(0, a - 0.15)) * 1.6) * 0.6; z[p] = y; p = (p + 1) % L; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(loud, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 2.1); s.connect(g); g.connect(this.fx); s.start();
  }
}

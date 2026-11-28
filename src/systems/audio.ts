import { load, save } from './storage';

/** Efectos de sonido sintetizados con Web Audio (sin archivos). */
class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = load().muted;

  /** iOS solo deja sonar audio después de un toque: llamar en el primer gesto. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // buffer silencioso: truco clásico para desbloquear en iOS
      const src = this.ctx.createBufferSource();
      src.buffer = this.ctx.createBuffer(1, 1, 22050);
      src.connect(this.ctx.destination);
      src.start(0);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  suspend() {
    this.ctx?.suspend().catch(() => {});
  }

  resume() {
    if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    save({ muted: this.muted });
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, to?: number, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.2, freq = 1200, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  jump() {
    this.tone(380, 0.16, 'square', 0.12, 720);
  }
  doubleJump() {
    this.tone(520, 0.12, 'square', 0.11, 980);
    this.tone(780, 0.14, 'sine', 0.12, 1400, 0.06);
  }
  slide() {
    this.noise(0.25, 0.18, 900);
  }
  land() {
    this.noise(0.06, 0.12, 300);
  }
  bone() {
    this.tone(1180, 0.07, 'square', 0.08);
    this.tone(1580, 0.1, 'square', 0.08, undefined, 0.05);
  }
  coin() {
    this.tone(988, 0.08, 'square', 0.09);
    this.tone(1319, 0.22, 'square', 0.09, undefined, 0.07);
    this.tone(2637, 0.18, 'sine', 0.05, undefined, 0.07);
  }
  bounce() {
    this.tone(220, 0.25, 'sine', 0.3, 880);
  }
  hit() {
    this.noise(0.2, 0.3, 500);
    this.tone(300, 0.35, 'sawtooth', 0.15, 80);
  }
  fall() {
    this.tone(700, 0.6, 'triangle', 0.2, 120);
  }
  rescue() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.18, undefined, i * 0.08));
  }
  bark() {
    this.tone(620, 0.07, 'sawtooth', 0.12, 380);
    this.tone(560, 0.08, 'sawtooth', 0.12, 330, 0.12);
  }
  magnet() {
    this.tone(300, 0.4, 'sine', 0.18, 900);
  }
  honk() {
    this.tone(340, 0.14, 'sawtooth', 0.12, 300);
    this.tone(340, 0.18, 'sawtooth', 0.12, 280, 0.17);
  }
  gameOver() {
    [523, 440, 349, 262].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, undefined, i * 0.14));
  }
  record() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.2, 'square', 0.1, undefined, i * 0.09));
  }
  click() {
    this.tone(880, 0.05, 'square', 0.08);
  }
}

export const sfx = new Sfx();

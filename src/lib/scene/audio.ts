/**
 * Every sound is synthesised with the Web Audio API, so the game ships with
 * no audio files and nothing that can 404.
 */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);
      const length = Math.floor(this.ctx.sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      this.noise = buffer;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.32, this.ctx.currentTime, 0.02);
    }
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    gain: number,
    when = 0,
    slideTo?: number,
  ): void {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private hiss(duration: number, gain: number, frequency: number, q = 1, when = 0): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const t0 = this.ctx.currentTime + when;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, t0);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(env).connect(this.master);
    source.start(t0);
    source.stop(t0 + duration + 0.01);
  }

  shoot(): void {
    if (!this.ctx) return;
    this.hiss(0.09, 0.7, 1900, 0.8);
    this.tone(120 + Math.random() * 20, 0.12, "sine", 0.5, 0, 60);
    this.tone(420, 0.04, "square", 0.08, 0, 180);
  }

  tin(): void {
    this.tone(1860, 0.18, "triangle", 0.28);
    this.tone(2940, 0.12, "sine", 0.18, 0.005);
    this.tone(4520, 0.09, "sine", 0.1, 0.01);
    this.hiss(0.08, 0.25, 4200, 3);
  }

  chime(): void {
    this.tone(987, 0.35, "sine", 0.24);
    this.tone(1480, 0.4, "sine", 0.16, 0.03);
    this.tone(1975, 0.3, "sine", 0.1, 0.06);
  }

  thunk(): void {
    this.tone(220, 0.16, "triangle", 0.32, 0, 120);
    this.hiss(0.12, 0.3, 700, 1.5);
  }

  blocked(): void {
    this.tone(2400, 0.16, "square", 0.09);
    this.tone(300, 0.22, "sawtooth", 0.16, 0, 160);
    this.hiss(0.14, 0.25, 2600, 2);
  }

  award(): void {
    const notes = [880, 1108, 1318, 1760];
    notes.forEach((note, i) => this.tone(note, 0.5, "sine", 0.18, i * 0.06));
    this.hiss(0.5, 0.18, 6800, 0.7, 0.02);
  }

  fever(): void {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((note, i) => this.tone(note, 0.55, "triangle", 0.16, i * 0.055));
  }

  wave(): void {
    [523, 659, 784, 1046].forEach((note, i) => this.tone(note, 0.4, "triangle", 0.15, i * 0.08));
  }

  over(): void {
    [440, 392, 330, 262].forEach((note, i) => this.tone(note, 0.6, "triangle", 0.16, i * 0.12));
    this.tone(110, 0.9, "sine", 0.2, 0.1, 70);
  }

  ui(): void {
    this.tone(760, 0.05, "sine", 0.12);
    this.tone(1140, 0.05, "sine", 0.07, 0.03);
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
      this.noise = null;
    }
  }
}

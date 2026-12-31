/** เสียงสังเคราะห์ด้วย Web Audio ไม่ต้องมีไฟล์เสียง */
export class Audio {
  muted = false;
  private ctx: AudioContext | null = null;
  private live = new Set<AudioScheduledSourceNode>();

  constructor(private quietFireworks: boolean) {}

  /** ต้องเรียกจากการแตะครั้งแรก เบราว์เซอร์ล็อกไว้ */
  unlock() {
    // บางเบราว์เซอร์ไม่มี Web Audio หรือใช้ชื่อเก่า ต้องเล่นเกมต่อได้แม้ไม่มีเสียง
    const Context = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    this.ctx ??= new Context();
    void this.ctx.resume();
  }

  stop() {
    this.live.forEach((node) => node.stop());
    this.live.clear();
  }

  private play(node: AudioScheduledSourceNode, out: AudioNode, at: number, length: number, volume: number) {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    const start = ctx.currentTime + at;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    out.connect(gain).connect(ctx.destination);
    node.start(start);
    node.stop(start + length);
    this.live.add(node);
    node.onended = () => this.live.delete(node);
  }

  private tone(freq: number, length: number, volume = 0.12, at = 0, type: OscillatorType = 'sine', to = freq) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + at);
    osc.frequency.exponentialRampToValueAtTime(to, this.ctx.currentTime + at + length);
    this.play(osc, osc, at, length, volume);
  }

  private noise(length: number, cutoff: number, volume: number, at = 0) {
    if (!this.ctx || this.muted) return;
    const buffer = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * length), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    source.connect(filter);
    this.play(source, filter, at, length, volume);
  }

  tear() { this.noise(0.35, 5000, 0.25); }
  key() { this.tone(1400 + Math.random() * 500, 0.03, 0.03, 0, 'square'); }
  hiss() { this.noise(0.6, 1800, 0.1); }
  tick() { this.tone(900, 0.02, 0.02); }
  ching(step: number) { this.tone(1200 + step * 140, 0.4, 0.1, 0, 'triangle'); }
  dodge() { this.tone(500, 0.18, 0.1, 0, 'sine', 1600); }
  melody(notes: number) {
    for (let i = 0; i < notes; i++) this.tone([523, 659, 784, 1047][i % 4]!, 0.35, 0.14, i * 0.13, 'triangle');
  }
  drum() { this.tone(140, 0.25, 0.3, 0, 'sine', 50); }
  clack() { for (let i = 0; i < 6; i++) this.tone(700 + (i % 2) * 250, 0.05, 0.08, i * 0.12, 'triangle'); }
  chime() { this.melody(3); }

  /* เสียงพลุ: หวีด ตูมทุ้ม ซู่ (ของพ่อแม่ลดครึ่ง) */
  private get loudness() { return this.quietFireworks ? 0.5 : 1; }
  whistle() { this.tone(600, 0.5, 0.05 * this.loudness, 0, 'sine', 1700); }
  boom() {
    this.tone(70, 0.7, 0.3 * this.loudness);
    this.noise(0.6, 900, 0.22 * this.loudness);
  }
  fizz() { this.noise(0.6, 4200, 0.08 * this.loudness); }
}

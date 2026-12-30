import { SONGS, activeLayers, chordAt, degreeToMidi, midiToHz, nextGrid, parseLead, rewardDegrees, tapDegree, type SongDef, type SongId } from './song';

/**
 * 音はすべて Web Audio で合成する（音源ファイルなし）。
 * iOS Safari は最初のユーザー操作の中で AudioContext を resume しないと鳴らないので、unlock() をタップの中で呼ぶ。
 */

/** 読み上げの声の大きさ（chibi-tts はほぼめいっぱいの音で出てくるのでしぼる） */
const VOICE_GAIN = 0.55;
/** 先まわりして予約する長さ（秒） */
const LOOKAHEAD = 0.16;

type Timbre = 'pluck' | 'bell' | 'marimba' | 'bass' | 'pad' | 'lead' | 'toy';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bgm!: GainNode;
  private sfx!: GainNode;
  private voice!: GainNode;
  private noise!: AudioBuffer;
  private bgmVol = 0.6;
  private sfxVol = 0.8;
  private ducked = false;

  private songId: SongId | null = null;
  private song: SongDef | null = null;
  private lead: (number | null)[] = [];
  private songOut: GainNode | null = null;
  private timer = 0;
  private start = 0;
  private step = 0;
  private stepDur = 0.13;
  private energy = 0;
  private taps = 0;

  /** AudioContext がない・止まっているときも演出が進むよう、端末の時計で代わりをする */
  now(): number {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  }

  get playing() {
    return this.songId;
  }

  get level() {
    return this.energy;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx({ latencyHint: 'interactive' });
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      // 音がたくさん重なっても割れないようにする
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      this.master.connect(limiter).connect(ctx.destination);
      this.bgm = ctx.createGain();
      this.sfx = ctx.createGain();
      this.voice = ctx.createGain();
      this.voice.gain.value = VOICE_GAIN;
      for (const g of [this.bgm, this.sfx, this.voice]) g.connect(this.master);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) void ctx.suspend();
        else this.wake();
      });
      // 電話・Siri・アラームのあとは、visibilitychange なしで止まったままになることがある。つぎにさわったときに起こす
      for (const ev of ['pointerdown', 'touchend']) window.addEventListener(ev, () => this.wake(), true);
      // 端末の時計で始めた曲は AudioContext の時計で始めなおす
      if (this.songId) {
        const id = this.songId;
        this.songId = null;
        this.playSong(id, this.energy);
      }
    }
    this.wake();
  }

  private wake() {
    if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => undefined);
  }

  /** 音を出せるか。止まっている間に予約すると、もどったときに全部いっぺんに鳴ってしまう */
  private get live() {
    return this.ctx?.state === 'running';
  }

  setVolumes(bgm: number, sfx: number) {
    this.bgmVol = bgm;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // 人の耳に合わせて二乗カーブ
    this.bgm.gain.setTargetAtTime(this.bgmVol ** 2 * (this.ducked ? 0.35 : 1), t, this.ducked ? 0.04 : 0.25);
    this.sfx.gain.setTargetAtTime(this.sfxVol ** 2, t, 0.02);
  }

  voiceOut(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.voice };
  }

  /** 読み上げの間 BGM をしぼる */
  duck(on: boolean) {
    if (this.ducked === on) return;
    this.ducked = on;
    this.applyVolumes();
  }

  // ---- 曲 ----

  playSong(id: SongId, energy = 0) {
    this.energy = energy;
    if (this.songId === id) return;
    this.stopSong();
    this.songId = id;
    this.song = SONGS[id];
    this.lead = parseLead(this.song.lead);
    this.stepDur = 60 / this.song.bpm / 4;
    this.start = this.now() + 0.08;
    this.step = 0;
    this.taps = 0;
    if (this.ctx) {
      this.songOut = this.ctx.createGain();
      this.songOut.connect(this.bgm);
    }
    this.timer = window.setInterval(() => this.pump(), 30);
    this.pump();
  }

  stopSong() {
    window.clearInterval(this.timer);
    if (this.ctx && this.songOut) {
      const out = this.songOut;
      out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      window.setTimeout(() => out.disconnect(), 900);
    }
    this.songOut = null;
    this.songId = null;
    this.song = null;
  }

  /** 楽器の層の数を決める（増えるときは、つぎの拍から鳴りはじめる） */
  setEnergy(n: number) {
    this.energy = n;
  }

  private pump() {
    const { ctx, song, songOut } = this;
    if (!song) return;
    const now = this.now();
    // 画面が止まっていたときは、たまった分をまとめて鳴らさず今の位置まで進める
    if (this.start + this.step * this.stepDur < now - 0.2) this.step = Math.ceil((now - this.start) / this.stepDur);
    while (this.start + this.step * this.stepDur < now + LOOKAHEAD) {
      if (ctx && songOut) this.playStep(song, this.step, songOut);
      this.step++;
    }
  }

  private playStep(song: SongDef, abs: number, out: AudioNode) {
    const s = abs % 16;
    const bar = Math.floor(abs / 16) % 4;
    const d = this.stepDur;
    const t = this.start + abs * d + (s % 2 ? song.swing * d : 0);
    const on = activeLayers(this.energy);
    const chord = song.chords[bar]!;
    const hz = (deg: number, oct = 0) => midiToHz(degreeToMidi(song.root + oct * 12, deg));

    if (on.has('beat')) {
      if (song.kick.includes(s)) this.kick(t, 0.5, out);
      if (s === 4 || s === 12) this.wood(t, 0.16, out);
    }
    if (on.has('bass')) for (const [at, deg] of song.bass) if (at === s) this.note('bass', hz(chord + deg, -2), t, d * 2.6, 0.34, out);
    if (on.has('hat') && s % 2 === 0) this.hat(t, s % 4 === 2 ? 0.2 : 0.1, out);
    if (on.has('chord') && (s === 4 || s === 10)) for (const deg of [0, 2, 4]) this.note('pad', hz(chord + deg, 0), t, d * 3.4, 0.13, out);
    if (on.has('clap') && (s === 4 || s === 12)) this.clap(t, 0.26, out);
    if (on.has('arp')) this.note('marimba', hz(chord + [0, 2, 4, 7][s % 4]!, 1), t, d * 1.5, 0.13, out);
    if (s % 2 === 0) {
      const deg = this.lead[bar * 8 + s / 2];
      // メロディの層がまだないうちは、ホームの曲だけ小さく鳴らす
      if (deg != null) {
        if (on.has('lead')) this.note('lead', hz(deg, 1), t, d * 2.8, 0.3, out);
        else if (this.songId === 'home') this.note('bell', hz(deg, 1), t, d * 3, 0.16, out);
      }
    }
  }

  // ---- 拍に合わせる ----

  /** つぎのマス目の時刻（grid: 1 = 16 分、2 = 8 分、4 = 拍、16 = 小節） */
  gridTime(grid: number): number {
    const now = this.now() + 0.01;
    return this.song ? nextGrid(now, this.start, this.stepDur, grid) : now;
  }

  get step16() {
    return this.stepDur;
  }

  /** 音の時刻に合わせて絵を動かす。返り値は取り消し */
  at(time: number, fn: () => void): () => void {
    const latency = this.ctx ? this.ctx.outputLatency || this.ctx.baseLatency || 0 : 0;
    const id = window.setTimeout(fn, Math.max(0, (time - this.now() + Math.min(0.2, latency)) * 1000));
    return () => window.clearTimeout(id);
  }

  /** 拍の頭で 1、つぎの拍までに 0 へもどる値（絵を曲に合わせてはずませる） */
  pulse(): number {
    if (!this.song) return 0;
    const beat = (this.now() - this.start) / (this.stepDur * 4);
    if (beat < 0) return 0;
    return (1 - (beat % 1)) ** 2.5;
  }

  /** 曲がはじまってからの拍の数（小数） */
  beats(): number {
    return this.song ? Math.max(0, (this.now() - this.start) / (this.stepDur * 4)) : 0;
  }

  private hzNow(degree: number, oct = 1): number {
    const song = this.song ?? SONGS.home;
    return midiToHz(degreeToMidi(song.root + oct * 12, degree));
  }

  private chordNow(time = this.now()): number {
    return this.song ? chordAt(this.song, time, this.start, this.stepDur) : 0;
  }

  // ---- 効果音（どれも今の曲の調・和音に合う音で鳴る） ----

  /** さわった瞬間の音。おくらせず、すぐ鳴らす */
  tap() {
    if (!this.ctx || !this.live) return;
    this.note('pluck', this.hzNow(tapDegree(this.taps++, this.chordNow())), this.ctx.currentTime, 0.28, 0.32, this.sfx);
  }

  /** ドレミの n 番め（かぞえる・なぞる・ならべるときに、数や位置を音の高さで伝える） */
  scale(n: number, timbre: Timbre = 'marimba', time = this.now(), gain = 0.34) {
    if (!this.ctx || !this.live) return;
    this.note(timbre, this.hzNow(n), time, 0.42, gain, this.sfx);
  }

  /** せいかいの 1 打（i 番め）。太鼓＋和音の音がいっしょに鳴る */
  rewardHit(time: number, i: number, hits: number) {
    if (!this.ctx || !this.live) return;
    const deg = rewardDegrees(this.chordNow(time), hits)[i]!;
    const last = i === hits - 1;
    this.note('bell', this.hzNow(deg, 1), time, last ? 0.9 : 0.4, 0.34, this.sfx);
    this.note('toy', this.hzNow(deg, 0), time, 0.22, 0.16, this.sfx);
    this.kick(time, 0.5, this.sfx);
    if (i % 2 || last) this.clap(time, 0.26, this.sfx);
    if (last) {
      for (const d of [0, 2, 4]) this.note('bell', this.hzNow(this.chordNow(time) + d, 1), time, 1, 0.13, this.sfx);
      this.cymbal(time, 0.12);
    }
  }

  /** ちがったとき。こわくない「ぽよん」 */
  miss() {
    if (!this.ctx || !this.live) return;
    const t = this.ctx.currentTime;
    const f = this.hzNow(this.chordNow(), 0);
    this.sweep(f, f * 0.72, t, 0.13, 0.26);
    this.sweep(f * 0.72, f * 0.95, t + 0.13, 0.17, 0.2);
  }

  pop(gain = 0.3) {
    if (!this.ctx || !this.live) return;
    this.sweep(320, 980, this.ctx.currentTime, 0.07, gain);
  }

  snap() {
    if (!this.ctx || !this.live) return;
    const t = this.ctx.currentTime;
    this.wood(t, 0.5, this.sfx);
    this.scale(tapDegree(this.taps++, this.chordNow()), 'marimba', t + 0.02);
  }

  whoosh() {
    if (!this.ctx || !this.live) return;
    this.burst(this.ctx.currentTime, 0.3, { type: 'bandpass', freq: 500, freqTo: 2600, q: 1.2, gain: 0.2 });
  }

  /** ドラムのおかず（つぎの問題へ） */
  fill(time: number) {
    if (!this.ctx || !this.live) return;
    [0, 1, 2, 3].forEach((i) => this.wood(time + i * this.stepDur, 0.14 + i * 0.05, this.sfx, 500 + i * 160));
  }

  /** ラウンドのおわりのファンファーレ（2 小節）。打つ時刻を返すので、花火をここに合わせる */
  fanfare(time: number): number[] {
    const steps = [0, 3, 4, 8, 11, 12, 16, 18, 20, 24];
    const degs = [0, 0, 4, 5, 4, 7, 9, 8, 9, 14];
    const times = steps.map((s) => time + s * this.stepDur);
    if (this.live) {
      times.forEach((t, i) => {
        const last = i === times.length - 1;
        this.note('lead', this.hzNow(degs[i]!, 0), t, last ? 1.2 : 0.3, 0.2, this.sfx);
        this.note('bell', this.hzNow(degs[i]!, 1), t, last ? 1.5 : 0.4, 0.2, this.sfx);
        this.kick(t, 0.45, this.sfx);
        if (last) {
          for (const d of [7, 9, 11]) this.note('bell', this.hzNow(d, 1), t, 1.6, 0.12, this.sfx);
          this.cymbal(t, 0.2);
        }
      });
    }
    return times;
  }

  /** 箱がひらく前のドコドコ */
  rumble(n: number) {
    if (!this.ctx || !this.live) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i <= n + 1; i++) this.kick(t + i * 0.07, 0.35 + n * 0.1, this.sfx);
    this.scale(n * 2, 'toy', t);
  }

  // ---- 楽器 ----

  private note(kind: Timbre, freq: number, t: number, dur: number, gain: number, out: AudioNode) {
    switch (kind) {
      case 'pluck':
        this.osc('triangle', freq, t, dur, gain, 0.004, out);
        this.osc('sine', freq * 2, t, dur * 0.5, gain * 0.3, 0.003, out);
        break;
      case 'bell':
        this.osc('sine', freq, t, dur, gain, 0.003, out);
        this.osc('sine', freq * 2.76, t, dur * 0.35, gain * 0.22, 0.002, out);
        break;
      case 'marimba':
        this.osc('sine', freq, t, dur * 0.7, gain, 0.003, out);
        this.osc('sine', freq * 4, t, dur * 0.16, gain * 0.3, 0.002, out);
        break;
      case 'bass':
        this.osc('triangle', freq, t, dur, gain, 0.008, out);
        this.osc('sine', freq * 2, t, dur * 0.6, gain * 0.25, 0.005, out);
        break;
      case 'pad':
        this.osc('triangle', freq, t, dur, gain, 0.02, out);
        break;
      case 'lead':
        this.osc('square', freq, t, dur, gain * 0.35, 0.01, out);
        this.osc('triangle', freq, t, dur, gain * 0.8, 0.008, out);
        break;
      case 'toy':
        this.osc('square', freq, t, dur, gain * 0.5, 0.004, out);
        break;
    }
  }

  private osc(type: OscillatorType, freq: number, t: number, dur: number, gain: number, attack: number, out: AudioNode) {
    const ctx = this.ctx!;
    const at = Math.max(t, ctx.currentTime);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, attack + 0.02));
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  private sweep(from: number, to: number, t: number, dur: number, gain: number, out: AudioNode = this.sfx) {
    const ctx = this.ctx!;
    const at = Math.max(t, ctx.currentTime);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + dur + 0.03);
  }

  private burst(t: number, dur: number, o: { type: BiquadFilterType; freq: number; freqTo?: number; q?: number; gain: number; out?: AudioNode }) {
    const ctx = this.ctx!;
    const at = Math.max(t, ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = o.type;
    f.frequency.setValueAtTime(o.freq, at);
    if (o.freqTo) f.frequency.exponentialRampToValueAtTime(o.freqTo, at + dur);
    f.Q.value = o.q ?? 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(o.out ?? this.sfx);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.02);
  }

  kick(t: number, gain: number, out: AudioNode = this.sfx) {
    this.sweep(150, 46, t, 0.18, gain, out);
  }

  private wood(t: number, gain: number, out: AudioNode, freq = 820) {
    this.osc('sine', freq, t, 0.06, gain, 0.002, out);
  }

  private hat(t: number, gain: number, out: AudioNode) {
    this.burst(t, 0.04, { type: 'highpass', freq: 7500, gain, out });
  }

  private clap(t: number, gain: number, out: AudioNode) {
    for (const d of [0, 0.012, 0.024]) this.burst(t + d, 0.09, { type: 'bandpass', freq: 1500, q: 0.9, gain, out });
  }

  private cymbal(t: number, gain: number) {
    this.burst(t, 0.9, { type: 'highpass', freq: 5200, gain });
  }
}

export const audio = new AudioEngine();

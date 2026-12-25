// WebAudio SoundBank — 1:1 procedural synthesis port of audio.py
(function () {
  const SAMPLE_RATE = 22050;

  class SoundBank {
    constructor() {
      this.ctx = null;
      this.buffers = {};
      this.lastPlay = {};
      this.ready = false;
      this.muted = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._buildAll();
      this.ready = true;
    }

    _makeNoise(seed = 1337, len = 8192) {
      const arr = new Float32Array(len);
      let s = seed >>> 0;
      for (let i = 0; i < len; i++) {
        s = (1664525 * s + 1013904223) >>> 0;
        arr[i] = (s / 4294967296) * 2 - 1;
      }
      return arr;
    }

    _bake(name, dur, fn) {
      const n = Math.max(1, Math.floor(SAMPLE_RATE * dur));
      const buf = this.ctx.createBuffer(1, n, SAMPLE_RATE);
      const out = buf.getChannelData(0);
      fn(out, n, SAMPLE_RATE, dur);
      this.buffers[name] = buf;
    }

    _buildAll() {
      const noise = this._makeNoise(4242, 8192);
      const TAU = Math.PI * 2;

      this._bake("step", 0.085, (out, n, sr, dur) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr, p = t / dur;
          const f = 95 - 50 * p;
          ph += (TAU * f) / sr;
          lp = lp * 0.72 + noise[i & 8191] * 0.28;
          out[i] = (Math.sin(ph) * 0.7 + lp * 0.35) * Math.exp(-42 * t) * 0.25;
        }
      });

      this._bake("jump", 0.18, (out, n, sr, dur) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr, p = t / dur;
          const f = 135 + 230 * Math.pow(p, 0.75);
          ph += (TAU * f) / sr;
          lp = lp * 0.8 + noise[i & 8191] * 0.2;
          const env = Math.sin(Math.PI * p) * Math.exp(-5 * t);
          out[i] = (Math.sin(ph) * 0.75 + lp * 0.25) * env * 0.35;
        }
      });

      this._bake("land", 0.13, (out, n, sr) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const f = 82 * Math.exp(-14 * t) + 28;
          ph += (TAU * f) / sr;
          lp = lp * 0.76 + noise[i & 8191] * 0.24;
          out[i] = (Math.sin(ph) * 0.75 + lp * 0.35) * Math.exp(-28 * t) * 0.4;
        }
      });

      this._bake("blue_cast", 0.85, (out, n, sr) => {
        let ph1 = 0, ph2 = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const lfo = Math.sin(TAU * 14 * t);
          ph1 += (TAU * (110 + 35 * lfo + 80 * Math.exp(-4 * t))) / sr;
          ph2 += (TAU * (222 - 28 * lfo)) / sr;
          lp = lp * 0.85 + noise[i & 8191] * 0.15;
          const atk = Math.min(1, t / 0.06);
          const raw = Math.sin(ph1) * 0.55 + Math.sin(ph2) * 0.35 + lp * 0.18;
          out[i] = Math.tanh(raw * 1.2) * atk * Math.exp(-2.1 * t) * 0.52;
        }
      });

      this._bake("red_charge", 0.26, (out, n, sr, dur) => {
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr, p = t / dur;
          ph += (TAU * (320 + 680 * p * p)) / sr;
          const env = 0.5 + 0.5 * p;
          out[i] = (Math.sin(ph) * 0.7 + Math.sin(1.5 * ph) * 0.3) * env * 0.42;
        }
      });

      this._bake("red_blast", 0.78, (out, n, sr) => {
        let ph = 0, ph2 = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph += (TAU * (185 * Math.exp(-9.5 * t) + 36)) / sr;
          ph2 += (TAU * 740) / sr;
          lp = lp * 0.74 + noise[i & 8191] * 0.26;
          const raw = Math.sin(ph) * 0.85 + lp * 0.65 + Math.sin(ph2) * Math.exp(-28 * t) * 0.35;
          out[i] = Math.tanh(raw * 1.45) * Math.exp(-4.2 * t) * 0.66;
        }
      });

      this._bake("purple_charge", 0.92, (out, n, sr) => {
        let ph1 = 0, ph2 = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          if (t < 0.75) {
            const p = t / 0.75;
            const wob = Math.sin(TAU * (6 + 22 * p) * t) * 18;
            ph1 += (TAU * (150 + 290 * p * p + wob)) / sr;
            ph2 += (TAU * (225 + 435 * p * p - wob)) / sr;
            lp = lp * 0.82 + noise[i & 8191] * 0.18;
            out[i] = (Math.sin(ph1) * 0.45 + Math.sin(ph2) * 0.4 + lp * 0.25 * p) * (0.35 + 0.65 * p) * 0.5;
          } else {
            const dt = t - 0.75;
            const c = Math.sin(TAU * 660 * dt) * 0.45 + Math.sin(TAU * 990 * dt) * 0.35 + Math.sin(TAU * 110 * dt) * 0.35;
            out[i] = c * Math.exp(-14 * dt) * 0.62;
          }
        }
      });

      this._bake("purple_launch", 1.15, (out, n, sr) => {
        let ph1 = 0, ph2 = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const nz = noise[i & 8191];
          lp = lp * 0.78 + nz * 0.22;
          ph1 += (TAU * (125 * Math.exp(-6.5 * t) + 32)) / sr;
          ph2 += (TAU * (240 * Math.exp(-2.2 * t) + 65 + nz * 45)) / sr;
          const raw = Math.sin(ph1) * 0.85 + Math.sin(ph2) * 0.45 + lp * 0.55;
          out[i] = Math.tanh(raw * 1.55) * Math.exp(-2.4 * t) * 0.68;
        }
      });

      this._bake("infinity_toggle", 0.4, (out, n, sr) => {
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const atk = Math.min(1, t / 0.04);
          const s = Math.sin(TAU * 528 * t) * 0.45 + Math.sin(TAU * 792 * t) * 0.35 + Math.sin(TAU * 1056 * t) * 0.2;
          out[i] = s * atk * Math.exp(-6.5 * t) * 0.4;
        }
      });

      this._bake("domain_cast", 1.35, (out, n, sr) => {
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          if (t < 0.32) {
            const bell = Math.sin(TAU * 880 * t) * 0.55 + Math.sin(TAU * 1320 * t) * 0.45;
            out[i] = bell * Math.exp(-9 * t) * 0.55;
          } else if (t < 0.44) {
            out[i] = Math.sin(TAU * 70 * t) * 0.16;
          } else {
            const dt = t - 0.44;
            ph += (TAU * (98 * Math.exp(-4.5 * dt) + 29)) / sr;
            const fm = Math.sin(TAU * 440 * dt + 2.5 * Math.sin(TAU * 9 * dt)) * 0.28;
            out[i] = Math.tanh((Math.sin(ph) * 0.88 + fm) * 1.35) * Math.exp(-2.3 * dt) * 0.68;
          }
        }
      });

      this._bake("warp", 0.2, (out, n, sr) => {
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph += (TAU * (900 * Math.exp(-16 * t) + 120)) / sr;
          out[i] = (Math.sin(ph) * 0.65 + noise[i & 8191] * 0.35) * Math.exp(-18 * t) * 0.46;
        }
      });

      this._bake("slash", 0.24, (out, n, sr) => {
        let ph1 = 0, ph2 = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph1 += (TAU * (1550 * Math.exp(-9 * t) + 260)) / sr;
          ph2 += (TAU * (2320 * Math.exp(-11 * t) + 390)) / sr;
          const raw = Math.sin(ph1) * 0.5 + Math.sin(ph2) * 0.38 + noise[i & 8191] * 0.55 * Math.exp(-20 * t);
          out[i] = Math.tanh(raw * 1.45) * Math.exp(-15 * t) * 0.52;
        }
      });

      this._bake("flame_charge", 0.55, (out, n, sr, dur) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr, p = t / dur;
          ph += (TAU * (180 + 240 * p)) / sr;
          lp = lp * 0.8 + noise[i & 8191] * 0.2;
          out[i] = (lp * 0.7 + Math.sin(ph) * 0.35) * (0.25 + 0.75 * p) * 0.48;
        }
      });

      this._bake("flame_boom", 1.25, (out, n, sr) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph += (TAU * (145 * Math.exp(-5.5 * t) + 30)) / sr;
          lp = lp * 0.82 + noise[i & 8191] * 0.18;
          const raw = Math.sin(ph) * 0.85 * Math.exp(-3.2 * t) + lp * 0.85 * Math.exp(-2 * t);
          out[i] = Math.tanh(raw * 1.4) * 0.7;
        }
      });

      this._bake("black_flash", 0.72, (out, n, sr) => {
        let ph = 0, phZ = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const nz = noise[i & 8191];
          ph += (TAU * (210 * Math.exp(-11 * t) + 34)) / sr;
          phZ += (TAU * (920 + nz * 260)) / sr;
          const raw =
            Math.sin(ph) * Math.exp(-3.8 * t) * 0.9 +
            nz * Math.exp(-28 * t) * 0.8 +
            Math.sin(phZ) * Math.exp(-16 * t) * 0.45;
          out[i] = Math.tanh(raw * 1.75) * 0.72;
        }
      });

      this._bake("piercing_blood", 0.75, (out, n, sr, dur) => {
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr, p = t / dur;
          ph += (TAU * (620 - 160 * p)) / sr;
          const atk = Math.min(1, t / 0.02);
          const raw = Math.sin(ph) * 0.52 + Math.sin(2 * ph) * 0.24 + noise[i & 8191] * 0.34;
          out[i] = raw * atk * Math.exp(-2.6 * t) * 0.52;
        }
      });

      this._bake("thunder", 0.65, (out, n, sr) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph += (TAU * (160 * Math.exp(-7 * t) + 40)) / sr;
          lp = lp * 0.68 + noise[i & 8191] * 0.32;
          const raw = Math.sin(ph) * 0.75 + lp * 0.85 * Math.exp(-6.5 * t);
          out[i] = Math.tanh(raw * 1.45) * Math.exp(-4.2 * t) * 0.62;
        }
      });

      this._bake("structure_break", 0.42, (out, n, sr) => {
        let ph = 0, lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          ph += (TAU * (105 * Math.exp(-8 * t) + 34)) / sr;
          lp = lp * 0.75 + noise[i & 8191] * 0.25;
          out[i] = Math.tanh((Math.sin(ph) * 0.65 + lp * 0.75) * 1.3) * Math.exp(-7.8 * t) * 0.52;
        }
      });

      this._bake("obliterate", 0.3, (out, n, sr) => {
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr;
          const nz = noise[i & 8191];
          ph += (TAU * (480 * Math.exp(-8.5 * t) + 70 + nz * 90)) / sr;
          const s = Math.sin(ph) * 0.65 + Math.sin(TAU * 1120 * t) * 0.25;
          out[i] = s * Math.exp(-11.5 * t) * 0.48;
        }
      });
    }

    play(name, vol = 0.8, minInterval = 0.03) {
      if (this.muted || !this.ready || !this.ctx) return;
      const buf = this.buffers[name];
      if (!buf) return;
      const now = performance.now() * 0.001;
      if (now - (this.lastPlay[name] || 0) < minInterval) return;
      this.lastPlay[name] = now;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = Math.max(0, Math.min(1.5, vol));
      src.connect(gain).connect(this.ctx.destination);
      src.start();
    }
  }

  window.SoundBank = SoundBank;
})();

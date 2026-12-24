(function () {
  window.CrateGame = window.CrateGame || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.38;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
    }

    // Sharp mechanical reel click inspired by CS:GO case ticks
    playTick(speedFactor = 0.5) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Subtle pitch shift as wheel slows down
      const baseFreq = 980 + speedFactor * 360 + (Math.random() - 0.5) * 40;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.028);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.8, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.28, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    }

    // Case latch unlock click when spin starts
    playOpenLatch() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [0, 0.065].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? "square" : "sawtooth";
        osc.frequency.setValueAtTime(idx === 0 ? 180 : 320, now + offset);
        osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 90 : 120, now + offset + 0.06);

        gain.gain.setValueAtTime(this.volume * 0.22, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.08);
      });
    }

    // Rarity-tiered reveal stinger
    playReveal(rarityId) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const presets = {
        common: {
          notes: [392.0, 523.25],
          type: "triangle",
          dur: 0.22,
          step: 0.06,
          vol: 0.24,
        },
        uncommon: {
          notes: [440.0, 554.37, 659.25],
          type: "triangle",
          dur: 0.3,
          step: 0.065,
          vol: 0.3,
        },
        rare: {
          notes: [523.25, 659.25, 783.99, 1046.5],
          type: "sawtooth",
          dur: 0.42,
          step: 0.07,
          vol: 0.24,
        },
        epic: {
          notes: [293.66, 440.0, 587.33, 739.99, 880.0],
          type: "sawtooth",
          dur: 0.58,
          step: 0.08,
          vol: 0.32,
        },
        legendary: {
          notes: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98],
          type: "triangle",
          dur: 0.95,
          step: 0.075,
          vol: 0.42,
        },
        mythic: {
          notes: [329.63, 493.88, 659.25, 830.61, 987.77, 1318.5],
          type: "sawtooth",
          dur: 1.05,
          step: 0.07,
          vol: 0.34,
        },
        celestial: {
          notes: [523.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0, 2637.0],
          type: "sine",
          dur: 1.3,
          step: 0.068,
          vol: 0.38,
        },
        primordial: {
          notes: [293.66, 440.0, 587.33, 880.0, 1174.66, 1760.0, 2349.32],
          type: "triangle",
          dur: 1.35,
          step: 0.06,
          vol: 0.4,
        },
        transcendent: {
          notes: [329.63, 493.88, 659.25, 987.77, 1318.5, 1975.53, 2637.0, 3135.96],
          type: "sine",
          dur: 1.5,
          step: 0.055,
          vol: 0.42,
        },
        secret: {
          notes: [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0],
          type: "sawtooth",
          dur: 1.25,
          step: 0.065,
          vol: 0.36,
        },
      };

      const p = presets[rarityId] || presets.common;

      p.notes.forEach((freq, i) => {
        const start = now + i * p.step;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = p.type;
        osc.frequency.setValueAtTime(freq, start);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(rarityId === "legendary" || rarityId === "secret" ? 5600 : 2800, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(this.volume * p.vol, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + p.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + p.dur + 0.04);
      });

      // Extra shimmer chord for Legendary+ tiers
      if (["legendary", "mythic", "celestial", "primordial", "transcendent", "secret"].includes(rarityId)) {
        [1046.5, 1318.5, 1567.98, 2093.0].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + 0.35);
          gain.gain.setValueAtTime(0.0001, now + 0.35);
          gain.gain.linearRampToValueAtTime(this.volume * 0.16, now + 0.48);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + 0.35);
          osc.stop(now + 1.6);
        });
      }
    }

    playSell() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [1174.66, 1760.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(this.volume * 0.25, now + i * 0.055 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.2);
      });
    }

    playUpgrade() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + i * 0.055 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.055 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.3);
      });
    }

    playRangeShot(weaponType = "pistol", isCrit = false) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isMelee = ["karambit", "butterfly", "bayonet", "gloves", "katana", "scythe"].includes(weaponType);
      const isHeavy = weaponType === "sniper" || weaponType === "shotgun" || weaponType === "revolver";
      osc.type = isMelee ? "triangle" : isCrit ? "triangle" : "sawtooth";
      const startFreq = isMelee ? 1250 : isCrit ? 920 : isHeavy ? 220 : weaponType === "rifle" || weaponType === "lmg" ? 430 : weaponType === "smg" ? 590 : 340;
      const endFreq = isMelee ? 280 : 75;
      const dur = isMelee ? 0.07 : isHeavy ? 0.09 : 0.04;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.volume * (isCrit ? 0.14 : 0.07), now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + dur + 0.015);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.025);
    }

    playButton() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      gain.gain.setValueAtTime(this.volume * 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }
  }

  window.CrateGame.sound = new SoundEngine();
})();

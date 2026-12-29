/**
 * Procedural crystalline audio synthesizer using Web Audio API.
 * Stays muted by default until toggled on by the user.
 */
(function (global) {
  'use strict';

  class CrystalAudio {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.master = null;
      this.droneOscA = null;
      this.droneOscB = null;
      this.droneGain = null;
    }

    init() {
      if (this.ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.24;
      this.master.connect(this.ctx.destination);

      // Subtle subterranean harmonic cave bed
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscA.type = 'sine';
      this.droneOscA.frequency.value = 55; // A1

      this.droneOscB = this.ctx.createOscillator();
      this.droneOscB.type = 'triangle';
      this.droneOscB.frequency.value = 82.41; // E2 fifth

      this.droneOscA.connect(filter);
      this.droneOscB.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(this.master);

      this.droneOscA.start();
      this.droneOscB.start();
      return true;
    }

    toggle() {
      if (!this.init()) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.enabled = !this.enabled;
      const now = this.ctx.currentTime;
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setTargetAtTime(this.enabled ? 0.14 : 0.0, now, 0.25);
      if (this.enabled) {
        this.playChime(523.25, 0.22, 0.5);
      }
      return this.enabled;
    }

    playChime(freq, volume = 0.18, duration = 0.55) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2.005, now);

      const hGain = this.ctx.createGain();
      hGain.gain.value = 0.22;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + duration + 0.05);
      harmonic.stop(now + duration + 0.05);
    }

    playRotate(angleDeg) {
      const pentatonic = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
      const idx = Math.abs(Math.round(angleDeg / 45)) % pentatonic.length;
      this.playChime(pentatonic[idx], 0.14, 0.35);
    }

    playPlace() {
      this.playChime(587.33, 0.2, 0.48);
      setTimeout(() => this.playChime(880.0, 0.14, 0.55), 55);
    }

    playRemove() {
      this.playChime(329.63, 0.14, 0.32);
    }

    playCollectorLock() {
      this.playChime(659.25, 0.2, 0.7);
      setTimeout(() => this.playChime(987.77, 0.18, 0.9), 90);
    }

    playChamberHarmonized() {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => {
        setTimeout(() => this.playChime(n, 0.18, 1.35), i * 110);
      });
    }

    playWavePulse() {
      this.playChime(392.0, 0.14, 0.42);
      setTimeout(() => this.playChime(587.33, 0.12, 0.55), 50);
    }

    playSplitMode() {
      this.playChime(493.88, 0.15, 0.32);
      setTimeout(() => this.playChime(739.99, 0.14, 0.42), 45);
    }

    playMove() {
      this.playChime(392.0, 0.13, 0.24);
      setTimeout(() => this.playChime(523.25, 0.12, 0.34), 40);
    }

    playPhaseFlip(phaseDeg) {
      this.playChime(phaseDeg === 180 ? 293.66 : 587.33, 0.15, 0.3);
    }

    playInterference(isDestructive) {
      if (isDestructive) {
        this.playChime(196.0, 0.1, 0.22);
      } else {
        this.playChime(783.99, 0.12, 0.42);
      }
    }

    playRippleCancel() {
      this.playChime(587.33, 0.15, 0.26);
      setTimeout(() => this.playChime(880.0, 0.13, 0.34), 40);
    }

    playRippleBreach() {
      this.playChime(146.83, 0.2, 0.45);
    }

    playBarrierShift(colorState) {
      if (colorState === 'cyan') {
        this.playChime(659.25, 0.08, 0.24);
      } else if (colorState === 'red') {
        this.playChime(246.94, 0.08, 0.24);
      }
    }

    playCollisionBlocked() {
      this.playChime(164.81, 0.16, 0.22);
    }
  }

  global.CrystalAudio = CrystalAudio;
})(window);

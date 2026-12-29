/**
 * Geode Interferometer — Phase X: Regular-Interval Barrier Timing.
 * Barriers switch between Red (BLOCKED), Amber (WARNING), and Cyan (OPEN)
 * at regular intervals so players can anticipate shifts and adjust their
 * Wave Splitters in rhythm with the cavern gates.
 */
(function (global) {
  'use strict';

  const BARRIER_STATES = {
    red: {
      id: 'red',
      label: 'BLOCKED',
      color: '#ff3b5c',
      blocks: true,
    },
    amber: {
      id: 'amber',
      label: 'WARNING',
      color: '#ffca3a',
      blocks: true,
    },
    cyan: {
      id: 'cyan',
      label: 'OPEN',
      color: '#38f6ff',
      blocks: false,
    },
  };

  // Regular 3-step cadence: Red -> Amber -> Cyan -> Red ...
  const DEFAULT_CYCLE = ['red', 'amber', 'cyan'];
  const DEFAULT_INTERVAL = 3.0; // seconds per barrier phase

  class BarrierSystem {
    constructor() {
      this.barriers = [];
      this.intervalSeconds = DEFAULT_INTERVAL;
      this.beatCount = 0;
    }

    initChamber(chamber) {
      this.beatCount = 0;
      const baseInterval = chamber.barrierInterval || this.intervalSeconds || DEFAULT_INTERVAL;
      this.barriers = (chamber.barriers || []).map((b, idx) => {
        const isColorCoded = b.kind === 'color' || Boolean(b.cycle);
        const cycle = b.cycle || DEFAULT_CYCLE;
        const startIdx = b.cycleStart !== undefined ? b.cycleStart % cycle.length : idx % cycle.length;
        const colorState = isColorCoded ? cycle[startIdx] : null;
        const interval = b.interval || baseInterval;

        return {
          ...b,
          isColorCoded,
          cycle,
          cycleIndex: startIdx,
          colorState,
          interval,
          timer: isColorCoded ? interval : 0,
          maxTimer: interval,
          flash: 0,
        };
      });
    }

    setIntervalSeconds(sec) {
      this.intervalSeconds = sec;
      for (const b of this.barriers) {
        if (!b.isColorCoded) continue;
        const ratio = b.maxTimer > 0 ? b.timer / b.maxTimer : 1;
        b.interval = sec;
        b.maxTimer = sec;
        b.timer = Math.max(0.05, sec * ratio);
      }
    }

    doesBlock(barrier) {
      if (!barrier.isColorCoded) return true;
      const cfg = BARRIER_STATES[barrier.colorState];
      return cfg ? cfg.blocks : true;
    }

    getNextState(barrier) {
      if (!barrier.isColorCoded) return null;
      const nextIdx = (barrier.cycleIndex + 1) % barrier.cycle.length;
      return barrier.cycle[nextIdx];
    }

    getNextShiftSeconds() {
      let minT = Infinity;
      for (const b of this.barriers) {
        if (b.isColorCoded && b.timer < minT) minT = b.timer;
      }
      return minT === Infinity ? null : Math.max(0, minT);
    }

    update(dt, speedMult = 1.0, onShift = null) {
      let beamsNeedUpdate = false;
      const sDt = dt * (speedMult || 1.0);

      for (const b of this.barriers) {
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 2.2);
        if (!b.isColorCoded) continue;

        b.timer -= sDt;
        if (b.timer <= 0) {
          const prevBlocks = this.doesBlock(b);
          b.cycleIndex = (b.cycleIndex + 1) % b.cycle.length;
          b.colorState = b.cycle[b.cycleIndex];
          b.maxTimer = b.interval || this.intervalSeconds;
          b.timer += b.maxTimer;
          if (b.timer <= 0) b.timer = b.maxTimer;
          b.flash = 1.0;
          this.beatCount += 1;

          const nowBlocks = this.doesBlock(b);
          if (prevBlocks !== nowBlocks) {
            beamsNeedUpdate = true;
          }
          if (onShift) onShift(b, prevBlocks !== nowBlocks);
        }
      }

      return beamsNeedUpdate;
    }

    getStats() {
      const colorBarriers = this.barriers.filter((b) => b.isColorCoded);
      const openCount = colorBarriers.filter((b) => b.colorState === 'cyan').length;
      const warnCount = colorBarriers.filter((b) => b.colorState === 'amber').length;
      const blockedCount = colorBarriers.filter((b) => b.colorState === 'red').length;
      return {
        total: this.barriers.length,
        colorCount: colorBarriers.length,
        openCount,
        warnCount,
        blockedCount,
        nextShift: this.getNextShiftSeconds(),
      };
    }
  }

  global.BarrierSystem = BarrierSystem;
  global.BARRIER_STATES = BARRIER_STATES;
})(window);

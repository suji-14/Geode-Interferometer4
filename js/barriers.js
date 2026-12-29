/**
 * Geode Interferometer — Phase IX: Color-Coded Dynamic Barriers.
 * Manages barriers that cycle through three live states during gameplay:
 *   - red   (BLOCKED): solid barrier, blocks incoming wave beams
 *   - amber (WARNING): pulsing caution barrier, about to transition (blocks beams)
 *   - cyan  (OPEN):    hollow energy gate, allows wave beams to pass freely
 */
(function (global) {
  'use strict';

  const BARRIER_STATES = {
    red: {
      id: 'red',
      label: 'BLOCKED',
      color: '#ff3b5c',
      blocks: true,
      duration: 3.4,
    },
    amber: {
      id: 'amber',
      label: 'WARNING',
      color: '#ffca3a',
      blocks: true,
      duration: 1.8,
    },
    cyan: {
      id: 'cyan',
      label: 'OPEN',
      color: '#38f6ff',
      blocks: false,
      duration: 3.6,
    },
  };

  const DEFAULT_CYCLE = ['red', 'amber', 'cyan', 'amber'];

  class BarrierSystem {
    constructor() {
      this.barriers = [];
    }

    initChamber(chamber) {
      this.barriers = (chamber.barriers || []).map((b, idx) => {
        const isColorCoded = b.kind === 'color' || Boolean(b.cycle);
        const cycle = b.cycle || DEFAULT_CYCLE;
        const startIdx = b.cycleStart !== undefined ? b.cycleStart % cycle.length : idx % cycle.length;
        const colorState = isColorCoded ? cycle[startIdx] : null;
        const durations = b.durations || null;
        const dur = isColorCoded ? (durations && durations[colorState]) || BARRIER_STATES[colorState].duration : 0;

        return {
          ...b,
          isColorCoded,
          cycle,
          cycleIndex: startIdx,
          colorState,
          durations,
          timer: isColorCoded ? dur - (b.phaseOffset || 0) % dur : 0,
          maxTimer: dur,
          flash: 0,
        };
      });
    }

    /**
     * Returns true if this barrier currently blocks optical wave beams.
     */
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
          const dur = (b.durations && b.durations[b.colorState]) || BARRIER_STATES[b.colorState].duration;
          b.timer = dur;
          b.maxTimer = dur;
          b.flash = 1.0;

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
      };
    }
  }

  global.BarrierSystem = BarrierSystem;
  global.BARRIER_STATES = BARRIER_STATES;
})(window);

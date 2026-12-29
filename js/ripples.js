/**
 * Geode Interferometer — Phase VII: Destructive Ripples.
 * Spawns crimson destructive ripples that travel through fault channels toward
 * target Collector Geodes. Energized Wave Splitters intercept and cancel these
 * ripples before they reach and disrupt the target.
 */
(function (global) {
  'use strict';

  const U = global.GeodeUtils;

  class RippleSystem {
    constructor() {
      this.sources = [];      // Channel-bound ripple emitters
      this.ripples = [];      // Active traveling destructive ripples
      this.bursts = [];       // Visual cancel / impact burst rings
      this.cancelledCount = 0;
      this.breachCount = 0;
    }

    initChamber(chamber) {
      this.sources = [];
      this.ripples = [];
      this.bursts = [];
      this.cancelledCount = 0;
      this.breachCount = 0;

      const list = chamber.rippleChannels || [];
      for (let i = 0; i < list.length; i++) {
        const rc = list[i];
        const p0 = { x: rc.from[0], y: rc.from[1] };
        const p1 = { x: rc.ctrl[0], y: rc.ctrl[1] };
        const p2 = { x: rc.to[0], y: rc.to[1] };
        this.sources.push({
          id: rc.id || `R${i + 1}`,
          p0,
          p1,
          p2,
          targetId: rc.targetId,
          interval: rc.interval || 2.8,
          speed: rc.speed || 0.22,
          timer: (i * 1.1) % (rc.interval || 2.8),
          color: rc.color || '#ff3b6b',
        });
      }

      // Seed one initial ripple per fault channel so the threat is visible right away
      for (let i = 0; i < this.sources.length; i++) {
        const src = this.sources[i];
        this.ripples.push({
          sourceIndex: i,
          id: src.id,
          t: 0.12 + (i % 2) * 0.14,
          speed: src.speed,
          targetId: src.targetId,
          color: src.color,
          phase: i * 1.3,
        });
      }
    }

    getTangent(p0, p1, p2, t) {
      const mt = 1 - t;
      const tx = 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
      const ty = 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
      const mag = Math.hypot(tx, ty) || 1;
      return { tx: tx / mag, ty: ty / mag, nx: -ty / mag, ny: tx / mag };
    }

    /**
     * Check if a ripple at (rx, ry) is intercepted by an energized Wave Splitter's
     * split beam segment or by the Wave Splitter node itself.
     */
    findSplitterInterception(rx, ry, nodes, beamSegments) {
      // 1. Direct intersection with any energized Wave Splitter node
      for (const n of nodes) {
        if (n.type === 'splitter' && n.energized && U.dist(rx, ry, n.x, n.y) < 34) {
          return { x: rx, y: ry, splitterId: n.id };
        }
      }

      // 2. Intersection with any outgoing beam segment spawned by a Wave Splitter
      for (const seg of beamSegments) {
        if (!seg.fromSplitter) continue;
        const d = U.pointToSegmentDistance(rx, ry, seg.x1, seg.y1, seg.x2, seg.y2);
        if (d < 24) {
          return { x: rx, y: ry, splitterId: seg.sourceNodeId };
        }
      }

      return null;
    }

    update(dt, speedMult, nodes, beamSegments, callbacks = {}) {
      if (this.sources.length === 0) return;
      const sDt = dt * (speedMult || 1.0);

      // 1. Spawn new destructive ripples from fault sources
      for (let i = 0; i < this.sources.length; i++) {
        const src = this.sources[i];
        src.timer += sDt;
        if (src.timer >= src.interval) {
          src.timer = 0;
          if (this.ripples.length < 24) {
            this.ripples.push({
              sourceIndex: i,
              id: src.id,
              t: 0,
              speed: src.speed,
              targetId: src.targetId,
              color: src.color,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }

      // 2. Advance ripples & test for Wave Splitter cancellation or target breach
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rip = this.ripples[i];
        const src = this.sources[rip.sourceIndex];
        if (!src) {
          this.ripples.splice(i, 1);
          continue;
        }

        rip.t += rip.speed * sDt;
        const pt = U.quadPoint(src.p0, src.p1, src.p2, Math.min(1, rip.t));

        // Check if a Wave Splitter's split wave intercepts and cancels this ripple
        const hit = this.findSplitterInterception(pt.x, pt.y, nodes, beamSegments);
        if (hit) {
          this.cancelledCount += 1;
          this.bursts.push({
            x: pt.x,
            y: pt.y,
            kind: 'cancel',
            color: '#38f6ff',
            life: 0.65,
            maxLife: 0.65,
          });
          if (callbacks.onCancel) callbacks.onCancel(pt.x, pt.y, rip);
          this.ripples.splice(i, 1);
          continue;
        }

        // Check if the destructive ripple reached its target Collector Geode
        if (rip.t >= 0.98) {
          this.breachCount += 1;
          this.bursts.push({
            x: src.p2.x,
            y: src.p2.y,
            kind: 'breach',
            color: '#ff3b6b',
            life: 0.85,
            maxLife: 0.85,
          });
          if (callbacks.onBreach) callbacks.onBreach(src.p2.x, src.p2.y, rip.targetId);
          this.ripples.splice(i, 1);
        }
      }

      // 3. Age burst effects
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        this.bursts[i].life -= dt;
        if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
      }
    }

    getStats() {
      return {
        hasRipples: this.sources.length > 0,
        active: this.ripples.length,
        cancelled: this.cancelledCount,
        breaches: this.breachCount,
      };
    }

    render(ctx, time) {
      if (this.sources.length === 0) return;

      ctx.save();

      // 1. Fault channel trenches & pulsing warning guide lines
      for (const src of this.sources) {
        ctx.beginPath();
        ctx.moveTo(src.p0.x, src.p0.y);
        ctx.quadraticCurveTo(src.p1.x, src.p1.y, src.p2.x, src.p2.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = 14;
        ctx.strokeStyle = 'rgba(28, 6, 16, 0.72)';
        ctx.stroke();

        ctx.lineWidth = 2.2;
        ctx.strokeStyle = U.rgba(src.color, 0.42);
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -time * 28;
        ctx.stroke();
        ctx.setLineDash([]);

        // Fault origin hazard diamond
        ctx.save();
        ctx.translate(src.p0.x, src.p0.y);
        ctx.rotate(time * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(54, 10, 26, 0.92)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#ff4d7d';
        ctx.stroke();
        ctx.restore();
      }

      // 2. Active traveling Destructive Ripples
      ctx.globalCompositeOperation = 'lighter';
      for (const rip of this.ripples) {
        const src = this.sources[rip.sourceIndex];
        if (!src) continue;
        const pt = U.quadPoint(src.p0, src.p1, src.p2, rip.t);
        const tan = this.getTangent(src.p0, src.p1, src.p2, rip.t);
        const pulse = 0.85 + 0.15 * Math.sin(time * 10 + rip.phase);

        // Trailing jagged shockwave wake behind the ripple head
        ctx.beginPath();
        const trailSteps = 12;
        for (let s = 0; s <= trailSteps; s++) {
          const u = s / trailSteps;
          const tt = Math.max(0, rip.t - u * 0.14);
          const tp = U.quadPoint(src.p0, src.p1, src.p2, tt);
          const ttan = this.getTangent(src.p0, src.p1, src.p2, tt);
          const jag = (s % 2 === 0 ? 1 : -1) * (1 - u) * 7.5;
          const px = tp.x + ttan.nx * jag;
          const py = tp.y + ttan.ny * jag;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = U.rgba(rip.color, 0.72);
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Outer crimson halo
        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 24 * pulse);
        g.addColorStop(0, 'rgba(255, 220, 232, 0.92)');
        g.addColorStop(0.35, U.rgba(rip.color, 0.78));
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Spiked shockwave ring
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(time * 3.8 + rip.phase);
        ctx.beginPath();
        const spikes = 8;
        for (let k = 0; k < spikes * 2; k++) {
          const a = (k / (spikes * 2)) * Math.PI * 2;
          const r = k % 2 === 0 ? 15 * pulse : 8.5 * pulse;
          const sx = Math.cos(a) * r;
          const sy = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.strokeStyle = '#ff9bb7';
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Cancellation & breach burst rings
      for (const b of this.bursts) {
        const u = 1 - b.life / b.maxLife;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 10 + u * 36, 0, Math.PI * 2);
        ctx.strokeStyle = U.rgba(b.color, (1 - u) * 0.9);
        ctx.lineWidth = b.kind === 'cancel' ? 2.6 : 3.2;
        ctx.stroke();

        if (b.kind === 'cancel') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.font = '700 9px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = U.rgba('#a8f8ff', 1 - u);
          ctx.fillText('CANCELLED', b.x, b.y - 16 - u * 12);
          ctx.globalCompositeOperation = 'lighter';
        }
      }

      ctx.restore();
    }
  }

  global.RippleSystem = RippleSystem;
})(window);

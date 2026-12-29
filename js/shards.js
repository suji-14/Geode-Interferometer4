/**
 * Geode Interferometer — Phase XI: Dangerous Resonant Crystal Shards.
 * Unstable crystalline shards emit an interference aura that scrambles wave
 * phases (+180°), deflects/disturbs beam angles, and injects noise into nearby
 * wave patterns. Focusing 2+ simultaneous beams onto a shard stabilizes it.
 */
(function (global) {
  'use strict';

  const U = global.GeodeUtils;

  class ShardSystem {
    constructor() {
      this.shards = [];
      this.disturbedCount = 0;
    }

    initChamber(chamber) {
      this.disturbedCount = 0;
      this.shards = (chamber.hazardShards || []).map((s, idx) => ({
        id: s.id || `h${idx + 1}`,
        x: s.x,
        y: s.y,
        originX: s.x,
        originY: s.y,
        patrol: s.patrol || null,
        patrolTime: s.patrol && s.patrol.phase ? s.patrol.phase : idx * 1.1,
        coreRadius: s.coreRadius || 20,
        auraRadius: s.auraRadius || 82,
        deflectDeg: s.deflectDeg !== undefined ? s.deflectDeg : (idx % 2 === 0 ? 28 : -28),
        phaseShift: s.phaseShift !== undefined ? s.phaseShift : 180,
        label: s.label || 'Resonant Crystal Shard',
        hitCount: 0,
        stabilized: false,
        disturbing: false,
        pulsePhase: idx * 1.4,
      }));
    }

    resetFrame() {
      this.disturbedCount = 0;
      for (const s of this.shards) {
        s.hitCount = 0;
        s.stabilized = false;
        s.disturbing = false;
      }
    }

    /**
     * Advance any patrolling Resonant Crystal Shards along their patrol track.
     * Returns true if any shard moved this frame.
     */
    update(dt, speedMult = 1.0) {
      let moved = false;
      const sDt = dt * (speedMult || 1.0);
      for (const s of this.shards) {
        if (!s.patrol || s.stabilized) continue;
        s.patrolTime += sDt * (s.patrol.speed || 0.85);
        const offset = Math.sin(s.patrolTime);
        const nx = s.originX + (s.patrol.dx || 0) * offset;
        const ny = s.originY + (s.patrol.dy || 0) * offset;
        if (Math.abs(nx - s.x) > 0.05 || Math.abs(ny - s.y) > 0.05) {
          s.x = nx;
          s.y = ny;
          moved = true;
        }
      }
      return moved;
    }

    /**
     * Check if a ray hits a dangerous shard core directly.
     */
    rayIntersectCore(ox, oy, dx, dy, minT = 4) {
      let bestT = null;
      let hitShard = null;
      for (const s of this.shards) {
        const t = U.rayCircleIntersect(ox, oy, dx, dy, s.x, s.y, s.coreRadius, minT);
        if (t !== null && (bestT === null || t < bestT)) {
          bestT = t;
          hitShard = s;
        }
      }
      return hitShard ? { t: bestT, shard: hitShard } : null;
    }

    /**
     * Evaluate whether any live beam segments pass through a shard's interference aura,
     * marking them as disturbed and counting simultaneous hits to stabilize shards.
     */
    evaluateBeamDisturbance(beamSegments) {
      this.disturbedCount = 0;
      if (this.shards.length === 0) return;

      for (const s of this.shards) {
        if (s.hitCount >= 2) {
          s.stabilized = true;
          s.disturbing = false;
        }
      }

      for (const seg of beamSegments) {
        for (const s of this.shards) {
          if (s.stabilized) continue;
          const d = U.pointToSegmentDistance(s.x, s.y, seg.x1, seg.y1, seg.x2, seg.y2);
          if (d <= s.auraRadius) {
            seg.disturbed = true;
            seg.disturbColor = '#ff44cc';
            s.disturbing = true;
            this.disturbedCount += 1;
            break;
          }
        }
      }
    }

    hitTest(wx, wy) {
      for (const s of this.shards) {
        if (U.dist(wx, wy, s.x, s.y) <= s.coreRadius + 12) {
          return s;
        }
      }
      return null;
    }

    /**
     * Check if a world position (x, y) collides with any dangerous Resonant Crystal Shard
     * or falls inside its core hazard exclusion zone.
     */
    checkCrystalCollision(x, y, clearance = 28) {
      for (const s of this.shards) {
        if (s.stabilized) continue;
        const d = U.dist(x, y, s.x, s.y);
        if (d <= s.coreRadius + clearance) {
          return {
            collided: true,
            shard: s,
            distance: d,
            reason: `Collides with ${s.label}`,
          };
        }
      }
      return null;
    }

    /**
     * Evaluate whether a Crystal Node (socket) is unsafe/blocked for Wave Splitter placement.
     */
    isNodeDangerous(socket) {
      if (!socket) return false;
      if (socket.hazardBlocked) return true;
      return Boolean(this.checkCrystalCollision(socket.x, socket.y, 30));
    }

    getStats() {
      const total = this.shards.length;
      const stabilized = this.shards.filter((s) => s.stabilized).length;
      return {
        total,
        active: total - stabilized,
        stabilized,
        disturbedBeams: this.disturbedCount,
      };
    }

    render(ctx, time, beamSegments = []) {
      if (this.shards.length === 0) return;

      ctx.save();

      for (const s of this.shards) {
        const pulse = 0.78 + 0.22 * Math.sin(time * (s.stabilized ? 2.0 : 5.6) + s.pulsePhase);
        const col = s.stabilized ? '#7ee8ff' : '#ff3ca6';
        const colAlt = s.stabilized ? '#48ffbd' : '#ff2a5f';

        // 0. Patrol track guide for moving crystal hazards
        if (s.patrol && !s.stabilized) {
          const x1 = s.originX - (s.patrol.dx || 0);
          const y1 = s.originY - (s.patrol.dy || 0);
          const x2 = s.originX + (s.patrol.dx || 0);
          const y2 = s.originY + (s.patrol.dy || 0);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.setLineDash([5, 6]);
          ctx.strokeStyle = 'rgba(255, 68, 204, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 1. Interference Disturbance Zone aura
        ctx.save();
        ctx.translate(s.x, s.y);

        const auraGrad = ctx.createRadialGradient(0, 0, s.coreRadius * 0.5, 0, 0, s.auraRadius);
        auraGrad.addColorStop(0, U.rgba(col, s.stabilized ? 0.14 : 0.26 * pulse));
        auraGrad.addColorStop(0.65, U.rgba(colAlt, s.stabilized ? 0.04 : 0.09 * pulse));
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, s.auraRadius, 0, Math.PI * 2);
        ctx.fill();

        // Rotating dashed interference boundary ring
        ctx.beginPath();
        ctx.arc(0, 0, s.auraRadius, 0, Math.PI * 2);
        ctx.setLineDash(s.stabilized ? [4, 8] : [6, 5]);
        ctx.lineDashOffset = (s.stabilized ? 1 : -1) * time * 26;
        ctx.strokeStyle = U.rgba(col, s.stabilized ? 0.35 : 0.55 * pulse);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);

        // Secondary erratic inner resonance ripple rings when active
        if (!s.stabilized) {
          for (let k = 0; k < 2; k++) {
            const rt = (time * 0.75 + k * 0.5 + s.pulsePhase * 0.1) % 1;
            ctx.beginPath();
            ctx.arc(0, 0, s.coreRadius + rt * (s.auraRadius - s.coreRadius), 0, Math.PI * 2);
            ctx.strokeStyle = U.rgba('#ff66c4', (1 - rt) * 0.45);
            ctx.lineWidth = 1.3;
            ctx.stroke();
          }
        }

        // 2. Jagged Resonant Crystal Shard cluster core
        ctx.rotate(time * (s.stabilized ? 0.25 : 0.95) + s.pulsePhase);
        const spikes = 7;
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2;
          const len = i % 2 === 0 ? 25 : 17;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, -4.5);
          ctx.lineTo(len, 0);
          ctx.lineTo(0, 4.5);
          ctx.lineTo(-4, 0);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, -4, len, 4);
          g.addColorStop(0, U.rgba(colAlt, 0.7));
          g.addColorStop(1, U.rgba('#ffffff', s.stabilized ? 0.85 : 0.95));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = U.rgba('#ffd4f0', 0.78);
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.restore();
        }

        // Glowing unstable heart
        ctx.fillStyle = s.stabilized ? '#d8fff4' : '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5.2 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // 3. Crackling interference arcs to nearby disturbed beams
        if (!s.stabilized && s.disturbing) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const seg of beamSegments) {
            if (!seg.disturbed) continue;
            const d = U.pointToSegmentDistance(s.x, s.y, seg.x1, seg.y1, seg.x2, seg.y2);
            if (d > s.auraRadius) continue;
            // Closest point on segment
            const sx = seg.x2 - seg.x1;
            const sy = seg.y2 - seg.y1;
            const lenSq = sx * sx + sy * sy || 1;
            const t = U.clamp(((s.x - seg.x1) * sx + (s.y - seg.y1) * sy) / lenSq, 0, 1);
            const cx = seg.x1 + t * sx;
            const cy = seg.y1 + t * sy;
            const mx = (s.x + cx) * 0.5 + Math.sin(time * 24 + t * 8) * 10;
            const my = (s.y + cy) * 0.5 + Math.cos(time * 22 + t * 8) * 10;

            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(mx, my);
            ctx.lineTo(cx, cy);
            ctx.strokeStyle = 'rgba(255, 102, 196, 0.85)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Micro label above shard
        ctx.font = '700 8.5px "Cascadia Code", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = s.stabilized ? 'rgba(130, 255, 220, 0.92)' : 'rgba(255, 130, 210, 0.94)';
        ctx.fillText(s.stabilized ? 'STABILIZED' : 'RESONANT SHARD', s.x, s.y - s.coreRadius - 10);
      }

      ctx.restore();
    }
  }

  global.ShardSystem = ShardSystem;
})(window);

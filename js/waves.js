/**
 * Geode Interferometer — Phase III: Energy Wave System.
 * Simulates glowing harmonic wave packets and velocity-aligned moving light particles
 * flowing tightly inside the narrow carved floor channels of each chamber.
 */
(function (global) {
  'use strict';

  const U = global.GeodeUtils;

  class WaveSystem {
    constructor() {
      this.channelStates = []; // Per-channel metadata & energization state
      this.pulses = [];        // Macro wave packets traveling along narrow channels
      this.particles = [];     // High-speed glowing light particles with motion trails
      this.speedMultiplier = 1.0;
      this.maxParticles = 240;
      this.spawnClock = 0;
      this.chamberId = -1;
    }

    initChamber(chamber) {
      this.chamberId = chamber.id;
      this.pulses = [];
      this.particles = [];
      this.channelStates = chamber.channels.map((ch, idx) => {
        const p0 = { x: ch.from[0], y: ch.from[1] };
        const p1 = { x: ch.ctrl[0], y: ch.ctrl[1] };
        const p2 = { x: ch.to[0], y: ch.to[1] };
        const length = this.estimateBezierLength(p0, p1, p2);
        return {
          index: idx,
          id: ch.id || `W${idx + 1}`,
          p0,
          p1,
          p2,
          color: ch.color,
          length,
          energized: false,
          energyLevel: 0.25, // smooth lerped visual glow 0..1
          frequency: 14 + (idx % 4) * 3,
          waveSpeed: 0.22 + (idx % 3) * 0.04,
          phaseOffset: idx * 0.9,
          spawnAccum: 0,
          pulseAccum: 0.4 * (idx % 3),
        };
      });

      // Seed initial living wave packets and light particles so frame 1 is immediately vibrant
      for (const cs of this.channelStates) {
        const seedPulses = 2;
        for (let k = 0; k < seedPulses; k++) {
          this.pulses.push(this.createPulse(cs, (k + 0.15) / seedPulses, 0.72, false));
        }
        const seedParticles = 6;
        for (let p = 0; p < seedParticles; p++) {
          this.particles.push(this.createParticle(cs, p / seedParticles, 0.7));
        }
      }
    }

    estimateBezierLength(p0, p1, p2, samples = 12) {
      let len = 0;
      let prev = p0;
      for (let i = 1; i <= samples; i++) {
        const pt = U.quadPoint(p0, p1, p2, i / samples);
        len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
        prev = pt;
      }
      return Math.max(40, len);
    }

    getTangent(cs, t) {
      const mt = 1 - t;
      const tx = 2 * mt * (cs.p1.x - cs.p0.x) + 2 * t * (cs.p2.x - cs.p1.x);
      const ty = 2 * mt * (cs.p1.y - cs.p0.y) + 2 * t * (cs.p2.y - cs.p1.y);
      const mag = Math.hypot(tx, ty) || 1;
      return { tx: tx / mag, ty: ty / mag, nx: -ty / mag, ny: tx / mag };
    }

    createPulse(cs, t = 0, power = 1, isBurst = false) {
      return {
        chIndex: cs.index,
        t,
        speed: (cs.waveSpeed * (isBurst ? 1.75 : 1.0)) * (260 / cs.length),
        power,
        width: isBurst ? 0.16 : 0.12,
        amp: isBurst ? 5.6 : 3.8,
        color: isBurst ? '#ffffff' : cs.color,
        accent: cs.color,
        phase: Math.random() * Math.PI * 2,
        isBurst,
      };
    }

    createParticle(cs, t = 0, energy = 0.8) {
      const isReverse = false;
      return {
        chIndex: cs.index,
        t,
        speed: (0.28 + Math.random() * 0.28) * (240 / cs.length) * (isReverse ? -1 : 1),
        waveFreq: cs.frequency * (0.9 + Math.random() * 0.2),
        waveAmp: 1.5 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        r: 1.4 + Math.random() * 1.9,
        trailLen: 10 + Math.random() * 16,
        color: cs.color,
        alpha: 0.55 + energy * 0.45,
        energy,
      };
    }

    /**
     * Launch a synchronized high-energy harmonic wave burst down every channel.
     */
    emitBurst() {
      for (const cs of this.channelStates) {
        const boost = cs.energized ? 1.45 : 0.95;
        this.pulses.push(this.createPulse(cs, 0.0, boost, true));
        for (let i = 0; i < 4; i++) {
          if (this.particles.length < this.maxParticles) {
            const p = this.createParticle(cs, Math.min(0.08, i * 0.018), boost);
            p.speed *= 1.55;
            p.trailLen += 10;
            this.particles.push(p);
          }
        }
      }
      return this.channelStates.length;
    }

    /**
     * Determine which narrow wave channels are actively fed by live interferometer beams
     * or directly connected to energized crystal nodes.
     */
    syncWithBeams(nodes, beamSegments) {
      const nodeMap = new Map();
      for (const n of nodes) {
        nodeMap.set(`${Math.round(n.x)},${Math.round(n.y)}`, n);
      }

      for (const cs of this.channelStates) {
        let powered = false;

        // Check midpoint proximity to any live beam segment
        const mid = U.quadPoint(cs.p0, cs.p1, cs.p2, 0.5);
        for (const seg of beamSegments) {
          const d = U.pointToSegmentDistance(mid.x, mid.y, seg.x1, seg.y1, seg.x2, seg.y2);
          if (d < 22) {
            powered = true;
            break;
          }
        }

        // Also energize channels whose entry endpoint sits on an active emitter/node
        if (!powered) {
          const startNode = nodes.find((n) => U.dist(n.x, n.y, cs.p0.x, cs.p0.y) < 18);
          const endNode = nodes.find((n) => U.dist(n.x, n.y, cs.p2.x, cs.p2.y) < 18);
          if (startNode && (startNode.type === 'emitter' || startNode.energized) && endNode && endNode.energized) {
            powered = true;
          }
        }

        cs.energized = powered;
      }
    }

    /**
     * Find closest narrow channel within hover tolerance for Target Readout inspection.
     */
    hitTestChannel(wx, wy, threshold = 16) {
      let best = null;
      let bestDist = threshold;
      for (const cs of this.channelStates) {
        for (let i = 0; i <= 14; i++) {
          const pt = U.quadPoint(cs.p0, cs.p1, cs.p2, i / 14);
          const d = Math.hypot(wx - pt.x, wy - pt.y);
          if (d < bestDist) {
            bestDist = d;
            best = cs;
          }
        }
      }
      return best;
    }

    update(dt, nodes, onArrival) {
      const scaledDt = dt * this.speedMultiplier;
      this.spawnClock += scaledDt;

      // Update channel energy smoothing and spawn periodic pulses + particles
      for (const cs of this.channelStates) {
        const targetEnergy = cs.energized ? 1.0 : 0.32;
        cs.energyLevel += (targetEnergy - cs.energyLevel) * Math.min(1, dt * 4.5);

        const pulseInterval = cs.energized ? 0.95 : 2.15;
        cs.pulseAccum += scaledDt;
        if (cs.pulseAccum >= pulseInterval) {
          cs.pulseAccum = 0;
          if (this.pulses.length < 70) {
            this.pulses.push(this.createPulse(cs, 0, cs.energized ? 1.15 : 0.58, false));
          }
        }

        const particleRate = cs.energized ? 9.5 : 3.2; // particles per second per channel
        cs.spawnAccum += scaledDt * particleRate;
        while (cs.spawnAccum >= 1) {
          cs.spawnAccum -= 1;
          if (this.particles.length < this.maxParticles) {
            this.particles.push(this.createParticle(cs, 0, cs.energized ? 1.0 : 0.45));
          }
        }
      }

      // Advance macro wave pulses
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const pulse = this.pulses[i];
        const cs = this.channelStates[pulse.chIndex];
        if (!cs) {
          this.pulses.splice(i, 1);
          continue;
        }
        const boost = cs.energized ? 1.3 : 0.8;
        pulse.t += pulse.speed * boost * scaledDt;
        if (pulse.t >= 1.05) {
          if (onArrival && (pulse.isBurst || cs.energized)) {
            const destNode = nodes.find((n) => U.dist(n.x, n.y, cs.p2.x, cs.p2.y) < 20);
            if (destNode && destNode.type === 'splitter') {
              const splitCfg = U.getSplitConfig(destNode.splitMode);
              const radA = U.degToRad(destNode.angle - splitCfg.spread);
              const radB = U.degToRad(destNode.angle + splitCfg.spread);
              onArrival(cs.p2.x + Math.cos(radA) * 18, cs.p2.y + Math.sin(radA) * 18, '#38f6ff', pulse.isBurst ? 6 : 2);
              onArrival(cs.p2.x + Math.cos(radB) * 18, cs.p2.y + Math.sin(radB) * 18, '#bc72ff', pulse.isBurst ? 6 : 2);
            } else {
              onArrival(cs.p2.x, cs.p2.y, cs.color, pulse.isBurst ? 7 : 3);
            }
          }
          this.pulses.splice(i, 1);
        }
      }

      // Advance light particles racing through the narrow channels
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        const cs = this.channelStates[p.chIndex];
        if (!cs) {
          this.particles.splice(i, 1);
          continue;
        }
        const boost = cs.energized ? 1.38 : 0.72;
        p.t += p.speed * boost * scaledDt;
        if (p.t > 1.0 || p.t < 0.0) {
          this.particles.splice(i, 1);
        }
      }
    }

    getStats() {
      const activeChannels = this.channelStates.filter((c) => c.energized).length;
      return {
        totalChannels: this.channelStates.length,
        activeChannels,
        pulses: this.pulses.length,
        particles: this.particles.length,
        totalEntities: this.pulses.length + this.particles.length,
      };
    }

    /**
     * Render glowing energy waves, narrow channel confinement rim glow,
     * wave packets, and velocity-aligned moving light particles.
     */
    render(ctx, time, highlight, hoverChannelId) {
      if (!highlight && this.pulses.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Base channel glowing wave ribbons inside the narrow recessed trenches
      for (const cs of this.channelStates) {
        const hovered = cs.id === hoverChannelId;
        const e = cs.energyLevel * (hovered ? 1.45 : highlight ? 1.0 : 0.5);
        const pulse = 0.78 + 0.22 * Math.sin(time * (cs.energized ? 5.2 : 2.2) + cs.phaseOffset);

        // Confinement edge glow hugging the narrow channel wall
        ctx.beginPath();
        ctx.moveTo(cs.p0.x, cs.p0.y);
        ctx.quadraticCurveTo(cs.p1.x, cs.p1.y, cs.p2.x, cs.p2.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = hovered ? 16 : cs.energized ? 12 : 9;
        ctx.strokeStyle = U.rgba(cs.color, (cs.energized ? 0.18 : 0.08) * e * pulse);
        ctx.stroke();

        // Dual counter-phased glowing sine lines tracing inside the narrow trench
        const ribbons = cs.energized ? 2 : 1;
        for (let rIdx = 0; rIdx < ribbons; rIdx++) {
          ctx.beginPath();
          const steps = Math.max(20, Math.floor(cs.length / 8));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const pt = U.quadPoint(cs.p0, cs.p1, cs.p2, t);
            const tan = this.getTangent(cs, t);
            const env = Math.sin(t * Math.PI);
            const amp = (cs.energized ? 3.8 : 2.1) * Math.min(1, env * 2.4);
            const dir = rIdx === 0 ? 1 : -1;
            const w = Math.sin(t * cs.frequency - time * (cs.energized ? 7.2 : 3.4) * this.speedMultiplier + cs.phaseOffset) * amp * dir;
            const px = pt.x + tan.nx * w;
            const py = pt.y + tan.ny * w;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.lineWidth = cs.energized ? (rIdx === 0 ? 2.1 : 1.35) : 1.25;
          ctx.strokeStyle = U.rgba(rIdx === 0 ? cs.color : '#e2fbff', (cs.energized ? 0.62 : 0.3) * e * pulse);
          ctx.stroke();
        }
      }

      // 2. Macro traveling wave packets inside each narrow channel
      for (const packet of this.pulses) {
        const cs = this.channelStates[packet.chIndex];
        if (!cs) continue;
        const tStart = Math.max(0, packet.t - packet.width);
        const tEnd = Math.min(1, packet.t);
        if (tEnd <= tStart + 0.005) continue;

        const segs = 12;
        // Soft glowing envelope
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const t = tStart + (tEnd - tStart) * u;
          const pt = U.quadPoint(cs.p0, cs.p1, cs.p2, t);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineCap = 'round';
        ctx.lineWidth = packet.isBurst ? 11 : 7.5;
        ctx.strokeStyle = U.rgba(packet.accent, packet.isBurst ? 0.42 : 0.24);
        ctx.stroke();

        // Bright cresting sine packet core
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const t = tStart + (tEnd - tStart) * u;
          const pt = U.quadPoint(cs.p0, cs.p1, cs.p2, t);
          const tan = this.getTangent(cs, t);
          const env = Math.sin(u * Math.PI);
          const w = Math.sin(u * Math.PI * 3 + packet.phase - time * 10) * packet.amp * env;
          const px = pt.x + tan.nx * w;
          const py = pt.y + tan.ny * w;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineWidth = packet.isBurst ? 2.8 : 2.0;
        ctx.strokeStyle = packet.isBurst ? 'rgba(255,255,255,0.92)' : U.rgba('#e9ffff', 0.8);
        ctx.stroke();

        // Bright leading wave head glow
        if (packet.t > 0 && packet.t < 1) {
          const head = U.quadPoint(cs.p0, cs.p1, cs.p2, packet.t);
          const r = packet.isBurst ? 16 : 10;
          const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, r);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          g.addColorStop(0.35, U.rgba(packet.accent, 0.78));
          g.addColorStop(1, U.rgba(packet.accent, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Velocity-aligned moving light particles streaking down the narrow wave channels
      for (const p of this.particles) {
        const cs = this.channelStates[p.chIndex];
        if (!cs) continue;
        const fade = Math.min(1, p.t * 8) * Math.min(1, (1 - p.t) * 8);
        if (fade <= 0.02) continue;

        const pt = U.quadPoint(cs.p0, cs.p1, cs.p2, p.t);
        const tan = this.getTangent(cs, p.t);
        const env = Math.sin(p.t * Math.PI);
        const osc = Math.sin(p.t * p.waveFreq - time * 6.5 * this.speedMultiplier + p.phase) * p.waveAmp * Math.min(1, env * 2.2);
        const px = pt.x + tan.nx * osc;
        const py = pt.y + tan.ny * osc;

        // Motion trail tail aligned behind channel tangent
        const tailX = px - tan.tx * p.trailLen * (cs.energized ? 1.25 : 0.75);
        const tailY = py - tan.ty * p.trailLen * (cs.energized ? 1.25 : 0.75);
        const tGrad = ctx.createLinearGradient(tailX, tailY, px, py);
        tGrad.addColorStop(0, U.rgba(p.color, 0));
        tGrad.addColorStop(1, U.rgba(p.color, p.alpha * fade * (cs.energized ? 0.92 : 0.48)));
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(px, py);
        ctx.strokeStyle = tGrad;
        ctx.lineWidth = p.r * 1.15;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Crisp glowing particle head
        const headGrad = ctx.createRadialGradient(px, py, 0, px, py, p.r * 3.1);
        headGrad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * fade})`);
        headGrad.addColorStop(0.4, U.rgba(p.color, p.alpha * fade * 0.8));
        headGrad.addColorStop(1, U.rgba(p.color, 0));
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Crisp channel ID markers (W1, W2...)
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '600 9px "Cascadia Code", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const cs of this.channelStates) {
        const hovered = cs.id === hoverChannelId;
        const mid = U.quadPoint(cs.p0, cs.p1, cs.p2, 0.5);
        ctx.fillStyle = hovered ? 'rgba(18, 36, 68, 0.92)' : 'rgba(8, 14, 30, 0.72)';
        ctx.fillRect(mid.x - 12, mid.y + 9, 24, 12);
        if (hovered || cs.energized) {
          ctx.strokeStyle = U.rgba(cs.color, hovered ? 0.9 : 0.45);
          ctx.lineWidth = 0.8;
          ctx.strokeRect(mid.x - 12, mid.y + 9, 24, 12);
        }
        ctx.fillStyle = U.rgba(cs.color, hovered || cs.energized ? 0.95 : 0.65);
        ctx.fillText(cs.id, mid.x, mid.y + 15);
      }

      ctx.restore();
    }
  }

  global.WaveSystem = WaveSystem;
})(window);

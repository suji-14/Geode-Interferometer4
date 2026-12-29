/**
 * Geode Interferometer — Phase VI: Wave Interference System.
 * Simulates two opposing waves traveling from opposite ends of narrow channels.
 * When waves meet with opposite phase (180° delta), destructive interference
 * cancels their amplitudes to zero at a dark null node; when in phase (0° delta),
 * constructive interference doubles their crest amplitude and blooms brightly.
 */
(function (global) {
  'use strict';

  const U = global.GeodeUtils;

  function phaseDeltaDeg(a, b) {
    const diff = Math.abs(U.angleDiff(U.degToRad(a || 0), U.degToRad(b || 0)) * (180 / Math.PI));
    return Math.round(diff);
  }

  /**
   * Compute superposition result for two waves with phases (degA, degB).
   * Returns mode ('constructive' | 'destructive' | 'partial') and net amplitude factor (0..2).
   */
  function computeSuperposition(phaseA, phaseB) {
    const delta = phaseDeltaDeg(phaseA, phaseB);
    const rad = U.degToRad(delta);
    // |e^(i*0) + e^(i*delta)| = sqrt(2 + 2 cos(delta))
    const factor = Math.sqrt(Math.max(0, 2 + 2 * Math.cos(rad)));
    if (factor < 0.35) {
      return { mode: 'destructive', factor, delta, label: 'CANCELLED' };
    }
    if (factor > 1.65) {
      return { mode: 'constructive', factor, delta, label: 'AMPLIFIED' };
    }
    return { mode: 'partial', factor, delta, label: 'PARTIAL' };
  }

  class InterferenceSystem {
    constructor() {
      this.pairs = [];        // Dual-wave opposing channel pairs
      this.flashEvents = [];  // Expanding ring effects when two waves meet
    }

    initChamber(chamber) {
      this.pairs = [];
      this.flashEvents = [];
      for (let i = 0; i < chamber.channels.length; i++) {
        const ch = chamber.channels[i];
        if (!ch.dualWave) continue;
        this.pairs.push({
          channelId: ch.id || `W${i + 1}`,
          p0: { x: ch.from[0], y: ch.from[1] },
          p1: { x: ch.ctrl[0], y: ch.ctrl[1] },
          p2: { x: ch.to[0], y: ch.to[1] },
          colorA: ch.colorA || ch.color || '#38f6ff',
          colorB: ch.colorB || '#ff5c8a',
          phaseA: ch.phaseA !== undefined ? ch.phaseA : 0,
          phaseB: ch.phaseB !== undefined ? ch.phaseB : 180,
          meetingT: 0.5,
          waveT: 0.1, // Animated wave front progress 0 -> 1
          speed: 0.38,
          superposition: computeSuperposition(
            ch.phaseA !== undefined ? ch.phaseA : 0,
            ch.phaseB !== undefined ? ch.phaseB : 180
          ),
          didCollide: false,
          cancelFlash: 0,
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
     * Sync each dual-wave channel pair's phases with the live crystal emitters
     * sitting at its start (p0) and end (p2) endpoints.
     */
    syncWithNodes(nodes) {
      for (const pair of this.pairs) {
        const nodeA = nodes.find((n) => U.dist(n.x, n.y, pair.p0.x, pair.p0.y) < 28);
        const nodeB = nodes.find((n) => U.dist(n.x, n.y, pair.p2.x, pair.p2.y) < 28);
        if (nodeA && nodeA.phase !== undefined) pair.phaseA = nodeA.phase;
        if (nodeB && nodeB.phase !== undefined) pair.phaseB = nodeB.phase;
        pair.superposition = computeSuperposition(pair.phaseA, pair.phaseB);
      }
    }

    update(dt, speedMult = 1.0, onMeet = null) {
      const sDt = dt * speedMult;

      for (const pair of this.pairs) {
        const prev = pair.waveT;
        pair.waveT += pair.speed * sDt;

        // Detect exact moment opposing wave fronts collide at meetingT (0.5)
        if (prev < pair.meetingT && pair.waveT >= pair.meetingT) {
          pair.didCollide = true;
          pair.cancelFlash = 1.0;
          const mid = U.quadPoint(pair.p0, pair.p1, pair.p2, pair.meetingT);
          this.flashEvents.push({
            x: mid.x,
            y: mid.y,
            mode: pair.superposition.mode,
            color:
              pair.superposition.mode === 'destructive'
                ? '#ff5c8a'
                : pair.superposition.mode === 'constructive'
                  ? '#fff0a6'
                  : '#9adfff',
            life: 0.72,
            maxLife: 0.72,
          });
          if (onMeet) onMeet(mid.x, mid.y, pair.superposition);
        }

        if (pair.cancelFlash > 0) {
          pair.cancelFlash = Math.max(0, pair.cancelFlash - dt * 1.6);
        }

        if (pair.waveT >= 1.0) {
          pair.waveT = 0.0;
          pair.didCollide = false;
        }
      }

      for (let i = this.flashEvents.length - 1; i >= 0; i--) {
        const fe = this.flashEvents[i];
        fe.life -= dt;
        if (fe.life <= 0) this.flashEvents.splice(i, 1);
      }
    }

    getPairForChannel(channelId) {
      return this.pairs.find((p) => p.channelId === channelId) || null;
    }

    getStats(beamCrossings = []) {
      let destructive = this.pairs.filter((p) => p.superposition.mode === 'destructive').length;
      let constructive = this.pairs.filter((p) => p.superposition.mode === 'constructive').length;
      for (const c of beamCrossings) {
        if (c.mode === 'destructive') destructive++;
        else if (c.mode === 'constructive') constructive++;
      }
      return { destructive, constructive, dualChannels: this.pairs.length };
    }

    /**
     * Render opposing waves traveling from both ends inside narrow dual-wave channels,
     * showing clear flat-line destructive cancellation (⊘) or doubled constructive boost (⊕).
     */
    render(ctx, time, speedMult = 1.0) {
      if (this.pairs.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const pair of this.pairs) {
        const isCancel = pair.superposition.mode === 'destructive';
        const isBoost = pair.superposition.mode === 'constructive';
        const mid = U.quadPoint(pair.p0, pair.p1, pair.p2, pair.meetingT);
        const samples = 48;

        // 1. Draw Wave A (left -> right) and Wave B (right -> left) meeting inside channel
        const waveFront = pair.waveT;
        const distFromMid = Math.abs(waveFront - 0.5);
        const meetZone = 0.14;

        // Wave A waveform (0 -> 0.5)
        ctx.beginPath();
        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const t = u * (isCancel ? 0.52 : 0.96);
          const pt = U.quadPoint(pair.p0, pair.p1, pair.p2, t);
          const tan = this.getTangent(pair.p0, pair.p1, pair.p2, t);
          const wA = Math.sin(t * 26 - time * 8 * speedMult + U.degToRad(pair.phaseA)) * 5.2;
          const wB = Math.sin((1 - t) * 26 - time * 8 * speedMult + U.degToRad(pair.phaseB)) * 5.2;

          // Fade smoothly to net superposition around the meeting zone
          let amp;
          if (t < 0.36) {
            amp = wA;
          } else if (t <= 0.64) {
            const blend = (t - 0.36) / 0.28;
            const superPos = wA + wB;
            amp = isCancel
              ? U.lerp(wA, 0, Math.sin(blend * Math.PI))
              : U.lerp(wA, superPos * 0.72, Math.sin(blend * Math.PI));
          } else {
            amp = isCancel ? 0 : (wA + wB) * 0.55;
          }
          const px = pt.x + tan.nx * amp;
          const py = pt.y + tan.ny * amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = U.rgba(pair.colorA, isCancel ? 0.72 : 0.85);
        ctx.lineWidth = isBoost ? 2.6 : 1.9;
        ctx.stroke();

        // Wave B waveform (1 -> 0.5) with phase color cue
        ctx.beginPath();
        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const t = 1 - u * (isCancel ? 0.52 : 0.96);
          const pt = U.quadPoint(pair.p0, pair.p1, pair.p2, t);
          const tan = this.getTangent(pair.p0, pair.p1, pair.p2, t);
          const wB = Math.sin((1 - t) * 26 - time * 8 * speedMult + U.degToRad(pair.phaseB)) * 5.2;
          const wA = Math.sin(t * 26 - time * 8 * speedMult + U.degToRad(pair.phaseA)) * 5.2;

          let amp;
          if (t > 0.64) {
            amp = wB;
          } else if (t >= 0.36) {
            const blend = (0.64 - t) / 0.28;
            const superPos = wA + wB;
            amp = isCancel
              ? U.lerp(wB, 0, Math.sin(blend * Math.PI))
              : U.lerp(wB, superPos * 0.72, Math.sin(blend * Math.PI));
          } else {
            amp = isCancel ? 0 : (wA + wB) * 0.55;
          }
          const px = pt.x + tan.nx * amp;
          const py = pt.y + tan.ny * amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = U.rgba(pair.colorB, isCancel ? 0.72 : 0.85);
        ctx.lineWidth = isBoost ? 2.6 : 1.9;
        ctx.stroke();

        // 2. Traveling opposing wave packet orbs rushing toward the channel midpoint
        const tOrbA = waveFront;
        const tOrbB = 1 - waveFront;
        const fadeAfterCancel = isCancel && waveFront > 0.5 ? Math.max(0, 1 - (waveFront - 0.5) / 0.08) : 1;

        if (fadeAfterCancel > 0.05) {
          const pA = U.quadPoint(pair.p0, pair.p1, pair.p2, tOrbA);
          const gA = ctx.createRadialGradient(pA.x, pA.y, 0, pA.x, pA.y, 13);
          gA.addColorStop(0, `rgba(255,255,255,${0.92 * fadeAfterCancel})`);
          gA.addColorStop(0.4, U.rgba(pair.colorA, 0.8 * fadeAfterCancel));
          gA.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gA;
          ctx.beginPath();
          ctx.arc(pA.x, pA.y, 13, 0, Math.PI * 2);
          ctx.fill();

          const pB = U.quadPoint(pair.p0, pair.p1, pair.p2, tOrbB);
          const gB = ctx.createRadialGradient(pB.x, pB.y, 0, pB.x, pB.y, 13);
          gB.addColorStop(0, `rgba(255,255,255,${0.92 * fadeAfterCancel})`);
          gB.addColorStop(0.4, U.rgba(pair.colorB, 0.8 * fadeAfterCancel));
          gB.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gB;
          ctx.beginPath();
          ctx.arc(pB.x, pB.y, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. Standing interference node marker at the meeting point (t = 0.5)
        const pulse = 0.78 + 0.22 * Math.sin(time * (isCancel ? 4.5 : 7.5));
        if (isCancel) {
          // Flatline null cancellation marker (dark void circle + rose warning rim)
          ctx.globalCompositeOperation = 'source-over';
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, 16 + pair.cancelFlash * 8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(7, 8, 18, 0.88)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = U.rgba('#ff5c8a', 0.65 + 0.28 * pulse);
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = time * 14;
          ctx.stroke();
          ctx.setLineDash([]);

          // Cancellation slash / flat zero symbol (⊘)
          ctx.beginPath();
          ctx.moveTo(mid.x - 8, mid.y);
          ctx.lineTo(mid.x + 8, mid.y);
          ctx.moveTo(mid.x - 5.5, mid.y + 5.5);
          ctx.lineTo(mid.x + 5.5, mid.y - 5.5);
          ctx.strokeStyle = U.rgba('#ff94b4', 0.92);
          ctx.lineWidth = 1.9;
          ctx.stroke();

          ctx.font = '700 9px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255, 135, 170, 0.92)';
          ctx.fillText('CANCEL · 180°', mid.x, mid.y - 23);
          ctx.globalCompositeOperation = 'lighter';
        } else if (isBoost) {
          // Constructive standing-wave antinode bloom (⊕)
          const r = (24 + pair.cancelFlash * 12) * pulse;
          const g = ctx.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, r * 1.4);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          g.addColorStop(0.35, 'rgba(255, 232, 138, 0.78)');
          g.addColorStop(0.7, 'rgba(72, 255, 189, 0.32)');
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, r * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalCompositeOperation = 'source-over';
          ctx.font = '700 9px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(130, 255, 206, 0.94)';
          ctx.fillText('BOOST · 0°', mid.x, mid.y - 23);
          ctx.globalCompositeOperation = 'lighter';
        }

        // Subtle pulse hint when orbs are close
        if (distFromMid < meetZone && isCancel) {
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, 12 + (meetZone - distFromMid) * 90, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba('#ff5c8a', 0.32);
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // 4. Expanding collision flash rings
      for (const fe of this.flashEvents) {
        const t = 1 - fe.life / fe.maxLife;
        ctx.beginPath();
        ctx.arc(fe.x, fe.y, 10 + t * 42, 0, Math.PI * 2);
        ctx.strokeStyle = U.rgba(fe.color, (1 - t) * (fe.mode === 'destructive' ? 0.55 : 0.85));
        ctx.lineWidth = fe.mode === 'destructive' ? 1.8 : 2.6;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  global.InterferenceSystem = InterferenceSystem;
  global.computeSuperposition = computeSuperposition;
  global.phaseDeltaDeg = phaseDeltaDeg;
})(window);

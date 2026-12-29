/**
 * HTML5 Canvas 2D renderer for Geode Interferometer.
 * Uses an offscreen cached static cave layer for crisp 60 FPS subterranean visuals,
 * layered additive crystal glow, faceted quartz clusters, animated ley-line channels,
 * standing-wave interferometer beams, and drifting bioluminescent dust motes.
 */
(function (global) {
  'use strict';

  const { WORLD_W, WORLD_H, COLOR_MAP } = global.GeodeLevels;
  const U = global.GeodeUtils;

  class CaveRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.staticCanvas = document.createElement('canvas');
      this.staticCtx = this.staticCanvas.getContext('2d');

      this.dpr = 1;
      this.width = 1280;
      this.height = 720;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this.cachedChamberId = -1;
      this.motes = [];
      this.sparks = [];
      this.initMotes(75);
    }

    initMotes(count) {
      const rand = U.mulberry32(9001);
      this.motes = [];
      const colors = [COLOR_MAP.cyan, COLOR_MAP.violet, COLOR_MAP.amber, COLOR_MAP.emerald];
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: rand() * WORLD_W,
          y: rand() * WORLD_H,
          vx: (rand() - 0.5) * 14,
          vy: -6 - rand() * 14,
          r: 1.0 + rand() * 2.4,
          phase: rand() * Math.PI * 2,
          color: colors[Math.floor(rand() * colors.length)],
          alpha: 0.25 + rand() * 0.55,
        });
      }
    }

    spawnSparks(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 110;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          color,
          r: 1.2 + Math.random() * 2.2,
        });
      }
    }

    updateParticles(dt) {
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -20) {
          m.y = WORLD_H + 15;
          m.x = Math.random() * WORLD_W;
        }
        if (m.x < -20) m.x = WORLD_W + 15;
        if (m.x > WORLD_W + 20) m.x = -15;
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);

      const scaleX = this.width / WORLD_W;
      const scaleY = this.height / WORLD_H;
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = (this.width - WORLD_W * this.scale) * 0.5;
      this.offsetY = (this.height - WORLD_H * this.scale) * 0.5;

      this.staticCanvas.width = Math.round(WORLD_W * this.dpr);
      this.staticCanvas.height = Math.round(WORLD_H * this.dpr);
      this.cachedChamberId = -1;
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale,
      };
    }

    buildStaticCave(chamber) {
      const ctx = this.staticCtx;
      const pal = chamber.palette;
      const rand = U.mulberry32(chamber.seed + 77);

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);

      // Base abyssal background
      const bgGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 40, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.62);
      bgGrad.addColorStop(0, pal.rockMid);
      bgGrad.addColorStop(0.58, pal.rockOuter);
      bgGrad.addColorStop(1, pal.voidBg);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Outer terraced basalt ridges (gives depth around the cavern rim)
      for (let layer = 3; layer >= 1; layer--) {
        const expand = layer * 28;
        ctx.beginPath();
        chamber.contour.forEach((p, idx) => {
          const dx = p.x - WORLD_W * 0.5;
          const dy = p.y - WORLD_H * 0.5;
          const len = Math.hypot(dx, dy) || 1;
          const px = p.x + (dx / len) * expand;
          const py = p.y + (dy / len) * expand;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = layer === 3 ? '#070a18' : layer === 2 ? '#0b1024' : '#101730';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = U.rgba(pal.rimGlow, 0.06 + (3 - layer) * 0.04);
        ctx.stroke();
      }

      // Main cavern rock cliff bevel shadow
      ctx.save();
      this.traceContour(ctx, chamber.contour);
      ctx.clip();

      // Floor gradient
      const floorGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 40, WORLD_W * 0.5, WORLD_H * 0.5, 560);
      floorGrad.addColorStop(0, pal.floorCenter);
      floorGrad.addColorStop(0.68, pal.floorEdge);
      floorGrad.addColorStop(1, '#070a16');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Subtle crystalline hexagonal floor strata grid (interferometer astrolabe feel)
      ctx.save();
      ctx.strokeStyle = U.rgba(pal.rimGlow, 0.055);
      ctx.lineWidth = 1;
      for (let r = 80; r <= 520; r += 85) {
        ctx.beginPath();
        ctx.arc(WORLD_W * 0.5, WORLD_H * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Subtle radial guide lines
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(WORLD_W * 0.5 + Math.cos(a) * 65, WORLD_H * 0.5 + Math.sin(a) * 65);
        ctx.lineTo(WORLD_W * 0.5 + Math.cos(a) * 580, WORLD_H * 0.5 + Math.sin(a) * 580);
        ctx.stroke();
      }
      ctx.restore();

      // Rock floor cracks & faceted basalt plates
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 28; i++) {
        let cx = 140 + rand() * (WORLD_W - 280);
        let cy = 90 + rand() * (WORLD_H - 180);
        const segs = 3 + Math.floor(rand() * 4);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < segs; s++) {
          cx += (rand() - 0.5) * 70;
          cy += (rand() - 0.5) * 55;
          ctx.lineTo(cx, cy);
        }
        ctx.strokeStyle = `rgba(3, 6, 15, ${0.28 + rand() * 0.25})`;
        ctx.stroke();
      }

      // Mineral dust speckles & faint embedded quartz flecks
      for (let i = 0; i < 260; i++) {
        const x = rand() * WORLD_W;
        const y = rand() * WORLD_H;
        const r = 0.7 + rand() * 1.9;
        const bright = rand() > 0.85;
        ctx.fillStyle = bright ? U.rgba(pal.channelGlow, 0.28) : `rgba(180, 215, 255, ${0.03 + rand() * 0.05})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carved floor energy channel trenches (base dark groove + inner mineral tint)
      for (const ch of chamber.channels) {
        ctx.beginPath();
        ctx.moveTo(ch.from[0], ch.from[1]);
        ctx.quadraticCurveTo(ch.ctrl[0], ch.ctrl[1], ch.to[0], ch.to[1]);
        ctx.lineCap = 'round';
        ctx.lineWidth = 15;
        ctx.strokeStyle = 'rgba(2, 5, 14, 0.72)';
        ctx.stroke();

        ctx.lineWidth = 7;
        ctx.strokeStyle = pal.channelBase;
        ctx.stroke();

        ctx.lineWidth = 2;
        ctx.strokeStyle = U.rgba(ch.color, 0.28);
        ctx.stroke();
      }

      // Inner cavern wall shadow for deep 3D geode recess
      ctx.save();
      this.traceContour(ctx, chamber.contour);
      ctx.lineWidth = 46;
      ctx.strokeStyle = 'rgba(2, 4, 12, 0.62)';
      ctx.stroke();
      ctx.lineWidth = 18;
      ctx.strokeStyle = 'rgba(2, 4, 12, 0.85)';
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // end clip

      // Glowing crystalline rim bevel along the cavern wall edge
      this.traceContour(ctx, chamber.contour);
      ctx.lineWidth = 4;
      ctx.strokeStyle = U.rgba(pal.rimGlow, 0.34);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = U.rgba('#b5f3ff', 0.28);
      ctx.stroke();

      // Basalt stalagmite pillars inside the cavern
      for (const p of chamber.pillars) {
        this.drawPillar(ctx, p.x, p.y, p.r, pal.rimGlow, rand);
      }

      // Rune pedestals underneath interactive node positions
      for (const node of chamber.nodes) {
        this.drawPedestal(ctx, node.x, node.y, node.type === 'collector' ? 34 : 29, node.color, false);
      }

      ctx.restore();
      this.cachedChamberId = chamber.id;
    }

    traceContour(ctx, pts) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const next = pts[(i + 1) % pts.length];
        const mx = (p.x + next.x) * 0.5;
        const my = (p.y + next.y) * 0.5;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(p.x, p.y, mx, my);
      }
      ctx.closePath();
    }

    drawPillar(ctx, x, y, r, rimColor, rand) {
      // Soft drop shadow
      const sh = ctx.createRadialGradient(x + 6, y + 10, r * 0.3, x + 6, y + 10, r * 1.9);
      sh.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(x + 6, y + 10, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Jagged rock polygon
      const sides = 9;
      const outer = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const jr = r * (0.86 + rand() * 0.28);
        outer.push({ x: x + Math.cos(a) * jr, y: y + Math.sin(a) * jr });
      }
      ctx.beginPath();
      outer.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r * 1.25);
      grad.addColorStop(0, '#2a3758');
      grad.addColorStop(0.55, '#121a30');
      grad.addColorStop(1, '#070a16');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = U.rgba(rimColor, 0.3);
      ctx.stroke();

      // Top ridge facets
      ctx.beginPath();
      for (let i = 0; i < sides; i += 2) {
        ctx.moveTo(x - 3, y - 4);
        ctx.lineTo(outer[i].x, outer[i].y);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(170, 215, 255, 0.18)';
      ctx.stroke();
    }

    drawPedestal(ctx, x, y, r, color, isEmptySocket) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(4, 7, 16, 0.72)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = U.rgba(color, isEmptySocket ? 0.35 : 0.42);
      ctx.setLineDash(isEmptySocket ? [5, 5] : []);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner brass/quartz ring notches
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
        ctx.lineTo(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1));
        ctx.strokeStyle = U.rgba('#cfefff', isEmptySocket ? 0.22 : 0.35);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    /**
     * Draw an individual hexagonal glowing quartz crystal shard.
     */
    drawCrystalShard(ctx, length, width, color, intensity = 1) {
      const tipX = length;
      const shoulderX = length * 0.68;
      const baseW = width * 0.52;

      // Dark outer silhouette & translucent body
      ctx.beginPath();
      ctx.moveTo(-length * 0.18, -baseW * 0.75);
      ctx.lineTo(shoulderX, -width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(shoulderX, width * 0.5);
      ctx.lineTo(-length * 0.18, baseW * 0.75);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(-length * 0.15, -width * 0.5, tipX, width * 0.5);
      bodyGrad.addColorStop(0, U.rgba(color, 0.45));
      bodyGrad.addColorStop(0.5, U.rgba(color, 0.85));
      bodyGrad.addColorStop(1, U.mixHex(color, '#ffffff', 0.65));
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Upper lit facet
      ctx.beginPath();
      ctx.moveTo(-length * 0.18, -baseW * 0.75);
      ctx.lineTo(shoulderX, -width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(length * 0.2, 0);
      ctx.closePath();
      ctx.fillStyle = U.rgba('#ffffff', 0.28 + 0.14 * intensity);
      ctx.fill();

      // Lower shadow facet
      ctx.beginPath();
      ctx.moveTo(-length * 0.18, baseW * 0.75);
      ctx.lineTo(shoulderX, width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(length * 0.2, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(5, 8, 22, 0.28)';
      ctx.fill();

      // Crisp specular ridge edge
      ctx.beginPath();
      ctx.moveTo(-length * 0.1, 0);
      ctx.lineTo(tipX, 0);
      ctx.strokeStyle = U.rgba('#ffffff', 0.6 + 0.25 * intensity);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Outline
      ctx.beginPath();
      ctx.moveTo(-length * 0.18, -baseW * 0.75);
      ctx.lineTo(shoulderX, -width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(shoulderX, width * 0.5);
      ctx.lineTo(-length * 0.18, baseW * 0.75);
      ctx.closePath();
      ctx.strokeStyle = U.rgba('#e8fbff', 0.52);
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    drawAmbientCluster(ctx, cluster, time) {
      const hex = COLOR_MAP[cluster.color] || COLOR_MAP.cyan;
      const pulse = 0.78 + 0.22 * Math.sin(time * 1.9 + cluster.x * 0.03 + cluster.y * 0.02);

      ctx.save();
      ctx.translate(cluster.x, cluster.y);
      ctx.rotate(cluster.angle);
      ctx.scale(cluster.scale, cluster.scale);

      // Soft ambient glow cast on cavern floor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(8, 0, 2, 8, 0, 58);
      glow.addColorStop(0, U.rgba(hex, 0.34 * pulse));
      glow.addColorStop(0.5, U.rgba(hex, 0.11 * pulse));
      glow.addColorStop(1, U.rgba(hex, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(8, 0, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dark rock mineral base
      ctx.fillStyle = '#0e1429';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Secondary side quartz spires
      const shards = [
        { rot: -0.58, len: 24, w: 10 },
        { rot: 0.54, len: 27, w: 11 },
        { rot: -0.22, len: 33, w: 13 },
        { rot: 0.24, len: 29, w: 12 },
        { rot: 0.0, len: 42, w: 15 },
      ];
      for (const s of shards) {
        ctx.save();
        ctx.rotate(s.rot);
        this.drawCrystalShard(ctx, s.len, s.w, hex, pulse);
        ctx.restore();
      }
      ctx.restore();
    }

    drawChannels(ctx, chamber, time, resonanceRatio, highlight) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const boost = highlight ? 1.45 : 0.72 + resonanceRatio * 0.6;

      for (let i = 0; i < chamber.channels.length; i++) {
        const ch = chamber.channels[i];
        const p0 = { x: ch.from[0], y: ch.from[1] };
        const p1 = { x: ch.ctrl[0], y: ch.ctrl[1] };
        const p2 = { x: ch.to[0], y: ch.to[1] };

        const pulse = 0.6 + 0.4 * Math.sin(time * 2.4 + i * 1.1);

        // Wide faint aura
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
        ctx.strokeStyle = U.rgba(ch.color, 0.12 * pulse * boost);
        ctx.lineWidth = highlight ? 16 : 11;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Crisp flowing magical filament
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
        ctx.strokeStyle = U.rgba(ch.color, (highlight ? 0.56 : 0.34) * pulse);
        ctx.lineWidth = highlight ? 3.2 : 2.1;
        ctx.setLineDash([12, 18]);
        ctx.lineDashOffset = -time * (36 + (i % 3) * 10);
        ctx.stroke();
        ctx.setLineDash([]);

        // Traveling luminous energy beads along the curved channel
        const beadCount = 3;
        for (let b = 0; b < beadCount; b++) {
          const t = (time * (0.22 + (i % 2) * 0.05) + b / beadCount + i * 0.17) % 1;
          const pt = U.quadPoint(p0, p1, p2, t);
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, highlight ? 12 : 8);
          g.addColorStop(0, U.rgba('#ffffff', 0.85));
          g.addColorStop(0.35, U.rgba(ch.color, 0.6 * boost));
          g.addColorStop(1, U.rgba(ch.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, highlight ? 12 : 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawBeams(ctx, segments, interferences, time) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const seg of segments) {
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const nx = -dy / len;
        const ny = dx / len;
        const ampScale = seg.power > 1.2 ? 1.45 : 1.0;

        // Outer diffuse light spill
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineCap = 'round';
        ctx.lineWidth = 22 * ampScale;
        ctx.strokeStyle = U.rgba(seg.color, 0.14);
        ctx.stroke();

        // Mid saturated energy beam
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineWidth = 8.5 * ampScale;
        ctx.strokeStyle = U.rgba(seg.color, 0.52);
        ctx.stroke();

        // Sinusoidal standing-wave interferometer ripple
        ctx.beginPath();
        const steps = Math.max(12, Math.floor(len / 9));
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const env = Math.sin(u * Math.PI);
          const wave =
            Math.sin(u * len * 0.09 - time * 8.5 + seg.phase) *
            (seg.power > 1.2 ? 5.6 : 3.2) *
            Math.min(1, env * 2.2);
          const px = seg.x1 + dx * u + nx * wave;
          const py = seg.y1 + dy * u + ny * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineWidth = seg.power > 1.2 ? 2.6 : 1.7;
        ctx.strokeStyle = U.rgba(seg.color, 0.72);
        ctx.stroke();

        // White-hot coherent core filament
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineWidth = 2.4 * ampScale;
        ctx.strokeStyle = U.rgba('#f2ffff', 0.92);
        ctx.stroke();

        // Photon pulse packet traveling along beam
        const pCount = Math.max(1, Math.floor(len / 180));
        for (let p = 0; p < pCount; p++) {
          const u = (time * 0.85 + p / pCount + seg.phase * 0.1) % 1;
          const px = seg.x1 + dx * u;
          const py = seg.y1 + dy * u;
          const pg = ctx.createRadialGradient(px, py, 0, px, py, 13 * ampScale);
          pg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
          pg.addColorStop(0.4, U.rgba(seg.color, 0.65));
          pg.addColorStop(1, U.rgba(seg.color, 0));
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 13 * ampScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // End impact spark halo (walls/pillars)
        if (seg.hitWall) {
          const hg = ctx.createRadialGradient(seg.x2, seg.y2, 0, seg.x2, seg.y2, 24);
          hg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
          hg.addColorStop(0.35, U.rgba(seg.color, 0.68));
          hg.addColorStop(1, U.rgba(seg.color, 0));
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, 24, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw constructive/harmonic interference nodes where beams cross
      for (const inter of interferences) {
        const pulse = 0.78 + 0.22 * Math.sin(time * 6.5 + inter.x * 0.05);
        const r = (24 + inter.strength * 14) * pulse;
        const g = ctx.createRadialGradient(inter.x, inter.y, 0, inter.x, inter.y, r * 1.9);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        g.addColorStop(0.28, U.rgba(inter.color, 0.78));
        g.addColorStop(0.65, U.rgba(inter.colorB, 0.3));
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(inter.x, inter.y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Expanding harmonic interference rings
        for (let k = 0; k < 2; k++) {
          const ringT = (time * 0.9 + k * 0.5) % 1;
          ctx.beginPath();
          ctx.arc(inter.x, inter.y, 8 + ringT * 36, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba('#ffffff', (1 - ringT) * 0.65);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawSockets(ctx, sockets, mode, hoverSocketIdx, time) {
      for (let i = 0; i < sockets.length; i++) {
        const s = sockets[i];
        if (s.occupiedBy) continue;
        const hovered = i === hoverSocketIdx;
        const pulse = 0.55 + 0.45 * Math.sin(time * 3 + i);
        const activePlace = mode === 'place';

        ctx.save();
        ctx.translate(s.x, s.y);

        ctx.beginPath();
        ctx.arc(0, 0, hovered ? 24 : 20, 0, Math.PI * 2);
        ctx.fillStyle = activePlace
          ? U.rgba(COLOR_MAP.cyan, hovered ? 0.22 : 0.08 * pulse)
          : 'rgba(10, 18, 36, 0.4)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = activePlace
          ? U.rgba(COLOR_MAP.cyan, hovered ? 0.95 : 0.45 + 0.25 * pulse)
          : U.rgba('#8ccbff', hovered ? 0.58 : 0.22);
        ctx.lineWidth = hovered ? 2 : 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Center diamond glyph
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 6);
        ctx.lineTo(-6, 0);
        ctx.closePath();
        ctx.strokeStyle = activePlace ? U.rgba('#c8ffff', hovered ? 0.95 : 0.55) : 'rgba(155, 200, 255, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
      }
    }

    drawNode(ctx, node, time, isSelected, isHovered) {
      const powered = node.type === 'emitter' || node.energized;
      const pulse = 0.8 + 0.2 * Math.sin(time * (powered ? 4.2 : 2.1) + node.x * 0.02);
      const rad = U.degToRad(node.visualAngle !== undefined ? node.visualAngle : node.angle);

      ctx.save();
      ctx.translate(node.x, node.y);

      // Floor light bloom cast by active crystal node
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = powered ? (node.type === 'collector' ? 88 : 68) : 44;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
      g.addColorStop(0, U.rgba(node.color, (powered ? 0.58 : 0.22) * pulse));
      g.addColorStop(0.45, U.rgba(node.color, (powered ? 0.2 : 0.08) * pulse));
      g.addColorStop(1, U.rgba(node.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Selection / hover reticle ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? U.rgba('#ffffff', 0.85) : U.rgba(node.color, 0.72);
        ctx.lineWidth = isSelected ? 2.2 : 1.6;
        ctx.setLineDash(isSelected ? [8, 5] : []);
        ctx.lineDashOffset = -time * 24;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (node.type === 'collector') {
        // Ornate target geode ring
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fillStyle = powered ? U.rgba(node.color, 0.26) : '#0c1327';
        ctx.fill();
        ctx.lineWidth = powered ? 2.8 : 1.8;
        ctx.strokeStyle = powered ? U.rgba('#e9ffff', 0.9) : U.rgba(node.color, 0.52);
        ctx.stroke();

        // Spinning internal crystal hex star
        ctx.save();
        ctx.rotate(time * (powered ? 1.1 : 0.25));
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i / 6) * Math.PI * 2);
          this.drawCrystalShard(ctx, powered ? 22 : 16, powered ? 9 : 7, node.color, powered ? 1.4 : 0.4);
          ctx.restore();
        }
        ctx.restore();

        // Luminous core heart
        const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, powered ? 14 : 9);
        cg.addColorStop(0, powered ? '#ffffff' : U.rgba(node.color, 0.6));
        cg.addColorStop(0.55, U.rgba(node.color, powered ? 0.9 : 0.35));
        cg.addColorStop(1, U.rgba(node.color, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, powered ? 14 : 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Directional crystal emitter / deflector / splitter / amplifier
        ctx.rotate(rad);

        // Dark socket cradle
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#0c1326';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = U.rgba(node.fixed ? '#a6d8ff' : '#d6a4ff', 0.4);
        ctx.stroke();

        if (node.type === 'emitter') {
          this.drawCrystalShard(ctx, 27, 15, node.color, 1.4);
          ctx.save();
          ctx.rotate(-0.52);
          this.drawCrystalShard(ctx, 18, 9, node.color, 1.0);
          ctx.restore();
          ctx.save();
          ctx.rotate(0.52);
          this.drawCrystalShard(ctx, 18, 9, node.color, 1.0);
          ctx.restore();
        } else if (node.type === 'splitter') {
          // Twin Y-shaped amethyst prism arms at ±45°
          ctx.save();
          ctx.rotate(-Math.PI / 4);
          this.drawCrystalShard(ctx, 26, 12, node.color, powered ? 1.35 : 0.55);
          ctx.restore();
          ctx.save();
          ctx.rotate(Math.PI / 4);
          this.drawCrystalShard(ctx, 26, 12, node.color, powered ? 1.35 : 0.55);
          ctx.restore();
          // Central diamond capstone
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(0, -10);
          ctx.lineTo(-11, 0);
          ctx.lineTo(0, 10);
          ctx.closePath();
          ctx.fillStyle = U.mixHex(node.color, '#ffffff', powered ? 0.55 : 0.25);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else if (node.type === 'amplifier') {
          // Gold citrine tri-blade resonator
          this.drawCrystalShard(ctx, 28, 13, node.color, powered ? 1.5 : 0.65);
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba('#fff2b0', powered ? 0.9 : 0.45);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.save();
          ctx.rotate(Math.PI);
          this.drawCrystalShard(ctx, 16, 10, node.color, powered ? 1.1 : 0.45);
          ctx.restore();
        } else {
          // Quartz deflector / mirror prism
          this.drawCrystalShard(ctx, 26, 14, node.color, powered ? 1.25 : 0.6);
          ctx.beginPath();
          ctx.moveTo(-10, -11);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-10, 11);
          ctx.strokeStyle = U.rgba('#d8f8ff', 0.65);
          ctx.lineWidth = 2.1;
          ctx.stroke();
        }

        // Subtle bright core glint
        ctx.fillStyle = powered ? '#ffffff' : U.rgba(node.color, 0.7);
        ctx.beginPath();
        ctx.arc(0, 0, powered ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawParticles(ctx, time) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const m of this.motes) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.2 + m.phase);
        const r = m.r * (0.9 + twinkle * 0.4);
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 3.5);
        g.addColorStop(0, U.rgba('#ffffff', m.alpha * twinkle * 0.65));
        g.addColorStop(0.35, U.rgba(m.color, m.alpha * twinkle * 0.55));
        g.addColorStop(1, U.rgba(m.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, r * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const s of this.sparks) {
        const a = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = U.rgba(s.color, a);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.5 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    render(state, time) {
      const { chamber, nodes, sockets, beamSegments, interferences, selectedId, hoverId, hoverSocketIdx, mode, showChannels, resonanceRatio } = state;

      if (this.cachedChamberId !== chamber.id) {
        this.buildStaticCave(chamber);
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Deep seamless outer background for wide/tall aspect ratios
      ctx.fillStyle = chamber.palette.voidBg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Transform into world logical space
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      // 1. Cached procedural cave terrain, cliff rim, shadows, stone cracks, and carved trenches
      ctx.drawImage(this.staticCanvas, 0, 0, WORLD_W, WORLD_H);

      // 2. Animated glowing ley-line energy channels embedded on the floor
      this.drawChannels(ctx, chamber, time, resonanceRatio, showChannels);

      // 3. Ambient cave wall quartz crystal clusters
      for (const cluster of chamber.ambientClusters) {
        this.drawAmbientCluster(ctx, cluster, time);
      }

      // 4. Empty placeable rune sockets
      this.drawSockets(ctx, sockets, mode, hoverSocketIdx, time);

      // 5. Live interferometer beams & crossing interference nodes
      this.drawBeams(ctx, beamSegments, interferences, time);

      // 6. Interactive crystal nodes
      for (const node of nodes) {
        this.drawNode(ctx, node, time, node.id === selectedId, node.id === hoverId);
      }

      // 7. Drifting bioluminescent spores & impact sparks
      this.drawParticles(ctx, time);

      // 8. Atmospheric edge vignette
      const vig = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.25, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.58);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(2, 3, 10, 0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      ctx.restore();
    }
  }

  global.CaveRenderer = CaveRenderer;
})(window);

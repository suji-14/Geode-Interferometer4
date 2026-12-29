/**
 * HTML5 Canvas 2D renderer for Geode Interferometer — Phase II.
 * Renders the crystal cave surround, explicit clear playing area frame,
 * toggleable tactical grid, animated wave channels, distinct crystal nodes,
 * stone & dampener barriers, live interferometer beams, and ambient motes.
 */
(function (global) {
  'use strict';

  const { WORLD_W, WORLD_H, PLAY_AREA, COLOR_MAP } = global.GeodeLevels;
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
      this.initMotes(68);
    }

    initMotes(count) {
      const rand = U.mulberry32(9001);
      this.motes = [];
      const colors = [COLOR_MAP.cyan, COLOR_MAP.violet, COLOR_MAP.amber, COLOR_MAP.emerald];
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: rand() * WORLD_W,
          y: rand() * WORLD_H,
          vx: (rand() - 0.5) * 12,
          vy: -5 - rand() * 12,
          r: 0.9 + rand() * 2.1,
          phase: rand() * Math.PI * 2,
          color: colors[Math.floor(rand() * colors.length)],
          alpha: 0.22 + rand() * 0.48,
        });
      }
    }

    spawnSparks(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 105;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.35 + Math.random() * 0.38,
          maxLife: 0.73,
          color,
          r: 1.2 + Math.random() * 2.0,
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

    traceChamferRect(ctx, area) {
      const { x, y, w, h, chamfer: c } = area;
      ctx.beginPath();
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + w - c, y);
      ctx.lineTo(x + w, y + c);
      ctx.lineTo(x + w, y + h - c);
      ctx.lineTo(x + w - c, y + h);
      ctx.lineTo(x + c, y + h);
      ctx.lineTo(x, y + h - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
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

    buildStaticCave(chamber) {
      const ctx = this.staticCtx;
      const pal = chamber.palette;
      const rand = U.mulberry32(chamber.seed + 77);

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);

      // Deep outer cave rock surround
      const bgGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 80, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.62);
      bgGrad.addColorStop(0, pal.rockMid);
      bgGrad.addColorStop(0.62, pal.rockOuter);
      bgGrad.addColorStop(1, pal.voidBg);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Subtle outer cavern ridge contour lines
      for (let layer = 2; layer >= 1; layer--) {
        const expand = layer * 24;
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
        ctx.fillStyle = layer === 2 ? 'rgba(5, 8, 18, 0.9)' : 'rgba(10, 16, 34, 0.8)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = U.rgba(pal.rimGlow, layer === 1 ? 0.16 : 0.08);
        ctx.stroke();
      }

      // Main cavern interior shadow recess
      ctx.save();
      this.traceContour(ctx, chamber.contour);
      ctx.clip();

      const outerFloor = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 60, WORLD_W * 0.5, WORLD_H * 0.5, 640);
      outerFloor.addColorStop(0, pal.rockMid);
      outerFloor.addColorStop(1, '#060914');
      ctx.fillStyle = outerFloor;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      ctx.restore();

      // Clear Framed Playing Area Surface (distinct lighter slate floor)
      ctx.save();
      this.traceChamferRect(ctx, PLAY_AREA);
      ctx.clip();

      const arenaGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 40, WORLD_W * 0.5, WORLD_H * 0.5, 580);
      arenaGrad.addColorStop(0, pal.floorCenter);
      arenaGrad.addColorStop(0.75, pal.floorEdge);
      arenaGrad.addColorStop(1, '#090e20');
      ctx.fillStyle = arenaGrad;
      ctx.fillRect(PLAY_AREA.x, PLAY_AREA.y, PLAY_AREA.w, PLAY_AREA.h);

      // Subtle concentric interferometer rings in center of playfield
      ctx.strokeStyle = U.rgba(pal.rimGlow, 0.06);
      ctx.lineWidth = 1;
      for (let r = 90; r <= 440; r += 88) {
        ctx.beginPath();
        ctx.arc(WORLD_W * 0.5, WORLD_H * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Subtle mineral cracks on the arena floor
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 20; i++) {
        let cx = PLAY_AREA.x + 60 + rand() * (PLAY_AREA.w - 120);
        let cy = PLAY_AREA.y + 45 + rand() * (PLAY_AREA.h - 90);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 3; s++) {
          cx += (rand() - 0.5) * 60;
          cy += (rand() - 0.5) * 48;
          ctx.lineTo(cx, cy);
        }
        ctx.strokeStyle = `rgba(3, 6, 15, ${0.22 + rand() * 0.18})`;
        ctx.stroke();
      }

      // Fine mineral flecks inside playing area
      for (let i = 0; i < 180; i++) {
        const x = PLAY_AREA.x + rand() * PLAY_AREA.w;
        const y = PLAY_AREA.y + rand() * PLAY_AREA.h;
        const bright = rand() > 0.88;
        ctx.fillStyle = bright
          ? U.rgba(pal.channelGlow, 0.22)
          : `rgba(180, 215, 255, ${0.025 + rand() * 0.04})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.7 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Recessed carved troughs for Wave Channels
      for (const ch of chamber.channels) {
        ctx.beginPath();
        ctx.moveTo(ch.from[0], ch.from[1]);
        ctx.quadraticCurveTo(ch.ctrl[0], ch.ctrl[1], ch.to[0], ch.to[1]);
        ctx.lineCap = 'round';
        ctx.lineWidth = 18;
        ctx.strokeStyle = 'rgba(2, 5, 14, 0.78)';
        ctx.stroke();

        ctx.lineWidth = 10;
        ctx.strokeStyle = pal.channelBase;
        ctx.stroke();

        ctx.lineWidth = 2;
        ctx.strokeStyle = U.rgba(ch.color, 0.3);
        ctx.stroke();
      }

      // Inner recessed shadow bevel along play area boundary
      this.traceChamferRect(ctx, PLAY_AREA);
      ctx.lineWidth = 24;
      ctx.strokeStyle = 'rgba(2, 5, 14, 0.5)';
      ctx.stroke();

      ctx.restore(); // end play area clip

      // Crisp Glowing Play Area Perimeter Border
      this.traceChamferRect(ctx, PLAY_AREA);
      ctx.lineWidth = 5;
      ctx.strokeStyle = U.rgba(pal.rimGlow, 0.22);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = U.rgba(pal.rimGlow, 0.65);
      ctx.stroke();

      // Etched scale tick marks along top & bottom edges of the playing area
      ctx.save();
      ctx.strokeStyle = U.rgba('#a8ecff', 0.25);
      ctx.lineWidth = 1;
      for (let x = PLAY_AREA.x + 80; x <= PLAY_AREA.x + PLAY_AREA.w - 80; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, PLAY_AREA.y);
        ctx.lineTo(x, PLAY_AREA.y + 8);
        ctx.moveTo(x, PLAY_AREA.y + PLAY_AREA.h);
        ctx.lineTo(x, PLAY_AREA.y + PLAY_AREA.h - 8);
        ctx.stroke();
      }
      for (let y = PLAY_AREA.y + 80; y <= PLAY_AREA.y + PLAY_AREA.h - 80; y += 80) {
        ctx.beginPath();
        ctx.moveTo(PLAY_AREA.x, y);
        ctx.lineTo(PLAY_AREA.x + 8, y);
        ctx.moveTo(PLAY_AREA.x + PLAY_AREA.w, y);
        ctx.lineTo(PLAY_AREA.x + PLAY_AREA.w - 8, y);
        ctx.stroke();
      }
      ctx.restore();

      // Small corner label embedded just outside top-left of play area
      ctx.save();
      ctx.font = '600 10px "Cascadia Code", ui-monospace, monospace';
      ctx.fillStyle = U.rgba('#a6dcf5', 0.55);
      ctx.fillText('PLAY AREA · 1064 × 576', PLAY_AREA.x + 54, PLAY_AREA.y - 10);
      ctx.restore();

      // Outer corner basalt pillars
      for (const p of chamber.pillars) {
        this.drawPillar(ctx, p.x, p.y, p.r, pal.rimGlow, rand);
      }

      // Pedestal mounts underneath crystal nodes
      for (const node of chamber.nodes) {
        this.drawPedestal(ctx, node);
      }

      ctx.restore();
      this.cachedChamberId = chamber.id;
    }

    drawTacticalGrid(ctx) {
      ctx.save();
      this.traceChamferRect(ctx, PLAY_AREA);
      ctx.clip();

      const step = 40;
      ctx.lineWidth = 1;
      for (let x = Math.ceil(PLAY_AREA.x / step) * step; x <= PLAY_AREA.x + PLAY_AREA.w; x += step) {
        const major = x % 160 === 0;
        ctx.strokeStyle = major ? 'rgba(92, 200, 255, 0.13)' : 'rgba(92, 200, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(x, PLAY_AREA.y);
        ctx.lineTo(x, PLAY_AREA.y + PLAY_AREA.h);
        ctx.stroke();
      }
      for (let y = Math.ceil(PLAY_AREA.y / step) * step; y <= PLAY_AREA.y + PLAY_AREA.h; y += step) {
        const major = y % 160 === 0;
        ctx.strokeStyle = major ? 'rgba(92, 200, 255, 0.13)' : 'rgba(92, 200, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(PLAY_AREA.x, y);
        ctx.lineTo(PLAY_AREA.x + PLAY_AREA.w, y);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawPillar(ctx, x, y, r, rimColor, rand) {
      const sh = ctx.createRadialGradient(x + 4, y + 6, r * 0.25, x + 4, y + 6, r * 1.8);
      sh.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
      sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(x + 4, y + 6, r * 1.8, 0, Math.PI * 2);
      ctx.fill();

      const sides = 8;
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const jr = r * (0.85 + rand() * 0.26);
        pts.push({ x: x + Math.cos(a) * jr, y: y + Math.sin(a) * jr });
      }
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r * 1.2);
      grad.addColorStop(0, '#2a3758');
      grad.addColorStop(0.55, '#121a30');
      grad.addColorStop(1, '#070a16');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = U.rgba(rimColor, 0.34);
      ctx.stroke();
    }

    drawPedestal(ctx, node) {
      const x = node.x;
      const y = node.y;
      const r = node.type === 'collector' ? 35 : 30;
      ctx.save();
      ctx.translate(x, y);

      // Distinct architectural mount shape by node role
      ctx.beginPath();
      if (node.type === 'emitter' || node.type === 'amplifier') {
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          const px = Math.cos(a) * (r + 4);
          const py = Math.sin(a) * (r + 4);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (node.type === 'splitter') {
        ctx.moveTo(0, -(r + 6));
        ctx.lineTo(r + 6, 0);
        ctx.lineTo(0, r + 6);
        ctx.lineTo(-(r + 6), 0);
        ctx.closePath();
      } else {
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      }

      ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = U.rgba(node.color, 0.45);
      ctx.stroke();

      // Compass tick ring
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
        ctx.lineTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
        ctx.strokeStyle = U.rgba('#d8f4ff', 0.34);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      ctx.restore();
    }

    drawBarriers(ctx, barriers, hoverBarrierId, time) {
      for (const b of barriers) {
        const hovered = b.id === hoverBarrierId;
        const isColorCoded = Boolean(b.isColorCoded);
        const isDampener = b.kind === 'dampener';
        const dx = b.x2 - b.x1;
        const dy = b.y2 - b.y1;
        const len = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);
        const h = b.thickness || 24;
        const pulse = 0.75 + 0.25 * Math.sin(time * 3.5 + b.x1 * 0.02);

        ctx.save();
        ctx.translate((b.x1 + b.x2) * 0.5, (b.y1 + b.y2) * 0.5);
        ctx.rotate(angle);

        if (isColorCoded) {
          const st = b.colorState || 'red';
          const col = st === 'cyan' ? '#38f6ff' : st === 'amber' ? '#ffca3a' : '#ff3b5c';
          const isOpen = st === 'cyan';
          const isWarn = st === 'amber';
          const flashBoost = b.flash ? b.flash * 0.45 : 0;

          if (!isOpen) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
            this.roundRect(ctx, -len * 0.5 - h * 0.4 + 3, -h * 0.5 + 5, len + h * 0.8, h, h * 0.45);
            ctx.fill();
          }

          // Outer glow halo
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = U.rgba(col, (hovered ? 0.65 : isOpen ? 0.22 : 0.34) * pulse + flashBoost);
          ctx.lineWidth = isOpen ? 8 : 13;
          this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
          ctx.stroke();
          ctx.restore();

          if (isOpen) {
            // Cyan OPEN gate: hollow translucent energy rails so waves pass cleanly
            ctx.fillStyle = U.rgba(col, 0.1 + flashBoost * 0.3);
            this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
            ctx.fill();

            ctx.setLineDash([7, 6]);
            ctx.lineDashOffset = -time * 24;
            ctx.lineWidth = hovered ? 2.6 : 1.9;
            ctx.strokeStyle = U.rgba(col, 0.92);
            this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            // Red BLOCKED or Amber WARNING solid barrier
            const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
            if (isWarn) {
              grad.addColorStop(0, '#c78c18');
              grad.addColorStop(0.5, '#6b470c');
              grad.addColorStop(1, '#3b2405');
            } else {
              grad.addColorStop(0, '#b52242');
              grad.addColorStop(0.5, '#5c1026');
              grad.addColorStop(1, '#2b0612');
            }
            ctx.fillStyle = grad;
            this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
            ctx.fill();

            // Animated caution stripes on Amber WARNING barriers
            if (isWarn) {
              ctx.save();
              this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
              ctx.clip();
              ctx.strokeStyle = U.rgba('#ffe58a', 0.48 * (0.6 + 0.4 * Math.sin(time * 9)));
              ctx.lineWidth = 4;
              const offset = (time * 36) % 24;
              for (let x = -len * 0.65 + offset; x <= len * 0.65; x += 24) {
                ctx.beginPath();
                ctx.moveTo(x, -h);
                ctx.lineTo(x + 14, h);
                ctx.stroke();
              }
              ctx.restore();
            }

            ctx.lineWidth = hovered ? 2.6 : 1.9;
            ctx.strokeStyle = hovered ? '#ffffff' : U.rgba(col, 0.9);
            this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
            ctx.stroke();
          }

          // Countdown progress bar etched along the barrier center
          if (b.maxTimer > 0) {
            const pct = U.clamp(b.timer / b.maxTimer, 0, 1);
            const barW = Math.max(24, len * 0.72);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(-barW * 0.5, -2, barW, 4);
            ctx.fillStyle = U.rgba(col, 0.95);
            ctx.fillRect(-barW * 0.5, -2, barW * pct, 4);
          }

          // End-cap anchors
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(-len * 0.5, 0, 3.6, 0, Math.PI * 2);
          ctx.arc(len * 0.5, 0, 3.6, 0, Math.PI * 2);
          ctx.fill();

          // Crisp state + countdown badge on timed color-coded barriers
          ctx.rotate(-angle);
          const label = isOpen ? 'OPEN' : isWarn ? 'WARN' : 'LOCK';
          const secs = b.timer !== undefined ? b.timer.toFixed(1) + 's' : '';
          ctx.font = '700 8.5px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const badgeText = hovered || isWarn ? `${label} ${secs}` : secs;
          const badgeW = hovered || isWarn ? 64 : 36;
          ctx.fillStyle = 'rgba(6, 10, 22, 0.86)';
          ctx.fillRect(-badgeW * 0.5, -h * 0.5 - 16, badgeW, 12);
          ctx.fillStyle = col;
          ctx.fillText(badgeText, 0, -h * 0.5 - 10);

          ctx.restore();
          continue;
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        this.roundRect(ctx, -len * 0.5 - h * 0.4 + 3, -h * 0.5 + 5, len + h * 0.8, h, h * 0.45);
        ctx.fill();

        if (isDampener) {
          // Soft rose glow aura for crystalline dampener barrier
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = U.rgba(COLOR_MAP.rose, (hovered ? 0.55 : 0.24) * pulse);
          ctx.lineWidth = 12;
          this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
          ctx.stroke();
          ctx.restore();

          const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
          grad.addColorStop(0, '#a3325b');
          grad.addColorStop(0.5, '#541432');
          grad.addColorStop(1, '#2d0b1e');
          ctx.fillStyle = grad;
          this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
          ctx.fill();

          // Diagonal damping lattice chevrons
          ctx.save();
          this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
          ctx.clip();
          ctx.strokeStyle = U.rgba('#ff8eb2', 0.42 * pulse);
          ctx.lineWidth = 2;
          for (let x = -len * 0.6; x <= len * 0.6; x += 18) {
            ctx.beginPath();
            ctx.moveTo(x, -h);
            ctx.lineTo(x + 12, h);
            ctx.stroke();
          }
          ctx.restore();

          ctx.lineWidth = hovered ? 2.4 : 1.7;
          ctx.strokeStyle = hovered ? '#ffd4e3' : U.rgba('#ff6b98', 0.82);
          this.roundRect(ctx, -len * 0.5 - h * 0.4, -h * 0.5, len + h * 0.8, h, h * 0.45);
          ctx.stroke();
        } else {
          // Faceted basalt stone barrier
          const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
          grad.addColorStop(0, '#44557a');
          grad.addColorStop(0.35, '#25324e');
          grad.addColorStop(1, '#101729');
          ctx.fillStyle = grad;
          this.roundRect(ctx, -len * 0.5 - h * 0.45, -h * 0.5, len + h * 0.9, h, h * 0.45);
          ctx.fill();

          // Center bevel highlight seam
          ctx.beginPath();
          ctx.moveTo(-len * 0.5 + 8, -h * 0.14);
          ctx.lineTo(len * 0.5 - 8, -h * 0.14);
          ctx.strokeStyle = U.rgba('#9dc4f2', hovered ? 0.68 : 0.34);
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Masonry segment notches
          ctx.strokeStyle = 'rgba(6, 10, 22, 0.62)';
          ctx.lineWidth = 2;
          for (let x = -len * 0.36; x <= len * 0.36; x += 38) {
            ctx.beginPath();
            ctx.moveTo(x, -h * 0.45);
            ctx.lineTo(x, h * 0.45);
            ctx.stroke();
          }

          ctx.lineWidth = hovered ? 2.4 : 1.7;
          ctx.strokeStyle = hovered ? '#cbe6ff' : 'rgba(130, 170, 220, 0.55)';
          this.roundRect(ctx, -len * 0.5 - h * 0.45, -h * 0.5, len + h * 0.9, h, h * 0.45);
          ctx.stroke();
        }

        // End-cap anchors
        ctx.fillStyle = isDampener ? '#ffc2d6' : '#a8c8ef';
        ctx.beginPath();
        ctx.arc(-len * 0.5, 0, 3.2, 0, Math.PI * 2);
        ctx.arc(len * 0.5, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    }

    drawCrystalShard(ctx, length, width, color, intensity = 1) {
      const tipX = length;
      const shoulderX = length * 0.68;
      const baseW = width * 0.52;

      ctx.beginPath();
      ctx.moveTo(-length * 0.18, -baseW * 0.75);
      ctx.lineTo(shoulderX, -width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(shoulderX, width * 0.5);
      ctx.lineTo(-length * 0.18, baseW * 0.75);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(-length * 0.15, -width * 0.5, tipX, width * 0.5);
      bodyGrad.addColorStop(0, U.rgba(color, 0.45));
      bodyGrad.addColorStop(0.5, U.rgba(color, 0.86));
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
      ctx.fillStyle = 'rgba(5, 8, 22, 0.26)';
      ctx.fill();

      // Ridge highlight
      ctx.beginPath();
      ctx.moveTo(-length * 0.1, 0);
      ctx.lineTo(tipX, 0);
      ctx.strokeStyle = U.rgba('#ffffff', 0.62 + 0.24 * intensity);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-length * 0.18, -baseW * 0.75);
      ctx.lineTo(shoulderX, -width * 0.5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(shoulderX, width * 0.5);
      ctx.lineTo(-length * 0.18, baseW * 0.75);
      ctx.closePath();
      ctx.strokeStyle = U.rgba('#e8fbff', 0.5);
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

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(8, 0, 2, 8, 0, 52);
      glow.addColorStop(0, U.rgba(hex, 0.32 * pulse));
      glow.addColorStop(0.5, U.rgba(hex, 0.1 * pulse));
      glow.addColorStop(1, U.rgba(hex, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(8, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#0d1428';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      const shards = [
        { rot: -0.58, len: 22, w: 9 },
        { rot: 0.54, len: 25, w: 10 },
        { rot: -0.22, len: 30, w: 12 },
        { rot: 0.24, len: 27, w: 11 },
        { rot: 0.0, len: 38, w: 14 },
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
      if (!highlight) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const boost = 0.8 + resonanceRatio * 0.65;

      for (let i = 0; i < chamber.channels.length; i++) {
        const ch = chamber.channels[i];
        const p0 = { x: ch.from[0], y: ch.from[1] };
        const p1 = { x: ch.ctrl[0], y: ch.ctrl[1] };
        const p2 = { x: ch.to[0], y: ch.to[1] };
        const pulse = 0.65 + 0.35 * Math.sin(time * 2.6 + i * 1.1);

        // Soft glowing channel aura
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
        ctx.strokeStyle = U.rgba(ch.color, 0.14 * pulse * boost);
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Flowing wave filament along channel
        ctx.beginPath();
        const steps = 22;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const pt = U.quadPoint(p0, p1, p2, t);
          const eps = 0.02;
          const pt2 = U.quadPoint(p0, p1, p2, Math.min(1, t + eps));
          const tx = pt2.x - pt.x;
          const ty = pt2.y - pt.y;
          const tl = Math.hypot(tx, ty) || 1;
          const nx = -ty / tl;
          const ny = tx / tl;
          const amp = Math.sin(t * Math.PI) * 3.2;
          const wave = Math.sin(t * 16 - time * 5 + i) * amp;
          if (s === 0) ctx.moveTo(pt.x + nx * wave, pt.y + ny * wave);
          else ctx.lineTo(pt.x + nx * wave, pt.y + ny * wave);
        }
        ctx.strokeStyle = U.rgba(ch.color, 0.42 * pulse);
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Traveling luminous photon beads
        for (let b = 0; b < 2; b++) {
          const t = (time * 0.24 + b * 0.5 + i * 0.13) % 1;
          const pt = U.quadPoint(p0, p1, p2, t);
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 9);
          g.addColorStop(0, 'rgba(255,255,255,0.85)');
          g.addColorStop(0.4, U.rgba(ch.color, 0.58));
          g.addColorStop(1, U.rgba(ch.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle channel tags (W1, W2...) near midpoint
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '600 9px "Cascadia Code", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ch of chamber.channels) {
        if (!ch.id) continue;
        const mid = U.quadPoint({ x: ch.from[0], y: ch.from[1] }, { x: ch.ctrl[0], y: ch.ctrl[1] }, { x: ch.to[0], y: ch.to[1] }, 0.5);
        ctx.fillStyle = 'rgba(8, 14, 30, 0.72)';
        ctx.fillRect(mid.x - 11, mid.y + 8, 22, 12);
        ctx.fillStyle = U.rgba(ch.color, 0.75);
        ctx.fillText(ch.id, mid.x, mid.y + 14);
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
        const ampScale = seg.power > 1.2 ? 1.4 : 1.0;

        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineCap = 'round';
        ctx.lineWidth = 20 * ampScale;
        ctx.strokeStyle = U.rgba(seg.color, 0.14);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineWidth = 8 * ampScale;
        ctx.strokeStyle = U.rgba(seg.color, 0.54);
        ctx.stroke();

        // Dual counter-phased standing-wave glowing lines (with jittered interference noise when disturbed!)
        const steps = Math.max(12, Math.floor(len / 9));
        for (let r = 0; r < 2; r++) {
          ctx.beginPath();
          const dir = r === 0 ? 1 : -1;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const env = Math.sin(u * Math.PI);
            const baseWave =
              Math.sin(u * len * 0.095 - time * 8.8 + seg.phase + r * 1.4) *
              (seg.power > 1.2 ? 5.4 : 3.2) *
              dir;
            const noise = seg.disturbed
              ? Math.sin(u * 42 + time * 26 + r * 2.3) * 4.5
              : 0;
            const wave = (baseWave + noise) * Math.min(1, env * 2.2);
            const px = seg.x1 + dx * u + nx * wave;
            const py = seg.y1 + dy * u + ny * wave;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.lineWidth = r === 0 ? (seg.power > 1.2 ? 2.5 : 1.75) : 1.1;
          ctx.strokeStyle = seg.disturbed
            ? U.rgba(r === 0 ? '#ff44cc' : '#ffb8e8', 0.85)
            : r === 0
              ? U.rgba(seg.color, 0.78)
              : U.rgba('#e8ffff', 0.45);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.lineWidth = 2.3 * ampScale;
        ctx.strokeStyle = U.rgba('#f4ffff', 0.94);
        ctx.stroke();

        // Velocity-aligned moving light-particle trains along the beam
        const pCount = Math.max(2, Math.floor(len / 95));
        const ux = dx / len;
        const uy = dy / len;
        for (let p = 0; p < pCount; p++) {
          const u = (time * (0.72 + (seg.power > 1.2 ? 0.25 : 0)) + p / pCount + seg.phase * 0.1) % 1;
          const fade = Math.min(1, u * 10) * Math.min(1, (1 - u) * 10);
          const px = seg.x1 + dx * u;
          const py = seg.y1 + dy * u;
          const tailLen = (20 + (seg.power > 1.2 ? 10 : 0)) * fade;
          const tx = px - ux * tailLen;
          const ty = py - uy * tailLen;
          const tg = ctx.createLinearGradient(tx, ty, px, py);
          tg.addColorStop(0, U.rgba(seg.color, 0));
          tg.addColorStop(1, U.rgba(seg.color, 0.85 * fade));
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.strokeStyle = tg;
          ctx.lineWidth = 2.8 * ampScale;
          ctx.stroke();

          const pg = ctx.createRadialGradient(px, py, 0, px, py, 10.5 * ampScale);
          pg.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
          pg.addColorStop(0.4, U.rgba(seg.color, 0.68 * fade));
          pg.addColorStop(1, U.rgba(seg.color, 0));
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 10.5 * ampScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Impact glow (distinct crimson flare on dampener barriers!)
        if (seg.hitWall) {
          const impactColor = seg.hitKind === 'dampener' ? COLOR_MAP.rose : seg.color;
          const r = seg.hitKind === 'dampener' ? 28 : 22;
          const hg = ctx.createRadialGradient(seg.x2, seg.y2, 0, seg.x2, seg.y2, r);
          hg.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
          hg.addColorStop(0.35, U.rgba(impactColor, 0.78));
          hg.addColorStop(1, U.rgba(impactColor, 0));
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Constructive / destructive interference nodes at beam crossings
      for (const inter of interferences) {
        const pulse = 0.78 + 0.22 * Math.sin(time * (inter.mode === 'destructive' ? 4.5 : 6.5) + inter.x * 0.05);
        if (inter.mode === 'destructive') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.beginPath();
          ctx.arc(inter.x, inter.y, 17 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(7, 8, 18, 0.88)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = U.rgba(COLOR_MAP.rose, 0.82);
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = time * 14;
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.moveTo(inter.x - 7, inter.y);
          ctx.lineTo(inter.x + 7, inter.y);
          ctx.moveTo(inter.x - 5, inter.y + 5);
          ctx.lineTo(inter.x + 5, inter.y - 5);
          ctx.strokeStyle = '#ff9cb8';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.globalCompositeOperation = 'lighter';
          continue;
        }

        const r = (22 + inter.strength * 13) * pulse;
        const g = ctx.createRadialGradient(inter.x, inter.y, 0, inter.x, inter.y, r * 1.9);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        g.addColorStop(0.28, U.rgba(inter.mode === 'constructive' ? '#ffe88a' : inter.color, 0.82));
        g.addColorStop(0.65, U.rgba(inter.mode === 'constructive' ? COLOR_MAP.emerald : inter.colorB, 0.32));
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(inter.x, inter.y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        for (let k = 0; k < 2; k++) {
          const ringT = (time * 0.9 + k * 0.5) % 1;
          ctx.beginPath();
          ctx.arc(inter.x, inter.y, 8 + ringT * 34, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba('#ffffff', (1 - ringT) * 0.65);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawSockets(ctx, sockets, mode, hoverSocketIdx, time, moveHighlightActive, snapSocketIdx, shardSystem) {
      for (let i = 0; i < sockets.length; i++) {
        const s = sockets[i];
        if (s.occupiedBy) continue;
        const hovered = i === hoverSocketIdx || i === snapSocketIdx;
        const isDangerous = Boolean(shardSystem && shardSystem.isNodeDangerous(s));
        const pulse = 0.55 + 0.45 * Math.sin(time * 3.4 + i * 0.7);
        const activePlace = mode === 'place' || mode === 'placeSplitter';
        const activeMove = moveHighlightActive;
        const affinityHex = (s.affinity && COLOR_MAP[s.affinity]) || COLOR_MAP.cyan;
        const socketColor = isDangerous
          ? '#ff3b5c'
          : activeMove
            ? COLOR_MAP.emerald
            : mode === 'placeSplitter'
              ? COLOR_MAP.violet
              : activePlace
                ? COLOR_MAP.cyan
                : affinityHex;

        ctx.save();
        ctx.translate(s.x, s.y);

        // Soft ambient crystal-anchor floor bloom
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const bloomR = hovered ? 34 : activePlace || activeMove ? 28 : 22;
        const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, bloomR);
        bg.addColorStop(0, U.rgba(socketColor, (hovered ? 0.38 : activePlace || activeMove ? 0.22 : 0.12) * pulse));
        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, bloomR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Pulsing magnetic halo when a Wave Splitter is ready to shift here (never on dangerous nodes)
        if (activeMove && !isDangerous) {
          ctx.beginPath();
          ctx.arc(0, 0, hovered ? 32 : 25 + pulse * 4, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba(COLOR_MAP.emerald, hovered ? 0.92 : 0.26 + 0.22 * pulse);
          ctx.lineWidth = hovered ? 2.2 : 1.2;
          ctx.stroke();
        }

        // Hexagonal crystalline anchor pad
        ctx.beginPath();
        const hexR = hovered ? 22 : 19;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const hx = Math.cos(a) * hexR;
          const hy = Math.sin(a) * hexR;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = isDangerous
          ? 'rgba(42, 8, 22, 0.72)'
          : activePlace || activeMove
            ? U.rgba(socketColor, hovered ? 0.24 : 0.1 * pulse)
            : 'rgba(10, 18, 36, 0.56)';
        ctx.fill();
        ctx.lineWidth = hovered ? 2.1 : 1.3;
        ctx.strokeStyle = isDangerous
          ? U.rgba('#ff3b5c', hovered ? 0.96 : 0.65)
          : activePlace || activeMove
            ? U.rgba(socketColor, hovered ? 0.98 : 0.56 + 0.24 * pulse)
            : U.rgba(affinityHex, hovered ? 0.78 : 0.34 + 0.12 * pulse);
        ctx.stroke();

        // Inner glyph
        if (isDangerous) {
          ctx.beginPath();
          ctx.moveTo(-6, -6);
          ctx.lineTo(6, 6);
          ctx.moveTo(6, -6);
          ctx.lineTo(-6, 6);
          ctx.strokeStyle = U.rgba('#ff7aa0', hovered ? 0.98 : 0.75);
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (mode === 'placeSplitter') {
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.lineTo(0, 0);
          ctx.lineTo(6, -6);
          ctx.moveTo(0, 0);
          ctx.lineTo(6, 6);
          ctx.strokeStyle = U.rgba('#f0d8ff', hovered ? 0.98 : 0.72);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (activeMove) {
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(6, 0);
          ctx.moveTo(0, -6);
          ctx.lineTo(0, 6);
          ctx.strokeStyle = U.rgba('#d8fff4', hovered ? 0.98 : 0.7);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -7);
          ctx.lineTo(5.5, 0);
          ctx.lineTo(0, 7);
          ctx.lineTo(-5.5, 0);
          ctx.closePath();
          ctx.fillStyle = U.rgba(affinityHex, hovered ? 0.55 : 0.22 + 0.12 * pulse);
          ctx.fill();
          ctx.strokeStyle = U.rgba('#dff7ff', hovered ? 0.95 : 0.5);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }

        // Subtle Crystal Node ID badge (N1..N10)
        if (s.id && (hovered || activePlace || activeMove)) {
          ctx.font = '600 8.5px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isDangerous ? 'rgba(255, 140, 170, 0.95)' : U.rgba('#d8f4ff', hovered ? 0.95 : 0.58);
          ctx.fillText(isDangerous ? `${s.id} · LOCK` : s.id, 0, 27);
        }

        ctx.restore();
      }
    }

    drawMovePreview(ctx, dragState, nodes, time) {
      if (!dragState || !dragState.active) return;
      const node = nodes.find((n) => n.id === dragState.nodeId);
      if (!node) return;

      const tx = dragState.snapTarget ? dragState.snapTarget.x : dragState.worldX;
      const ty = dragState.snapTarget ? dragState.snapTarget.y : dragState.worldY;
      const valid = Boolean(dragState.snapTarget);
      const colliding = Boolean(dragState.collidingShard);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Animated dashed tether from original crystal node position to target
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(tx, ty);
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * 36;
      ctx.lineWidth = valid || colliding ? 2.6 : 1.6;
      ctx.strokeStyle = U.rgba(colliding ? '#ff3b5c' : valid ? COLOR_MAP.emerald : COLOR_MAP.violet, valid || colliding ? 0.92 : 0.55);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost preview of the Wave Splitter at cursor/snapped destination
      ctx.translate(tx, ty);
      ctx.beginPath();
      ctx.arc(0, 0, valid || colliding ? 28 : 22, 0, Math.PI * 2);
      ctx.fillStyle = U.rgba(colliding ? '#ff3b5c' : valid ? COLOR_MAP.emerald : COLOR_MAP.violet, 0.16);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = U.rgba(colliding ? '#ff3b5c' : valid ? COLOR_MAP.emerald : COLOR_MAP.violet, 0.88);
      ctx.stroke();

      if (colliding) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = '700 8.5px "Cascadia Code", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff7aa0';
        ctx.fillText('COLLISION · BLOCKED', 0, -34);
      } else {
        const splitCfg = U.getSplitConfig(node.splitMode);
        const rad = U.degToRad(node.angle);
        const spread = U.degToRad(splitCfg.spread);
        ctx.rotate(rad);
        for (const sAng of [-spread, spread]) {
          ctx.save();
          ctx.rotate(sAng);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(24, 0);
          ctx.strokeStyle = U.rgba(sAng < 0 ? COLOR_MAP.cyan : COLOR_MAP.violet, 0.9);
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    drawNode(ctx, node, time, isSelected, isHovered) {
      const powered = node.type === 'emitter' || node.energized;
      const pulse = 0.8 + 0.2 * Math.sin(time * (powered ? 4.2 : 2.1) + node.x * 0.02);
      const rad = U.degToRad(node.visualAngle !== undefined ? node.visualAngle : node.angle);

      ctx.save();
      ctx.translate(node.visualX !== undefined ? node.visualX : node.x, node.visualY !== undefined ? node.visualY : node.y);

      // Ambient glow bloom
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = powered ? (node.type === 'collector' ? 84 : 64) : 40;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
      g.addColorStop(0, U.rgba(node.color, (powered ? 0.56 : 0.2) * pulse));
      g.addColorStop(0.45, U.rgba(node.color, (powered ? 0.19 : 0.07) * pulse));
      g.addColorStop(1, U.rgba(node.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Hover / selection ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? U.rgba('#ffffff', 0.88) : U.rgba(node.color, 0.76);
        ctx.lineWidth = isSelected ? 2.2 : 1.6;
        ctx.setLineDash(isSelected ? [8, 5] : []);
        ctx.lineDashOffset = -time * 24;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (node.type === 'collector') {
        const cancelled = Boolean(node.cancelled);
        const disrupted = Boolean(node.disruptTimer && node.disruptTimer > 0);
        const impaired = cancelled || disrupted;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fillStyle = impaired
          ? 'rgba(26, 8, 18, 0.9)'
          : powered
            ? U.rgba(node.color, 0.26)
            : '#0c1327';
        ctx.fill();
        ctx.lineWidth = impaired ? 2.6 : powered ? 2.8 : 1.8;
        ctx.strokeStyle = impaired ? COLOR_MAP.rose : powered ? U.rgba('#e9ffff', 0.92) : U.rgba(node.color, 0.56);
        if (impaired) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.rotate(time * (impaired ? -0.35 : powered ? 1.1 : 0.25));
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i / 6) * Math.PI * 2);
          this.drawCrystalShard(
            ctx,
            impaired ? 15 : powered ? 22 : 16,
            powered ? 9 : 7,
            impaired ? '#6b223b' : node.color,
            impaired ? 0.2 : powered ? 1.4 : 0.4
          );
          ctx.restore();
        }
        ctx.restore();

        if (impaired) {
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(9, 0);
          ctx.moveTo(-6, 6);
          ctx.lineTo(6, -6);
          ctx.strokeStyle = '#ff9cb8';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.font = '700 9px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255, 130, 168, 0.96)';
          ctx.fillText(disrupted ? 'BREACHED · RIPPLE' : 'CANCELLED · 180°', 0, -34);
        } else {
          const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, powered ? 14 : 9);
          cg.addColorStop(0, powered ? '#ffffff' : U.rgba(node.color, 0.6));
          cg.addColorStop(0.55, U.rgba(node.color, powered ? 0.92 : 0.35));
          cg.addColorStop(1, U.rgba(node.color, 0));
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(0, 0, powered ? 14 : 9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.rotate(rad);

        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#0c1326';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = U.rgba(node.fixed ? '#a6d8ff' : '#d6a4ff', 0.42);
        ctx.stroke();

        // Subtle outgoing aim chevron indicator on the pedestal rim
        const drawChevron = (ang, chevColor) => {
          ctx.save();
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(31, -4.5);
          ctx.lineTo(36, 0);
          ctx.lineTo(31, 4.5);
          ctx.strokeStyle = U.rgba(chevColor || node.color, powered ? 0.92 : 0.5);
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        };

        if (node.type === 'splitter') {
          const splitCfg = U.getSplitConfig(node.splitMode);
          const spreadRad = U.degToRad(splitCfg.spread);
          const colA = COLOR_MAP.cyan;
          const colB = COLOR_MAP.violet;

          // Subtle rotating harmonic prism ring when splitting an active wave
          ctx.save();
          ctx.rotate(time * (powered ? 1.8 : 0.4));
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.strokeStyle = U.rgba(powered ? '#e8c4ff' : node.color, powered ? 0.62 : 0.26);
          ctx.lineWidth = 1.3;
          ctx.setLineDash([5, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Etched split-angle arc between the two outgoing branches on hover/selection
          if (isSelected || isHovered || powered) {
            ctx.beginPath();
            ctx.arc(0, 0, 30, -spreadRad, spreadRad);
            ctx.strokeStyle = U.rgba('#ffffff', isSelected || isHovered ? 0.55 : 0.18);
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }

          // Twin diverging prism output arms colored by divided branch (Path A cyan, Path B violet)
          drawChevron(-spreadRad, colA);
          drawChevron(spreadRad, colB);

          ctx.save();
          ctx.rotate(-spreadRad);
          this.drawCrystalShard(ctx, 27, 12, colA, powered ? 1.45 : 0.65);
          ctx.restore();
          ctx.save();
          ctx.rotate(spreadRad);
          this.drawCrystalShard(ctx, 27, 12, colB, powered ? 1.45 : 0.65);
          ctx.restore();

          // Central bifurcation flash core when energized
          if (powered) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const bf = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
            bf.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            bf.addColorStop(0.45, U.rgba('#d88fff', 0.65));
            bf.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bf;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Central faceted diamond prism capstone
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(0, -10.5);
          ctx.lineTo(-12, 0);
          ctx.lineTo(0, 10.5);
          ctx.closePath();
          ctx.fillStyle = U.mixHex(node.color, '#ffffff', powered ? 0.6 : 0.28);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.78)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Internal Y-split groove glyph
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(0, 0);
          ctx.lineTo(Math.cos(-spreadRad) * 7, Math.sin(-spreadRad) * 7);
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(spreadRad) * 7, Math.sin(spreadRad) * 7);
          ctx.strokeStyle = 'rgba(18, 12, 38, 0.72)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (node.type === 'emitter') {
          drawChevron(0);
          this.drawCrystalShard(ctx, 27, 15, node.color, 1.4);
          ctx.save();
          ctx.rotate(-0.52);
          this.drawCrystalShard(ctx, 18, 9, node.color, 1.0);
          ctx.restore();
          ctx.save();
          ctx.rotate(0.52);
          this.drawCrystalShard(ctx, 18, 9, node.color, 1.0);
          ctx.restore();
        } else if (node.type === 'amplifier') {
          drawChevron(0);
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
          drawChevron(0);
          this.drawCrystalShard(ctx, 26, 14, node.color, powered ? 1.25 : 0.6);
          ctx.beginPath();
          ctx.moveTo(-10, -11);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-10, 11);
          ctx.strokeStyle = U.rgba('#d8f8ff', 0.68);
          ctx.lineWidth = 2.1;
          ctx.stroke();
        }

        ctx.fillStyle = powered ? '#ffffff' : U.rgba(node.color, 0.72);
        ctx.beginPath();
        ctx.arc(0, 0, powered ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Subtle phase polarity badge (+ / −) on emitters
        if (node.type === 'emitter' && node.phase !== undefined) {
          ctx.rotate(-rad);
          const anti = Math.round(node.phase) % 360 === 180;
          ctx.fillStyle = anti ? 'rgba(92, 16, 44, 0.92)' : 'rgba(10, 44, 62, 0.92)';
          ctx.beginPath();
          ctx.arc(0, -28, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = anti ? COLOR_MAP.rose : COLOR_MAP.cyan;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.font = '700 11px "Cascadia Code", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = anti ? '#ffc2d6' : '#c8fbff';
          ctx.fillText(anti ? '−' : '+', 0, -27.5);
        }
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
      const {
        chamber,
        nodes,
        sockets,
        beamSegments,
        interferences,
        selectedId,
        hoverId,
        hoverBarrierId,
        hoverChannelId,
        hoverSocketIdx,
        mode,
        showChannels,
        showGrid,
        resonanceRatio,
        waveSystem,
        interferenceSystem,
        rippleSystem,
        shardSystem,
        dragState,
      } = state;

      if (this.cachedChamberId !== chamber.id) {
        this.buildStaticCave(chamber);
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      ctx.fillStyle = chamber.palette.voidBg;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      // 1. Static cached cave terrain, framed play area, trenches, pedestals
      ctx.drawImage(this.staticCanvas, 0, 0, WORLD_W, WORLD_H);

      // 2. Optional tactical alignment grid inside the play area
      if (showGrid) {
        this.drawTacticalGrid(ctx);
      }

      // 3. Narrow-channel energy waves & moving light particle streams
      if (waveSystem) {
        waveSystem.render(ctx, time, showChannels, hoverChannelId);
      } else {
        this.drawChannels(ctx, chamber, time, resonanceRatio, showChannels);
      }

      // 4. Outer ambient cave quartz clusters
      for (const cluster of chamber.ambientClusters) {
        this.drawAmbientCluster(ctx, cluster, time);
      }

      // 5. Empty placeable & movable rune sockets
      const selectedNode = selectedId ? nodes.find((n) => n.id === selectedId) : null;
      const moveHighlightActive = Boolean((dragState && dragState.active) || (mode === 'move' && selectedNode && selectedNode.type === 'splitter'));
      const snapSocketIdx = dragState && dragState.active && dragState.snapTarget && dragState.snapTarget.kind === 'socket' ? dragState.snapTarget.index : -1;
      this.drawSockets(ctx, sockets, mode, hoverSocketIdx, time, moveHighlightActive, snapSocketIdx, shardSystem);

      // 6. Live interferometer beams & crossing interference rings
      this.drawBeams(ctx, beamSegments, interferences, time);

      // 6b. Opposing dual-wave interference channels & cancellation nodes
      if (interferenceSystem) {
        interferenceSystem.render(ctx, time, waveSystem ? waveSystem.speedMultiplier : 1.0);
      }

      // 6c. Destructive fault ripples traveling toward targets
      if (rippleSystem) {
        rippleSystem.render(ctx, time);
      }

      // 6d. Dangerous Resonant Crystal Shards & disturbance zones
      if (shardSystem) {
        shardSystem.render(ctx, time, beamSegments);
      }

      // 7. Strategic barriers (stone walls, dampeners, & color-coded dynamic gates)
      const activeBarriers = state.barrierSystem ? state.barrierSystem.barriers : chamber.barriers;
      this.drawBarriers(ctx, activeBarriers, hoverBarrierId, time);

      // 8. Interactive crystal nodes
      for (const node of nodes) {
        this.drawNode(ctx, node, time, node.id === selectedId, node.id === hoverId);
      }

      // 8b. Live drag-drop Wave Splitter movement preview tether
      this.drawMovePreview(ctx, dragState, nodes, time);

      // 9. Atmospheric spores & impact sparks
      this.drawParticles(ctx, time);

      ctx.restore();
    }
  }

  global.CaveRenderer = CaveRenderer;
})(window);

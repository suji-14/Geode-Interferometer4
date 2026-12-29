/**
 * Deterministic utilities, geometry helpers, and color tools
 * for the Geode Interferometer crystal cave environment.
 */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function normAngle(rad) {
    const twoPi = Math.PI * 2;
    let a = rad % twoPi;
    if (a < 0) a += twoPi;
    return a;
  }

  function angleDiff(a, b) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255,
    };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(lerp(a.r, b.r, t));
    const g = Math.round(lerp(a.g, b.g, t));
    const bl = Math.round(lerp(a.b, b.b, t));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function mixHexToHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const to2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return `#${to2(lerp(a.r, b.r, t))}${to2(lerp(a.g, b.g, t))}${to2(lerp(a.b, b.b, t))}`;
  }

  /**
   * Intersect ray (ox, oy) + t*(dx, dy) (t >= 0) with circle (cx, cy, r).
   * Returns smallest positive t or null.
   */
  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r, minT) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtD = Math.sqrt(disc);
    const t0 = (-b - sqrtD) * 0.5;
    const t1 = (-b + sqrtD) * 0.5;
    const eps = minT !== undefined ? minT : 1;
    if (t0 >= eps) return t0;
    if (t1 >= eps) return t1;
    return null;
  }

  /**
   * Intersect ray (ox, oy) + t*(dx, dy) with line segment (x1, y1)-(x2, y2).
   * Returns smallest positive t >= minT or null.
   */
  function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2, minT) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;
    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    const eps = minT !== undefined ? minT : 1;
    if (t >= eps && u >= 0 && u <= 1) return t;
    return null;
  }

  /**
   * Compute intersection of two finite segments if they cross cleanly.
   */
  function segmentSegmentIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax;
    const rY = by - ay;
    const sX = dx - cx;
    const sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-4) return null;
    const qpX = cx - ax;
    const qpY = cy - ay;
    const t = (qpX * sY - qpY * sX) / denom;
    const u = (qpX * rY - qpY * rX) / denom;
    if (t > 0.04 && t < 0.96 && u > 0.04 && u < 0.96) {
      return {
        x: ax + t * rX,
        y: ay + t * rY,
        t,
        u,
      };
    }
    return null;
  }

  /**
   * Quadratic Bezier point at t.
   */
  function quadPoint(p0, p1, p2, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    };
  }

  /**
   * Shortest distance from point (px, py) to segment (x1, y1)-(x2, y2).
   */
  function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const lenSq = sx * sx + sy * sy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * sx + (py - y1) * sy) / lenSq, 0, 1);
    const cx = x1 + t * sx;
    const cy = y1 + t * sy;
    return Math.hypot(px - cx, py - cy);
  }

  /**
   * Intersect ray (ox, oy) + t*(dx, dy) with a thick capsule barrier segment.
   * Returns smallest positive t >= minT or null.
   */
  function rayBarrierIntersect(ox, oy, dx, dy, barrier, minT) {
    const x1 = barrier.x1;
    const y1 = barrier.y1;
    const x2 = barrier.x2;
    const y2 = barrier.y2;
    const r = (barrier.thickness || 24) * 0.5;
    const sx = x2 - x1;
    const sy = y2 - y1;
    const len = Math.hypot(sx, sy);
    const eps = minT !== undefined ? minT : 2;
    let bestT = null;

    const consider = (t) => {
      if (t !== null && t >= eps && (bestT === null || t < bestT)) {
        bestT = t;
      }
    };

    if (len > 1e-4) {
      const nx = (-sy / len) * r;
      const ny = (sx / len) * r;
      consider(raySegmentIntersect(ox, oy, dx, dy, x1 + nx, y1 + ny, x2 + nx, y2 + ny, eps));
      consider(raySegmentIntersect(ox, oy, dx, dy, x1 - nx, y1 - ny, x2 - nx, y2 - ny, eps));
    }
    consider(rayCircleIntersect(ox, oy, dx, dy, x1, y1, r, eps));
    consider(rayCircleIntersect(ox, oy, dx, dy, x2, y2, r, eps));
    return bestT;
  }

  /**
   * Sample point in polygon test (ray casting) for cave interior checks.
   */
  function pointInPolygon(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x,
        yi = pts[i].y;
      const xj = pts[j].x,
        yj = pts[j].y;
      const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /**
   * Return dual diverging output angles and harmonic branch colors for a wave splitter.
   */
  const SPLIT_MODES = {
    fork90: { id: 'fork90', label: 'V-Fork', spread: 45, totalDeg: 90 },
    tSplit: { id: 'tSplit', label: 'T-Split', spread: 90, totalDeg: 180 },
    wide120: { id: 'wide120', label: 'Wide Y', spread: 60, totalDeg: 120 },
  };
  const SPLIT_MODE_ORDER = ['fork90', 'tSplit', 'wide120'];

  function getSplitConfig(mode) {
    return SPLIT_MODES[mode] || SPLIT_MODES.fork90;
  }

  function nextSplitMode(mode) {
    const idx = SPLIT_MODE_ORDER.indexOf(mode || 'fork90');
    return SPLIT_MODE_ORDER[(idx + 1) % SPLIT_MODE_ORDER.length];
  }

  global.GeodeUtils = {
    mulberry32,
    clamp,
    lerp,
    dist,
    normAngle,
    angleDiff,
    degToRad,
    hexToRgb,
    rgba,
    mixHex,
    mixHexToHex,
    rayCircleIntersect,
    raySegmentIntersect,
    rayBarrierIntersect,
    pointToSegmentDistance,
    segmentSegmentIntersect,
    quadPoint,
    pointInPolygon,
    SPLIT_MODES,
    SPLIT_MODE_ORDER,
    getSplitConfig,
    nextSplitMode,
  };
})(window);

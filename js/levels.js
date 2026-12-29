/**
 * Single-screen crystal cave chamber layouts for Phase II.
 * Includes an explicit clear playing area, wave channels, crystal nodes,
 * strategic barriers (stone walls & damping crystals), and rune sockets.
 * Logical coordinate space: 1280 x 720.
 */
(function (global) {
  'use strict';

  const WORLD_W = 1280;
  const WORLD_H = 720;

  // Dedicated inner playing area clearly framed inside the crystal cavern
  const PLAY_AREA = {
    x: 108,
    y: 72,
    w: 1064,
    h: 576,
    chamfer: 46,
  };

  const COLOR_MAP = {
    cyan: '#38f6ff',
    violet: '#bc72ff',
    amber: '#ffca55',
    emerald: '#48ffbd',
    rose: '#ff5c8a',
  };

  function generateCaveContour(seed, rx, ry, jag = 0.085) {
    const rand = global.GeodeUtils.mulberry32(seed);
    const pts = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const harmonic =
        Math.sin(a * 3 + seed * 0.17) * 0.042 +
        Math.cos(a * 5 - seed * 0.31) * 0.03 +
        Math.sin(a * 7 + seed * 0.53) * 0.018;
      const jitter = (rand() - 0.5) * jag;
      const scale = 1 + harmonic + jitter;
      pts.push({
        x: WORLD_W * 0.5 + Math.cos(a) * rx * scale,
        y: WORLD_H * 0.5 + Math.sin(a) * ry * scale,
      });
    }
    return pts;
  }

  const CHAMBERS = [
    {
      id: 0,
      name: 'Resonance Entry',
      seed: 1042,
      shards: 3,
      palette: {
        voidBg: '#04060e',
        rockOuter: '#0a0f20',
        rockMid: '#121a35',
        floorCenter: '#162241',
        floorEdge: '#0b1126',
        rimGlow: '#2aa4d4',
        channelBase: '#183454',
        channelGlow: '#38f6ff',
      },
      contour: generateCaveContour(1042, 595, 326, 0.065),
      pillars: [
        { x: 104, y: 118, r: 22 },
        { x: 1178, y: 118, r: 22 },
        { x: 104, y: 602, r: 22 },
        { x: 1178, y: 602, r: 22 },
      ],
      // Strategic barriers dividing lanes inside the clear playing area
      barriers: [
        { id: 'b1', x1: 685, y1: 360, x2: 965, y2: 360, thickness: 26, kind: 'stone', label: 'Basalt Divider Wall' },
        { id: 'b2', x1: 680, y1: 590, x2: 855, y2: 590, thickness: 20, kind: 'dampener', label: 'South Dampener Barrier' },
        { id: 'b3', x1: 320, y1: 145, x2: 320, y2: 265, thickness: 22, kind: 'stone', label: 'North Gate Pillar Wall' },
        { id: 'b4', x1: 320, y1: 455, x2: 320, y2: 575, thickness: 22, kind: 'stone', label: 'South Gate Pillar Wall' },
      ],
      // Structured wave channels guiding flow between crystal nodes
      channels: [
        { id: 'W1', from: [200, 360], ctrl: [320, 360], to: [440, 360], color: COLOR_MAP.cyan },
        { id: 'W2', from: [440, 360], ctrl: [500, 250], to: [600, 200], color: COLOR_MAP.violet },
        { id: 'W3', from: [440, 360], ctrl: [500, 470], to: [600, 520], color: COLOR_MAP.violet },
        { id: 'W4', from: [600, 200], ctrl: [700, 200], to: [800, 200], color: COLOR_MAP.cyan },
        { id: 'W5', from: [800, 200], ctrl: [920, 200], to: [1040, 200], color: COLOR_MAP.amber },
        { id: 'W6', from: [600, 520], ctrl: [820, 520], to: [1040, 520], color: COLOR_MAP.emerald },
      ],
      ambientClusters: [
        { x: 64, y: 255, color: 'violet', scale: 0.95, angle: 0.25 },
        { x: 66, y: 465, color: 'cyan', scale: 0.92, angle: -0.25 },
        { x: 250, y: 44, color: 'cyan', scale: 0.78, angle: 1.35 },
        { x: 250, y: 676, color: 'violet', scale: 0.8, angle: -1.35 },
        { x: 640, y: 38, color: 'amber', scale: 0.72, angle: 1.57 },
        { x: 640, y: 682, color: 'emerald', scale: 0.72, angle: -1.57 },
        { x: 1020, y: 44, color: 'violet', scale: 0.76, angle: 1.8 },
        { x: 1020, y: 676, color: 'cyan', scale: 0.78, angle: -1.8 },
        { x: 1214, y: 255, color: 'emerald', scale: 0.92, angle: 2.9 },
        { x: 1216, y: 465, color: 'rose', scale: 0.9, angle: -2.9 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 200, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Aether Emitter' },
        { id: 's1', type: 'splitter', splitMode: 'fork90', x: 440, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Amethyst Wave Splitter' },
        { id: 'm1', type: 'deflector', x: 600, y: 200, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'North Quartz Deflector' },
        { id: 'a1', type: 'amplifier', x: 800, y: 200, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Citrine Amplifier' },
        { id: 'm2', type: 'deflector', x: 600, y: 520, angle: 45, color: COLOR_MAP.cyan, fixed: true, label: 'South Quartz Deflector' },
        { id: 'c1', type: 'collector', x: 1040, y: 200, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'North Geode Core' },
        { id: 'c2', type: 'collector', x: 1040, y: 520, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'South Geode Core' },
      ],
      sockets: [
        { x: 800, y: 520 },
        { x: 440, y: 200 },
        { x: 440, y: 520 },
        { x: 560, y: 360 },
      ],
    },
    {
      id: 1,
      name: 'Twin Fault',
      seed: 2088,
      shards: 4,
      palette: {
        voidBg: '#06040f',
        rockOuter: '#100c24',
        rockMid: '#181337',
        floorCenter: '#1f1a46',
        floorEdge: '#0e0b23',
        rimGlow: '#a25ff0',
        channelBase: '#2d2054',
        channelGlow: '#bc72ff',
      },
      contour: generateCaveContour(2088, 598, 328, 0.07),
      pillars: [
        { x: 106, y: 120, r: 22 },
        { x: 1176, y: 120, r: 22 },
        { x: 106, y: 600, r: 22 },
        { x: 1176, y: 600, r: 22 },
      ],
      barriers: [
        { id: 'b1', x1: 540, y1: 116, x2: 540, y2: 278, thickness: 26, kind: 'stone', label: 'Upper Fault Barrier' },
        { id: 'b2', x1: 540, y1: 442, x2: 540, y2: 604, thickness: 26, kind: 'stone', label: 'Lower Fault Barrier' },
        { id: 'b3', x1: 790, y1: 360, x2: 960, y2: 360, thickness: 22, kind: 'dampener', label: 'East Fault Dampener' },
      ],
      channels: [
        { id: 'W1', from: [190, 220], ctrl: [295, 220], to: [400, 220], color: COLOR_MAP.cyan },
        { id: 'W2', from: [190, 500], ctrl: [295, 500], to: [400, 500], color: COLOR_MAP.rose },
        { id: 'W3', from: [400, 220], ctrl: [540, 360], to: [680, 500], color: COLOR_MAP.cyan },
        { id: 'W4', from: [400, 500], ctrl: [540, 360], to: [680, 220], color: COLOR_MAP.rose },
        { id: 'W5', from: [680, 220], ctrl: [865, 220], to: [1050, 220], color: COLOR_MAP.amber },
        { id: 'W6', from: [680, 500], ctrl: [865, 500], to: [1050, 500], color: COLOR_MAP.violet },
      ],
      ambientClusters: [
        { x: 64, y: 240, color: 'cyan', scale: 0.92, angle: 0.2 },
        { x: 64, y: 480, color: 'rose', scale: 0.92, angle: -0.2 },
        { x: 320, y: 42, color: 'cyan', scale: 0.75, angle: 1.4 },
        { x: 320, y: 678, color: 'rose', scale: 0.75, angle: -1.4 },
        { x: 640, y: 38, color: 'violet', scale: 0.78, angle: 1.57 },
        { x: 640, y: 682, color: 'amber', scale: 0.78, angle: -1.57 },
        { x: 960, y: 42, color: 'emerald', scale: 0.74, angle: 1.75 },
        { x: 960, y: 678, color: 'cyan', scale: 0.74, angle: -1.75 },
        { x: 1216, y: 360, color: 'violet', scale: 0.96, angle: 3.14 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 190, y: 220, angle: 0, phase: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Cyan Fault Emitter' },
        { id: 'e2', type: 'emitter', x: 190, y: 500, angle: 0, phase: 180, color: COLOR_MAP.rose, fixed: true, label: 'Anti-Phase Rose Emitter' },
        { id: 'a1', type: 'amplifier', x: 400, y: 220, angle: 45, color: COLOR_MAP.amber, fixed: true, label: 'Upper Phase Amplifier' },
        { id: 'a2', type: 'amplifier', x: 400, y: 500, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Lower Phase Amplifier' },
        { id: 'm1', type: 'deflector', x: 680, y: 220, angle: 90, color: COLOR_MAP.rose, fixed: true, label: 'North Fault Prism' },
        { id: 'm2', type: 'deflector', x: 680, y: 500, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'South Fault Prism' },
        { id: 'c1', type: 'collector', x: 1050, y: 220, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Upper Geode Core' },
        { id: 'c2', type: 'collector', x: 1050, y: 500, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Lower Geode Core' },
      ],
      sockets: [
        { x: 300, y: 360 },
        { x: 680, y: 360 },
        { x: 860, y: 220 },
        { x: 860, y: 500 },
      ],
    },
    {
      id: 2,
      name: 'Heart of the Geode',
      seed: 31415,
      shards: 4,
      palette: {
        voidBg: '#03080f',
        rockOuter: '#081422',
        rockMid: '#0f2036',
        floorCenter: '#152e4a',
        floorEdge: '#081322',
        rimGlow: '#39e3b5',
        channelBase: '#183d4a',
        channelGlow: '#48ffbd',
      },
      contour: generateCaveContour(31415, 600, 330, 0.06),
      pillars: [
        { x: 108, y: 122, r: 22 },
        { x: 1172, y: 122, r: 22 },
        { x: 108, y: 598, r: 22 },
        { x: 1172, y: 598, r: 22 },
      ],
      barriers: [
        { id: 'b1', x1: 235, y1: 165, x2: 375, y2: 165, thickness: 22, kind: 'stone', label: 'Northwest Shield Wall' },
        { id: 'b2', x1: 235, y1: 555, x2: 375, y2: 555, thickness: 22, kind: 'stone', label: 'Southwest Shield Wall' },
        { id: 'b3', x1: 955, y1: 270, x2: 1095, y2: 310, thickness: 20, kind: 'dampener', label: 'Upper Crystal Dampener' },
        { id: 'b4', x1: 955, y1: 450, x2: 1095, y2: 410, thickness: 20, kind: 'dampener', label: 'Lower Crystal Dampener' },
      ],
      channels: [
        { id: 'W1', from: [190, 360], ctrl: [285, 360], to: [380, 360], color: COLOR_MAP.cyan },
        { id: 'W2', from: [380, 360], ctrl: [445, 255], to: [540, 200], color: COLOR_MAP.violet },
        { id: 'W3', from: [380, 360], ctrl: [445, 465], to: [540, 520], color: COLOR_MAP.violet },
        { id: 'W4', from: [540, 200], ctrl: [690, 200], to: [840, 200], color: COLOR_MAP.amber },
        { id: 'W5', from: [540, 520], ctrl: [690, 520], to: [840, 520], color: COLOR_MAP.rose },
        { id: 'W6', from: [840, 200], ctrl: [950, 200], to: [1060, 200], color: COLOR_MAP.emerald },
        { id: 'W7', from: [840, 520], ctrl: [950, 520], to: [1060, 520], color: COLOR_MAP.emerald },
        { id: 'W8', from: [660, 120], ctrl: [660, 240], to: [660, 360], color: COLOR_MAP.amber },
        { id: 'W9', from: [660, 360], ctrl: [750, 360], to: [840, 360], color: COLOR_MAP.cyan },
        { id: 'W10', from: [660, 360], ctrl: [660, 480], to: [660, 595], color: COLOR_MAP.amber },
        { id: 'W11', from: [840, 200], ctrl: [840, 280], to: [840, 360], color: COLOR_MAP.cyan },
        { id: 'W12', from: [840, 520], ctrl: [840, 440], to: [840, 360], color: COLOR_MAP.violet },
      ],
      ambientClusters: [
        { x: 62, y: 235, color: 'cyan', scale: 0.94, angle: 0.25 },
        { x: 62, y: 485, color: 'emerald', scale: 0.94, angle: -0.25 },
        { x: 420, y: 38, color: 'amber', scale: 0.74, angle: 1.48 },
        { x: 420, y: 682, color: 'violet', scale: 0.74, angle: -1.48 },
        { x: 860, y: 38, color: 'cyan', scale: 0.74, angle: 1.66 },
        { x: 860, y: 682, color: 'rose', scale: 0.74, angle: -1.66 },
        { x: 1218, y: 255, color: 'amber', scale: 0.9, angle: 2.9 },
        { x: 1218, y: 465, color: 'emerald', scale: 0.9, angle: -2.9 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 190, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'West Core Emitter' },
        { id: 'e2', type: 'emitter', x: 660, y: 120, angle: 90, color: COLOR_MAP.amber, fixed: true, label: 'Zenith Solar Quartz' },
        { id: 's1', type: 'splitter', splitMode: 'fork90', x: 380, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Entry Wave Splitter' },
        { id: 'm1', type: 'amplifier', x: 540, y: 200, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Upper Amplifier' },
        { id: 'm2', type: 'amplifier', x: 540, y: 520, angle: 0, color: COLOR_MAP.rose, fixed: true, label: 'Lower Amplifier' },
        { id: 's2', type: 'splitter', splitMode: 'fork90', x: 840, y: 200, angle: 90, color: COLOR_MAP.violet, fixed: true, label: 'Northeast Wave Splitter' },
        { id: 's3', type: 'splitter', splitMode: 'fork90', x: 840, y: 520, angle: 315, color: COLOR_MAP.violet, fixed: true, label: 'Southeast Wave Splitter' },
        { id: 's4', type: 'splitter', splitMode: 'fork90', x: 660, y: 360, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Heart Wave Splitter' },
        { id: 'c1', type: 'collector', x: 1060, y: 200, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Crown Geode' },
        { id: 'c2', type: 'collector', x: 1060, y: 520, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Root Geode' },
        { id: 'c3', type: 'collector', x: 840, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Heart Geode' },
        { id: 'c4', type: 'collector', x: 660, y: 595, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Abyss Geode' },
      ],
      sockets: [
        { x: 380, y: 240 },
        { x: 380, y: 480 },
        { x: 540, y: 360 },
        { x: 960, y: 360 },
      ],
    },
    {
      id: 3,
      name: 'Prism Fork',
      seed: 4242,
      shards: 4,
      palette: {
        voidBg: '#050410',
        rockOuter: '#0e0a24',
        rockMid: '#181138',
        floorCenter: '#20184a',
        floorEdge: '#0c0920',
        rimGlow: '#b870ff',
        channelBase: '#2a1d54',
        channelGlow: '#d18cff',
      },
      contour: generateCaveContour(4242, 600, 330, 0.065),
      pillars: [
        { x: 108, y: 122, r: 22 },
        { x: 1172, y: 122, r: 22 },
        { x: 108, y: 598, r: 22 },
        { x: 1172, y: 598, r: 22 },
      ],
      barriers: [
        { id: 'b1', x1: 465, y1: 360, x2: 665, y2: 360, thickness: 26, kind: 'stone', label: 'Core Divider Barrier' },
        { id: 'b2', x1: 990, y1: 185, x2: 990, y2: 295, thickness: 20, kind: 'dampener', label: 'Upper Split Dampener' },
        { id: 'b3', x1: 990, y1: 425, x2: 990, y2: 535, thickness: 20, kind: 'dampener', label: 'Lower Split Dampener' },
      ],
      channels: [
        { id: 'W1', from: [190, 360], ctrl: [280, 360], to: [370, 360], color: COLOR_MAP.cyan },
        { id: 'W2', from: [370, 360], ctrl: [370, 300], to: [370, 240], color: COLOR_MAP.cyan },
        { id: 'W3', from: [370, 360], ctrl: [370, 420], to: [370, 480], color: COLOR_MAP.violet },
        { id: 'W4', from: [370, 240], ctrl: [555, 240], to: [740, 240], color: COLOR_MAP.cyan },
        { id: 'W5', from: [370, 480], ctrl: [555, 480], to: [740, 480], color: COLOR_MAP.violet },
        { id: 'W6', from: [740, 240], ctrl: [800, 180], to: [860, 120], color: COLOR_MAP.cyan },
        { id: 'W7', from: [740, 240], ctrl: [800, 300], to: [860, 360], color: COLOR_MAP.violet },
        { id: 'W8', from: [740, 480], ctrl: [800, 420], to: [860, 360], color: COLOR_MAP.cyan },
        { id: 'W9', from: [740, 480], ctrl: [800, 540], to: [860, 600], color: COLOR_MAP.violet },
      ],
      ambientClusters: [
        { x: 64, y: 245, color: 'violet', scale: 0.96, angle: 0.25 },
        { x: 64, y: 475, color: 'cyan', scale: 0.96, angle: -0.25 },
        { x: 295, y: 40, color: 'violet', scale: 0.78, angle: 1.45 },
        { x: 295, y: 680, color: 'cyan', scale: 0.78, angle: -1.45 },
        { x: 640, y: 36, color: 'amber', scale: 0.76, angle: 1.57 },
        { x: 640, y: 684, color: 'rose', scale: 0.76, angle: -1.57 },
        { x: 960, y: 42, color: 'emerald', scale: 0.74, angle: 1.75 },
        { x: 960, y: 678, color: 'violet', scale: 0.74, angle: -1.75 },
        { x: 1216, y: 360, color: 'cyan', scale: 1.0, angle: 3.14 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 190, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Origin Wave Emitter' },
        { id: 's0', type: 'splitter', splitMode: 'tSplit', x: 370, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Orthogonal T-Splitter' },
        { id: 'm1', type: 'deflector', x: 370, y: 240, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'North Deflector' },
        { id: 'm2', type: 'deflector', x: 370, y: 480, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'South Deflector' },
        { id: 's1', type: 'splitter', splitMode: 'fork90', x: 740, y: 240, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'North V-Fork Splitter' },
        { id: 's2', type: 'splitter', splitMode: 'fork90', x: 740, y: 480, angle: 45, color: COLOR_MAP.violet, fixed: true, label: 'South V-Fork Splitter' },
        { id: 'c1', type: 'collector', x: 860, y: 120, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Upper Split Geode' },
        { id: 'c2', type: 'collector', x: 860, y: 360, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Central Merge Geode' },
        { id: 'c3', type: 'collector', x: 860, y: 600, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Lower Split Geode' },
      ],
      sockets: [
        { x: 560, y: 240 },
        { x: 560, y: 480 },
        { x: 1065, y: 360 },
        { x: 280, y: 240 },
      ],
    },
    {
      id: 4,
      name: 'Null Junction',
      seed: 5505,
      shards: 3,
      palette: {
        voidBg: '#06030d',
        rockOuter: '#120a22',
        rockMid: '#1d1236',
        floorCenter: '#251945',
        floorEdge: '#0f0a21',
        rimGlow: '#ff6b98',
        channelBase: '#301d48',
        channelGlow: '#ff709e',
      },
      contour: generateCaveContour(5505, 600, 330, 0.06),
      pillars: [
        { x: 108, y: 122, r: 22 },
        { x: 1172, y: 122, r: 22 },
        { x: 108, y: 598, r: 22 },
        { x: 1172, y: 598, r: 22 },
      ],
      barriers: [
        { id: 'b1', x1: 310, y1: 285, x2: 530, y2: 285, thickness: 20, kind: 'stone', label: 'Upper Channel Wall W' },
        { id: 'b2', x1: 750, y1: 285, x2: 970, y2: 285, thickness: 20, kind: 'stone', label: 'Upper Channel Wall E' },
        { id: 'b3', x1: 310, y1: 435, x2: 530, y2: 435, thickness: 20, kind: 'stone', label: 'Lower Channel Wall W' },
        { id: 'b4', x1: 750, y1: 435, x2: 970, y2: 435, thickness: 20, kind: 'stone', label: 'Lower Channel Wall E' },
      ],
      // Narrow opposing-wave interference channels!
      channels: [
        {
          id: 'W1',
          from: [195, 200],
          ctrl: [640, 200],
          to: [1085, 200],
          color: COLOR_MAP.cyan,
          colorA: COLOR_MAP.cyan,
          colorB: COLOR_MAP.rose,
          dualWave: true,
          phaseA: 0,
          phaseB: 180,
        },
        {
          id: 'W2',
          from: [195, 360],
          ctrl: [640, 360],
          to: [1085, 360],
          color: COLOR_MAP.violet,
          colorA: COLOR_MAP.cyan,
          colorB: COLOR_MAP.rose,
          dualWave: true,
          phaseA: 0,
          phaseB: 180,
        },
        {
          id: 'W3',
          from: [195, 520],
          ctrl: [640, 520],
          to: [1085, 520],
          color: COLOR_MAP.emerald,
          colorA: COLOR_MAP.cyan,
          colorB: COLOR_MAP.amber,
          dualWave: true,
          phaseA: 0,
          phaseB: 0,
        },
      ],
      ambientClusters: [
        { x: 62, y: 200, color: 'cyan', scale: 0.9, angle: 0.15 },
        { x: 62, y: 360, color: 'violet', scale: 0.96, angle: 0.0 },
        { x: 62, y: 520, color: 'cyan', scale: 0.9, angle: -0.15 },
        { x: 1218, y: 200, color: 'rose', scale: 0.9, angle: 3.0 },
        { x: 1218, y: 360, color: 'rose', scale: 0.96, angle: 3.14 },
        { x: 1218, y: 520, color: 'amber', scale: 0.9, angle: -3.0 },
        { x: 640, y: 38, color: 'rose', scale: 0.78, angle: 1.57 },
        { x: 640, y: 682, color: 'emerald', scale: 0.78, angle: -1.57 },
      ],
      nodes: [
        // Row 1: Opposite phase head-on cancellation inside narrow channel W1
        { id: 'e1', type: 'emitter', x: 195, y: 200, angle: 0, phase: 0, color: COLOR_MAP.cyan, fixed: true, label: 'North Wave Emitter (+)' },
        { id: 'e2', type: 'emitter', x: 1085, y: 200, angle: 180, phase: 180, color: COLOR_MAP.rose, fixed: true, label: 'North Anti-Phase Emitter (−)' },
        // Row 2: Collector core trapped in cancellation until player flips phase with P!
        { id: 'e3', type: 'emitter', x: 195, y: 360, angle: 0, phase: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Center Wave Emitter (+)' },
        { id: 'c1', type: 'collector', x: 640, y: 360, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Null Core Geode' },
        { id: 'e4', type: 'emitter', x: 1085, y: 360, angle: 180, phase: 180, color: COLOR_MAP.rose, fixed: true, label: 'Center Anti-Phase Emitter (−)' },
        // Row 3: In-phase constructive wave boost showcase inside narrow channel W3
        { id: 'e5', type: 'emitter', x: 195, y: 520, angle: 0, phase: 0, color: COLOR_MAP.cyan, fixed: true, label: 'South Wave Emitter (+)' },
        { id: 'e6', type: 'emitter', x: 1085, y: 520, angle: 180, phase: 0, color: COLOR_MAP.amber, fixed: true, label: 'South In-Phase Emitter (+)' },
      ],
      sockets: [
        { x: 420, y: 200 },
        { x: 860, y: 200 },
        { x: 420, y: 520 },
        { x: 860, y: 520 },
      ],
    },
    {
      id: 5,
      name: 'Ripple Breach',
      seed: 6707,
      shards: 3,
      palette: {
        voidBg: '#07030c',
        rockOuter: '#14081e',
        rockMid: '#200f30',
        floorCenter: '#28153d',
        floorEdge: '#10081c',
        rimGlow: '#ff4d7d',
        channelBase: '#331538',
        channelGlow: '#ff4d7d',
      },
      contour: generateCaveContour(6707, 600, 330, 0.065),
      pillars: [
        { x: 108, y: 122, r: 22 },
        { x: 1172, y: 122, r: 22 },
        { x: 108, y: 598, r: 22 },
        { x: 1172, y: 598, r: 22 },
      ],
      barriers: [
        { id: 'b1', x1: 780, y1: 360, x2: 960, y2: 360, thickness: 24, kind: 'stone', label: 'East Core Barrier' },
        { id: 'b2', x1: 300, y1: 185, x2: 300, y2: 280, thickness: 20, kind: 'stone', label: 'West North Wall' },
        { id: 'b3', x1: 300, y1: 440, x2: 300, y2: 535, thickness: 20, kind: 'stone', label: 'West South Wall' },
      ],
      channels: [
        { id: 'W1', from: [200, 360], ctrl: [320, 360], to: [440, 360], color: COLOR_MAP.cyan },
        { id: 'W2', from: [440, 360], ctrl: [520, 280], to: [600, 200], color: COLOR_MAP.violet },
        { id: 'W3', from: [440, 360], ctrl: [520, 440], to: [600, 520], color: COLOR_MAP.violet },
        { id: 'W4', from: [600, 200], ctrl: [815, 200], to: [1030, 200], color: COLOR_MAP.cyan },
        { id: 'W5', from: [600, 520], ctrl: [815, 520], to: [1030, 520], color: COLOR_MAP.cyan },
      ],
      // Destructive ripples traveling down fault channels toward target geodes
      rippleChannels: [
        {
          id: 'R1',
          from: [680, 280],
          ctrl: [850, 230],
          to: [1030, 200],
          targetId: 'c1',
          interval: 2.7,
          speed: 0.24,
          color: '#ff3b6b',
        },
        {
          id: 'R2',
          from: [680, 440],
          ctrl: [850, 490],
          to: [1030, 520],
          targetId: 'c2',
          interval: 2.7,
          speed: 0.24,
          color: '#ff3b6b',
        },
      ],
      ambientClusters: [
        { x: 64, y: 240, color: 'rose', scale: 0.94, angle: 0.2 },
        { x: 64, y: 480, color: 'cyan', scale: 0.94, angle: -0.2 },
        { x: 450, y: 38, color: 'violet', scale: 0.78, angle: 1.5 },
        { x: 450, y: 682, color: 'violet', scale: 0.78, angle: -1.5 },
        { x: 860, y: 38, color: 'rose', scale: 0.76, angle: 1.65 },
        { x: 860, y: 682, color: 'rose', scale: 0.76, angle: -1.65 },
        { x: 1216, y: 240, color: 'emerald', scale: 0.92, angle: 2.95 },
        { x: 1216, y: 480, color: 'emerald', scale: 0.92, angle: -2.95 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 200, y: 360, angle: 0, phase: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Defense Wave Emitter' },
        { id: 's1', type: 'splitter', splitMode: 'fork90', x: 440, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Primary Wave Splitter' },
        { id: 'm1', type: 'deflector', x: 600, y: 200, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'North Quartz Deflector' },
        { id: 'm2', type: 'deflector', x: 600, y: 520, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'South Quartz Deflector' },
        { id: 'c1', type: 'collector', x: 1030, y: 200, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'North Target Geode' },
        { id: 'c2', type: 'collector', x: 1030, y: 520, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'South Target Geode' },
      ],
      sockets: [
        { x: 520, y: 280 },
        { x: 520, y: 440 },
        { x: 680, y: 360 },
      ],
    },
  ];

  global.GeodeLevels = {
    WORLD_W,
    WORLD_H,
    PLAY_AREA,
    COLOR_MAP,
    CHAMBERS,
  };
})(window);

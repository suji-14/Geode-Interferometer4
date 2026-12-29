/**
 * Hand-crafted subterranean crystal cave chambers for Phase I.
 * Logical coordinate space: 1280 x 720 (rendered cleanly to fill any viewport).
 */
(function (global) {
  'use strict';

  const WORLD_W = 1280;
  const WORLD_H = 720;

  const COLOR_MAP = {
    cyan: '#38f6ff',
    violet: '#bc72ff',
    amber: '#ffca55',
    emerald: '#48ffbd',
    rose: '#ff69b4',
  };

  /**
   * Build a rugged organic cave contour polygon around the chamber center.
   */
  function generateCaveContour(seed, rx, ry, jag = 0.1) {
    const rand = GeodeUtils.mulberry32(seed);
    const pts = [];
    const count = 44;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const harmonic =
        Math.sin(a * 3 + seed * 0.17) * 0.05 +
        Math.cos(a * 5 - seed * 0.31) * 0.035 +
        Math.sin(a * 7 + seed * 0.53) * 0.02;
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
      shards: 2,
      palette: {
        voidBg: '#04060e',
        rockOuter: '#0b0f20',
        rockMid: '#121831',
        floorCenter: '#17213e',
        floorEdge: '#0b1024',
        rimGlow: '#2998c9',
        channelBase: '#1b3556',
        channelGlow: '#38f6ff',
      },
      contour: generateCaveContour(1042, 540, 290, 0.085),
      pillars: [
        { x: 380, y: 165, r: 28 },
        { x: 380, y: 555, r: 26 },
        { x: 1065, y: 360, r: 30 },
      ],
      // Curved magical ley-line energy channels carved into the cavern floor
      channels: [
        { from: [230, 360], ctrl: [360, 330], to: [500, 360], color: COLOR_MAP.cyan },
        { from: [500, 360], ctrl: [580, 240], to: [690, 170], color: COLOR_MAP.violet },
        { from: [500, 360], ctrl: [580, 480], to: [690, 550], color: COLOR_MAP.violet },
        { from: [690, 170], ctrl: [830, 145], to: [980, 170], color: COLOR_MAP.amber },
        { from: [690, 550], ctrl: [830, 575], to: [980, 550], color: COLOR_MAP.emerald },
        { from: [980, 170], ctrl: [1045, 360], to: [980, 550], color: COLOR_MAP.cyan },
        { from: [230, 360], ctrl: [155, 220], to: [255, 130], color: COLOR_MAP.violet },
        { from: [230, 360], ctrl: [155, 500], to: [255, 590], color: COLOR_MAP.cyan },
      ],
      // Ambient non-interactive glowing quartz clusters around the cavern walls
      ambientClusters: [
        { x: 145, y: 240, color: 'violet', scale: 1.05, angle: 0.4 },
        { x: 165, y: 485, color: 'cyan', scale: 0.95, angle: -0.5 },
        { x: 255, y: 128, color: 'cyan', scale: 0.85, angle: 0.9 },
        { x: 265, y: 595, color: 'violet', scale: 0.9, angle: -0.9 },
        { x: 525, y: 105, color: 'amber', scale: 0.78, angle: 1.45 },
        { x: 520, y: 615, color: 'cyan', scale: 0.82, angle: -1.35 },
        { x: 830, y: 92, color: 'violet', scale: 0.85, angle: 1.65 },
        { x: 825, y: 622, color: 'emerald', scale: 0.82, angle: -1.6 },
        { x: 1120, y: 210, color: 'cyan', scale: 1.0, angle: 2.5 },
        { x: 1118, y: 515, color: 'rose', scale: 0.95, angle: -2.5 },
        { x: 1145, y: 365, color: 'violet', scale: 1.15, angle: 3.14 },
        { x: 350, y: 270, color: 'cyan', scale: 0.52, angle: 0.2 },
        { x: 350, y: 455, color: 'violet', scale: 0.48, angle: -0.3 },
        { x: 860, y: 360, color: 'amber', scale: 0.62, angle: 2.2 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 230, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Aether Emitter' },
        { id: 's1', type: 'splitter', x: 500, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Amethyst Splitter' },
        { id: 'm1', type: 'deflector', x: 690, y: 170, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Quartz Deflector' },
        { id: 'a1', type: 'amplifier', x: 835, y: 170, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Citrine Amplifier' },
        { id: 'm2', type: 'deflector', x: 690, y: 550, angle: 45, color: COLOR_MAP.cyan, fixed: true, label: 'Quartz Deflector' },
        { id: 'c1', type: 'collector', x: 980, y: 170, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'North Geode Core' },
        { id: 'c2', type: 'collector', x: 980, y: 550, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'South Geode Core' },
      ],
      sockets: [
        { x: 640, y: 360 },
        { x: 835, y: 550 },
        { x: 500, y: 170 },
        { x: 500, y: 550 },
      ],
    },
    {
      id: 1,
      name: 'Twin Fault',
      seed: 2088,
      shards: 3,
      palette: {
        voidBg: '#06040f',
        rockOuter: '#100c24',
        rockMid: '#181336',
        floorCenter: '#201b45',
        floorEdge: '#0e0b22',
        rimGlow: '#9d59e8',
        channelBase: '#2d2054',
        channelGlow: '#bc72ff',
      },
      contour: generateCaveContour(2088, 550, 292, 0.095),
      pillars: [
        { x: 625, y: 118, r: 28 },
        { x: 625, y: 602, r: 28 },
        { x: 900, y: 360, r: 26 },
      ],
      channels: [
        { from: [200, 220], ctrl: [310, 200], to: [420, 220], color: COLOR_MAP.cyan },
        { from: [200, 500], ctrl: [310, 520], to: [420, 500], color: COLOR_MAP.rose },
        { from: [420, 220], ctrl: [560, 360], to: [700, 500], color: COLOR_MAP.cyan },
        { from: [420, 500], ctrl: [560, 360], to: [700, 220], color: COLOR_MAP.rose },
        { from: [700, 220], ctrl: [850, 205], to: [1000, 220], color: COLOR_MAP.amber },
        { from: [700, 500], ctrl: [850, 515], to: [1000, 500], color: COLOR_MAP.violet },
        { from: [560, 360], ctrl: [710, 360], to: [860, 360], color: COLOR_MAP.emerald },
      ],
      ambientClusters: [
        { x: 135, y: 195, color: 'cyan', scale: 0.96, angle: 0.35 },
        { x: 132, y: 360, color: 'violet', scale: 1.08, angle: 0.0 },
        { x: 140, y: 528, color: 'rose', scale: 0.96, angle: -0.35 },
        { x: 350, y: 112, color: 'cyan', scale: 0.78, angle: 1.15 },
        { x: 355, y: 608, color: 'rose', scale: 0.82, angle: -1.15 },
        { x: 785, y: 100, color: 'amber', scale: 0.84, angle: 1.65 },
        { x: 790, y: 622, color: 'violet', scale: 0.88, angle: -1.65 },
        { x: 1095, y: 195, color: 'emerald', scale: 0.95, angle: 2.55 },
        { x: 1135, y: 360, color: 'rose', scale: 1.05, angle: 3.14 },
        { x: 1095, y: 525, color: 'cyan', scale: 0.95, angle: -2.55 },
        { x: 315, y: 360, color: 'amber', scale: 0.54, angle: 0.1 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 200, y: 220, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Cyan Fault Emitter' },
        { id: 'e2', type: 'emitter', x: 200, y: 500, angle: 0, color: COLOR_MAP.rose, fixed: true, label: 'Rose Fault Emitter' },
        { id: 'a1', type: 'amplifier', x: 420, y: 220, angle: 45, color: COLOR_MAP.amber, fixed: true, label: 'Upper Phase Amplifier' },
        { id: 'a2', type: 'amplifier', x: 420, y: 500, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Lower Phase Amplifier' },
        { id: 'm1', type: 'deflector', x: 700, y: 220, angle: 90, color: COLOR_MAP.rose, fixed: true, label: 'North Fault Prism' },
        { id: 'm2', type: 'deflector', x: 700, y: 500, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'South Fault Prism' },
        { id: 'c1', type: 'collector', x: 1000, y: 220, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Upper Geode' },
        { id: 'c2', type: 'collector', x: 1000, y: 500, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Lower Geode' },
      ],
      sockets: [
        { x: 560, y: 360 },
        { x: 850, y: 220 },
        { x: 850, y: 500 },
        { x: 700, y: 360 },
      ],
    },
    {
      id: 2,
      name: 'Heart of the Geode',
      seed: 31415,
      shards: 4,
      palette: {
        voidBg: '#03080f',
        rockOuter: '#091422',
        rockMid: '#0f2036',
        floorCenter: '#162d47',
        floorEdge: '#08121f',
        rimGlow: '#39e3b5',
        channelBase: '#183d4a',
        channelGlow: '#48ffbd',
      },
      contour: generateCaveContour(31415, 558, 295, 0.08),
      pillars: [
        { x: 290, y: 175, r: 26 },
        { x: 290, y: 545, r: 26 },
        { x: 1015, y: 360, r: 26 },
      ],
      channels: [
        { from: [195, 360], ctrl: [295, 360], to: [400, 360], color: COLOR_MAP.cyan },
        { from: [400, 360], ctrl: [460, 260], to: [560, 200], color: COLOR_MAP.violet },
        { from: [400, 360], ctrl: [460, 460], to: [560, 520], color: COLOR_MAP.violet },
        { from: [560, 200], ctrl: [690, 182], to: [820, 200], color: COLOR_MAP.amber },
        { from: [560, 520], ctrl: [690, 538], to: [820, 520], color: COLOR_MAP.rose },
        { from: [820, 200], ctrl: [930, 188], to: [1045, 200], color: COLOR_MAP.emerald },
        { from: [820, 520], ctrl: [930, 532], to: [1045, 520], color: COLOR_MAP.emerald },
        { from: [640, 110], ctrl: [640, 235], to: [640, 360], color: COLOR_MAP.amber },
        { from: [640, 360], ctrl: [730, 360], to: [820, 360], color: COLOR_MAP.cyan },
        { from: [640, 360], ctrl: [640, 480], to: [640, 600], color: COLOR_MAP.amber },
        { from: [820, 200], ctrl: [855, 280], to: [820, 360], color: COLOR_MAP.cyan },
        { from: [820, 520], ctrl: [855, 440], to: [820, 360], color: COLOR_MAP.violet },
      ],
      ambientClusters: [
        { x: 128, y: 230, color: 'cyan', scale: 1.0, angle: 0.45 },
        { x: 132, y: 495, color: 'emerald', scale: 0.96, angle: -0.45 },
        { x: 465, y: 102, color: 'amber', scale: 0.85, angle: 1.35 },
        { x: 465, y: 618, color: 'violet', scale: 0.85, angle: -1.35 },
        { x: 830, y: 98, color: 'cyan', scale: 0.88, angle: 1.7 },
        { x: 830, y: 622, color: 'rose', scale: 0.88, angle: -1.7 },
        { x: 1122, y: 195, color: 'amber', scale: 0.98, angle: 2.55 },
        { x: 1140, y: 360, color: 'cyan', scale: 1.15, angle: 3.14 },
        { x: 1120, y: 525, color: 'emerald', scale: 0.98, angle: -2.55 },
        { x: 485, y: 360, color: 'emerald', scale: 0.52, angle: 0.3 },
      ],
      nodes: [
        { id: 'e1', type: 'emitter', x: 195, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'West Core Emitter' },
        { id: 'e2', type: 'emitter', x: 640, y: 110, angle: 90, color: COLOR_MAP.amber, fixed: true, label: 'Zenith Solar Quartz' },
        { id: 's1', type: 'splitter', x: 400, y: 360, angle: 0, color: COLOR_MAP.violet, fixed: true, label: 'Entry Splitter' },
        { id: 'm1', type: 'amplifier', x: 560, y: 200, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Upper Amplifier' },
        { id: 'm2', type: 'amplifier', x: 560, y: 520, angle: 0, color: COLOR_MAP.rose, fixed: true, label: 'Lower Amplifier' },
        { id: 's2', type: 'splitter', x: 820, y: 200, angle: 90, color: COLOR_MAP.violet, fixed: true, label: 'Northeast Splitter' },
        { id: 's3', type: 'splitter', x: 820, y: 520, angle: 315, color: COLOR_MAP.violet, fixed: true, label: 'Southeast Splitter' },
        { id: 's4', type: 'splitter', x: 640, y: 360, angle: 0, color: COLOR_MAP.amber, fixed: true, label: 'Heart Prism Splitter' },
        { id: 'c1', type: 'collector', x: 1045, y: 200, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Crown Geode' },
        { id: 'c2', type: 'collector', x: 1045, y: 520, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Root Geode' },
        { id: 'c3', type: 'collector', x: 820, y: 360, angle: 0, color: COLOR_MAP.cyan, fixed: true, label: 'Heart Geode' },
        { id: 'c4', type: 'collector', x: 640, y: 600, angle: 0, color: COLOR_MAP.emerald, fixed: true, label: 'Abyss Geode' },
      ],
      sockets: [
        { x: 400, y: 200 },
        { x: 400, y: 520 },
        { x: 935, y: 360 },
      ],
    },
  ];

  global.GeodeLevels = {
    WORLD_W,
    WORLD_H,
    COLOR_MAP,
    CHAMBERS,
  };
})(window);

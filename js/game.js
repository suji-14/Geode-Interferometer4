/**
 * Geode Interferometer — Phase II controller.
 * Manages single-screen layout telemetry, barrier collisions, wave channel
 * optical ray-tracing, target readout panel, and user interactions.
 */
(function () {
  'use strict';

  const U = window.GeodeUtils;
  const { CHAMBERS, COLOR_MAP } = window.GeodeLevels;

  const canvas = document.getElementById('cave-canvas');
  const renderer = new CaveRenderer(canvas);
  const waveSystem = new WaveSystem();
  const interferenceSystem = new InterferenceSystem();
  const rippleSystem = new RippleSystem();
  const barrierSystem = new BarrierSystem();
  const shardSystem = new ShardSystem();
  const audio = new CrystalAudio();

  // Layout & HUD elements
  const elWorkspace = document.getElementById('play-workspace');
  const elChamberName = document.getElementById('chamber-name');
  const elLevel = document.getElementById('metric-level');
  const elScore = document.getElementById('metric-score');
  const elTime = document.getElementById('metric-time');
  const elCancelled = document.getElementById('metric-cancelled');
  const elBarrierColor = document.getElementById('metric-barrier-color');
  const elLives = document.getElementById('metric-lives');
  const elInspectorCard = document.getElementById('inspector-card');
  const elInspectorDot = document.getElementById('inspector-dot');
  const elInspectorTitle = document.getElementById('inspector-title');
  const elInspectorHint = document.getElementById('inspector-hint');
  const elInspectorMeta = document.getElementById('inspector-meta');
  const elHarmonyBanner = document.getElementById('harmony-banner');
  const elHarmonyKicker = document.getElementById('harmony-kicker');
  const elHarmonyTitle = document.getElementById('harmony-title');
  const elHarmonySub = document.getElementById('harmony-sub');
  const elBtnGrid = document.getElementById('btn-grid');
  const elBtnChannels = document.getElementById('btn-channels');
  const elBtnLegend = document.getElementById('btn-legend');
  const elBtnPulse = document.getElementById('btn-pulse');
  const elBtnSpeed = document.getElementById('btn-speed');
  const elBtnTiming = document.getElementById('btn-timing');
  const elBtnSplitMode = document.getElementById('btn-split-mode');
  const elBtnPhase = document.getElementById('btn-phase');
  const elBtnControls = document.getElementById('btn-controls');
  const elControlsModal = document.getElementById('controls-modal');
  const elBtnCloseControls = document.getElementById('btn-close-controls');
  const elBtnMenu = document.getElementById('btn-menu');
  const elMainMenu = document.getElementById('main-menu');
  const elBtnCloseMenu = document.getElementById('btn-close-menu');
  const elBtnBannerMenu = document.getElementById('btn-banner-menu');
  const elBtnAudio = document.getElementById('btn-audio');
  const elBtnNext = document.getElementById('btn-next-chamber');
  const elBtnRetry = document.getElementById('btn-retry-chamber');
  const elBtnDismiss = document.getElementById('btn-dismiss-banner');

  const SPEED_STEPS = [
    { mult: 1.0, label: 'Speed: 1×' },
    { mult: 1.65, label: 'Speed: 1.6×' },
    { mult: 0.5, label: 'Speed: 0.5×' },
  ];
  let speedIdx = 0;

  const TIMING_STEPS = [
    { sec: 3.0, label: 'Timing: 3.0s' },
    { sec: 2.0, label: 'Timing: 2.0s' },
    { sec: 4.5, label: 'Timing: 4.5s' },
  ];
  let timingIdx = 0;

  const NODE_HIT_RADIUS = 34;
  const NODE_BEAM_RADIUS = 24;
  const MAX_RAYS = 48;
  const MAX_BOUNCES = 12;

  const state = {
    chamberIndex: 0,
    chamber: CHAMBERS[0],
    nodes: [],
    sockets: [],
    shards: 0,
    mode: 'rotate',
    showGrid: true,
    showChannels: true,
    showLegend: true,
    selectedId: null,
    hoverId: null,
    hoverBarrierId: null,
    hoverHazardId: null,
    hoverChannelId: null,
    hoverSocketIdx: -1,
    beamSegments: [],
    interferences: [],
    connectedCollectors: 0,
    totalCollectors: 0,
    resonanceRatio: 0,
    moves: 0,
    score: 0,
    timeLeft: 90,
    lives: 3,
    wavesCancelled: 0,
    outcome: null,
    harmonized: false,
    bannerDismissed: false,
    nextPlacedUid: 1,
    waveSystem,
    interferenceSystem,
    rippleSystem,
    barrierSystem,
    shardSystem,
    dragState: {
      active: false,
      pending: false,
      nodeId: null,
      startX: 0,
      startY: 0,
      worldX: 0,
      worldY: 0,
      snapTarget: null,
      collidingShard: null,
    },
  };

  function cloneNodes(chamber) {
    return chamber.nodes.map((n) => ({
      ...n,
      visualX: n.x,
      visualY: n.y,
      visualAngle: n.angle,
      phase: n.phase !== undefined ? n.phase : 0,
      incomingPhases: [],
      cancelled: false,
      disruptTimer: 0,
      energized: n.type === 'emitter',
      hitPower: 0,
      placed: false,
      movable: n.type === 'splitter',
    }));
  }

  function loadChamber(index) {
    state.chamberIndex = ((index % CHAMBERS.length) + CHAMBERS.length) % CHAMBERS.length;
    state.chamber = CHAMBERS[state.chamberIndex];
    state.nodes = cloneNodes(state.chamber);
    state.sockets = state.chamber.sockets.map((s) => ({ ...s, occupiedBy: null }));
    state.shards = state.chamber.shards;
    state.selectedId = null;
    state.hoverId = null;
    state.hoverBarrierId = null;
    state.hoverHazardId = null;
    state.hoverChannelId = null;
    state.hoverSocketIdx = -1;
    state.moves = 0;
    state.timeLeft = 90;
    state.lives = 3;
    state.wavesCancelled = 0;
    state.outcome = null;
    state.harmonized = false;
    state.bannerDismissed = false;
    state.nextPlacedUid = 1;
    state.dragState.active = false;
    state.dragState.pending = false;
    state.dragState.nodeId = null;
    state.dragState.snapTarget = null;

    waveSystem.initChamber(state.chamber);
    interferenceSystem.initChamber(state.chamber);
    rippleSystem.initChamber(state.chamber);
    barrierSystem.initChamber(state.chamber);
    shardSystem.initChamber(state.chamber);

    elChamberName.textContent = state.chamber.name;
    document.querySelectorAll('.chamber-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.chamber) === state.chamberIndex);
    });
    elHarmonyBanner.classList.add('hidden');
    elHarmonyBanner.classList.remove('lose');
    recomputeBeams(true);
    syncHud();
  }

  function triggerWin(reason) {
    if (state.outcome) return;
    state.outcome = 'win';
    state.harmonized = true;
    state.score += 500;
    audio.playChamberHarmonized();
    elHarmonyBanner.classList.remove('hidden', 'lose');
    if (elHarmonyKicker) elHarmonyKicker.textContent = 'Victory!';
    elHarmonyTitle.textContent = `${state.chamber.name} Cleared`;
    if (elHarmonySub) elHarmonySub.textContent = reason;
    elBtnNext.textContent = state.chamberIndex < CHAMBERS.length - 1 ? 'Next Level →' : 'Replay Level 1';
    syncHud();
  }

  function triggerLose(reason) {
    if (state.outcome) return;
    state.outcome = 'lose';
    audio.playRippleBreach();
    elHarmonyBanner.classList.remove('hidden');
    elHarmonyBanner.classList.add('lose');
    if (elHarmonyKicker) elHarmonyKicker.textContent = 'Defeat!';
    elHarmonyTitle.textContent = `${state.chamber.name} Failed`;
    if (elHarmonySub) elHarmonySub.textContent = reason;
    syncHud();
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    updateCursor();
  }

  function toggleGrid() {
    state.showGrid = !state.showGrid;
    elBtnGrid.classList.toggle('active', state.showGrid);
  }

  function toggleChannels() {
    state.showChannels = !state.showChannels;
    elBtnChannels.classList.toggle('active', state.showChannels);
  }

  function toggleLegend() {
    state.showLegend = !state.showLegend;
    elBtnLegend.classList.toggle('active', state.showLegend);
    elWorkspace.classList.toggle('legend-collapsed', !state.showLegend);
    requestAnimationFrame(() => renderer.resize());
  }

  function emitWaveSurge() {
    waveSystem.emitBurst();
    audio.playWavePulse();
    for (const n of state.nodes) {
      if (n.type === 'emitter') {
        renderer.spawnSparks(n.x, n.y, n.color, 10);
      }
    }
    syncHud();
  }

  function cycleWaveSpeed() {
    speedIdx = (speedIdx + 1) % SPEED_STEPS.length;
    const step = SPEED_STEPS[speedIdx];
    waveSystem.speedMultiplier = step.mult;
    elBtnSpeed.textContent = step.label;
    elBtnSpeed.classList.toggle('active', step.mult !== 1.0);
  }

  function cycleBarrierTiming() {
    timingIdx = (timingIdx + 1) % TIMING_STEPS.length;
    const step = TIMING_STEPS[timingIdx];
    barrierSystem.setIntervalSeconds(step.sec);
    elBtnTiming.textContent = step.label;
    elBtnTiming.classList.toggle('active', step.sec !== 3.0);
    syncHud();
  }

  function updateCursor() {
    if (state.dragState.active) {
      canvas.style.cursor = state.dragState.collidingShard ? 'not-allowed' : 'grabbing';
    } else if ((state.mode === 'place' || state.mode === 'placeSplitter') && state.hoverSocketIdx >= 0 && state.shards > 0) {
      const sock = state.sockets[state.hoverSocketIdx];
      canvas.style.cursor = sock && shardSystem.isNodeDangerous(sock) ? 'not-allowed' : 'copy';
    } else if (state.mode === 'move' && state.hoverSocketIdx >= 0 && getSelectedSplitter()) {
      const sock = state.sockets[state.hoverSocketIdx];
      canvas.style.cursor = sock && shardSystem.isNodeDangerous(sock) ? 'not-allowed' : 'move';
    } else if (state.hoverId) {
      const n = state.nodes.find((x) => x.id === state.hoverId);
      if (state.mode === 'remove' && n && !n.fixed) {
        canvas.style.cursor = 'not-allowed';
      } else if (state.mode === 'move' && n && n.type === 'splitter') {
        canvas.style.cursor = 'grab';
      } else if (n && n.type !== 'collector') {
        canvas.style.cursor = n.type === 'splitter' ? 'grab' : 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
    } else if (state.hoverBarrierId) {
      canvas.style.cursor = 'help';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  function getSelectedSplitter() {
    const n = state.selectedId ? state.nodes.find((x) => x.id === state.selectedId) : null;
    return n && n.type === 'splitter' ? n : null;
  }

  /**
   * Ensure a socket exists at (x, y) so a vacated splitter position stays reusable.
   */
  function ensureSocketAt(x, y) {
    let idx = state.sockets.findIndex((s) => U.dist(s.x, s.y, x, y) < 12);
    if (idx === -1) {
      state.sockets.push({ x, y, occupiedBy: null });
      idx = state.sockets.length - 1;
    }
    return idx;
  }

  function findMoveSnapTarget(wx, wy, movingNodeId) {
    let best = null;
    let bestDist = 48;
    for (let i = 0; i < state.sockets.length; i++) {
      const s = state.sockets[i];
      if (s.occupiedBy || shardSystem.isNodeDangerous(s)) continue;
      const d = U.dist(wx, wy, s.x, s.y);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: 'socket', index: i, x: s.x, y: s.y };
      }
    }
    for (const n of state.nodes) {
      if (n.id === movingNodeId || n.type !== 'splitter') continue;
      const d = U.dist(wx, wy, n.x, n.y);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: 'swap', nodeId: n.id, x: n.x, y: n.y };
      }
    }
    return best;
  }

  function spawnMoveTrail(x1, y1, x2, y2, color) {
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      renderer.spawnSparks(U.lerp(x1, x2, t), U.lerp(y1, y2, t), color, 2);
    }
  }

  function moveSplitterToSocket(node, socketIdx) {
    const targetSocket = state.sockets[socketIdx];
    if (!node || node.type !== 'splitter' || !targetSocket || targetSocket.occupiedBy) return false;

    if (shardSystem.isNodeDangerous(targetSocket)) {
      renderer.spawnSparks(targetSocket.x, targetSocket.y, '#ff3b5c', 12);
      audio.playCollisionBlocked();
      return false;
    }

    const oldX = node.x;
    const oldY = node.y;
    const prevSocketIdx = ensureSocketAt(oldX, oldY);
    state.sockets[prevSocketIdx].occupiedBy = null;

    node.x = targetSocket.x;
    node.y = targetSocket.y;
    targetSocket.occupiedBy = node.id;
    state.moves += 1;

    spawnMoveTrail(oldX, oldY, node.x, node.y, COLOR_MAP.emerald);
    audio.playMove();
    recomputeBeams(false);
    return true;
  }

  function swapSplitters(nodeA, nodeB) {
    if (!nodeA || !nodeB || nodeA.id === nodeB.id || nodeA.type !== 'splitter' || nodeB.type !== 'splitter') return false;
    const ax = nodeA.x;
    const ay = nodeA.y;
    const bx = nodeB.x;
    const by = nodeB.y;
    const sockA = ensureSocketAt(ax, ay);
    const sockB = ensureSocketAt(bx, by);

    nodeA.x = bx;
    nodeA.y = by;
    nodeB.x = ax;
    nodeB.y = ay;
    state.sockets[sockA].occupiedBy = nodeB.id;
    state.sockets[sockB].occupiedBy = nodeA.id;
    state.moves += 1;

    spawnMoveTrail(ax, ay, bx, by, COLOR_MAP.violet);
    audio.playMove();
    recomputeBeams(false);
    return true;
  }

  function moveSelectedSplitterByDirection(dirX, dirY) {
    let splitter = getSelectedSplitter();
    if (!splitter) {
      splitter = state.nodes.find((n) => n.type === 'splitter');
      if (!splitter) return;
      state.selectedId = splitter.id;
    }

    const candidates = [];
    for (let i = 0; i < state.sockets.length; i++) {
      const s = state.sockets[i];
      if (s.occupiedBy || shardSystem.isNodeDangerous(s)) continue;
      candidates.push({ kind: 'socket', index: i, x: s.x, y: s.y });
    }
    for (const n of state.nodes) {
      if (n.id === splitter.id || n.type !== 'splitter') continue;
      candidates.push({ kind: 'swap', node: n, x: n.x, y: n.y });
    }

    let best = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      const vx = c.x - splitter.x;
      const vy = c.y - splitter.y;
      const d = Math.hypot(vx, vy);
      if (d < 8) continue;
      const align = (vx * dirX + vy * dirY) / d;
      if (align < 0.25) continue;
      const score = d + (1 - align) * 260;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }

    if (!best) return;
    if (best.kind === 'socket') {
      moveSplitterToSocket(splitter, best.index);
    } else {
      swapSplitters(splitter, best.node);
    }
  }

  function toggleControlsModal(forceState) {
    const show = forceState !== undefined ? forceState : elControlsModal.classList.contains('hidden');
    elControlsModal.classList.toggle('hidden', !show);
    elBtnControls.classList.toggle('active', show);
  }

  function toggleMainMenu(forceState) {
    if (!elMainMenu) return;
    const show = forceState !== undefined ? forceState : elMainMenu.classList.contains('hidden');
    elMainMenu.classList.toggle('hidden', !show);
    if (elBtnMenu) elBtnMenu.classList.toggle('active', show);
  }

  function cycleSelectedSplitter(dir = 1) {
    const splitters = state.nodes.filter((n) => n.type === 'splitter');
    if (splitters.length === 0) return;
    const curIdx = splitters.findIndex((s) => s.id === state.selectedId);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + splitters.length) % splitters.length;
    const next = splitters[nextIdx];
    state.selectedId = next.id;
    renderer.spawnSparks(next.x, next.y, COLOR_MAP.violet, 6);
    syncHud();
    updateCursor();
  }

  /**
   * Trace a single ray against cave contour walls, basalt pillars,
   * strategic barriers (stone / dampener), and crystal nodes.
   */
  function castRay(ox, oy, dx, dy, ignoreId) {
    let bestT = 1800;
    let hitType = 'wall';
    let hitKind = 'wall';
    let hitNode = null;

    // 1. Cave contour walls
    const contour = state.chamber.contour;
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i];
      const b = contour[(i + 1) % contour.length];
      const t = U.raySegmentIntersect(ox, oy, dx, dy, a.x, a.y, b.x, b.y, 4);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'wall';
        hitKind = 'cave';
        hitNode = null;
      }
    }

    // 2. Corner basalt pillars
    for (const p of state.chamber.pillars) {
      const t = U.rayCircleIntersect(ox, oy, dx, dy, p.x, p.y, p.r, 4);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'wall';
        hitKind = 'stone';
        hitNode = null;
      }
    }

    // 3. Strategic Barriers (stone walls, dampeners, & color-coded dynamic gates)
    const hs = shardSystem.hitTest(wx, wy);
    if (hs) {
      return { type: 'hazardShard', shard: hs };
    }
    for (const b of barrierSystem.barriers) {
      if (!barrierSystem.doesBlock(b)) continue;
      const t = U.rayBarrierIntersect(ox, oy, dx, dy, b, 4);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'wall';
        hitKind = b.isColorCoded ? b.colorState : b.kind;
        hitNode = null;
      }
    }

    // 4. Dangerous Resonant Crystal Shards
    let hitShard = null;
    const shardHit = shardSystem.rayIntersectCore(ox, oy, dx, dy, 6);
    if (shardHit && shardHit.t < bestT) {
      bestT = shardHit.t;
      hitType = 'hazardShard';
      hitKind = 'hazardShard';
      hitNode = null;
      hitShard = shardHit.shard;
    }

    // 5. Crystal nodes
    for (const node of state.nodes) {
      if (node.id === ignoreId) continue;
      const t = U.rayCircleIntersect(ox, oy, dx, dy, node.x, node.y, NODE_BEAM_RADIUS, 6);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'node';
        hitKind = node.type;
        hitNode = node;
        hitShard = null;
      }
    }

    return {
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      t: bestT,
      hitType,
      hitKind,
      hitNode,
      hitShard,
    };
  }

  function recomputeBeams(silent = false) {
    const prevConnected = new Set(
      state.nodes.filter((n) => n.type === 'collector' && n.energized).map((n) => n.id)
    );

    for (const n of state.nodes) {
      n.energized = n.type === 'emitter';
      n.hitPower = n.type === 'emitter' ? 1 : 0;
      n.incomingPhases = [];
      n.cancelled = false;
    }
    shardSystem.resetFrame();

    const queue = [];
    for (const n of state.nodes) {
      if (n.type === 'emitter') {
        queue.push({
          ox: n.x,
          oy: n.y,
          angle: n.angle,
          phaseDeg: n.phase !== undefined ? n.phase : 0,
          color: n.color,
          power: 1,
          ignoreId: n.id,
          depth: 0,
          phase: n.x * 0.013,
          fromSplitter: false,
          sourceNodeId: n.id,
        });
      }
    }

    const segments = [];
    const seenNodeAngle = new Set();
    let raysProcessed = 0;

    while (queue.length > 0 && raysProcessed < MAX_RAYS) {
      const ray = queue.shift();
      raysProcessed++;

      const rad = U.degToRad(ray.angle);
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const hit = castRay(ray.ox, ray.oy, dx, dy, ray.ignoreId);

      segments.push({
        x1: ray.ox,
        y1: ray.oy,
        x2: hit.x,
        y2: hit.y,
        color: ray.color,
        power: ray.power,
        phase: ray.phase,
        phaseDeg: ray.phaseDeg,
        hitWall: hit.hitType === 'wall',
        hitKind: hit.hitKind,
        fromSplitter: Boolean(ray.fromSplitter),
        sourceNodeId: ray.sourceNodeId,
      });

      if (hit.hitType === 'hazardShard' && hit.hitShard) {
        const hs = hit.hitShard;
        hs.hitCount += 1;
        if (hs.hitCount >= 2) {
          hs.stabilized = true;
        } else if (ray.depth < MAX_BOUNCES) {
          // Dangerous shard scrambles phase (+180°) and deflects the wave off-course!
          const key = `${hs.id}|${Math.round(ray.angle)}|${ray.phaseDeg}`;
          if (!seenNodeAngle.has(key)) {
            seenNodeAngle.add(key);
            queue.push({
              ox: hs.x,
              oy: hs.y,
              angle: ray.angle + hs.deflectDeg,
              phaseDeg: (ray.phaseDeg + hs.phaseShift) % 360,
              color: '#ff44cc',
              power: Math.max(0.75, ray.power * 0.85),
              ignoreId: hs.id,
              depth: ray.depth + 1,
              phase: ray.phase + 1.9,
              fromSplitter: false,
              sourceNodeId: hs.id,
            });
          }
        }
        continue;
      }

      if (hit.hitType === 'node' && hit.hitNode) {
        const target = hit.hitNode;
        target.energized = true;
        target.hitPower += ray.power;
        target.incomingPhases.push(ray.phaseDeg);

        if (target.type === 'collector' || ray.depth >= MAX_BOUNCES) {
          continue;
        }

        const key = `${target.id}|${Math.round(target.angle)}|${ray.phaseDeg}|${ray.color}|${Math.round(ray.power * 10)}`;
        if (seenNodeAngle.has(key)) continue;
        seenNodeAngle.add(key);

        if (target.type === 'deflector') {
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle,
            phaseDeg: ray.phaseDeg,
            color: U.mixHexToHex(ray.color, target.color, 0.25),
            power: ray.power,
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 1.2,
            fromSplitter: false,
            sourceNodeId: target.id,
          });
        } else if (target.type === 'amplifier') {
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle,
            phaseDeg: ray.phaseDeg,
            color: U.mixHexToHex(ray.color, target.color, 0.55),
            power: Math.min(2, ray.power * 1.45),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 0.8,
            fromSplitter: false,
            sourceNodeId: target.id,
          });
        } else if (target.type === 'splitter') {
          const splitCfg = U.getSplitConfig(target.splitMode);
          const branchColorA = U.mixHexToHex(ray.color, COLOR_MAP.cyan, 0.45);
          const branchColorB = U.mixHexToHex(ray.color, COLOR_MAP.violet, 0.55);
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle - splitCfg.spread,
            phaseDeg: ray.phaseDeg,
            color: branchColorA,
            power: Math.max(0.88, ray.power * 0.94),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 0.5,
            fromSplitter: true,
            sourceNodeId: target.id,
          });
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle + splitCfg.spread,
            phaseDeg: ray.phaseDeg,
            color: branchColorB,
            power: Math.max(0.88, ray.power * 0.94),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 2.1,
            fromSplitter: true,
            sourceNodeId: target.id,
          });
        }
      }
    }

    // Evaluate phase cancellation / ripple disruption at every collector
    for (const n of state.nodes) {
      if (n.type === 'collector') {
        if (n.disruptTimer && n.disruptTimer > 0) {
          n.energized = false;
          n.hitPower = 0;
          continue;
        }
        if (n.incomingPhases.length >= 2) {
          let sumX = 0;
          let sumY = 0;
          for (const deg of n.incomingPhases) {
            const r = U.degToRad(deg);
            sumX += Math.cos(r);
            sumY += Math.sin(r);
          }
          const netMag = Math.hypot(sumX, sumY);
          if (netMag < 0.35) {
            n.cancelled = true;
            n.energized = false;
            n.hitPower = 0;
          }
        }
      }
    }

    // Beam-beam interference crossings with phase evaluation
    const interferences = [];
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const a = segments[i];
        const b = segments[j];
        const hit = U.segmentSegmentIntersect(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
        if (!hit) continue;
        const nearNode = state.nodes.some((n) => U.dist(n.x, n.y, hit.x, hit.y) < 26);
        if (nearNode) continue;
        const sup = window.computeSuperposition(a.phaseDeg, b.phaseDeg);
        interferences.push({
          x: hit.x,
          y: hit.y,
          mode: sup.mode,
          color: U.mixHexToHex(a.color, b.color, 0.5),
          colorB: b.color,
          strength: sup.mode === 'constructive' ? Math.min(2, (a.power + b.power) * 0.65) : Math.min(2, (a.power + b.power) * 0.5),
        });
      }
    }

    state.beamSegments = segments;
    state.interferences = interferences;
    shardSystem.evaluateBeamDisturbance(segments);
    waveSystem.syncWithBeams(state.nodes, segments);
    interferenceSystem.syncWithNodes(state.nodes);

    const collectors = state.nodes.filter((n) => n.type === 'collector');
    const energizedCollectors = collectors.filter((n) => n.energized);
    state.totalCollectors = collectors.length;
    state.connectedCollectors = energizedCollectors.length;

    const poweredRatio = state.totalCollectors > 0 ? state.connectedCollectors / state.totalCollectors : 0;
    const interferenceBonus = Math.min(0.18, interferences.length * 0.06);
    state.resonanceRatio = Math.min(
      1,
      poweredRatio * 0.85 + interferenceBonus + (energizedCollectors.length > 0 ? 0.1 : 0)
    );

    if (!silent) {
      let newlyLocked = false;
      for (const c of energizedCollectors) {
        if (!prevConnected.has(c.id)) {
          newlyLocked = true;
          renderer.spawnSparks(c.x, c.y, c.color, 18);
          audio.playCollectorLock();
        }
      }
      if (state.totalCollectors > 0 && state.connectedCollectors === state.totalCollectors) {
        if (!state.harmonized) {
          state.harmonized = true;
          state.score += 500;
          state.bannerDismissed = false;
          audio.playChamberHarmonized();
          elHarmonyTitle.textContent = `${state.chamber.name} Harmonized`;
          elHarmonyBanner.classList.remove('hidden');
          elBtnNext.textContent = state.chamberIndex < CHAMBERS.length - 1 ? 'Next Level →' : 'Replay Level 1';
        } else if (newlyLocked && !state.bannerDismissed) {
          elHarmonyBanner.classList.remove('hidden');
        }
      } else {
        state.harmonized = false;
        elHarmonyBanner.classList.add('hidden');
      }
    } else if (state.totalCollectors > 0 && state.connectedCollectors === state.totalCollectors) {
      state.harmonized = true;
      elHarmonyBanner.classList.remove('hidden');
    }

    syncHud();
  }

  function syncHud() {
    const interStats = interferenceSystem.getStats(state.interferences);
    const rippleStats = rippleSystem.getStats();
    const bStats = barrierSystem.getStats();
    const totalCancelled = state.wavesCancelled + rippleStats.cancelled + interStats.destructive;

    const levelLabels = ['L1', 'L2', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
    if (elLevel) elLevel.textContent = levelLabels[state.chamberIndex] || `L${state.chamberIndex + 1}`;
    if (elScore) elScore.textContent = String(state.score);
    if (elTime) elTime.textContent = `${Math.max(0, Math.ceil(state.timeLeft))}s`;
    if (elCancelled) elCancelled.textContent = String(totalCancelled);
    if (elLives) elLives.textContent = state.lives > 0 ? '♥'.repeat(state.lives) : '0';

    if (elBarrierColor) {
      const colorBarrier = barrierSystem.barriers.find((b) => b.isColorCoded);
      if (colorBarrier) {
        const st = colorBarrier.colorState || 'red';
        elBarrierColor.textContent = st.toUpperCase();
        elBarrierColor.style.color = st === 'cyan' ? '#38f6ff' : st === 'amber' ? '#ffca3a' : '#ff3b5c';
      } else if (bStats.total > 0) {
        elBarrierColor.textContent = 'STONE';
        elBarrierColor.style.color = '#8ea7c7';
      } else {
        elBarrierColor.textContent = 'NONE';
        elBarrierColor.style.color = '#8ea7c7';
      }
    }

    const activeNodeId = state.hoverId || state.selectedId;
    const activeNode = activeNodeId ? state.nodes.find((n) => n.id === activeNodeId) : null;
    if (activeNode && activeNode.type === 'splitter') {
      const cfg = U.getSplitConfig(activeNode.splitMode);
      elBtnSplitMode.disabled = false;
      elBtnSplitMode.textContent = `Split: ${cfg.label}`;
      elBtnSplitMode.classList.add('active');
    } else {
      elBtnSplitMode.disabled = true;
      elBtnSplitMode.textContent = 'Split: Mode';
      elBtnSplitMode.classList.remove('active');
    }

    if (activeNode && activeNode.type === 'emitter') {
      const anti = Math.round(activeNode.phase || 0) % 360 === 180;
      elBtnPhase.disabled = false;
      elBtnPhase.textContent = anti ? 'Phase: 180° (−)' : 'Phase: 0° (+)';
      elBtnPhase.classList.toggle('antiphase', anti);
      elBtnPhase.classList.toggle('active', !anti);
    } else {
      elBtnPhase.disabled = true;
      elBtnPhase.textContent = 'Phase: 0° (+)';
      elBtnPhase.classList.remove('antiphase', 'active');
    }

    if (activeNode) {
      const node = activeNode;
      elInspectorCard.classList.add('active');
      elInspectorDot.style.background = node.cancelled ? COLOR_MAP.rose : node.color;
      elInspectorDot.style.color = node.cancelled ? COLOR_MAP.rose : node.color;
      elInspectorTitle.textContent = node.label;
      if (node.type === 'collector') {
        if (node.disruptTimer && node.disruptTimer > 0) {
          elInspectorHint.textContent = 'Disrupted by a Destructive Ripple! Place or move a Wave Splitter across the fault channel to cancel incoming ripples.';
          elInspectorMeta.textContent = `ROLE: COLLECTOR · BREACHED (${node.disruptTimer.toFixed(1)}s)`;
        } else if (node.cancelled) {
          elInspectorHint.textContent = 'Opposing 180° waves cancelled each other here! Flip one emitter phase (P) to unlock.';
          elInspectorMeta.textContent = 'ROLE: COLLECTOR · CANCELLED (⊘)';
        } else {
          elInspectorHint.textContent = node.energized
            ? 'Core energized and locked into chamber resonance.'
            : 'Route a wave beam around barriers to activate this geode.';
          elInspectorMeta.textContent = `ROLE: COLLECTOR · ${node.energized ? 'LOCKED' : 'IDLE'}`;
        }
      } else if (node.type === 'emitter') {
        const anti = Math.round(node.phase || 0) % 360 === 180;
        elInspectorHint.textContent = 'Press P to flip wave phase between 0° (+) and 180° (−) for constructive or destructive interference.';
        elInspectorMeta.textContent = `EMITTER · PHASE ${anti ? '180° (−)' : '0° (+)'}`;
      } else if (state.mode === 'remove' && !node.fixed) {
        elInspectorHint.textContent = 'Click to reclaim this placed node (+1 shard).';
        elInspectorMeta.textContent = `ANGLE: ${Math.round(node.angle)}° · REMOVABLE`;
      } else if (node.type === 'splitter') {
        const cfg = U.getSplitConfig(node.splitMode);
        const deg = Math.round(U.normAngle(U.degToRad(node.angle)) * (180 / Math.PI));
        elInspectorHint.textContent = 'Drag or press WASD to move between sockets. Click rotates; F switches split mode.';
        elInspectorMeta.textContent = `${cfg.label.toUpperCase()} (±${cfg.spread}°) · ${deg}° · MOVABLE`;
      } else {
        elInspectorHint.textContent = 'Click to rotate +45°, Right-Click or Q/E to counter-rotate.';
        const deg = Math.round(U.normAngle(U.degToRad(node.angle)) * (180 / Math.PI));
        elInspectorMeta.textContent = `ROLE: ${node.type.toUpperCase()} · ${deg}°`;
      }
      return;
    }

    if (state.hoverHazardId) {
      const hs = shardSystem.shards.find((x) => x.id === state.hoverHazardId);
      if (hs) {
        elInspectorCard.classList.add('active');
        elInspectorDot.style.background = hs.stabilized ? '#7ee8ff' : '#ff44cc';
        elInspectorDot.style.color = elInspectorDot.style.background;
        elInspectorTitle.textContent = hs.label;
        elInspectorHint.textContent = hs.stabilized
          ? 'Stabilized by 2+ converged beams — interference aura neutralized.'
          : `Dangerous crystal shard! Scrambles wave phase (+${hs.phaseShift}°) & deflects beams ${hs.deflectDeg > 0 ? '+' : ''}${hs.deflectDeg}°. Route around or hit with 2 beams to stabilize.`;
        elInspectorMeta.textContent = hs.stabilized
          ? 'STATUS: STABILIZED'
          : `HAZARD · AURA ${hs.auraRadius}px · HITS ${hs.hitCount}/2`;
        return;
      }
    }

    if (state.hoverBarrierId) {
      const b = barrierSystem.barriers.find((x) => x.id === state.hoverBarrierId);
      if (b) {
        elInspectorCard.classList.add('active');
        if (b.isColorCoded) {
          const stCfg = window.BARRIER_STATES[b.colorState];
          const nextSt = barrierSystem.getNextState(b);
          const nextCfg = window.BARRIER_STATES[nextSt];
          elInspectorDot.style.background = stCfg.color;
          elInspectorDot.style.color = stCfg.color;
          elInspectorTitle.textContent = b.label;
          elInspectorHint.textContent =
            b.colorState === 'cyan'
              ? 'Open cyan gate — wave beams pass freely until it shifts.'
              : b.colorState === 'amber'
                ? `Warning: barrier shifting to ${nextCfg.label} (${nextSt.toUpperCase()}) in ${b.timer.toFixed(1)}s.`
                : 'Blocked red barrier — stops wave beams until it cycles open.';
          elInspectorMeta.textContent = `${stCfg.label} (${b.colorState.toUpperCase()}) · NEXT: ${nextCfg.label} · ${b.timer.toFixed(1)}s`;
        } else {
          const col = b.kind === 'dampener' ? COLOR_MAP.rose : '#7fa2d4';
          elInspectorDot.style.background = col;
          elInspectorDot.style.color = col;
          elInspectorTitle.textContent = b.label;
          elInspectorHint.textContent =
            b.kind === 'dampener'
              ? 'Crystalline shield absorbs incoming wave energy on contact.'
              : 'Dense basalt wall blocks wave channels. Route around it.';
          elInspectorMeta.textContent = `TYPE: ${b.kind.toUpperCase()} BARRIER`;
        }
        return;
      }
    }

    if (state.hoverSocketIdx >= 0) {
      const sock = state.sockets[state.hoverSocketIdx];
      const isDangerous = Boolean(sock && shardSystem.isNodeDangerous(sock));
      elInspectorCard.classList.add('active');
      const isSplitPlace = state.mode === 'placeSplitter';
      const activeSplitter = getSelectedSplitter();
      const canMoveHere = state.mode === 'move' && activeSplitter && !isDangerous;
      const affinityHex = (sock && sock.affinity && COLOR_MAP[sock.affinity]) || COLOR_MAP.cyan;
      elInspectorDot.style.background = isDangerous
        ? '#ff3b5c'
        : canMoveHere
          ? COLOR_MAP.emerald
          : isSplitPlace
            ? COLOR_MAP.violet
            : affinityHex;
      elInspectorDot.style.color = elInspectorDot.style.background;
      elInspectorTitle.textContent = sock && sock.id ? `Crystal Node ${sock.id}` : 'Crystal Node Anchor';
      if (isDangerous) {
        elInspectorHint.textContent = 'Blocked by dangerous Resonant Crystal Shard! Wave Splitters cannot be placed or shifted onto occupied hazard nodes.';
        elInspectorMeta.textContent = 'CRYSTAL COLLISION · BLOCKED';
        return;
      }
      elInspectorHint.textContent = canMoveHere
        ? `Click to shift ${activeSplitter.label} to this Crystal Node.`
        : state.mode === 'place' || isSplitPlace
          ? state.shards > 0
            ? isSplitPlace
              ? 'Click to place a dual-path Wave Splitter (-1 shard).'
              : 'Click to place a rotatable Quartz Deflector (-1 shard).'
            : 'No prism shards left. Reclaim a placed node first.'
          : 'Drag any Wave Splitter here to shift it, or choose Splitter (4) / Prism (2) to place.';
      elInspectorMeta.textContent = canMoveHere
        ? 'SHIFT DESTINATION · READY'
        : `OPEN ANCHOR · SHARDS: ${state.shards}`;
      return;
    }

    if (state.hoverChannelId) {
      const ch = waveSystem.channelStates.find((c) => c.id === state.hoverChannelId);
      if (ch) {
        const pair = interferenceSystem.getPairForChannel(ch.id);
        elInspectorCard.classList.add('active');
        elInspectorDot.style.background = pair && pair.superposition.mode === 'destructive' ? COLOR_MAP.rose : ch.color;
        elInspectorDot.style.color = elInspectorDot.style.background;
        elInspectorTitle.textContent = `Wave Channel ${ch.id}`;
        if (pair) {
          elInspectorHint.textContent =
            pair.superposition.mode === 'destructive'
              ? 'Opposing waves meet out of phase (180°) and cancel to zero at the center null node.'
              : pair.superposition.mode === 'constructive'
                ? 'Opposing waves meet in phase (0°) and constructively double their amplitude!'
                : 'Opposing waves partially interfere inside this channel.';
          elInspectorMeta.textContent = `${pair.superposition.label} · Δ${pair.superposition.delta}° · ${Math.round(ch.length)}px`;
        } else {
          elInspectorHint.textContent = ch.energized
            ? 'Carrying active resonant wave packets and high-speed light particles.'
            : 'Dormant channel carrying ambient trickle waves. Route a beam to energize it.';
          elInspectorMeta.textContent = `${ch.energized ? 'SURGING' : 'AMBIENT'} · ${Math.round(ch.length)}px · FREQ ${ch.frequency}`;
        }
        return;
      }
    }

    elInspectorCard.classList.remove('active');
    elInspectorDot.style.background = COLOR_MAP.cyan;
    elInspectorDot.style.color = COLOR_MAP.cyan;
    elInspectorTitle.textContent = 'Play Area Ready';
    elInspectorHint.textContent = 'Hover or select any crystal node, barrier, wave channel, or rune socket.';
    elInspectorMeta.textContent = `${state.connectedCollectors}/${state.totalCollectors} LINKS · ${state.shards} SHARDS`;
  }

  function rotateNode(node, deltaDeg) {
    if (!node || node.type === 'collector') return;
    node.angle = (node.angle + deltaDeg + 360) % 360;
    audio.playRotate(node.angle);
    renderer.spawnSparks(node.x, node.y, node.color, 6);
    recomputeBeams(false);
  }

  function flipNodePhase(node) {
    if (!node || node.type !== 'emitter') return;
    node.phase = Math.round(node.phase || 0) % 360 === 180 ? 0 : 180;
    audio.playPhaseFlip(node.phase);
    renderer.spawnSparks(node.x, node.y, node.phase === 180 ? COLOR_MAP.rose : COLOR_MAP.cyan, 12);
    recomputeBeams(false);
  }

  function cycleSplitterMode(node) {
    if (!node || node.type !== 'splitter') return;
    node.splitMode = U.nextSplitMode(node.splitMode);
    audio.playSplitMode();
    renderer.spawnSparks(node.x, node.y, COLOR_MAP.violet, 10);
    recomputeBeams(false);
  }

  function placeNodeAtSocket(socketIdx, kind = 'deflector') {
    const socket = state.sockets[socketIdx];
    if (!socket || socket.occupiedBy || state.shards <= 0) return;

    if (shardSystem.isNodeDangerous(socket)) {
      renderer.spawnSparks(socket.x, socket.y, '#ff3b5c', 12);
      audio.playCollisionBlocked();
      return;
    }

    const isSplitter = kind === 'splitter';
    const id = `${isSplitter ? 'ps' : 'p'}${state.nextPlacedUid++}`;
    const node = {
      id,
      type: isSplitter ? 'splitter' : 'deflector',
      splitMode: isSplitter ? 'fork90' : undefined,
      x: socket.x,
      y: socket.y,
      visualX: socket.x,
      visualY: socket.y,
      angle: 0,
      visualAngle: 0,
      color: isSplitter ? COLOR_MAP.violet : COLOR_MAP.cyan,
      fixed: false,
      movable: isSplitter,
      placed: true,
      energized: false,
      hitPower: 0,
      label: isSplitter ? 'Placed Wave Splitter' : 'Placed Quartz Prism',
    };
    socket.occupiedBy = id;
    state.nodes.push(node);
    state.shards -= 1;
    state.selectedId = id;
    audio.playPlace();
    renderer.spawnSparks(node.x, node.y, node.color, 18);
    recomputeBeams(false);
    updateCursor();
  }

  function removeNode(node) {
    if (!node || node.fixed) return;
    state.nodes = state.nodes.filter((n) => n.id !== node.id);
    for (const s of state.sockets) {
      if (s.occupiedBy === node.id) s.occupiedBy = null;
    }
    state.shards += 1;
    if (state.selectedId === node.id) state.selectedId = null;
    if (state.hoverId === node.id) state.hoverId = null;
    audio.playRemove();
    renderer.spawnSparks(node.x, node.y, COLOR_MAP.violet, 12);
    recomputeBeams(false);
    updateCursor();
  }

  function hitTest(wx, wy) {
    for (let i = state.nodes.length - 1; i >= 0; i--) {
      const n = state.nodes[i];
      if (U.dist(wx, wy, n.x, n.y) <= NODE_HIT_RADIUS) {
        return { type: 'node', node: n };
      }
    }
    for (let i = 0; i < state.sockets.length; i++) {
      const s = state.sockets[i];
      if (!s.occupiedBy && U.dist(wx, wy, s.x, s.y) <= 28) {
        return { type: 'socket', index: i };
      }
    }
    const hs = shardSystem.hitTest(wx, wy);
    if (hs) {
      return { type: 'hazardShard', shard: hs };
    }
    for (const b of barrierSystem.barriers) {
      const d = U.pointToSegmentDistance(wx, wy, b.x1, b.y1, b.x2, b.y2);
      if (d <= (b.thickness || 24) * 0.5 + 8) {
        return { type: 'barrier', barrier: b };
      }
    }
    return null;
  }

  function getPointerWorld(evt) {
    const rect = canvas.getBoundingClientRect();
    return renderer.screenToWorld(evt.clientX - rect.left, evt.clientY - rect.top);
  }

  // Pointer handlers (support both click-to-rotate and smooth drag-to-move for splitters)
  canvas.addEventListener('pointermove', (evt) => {
    const pt = getPointerWorld(evt);
    state.dragState.worldX = pt.x;
    state.dragState.worldY = pt.y;

    if (state.dragState.pending && state.dragState.nodeId) {
      if (U.dist(pt.x, pt.y, state.dragState.startX, state.dragState.startY) > 10) {
        state.dragState.active = true;
        state.dragState.pending = false;
      }
    }

    if (state.dragState.active) {
      const col = shardSystem.checkCrystalCollision(pt.x, pt.y, 26);
      state.dragState.collidingShard = col ? col.shard : null;
      state.dragState.snapTarget = col ? null : findMoveSnapTarget(pt.x, pt.y, state.dragState.nodeId);
      state.hoverSocketIdx =
        state.dragState.snapTarget && state.dragState.snapTarget.kind === 'socket' ? state.dragState.snapTarget.index : -1;
      updateCursor();
      syncHud();
      return;
    }

    const hit = hitTest(pt.x, pt.y);
    state.hoverId = hit && hit.type === 'node' ? hit.node.id : null;
    state.hoverSocketIdx = hit && hit.type === 'socket' ? hit.index : -1;
    state.hoverBarrierId = hit && hit.type === 'barrier' ? hit.barrier.id : null;
    state.hoverHazardId = hit && hit.type === 'hazardShard' ? hit.shard.id : null;
    if (!hit && state.showChannels) {
      const ch = waveSystem.hitTestChannel(pt.x, pt.y, 16);
      state.hoverChannelId = ch ? ch.id : null;
    } else {
      state.hoverChannelId = null;
    }
    updateCursor();
    syncHud();
  });

  canvas.addEventListener('pointerleave', () => {
    state.hoverId = null;
    state.hoverSocketIdx = -1;
    state.hoverBarrierId = null;
    state.hoverChannelId = null;
    updateCursor();
    syncHud();
  });

  canvas.addEventListener('pointerdown', (evt) => {
    const pt = getPointerWorld(evt);
    const hit = hitTest(pt.x, pt.y);

    if (evt.button === 2) {
      if (hit && hit.type === 'node') {
        state.selectedId = hit.node.id;
        rotateNode(hit.node, -45);
      }
      return;
    }

    if (state.mode === 'place' || state.mode === 'placeSplitter') {
      if (hit && hit.type === 'socket') {
        placeNodeAtSocket(hit.index, state.mode === 'placeSplitter' ? 'splitter' : 'deflector');
        return;
      }
      if (hit && hit.type === 'node') {
        state.selectedId = hit.node.id;
        rotateNode(hit.node, evt.shiftKey ? -45 : 45);
      }
      return;
    }

    if (state.mode === 'remove') {
      if (hit && hit.type === 'node' && !hit.node.fixed) {
        removeNode(hit.node);
      }
      return;
    }

    if (state.mode === 'move') {
      if (hit && hit.type === 'node' && hit.node.type === 'splitter') {
        const curSplitter = getSelectedSplitter();
        if (curSplitter && curSplitter.id !== hit.node.id) {
          swapSplitters(curSplitter, hit.node);
          state.selectedId = curSplitter.id;
          return;
        }
        state.selectedId = hit.node.id;
        state.dragState.pending = true;
        state.dragState.nodeId = hit.node.id;
        state.dragState.startX = pt.x;
        state.dragState.startY = pt.y;
        state.dragState.worldX = pt.x;
        state.dragState.worldY = pt.y;
        syncHud();
        return;
      }
      if (hit && hit.type === 'socket') {
        const activeSplitter = getSelectedSplitter();
        if (activeSplitter) {
          moveSplitterToSocket(activeSplitter, hit.index);
        }
        return;
      }
      state.selectedId = hit && hit.type === 'node' ? hit.node.id : null;
      syncHud();
      return;
    }

    // Default Rotate mode: click rotates, drag on a Wave Splitter moves it,
    // and clicking an open safe Crystal Node moves the currently selected Wave Splitter!
    if (hit && hit.type === 'node') {
      state.selectedId = hit.node.id;
      if (hit.node.type === 'splitter') {
        state.dragState.pending = true;
        state.dragState.nodeId = hit.node.id;
        state.dragState.startX = pt.x;
        state.dragState.startY = pt.y;
        state.dragState.worldX = pt.x;
        state.dragState.worldY = pt.y;
        syncHud();
      } else {
        rotateNode(hit.node, evt.shiftKey ? -45 : 45);
      }
    } else if (hit && hit.type === 'socket') {
      const activeSplitter = getSelectedSplitter();
      if (activeSplitter) {
        moveSplitterToSocket(activeSplitter, hit.index);
      } else {
        state.selectedId = null;
        syncHud();
      }
    } else {
      state.selectedId = null;
      syncHud();
    }
  });

  canvas.addEventListener('dblclick', (evt) => {
    const pt = getPointerWorld(evt);
    const hit = hitTest(pt.x, pt.y);
    if (hit && hit.type === 'node') {
      state.selectedId = hit.node.id;
      if (hit.node.type === 'splitter') {
        cycleSplitterMode(hit.node);
      } else if (hit.node.type === 'emitter') {
        flipNodePhase(hit.node);
      }
    }
  });

  window.addEventListener('pointerup', (evt) => {
    if (!state.dragState.active && !state.dragState.pending) return;

    const wasDrag = state.dragState.active;
    const node = state.nodes.find((n) => n.id === state.dragState.nodeId);
    const snap = state.dragState.snapTarget;
    const collided = state.dragState.collidingShard;

    state.dragState.active = false;
    state.dragState.pending = false;
    state.dragState.nodeId = null;
    state.dragState.snapTarget = null;
    state.dragState.collidingShard = null;

    if (node) {
      if (wasDrag) {
        if (collided) {
          renderer.spawnSparks(collided.x, collided.y, '#ff3b5c', 12);
          audio.playCollisionBlocked();
        } else if (snap && snap.kind === 'socket') {
          moveSplitterToSocket(node, snap.index);
        } else if (snap && snap.kind === 'swap') {
          const other = state.nodes.find((n) => n.id === snap.nodeId);
          swapSplitters(node, other);
        }
      } else if (state.mode === 'rotate') {
        // Short click without drag rotates as expected
        rotateNode(node, evt.shiftKey ? -45 : 45);
      }
    }

    updateCursor();
    syncHud();
  });

  canvas.addEventListener('contextmenu', (evt) => evt.preventDefault());

  canvas.addEventListener(
    'wheel',
    (evt) => {
      evt.preventDefault();
      const targetId = state.hoverId || state.selectedId;
      if (!targetId) return;
      const node = state.nodes.find((n) => n.id === targetId);
      if (node && node.type !== 'collector') {
        rotateNode(node, evt.deltaY > 0 ? 45 : -45);
      }
    },
    { passive: false }
  );

  // Keyboard shortcuts
  window.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k === 'escape') {
      if (!elControlsModal.classList.contains('hidden')) {
        return toggleControlsModal(false);
      }
      state.selectedId = null;
      syncHud();
      updateCursor();
      return;
    }
    if (k === 'h' || evt.key === '?') return toggleControlsModal();
    if (!elControlsModal.classList.contains('hidden')) return;

    if (k === '1') return setMode('rotate');
    if (k === '2') return setMode('place');
    if (k === '3') return setMode('remove');
    if (k === '4') return setMode('placeSplitter');
    if (k === '5') return setMode('move');
    if (evt.code === 'Tab') {
      evt.preventDefault();
      return cycleSelectedSplitter(evt.shiftKey ? -1 : 1);
    }
    if (k === 'w' || (evt.shiftKey && k === 'arrowup')) return moveSelectedSplitterByDirection(0, -1);
    if (k === 's' || (evt.shiftKey && k === 'arrowdown')) return moveSelectedSplitterByDirection(0, 1);
    if (k === 'a' || (evt.shiftKey && k === 'arrowleft')) return moveSelectedSplitterByDirection(-1, 0);
    if (k === 'd' || (evt.shiftKey && k === 'arrowright')) return moveSelectedSplitterByDirection(1, 0);
    if (k === 'f') {
      const targetId = state.selectedId || state.hoverId;
      const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
      return cycleSplitterMode(node);
    }
    if (k === 'p') {
      const targetId = state.selectedId || state.hoverId;
      const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
      return flipNodePhase(node);
    }
    if (k === 'x' || evt.key === 'Delete' || evt.key === 'Backspace') {
      const targetId = state.selectedId || state.hoverId;
      const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
      if (node && !node.fixed) return removeNode(node);
      return;
    }
    if (evt.key === '[') return loadChamber(state.chamberIndex - 1);
    if (evt.key === ']') return loadChamber(state.chamberIndex + 1);
    if (k === 'g') return toggleGrid();
    if (k === 'c') return toggleChannels();
    if (k === 'l') return toggleLegend();
    if (k === 'v') return cycleWaveSpeed();
    if (k === 't') return cycleBarrierTiming();
    if (evt.code === 'Space') {
      evt.preventDefault();
      return emitWaveSurge();
    }
    if (k === 'r') return loadChamber(state.chamberIndex);
    if (k === 'm') {
      const on = audio.toggle();
      elBtnAudio.textContent = on ? 'Sound: On' : 'Sound: Off';
      elBtnAudio.classList.toggle('active', on);
      return;
    }
    const targetId = state.selectedId || state.hoverId;
    if (targetId && (k === 'q' || k === 'arrowleft')) {
      rotateNode(
        state.nodes.find((n) => n.id === targetId),
        -45
      );
    } else if (targetId && (k === 'e' || k === 'arrowright')) {
      rotateNode(
        state.nodes.find((n) => n.id === targetId),
        45
      );
    }
  });

  // Dock & header controls
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  document.querySelectorAll('.chamber-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadChamber(Number(btn.dataset.chamber)));
  });
  elBtnGrid.addEventListener('click', toggleGrid);
  elBtnChannels.addEventListener('click', toggleChannels);
  elBtnLegend.addEventListener('click', toggleLegend);
  elBtnPulse.addEventListener('click', emitWaveSurge);
  elBtnSpeed.addEventListener('click', cycleWaveSpeed);
  elBtnTiming.addEventListener('click', cycleBarrierTiming);
  elBtnSplitMode.addEventListener('click', () => {
    const targetId = state.selectedId || state.hoverId;
    const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
    cycleSplitterMode(node);
  });
  elBtnPhase.addEventListener('click', () => {
    const targetId = state.selectedId || state.hoverId;
    const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
    flipNodePhase(node);
  });
  document.getElementById('btn-reset').addEventListener('click', () => loadChamber(state.chamberIndex));
  elBtnControls.addEventListener('click', () => toggleControlsModal());
  elBtnCloseControls.addEventListener('click', () => toggleControlsModal(false));
  elControlsModal.addEventListener('click', (evt) => {
    if (evt.target === elControlsModal) toggleControlsModal(false);
  });
  elBtnAudio.addEventListener('click', () => {
    const on = audio.toggle();
    elBtnAudio.textContent = on ? 'Sound: On' : 'Sound: Off';
    elBtnAudio.classList.toggle('active', on);
  });
  elBtnNext.addEventListener('click', () => loadChamber((state.chamberIndex + 1) % CHAMBERS.length));
  if (elBtnRetry) elBtnRetry.addEventListener('click', () => loadChamber(state.chamberIndex));
  if (elBtnBannerMenu) elBtnBannerMenu.addEventListener('click', () => toggleMainMenu(true));
  if (elBtnMenu) elBtnMenu.addEventListener('click', () => toggleMainMenu());
  if (elBtnCloseMenu) elBtnCloseMenu.addEventListener('click', () => toggleMainMenu(false));
  if (elMainMenu) {
    elMainMenu.addEventListener('click', (evt) => {
      if (evt.target === elMainMenu) toggleMainMenu(false);
    });
  }
  document.querySelectorAll('[data-menu-chamber]').forEach((btn) => {
    btn.addEventListener('click', () => {
      loadChamber(Number(btn.dataset.menuChamber));
      toggleMainMenu(false);
    });
  });
  elBtnDismiss.addEventListener('click', () => {
    state.bannerDismissed = true;
    elHarmonyBanner.classList.add('hidden');
  });

  window.addEventListener('resize', () => renderer.resize());

  // Main render loop
  let lastTime = performance.now();
  let elapsed = 0;
  let hudTick = 0;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    for (const n of state.nodes) {
      if (n.visualX === undefined) n.visualX = n.x;
      if (n.visualY === undefined) n.visualY = n.y;
      const moveLerp = Math.min(1, dt * 14);
      n.visualX += (n.x - n.visualX) * moveLerp;
      n.visualY += (n.y - n.visualY) * moveLerp;
      if (Math.abs(n.x - n.visualX) < 0.25) n.visualX = n.x;
      if (Math.abs(n.y - n.visualY) < 0.25) n.visualY = n.y;

      const diff = U.angleDiff(U.degToRad(n.visualAngle), U.degToRad(n.angle)) * (180 / Math.PI);
      if (Math.abs(diff) > 0.1) {
        n.visualAngle += diff * Math.min(1, dt * 16);
      } else {
        n.visualAngle = n.angle;
      }
    }

    // Age collector ripple disruption timers
    let recoveryNeeded = false;
    for (const n of state.nodes) {
      if (n.type === 'collector' && n.disruptTimer > 0) {
        n.disruptTimer = Math.max(0, n.disruptTimer - dt);
        if (n.disruptTimer === 0) recoveryNeeded = true;
      }
    }
    const barriersChanged = barrierSystem.update(dt, waveSystem.speedMultiplier, (b, toggledPass) => {
      if (toggledPass) {
        audio.playBarrierShift(b.colorState);
      }
    });
    const shardsMoved = shardSystem.update(dt, waveSystem.speedMultiplier);
    if (barriersChanged || recoveryNeeded || shardsMoved) recomputeBeams(false);

    waveSystem.update(dt, state.nodes, (x, y, color, count) => {
      renderer.spawnSparks(x, y, color, count);
    });
    interferenceSystem.update(dt, waveSystem.speedMultiplier, (x, y, sup) => {
      if (sup.mode === 'destructive') {
        audio.playInterference(true);
      } else if (sup.mode === 'constructive') {
        renderer.spawnSparks(x, y, COLOR_MAP.amber, 6);
        audio.playInterference(false);
      }
    });
    rippleSystem.update(dt, waveSystem.speedMultiplier, state.nodes, state.beamSegments, {
      onCancel: (x, y) => {
        if (state.outcome) return;
        state.score += 100;
        state.wavesCancelled += 1;
        renderer.spawnSparks(x, y, COLOR_MAP.cyan, 14);
        audio.playRippleCancel();
        const req = state.chamber.requiredCancelled || 0;
        if (req > 0 && rippleSystem.cancelledCount >= req) {
          triggerWin(`All ${req} required destructive ripples cancelled!`);
        }
      },
      onBreach: (x, y, targetId) => {
        if (state.outcome) return;
        state.lives = Math.max(0, state.lives - 1);
        renderer.spawnSparks(x, y, '#ff3b6b', 18);
        audio.playRippleBreach();
        const target = state.nodes.find((n) => n.id === targetId);
        if (target) {
          target.disruptTimer = 4.2;
          recomputeBeams(false);
        }
        if (state.lives === 0) {
          triggerLose('Too many destructive ripples reached the target!');
        }
      },
    });
    if (!state.outcome && !state.harmonized && state.timeLeft > 0) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.timeLeft === 0) {
        triggerLose('Timer ran out before harmonizing the chamber!');
      }
    }
    renderer.updateParticles(dt);
    renderer.render(state, elapsed);

    hudTick += dt;
    if (hudTick >= 0.2) {
      hudTick = 0;
      syncHud();
    }

    requestAnimationFrame(frame);
  }

  renderer.resize();
  loadChamber(0);
  requestAnimationFrame(frame);
})();

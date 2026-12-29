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
  const audio = new CrystalAudio();

  // Layout & HUD elements
  const elWorkspace = document.getElementById('play-workspace');
  const elChamberName = document.getElementById('chamber-name');
  const elNodesCount = document.getElementById('metric-nodes');
  const elBarriersCount = document.getElementById('metric-barriers');
  const elSplittersCount = document.getElementById('metric-splitters');
  const elWavesCount = document.getElementById('metric-waves');
  const elLinks = document.getElementById('metric-links');
  const elResonance = document.getElementById('metric-resonance');
  const elShards = document.getElementById('metric-shards');
  const elInspectorCard = document.getElementById('inspector-card');
  const elInspectorDot = document.getElementById('inspector-dot');
  const elInspectorTitle = document.getElementById('inspector-title');
  const elInspectorHint = document.getElementById('inspector-hint');
  const elInspectorMeta = document.getElementById('inspector-meta');
  const elHarmonyBanner = document.getElementById('harmony-banner');
  const elHarmonyTitle = document.getElementById('harmony-title');
  const elBtnGrid = document.getElementById('btn-grid');
  const elBtnChannels = document.getElementById('btn-channels');
  const elBtnLegend = document.getElementById('btn-legend');
  const elBtnPulse = document.getElementById('btn-pulse');
  const elBtnSpeed = document.getElementById('btn-speed');
  const elBtnSplitMode = document.getElementById('btn-split-mode');
  const elBtnAudio = document.getElementById('btn-audio');
  const elBtnNext = document.getElementById('btn-next-chamber');
  const elBtnDismiss = document.getElementById('btn-dismiss-banner');

  const SPEED_STEPS = [
    { mult: 1.0, label: 'Speed: 1×' },
    { mult: 1.65, label: 'Speed: 1.6×' },
    { mult: 0.5, label: 'Speed: 0.5×' },
  ];
  let speedIdx = 0;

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
    hoverChannelId: null,
    hoverSocketIdx: -1,
    beamSegments: [],
    interferences: [],
    connectedCollectors: 0,
    totalCollectors: 0,
    resonanceRatio: 0,
    harmonized: false,
    bannerDismissed: false,
    nextPlacedUid: 1,
    waveSystem,
  };

  function cloneNodes(chamber) {
    return chamber.nodes.map((n) => ({
      ...n,
      visualAngle: n.angle,
      energized: n.type === 'emitter',
      hitPower: 0,
      placed: false,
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
    state.hoverChannelId = null;
    state.hoverSocketIdx = -1;
    state.harmonized = false;
    state.bannerDismissed = false;
    state.nextPlacedUid = 1;

    waveSystem.initChamber(state.chamber);

    elChamberName.textContent = state.chamber.name;
    document.querySelectorAll('.chamber-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.chamber) === state.chamberIndex);
    });
    elHarmonyBanner.classList.add('hidden');
    recomputeBeams(true);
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

  function updateCursor() {
    if ((state.mode === 'place' || state.mode === 'placeSplitter') && state.hoverSocketIdx >= 0 && state.shards > 0) {
      canvas.style.cursor = 'copy';
    } else if (state.hoverId) {
      const n = state.nodes.find((x) => x.id === state.hoverId);
      if (state.mode === 'remove' && n && !n.fixed) {
        canvas.style.cursor = 'not-allowed';
      } else if (n && n.type !== 'collector') {
        canvas.style.cursor = 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
    } else if (state.hoverBarrierId) {
      canvas.style.cursor = 'help';
    } else {
      canvas.style.cursor = 'default';
    }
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

    // 3. Strategic Barriers (stone divider walls & dampener shields)
    for (const b of state.chamber.barriers) {
      const t = U.rayBarrierIntersect(ox, oy, dx, dy, b, 4);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'wall';
        hitKind = b.kind;
        hitNode = null;
      }
    }

    // 4. Crystal nodes
    for (const node of state.nodes) {
      if (node.id === ignoreId) continue;
      const t = U.rayCircleIntersect(ox, oy, dx, dy, node.x, node.y, NODE_BEAM_RADIUS, 6);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = 'node';
        hitKind = node.type;
        hitNode = node;
      }
    }

    return {
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      t: bestT,
      hitType,
      hitKind,
      hitNode,
    };
  }

  function recomputeBeams(silent = false) {
    const prevConnected = new Set(
      state.nodes.filter((n) => n.type === 'collector' && n.energized).map((n) => n.id)
    );

    for (const n of state.nodes) {
      n.energized = n.type === 'emitter';
      n.hitPower = n.type === 'emitter' ? 1 : 0;
    }

    const queue = [];
    for (const n of state.nodes) {
      if (n.type === 'emitter') {
        queue.push({
          ox: n.x,
          oy: n.y,
          angle: n.angle,
          color: n.color,
          power: 1,
          ignoreId: n.id,
          depth: 0,
          phase: n.x * 0.013,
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
        hitWall: hit.hitType === 'wall',
        hitKind: hit.hitKind,
      });

      if (hit.hitType === 'node' && hit.hitNode) {
        const target = hit.hitNode;
        target.energized = true;
        target.hitPower += ray.power;

        if (target.type === 'collector' || ray.depth >= MAX_BOUNCES) {
          continue;
        }

        const key = `${target.id}|${Math.round(target.angle)}|${ray.color}|${Math.round(ray.power * 10)}`;
        if (seenNodeAngle.has(key)) continue;
        seenNodeAngle.add(key);

        if (target.type === 'deflector') {
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle,
            color: U.mixHexToHex(ray.color, target.color, 0.25),
            power: ray.power,
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 1.2,
          });
        } else if (target.type === 'amplifier') {
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle,
            color: U.mixHexToHex(ray.color, target.color, 0.55),
            power: Math.min(2, ray.power * 1.45),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 0.8,
          });
        } else if (target.type === 'splitter') {
          const splitCfg = U.getSplitConfig(target.splitMode);
          const branchColorA = U.mixHexToHex(ray.color, COLOR_MAP.cyan, 0.45);
          const branchColorB = U.mixHexToHex(ray.color, COLOR_MAP.violet, 0.55);
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle - splitCfg.spread,
            color: branchColorA,
            power: Math.max(0.88, ray.power * 0.94),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 0.5,
          });
          queue.push({
            ox: target.x,
            oy: target.y,
            angle: target.angle + splitCfg.spread,
            color: branchColorB,
            power: Math.max(0.88, ray.power * 0.94),
            ignoreId: target.id,
            depth: ray.depth + 1,
            phase: ray.phase + 2.1,
          });
        }
      }
    }

    // Beam-beam interference crossings
    const interferences = [];
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const a = segments[i];
        const b = segments[j];
        const hit = U.segmentSegmentIntersect(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
        if (!hit) continue;
        const nearNode = state.nodes.some((n) => U.dist(n.x, n.y, hit.x, hit.y) < 26);
        if (nearNode) continue;
        interferences.push({
          x: hit.x,
          y: hit.y,
          color: U.mixHexToHex(a.color, b.color, 0.5),
          colorB: b.color,
          strength: Math.min(2, (a.power + b.power) * 0.5),
        });
      }
    }

    state.beamSegments = segments;
    state.interferences = interferences;
    waveSystem.syncWithBeams(state.nodes, segments);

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
          state.bannerDismissed = false;
          audio.playChamberHarmonized();
          elHarmonyTitle.textContent = `${state.chamber.name} Harmonized`;
          elHarmonyBanner.classList.remove('hidden');
          elBtnNext.textContent = state.chamberIndex < CHAMBERS.length - 1 ? 'Next Chamber →' : 'Replay Chamber I';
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
    const waveStats = waveSystem.getStats();
    const activeSplitters = state.nodes.filter((n) => n.type === 'splitter' && n.energized).length;
    const totalSplitters = state.nodes.filter((n) => n.type === 'splitter').length;
    elNodesCount.textContent = String(state.nodes.length);
    elBarriersCount.textContent = String(state.chamber.barriers.length);
    elSplittersCount.textContent = `${activeSplitters}/${totalSplitters}`;
    elWavesCount.textContent = String(waveStats.totalEntities);
    elLinks.textContent = `${state.connectedCollectors} / ${state.totalCollectors}`;
    elResonance.textContent = `${Math.round(state.resonanceRatio * 100)}%`;
    elShards.textContent = String(state.shards);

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

    if (activeNode) {
      const node = activeNode;
      elInspectorCard.classList.add('active');
      elInspectorDot.style.background = node.color;
      elInspectorDot.style.color = node.color;
      elInspectorTitle.textContent = node.label;
      if (node.type === 'collector') {
        elInspectorHint.textContent = node.energized
          ? 'Core energized and locked into chamber resonance.'
          : 'Route a wave beam around barriers to activate this geode.';
        elInspectorMeta.textContent = `ROLE: COLLECTOR · ${node.energized ? 'LOCKED' : 'IDLE'}`;
      } else if (state.mode === 'remove' && !node.fixed) {
        elInspectorHint.textContent = 'Click to reclaim this placed node (+1 shard).';
        elInspectorMeta.textContent = `ANGLE: ${Math.round(node.angle)}° · REMOVABLE`;
      } else if (node.type === 'splitter') {
        const cfg = U.getSplitConfig(node.splitMode);
        const deg = Math.round(U.normAngle(U.degToRad(node.angle)) * (180 / Math.PI));
        elInspectorHint.textContent = 'Divides incoming wave into cyan + violet paths. Press F to switch pattern.';
        elInspectorMeta.textContent = `${cfg.label.toUpperCase()} (±${cfg.spread}°) · ${deg}°`;
      } else {
        elInspectorHint.textContent = 'Click to rotate +45°, Right-Click or Q/E to counter-rotate.';
        const deg = Math.round(U.normAngle(U.degToRad(node.angle)) * (180 / Math.PI));
        elInspectorMeta.textContent = `ROLE: ${node.type.toUpperCase()} · ${deg}°`;
      }
      return;
    }

    if (state.hoverBarrierId) {
      const b = state.chamber.barriers.find((x) => x.id === state.hoverBarrierId);
      if (b) {
        elInspectorCard.classList.add('active');
        const col = b.kind === 'dampener' ? COLOR_MAP.rose : '#7fa2d4';
        elInspectorDot.style.background = col;
        elInspectorDot.style.color = col;
        elInspectorTitle.textContent = b.label;
        elInspectorHint.textContent =
          b.kind === 'dampener'
            ? 'Crystalline shield absorbs incoming wave energy on contact.'
            : 'Dense basalt wall blocks wave channels. Route around it.';
        elInspectorMeta.textContent = `TYPE: ${b.kind.toUpperCase()} BARRIER`;
        return;
      }
    }

    if (state.hoverSocketIdx >= 0) {
      elInspectorCard.classList.add('active');
      const isSplitPlace = state.mode === 'placeSplitter';
      elInspectorDot.style.background = isSplitPlace ? COLOR_MAP.violet : COLOR_MAP.cyan;
      elInspectorDot.style.color = isSplitPlace ? COLOR_MAP.violet : COLOR_MAP.cyan;
      elInspectorTitle.textContent = 'Empty Rune Socket';
      elInspectorHint.textContent =
        state.mode === 'place' || isSplitPlace
          ? state.shards > 0
            ? isSplitPlace
              ? 'Click to mount a dual-path Wave Splitter (-1 shard).'
              : 'Click to place a rotatable Quartz Deflector (-1 shard).'
            : 'No prism shards left. Reclaim a placed node first.'
          : 'Choose Prism (2) or Splitter (4) to place a new crystal node here.';
      elInspectorMeta.textContent = `SHARDS AVAILABLE: ${state.shards}`;
      return;
    }

    if (state.hoverChannelId) {
      const ch = waveSystem.channelStates.find((c) => c.id === state.hoverChannelId);
      if (ch) {
        elInspectorCard.classList.add('active');
        elInspectorDot.style.background = ch.color;
        elInspectorDot.style.color = ch.color;
        elInspectorTitle.textContent = `Wave Channel ${ch.id}`;
        elInspectorHint.textContent = ch.energized
          ? 'Carrying active resonant wave packets and high-speed light particles.'
          : 'Dormant channel carrying ambient trickle waves. Route a beam to energize it.';
        elInspectorMeta.textContent = `${ch.energized ? 'SURGING' : 'AMBIENT'} · ${Math.round(ch.length)}px · FREQ ${ch.frequency}`;
        return;
      }
    }

    elInspectorCard.classList.remove('active');
    elInspectorDot.style.background = COLOR_MAP.cyan;
    elInspectorDot.style.color = COLOR_MAP.cyan;
    elInspectorTitle.textContent = 'Play Area Ready';
    elInspectorHint.textContent = 'Hover or select any crystal node, barrier, wave channel, or rune socket.';
    elInspectorMeta.textContent = `${waveStats.activeChannels}/${waveStats.totalChannels} SURGING · ${state.interferences.length} CROSSINGS`;
  }

  function rotateNode(node, deltaDeg) {
    if (!node || node.type === 'collector') return;
    node.angle = (node.angle + deltaDeg + 360) % 360;
    audio.playRotate(node.angle);
    renderer.spawnSparks(node.x, node.y, node.color, 6);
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

    const isSplitter = kind === 'splitter';
    const id = `${isSplitter ? 'ps' : 'p'}${state.nextPlacedUid++}`;
    const node = {
      id,
      type: isSplitter ? 'splitter' : 'deflector',
      splitMode: isSplitter ? 'fork90' : undefined,
      x: socket.x,
      y: socket.y,
      angle: 0,
      visualAngle: 0,
      color: isSplitter ? COLOR_MAP.violet : COLOR_MAP.cyan,
      fixed: false,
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
    for (const b of state.chamber.barriers) {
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

  // Pointer handlers
  canvas.addEventListener('pointermove', (evt) => {
    const pt = getPointerWorld(evt);
    const hit = hitTest(pt.x, pt.y);
    state.hoverId = hit && hit.type === 'node' ? hit.node.id : null;
    state.hoverSocketIdx = hit && hit.type === 'socket' ? hit.index : -1;
    state.hoverBarrierId = hit && hit.type === 'barrier' ? hit.barrier.id : null;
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

    if (hit && hit.type === 'node') {
      state.selectedId = hit.node.id;
      rotateNode(hit.node, evt.shiftKey ? -45 : 45);
    } else {
      state.selectedId = null;
      syncHud();
    }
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
    if (k === '1') return setMode('rotate');
    if (k === '2') return setMode('place');
    if (k === '3') return setMode('remove');
    if (k === '4') return setMode('placeSplitter');
    if (k === 'f') {
      const targetId = state.selectedId || state.hoverId;
      const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
      return cycleSplitterMode(node);
    }
    if (k === 'g') return toggleGrid();
    if (k === 'c') return toggleChannels();
    if (k === 'l') return toggleLegend();
    if (k === 'v') return cycleWaveSpeed();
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
  elBtnSplitMode.addEventListener('click', () => {
    const targetId = state.selectedId || state.hoverId;
    const node = targetId ? state.nodes.find((n) => n.id === targetId) : null;
    cycleSplitterMode(node);
  });
  document.getElementById('btn-reset').addEventListener('click', () => loadChamber(state.chamberIndex));
  elBtnAudio.addEventListener('click', () => {
    const on = audio.toggle();
    elBtnAudio.textContent = on ? 'Sound: On' : 'Sound: Off';
    elBtnAudio.classList.toggle('active', on);
  });
  elBtnNext.addEventListener('click', () => loadChamber((state.chamberIndex + 1) % CHAMBERS.length));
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
      const diff = U.angleDiff(U.degToRad(n.visualAngle), U.degToRad(n.angle)) * (180 / Math.PI);
      if (Math.abs(diff) > 0.1) {
        n.visualAngle += diff * Math.min(1, dt * 16);
      } else {
        n.visualAngle = n.angle;
      }
    }

    waveSystem.update(dt, state.nodes, (x, y, color, count) => {
      renderer.spawnSparks(x, y, color, count);
    });
    renderer.updateParticles(dt);
    renderer.render(state, elapsed);

    hudTick += dt;
    if (hudTick >= 0.25) {
      hudTick = 0;
      elWavesCount.textContent = String(waveSystem.getStats().totalEntities);
    }

    requestAnimationFrame(frame);
  }

  renderer.resize();
  loadChamber(0);
  requestAnimationFrame(frame);
})();

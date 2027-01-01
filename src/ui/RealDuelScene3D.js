import * as THREE from 'three';
import { lightArenaSurfaces } from './ArenaAtmosphere.js';
import { createArenaBloom, markEmitters } from './ArenaBloom.js';
import { detailPlatform } from './ArenaSurface.js';
import { skyLight } from './SkyRadiance.js';
import { consoleEdge,lifeDisplay,tableTrim } from './ArenaInlay.js';
import { adaptiveBuffer, AdaptiveQuality, atmosphereEnabled, surfaceEnabled, resolutionMode } from './ArenaBenchmark.js';
import {
  normalizeRealDuelCameraPreset,
  resolveRealDuelCameraPose
} from './RealDuelCameraPresets.js';
import { createCombatVisualEffect } from './CombatVisualEffects.js';
import { BoardEffectBatches } from './BoardEffectBatches.js';
import { createBoardEffect3D } from './BoardEffect3D.js';
import { bindZonePoseInstances, createHologramPoseAnimation, installHologramPoseRig } from './HologramPoseAnimation.js';
import { createDuelistGestureController } from './DuelistAvatarGestures.js';
import { getDuelistAvatar } from '../content/DuelistAvatarCatalog.js';

const DEFAULT_ENVIRONMENT = Object.freeze({
  id: 'clearing',
  arenaMaterial: 'kaibacorp-steel',
  environmentTint: '#243d32',
  accentColor: '#48d9ff',
  lighting: Object.freeze({
    ambient: '#b8d6c4',
    directional: '#fff4d6',
    intensity: 0.9
  }),
  fog: Object.freeze({ color: '#678075', density: 0.018 })
});

const DEFAULT_ARENA_MATERIAL_PROFILE = Object.freeze({
  platformTintBlend: 0.34,
  platformMetalness: 0.42,
  platformRoughness: 0.5,
  platformEmissiveIntensity: 0.08,
  playmatTintBlend: 0.34,
  playmatMetalness: 0.14,
  playmatRoughness: 0.76,
  playmatEmissiveIntensity: 0.12
});

const ARENA_MATERIAL_PROFILES = Object.freeze({
  'kaibacorp-steel': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.2,
    platformMetalness: 0.58,
    platformRoughness: 0.42,
    playmatTintBlend: 0.22
  }),
  'weathered-holographic-stone': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.46,
    platformMetalness: 0.16,
    platformRoughness: 0.82,
    platformEmissiveIntensity: 0.12,
    playmatTintBlend: 0.42,
    playmatRoughness: 0.84
  }),
  'neutral-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.42,
    platformMetalness: 0.34,
    platformRoughness: 0.4,
    platformEmissiveIntensity: 0.18,
    playmatTintBlend: 0.38,
    playmatEmissiveIntensity: 0.18
  }),
  'dark-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.52,
    platformMetalness: 0.28,
    platformRoughness: 0.5,
    platformEmissiveIntensity: 0.22,
    playmatTintBlend: 0.5,
    playmatEmissiveIntensity: 0.22
  }),
  'aquatic-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.56,
    platformMetalness: 0.38,
    platformRoughness: 0.34,
    platformEmissiveIntensity: 0.2,
    playmatTintBlend: 0.46,
    playmatRoughness: 0.58,
    playmatEmissiveIntensity: 0.2
  }),
  'verdant-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.5,
    platformMetalness: 0.2,
    platformRoughness: 0.68,
    platformEmissiveIntensity: 0.14,
    playmatTintBlend: 0.44,
    playmatRoughness: 0.8
  }),
  'storm-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.44,
    platformMetalness: 0.5,
    platformRoughness: 0.36,
    platformEmissiveIntensity: 0.17,
    playmatTintBlend: 0.38,
    playmatMetalness: 0.22,
    playmatRoughness: 0.62
  }),
  'plains-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.48,
    platformMetalness: 0.18,
    platformRoughness: 0.72,
    platformEmissiveIntensity: 0.1,
    playmatTintBlend: 0.4,
    playmatRoughness: 0.82
  }),
  'dust-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.58,
    platformMetalness: 0.12,
    platformRoughness: 0.86,
    platformEmissiveIntensity: 0.1,
    playmatTintBlend: 0.48,
    playmatRoughness: 0.88
  }),
  'toon-hologram': Object.freeze({
    ...DEFAULT_ARENA_MATERIAL_PROFILE,
    platformTintBlend: 0.54,
    platformMetalness: 0.22,
    platformRoughness: 0.46,
    platformEmissiveIntensity: 0.24,
    playmatTintBlend: 0.42,
    playmatEmissiveIntensity: 0.24
  })
});

const ENVIRONMENT_PALETTES = Object.freeze({
  clearing: Object.freeze({
    background: '#172c25',
    ground: '#263f32',
    platform: '#414b50',
    rail: '#80dce7'
  }),
  cave: Object.freeze({
    background: '#111722',
    ground: '#252836',
    platform: '#353b45',
    rail: '#6ed8ff'
  }),
  generic: Object.freeze({
    background: '#08101e',
    ground: '#111d32',
    platform: '#303b4c',
    rail: '#79d9ff'
  }),
  yami: Object.freeze({
    background: '#110b1d',
    ground: '#241535',
    platform: '#342d40',
    rail: '#c36cff'
  }),
  umi: Object.freeze({
    background: '#071c2c',
    ground: '#0b3852',
    platform: '#294758',
    rail: '#35d9ff'
  }),
  forest: Object.freeze({
    background: '#102319',
    ground: '#1c3d28',
    platform: '#344a3c',
    rail: '#62ff7c'
  }),
  mountain: Object.freeze({
    background: '#28303e',
    ground: '#424b58',
    platform: '#505966',
    rail: '#b8d5ff'
  }),
  sogen: Object.freeze({
    background: '#35482f',
    ground: '#5d744f',
    platform: '#555e50',
    rail: '#d8ff8d'
  }),
  wasteland: Object.freeze({
    background: '#3d261d',
    ground: '#6a4430',
    platform: '#55443b',
    rail: '#ff9f61'
  }),
  'toon-world': Object.freeze({
    background: '#401a51',
    ground: '#713365',
    platform: '#5a456c',
    rail: '#fff16b'
  })
});

function resolveEnvironment(value) {
  const candidate = value?.environment || value;
  if (!candidate || typeof candidate !== 'object') return DEFAULT_ENVIRONMENT;
  const id = String(candidate.id || value?.environmentId || 'generic')
    .trim()
    .toLowerCase();
  const arenaMaterial = String(candidate.arenaMaterial ?? '')
    .trim()
    .toLowerCase();
  return {
    id: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? id : 'generic',
    arenaMaterial: Object.hasOwn(ARENA_MATERIAL_PROFILES, arenaMaterial)
      ? arenaMaterial
      : 'neutral-hologram',
    environmentTint: candidate.environmentTint
      || DEFAULT_ENVIRONMENT.environmentTint,
    accentColor: candidate.accentColor || DEFAULT_ENVIRONMENT.accentColor,
    surfacePalette: {
      ...(ENVIRONMENT_PALETTES[id] || ENVIRONMENT_PALETTES.generic),
      ...(candidate.surfacePalette || {})
    },
    lighting: {
      ...DEFAULT_ENVIRONMENT.lighting,
      ...(candidate.lighting || {})
    },
    fog: {
      ...DEFAULT_ENVIRONMENT.fog,
      ...(candidate.fog || {})
    }
  };
}

function color(value, fallback) {
  try {
    return new THREE.Color(value || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function resolveArenaMaterialProfile(value) {
  const id = String(value ?? '').trim().toLowerCase();
  return ARENA_MATERIAL_PROFILES[id] || DEFAULT_ARENA_MATERIAL_PROFILE;
}

function createTrapezoidGeometry(widthFront, widthBack, depth, height) {
  const frontZ = depth / 2;
  const backZ = -depth / 2;
  const vertices = new Float32Array([
    -widthFront / 2, 0, frontZ,
    widthFront / 2, 0, frontZ,
    -widthBack / 2, 0, backZ,
    widthBack / 2, 0, backZ,
    -widthFront / 2, -height, frontZ,
    widthFront / 2, -height, frontZ,
    -widthBack / 2, -height, backZ,
    widthBack / 2, -height, backZ
  ]);
  const indices = [
    0, 1, 2, 2, 1, 3,
    4, 6, 5, 5, 6, 7,
    0, 4, 1, 1, 4, 5,
    2, 3, 6, 6, 3, 7,
    0, 2, 4, 4, 2, 6,
    1, 5, 3, 3, 5, 7
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function disposeMaterial(material, disposedTextures = new Set()) {
  if (!material) return;
  for (const value of Object.values(material)) {
    if (value?.isTexture && !disposedTextures.has(value)) {
      disposedTextures.add(value);
      value.dispose();
    }
  }
  material.dispose?.();
}

function disposeObject3D(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root?.traverse?.(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material) materials.add(material);
    }
  });
  geometries.forEach(geometry => geometry.dispose?.());
  materials.forEach(material => disposeMaterial(material, textures));
}

// Only the platform, rails and consoles cast shadows. Projecting their
// corners onto y = -.64 fits x [-7.99,8.93], z [-16.98,13.74]. Preserve
// the original triangles (and shadow interpolation) but skip expensive
// shadow comparisons outside their projected footprint, with a PCF margin.
function clipArenaGround(ground) {
  const size = new THREE.Vector2(), point = new THREE.Vector3(), old = new THREE.Vector4();
  let clipped = false;
  ground.onBeforeRender = (renderer, scene, camera) => {
    if (renderer.getRenderTarget() || renderer.getScissorTest()) return;
    renderer.getSize(size);
    let left = size.x, bottom = size.y, right = 0, top = 0;
    for (const x of [-8.5, 9.5]) for (const z of [-17.5, 14.25]) {
      point.set(x, ground.position.y, z).project(camera);
      if (point.z > 1 || point.z < -1) return;
      const sx = (point.x + 1) * size.x * .5, sy = (point.y + 1) * size.y * .5;
      left = Math.min(left, Math.max(0, Math.floor(sx)-2));
      right = Math.max(right, Math.min(size.x, Math.ceil(sx)+2));
      bottom = Math.min(bottom, Math.max(0, Math.floor(sy)-2));
      top = Math.max(top, Math.min(size.y, Math.ceil(sy)+2));
    }
    if ((right-left)*(top-bottom) >= .95 * size.x * size.y || right <= left || top <= bottom) return;
    renderer.getScissor(old);
    renderer.setScissor(left,bottom,right-left,top-bottom);
    renderer.setScissorTest(true);
    clipped = true;
  };
  ground.onAfterRender = renderer => {
    if (!clipped) return;
    renderer.setScissorTest(false);
    renderer.setScissor(old);
    clipped = false;
  };
}

// Card faces, upright illustrations and statistics belong to the shared
// DOM. WebGL only needs a public zone anchor for the finite combat pulses.
// Its simple ring is identical for every card of a given battle position.
function createZonePulse(defense) {
  const anchor = new THREE.Group();
  anchor.name = 'public-zone-pulse';
  const geometry = new THREE.RingGeometry(0.82, 0.87, 48);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, .05, 0);
  geometry.setAttribute('hologramJoint', new THREE.Float32BufferAttribute(
    new Float32Array(geometry.getAttribute('position').count), 1
  ));
  const material = new THREE.MeshBasicMaterial({
    color: defense ? '#82e3ff' : '#f4db95', transparent: true, opacity: .8, forceSinglePass: true,
    depthWrite: false, side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.name = defense ? 'defense-ring' : 'attack-ring';
  anchor.add(ring);
  installHologramPoseRig(anchor);
  return anchor;
}

// Reuse the same timing and replay cancellation as the public duel events.
// No character, skeleton, generated portrait or animation loop at rest.
function createConsoleSignal(avatarId, display, reducedMotion) {
  const controller = createDuelistGestureController({}, { reducedMotion });
  const baseIntensity = display?.emissiveIntensity;
  let disposed = false;
  function refresh() {
    if (!display) return;
    const state = controller.getState();
    const level = state?.held ? .4 : state?.active ? Math.sin(Math.PI * state.progress) * state.strength : 0;
    display.emissiveIntensity = baseIntensity + 1.65 * level;
  }
  function clearGesture() {
    if (!controller.clear()) return false;
    refresh();
    return true;
  }
  return {
    avatarId, playGesture: controller.play, clearGesture, getGestureState: controller.getState,
    get hasActiveGesture() { return controller.hasActiveGesture; },
    get disposed() { return disposed; },
    update(time, options) {
      controller.update(time, options);
      refresh();
    },
    dispose() {
      if (disposed) return;
      clearGesture();
      controller.dispose();
      disposed = true;
    }
  };
}

/**
 * Owns the single WebGL renderer used by the immersive duel view.
 *
 * The class is deliberately visual-only: it never clones cards, owns duel
 * state, or captures pointer events. Existing DOM interaction layers can use
 * getCamera() and the exported world dimensions to share the same projection.
 */
export class RealDuelScene3D {
  static ARENA_WIDTH = 16;
  static ARENA_DEPTH = 20;
  static ARENA_TOP_Y = 0.62;

  constructor(options = {}) {
    this.documentRef = options.documentRef || globalThis.document || null;
    this.windowRef = options.windowRef || globalThis.window || null;
    this.hostElement = options.hostElement || null;
    this.rendererFactory = options.rendererFactory
      || (rendererOptions => new THREE.WebGLRenderer(rendererOptions));
    this.atmosphere = options.atmosphere ?? atmosphereEnabled(this.windowRef);
    this.eco = options.eco ?? (resolutionMode(this.windowRef) === 'eco');
    this.surface = options.surface ?? surfaceEnabled(this.windowRef);
    this.adaptiveResolution = options.adaptiveResolution === true;
    this._busyBuffer = false;
    this._quality = new AdaptiveQuality();
    this._bufferLevel = 0;
    this._emitterMaterials = new Set();
    this.pixelRatioLimit = Math.max(1, Number(options.pixelRatioLimit) || 1.75);
    this.root = null;
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.cameraPreset = normalizeRealDuelCameraPreset(options.cameraPreset);
    this.environment = DEFAULT_ENVIRONMENT;
    this.publicSummary = null;
    this.active = false;
    this.running = false;
    this.disposed = false;
    this.webglAvailable = true;
    this._frameHandle = null;
    this._width = 1;
    this._height = 1;
    this._accentMaterials = [];
    this._platformMaterial = null;
    this._groundMaterial = null;
    this._hemiLight = null;
    this._directionalLight = null;
    this._playerPlaymatMaterial = null;
    this._playerPlaymatFrameMaterial = null;
    this._cameraLookTarget = new THREE.Vector3();
    this._cameraTransition = null;
    this._animatedVisualsActive = false;
    this._duelistAvatars = new Map();
    this._duelistAvatarIds = Object.freeze({ playerAvatarId: 'yugi', opponentAvatarId: 'kaiba' });
    this._duelistAnimationElapsed = 0;
    this._duelistAnimationLastNow = null;
    this._duelistGestures = new Map();
    this._duelistGestureEvents = new WeakSet();
    this._duelistOutcome = null;
    this._motionPreference = this.windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)') || null;
    this._reducedMotion = this._motionPreference?.matches === true;
    this._boundMotionPreference = event => {
      this._reducedMotion = event.matches === true;
      this._duelistAnimationLastNow = null;
      if (this._reducedMotion) {
        this.clearCombatEffects();
        this._duelistAvatars.forEach((avatar, owner) => {
          if (this._duelistOutcome) this._applyDuelistOutcome(owner);
          else avatar.clearGesture();
        });
        if (this.active && this.documentRef?.hidden !== true) this.render();
        if (!this._requiresAnimationFrame()) this._stopFrameLoop();
      } else {
        if (this._duelistOutcome) this._duelistAvatars.forEach((avatar, owner) => this._applyDuelistOutcome(owner));
        if (this.active) this.start();
      }
    };
    this._fieldHolograms = new Map();
    this._pulseBatches = [];
    this._pulseAxis = new THREE.Vector3();
    this._pulseView = new THREE.Matrix4();
    this._pulseOrigin = new THREE.Vector3();
    this._combatEffects = [];
    this._monsterPoses = new Map();
    this._effectsPausedAt = null;
    this._cameraUpdateCallback = null;
    this._boundFrame = timestamp => this._onFrame(timestamp);
    this._boundVisibility = () => {
      if (this.documentRef?.hidden === true) this.pause();
      else if (this.active) this.start();
    };
    this._boundResize = () => this.resize();
    this._graphicsLost = false;
    this._boundShadowLoss = () => {
      this._graphicsLost = true;
      this.pause();
      this.setCampaignCast(null);
      // Detach Three's GPU buffer listeners while they still belong to
      // this context. Keep the CPU data, materials and animation rigs.
      this._releaseArenaShadows();
      this._platformMaterial?.normalMap?.dispose();
      this._bloom?.dispose();
      this._bloom = null;
      const buffers = new Set();
      this.scene?.traverse(object => {
        if (object.isInstancedMesh) object.dispose();
        if (object.geometry) buffers.add(object.geometry);
      });
      buffers.forEach(geometry => geometry.dispose());
    };
    this._boundShadowRestore = () => {
      // WebGLRenderer replaces its internal shadow manager on restoration.
      if (this.disposed || !this._directionalLight) return;
      this._graphicsLost = false;
      this._configureArenaShadows(this._width, true);
      if (this.active && !this.documentRef?.hidden) this.start();
    };
  }

  getCamera() {
    return this.camera;
  }

  getCameraPreset() {
    return this.cameraPreset;
  }

  setCameraUpdateCallback(callback) {
    this._cameraUpdateCallback = typeof callback === 'function' ? callback : null;
    return this._cameraUpdateCallback;
  }

  setCameraPreset(presetId, options = {}) {
    if (this.disposed) return false;
    const nextPreset = normalizeRealDuelCameraPreset(presetId);
    const pose = resolveRealDuelCameraPose(nextPreset, this._width,
      this.root?.closest?.('.venue-board') ? this._height : undefined,this._campaignLayout);
    const reducedMotion = this.windowRef?.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    )?.matches === true;
    const immediate = options.immediate === true
      || reducedMotion
      || !this.camera
      || this.publicSummary?.duelEnded === true
      || this._duelistOutcome !== null;
    this.cameraPreset = nextPreset;
    if (this.root?.dataset) this.root.dataset.cameraPreset = nextPreset;

    if (immediate) {
      this._cameraTransition = null;
      this.root?.removeAttribute?.('data-camera-transitioning');
      if (!this._requiresAnimationFrame()) this._stopFrameLoop();
      this._applyCameraPose(pose);
      this.render();
      this._notifyCameraUpdate();
      return true;
    }

    const duration = Math.min(
      1200,
      Math.max(180, Number(options.duration) || 420)
    );
    this._cameraTransition = {
      startedAt: this._now(),
      duration,
      fromPosition: this.camera.position.clone(),
      fromTarget: this._cameraLookTarget.clone(),
      fromFov: this.camera.fov,
      toPosition: new THREE.Vector3(...pose.position),
      toTarget: new THREE.Vector3(...pose.target),
      toFov: pose.fov,
      pausedAt: null
    };
    if (this.root?.dataset) this.root.dataset.cameraTransitioning = 'true';
    this.start();
    return true;
  }

  _now() {
    return this.windowRef?.performance?.now?.()
      ?? globalThis.performance?.now?.()
      ?? Date.now();
  }

  _requiresAnimationFrame() {
    if (this.publicSummary?.duelEnded || this._duelistOutcome) return false;
    return Boolean(this._cameraTransition || this._animatedVisualsActive || this._combatEffects.length || this._monsterPoses.size
      || (this._duelistGestures.size && !this._reducedMotion));
  }

  /** Public appearance IDs only; choices are retained before WebGL is mounted. */
  setDuelistAvatars({ playerAvatarId, opponentAvatarId } = {}) {
    if (this.disposed) return false;
    const ids = {
      playerAvatarId: getDuelistAvatar(playerAvatarId)?.id || this._duelistAvatarIds.playerAvatarId,
      opponentAvatarId: getDuelistAvatar(opponentAvatarId)?.id || this._duelistAvatarIds.opponentAvatarId
    };
    this._duelistAvatarIds = Object.freeze(ids);
    if (this.root?.dataset) {
      this.root.dataset.playerAvatarId = ids.playerAvatarId;
      this.root.dataset.opponentAvatarId = ids.opponentAvatarId;
    }
    if (!this.scene?.add) return true;
    for (const owner of ['player', 'opponent']) {
      const avatarId = ids[`${owner}AvatarId`];
      if (this._duelistAvatars.get(owner)?.avatarId === avatarId) continue;
      this._duelistGestures.delete(owner);
      this._duelistAvatars.get(owner)?.dispose();
      const display = this.scene.getObjectByName?.(`${owner}-console-display`)?.material;
      const avatar = createConsoleSignal(avatarId, display, this._reducedMotion);
      this._duelistAvatars.set(owner, avatar);
      avatar.update(this._duelistAnimationElapsed, { reducedMotion: this._reducedMotion });
      if (this._duelistOutcome) this._applyDuelistOutcome(owner);
    }
    this._syncDuelistGestureDataset();
    if (this.active && this.documentRef?.hidden !== true) this.render();
    if (this.active) this.start();
    return true;
  }

  getDuelistAvatars() {
    return this._duelistAvatarIds;
  }

  /** Only the public result crosses this API; an LP total cannot imply a winner. */
  setDuelistOutcome(winner) {
    if (this.disposed || (winner !== null && !['player', 'opponent', 'draw'].includes(winner))) return false;
    if (winner === this._duelistOutcome) return true;
    this._clearDuelistGestures();
    this._duelistOutcome = winner;
    this._duelistAnimationLastNow = null;
    if (winner) {
      this.clearCombatEffects();
      this._duelistAvatars.forEach((avatar, owner) => this._applyDuelistOutcome(owner));
      this.pause();
    } else {
      this._duelistAvatars.forEach(avatar => avatar.clearGesture());
    }
    this._syncDuelistGestureDataset();
    if (this.active && this.documentRef?.hidden !== true) {
      this.render();
      if (!winner) this.start();
    }
    return true;
  }

  _applyDuelistOutcome(owner) {
    const avatar = this._duelistAvatars.get(owner);
    if (!avatar || !this._duelistOutcome) return false;
    const kind = this._duelistOutcome === 'draw' ? 'draw'
      : this._duelistOutcome === owner ? 'victory' : 'defeat';
    avatar.playGesture(kind, { strength: 1, hold: true, immediate: true });
    avatar.update(this._duelistAnimationElapsed, { reducedMotion: this._reducedMotion });
    this._syncDuelistGestureDataset();
    return true;
  }

  _syncDuelistGestureDataset() {
    if (!this.root?.dataset) return;
    for (const owner of ['player', 'opponent']) {
      const kind = this._duelistAvatars.get(owner)?.getGestureState()?.kind;
      const next = ['summon', 'casting', 'attack', 'damage', 'victory', 'defeat', 'draw'].includes(kind) ? kind : 'idle';
      const key = `${owner}DuelistGesture`;
      if (this.root.dataset[key] !== next) this.root.dataset[key] = next;
    }
    const outcome = this._duelistOutcome || 'pending';
    if (this.root.dataset.duelistOutcome !== outcome) this.root.dataset.duelistOutcome = outcome;
  }

  _playDuelistGesture(owner, kind, { strength = 1, combatEffect = null } = {}) {
    if (this.disposed || !this.active || this.documentRef?.hidden === true
      || this._reducedMotion || this.windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
      || this.publicSummary?.duelEnded || this._duelistOutcome
      || !['player', 'opponent'].includes(owner)
      || !['summon', 'casting', 'attack', 'damage'].includes(kind)) return false;
    const avatar = this._duelistAvatars.get(owner);
    if (!avatar) return false;
    avatar.update(this._duelistAnimationElapsed, { reducedMotion: false });
    if (!avatar.playGesture(kind, { strength })) return false;
    const gestureId = avatar.getGestureState()?.gestureId;
    if (!this._duelistGestures.size) this._duelistAnimationLastNow = null;
    this._duelistGestures.set(owner, { kind, gestureId, combatEffect });
    this._syncDuelistGestureDataset();
    this.start();
    return true;
  }

  /** Applied DAMAGE only: callers remove costs and generic LP updates first. */
  playDuelistDamage({ owner, amount } = {}) {
    if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) return false;
    return this._playDuelistGesture(owner, 'damage', { strength: Math.min(1, Math.max(0.3, amount / 3000)) });
  }

  _clearDuelistGestures(combatEffect = null) {
    let cleared = false;
    for (const [owner, gesture] of this._duelistGestures) {
      if (combatEffect && gesture.combatEffect !== combatEffect) continue;
      const avatar = this._duelistAvatars.get(owner);
      if (avatar?.getGestureState()?.gestureId === gesture.gestureId) {
        avatar.clearGesture();
        cleared = true;
      }
      this._duelistGestures.delete(owner);
    }
    this._syncDuelistGestureDataset();
    return cleared;
  }

  _updateDuelistAvatars(now) {
    if (!this._duelistGestures.size || this._reducedMotion || this._duelistOutcome || this.publicSummary?.duelEnded) return false;
    if (this._duelistAnimationLastNow !== null) {
      this._duelistAnimationElapsed += Math.min(0.1, Math.max(0, (now - this._duelistAnimationLastNow) / 1000));
    }
    this._duelistAnimationLastNow = now;
    this._duelistAvatars.forEach(avatar => avatar.update(this._duelistAnimationElapsed, { reducedMotion: this._reducedMotion }));
    for (const [owner, gesture] of this._duelistGestures) {
      const avatar = this._duelistAvatars.get(owner);
      if (!avatar?.hasActiveGesture || avatar.getGestureState()?.gestureId !== gesture.gestureId) this._duelistGestures.delete(owner);
    }
    this._syncDuelistGestureDataset();
    return true;
  }

  _pauseCameraTransitionClock() {
    if (this._cameraTransition && this._cameraTransition.pausedAt === null) {
      this._cameraTransition.pausedAt = this._now();
    }
  }

  _resumeCameraTransitionClock() {
    const transition = this._cameraTransition;
    if (!transition || transition.pausedAt === null) return;
    transition.startedAt += Math.max(0, this._now() - transition.pausedAt);
    transition.pausedAt = null;
  }

  _stopFrameLoop() {
    this._quality.reset();
    this.running = false;
    if (this._frameHandle !== null) {
      const cancel = this.windowRef?.cancelAnimationFrame
        || globalThis.cancelAnimationFrame;
      cancel?.(this._frameHandle);
      this._frameHandle = null;
    }
  }

  /**
   * Explicit opt-in for continuously animated props. Monster meshes and field
   * scenery remain static; combat effects request RAF only until completion.
   */
  setAnimatedVisualsActive(active) {
    if (this.disposed) return false;
    this._animatedVisualsActive = active === true;
    if (this._animatedVisualsActive && this.active) {
      this.start();
    } else if (!this._requiresAnimationFrame()) {
      this._stopFrameLoop();
    }
    return this._animatedVisualsActive;
  }

  _applyCameraPose(pose) {
    if (!this.camera || !pose) return false;
    this.camera.position.set(...pose.position);
    this._cameraLookTarget.set(...pose.target);
    this.camera.fov = pose.fov;
    this.camera.lookAt(this._cameraLookTarget);
    this.camera.updateProjectionMatrix();
    return true;
  }

  _notifyCameraUpdate() {
    try {
      this._cameraUpdateCallback?.(this.camera, this.cameraPreset);
    } catch {
      // A CSS projection failure is contained by its lifecycle owner.
    }
  }

  _updateCameraTransition(now = this._now()) {
    const transition = this._cameraTransition;
    if (!transition || !this.camera) return false;
    const linearProgress = Math.min(
      1,
      Math.max(0, (now - transition.startedAt) / transition.duration)
    );
    const progress = linearProgress < 0.5
      ? 4 * linearProgress ** 3
      : 1 - ((-2 * linearProgress + 2) ** 3) / 2;
    this.camera.position.lerpVectors(
      transition.fromPosition,
      transition.toPosition,
      progress
    );
    this._cameraLookTarget.lerpVectors(
      transition.fromTarget,
      transition.toTarget,
      progress
    );
    this.camera.fov = transition.fromFov
      + (transition.toFov - transition.fromFov) * progress;
    this.camera.lookAt(this._cameraLookTarget);
    this.camera.updateProjectionMatrix();

    if (linearProgress >= 1) {
      this._cameraTransition = null;
      this.root?.removeAttribute?.('data-camera-transitioning');
    }
    return true;
  }

  mount(hostElement = this.hostElement) {
    if (this.disposed) {
      throw new Error('A disposed RealDuelScene3D cannot be mounted.');
    }
    if (this.root?.parentNode) return this.root;
    if (!hostElement || !this.documentRef?.createElement) {
      throw new Error('RealDuelScene3D requires an existing host element.');
    }
    this.hostElement = hostElement;
    const root = this.documentRef.createElement('div');
    root.className = 'real-duel-scene-3d';
    root.dataset.realDuelScene3d = 'true';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('role', 'presentation');
    root.inert = true;
    Object.assign(root.style, {
      position: 'absolute',
      inset: '0',
      overflow: 'hidden',
      pointerEvents: 'none'
    });
    this.root = root;
    hostElement.appendChild(root);

    try {
      this._createRenderer();
      this._createScene();
      this._attachListeners();
      // Set the camera and backing store before the first lit frame.
      this.resize(undefined, undefined, { render:false });
      this.updateEnvironment(this.environment);
    } catch (error) {
      this.webglAvailable = false;
      this._destroyRenderer();
      root.dataset.webglAvailable = 'false';
      root.hidden = true;
      if (typeof this.onError === 'function') this.onError(error);
    }
    return root;
  }

  _createRenderer() {
    if (this.renderer) return this.renderer;
    const renderer = this.rendererFactory({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    if (!renderer?.domElement) {
      throw new Error('The WebGL renderer did not provide a canvas.');
    }
    this._graphicsLost = false;
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    this.canvas.className = 'real-duel-scene-3d-canvas';
    this.canvas.setAttribute?.('aria-hidden', 'true');
    this.canvas.setAttribute?.('role', 'presentation');
    this.canvas.tabIndex = -1;
    this.canvas.inert = true;
    Object.assign(this.canvas.style || {}, {
      display: 'block',
      width: '100%',
      height: '100%',
      pointerEvents: 'none'
    });
    renderer.setPixelRatio?.(
      Math.min(Number(this.windowRef?.devicePixelRatio) || 1, this.pixelRatioLimit)
    );
    this.canvas.addEventListener?.('webglcontextlost', this._boundShadowLoss);
    this.canvas.addEventListener?.('webglcontextrestored', this._boundShadowRestore);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    this.root.appendChild(this.canvas);
    this.root.dataset.webglAvailable = 'true';
    return renderer;
  }

  _releaseArenaShadows() {
    const shadow = this._directionalLight?.shadow;
    if (!shadow) return;
    shadow.dispose();
    // Three reallocates on the next shadow pass only for a null map.
    shadow.map = null;
    shadow.mapPass = null;
  }

  _configureArenaShadows(width, force = false) {
    const shadow = this._directionalLight?.shadow;
    if (!shadow) return;
    const size = width <= 600 ? 512 : 1024;
    if (!force && shadow.mapSize.x === size) return;
    if (shadow.map || shadow.mapPass) this._releaseArenaShadows();
    shadow.mapSize.set(size, size);
    // The projected platform and consoles occupy [-12.2,12.6] on both
    // axes, at depths 12.8–34.1. Leave a margin for the ground shadow.
    Object.assign(shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 8, far: 44 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.00025;
    shadow.normalBias = 0.6 * (28 / size);
    // Only the static arena casts. Camera moves, emissive signals and
    // the public event rings never change this light-space depth map.
    shadow.autoUpdate = false;
    shadow.needsUpdate = true;
    if (this.renderer?.shadowMap) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if (this.root?.dataset) this.root.dataset.shadowMapSize = String(size);
  }

  _createScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    this._applyCameraPose(
      resolveRealDuelCameraPose(this.cameraPreset, this._width,
        this.root?.closest?.('.venue-board') ? this._height : undefined,this._campaignLayout)
    );

    this._hemiLight = new THREE.HemisphereLight('#cce7db', '#18221f', 1);
    this.scene.add(this._hemiLight);
    this._directionalLight = new THREE.DirectionalLight('#fff4dc', 2.2);
    this._directionalLight.position.set(-7, 18, 14);
    this._radiance = skyLight(this.scene,{eco:this.eco||!this.surface,gain:.81,canvas:this.canvas});
    this._radiance?.update(this._directionalLight.position,0,false,true);
    this._directionalLight.castShadow = true;
    this._configureArenaShadows(this._width, true);
    this.scene.add(this._directionalLight);

    const groundGeometry = new THREE.CircleGeometry(48, 48);
    // Transparent ground lets the CSS reference show behind console shadows.
    this._groundMaterial = new THREE.ShadowMaterial({
      color: '#101815',
      opacity: 0.34,
      transparent: true
    });
    const ground = new THREE.Mesh(groundGeometry, this._groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -.64;
    clipArenaGround(ground);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const arena = new THREE.Group();
    arena.name = 'arena-platform';
    const platformGeometry = new THREE.BoxGeometry(
      RealDuelScene3D.ARENA_WIDTH,
      1.2,
      RealDuelScene3D.ARENA_DEPTH
    );
    this._platformMaterial = new THREE.MeshStandardMaterial({
      color: '#414b50',
      metalness: 0.48,
      roughness: 0.52
    });
    const platform = new THREE.Mesh(platformGeometry, this._platformMaterial);
    platform.name = 'arena-platform-surface';
    platform.receiveShadow = true;
    platform.castShadow = true;
    arena.add(platform);

    const railMaterial = new THREE.MeshStandardMaterial({
      color: '#80dce7',
      emissive: '#147487',
      emissiveIntensity: 0.85,
      metalness: 0.6,
      roughness: 0.25
    });
    this._accentMaterials.push(railMaterial);
    // The four rails and seven seams never move independently. Batch
    // by material, keeping the original dimensions, opacity and shadow flags.
    const box = new THREE.BoxGeometry(1,1,1);
    const batch = (name, material, pieces) => {
      const mesh = new THREE.InstancedMesh(box, material, pieces.length);
      mesh.name = name;
      const matrix = new THREE.Matrix4();
      pieces.forEach(([x,y,z,w,h,d],i) =>
        mesh.setMatrixAt(i, matrix.makeScale(w,h,d).setPosition(x,y,z)));
      arena.add(mesh);
      return mesh;
    };
    batch('arena-rails', railMaterial, [
      ...[-8.18,8.18].map(x => [x,.75,0,.28,.34,20.45]),
      ...[-10.18,10.18].map(z => [0,.75,z,16.6,.34,.28])
    ]).castShadow = true;
    const seamMaterial = new THREE.MeshBasicMaterial({
      color: '#151c21',
      transparent: true,
      opacity: 0.7
    });
    const y = RealDuelScene3D.ARENA_TOP_Y;
    this._seams = batch('arena-seams', seamMaterial, [
      ...[-7.5,-2.5,2.5,7.5].map(z => [0,y,z,15.7,.018,.04]),
      ...[-5.25,0,5.25].map(x => [x,y,0,.04,.018,19.7])
    ]);
    tableTrim(arena,this.eco);
    this.scene.add(arena);

    this.scene.add(this._createConsole({
      name: 'player-console',
      z: 11.4,
      rotationY: 0,
      widthFront: 14.5,
      widthBack: 12.6,
      withPlaymat: true
    }));
    this.scene.add(this._createOpponentConsole());
    if (this.atmosphere) this._updateAtmosphere = lightArenaSurfaces(this.scene, this._directionalLight);
    if (this.surface) {
      this._relief = detailPlatform(this._platformMaterial, railMaterial);
      this._relief(this.environment.arenaMaterial);
    }
    this.setDuelistAvatars(this._duelistAvatarIds);
  }

  _createConsole({
    name,
    z,
    rotationY,
    widthFront,
    widthBack,
    scale = 1,
    withPlaymat = false
  }) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(0, 0, z);
    group.rotation.y = rotationY;
    group.scale.setScalar(scale);

    const shellMaterial = new THREE.MeshStandardMaterial({
      color: '#4b2830',
      metalness: 0.45,
      roughness: 0.48
    });
    const shell = new THREE.Mesh(
      createTrapezoidGeometry(widthFront, widthBack, 4.1, 2.25),
      shellMaterial
    );
    shell.name = `${name}-shell`;
    shell.position.y = 1.25;
    shell.castShadow = true;
    shell.receiveShadow = true;
    group.add(shell);

    if (withPlaymat) {
      this._addPlayerConsolePlaymat(group);
      consoleEdge(group,this.eco);
    } else {
      const panelMaterial = new THREE.MeshStandardMaterial({
        color: '#17272e',
        emissive: '#0c3d49',
        emissiveIntensity: 0.6,
        metalness: 0.68,
        roughness: 0.28
      });
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(widthBack * 0.7, 0.14, 2.35),
        panelMaterial
      );
      panel.name = `${name}-public-panel`;
      panel.position.set(0, 1.42, -0.15);
      panel.rotation.x = 0.3;
      group.add(panel);
    }

    const accentMaterial = new THREE.MeshStandardMaterial({
      color: '#80dce7',
      emissive: '#147487',
      emissiveIntensity: 1.1,
      metalness: 0.4,
      roughness: 0.24
    });
    this._accentMaterials.push(accentMaterial);
    const display = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.18, withPlaymat ? 0.36 : 0.8),
      accentMaterial
    );
    display.name = `${name}-display`;
    display.position.set(0, withPlaymat ? 1.72 : 1.6, withPlaymat ? -1.82 : -0.45);
    display.rotation.x = 0.3;
    group.add(display);
    return group;
  }

  _createOpponentConsole() {
    // The opposing terminal is deliberately static geometry. It receives no
    // hand or card objects, so perspective can never expose private faces.
    const console = this._createConsole({
      name: 'opponent-console',
      z: -12.05,
      rotationY: Math.PI,
      widthFront: 10.5,
      widthBack: 8.8,
      scale: 0.88
    });

    const terminalMaterial = new THREE.MeshStandardMaterial({
      color: '#56636b',
      metalness: 0.68,
      roughness: 0.34
    });
    const terminalColumn = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 2.4, 1.05),
      terminalMaterial
    );
    terminalColumn.name = 'opponent-console-terminal-column';
    terminalColumn.position.set(0, 2.9, 0.85);
    terminalColumn.castShadow = true;
    terminalColumn.receiveShadow = true;
    console.add(terminalColumn);

    const terminalFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.15, 1.85, 0.38),
      terminalMaterial
    );
    terminalFrame.name = 'opponent-console-terminal-frame';
    terminalFrame.position.set(0, 4.45, 0.72);
    terminalFrame.rotation.x = -0.08;
    terminalFrame.castShadow = true;
    console.add(terminalFrame);

    const publicDisplayMaterial = new THREE.MeshStandardMaterial({
      color: '#18353d',
      emissive: '#0e7388',
      emissiveIntensity: 0.78,
      metalness: 0.52,
      roughness: 0.24
    });
    this._accentMaterials.push(publicDisplayMaterial);
    const publicDisplay = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 1.22, 0.08),
      publicDisplayMaterial
    );
    publicDisplay.name = 'opponent-console-terminal-public-display';
    publicDisplay.position.set(0, 4.45, 0.28);
    publicDisplay.rotation.x = -0.08;
    console.add(publicDisplay);

    this._lifeDisplay=lifeDisplay(console,this.eco);
    console.userData.visibility = 'public-only';
    return console;
  }

  _addPlayerConsolePlaymat(group) {
    this._playerPlaymatFrameMaterial = new THREE.MeshStandardMaterial({
      color: '#29151c',
      metalness: 0.68,
      roughness: 0.34
    });
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.18, 4),
      this._playerPlaymatFrameMaterial
    );
    frame.name = 'player-console-playmat-frame';
    frame.position.set(0, 1.32, -0.2);
    frame.rotation.x = 0.3;
    frame.castShadow = true;
    frame.receiveShadow = true;
    group.add(frame);

    this._playerPlaymatMaterial = new THREE.MeshStandardMaterial({
      color: '#102433',
      emissive: '#061923',
      emissiveIntensity: 0.28,
      metalness: 0.14,
      roughness: 0.76
    });
    const playmat = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.025, 3.8),
      this._playerPlaymatMaterial
    );
    playmat.name = 'player-console-playmat';
    playmat.position.set(0, 1.45, -0.2);
    playmat.rotation.x = 0.3;
    playmat.receiveShadow = true;
    group.add(playmat);
    return playmat;
  }

  _attachListeners() {
    this.documentRef?.addEventListener?.('visibilitychange', this._boundVisibility);
    this.windowRef?.addEventListener?.('resize', this._boundResize, { passive: true });
    this._motionPreference?.addEventListener?.('change', this._boundMotionPreference);
  }

  _detachListeners() {
    this.documentRef?.removeEventListener?.('visibilitychange', this._boundVisibility);
    this.windowRef?.removeEventListener?.('resize', this._boundResize);
    this._motionPreference?.removeEventListener?.('change', this._boundMotionPreference);
  }

  async activate(selectionOrEnvironment = this.environment, publicSummary = null) {
    if (this.disposed) return false;
    if (!this.root?.parentNode) this.mount();
    if (!this.webglAvailable) return false;
    this.active = true;
    this.root.hidden = false;
    this.updateEnvironment(selectionOrEnvironment);
    this.updatePublicSummary(publicSummary);
    this.resize();
    this.start();
    return true;
  }

  updateEnvironment(selectionOrEnvironment) {
    this.environment = resolveEnvironment(selectionOrEnvironment);
    if (!this.scene) return this.environment;
    const palette = this.environment.surfacePalette
      || ENVIRONMENT_PALETTES[this.environment.id]
      || ENVIRONMENT_PALETTES.generic;
    const accent = color(this.environment.accentColor, palette.rail);
    const tint = color(this.environment.environmentTint, palette.ground);
    // The projected reference behind the arena supplies all Field imagery.
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(
      color(this.environment.fog?.color, palette.background),
      Math.min(0.065, Math.max(0.002, Number(this.environment.fog?.density) * 0.09 || 0.012))
    );
    this._updateAtmosphere?.(this.environment.id, this.scene.fog, this.shaftSamples);
    // Balance the bounce and contact shadow on the WebGL surfaces only.
    // The CSS artwork remains untouched behind a transparent receiver.
    const raw = Number(this.environment.lighting?.intensity);
    const intensity = Number.isFinite(raw) ? THREE.MathUtils.clamp(raw, 0.35, 1.25) : 0.8;
    if (this._groundMaterial) {
      this._groundMaterial.color.set('#0b0f0d');
      this._groundMaterial.opacity = 0.16 + 0.20 * intensity;
    }
    this._applyEnvironmentSurfaceMaterials(palette, accent, tint);
    for (const material of this._accentMaterials) {
      material.color.copy(accent);
      material.emissive.copy(accent).multiplyScalar(0.48);
    }
    this._hemiLight?.color?.set(this.environment.lighting?.ambient);
    this._hemiLight?.groundColor?.set(palette.ground);
    if (this._hemiLight) {
      this._hemiLight.intensity = Math.max(0.65, intensity);
    }
    this._directionalLight?.color?.set(this.environment.lighting?.directional);
    if (this._directionalLight) {
      this._directionalLight.intensity = 1.5 + intensity;
    }
    this._radiance?.studio(this._directionalLight,this._hemiLight,accent,this.scene.fog.color);
    if (this.root) {
      this.root.dataset.environmentId = this.environment.id;
      this.root.dataset.arenaMaterial = this.environment.arenaMaterial
        || 'neutral-hologram';
    }
    this.render();
    return this.environment;
  }

  _applyEnvironmentSurfaceMaterials(
    palette = this.environment.surfacePalette
      || ENVIRONMENT_PALETTES[this.environment.id]
      || ENVIRONMENT_PALETTES.generic,
    accent = color(this.environment.accentColor, palette.rail),
    tint = color(this.environment.environmentTint, palette.ground)
  ) {
    const arenaMaterial = this.environment.arenaMaterial
      || 'neutral-hologram';
    const environmentId = this.environment.id || 'generic';
    const profile = resolveArenaMaterialProfile(arenaMaterial);

    if (this._platformMaterial) {
      this._platformMaterial.color.copy(
        color(palette.platform, '#303b4c').lerp(
          tint,
          profile.platformTintBlend
        )
      );
      this._platformMaterial.emissive.copy(accent);
      this._platformMaterial.emissiveIntensity =
        profile.platformEmissiveIntensity;
      this._platformMaterial.metalness = profile.platformMetalness;
      this._platformMaterial.roughness = profile.platformRoughness;
      this._platformMaterial.userData.environmentId = environmentId;
      this._platformMaterial.userData.arenaMaterial = arenaMaterial;
      this._relief?.(arenaMaterial);
      this._platformMaterial.needsUpdate = true;
    }

    if (this._playerPlaymatMaterial) {
      const playmatBase = this._playerPlaymatMaterial.map
        ? color('#ffffff', '#ffffff').lerp(tint, profile.playmatTintBlend)
        : color('#102433', '#102433').lerp(tint, 0.62);
      this._playerPlaymatMaterial.color.copy(playmatBase);
      this._playerPlaymatMaterial.emissive.copy(accent);
      this._playerPlaymatMaterial.emissiveIntensity =
        profile.playmatEmissiveIntensity;
      this._playerPlaymatMaterial.metalness = profile.playmatMetalness;
      this._playerPlaymatMaterial.roughness = profile.playmatRoughness;
      this._playerPlaymatMaterial.userData.environmentId = environmentId;
      this._playerPlaymatMaterial.userData.arenaMaterial = arenaMaterial;
      this._playerPlaymatMaterial.needsUpdate = true;
    }

    if (this._playerPlaymatFrameMaterial) {
      this._playerPlaymatFrameMaterial.color.copy(
        color('#29151c', '#29151c').lerp(tint, 0.16)
      );
      this._playerPlaymatFrameMaterial.emissive.copy(accent);
      this._playerPlaymatFrameMaterial.emissiveIntensity = 0.05;
      this._playerPlaymatFrameMaterial.needsUpdate = true;
    }
  }

  updatePublicSummary(publicSummary) {
    // Retain only the caller-provided public aggregate. The scene currently
    // uses no private card data and intentionally does not inspect hands.
    this.publicSummary = publicSummary || null;
    const changed=this._lifeDisplay?.(this.publicSummary?.opponentLP,this.publicSummary?.currentTurn==='opponent');
    if(changed&&this.active&&this.documentRef?.hidden!==true)this.render();
    if (this.publicSummary?.duelEnded) {
      this.clearCombatEffects();
      this.pause();
    }
    return this.publicSummary;
  }

  /** Caller supplies public, face-up field descriptors. Hidden cards are never read. */
  // The encounter owns these optional figures. A plain game or a
  // device without WebGL retains its upright card projections.
  setCampaignCast(factory,role,coast,layout=null){
    const changed=JSON.stringify(this._campaignLayout)!==JSON.stringify(layout);
    this._campaignLayout=layout;
    if(changed&&this.active&&this.camera&&this.root?.closest?.('.venue-board'))this.setCameraPreset(this.cameraPreset,{immediate:true});
    if(this._cast)for(const pose of this._monsterPoses.values()){
      pose.figure?.dispose();
      pose.figure=null;
    }
    this._cast?.close();
    this._cast=null;
    if(this.root?.dataset){
      delete this.root.dataset.campaignFigures;
      delete this.root.dataset.duelFigures;
    }
    this._figureCounter=role==null?'duelFigures':'campaignFigures';
    if(!factory||this.disposed||!this.active||!this.scene||this._graphicsLost)return false;
    this._cast=factory(this.scene,role,coast,this._reducedMotion);
    return true;
  }

  updateFieldHolograms(descriptors = []) {
    if (this.disposed || !this.scene?.add) return { renderedKeys: [] };
    // A chain can publish several decisions with the same public zones.
    // The animation clock handles pose changes independently of this sync.
    let changed = false;
    const retained = new Set();
    for (const descriptor of Array.isArray(descriptors) ? descriptors.slice(0, 12) : []) {
      if (!descriptor || descriptor.faceUp !== true || descriptor.hidden || descriptor.private
        || descriptor.isHidden || descriptor.faceDown || descriptor.isSetFaceDown) continue;
      const owner = descriptor.owner;
      if (owner !== 'player' && owner !== 'opponent') continue;
      const zoneType = descriptor.zoneType === 'extra' ? 'extra' : 'main';
      const zoneIndex = Number(descriptor.zoneIndex);
      if (!Number.isInteger(zoneIndex) || zoneIndex < 0 || zoneIndex >= (zoneType === 'extra' ? 2 : 5)) continue;
      const key = String(descriptor.key || `${owner}:${zoneType}:${zoneIndex}`).slice(0, 96);
      if (retained.has(key)) continue;
      const card = descriptor.card;
      if (!card || typeof card !== 'object' || card.isSetFaceDown || card.faceDown
        || card.private || card.hidden || card.isHidden) continue;
      const id = String(card.id ?? '');
      const publicCardId = /^\d{1,12}$/.test(id) ? id : '';
      const defense = descriptor.position === 'defense';
      const signature = JSON.stringify([publicCardId, defense]);
      let entry = this._fieldHolograms.get(key);
      if (entry?.signature !== signature) {
        changed = true;
        if (entry) {
          this._cancelMonsterPose(entry.object);
          entry.object.removeFromParent();
          disposeObject3D(entry.object);
        }
        const object = createZonePulse(defense);
        this.scene.add(object);
        entry = { key, object, signature, owner, zoneType, zoneIndex };
        this._fieldHolograms.set(key, entry);
      }
      const position = this._validatedWorldPosition(descriptor.worldPosition)
        || [(zoneIndex - (zoneType === 'extra' ? 0.5 : 2)) * (zoneType === 'extra' ? 4.5 : 2.25), RealDuelScene3D.ARENA_TOP_Y + 0.08, zoneType === 'extra' ? 0 : owner === 'player' ? 3.4 : -3.4];
      if (!changed && (entry.owner !== owner || entry.zoneType !== zoneType || entry.zoneIndex !== zoneIndex
        || entry.object.position.x !== position[0] || entry.object.position.y !== position[1]
        || entry.object.position.z !== position[2])) changed = true;
      entry.owner = owner;
      entry.zoneType = zoneType;
      entry.zoneIndex = zoneIndex;
      entry.publicCardId = publicCardId;
      entry.position = defense ? 'defense' : 'attack';
      entry.object.position.set(...position);
      entry.object.rotation.y = owner === 'player' ? Math.PI : 0;
      retained.add(key);
    }
    for (const [key, entry] of this._fieldHolograms) {
      if (retained.has(key)) continue;
      this._cancelMonsterPose(entry.object);
      entry.object.removeFromParent();
      disposeObject3D(entry.object);
      this._fieldHolograms.delete(key);
      changed = true;
    }
    const keys=this._cast&&!this._graphicsLost?this._cast.sync(this._fieldHolograms):[];
    if(this._cast&&this.root?.dataset)this.root.dataset[this._figureCounter]=String(keys.length);
    if (changed) {
      this._batchZonePulses();
      this._publishFieldEffectAnchors();
      this.render();
    } else if (this.root?.dataset && !this.root.dataset.fieldEffectAnchors) {
      this._publishFieldEffectAnchors();
    }
    // Hide only the upright sprite for a successfully constructed model.
    // The card, stats and all interaction stay in the shared DOM.
    return { renderedKeys: keys };
  }

  // The marker and the translucent board lines overlap. Three sorts a whole
  // InstancedMesh by one centre, so split the markers at the depth of the lines
  // and recheck the split as the camera moves. No card data enters a batch.
  _batchZonePulses() {
    const entries = this._fieldHolograms;
    if (entries.size < 2) {
      this._pulseBatches.forEach(batch => {
        batch.removeFromParent();
        disposeObject3D(batch);
      });
      this._pulseBatches.length = 0;
      for (const { object } of entries.values()) object.children[0].visible = true;
      return;
    }
    for (const { object } of entries.values()) {
      object.children[0].visible = false;
      object.updateMatrix();
    }
    this._updateZoneMotions(true);
  }

  _makePulseBatch(ring) {
    const geometry = ring.geometry.clone();
    geometry.deleteAttribute('hologramJoint');
    for (const [name, size] of [['zoneMotion', 4], ['zoneTilt', 1], ['zoneViewOrigin', 3]]) {
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(12 * size), size);
      geometry.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
    }
    const material = ring.material.clone();
    material.color.set(0xffffff);
    bindZonePoseInstances(material);
    const batch = new THREE.InstancedMesh(geometry, material, 12);
    batch.name = 'public-zone-pulses';
    batch.count = 0;
    batch.frustumCulled = false;
    this.scene.add(batch);
    return batch;
  }

  _updateZoneMotions(force = false) {
    if (this._fieldHolograms.size < 2) return;
    // Keep view translations at the same precision as Three's individual
    // modelViewMatrix uniforms. Rounding world positions first shifts subpixels.
    this.camera?.updateMatrixWorld?.();
    const view = this.camera?.matrixWorldInverse;
    const moved = view && !this._pulseView.equals(view);
    if (moved) this._pulseView.copy(view);
    const axis = this._pulseAxis.set(0, 0, -1);
    if (this.camera?.quaternion) axis.applyQuaternion(this.camera.quaternion);
    if (this._seams && !this._seams.boundingSphere) this._seams.computeBoundingSphere();
    const depth = this._seams?.boundingSphere.center.dot(axis) ?? 0;
    for (const entry of this._fieldHolograms.values()) {
      const layer = entry.object.position.dot(axis) + .05 * axis.y > depth ? 1 : 0;
      if (layer !== entry.layer) force = true;
      entry.layer = layer;
    }
    if (force) this._pulseBatches.forEach(batch => { batch.count = 0; });
    for (const entry of this._fieldHolograms.values()) {
      const { object, layer } = entry;
      const ring = object.children[0];
      const batch = this._pulseBatches[layer] ??= this._makePulseBatch(ring);
      if (force) {
        entry.instance = batch.count++;
        batch.setMatrixAt(entry.instance, object.matrix);
        batch.setColorAt(entry.instance, ring.material.color);
      }
      const i = entry.instance;
      if (force || moved) {
        const origin = this._pulseOrigin.copy(object.position).applyMatrix4(this._pulseView);
        batch.geometry.attributes.zoneViewOrigin.setXYZ(i, origin.x, origin.y, origin.z);
      }
      const { zoneMotion, zoneTilt } = batch.geometry.attributes;
      const { life, pose } = object.userData.poseRig;
      const { x, y, z, w } = life.value;
      if (force || zoneTilt.getX(i) !== Math.fround(pose.value.z)
        || zoneMotion.getX(i) !== Math.fround(x) || zoneMotion.getY(i) !== Math.fround(y)
        || zoneMotion.getZ(i) !== Math.fround(z) || zoneMotion.getW(i) !== Math.fround(w)) {
        zoneTilt.setX(i, pose.value.z);
        zoneMotion.setXYZW(i, x, y, z, w);
        batch.userData.motionChanged = true;
      }
    }
    this._pulseBatches.forEach(batch => {
      if (force) {
        batch.visible = batch.count > 0;
        if (!batch.visible) return;
        batch.computeBoundingSphere();
        batch.instanceMatrix.needsUpdate = true;
        batch.instanceColor.needsUpdate = true;
      }
      if (force || moved) batch.geometry.attributes.zoneViewOrigin.needsUpdate = true;
      if (batch.userData.motionChanged) {
        const { zoneMotion, zoneTilt } = batch.geometry.attributes;
        zoneMotion.needsUpdate = zoneTilt.needsUpdate = true;
        batch.userData.motionChanged = false;
      }
    });
  }

  /** Public effect coordinates only. Do not claim a model was constructed. */
  _publishFieldEffectAnchors() {
    if (!this.root?.dataset) return;
    const anchors = [...this._fieldHolograms.values()].slice(0, 12).map(entry => ({
      owner: entry.owner, zoneType: entry.zoneType, zoneIndex: entry.zoneIndex,
      cardId: entry.publicCardId, position: entry.position
    }));
    const next = JSON.stringify(anchors);
    if (this.root.dataset.fieldEffectAnchors !== next) this.root.dataset.fieldEffectAnchors = next;
  }

  _validatedWorldPosition(value) {
    if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) return null;
    return Math.abs(value[0]) <= 24 && value[1] >= -2 && value[1] <= 16 && Math.abs(value[2]) <= 30
      ? value.slice() : null;
  }

  _resolveCombatEndpoint(endpoint, fallbackOwner = 'player', aimAtMonster = false) {
    const explicit = this._validatedWorldPosition(endpoint)
      || this._validatedWorldPosition(endpoint?.worldPosition);
    if (explicit) {
      // Zone centers live on the board plane; combat aims at the creature.
      // Absolute vector endpoints and direct console strikes stay explicit.
      if (aimAtMonster && !Array.isArray(endpoint) && endpoint?.direct !== true) explicit[1] += 1.5;
      return explicit;
    }
    const owner = endpoint?.owner === 'opponent' ? 'opponent'
      : endpoint?.owner === 'player' ? 'player' : fallbackOwner;
    if (endpoint?.direct === true) return [0, 3.1, owner === 'player' ? 10.7 : -10.7];
    const zoneType = endpoint?.zoneType === 'extra' ? 'extra' : 'main';
    const index = Number(endpoint?.zoneIndex);
    const zoneIndex = Number.isInteger(index) && index >= 0 && index < (zoneType === 'extra' ? 2 : 5) ? index : 2;
    for (const entry of this._fieldHolograms.values()) {
      if (entry.owner === owner && entry.zoneType === zoneType && entry.zoneIndex === zoneIndex) {
        return [entry.object.position.x, entry.object.position.y + 1.5, entry.object.position.z];
      }
    }
    return [(zoneIndex - (zoneType === 'extra' ? 0.5 : 2)) * (zoneType === 'extra' ? 4.5 : 2.25), 2.2, zoneType === 'extra' ? 0 : owner === 'player' ? 3.4 : -3.4];
  }

  // Empty slots use the board plane, never a new hologram at the same index.
  // The live DOM supplies world coordinates. The reference fallback preserves
  // mirrored rows and shared Extra Monster Zones until the DOM is mounted.
  _destructionEndpoint(slot) {
    const world = this._validatedWorldPosition(slot);
    if (world) return world;
    if (!['player', 'opponent'].includes(slot?.owner)) return null;
    const sign = slot.owner === 'player' ? 1 : -1;
    const y = RealDuelScene3D.ARENA_TOP_Y;
    if (slot.zoneType === 'banished' && slot.zoneIndex === undefined) return [6.8 * sign, y, 1.24 * sign];
    if (slot.zoneType === 'graveyard' && slot.zoneIndex === undefined) return [6.8 * sign, y, 3.4 * sign];
    if (!Number.isInteger(slot.zoneIndex)) return null;
    if (slot.zoneType === 'field' && slot.zoneIndex === 0) return [-6.8 * sign, y, 3.4 * sign];
    if (slot.zoneType === 'extra' && [0, 1].includes(slot.zoneIndex)) return [(slot.zoneIndex - .5) * 4.5, y, 0];
    if (!['main', 'spell'].includes(slot.zoneType) || slot.zoneIndex < 0 || slot.zoneIndex > 4) return null;
    return [(slot.zoneIndex - 2) * 2.25 * sign, y, (slot.zoneType === 'spell' ? 6.8 : 3.4) * sign];
  }

  // Share the six-effect budget and render clock. Replacing a marker must not
  // remove a queued attack, change a monster's stance or trigger an avatar.
  playBoardEffect(event = {}) {
    if (this.disposed || !this.active || !this.scene?.add || !this.webglAvailable
      || this.publicSummary?.duelEnded || this._duelistOutcome || this.documentRef?.hidden
      || this._reducedMotion || this.windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      || event.hidden || event.faceDown || event.private) return false;
    const anchor = this._validatedWorldPosition(event.anchor);
    const source = 'source' in event ? this._validatedWorldPosition(event.source) : undefined;
    if (!anchor || ('source' in event && !source)) return false;
    const { kind, amount } = event;
    // Several independent messages for a slot can arrive in one native batch.
    // Keep the latest status within its family and avoid stacking two glyphs.
    const slot = anchor.join(':');
    const family = ['target', 'cancel-target', 'equip'].includes(kind) ? 'relation'
      : ['counter-add', 'counter-remove'].includes(kind) ? 'counter'
      : ['control', 'relocate', 'swap', 'xyz-transfer'].includes(kind) ? 'movement'
      : ['stance-attack', 'stance-defense'].includes(kind) ? 'stance'
      : ['xyz-attach', 'xyz-detach'].includes(kind) ? 'material'
      : ['shuffle', 'reveal'].includes(kind) ? 'deck'
      : ['graveyard', 'discard'].includes(kind) ? 'graveyard' : kind;
    let retire = this._combatEffects.findIndex(other => other.boardSlot === slot && other.boardFamily === family);
    if (retire < 0 && this._combatEffects.length >= 6) {
      retire = this._combatEffects.findIndex(other => other.boardKind);
      if (retire < 0) return false;
    }
    this._boardBatches ??= new BoardEffectBatches(this.scene);
    const effect = createBoardEffect3D({ kind, anchor, source, amount, batches:this._boardBatches });
    if (!effect) return false;
    if (retire >= 0) this._retireCombatEffect(this._combatEffects.splice(retire, 1)[0]);
    this._resumeCombatEffectClock();
    effect.boardSlot = slot;
    effect.boardFamily = family;
    effect.startedAt = this._effectsPausedAt ?? this._now();
    this._combatEffects.push(effect);
    this.scene.add(effect.group);
    this.start();
    return true;
  }

  playCombatEffect(event = {}, duelistReaction = null) {
    if (this.disposed || !this.active || !this.scene?.add || !this.webglAvailable
      || this.publicSummary?.duelEnded || event.hidden === true) return false;
    // Chain negation and attack negation share a visual profile. Only the
    // confirmed public attack result may retire that attack's travel/impact.
    const cancelledAttack = event.kind === 'negate' && event.nativeAttackNegated === true
      && this._cancelAttackEffects(event.sourceRef || event.source, duelistReaction?.attackId);
    if (event.kind === 'attack' && event.attackStage === 'impact') {
      this._cancelAttackEffects(null, duelistReaction?.attackId, { preserveGesture: true });
    }
    // The accessible DOM already shows action feedback with reduced motion.
    // Avoid flashes, camera motion and a hidden animation loop in this mode.
    if (this.documentRef?.hidden === true
      || this.windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true) {
      if (cancelledAttack && this.documentRef?.hidden !== true) this.render();
      return false;
    }
    const owner = (event.sourceRef?.owner || event.source?.owner) === 'opponent' ? 'opponent' : 'player';
    const aimAtMonster = event.kind === 'attack';
    let destructionSlots;
    if (event.destructionSlots) {
      if (!Array.isArray(event.destructionSlots) || !event.destructionSlots.length || event.destructionSlots.length > 24) return false;
      destructionSlots = event.destructionSlots.map(slot => this._destructionEndpoint(slot));
      if (destructionSlots.includes(null)) return false;
    }
    const source = destructionSlots || event.nativeSummonConfirmed === true ? this._destructionEndpoint(event.source)
      : this._resolveCombatEndpoint(event.source, owner, aimAtMonster);
    if (!source) return false;
    let banishedSource;
    if (event.profile === 'mixed-return') {
      banishedSource = this._destructionEndpoint(event.banishedSource);
      if (!banishedSource || !destructionSlots || !Number.isInteger(event.graveyardCount)
        || event.graveyardCount < 1 || event.graveyardCount >= destructionSlots.length) return false;
    }
    const target = event.target ? this._resolveCombatEndpoint(event.target, owner, aimAtMonster) : source;
    this._resumeCombatEffectClock();
    if (this._combatEffects.length >= 6) {
      const marker = this._combatEffects.findIndex(effect => effect.boardKind);
      this._retireCombatEffect(this._combatEffects.splice(Math.max(0, marker), 1)[0]);
    }
    const effect = createCombatVisualEffect({ ...event, source, target, destructionSlots, banishedSource });
    if (event.kind === 'attack') effect.attackSourceRef = this._combatSourceReference(event.sourceRef || event.source);
    if (event.kind === 'attack' && this._isPublicAttackId(duelistReaction?.attackId)) effect.publicAttackId = duelistReaction.attackId;
    // Multiple Pendulum placements are delivered individually from a single
    // SPSUMMONED. Phase-lock the first swing and gesture to that one success.
    const pendulum = event.nativeSummonConfirmed === true && event.profile === 'pendulum-summon'
      && Number.isInteger(event.summonDetail?.group) && event.summonDetail.group > 0;
    const sibling = pendulum && this._combatEffects.find(other => other.pendulumGroup === event.summonDetail.group
      && other.pendulumOwner === owner);
    if (pendulum) {
      effect.pendulumGroup = event.summonDetail.group;
      effect.pendulumOwner = owner;
    }
    effect.startedAt = sibling ? sibling.startedAt : this._effectsPausedAt ?? this._now();
    this._combatEffects.push(effect);
    this.scene.add(effect.group);
    const sourceRef = event.sourceRef || event.source;
    const targetRef = event.targetRef || event.target;
    const charging = event.kind === 'attack' && event.attackStage === 'charge';
    const defaultPoseKind = charging ? 'casting' : event.kind === 'attack' ? 'attack'
      : event.kind === 'summon' ? 'summon'
        : event.kind === 'destroy' ? 'recoil' : 'casting';
    const poseKind = ['attack', 'summon', 'recoil', 'casting'].includes(event.poseKind)
      ? event.poseKind : defaultPoseKind;
    const poseRef = event.poseTarget === 'target' ? targetRef : sourceRef;
    if (Array.isArray(event.returnSlots) && event.returnSlots.length === destructionSlots?.length) {
      // Ten simultaneous arrivals use one effect per origin pile. Share its
      // clock so the normal six-effect budget never drops a destination.
      for (const slot of event.returnSlots) this._startMonsterPose(slot, poseKind, effect.startedAt, effect.duration, effect);
    } else this._startMonsterPose(poseRef, poseKind, effect.startedAt, effect.duration, effect);
    if (event.kind === 'attack' && !charging) {
      const impact = effect.impactTime ?? effect.profile.impactTime ?? .55;
      this._startMonsterPose(targetRef, 'recoil', effect.startedAt + effect.duration * impact, 360, effect);
    }
    if (duelistReaction && !sibling && typeof event === 'object' && !this._duelistGestureEvents.has(event)) {
      const expected = event.kind === 'attack' ? 'attack' : event.kind === 'summon' ? 'summon'
        : ['activate', 'shield'].includes(event.kind) ? 'casting' : null;
      if (duelistReaction.kind === expected && expected) {
        this._duelistGestureEvents.add(event);
        this._playDuelistGesture(duelistReaction.owner, expected, { combatEffect: effect });
      }
    }
    this.start();
    return true;
  }

  _combatSourceReference(reference) {
    if (!reference || Array.isArray(reference) || reference.direct
      || !['player', 'opponent'].includes(reference.owner)) return null;
    const zoneType = reference.zoneType || 'main';
    const zoneIndex = reference.zoneIndex;
    if (!['main', 'extra'].includes(zoneType) || !Number.isInteger(zoneIndex)
      || zoneIndex < 0 || zoneIndex >= (zoneType === 'extra' ? 2 : 5)) return null;
    return Object.freeze({ owner: reference.owner, zoneType, zoneIndex });
  }

  _isPublicAttackId(value) {
    return typeof value === 'string' && /^native-public-attack-[1-9]\d{0,9}$/.test(value);
  }

  /** A native replay/stop can identify its public declaration without a card. */
  cancelPublicAttack(attackId) {
    if (this.disposed || !this._isPublicAttackId(attackId)) return false;
    const cancelled = this._cancelAttackEffects(null, attackId);
    if (cancelled && this.active && this.documentRef?.hidden !== true) this.render();
    return cancelled;
  }

  _retireCombatEffect(effect, preserveGesture = false) {
    // A later effect may already own the pose on this monster. Retire
    // only this effect's poses, including a recoil that has not begun yet.
    for (const [object, pose] of this._monsterPoses) {
      if (pose.combatEffect === effect) this._cancelMonsterPose(object);
    }
    if (!preserveGesture) this._clearDuelistGestures(effect);
    effect.dispose();
  }

  _cancelAttackEffects(reference, attackId, { preserveGesture = false } = {}) {
    const source = this._combatSourceReference(reference);
    const hasPublicId = this._isPublicAttackId(attackId);
    if (!source && !hasPublicId) return false;
    let cancelled = false;
    this._combatEffects = this._combatEffects.filter(effect => {
      const attack = effect.attackSourceRef;
      if (!attack || (source && (attack.owner !== source.owner || attack.zoneType !== source.zoneType
        || attack.zoneIndex !== source.zoneIndex)) || (hasPublicId && effect.publicAttackId !== attackId)) return true;
      this._retireCombatEffect(effect, preserveGesture);
      cancelled = true;
      return false;
    });
    // Gesture time is capped per frame. A slow device can still be playing
    // the avatar's gesture after the charge mesh has reached its lifetime.
    if (hasPublicId && !preserveGesture) {
      for (const { combatEffect } of this._duelistGestures.values()) {
        if (combatEffect?.publicAttackId === attackId) {
          cancelled = this._clearDuelistGestures(combatEffect) || cancelled;
        }
      }
    }
    if (cancelled && !this._requiresAnimationFrame()) this._stopFrameLoop();
    return cancelled;
  }

  _cancelMonsterPose(object) {
    const pose = this._monsterPoses.get(object);
    if (!pose) return false;
    pose.figure?.dispose();
    pose.animation.dispose();
    this._monsterPoses.delete(object);
    return true;
  }

  _startMonsterPose(reference, kind, startedAt, duration, combatEffect = null) {
    if (!reference || Array.isArray(reference) || reference.direct
      || !['player', 'opponent'].includes(reference.owner)) return false;
    const zoneType = reference.zoneType || 'main';
    if (!['main', 'extra'].includes(zoneType) || !Number.isInteger(reference.zoneIndex)) return false;
    const entry = [...this._fieldHolograms.values()].find(value => (
      value.owner === reference.owner && value.zoneType === zoneType && value.zoneIndex === reference.zoneIndex
    ));
    if (!entry) return false;
    this._cancelMonsterPose(entry.object);
    const animation = createHologramPoseAnimation(entry.object, { kind, duration });
    const model=this._cast?.model(entry.key);
    if (model && kind === 'attack') combatEffect?.bindEmitters?.(model);
    const figure=model?createHologramPoseAnimation(model,{kind,duration}):null;
    this._monsterPoses.set(entry.object, { animation, figure, startedAt, combatEffect });
    return true;
  }

  _updateMonsterPoses(now) {
    if (!this._monsterPoses.size) return false;
    for (const [object, pose] of this._monsterPoses) {
      if (now < pose.startedAt) continue;
      const progress=(now-pose.startedAt)/pose.animation.duration;
      pose.figure?.update(progress);
      if (pose.animation.update(progress)) continue;
      this._cancelMonsterPose(object);
    }
    return true;
  }

  _updateCombatEffects(now) {
    if (!this._combatEffects.length) return false;
    this._combatEffects = this._combatEffects.filter(effect => {
      if (effect.update((now - effect.startedAt) / effect.duration, this.camera)) return true;
      effect.dispose();
      return false;
    });
    return true;
  }

  _resumeCombatEffectClock() {
    if (this._graphicsLost || this._effectsPausedAt === null) return;
    const pausedDuration = Math.max(0, this._now() - this._effectsPausedAt);
    this._combatEffects.forEach(effect => { effect.startedAt += pausedDuration; });
    this._monsterPoses.forEach(pose => { pose.startedAt += pausedDuration; });
    this._effectsPausedAt = null;
  }

  clearCombatEffects() {
    const hadEffects = this._combatEffects.length > 0 || this._monsterPoses.size > 0;
    const clearedGestures = this._clearDuelistGestures();
    this._combatEffects.forEach(effect => effect.dispose());
    this._combatEffects = [];
    for(const object of this._monsterPoses.keys())this._cancelMonsterPose(object);
    this._effectsPausedAt = null;
    if (!this._requiresAnimationFrame()) this._stopFrameLoop();
    if ((hadEffects || clearedGestures) && this.active && this.documentRef?.hidden !== true) this.render();
    return true;
  }

  resize(width, height, { render = true } = {}) {
    if (!this.renderer || !this.camera || !this.root) return false;
    const bounds = this.root.getBoundingClientRect?.();
    const nextWidth = Math.max(
      1,
      Math.round(Number(width) || bounds?.width || this.root.clientWidth || 1)
    );
    const nextHeight = Math.max(
      1,
      Math.round(Number(height) || bounds?.height || this.root.clientHeight || 1)
    );
    if (nextWidth === this._width && nextHeight === this._height) return true;
    this._width = nextWidth;
    this._height = nextHeight;
    this._configureArenaShadows(nextWidth);
    this._cameraTransition = null;
    this.root?.removeAttribute?.('data-camera-transitioning');
    if (!this._requiresAnimationFrame()) this._stopFrameLoop();
    this._applyCameraPose(
      resolveRealDuelCameraPose(this.cameraPreset, nextWidth,
        this.root?.closest?.('.venue-board') ? nextHeight : undefined,this._campaignLayout)
    );
    this.camera.aspect = nextWidth / nextHeight;
    this.camera.updateProjectionMatrix();
    if (!this._resizeAdaptiveBuffer(true)) this.renderer.setSize(nextWidth, nextHeight, false);
    if (render) this.render();
    this._notifyCameraUpdate();
    return true;
  }

  start() {
    if (this._graphicsLost) return false;
    if (
      this.disposed
      || !this.active
      || !this.webglAvailable
      || this.documentRef?.hidden === true
    ) return false;
    if (this.publicSummary?.duelEnded || this._duelistOutcome) {
      this.pause();
      this.render();
      return false;
    }
    if (this.running) return true;
    this._resumeCameraTransitionClock();
    this._resumeCombatEffectClock();
    // Static geometry is rendered exactly once when made visible. A RAF loop
    // is reserved for a camera interpolation or an explicitly animated prop.
    this.render();
    if (this._requiresAnimationFrame()) {
      this.running = true;
      this._scheduleFrame();
    }
    return true;
  }

  pause() {
    this._duelistAnimationLastNow = null;
    this._pauseCameraTransitionClock();
    if ((this._combatEffects.length || this._monsterPoses.size) && this._effectsPausedAt === null) this._effectsPausedAt = this._now();
    this._stopFrameLoop();
    return true;
  }

  deactivate() {
    if (this.disposed) return false;
    this.active = false;
    this.setCampaignCast(null);
    this.clearCombatEffects();
    this.pause();
    if (this.root) this.root.hidden = true;
    return true;
  }

  _scheduleFrame() {
    if (!this.running || this._frameHandle !== null) return;
    const request = this.windowRef?.requestAnimationFrame
      || globalThis.requestAnimationFrame;
    if (!request) {
      const transition = this._cameraTransition;
      if (transition) {
        this._updateCameraTransition(
          transition.startedAt + transition.duration
        );
        this._notifyCameraUpdate();
      }
      this.clearCombatEffects();
      this.render();
      this._stopFrameLoop();
      return;
    }
    this._frameHandle = request(this._boundFrame);
  }

  _onFrame(timestamp) {
    this._frameHandle = null;
    if (!this.running) return;
    if (!this.active || this.documentRef?.hidden === true || this.publicSummary?.duelEnded || this._duelistOutcome) {
      this.pause();
      return;
    }
    const now = Number.isFinite(timestamp) ? timestamp : this._now();
    const cameraChanged = this._updateCameraTransition(now);
    const poseChanged = this._updateMonsterPoses(now);
    // Effects sample the posed emitters from this frame.
    const combatChanged = this._updateCombatEffects(now);
    const avatarChanged = this._updateDuelistAvatars(now);
    if (cameraChanged || combatChanged || poseChanged || avatarChanged || this._animatedVisualsActive) {
      if (this._requiresAnimationFrame()) this.renderAnimation(now);
      else this.render(); // Finish in full detail, without keeping a recovery loop alive.
    }
    if (cameraChanged) this._notifyCameraUpdate();
    if (this._requiresAnimationFrame()) {
      this._scheduleFrame();
    } else {
      this.running = false;
    }
  }

  get bloomEnabled() {
    return this.surface && !this.eco && this._bufferLevel < 2;
  }

  get shaftSamples() {
    if (this.eco || this._busyBuffer || this._bufferLevel >= 2) return 2;
    return this._width <= 600 || this._bufferLevel === 1 ? 3 : 5;
  }

  _resizeAdaptiveBuffer(resized = false, animationLoad) {
    if (!this.adaptiveResolution || !this.renderer.setDrawingBufferSize || !this._width || !this._height) {
      this._bufferLevel = 0;
      this._busyBuffer = false;
      return false;
    }
    const dpr = Math.min(Number(this.windowRef?.devicePixelRatio) || 1, this.pixelRatioLimit);
    // A grouped revival occupies only one effect, but can animate five
    // zones. Do not double-count the zones belonging to separate effects.
    const load = animationLoad ?? Math.max(this._combatEffects.length, this._monsterPoses.size);
    if (resized || animationLoad === undefined && !this._requiresAnimationFrame()) this._quality.reset();
    const { busy, ratio, level } = adaptiveBuffer(this._width, this._height, dpr, load, this._busyBuffer, this._quality.level);
    this._bufferLevel = level;
    this._busyBuffer = busy;
    if (resized || this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setDrawingBufferSize(this._width, this._height, ratio);
    }
    return true;
  }

  renderAnimation(now, load = Math.max(this._combatEffects.length, this._monsterPoses.size)) {
    if (!this.adaptiveResolution) return this.render();
    const begin = this._now();
    if (!this.render(load)) return false;
    const renderMs = this._now() - begin;
    this._quality.sample(now, renderMs);
    this.frameRenderMs = renderMs;
    return true;
  }

  render(animationLoad) {
    if (this._graphicsLost || !this.renderer || !this.scene || !this.camera || !this.webglAvailable) {
      return false;
    }
    this._resizeAdaptiveBuffer(false, animationLoad);
    this._updateAtmosphere?.(null, null, this.shaftSamples);
    this._boardBatches?.update();
    this._updateZoneMotions();
    this._cast?.draw(this.camera,this.canvas?.height||this._height,this.publicSummary,
      this._duelistAnimationElapsed,this._duelistAvatars,this._fieldHolograms);
    this.renderer.render(this.scene, this.camera);
    this._emitterMaterials.clear();
    if (this.bloomEnabled && this.renderer.isWebGLRenderer
        && markEmitters(this.scene, this._emitterMaterials)) {
      this._bloom ??= createArenaBloom();
      this._bloom.render(this.renderer, this.scene, this.camera, this._emitterMaterials);
    }
    return true;
  }

  _destroyRenderer() {
    this.pause();
    this._radiance?.dispose();
    this._radiance=null;
    this.setCampaignCast(null);
    this.clearCombatEffects();
    this._duelistAvatars.forEach(avatar => avatar.dispose());
    this._duelistAvatars.clear();
    this._duelistGestures.clear();
    this._duelistGestureEvents = new WeakSet();
    this.canvas?.removeEventListener?.('webglcontextlost', this._boundShadowLoss);
    this.canvas?.removeEventListener?.('webglcontextrestored', this._boundShadowRestore);
    this._releaseArenaShadows();
    this._bloom?.dispose();
    this._emitterMaterials.clear();
    this._bloom = null;
    this._lifeDisplay = null;
    this._relief = null;
    this._updateAtmosphere = null;
    this._boardBatches = null;
    disposeObject3D(this.scene);
    this.scene?.clear?.();
    this.renderer?.renderLists?.dispose?.();
    this.renderer?.dispose?.();
    this.renderer?.forceContextLoss?.();
    this.canvas?.remove?.();
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this._cameraTransition = null;
    this._animatedVisualsActive = false;
    this._pulseBatches.length = 0;
    this._seams = null;
    this._fieldHolograms.clear();
    this._publishFieldEffectAnchors();
    this._cameraUpdateCallback = null;
    this._accentMaterials = [];
    this._platformMaterial = null;
    this._groundMaterial = null;
    this._hemiLight = null;
    this._directionalLight = null;
    this._playerPlaymatMaterial = null;
    this._playerPlaymatFrameMaterial = null;
  }

  dispose() {
    if (this.disposed) return false;
    this.deactivate();
    this._detachListeners();
    this._destroyRenderer();
    this.root?.remove?.();
    this.root = null;
    this.hostElement = null;
    this.publicSummary = null;
    this.disposed = true;
    return true;
  }
}

export function createRealDuelScene3D(options = {}) {
  return new RealDuelScene3D(options);
}

export default RealDuelScene3D;

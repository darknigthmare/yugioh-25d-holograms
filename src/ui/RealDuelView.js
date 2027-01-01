import { castCourtDimensions } from '../content/CampaignCourtLayout.js';
import { resolutionLimit, resolutionMode } from './ArenaBenchmark.js';
import { paintPersonalField, personalField } from './PersonalField.js';
import {
  isSafeFieldEnvironmentBackdropUrl,
  resolveFieldEnvironmentSelection
} from './FieldEnvironmentRegistry.js';
import { getFieldSpellReferenceArtEntry } from './FieldSpellReferenceArtManifest.js';
import { RealDuelScene3D } from './RealDuelScene3D.js';
import { illustratedModel } from './CombatVisualProfiles.js';
import { campaignScenery } from './CampaignScenery.js';
import {readDuelGazer,duelGazerEvent} from '../content/DuelGazer.js';
import {setGazerVisibility,syncGazerHUD} from './DuelGazer.js';
import { RealDuelDOM3DAdapter } from './RealDuelDOM3DAdapter.js';
import { createRealDuelBackdropProjection } from './RealDuelBackdropProjection.js';
import { Vector3 } from 'three';
import { boardEffectKey, isBoardEffectEvent, publicBoardEffect } from './PublicBoardEffect.js';
import { getDuelistAvatar } from '../content/DuelistAvatarCatalog.js';
import {
  createPublicCombatVisual,
  createPublicFieldHolograms,
  publicGazerReadout,
  publicMonsterVisualKey
} from './PublicDuelVisuals.js';
import {
  REAL_DUEL_CAMERA_PRESET_IDS,
  REAL_DUEL_CAMERA_PRESETS,
  normalizeRealDuelCameraPreset
} from './RealDuelCameraPresets.js';

export const REAL_DUEL_LAYER_SELECTOR = '[data-real-duel-view-layer="true"]';
export const REAL_DUEL_BACKDROP_LAYER_COUNT = 2;

function resolveElement(documentRef, explicitElement, selector) {
  return explicitElement || documentRef?.querySelector?.(selector) || null;
}

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function publicOutcome(value) {
  return ['player', 'opponent', 'draw'].includes(value) ? value : null;
}

function publicAttackId(value) {
  return typeof value === 'string' && /^native-public-attack-[1-9]\d{0,9}$/.test(value) ? value : null;
}

/** Identity and location have already passed createPublicCombatVisual. */
function publicDuelistReaction(event, visual) {
  const attackId = publicAttackId(event.nativeAttackId);
  if (visual.kind === 'negate' || visual.attackStage === 'impact') {
    // The declaration already animated this duelist. The monster alone
    // finishes the attack when the core publishes its calculation.
    return attackId ? Object.freeze({ attackId }) : null;
  }
  if (!visual.card) return null;
  let kind = null;
  if (visual.kind === 'attack') kind = 'attack';
  else if (visual.kind === 'summon' && event.nativeSummonConfirmed === true) kind = 'summon';
  else if (['activate', 'activate-monster-effect'].includes(event.type) && event.nativeChain === true) kind = 'casting';
  else if (visual.ruleChange && event.negated !== true && event.resolved !== false) kind = 'casting';
  const owner = visual.sourceRef?.owner || (kind === 'attack' ? event.attackerSide : event.sourceSide || event.target);
  if (!kind || !['player', 'opponent'].includes(owner)) return null;
  return Object.freeze({ owner, kind, ...(attackId ? { attackId } : {}) });
}

function isTypingTarget(target) {
  const tagName = String(target?.tagName || '').toLowerCase();
  return target?.isContentEditable === true
    || ['input', 'select', 'textarea'].includes(tagName);
}

/**
 * Strict privacy boundary between DuelGame and the decorative WebGL scene.
 * This aggregate contains no card identity. Revealed field monsters use the
 * separate allow-listed PublicDuelVisuals boundary.
 */
export function createPublicDuelSceneSummary(gameState) {
  return Object.freeze({
    playerLP: Math.max(0, finiteNumber(gameState?.playerLP, 8000)),
    opponentLP: Math.max(0, finiteNumber(gameState?.opponentLP, 8000)),
    currentTurn: gameState?.currentTurn === 'opponent' ? 'opponent' : 'player',
    currentPhase: String(gameState?.currentPhase || 'draw').slice(0, 24),
    turnCount: Math.max(0, finiteNumber(gameState?.turnCount, 0)),
    playerHandCount: Array.isArray(gameState?.playerHand)
      ? gameState.playerHand.length
      : 0,
    opponentHandCount: Array.isArray(gameState?.opponentHand)
      ? gameState.opponentHand.length
      : 0,
    duelEnded: Boolean(gameState?.winner || gameState?._duelEnded)
  });
}

function setStyleProperty(element, property, value) {
  element?.style?.setProperty?.(property, String(value));
}

const ENVIRONMENT_STYLE_PROPERTIES = Object.freeze([
  '--real-environment-backdrop',
  '--real-environment-backdrop-fallback',
  '--real-environment-backdrop-filter',
  '--real-environment-backdrop-opacity',
  '--real-environment-accent',
  '--real-environment-tint',
  '--real-environment-fog',
  '--real-environment-transition-duration'
]);

function validateBackdropUrl(value) {
  const publicUrl = String(value ?? '').trim();
  if (!isSafeFieldEnvironmentBackdropUrl(publicUrl)) {
    throw new TypeError('RealDuelView received an unsafe environment backdrop URL.');
  }
  return publicUrl;
}

function clearEnvironmentStyles(element) {
  for (const property of ENVIRONMENT_STYLE_PROPERTIES) {
    element?.style?.removeProperty?.(property);
  }
}

/**
 * Lifecycle owner for the visual-only immersive 3D environment.
 *
 * This class never creates a card, a zone, a HUD, or a second game state. It
 * synchronises one inert WebGL scene with CSS3D projections of the exact
 * existing board and hand nodes.
 */
export class RealDuelView {
  constructor(options = {}) {
    this.documentRef = options.documentRef
      || options.fieldElement?.ownerDocument
      || globalThis.document
      || null;
    this.fieldElement = resolveElement(
      this.documentRef,
      options.fieldElement,
      '#parallax-container'
    );
    this.boardElement = resolveElement(
      this.documentRef,
      options.boardElement,
      '#duel-board'
    );
    this.handElement = resolveElement(
      this.documentRef,
      options.handElement,
      '#player-hand'
    );
    this.windowRef = options.windowRef
      || this.documentRef?.defaultView
      || globalThis.window
      || null;
    this.imageFactory = options.imageFactory
      || (() => {
        const ImageClass = this.windowRef?.Image || globalThis.Image;
        return typeof ImageClass === 'function' ? new ImageClass() : null;
      });
    this.environmentResolver = options.environmentResolver
      || resolveFieldEnvironmentSelection;
    this.environmentOptions = Object.freeze({ ...(options.environmentOptions || {}) });
    this.duelistAvatars = Object.freeze({
      playerAvatarId: getDuelistAvatar(options.duelistAvatars?.playerAvatarId)?.id || 'yugi',
      opponentAvatarId: getDuelistAvatar(options.duelistAvatars?.opponentAvatarId)?.id || 'kaiba'
    });
    this.sceneFactory = options.sceneFactory
      || (sceneOptions => new RealDuelScene3D(sceneOptions));
    this.domAdapterFactory = options.domAdapterFactory
      || (adapterOptions => new RealDuelDOM3DAdapter(adapterOptions));
    // Lightweight DOM-only fixtures and non-browser renderers keep the safe
    // original fallback. The shipped app always has both nodes and a window.
    this.enable3D = options.enable3D ?? Boolean(
      this.boardElement
      && this.handElement
      && this.windowRef
    );
    this.layerElement = null;
    this.backdropLayers = [];
    this._activeBackdropLayerIndex = -1;
    this._backdropVisualKey = null;
    this._backdropTargetVisualKey = null;
    this._backdropRequestToken = 0;
    this._backdropPreload = null;
    this._decodedBackdropUrls = new Set();
    this._backdropViewport = null;
    this.scene3D = null;
    this.dom3DAdapter = null;
    this.cameraPreset = normalizeRealDuelCameraPreset(options.cameraPreset);
    this.cameraControlsElement = null;
    this.cameraStatusElement = null;
    this.cameraButtons = new Map();
    this.showCast=true;
    this._castGeneration=0;
    this._cameraControlCleanups = [];
    this._cameraShortcutAttached = false;
    this.gameState = null;
    this._duelistOutcome = null;
    this._animationEvents = new WeakSet();
    this._animationPublicIds = new Map();
    this._animationChainSequence = 0;
    this.selection = null;
    this.active = false;
    this.disposed = false;
    this._visibilityListenerAttached = false;
    this._boundVisibilityChange = () => this._syncLayerActivity();
    this._boundGazerChange=event=>{
      if(typeof event?.detail?.enabled!=='boolean')return;
      this._gazerEnabled=event.detail.enabled;this._syncGazer();
    };
    if(typeof this.windowRef?.CustomEvent==='function')this.windowRef.addEventListener?.(duelGazerEvent,this._boundGazerChange);
    this._bound3DResize = () => this._resize3D();
    this._resizeListenerAttached = false;
    this._resizeObserver = null;
    this._boundCameraShortcut = event => {
      if (
        !this.active
        || event.altKey !== true
        || event.ctrlKey
        || event.metaKey
        || event.shiftKey
        || isTypingTarget(event.target)
      ) return;
      const index = Number(event.key) - 1;
      const presetId = REAL_DUEL_CAMERA_PRESET_IDS[index];
      if (!presetId) return;
      event.preventDefault?.();
      this.setCameraPreset(presetId);
    };
  }

  get isMounted() {
    return Boolean(
      this.layerElement
      && this.layerElement.parentNode === this.fieldElement
    );
  }

  getGameState() {
    return this.gameState;
  }

  getSelection() {
    return this.selection;
  }

  getCameraPreset() {
    return this.cameraPreset;
  }

  setCameraPreset(presetId, options = {}) {
    if (this.disposed) return null;
    const nextPreset = normalizeRealDuelCameraPreset(
      presetId,
      this.cameraPreset
    );
    this.cameraPreset = nextPreset;
    this.scene3D?.setCameraPreset?.(nextPreset, {
      duration: options.duration,
      immediate: options.immediate === true || !this.active
    });
    this.dom3DAdapter?.render?.();
    this._syncCameraControls();
    return nextPreset;
  }

  setEnvironmentOptions(options = {}) {
    if (this.disposed) return this.selection;
    this.environmentOptions = Object.freeze({ ...options });
    return this.active ? this._applyCurrentEnvironment() : this.selection;
  }

  setDuelistAvatars(selection = {}) {
    if (this.disposed) return null;
    this.duelistAvatars = Object.freeze({
      playerAvatarId: getDuelistAvatar(selection.playerAvatarId ?? this.duelistAvatars.playerAvatarId)?.id || 'yugi',
      opponentAvatarId: getDuelistAvatar(selection.opponentAvatarId ?? this.duelistAvatars.opponentAvatarId)?.id || 'kaiba'
    });
    this.scene3D?.setDuelistAvatars?.(this.duelistAvatars);
    return this.duelistAvatars;
  }

  setDuelistOutcome(winner) {
    if (this.disposed || (winner !== null && !publicOutcome(winner))) return false;
    this._duelistOutcome = winner;
    this.scene3D?.setDuelistOutcome?.(winner);
    return true;
  }

  _acceptGameState(gameState) {
    if (gameState !== this.gameState) {
      this._animationEvents = new WeakSet();
      this._animationPublicIds.clear();
      this._animationChainSequence = 0;
    }
    this.gameState = gameState;
    this.setDuelistOutcome(publicOutcome(gameState?.winner));
  }

  mount() {
    if (this.disposed) {
      throw new Error('A disposed RealDuelView cannot be mounted.');
    }
    if (!this.fieldElement || !this.documentRef?.createElement) {
      throw new Error('RealDuelView requires the existing duel field element.');
    }
    if (this.isMounted) {
      this._mount3D();
      return this.layerElement;
    }
    if (this.layerElement?.parentNode) {
      this.layerElement.remove?.();
    }
    this.layerElement = null;
    this.selection = null;
    this._resetBackdropLayers();

    const existingLayer = this.fieldElement.querySelector?.(REAL_DUEL_LAYER_SELECTOR);
    if (existingLayer) {
      this.layerElement = existingLayer;
      this.selection = null;
      this._prepareLayer(existingLayer);
      this._attachVisibilityListener();
      this._mount3D();
      return existingLayer;
    }

    const layer = this.documentRef.createElement('div');
    layer.className = 'real-duel-view-layer';
    layer.dataset.realDuelViewLayer = 'true';
    this._prepareLayer(layer);

    const boardWrapper = this.boardElement?.parentNode;
    if (boardWrapper?.parentNode === this.fieldElement) {
      this.fieldElement.insertBefore(layer, boardWrapper);
    } else if (this.fieldElement.firstChild) {
      this.fieldElement.insertBefore(layer, this.fieldElement.firstChild);
    } else {
      this.fieldElement.appendChild(layer);
    }

    this.layerElement = layer;
    this.selection = null;
    this._attachVisibilityListener();
    this._mount3D();
    return layer;
  }

  _mount3D() {
    if (!this.enable3D || this.scene3D || !this.layerElement) return false;
    const scene3D = this.sceneFactory({
      documentRef: this.documentRef,
      windowRef: this.windowRef,
      hostElement: this.layerElement,
      pixelRatioLimit: resolutionLimit(this.windowRef),
      adaptiveResolution: resolutionMode(this.windowRef) === 'adaptive',
      duelistAvatars: this.duelistAvatars
    });
    scene3D.setDuelistAvatars?.(this.duelistAvatars);
    scene3D.mount?.(this.layerElement);
    scene3D.setDuelistOutcome?.(this._duelistOutcome);
    if (scene3D.webglAvailable === false || !scene3D.getCamera?.()) {
      scene3D.dispose?.();
      throw new Error('WebGL 3D is unavailable; the classic duel remains active.');
    }

    let domAdapter = null;
    try {
      domAdapter = this.domAdapterFactory({
        documentRef: this.documentRef,
        boardElement: this.boardElement,
        handElement: this.handElement,
        interactionHostElement: this.fieldElement
      });
      domAdapter.mount?.(scene3D.getCamera());
      this.scene3D = scene3D;
      this.dom3DAdapter = domAdapter;
      scene3D.setCameraUpdateCallback?.(() => {
        this.dom3DAdapter?.render?.();
        this._syncBackdropProjection();
      });
      scene3D.setCameraPreset?.(this.cameraPreset, { immediate: true });
      this._ensureCameraControls();
      this._attach3DResizeListener();
      this._resize3D();
      return true;
    } catch (error) {
      domAdapter?.dispose?.();
      scene3D.dispose?.();
      throw error;
    }
  }

  _attach3DResizeListener() {
    if (!this._resizeListenerAttached && this.windowRef?.addEventListener) {
      this.windowRef.addEventListener('resize', this._bound3DResize, { passive: true });
      this._resizeListenerAttached = true;
    }
    const ResizeObserverClass = this.windowRef?.ResizeObserver
      || globalThis.ResizeObserver;
    if (!this._resizeObserver && typeof ResizeObserverClass === 'function') {
      this._resizeObserver = new ResizeObserverClass(this._bound3DResize);
      this._resizeObserver.observe?.(this.fieldElement);
    }
  }

  _detach3DResizeListener() {
    if (this._resizeListenerAttached) {
      this.windowRef?.removeEventListener?.('resize', this._bound3DResize);
      this._resizeListenerAttached = false;
    }
    this._resizeObserver?.disconnect?.();
    this._resizeObserver = null;
  }

  _ensureCameraControls() {
    if (!this.enable3D || !this.documentRef?.createElement || !this.fieldElement) {
      return null;
    }
    if (this.cameraControlsElement?.parentNode === this.fieldElement) {
      this._syncCameraControls();
      return this.cameraControlsElement;
    }
    this._destroyCameraControls();

    const controls = this.documentRef.createElement('div');
    controls.className = 'real-duel-camera-controls';
    controls.dataset.realDuelCameraControls = 'true';
    controls.setAttribute('role', 'toolbar');
    controls.setAttribute('aria-label', 'Angles de caméra de la Vue Réelle');
    controls.setAttribute('aria-orientation', 'horizontal');
    controls.hidden = true;

    const title = this.documentRef.createElement('span');
    title.className = 'real-duel-camera-title';
    title.textContent = 'CAMÉRA';
    title.setAttribute('aria-hidden', 'true');
    controls.appendChild(title);

    for (const [index, presetId] of REAL_DUEL_CAMERA_PRESET_IDS.entries()) {
      const config = REAL_DUEL_CAMERA_PRESETS[presetId];
      const button = this.documentRef.createElement('button');
      button.type = 'button';
      button.className = 'real-duel-camera-button';
      button.dataset.cameraPreset = presetId;
      button.textContent = config.label;
      button.setAttribute('aria-label', `${config.accessibleLabel}. ${config.shortcut}.`);
      button.setAttribute('title', `${config.accessibleLabel} (${config.shortcut})`);
      const onClick = () => this.setCameraPreset(presetId);
      const onKeyDown = event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault?.();
        let nextIndex = index;
        if (event.key === 'ArrowLeft') {
          nextIndex = (index - 1 + REAL_DUEL_CAMERA_PRESET_IDS.length)
            % REAL_DUEL_CAMERA_PRESET_IDS.length;
        } else if (event.key === 'ArrowRight') {
          nextIndex = (index + 1) % REAL_DUEL_CAMERA_PRESET_IDS.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = REAL_DUEL_CAMERA_PRESET_IDS.length - 1;
        }
        this.cameraButtons.get(
          REAL_DUEL_CAMERA_PRESET_IDS[nextIndex]
        )?.focus?.();
      };
      button.addEventListener('click', onClick);
      button.addEventListener('keydown', onKeyDown);
      this._cameraControlCleanups.push(() => {
        button.removeEventListener('click', onClick);
        button.removeEventListener('keydown', onKeyDown);
      });
      this.cameraButtons.set(presetId, button);
      controls.appendChild(button);
    }

    const status = this.documentRef.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    controls.appendChild(status);

    this.fieldElement.appendChild(controls);
    // The projected cards remain interactive even if only WebGL is lost.
    // Keep focus on the pending choice and announce the interruption once.
    const canvas = this.scene3D?.canvas;
    if (canvas?.addEventListener) {
      const notice = this.documentRef.createElement('span');
      notice.className = 'sr-only';
      notice.setAttribute('role', 'status');
      this.fieldElement.appendChild(notice);
      const lost = () => {
        this._castGeneration++;
        this._court?.close();
        this._court=null;
        this._clearModelFlags();
        if(this.castButton)this.castButton.disabled=true;
        notice.className = 'real-duel-context-notice';
        notice.textContent = 'Décor 3D interrompu. Le Duel continue.';
      };
      const restored = () => {
        if(this.active)void this._showCampaignCast();
        notice.className = 'sr-only';
        notice.textContent = 'Décor 3D rétabli.';
      };
      canvas.addEventListener('webglcontextlost', lost);
      canvas.addEventListener('webglcontextrestored', restored);
      this._cameraControlCleanups.push(() => {
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', restored);
        notice.remove();
      });
    }
    this.cameraControlsElement = controls;
    this.cameraStatusElement = status;
    if (!this._cameraShortcutAttached && this.documentRef?.addEventListener) {
      this.documentRef.addEventListener('keydown', this._boundCameraShortcut);
      this._cameraShortcutAttached = true;
    }
    this._syncCameraControls();
    return controls;
  }

  _syncCameraControls() {
    if (!this.cameraControlsElement) return;
    this.cameraControlsElement.dataset.cameraPreset = this.cameraPreset;
    for (const [presetId, button] of this.cameraButtons) {
      const isActive = presetId === this.cameraPreset;
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      button.classList?.toggle?.('is-active', isActive);
    }
    const config = REAL_DUEL_CAMERA_PRESETS[this.cameraPreset];
    if (this.cameraStatusElement && config) {
      this.cameraStatusElement.textContent = `Caméra : ${config.accessibleLabel}.`;
    }
  }

  _destroyCameraControls() {
    this._removeCastButton();
    for (const cleanup of this._cameraControlCleanups.splice(0)) cleanup();
    if (this._cameraShortcutAttached) {
      this.documentRef?.removeEventListener?.('keydown', this._boundCameraShortcut);
      this._cameraShortcutAttached = false;
    }
    this.cameraControlsElement?.remove?.();
    this.cameraControlsElement = null;
    this.cameraStatusElement = null;
    this.cameraButtons.clear();
  }

  _removeCastButton(){
    this._castGeneration++;
    this._waitingForFigure=false;
    this._court?.close();
    this._court=null;
    this.castButton?.remove();
    this.castButton=null;
  }

  // Loading an arena is optional. Swapping the view or losing WebGL
  // while a chunk is in flight must not hide a single card projection.
  async _showCampaignCast(){
    const toolbar=this.cameraControlsElement,field=this.fieldElement;
    const role=field?.dataset?.campaignRole;
    const campaign=!!field?.dataset?.campaignSite;
    if(!this.active||!toolbar||!field||!this.scene3D?.setCampaignCast||
       campaign&&!/^(?:[0-9]|10|11)$/.test(role))return;
    const gen=++this._castGeneration;
    this._waitingForFigure=false;
    if(!this.castButton){
      const b=this.documentRef.createElement('button');
      b.type='button';
      b.className='real-duel-camera-button real-duel-cast';
      if(campaign)b.dataset.campaignModels='';
      else b.dataset.duelModels='';
      b.setAttribute('aria-label',campaign?'Afficher les modèles 3D de campagne':'Projeter les monstres et Jetons illustrés en 3D');
      b.textContent='3D';
      b.addEventListener('click',()=>{
        this.showCast=!this.showCast;
        void this._showCampaignCast();
      });
      this.castButton=b;
      toolbar.appendChild(b);
    }
    const b=this.castButton;
    // Ordinary Duels often start with an empty board. Wait for the first
    // eligible public monster before downloading any geometry builders.
    if(!campaign&&this.showCast&&!this._hasPublicFigure){
      this._waitingForFigure=true;
      b.disabled=false;
      b.removeAttribute('aria-busy');
      b.classList.add('is-active');
      b.setAttribute('aria-pressed','true');
      b.title='Projection automatique à la première carte illustrée compatible';
      return;
    }
    b.setAttribute('aria-busy','true');
    let enabled=false;
    try{
      let factory=null;
      if(this.showCast){
        if(campaign){
          const {createCampaignCast}=await import('./CampaignCast.js');
          const kind=field.dataset.campaignSite;
          const characterId=field.dataset.campaignOpponent;
          factory=(scene,role,coast,reduced)=>createCampaignCast(scene,role,coast,reduced,{kind,characterId});
        }
        else{
          const {createPublicDuelModels}=await import('./PublicDuelModels.js');
          factory=scene=>createPublicDuelModels(scene);
        }
      }
      if(gen!==this._castGeneration||!this.active||this.disposed||b!==this.castButton)return;
      enabled=this.scene3D.setCampaignCast(factory,campaign?Number(role):null,field.dataset?.campaignSite==='coast',campaign?castCourtDimensions(field.dataset.campaignSite,Number(role)):null);
      this._syncFieldHolograms();
      this.scene3D.render?.();
    }catch{
      if(gen!==this._castGeneration)return;
      this.scene3D.setCampaignCast(null);
      this._clearModelFlags();
      this.showCast=enabled=false;
      if(this.cameraStatusElement)this.cameraStatusElement.textContent='Modèles indisponibles. Les cartes restent jouables.';
    }
    if(gen!==this._castGeneration)return;
    b.disabled=false;
    b.removeAttribute('aria-busy');
    b.classList.toggle('is-active',enabled);
    b.setAttribute('aria-pressed',String(enabled));
    b.title=enabled?'Revenir aux illustrations':'Projeter les modèles disponibles';
    this._syncGazer();
    if(campaign)this._syncCourt(enabled);
  }

  _syncCourt(enabled=this.castButton?.getAttribute('aria-pressed')==='true'){
    if(!enabled){
      this._court?.close();
      this._court=null;
      return;
    }
    if(!this.active||!this.fieldElement?.dataset?.campaignSite||this.layerElement?.dataset.baseScene!=='true')return;
    this._court??=campaignScenery(this.layerElement);
    const vp=this._backdropViewport;
    if(vp)this._court?.paint(this.scene3D.getCamera?.(),vp.width,vp.height,this.scene3D.publicSummary);
  }

  _clearModelFlags(){
    for (const zone of this.boardElement?.querySelectorAll?.('.has-real-hologram-model') || []) {
      zone.classList?.remove?.('has-real-hologram-model');
    }
  }

  _resize3D() {
    if (!this.scene3D || !this.dom3DAdapter || !this.fieldElement) return false;
    const bounds = this.fieldElement.getBoundingClientRect?.();
    const width = Math.max(
      1,
      Math.round(Number(bounds?.width) || this.fieldElement.clientWidth || 1)
    );
    const height = Math.max(
      1,
      Math.round(Number(bounds?.height) || this.fieldElement.clientHeight || 1)
    );
    this.scene3D.resize?.(width, height);
    this.dom3DAdapter.resize?.(width, height);
    this.dom3DAdapter.render?.();
    this._syncBackdropProjection(width, height);
    return true;
  }

  _syncBackdropProjection(width, height) {
    if (!this.enable3D || !this.layerElement || !this.scene3D) return false;
    // Camera animation follows CSS3D writes. Use the renderer's last measured
    // viewport on those frames, avoiding a synchronous layout for each one.
    const bounds = !this._backdropViewport && !(width && height)
      ? this.fieldElement?.getBoundingClientRect?.() : null;
    const viewportWidth = Math.max(1, Math.round(Number(width)
      || this._backdropViewport?.width || Number(bounds?.width)
      || this.fieldElement?.clientWidth || 1));
    const viewportHeight = Math.max(1, Math.round(Number(height)
      || this._backdropViewport?.height || Number(bounds?.height)
      || this.fieldElement?.clientHeight || 1));
    this._backdropViewport = { width: viewportWidth, height: viewportHeight };
    const camera = this.scene3D.getCamera?.();
    this._court?.paint(camera,viewportWidth,viewportHeight,this.scene3D.publicSummary);
    const projections = new Map();
    for (const backdropLayer of this.backdropLayers) {
      const fit = backdropLayer.dataset.backdropFit || 'cover';
      if (!projections.has(fit)) {
        projections.set(fit, createRealDuelBackdropProjection(
          camera, viewportWidth, viewportHeight, fit, !!this.fieldElement?.dataset?.campaignSite
        ));
      }
      const projection = projections.get(fit);
      if (!projection) {
        delete backdropLayer.dataset.projected;
        backdropLayer.style.width = '';
        backdropLayer.style.height = '';
        backdropLayer.style.transform = '';
        continue;
      }
      backdropLayer.dataset.projected = 'true';
      backdropLayer.style.width = `${projection.width}px`;
      backdropLayer.style.height = `${projection.height}px`;
      backdropLayer.style.transform = projection.transform;
    }
    const projected = [...projections.values()].some(Boolean);
    if (projected) this.layerElement.dataset.backdropProjection = 'world';
    else delete this.layerElement.dataset.backdropProjection;
    return projected;
  }

  _attachVisibilityListener() {
    if (
      this._visibilityListenerAttached
      || !this.documentRef?.addEventListener
    ) return;
    this.documentRef.addEventListener(
      'visibilitychange',
      this._boundVisibilityChange
    );
    this._visibilityListenerAttached = true;
  }

  _syncLayerActivity() {
    if (!this.layerElement) return;
    const shouldRender = this.active && this.documentRef?.hidden !== true;
    this.layerElement.dataset.active = this.active ? 'true' : 'false';
    this.layerElement.hidden = !shouldRender;
    if (this.layerElement.style) {
      this.layerElement.style.animationPlayState = shouldRender
        ? 'running'
        : 'paused';
    }
    const interactionRoot = this.dom3DAdapter?.getElement?.();
    if (interactionRoot) interactionRoot.hidden = !shouldRender;
    if (this.cameraControlsElement) {
      this.cameraControlsElement.hidden = !shouldRender;
    }
    if (shouldRender) {
      if (this.scene3D?.publicSummary?.duelEnded) {
        this.scene3D.pause?.();
      } else {
        this.scene3D?.start?.();
      }
      this.dom3DAdapter?.render?.();
    } else {
      this.scene3D?.pause?.();
    }
  }

  _prepareLayer(layer) {
    // An adopted or externally reinserted layer must not retain stale theme
    // classes, provenance, or custom properties from another view instance.
    layer.className = 'real-duel-view-layer';
    layer.dataset.realDuelViewLayer = 'true';
    layer.dataset.active = 'false';
    delete layer.dataset.environmentId;
    delete layer.dataset.environmentFallback;
    delete layer.dataset.baseScene;
    delete layer.dataset.transitionDuration;
    delete layer.dataset.backdropProjection;
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('role', 'presentation');
    layer.tabIndex = -1;
    layer.hidden = true;
    layer.inert = true;
    if (layer.style) {
      layer.style.pointerEvents = 'none';
      layer.style.animationPlayState = 'paused';
      clearEnvironmentStyles(layer);
    }
    this._prepareBackdropLayers(layer);
  }

  _resetBackdropLayers() {
    this._cancelBackdropPreload();
    this._backdropRequestToken += 1;
    this.backdropLayers = [];
    this._backdropViewport = null;
    this._activeBackdropLayerIndex = -1;
    this._backdropVisualKey = null;
    this._backdropTargetVisualKey = null;
  }

  _prepareBackdropLayers(layer) {
    const existingLayers = Array.from(layer?.children || []).filter(
      child => child?.dataset?.realDuelBackdropLayer === 'true'
    );
    const layers = [];

    for (let index = 0; index < REAL_DUEL_BACKDROP_LAYER_COUNT; index += 1) {
      const backdropLayer = existingLayers[index]
        || this.documentRef?.createElement?.('div');
      if (!backdropLayer) continue;
      backdropLayer.className = 'real-duel-environment-backdrop';
      backdropLayer.dataset.realDuelBackdropLayer = 'true';
      backdropLayer.dataset.backdropSlot = String(index);
      backdropLayer.dataset.active = 'false';
      delete backdropLayer.dataset.projected;
      delete backdropLayer.dataset.backdropFit;
      backdropLayer.setAttribute?.('aria-hidden', 'true');
      backdropLayer.setAttribute?.('role', 'presentation');
      backdropLayer.inert = true;
      if (backdropLayer.style) {
        backdropLayer.style.backgroundImage = '';
        backdropLayer.style.removeProperty?.('--real-painting-edges');
        backdropLayer.style.filter = 'none';
        backdropLayer.style.width = '';
        backdropLayer.style.height = '';
        backdropLayer.style.transform = '';
      }
      if (backdropLayer.parentNode !== layer) layer.appendChild?.(backdropLayer);
      layers.push(backdropLayer);
    }
    for (const extraLayer of existingLayers.slice(REAL_DUEL_BACKDROP_LAYER_COUNT)) {
      extraLayer.remove?.();
    }

    this.backdropLayers = layers;
    this._activeBackdropLayerIndex = -1;
    this._backdropVisualKey = null;
    return layers;
  }

  _applyBackdropCrossfade({
    backgroundImage,
    personalId,
    backdropFilter,
    backdropFit = 'cover',
    visualKey
  }) {
    if (this.backdropLayers.length !== REAL_DUEL_BACKDROP_LAYER_COUNT) {
      this._prepareBackdropLayers(this.layerElement);
    }
    if (visualKey === this._backdropVisualKey) return false;

    const isInitialBackdrop = this._activeBackdropLayerIndex < 0;
    const nextIndex = isInitialBackdrop
      ? 0
      : (this._activeBackdropLayerIndex + 1) % REAL_DUEL_BACKDROP_LAYER_COUNT;
    const nextLayer = this.backdropLayers[nextIndex];
    if (!nextLayer) return false;

    paintPersonalField(nextLayer, personalId);
    nextLayer.style.backgroundImage = backgroundImage;
    // Keep the decoded image local to its fade slot. The other layer may
    // still show a previous illustration or the neutral base during loading.
    if (backdropFit === 'contain') setStyleProperty(nextLayer, '--real-painting-edges', backgroundImage);
    else nextLayer.style.removeProperty?.('--real-painting-edges');
    nextLayer.style.filter = backdropFilter;
    nextLayer.style.backgroundSize = backdropFit === 'contain' ? 'contain' : 'cover, cover';
    nextLayer.dataset.backdropFit = backdropFit;
    this._syncBackdropProjection();
    nextLayer.dataset.active = 'true';
    for (const [index, backdropLayer] of this.backdropLayers.entries()) {
      if (index !== nextIndex) backdropLayer.dataset.active = 'false';
    }

    this._activeBackdropLayerIndex = nextIndex;
    this._backdropVisualKey = visualKey;
    return true;
  }

  _cancelBackdropPreload() {
    const preload = this._backdropPreload;
    this._backdropPreload = null;
    preload?.cancel?.();
  }

  _startBackdropPreload({
    backdropUrl,
    finalBackgroundImage,
    backdropFilter,
    backdropFit = 'cover',
    finalVisualKey,
    requestToken
  }) {
    let image = null;
    try {
      image = this.imageFactory?.();
    } catch {
      return false;
    }
    if (!image) return false;

    let cancelled = false;
    let settled = false;
    let decodeStarted = false;
    const cleanup = () => {
      image.onload = null;
      image.onerror = null;
    };
    const finish = success => {
      if (cancelled || settled) return;
      settled = true;
      cleanup();
      if (this._backdropPreload?.image === image) {
        this._backdropPreload = null;
      }
      if (success) this._decodedBackdropUrls.add(backdropUrl);
      if (
        !success
        || this.disposed
        || requestToken !== this._backdropRequestToken
        || finalVisualKey !== this._backdropTargetVisualKey
        || !this.isMounted
      ) return;
      this._applyBackdropCrossfade({
        backgroundImage: finalBackgroundImage,
        backdropFilter,
        backdropFit,
        visualKey: finalVisualKey
      });
    };
    const decodeOrFinish = () => {
      if (cancelled || settled || decodeStarted) return;
      if (typeof image.decode !== 'function') {
        finish(Number(image.naturalWidth) > 0);
        return;
      }
      decodeStarted = true;
      Promise.resolve()
        .then(() => image.decode())
        .then(
          () => finish(true),
          () => finish(
            image.complete === true && Number(image.naturalWidth) > 0
          )
        );
    };
    const cancel = () => {
      if (cancelled || settled) return;
      cancelled = true;
      cleanup();
      try {
        // Clearing src releases the element's pending network/decode work.
        image.src = '';
      } catch {
        // Synthetic loaders and already-disposed documents may reject writes.
      }
    };
    const preloadRecord = { image, cancel, requestToken };
    this._backdropPreload = preloadRecord;

    image.onload = decodeOrFinish;
    image.onerror = () => finish(false);
    try {
      image.decoding = 'async';
      image.src = backdropUrl;
      if (typeof image.decode === 'function') {
        decodeOrFinish();
      } else if (image.complete === true) {
        Promise.resolve().then(decodeOrFinish);
      }
    } catch {
      cancel();
      if (this._backdropPreload === preloadRecord) {
        this._backdropPreload = null;
      }
      return false;
    }
    return true;
  }

  _requestBackdropTransition({
    backdropUrl,
    backdropCss,
    personalId,
    fallbackBackdropCss,
    backdropFilter,
    backdropFit = 'cover',
    finalVisualKey
  }) {
    if (finalVisualKey === this._backdropTargetVisualKey) return false;
    this._cancelBackdropPreload();
    this._backdropRequestToken += 1;
    const requestToken = this._backdropRequestToken;
    this._backdropTargetVisualKey = finalVisualKey;
    const finalBackgroundImage = backdropCss;

    if (
      backdropCss === fallbackBackdropCss
      || this._decodedBackdropUrls.has(backdropUrl)
    ) {
      return this._applyBackdropCrossfade({
        backgroundImage: finalBackgroundImage,
        personalId,
        backdropFilter,
        backdropFit,
        visualKey: finalVisualKey
      });
    }

    // The neutral base stays visible until the dedicated JPEG has decoded.
    this._applyBackdropCrossfade({
      backgroundImage: fallbackBackdropCss,
      backdropFilter,
      visualKey: `pending|${fallbackBackdropCss}|${backdropFilter}`
    });
    const preloadStarted = this._startBackdropPreload({
      backdropUrl,
      finalBackgroundImage,
      backdropFilter,
      backdropFit,
      finalVisualKey,
      requestToken
    });
    if (!preloadStarted) {
      // Non-browser fixtures have no Image constructor. Preserve their inert
      // deterministic rendering while real browsers always use decode().
      return this._applyBackdropCrossfade({
        backgroundImage: finalBackgroundImage,
        backdropFilter,
        backdropFit,
        visualKey: finalVisualKey
      });
    }
    return true;
  }

  async activate(gameState = this.gameState) {
    const layer = this.mount();
    this._acceptGameState(gameState);
    const selection = this._applyCurrentEnvironment();
    if (!selection?.environment || !selection.environmentId) {
      throw new TypeError('RealDuelView could not resolve a safe environment.');
    }
    try {
      if (this.enable3D) {
        const sceneActivated = await this.scene3D?.activate?.(
          selection,
          createPublicDuelSceneSummary(gameState)
        );
        if (sceneActivated !== true) {
          throw new Error('The true 3D renderer could not be activated.');
        }
        this.dom3DAdapter?.activate?.();
        // Compact/Arena can leave the mobile host panned. Hidden overflow
        // retains that offset and would shift both renderers and camera controls.
        this.fieldElement.scrollLeft = 0;
        this.fieldElement.scrollTop = 0;
        this._resize3D();
        this._syncFieldHolograms();
      }
      this.active = true;
      this._syncGazer();
      this._syncLayerActivity();
      if(this.enable3D)void this._showCampaignCast();
      return layer;
    } catch (error) {
      this.dom3DAdapter?.deactivate?.();
      this.scene3D?.deactivate?.();
      this.active = false;
      this._syncLayerActivity();
      throw error;
    }
  }

  setGazer(enabled){
    if(typeof enabled!=='boolean')return false;
    this._gazerEnabled=enabled;
    this._syncGazer();
    if(enabled&&this.active){this.showCast=true;void this._showCampaignCast();}
    return true;
  }

  _syncGazer(){
    const enabled=this._gazerEnabled??readDuelGazer(this.windowRef);
    syncGazerHUD(this.layerElement,this.active&&enabled,this.active&&enabled?publicGazerReadout(this.gameState):null);
    if(this.scene3D?.scene)setGazerVisibility(this.scene3D.scene,enabled);
    return enabled;
  }

  update(gameState) {
    if (this.disposed) return null;
    // Keep the exact live object. The immersive view must not clone or own duel
    // state, including while it is inactive.
    this._acceptGameState(gameState);
    this._syncGazer();
    if (!this.active) return this.selection;
    if (!this.isMounted) this.mount();
    const selection = this._applyCurrentEnvironment();
    if (this.enable3D) {
      this.scene3D?.updatePublicSummary?.(
        createPublicDuelSceneSummary(gameState)
      );
      this.dom3DAdapter?.render?.();
      this._syncFieldHolograms();
    }
    this._syncLayerActivity();
    return selection;
  }

  _monsterZoneElement({ owner, zoneType, zoneIndex }) {
    if (!['player', 'opponent'].includes(owner)) return null;
    if (['deck', 'graveyard', 'banished', 'extra-deck'].includes(zoneType)) {
      const pile = zoneType === 'extra-deck' ? 'extra' : zoneType;
      return this.boardElement?.querySelector?.(`#${owner}-${pile}-zone`) || null;
    }
    if (!['field', 'extra', 'spell', 'main'].includes(zoneType)) return null;
    const selector = zoneType === 'field' ? `#${owner}-field-zone`
      : zoneType === 'extra' ? `.extra-m-zone[data-index="${zoneIndex}"]`
        : zoneType === 'spell' ? `.${owner}-s-zone[data-index="${zoneIndex}"]`
          : `.${owner}-m-zone[data-index="${zoneIndex}"]`;
    return this.boardElement?.querySelector?.(selector) || null;
  }

  _publicZonePosition(reference) {
    const zone = this._monsterZoneElement(reference);
    const object = this.dom3DAdapter?.boardObject;
    if (!zone || typeof object?.localToWorld !== 'function') return undefined;
    let x = (Number(zone.offsetWidth) || 0) / 2;
    let y = (Number(zone.offsetHeight) || 0) / 2;
    let node = zone;
    for (let depth = 0; node && node !== this.boardElement && depth < 20; depth += 1) {
      x += Number(node.offsetLeft) || 0;
      y += Number(node.offsetTop) || 0;
      node = node.offsetParent;
    }
    if (node !== this.boardElement) return undefined;
    // CSS pixels run downwards; the Three.js local Y axis runs upwards.
    const position = object.localToWorld(new Vector3(
      x - (Number(this.boardElement.offsetWidth) || 900) / 2,
      -(y - (Number(this.boardElement.offsetHeight) || 1125) / 2),
      0
    ));
    return [position.x, position.y, position.z];
  }

  _syncFieldHolograms() {
    const descriptors = createPublicFieldHolograms(
      this.gameState, reference => this._publicZonePosition(reference)
    );
    const result = this.scene3D?.updateFieldHolograms?.(descriptors);
    this._hasPublicFigure=descriptors.some(entry=>illustratedModel(entry.card?.id));
    if(this._waitingForFigure&&this._hasPublicFigure&&this.active&&!this.castButton?.disabled){
      void this._showCampaignCast();
    }
    const keys = new Set(result?.renderedKeys || []);
    for (const zone of this.boardElement?.querySelectorAll?.('.player-m-zone, .opponent-m-zone, .extra-m-zone') || []) {
      const zoneType = zone.classList?.contains?.('extra-m-zone') ? 'extra' : 'main';
      const index = Number(zone.dataset?.index);
      const owners = zoneType === 'extra' ? ['player', 'opponent']
        : [zone.classList?.contains?.('player-m-zone') ? 'player' : 'opponent'];
      const hasModel = owners.some(owner => keys.has(publicMonsterVisualKey(owner, zoneType, index)));
      zone.classList?.toggle?.('has-real-hologram-model', hasModel);
    }
  }

  playAnimation(event) {
    // A single resolved effect owns the old slots, even if a Set card was
    // destroyed. Acknowledge them without inspecting the card, animating a
    // replacement in the slot, or launching the DOM explosion underneath.
    if (event?.type === 'destroy' && event.nativeMassDestruction === true && event.private !== true
      && this.active && !this.disposed && this.scene3D?.active && this.scene3D.webglAvailable) return true;
    if (!this.active || this.disposed || !event || typeof event !== 'object'
      || event.hidden === true || event.faceDown === true || event.private === true
      || event.isHidden === true || event.isSetFaceDown === true || this._animationEvents.has(event)) return false;
    const boardEvent = isBoardEffectEvent(event);
    const effect = boardEvent ? publicBoardEffect(event) : null;
    if (boardEvent && !effect) return false;
    let publicId = boardEffectKey(effect, this._animationChainSequence);
    const attackId = publicAttackId(event.nativeAttackId);
    if (event.type === 'attack-impact') {
      if (!attackId || event.nativeBattleConfirmed !== true) return false;
      publicId = `${attackId}:impact`;
    } else if (['attack-direct', 'attack-monster'].includes(event.type) && attackId) {
      const replayCount = Number.isInteger(event.replayCount) && event.replayCount >= 0 && event.replayCount <= 1000000
        ? event.replayCount : 0;
      publicId = `${attackId}:${replayCount}`;
    } else if (['summon', 'flip-summon'].includes(event.type) && event.nativeSummonConfirmed === true
      && event.card?.isSetFaceDown !== true) {
      const summonId = event.card?.runtimeInstanceId;
      if (typeof summonId === 'string' && /^native-public-summon-[1-9]\d{0,9}$/.test(summonId)) publicId = summonId;
    } else if (['activate', 'activate-monster-effect'].includes(event.type) && event.nativeChain === true
      && Number.isInteger(event.linkNumber) && event.linkNumber >= 1 && event.linkNumber <= 256) {
      publicId = `native-public-chain:${this._animationChainSequence}:${event.linkNumber}`;
    } else if (event.type === 'native-field-return' && Number.isSafeInteger(event.group)) {
      publicId = 'native-public-return:'+event.group;
    } else if (['native-mass-destruction','native-mass-move'].includes(event.type) && Number.isInteger(event.linkNumber)) {
      publicId = `native-public-group:${this._animationChainSequence}:${event.linkNumber}:${event.destination ?? 'destruction'}`;
    }
    if (publicId && this._animationPublicIds.has(publicId)) return false;
    const remember = () => {
      this._animationEvents.add(event);
      if (publicId) {
        this._animationPublicIds.set(publicId, true);
        if (this._animationPublicIds.size > 256) this._animationPublicIds.delete(this._animationPublicIds.keys().next().value);
      }
    };
    if (event.type === 'chain-end') {
      remember();
      this._animationChainSequence += 1;
      return false;
    }
    if (event.type === 'native-victory') {
      if (event.nativeVictoryConfirmed !== true || !publicOutcome(event.winner)) return false;
      remember();
      return this.setDuelistOutcome(event.winner);
    }
    if (event.type === 'attack-stopped' && event.reason === 'native-control-returned' && attackId) {
      remember();
      return this.scene3D?.cancelPublicAttack?.(attackId) === true;
    }
    // The previous charge is no longer current while choosing a new target.
    // Retire it even if the tab has just been hidden, before the next frame.
    if (event.type === 'attack-replay' && event.stage === 'offered' && event.nativeReplayConfirmed === true && attackId) {
      remember();
      return this.scene3D?.cancelPublicAttack?.(attackId) === true;
    }
    if (this.documentRef?.hidden === true
      && !(event.type === 'attack-negated' && event.nativeAttackNegated === true)) {
      remember();
      if (attackId && (event.type === 'attack-impact'
        || (event.nativeReplayConfirmed === true && ['attack-monster', 'attack-direct'].includes(event.type)))) {
        this.scene3D?.cancelPublicAttack?.(attackId);
      }
      return false;
    }
    if (effect) {
      // These cues belong to the declared location, never a later occupant.
      // An arrival from a hidden zone has only a destination and no path.
      remember();
      if (['move','swap','toggle-position'].includes(event.type)) this._syncFieldHolograms();
      return this.scene3D?.playBoardEffect?.({
        kind: effect.kind,
        anchor: this._publicZonePosition(effect.anchor),
        ...(effect.source ? { source: this._publicZonePosition(effect.source) } : {}),
        ...(effect.amount ? { amount: effect.amount } : {})
      }) === true;
    }
    if (event.type === 'lp-loss') {
      const { target: owner, damage: amount, lp, previousLP } = event;
      if (event.cost !== false || !['player', 'opponent'].includes(owner)
        || ![amount, lp, previousLP].every(value => Number.isInteger(value) && value >= 0 && value <= 1000000)
        || amount < 1 || previousLP - lp !== amount) return false;
      remember();
      return this.scene3D?.playDuelistDamage?.(Object.freeze({ owner, amount })) === true;
    }
    // A resolving Chain can delay the next state callback. Update revealed
    // models immediately when a card is Set, destroyed or otherwise moved.
    if (this.documentRef?.hidden !== true) this._syncFieldHolograms();
    const visual = createPublicCombatVisual(
      event, this.gameState, reference => this._publicZonePosition(reference)
    );
    if (!visual) return false;
    remember();
    if (visual.kind === 'attack' && attackId && event.nativeReplayConfirmed === true) this.scene3D?.cancelPublicAttack?.(attackId);
    return this.scene3D?.playCombatEffect?.(visual, publicDuelistReaction(event, visual)) === true;
  }

  deactivate() {
    if (this.disposed) return false;
    this.active = false;
    syncGazerHUD(this.layerElement,false);
    // A file can be removed or replaced while this view is inactive.
    for (const layer of this.backdropLayers) {
      const frame = layer.querySelector?.('.personal-field');
      if (!frame) continue;
      frame.remove();
      this._backdropVisualKey = this._backdropTargetVisualKey = null;
    }
    // A Chain can finish while another visual mode owns the duel callbacks.
    this._animationChainSequence += 1;
    this._removeCastButton();
    this._clearModelFlags();
    // Restore the exact board/hand nodes before Classic/Arena styles resume.
    this.dom3DAdapter?.deactivate?.();
    this.scene3D?.deactivate?.();
    this._syncLayerActivity();
    return true;
  }

  dispose() {
    if (this.disposed) return false;
    this.windowRef?.removeEventListener?.(duelGazerEvent,this._boundGazerChange);
    this.deactivate();
    if (this._visibilityListenerAttached) {
      this.documentRef?.removeEventListener?.(
        'visibilitychange',
        this._boundVisibilityChange
      );
      this._visibilityListenerAttached = false;
    }
    this._detach3DResizeListener();
    this._destroyCameraControls();
    this.dom3DAdapter?.dispose?.();
    this.scene3D?.dispose?.();
    this.dom3DAdapter = null;
    this.scene3D = null;
    this.layerElement?.remove?.();
    clearEnvironmentStyles(this.fieldElement);
    this.layerElement = null;
    this._resetBackdropLayers();
    this._decodedBackdropUrls.clear();
    this.selection = null;
    this.gameState = null;
    this._animationEvents = new WeakSet();
    this._animationPublicIds.clear();
    this.disposed = true;
    return true;
  }

  _applyCurrentEnvironment() {
    if (!this.layerElement) return this.selection;
    const selection = this.environmentResolver(
      this.gameState,
      this.environmentOptions
    );
    if (!selection?.environment || !selection.environmentId) {
      throw new TypeError('RealDuelView received an invalid environment selection.');
    }
    const safeEnvironmentId = String(selection.environmentId).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(safeEnvironmentId)) {
      throw new TypeError('RealDuelView received an unsafe environment ID.');
    }

    const environment = selection.environment;
    // Validate both URLs before mutating any DOM-backed visual state. This
    // keeps a poisoned dedicated or fallback URL out of CSS entirely.
    const url = validateBackdropUrl(environment.backdropUrl);
    validateBackdropUrl(environment.fallbackBackdropUrl || environment.backdropUrl);
    // A validated same-origin landscape can still be an invented fallback.
    // Paint only a file explicitly indexed for this Field Spell. The two
    // basic environments and pending/failed loads retain their colour tint.
    const reference = getFieldSpellReferenceArtEntry(environment.fieldSpellCardId);
    const personalId = personalField(selection.sourceCardId)
      ? selection.sourceCardId : null;
    const showReference = !personalId&&reference?.assetPath === url;
    const backdropCss = showReference ? `url("${url}")` : 'none';
    const fallbackBackdropCss = 'none';
    const backdropFilter = 'none';
    const backdropFit = showReference || personalId ? 'contain' : 'cover';
    const backdropVisualKey = [
      personalId,
      backdropCss,
      fallbackBackdropCss,
      backdropFilter,
      backdropFit
    ].join('|');

    const previousEnvironmentId = this.selection?.environmentId || null;
    if (previousEnvironmentId !== safeEnvironmentId && previousEnvironmentId) {
      this.layerElement.classList?.remove?.(`is-environment-${previousEnvironmentId}`);
    }
    this.layerElement.classList?.add?.(`is-environment-${safeEnvironmentId}`);

    this.layerElement.dataset.environmentId = safeEnvironmentId;
    this.layerElement.dataset.environmentFallback = selection.isFallback ? 'true' : 'false';
    this.layerElement.dataset.baseScene = selection.sourceCardId==null ? 'true' : 'false';
    if(this.castButton)this._syncCourt();
    this.layerElement.dataset.referenceArt = showReference
      ? 'true' : 'false';
    this.layerElement.dataset.transitionDuration = String(
      Number(environment.transitionDuration) || 0
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-backdrop',
      backdropCss
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-backdrop-fallback',
      fallbackBackdropCss
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-backdrop-opacity',
      1
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-backdrop-filter',
      backdropFilter
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-accent',
      environment.accentColor
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-tint',
      environment.environmentTint
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-fog',
      environment.fog?.color
    );
    setStyleProperty(
      this.layerElement,
      '--real-environment-transition-duration',
      `${Number(environment.transitionDuration) || 0}ms`
    );
    this._requestBackdropTransition({
      personalId,
      backdropUrl: environment.backdropUrl,
      backdropCss,
      fallbackBackdropCss,
      backdropFilter,
      backdropFit,
      finalVisualKey: backdropVisualKey
    });
    // The existing board is a sibling of the decorative layer. Mirror only
    // non-sensitive visual values to their common field ancestor so the board
    // material can inherit the resolved public environment accent.
    setStyleProperty(
      this.fieldElement,
      '--real-environment-accent',
      environment.accentColor
    );
    setStyleProperty(
      this.fieldElement,
      '--real-environment-tint',
      environment.environmentTint
    );
    setStyleProperty(
      this.fieldElement,
      '--real-environment-fog',
      environment.fog?.color
    );
    setStyleProperty(
      this.fieldElement,
      '--real-environment-transition-duration',
      `${Number(environment.transitionDuration) || 0}ms`
    );

    this.selection = selection;
    if (this.active && this.enable3D) {
      this.scene3D?.updateEnvironment?.(selection);
      this.dom3DAdapter?.render?.();
    }
    return selection;
  }
}

export function createRealDuelView(options = {}) {
  return new RealDuelView(options);
}

export default RealDuelView;

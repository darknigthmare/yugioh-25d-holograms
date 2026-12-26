import { paintPersonalField } from './PersonalField.js';
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { REAL_DUEL_DOM_3D_LAYOUT } from './RealDuelDOM3DAdapter.js';
import { createCombatVisualEffect } from './CombatVisualEffects.js';
import { RealDuelScene3D } from './RealDuelScene3D.js';
import { createRealDuelBackdropProjection } from './RealDuelBackdropProjection.js';
import { REAL_DUEL_CAMERA_PRESET_IDS } from './RealDuelCameraPresets.js';

const board = REAL_DUEL_DOM_3D_LAYOUT.board;
const field = { x:45, y:735 };
const fieldAnchor = [(field.x - board.cssWidth / 2) * board.scale, board.position[1] + .1,
  (field.y - board.cssHeight / 2) * board.scale];

// One transparent plane for the 32 empty slots, using the same 900 by
// 1125 layout as the CSS3D board. No duplicate copies of gameplay controls.
function zoneGuides() {
  const canvas = document.createElement('canvas');
  canvas.width = board.cssWidth;
  canvas.height = board.cssHeight;
  const g = canvas.getContext('2d');
  const slot = (x, y, color, width=80, height=110) => {
    g.beginPath();
    g.roundRect(x-width/2, y-height/2, width, height, 7);
    g.strokeStyle = color;
    g.fillStyle = color + '29';
    g.lineWidth = 5;
    g.fill();
    g.stroke();
  };
  for (const dir of [1,-1]) {
    const color = dir === 1 ? '#72eaea' : '#f58fb1';
    for (let i=-2; i<=2; i++) {
      slot(450+i*129, 562.5+dir*230, color);
      slot(450+i*129, 562.5+dir*445, color);
    }
    const side = (x,y,tint,w=72) => slot(dir === 1 ? x : 900-x, dir === 1 ? y : 1125-y, tint,w,100);
    side(field.x,field.y,'#b4ff91');
    side(45,1065,'#c499fc');
    side(855,1065,color);
    side(865,735,'#a5bacd',59);
    side(798,735,'#ffb888',59);
    slot(450+dir*129,562.5,'#ffe898');
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const plane = new Mesh(new PlaneGeometry(board.worldWidth, board.worldDepth),
    new MeshBasicMaterial({ map, transparent:true, depthWrite:false, toneMapped:false, fog:false }));
  plane.position.set(...board.position);
  plane.rotation.set(...board.rotation);
  return plane;
}

// The preview shares the match's world coordinates, lighting, renderer and
// backdrop projection. It never creates a duel or reads the player's cards.
export class FieldDuelPreview {
  constructor(container, environment, preset, onStatus) {
    this.container = container;
    this.onStatus = onStatus;
    this.layer = document.createElement('div');
    this.layer.className = 'real-duel-environment-backdrop';
    this.layer.dataset.active = 'true';
    this.layer.dataset.projected = 'true';
    container.append(this.layer);
    this.scene = new RealDuelScene3D({ hostElement:container, cameraPreset:preset, pixelRatioLimit:1.5 });
    this.scene.setCameraUpdateCallback(() => this.project());
    try {
      this.scene.mount();
      if (!this.scene.webglAvailable) throw new Error('WebGL unavailable');
      this.scene.scene.add(zoneGuides());
      this.lost = event => {
        event.preventDefault();
        this.clearEffect();
        this.onStatus('Aperçu suspendu. Rétablissement de la vue 3D…');
      };
      this.restored = () => {
        this.scene.render();
        this.project();
        this.onStatus();
      };
      this.scene.canvas.addEventListener('webglcontextlost', this.lost);
      this.scene.canvas.addEventListener('webglcontextrestored', this.restored);
      this.resize = new ResizeObserver(() => this.scene.resize());
      this.resize.observe(container);
      this.setEnvironment(environment);
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  setEnvironment(environment) {
    this.clearEffect();
    this.cardId = environment.fieldSpellCardId;
    paintPersonalField(this.layer, this.cardId);
    const url = !environment.backdropUrl ? 'none' : 'url("' + environment.backdropUrl + '")';
    this.layer.style.backgroundImage = url;
    this.layer.style.setProperty('--real-painting-edges', url);
    this.layer.dataset.backdropFit = environment.backdropFit;
    this.layer.style.backgroundSize = environment.backdropFit;
    this.container.style.setProperty('--atlas-shadow', environment.surfacePalette?.background || environment.fog?.color || '#101624');
    this.container.style.setProperty('--atlas-tint', environment.environmentTint);
    this.scene.updateEnvironment(environment);
    this.project();
  }

  showEffect(kind, onProgress) {
    this.clearEffect();
    if (this.scene.canvas.getContext('webgl2')?.isContextLost()) return false;
    this.effect = createCombatVisualEffect({ kind, card:{ id:this.cardId }, source:fieldAnchor });
    this.scene.scene.add(this.effect.group);
    this.container.dataset.effect = this.effect.profile.id;
    this.onProgress = onProgress;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.seek(.5);
    } else {
      let start;
      const frame = now => {
        start ??= now;
        const t = Math.min(1, (now - start) / this.effect.duration);
        this.draw(t);
        if (t < 1) this.frame = requestAnimationFrame(frame);
        else this.clearEffect();
      };
      this.frame = requestAnimationFrame(frame);
    }
    return true;
  }

  draw(t) {
    this.effect.update(t);
    this.onProgress(t);
    this.scene.render();
  }

  seek(t) {
    if (!this.effect) return;
    cancelAnimationFrame(this.frame);
    this.draw(t);
  }

  clearEffect() {
    cancelAnimationFrame(this.frame);
    if (!this.effect) return;
    this.effect.dispose();
    this.effect = null;
    this.onProgress(0);
    delete this.container.dataset.effect;
    this.scene.render();
  }

  project() {
    const box = this.scene.root?.getBoundingClientRect();
    if (!box?.width || !box.height) return;
    const frame = createRealDuelBackdropProjection(this.scene.getCamera(),
      Math.round(box.width), Math.round(box.height), this.layer.dataset.backdropFit);
    if (!frame) return;
    Object.assign(this.layer.style, {
      width:frame.width + 'px', height:frame.height + 'px', transform:frame.transform
    });
  }

  setCamera(id) {
    if (REAL_DUEL_CAMERA_PRESET_IDS.includes(id)) this.scene.setCameraPreset(id, { immediate:true });
  }

  dispose() {
    this.clearEffect();
    this.resize?.disconnect();
    this.scene.canvas?.removeEventListener('webglcontextlost', this.lost);
    this.scene.canvas?.removeEventListener('webglcontextrestored', this.restored);
    this.scene.dispose();
    this.layer.remove();
    this.container.style.removeProperty('--atlas-shadow');
    this.container.style.removeProperty('--atlas-tint');
  }
}

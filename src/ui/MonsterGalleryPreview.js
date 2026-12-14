import { CanvasTexture, SRGBColorSpace } from 'three';
import { TokenModelAtlasPreview } from './TokenModelAtlasPreview.js';
import { createHologramMonsterModel } from './HologramMonsterModels.js';
import { createHologramPoseAnimation } from './HologramPoseAnimation.js';
import { createCombatVisualEffect } from './CombatVisualEffects.js';

function studio(document) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(384, 353, 0, 384, 353, 512);
  gradient.addColorStop(0, '#305078');
  gradient.addColorStop(.65, '#10243e');
  gradient.addColorStop(1, '#081020');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 768);
  ctx.strokeStyle = '#7db1ed28';
  for (let i = 0; i <= 32; i++) {
    ctx.beginPath();
    ctx.moveTo(384 + (i - 16) * 8, 541);
    ctx.lineTo(384 + (i - 16) * 89, 768);
    ctx.stroke();
    ctx.beginPath();
    const y = 541 + i ** 2 * 2.9;
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }
  for (let i = 1; i <= 180; i++) {
    ctx.fillStyle = i % 4 ? '#b8efff4e' : '#c4e7ff88';
    ctx.fillRect((i * 457) % 768, (i * 923) % 540, 2, 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Use the duel meshes, rigs and actual transient effects. The shared
 * catalogue preview owns the camera, gestures and lifetime of one GPU context. */
export class MonsterGalleryPreview extends TokenModelAtlasPreview {
  constructor(host, card) {
    super(host, { presentationId: card });
    this.background = studio(this.document);
    this.scene.background = this.background;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.domElement.removeAttribute('data-token-atlas-canvas');
    this.render();
  }

  setAvatar(card) {
    if (this.disposed) return false;
    this.stopAnimation();
    this._disposeCurrentModel();
    this.presentationId = card;
    if (card.extra_type === 'link') this.defense = false;
    this.model = createHologramMonsterModel(card, { defense: this.defense });
    this.frameModel();
    this.floor.visible = false;
    this.baseRadius = this.radius;
    this.radius = this.baseRadius / 1.23;
    this.renderer.domElement.setAttribute('aria-label', 'Modèle 3D de ' + card.name);
    this.renderer.domElement.dataset.monster = card.id;
    this.angle = -.25;
    this.render();
    return true;
  }

  zoom(value) {
    this.radius = this.baseRadius / (1.23 * value);
    this.render();
  }

  stopAnimation() {
    if (this.frame != null) this.window.cancelAnimationFrame(this.frame);
    this.frame = null;
    this.pose?.dispose();
    this.effect?.dispose();
    this.pose = this.effect = null;
    delete this.host.dataset.effect;
  }

  animate(kind) {
    if (!this._canRender()) return;
    this.stopAnimation();
    const y = this.target.y;
    const source = kind === 'attack' ? [0, y, .3] : [0, .15, 0];
    this.effect = createCombatVisualEffect({
      kind, card: this.presentationId, source, target: kind === 'attack' ? [1.1, y + .22, 1.6] : source
    });
    this.scene.add(this.effect.group);
    this.host.dataset.effect = this.effect.profile.id;
    this.pose = createHologramPoseAnimation(this.model, { kind });
    const start = this.window.performance.now();
    const duration = Math.max(this.pose.duration, this.effect.duration);
    const tick = now => {
      const p = Math.max(0, (now - start) / duration);
      if (p >= 1 || !this._canRender()) this.stopAnimation();
      else {
        this.effect.update(p);
        this.pose.update(p);
        this.frame = this.window.requestAnimationFrame(tick);
      }
      this.render();
    };
    tick(start);
  }

  dispose() {
    this.stopAnimation();
    this.background?.dispose();
    super.dispose();
  }
}

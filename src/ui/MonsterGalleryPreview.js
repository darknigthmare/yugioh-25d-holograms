import { Box3, CanvasTexture, SRGBColorSpace, Vector3 } from 'three';
import { referenceView } from './MonsterGalleryReferences.js';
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
    // A single shadow map for the actual mesh, shared across camera angles.
    this.key = this.scene.children.find(light => light.isDirectionalLight);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.normalBias = .012;
    this.key.shadow.bias = -.0002;
    this.key.shadow.intensity = .65;
    this.key.shadow.radius = 2;
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMappingExposure = 1.09;
    this.renderer.domElement.removeAttribute('data-token-atlas-canvas');
    this.render();
  }

  setAvatar(card) {
    if (this.disposed) return false;
    this.elevation = 0;
    this.host.dataset.elevation = '0';
    this.stopAnimation();
    this._disposeCurrentModel();
    this.presentationId = card;
    if (card.extra_type === 'link') this.defense = false;
    const preset = this.comparing && referenceView(card.id);
    this.model = createHologramMonsterModel(card, { defense: this.defense, projection: !preset });
    this.frameModel();
    this.floor.visible = false;
    this.baseRadius = this.radius;
    this.radius = this.baseRadius / 1.23;
    this.renderer.domElement.setAttribute('aria-label', 'Modèle 3D de ' + card.name);
    this.renderer.domElement.dataset.monster = card.id;
    this.angle = preset ? preset.yaw : -.25;
    this.referenceCamera = preset ? this.fitReference(preset) : null;
    this.render();
    return true;
  }

  compare(active) {
    if (this.disposed || !!this.comparing === active) return;
    this.comparing = active;
    this.setAvatar(this.presentationId);
  }

  recenter() {
    this.elevation = 0;
    this.host.dataset.elevation = '0';
    if (!this.referenceCamera) return super.recenter();
    this.angle = referenceView(this.presentationId.id).yaw;
    this.render();
  }

  tilt(degrees) {
    if (this.disposed || this.referenceCamera || !Number.isFinite(degrees)) return;
    this.elevation = Math.min(75, Math.max(-60, this.elevation + degrees));
    this.host.dataset.elevation = String(this.elevation);
    this.render();
  }

  fullView(active) {
    this.whole = active;
    this.render();
  }

  // Fit once per pose. Project real vertices along the selected optical axis
  // so an asymmetric wing or a tail pointing at the viewer still fits. Keep
  // that distance while dragging, otherwise the subject pulses on rotation.
  fitReference({ yaw, pitch, roll, magnification, x, y }) {
    this.model.rotation.y = yaw;
    const center = new Box3().setFromObject(this.model, true).getCenter(new Vector3());
    const direction = new Vector3(0, Math.sin(pitch), Math.cos(pitch));
    const camera = this.camera;
    camera.position.copy(center).add(direction);
    camera.lookAt(center);
    camera.rotateZ(roll);
    const inverse = camera.quaternion.clone().invert();
    const tangent = Math.tan(camera.fov * Math.PI / 360);
    const v = new Vector3();
    let distance = .3;
    this.model.traverse(mesh => {
      const points = mesh.geometry?.attributes.position;
      if (!points) return;
      for (let i = 0; i < points.count; i++) {
        v.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).sub(center).applyQuaternion(inverse);
        distance = Math.max(distance, v.z + Math.max(Math.abs(v.x), Math.abs(v.y)) * 1.075 / tangent);
      }
    });
    const cropped = center.clone().add(new Vector3(x, y, 0)
      .multiplyScalar(2 * distance * tangent).applyQuaternion(camera.quaternion));
    return aspect => {
      camera.aspect = aspect;
      const close = !this.whole && magnification > 1;
      camera.zoom = this.baseRadius / (1.23 * this.radius) * Math.min(1, aspect) * (close ? magnification : 1);
      camera.position.copy(close ? cropped : center).addScaledVector(direction, distance);
    };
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
    this.onProgress?.(null);
    delete this.host.dataset.effect;
  }

  showFrame(progress) {
    if (!this.effect) return;
    const p = Math.min(.999, Math.max(0, progress));
    this.effect.update(p);
    this.pose.update(p);
    this.onProgress?.(p);
    this.render();
  }

  // Scrubbing never requests animation frames or replays the sound.
  seek(kind, progress) {
    if (!this.effect || this.pose.kind !== kind) this.prepare(kind);
    if (this.frame != null) this.window.cancelAnimationFrame(this.frame);
    this.frame = null;
    this.showFrame(progress);
  }

  prepare(kind) {
    if (!this._canRender()) return;
    this.stopAnimation();
    const y = this.target.y;
    const source = kind === 'attack' ? [0, y, .3] : [0, .15, 0];
    const card = this.presentationId;
    // Only the printed Level, Rank or Link arrows are known in this studio.
    // No Fusion materials or successful duel procedure are inferred.
    const summonDetail = card.extra_type === 'synchro' ? { level: card.level }
      : card.extra_type === 'xyz' ? { rank: card.rank }
        : card.extra_type === 'link' ? { markers: card.nativeLinkMarkers } : null;
    this.effect = createCombatVisualEffect({
      kind, card, source, galleryPreview: true, summonDetail,
      target: kind === 'attack' ? [1.1, y + .22, 1.6] : source
    });
    this.scene.add(this.effect.group);
    this.host.dataset.effect = this.effect.profile.id;
    this.pose = createHologramPoseAnimation(this.model, { kind });
  }

  animate(kind) {
    this.prepare(kind);
    if (!this.effect) return;
    const start = this.window.performance.now();
    const duration = Math.max(this.pose.duration, this.effect.duration);
    const tick = now => {
      const p = Math.max(0, (now - start) / duration);
      if (p >= 1 || !this._canRender()) {
        this.stopAnimation();
        this.render();
      }
      else {
        this.showFrame(p);
        this.frame = this.window.requestAnimationFrame(tick);
      }
    };
    tick(start);
  }

  dispose() {
    if (this.disposed) return;
    this.stopAnimation();
    this.key?.shadow.dispose();
    this.background?.dispose();
    super.dispose();
  }
}

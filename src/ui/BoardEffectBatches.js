import * as THREE from 'three';

// These motifs are identical across markers. Keep each marker's original
// transforms, clock and tint, and submit one draw per shared shape. The scene
// holds at most six effects, with the per-effect maxima below.
// The counter crystals overlap their rim. Keep both in the original transparent draw order.
const layers = {
  'slot-pulse':1, 'slot-trace':1, 'slot-radiance':4,
  'token-prism':1, 'token-orbit':1, 'token-particles':8,
  'xyz-core':1, 'xyz-halo':1, 'xyz-orbit':1, 'xyz-bead':1, 'xyz-minus':2, 'xyz-trail':8,
  'grave-wisps':10, 'grave-columns':2, 'grave-star':1, 'grave-threshold':1, 'grave-arch':1, 'grave-shadow':1,
  'rift-shards':6, whirlpool:3, infall:12, void:1, vortex:1, 'vortex-lip':1, spiral:1,
  'glyph-shadow':1, minus:2, 'seal-rays':8,
  'activation-cross':2, 'broken-circuit':2, 'focus-brackets':4, 'focus-ticks':4, 'focus-centre':1,
  'card-shadow':1, 'card-rim':1, 'card-gem':1, 'pile-chevron':4, 'pile-streaks':8
};

export class BoardEffectBatches {
  constructor(scene) {
    this.scene = scene;
    this.batches = new Map();
    this.temp = new THREE.Matrix4();
    this.tint = new THREE.Color();
  }

  bind(object, name) {
    if (name === 'xyz-plus') name = 'xyz-minus';
    if (name === 'plus') name = 'minus';
    if (!Object.hasOwn(layers, name)) return;
    let layer = this.batches.get(name);
    if (!layer) {
      const capacity = layers[name]*6;
      const geometry = object.geometry.clone();
      const material = object.material.clone();
      material.color.set(0xffffff);
      material.opacity = 1;
      const batch = new THREE.InstancedMesh(geometry,material,capacity);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.name = 'shared-'+name;
      batch.frustumCulled = false;
      batch.count = 0;
      batch.renderOrder = object.renderOrder;
      // Preserve the pillars' per-vertex fade. Their additive blend can
      // scale brightness directly. Other layers use an RGBA per instance.
      if (geometry.hasAttribute('color')) {
        batch.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
          .setUsage(THREE.DynamicDrawUsage);
      } else {
        material.vertexColors = true;
        geometry.setAttribute('color',new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)
          .setUsage(THREE.DynamicDrawUsage));
      }
      this.scene.add(batch);
      layer = { batch, members:new Set() };
      this.batches.set(name,layer);
    }
    layer.members.add(object);
    object.visible = false;
    return () => {
      layer.members.delete(object);
      if (layer.members.size) return;
      const { batch } = layer;
      batch.removeFromParent();
      batch.dispose();
      batch.geometry.dispose();
      batch.material.dispose();
      this.batches.delete(name);
    };
  }

  update() {
    for (const { batch, members } of this.batches.values()) {
      const rgba = batch.geometry.attributes.color;
      let index = 0;
      for (const object of members) {
        const { color,opacity } = object.material;
        if (!opacity) continue;
        object.updateWorldMatrix(true,false);
        for (let i=0; i<(object.isInstancedMesh ? object.count : 1); i++) {
          if (object.isInstancedMesh) {
            object.getMatrixAt(i,this.temp);
            this.temp.premultiply(object.matrixWorld);
          } else this.temp.copy(object.matrixWorld);
          batch.setMatrixAt(index,this.temp);
          if (batch.instanceColor) batch.setColorAt(index,this.tint.copy(color).multiplyScalar(opacity));
          else rgba.setXYZW(index,color.r,color.g,color.b,opacity);
          index++;
        }
      }
      batch.count = index;
      batch.visible = index > 0;
      if (index) {
        batch.instanceMatrix.needsUpdate = true;
        (batch.instanceColor || rgba).needsUpdate = true;
      }
    }
  }
}

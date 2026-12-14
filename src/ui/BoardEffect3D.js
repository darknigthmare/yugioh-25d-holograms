import * as THREE from 'three';

const TAU = Math.PI * 2;
const profiles = Object.freeze({
  'negate-activation': ['#ff305c', '#ffd2bb', 1020],
  'negate-effect': ['#c563ff', '#ffecff', 1000],
  target: ['#ffad19', '#fff8ac', 840],
  'cancel-target': ['#92aacc', '#f3ffff', 650],
  equip: ['#00efa8', '#fff4b4', 1080],
  'counter-add': ['#22ffd1', '#eafff2', 900],
  'counter-remove': ['#ff7744', '#ffe2ad', 900],
  banish: ['#7754ff', '#ff9fff', 1050]
});
const phase = (t, start, end) => THREE.MathUtils.smoothstep(t, start, end);
const point = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

// A finite accent at a confirmed public address. The footprint follows the
// board plane. The glyph is camera-facing, above the CSS3D card and its label.
// Both share the scene's combat clock, pause handling and cancellation path.
export function createBoardEffect3D({ kind, anchor, source, amount, reducedMotion } = {}) {
  if (reducedMotion || typeof kind !== 'string' || !Object.hasOwn(profiles, kind)
    || !point(anchor) || (source !== undefined && !point(source))) return null;
  const connection = kind === 'equip' || kind === 'cancel-target';
  if (connection && !source || (source && !connection && kind !== 'target')) return null;
  if (kind.startsWith('counter-') && (!Number.isInteger(amount) || amount < 1 || amount > 65535)) return null;
  const [colour, light, duration] = profiles[kind];
  const group = new THREE.Group();
  group.name = 'board-' + kind;
  group.position.fromArray(anchor);
  group.position.y += .06;
  const glyph = new THREE.Group();
  group.add(glyph);
  const animated = [];
  const geometries = new Set(), materials = new Set(), instances = [];
  function paint(color, additive = false) {
    const material = new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
      side: THREE.DoubleSide, forceSinglePass: true, fog: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    materials.add(material);
    return material;
  }
  const primary = paint(colour), bright = paint(light, true);
  const ink = ['target', 'cancel-target'].includes(kind) ? null : paint('#0b1021');
  const sides = [-1, 1];
  function mesh(name, geometry, material, parent = glyph, count = 0) {
    geometries.add(geometry);
    const object = count ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
    if (count) {
      instances.push(object);
      object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      object.frustumCulled = false;
    }
    object.renderOrder = parent === group ? 30 : material === ink ? 31 : material === primary ? 32 : 33;
    object.name = name;
    parent.add(object);
    return object;
  }
  // Shared dynamic instance buffer per repeated motif. No geometry or
  // material construction during the render loop, even for a large count.
  function repeat(name, geometry, material, parent, count, transform) {
    const batch = mesh(name, geometry, material, parent, count);
    const part = new THREE.Object3D();
    animated.push(t => {
      for (let i=0; i<count; i++) {
        transform(part, i, t);
        part.updateMatrix();
        batch.setMatrixAt(i, part.matrix);
      }
      batch.instanceMatrix.needsUpdate = true;
    });
  }
  function rim(name, radius, width, material, parent = glyph, arc = TAU) {
    const obj = mesh(name, new THREE.RingGeometry(radius-width, radius, 48, 1, 0, arc), material, parent);
    if (parent === group) obj.rotation.x = -Math.PI / 2;
    return obj;
  }
  function bar(name, angle, length, width, material) {
    const obj = mesh(name, new THREE.BoxGeometry(length, width, .028), material);
    obj.rotation.z = angle;
    return obj;
  }

  const floor = rim('slot-pulse', .97, .073, primary, group);
  const halo = rim('slot-trace', 1.18, .034, bright, group, TAU*.78);
  const exit = kind === 'counter-remove' || kind === 'cancel-target' || kind === 'banish';
  animated.push(t => {
    const u = exit ? 1-t : t;
    floor.scale.setScalar(.73+.4*u);
    halo.rotation.z = TAU*.46*u;
    halo.scale.setScalar(.65+.42*u);
    const near = anchor[2] > 2 && anchor[2] < 5;
    glyph.position.y = (near ? 1.36 : 1.61) + (exit ? -.19 : .19)*(t-.5);
    glyph.scale.setScalar((near ? .85 : 1)*(.54 + .46*phase(t,0,.26) - .23*phase(t,.76,1)));
  });
  // Four tapering beams locate the glyph over its own zone. Vertex alpha
  // fades toward the top, keeping the centre of a revealed monster visible.
  const beam = new THREE.CylinderGeometry(.016,.059,1.37,5,1,true);
  const colours = new Float32Array(beam.attributes.position.count * 4);
  for (let i=0; i<beam.attributes.position.count; i++) {
    colours.set([1,1,1,beam.attributes.position.getY(i) > 0 ? 0 : .76], i*4);
  }
  beam.setAttribute('color', new THREE.BufferAttribute(colours,4));
  const pillar = paint(colour,true);
  pillar.vertexColors = true;
  repeat('slot-radiance', beam, pillar, group, 4, (obj,i,t) => {
    const angle = i*TAU/4 + (exit ? 1-t : t)*.88;
    const h = .64 + .42*Math.sin(Math.PI*t);
    obj.position.set(Math.cos(angle)*.89,.685*h,Math.sin(angle)*.89);
    obj.scale.y = h;
  });
  if (source) {
    const start = new THREE.Vector3(...source).sub(new THREE.Vector3(...anchor));
    const length = start.length();
    if (length > .1) {
      const control = start.clone().multiplyScalar(.5);
      control.y += Math.min(5.2, 2.1 + length*.35);
      const path = new THREE.QuadraticBezierCurve3(start, control, new THREE.Vector3());
      const beam = mesh('connection', new THREE.TubeGeometry(path, 36, .026, 5, false), primary, group);
      // One row contains 5 quads. Reveal the tether from its source, or
      // retract it from its attachment when the relation ends.
      animated.push(t => {
        const fraction = exit ? 1-phase(t,.08,.87) : phase(t,0,.42);
        beam.geometry.setDrawRange(0, Math.round(36*fraction)*30);
      });
      repeat('connection-sparks', new THREE.OctahedronGeometry(.105), bright, group, 5, (obj,i,t) => {
        const u = THREE.MathUtils.clamp((t-i*.054)/.76,0,1);
        path.getPoint(exit ? 1-u : u, obj.position);
        obj.scale.setScalar(Math.sin(u*Math.PI)*1.3);
        obj.rotation.y = u*TAU;
      });
    }
  }

  if (kind === 'target' || kind === 'cancel-target') {
    const release = kind === 'cancel-target';
    // The brackets converge on a point or drift apart; neither motion
    // suggests destruction, negation or a new effect on the occupant.
    repeat('focus-brackets', new THREE.RingGeometry(.59,.71,10,1,-.52,1.04), primary, glyph, 4, (obj,i,t) => {
      const a = i*TAU/4 + Math.PI/4;
      const radius = .5 * (release ? phase(t,.1,1) : 1-phase(t,0,.41));
      obj.position.set(Math.cos(a)*radius,Math.sin(a)*radius,0);
      obj.rotation.z = a;
    });
    repeat('focus-ticks', new THREE.BoxGeometry(.305,.061,.04), bright, glyph, 4, (obj,i,t) => {
      const a = i*TAU/4;
      const radius = .53+(release ? .55*t : .23*(1-phase(t,0,.44)));
      obj.position.set(Math.cos(a)*radius,Math.sin(a)*radius,0);
      obj.rotation.z = a;
    });
    const focus = rim('focus-centre',.173,.06,bright);
    animated.push(t => focus.scale.setScalar(release ? 1+t : 1.6-.6*phase(t,0,.42)));
  } else if (kind === 'banish') {
    const portal = mesh('void', new THREE.CircleGeometry(.57,40), ink);
    const inner = rim('vortex-lip',.6,.064,bright);
    const vortex = rim('vortex',.79,.106,primary,glyph,TAU*.8);
    const stream = rim('spiral',.92,.03,bright,glyph,TAU*.47);
    repeat('whirlpool', new THREE.RingGeometry(.33,.395,20,1,0,TAU*.43), primary, glyph, 3, (obj,i,t) => {
      obj.rotation.z = i*TAU/3 + 1.58*TAU*t;
      obj.scale.setScalar((1.32-i*.4)*(1-.94*phase(t,.61,1)));
    });
    animated.push(t => {
      glyph.position.y = 1.69 - phase(t,.6,1)*1.34;
      glyph.rotateX(-phase(t,.54,1)*1.23);
      const collapse = 1-.94*phase(t,.62,1);
      portal.scale.setScalar(collapse);
      inner.scale.setScalar(collapse);
      vortex.scale.setScalar(collapse);
      stream.scale.setScalar(collapse);
      vortex.rotation.z = TAU*t;
      stream.rotation.z = -TAU*t*.7;
    });
    repeat('infall', new THREE.OctahedronGeometry(.105), bright, glyph, 12, (obj,i,t) => {
      const u = phase(t,i*.024,.72+i*.02);
      const a = i*2.4+u*4, radius = (1-u)*(1.03+i%3*.19);
      obj.position.set(Math.sin(a)*radius,Math.cos(a)*radius,.15*(1-u));
      obj.rotation.z = -a;
      obj.scale.set(1-u,(1-u)*1.65,1-u);
    });
  } else {
    mesh('glyph-shadow', new THREE.CircleGeometry(.676,32), ink);
    rim('glyph-bezel',.68,.071,primary);
    if (kind === 'counter-add' || kind === 'counter-remove') {
      bar('minus',0,.704,.143,bright);
      if (!exit) bar('plus',Math.PI/2,.704,.143,bright);
      const count = Math.min(8, amount);
      repeat('counter-crystals', new THREE.OctahedronGeometry(.156), primary, group, count, (obj,i,t) => {
        const u = phase(t,.03*i,.75+.03*i);
        const a = TAU*i/count + (exit ? u : 1-u)*1.2;
        const radius = .85 + (exit ? u : 1-u)*.41;
        obj.position.set(Math.cos(a)*radius, .13 + (exit ? u : 1-u)*2.3, Math.sin(a)*radius);
        obj.rotation.set(.28,a,.14);
        obj.scale.set(.88,1.4,.88);
      });
    } else if (kind === 'equip') {
      for (const side of sides) {
        const link = mesh('equip-link', new THREE.TorusGeometry(.253,.065,6,24), side>0 ? bright : primary);
        animated.push(t => {
          const offset = side*(.168+.19*(1-phase(t,.14,.52)));
          link.position.set(offset,offset,0);
          link.rotation.set(side*.56,0,Math.PI/4,'ZXY');
        });
      }
    } else {
      const activation = kind === 'negate-activation';
      if (activation) {
        for (const sign of sides) {
          const stroke = bar('activation-cross', sign*Math.PI/4, .98, .137, bright);
          animated.push(t => stroke.scale.x = phase(t,sign>0 ? .06 : .18,.38));
        }
      } else {
        // An effect is stopped after activation. Keep the activation motif
        // visible behind one stroke rather than replaying an attack shield.
        for (const side of sides) {
          const orbit = rim('broken-circuit',.422,.069,primary,glyph,2.34);
          orbit.rotation.z = 1.185 + (side>0 ? Math.PI : 0);
        }
        bar('disabled-effect', Math.PI/4,1.35,.132,bright);
      }
      repeat('seal-rays', new THREE.BoxGeometry(.26,.068,.046), primary, glyph, 8, (obj,i,t) => {
        const angle = i*TAU/8;
        const r = .88+.42*(1-phase(t,0,.33))+.23*phase(t,.69,1);
        obj.position.set(Math.cos(angle)*r, Math.sin(angle)*r,0);
        obj.rotation.z = angle;
      });
    }
  }

  let disposed = false;
  function update(progress, camera) {
    if (disposed || !Number.isFinite(progress) || progress >= 1) return false;
    const t = Math.max(0,progress);
    if (camera?.quaternion) glyph.quaternion.copy(camera.quaternion);
    else glyph.quaternion.identity();
    const envelope = phase(t,0,.14)*(1-phase(t,.64,1));
    primary.opacity = envelope;
    bright.opacity = envelope*.95;
    if (ink) ink.opacity = envelope*.91;
    pillar.opacity = envelope;
    for (const animate of animated) animate(t);
    return true;
  }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    group.removeFromParent();
    instances.forEach(obj => obj.dispose());
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    group.clear();
    return true;
  }
  update(0);
  return { group, duration, update, dispose, boardKind:kind };
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, PerspectiveCamera, Ray, Triangle, Vector3 } from 'three';
import { resolveRealDuelCameraPose } from '../src/ui/RealDuelCameraPresets.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as joints } from '../src/ui/HologramPoseAnimation.js';

// Work from the actual batched vertices. The shader applies a common rigid
// transformation after the joint rotations, which preserves all contacts.
function articulate(p, joint, pose, shoulder, anchors) {
  const wing = joint === joints.LEFT_WING || joint === joints.RIGHT_WING;
  const side = joint === joints.LEFT_WING ? -1 : 1;
  const pivot = wing ? new Vector3(side * shoulder.x, shoulder.y, -.2)
    : joint === joints.JAW ? new Vector3(0, anchors.x, anchors.y)
    : joint === joints.WEAPON ? new Vector3(.67, 2.37, 0) : null;
  if (!pivot) return p;
  const angle = wing ? pose.x * side : joint === joints.JAW ? pose.w : pose.y;
  const axis = wing ? new Vector3(0,0,1) : new Vector3(1,0,0);
  return p.sub(pivot).applyAxisAngle(axis, angle).add(pivot);
}

// Mesh names are discarded at batching. Weld shared corners, even across
// a duplicated UV seam or the flat-shaded faces of a triangular shield.
function islands(model, pose) {
  const shader = { uniforms: {}, vertexShader: '#include <common>' };
  model.children[0].material.onBeforeCompile(shader);
  const { uHologramShoulder: shoulder, uHologramAnchors: anchors } = shader.uniforms;
  const owners = new Map(), groups = new Set();
  const boundaries = new Map();
  for (const {geometry} of model.children) {
    const {position, hologramJoint} = geometry.attributes;
    for (let i = 0; i < position.count; i += 3) {
      const joint = hologramJoint.getX(i);
      if (joint === joints.BASE) continue;
      const vertices = [i,i+1,i+2].map(j => articulate(new Vector3().fromBufferAttribute(position,j),
        joint, pose, shoulder.value, anchors.value));
      const keys = vertices.map(v => v.toArray().map(x => Math.round(x * 1e6)).join(','));
      if (pose.lengthSq() === 0) {
        // Every directed edge must have its reverse in the same joint. This
        // rules out open crowns, holes at cap seams and split joint faces.
        for (let k = 0; k < 3; k++) {
          const a = keys[k], b = keys[(k + 1) % 3];
          const edge = joint + ':' + (a < b ? a + '/' + b : b + '/' + a);
          const balance = (boundaries.get(edge) || 0) + (a < b ? 1 : -1);
          if (balance) boundaries.set(edge, balance);
          else boundaries.delete(edge);
        }
      }
      const nearby = new Set(keys.map(k => owners.get(k)).filter(Boolean));
      const group = nearby.values().next().value ?? { triangles: [], keys: new Set(), bounds: new Box3() };
      groups.add(group);
      for (const other of nearby) if (other !== group) {
        groups.delete(other);
        group.triangles.push(...other.triangles);
        group.bounds.union(other.bounds);
        for (const k of other.keys) {
          owners.set(k, group);
          group.keys.add(k);
        }
      }
      for (const k of keys) {
        owners.set(k, group);
        group.keys.add(k);
      }
      for (const v of vertices) group.bounds.expandByPoint(v);
      group.triangles.push(new Triangle(...vertices));
    }
  }
  assert.equal(boundaries.size, 0, 'Open or inverted triangle boundary on ' + model.name);
  return [...groups];
}

function intersect(a, b) {
  if (!a.bounds.intersectsBox(b.bounds)) return false;
  const ray = new Ray(), result = new Vector3(), box = new Box3();
  function crosses(t, u) {
    for (const [v,w] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]]) {
      ray.origin.copy(v);
      ray.direction.subVectors(w,v);
      const length = ray.direction.lengthSq();
      ray.direction.normalize();
      if (ray.intersectTriangle(u.a,u.b,u.c,false,result) && v.distanceToSquared(result) <= length + 1e-9) return true;
    }
    return false;
  }
  for (const t of a.triangles) {
    if (!b.bounds.intersectsTriangle(t)) continue;
    box.setFromPoints([t.a,t.b,t.c]);
    for (const u of b.triangles) {
      if (box.intersectsTriangle(u) && (crosses(t, u) || crosses(u, t))) return true;
    }
  }
  return false;
}

function detachedParts(model, pose) {
  const pieces = islands(model, pose).sort((a,b) => b.triangles.length - a.triangles.length);
  assert.ok(pieces.length, 'The model is empty');
  const connected = [pieces.shift()], detached = new Set(pieces);
  while (connected.length) {
    const a = connected.pop();
    for (const b of detached) if (intersect(a,b)) {
      detached.delete(b);
      connected.push(b);
    }
  }
  return [...detached].map(g => g.bounds.getCenter(new Vector3()).toArray().map(x => +x.toFixed(3)));
}

const flyers = [
  10000000, 10000010, 10000020, 5628232, 7805359, 20624263, 23927567,
  24508238, 30914564, 43694481, 46696593, 76442347, 84696266, 85705804
];
for (const id of flyers) test(id + ' is one connected figure at rest and during attack', () => {
  const model = createHologramMonsterModel({ id });
  const action = createHologramPoseAnimation(model, { kind: 'attack' });
  try {
    const positions = model.children.map(mesh => mesh.geometry.attributes.position);
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (const position of positions) {
      for (let i = 0; i < position.count; i += 3) {
        a.fromBufferAttribute(position, i);
        b.fromBufferAttribute(position, i + 1);
        c.fromBufferAttribute(position, i + 2);
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-18, 'Degenerate face on ' + id);
      }
    }
    for (const t of [0, .32, .68]) {
      action.update(t);
      const parts = detachedParts(model, model.userData.poseRig.pose.value);
      assert.deepEqual(parts, [], 'Disconnected geometry at attack progress ' + t + ' for ' + id);
    }
  } finally {
    action.dispose();
    for (const mesh of model.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});

test('extended wing tips fit the outer Main Monster Zones through the downstroke in the narrow console view', () => {
  // The 320 x 640 layout has a 320 x 560 3D canvas. Both outer player
  // slots have these CSS3D centres, mirrored across the centre line.
  const { fov, position, target } = resolveRealDuelCameraPose('console', 320);
  const camera = new PerspectiveCamera(fov, 320 / 560, .1, 120);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const centre = new Vector3(0, .1, 0);
  const pitch = new Vector3(1, 0, 0);
  const point = new Vector3();
  for (const id of flyers) {
    const model = createHologramMonsterModel({ id });
    const action = createHologramPoseAnimation(model, { kind: 'attack' });
    try {
      if (!model.userData.profile.flight) continue;
      const shader = { uniforms: {}, vertexShader: '#include <common>' };
      model.children[0].material.onBeforeCompile(shader);
      const { uHologramShoulder, uHologramAnchors, uHologramPose, uHologramLife } = shader.uniforms;
      const pose = uHologramPose.value, life = uHologramLife.value;
      model.rotation.y = Math.PI;
      model.updateMatrixWorld(true);
      for (const t of [0, .36, .6, .68, .72, .8, .88, .96]) {
        action.update(t);
        let edge = 0;
        for (const mesh of model.children) {
          const { position, hologramJoint } = mesh.geometry.attributes;
          for (let i = 0; i < position.count; i++) {
            const joint = hologramJoint.getX(i);
            if (joint !== joints.LEFT_WING && joint !== joints.RIGHT_WING) continue;
            point.fromBufferAttribute(position, i);
            articulate(point, joint, pose, uHologramShoulder.value, uHologramAnchors.value);
            point.sub(centre).applyAxisAngle(pitch, pose.z).multiplyScalar(life.y).add(centre);
            point.set(point.x + life.w, point.y + life.x, point.z + life.z).applyMatrix4(mesh.matrixWorld);
            // A centred camera makes the more distant horizontal edge the
            // stricter of the two mirrored placements for every vertex.
            point.set(4.58667 + Math.abs(point.x), .62 + point.y, 4.09778 + point.z).project(camera);
            edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y));
          }
        }
        assert.ok(edge > 0 && edge <= 1, id + ' at progress ' + t + ' projected to ' + edge);
      }
    } finally {
      action.dispose();
      for (const mesh of model.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  }
});

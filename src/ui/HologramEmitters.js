import { CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Object3D, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';

const xAxis = new Vector3(1, 0, 0);

// Match hologramBody at each authored muzzle, before the model transform.
export function posedOutlet(out, model, i) {
  const { pose, life } = model.userData.poseRig;
  out.copy(model.userData.emitters[i]);
  out.y -= .1;
  out.applyAxisAngle(xAxis, pose.value.z).multiplyScalar(life.value.y);
  out.x += life.value.w;
  out.y += life.value.x + .1;
  out.z += life.value.z;
  return out;
}

// Close the effect over the visible figure only. Replacing the figure or
// toggling projections off invalidates its rig and restores board anchors.
export function breathOrigins(card, group, signature, animated) {
  const { id, heads } = resolveHologramMonsterProfile(card);
  if (heads !== 3 && id !== 'blue-eyes' && id !== 'red-eyes') return null;
  const fallback = heads === 3
    ? [-1, 0, 1].map(side => signature.right.clone().multiplyScalar(.56 * side))
    : [new Vector3()];
  const positions = fallback.map(p => p.clone());
  const toEffect = new Matrix4();
  let model, closed = false;
  animated.push(() => {
    if (!model) return;
    if (model.userData.poseRig.disposed || !model.visible || !model.parent) {
      model = null;
      fallback.forEach((v, i) => positions[i].copy(v));
      return;
    }
    group.updateWorldMatrix(true, false);
    model.updateWorldMatrix(true, false);
    toEffect.copy(group.matrixWorld).invert().multiply(model.matrixWorld);
    for (let i = 0; i < positions.length; i++) posedOutlet(positions[i], model, i).applyMatrix4(toEffect);
  });
  return { positions, close() { closed = true; model = null; }, bind(figure) {
    if (closed || !figure?.userData?.poseRig || figure.userData.poseRig.disposed
      || figure.userData.profile?.id !== id || figure.userData.emitters?.length !== positions.length) return false;
    model = figure;
    return true;
  } };
}

// Three converging muzzles cost the same two draws as a single beam.
// Open cylinders leave the pulse visible behind the joined tips.
export function convergingBreath({ group, travel, animated, light, breath, material, brightMaterial, impactTime }) {
  const halo = new InstancedMesh(new CylinderGeometry(.12, .17, 1, 8, 1, true), material, 3);
  const beam = new InstancedMesh(new CylinderGeometry(.037, .064, 1, 6, 1, true), brightMaterial, 3);
  halo.name = 'beam-envelope';
  beam.name = 'beam-core';
  light(halo, 'stream', '#133dd0', '#43cfff', .69, 1, .82);
  light(beam, 'stream', '#5bcaff', '#f4fcff', 1.12, 1, .82);
  for (const batch of [beam, halo]) {
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(DynamicDrawUsage);
    group.add(batch);
  }
  const pose = new Object3D(), axis = new Vector3(), up = new Vector3(0, 1, 0);
  animated.push(progress => {
    beam.visible = halo.visible = progress < .82;
    if (!beam.visible) return;
    const reach = Math.min(1, progress / impactTime);
    halo.position.copy(travel).multiplyScalar(reach * .5);
    beam.position.copy(halo.position);
    for (let i = 0; i < 3; i++) {
      const start = breath.positions[i];
      axis.subVectors(travel, start);
      pose.position.copy(start).addScaledVector(axis, .5 * reach).sub(beam.position);
      pose.scale.set(1, reach * axis.length(), 1);
      pose.quaternion.setFromUnitVectors(up, axis.normalize());
      pose.updateMatrix();
      beam.setMatrixAt(i, pose.matrix);
      halo.setMatrixAt(i, pose.matrix);
    }
    beam.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
  });
}

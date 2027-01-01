import assert from 'node:assert/strict';
import { Box3, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';

// Check surface contact on the actual unmerged triangles. AABB overlap alone
// would also pass for a disconnected palm or a finger curled around thin air.
function contacts(mesh, target) {
  if (!new Box3().setFromObject(mesh).intersectsBox(new Box3().setFromObject(target))) return false;
  const { index, attributes: { position } } = mesh.geometry;
  const from = new Vector3(), to = new Vector3(), ray = new Raycaster();
  const vertex = i => index ? index.getX(i) : i;
  for (let i = 0; i < (index || position).count; i++) {
    from.fromBufferAttribute(position, vertex(i)).applyMatrix4(mesh.matrixWorld);
    to.fromBufferAttribute(position, vertex(i % 3 === 2 ? i - 2 : i + 1)).applyMatrix4(mesh.matrixWorld);
    to.sub(from);
    ray.far = to.length();
    ray.set(from, to.normalize());
    if (ray.intersectObject(target).some(hit => hit.distance > 1e-6 && hit.distance < ray.far - 1e-6)) return true;
  }
  return false;
}

export function checkParts(builder, check) {
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const parts = new Map();
  function find(name) {
    assert.ok(parts.has(name), name);
    return parts.get(name);
  }
  const contact = (a, b) => contacts(find(a), find(b)) || contacts(find(b), find(a));
  try {
    builder({ rod(name, batch, start, end, r, r2 = r) {
      if (name !== 'staff') return;
      const a = new Vector3(...start), b = new Vector3(...end);
      const mesh = new Mesh(new CylinderGeometry(r2, r, a.distanceTo(b), 16), material);
      mesh.position.lerpVectors(a, b, .5);
      mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
      parts.set(name, mesh);
    }, sphere() {}, part(name, geometry) {
      assert.ok(!parts.has(name), name);
      parts.set(name, new Mesh(geometry, material));
    } });
    check(contact, [...parts.keys()], find);
  } finally {
    for (const mesh of parts.values()) mesh.geometry.dispose();
    material.dispose();
  }
}

// Read the actual assignment in the merged batch. Checking the name alone
// would miss an invalid override on a model with a mirrored stance.
export function meshJoint(model, part) {
  const { position } = part.geometry.attributes;
  for (const mesh of model.children) {
    const { position: merged, hologramJoint } = mesh.geometry.attributes;
    for (let i = 0; i < merged.count; i++) {
      if (merged.getX(i) === position.getX(0) && merged.getY(i) === position.getY(0)
        && merged.getZ(i) === position.getZ(0)) return hologramJoint.getX(i);
    }
  }
  assert.fail('part absent from merged geometry');
}

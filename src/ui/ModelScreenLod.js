import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep just the topology of regular patches. No extra vertex buffers or second
// model. Free-form surfaces, partial spheres and small details stay untouched.
const patches = new WeakMap();
const patterns = new Map();

function reducedGrid(part) {
  const { type, parameters: p, index } = part;
  const sphere = type === 'SphereGeometry', tube = type === 'TubeGeometry';
  if (!sphere && !tube && type !== 'TorusGeometry') return;
  if (sphere && (p.thetaStart !== 0 || p.thetaLength !== Math.PI || p.phiLength !== 2 * Math.PI)) return;
  const columns = sphere ? p.widthSegments : tube ? p.radialSegments : p.tubularSegments;
  const rows = sphere ? p.heightSegments : tube ? p.tubularSegments : p.radialSegments;
  const dx = columns % 2 === 0 && columns >= (tube ? 10 : 16) ? 2 : 1;
  const dy = rows % 2 === 0 && rows >= (type === 'TorusGeometry' ? 8 : 12) ? 2 : 1;
  if (dx * dy === 1 || index.count !== 6 * columns * (rows - Number(sphere))) return;

  const key = type + columns + 'x' + rows;
  if (patterns.has(key)) return patterns.get(key);
  // Source indices address the grid. The merged batch stores triangle corners
  // in expanded order, so pick one original corner for each retained vertex.
  const corner = new Uint32Array((rows + 1) * (columns + 1));
  for (let i = 0; i < index.count; i++) corner[index.getX(i)] = i;
  const ids = [];
  for (let y = 0; y < rows; y += dy) {
    for (let x = 0; x < columns; x += dx) {
      const top = y * (columns + 1) + x;
      const bottom = top + dy * (columns + 1);
      const a = corner[top], b = corner[top + dx], c = corner[bottom], d = corner[bottom + dx];
      // Match Three's diagonals and winding, including the two polar fans.
      if (sphere) {
        if (y > 0) ids.push(b, a, d);
        if (y + dy < rows) ids.push(a, c, d);
      } else if (tube) ids.push(a, c, b, c, d, b);
      else ids.push(c, a, d, a, b, d);
    }
  }
  const pattern = Uint32Array.from(ids);
  patterns.set(key, pattern);
  return pattern;
}

export function expandModelPart(part) {
  const expanded = part.toNonIndexed();
  const pattern = reducedGrid(part);
  if (pattern) patches.set(expanded, pattern);
  return expanded;
}

export function mergeModelParts(parts) {
  const geometry = mergeGeometries(parts, false);
  if (!geometry) return geometry;
  const spans = [];
  let start = 0;
  for (const part of parts) {
    const count = part.attributes.position.count;
    const pattern = patches.get(part);
    if (pattern) spans.push({ start, count, pattern });
    start += count;
  }
  if (spans.length) patches.set(geometry, spans);
  return geometry;
}

function indexedView(full, spans) {
  const count = full.attributes.position.count;
  const saved = spans.reduce((sum, span) => sum + span.count - span.pattern.length, 0);
  const Indices = count > 65535 ? Uint32Array : Uint16Array;
  const indices = new Indices(count - saved);
  let input = 0, output = 0;
  for (const { start, count, pattern } of spans) {
    while (input < start) indices[output++] = input++;
    for (const offset of pattern) indices[output++] = start + offset;
    input += count;
  }
  while (input < count) indices[output++] = input++;
  const view = new BufferGeometry();
  for (const [name, attribute] of Object.entries(full.attributes)) view.setAttribute(name, attribute);
  view.setIndex(new BufferAttribute(indices, 1));
  view.boundingBox = full.boundingBox;
  view.boundingSphere = full.boundingSphere;
  return view;
}

/** Use the original world-space framing sphere, invariant under rotation and
 * gestures. Projection already includes zoom. Height is in drawing-buffer pixels. */
export function createModelScreenLod(root, center, radius) {
  const batches = [];
  root.traverse(mesh => {
    const full = mesh.geometry;
    const spans = patches.get(full);
    if (spans) batches.push({ mesh, full, spans });
  });
  const viewPoint = center.clone();
  let reduced = false;
  return {
    update(camera, height) {
      if (!batches.length || !(height > 0)) return;
      // A portrait crop can shift the camera sideways without changing scale.
      // Measure depth along its optical axis, including any parent transforms.
      const depth = camera.isPerspectiveCamera
        ? Math.max(camera.near, -camera.worldToLocal(viewPoint.copy(center)).z) : 1;
      const diameter = radius * camera.projectionMatrix.elements[5] * height / depth;
      const next = diameter < (reduced ? 320 : 272);
      if (next === reduced) return;
      reduced = next;
      for (const batch of batches) {
        if (reduced) batch.low ??= indexedView(batch.full, batch.spans);
        batch.mesh.geometry = reduced ? batch.low : batch.full;
      }
    },
    // Never release shared attributes during a switch. Both views are retired
    // together, immediately before the owner disposes the original model.
    dispose() {
      for (const batch of batches) {
        batch.mesh.geometry = batch.full;
        batch.low?.dispose();
      }
      batches.length = 0;
    }
  };
}

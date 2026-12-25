/**
 * A closed architectural solid built from horizontal courses. Successive
 * rings have corresponding points, so even the recessed flutes meet the
 * collars and caps without gaps. Faces have separate normals at the cuts.
 * All dimensions stay inside the stock unit shapes' bounding boxes.
 */
function buildSolid(THREE, name, outline, courses) {
  const positions = [], colors = [], indices = [];
  const shape = new THREE.BufferGeometry();
  shape.name = name;
  const vertex = ([x, y, z, shade]) => {
    positions.push(x, y, z);
    colors.push(shade, shade, shade);
  };
  const rings = courses.map(([y, radius, shade]) =>
    outline.map(([x, z, tone = 1]) => [x * radius, y, z * radius, shade * tone]));
  let base = 0;
  for (let row = 1; row < rings.length; row += 1) {
    const lower = rings[row - 1], upper = rings[row];
    for (let i = 0; i < outline.length; i += 1) {
      const j = (i + 1) % outline.length;
      vertex(lower[i]); vertex(lower[j]); vertex(upper[j]); vertex(upper[i]);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      base += 4;
    }
  }
  for (const [ring, top] of [[rings[0], false], [rings.at(-1), true]]) {
    vertex([0, ring[0][1], 0, top ? 1 : .6]);
    for (const point of ring) vertex(point);
    for (let i = 0; i < outline.length; i += 1) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % outline.length;
      if (top) indices.push(base, a, b);
      else indices.push(base, b, a);
    }
    base += ring.length + 1;
  }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

function createMasonry(THREE) {
  // Short diagonal cuts on all four corners. The upper bevel picks up
  // raking light, while the foot darkens where it meets the course below.
  const corner = .93;
  return buildSolid(THREE, 'field-cut-block', [
    [-corner, 1], [corner, 1], [1, corner], [1, -corner],
    [corner, -1], [-corner, -1], [-1, -corner], [-1, corner]
  ], [
    [-.5, .483, .52], [-.468, .5, .68], [-.31, .5, .9],
    [.466, .5, 1], [.5, .483, 1]
  ]);
}

function createRoundwork(THREE, fluted) {
  const segments = fluted ? 48 : 24;
  const outline = Array.from({ length: segments }, (_, i) => {
    const angle = i * Math.PI * 2 / segments;
    const recess = fluted && i % 4 === 2;
    const radius = recess ? .93 : 1;
    return [Math.sin(angle) * radius, Math.cos(angle) * radius, recess ? .74 : 1];
  });
  return fluted
    ? buildSolid(THREE, 'field-fluted-column', outline, [
      [-.5, 1, .55], [-.466, 1, .87], [-.452, .91, .65],
      [-.34, .91, .93], [.448, .91, 1], [.459, 1, .74], [.5, 1, 1]
    ])
    : buildSolid(THREE, 'field-cut-drum', outline, [
      [-.5, .956, .55], [-.465, 1, .72], [.465, 1, 1], [.5, .956, 1]
    ]);
}

/**
 * Refine whole instance batches only. Keep custom meshes, groups of thin lines,
 * emissive accents and transparent surfaces intact. Each replacement is
 * shared through the Field's own cache and follows its disposal lifecycle.
 */
export function finishFieldArchitecture(THREE, meshes, geometry, box, cylinder) {
  const batches = new Map();
  for (const mesh of meshes) {
    const { material, geometry: shape } = mesh;
    if (shape !== box && shape !== cylinder) continue;
    if (material.vertexColors || material.transparent || material.emissive.getHex()) continue;
    const key = shape.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(mesh);
  }
  const shaded = new Set();
  const finished = new Set();
  for (const batch of batches.values()) {
    const first = batch[0];
    const isBlock = first.geometry === box;
    if (!batch.some(({ scale }) => Math.min(scale.x, scale.y, scale.z) >= .18)) continue;
    // Keep grooves on explicit fluted supports and their small end caps
    // even when they share a single instanced draw.
    const fluted = !isBlock && (batch.some(({ name }) => name.includes('fluted-'))
      || batch.every(({ name }) => /-(columns?|pillar)$|-ribbed-/.test(name)));
    const replacement = isBlock
      ? geometry('cut-block', () => createMasonry(THREE))
      : geometry(fluted ? 'fluted-column' : 'cut-drum', () => createRoundwork(THREE, fluted));
    finished.add(replacement);
    for (const mesh of batch) mesh.geometry = replacement;
    shaded.add(first.material);
  }
  // A paint may also cover an unrelated custom surface. Never enable
  // vertex colors on it when doing so would alter that surface's palette.
  for (const mesh of meshes) {
    if (!finished.has(mesh.geometry)) shaded.delete(mesh.material);
  }
  for (const material of shaded) material.vertexColors = true;
}

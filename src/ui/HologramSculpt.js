import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

const origin = [0, 0, 0];
export const up = [0, 1, 0];
const right = [1, 0, 0];
const full = Math.PI * 2;
const interpolated = new WeakSet();

export function frame(position, rotation) {
  return new Matrix4().makeRotationFromEuler(new Euler(...rotation)).setPosition(...position);
}

export function between(a, b) {
  return (t, ...args) => [...a.map((p, i) => p + (b[i] - p) * t), ...args];
}

// Cubic midpoints with tangents clamped at local extrema. A tiny tip or a
// joint crease must not overshoot its neighbouring radius after subdivision.
export function soften(rows) {
  const slope = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b);
  const sections = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1], p = rows[i - 1] ?? a, q = rows[i + 2] ?? b;
    const middle = [];
    for (let j = 0; j < 5; j++) {
      const start = a[j] ?? a[3], end = b[j] ?? b[3], delta = end - start;
      const incoming = start - (p[j] ?? p[3]), outgoing = (q[j] ?? q[3]) - end;
      middle.push((start + end) / 2 + (slope(incoming, delta) - slope(delta, outgoing)) / 8);
    }
    if (typeof a[5] === 'string' || typeof b[5] === 'string') middle.push(b[5] ?? 1);
    else middle.push(((a[5] ?? 1) + (b[5] ?? 1)) / 2);
    sections.push(a, middle);
  }
  sections.push(rows.at(-1));
  interpolated.add(sections);
  return sections;
}

function paint(colors, albedo, strength = 1) {
  colors.push(Math.min(1, albedo.r * strength), Math.min(1, albedo.g * strength), Math.min(1, albedo.b * strength));
}

// Indexed rows with a welded seam. The renderer expands the finished parts
// into the usual material batches, preserving normals and the pose joint.
function connect(indices, row, columns, loop) {
  const offset = (row - 1) * columns;
  for (let col = 0; col < columns - Number(!loop); col++) {
    const a = offset + col, b = offset + (col + 1) % columns;
    indices.push(a, b, a + columns, b, b + columns, a + columns);
  }
}

/** Author a group in local coordinates (for instance around a blade's hilt).
 * The parent transform is baked in before the existing rig sees the part. */
export function sculptor({ part }, matrix) {
  function emit(name, material, tint, points, colors, indices, sweep) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    if (sweep) geometry.userData.lodSweep = sweep;
    geometry.computeVertexNormals();
    if (matrix) geometry.applyMatrix4(matrix);
    part(name, geometry, material, origin, undefined, undefined, tint);
  }

  // Rows specify centre XYZ, half-width, half-depth and optional albedo
  // multiplier or swatch. Parallel transport keeps thin curved locks, fingers
  // and sleeves aligned. Fixed axes are useful on helmets and breastplates.
  function sweep(name, material, tint, rows, radial = 8, {
    axis = right, fixed, shape, phase = 0, cap = true, preserve = false
  } = {}) {
    const points = [], colors = [], indices = [];
    const vertex = new Vector3(), tangent = new Vector3(), width = new Vector3(...axis), front = new Vector3();
    const base = new Color(tint), pigment = new Color(), swatch = new Color();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], [, , , w, d = w, shade = 1] = row;
      const prev = rows[Math.max(0, i - 1)], next = rows[Math.min(i + 1, rows.length - 1)];
      if (fixed) tangent.fromArray(fixed).normalize();
      else tangent.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      if (Math.abs(tangent.dot(width)) > .99) width.set(0, Math.abs(tangent.y) < .9 ? 1 : 0, Math.abs(tangent.y) < .9 ? 0 : 1);
      front.crossVectors(width, tangent).normalize();
      width.crossVectors(tangent, front).normalize();
      if (typeof shade === 'string') pigment.set(shade);
      else pigment.copy(base).multiplyScalar(shade);
      for (let j = 0; j < radial; j++) {
        const angle = j * full / radial + phase;
        vertex.fromArray(row).addScaledVector(width, w * Math.sin(angle)).addScaledVector(front, d * Math.cos(angle));
        const ao = shape?.(vertex, angle, i, j);
        points.push(vertex.x, vertex.y, vertex.z);
        if (typeof ao === 'string') paint(colors, swatch.set(ao));
        else paint(colors, pigment, ao);
      }
      if (i) connect(indices, i, radial, true);
    }
    if (cap) {
      for (const i of [0, rows.length - 1]) {
        const center = points.length / 3, start = i * radial;
        // The contour can include a flared lip. Use its centroid to close it.
        vertex.set(0, 0, 0);
        for (let j = 0; j < radial; j++) {
          const a = start + j, b = start + (j + 1) % radial;
          vertex.x += points[a * 3];
          vertex.y += points[a * 3 + 1];
          vertex.z += points[a * 3 + 2];
          if (i) indices.push(center, a, b);
          else indices.push(center, b, a);
        }
        points.push(vertex.x / radial, vertex.y / radial, vertex.z / radial);
        colors.push(colors[start * 3], colors[start * 3 + 1], colors[start * 3 + 2]);
      }
    }
    // The small-screen index can drop interpolated midpoints. Keep the
    // entire ring on angular bevels and narrow painted specular ridges.
    emit(name, material, tint, points, colors, indices,
      !preserve && { radial, rows: rows.length, cap, interpolated: interpolated.has(rows) });
  }

  function stack(name, material, tint, rows, radial, shape, { preserve } = {}) {
    sweep(name, material, tint, rows, radial, { fixed: up, shape, preserve });
  }

  function stud(name, material, tint, [x, y, z], [w, h, d], radial = 6) {
    stack(name, material, tint, [
      [x, y - h * .9, z, w * .46, d * .46, .54], [x, y, z, w, d],
      [x, y + h * .9, z, w * .46, d * .46, 1.24]
    ], radial);
  }

  // Free-form patches for draped cloth, inset linework and open shell edges.
  function surface(name, material, tint, horizontal, vertical, sample) {
    const points = [], colors = [], indices = [], base = new Color(tint), pigment = new Color();
    for (let row = 0; row <= vertical; row++) {
      for (let col = 0; col <= horizontal; col++) {
        const [x, y, z, shade = 1] = sample(col / horizontal, row / vertical, col, row);
        points.push(x, y, z);
        if (typeof shade === 'string') paint(colors, pigment.set(shade));
        else paint(colors, base, shade);
      }
      if (row) connect(indices, row, horizontal + 1, false);
    }
    emit(name, material, tint, points, colors, indices);
  }

  return { sweep, stack, stud, surface };
}

// Combine parts with one transform and material into a single draw.
// The small projections need neither skin weights nor UV coordinates.
export function parts(painted = false) {
  const points = [], indices = [], colors = [];
  function part(name, geometry) {
    const start = points.length / 3;
    points.push(...geometry.attributes.position.array);
    if (painted) colors.push(...geometry.attributes.color.array);
    for (const index of geometry.index.array) indices.push(index + start);
    geometry.dispose();
  }
  function merge() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    if (painted) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return { part, merge };
}

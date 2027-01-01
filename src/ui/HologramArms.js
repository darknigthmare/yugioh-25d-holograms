import { ExtrudeGeometry, Path, Shape } from 'three';
import { parts, sculptor, soften, up } from './HologramSculpt.js';

const { sin } = Math;
const steel = '#e0ead9', brass = '#ffc968', ivory = '#e5ebda';
const grey = '#405650', pewter = '#849e8a', enamel = '#081630', emerald = '#439b45';
const sides = [-1, 1];

// Share the contours of the local model and its travelling projection.
export function celticSword(hilt) {
  hilt.stack('sword-grip', 'dark', '#7b3624', [
    [0, -.289, 0, .048], [0, -.2, 0, .054], [0, -.157, 0, .048],
    [0, .163, 0, .044], [0, .235, 0, .059]
  ], 8);
  hilt.stack('sword-celtic-pommel', 'accent', brass, [
    [0, -.362, 0, .034, .03, .41], [0, -.305, 0, .082, .071, 1.33],
    [0, -.261, 0, .071, .059, .81], [0, -.232, 0, .049, .043, .61]
  ]);
  hilt.sweep('sword-celtic-ivory-guard', 'accent', steel, [
    [-.234, .318, 0, .017, .012], [-.207, .263, 0, .038, .044],
    [-.147, .238, 0, .036, .036], [-.087, .231, 0, .047, .046],
    [0, .225, 0, .069, .062], [.087, .231, 0, .047, .046],
    [.147, .238, 0, .036, .036], [.207, .263, 0, .038, .044], [.234, .318, 0, .017, .012]
  ], 6, { axis: up });
  hilt.stud('sword-celtic-gem', 'accent', '#ce2532', [0, .229, .062], [.043, .052, .017]);
  hilt.stack('sword-blade', 'accent', '#dbf0ff', [
    [0, .248, 0, .078, .019, '#699789'], [0, .385, 0, .088, .023],
    [0, 1.446, 0, .055, .016, 1.18], [0, 1.704, 0, .003, .003]
  ], 8, (p, a, i, j) => {
    if (j % 2 !== 0) { p.z *= .71; p.x *= 1.24; }
    return j % 4 === 1 ? .57 : j % 4 === 0 ? .81 : 1.24;
  });
}

export function beaverSword({ sweep, stack, stud }, small = false) {
  const smooth = small ? rows => rows : soften;
  stack('sword-beaver-grip', 'dark', grey, [
    [0, -.361, 0, .068, .069, .51], [0, -.312, 0, .132, .132, pewter],
    [0, -.261, 0, .103, .101], [0, .351, 0, .101, .097], [0, .437, 0, .136, .097, .54]
  ], 10);
  sweep('sword-beaver-greenish-crossguard', 'accent', pewter, smooth([
    [-.456, .343, 0, .031], [-.421, .347, 0, .093], [-.343, .342, 0, .061],
    [0, .36, 0, .086, .11, 1.2], [.338, .342, 0, .063], [.413, .347, 0, .091], [.447, .344, 0, .031]
  ]), small ? 6 : 10, { axis: up });
  stack('sword-beaver-hilt', 'accent', grey, [
    [0, .298, 0, .171, .078, .41], [0, .369, 0, .242, .101],
    [0, .536, 0, .227, .121, 1.26], [0, .587, 0, .202, .106, pewter]
  ], 10);
  const jewel = (name, batch, color, size, z) => sweep('sword-beaver-' + name, batch, color, [
    [0, .364, z - .054, size * .881, size * .881, .37], [0, .364, z, size],
    [0, .364, z + .036, size * .86, size * .86, 1.31], [0, .364, z + .055, size * .54, size * .54],
    [0, .364, z + .067, size * .29, size * .29, .79], [0, .364, z + .071, size * .084, size * .084, .66]
  ], small ? 7 : 16, { axis: up, shape: (p, a) => 1 + .26 * sin(a) });
  jewel('hilt-gem-rim', 'accent', pewter, .158, .123);
  jewel('hilt-gem-setting', 'dark', enamel, .129, .151);
  jewel('emerald-hilt-gem', 'eye', emerald, .092, .203);
  stud('sword-beaver-hilt-glint', 'eye', '#c3f6bd', [-.031, .393, .264], [.018, .023, .009], 7);
  stack('sword-beaver-wide-pentagonal-blade', 'accent', '#c2d3ce', [
    [0, .517, 0, .179, .059, grey], [0, .608, 0, .208, .072, .67],
    [0, 1.262, 0, .329, .083, 1.17], [-.008, 1.311, 0, .322, .074, 1.19],
    [-.013, 1.794, 0, .008, .016, ivory]
  ], 12, (p, a) => .87 + .36 * sin(a * 2) + .27 * sin(a) ** 2);
  sweep('sword-beaver-dark-center-groove', 'dark', grey, [
    [0, .56, .069, .016], [0, .69, .076, .012], [0, 1.21, .082, .009],
    [-.006, 1.406, .062, .002]
  ], 6);
}

export function shieldContour() {
  const path = new Shape();
  path.moveTo(-.511, .684);
  path.quadraticCurveTo(.002, .903, .514, .684);
  path.quadraticCurveTo(.692, .189, .436, -.326);
  path.quadraticCurveTo(.301, -.637, 0, -.81);
  path.quadraticCurveTo(-.301, -.637, -.436, -.326);
  path.quadraticCurveTo(-.692, .189, -.511, .684);
  for (const s of sides) {
    const hole = new Path();
    hole.moveTo(s * .111, .224);
    hole.lineTo(s * .414, .289);
    hole.quadraticCurveTo(s * .43, -.104, s * .239, -.34);
    hole.lineTo(s * .133, -.247);
    hole.lineTo(s * .111, .224);
    path.holes.push(hole);
  }
  return path;
}

export const shieldCurve = (x, y) => -.36 * x ** 2 - .111 * y ** 2;

// Keep the grip with the guard and only the cutting edge in the halo.
// Both use the point as their pivot, so the tip drives the contact time.
export function strikeSword(beaver) {
  const blade = parts(), guard = parts(true);
  const local = sculptor({ part(name, geometry) {
    (name.includes('blade') ? blade : guard).part(name, geometry);
  } });
  if (beaver) beaverSword(local, true);
  else celticSword(local);
  const tip = beaver ? 1.794 : 1.704;
  return { blade: blade.merge().translate(0, -tip, 0), guard: guard.merge().translate(0, -tip, 0) };
}

export function strikeShield() {
  const body = new ExtrudeGeometry(shieldContour(), {
    depth: .097, bevelEnabled: true, bevelSize: .024, bevelThickness: .022, bevelSegments: 1, curveSegments: 3
  });
  const { position } = body.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, position.getZ(i) + shieldCurve(position.getX(i), position.getY(i)));
  }
  body.computeVertexNormals();
  const rim = parts();
  const { sweep, stud } = sculptor(rim);
  const at = (x, y) => [x, y, .122 + shieldCurve(x, y)];
  sweep('brow', 'accent', grey, [
    [-.41, .553, .004], [-.273, .607, .043], [-.091, .608, .069],
    [.181, .561, .071], [.326, .512, .036], [.421, .493, .006]
  ].map(([x, y, r]) => [...at(x, y), r, r * .37]), 6, { axis: up });
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const p = at(s * (.209 + .153 * i), .414 - .027 * i);
      sweep('inset', 'accent', ivory, [
        [...p, .047, .044], [p[0] + .026, p[1] + .081, p[2] + .093, .003]
      ], 6);
    }
  }
  for (let i = 0; i < 3; i++) stud('pin', 'accent', pewter, at(0, -.252 - .166 * i), [.057, .061, .044]);
  return { body, boss: rim.merge() };
}

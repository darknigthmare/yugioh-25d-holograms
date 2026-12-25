import * as THREE from 'three';
import { buildWildlife } from './HologramWildlife.js';
import { buildCreatureVariant } from './HologramCreatureVariants.js';

// Closed elliptical sections on a transported frame. Curved limbs, quills,
// leaves and fins share this topology. The radial seam uses the same indices
// so normals stay smooth and neither side opens under the pose shader.
export function loft(rows, tint, { radial = 8, steps = (rows.length - 1) * 2, axis = [1, 0, 0], tip = tint, ventral, ventralAxis } = {}) {
  const curve = new THREE.CatmullRomCurve3(rows.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const positions = [], uv = [], indices = [], colors = [];
  const center = new THREE.Vector3(), tangent = new THREE.Vector3();
  const width = new THREE.Vector3(...axis).normalize(), depth = new THREE.Vector3();
  const vertex = new THREE.Vector3(), base = new THREE.Color(tint), end = new THREE.Color(tip), color = new THREE.Color();
  const belly = ventral && new THREE.Color(ventral);
  const facing = ventralAxis && new THREE.Vector3(...ventralAxis).normalize();
  for (let row = 0; row <= steps; row++) {
    const t = row / steps;
    curve.getPoint(t, center);
    curve.getTangent(t, tangent);
    if (Math.abs(width.dot(tangent)) > .99) width.set(0, Math.abs(tangent.y) < .91 ? 1 : 0, Math.abs(tangent.y) < .91 ? 0 : 1);
    depth.crossVectors(tangent, width).normalize();
    width.crossVectors(depth, tangent).normalize();
    const u = t * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(u));
    const w = THREE.MathUtils.lerp(rows[i][3], rows[i + 1][3], u - i);
    const d = THREE.MathUtils.lerp(rows[i][4] ?? rows[i][3], rows[i + 1][4] ?? rows[i + 1][3], u - i);
    for (let j = 0; j < radial; j++) {
      const a = j * Math.PI * 2 / radial;
      vertex.copy(center).addScaledVector(width, w * Math.cos(a)).addScaledVector(depth, d * Math.sin(a));
      positions.push(vertex.x, vertex.y, vertex.z);
      color.copy(base).lerp(end, t * t).multiplyScalar(.84 + .16 * Math.abs(Math.sin(a)));
      // A continuous stripe follows the coil, including its tightest bends.
      if (belly) {
        // A biped's tail bends sideways, but its chest stays forward-facing.
        const side = facing ? width.dot(facing) * Math.cos(a) + depth.dot(facing) * Math.sin(a) : Math.cos(a);
        color.lerp(belly, THREE.MathUtils.smoothstep(side, .7, .945));
      }
      colors.push(color.r, color.g, color.b);
      uv.push(j / radial, t);
      if (row === steps) continue;
      const p = row * radial + j, q = row * radial + (j + 1) % radial;
      indices.push(p, q, p + radial, q, q + radial, p + radial);
    }
  }
  for (const row of [0, steps]) {
    const c = positions.length / 3, shade = row ? end : base;
    positions.push(...rows[row ? rows.length - 1 : 0].slice(0, 3));
    colors.push(shade.r, shade.g, shade.b);
    uv.push(.5, row ? 1 : 0);
    for (let j = 0; j < radial; j++) {
      const p = row * radial + j, q = row * radial + (j + 1) % radial;
      if (row) indices.push(c, p, q);
      else indices.push(c, q, p);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const sides = [-1, 1];
const ink = '#17233e', ivory = '#fff1cf', amber = '#f5ae47', jade = '#297b73';

export function buildCreatureAnatomy(profile, tools) {
  const { part, sphere, rod } = tools;
  if ((!profile.id.startsWith('generic-') && !profile.wildlifeGroup) || !profile.anatomy) return false;
  const accent = profile.accent;
  const sculpt = (name, rows, color, options, material = 'body') =>
    part(name, loft(rows, color, options), material, [0, 0, 0]);
  // Broad axis perpendicular to the quill in the frontal projection.
  function plume(name, a, b, c, radius, tint, tip, material = 'body') {
    const dx = c[0] - a[0], dy = c[1] - a[1];
    const point = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
    sculpt(name, [[...a, radius * .16, .023], [...point(a, b, .68), radius * .9, .04],
      [...b, radius, .048], [...point(b, c, .65), radius * .63, .027], [...c, .011, .009]],
    tint, { axis: [-dy, dx, 0], steps: 6, radial: 6, tip }, material);
  }
  function eye(side, x, y, z, size, iris = amber) {
    const at = (dx, dy, dz) => [side * (x + dx * size), y + dy * size, z + dz * size];
    const scale = (a, b, c) => [a * size, b * size, c * size];
    sphere('socket-' + side, 'dark', at(0, 0, 0), scale(1.16, 1.12, .68), 1, ink);
    sphere('iris-' + side, 'eye', at(.08, 0, .32), scale(.91, .89, .52), 1, iris);
    sphere('pupil-' + side, 'dark', at(.12, 0, .72), scale(.37, .65, .24), 0, '#080c21');
    sphere('catchlight-' + side, 'eye', at(-.08, .39, .91), scale(.21, .21, .12), 0, '#ffffff');
  }
  if (profile.wildlifeGroup) return buildWildlife(profile, { ...tools, sculpt, plume, eye });
  function paws(reptile) {
    for (const s of sides) for (const front of [true, false]) {
      const key = (front ? 'fore-' : 'hind-') + s;
      const z = front ? .57 : -.58;
      const stride = s * (front ? .16 : -.15);
      const x = s * (reptile ? .84 : .42);
      const toe = z + stride + .12;
      const root = reptile ? .95 : 1.45;
      const bend = front ? -.16 : .25;
      sculpt(key + '-leg', [[s * .29, root, z, .225], [x, root * .72, z + bend, front ? .17 : .25],
        [x * 1.18, root * .46, z - bend * .6, .13], [x, .24, toe, .09]], reptile ? jade : '#50394b',
      { radial: 10, steps: 9, tip: reptile ? accent : '#f0c283' });
      sphere(key + '-paw', 'body', [x, .225, toe + .085], [.18, .125, .2], 1, reptile ? '#46937f' : ivory);
      for (let j = -1; j <= 1; j++) {
        const px = x + j * .093;
        sculpt(key + '-toe-' + j, [[px, .23, toe + .14, .054], [px + j * .018, .206, toe + .255, .052],
          [px + j * .04, .126, toe + .324 - Math.abs(j) * .04, .008]], reptile ? ivory : '#cb8658',
        { steps: 4, radial: 6, tip: reptile ? amber : ink }, 'accent');
      }
    }
  }
  if (profile.anatomy === 'plume-hawk') {
    const navy = '#244966', teal = '#329793';
    sculpt('hawk-keel', [[0, 1.01, -.38, .1], [0, 1.49, -.12, .421, .42], [0, 1.92, .06, .47, .52],
      [0, 2.26, .17, .305], [0, 2.54, .25, .19]], navy, { radial: 16, steps: 14, tip: teal });
    sphere('hawk-brow', 'body', [0, 2.47, .32], [.35, .326, .4], 2, ivory);
    sculpt('hawk-hooked-beak', [[0, 2.43, .57, .167, .13], [0, 2.425, .747, .145, .12],
      [0, 2.38, .91, .066, .079], [0, 2.238, .94, .009]], amber, { tip: '#613c31', radial: 12 }, 'accent');
    for (let i = -2; i <= 2; i++) {
      plume('hawk-fan-' + i, [0, 1.61, -.24], [i * .175, 1.04, -.7], [i * .345, .5 + .078 * Math.abs(i), -1.06],
        .16, navy, accent);
    }
    for (const s of sides) {
      const wing = 'wing-' + s + '-hawk-';
      sculpt(wing + 'shoulder', [[s * .25, 1.85, -.2, .18], [s * .64, 2.13, -.26, .24],
        [s * 1.12, 2.4, -.37, .14], [s * 1.42, 2.67, -.42, .035]], teal, { axis: [0, 1, 0], tip: navy });
      for (let i = 0; i < 9; i++) {
        const u = i / 8, v = 1 - u;
        const root = [s * (.32 + u * .694), 1.89 + u * .51, -.22 - .19 * u];
        const tip = [s * (.72 + .835 * Math.sin(u * 1.94)), 1.03 + u * 1.94, -.85 + u * .3];
        const mid = [s * (.63 + u * .742), 1.53 + u * 1.1, -.4 - .22 * v];
        plume(wing + 'primary-' + i, root, mid, tip, .18, i % 2 ? navy : '#325572', i % 3 ? teal : ivory);
        rod(wing + 'quill-' + i, 'accent', root, [mid[0], mid[1], mid[2] + .049], .018, .009, accent);
        plume(wing + 'covert-' + i, [root[0], root[1], root[2] + .08],
          [s * (.524 + u * .786), 1.91 + u * .6, -.235], [s * (.62 + u * .83), 1.6 + u * .88, -.35],
          .14, teal, i % 2 ? accent : ivory);
      }
      for (let j = 0; j < 3; j++) {
        plume('hawk-bib-' + s + '-' + j, [s * .039, 2.29, .43], [s * (.078 + .11 * j), 2.1, .55 - .058 * j],
          [s * (.08 + j * .15), 1.65 + j * .055, .538 - j * .077], .1, ivory, amber);
        sculpt('hawk-talon-' + s + '-' + j, [[s * .218, 1.29, .07, .044],
          [s * (.14 + .08 * j), 1.18, .31, .044], [s * (.12 + .102 * j), 1.066, .35, .015]], amber, { tip: ink });
      }
      rod('hawk-ankle-' + s, 'accent', [s * .2, 1.56, -.01], [s * .218, 1.29, .08], .09, .075, amber);
      eye(s, .203, 2.5, .62, .085);
      plume('hawk-crest-' + s, [s * .068, 2.66, .42], [s * .22, 2.808, .14], [s * .36, 2.965, -.28], .089, navy, accent);
    }
  } else if (profile.anatomy === 'tufted-lynx') {
    const fur = '#ae653d', shade = '#523346';
    sculpt('lynx-spine', [[0, 1.41, -.98, .12], [0, 1.41, -.61, .48, .47],
      [0, 1.46, -.03, .39, .41], [0, 1.53, .55, .494, .586], [0, 1.74, .864, .332]],
    fur, { radial: 16, steps: 14, tip: ivory });
    paws(false);
    sculpt('lynx-tail', [[0, 1.53, -.78, .13], [.44, 1.62, -1.11, .135],
      [.84, 1.96, -1.17, .11], [1.02, 2.36, -.94, .12], [.831, 2.59, -.76, .089],
      [.622, 2.52, -.799, .016]], fur, { radial: 10, steps: 20, tip: shade });
    sphere('lynx-skull', 'body', [0, 2.136, .739], [.494, .44, .444], 2, fur);
    for (const s of sides) {
      // Ear tufts share the ear pivot while the cheek ruffs stay on the skull.
      const ear = 'wing-' + s + '-lynx-ear-';
      plume(ear + 'shell', [s * .25, 2.284, .646], [s * .371, 2.608, .627],
        [s * .489, 2.922, .504], .197, shade, fur);
      plume(ear + 'inner', [s * .272, 2.302, .704], [s * .38, 2.592, .682],
        [s * .455, 2.836, .594], .113, '#d78874', ivory);
      sculpt(ear + 'tuft', [[s * .462, 2.82, .55, .064], [s * .51, 2.99, .49, .044],
        [s * .63, 3.145, .43, .006]], ink, { tip: accent });
      for (let j = 0; j < 4; j++) {
        plume('lynx-whisker-ruff-' + s + '-' + j, [s * .26, 2.225 - .084 * j, .867],
          [s * .48, 2.131 - .085 * j, .881], [s * (.78 - j * .048), 2.18 - .173 * j, .68],
          .136, ivory, j % 2 ? fur : accent);
        rod('lynx-whisker-' + s + '-' + j, 'accent', [s * .17, 2.01, 1.23],
          [s * (.737 - .04 * j), 2.09 - j * .071, 1.21 + .044 * j], .012, .003, ivory);
      }
      eye(s, .216, 2.222, 1.098, .108, accent);
      sphere('lynx-muzzle-' + s, 'body', [s * .106, 2.002, 1.106], [.161, .133, .168], 1, ivory);
      for (let i = 0; i < 3; i++) {
        plume('lynx-forehead-' + s + '-' + i, [s * (.05 + i * .058), 2.502, .851],
          [s * (.07 + i * .078), 2.443, .991 - .03 * i], [s * (.078 + i * .111), 2.319 + .036 * i, 1.14 - .054 * i],
          .043, shade, ink);
      }
    }
    sphere('lynx-nose', 'dark', [0, 2.079, 1.255], [.118, .071, .052], 1, ink);
    sphere('lynx-chin', 'body', [0, 1.89, 1.1], [.18, .081, .12], 1, ivory);
  } else if (profile.anatomy === 'lantern-bloom') {
    const coral = '#ee6072', wine = '#7b304f';
    sculpt('stem', [[0, .17, 0, .26], [-.18, .66, -.075, .14], [.18, 1.28, -.06, .116],
      [0, 1.83, .01, .144], [0, 2.18, .095, .257]], jade, { radial: 12, steps: 17, tip: '#abd96f' });
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      const root = (r, y, turn, w) => [Math.sin(a + turn) * r, y, Math.cos(a + turn) * r, w];
      sculpt('root-' + i, [root(.035, .45, 0, .125), root(.31, .289, .22, .123),
        root(.64, .206, .05, .077), root(.84, .139, -.286, .009)], jade, { tip: accent });
    }
    for (const s of sides) {
      for (let j = 0; j < 2; j++) {
        const leaf = 'pincer-leaf-' + s + '-' + j;
        const start = [s * .06, 1.52, .019];
        const bend = [s * (.694 + .148 * j), .95 + .42 * j, -.036 - .209 * j];
        const tip = [s * (1.1 + .45 * j), .54 + .985 * j, .33 - .52 * j];
        plume(leaf, start, bend, tip, .253, jade, '#a9df76');
        sculpt(leaf + '-vein', [[...start, .036], [bend[0], bend[1], bend[2] + .049, .024],
          [...tip, .011]], ivory, { radial: 6, tip: accent }, 'accent');
      }
    }
    // The flower faces slightly upwards, exposing both tiers from the board camera.
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 10; i++) {
      const a = (i + .5 * layer) * Math.PI / 5, radius = 1 - .25 * layer;
      const petal = (r, forward) => [Math.sin(a) * r * radius, 2.25 + Math.cos(a) * r * radius,
        .075 + forward + .113 * layer - .21 * Math.cos(a) * r];
      const name = 'corolla-' + layer + '-' + i;
      plume(name, petal(.08, -.045), petal(.62, .037), petal(1.07, .261), .234,
        layer ? coral : wine, layer ? ivory : '#ff8192');
      if (layer) sphere(name + '-pollen', 'eye', petal(.39, .288), [.045, .045, .045], 0, amber);
    }
    sphere('nectar', 'accent', [0, 2.25, .262], [.41, .398, .226], 2, amber);
    sphere('seed', 'body', [0, 2.25, .384], [.339, .329, .209], 2, wine);
    for (const s of sides) eye(s, .144, 2.308, .565, .097, ivory);
  } else if (profile.anatomy === 'bell-jelly') {
    const violet = '#634797', cyan = '#84e8ea';
    // An independently lit core is visible through the additive outer bell.
    sculpt('bell-core', [[0, 1.877, 0, .51], [0, 2.04, 0, .71], [0, 2.53, 0, .628],
      [0, 2.794, 0, .26], [0, 2.846, 0, .019]], violet, { radial: 22, steps: 14, tip: accent });
    sculpt('bell-glass', [[0, 1.871, 0, 1.037], [0, 2.28, 0, .858], [0, 2.71, 0, .718],
      [0, 2.941, 0, .44], [0, 3.014, 0, .053]], '#3956a2', { radial: 24, steps: 16, tip: cyan }, 'glow');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const radial = (r, y, offset, ...width) => [r * Math.sin(a + offset), y, r * Math.cos(a + offset), ...width];
      const y = 1.917 + .054 * (i % 2);
      sphere('lappet-' + i, 'accent', radial(.829, y, 0), [.235, .169, .23], 1, i % 2 ? violet : accent);
      sculpt('jelly-thread-' + i, [radial(.791, y, 0, .056), radial(.854, 1.5, .18, .047),
        radial(.636, 1.083, .27, .03), radial(.713, .714, -.167, .026),
        radial(.474, .275 + (i % 3) * .131, .15, .009)], accent, { radial: 6, steps: 14, tip: cyan });
      if (i % 2) sculpt('jelly-meridian-' + i, [radial(.07, 3.008, 0, .019), radial(.582, 2.863, .1, .026),
        radial(.792, 2.477, .12, .018), radial(1.02, 1.913, 0, .013)], cyan, { radial: 6, steps: 8 }, 'glow');
    }
    for (const s of sides) {
      eye(s, .262, 2.272, .642, .145, ivory);
      sculpt('pincer-ribbon-' + s, [[s * .4, 1.99, .11, .11], [s * .977, 1.651, .25, .151],
        [s * 1.36, 1.241, .18, .197, .06], [s * 1.175, .818, -.086, .106, .051],
        [s * 1.36, .533, .029, .008]], violet, { steps: 18, axis: [0, 1, 0], tip: cyan });
    }
  } else if (profile.anatomy === 'sail-fish') {
    const blue = '#285994', sky = '#4abcd4';
    sculpt('fish-flank', [[1.116, 1.645, -.985, .094, .135], [.68, 1.602, -.781, .204, .303],
      [.152, 1.728, -.241, .437, .682], [0, 1.811, .379, .521, .643],
      [-.083, 1.812, .963, .322, .339], [-.101, 1.729, 1.165, .078, .074]],
    blue, { radial: 18, steps: 20, tip: sky });
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      plume('dorsal-ray-' + i, [.12 + u * .404, 2.08 - .254 * u, .166 - u * .7],
        [.124 + u * .522, 2.67 - .51 * u, -.091 - .66 * u],
        [.267 + u * .683, 3.093 - .932 * u, -.36 - .628 * u], .129, blue, i % 2 ? amber : ivory);
      plume('tail-fork-' + i, [1.06, 1.655, -.952], [1.36, 1.613 + (u - .5) * .836, -1.012],
        [1.45 + .099 * Math.abs(2 * u - 1), .784 + 1.673 * u, -.803], .131, sky, i % 2 ? amber : ivory);
    }
    for (const s of sides) {
      eye(s, .275 - .071 * s, 1.97, .947, .131);
      sculpt('gill-' + s, [[-.03 + s * .344, 2.253, .61, .022], [-.043 + s * .49, 1.824, .667, .041],
        [-.033 + s * .299, 1.377, .599, .013]], ivory, { steps: 12, tip: amber }, 'accent');
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        plume('wing-' + s + '-pectoral-' + i, [s * .301, 1.915, -.035],
          [s * (.646 + .235 * u), 1.523 + .284 * u, .18 - .535 * u],
          [s * (.764 + .683 * u), .834 + 1.003 * u, .5 - .773 * u], .133, blue, i % 2 ? sky : accent);
      }
      for (let i = 0; i < 4; i++) {
        const t = i / 4;
        sphere('fish-pearl-' + s + '-' + i, 'accent', [-.043 + s * (.387 + .144 * t), 2.083, .709 - .468 * t],
          [.05, .05, .05], 0, amber);
      }
    }
    sphere('lip', 'accent', [-.109, 1.714, 1.126], [.185, .078, .073], 1, amber);
  } else if (profile.anatomy === 'reef-serpent') {
    const blue = '#235784', scale = '#3aaea8';
    sculpt('reef-coil', [[-1.423, 1.372, -.582, .022], [-1.196, .548, -.489, .116],
      [-.44, .359, .187, .209], [.582, .417, .273, .284], [.89, .987, -.177, .322],
      [.403, 1.459, -.49, .374], [-.254, 1.747, -.414, .312],
      [-.382, 2.375, .028, .35], [-.041, 2.844, .318, .363]], blue,
    { radial: 16, steps: 44, axis: [0, 0, 1], tip: scale, ventral: amber });
    sphere('reef-skull', 'body', [0, 2.995, .56], [.49, .393, .543], 2, scale);
    sculpt('reef-snout', [[0, 3.073, .642, .43, .253], [0, 3.018, .996, .35, .181],
      [0, 3.016, 1.239, .253, .14], [0, 3.046, 1.318, .091, .082]], scale, { radial: 12, tip: blue });
    sphere('jaw-reef-lower', 'accent', [0, 2.807, .942], [.32, .113, .357], 2, ivory);
    for (const s of sides) {
      eye(s, .31, 3.125, .926, .1);
      sculpt('reef-fang-' + s, [[s * .254, 2.964, 1.146, .059], [s * .256, 2.85, 1.169, .041],
        [s * .229, 2.723, 1.136, .011]], ivory, { tip: amber }, 'accent');
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        plume('wing-' + s + '-reef-crest-' + i, [-.246 + s * .143, 2.287 + .402 * t, .131],
          [-.112 + s * .603, 2.064 + .801 * t, -.061], [s * (1.178 - .195 * t), 1.75 + 1.559 * t, -.363],
          .204, blue, i % 2 ? accent : amber);
      }
      for (let i = 0; i < 4; i++) {
        plume('reef-spur-' + s + '-' + i, [-1.231, .72, -.517], [-1.194 + s * .172, 1.047, -.521],
          [-1.31 + s * (.066 + .067 * i), 1.643 - .189 * i, -.482], .073, scale, amber);
      }
    }
  } else if (profile.anatomy === 'prism-moth') {
    const midnight = '#413772', lilac = '#bc83d4', ice = '#76dedc';
    sculpt('moth-abdomen', [[0, .604, -.284, .031], [0, 1.224, -.13, .24],
      [0, 1.748, 0, .164], [0, 2.037, .054, .31], [0, 2.391, .127, .147]],
    midnight, { steps: 16, radial: 14, tip: lilac });
    sphere('moth-mask', 'body', [0, 2.442, .196], [.363, .331, .314], 2, ivory);
    for (let i = 0; i < 5; i++) {
      sphere('moth-gem-' + i, 'accent', [0, .934 + .248 * i, .008 + .067 * i],
        [.099, .122, .106], 1, i % 2 ? amber : accent);
    }
    for (const s of sides) {
      eye(s, .151, 2.485, .448, .106, ice);
      sculpt('feelers-' + s, [[s * .137, 2.62, .185, .043], [s * .268, 3.044, .141, .032],
        [s * .54, 3.196, .163, .025], [s * .637, 3.073, .253, .022], [s * .564, 2.98, .287, .017]],
      midnight, { steps: 15, tip: amber });
      sphere('spark-' + s, 'eye', [s * .564, 2.98, .287], [.064, .064, .064], 0, accent);
      const upper = 'wing-' + s + '-prism-', lower = 'pincer-prism-' + s + '-';
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        const span = .697 + .842 * Math.sin(1.58 * u);
        const root = [s * .198, 2.173, -.106];
        const middle = [s * span * .618, 2.476 - .642 * u, -.174];
        const end = [s * span, 3.437 - 1.511 * u * u, -.52];
        plume(upper + 'ray-' + i, root, middle, end, .215, midnight, i % 2 ? lilac : ice);
        sculpt(upper + 'line-' + i, [[...root, .021], [middle[0], middle[1], middle[2] + .053, .014],
          [...end, .007]], ivory, { steps: 5, radial: 6, tip: accent }, 'glow');
        plume(lower + 'ray-' + i, [s * .19, 1.956, .052], [s * (.474 + .387 * u), 1.264 + .442 * u, -.126],
          [s * (.302 + 1.248 * Math.sin(u * 1.437)), .463 + 1.184 * u, -.259],
          .188, lilac, i % 2 ? midnight : accent);
      }
      for (const [key, x, y] of [[upper, .889, 2.524], [lower, .883, 1.313]]) {
        sphere(key + 'border', 'dark', [s * x, y, -.143], [.181, .221, .067], 1, midnight);
        sphere(key + 'ocellus', 'accent', [s * x, y, -.089], [.13, .155, .046], 1, ice);
        sphere(key + 'core', 'eye', [s * x, y, -.039], [.063, .089, .018], 0, accent);
      }
    }
  } else if (profile.anatomy === 'frilled-lizard') {
    const lime = '#8cc759', orange = '#d4623e';
    paws(true);
    sculpt('lizard-back', [[0, .954, -.894, .241], [0, .918, -.551, .392, .353],
      [0, .979, .066, .45, .422], [0, 1.187, .412, .376], [0, 1.599, .539, .325],
      [0, 1.97, .64, .352]], jade, { steps: 17, radial: 14, tip: lime });
    sculpt('lizard-tail', [[0, .982, -.823, .29], [.303, .754, -1.094, .221], [1.14, .817, -1.14, .153],
      [1.473, 1.457, -.908, .101], [1.106, 1.674, -.803, .067], [.973, 1.428, -.667, .013]],
    jade, { steps: 23, radial: 10, tip: orange });
    sphere('lizard-skull', 'body', [0, 2.055, .685], [.531, .407, .472], 2, lime);
    sphere('lizard-chin', 'accent', [0, 1.911, 1.056], [.372, .13, .241], 1, ivory);
    sphere('lizard-snout', 'body', [0, 2.009, 1.067], [.406, .156, .272], 2, lime);
    for (const s of sides) {
      sphere('lizard-orbit-' + s, 'body', [s * .341, 2.267, .826], [.241, .238, .208], 1, jade);
      eye(s, .343, 2.296, .982, .165);
      sphere('nostril-' + s, 'dark', [s * .124, 2.097, 1.272], [.042, .026, .029], 0, ink);
      for (let i = 0; i < 10; i++) {
        const a = -.91 + i * .264;
        const ruff = (r, z) => [s * (.195 + Math.cos(a) * r), 2.006 + Math.sin(a) * r, z];
        const key = 'pincer-frill-' + s + '-' + i;
        plume(key, ruff(.081, .47), ruff(.585, .365), ruff(i % 2 ? 1.009 : 1.114, .102),
          .176, orange, i % 2 ? accent : amber);
        sculpt(key + '-rib', [[...ruff(.145, .48), .024], [...ruff(.585, .417), .018],
          [...ruff(1.083, .102), .009]], jade, { radial: 6, tip: ivory }, 'accent');
      }
    }
  } else return buildCreatureVariant(profile, { ...tools, sculpt, plume, eye });
  return true;
}

import * as THREE from 'three';

// Original symbols for four individual catalogue entries without local art.
// The keys are native passcodes. No card name, external image or state is read.
function motif(id, body, accent, hair, eye, attack) {
  return Object.freeze({ id, anatomy: id, family: 'spirit', body, accent, hair, eye, attack,
    bodyMetalness: .31, accentMetalness: .43, bodyRoughness: .42, accentRoughness: .31 });
}
export const SOLAR_MOTIFS = Object.freeze({
  10000080: motif('solar-brass-astrolabe', '#b16b2f', '#ffcd65', '#204259', '#99fff4', 'stardust'),
  10000090: motif('solar-flamebird', '#d9362a', '#ff9824', '#792537', '#fff3a4', 'dragon-flame'),
  101403030: motif('solar-eclipse', '#41356f', '#ae7ae9', '#151630', '#8eefff', 'dark-magic'),
  10000040: motif('solar-sanctuary', '#ede3ce', '#f3b949', '#1b4960', '#fff6b0', 'faith-light')
});

const { sin, cos, PI } = Math;
const sides = [-1, 1], plane = [0, 0, 0];
const pearl = '#fff5da', aqua = '#47dfde', sun = '#ffa61c', orange = '#ff5f16', blue = '#339ddd';
function circle(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i * 2 * PI / n);
}

// A closed elliptical blade along a quadratic arc. A transported cross-axis
// keeps the short folds visible in silhouette as the wing joint rotates.
function blade(part, key, a, b, c, width, base, tip, material = 'body', depth = .38) {
  const curve = new THREE.QuadraticBezierCurve3(...[a,b,c].map(p => new THREE.Vector3(...p)));
  const edge = new THREE.Vector3(0, 0, 1), across = new THREE.Vector3(), vertex = new THREE.Vector3();
  const start = new THREE.Color(base), end = new THREE.Color(tip);
  const vertices = [], uv = [], colors = [], indices = [];
  const sides = 6, rows = 6;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, p = curve.getPoint(t), tangent = curve.getTangent(t);
    if (Math.abs(tangent.dot(edge)) > .98) edge.set(1, 0, 0);
    across.crossVectors(tangent, edge).normalize();
    edge.crossVectors(across, tangent).normalize();
    const radius = width * (.32 * (1 - t) + .88 * sin(PI * t)) + .006;
    const color = start.clone().lerp(end, t * t);
    for (let j = 0; j < sides; j++) {
      const u = j / sides, angle = u * PI * 2;
      vertex.copy(p).addScaledVector(edge, depth * radius * cos(angle)).addScaledVector(across, radius * sin(angle));
      vertices.push(...vertex.toArray());
      colors.push(...color.clone().multiplyScalar(.73 + .27 * cos(angle)).toArray());
      uv.push(u, t);
      if (i === rows) continue;
      const x = i * sides + j, y = i * sides + (j + 1) % sides;
      indices.push(x, y, x + sides, y, y + sides, x + sides);
    }
  }
  for (const i of [0, rows]) {
    const center = vertices.length / 3;
    vertices.push(...(i ? c : a)); uv.push(.5, .5);
    colors.push(...(i ? end : start).toArray());
    for (let j = 0; j < sides; j++) {
      const x = i * sides + j, y = i * sides + (j + 1) % sides;
      if (i) indices.push(center, x, y);
      else indices.push(center, y, x);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  part(key, geometry, material, plane);
}

function astrolabe({ body, accent, hair, eye }, { part, sphere, rod, ring, box }) {
  const at = [0, 1.902, 0];
  sphere('astrolabe-closed-enamel-shell', 'dark', at, [.94, .94, .94], 2);
  ring('astrolabe-brass-equator', 'accent', at, .963, undefined, .064);
  ring('astrolabe-outer-limb', 'body', at, 1.305, plane, .079);
  ring('astrolabe-graduated-limb', 'accent', at, 1.204, plane, .023);
  ring('astrolabe-inclined-meridian', 'body', at, 1.099, [.45, .825, 0], .048);
  ring('astrolabe-cross-meridian', 'accent', at, 1.063, [-.4, -.952, 0], .038);
  ring('astrolabe-suspension', 'accent', [0, 3.52, 0], .156, plane, .043);
  rod('astrolabe-suspension-pin', 'body', [0, 3.186, 0], [0, 3.396, 0], .085, .058);
  rod('astrolabe-polar-pivot', 'body', [0, .322, 0], [0, 1.005, 0], .019, .151);
  circle(48, (i, a) => {
    const major = i % 4 === 0;
    box('astrolabe-hour-' + i, major ? 'accent' : 'body',
      [1.245 * sin(a), at[1] + 1.245 * cos(a), .018],
      [major ? .07 : .024, major ? .203 : .104, .084], [0, 0, -a]);
    if (major) {
      rod('astrolabe-spoke-' + i, 'body', [.89*sin(a), at[1]+.89*cos(a), 0],
        [1.255*sin(a), at[1]+1.255*cos(a), 0], .038, .059);
      sphere('astrolabe-stone-' + i, 'eye', [1.281*sin(a), at[1]+1.281*cos(a), .084],
        [.045,.045,.032], 0, i % 3 ? eye : pearl);
    }
  });
  for (const s of sides) {
    const local = (r, a, z) => [r * sin(a), at[1] + r * cos(a), s * z];
    for (let i = 0; i < 4; i++) {
      const y = .194 + .203*i, radius = Math.sqrt(.94*.94 - y*y);
      ring('astrolabe-latitude-' + s + '-' + i, 'body', [0, at[1]+s*y, 0], radius, undefined, .019, accent);
    }
    rod('astrolabe-dial-' + s, 'body', local(0,0,.68), local(0,0,.963), .634, .604, hair);
    ring('astrolabe-dial-inlay-' + s, 'accent', local(0,0,.96), .594, plane, .043);
    ring('astrolabe-dial-inner-' + s, 'body', local(0,0,.973), .428, plane, .015);
    circle(12, (i,a) => {
      const length = i % 3 ? .36 : .55;
      blade(part, 'astrolabe-wind-' + s + '-' + i, local(.123,a,.98), local(.281,a+.109,1.035),
        local(length,a,.992), i % 3 ? .046 : .079, body, accent);
    });
    sphere('astrolabe-cabochon-' + s, 'eye', local(0,0,1.047), [.139,.139,.082], 1);
    ring('astrolabe-cabochon-rim-' + s, 'body', local(0,0,1.044), .152, plane, .033);
    for (let i = 0; i < 2; i++) {
      const a = PI * (.198 + i);
      rod('astrolabe-index-' + s + '-' + i, 'accent', local(.135,a,1.079), local(.556,a,1.052), .041,.009);
    }
  }
}

function flamebird({ body, accent, hair, eye }, { part, sphere, rod, ring }) {
  sphere('flamebird-breast', 'body', [0,1.935,0], [.414,.603,.421], 2);
  sphere('flamebird-gorget', 'accent', [0,2.161,.218], [.343,.469,.274], 1);
  sphere('flamebird-skull', 'body', [0,2.609,.39], [.346,.34,.333], 2);
  blade(part, 'flamebird-hook', [0,2.622,.619], [0,2.686,1.048], [0,2.356,1.003], .121, sun, pearl, 'accent', .86);
  rod('flamebird-bill', 'dark', [0,2.451,.56], [0,2.426,.951], .129,.01);
  for (let i = -2; i <= 2; i++) {
    blade(part, 'flamebird-crown-' + i, [i*.037,2.754,.36], [i*.174,3.162,.334],
      [i*.209,3.622-.121*Math.abs(i),-.156], .109, body, eye);
  }
  for (let i = -4; i <= 4; i++) {
    const dx = i / 4, high = Math.abs(dx);
    blade(part, 'flamebird-train-' + i, [0,1.792,-.197], [dx*1.308,1.01,-.928],
      [dx*.735,.226+.297*high,-.483], .137, i % 2 ? hair : body, accent);
    blade(part, 'flamebird-spark-' + i, [dx*.188,1.492,-.285], [dx*1.141,.974,-.645],
      [dx*.697,.398+.265*high,-.311], .061, orange, eye, 'accent');
  }
  for (const s of sides) {
    const key = 'wing-' + s + '-flamebird-';
    const root = [s*.243,2.209,-.104], elbow = [s*.855,2.486,-.257];
    rod(key + 'shoulder', 'body', root, elbow, .165,.132);
    rod(key + 'wrist', 'body', elbow, [s*1.362,3.199,-.415], .132,.042);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const x = 1.414 + .117*sin(t*PI*1.6) - .392*t*t;
      const y = 3.642 - 2.507*t;
      const a = [s*(.387+.386*(1-t)),2.198+.122*(1-t),-.192];
      const b = [s*(x*.973),2.901-1.126*t,-.686];
      const c = [s*x,y,-.347-.301*t];
      blade(part, key + 'primary-' + i, a, b, c, .147, i%2 ? hair : body, i%2 ? orange : accent);
      blade(part, key + 'quill-' + i, a, [b[0],b[1],b[2]+.096], [c[0],c[1]-.03,c[2]+.046], .035, orange, eye, 'accent');
      if (i < 9) blade(part, key + 'covert-' + i, root, [s*.797,2.356-.297*t,-.138],
        [s*(1.278-.4*t),3.163-1.84*t,-.317], .147, accent, i%2 ? orange : eye);
    }
    sphere('flamebird-socket-' + s, 'dark', [s*.161,2.672,.646], [.122,.095,.061], 0);
    sphere('flamebird-iris-' + s, 'eye', [s*.163,2.678,.687], [.074,.056,.044], 0);
    sphere('flamebird-pupil-' + s, 'dark', [s*.151,2.673,.723], [.027,.043,.021], 0);
    blade(part, 'flamebird-brow-' + s, [0,2.688,.746], [s*.217,2.822,.674], [s*.421,2.866,.357], .054, accent, eye);
    for (let i = 0; i < 5; i++) {
      blade(part, 'flamebird-bib-' + s + '-' + i, [s*.12,2.359-i*.118,.391],
        [s*.268,2.171-i*.099,.461], [s*(.378-.076*i),1.962-i*.116,.336], .119, orange, i%2 ? eye : accent);
    }
    rod('flamebird-hock-' + s, 'body', [s*.216,1.673,.019], [s*.343,1.283,.253], .108,.076);
    for (let i = -1; i <= 1; i++) blade(part, 'flamebird-toe-' + s + '-' + i,
      [s*.343,1.292,.244], [s*.332+i*.135,1.223,.571], [s*.329+i*.157,1.049,.513], .053, accent, hair, 'accent', .811);
  }
  ring('flamebird-heat', 'glow', [0,.391,-.201], .847, undefined, .023);
}

function eclipse({ body, accent, hair, eye }, { part, sphere, ring, rod }) {
  const core = [0,2.094,.046];
  sphere('eclipse-lunar-shadow', 'dark', core, [.646,.646,.637], 2, '#0b1026');
  ring('eclipse-corona', 'eye', [-.081,2.137,.031], .659, plane, .071, pearl);
  ring('eclipse-interference', 'glow', [0,2.094,0], .764, plane, .048, eye);
  ring('eclipse-polar-orbit', 'accent', core, .933, [1.397,0,.287], .025);
  circle(20, (i,a) => {
    const at = (r, b, z) => [r*sin(b),2.094+r*cos(b),z];
    blade(part, 'eclipse-ray-' + i, at(.571,a,-.116), at(.762,a+.132,-.115),
      at(i%2 ? .868 : 1.035,a+.168,-.206), .064, body, accent);
    sphere('eclipse-corona-bead-' + i, 'eye', at(.778,a,.023), [.029,.029,.028], 0, i%2 ? aqua : pearl);
  });
  for (const s of sides) {
    const name = 'wing-' + s + '-eclipse-';
    const root = [s*.274,2.258,-.21];
    rod(name + 'shoulder', 'body', root, [s*.814,2.847,-.266], .14,.09);
    blade(part, name + 'leading-horn', root, [s*1.303,3.383,-.363],
      [s*.861,3.908,-.632], .187, hair, accent);
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const x = 1.126 + .426*sin(PI*t) - .243*t, y = 3.701-2.931*t;
      const a = [s*(.363+.157*(1-t)),2.308+.193*(1-t),-.376];
      const b = [s*(1.023+.297*sin(t*PI)),2.764-1.361*t,-.512];
      const c = [s*x,y,-.317-.382*t];
      blade(part, name + 'veil-' + i, a, b, c, .181, i%2 ? '#202953' : hair, body);
      blade(part, name + 'filigree-' + i, a, [b[0],b[1],b[2]+.177], [c[0],c[1],c[2]+.033],
        .034, body, i%2 ? accent : blue, 'accent');
      if (i % 2 === 0) blade(part, name + 'thorn-' + i,
        [s*.664,2.257,-.321], [s*.963,2.461-.857*t,-.077],
        [s*(x-.123),y-.098,-.238], .13, hair, accent);
    }
    blade(part, 'eclipse-arc-' + s, [s*.57,1.867,.016], [s*.743,1.139,.138], [s*.161,.429,.052], .095, body, accent);
    for (let i = 0; i < 3; i++) {
      const x = s * (.219+.073*i);
      rod('eclipse-chain-' + s + '-' + i, 'accent', [x,1.772,-.043], [x,.713+i*.128,-.043], .015);
      part('eclipse-pendant-' + s + '-' + i, new THREE.OctahedronGeometry(.114), 'body',
        [x,.698+i*.128,-.043], [.581,1.236,.604], plane, accent);
    }
  }
  rod('eclipse-axis', 'body', [0,1.614,0], [0,.63,0], .056,.025);
  part('eclipse-prism', new THREE.OctahedronGeometry(.298), 'accent', [0,.568,0], [.612,1.239,.666], plane, eye);
  ring('eclipse-lock', 'body', [0,.634,0], .217, plane, .029, accent);
}

function sanctuary({ body, accent, hair, eye }, { part, sphere, box, rod, ring }) {
  for (let i = 0; i < 4; i++) {
    const y = .245+.147*i;
    box('sanctuary-terrace-' + i, 'body', [0,y,0], [2.412-.185*i,.152,1.844-.17*i], plane, i%2 ? body : hair);
    box('sanctuary-gilding-' + i, 'accent', [0,y+.061,0], [2.446-.185*i,.034,1.877-.17*i]);
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = s*(i%2 ? .756 : .469), z = i < 2 ? .471 : -.471;
      const key = 'sanctuary-column-' + s + '-' + i;
      rod(key + 'shaft', 'body', [x,.741,z], [x,2.083,z], .119,.085);
      for (const y of [.858,1.902,2.035]) rod(key + 'collar-' + y, 'accent', [x,y-.042,z], [x,y+.042,z], .137,.134);
      circle(6, (j,a) => {
        const p = (r,y) => [x+r*sin(a),y,z+r*cos(a)];
        rod(key + 'flute-' + j, 'body', p(.118,.897),p(.092,1.869), .014,.011, '#bda982');
      });
    }
    const x = s * 1.097;
    rod('sanctuary-beacon-' + s, 'body', [x,.427,0], [x,1.983,0], .166,.085,hair);
    for (let i = 0; i < 3; i++) rod('sanctuary-band-' + s + '-' + i, 'accent',
      [x,1.636+i*.102,0], [x,1.688+i*.102,0], .116,.113);
    part('sanctuary-fire-' + s, new THREE.OctahedronGeometry(.143), 'eye', [x,2.033,0], [.832,1.694,.832]);
    for (let i = 0; i < 3; i++) {
      blade(part, 'sanctuary-palm-' + s + '-' + i, [x,1.842,0], [s*1.332,1.984+i*.064,.021],
        [s*(1.542-.11*i),2.172+.166*i,0], .058, accent, pearl);
    }
  }
  box('sanctuary-lintel', 'dark', [0,2.139,0], [1.896,.175,1.347], plane, hair);
  for (let i = 0; i < 6; i++) {
    const w = 1.967-.222*i;
    box('sanctuary-roof-' + i, 'body', [0,2.259+i*.109,0], [w,.112,w*.71], plane, i%2 ? accent : body);
  }
  for (const s of sides) {
    ring('sanctuary-door-' + s, 'accent', [0,1.421,s*.161], .412, plane, .045);
    ring('sanctuary-sun-rim-' + s, 'accent', [0,3.125,s*.021], .437, plane, .048);
    for (let i = -4; i <= 4; i++) box('sanctuary-emblem-' + s + '-' + i, 'accent',
      [i*.19,2.146,s*.681], [.083,.083,.041], [0,0,PI/4]);
  }
  sphere('sanctuary-sun', 'eye', [0,3.125,0], [.391,.391,.252], 2, eye);
  sphere('sanctuary-inner-light', 'eye', [0,1.411,0], [.23,.262,.236], 1, aqua);
  circle(18, (i,a) => {
    const p = (r,y,z) => [r*sin(a),y+r*cos(a),z];
    blade(part, 'sanctuary-ray-' + i, p(.412,3.125,0), p(.535,3.125,.088),
      p(i%2 ? .61 : .772,3.125,0), .068, accent, eye, 'accent');
    rod('sanctuary-inner-ray-' + i, 'accent', p(.208,1.411,0), p(.426,1.411,0), .031,.009,pearl);
  });
}

const motifs = new Map([
  [SOLAR_MOTIFS[10000080].id, astrolabe],
  [SOLAR_MOTIFS[10000090].id, flamebird],
  [SOLAR_MOTIFS[101403030].id, eclipse],
  [SOLAR_MOTIFS[10000040].id, sanctuary]
]);

export function buildSolarMotif(profile, helpers) {
  const builder = motifs.get(profile.id);
  if (!builder) return false;
  builder(profile, helpers);
  return true;
}

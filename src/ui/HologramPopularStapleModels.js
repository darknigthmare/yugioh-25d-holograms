import * as THREE from 'three';

/** Exact illustrated identities; alternate art corroborates structure, not palette. */
export const POPULAR_STAPLE_PROFILES = Object.freeze(Object.fromEntries(Object.entries({
  '70095154': { id: 'cyber-dragon', family: 'machine', body: '#bdc9d5', accent: '#e4eaf0', eye: '#e8cf62', hair: '#263440', bodyMetalness: .72, bodyRoughness: .3, attack: 'cyber-beam', anatomy: 'segmented-cyber-serpent', referenceArt: '/cards/cropped/70095154.jpg' },
  '89943723': { id: 'elemental-hero-neos', family: 'warrior', body: '#c8d4df', accent: '#c42648', eye: '#51b7bc', hair: '#243049', bodyMetalness: .3, bodyRoughness: .42, accentMetalness: .25, attack: 'impact', anatomy: 'silver-neos-hero', referenceArt: '/cards/cropped/89943723.jpg' },
  '84013237': { id: 'number-39-utopia', family: 'warrior', body: '#d6e2e9', accent: '#d3aa43', eye: '#ca3453', hair: '#223342', bodyMetalness: .55, bodyRoughness: .33, attack: 'blade', anatomy: 'gold-armored-utopia', referenceArt: '/cards/cropped/84013237.jpg' },
  '72989439': { id: 'black-luster-soldier-envoy', family: 'warrior', body: '#17377c', accent: '#ddcd74', eye: '#8cbb9d', hair: '#190d29', bodyMetalness: .5, bodyRoughness: .33, attack: 'blade', anatomy: 'blue-gold-chaos-knight', referenceArt: '/cards/cropped/72989439.jpg' },
  '14558127': { id: 'ash-blossom-joyous-spring', family: 'spirit', body: '#eeebf8', accent: '#eb8ca3', eye: '#ae7648', hair: '#c9b7a2', bodyMetalness: .02, bodyRoughness: .8, accentMetalness: .03, accentRoughness: .65, darkMetalness: .02, attack: 'impact', anatomy: 'spring-kimono-child', referenceArt: '/cards/cropped/14558127.jpg' }
}).map(([id, profile]) => [id, Object.freeze(profile)])));

// All coordinates are board-local. The principal contours are taken from the
// five supplied crops. Hidden backs and cropped limbs are modelled in the round.
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const xAxis = [1, 0, 0], zAxis = [0, 0, 1];
const front = [0, 0, 0];

function sculptor({ part, sphere, rod }) {
  function plate(name, material, tint, points, thickness, position = front, rotation = front) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    shape.closePath();
    const mesh = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, steps: 1 });
    mesh.translate(0, 0, -thickness / 2);
    part(name, mesh, material, position, undefined, rotation, tint);
  }

  // Parallel transport keeps successive elliptical sections on the same side
  // of a bend. A single shared ring closes the seam and the two end caps.
  function loft(name, material, tint, sections, axis = xAxis, count = 10, finish = tint, pleats = 0, tangents) {
    const path = new THREE.CatmullRomCurve3(sections.map(p => new THREE.Vector3(...p)));
    const pos = [], uv = [], triangles = [], colors = [];
    const width = new THREE.Vector3(...axis), depth = new THREE.Vector3(), point = new THREE.Vector3();
    const base = new THREE.Color(tint), end = new THREE.Color(finish), color = new THREE.Color();
    const steps = 2 * (sections.length - 1);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, mid = path.getPoint(t), dir = tangents ? tangents(t) : path.getTangent(t);
      const a = sections[Math.floor(j / 2)], b = sections[Math.ceil(j / 2)];
      const rx = (a[3] + b[3]) / 2, ry = ((a[4] ?? a[3]) + (b[4] ?? b[3])) / 2;
      if (Math.abs(dir.dot(width)) > .99) width.set(...(Math.abs(dir.z) < .95 ? zAxis : xAxis));
      depth.crossVectors(dir, width).normalize();
      width.crossVectors(depth, dir).normalize();
      for (let i = 0; i < count; i++) {
        const theta = i * 2 * PI / count;
        const fold = 1 + pleats * t * cos(theta * 6 + t);
        point.copy(mid).addScaledVector(width, rx * cos(theta) * fold).addScaledVector(depth, ry * sin(theta) * fold);
        pos.push(...point.toArray());
        color.copy(base).lerp(end, t).multiplyScalar(.91 + .09 * cos(theta));
        colors.push(...color.toArray());
        uv.push(i / count, t);
        if (j < steps) {
          const k = j * count + i, next = j * count + (i + 1) % count;
          triangles.push(k, next, k + count, next, next + count, k + count);
        }
      }
    }
    const last = steps * count;
    for (let i = 1; i < count - 1; i++) triangles.push(0, i + 1, i, last, last + i, last + i + 1);
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.setIndex(triangles);
    mesh.computeVertexNormals();
    part(name, mesh, material, front);
  }

  function arc(name, material, tint, at, radius, tube, rotation = front) {
    part(name, new THREE.TorusGeometry(radius, tube, 5, 18), material, at, undefined, rotation, tint);
  }
  function oval(name, material, tint, position, scale, rotation = front) {
    part(name, new THREE.SphereGeometry(1, 12, 8), material, position, scale, rotation, tint);
  }
  function gem(name, tint, at, r) {
    sphere(name, 'eye', at, [r, r, r * .49], 0, tint);
    sphere(name + '-glint', 'eye', [at[0] - r * .31, at[1] + r * .36, at[2] + r * .439],
      [r * .19, r * .13, r * .075], 0, '#fffafa');
  }
  return { sphere, rod, plate, loft, arc, oval, gem };
}

function cyberDragon({ sphere, rod, loft, plate, oval }) {
  const steel = '#a3b7ce', ivory = '#edf6ff', ink = '#162334', slate = '#536b88';
  // The thin tail curls in the background. The broad foreground coil
  // passes IN FRONT of the low loop and narrows toward the raised head.
  const spine = [
    [-1.373, 2.834, -.917, .016], [-.83, 2.646, -.879, .098], [.03, 2.764, -.932, .129],
    [.998, 2.695, -.852, .166], [1.281, 2.343, -.793, .179], [.991, 2.016, -.735, .212],
    [.086, 2.002, -.749, .236], [-.734, 1.888, -.511, .309], [-1.089, 1.4, -.195, .391],
    [-1.033, .824, -.055, .437], [-.587, .543, .074, .449], [.067, .497, .257, .417],
    [.733, .624, .519, .42], [.883, 1.126, .576, .409], [.527, 1.497, .536, .383],
    [-.12, 1.713, .483, .351], [-.494, 2.014, .456, .324], [-.472, 2.472, .38, .298],
    [-.17, 2.864, .217, .261], [.12, 3.067, .15, .226]
  ];
  const path = new THREE.CatmullRomCurve3(spine.map(row => new THREE.Vector3(...row)));
  const along = (i, t, width) => [...path.getPoint((i + t) / (spine.length - 1)).toArray(), width];
  for (let i = 0; i + 1 < spine.length; i++) {
    const r = spine[i][3], end = spine[i + 1][3], mid = (r + end) / 2;
    const start = 'cyber-segment-' + i;
    // Every panel samples the same spine tangent, including at both lips.
    // This avoids a wedge-shaped crack on the outside of a tight turn.
    const frame = (lo, hi) => t => path.getTangent((i + lo + (hi - lo) * t) / (spine.length - 1));
    loft(start + '-dark-connector', 'dark', '#0b1322', [along(i, 0, r * .955),
      along(i, .51, mid * .951), along(i, 1, end * .955)], zAxis, 14, ink, 0, frame(0, 1));
    loft(start + '-silver-shell', 'body', i < 6 ? slate : '#7a96ae', [
      along(i, .033, r), along(i, .432, mid * 1.04), along(i, .931, end * 1.043)
    ], zAxis, 14, i < 4 ? steel : ivory, 0, frame(.012, .931));
    if (i > 5) {
      loft(start + '-rolled-rim', 'accent', ivory, [along(i, .845, end * 1.057),
        along(i, .937, end * 1.048)], zAxis, 14, steel, 0, frame(.845, .937));
      const crown = t => {
        const [x, y, z] = along(i, t, 0);
        return [x, y, z + (1 - t) * r + t * end, .013];
      };
      loft(start + '-engraving', 'dark', slate, [crown(.09), crown(.19), crown(.47)], xAxis, 6);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -.749 + i * .156, y = 2.313 + i * .222;
    plate('cyber-swept-dorsal-fin-' + i, 'body', ivory, [[0, -.115], [-.447, .328], [-.354, .356], [-.121, .213], [.215, .108]],
      .071, [x, y, .273 - i * .058]);
  }
  plate('cyber-tail-vane', 'dark', slate, [[-1.505, 2.821], [-1.31, 2.922], [-.927, 2.71],
    [-.494, 2.665], [-1.173, 2.467]], .101, [0, 0, -.914]);

  // A right-facing head with the hinge near the installed animated jaw pivot.
  // z is the length along the muzzle in these local coordinates.
  const yaw = .937;
  const head = (x, y, z, ...r) => [.046 + x * cos(yaw) + z * sin(yaw), 3.037 + y + .199*z,
    .293 + z * cos(yaw) - x * sin(yaw), ...r];
  const across = [cos(yaw), 0, -sin(yaw)];
  loft('cyber-sloped-armored-head', 'body', steel, [head(0, -.089, -.24, .22),
    head(0, .154, -.046, .296), head(0, .283, .365, .233, .191)], across, 10, ivory);
  loft('cyber-long-angular-upper-muzzle', 'body', ivory, [head(0, .22, -.099, .327, .184),
    head(0, .35, .414, .264, .187), head(0, .493, .962, .223, .151),
    head(0, .524, 1.194, .167, .123)], across, 8, steel);
  loft('cyber-open-black-mouth', 'dark', ink, [head(0, .05, .094, .195, .154),
    head(0, .166, .471, .226, .094), head(0, .348, 1.138, .134, .037)], across, 10);
  loft('jaw-cyber-pointed-lower-plate', 'body', steel, [head(0, -.039, .063, .226, .12),
    head(0, -.073, .396, .239, .099), head(0, -.301, .841, .156, .093),
    head(0, -.246, .983, .138, .087)], across, 8, ivory);
  loft('jaw-cyber-red-mouth-interior', 'accent', '#d2546a', [head(0, .037, .154, .152, .072),
    head(0, .011, .408, .147, .069), head(0, -.178, .813, .102, .043)], across, 8, '#ffc5b3');
  for (const s of sides) {
    const key = 'cyber-cheek-cable-' + s;
    // Recessed slots on the long cheek plate and staggered jaw teeth.
    loft('cyber-mandible-seam-'+s,'dark',ink,[head(s*.279,.209,.188,.021),
      head(s*.286,.257,.441,.037),head(s*.234,.361,.881,.026),head(s*.186,.423,1.146,.008)],across,7);
    loft('jaw-cyber-reinforced-rim-'+s,'accent',ivory,[head(s*.216,-.047,.174,.034),
      head(s*.24,-.106,.439,.046),head(s*.159,-.311,.823,.029),
      head(s*.122,-.267,.973,.012)],across,7);
    loft('cyber-cheek-rail-'+s,'accent',ivory,[head(s*.19,.335,-.259,.018),
      head(s*.296,.289,.096,.047),head(s*.282,.336,.354,.019)],across,7);
    for(let i=0;i<4;i++) {
      const t=i*.121;
      loft('cyber-cheek-slot-'+s+'-'+i,'dark',ink,[
        head(s*(.29-t*.132),.295+t*.207,.452+t,.016),head(s*(.281-t*.132),.397+t*.226,.394+t,.011)],across,6);
      loft('cyber-fang-'+s+'-'+i,'accent',ivory,[
        head(s*(.188-t*.114),.169+t*.278,.461+t,.042),
        head(s*(.185-t*.114),.087+t*.261,.412+t,.004)],across,7);
      loft('jaw-cyber-incisor-'+s+'-'+i,'accent',ivory,[
        head(s*(.201-t*.136),.007-t*.481,.301+t,.033),
        head(s*(.194-t*.136),.085-t*.49,.342+t,.005)],across,7);
    }
    sphere('cyber-cheek-port-rim-'+s,'dark',head(s*.387,.123,.068),[.079,.078,.073],0,slate);
    sphere('cyber-cheek-port-light-'+s,'eye',head(s*.432,.116,.082),[.038,.036,.03],0,'#f3db8e');
    loft('cyber-long-rear-swept-crown-spike-' + s, 'body', ivory, [
      head(s * .133, .255, .226, .101, .148), head(s * .24, .319, -.252, .121, .104),
      head(s * .328, .409, -.638, .036, .017)], across, 7, steel);
    loft('cyber-dark-eye-socket-' + s, 'dark', ink, [head(s * .242, .392, .322, .056, .078),
      head(s * .235, .45, .556, .044, .081), head(s * .196, .512, .796, .021, .018)], across, 7);
    loft('cyber-narrow-yellow-eye-' + s, 'eye', '#ffc532', [head(s * .284, .419, .435, .028, .017),
      head(s * .28, .45, .536, .023, .039), head(s * .247, .486, .647, .014, .011)], across, 6);
    loft('cyber-upper-hooked-fang-' + s, 'accent', ivory, [head(s * .136, .446, 1.087, .062),
      head(s * .152, .284, 1.064, .049), head(s * .143, .177, .967, .009)], across, 7);
    rod('jaw-cyber-lower-fang-' + s, 'accent', head(s * .116, -.233, .878), head(s * .113, -.086, .825), .048, .006, ivory);
    rod('cyber-forward-crest-' + s, 'body', head(s * .119, .541, 1.101), head(s * .129, .654, 1.434), .092, .009, ivory);
    const cable = [head(s * .307, .112, .041), head(s * .539, .016, -.082),
      head(s * .572, -.338, -.204), head(s * .431, -.541, -.41), head(s * .319, -.385, -.646)];
    const hose = new THREE.CatmullRomCurve3(cable.map(v => new THREE.Vector3(...v)));
    loft(key + '-0', 'dark', ink, cable.map(v => [...v, .056]), xAxis, 8);
    for (let i = 0; i < 9; i++) {
      rod(key + '-ferrule-' + i, 'accent', hose.getPointAt(i / 9).toArray(), hose.getPointAt((i + .69) / 9).toArray(), .071, .072, steel);
    }
    sphere(key + '-port', 'body', cable[0], [.119, .113, .107], 0, ivory);
    oval(key + '-joint', 'accent', steel, cable[4], [.096, .091, .081]);
  }
  loft('cyber-long-raised-nasal-armor', 'body', ivory, [head(0, .381, .054, .117, .053),
    head(0, .58, .746, .111, .042), head(0, .629, 1.135, .08, .029)], across, 8);
}

function neos({ sphere, rod, loft, plate, oval, gem, arc }) {
  const silver = '#c7d6e7', ice = '#eff8ff', dark = '#282437', red = '#bd173c', blue = '#293671', gold = '#e6be64';
  loft('neos-tapered-muscular-torso', 'body', silver, [[0, 1.166, 0, .203, .162], [0, 1.431, 0, .401, .235],
    [0, 1.781, 0, .32, .254], [0, 2.129, 0, .502, .302], [0, 2.439, 0, .609, .282],
    [0, 2.603, 0, .295, .197]], xAxis, 20, ice);
  loft('neos-neck', 'body', silver, [[0, 2.462, -.034, .47, .22], [-.071, 2.72, -.012, .281, .245],
    [-.155, 3.109, .023, .208, .186]], xAxis, 16);
  const yaw = -.592;
  const head = (x, y, z, ...r) => [-.171 + x * cos(yaw) + z * sin(yaw), 3.087 + y,
    .038 + z * cos(yaw) - x * sin(yaw), ...r];
  const across = [cos(yaw), 0, -sin(yaw)];
  loft('neos-silver-helmet', 'body', silver, [head(0, -.26, .143, .091, .119), head(0, -.15, .079, .187, .224),
    head(0, .061, .045, .223, .281), head(0, .274, -.024, .183, .196),
    head(0, .373, -.077, .103, .117)], across, 16, ice);
  loft('neos-facial-keel', 'body', ice, [head(0, .162, .272, .092, .044),
    head(0, -.041, .32, .063, .059), head(0, -.192, .28, .047, .061),
    head(0, -.239, .198, .072, .052)], across, 10);
  const crest = [[-.125, .147], [.224, .113], [.258, .371], [.196, .559],
    [.097, .698], [-.079, .833], [-.302, .951], [-.53, 1.025],
    [-.817, 1.061], [-.621, .946], [-.533, .952], [-.36, .861],
    [-.222, .727], [-.106, .544], [-.068, .392]];
  plate('neos-swept-single-crown', 'body', silver, crest, .122, head(0, 0, 0), [0, yaw - PI / 2, 0]);
  const crestTop = crest.slice(2, 10).map(([z, y]) => head(0, y, z, .023, .019));
  loft('neos-crown-gold-edge', 'accent', gold, crestTop, across, 6);
  loft('neos-crown-blue-inlay', 'dark', blue, [[.287, .162], [.249, .411], [.113, .632],
    [-.136, .849], [-.456, .99], [-.755, 1.054]].map(([z, y], i) => head(0, y, z, .08, i === 5 ? .013 : .033)), across, 8);
  for (const s of sides) {
    loft('neos-crown-side-bevel-'+s,'body', ice, crest.slice(2,10).map(([z,y],i) =>
      head(s*.072,y-.019,z-.019,i===7 ? .005 : .019)),across,6,silver);
    loft('neos-mask-seam-'+s,'dark',blue,[head(s*.092,-.041,.317,.012),
      head(s*.138,-.124,.258,.019),head(s*.105,-.218,.222,.017),head(s*.056,-.247,.173,.005)],across,7);
    loft('neos-mask-sill-'+s,'body',ice,[head(s*.177,.131,.211,.012),
      head(s*.146,.049,.334,.026),head(s*.057,-.009,.357,.011)],across,6);
    loft('neos-ear-fairing-'+s,'body',silver,[head(s*.183,.226,.069,.061),
      head(s*.241,.103,.006,.064),head(s*.278,-.145,-.101,.049),
      [s*.412-.057,2.589,-.119,.053]],across,9,ice);
    loft('neos-shoulder-trapezius-'+s,'body',ice,[
      head(s*.138,.11,-.176,.071), [s*.203-.079,2.929,-.183,.119],
      [s*.361,2.681,-.118,.17],[s*.686,2.506,-.042,.149]],xAxis,10,silver);
    loft('neos-temple-mask-' + s, 'body', silver, [head(s * .084, -.042, .27, .079),
      head(s * .138, .029, .24, .081), head(s * .169, .098, .164, .071)], across, 8, ice);
    loft('neos-dark-visor-' + s, 'dark', dark, [head(0, -.068, .322, .021),
      head(s * .109, .019, .299, .058), head(s * .174, .11, .203, .033)], across, 8);
    loft('neos-slanted-eye-' + s, 'eye', '#65f0f5', [head(s * .049, -.017, .339, .011),
      head(s * .126, .031, .353, .035), head(s * .161, .081, .253, .007)], across, 8);
    loft('neos-red-collar-' + s, 'accent', red, [head(s * .205, .043, .048, .052),
      head(s * .211, -.134, .049, .062), [s * .152 - .095, 2.682, .177, .073],
      [s * .193 - .012, 2.529, .195, .092]], xAxis, 10);
    loft('neos-blue-collar-' + s, 'dark', blue, [head(s * .24, .039, .032, .046),
      head(s * .236, -.113, .038, .053), [s * .148 - .079, 2.690, .22, .049],
      [s * .178, 2.565, .249, .063]], xAxis, 8);
    oval(s < 0 ? 'neos-pectoral-left' : 'neos-pectoral-right', 'body', ice,
      [s * .209, 2.384, .218], [.346, .185, .176], [0, s * .125, s * .133]);
    loft('neos-raised-pectoral-armor-rim-' + s, 'accent', red,
      [[s * .074, 2.246, .324, .023], [s * .252, 2.199, .271, .026], [s * .446, 2.264, .244, .016]], zAxis, 8);
    plate('neos-clavicle-' + s, 'accent', red, [[s * .125, 2.527], [s * .154, 2.412], [s * .288, 2.53]],
      .025, [0, 0, .377], [0, s * .037, 0]);
    const shoulder = [s * .646, 2.469, 0], elbow = [s * .983, 2.053, .086];
    oval('neos-shoulder-muscle-' + s, 'body', silver, shoulder, [.294, .295, .282]);
    const shell = [[.401, 2.48], [.442, 2.674], [.577, 2.784], [.719, 2.801],
      [.831, 2.769], [1.024, 2.833], [.972, 2.646], [.902, 2.526], [.592, 2.472], [.468, 2.361]];
    plate('neos-pointed-shoulder-plate-' + s, 'body', ice, shell.map(([x, y]) => [s * x, y]), .238, [0, 0, .132]);
    const border = shell.slice(5).map(([x, y]) => [s * x, y, .262, .027]);
    loft('neos-shoulder-red-bottom-' + s, 'accent', red, border, zAxis, 8);
    plate('neos-shoulder-inlay-' + s, 'dark', blue, [[.48, 2.357], [.613, 2.372], [.861, 2.411],
      [.974, 2.625], [.893, 2.519], [.578, 2.461]].map(([x, y]) => [s * x, y]), .141, [0, 0, .18]);
    const arm = 'upper-arm-' + s + '-neos-', cuff = 'gauntlet-' + s + '-neos-';
    loft('neos-raised-shoulder-ridge-'+s,'body',silver,shell.slice(0,6).map(([x,y],i)=>
      [s*x,y,.247,i===5 ? .008 : .041]),zAxis,7,ice);
    loft('neos-shoulder-scallop-'+s,'body',silver,[[s*.457,2.438,.258,.012],
      [s*.583,2.634,.288,.069],[s*.792,2.724,.266,.046],[s*.968,2.797,.257,.005]],zAxis,8,ice);
    loft(arm+'bicep-crease','dark','#6f8095',[[s*.677,2.37,.243,.007],
      [s*.889,2.271,.279,.013],[s*.981,2.103,.23,.008]],zAxis,6);
    loft(cuff+'forearm-crease','dark','#697d93',[[s*.882,1.972,.238,.011],
      [s*.938,1.822,.391,.018],[s*1.082,1.633,.391,.006]],zAxis,7);
    loft(cuff+'border','dark',dark,[[s*.909,1.452,.317,.014],
      [s*1.081,1.42,.451,.026],[s*1.247,1.426,.326,.012]],zAxis,8);
    rod(arm + 'muscle', 'body', [s * .658, 2.382, 0], elbow, .229, .172, silver);
    oval(arm + 'sculpted-lateral-bicep', 'body', ice, [s * .831, 2.239, .143], [.171, .295, .176], [.058, 0, s * .613]);
    sphere(arm + 'elbow', 'dark', elbow, [.206, .172, .196], 1, dark);
    loft(cuff + 'silver', 'body', silver, [[s * .994, 2.038, .101, .217], [s * 1.086, 1.822, .148, .261],
      [s * 1.112, 1.497, .233, .163], [s * 1.093, 1.418, .263, .194]], xAxis, 16, ice);
    oval(cuff + 'long-forearm-muscle', 'body', silver, [s * 1.013, 1.792, .287], [.152, .268, .116], [.092, 0, s * .193]);
    const fin = [[1.16, 1.647], [1.312, 1.901], [1.367, 2.137], [1.359, 2.406],
      [1.287, 2.671], [1.234, 2.415], [1.281, 2.425], [1.257, 2.203], [1.074, 1.951]];
    loft(cuff+'outer-fin','body',ice,fin.slice(0,5).map(([x,y],i)=>
      [s*(x-.034),y,.101,i===4 ? .006 : .033]),zAxis,6,silver);
    plate(cuff + 'long-fin', 'body', silver, fin.map(([x, y]) => [s * x, y]), .113, [0, 0, .028]);
    loft(cuff + 'gold-fin-edge', 'accent', gold, fin.slice(0, 5).map(([x, y]) => [s * x, y, .083, .014]), zAxis, 6);
    sphere('hand-' + s + '-neos-black-glove', 'dark', [s * 1.084, 1.292, .273], [.167, .183, .153], 1, dark);
    for (let j = 0; j < 4; j++) {
      const x = s * (1.081 + (j - 1.5) * .073);
      loft('hand-' + s + '-neos-curled-finger-' + j, 'dark', dark, [[x, 1.317, .387, .043],
        [x, 1.219, .423, .049], [x, 1.155 + j * .012, .361, .047], [x, 1.191, .298, .032]], xAxis, 7, '#524e61');
    }
    oval('hand-' + s + '-neos-thumb', 'dark', '#3d394d', [s * .971, 1.241, .423], [.066, .117, .064], [0, 0, s * .561]);
    for(let i=0;i<3;i++) {
      const y=2.087-i*.173;
      loft('neos-oblique-'+s+'-'+i,'body',silver,[[s*(.211-i*.025),y+.061,.204,.039],
        [s*(.27-i*.026),y+.067,.153,.097],[s*(.377-i*.041),y+.114,.069,.023]],zAxis,7,ice);
    }
    loft('neos-shin-ridge-'+s,'body',ice,[[s*.362,.984,.144,.039],
      [s*.396,.819,.226,.065],[s*.411,.582,.187,.041],[s*.439,.258,.181,.009]],xAxis,8,silver);
    loft('neos-red-waist-line-' + s, 'accent', red, [[s * .241, 2.236, .28, .028], [s * .227, 2.029, .26, .023],
      [s * .166, 1.738, .222, .019], [s * .181, 1.388, .211, .024]], xAxis, 8);
    rod('neos-red-waist-flare-' + s, 'accent', [s * .181, 1.388, .214], [s * .329, 1.567, .144], .025, .019, red);
    loft('neos-thigh-' + s, 'body', silver, [[s * .166, 1.429, 0, .197], [s * .267, 1.19, .035, .237],
      [s * .371, .821, .021, .164]], xAxis, 16);
    oval('neos-sculpted-quadriceps-' + s, 'body', ice, [s * .291, 1.141, .124], [.162, .318, .147], [0, 0, s * .264]);
    oval('neos-knee-' + s, 'body', silver, [s * .366, .841, .048], [.181, .177, .166]);
    loft('neos-shin-' + s, 'body', silver, [[s * .366, .873, 0, .163], [s * .41, .589, -.022, .194],
      [s * .441, .196, .069, .116]], xAxis, 12);
    loft('neos-leg-red-border-' + s, 'accent', red, [[s * .322, 1.571, .146, .021],
      [s * .48, 1.061, .148, .023], [s * .492, .668, .147, .019], [s * .528, .249, .144, .016]], xAxis, 8);
    oval('neos-boot-' + s, 'body', silver, [s * .462, .158, .224], [.161, .146, .314], [0, s * .22, 0]);
    arc('neos-ankle-' + s, 'dark', blue, [s * .443, .266, .087], .141, .028, [PI / 2, 0, 0]);
  }
  arc('neos-orb-silver-rim','body',ice,[0,2.407,.424],.143,.016);
  gem('neos-forehead-diamond', gold, head(0, .167, .301), .048);
  plate('neos-red-chest-chevron', 'accent', red, [[-.086, 2.257], [0, 1.938], [.086, 2.257]],
    .035, [0, 0, .317]);
  arc('neos-blue-chest-orb-rim', 'dark', blue, [0, 2.407, .403], .12, .026);
  gem('neos-blue-chest-orb', '#4077e1', [0, 2.407, .417], .112);
}

function armoredHand(tools, key, center, color, seams, open = false) {
  const { oval, loft } = tools;
  const [x, y, z] = center;
  oval(key + '-dark-glove', 'dark', color, center, [.19, .196, .145], [0, 0, -.231]);
  for (let i = 0; i < 4; i++) {
    const h = y + .132 - i * .079;
    const spread = open ? (.13 - i * .098) : 0;
    loft(key + '-finger-' + i, 'dark', color, [[x, h, z + .044, .052],
      [x + .081, h, z + .123, .056], [x + .181, h + spread * .67, z + .106, .054],
      [x + .205, h + spread, z + .027, .039]], [0, 1, 0], 8, seams);
    oval(key + '-gold-grip-seam-' + i, 'accent', seams, [x + .101, h, z + .153],
      [.053, .045, .037], [0, 0, -.187]);
  }
  oval(key + '-thumb', 'dark', color, [x - .042, y + .106, z + .116], [.081, .148, .083], [.17, 0, -.757]);
}

function utopia(tools) {
  const { sphere, rod, loft, plate, oval, gem, arc } = tools;
  const ice = '#edf6ff', pale = '#c6d7e5', gold = '#e1ae3e', brass = '#a2661b', dark = '#222b39';
  const yellow = '#fff1a1', neon = '#dd1859';
  // Tilt the shoulders into the near arm while the numbered opposite shoulder
  // and the open gauntlet recede behind the head.
  loft('utopia-white-chest-core', 'body', pale, [[.02, 1.332, -.121, .312, .256],
    [.141, 1.82, .01, .357, .263], [.173, 2.184, .04, .536, .297],
    [.101, 2.467, .014, .651, .332], [.216, 2.665, -.041, .336, .208]], xAxis, 18, ice);
  for (let i = 0; i < 4; i++) {
    loft('utopia-rib-' + i, 'accent', brass, [[.06 + i * .032, 1.388 + .154 * i, .008, .298 + i * .033, .288],
      [.081 + i * .031, 1.525 + .154 * i, .03, .339 + i * .038, .328]], xAxis, 14, gold);
    plate('utopia-abdominal-black-seam-' + i, 'dark', dark, [[-.237, .071], [0, -.023], [.224, .09], [0, .01]],
      .027, [.115 + i * .025, 1.417 + .154 * i, .341]);
  }
  const chest = [[-.586, .121], [-.299, .158], [-.097, .31], [.025, .203], [.299, .363],
    [.432, .28], [.269, -.01], [.023, -.166], [-.201, -.072], [-.207, .042], [-.536, -.005]];
  plate('utopia-gold-breastplate', 'accent', gold, chest, .161, [.196, 2.096, .318]);
  plate('utopia-gold-breastplate-facet', 'accent', yellow, [[-.215, .159], [.025, .203], [.272, .344], [.229, .202], [.043, .065]],
    .03, [.196, 2.097, .412]);
  arc('utopia-chest-bezel', 'accent', brass, [.222, 2.202, .461], .123, .035);
  gem('utopia-green-chest-jewel', '#00af9a', [.222, 2.202, .488], .104);
  oval('utopia-neck', 'body', pale, [.221, 2.62, .098], [.231, .293, .217]);
  loft('utopia-white-helmet', 'body', pale, [[.297, 2.539, .331, .124, .117],
    [.251, 2.738, .252, .253, .216], [.199, 2.97, .183, .276, .231],
    [.163, 3.166, .142, .191, .193], [.141, 3.223, .115, .107, .098]], xAxis, 16, ice);
  plate('utopia-dark-visor', 'dark', dark, [[-.224, .108], [.203, .101], [.156, -.07],
    [.043, -.183], [-.127, -.073]], .064, [.281, 2.774, .446], [.084, .212, -.138]);
  plate('utopia-faceted-mask', 'body', '#79899e', [[-.084, .082], [.106, .077], [.062, -.067], [.016, -.112], [-.055, -.07]],
    .044, [.299, 2.692, .489], [0, .174, -.142]);
  plate('utopia-mask-keel', 'body', '#c9d7dc', [[-.081, .082], [-.003, .081], [.016, -.112], [-.055, -.07]],
    .017, [.299, 2.692, .519], [0, .174, -.142]);
  for (const s of sides) {
    oval('utopia-red-eye-' + s, 'eye', neon, [.278 + s * .109, 2.814 - s * .015, .49 - s * .025],
      [.085, .027, .021], [.084, .212, .223 * s - .122]);
    const cheek = [[.231, .241], [.298, .095], [.247, -.071], [.072, -.218], [.134, -.042], [.194, .031]];
    plate('utopia-white-curved-cheek-guard-' + s, 'body', ice, cheek.map(([x, y]) => [s * x, y]), .124,
      [.248, 2.79, .339], [0, .238, -.13]);
    loft('utopia-gold-helmet-cheek-edge-' + s, 'accent', gold, [
      [.268 + s * .177, 2.866 - .037 * s, .456 - s * .04, .043],
      [.265 + s * .194, 2.734 - s * .03, .443 - s * .033, .038],
      [.303 + s * .061, 2.586, .469, .028]], zAxis, 8);
    loft('utopia-brow-' + s, 'accent', gold, [[.273, 2.857, .499, .045],
      [.245 + s * .155, 2.892 - .027 * s, .461 - s * .034, .049],
      [.211 + s * .223, 3.024, .354 - s * .03, .061]], zAxis, 8);
    const horn = [[.145, -.039], [.232, -.049], [.361, .088], [.625, .663], [.393, .438], [.245, .241]];
    plate('utopia-long-gold-crown-' + s, 'accent', gold, horn.map(([x, y]) => [s * x, y]), .091,
      [.174, 2.941, s > 0 ? .338 : .104], [0, .115, s > 0 ? .103 : -.257]);
    oval('utopia-temple-' + s, 'accent', brass, [.212 + s * .221, 2.973, .166], [.093, .116, .104]);
    const x = s > 0 ? .741 : -.724, y = s > 0 ? 2.88 : 2.527;
    const z = s > 0 ? -.281 : .025;
    oval('utopia-shoulder-white-shell-' + s, 'body', ice, [x, y, z], [.361, .485, .341], [0, 0, -s * .331]);
    oval('utopia-shoulder-shadow-' + s, 'dark', dark, [x, y - .157, z + .217], [.277, .285, .176]);
    const shoulder = [[-.427, .021], [-.254, .161], [-.016, .134], [.472, .344],
      [.348, .073], [.115, -.061], [-.089, -.092]];
    plate('utopia-shoulder-flared-blade-' + s, 'accent', gold, shoulder.map(([a, b]) => [s * a, b]), .189, [x, y, z + .316]);
    plate('utopia-shoulder-facet-' + s, 'accent', yellow, [[-.02, .127], [.472, .344], [.121, .09], [-.019, .021]]
      .map(([a, b]) => [s * a, b]), .018, [x, y, z + .418]);
    arc('utopia-shoulder-circular-recess-ring-' + s, 'accent', brass, [x, y, z + .407], .096, .026);
    sphere('utopia-round-shoulder-gold-rivet-' + s, 'accent', [x, y, z + .416], [.081, .081, .054], 0, yellow);
    const base = [x + s * .238, y + .086, z - .147];
    plate('utopia-back-hanging-white-fin-' + s, 'body', pale, [[-.183, .119], [.071, .224], [.213, .115],
      [.137, -1.463], [-.152, -1.581]].map(([a, b]) => [s * a, b]), .076, base, [0, 0, s * .222]);
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .055;
      rod('utopia-back-fin-groove-' + s + '-' + i, 'dark', [base[0] + u, base[1], base[2] + .041],
        [base[0] + u + s * .328, base[1] - 1.413, base[2] + .041], .012, .007, '#799eae');
    }
    const hip = [.042 + s * .203, 1.431, -.088];
    // Tapered ridges join the gold breastplate with both shoulder bezels.
    loft('utopia-clavicle-'+s,'accent',gold,[
      [.225+s*.082,2.217,.439,.052],[.204+s*.298,2.316,.371,.086],
      [x-s*.083,y-.123,z+.342,.091],[x,y,z+.404,.048]],zAxis,8,yellow);
    loft('utopia-gorget-'+s,'body',pale,[
      [.207+s*.099,2.368,.379,.043],[.191+s*.273,2.434,.311,.097],
      [.162+s*.338,2.559,.267,.099],[.134+s*.209,2.679,.211,.052]],zAxis,9,ice);
    loft('utopia-shoulder-bevel-'+s,'accent',brass,[[x-s*.303,y+.042,z+.413,.026],
      [x+s*.021,y-.057,z+.436,.038],[x+s*.351,y+.094,z+.384,.016]],zAxis,7,yellow);
    loft('utopia-crown-ridge-'+s,'body',ice,[
      [.261+s*.042,2.912,.431,.027],[.239+s*.115,3.019,.389,.038],
      [.133+s*.102,3.159,.265,.022],[.112+s*.047,3.206,.119,.009]],zAxis,7,pale);
    loft('utopia-diadem-'+s,'accent',yellow,[
      [.272+s*.136,2.926,.457,.022],[.256+s*.21,3.03,.403,.033],
      [.219+s*.317,3.184,s>0 ? .381 : .191,.018]],zAxis,6,gold);
    for(let i=0;i<3;i++) {
      const t=.14*i;
      loft('utopia-rib-gusset-'+s+'-'+i,'accent',gold,[
        [.139+s*.083,1.756+t,.369,.021],[.129+s*.243,1.821+t,.292,.061],
        [.129+s*.372,1.846+t,.129,.027]],zAxis,7,yellow);
    }
    const knee = s < 0 ? [-.163,.873,.498] : [.469,.986,-.314];
    const ankle = s < 0 ? [-.282,.236,.396] : [.58,.264,-.657];
    rod('utopia-thigh-' + s, 'body', hip, knee, .257, .197, pale);
    oval('utopia-knee-white-shell-' + s, 'body', pale, knee, [.217, .211, .241]);
    loft('utopia-thigh-plate-'+s,'body',ice,[[hip[0],1.39,hip[2]+.12,.131],
      [(hip[0]+knee[0])*.5,1.195,(hip[2]+knee[2])*.5+.173,.143],
      [knee[0],knee[1]+.05,knee[2]+.109,.091]],xAxis,8,pale);
    loft('utopia-calf-inlay-'+s,'body',ice,[[knee[0],knee[1],knee[2]+.188,.11],
      [(knee[0]+ankle[0])*.5,(knee[1]+ankle[1])*.5,(knee[2]+ankle[2])*.5+.138,.098],
      [ankle[0],ankle[1],ankle[2]+.128,.045]],xAxis,8,pale);
    arc('utopia-knee-hinge-'+s,'accent',brass,[knee[0]+s*.205,knee[1],knee[2]],.127,.029,[0,PI/2,0]);
    plate('utopia-knee-bevel-'+s,'accent',yellow,
      [[-.138,.073],[.013,.191],[.11,.041],[.031,.076],[-.017,-.168]],
      .046,[knee[0],knee[1],knee[2]+.253],[.102,0,s*.209]);
    rod('utopia-shin-' + s, 'accent', knee, ankle, .19, .135, gold);
    const shin = [[-.193, .141], [.008, .268], [.163, .045], [.104, -.224], [-.104, -.296]];
    plate('utopia-knee-guard-' + s, 'accent', gold, shin.map(([a, b]) => [s * a, b]), .079,
      [knee[0], knee[1], knee[2] + .201], [.102, 0, s * .209]);
    oval('utopia-pointed-gold-boot-' + s, 'accent', gold, [ankle[0], .168, ankle[2] + .141], [.203, .155, .341], [0, s * .288, 0]);
    plate('utopia-thigh-armor-' + s, 'accent', gold, [[.02, .07], [.249, .225], [.331, -.034],
      [.257, -.514], [.212, -.221], [.038, -.103]].map(([a, b]) => [s * a, b]), .116, [hip[0], 1.447, .144]);
  }
  // Gold and charcoal lapels continue down the curved white breastplate.
  for (const s of sides) {
    const line = [[.216 + s * .274, 2.69, .274, .039], [.225 + s * .331, 2.534, .328, .041],
      [.205 + s * .197, 2.426, .398, .031], [.189 + s * .054, 2.311, .393, .023]];
    loft('utopia-lapel-' + s, 'dark', dark, line, zAxis, 8);
    loft('utopia-trim-' + s, 'accent', gold, line.map(([x, y, z, r]) => [x, y, z + .031, r * .553]), zAxis, 7);
  }
  oval('utopia-raised-right-number-shoulder-shell', 'body', ice, [.828, 3.313, -.112], [.401, .589, .331], [0, 0, -.299]);
  loft('utopia-number-shoulder-trim','accent',gold,[[.492,3.059,.083,.061],
    [.573,3.434,.156,.037],[.772,3.793,.081,.036],[1.036,3.847,-.071,.009]],zAxis,8,yellow);
  loft('utopia-number-shoulder-bevel','body',pale,[[.996,3.728,.086,.029],
    [1.128,3.515,.097,.083],[1.137,3.274,.093,.052],[1.013,3.057,.092,.032]],zAxis,9,ice);
  plate('utopia-number-shoulder-vent','dark',dark,
    [[-.138,.08],[-.047,.149],[.079,.054],[.113,-.068],[-.069,-.101]],.069,[.638,3.034,.23]);
  for(const s of sides) {
    loft('utopia-hip-fin-'+s,'accent',brass,[[.064+s*.251,1.596,.208,.039],
      [.052+s*.394,1.443,.111,.103],[.028+s*.517,1.175,.028,.064],
      [.027+s*.591,.989,.012,.008]],zAxis,8,gold);
    loft('utopia-back-fin-rim-'+s,'accent',gold,[
      [s*1.065,s>0 ? 2.934 : 2.642,s>0 ? -.371 : -.055,.028],
      [s*1.218,s>0 ? 2.29 : 1.992,s>0 ? -.371 : -.055,.024],
      [s*1.443,s>0 ? 1.56 : 1.198,s>0 ? -.371 : -.055,.019]],zAxis,6,yellow);
    loft('utopia-visor-cheek-'+s,'body',ice,[[.272+s*.199,2.738,.406,.034],
      [.261+s*.169,2.658,.417,.052],[.289+s*.076,2.562,.419,.012]],zAxis,7,pale);
  }
  const curls = [[[-.234, .12], [-.184, .197], [-.098, .166], [-.096, .091], [-.157, .015], [-.066, -.022], [-.09, -.133], [-.191, -.158]],
    [[.078, .064], [.043, .177], [.114, .235], [.174, .222], [.212, .124], [.131, .05], [.078, .064], [.131, .007], [.165, -.069], [.09, -.179]]];
  let stroke = 0;
  for (const digit of curls) for (let i = 1; i < digit.length; i++) {
    const coord = ([a, b]) => [.853 + a, 3.35 + b, .225 - .762 * a * a - .47 * b * b];
    rod('utopia-pink-39-stroke-' + stroke++, 'accent', coord(digit[i - 1]), coord(digit[i]), .038, .038, neon);
  }
  // The broad foreground prop stays on the moving hand. The far hand is
  // spread open in this crop. Its companion rests behind the far shoulder.
  const near = [-.569, 1.814, .581], far = [1.152, 2.839, -.386];
  rod('upper-arm-1-utopia-white', 'body', [-.638, 2.382, 0], near, .19, .187, pale);
  oval('upper-arm-1-utopia-visible-dark-elbow-pivot', 'dark', dark, near, [.213, .204, .199]);
  loft('gauntlet-1-utopia-white', 'body', ice, [[...near, .231], [-.382, 1.679, .738, .238],
    [-.068, 1.611, .923, .162]], xAxis, 14);
  oval('gauntlet-1-utopia-gold-cuff', 'accent', gold, [-.116, 1.622, .888], [.219, .272, .213]);
  armoredHand(tools, 'hand-1-utopia', [.06, 1.489, 1.043], dark, '#748297');
  rod('upper-arm--1-utopia-white', 'body', [.761, 2.738, -.214], far, .198, .148, pale);
  rod('gauntlet--1-utopia-white', 'body', far, [1.294, 2.856, -.669], .193, .124, pale);
  oval('gauntlet--1-utopia-gold-cuff', 'accent', gold, [1.27, 2.841, -.646], [.147, .171, .163]);
  armoredHand(tools, 'hand--1-utopia', [1.329, 2.941, -.753], dark, '#586374', true);
  oval('gauntlet-1-utopia-swept-plate', 'accent', gold, [-.803, 1.874, .671], [.182, .464, .174], [0, 0, .384]);
  plate('gauntlet-1-utopia-cuff-ridge', 'accent', yellow, [[-.085, -.152], [-.166, .151], [-.205, .502], [-.008, .122], [.076, -.077]],
    .061, [-.831, 1.869, .796]);
  // The blade widens toward the camera. Its hilt runs through the four
  // curled fingers rather than ending at the wrist.
  const prop = [.086, 1.347, 1.255], tilt = [.028, .018, .416];
  rod('sword-utopia-grip','dark',[.224,1.176,.926],[.029,1.628,1.254],.065,.079,dark);
  loft('gauntlet-1-utopia-gilt-spine','accent',gold,[
    [-.653,1.953,.753,.055],[-.424,1.783,.944,.079],[-.187,1.613,1.047,.063]],zAxis,8,yellow);
  loft('gauntlet-1-utopia-gilt-lip','accent',brass,[
    [-.278,1.824,.957,.027],[-.193,1.759,1.086,.034],[-.127,1.548,1.093,.031],
    [-.172,1.411,.991,.024]],zAxis,8,yellow);
  loft('gauntlet--1-utopia-gilt-lip','accent',brass,[
    [1.141,2.973,-.41,.039],[1.274,2.959,-.451,.051],[1.329,2.91,-.531,.033]],zAxis,8,yellow);
  const banner = [[-.223,.043],[-.32,1.786],[-.224,2.373],[.049,2.742],
    [.286,1.866],[.217,.262],[.102,.143],[.092,.047]];
  plate('sword-utopia-right-broad-white-blade', 'body', ice, banner, .117, prop, tilt);
  plate('sword-utopia-right-dark-blade-center', 'dark', '#343947', [[-.094,.079],[-.176,1.765],[.046,2.717],
    [.279,1.841],[.208,.264],[.094,.049]], .031, [prop[0], prop[1], 1.323], tilt);
  plate('sword-utopia-right-gold-guard', 'accent', gold, [[-.137, .1], [-.348, .109], [-.523, .354],
    [-.575, .673], [-.462, .513], [-.233, .363], [-.133, .313]], .122, prop, tilt);
  plate('sword-utopia-ridge','dark','#202639',[[.011,.127],[-.058,1.742],[.051,2.699],
    [.252,1.837],[.192,.387]],.018,[prop[0],prop[1],1.348],tilt);
  plate('sword-utopia-guard-facet','accent',yellow,[[-.172,.142],[-.349,.192],[-.446,.317],
    [-.539,.577],[-.377,.342],[-.213,.266]],.024,[prop[0],prop[1],1.343],tilt);
  arc('sword-utopia-gold-eyelet','accent',gold,[-.068,1.659,1.375],.071,.023);
  oval('sword-utopia-eyelet-recess','dark',dark,[-.068,1.659,1.367],[.058,.061,.023]);
  plate('utopia-left-sword-white-blade', 'body', pale, [[-.078, .059], [-.11, 1.457], [.028, 1.913], [.12, 1.453], [.096, 0]],
    .112, [.293, .653, -.586], [0, 0, -.238]);
}

function envoy(tools) {
  const { sphere, rod, loft, plate, oval, gem, arc } = tools;
  const blue = '#123b89', midnight = '#1f123b', ink = '#170931', cobalt = '#1965b4';
  const gold = '#ebc45d', pale = '#fff0a6', copper = '#ac6728', ruby = '#fa2942';
  loft('bls-blue-armored-torso', 'body', midnight, [[.041, 1.261, -.052, .293, .246],
    [.107, 1.801, .042, .302, .212], [.071, 2.178, .016, .55, .341], [.024, 2.551, -.052, .492, .279],
    [.043, 2.707, -.063, .257, .171]], xAxis, 18, cobalt);
  loft('bls-neck', 'dark', midnight, [[.076, 2.409, .048, .243], [.072, 2.741, .027, .188],
    [.091, 2.885, .033, .169]], xAxis, 10);
  loft('bls-high-navy-helmet', 'body', blue, [[.109, 2.746, .073, .177, .166],
    [.091, 3.029, .029, .3, .298], [.077, 3.319, .044, .263, .236],
    [.064, 3.488, .008, .167, .176]], xAxis, 16, midnight);
  loft('bls-green-visible-face', 'body', '#86a994', [[.131, 2.713, .253, .056, .047],
    [.123, 2.799, .213, .146, .134], [.102, 2.949, .227, .174, .125],
    [.078, 3.117, .197, .141, .106]], xAxis, 12, '#d8d4ad');
  plate('bls-dark-visor', 'dark', ink, [[-.221, .117], [.232, .117], [.171, -.024], [.053, -.039],
    [.003, -.109], [-.123, -.048]], .04, [.113, 2.982, .344], [.09, .094, -.083]);
  loft('bls-mask-nose', 'body', '#c8cb9b', [[.132, 2.959, .338, .021], [.144, 2.857, .361, .025],
    [.128, 2.838, .326, .03]], xAxis, 8);
  rod('bls-mouth', 'dark', [.075, 2.792, .336], [.157, 2.79, .336], .009, .007, midnight);
  for (let i = -1; i <= 1; i++) {
    rod('bls-mask-flute-' + i, 'accent', [.109 + .055 * i, 3.231, .381], [.121 + .062 * i, 3.117, .381],
      .014, .011, gold);
  }
  const crest = [[-.125, -.129], [-.166, .188], [-.026, .376], [-.08, .512],
    [-.163, .778], [-.033, .694], [.124, .421], [.08, .434], [.156, .167], [.105, -.147]];
  plate('bls-tall-center-navy-crown', 'body', blue, crest, .138, [.058, 3.351, -.009]);
  loft('bls-crown-enamel', 'body', cobalt, [[.09, 3.386, .118, .089], [.077, 3.658, .094, .066],
    [.021, 3.88, .076, .046], [-.09, 4.103, .014, .008]], xAxis, 8, '#719de1');
  const crown = [[-.273, .325], [-.118, .224], [0, .426], [.126, .239], [.268, .32], [.193, .081],
    [.172, .014], [0, -.205], [-.175, .023], [-.231, .073]];
  plate('bls-gold-forehead-crown', 'accent', gold, crown, .074, [.097, 3.143, .307], [0, .114, -.072]);
  plate('bls-crown-dark-inset', 'dark', midnight, [[-.217, .287], [0, .18], [.202, .287],
    [.125, .107], [0, -.138], [-.156, .097]], .024, [.104, 3.155, .354], [0, .115, -.071]);
  plate('bls-crown-nose-ridge', 'accent', pale, [[-.035, .251], [.042, .118], [0, -.205], [-.034, .041]],
    .022, [.112, 3.178, .386]);
  for (const s of sides) {
    oval('bls-narrow-pale-eye-' + s, 'eye', '#eaf4c4', [.123 + s * .109, 2.958 - s * .011, .373 - s * .01],
      [.069, .022, .016], [0, .096, s * .274 - .083]);
    sphere('bls-pupil-' + s, 'dark', [.127 + s * .111, 2.959 - s * .011, .389 - s * .01], [.014, .02, .009], 0, midnight);
    gem('bls-crown-ruby-' + s, ruby, [.109 + s * .111, 3.294, .387 - s * .014], .039);
    const horn = [[.078, -.043], [.164, .202], [.259, .181], [.316, .298], [.562, .578],
      [.488, .379], [.421, .094], [.367, .159], [.226, -.111]];
    plate('bls-swept-blue-side-crown-' + s, 'body', blue, horn.map(([x, y]) => [s * x, y]), .119, [.068, 3.359, .016]);
    loft('bls-side-crown-jade-edge-' + s, 'body', cobalt, [[.061 + s * .207, 3.387, .073, .038],
      [.061 + s * .339, 3.552, .078, .056], [.061 + s * .472, 3.793, .077, .046],
      [.061 + s * .552, 3.916, .015, .011]], zAxis, 8, '#62a4ed');
    const cheek = [[.151, .108], [.23, .231], [.278, .174], [.233, -.226], [.177, -.321], [.145, -.089]];
    plate('bls-layered-blue-cheek-guard-' + s, 'body', blue, cheek.map(([x, y]) => [s * x, y]), .181, [.084, 3.06, .181]);
    loft('bls-layered-gold-cheek-guard-' + s, 'accent', gold, [[.094 + s * .209, 3.282, .272, .035],
      [.094 + s * .268, 3.178, .258, .029], [.094 + s * .203, 2.831, .263, .019]], xAxis, 7);
    oval('bls-neck-taper-' + s, 'accent', gold, [.071 + .255 * s, 2.474, .242], [.071, .214, .054], [0, .085, -.317 * s]);
    loft('bls-gold-visor-ridge-' + s, 'accent', pale, [[.102, 2.965, .39, .016], [.114 + s * .197, 3.085, .34, .022],
      [.08 + s * .242, 3.193, .284, .025]], zAxis, 7);
    const collar = [[.025, .289], [.161, .197], [.339, .258], [.402, -.206], [.096, -.282]];
    plate('bls-purple-high-collar-' + s, 'dark', midnight, collar.map(([x, y]) => [s * x, y]), .153, [.044, 2.591, .101]);
    loft('bls-collar-gold-rim-' + s, 'accent', gold, collar.map(([x, y]) => [.044 + s * x, y + 2.591, .202, .026]), zAxis, 8, pale);
    gem('bls-collar-stud-' + s, pale, [.053 + s * .255, 2.645, .194], .035);
    const x = s * .654, y = 2.439 - s * .064, z = -s * .142;
    oval('bls-bulbous-blue-shoulder-' + s, 'body', blue, [x, y, z], [.355, .428, .353], [0, 0, -.202 * s]);
    const spur = [[-.198, -.193], [-.26, .322], [-.138, .669], [.01, .984], [.234, 1.554],
      [.176, 1.048], [.134, .686], [.183, .471], [.365, .19], [.247, .152], [.307, -.002], [.098, -.235]];
    plate('bls-tall-gold-shoulder-spike-' + s, 'accent', gold, spur.map(([u, v]) => [s * u, v]), .148, [x, y, z + .061]);
    plate('bls-dark-shoulder-spike-inlay-' + s, 'dark', midnight, [[-.181, .247], [-.12, .521], [.197, 1.444],
      [.042, .695], [.136, .423], [.213, .159], [.06, -.022]].map(([u, v]) => [s * u, v]), .035, [x, y, z + .161]);
    loft('bls-shoulder-spine-' + s, 'accent', copper, [[x - s * .24, y + .233, z + .169, .047],
      [x - s * .09, y + .785, z + .121, .036], [x + s * .23, y + 1.53, z + .084, .008]], zAxis, 7, pale);
    oval('bls-enamel-epaulet-' + s, 'body', cobalt, [x + s * .038, y, z + .269], [.274, .352, .184]);
    loft('bls-rolled-gold-shoulder-border-' + s, 'accent', gold, [[x - s * .231, y + .334, z + .23, .061],
      [x + s * .039, y + .306, z + .394, .056], [x + s * .239, y + .073, z + .35, .053],
      [x + s * .196, y - .177, z + .378, .052], [x - s * .046, y - .233, z + .427, .044],
      [x - s * .181, y - .074, z + .414, .042], [x + s * .057, y + .048, z + .451, .063]], zAxis, 10, pale);
    oval('bls-pectoral-' + s, 'body', blue, [.105 + s * .245, 2.159, .181], [.281, .216, .172], [0, .093, s * .245]);
    plate('bls-gold-breastplate-facet-' + s, 'accent', gold, [[0, 2.421], [s * .079, 2.322], [s * .239, 2.437],
      [s * .39, 2.205], [s * .209, 2.246], [s * .097, 1.984], [0, 1.938]], .091, [.167, 0, .342]);
    plate('bls-dark-chest-inset-' + s, 'dark', midnight, [[s * .039, 2.326], [s * .134, 2.273], [s * .203, 2.14],
      [s * .086, 2.045]], .021, [.167, 0, .401]);
    gem('bls-ruby-chest-detail-' + s, ruby, [.17 + s * .15, 2.165, .419], .049);
    loft('bls-gilded-temple-'+s,'accent',gold,[
      [.088+s*.254,3.151,.249,.031],[.084+s*.301,3.374,.141,.029],
      [.06+s*.416,3.597,.13,.021],[.058+s*.545,3.899,.087,.007]],zAxis,7,pale);
    loft('bls-temple-scroll-'+s,'body',cobalt,[
      [.1+s*.133,3.226,.344,.039],[.101+s*.209,3.372,.237,.061],
      [.073+s*.281,3.563,.139,.032],[.038+s*.176,3.746,.11,.008]],zAxis,8,blue);
    loft('bls-visor-temple-'+s,'dark',midnight,[
      [.119+s*.173,2.897,.33,.041],[.096+s*.203,3.056,.34,.023],
      [.093+s*.181,3.212,.327,.012]],zAxis,7,ink);
    loft('bls-gold-collar-flourish-'+s,'accent',gold,[
      [.063+s*.208,2.534,.327,.034],[.073+s*.175,2.391,.414,.029],
      [.072+s*.279,2.326,.391,.027],[.058+s*.327,2.364,.363,.018]],zAxis,8,pale);
    loft('bls-shoulder-cusp-'+s,'body',midnight,[[x-s*.183,y+.312,z+.306,.046],
      [x-s*.069,y+.451,z+.218,.089],[x+s*.127,y+.366,z+.251,.087],
      [x+s*.262,y+.152,z+.213,.018]],zAxis,8,cobalt);
    loft('bls-shoulder-cusp-trim-'+s,'accent',gold,[[x-s*.173,y+.326,z+.347,.028],
      [x-s*.068,y+.503,z+.269,.032],[x+s*.167,y+.412,z+.282,.031],
      [x+s*.257,y+.166,z+.219,.013]],zAxis,7,pale);
    for(let j=0;j<3;j++) {
      const t=.151*j;
      plate('bls-flank-scallop-'+s+'-'+j,'dark',midnight,
        [[0,0],[s*.175,.163],[s*.317,.151],[s*.225,.016],[s*.13,-.081],[0,-.041]],.105,[.096,1.536+t,.256]);
      loft('bls-flank-border-'+s+'-'+j,'accent',gold,[[.111+s*.093,1.483+t,.329,.017],
        [.112+s*.199,1.534+t,.326,.032],[.106+s*.289,1.678+t,.286,.017]],zAxis,6,pale);
    }
    const leg = s * .389;
    plate('bls-fluted-knee-'+s,'dark',midnight,
      [[0,.197],[s*.21,.089],[s*.135,-.19],[s*.042,-.301],[-s*.139,-.132],[-s*.17,.063]],
      .061,[leg,.806,.262]);
    loft('bls-knee-filigree-'+s,'accent',gold,[[leg-s*.16,.867,.301,.02],
      [leg,.76,.327,.031],[leg+s*.16,.889,.316,.025],[leg+s*.187,1.033,.273,.007]],zAxis,7,pale);
    loft('bls-boot-instep-'+s,'accent',gold,[[s*.466,.358,.187,.041],
      [s*.482,.276,.357,.048],[s*.558,.159,.523,.018]],xAxis,8,pale);
    loft('bls-shin-facet-'+s,'body',cobalt,[[leg,.783,.261,.071],
      [s*.435,.573,.21,.122],[s*.468,.25,.216,.054]],xAxis,8,blue);
    loft('bls-blue-thigh-' + s, 'body', blue, [[s * .189, 1.438, 0, .23], [s * .299, 1.166, .044, .249],
      [leg, .799, .086, .182]], xAxis, 14, cobalt);
    loft('bls-blue-shin-' + s, 'body', midnight, [[leg, .802, .067, .187],
      [s * .447, .594, .003, .196], [s * .469, .146, .102, .131]], xAxis, 12, blue);
    oval('bls-blue-gold-boot-' + s, 'body', blue, [s * .49, .165, .243], [.191, .162, .33], [0, s * .246, 0]);
    loft('bls-leg-gold-front-line-' + s, 'accent', gold, [[s * .312, 1.276, .271, .03], [leg, .881, .262, .067],
      [s * .411, .643, .213, .032], [s * .467, .204, .247, .023]], xAxis, 8, pale);
    const hip = [[.144, .115], [.334, .194], [.555, -.124], [.799, -.862], [.33, -.647]];
    plate('bls-flared-purple-hip-armor-' + s, 'dark', midnight, hip.map(([a, b]) => [s * a, b]), .184, [0, 1.483, -.154]);
    loft('bls-hip-armor-gold-edge-' + s, 'accent', gold, hip.slice(0, 4).map(([a, b]) => [s * a, 1.482 + b, -.044, .03]), zAxis, 8);
    plate('bls-leg-gilt-chevron-' + s, 'accent', gold, [[0, .182], [.19, .089], [.011, -.275],
      [.042, .024], [-.128, .081]].map(([a, b]) => [a * s, b]), .057, [leg, 1.055, .269]);
  }
  plate('bls-pointed-gold-waist-plate', 'accent', gold, [[-.307, .154], [-.142, .113], [0, .154], [.203, .067],
    [.272, .131], [.169, -.243], [0, -.501], [-.17, -.212]], .107, [.071, 1.461, .261]);
  plate('bls-black-waist-inlay', 'dark', midnight, [[-.197, .069], [0, .026], [.22, .054], [.11, -.202],
    [0, -.381], [-.134, -.14]], .027, [.071, 1.461, .337]);
  plate('bls-waist-emblem', 'accent', pale, [[-.176, .084], [-.041, .072], [0, .176], [.044, .071],
    [.187, .088], [.061, .021], [0, -.212], [-.038, .016]], .029, [.071, 1.337, .371]);
  for (let i = 0; i < 3; i++) oval('bls-abdominal-segment-' + i, 'accent', i % 2 ? copper : gold,
    [.151, 1.599 + i * .155, .26], [.241, .141, .119], [0, 0, -.461]);
  gem('bls-central-red-chest-jewel', ruby, [.197, 1.769, .391], .072);

  // In the illustration the raised hand crosses the chest. Assign its arm,
  // fingers and ornament to the same moving joint, even on the opposite side.
  loft('gauntlet-1-bls-elbow-fin','accent',gold,[[-.759,1.713,.606,.056],[-1.056,1.539,.437,.079],
    [-1.218,1.456,.275,.047],[-1.346,1.626,.158,.008]],zAxis,8,pale);
  loft('gauntlet-1-bls-cuff-crest','dark',midnight,[[-.887,1.647,.581,.083],[-.62,1.771,.76,.099],
    [-.415,1.864,.856,.055]],zAxis,8,cobalt);
  loft('gauntlet-1-bls-cuff-trim','accent',gold,[[-.912,1.612,.604,.019],[-.62,1.744,.859,.036],
    [-.415,1.864,.921,.029]],zAxis,8,pale);
  loft('gauntlet--1-bls-gilded-wrist','accent',gold,[[.704,1.957,.079,.031],[.884,1.793,.216,.043],
    [.91,1.546,.257,.027]],zAxis,8,pale);
  gem('gauntlet--1-bls-ruby',ruby,[.869,1.807,.241],.072);
  const elbow = [-.914, 1.619, .376], wrist = [-.35, 1.896, .731];
  rod('upper-arm-1-bls-blue', 'body', [-.734, 2.314, .154], elbow, .216, .157, blue);
  oval('upper-arm-1-bls-bicep', 'body', cobalt, [-.792, 2.007, .267], [.218, .282, .201]);
  loft('gauntlet-1-bls-blue', 'body', blue, [[...elbow, .211], [-.704, 1.649, .557, .216],
    [...wrist, .122]], xAxis, 14, cobalt);
  oval('gauntlet-1-bls-gold-cuff', 'accent', gold, wrist, [.128, .213, .178], [0, -.584, .458]);
  armoredHand(tools, 'hand-1-bls', [-.206, 1.951, .799], blue, gold);
  rod('upper-arm--1-bls-blue', 'body', [.647, 2.154, -.107], [.738, 1.866, -.061], .193, .165, blue);
  loft('gauntlet--1-bls-blue', 'body', cobalt, [[.721, 1.947, -.081, .17], [.847, 1.761, .02, .197],
    [.92, 1.456, .106, .126]], xAxis, 12, blue);
  arc('gauntlet--1-bls-cuff', 'accent', gold, [.91, 1.478, .113], .151, .047, [PI / 2, 0, .247]);
  armoredHand(tools, 'hand--1-bls', [.957, 1.336, .139], blue, '#465eb7');
  plate('gauntlet-1-bls-swept-border', 'accent', gold, [[-.17, .061], [-.036, .024], [.302, .155], [.163, -.114],
    [-.207, -.247], [-.069, -.107], [-.249, -.099]], .11, [-.858, 1.464, .421]);
  plate('gauntlet-1-bls-cuff-inlay', 'dark', midnight, [[-.116, .046], [.047, .052], [.227, .115],
    [.095, -.056], [-.14, -.186], [-.034, -.053]], .044, [-.858, 1.467, .489]);
  const near = [-.257, 2.218, .956];
  const emblem = [[-.046, -.124], [-.121, .312], [-.432, .937], [-.752, 1.321],
    [-1.128, 1.701], [-.784, 1.609], [-.485, 1.459], [-.403, 1.223],
    [-.276, 1.247], [-.128, 1.028], [.094, .593], [.159, .211], [.252, .236], [.132, -.019]];
  plate('sword-bls-broad-silver-blade', 'body', '#b1cedf', emblem, .102, near);
  plate('sword-bls-blade-bright-edge', 'accent', '#effaff', [...emblem.slice(0, 5), [-.699, 1.331],
    [-.357, .93], [-.047, .313]], .024, [near[0], near[1], 1.019]);
  plate('sword-bls-blade-facet', 'dark', '#5971a0', [[-.846, 1.52], [-.438, 1.143],
    [.119, .147], [.016, .201], [-.24, .728]], .021, [near[0], near[1], 1.019]);
  plate('sword-bls-gold-winged-guard', 'accent', gold, [[-.194, -.245], [.084, .102], [.29, .298],
    [.317, .231], [.161, .071], [-.142, -.26]], .138, near);
  rod('sword-bls-long-gold-grip', 'accent', [-.282, 1.739, .684], [-.198, 2.283, .939], .056, .054, gold);
  loft('sword-bls-back-edge','accent',gold,[
    [-1.374,3.911,1.015,.009],[-.997,3.805,1.023,.031],
    [-.739,3.674,1.022,.028],[-.662,3.448,1.019,.011]],zAxis,7,pale);
  loft('sword-bls-crossguard','accent',copper,[
    [-.562,1.913,.921,.041],[-.276,2.184,1.025,.071],
    [-.081,2.347,1.031,.057],[.035,2.497,.983,.009]],zAxis,8,pale);
  gem('sword-bls-guard-gem',ruby,[-.246,2.208,1.097],.057);
  const crestAt = [1.166, 1.031, .329];
  const badge = [[-.296, -.773], [-.137, .083], [-.026, .597], [.053, .439],
    [.129, .794], [.326, .229], [.213, -.423], [-.094, -.703]];
  loft('bls-shield-center-spine','accent',gold,[[.903,.294,.424,.013],
    [1.128,.827,.485,.057],[1.224,1.276,.497,.063],[1.295,1.82,.38,.009]],zAxis,8,pale);
  loft('bls-shield-hook','accent',copper,[[1.27,1.369,.423,.028],
    [1.385,1.562,.493,.033],[1.441,1.301,.452,.046],[1.376,.714,.443,.022]],zAxis,7,gold);
  gem('bls-shield-gem',ruby,[1.22,1.243,.538],.059);
  for(const s of sides) {
    plate('bls-collar-motif-'+s,'accent',pale,
      [[s*.041,.233],[s*.142,.121],[s*.097,.081],[s*.169,.036],[s*.128,-.094],
        [s*.106,.013],[s*.032,.031],[s*.093,.099]],.03,[.069,2.548,.351]);
    loft('bls-skirt-cusp-'+s,'body',cobalt,[[s*.262,1.433,.064,.043],
      [s*.47,1.336,.08,.113],[s*.611,.97,.031,.083],[s*.784,.64,-.018,.016]],xAxis,8,midnight);
    loft('bls-skirt-bevel-'+s,'accent',gold,[[s*.265,1.487,.146,.028],
      [s*.479,1.343,.189,.033],[s*.646,.94,.096,.019],[s*.782,.634,-.011,.009]],xAxis,7,pale);
  }
  plate('bls-long-black-gold-shield', 'accent', gold, badge, .133, crestAt);
  plate('bls-long-shield-dark-inlay', 'dark', ink, badge.map(([x, y]) => [x * .793, y * .863]), .027, [1.166, 1.031, .41]);
  plate('bls-long-shield-blue-inlay', 'body', cobalt, [[-.19, -.562], [-.047, -.019], [.123, .381], [.181, .036],
    [.112, -.303]], .021, [1.166, 1.031, .441]);
  for (let i = 0; i < 3; i++) rod('bls-shield-inlay-' + i, 'accent', [1.042 + .063 * i, .643 + .193 * i, .467],
    [1.313 + .027 * i, .887 + .19 * i, .467], .029, .022, pale);
}

function blossom({ sphere, loft, plate, oval }) {
  const cream = '#f3dacf', pink = '#e16a8f', plum = '#6f5e74', silk = '#fff9ff';
  const lavender = '#cbc2e6', shade = '#ae8f85', hair = '#f4e3ca', amber = '#ef8147', cocoa = '#794333';
  // The face is turned toward the viewer's right, the ear line tilted with it.
  const head = (u, v, z, ...r) => [-.423 + .935 * u - .354 * v, 2.748 + .354 * u + .935 * v, z + .159, ...r];
  loft('ash-rounded-bob-hair', 'dark', shade, [head(0, -.218, -.047, .376, .256),
    head(0, .03, -.062, .548, .321), head(0, .298, -.104, .412, .269),
    head(0, .424, -.074, .193, .144)], [.935, .354, 0], 16, hair);
  loft('ash-visible-face', 'body', cream, [head(.079, -.329, .251, .054, .044),
    head(.054, -.247, .144, .239, .181), head(.032, -.093, .136, .305, .252),
    head(.027, .161, .131, .319, .249), head(0, .318, .084, .236, .183)],
    [.935, .354, 0], 18, '#fff0df');
  const pitch = [0, 0, .361];
  for (const s of sides) {
    const x = .046 + s * .141;
    // Layer both canthi and the lash line over the convex eye surface.
    loft('ash-outer-lash-'+s, 'dark', '#512834', [
      head(x-s*.091,-.047,.383,.007), head(x-s*.032,.004,.391,.015),
      head(x+s*.056,.015,.384,.017), head(x+s*.102,-.019,.355,.012),
      head(x+s*.139,.002,.336,.004)], zAxis, 6);
    loft('ash-lower-lid-'+s, 'dark', '#aa705b', [
      head(x-s*.077,-.093,.372,.004), head(x+s*.007,-.131,.38,.008),
      head(x+s*.084,-.097,.359,.005)], zAxis, 6);
    for(let i=0;i<3;i++) {
      const t=(i-1)*.025;
      loft('ash-cheek-freckle-'+s+'-'+i, 'accent', '#eb9891', [
        head(x+s*(.034+t),-.165,.357,.003),head(x+s*(.047+t),-.143,.36,.006)],zAxis,5);
    }
    sphere('ash-iris-gleam-'+s, 'eye', head(x+.034,-.068,.404), [.01,.009,.006],0,'#ffecdb');
    oval('ash-brown-eye-white-' + s, 'body', '#fff9eb', head(x, -.064, .349), [.103, .071, .027], pitch);
    oval('ash-brown-eye-iris-' + s, 'eye', '#985434', head(x + .015, -.064, .371), [.053, .061, .026], pitch);
    sphere('ash-eye-pupil-' + s, 'dark', head(x + .013, -.054, .395), [.028, .039, .012], 0, cocoa);
    sphere('ash-eye-highlight-' + s, 'eye', head(x, -.031, .407), [.022, .025, .009], 0, '#ffffff');
    sphere('ash-iris-lower-light-' + s, 'eye', head(x + .035, -.097, .387), [.019, .012, .01], 0, '#ffdca8');
    loft('ash-almond-upper-eyelid-' + s, 'dark', cocoa, [head(x - s * .094, -.053, .377, .009),
      head(x - s * .034, .006, .379, .013), head(x + s * .052, .013, .369, .016),
      head(x + s * .116, -.022, .336, .007)], zAxis, 6);
    loft('ash-soft-eyebrow-' + s, 'dark', shade, [head(x - s * .086, .07, .39, .007),
      head(x + s * .02, .109, .363, .011), head(x + s * .082, .107, .33, .006)], zAxis, 6);
    sphere('ash-warm-cheek-blush-' + s, 'accent', head(x + s * .045, -.159, .331), [.052, .014, .013], 0, '#e9a7a0');
    const ear = [[.146, .301], [.283, .401], [.633, .484], [.554, .273], [.367, .124]];
    const earWorld = (u, v) => head(s * u, v, 0).slice(0, 2);
    plate('ash-pointed-animal-ear-' + s, 'body', hair, ear.map(([u, v]) => earWorld(u, v)), .095, [0, 0, .168]);
    plate('ash-soft-pink-inner-ear-' + s, 'accent', '#eac1be',
      [[.249, .302], [.558, .438], [.499, .293], [.359, .184]].map(([u, v]) => earWorld(u, v)), .027, [0, 0, .229]);
    for (let i = 0; i < 4; i++) {
      const h = .108 * i;
      const braid = [head(s * (.094 + h * .35), .367, .077 - h * .37, .116, .107),
        head(s * (.262 + h * .57), .254, .217 - h * .712, .147, .121),
        head(s * (.327 + h * .592), .006, .266 - h * .894, .106, .125),
        head(s * (.277 + h * .612) + .027, -.207 + h * .24, .289 - h * .917, .094, .085),
        head(s * (.197 + h * .616) + .073, -.321 + h * .216, .314 - h * .871, .019, .037)];
      loft('ash-individual-bob-lock-' + s + '-' + i, 'dark', i % 2 ? shade : '#d7beac', braid, zAxis, 9, hair);
      loft('ash-hair-side-highlight-' + s + '-' + i, 'body', hair, braid.map(([x, y, z, r]) =>
        [x, y, z + r * .923, .015]), zAxis, 6, '#fffaf0');
    }
    for(let i=0;i<3;i++) {
      const t=i*.061;
      loft('ash-silk-lock-'+s+'-'+i,'dark',shade,[head(s*(.154+t),.346,.213-t,.022),
        head(s*(.326+t),.169,.373-t,.029),head(s*(.391+t),-.031,.331-t,.036),
        head(s*(.312+t),-.202,.361-t,.009)],zAxis,6,hair);
    }
    loft('ash-temple-wisp-'+s, 'dark', '#a88a78', [head(s*.097,.339,.251,.018),
      head(s*.221,.198,.33,.023), head(s*.274,.058,.354,.017),
      head(s*.254,-.152,.361,.004)], zAxis,6,hair);
    loft('ash-outer-wisp-'+s,'dark', shade,[head(s*.287,.306,.156,.033),head(s*.448,.171,.172,.051),
      head(s*.562,-.042,.149,.037),head(s*.596,-.183,.154,.006)],zAxis,7,hair);
    loft('ash-ear-rim-'+s,'body',hair,[head(s*.313,.357,.235,.027),head(s*.47,.406,.229,.02),
      head(s*.634,.483,.184,.007)],zAxis,6,silk);
    const leaf = [[.016, -.039], [.037, .125], [.219, .245], [.229, .128], [.144, .024]];
    plate(s < 0 ? 'ash-orange-hair-bow-left' : 'ash-orange-hair-bow-right', 'accent', amber,
      leaf.map(([u, v]) => [s * u, v]), .058, head(0, .422, .047), pitch);
    loft('ash-bow-fold-' + s, 'accent', '#ffd08b', [head(0, .425, .083, .019),
      head(.098 * s, .491, .083, .026), head(.211 * s, .628, .084, .011)], zAxis, 6);
  }
  for (let i = -2; i <= 2; i++) {
    const u = i * .077;
    loft('ash-swept-crown-lock-' + i, 'dark', shade, [head(u - .051, .41, .044, .072),
      head(u - .049, .326, .242, .073), head(u + .016, .239, .328, .052),
      head(u + .068, .194, .354, .009)], zAxis, 8, hair);
  }
  sphere('ash-orange-hair-bow-knot', 'accent', head(0, .442, .064), [.103, .076, .089], 0, amber);
  sphere('ash-small-sculpted-nose', 'body', head(.078, -.148, .382), [.027, .019, .02], 0, cream);
  oval('ash-open-smiling-mouth', 'dark', '#8d474d', head(.089, -.218, .345), [.051, .027, .013], pitch);
  sphere('ash-small-pink-tongue', 'accent', head(.095, -.231, .357), [.029, .012, .008], 0, '#ffb9ba');
  loft('ash-long-soft-rear-hair-tail', 'dark', hair, [[-.638, 2.79, -.057, .119],
    [-.491, 2.348, -.318, .104], [-.063, 2.161, -.364, .073], [.318, 2.324, -.452, .024]], zAxis, 9);

  oval('ash-neck', 'body', cream, [-.301, 2.417, .186], [.148, .216, .178], pitch);
  loft('ash-dark-kimono-bodice', 'dark', plum, [[.021, 1.575, .04, .317, .217],
    [-.079, 1.842, .011, .308, .201], [-.199, 2.167, .031, .368, .247],
    [-.28, 2.388, .062, .239, .217]], xAxis, 16, '#ad9daf');
  loft('ash-soft-pink-neck-scarf', 'accent', pink, [[-.207, 2.116, .253, .083, .054],
    [-.271, 2.247, .155, .278, .197], [-.293, 2.418, .145, .241, .214]], xAxis, 12, '#ffd8e1');
  loft('ash-scarf-light-fold', 'body', '#fff1ec', [[-.479, 2.332, .244, .024],
    [-.281, 2.237, .349, .021], [-.043, 2.394, .283, .016]], zAxis, 7);
  loft('ash-orange-obi-belt', 'accent', amber, [[.016, 1.62, .039, .344, .273],
    [-.041, 1.774, .026, .376, .297], [-.066, 1.872, .027, .354, .229]], xAxis, 16, '#ffc082');
  loft('ash-flared-white-kimono-skirt', 'body', silk, [[-.023, 1.721, .047, .286, .206],
    [.092, 1.509, -.013, .442, .291], [.241, 1.233, -.064, .614, .388],
    [.348, 1.076, -.081, .674, .449]], xAxis, 24, lavender, .106);
  for (const s of sides) {
    plate(s < 0 ? 'ash-charcoal-obi-bow-left' : 'ash-charcoal-obi-bow-right', 'dark', plum,
      [[0, .075], [s * .347, .121], [s * .366, -.186], [s * .143, -.113], [0, -.038]],
      .075, [-.037, 1.681, .291], pitch);
    loft('ash-collar-' + s, 'dark', '#877388', [[-.312 + s * .248, 2.295, .162, .06],
      [-.212 + s * .167, 2.061, .258, .041], [-.087 + s * .128, 1.827, .247, .023]], zAxis, 8);
    const sleeve = s > 0 ? 'mage-glove-1-ash-' : 'ash-left-';
    const cuff = s > 0 ? [1.122, 2.358, .179] : [-1.19, 1.574, .171];
    const upper = s > 0 ? [.084, 2.276, .035] : [-.417, 2.105, 0];
    const width = s > 0 ? .448 : .391;
    // The openings flare at the far end. The hands stay recessed in the folds.
    loft(sleeve + 'large-sleeve', 'body', silk, [[...upper, .168, .171],
      [s > 0 ? .398 : -.716, s > 0 ? 2.204 : 1.986, -.026, .279, .237],
      [s > 0 ? .773 : -.95, s > 0 ? 2.314 : 1.813, .057, width * .978, .314],
      [...cuff, width, .337]], [0, 1, 0], 24, '#ede9ff', .133);
    oval(sleeve + 'lining', 'dark', lavender, cuff, [.071, width * .844, .269], [0, 0, s > 0 ? .051 : .487]);
    sphere(s > 0 ? 'mage-hand-1-ash-small-hand' : 'ash-left-small-hand', 'body',
      [cuff[0] + s * .055, cuff[1] + .04, .173], [.076, .066, .069], 0, cream);
    for (const h of [-1, 1]) loft(sleeve + 'hem-fold-' + h, 'body', lavender, [
      [upper[0] + .117 * s, upper[1] + .084 * h, .133, .024],
      [s > 0 ? .648 : -.911, (s > 0 ? 2.283 : 1.791) + .111 * h, .314, .033],
      [cuff[0] - s * .096, cuff[1] + h * .164, .389, .017]], zAxis, 6, silk);
    loft(sleeve+'pink-seam', 'accent', '#eba2b7', [
      [cuff[0]-s*.153,cuff[1]+width*.79,.28,.009],
      [cuff[0]-s*.101,cuff[1]+width*.45,.463,.016],
      [cuff[0]-s*.072,cuff[1]-.061,.519,.017],
      [cuff[0]-s*.071,cuff[1]-width*.72,.359,.008]], xAxis,7,'#ffcbd1');
    loft(sleeve+'satin-crease', 'body', silk, [
      [upper[0]+s*.08,upper[1]+.137,.103,.024],
      [s*.79, cuff[1]+.07,.343,.066],[cuff[0]-s*.159,cuff[1]+.291,.35,.011]],zAxis,7,lavender);
    for(let i=0;i<4;i++) {
      const y=cuff[1]+.078-i*.025, dx=cuff[0]+s*.092;
      loft(sleeve+'digit-'+i, 'body', cream, [[dx,y,.196,.016],
        [dx+s*(.052-i*.005),y+.008,.216,.017],[dx+s*(.08-i*.006),y+.004,.202,.012]],zAxis,5);
    }
    loft('ash-obi-tail-'+s,'dark',plum,[[-.033,1.688,.314,.048,.023],
      [.094+s*.232,1.557,.356,.089,.034],[.262+s*.321,1.31,.379,.073,.041]],xAxis,8,'#aa8d9f');
    loft('ash-bow-ridge-'+s,'accent','#e59077',[[-.021,1.719,.365,.012],
      [-.026+s*.151,1.757+s*.059,.358,.023],[-.045+s*.271,1.746+s*.11,.348,.007]],zAxis,6);
    const knee = s > 0 ? [.396, .695, .077] : [.59, .779, -.238];
    const foot = s > 0 ? [.91, .272, -.031] : [.849, .567, -.439];
    loft('ash-bare-child-leg-' + s, 'body', cream, [[s * .156 + .207, 1.332, -.107, .147],
      [.336 + s * .094, .942, -.066, .138], [...knee, .114]], zAxis, 10);
    sphere('ash-rounded-knee-' + s, 'body', knee, [.115, .114, .114], 0, cream);
    loft('ash-bare-tapered-shin-' + s, 'body', cream, [[...knee, .113],
      [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2, (knee[2] + foot[2]) / 2, .094],
      [...foot, .068]], zAxis, 10);
    oval('ash-small-bare-foot-' + s, 'body', cream, foot, [.085, .172, .085], [0, 0, .562]);
    for (let i = 0; i < 5; i++) sphere('ash-rounded-toe-' + s + '-' + i, 'body',
      [foot[0] + .082 + (i - 2) * .012, foot[1] - .137, foot[2] + (i - 2) * .028], [.022, .03, .022], 0, cream);
  }
  for (let i = 0; i < 5; i++) {
    const x = .471 * cos(i * PI / 4);
    loft('ash-skirt-fold-' + i, 'body', '#d9d3e6', [[-.021 + x * .439, 1.677, .218, .027],
      [.124 + x * .78, 1.379 + x * .43, .336 - x * x * .632, .041],
      [.298 + x, 1.099 + x * .491, .375 - x * x * .731, .029]], xAxis, 8, '#faf3fd');
  }
  sphere('ash-obi-front-knot', 'dark', [-.039, 1.686, .339], [.094, .078, .043], 0, plum);
  // Small, closed cups form the blossoms and scattered falling petals.
  const flowers = [[.717, 3.188, -.197], [1.136, 3.451, -.33], [-.994, 1.063, -.033], [1.174, 1.298, -.42]];
  flowers.forEach(([x, y, z], i) => {
    for (let j = 0; j < 5; j++) {
      const t = j * PI * .4 + i * .371;
      plate('ash-blossom-' + i + '-petal-' + j, 'accent', j % 2 ? '#ffddea' : '#ffaac8',
        [[0, 0], [.044, .041], [.052, .103], [.021, .131], [0, .115], [-.029, .135], [-.062, .079], [-.041, .031]],
        .025, [x, y, z], [.214, -.191, t]);
    }
    sphere('ash-blossom-center-' + i, 'eye', [x, y, z + .013], [.034, .034, .027], 0, '#ffe187');
  });
  [[.13, 3.402, .125], [.643, 2.865, .331], [1.353, 2.913, .072], [1.337, 1.851, .387], [.628, 1.737, .534],
    [.101, .609, .229], [-.654, .664, .154], [-1.29, 2.281, .417], [-1.199, 2.786, .074]].forEach(([x, y, z], i) =>
    loft('ash-falling-petal-' + i, 'accent', pink, [[x, y, z, .013], [x + sin(i * 3.6) * .053, y + .077, z + .027, .047, .021],
      [x + sin(i * 3.6) * .091, y + .119, z + .055, .018, .013]], xAxis, 6, silk));
}


const sculptors = {
  'segmented-cyber-serpent': cyberDragon,
  'silver-neos-hero': neos,
  'gold-armored-utopia': utopia,
  'blue-gold-chaos-knight': envoy,
  'spring-kimono-child': blossom
};

export function buildPopularStapleAnatomy(profile, helpers) {
  if (!Object.hasOwn(sculptors, profile.anatomy)) return false;
  sculptors[profile.anatomy](sculptor(helpers));
  return true;
}

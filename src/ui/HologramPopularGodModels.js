import * as THREE from 'three';

// Exact original-art IDs. This map adds presentation only; summons, protection,
// damage and variable ATK/DEF remain entirely owned by the native card scripts.
export const POPULAR_GOD_MODEL_PROFILES = Object.freeze(Object.fromEntries([
  ['10000020', { id: 'slifer-sky-dragon', family: 'dragon', anatomy: 'crimson-double-jawed-god', body: '#c83738', accent: '#f25c55', hair: '#241f26', eye: '#e9e55a', attack: 'dragon-burst', bodyMetalness: 0.22, bodyRoughness: 0.42, accentMetalness: 0.3, referenceArt: '/cards/cropped/10000020.jpg' }],
  ['10000000', { id: 'obelisk-tormentor', family: 'warrior', anatomy: 'azure-armored-god', body: '#568ea8', accent: '#94bdc8', hair: '#183d50', eye: '#adf0e9', attack: 'impact', bodyMetalness: 0.22, bodyRoughness: 0.53, referenceArt: '/cards/cropped/10000000.jpg' }],
  ['10000010', { id: 'winged-dragon-ra', family: 'dragon', anatomy: 'golden-mechanical-sun-god', body: '#c89526', accent: '#f5d45b', hair: '#463116', eye: '#dbecbd', attack: 'dragon-burst', bodyMetalness: 0.54, bodyRoughness: 0.35, accentMetalness: 0.4, referenceArt: '/cards/cropped/10000010.jpg' }]
].map(([id, profile]) => [id, Object.freeze(profile)])));

/** Three closed-volume anatomies, using the existing batched, articulated rig. */
export function buildPopularGodMonsterAnatomy(profile, build) {
  const { part, sphere, rod } = build;
  const sides = [-1, 1];
  const mirror = (sign, rows) => rows.map(([x, ...rest]) => [x * sign, ...rest]);
  const { sin, cos, PI } = Math;
  const front = [0, 0, 1], across = [1, 0, 0], vertical = [0, 1, 0];

  function volume(name, material, positions, uv, indices, colors) {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    part(name, geometry, material, [0, 0, 0]);
  }

  // A section lists centre, width and optional depth. Transporting the first
  // cross axis around the bend keeps blades, muscle bellies and curled claws
  // continuous. A single cap centre per end closes the last polygon exactly.
  function sweep(name, material, rows, color, tip = color, axis = front, radial = 8, subdivisions = 2) {
    const points = rows.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const path = new THREE.CatmullRomCurve3(points);
    const base = new THREE.Color(color), end = new THREE.Color(tip);
    const u = new THREE.Vector3(...axis), v = new THREE.Vector3(), vertex = new THREE.Vector3();
    const positions = [], uv = [], indices = [], colors = [];
    const n = (rows.length - 1) * subdivisions;
    for (let row = 0; row <= n; row++) {
      const t = row / n, center = path.getPoint(t), tangent = path.getTangent(t);
      if (Math.abs(tangent.dot(u)) > .97) {
        if (Math.abs(tangent.x) < .85) u.set(1, 0, 0);
        else u.set(0, 1, 0);
      }
      v.crossVectors(tangent, u).normalize();
      u.crossVectors(v, tangent).normalize();
      const i = Math.min(Math.floor(row / subdivisions), rows.length - 2);
      const blend = j => THREE.MathUtils.lerp(rows[i][j] ?? rows[i][3], rows[i + 1][j] ?? rows[i + 1][3],
        row / subdivisions - i);
      const width = blend(3), depth = blend(4);
      for (let col = 0; col < radial; col++) {
        const a = 2 * PI * col / radial;
        vertex.copy(center).addScaledVector(u, width * cos(a)).addScaledVector(v, depth * sin(a));
        positions.push(...vertex.toArray());
        uv.push(col / radial, t);
        const shade = .67 + .33 * Math.max(0, cos(a));
        colors.push(...base.clone().lerp(end, t * t).multiplyScalar(shade).toArray());
        if (row === n) continue;
        const p = row * radial + col, q = row * radial + (col + 1) % radial;
        indices.push(p, q, p + radial, q, q + radial, p + radial);
      }
    }
    for (const row of [0, n]) {
      const center = positions.length / 3;
      positions.push(...points[row ? points.length - 1 : 0].toArray());
      colors.push(...(row ? end : base).toArray());
      uv.push(.5, .5);
      for (let j = 0; j < radial; j++) {
        const a = row * radial + j, b = row * radial + (j + 1) % radial;
        if (row) indices.push(center, a, b);
        else indices.push(center, b, a);
      }
    }
    volume(name, material, positions, uv, indices, colors);
  }

  // Angular shields use a folded front and a deeper rear. The ridge picks
  // up highlights at oblique views, even on the small duel projection.
  function shield(name, material, edge, ridge, thickness, color, highlight) {
    const positions = [], colors = [], uv = [], indices = [];
    const upper = new THREE.Color(highlight), rim = new THREE.Color(color);
    const n = edge.length;
    const clockwise = THREE.ShapeUtils.isClockWise(edge.map(([x, y]) => new THREE.Vector2(x, y)));
    const contour = clockwise === (thickness > 0) ? edge.slice().reverse() : edge;
    for (const [x, y, z] of contour) {
      positions.push(x, y, z); colors.push(...rim.toArray()); uv.push(x, y);
    }
    positions.push(...ridge, ridge[0], ridge[1], ridge[2] - thickness);
    colors.push(...upper.toArray(), ...rim.clone().multiplyScalar(.42).toArray());
    uv.push(.5, .5, .5, .5);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      indices.push(i, j, n, j, i, n + 1);
    }
    // Shared positions are expanded here to preserve the blade's hard edges.
    const get = (array, size) => indices.flatMap(i => array.slice(i * size, (i + 1) * size));
    volume(name, material, get(positions, 3), get(uv, 2), indices.map((_, i) => i), get(colors, 3));
  }

  function slant(name, material, at, size, roll, tint, yaw = 0) {
    part(name, new THREE.SphereGeometry(1, 10, 6), material, at, size, [0, yaw, roll], tint);
  }
  function tube(name, material, points, width, segments, tint) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const radialSegments = 12, stride = radialSegments + 1;
    const geometry = new THREE.TubeGeometry(curve, segments, width, radialSegments, false);
    // Taper tight bends so the inside of a tube does not turn through itself.
    // Recompute surface normals for the resulting changing radius, once at
    // construction; the pose rig never uploads or changes this geometry.
    const position=geometry.attributes.position;
    for(let row=0;row<=segments;row++) {
      const t=row/segments,low=Math.max(0,t-.005),high=Math.min(1,t+.005);
      const distance=curve.getPointAt(high).distanceTo(curve.getPointAt(low));
      const curvature=curve.getTangentAt(high).distanceTo(curve.getTangentAt(low))/Math.max(distance,1e-8);
      const desiredRadius=width*(name==='slifer-continuous-looped-serpentine-body'?Math.min(1,.18+t*1.82):1);
      const radius=Math.min(desiredRadius,.4/Math.max(curvature,1e-8)),center=curve.getPointAt(t);
      for(let i=0;i<=radialSegments;i++) {
        const vertex=new THREE.Vector3().fromBufferAttribute(position,row*stride+i).sub(center).multiplyScalar(radius/width).add(center);
        position.setXYZ(row*stride+i,vertex.x,vertex.y,vertex.z);
      }
    }
    geometry.computeVertexNormals();
    // TubeGeometry duplicates the radial seam for UVs. Weld its shading normals
    // after reshaping the radius, while retaining the separate hard cap normal.
    const normals=geometry.attributes.normal;
    for(let row=0;row<=segments;row++) {
      const a=row*stride,b=a+radialSegments;
      const normal=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();
      normals.setXYZ(a,normal.x,normal.y,normal.z);normals.setXYZ(b,normal.x,normal.y,normal.z);
    }
    if(name==='slifer-continuous-looped-serpentine-body') {
      const colors=new Float32Array(position.count*3),red=new THREE.Color(tint),ventral=new THREE.Color('#171a21'),rib=new THREE.Color('#868b9a');
      for(let row=0;row<=segments;row++)for(let column=0;column<=radialSegments;column++) {
        const index=row*stride+column,front=normals.getZ(index)>.42;
        const color=front?((row*18/segments)%1<.18?rib:ventral):red;
        colors.set(color.toArray(),index*3);
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    }
    // Reuse the exact TubeGeometry boundary vertices to close both ends.
    // A sphere cap of the same radius can leave gaps between polygon facets.
    for (const [end, row, direction] of [['start',0,-1],['end',segments,1]]) {
      const center=curve.getPointAt(end==='start'?0:1),normal=curve.getTangentAt(end==='start'?0:1).multiplyScalar(direction);
      const positions=[...center.toArray()],normals=[...normal.toArray()],uv=[.5,.5],indices=[];
      for(let i=0;i<=radialSegments;i++) {
        const offset=(row*stride+i)*3;
        positions.push(...geometry.attributes.position.array.slice(offset,offset+3));
        normals.push(...normal.toArray());uv.push(.5+Math.cos(i*Math.PI*2/radialSegments)*.5,.5+Math.sin(i*Math.PI*2/radialSegments)*.5);
        if(i<radialSegments) indices.push(...(end==='start'?[0,i+1,i+2]:[0,i+2,i+1]));
      }
      const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));cap.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));cap.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));cap.setIndex(indices);
      part(`${name}-${end}-closed-cap`,cap,material,[0,0,0],undefined,undefined,tint);
    }
    part(name, geometry, material, [0, 0, 0], undefined, undefined, tint);
  }

  if (profile.anatomy === 'crimson-double-jawed-god') {
    const red = profile.body, shine = profile.accent, pale = '#ece6dc', garnet = '#821526';
    const spine = [[1.37,2.71,-.8],[1.54,2.03,-.74],[1.27,1.13,-.68],[.48,.84,-.65],
      [-.57,1.077,-.55],[-1.12,1.86,-.62],[-1.04,2.86,-.68],[-.44,3.23,-.746],
      [.152,2.81,-.637],[.162,1.909,-.484],[-.191,1.24,-.052],[-.152,.973,.362],
      [.259,1.164,.469],[.452,1.863,.333],[.311,2.453,.277],[-.104,2.838,.392]];
    tube('slifer-continuous-looped-serpentine-body', 'body', spine, .289, 104, red);
    const bodyCurve = new THREE.CatmullRomCurve3(spine.map(point => new THREE.Vector3(...point)));
    for (let i = 0; i < 16; i++) {
      const t = .046 + i * .036, p = bodyCurve.getPointAt(t), a = bodyCurve.getTangentAt(t);
      const radial = new THREE.Vector3(-a.y, a.x, -.42).normalize();
      const at = (r, back) => p.clone().addScaledVector(radial, r).addScaledVector(a, -back).toArray();
      const r = Math.min(.271, .059 + .438 * t);
      sweep('slifer-dorsal-spike-' + i, 'body', [[...at(r * .76, 0), .064, .122],
        [...at(r + .098, .087), .047, .077], [...at(r + .183, .216), .006]], garnet, red, front, 6, 1);
    }

    // The dark ventral plates bend on the inside of the rising neck. Each
    // rib follows the tangent rather than cutting through the red side shell.
    const neck = new THREE.CatmullRomCurve3(spine.slice(-4).map(p => new THREE.Vector3(...p)));
    for (let i = 0; i < 10; i++) {
      const t = .048 + .096 * i, p = neck.getPoint(t), a = neck.getTangent(t);
      const at = (x, rise, dz) => [p.x + a.y * x + a.x * rise, p.y - a.x * x + a.y * rise, p.z + dz];
      sweep('slifer-ebony-ventral-plate-' + i, 'dark', [[...at(-.207, .07, .181), .036, .086],
        [...at(0, 0, .252), .076, .133], [...at(.207, .07, .181), .036, .086]], '#0a0c14', '#241f26');
      sweep('slifer-silver-ventral-rib-' + i, 'accent', [[...at(-.207, .17, .185), .012],
        [...at(0, .083, .317), .018], [...at(.207, .17, .185), .012]], '#868b9a', '#868b9a', front, 6);
    }

    // A long, low spear projects beyond both rows of teeth. The setting
    // stands proud of the crest so the inset stone stays visible from above.
    sweep('slifer-long-red-armored-skull', 'body', [[-.017,2.929,-.066,.187,.186],
      [-.1,3.017,.442,.397,.301],[-.17,3.008,.934,.298,.172],[-.274,2.954,1.306,.123,.071]], red, shine, across, 12, 3);
    shield('slifer-angular-nasal-spear', 'body', [[-.499,3.023,.762],[-.286,2.903,1.464],
      [.186,3.111,.762],[-.077,3.363,.453]], [-.161,3.208,1.091], .446, garnet, '#ff8275');
    slant('slifer-gem-bezel', 'dark', [-.097,3.276,.8], [.193,.117,.14], -.085, '#180d19');
    slant('slifer-azure-forehead-gem', 'body', [-.098,3.334,.866], [.157,.1,.142], -.085, '#3b99bc');
    sphere('slifer-gem-highlight', 'eye', [-.131,3.394,.976], [.041,.015,.023], 0, '#c3fdff');
    sweep('slifer-upper-mouth-ebony-gap', 'dark', [[-.094,2.911,.544,.294,.14],
      [-.169,2.86,.963,.311,.133],[-.253,2.826,1.325,.142,.072]], '#241f26', '#100913', across);
    sweep('slifer-upper-mouth-red-ridge', 'body', [[-.084,2.778,.442,.317,.149],
      [-.154,2.728,.926,.304,.084],[-.261,2.669,1.324,.154,.059],[-.282,2.572,1.452,.019]], garnet, shine, across);
    slant('slifer-open-lower-mouth-cavity', 'dark', [-.079,2.564,.518], [.302,.324,.157], .069, '#140a18');
    sweep('jaw-slifer-long-red-lower-mandible', 'body', [[-.093,2.688,.428,.311,.118],
      [-.094,2.397,.657,.264,.136],[-.18,2.141,.991,.222,.109],
      [-.246,2.098,1.249,.153,.084],[-.292,2.033,1.387,.014]], garnet, shine, across);
    sweep('jaw-slifer-indigo-tongue', 'dark', [[-.089,2.39,.6,.167,.062],
      [-.178,2.253,.94,.164,.072],[-.227,2.222,1.196,.093,.018]], '#421a48', '#79619a', across);
    for (const s of sides) {
      const side = (a, b, c) => [s * a - .102, b, c];
      const mask = rows => mirror(s, rows).map(([x, ...rest]) => [x - .101, ...rest]);
      sweep('slifer-long-swept-crown-horn-' + s, 'body', mask([[.113,3.183,.402,.151,.108],
        [.214,3.39,.367,.119,.104],[.33,3.696,.234,.059,.053],[.41,4.017,.07,.006]]), garnet, shine, across);
      for (let i = 0; i < 3; i++) {
        const y = 3.197 - .167 * i, r = .926 - .048 * i;
        sweep('slifer-swept-cheek-blade-' + s + '-' + i, 'body', mask([[.134,y,.496,.193,.137],
          [.436,y + .087,.242,.147,.118],[r - .16,y + .234,-.036,.077,.073],
          [r,y + .47,-.351,.004]]), red, shine);
      }
      slant('slifer-eye-recess-' + s, 'dark', side(.274,3.031,.931), [.153,.088,.058], s * .391, '#210c19', s * .521);
      slant('slifer-yellow-eye-' + s, 'eye', side(.282,3.019,.978), [.113,.037,.034], s * .391, '#ffe76c', s * .521);
      sweep('slifer-swept-brow-' + s, 'body', mask([[.087,3.044,1.123,.032],
        [.293,3.129,.946,.073],[.435,3.201,.624,.093],[.576,3.347,.356,.013]]), red, shine);
      sweep('slifer-cheek-' + s, 'body', mask([[.241,3.026,.596,.129,.122],
        [.367,2.79,.552,.119,.128],[.289,2.533,.647,.074,.102],[.24,2.402,.875,.019]]), red, shine);
      sweep('jaw-slifer-hinge-' + s, 'body', mask([[.299,2.707,.673,.076],
        [.24,2.58,.752,.109],[.212,2.379,.897,.031]]), garnet, shine, front, 6);
      sweep('slifer-ivory-cheek-tusk-' + s, 'accent', mask([[.329,2.944,.738,.09],
        [.349,2.73,.881,.072],[.297,2.491,.958,.008]]), pale, '#9fb2c6');
      sweep('slifer-tusk-socket-' + s, 'body', mask([[.289,2.894,.618,.121],
        [.321,2.914,.779,.115],[.322,2.874,.829,.07]]), garnet, shine);
      for (let i = 0; i < 9; i++) {
        const t = Math.min(1, i / 6), z = .806 + t * .51;
        const width = i > 6 ? (8.5 - i) * .057 : .248 - .137 * t ** 3;
        const x = s * width - .138 - .104 * t;
        const lower = s * (.209 - .087 * t - .048 * Math.max(0, i - 6)) - .141 - .104 * t;
        const y = 2.994 - t * .099;
        rod('slifer-upper-small-fang-' + s + '-' + i, 'accent', [x,y,z], [x,y-.172,z+.016], i > 6 ? .031 : .046,.005,pale);
        if (i < 6) rod('slifer-middle-small-fang-' + s + '-' + i, 'accent', [x,2.743-.078*t,z],
          [x,2.591-.078*t,z+.022], .041,.004,pale);
        const low = 2.391 - .218 * t;
        rod('jaw-slifer-lower-fang-' + s + '-' + i, 'accent', [lower,low-.037,z-.087],
          [lower,low+.121,z-.075], i > 6 ? .031 : .041,.005,pale);
      }

      // One foreclaw is extended toward the observer, the other lifted.
      const h = s > 0 ? .849 : 1.263, x = s > 0 ? .612 : .736;
      sweep('slifer-red-forelimb-' + s, 'body', mirror(s, [[.018,1.281,.422,.155],
        [x-.072,h+.301,.669,.11],[x,h+.216,.907,.096],[x,h,1.056,.106]]), garnet, red);
      slant('slifer-elbow-' + s, 'dark', [s*(x-.064),h+.238,.861], [.11,.119,.127], -.17, '#4e1520');
      shield('slifer-bracer-' + s, 'body', mirror(s, [[x-.156,h+.258,.869],[x-.089,h+.316,.795],
        [x+.063,h+.237,.926],[x,h-.071,1.171],[x-.123,h+.037,1.064]]), [s*(x-.059),h+.187,1.088], .265,garnet,shine);
      slant('slifer-three-clawed-hand-' + s, 'body', [s*x,h,1.093], [.204,.112,.131], -.193, red);
      for (let i = -1; i <= 1; i++) {
        const dx = i * .132, b = h + .043 * i;
        sweep('slifer-silver-hand-claw-' + s + '-' + i, 'accent',
          [[s*x+dx,b,1.083,.072],[s*x+dx,b-.11,1.28,.069],[s*x+dx-.069,b-.371,1.416,.006]], pale, '#718095');
      }
      sweep('slifer-sternal-claw-' + s, 'accent', mirror(s, [[.112,1.266,.521,.092],
        [.109,1.11,.81,.067],[.056,.976,.816,.008]]), pale, '#758699');
      for (let i = 0; i < 4; i++) {
        const t = .207 + i * .178, p = neck.getPoint(t);
        const x = p.x + s * .185, y = p.y, z = p.z + .063;
        sweep('slifer-neck-scutum-' + s + '-' + i, 'body', [[x,y+.172,z,.113,.137],
          [x+s*.071,y,z-.014,.143,.113],[x+s*.086,y-.246,z-.024,.012]], garnet, shine);
        sweep('slifer-neck-spur-' + s + '-' + i, 'body', [[x,y+.103,z-.038,.082,.092],
          [x+s*.129,y+.154,z-.114,.067,.069],[x+s*.214,y+.286,z-.255,.005]], red, shine, front, 6);
      }
      const wing = 'wing-' + s + '-slifer-';
      const m = rows => mirror(s, rows);
      sweep(wing + 'long-upper-red-spar', 'body', m([[.12,2.184,.129,.159],
        [.728,2.407,-.052,.124],[1.093,2.734,-.176,.115],[1.435,2.731,-.217,.118],
        [1.782,3.297,-.249,.085],[2.028,3.818,-.329,.009]]), red, '#ff9384');
      sweep(wing + 'elbow-spur', 'body', m([[1.52,2.848,-.224,.113],
        [1.397,3.038,-.269,.082],[1.198,3.171,-.321,.006]]), garnet, shine);
      shield(wing + 'sculpted-crimson-surface', 'body', m([[.231,2.308,.063],[1.076,2.812,-.179],
        [1.457,2.782,-.222],[2.009,3.669,-.387],[2.071,2.613,-.512],
        [1.736,2.011,-.431],[1.087,1.839,-.276],[.667,1.754,-.179]]),
        [s * 1.394,2.49,-.143], .333, garnet, red);
      shield(wing + 'dark-inset-membrane', 'dark', m([[.59,2.279,.015],[1.039,2.644,-.071],
        [1.437,2.656,-.107],[1.95,3.477,-.236],[1.992,2.693,-.334],
        [1.72,2.161,-.264],[1.08,1.973,-.107],[.713,1.906,-.039]]),
        [s*1.352,2.395,-.039], .224, '#160f1b', '#451726');
      for (let i = 0; i < 3; i++) {
        const dx = .454 * i;
        sweep(wing + 'scalloped-ray-' + i, 'body', m([[1.471,2.721,-.11,.083],
          [1.194+.285*i,2.407,-.017-.043*i,.061],[.78+dx,1.73+.086*i,-.059-.094*i,.007]]), garnet, shine, front, 6);
      }
    }
    return true;
  }

  if (profile.anatomy === 'azure-armored-god') {
    const blue = profile.body, pale = profile.accent, dark = profile.hair;
    const ice = '#b7e3f2', steel = '#437597', ink = '#0e2236';
    // The printed crop ends at the waist. Keep the lower armour in shadow
    // and concentrate the widest contours at the shoulders and horn tips.
    sweep('obelisk-massive-blue-torso', 'body', [[0,1.086,0,.361,.254],[0,1.528,0,.484,.313],
      [0,1.895,0,.682,.36],[0,2.29,.033,.802,.428],[0,2.592,.036,.653,.381],[0,2.868,0,.251,.207]],
      dark, blue, across, 14, 3);
    sweep('obelisk-neck-muscle', 'body', [[0,2.437,.123,.437,.344],[0,2.761,.103,.26,.291],
      [0,3.036,.114,.208,.206]], ink, steel, across);
    for (const s of sides) {
      const m = rows => mirror(s, rows);
      const at = (x,y,z) => [s*x,y,z];
      const arm = 'upper-arm-' + s + '-obelisk-', hand = 'hand-' + s + '-obelisk-';
      sweep('obelisk-sculpted-pectoral-' + s, 'body', m([[.043,2.338,.369,.104,.103],
        [.212,2.311,.394,.205,.231],[.452,2.275,.375,.186,.266],[.652,2.358,.25,.162,.198],
        [.741,2.543,.137,.067,.075]]), blue, pale, front, 12);
      sweep('obelisk-carved-muscle-line-' + s, 'dark', m([[.037,2.311,.499,.021],
        [.193,2.152,.541,.023],[.45,2.079,.455,.019],[.675,2.181,.345,.012]]), ink, dark, front, 6);
      sweep('obelisk-scapula-' + s, 'body', m([[.134,2.244,-.293,.09,.117],
        [.323,2.24,-.353,.096,.124],[.562,2.393,-.223,.058,.069]]), steel, blue);
      sweep('obelisk-muscular-flank-' + s, 'body', m([[.335,1.513,.054,.153],
        [.546,1.885,.133,.238],[.669,2.252,.116,.166]]), dark, blue);
      for (let i = 0; i < 3; i++) {
        const y = 2.011 - i * .222, w = .508 - i * .079, z = .407 - i * .042;
        sweep('obelisk-ribbed-abdominal-muscle-' + s + '-' + i, 'body', m([
          [.014,y+.061,z,.057,.092],[w*.42,y,z,.139,.148],[w*.788,y-.087,z-.051,.112,.117],
          [w,y-.119,z-.093,.041,.069]]), blue, steel);
        sweep('obelisk-rib-seam-' + s + '-' + i, 'dark', m([[.032,y+.188,z+.047,.013],
          [w*.382,y+.126,z+.079,.021],[w*.81,y-.005,z-.011,.017]]), ink, dark, front, 6);
      }
      sweep('obelisk-chest-pointed-collar-' + s, 'body', m([[.025,2.391,.474,.07,.079],
        [.177,2.588,.426,.124,.103],[.318,2.647,.347,.091,.107],[.403,2.551,.327,.021,.01]]), pale, blue);
      // Two ridged, swept blades grow out of the shoulder casing. Their
      // fronts are convex and the tips point diagonally beyond the deltoid.
      sweep('obelisk-huge-angular-shoulder-' + s, 'body', m([[.635,2.592,.072,.239,.218],
        [.914,2.536,.052,.413,.414],[1.151,2.426,.041,.406,.437],
        [1.325,2.254,.084,.266,.331],[1.381,2.023,.184,.041,.065]]), blue, steel, front, 12);
      sweep('obelisk-pauldron-ridge-' + s, 'body', m([[.67,2.54,.282,.073,.12],
        [.94,2.425,.384,.089,.204],[1.239,2.36,.316,.117,.189],[1.367,2.109,.267,.009]]), pale, blue);
      for (let i = 0; i < 2; i++) {
        const x = .829 + .267 * i, y = 2.706 - .197 * i;
        sweep((i ? 'obelisk-shoulder-outer-blade-' : 'obelisk-shoulder-upward-blade-') + s, 'body',
          m([[x-.087,y-.127,.263,.126,.182],[x+.047,y+.104,.269,.177,.19],
            [x+.256,y+.374,.153,.091,.116],[x+.535,y+.581,.042,.005]]), blue, ice);
        sweep('obelisk-blade-bevel-' + s + '-' + i, 'accent', m([[x-.066,y-.147,.373,.014],
          [x+.032,y+.12,.433,.038],[x+.238,y+.359,.248,.026],[x+.522,y+.579,.055,.005]]), pale, ice, front, 6);
      }
      sweep(arm + 'blue-bicep', 'body', m([[.939,2.479,.054,.276,.311],[.985,2.083,.085,.287,.243],
        [1.053,1.872,.133,.275,.301],[1.141,1.636,.139,.168,.206]]), dark, blue, across, 10);
      sweep(arm + 'lateral-tendon', 'body', m([[1.248,2.295,.134,.111],[1.254,1.988,.24,.129],
        [1.201,1.678,.301,.069]]), dark, steel);
      sphere(hand + 'armored-elbow', 'dark', at(1.157,1.608,.146), [.269,.255,.243], 0, dark);
      sweep(hand + 'enormous-forearm', 'body', m([[1.126,1.658,.176,.204,.245],
        [1.196,1.441,.221,.308,.27],[1.191,1.108,.289,.285,.252],
        [1.099,.792,.361,.221,.204]]), blue, steel, across, 10);
      sweep(hand + 'bladed-forearm-plate', 'body', m([[1.175,1.729,.349,.051,.069],
        [1.224,1.529,.425,.126,.26],[1.24,1.22,.431,.176,.229],
        [1.109,.813,.512,.123,.177],[1.069,.719,.478,.066,.037]]), blue, dark);
      sweep(hand + 'elbow-blade', 'body', m([[1.354,1.361,.128,.179,.136],
        [1.445,1.702,.079,.145,.087],[1.524,2.035,.012,.007]]), steel, pale);
      for (let i = 0; i < 3; i++) {
        const d = (i - 1) * .101;
        sweep(hand + 'gauntlet-ridge-' + i, 'accent', m([[1.175+d,1.655,.411,.013],
          [1.236+d,1.464,.564-.03*Math.abs(i-1),.028],[1.216+d,1.129,.606-.061*Math.abs(i-1),.026],
          [1.094+d,.801,.641-.062*Math.abs(i-1),.015]]), i === 1 ? pale : dark, steel, front, 6);
      }
      sphere(hand + 'clenched-fist', 'body', at(1.066,.711,.391), [.244,.214,.219], 0, dark);
      for (let i = 0; i < 4; i++) {
        const x = .898 + i * .107, y = .619 + .021 * i;
        sweep(hand + 'articulated-knuckle-' + i, 'body', m([[x,y+.133,.482,.067],
          [x,y+.079,.588,.074],[x,y-.032,.597,.061],[x-.032,y-.094,.496,.049]]), steel, blue);
        rod(hand + 'curled-finger-seam-' + i, 'dark', at(x-.036,y-.006,.638), at(x-.049,y+.063,.624), .012,.008,ink);
      }
      sweep(hand + 'clasped-thumb', 'body', m([[.848,.785,.427,.114],[.832,.655,.562,.086],
        [.973,.601,.616,.061]]), blue, steel);

      shield('obelisk-large-closed-dorsal-shield-' + s, 'body', m([[.386,2.902,-.184],[1.289,3.56,-.388],
        [1.342,2.177,-.623],[.968,.433,-.507],[.583,1.751,-.312]]), at(.941,2.183,-.174), .626, dark, blue);
      for (let i = 0; i < 3; i++) {
        sweep('obelisk-long-dorsal-shield-ridge-' + s + '-' + i, 'body',
          m([[.566+i*.219,2.964+i*.126,-.397,.023],[.821+i*.148,2.203,-.774,.053],
            [.884+i*.079,1.142,-.657,.049],[.967,.526,-.524,.009]]), steel, dark, front, 6);
      }
      sweep('obelisk-inferred-blue-thigh-' + s, 'body', m([[.212,1.366,0,.227],[.317,1.087,-.045,.269],
        [.36,.855,.045,.179]]), dark, ink);
      shield('obelisk-layered-thigh-armor-' + s, 'body', m([[.15,1.254,.164],[.469,1.411,.079],
        [.564,1.09,.106],[.399,.865,.223],[.167,.931,.182]]), at(.373,1.115,.308), .309, dark, steel);
      sweep('obelisk-inferred-armored-shin-' + s, 'body', m([[.366,.903,.012,.179],
        [.394,.615,-.071,.215],[.439,.323,.023,.163]]), dark, ink);
      shield('obelisk-flared-pointed-shin-shell-' + s, 'body', m([[.191,.817,.132],[.368,1.023,.203],
        [.591,.77,.086],[.559,.276,.167],[.292,.335,.187]]), at(.394,.741,.317), .294, dark, steel);
      sphere('obelisk-inferred-blue-foot-' + s, 'dark', at(.429,.221,.185), [.231,.147,.309], 0, dark);
      for (let i = -1; i <= 1; i++) sweep('obelisk-three-long-foot-talons-' + s + '-' + i,
        'body', m([[.435+i*.12,.206,.329,.086],[.444+i*.146,.194,.521,.062],[.462+i*.162,.088,.709,.007]]), steel, pale, front, 6);
    }

    for (let i = 0; i < 6; i++) {
      const y = 2.598 - .196 * i, z = -.288 - .074 * sin(i * .671);
      shield('obelisk-segmented-spine-' + i, 'body', [[-.118,y,z],[0,y+.143,z+.029],
        [.118,y,z],[0,y-.174,z-.072]], [0,y,z-.179], -.25, dark, steel);
    }
    sphere('obelisk-small-blue-head', 'body', [0,2.947,.221], [.253,.288,.214], 1, dark);
    shield('obelisk-long-pointed-chin', 'accent', [[-.122,2.817,.474],[0,2.564,.469],[.122,2.817,.474],[0,2.875,.521]],
      [0,2.78,.586], .211, blue, ice);
    sweep('obelisk-grinning-ebony-mouth', 'dark', [[-.17,2.928,.469,.071,.094],[0,2.864,.534,.081,.112],
      [.17,2.928,.469,.071,.094]], ink, '#050818');
    for (let i = -3; i <= 3; i++) {
      const x = i * .038, y = 2.89 + .004 * i * i, z = .619 - .005 * i * i;
      rod('obelisk-visible-tooth-' + i, 'accent', [x,y+.053,z-.02], [x*.982,y-.029,z], .018,.012, ice);
      rod('obelisk-lower-tooth-' + i, 'body', [x,y-.067,z-.021], [x*.977,y-.022,z], .016,.01, pale);
    }
    for (const s of sides) {
      const m = rows => mirror(s, rows);
      sweep('obelisk-long-curved-crown-horn-' + s, 'body', m([[.014,3.318,.304,.127,.139],
        [.156,3.225,.302,.109,.106],[.302,3.238,.27,.091,.094],[.372,3.369,.206,.064,.068],
        [.324,3.582,.089,.004]]), blue, ice);
      sweep('obelisk-lateral-head-fin-' + s, 'body', m([[.144,3.036,.29,.106,.124],
        [.355,2.992,.207,.129,.114],[.586,3.076,.11,.083,.088],[.811,3.328,-.136,.005]]), blue, pale);
      sweep('obelisk-temple-spear-' + s, 'body', m([[.391,2.889,.049,.098,.086],
        [.717,3.008,-.013,.109,.111],[1.157,3.446,-.197,.005]]), steel, ice);
      slant('obelisk-eye-socket-' + s, 'dark', [s*.131,3.083,.44], [.123,.076,.064], s*.455, '#021422');
      slant('obelisk-slanted-blue-eye-' + s, 'eye', [s*.134,3.078,.49], [.074,.024,.022], s*.459, '#64fff7');
      sweep('obelisk-temple-flange-' + s, 'body', m([[.063,3.092,.409,.036,.04],
        [.192,3.196,.394,.051,.058],[.289,3.213,.303,.014]]), dark, blue, front, 6);
      sweep('obelisk-fierce-slanted-brow-' + s, 'body', m([[.027,3.081,.505,.022],
        [.135,3.165,.452,.047],[.252,3.19,.337,.044]]), blue, pale);
      sweep('obelisk-tapered-cheek-mask-' + s, 'body', m([[.082,2.966,.503,.046],
        [.186,3.014,.462,.065,.067],[.261,2.963,.417,.056],[.352,2.952,.367,.005]]), pale, steel);
      for (let i = 0; i < 2; i++) sweep('obelisk-jaw-fin-' + s + '-' + i, 'body',
        m([[.147,2.929-.089*i,.433,.047],[.25,2.887-.099*i,.411,.045],[.351,2.854-.141*i,.388,.004]]), steel, pale, front, 6);
    }
    sweep('obelisk-chin-spur', 'body', [[0,2.784,.537,.083,.059],[0,2.694,.55,.064,.067],
      [0,2.506,.511,.009]], blue, pale, across);
    shield('obelisk-central-ridged-forehead', 'body', [[0,3.735,.135],[-.121,3.239,.331],
      [0,3.022,.501],[.121,3.239,.331]], [0,3.24,.491], .311, blue, ice);
    slant('obelisk-round-azure-forehead-gem', 'accent', [0,3.157,.491], [.071,.084,.061], 0, '#3487ae');
    shield('obelisk-sculpted-nasal-bridge', 'body', [[0,3.122,.532],[-.066,3.018,.513],
      [0,2.959,.611],[.066,3.018,.513]], [0,3.036,.615], .134, dark, blue);
    for (let i = 0; i < 3; i++) {
      const y = 2.538 - i * .187;
      shield('obelisk-sternal-facet-' + i, 'body', [[0,y+.097,.483],[-.109,y-.047,.493],
        [0,y-.207,.552],[.109,y-.047,.493]], [0,y-.049,.652], .241, steel, pale);
    }
    return true;
  }

  if (profile.anatomy === 'golden-mechanical-sun-god') {
    const gold = profile.body, bright = profile.accent, dark = profile.hair;
    const bronze = '#864319', amber = '#efaf29', edge = '#ffea95', bone = '#efe4bb';
    // The long S-profile leaves room for the open beak. The shoulders sit
    // behind the neck, while the heavy pelvis hangs between the bent legs.
    sweep('ra-golden-armored-torso', 'body', [[0,.69,-.023,.244,.215],[0,1.09,-.039,.513,.478],
      [0,1.55,.017,.588,.448],[0,1.844,.048,.664,.473],[0,2.215,.014,.569,.416],
      [-.072,2.415,.07,.353,.29]], bronze, gold, across, 14, 3);
    sweep('ra-segmented-golden-long-neck', 'body', [[-.046,2.099,.123,.443,.356],
      [-.064,2.427,.307,.357,.324],[-.097,2.829,.334,.273,.298],[-.201,3.111,.463,.223,.187],
      [-.352,3.242,.69,.154,.133]], bronze, amber, across, 12, 3);
    for (let i = 0; i < 6; i++) {
      const y = 2.053 - i * .216, w = .594 - .011 * i * i, b = .507 - .018 * i;
      shield('ra-chevron-gold-ventral-plate-' + i, 'body',
        [[0,y-.148,b+.057],[-w*.921,y-.042,b-.159],[-w,y+.129,b-.186],
          [-w*.536,y+.165,b+.041],[0,y+.086,b+.11],[w*.536,y+.165,b+.041],
          [w,y+.129,b-.186],[w*.921,y-.042,b-.159]], [0,y+.008,b+.172], .292,
        i % 2 ? bronze : '#a76121', amber);
      shield('ra-keel-' + i, 'body', [[0,y+.133,b+.141],[-.087,y+.007,b+.154],
        [0,y-.155,b+.082],[.087,y+.007,b+.154]], [0,y+.026,b+.204], .129, bronze, bright);
    }
    for (let i = 0; i < 5; i++) {
      const x = -.205 + .049*i, y = 3.093 - .169 * i, z = .665 - i*.014;
      shield('ra-layered-pointed-neck-armor-' + i, 'body', [[x,y+.127,z-.038],
        [x-.258,y+.092,z-.138],[x-.191,y-.128,z-.075],[x,y-.19,z+.025],
        [x+.228,y-.126,z-.087],[x+.284,y+.108,z-.152]], [x,y-.006,z+.097], .261,
        bronze, i === 1 ? gold : bright);
    }
    sweep('ra-hawk-like-golden-skull', 'body', [[-.172,3.256,.253,.149,.207],[-.292,3.277,.61,.284,.193],
      [-.407,3.221,.859,.243,.128],[-.517,3.171,1.094,.111,.071]], gold, bright, across, 12, 3);
    sweep('ra-long-downcurved-golden-beak', 'accent', [[-.345,3.232,.763,.17,.089],
      [-.486,3.176,1.024,.134,.118],[-.587,3.097,1.216,.083,.083],
      [-.619,2.88,1.305,.008]], amber, edge, across, 10, 3);
    sweep('ra-ebony-beak-opening', 'dark', [[-.25,3.109,.554,.208,.12],
      [-.293,2.954,.723,.17,.17],[-.369,2.862,.866,.107,.078]], '#431b24', '#110e18', across);
    sweep('jaw-ra-pointed-lower-golden-beak', 'body', [[-.247,3.126,.627,.203,.107],
      [-.289,2.941,.779,.152,.068],[-.381,2.767,.946,.089,.061],[-.486,2.68,1.194,.009]],
      bronze, bright, across, 10);
    sweep('jaw-ra-jaw-lining', 'dark', [[-.256,2.94,.772,.123,.033],
      [-.364,2.807,.919,.085,.047],[-.456,2.74,1.095,.009]], '#621b29', '#e8704e', across);
    slant('ra-spherical-gold-crown-jewel', 'body', [-.369,3.401,.796], [.131,.101,.138], .083, bright);
    slant('ra-round-turquoise-central-forehead-jewel', 'eye', [-.409,3.425,.92], [.061,.047,.035], .11, '#2abae1', -.354);

    for (const s of sides) {
      const m = rows => mirror(s, rows);
      const at = (x,y,z) => [s*x,y,z];
      const crown = rows => rows.map(([x,y,z,...rest]) => [s*x-.294 - (z-.601)*.42,y,z+.184*x*s,...rest]);
      sweep('ra-swept-golden-crown-horn-' + s, 'body', crown([[.195,3.249,.644,.139,.095],
        [.322,3.368,.373,.136,.093],[.386,3.537,.193,.081,.071],[.402,3.787,.081,.004]]), gold, edge);
      sweep('ra-golden-cheek-fan-' + s, 'body', crown([[.176,3.218,.656,.102,.126],
        [.292,3.087,.594,.132,.066],[.278,2.965,.55,.091,.054],[.221,2.853,.639,.008]]), bronze, bright);
      const eye = crown([[.188,3.23,.866]])[0];
      slant('ra-eye-dark-recess-' + s, 'dark', eye, [.126,.078,.058], s*.26, '#181722', s*.688-.36);
      slant('ra-narrow-pale-green-eye-' + s, 'eye', [eye[0]+s*.027,eye[1],eye[2]+.044], [.079,.037,.04],
        s*.26, '#d0fff6', s*.688-.36);
      sweep('ra-gold-eye-brow-' + s, 'body', crown([[.071,3.237,1.149,.011],[.153,3.322,.939,.052],
        [.238,3.338,.734,.063],[.243,3.278,.576,.057]]), bright, amber);
      slant('ra-auricular-disc-' + s, 'accent', crown([[.266,3.247,.614]])[0], [.098,.103,.094], 0, gold);
      for (let i = 0; i < 5; i++) {
        const z = .767+.092*i, x = .129-.019*i, y = 3.176-i*.019;
        const [base, end] = crown([[x,y,z],[x-.012,y-.117,z+.036]]);
        const dx = -.292 - i * .0387 + s * (.079 - .015 * i);
        const dy = 2.949 - .092 * i + .0092 * i * i;
        const dz = .778 + .074 * i;

        rod('ra-visible-upper-ivory-tooth-' + s + '-' + i, 'accent', base, end, .033, .004, bone);
        rod('jaw-ra-lower-tooth-' + s + '-' + i, 'accent',
          [dx,dy,dz], [dx-.034,dy+.096,dz+.035], .026, .005, bright);
      }
      for (let i = 0; i < 5; i++) {
        const y = 3.201 - .179 * i, x = -.268 + i * .064, z = .584 - i * .041;
        const r = .277 + .046 * i;
        const fan = rows => rows.map(([q,...rest]) => [x + s*q,...rest]);
        sweep('ra-neck-lateral-overlapping-fan-' + s + '-' + i, 'body', fan([
          [r*.471,y,z+.046,.086,.138],[r,y+.012,z-.115,.151,.136],
          [r+.074,y-.081,z-.427,.112,.153],[r+.109,y-.144,z-.749,.006]]), amber, bright, vertical);
        sweep('ra-neck-bronze-fan-seam-' + s + '-' + i, 'dark', fan([
          [r*.68,y-.069,z+.021,.014],[r+.042,y-.109,z-.126,.028],[r+.177,y-.196,z-.389,.011]]), dark, bronze, vertical, 6);
      }

      const wing = 'wing-' + s + '-ra-';
      const sweepY = s > 0 ? .112 : -.132;
      const wingRows = rows => m(rows).map(([x,y,...rest]) => [x,y+sweepY,...rest]);
      // Cast the rim as one continuous curved airfoil, with the tips
      // returning toward the base and the inner hook above the gears.
      sweep(wing + 'closed-swept-gold-wing', 'body', wingRows([
        [.442,3.349,-.212,.009],[.761,3.745,-.261,.091,.149],[1.122,3.79,-.309,.132,.238],
        [1.689,3.306,-.422,.187,.221],[2.021,2.437,-.497,.192,.223],
        [2.063,1.634,-.468,.175,.231],[1.796,.787,-.334,.141,.164],[1.398,.222,-.175,.006]]),
        bright, bronze, front, 12, 4);
      sweep(wing + 'raised-gold-leading-arc', 'accent', wingRows([
        [.45,3.371,-.18,.008],[.763,3.834,-.22,.044],[1.142,3.937,-.23,.049],
        [1.819,3.345,-.298,.047],[2.19,2.435,-.372,.052],[2.214,1.622,-.367,.044],
        [1.89,.762,-.224,.034],[1.415,.241,-.171,.004]]), edge, amber, front, 6, 3);
      shield(wing + 'bronze-recessed-inner-membrane', 'dark', wingRows([
        [.493,2.467,-.215],[.925,3.604,-.273],[1.285,3.565,-.297],[1.752,3.139,-.37],
        [1.976,2.381,-.406],[1.98,1.356,-.394],[1.722,1.739,-.391],[1.423,1.953,-.336],
        [1.246,2.098,-.277],[.928,2.241,-.242]]), at(1.473,2.643+sweepY,-.179), .31, '#6e491e', bronze);
      // Dark bronze fluting lies behind the short gold pivot vanes, keeping
      // the broad membrane legible when the articulated wing folds inward.
      for (let i = 0; i < 9; i++) {
        const t = i / 8, x = .946 + 1.055 * t;
        const top = 3.689 - .391 * t - .733 * t*t;
        const drop = 2.365 - .38 * t - .643 * t*t;
        sweep(wing + 'overlapping-golden-feather-' + i, 'body', wingRows([[x,top,-.351,.097,.123],
          [x+.017,(top+drop)*.532,-.304,.152,.158],[x+.053,drop+.341,-.278,.128,.089],
          [x+.038,drop,-.327,.007]]), i%2 ? '#85421e' : '#75431d', dark, across, 6);
      }
      for (let i = 0; i < 4; i++) {
        sweep(wing + 'radiating-vane-' + i, 'body', wingRows([[.649,2.449,.125,.119,.083],
          [.722+.061*i,2.757-.044*i,.091,.098,.137],[.78+.101*i,3.077-.104*i,.017,.089,.092],
          [.778+.156*i,3.369-.177*i,-.092,.005]]), gold, bright, front, 6);
        sweep(wing + 'distal-vane-' + i, 'body', wingRows([[1.148,2.413,-.044,.089],
          [1.381,2.499-.07*i,-.076,.07,.089],[1.629,2.701-.114*i,-.111,.005]]), amber, edge, front, 6);
      }
      sphere('ra-circular-mechanical-shoulder-' + s, 'body', at(.427,2.336,.012), [.314,.269,.322], 1, gold);
      rod(wing + 'link', 'body', at(.384,2.312,.078), at(.751,2.511+sweepY,.145), .214,.208,gold);
      rod(wing + 'strut', 'body', at(.621,2.54+sweepY,.006), at(1.176,2.396+sweepY,-.121), .136,.102,amber);
      for (let i = 0; i < 2; i++) {
        const x = i ? 1.154 : .657, y = (i ? 2.406 : 2.529) + sweepY, r = i ? .158 : .239;
        const key = wing + (i ? 'distal' : 'engraved');
        rod(key + '-round-pivot', 'body', at(x,y,i ? -.221 : -.137), at(x,y,i ? .036 : .321), r,r,amber);
        const z = i ? .039 : .323;
        part(key + '-concentric-ring', new THREE.TorusGeometry(r*.831,.023,6,18), 'accent', at(x,y,z), undefined, undefined, bright);
        slant(key + '-recess', 'dark', at(x,y,z+.008), [r*.623,r*.623,.029], 0, dark);
        slant(key + '-hub', 'body', at(x,y,z+.037), [r*.452,r*.452,.067], 0, bright);
        rod(key + '-detail', 'dark', at(x-.063,y-.023,z+.1), at(x+.063,y+.023,z+.1), .011,.011,bronze);
      }

      // Stagger the flexed wrists and rear tarsi. All divisions of the
      // moving arm share the shoulder joint through their naming prefix.
      const h = s > 0 ? 2.013 : 1.677;
      const arm = 'hand-' + s + '-ra-';
      sweep('upper-arm-' + s + '-ra-golden-brachium', 'body', m([[.391,2.296,.089,.166],
        [.662,2.117,.118,.149],[.852,h-.147,.254,.104]]), gold, bronze);
      slant(arm + 'elbow', 'body', at(.864,h-.148,.28), [.119,.123,.161], 0, bright);
      sweep(arm + 'golden-forearm', 'body', m([[.871,h-.148,.292,.112],
        [.749,h-.057,.549,.135],[.653,h,.816,.129]]), bronze, amber);
      slant(arm + 'three-clawed-palm', 'body', at(.641,h,.859), [.211,.15,.164], .208*s, gold);
      for (let i = 0; i < 3; i++) {
        const x = .501 + i * .14, b = h + i * .043;
        sweep(arm + 'ivory-gold-claw-' + i, 'accent', m([[x,b,.909,.071,.096],
          [x-.026,b-.004,1.108,.081,.097],[x-.061,b-.118,1.227,.043,.06],
          [x-.077,b-.266,1.238,.006]]), amber, bone);
      }
      const step = s > 0 ? -.144 : .101;
      sweep('ra-armored-golden-haunch-' + s, 'body', m([[.321,1.374,-.135,.236,.209],
        [.512,1.077,.063+step,.316,.391],[.627,.874,.316+step,.273,.337],
        [.686,.713,.488+step,.179,.209]]), bronze, gold, across, 10);
      sweep('ra-thigh-plated-gold-rim-' + s, 'body', m([[.437,1.286,.133+step,.079],
        [.579,1.102,.409+step,.129,.202],[.726,.94,.586+step,.106,.158],
        [.907,1.087,.723+step,.008]]), amber, bright);
      slant('ra-knee-' + s, 'body', at(.661,.683,.447+step), [.217,.212,.229], 0, gold);
      sweep('ra-bent-golden-lower-leg-' + s, 'body', m([[.665,.69,.469+step,.15],
        [.562,.469,.172+step,.141],[.48,.307,.015+step,.124]]), bronze, amber);
      slant('ra-gold-banded-ankle-' + s, 'accent', at(.471,.281,.036+step), [.167,.142,.159], 0, bronze);
      sweep('ra-metatarsus-' + s, 'body', m([[.474,.276,.083+step,.114],
        [.511,.209,.413+step,.138,.084],[.593,.205,.609+step,.197,.094]]), bronze, amber, across);
      for (let i = 0; i < 3; i++) {
        const x = .46 + .126 * i;
        sweep('ra-gold-talon-' + s + '-' + i, 'body', m([[x,.217,.567+step,.073],
          [x+.036,.246,.766+step,.082],[x+.113,.109,.963+step,.006]]), gold, bright);
      }
    }
    const tail = [[0,1.056,-.239],[-.399,.857,-.556],[-.948,.785,-.521],[-1.384,1.036,-.246],[-1.473,1.425,.093]];
    tube('ra-long-swept-golden-tail', 'body', tail, .119, 26, bronze);
    const path = new THREE.CatmullRomCurve3(tail.map(p => new THREE.Vector3(...p)));
    for (let i = 0; i < 7; i++) {
      const a = path.getPointAt(i*.131+.04), b = path.getPointAt(i*.131+.153);
      rod('ra-tail-segment-' + i, 'body', a.toArray(), b.toArray(), .168-.006*i,.149-.004*i, i%2 ? gold : amber);
    }
    for (let i = 0; i < 5; i++) {
      const y = 2.307 - .236 * i, z = -.29 - .029 * i;
      shield('ra-dorsal-plating-' + i, 'body', [[0,y+.167,z],[-.295,y,z+.066],[0,y-.228,z-.036],
        [.295,y,z+.066]], [0,y,z-.171], -.246, bronze, gold);
    }
    sweep('ra-tail-pointed-gold-terminal', 'body', [[-1.464,1.397,.071,.119],[-1.446,1.613,.24,.117,.146],
      [-1.249,1.942,.319,.009]], gold, bright);
    return true;
  }
  return false;
}

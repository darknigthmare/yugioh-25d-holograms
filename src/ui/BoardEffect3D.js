import * as THREE from 'three';

const TAU = Math.PI * 2;
const profiles = Object.freeze({
  resolve: ['#38edbd', '#e3fff7', 840],
  'negate-activation': ['#ff305c', '#ffd2bb', 1020],
  'negate-effect': ['#c563ff', '#ffecff', 1000],
  target: ['#ffad19', '#fff8ac', 840],
  'cancel-target': ['#92aacc', '#f3ffff', 650],
  equip: ['#00efa8', '#fff4b4', 1080],
  'counter-add': ['#22ffd1', '#eafff2', 900],
  'counter-remove': ['#ff7744', '#ffe2ad', 900],
  graveyard: ['#679bff', '#bcf8ff', 1060],
  discard: ['#ffad52', '#fff6ac', 830],
  'extra-return': ['#47f5be', '#f5ffcb', 940],
  'xyz-transfer': ['#ffda67', '#e3b4ff', 1060],
  relocate: ['#51ccff', '#bdefff', 860],
  control: ['#ffad49', '#fff3b4', 1060],
  swap: ['#dd6eff', '#ffdefc', 990],
  shuffle: ['#789dff', '#c3ecff', 880],
  reveal: ['#4cf6bf', '#fff8a4', 1080],
  'stance-attack': ['#ff795b', '#fff7a6', 910],
  'stance-defense': ['#59c5ff', '#dbffff', 910],
  'token-tribute': ['#ffb235', '#fff6a2', 920],
  'token-cost': ['#ff6847', '#ffe8c8', 760],
  'token-release': ['#4cde98', '#ecffb7', 850],
  'token-departure': ['#9bafcb', '#fcfeff', 840],
  'token-link': ['#199bff', '#85ffff', 940],
  'token-synchro': ['#2affa7', '#f4ffff', 980],
  'token-fusion': ['#b956ff', '#ffccec', 1030],
  'token-ritual': ['#7583fc', '#afeaff', 1070],
  'xyz-attach': ['#ffd15a', '#fff6cf', 1040],
  'xyz-detach': ['#b481ff', '#ffd2ff', 1040],
  banish: ['#7754ff', '#ff9fff', 1050]
});
const phase = (t, start, end) => THREE.MathUtils.smoothstep(t, start, end);
const point = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

// A finite accent at a confirmed public address. The footprint follows the
// board plane. The glyph is camera-facing, above the CSS3D card and its label.
// Both share the scene's combat clock, pause handling and cancellation path.
export function createBoardEffect3D({ kind, anchor, source, amount, reducedMotion, batches } = {}) {
  if (reducedMotion || typeof kind !== 'string' || !Object.hasOwn(profiles, kind)
    || !point(anchor) || (source !== undefined && !point(source))) return null;
  const transfer = ['relocate', 'control', 'swap', 'xyz-transfer'].includes(kind);
  const connection = transfer || kind === 'equip' || kind === 'cancel-target';
  if (connection && !source || (source && !connection && kind !== 'target')) return null;
  if (transfer && kind !== 'control' && source.every((x,i) => x === anchor[i])) return null;
  if (kind.startsWith('counter-') && (!Number.isInteger(amount) || amount < 1 || amount > 65535)) return null;
  const [colour, light, duration] = profiles[kind];
  const group = new THREE.Group();
  group.name = 'board-' + kind;
  group.position.fromArray(anchor);
  group.position.y += .06;
  const glyph = new THREE.Group();
  group.add(glyph);
  const animated = [];
  const geometries = new Set(), materials = new Set(), instances = [];
  function paint(color, additive = false) {
    const material = new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
      side: THREE.DoubleSide, forceSinglePass: true, fog: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    materials.add(material);
    return material;
  }
  const primary = paint(colour), bright = paint(light, true);
  const ink = ['target', 'cancel-target'].includes(kind) ? null : paint('#0b1021');
  const sides = [-1, 1];
  function mesh(name, geometry, material, parent = glyph, count = 0) {
    geometries.add(geometry);
    const object = count ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
    if (count) {
      instances.push(object);
      object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      object.frustumCulled = false;
    }
    object.renderOrder = parent === group ? 30 : material === ink ? 31 : material === primary ? 32 : 33;
    object.name = name;
    parent.add(object);
    return object;
  }
  // Shared dynamic instance buffer per repeated motif. No geometry or
  // material construction during the render loop, even for a large count.
  function repeat(name, geometry, material, parent, count, transform) {
    const batch = mesh(name, geometry, material, parent, count);
    const part = new THREE.Object3D();
    animated.push(t => {
      for (let i=0; i<count; i++) {
        transform(part, i, t);
        part.updateMatrix();
        batch.setMatrixAt(i, part.matrix);
      }
      batch.instanceMatrix.needsUpdate = true;
    });
  }
  function rim(name, radius, width, material, parent = glyph, arc = TAU) {
    const obj = mesh(name, new THREE.RingGeometry(radius-width, radius, 48, 1, 0, arc), material, parent);
    if (parent === group) obj.rotation.x = -Math.PI / 2;
    return obj;
  }
  function bar(name, angle, length, width, material) {
    const obj = mesh(name, new THREE.BoxGeometry(length, width, .028), material);
    obj.rotation.z = angle;
    return obj;
  }

  const floor = rim('slot-pulse', .97, .073, primary, group);
  const halo = rim('slot-trace', 1.18, .034, bright, group, TAU*.78);
  const exit = ['counter-remove', 'cancel-target', 'banish', 'graveyard', 'discard', 'xyz-detach'].includes(kind);
  animated.push(t => {
    const u = exit ? 1-t : t;
    floor.scale.setScalar(.73+.4*u);
    halo.rotation.z = TAU*.46*u;
    halo.scale.setScalar(.65+.42*u);
    const near = anchor[2] > 2 && anchor[2] < 5;
    glyph.position.y = (near ? 1.36 : 1.61) + (exit ? -.19 : .19)*(t-.5);
    glyph.scale.setScalar((near ? .85 : 1)*(.54 + .46*phase(t,0,.26) - .23*phase(t,.76,1)));
  });
  // Four tapering beams locate the glyph over its own zone. Vertex alpha
  // fades toward the top, keeping the centre of a revealed monster visible.
  const beam = new THREE.CylinderGeometry(.016,.059,1.37,5,1,true);
  const colours = new Float32Array(beam.attributes.position.count * 4);
  for (let i=0; i<beam.attributes.position.count; i++) {
    colours.set([1,1,1,beam.attributes.position.getY(i) > 0 ? 0 : .76], i*4);
  }
  beam.setAttribute('color', new THREE.BufferAttribute(colours,4));
  const pillar = paint(colour,true);
  pillar.vertexColors = true;
  repeat('slot-radiance', beam, pillar, group, 4, (obj,i,t) => {
    const angle = i*TAU/4 + (exit ? 1-t : t)*.88;
    const h = .64 + .42*Math.sin(Math.PI*t);
    obj.position.set(Math.cos(angle)*.89,.685*h,Math.sin(angle)*.89);
    obj.scale.y = h;
  });
  if (source) {
    const start = new THREE.Vector3(...source).sub(new THREE.Vector3(...anchor));
    const length = start.length();
    if (length > .1) {
      if (transfer) {
        const origin = rim('departure',.96,.063,bright,group);
        origin.position.copy(start);
        animated.push(t => origin.scale.setScalar(1-.87*phase(t,.2,.82)));
      }
      const control = start.clone().multiplyScalar(.5);
      control.y += Math.min(5.2, 2.1 + length*.35);
      const path = new THREE.QuadraticBezierCurve3(start, control, new THREE.Vector3());
      const beam = mesh('connection', new THREE.TubeGeometry(path, 36, .026, 5, false), primary, group);
      // One row contains 5 quads. Reveal the tether from its source, or
      // retract it from its attachment when the relation ends.
      animated.push(t => {
        const fraction = exit ? 1-phase(t,.08,.87) : phase(t,0,.42);
        beam.geometry.setDrawRange(0, Math.round(36*fraction)*30);
      });
      // For exchanges a second stream flows back toward the first slot.
      const swap = kind === 'swap';
      repeat('connection-sparks', new THREE.OctahedronGeometry(.105), bright, group, swap ? 10 : 5, (obj,i,t) => {
        const u = THREE.MathUtils.clamp((t-(i%5)*.054)/.76,0,1);
        const returning = i>=5;
        path.getPoint(exit || returning ? 1-u : u, obj.position);
        if (swap) obj.position.y += (returning ? -1 : 1)*.27*Math.sin(Math.PI*u);
        obj.scale.setScalar(Math.sin(u*Math.PI)*1.3);
        obj.rotation.y = u*TAU;
      });
    }
  }

  if (transfer) {
    mesh('glyph-shadow',new THREE.CircleGeometry(.73,32),ink);
    rim('arrival-ring',.76,.071,primary);
    if (kind === 'control') {
      const crown = new THREE.Shape();
      crown.moveTo(-.45,-.23);
      for (const [x,y] of [[-.57,.25],[-.24,.05],[0,.43],[.24,.05],[.57,.25],[.45,-.23]]) crown.lineTo(x,y);
      crown.closePath();
      const emblem = mesh('control-crown',new THREE.ShapeGeometry(crown),bright);
      const base = bar('control-base',0,.83,.082,primary);
      base.position.y = -.35;
      animated.push(t => {
        emblem.position.y = .46*(1-phase(t,.08,.43));
        emblem.rotation.y = Math.PI*(1-phase(t,.02,.48));
        base.scale.x = phase(t,.16,.43);
      });
    } else {
      const arrow = new THREE.Shape();
      arrow.moveTo(-.49,-.082);
      for (const [x,y] of [[.16,-.082],[.16,-.225],[.5,0],[.16,.225],[.16,.082],[-.49,.082]]) arrow.lineTo(x,y);
      arrow.closePath();
      const swap = kind === 'swap';
      // The arrow points to the arrival, even on the opponent's row or
      // after the camera rotates. Use glyph-local camera coordinates.
      const direction = new THREE.Vector3(...anchor).sub(new THREE.Vector3(...source));
      const rotation = new THREE.Quaternion(), projected = new THREE.Vector3();
      repeat('transfer-arrows',new THREE.ShapeGeometry(arrow),bright,glyph,swap?2:1,(obj,i,t) => {
        projected.copy(direction).applyQuaternion(rotation.copy(glyph.quaternion).invert());
        const angle = Math.atan2(projected.y,projected.x) + i*Math.PI;
        const offset = .19*(phase(t,.04,.53)-.63), lane = swap ? .22 : 0;
        obj.position.set(offset*Math.cos(angle)-lane*Math.sin(angle),offset*Math.sin(angle)+lane*Math.cos(angle),0);
        obj.rotation.z = angle;
        obj.scale.setScalar(swap ? .87 : 1.12);
      });
    }
  } else if (kind.startsWith('stance-')) {
    const attack = kind === 'stance-attack';
    // A quarter-turn on the mat echoes the actual change of orientation.
    const axis = new THREE.Group();
    group.add(axis);
    repeat('stance-long-edges',new THREE.BoxGeometry(.053,.035,1.73),bright,axis,2,
      (obj,i) => obj.position.set(sides[i]*.61,.08,0));
    repeat('stance-short-edges',new THREE.BoxGeometry(1.27,.035,.053),bright,axis,2,
      (obj,i) => obj.position.set(0,.08,sides[i]*.86));
    const badge = new THREE.Shape();
    const points = attack
      ? [[0,.8],[.71,-.42],[0,-.17],[-.71,-.42]]
      : [[0,.71],[.64,.46],[.54,-.24],[0,-.71],[-.54,-.24],[-.64,.46]];
    badge.moveTo(...points[0]);
    for (const [x,y] of points.slice(1)) badge.lineTo(x,y);
    badge.closePath();
    const face = new THREE.ShapeGeometry(badge);
    mesh('stance-outline',face,primary).scale.setScalar(1.21);
    const centre = mesh('stance-face',face,ink);
    centre.renderOrder = 33;
    const detail = mesh('stance-emblem',face,bright);
    detail.renderOrder = 34;
    animated.push(t => {
      const lift = phase(t,0,.42);
      axis.rotation.y = Math.PI/2*(attack ? 1-lift : lift);
      detail.scale.setScalar(.38+.23*lift);
      glyph.position.y += (attack ? 1 : -1)*.48*(lift-.76);
    });
  } else if (kind.startsWith('token-')) {
    const use = kind.slice(6);
    const core = mesh('token-prism', new THREE.OctahedronGeometry(.42), primary);
    const orbit = rim('token-orbit',.53,.056,bright,glyph,TAU*.84);
    const material = ['fusion','synchro','ritual','link'].includes(use);
    const dissolve = use === 'departure';
    const payment = use === 'cost';
    const count = { fusion:2, synchro:6, ritual:3, link:4, tribute:5, release:7, cost:2, departure:8 }[use];
    animated.push(t => {
      const p = phase(t,.13,.86);
      core.rotation.set(.27+t*2,t*TAU,.21);
      core.scale.setScalar(1-.97*phase(t,.39,.88));
      orbit.rotation.z = t * TAU * (payment ? -1 : 1);
      orbit.scale.setScalar(dissolve ? .7+p : 1-.8*p);
      if (!material) glyph.position.y += (payment ? -.45 : dissolve ? 0 : .69)*p;
    });
    repeat('token-'+use, new THREE.OctahedronGeometry(.16), bright, glyph, count, (part,i,t) => {
      const p = phase(t,.04,.89);
      let angle = TAU*i/count;
      if (use === 'fusion') angle += TAU*1.52*p;
      if (use === 'link') angle += TAU/8;
      if (use === 'ritual') angle += Math.PI/2;
      const r = material ? 1.21-.99*p : .27+.77*p;
      part.rotation.z = angle;
      part.scale.set(use === 'link' ? 1.75 : 1, use === 'ritual' ? 1.88 : .7, 1);
      if (use === 'synchro') part.position.set(Math.cos(angle)*r,.34*Math.sin(angle)*r,0);
      else if (payment) part.position.set((i-.5)*r,-p*.46,0);
      else if (material || dissolve) part.position.set(Math.cos(angle)*r, Math.sin(angle)*r,0);
      else part.position.set((i-(count-1)/2)*.24,.13+p*(1.13-Math.abs(i-(count-1)/2)*.26),0);
    });
  } else if (kind.startsWith('xyz-')) {
    // One orbital accent designates one event, never a count, a material
    // face or its position in the pile. The orbit contracts or separates.
    const tilt = new THREE.Group();
    tilt.rotation.x = -.97;
    tilt.rotation.z = .36;
    glyph.add(tilt);
    const core = mesh('xyz-core',new THREE.IcosahedronGeometry(.42,1),ink);
    const centre = rim('xyz-halo',.46,.082,primary);
    const orbit = rim('xyz-orbit',.98,.056,primary,tilt,TAU*.89);
    const bead = mesh('xyz-bead',new THREE.OctahedronGeometry(.207),bright,tilt);
    bar('xyz-minus',0,.47,.092,bright);
    if (!exit) bar('xyz-plus',Math.PI/2,.47,.092,bright);
    const progress = t => phase(t,.09,.91);
    animated.push(t => {
      const p = progress(t), u = exit ? 1-p : p;
      const angle = TAU*(.73*u+.06);
      const radius = 1.24-.8*u;
      orbit.rotation.z = angle;
      orbit.scale.setScalar(radius);
      bead.position.set(Math.cos(angle)*radius, Math.sin(angle)*radius, 0);
      bead.rotation.y = angle;
      const pulse = 1+.17*Math.sin(Math.PI*u);
      centre.scale.setScalar(pulse);
      core.scale.setScalar(pulse);
    });
    repeat('xyz-trail',new THREE.OctahedronGeometry(.088),bright,tilt,8,(obj,i,t) => {
      const p = progress(t-i*.013), u = exit ? 1-p : p;
      const angle = TAU*(.73*u+.06)+(exit ? 1 : -1)*.111*(i+1);
      const radius = 1.24-.8*u;
      obj.position.set(Math.cos(angle)*radius, Math.sin(angle)*radius, 0);
      obj.scale.setScalar(1-i/10);
    });
  } else if (kind === 'shuffle') {
    // A fixed-size fan is independent of the actual pile size and order.
    const panel = new THREE.BoxGeometry(.72,.98,.046);
    repeat('shuffle-fan',panel,primary,glyph,3,(obj,i,t) => {
      const side = i-1;
      const spread = phase(t,0,.25)*(1-phase(t,.47,.87));
      obj.position.set(side*.43*spread,-Math.abs(side)*.1*spread,i*.08);
      obj.rotation.set(0,.19*side*spread,-side*.34*spread);
    });
    repeat('shuffle-streaks',new THREE.BoxGeometry(.75,.059,.04),bright,glyph,8,(obj,i,t) => {
      const u = phase(t,i*.045,.49+i*.056);
      obj.position.set((i%2 ? 1 : -1)*(u*1.88-.94),(i-3.5)*.182,.3);
      obj.scale.x = Math.sin(u*Math.PI);
    });
    const orbit = rim('shuffle-orbit',1.01,.058,bright,glyph,TAU*.74);
    animated.push(t => { orbit.rotation.z = -t*TAU; });
  } else if (kind === 'reveal') {
    mesh('reveal-shadow',new THREE.CircleGeometry(.7,32),ink).scale.y = .67;
    const iris = rim('reveal-iris',.297,.095,bright);
    for (const side of sides) {
      const lid = rim('reveal-lid',.95,.081,primary,glyph,2.1);
      lid.rotation.z = side*Math.PI/2-1.05;
      animated.push(t => {
        const open = .06+.94*phase(t,.01,.35)*(1-phase(t,.72,.98));
        lid.scale.y = open;
        lid.position.y = -side*.45*open;
        iris.scale.y = open;
      });
    }
    repeat('reveal-rays',new THREE.OctahedronGeometry(.1),bright,glyph,10,(obj,i,t) => {
      const a = (i+.5)*TAU/10;
      const d = 1.11+.14*phase(t,.3,.77);
      obj.position.set(Math.cos(a)*d,.72*Math.sin(a)*d,0);
      obj.scale.set(.52,1.62*phase(t,.12,.4),.55);
      obj.rotation.z = a-Math.PI/2;
    });
  } else if (kind === 'target' || kind === 'cancel-target') {
    const release = kind === 'cancel-target';
    // The brackets converge on a point or drift apart; neither motion
    // suggests destruction, negation or a new effect on the occupant.
    repeat('focus-brackets', new THREE.RingGeometry(.59,.71,10,1,-.52,1.04), primary, glyph, 4, (obj,i,t) => {
      const a = i*TAU/4 + Math.PI/4;
      const radius = .5 * (release ? phase(t,.1,1) : 1-phase(t,0,.41));
      obj.position.set(Math.cos(a)*radius,Math.sin(a)*radius,0);
      obj.rotation.z = a;
    });
    repeat('focus-ticks', new THREE.BoxGeometry(.305,.061,.04), bright, glyph, 4, (obj,i,t) => {
      const a = i*TAU/4;
      const radius = .53+(release ? .55*t : .23*(1-phase(t,0,.44)));
      obj.position.set(Math.cos(a)*radius,Math.sin(a)*radius,0);
      obj.rotation.z = a;
    });
    const focus = rim('focus-centre',.173,.06,bright);
    animated.push(t => focus.scale.setScalar(release ? 1+t : 1.6-.6*phase(t,0,.42)));
  } else if (kind === 'graveyard') {
    // A descending arch with a moving star and rising wisps. This is the
    // destination only, not evidence of destruction at a former position.
    const arch = new THREE.Shape();
    arch.moveTo(-.53,-.56);
    arch.lineTo(-.53,.2);
    arch.absarc(0,.2,.53,Math.PI,0,true);
    arch.lineTo(.53,-.56);
    arch.closePath();
    mesh('grave-shadow', new THREE.ShapeGeometry(arch), ink);
    rim('grave-arch',.57,.094,primary,glyph,Math.PI).position.y = .2;
    repeat('grave-columns', new THREE.BoxGeometry(.093,.78,.045), primary, glyph, 2, (obj,i) => {
      obj.position.set(sides[i]*.523,-.18,0);
    });
    bar('grave-threshold',0,1.39,.094,bright).position.y = -.57;
    const star = mesh('grave-star', new THREE.OctahedronGeometry(.22), bright);
    repeat('grave-wisps', new THREE.OctahedronGeometry(.086), bright, glyph, 10, (obj,i,t) => {
      const u = phase(t,.02+i*.034,.62+i*.04);
      obj.position.set(sides[i%2]*(.67+.2*Math.sin(6*u+i)), -.71+u*(1.35+.25*(i%4)),.11);
      const size = Math.sin(Math.PI*u);
      obj.scale.set(.7*size, 1.9*size, .7*size);
      obj.rotation.z = .38*Math.cos(6*u+i);
    });
    animated.push(t => {
      glyph.position.y -= 1.24*phase(t,.38,1);
      star.position.y = .32-.52*phase(t,.17,.78);
      star.scale.y = 1.63;
      star.rotation.y = TAU*t;
    });
  } else if (kind === 'discard' || kind === 'extra-return') {
    // A generic outlined card, never an image of the card or its back.
    // Flick it down into the pile, or lift it upright for the face-up Extra.
    const dropping = kind === 'discard';
    const card = new THREE.Group();
    glyph.add(card);
    mesh('card-shadow', new THREE.BoxGeometry(.75,1.07,.055), ink, card);
    const edge = new THREE.Shape();
    edge.moveTo(-.42,-.58);
    edge.lineTo(.42,-.58);
    edge.lineTo(.42,.58);
    edge.lineTo(-.42,.58);
    edge.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-.344,-.504);
    hole.lineTo(-.344,.504);
    hole.lineTo(.344,.504);
    hole.lineTo(.344,-.504);
    hole.closePath();
    edge.holes.push(hole);
    mesh('card-rim', new THREE.ShapeGeometry(edge), primary, card);
    const diamond = mesh('card-gem', new THREE.OctahedronGeometry(.174), bright, card);
    diamond.scale.y = 1.46;
    const sign = dropping ? -1 : 1;
    repeat('pile-chevron', new THREE.BoxGeometry(.43,.091,.046), bright, glyph, 4, (obj,i,t) => {
      const u = phase(t,.1,.64);
      obj.position.set(sides[i%2]*.154,sign*(.49+.31*Math.floor(i/2)+.34*u),.1);
      obj.rotation.z = -sign*sides[i%2]*.64;
      obj.scale.setScalar(1-.82*phase(t,.65,1));
    });
    repeat('pile-streaks', new THREE.BoxGeometry(.042,.6,.045), primary, glyph, 8, (obj,i,t) => {
      const u = phase(t,.02*i,.66+.032*i);
      obj.position.set(sides[i%2]*(.57+.104*Math.floor(i/2)),sign*(1.97*u-.96),0);
      obj.scale.y = (.5+i%3*.31)*Math.sin(u*Math.PI);
    });
    animated.push(t => {
      const u = phase(t,.03,.74);
      card.rotation.set((dropping ? u : 1-u)*.73, .42*Math.sin(u*TAU), sign*(1-u)*.61);
      card.position.y = sign*(u-.6)*.62;
      glyph.position.y += sign*(u-.42)*1.16;
      diamond.rotation.y = u*TAU;
      card.scale.setScalar(dropping ? 1-.91*phase(t,.48,.94) : .28+.72*phase(t,.05,.45));
    });
  } else if (kind === 'banish') {
    const portal = mesh('void', new THREE.CircleGeometry(.57,40), ink);
    const inner = rim('vortex-lip',.6,.064,bright);
    const vortex = rim('vortex',.79,.106,primary,glyph,TAU*.8);
    const stream = rim('spiral',.92,.03,bright,glyph,TAU*.47);
    repeat('rift-shards', new THREE.OctahedronGeometry(.13), primary, glyph, 6, (obj,i,t) => {
      const a = TAU*(i/6-.67*t);
      const seal = 1-phase(t,.43,.89);
      obj.position.set(1.12*seal*Math.sin(a),1.12*seal*Math.cos(a),0);
      obj.rotation.set(0,t*TAU,-a+.71);
      obj.scale.set(.57*seal,1.68*seal,.57*seal);
    });
    repeat('whirlpool', new THREE.RingGeometry(.33,.395,20,1,0,TAU*.43), primary, glyph, 3, (obj,i,t) => {
      obj.rotation.z = i*TAU/3 + 1.58*TAU*t;
      obj.scale.setScalar((1.32-i*.4)*(1-.94*phase(t,.61,1)));
    });
    animated.push(t => {
      glyph.position.y = 1.69 - phase(t,.6,1)*1.34;
      glyph.rotateX(-phase(t,.54,1)*1.23);
      const collapse = 1-.94*phase(t,.62,1);
      portal.scale.setScalar(collapse);
      inner.scale.setScalar(collapse);
      vortex.scale.setScalar(collapse);
      stream.scale.setScalar(collapse);
      vortex.rotation.z = TAU*t;
      stream.rotation.z = -TAU*t*.7;
    });
    repeat('infall', new THREE.OctahedronGeometry(.105), bright, glyph, 12, (obj,i,t) => {
      const u = phase(t,i*.024,.72+i*.02);
      const a = i*2.4+u*4, radius = (1-u)*(1.03+i%3*.19);
      obj.position.set(Math.sin(a)*radius,Math.cos(a)*radius,.15*(1-u));
      obj.rotation.z = -a;
      obj.scale.set(1-u,(1-u)*1.65,1-u);
    });
  } else {
    mesh('glyph-shadow', new THREE.CircleGeometry(.676,32), ink);
    rim('glyph-bezel',.68,.071,primary);
    if (kind === 'counter-add' || kind === 'counter-remove') {
      bar('minus',0,.704,.143,bright);
      if (!exit) bar('plus',Math.PI/2,.704,.143,bright);
      const count = Math.min(8, amount);
      repeat('counter-crystals', new THREE.OctahedronGeometry(.156), primary, group, count, (obj,i,t) => {
        const u = phase(t,.03*i,.75+.03*i);
        const a = TAU*i/count + (exit ? u : 1-u)*1.2;
        const radius = .85 + (exit ? u : 1-u)*.41;
        obj.position.set(Math.cos(a)*radius, .13 + (exit ? u : 1-u)*2.3, Math.sin(a)*radius);
        obj.rotation.set(.28,a,.14);
        obj.scale.set(.88,1.4,.88);
      });
    } else if (kind === 'resolve') {
      // Draw the two strokes from their shared corner, in camera space.
      const short = bar('resolve-down', -Math.PI/4, .39, .125, bright);
      const long = bar('resolve-up', Math.PI/4, .8, .125, bright);
      animated.push(t => {
        const a = short.scale.x = phase(t,.05,.22);
        const b = long.scale.x = phase(t,.2,.44);
        short.position.set(-.12-.138*(2-a),-.25+.138*(2-a),0);
        long.position.set(-.12+.283*b,-.25+.283*b,0);
      });
      const wave = rim('resolve-pulse',.78,.045,bright);
      animated.push(t => wave.scale.setScalar(.91+.6*phase(t,.41,.88)));
    } else if (kind === 'equip') {
      for (const side of sides) {
        const link = mesh('equip-link', new THREE.TorusGeometry(.253,.065,6,24), side>0 ? bright : primary);
        animated.push(t => {
          const offset = side*(.168+.19*(1-phase(t,.14,.52)));
          link.position.set(offset,offset,0);
          link.rotation.set(side*.56,0,Math.PI/4,'ZXY');
        });
      }
    } else {
      const activation = kind === 'negate-activation';
      if (activation) {
        for (const sign of sides) {
          const stroke = bar('activation-cross', sign*Math.PI/4, .98, .137, bright);
          animated.push(t => stroke.scale.x = phase(t,sign>0 ? .06 : .18,.38));
        }
      } else {
        // An effect is stopped after activation. Keep the activation motif
        // visible behind one stroke rather than replaying an attack shield.
        for (const side of sides) {
          const orbit = rim('broken-circuit',.422,.069,primary,glyph,2.34);
          animated.push(t => {
            orbit.rotation.z = 1.185 + (side>0 ? Math.PI : 0) + side*.8*(1-phase(t,.02,.38));
            orbit.position.x = side*.07*phase(t,.38,.7);
          });
        }
        bar('disabled-effect', Math.PI/4,1.35,.132,bright);
      }
      repeat('seal-rays', new THREE.BoxGeometry(.26,.068,.046), primary, glyph, 8, (obj,i,t) => {
        const angle = i*TAU/8;
        const r = .88+.42*(1-phase(t,0,.33))+.23*phase(t,.69,1);
        obj.position.set(Math.cos(angle)*r, Math.sin(angle)*r,0);
        obj.rotation.z = angle;
      });
    }
  }

  const releases = [];
  if (batches) group.traverse(object => {
    if (!object.isMesh) return;
    const name = kind.startsWith('token-') && object.name === kind ? 'token-particles' : object.name;
    const release = batches.bind(object,name);
    if (release) releases.push(release);
  });
  let disposed = false;
  function update(progress, camera) {
    if (disposed || !Number.isFinite(progress) || progress >= 1) return false;
    const t = Math.max(0,progress);
    if (camera?.quaternion) glyph.quaternion.copy(camera.quaternion);
    else glyph.quaternion.identity();
    const envelope = phase(t,0,.14)*(1-phase(t,.64,1));
    primary.opacity = envelope;
    bright.opacity = envelope*.95;
    if (ink) ink.opacity = envelope*.91;
    pillar.opacity = envelope;
    for (const animate of animated) animate(t);
    return true;
  }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    group.removeFromParent();
    releases.forEach(release => release());
    instances.forEach(obj => obj.dispose());
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    group.clear();
    return true;
  }
  update(0);
  return { group, duration, update, dispose, boardKind:kind };
}

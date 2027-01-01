import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, PerspectiveCamera, Scene, ShaderLib, StaticDrawUsage, Vector3 } from 'three';
import { markEmitters } from '../src/ui/ArenaBloom.js';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import { battlePulse } from '../src/ui/StarSparring.js';
import { createCampaignCast } from '../src/ui/CampaignCast.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';

const source = [1, .6, 2], target = [4, 1, -3];
const attack = id => ({ kind: 'attack', attackStage: 'impact', card: { id }, source, target });
const slots = Array.from({ length: 24 }, (_, i) => [i % 6 - 3, .5, Math.floor(i / 6) - 2]);
const mass = profile => ({ profile, source, destructionSlots: slots });
const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-5, `${a.toArray()} expected ${b.toArray()}`);
function compile(material, lib = ShaderLib.basic) {
  const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  material.onBeforeCompile(shader);
  return shader;
}

test('elemental spray keeps vertex colours and clock-driven instance data through replay and recompilation', () => {
  for (const [options, name, count] of [
    [attack(15808381), 'fire-embers', 24], [attack(1295442), 'ice-shards', 18],
    [attack(52265835), 'lightning-arcs', 9], [attack(23771716), 'water-spray', 18],
    [mass('burning-magic'), 'fire-embers', 240], [mass('raigeki'), 'lightning-arcs', 120],
    [mass('torrential-tribute'), 'water-spray', 264]
  ]) {
    const fx = createCombatVisualEffect(options);
    const batch = fx.group.getObjectByName(name);
    assert.equal(batch.count, count);
    assert.equal(!!batch.userData.bloom, ['fire-embers', 'lightning-arcs'].includes(name));
    const { particleSite, particleLaunch } = batch.geometry.attributes;
    for (const buffer of [particleSite, particleLaunch]) {
      assert.equal(buffer.count, count);
      assert.equal(buffer.itemSize, 4);
      assert.equal(buffer.usage, StaticDrawUsage);
      assert.ok(buffer.array.every(Number.isFinite));
    }
    const destinations = options.destructionSlots || [target];
    destinations.forEach((v, i) => {
      const first = i * count / destinations.length;
      near(new Vector3().fromBufferAttribute(particleSite, first).add(fx.group.position), new Vector3(...v));
      assert.ok(particleLaunch.getW(first) > 0);
      assert.ok(particleSite.getW(first) < particleSite.getW(first + 1));
      if (i) assert.ok(particleSite.getW(first) > particleSite.getW(0));
    });
    // CPU fallback is live until a compatible vertex shader consumes the launch state.
    compile(batch.material, { vertexShader: 'other' });
    fx.update(.72);
    assert.ok(batch.instanceMatrix.version > 0);
    const versions = () => [batch.instanceMatrix, batch.instanceColor, particleSite, particleLaunch].map(b => b?.version);
    const before = versions();
    const { vertexShader, uniforms } = compile(batch.material);
    assert.match(vertexShader, /vColor = color/);
    assert.match(vertexShader, /transformed \+ particleSite\.xyz/);
    assert.equal(compile(batch.material).uniforms.particleClock, uniforms.particleClock);
    for (const t of [.86, .73, .86]) {
      fx.update(t);
      const clock = name === 'water-spray' && !options.destructionSlots ? (t - .56) / (1 - .56) : t;
      assert.equal(uniforms.particleClock.value, clock);
      assert.deepEqual(versions(), before);
    }
    for (const t of [NaN, -1, 1, Infinity]) {
      fx.update(t);
      assert.equal(batch.visible, false);
    }
    const disposed = [];
    for (const x of [batch, batch.geometry, batch.material]) x.addEventListener('dispose', () => disposed.push(x));
    fx.dispose();
    fx.dispose();
    assert.equal(disposed.length, 3);
    assert.equal(new Set(disposed).size, 3);
  }
});

test('the eight signature attacks expose only their bright core before their own contact time', () => {
  const scene = new Scene();
  for (const [id, contact, name] of [
    [89631139, .55, 'blue-eyes-white-core'], [74677422, .65, 'red-eyes-incandescent-core'],
    [91152256, .62, 'celtic-silver-cut-edge'], [70781052, .35, 'skull-forked-lightning-ribbon-1'],
    [46986414, .64, 'dark-magician-staff-tip-charge'], [38033121, .66, 'magician-girl-golden-staff-tip'],
    [32452818, .61, 'beaver-pointed-sword'], [97590747, .63, 'la-jinn-golden-wrist-cuffs']
  ]) {
    const fx = createCombatVisualEffect(attack(id));
    scene.add(fx.group);
    const wave = fx.group.getObjectByName('impact-wave');
    const spray = fx.group.children.find(o => ['energy-sparks','fire-embers','lightning-arcs'].includes(o.name));
    assert.equal(fx.profile.impactTime, contact);
    const core = fx.group.getObjectByName(name);
    const shader = compile(core.material);
    assert.match(shader.fragmentShader, /mix\(signatureCold,signatureHot/);
    assert.match(shader.fragmentShader, /#include <colorspace_fragment>/);
    assert.equal(shader.uniforms.angleTime, compile(wave.material).uniforms.angleTime);
    assert.ok(shader.uniforms.pattern.value.toArray().every(Number.isFinite));
    assert.equal(core.material.map, null);
    fx.update(contact - .001);
    assert.equal(shader.uniforms.angleTime.value, contact - .001);
    for (const obj of [wave, spray]) assert.equal(obj.visible, false);
    const materials = new Set();
    assert.equal(markEmitters(scene, materials), true);
    assert.deepEqual(fx.group.children.filter(o => o.layers.isEnabled(29)).map(o => o.name), [name]);
    assert.deepEqual([...materials], [core.material]);
    fx.update(contact + .001);
    assert.equal(shader.uniforms.angleTime.value, contact + .001);
    for (const obj of [wave, spray]) assert.equal(obj.visible, true);
    assert.equal(markEmitters(scene), true);
    assert.equal(spray.layers.isEnabled(29), !spray.isPoints);
    assert.equal(wave.layers.isEnabled(29), false);
    fx.group.visible = false;
    assert.equal(markEmitters(scene), false);
    fx.group.visible = true;
    fx.update(1);
    assert.equal(core.material.opacity, 0);
    assert.equal(markEmitters(scene), false);
    fx.dispose();
  }
  assert.equal(scene.children.length, 0);
});

test('a single immutable spark draw covers charging, destruction and up to 24 effect zones', () => {
  for (const [options, count, anchors] of [
    [{ ...attack(89631139), attackStage: 'charge' }, 24, [source]],
    [attack(46986414), 24, [target]],
    [{ kind: 'destroy', source }, 44, [source]],
    [mass('feather-duster'), 336, slots],
    [{ ...mass('mixed-return'), graveyardCount: 6, banishedSource: target }, 336, slots]
  ]) {
    const fx = createCombatVisualEffect(options);
    const sparks = fx.group.getObjectByName('energy-sparks');
    const { position, impulse } = sparks.geometry.attributes;
    const { uniforms } = sparks.material;
    assert.equal(sparks.isPoints, true);
    assert.equal(position.count, count);
    assert.equal(impulse.count, count);
    assert.equal(impulse.itemSize, 4);
    assert.ok(impulse.array.every(Number.isFinite));
    const input = impulse.array.slice();
    const charge = options.attackStage === 'charge';
    if (charge || options.kind !== 'attack') assert.equal(fx.impactTime, undefined);
    assert.equal(uniforms.inward.value, +charge);
    assert.equal(fx.group.getObjectByName('impact-wave') !== undefined, !charge && !options.destructionSlots);
    const staggered = options.profile === 'feather-duster';
    for (let i = 0; i < count; i++) {
      const n = Math.floor(i * anchors.length / count);
      const site = new Vector3().fromBufferAttribute(position, i).add(fx.group.position);
      near(site, new Vector3(...anchors[n]));
      assert.ok(Math.abs(impulse.getW(i) - (staggered ? n * .12 / 23 : 0)) < 1e-6);
    }
    const viewport = { getCurrentViewport: box => box.set(0, 0, 390, 844) };
    sparks.onBeforeRender(viewport);
    assert.equal(uniforms.pixels.value, 422);
    for (const t of [.72, .85, .72]) {
      fx.update(t);
      assert.ok(sparks.visible);
      const start = fx.profile.impactTime ?? .48;
      assert.equal(uniforms.phase.value, charge ? 1 - t : (t - start) / (1 - start));
      assert.equal(uniforms.exposure.value, sparks.material.opacity);
      assert.equal(position.version + impulse.version, 0);
      assert.deepEqual(impulse.array, input);
    }
    fx.update(1);
    assert.equal(sparks.visible, false);
    fx.dispose();
  }
});

test('beam waves remain behind the head and the claws meet at the actual impact', () => {
  const scene = new Scene();
  for (const id of [23995346, 1295442, 41392891, 5053103, 15025844]) {
    const fx = createCombatVisualEffect(attack(id));
    const { group, impactTime } = fx;
    scene.add(group);
    for (const t of [.09, .25, .48, .56, .68]) {
      fx.update(t);
      const onset = id === 5053103 ? .31 : id === 41392891 ? .1 : 0;
      assert.equal(markEmitters(scene), t > onset);
      const beam = group.getObjectByName('beam-core');
      if (beam) {
        const head = beam.position.length() * 2;
        for (const wave of group.children.filter(o => o.visible && o.name.startsWith('beam-wave'))) {
          assert.ok(wave.position.length() <= head + 1e-6);
        }
      }
    }
    const fang = group.getObjectByName('pincer-fang-1');
    if (fang) {
      fx.update(impactTime);
      const min = fang.position.x;
      for (const t of [impactTime - .03, impactTime + .03]) {
        fx.update(t);
        assert.ok(fang.position.x > min);
      }
    }
    fx.dispose();
  }
});

test('clock marks, impact rays and blessing shafts move as one static instance batch per pattern', () => {
  for (const [id, name, count] of [
    [13039848, 'impact-rays', 8], [71625222, 'ritual-glyphs', 8], [31560081, 'faith-rays', 3]
  ]) {
    const fx = createCombatVisualEffect(attack(id));
    const batch = fx.group.getObjectByName(name);
    assert.ok(batch.isInstancedMesh);
    assert.equal(batch.count, count);
    assert.equal(batch.instanceMatrix.usage, StaticDrawUsage);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
    const placements = batch.instanceMatrix.array.slice();
    fx.update(.61);
    batch.updateMatrix();
    const early = batch.matrix.clone();
    fx.update(.81);
    batch.updateMatrix();
    assert.ok(!early.equals(batch.matrix));
    assert.equal(batch.instanceMatrix.version, 0);
    assert.deepEqual(batch.instanceMatrix.array, placements);
    fx.dispose();
  }
});

test('all lightning branches advance at the same depth in a diagonal, vertical or short shot', () => {
  for (const end of [target, [1, 3, 2], [1.01, .62, 1.99]]) {
    const fx = createCombatVisualEffect({ ...attack(52265835), target: end });
    const bolt = fx.group.getObjectByName('lightning-branches');
    const { color, position } = bolt.geometry.attributes;
    assert.equal(color.count, position.count);
    const dir = new Vector3(...end).sub(new Vector3(...source));
    const len = dir.length();
    dir.normalize();
    for (let i = 0; i < position.count; i++) {
      const depth = new Vector3().fromBufferAttribute(position, i).dot(dir);
      assert.ok(Math.abs(depth - Math.floor(i / 3) * len / 12) < 1e-5);
    }
    fx.dispose();
  }
});

test('three animated sources feed a single trail and a single reflected light through an impact and counter', () => {
  const pulse = battlePulse({ id: 23995346 }, false, false);
  const scene = new Scene();
  scene.position.set(-2.01, .4, 3.09);
  scene.rotation.y = .39;
  scene.add(pulse.root);
  const mouths = [new Vector3(-1, .9, .18), new Vector3(-1.3, .7, .33), new Vector3(-.94, .64, .5)];
  const sparks = pulse.root.children.filter(o => o.isPoints);
  assert.equal(sparks.length, 1);
  assert.ok(pulse.root.children.every(o => !o.isLight));
  assert.equal(sparks[0].geometry.attributes.position.count, 132);
  const { uniforms } = sparks[0].material;
  const { illumination } = pulse;
  const size = 1.54;
  const sample = (t, counter = false) => {
    pulse.update(t, -1.4, 1.2, size, 172, { attackerDestroyed: counter }, mouths);
    assert.equal(uniforms.heads.value, 3);
    mouths.forEach((v, i) => near(uniforms.outlets.value[i], v));
    const centroid = mouths.reduce((p, v) => p.addScaledVector(v, 1 / 3), new Vector3());
    const flight = Math.max(0, Math.min(1, uniforms.travel.value));
    const arrival = centroid.lerp(uniforms.hitPoint.value, counter ? 1 - flight : flight);
    arrival.z += .091 * size;
    near(illumination.point.value, pulse.root.localToWorld(arrival));
    assert.equal(illumination.inverseRadius.value, 1 / (.7 * size));
    assert.equal(sparks[0].geometry.attributes.position.version, 0);
  };
  sample(.48);
  const first = illumination.point.value.clone();
  mouths[1].y += .8;
  sample(.48);
  assert.ok(first.distanceTo(illumination.point.value) > .25);
  sample(.84);
  sample(1.08);
  assert.ok(illumination.value > 0);
  pulse.root.visible = false;
  assert.equal(illumination.value, 0);
  pulse.root.visible = true;
  sample(1.14, true);
  sample(1.41, true);
  sample(2.42);
  assert.equal(illumination.value, 0);
  assert.ok(pulse.root.children.every(o => !o.visible));
  for (const o of pulse.root.children) { o.geometry.dispose(); o.material.dispose(); }
});

test('only visible standard surfaces receive strike illumination and keep their original rig, shadows and soft response', () => {
  const card = { id: 5053103 };
  for (const [eco, reduced] of [[false, false], [true, false], [false, true]]) {
    const { root, illumination } = battlePulse(card, eco, reduced);
    const lit = !eco && !reduced;
    assert.equal(!!illumination, lit);
    if (reduced) assert.equal(root.children.length, 0);
    if (eco) assert.equal(root.children.find(o => o.isPoints).geometry.attributes.position.count, 54);
    const model = createHologramMonsterModel(card, { illumination });
    for (const mesh of model.children) {
      const { uniforms, fragmentShader } = compile(mesh.material, ShaderLib.standard);
      if (mesh.customDepthMaterial) {
        const shadow = compile(mesh.customDepthMaterial, ShaderLib.standard);
        assert.equal(shadow.uniforms.contactPoint, undefined);
        mesh.customDepthMaterial.dispose();
      }
      if (lit && mesh.material.isMeshStandardMaterial) {
        assert.equal(uniforms.contactPoint, illumination.point);
        assert.equal(uniforms.contactScale, illumination.inverseRadius);
        assert.equal(uniforms.contactEnergy, illumination);
        assert.equal(uniforms.contactTint, illumination.tint);
        assert.match(fragmentShader, /RE_Direct\(directLight, geometryPosition/);
        assert.match(mesh.material.customProgramCacheKey(), /combat-light/);
        assert.equal(uniforms.uHologramPose, model.userData.poseRig.pose);
        if (mesh.name.endsWith('-body')) assert.match(fragmentShader, /vHologramSoft/);
      } else {
        assert.equal(uniforms.contactPoint, undefined);
        assert.doesNotMatch(mesh.material.customProgramCacheKey(), /combat-light/);
      }
    }
    for (const o of [...root.children, ...model.children]) { o.geometry.dispose(); o.material.dispose(); }
  }
});

test('one static site and clock animate all shards in a zone, preserving pile colours on simultaneous returns', () => {
  const cases = [
    ['shatter', 18], ['mixed-return', 16], ['revival-pair', 16, 6], ['revival-wave', 12, 6],
    ['field-release', 9], ['field-wave', 13], ['field-reentry', 9], ['burial-return', 12],
    ['primal-seed', 12], ['acquisitiveness', 12], ['release-extra', 12],
    ['mass-production', 12], ['salvage', 12], ['soul-release', 14], ['big-burn', 14],
    ['dark-mirror', 8], ['system-down', 8], ['needle-ceiling', 7], ['final-destiny', 3],
    ['catastrophe', 9], ['lightning-vortex', 9], ['burning-attack', 10],
    ['burning-magic', 10], ['heavy-storm', 8], ['mirror-force', 6]
  ];
  for (const [profile, ...sizes] of cases) {
    const mixed = profile === 'mixed-return', single = profile === 'shatter';
    const options = single ? { kind: 'destroy', source, target } : mass(profile);
    const sites = single ? [target] : slots;
    if (mixed) Object.assign(options, { graveyardCount: 7, banishedSource: target });
    const fx = createCombatVisualEffect(options);
    const batches = fx.group.children.filter(o => o.geometry?.attributes.swarmSite);
    assert.deepEqual(batches.map(o => o.count / sites.length), sizes, profile);
    const disposed = [];
    for (const batch of batches) {
      const buffer = batch.geometry.attributes.swarmSite;
      assert.equal(buffer.usage, StaticDrawUsage);
      assert.equal(buffer.meshPerAttribute, batch.count / sites.length);
      assert.equal(buffer.array.byteLength, 16 * sites.length);
      sites.forEach((v, i) => {
        near(new Vector3().fromBufferAttribute(buffer, i).add(fx.group.position), new Vector3(...v));
        const delay = mixed || single ? 0 : .12 * i / (sites.length - 1);
        assert.ok(Math.abs(buffer.getW(i) - delay) < 1e-6);
      });
      const versions = () => [buffer, batch.instanceMatrix, batch.instanceColor].map(a => a?.version);
      const { uniforms, vertexShader } = compile(batch.material);
      assert.match(vertexShader, /gl_InstanceID\/perSite/);
      assert.match(vertexShader, /#include <color_vertex>/);
      assert.equal(uniforms.swarm.value.z, buffer.meshPerAttribute);
      assert.equal(compile(batch.material).uniforms.particleClock, uniforms.particleClock);
      if (mixed) {
        const { array } = batch.instanceColor;
        const split = 7 * 16;
        assert.notDeepEqual(array.slice(0, 3), array.slice(split * 3, split * 3 + 3));
        assert.equal(uniforms.swarm.value.w, 7);
        near(uniforms.secondOrigin.value.clone().add(fx.group.position), new Vector3(...target));
      }
      const initial = versions();
      for (const t of [.43, .85, .43, 1]) {
        fx.update(t);
        assert.equal(uniforms.particleClock.value, t);
        assert.deepEqual(versions(), initial);
        assert.equal(batch.material.opacity > 0, t !== 1);
      }
      // A replacement renderer may lack the expected shader chunks.
      compile(batch.material, { vertexShader: '#include <project_vertex>' });
      fx.update(.52);
      assert.ok(batch.instanceMatrix.version > initial[1]);
      assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
      for (const o of [batch, batch.geometry, batch.material]) o.addEventListener('dispose', () => disposed.push(o));
    }
    fx.dispose();
    fx.dispose();
    assert.equal(disposed.length, 3 * batches.length);
    assert.equal(new Set(disposed).size, disposed.length);
  }
});

test('paired fists retain a joined cuff throughout the double helix and reach the target in order', () => {
  for (const end of [target, [1, 3.2, 2], [1, -.4, 2], source]) {
    const fx = createCombatVisualEffect({ ...attack(97590747), target: end });
    const fists = fx.group.getObjectByName('la-jinn-paired-fists-and-knuckles');
    const cuffs = fx.group.getObjectByName('la-jinn-golden-wrist-cuffs');
    assert.equal(fists.count, 2);
    assert.equal(cuffs.count, 2);
    assert.equal(fists.userData.bloom, undefined);
    assert.equal(cuffs.userData.bloom, true);
    assert.equal(fists.geometry.index.count / 3, 500);
    assert.ok(fists.geometry.attributes.normal.array.every(Number.isFinite));
    const axis = new Vector3(...end).sub(fx.group.position);
    const distance = axis.length();
    if (distance) axis.normalize();
    else axis.set(0, 1, 0);
    const hand = new Matrix4(), wrist = new Matrix4();
    const a = new Vector3(), b = new Vector3();
    const first = fx.impactTime, second = first + .061;
    for (const t of [.09, .43, .52, first, second, .78, first]) {
      fx.update(t);
      const positions = [];
      for (let i = 0; i < 2; i++) {
        fists.getMatrixAt(i, hand);
        cuffs.getMatrixAt(i, wrist);
        const size = new Vector3().setFromMatrixScale(hand).x;
        a.setFromMatrixPosition(hand);
        b.setFromMatrixPosition(wrist);
        near(a, b.addScaledVector(axis, .207 * size));
        near(b.set(0, 1, 0).transformDirection(hand), axis);
        const reach = a.dot(axis) + .28085 * size;
        positions.push(reach);
        if (distance && t >= (i ? second : first)) assert.ok(Math.abs(distance - reach) < .001);
      }
      if (distance && t === first) assert.ok(positions[1] < positions[0] - .005);
    }
    fx.update(.93);
    assert.ok(!fists.visible && !cuffs.visible);
    fx.dispose();
  }
});

test('sword tips hit on the selected frame with the hilt attached and the shield clear of the blade', () => {
  for (const [id, prefix, name] of [
    [91152256, 'celtic', 'celtic-pointed-silver-blade'], [32452818, 'beaver', 'beaver-pointed-sword']
  ]) {
    for (const end of [target, [1, 3.2, 2], [1, -.4, 2], source]) {
      const fx = createCombatVisualEffect({ ...attack(id), target: end });
      const blade = fx.group.getObjectByName(name);
      const guard = fx.group.getObjectByName(prefix + '-sword-crossguard');
      const shield = fx.group.getObjectByName('beaver-five-sided-shield');
      const boss = fx.group.getObjectByName('beaver-shield-silver-boss');
      assert.equal(Boolean(shield && boss), prefix === 'beaver');
      for (const part of [blade, guard, shield, boss].filter(Boolean)) {
        const { position, normal } = part.geometry.attributes;
        assert.ok(position.array.every(Number.isFinite));
        assert.ok(normal.array.every(Number.isFinite));
        assert.ok(position.count > 16);
        part.geometry.computeBoundingBox();
      }
      assert.equal(guard.material.vertexColors, true);
      assert.ok(guard.geometry.attributes.color.array.every(Number.isFinite));
      assert.ok(Math.abs(blade.geometry.boundingBox.max.y) < 1e-6);
      if (shield) assert.equal(shield.geometry.parameters.shapes.holes.length, 2);
      const axis = new Vector3(...end).sub(fx.group.position);
      const length = axis.length();
      if (length) axis.normalize();
      else axis.set(0, 1, 0);
      for (const t of [.22, .39, fx.impactTime, .71, .22]) {
        fx.update(t);
        fx.group.updateMatrixWorld(true);
        assert.ok(blade.visible && guard.visible);
        assert.ok(guard.matrix.equals(blade.matrix));
        near(new Vector3(0, 1, 0).transformDirection(blade.matrix), axis);
        if (t >= fx.impactTime) near(blade.position.clone().add(fx.group.position), new Vector3(...end));
        if (length > 0 && t < fx.impactTime) assert.ok(blade.position.dot(axis) < length);
        if (shield) {
          assert.ok(shield.visible && boss.visible);
          assert.ok(shield.matrix.equals(boss.matrix));
          // Project all four actual surfaces onto the direction across
          // the swing. A gap on this axis precludes any intersection.
          const across = axis.clone().cross(Math.abs(axis.y) < .9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1)).normalize();
          const extent = o => {
            const p = o.geometry.attributes.position;
            return Array.from({ length: p.count }, (_, i) =>
              new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrix).dot(across));
          };
          assert.ok(Math.max(...extent(boss), ...extent(shield)) < Math.min(...extent(blade), ...extent(guard)));
        }
      }
      fx.update(.91);
      assert.ok(!blade.visible && !guard.visible && !shield?.visible && !boss?.visible);
      fx.dispose();
    }
  }
});

test('both curved leaves meet at the spine and release their materials after activation and attack', () => {
  for (const kind of ['attack', 'activate']) {
    const fx = createCombatVisualEffect({ ...attack(31560081), kind });
    const book = fx.group.getObjectByName('faith-restored-spellbook');
    const pages = [-1, 1].map(s => book.getObjectByName('faith-book-page-' + s));
    const disposed = [];
    for (const page of pages) {
      assert.match(compile(page.material).fragmentShader, /float ink/);
      page.material.addEventListener('dispose', () => disposed.push(page));
    }
    for (const t of [.23, .79, .58, .23]) {
      fx.update(t);
      fx.group.updateMatrixWorld(true);
      const spine = pages.map(page => {
        const { position } = page.geometry.attributes;
        const values = [];
        for (let i = 0; i < position.count; i++) {
          const p = new Vector3().fromBufferAttribute(position, i);
          if (Math.abs(p.x + page.position.x) < 1e-6 && p.y > 0 && p.z > 0) values.push(p);
        }
        assert.ok(values.length);
        return page.localToWorld(values[0]);
      });
      near(...spine);
    }
    fx.dispose();
    assert.equal(new Set(disposed).size, 2);
  }
});

test('each board breath starts at the animated muzzle and reaches the public target, even on a turned platform', () => {
  for (const [id, name, count] of [
    [23995346, 'beam-core', 3], [89631139, 'blue-eyes-white-core', 1], [74677422, 'red-eyes-incandescent-core', 1]
  ]) {
    const fx = createCombatVisualEffect(attack(id));
    const board = new Scene();
    const base = new Group();
    board.rotation.y = .3;
    board.position.set(13, 1, -3);
    board.add(fx.group, base);
    base.rotation.y = 2.16;
    base.position.set(1, -.9, 2);
    const model = createHologramMonsterModel({ id }, { facing: 1, projection: false });
    base.add(model);
    model.position.set(0, .21, -.1);
    model.scale.setScalar(.54);
    const pose = createHologramPoseAnimation(model, { kind: 'attack' });
    const core = fx.group.getObjectByName(name);
    assert.equal(core.count ?? 1, count);
    assert.equal(fx.bindEmitters({}), false);
    assert.equal(fx.bindEmitters(model), true);
    for (const t of [.22, .37, fx.impactTime, .71, .22]) {
      pose.update(t);
      fx.update(t);
      board.updateMatrixWorld(true);
      const { life, pose: swing } = model.userData.poseRig;
      const starts = [];
      for (let i = 0; i < count; i++) {
        const anchor = model.userData.emitters[i].clone();
        anchor.y -= .1;
        anchor.applyAxisAngle(new Vector3(1, 0, 0), swing.value.z).multiplyScalar(life.value.y);
        anchor.add(new Vector3(life.value.w, life.value.x + .1, life.value.z));
        const muzzle = model.localToWorld(anchor);
        const matrix = new Matrix4();
        if (core.isInstancedMesh) {
          core.getMatrixAt(i, matrix);
          assert.deepEqual(core.instanceMatrix.array, fx.group.getObjectByName('beam-envelope').instanceMatrix.array);
        }
        matrix.premultiply(core.matrixWorld);
        near(new Vector3(0, -.5, 0).applyMatrix4(matrix), muzzle);
        const end = board.localToWorld(new Vector3(...target));
        near(new Vector3(0, .5, 0).applyMatrix4(matrix),
          muzzle.clone().lerp(end, Math.min(1, t / fx.impactTime)));
        for (const other of starts) assert.ok(muzzle.distanceTo(other) > .3);
        starts.push(muzzle);
        const helix = fx.group.getObjectByName('blue-eyes-breath-helix-1');
        if (helix) {
          near(helix.localToWorld(new Vector3()), muzzle);
          near(helix.localToWorld(new Vector3(...target).sub(fx.group.position)), end);
        }
      }
    }
    pose.dispose();
    model.userData.poseRig.dispose();
    fx.update(.42);
    board.updateMatrixWorld(true);
    const matrix = new Matrix4();
    if (core.isInstancedMesh) core.getMatrixAt(1, matrix);
    near(new Vector3(0, -.5, 0).applyMatrix4(matrix.premultiply(core.matrixWorld)), board.localToWorld(new Vector3(...source)));
    assert.equal(fx.bindEmitters(model), false);
    model.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    fx.dispose();
  }
});

test('the campaign updates the caster before firing and drops its emitter on the return to printed cards', () => {
  const arena = new RealDuelScene3D({ documentRef: { hidden: false }, windowRef: {
    performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  } });
  arena.scene = new Scene();
  arena.camera = new PerspectiveCamera();
  arena.renderer = { render() {} };
  arena.active = true;
  const from = { owner: 'player', zoneType: 'main', zoneIndex: 1, faceUp: true, card: { id: 23995346 } };
  const to = { ...from, owner: 'opponent', zoneIndex: 3, card: { id: 5053103 } };
  assert.ok(arena.setCampaignCast(createCampaignCast, 3));
  assert.equal(arena.updateFieldHolograms([from, to]).renderedKeys.length, 2);
  assert.ok(arena.playCombatEffect({ kind: 'attack', attackStage: 'impact', source: from, target: to, card: from.card }));
  const fx = arena._combatEffects[0], core = fx.group.getObjectByName('beam-core');
  const model = arena._cast.model('player:main:1');
  const start = () => {
    const matrix = new Matrix4();
    core.getMatrixAt(1, matrix);
    return core.localToWorld(new Vector3(0, -.5, 0).applyMatrix4(matrix));
  };
  const src = fx.group.position;
  arena._onFrame(140);
  const a = start();
  assert.ok(a.distanceTo(src) > .3);
  arena._onFrame(320);
  const b = start();
  assert.ok(b.distanceTo(a) > .04);
  const { life, pose } = model.userData.poseRig;
  const anchor = model.userData.emitters[1].clone();
  anchor.y -= .1;
  anchor.applyAxisAngle(new Vector3(1, 0, 0), pose.value.z).multiplyScalar(life.value.y);
  anchor.add(new Vector3(life.value.w, life.value.x + .1, life.value.z));
  near(b, model.localToWorld(anchor));
  arena.setCampaignCast(null);
  arena._onFrame(380);
  near(start(), src);
  assert.equal(model.userData.poseRig.disposed, true);
  arena.deactivate();
  arena.updateFieldHolograms([]);
});

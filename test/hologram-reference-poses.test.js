import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { buildReferenceMonsterAnatomy } from '../src/ui/HologramReferenceAnatomy.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { HOLOGRAM_JOINTS, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import { getHologramTriangleBudget } from './fixtures/hologram-triangle-budgets-2026-10-11.js';

// Test the sculpted positions before merging. The public renderer no longer
// carries part names on individual vertices once it has batched materials.
function inspect(id) {
  const parts = new Map();
  const v = coords => new Vector3(...coords);
  const remember = (name, data) => {
    assert.ok(!parts.has(name), 'duplicate part ' + name);
    parts.set(name, data);
  };
  const point = (name, material, pos) => remember(name, { material, center: v(pos) });
  const tools = {
    sphere: point, box: point, cone: point, ring: point, membrane: () => {},
    rod(name, material, start, end) {
      remember(name, { material, start: v(start), end: v(end), center: v(start).lerp(v(end), .5) });
    },
    part(name, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
      try {
        const q = new Quaternion().setFromEuler(new Euler(...rotation));
        geometry.applyMatrix4(new Matrix4().compose(v(position), q, v(scale)));
        const box = new Box3().setFromBufferAttribute(geometry.attributes.position);
        remember(name, { material, box, center: box.getCenter(new Vector3()) });
      } finally {
        geometry.dispose();
      }
    }
  };
  assert.ok(buildReferenceMonsterAnatomy(resolveHologramMonsterProfile({ id }), tools));
  return name => {
    assert.ok(parts.has(name), id + ' missing ' + name);
    return parts.get(name);
  };
}

test('hands keep the side, depth and attachment of the archived illustrations', () => {
  const stone = inspect('13039848');
  const left = stone('hand--1-stone-large-closed-fist').center;
  const right = stone('hand-1-stone-large-closed-fist').center;
  assert.ok(left.x > right.x && right.z - left.z > .3, 'stone wrists cross at separate depths');
  assert.ok(stone('sword-stone-carved-grip').center.distanceTo(right) < .1);
  const celtic = inspect('91152256');
  assert.ok(celtic('sword-blade').center.x < -.7);
  assert.ok(celtic('hand-rest-celtic-outstretched-finger-1').box.max.z > 1);
  assert.equal(resolveHologramPartJoint('hand-1-celtic-gripping-finger-2'), HOLOGRAM_JOINTS.WEAPON);
  assert.equal(resolveHologramPartJoint('hand-rest-celtic-outstretched-finger-1'), HOLOGRAM_JOINTS.BODY);
  const spark = inspect('20721928');
  assert.ok(spark('hand--1').center.y - spark('hand-1').center.y > .8);
  assert.ok(spark('sparkman-knee--1').center.y - spark('sparkman-knee-1').center.y > .5);
  assert.equal(resolveHologramPartJoint('hand-1-electrical-arc-4'), HOLOGRAM_JOINTS.WEAPON);
  const clown = inspect('66602787');
  assert.ok(clown('clown-casting-open-purple-palm-1').center.z >
    clown('clown-casting-open-purple-palm--1').center.z + .2);
  const genie = inspect('97590747');
  assert.ok(genie('hand--1-genie-fist').center.z - genie('hand-1-genie-fist').center.z > .6);
  const clock = inspect('71625222');
  assert.ok(clock('sword-clock-gold-roulette-dial').center.x < -.5);
  assert.ok(clock('hand-1-clock-white-glove').center.y > clock('hand--1-clock-white-glove').center.y);
});

test('the three staff grips intersect their shafts with the correct tilt and moving joint', () => {
  for (const [id, hand, tilt] of [
    ['46986414', 'mage-hand-1', 'horizontal'],
    ['38033121', 'mage-hand-1', 'diagonal'],
    ['31560081', 'mage-hand-1-faith-bare-hand', 'vertical']
  ]) {
    const model = inspect(id);
    const { start, end } = model('staff');
    const shaft = end.clone().sub(start), grip = model(hand).center;
    const t = grip.clone().sub(start).dot(shaft) / shaft.lengthSq();
    assert.ok(t > 0 && t < 1 && start.lerp(end, t).distanceTo(grip) < .075, id);
    const slope = Math.abs(shaft.y / shaft.x);
    if (tilt === 'horizontal') assert.ok(slope < .1);
    if (tilt === 'diagonal') assert.ok(slope > 1 && slope < 2);
    if (tilt === 'vertical') assert.ok(slope > 5);
    assert.equal(resolveHologramPartJoint(hand), resolveHologramPartJoint('staff'));
  }
});

test('jaw openings, hooked contours and feather orientation survive projection', () => {
  const red = inspect('74677422'), blue = inspect('89631139');
  const opening = model => model('dragon-head-0').box.min.y - model('jaw-0').box.min.y;
  assert.ok(opening(red) > opening(blue) + .2);
  for (const model of [red,blue]) {
    assert.ok(model('dragon-head-0').box.min.x < -.4);
    assert.ok(model('dragon-eye-0-1').center.z > .5);
  }
  const ultimate = inspect('23995346');
  for (let i=0; i<3; i++) {
    const name = 'jaw-ultimate-fang-' + i + '-1-4';
    assert.ok(ultimate(name).center.y < ultimate('ultimate-upper-fang-' + i + '-1-4').center.y);
    assert.equal(resolveHologramPartJoint(name), HOLOGRAM_JOINTS.JAW);
  }
  const star = inspect('44508094');
  assert.ok(star('stardust-pointed-foot--1').center.y>star('stardust-pointed-foot-1').center.y+.4,'the illustrated nearer hindleg folds upward');
  assert.ok(star('stardust-tapered-tail-4').end.y>star('stardust-tapered-tail-1').start.y+.9,'the tail curls upward behind the right wing');
  const lan = inspect('77637979');
  for (const s of [-1,1]) {
    const wing = 'wing-' + s + '-stardust';
    assert.ok(star(wing + '-lower-swept-plume-2').box.min.y < .4);
    assert.equal(resolveHologramPartJoint(wing + '-lower-inlay-2'), resolveHologramPartJoint(wing + '-long-upper-spar'));
    for (let i=0; i<9; i++) {
      const vane = star(wing + '-long-layered-silver-vane-' + i).box;
      const ridge = star(wing + '-raised-vane-ridge-' + i);
      assert.ok(vane.distanceToPoint(ridge.start) < .05 && vane.distanceToPoint(ridge.end) < .05);
    }
  }
  assert.ok(lan('lan-continuous-dark-cyber-serpent').box.min.x < -1);
  assert.ok(lan('lan-long-angular-pterosaur-skull').box.min.y < 2.3);
  const curse = inspect('28279543');
  assert.ok(curse('curse-nasal-hook').box.min.x < -.5);
});

test('all 23 sculpted card references keep complete normals and nonzero triangles in both positions', () => {
  const ids = [
    '13039848','91152256','31560081','20721928','77637979','70781052','44508094','68638985',
    '74677422','89631139','23995346','46986414','38033121','71625222','39552864','26905245',
    '28649820','97590747','15025844','32452818','5053103','66602787','28279543'
  ];
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const id of ids) for (const defense of [false,true]) {
    const model = createHologramMonsterModel({ id }, { defense });
    try {
      assert.equal(model.userData.referenceArt, '/cards/cropped/' + id + '.jpg');
      assert.ok(model.children.length <= 5);
      assert.ok(model.userData.triangleCount <= getHologramTriangleBudget(id, { defense }));
      for (const { geometry } of model.children) {
        const { position, normal, hologramJoint } = geometry.attributes;
        for (let i=0; i<position.count; i+=3) {
          a.fromBufferAttribute(position, i);
          b.fromBufferAttribute(position, i+1).sub(a);
          c.fromBufferAttribute(position, i+2).sub(a);
          assert.ok(b.cross(c).lengthSq() > 1e-18, id);
          for (let j=i; j<i+3; j++) {
            assert.ok(Math.abs(a.fromBufferAttribute(normal, j).lengthSq()-1) < .001, id);
            assert.equal(hologramJoint.getX(i), hologramJoint.getX(j));
          }
        }
      }
    } finally {
      for (const mesh of model.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3, Vector4 } from 'three';
import {
  resolveRealDuelCameraPose, REAL_DUEL_CAMERA_PRESET_IDS
} from '../src/ui/RealDuelCameraPresets.js';
import {
  createRealDuelBackdropProjection, resolveRealDuelBackdropPlane
} from '../src/ui/RealDuelBackdropProjection.js';
import { REAL_DUEL_DOM_3D_LAYOUT } from '../src/ui/RealDuelDOM3DAdapter.js';

// These are field dimensions after the score and the action dock. The
// height may be quite different at the same width after browser chrome,
// rotation, a split pane or the on-screen keyboard changes.
const shapes = [
  [300,262], [320,303], [320,495], [390,398], [390,555], [390,660], [430,681],
  [388,262], [542,332], [600,412], [601,412], [768,790], [840,640],
  [950,540], [1040,720], [1050,680], [1051,680], [1240,1050], [1860,930]
];

function cameraFor(id, width, height) {
  const pose = resolveRealDuelCameraPose(id, width, height);
  const camera = new PerspectiveCamera(pose.fov, width / height, 0.1, 120);
  camera.position.set(...pose.position);
  camera.lookAt(...pose.target);
  camera.updateMatrixWorld();
  return camera;
}

function rectCorners(layout, cssHeight) {
  const corners = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const corner = new Vector3(x * layout.worldWidth / 2, y * cssHeight * layout.scale / 2, 0);
    corner.applyAxisAngle(new Vector3(1,0,0), layout.rotation[0]);
    corners.push(corner.add(new Vector3(...layout.position)));
  }
  return corners;
}

test('the five campaign cameras keep both halves and both hand sizes clear of the toolbar', () => {
  const {board, hand} = REAL_DUEL_DOM_3D_LAYOUT;
  const corners = [
    ...rectCorners(board, board.cssHeight),
    ...rectCorners(hand, 310),
    ...rectCorners(hand, 220)
  ];
  for (const [width, height] of shapes) {
    for (const id of REAL_DUEL_CAMERA_PRESET_IDS) {
      const camera = cameraFor(id, width, height);
      for (const corner of corners) {
        const {x,y,z} = corner.clone().project(camera);
        const horizontal = width * (1+x) / 2, vertical = height * (1-y) / 2;
        assert.ok(z > -1 && z < 1 && horizontal >= 4 && horizontal <= width-4
          && vertical >= 57 && vertical <= height-6,
        `${width}×${height} ${id} clips ${corner.toArray()} at ${horizontal},${vertical}`);
      }
    }
  }
});

test('mirrored campaign diagonals retain identical pitch and zoom after a resize', () => {
  for (const [width,height] of shapes) {
    const left = resolveRealDuelCameraPose('diagonal-left',width,height);
    const right = resolveRealDuelCameraPose('diagonal-right',width,height);
    assert.deepEqual(left.target,right.target);
    assert.equal(left.fov,right.fov);
    assert.equal(left.position[0],-right.position[0]);
    assert.deepEqual(left.position.slice(1),right.position.slice(1));
    assert.ok(Object.isFrozen(left) && Object.isFrozen(left.target) && Object.isFrozen(left.position));
  }
});

test('the console brings the printed hand closer while keeping a shared projection', () => {
  for (const [width,height] of shapes) {
    const card = new Vector3(1,1.45,11.2);
    const size = id => card.clone().project(cameraFor(id,width,height)).x;
    assert.ok(size('console') > size('player'), `${width}×${height} console magnification`);
  }
  assert.notDeepEqual(resolveRealDuelCameraPose('player',390,555),resolveRealDuelCameraPose('player',390,398));
});

test('an unmounted, masked or non-campaign board keeps the original fixed poses', () => {
  for (const id of REAL_DUEL_CAMERA_PRESET_IDS) {
    const before = resolveRealDuelCameraPose(id,742);
    for(const height of [0,1,null,undefined,NaN,Infinity,-20]) {
      assert.deepEqual(resolveRealDuelCameraPose(id,742,height),before);
    }
    assert.deepEqual(resolveRealDuelCameraPose(id,NaN,320),resolveRealDuelCameraPose(id,NaN));
  }
  assert.deepEqual(resolveRealDuelCameraPose('bad',742,390),resolveRealDuelCameraPose('player',742,390));
});

test('campaign cover and original-art projection survive diagonals and switching back to a normal Duel', () => {
  for (const [width,height] of shapes) {
    const normal = resolveRealDuelBackdropPlane(width,height).worldMatrix.elements;
    const campaign = resolveRealDuelBackdropPlane(width,height,'cover',true).worldMatrix.elements;
    for (const id of REAL_DUEL_CAMERA_PRESET_IDS) {
      const camera = cameraFor(id,width,height);
      const {matrix,worldMatrix} = createRealDuelBackdropProjection(camera,width,height,'cover',true);
      assert.deepEqual(worldMatrix.elements,campaign);
      const inverse = matrix.clone().invert();
      const whole = createRealDuelBackdropProjection(camera,width,height,'contain',true);
      for (const x of [0,width]) for (const y of [0,height]) {
        const p = new Vector4(x,y,0,1).applyMatrix4(inverse);
        const u=p.x/p.w, v=p.y/p.w;
        assert.ok(p.w>0 && u>=0 && u<=width && v>=0 && v<=height,
          `${id} ${width}×${height} leaves a corner uncovered`);
        if (id==='player') {
          const q = new Vector4(x,y,0,1).applyMatrix4(whole.matrix);
          assert.ok(Math.abs((q.x/q.w - width*.03) - x*.94)<1e-6);
          assert.ok(Math.abs((q.y/q.w - height*.03) - y*.94)<1e-6);
        }
      }
    }
    assert.deepEqual(resolveRealDuelBackdropPlane(width,height).worldMatrix.elements,normal);
  }
});

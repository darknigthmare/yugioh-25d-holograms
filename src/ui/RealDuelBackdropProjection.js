import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import {
  REAL_DUEL_CAMERA_PRESET_IDS,
  resolveRealDuelCameraPose
} from './RealDuelCameraPresets.js';

const BACKDROP_DISTANCE_BEHIND_BOARD = 16;
let lastCover;

// Fit a single stationary landscape to the union of the five camera frusta.
// A fixed zoom leaves uncovered corners in diagonals and cuts off the ground
// in overview. Re-fitting each frame would move the scenery with the camera.
function coverFraming(width, height, referenceCamera, distance, halfHeight, campaign) {
  if (lastCover?.width === width && lastCover.height === height && lastCover.campaign === campaign) {
    return lastCover.framing;
  }
  const aspect = width / height;
  const origin = new Vector3();
  const ray = new Vector3();
  const camera = new PerspectiveCamera();
  let framing = 1;
  for (const preset of REAL_DUEL_CAMERA_PRESET_IDS) {
    const pose = resolveRealDuelCameraPose(preset, width, campaign ? height : undefined);
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    origin.copy(camera.position).applyMatrix4(referenceCamera.matrixWorldInverse);
    const tangent = Math.tan(pose.fov * Math.PI / 360);
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        ray.set(x * tangent * aspect, y * tangent, -1)
          .applyQuaternion(camera.quaternion)
          .transformDirection(referenceCamera.matrixWorldInverse);
        // Intersect the corner ray in player space with Z = -distance.
        if (ray.z >= 0) continue;
        ray.multiplyScalar((-distance - origin.z) / ray.z).add(origin);
        framing = Math.max(framing,
          Math.abs(ray.x) / (halfHeight * aspect), Math.abs(ray.y) / halfHeight);
      }
    }
  }
  // Pad for raster rounding. Keep GPU surfaces bounded on extreme aspect
  // ratios where rays can approach parallelism with the painted plane.
  lastCover = { width, height, campaign, framing: Math.min(3, framing * 1.01) };
  return lastCover.framing;
}

/**
 * A distant scenic image, separate from the arena's horizontal ground.
 *
 * The painting keeps its original orientation: buildings and sky are never
 * flattened onto a playmat. Its plane stays in the reference player view's
 * world orientation while the live duel camera moves around the arena.
 */
export function resolveRealDuelBackdropPlane(width, height, fit = 'cover', campaign = false) {
  if (![width, height].every(value => Number.isFinite(value) && value > 0)) {
    throw new RangeError('Backdrop viewport dimensions must be positive.');
  }
  const pose = resolveRealDuelCameraPose('player', width, campaign ? height : undefined);
  const referenceCamera = new PerspectiveCamera(pose.fov, width / height, 0.1, 120);
  referenceCamera.position.set(...pose.position);
  const target = new Vector3(...pose.target);
  referenceCamera.lookAt(target);
  referenceCamera.updateMatrixWorld();

  const distance = referenceCamera.position.distanceTo(target)
    + BACKDROP_DISTANCE_BEHIND_BOARD;
  // Full reference illustrations retain their original aspect and complete
  // composition. Scenic wide backdrops overscan to fill diagonal views too.
  const halfHeight = distance * Math.tan(pose.fov * Math.PI / 360);
  const framing = fit === 'contain'
    ? 0.94 : coverFraming(width, height, referenceCamera, distance, halfHeight, campaign);
  const worldHeight = 2 * halfHeight * framing;
  const scale = worldHeight / height;
  const worldMatrix = referenceCamera.matrixWorld.clone()
    .multiply(new Matrix4().makeTranslation(0, 0, -distance))
    .multiply(new Matrix4().makeScale(scale, -scale, 1))
    .multiply(new Matrix4().makeTranslation(-width / 2, -height / 2, 0));

  return { width, height, worldMatrix };
}

/** Exact WebGL clip-to-screen projection expressed as a CSS projective matrix. */
export function createRealDuelBackdropProjection(camera, width, height, fit = 'cover', campaign = false) {
  if (!camera?.isPerspectiveCamera || !camera.projectionMatrix?.isMatrix4
    || !camera.matrixWorldInverse?.isMatrix4) return null;
  const plane = resolveRealDuelBackdropPlane(width, height, fit, campaign);
  camera.updateMatrixWorld?.();
  const viewport = new Matrix4().set(
    width / 2, 0, 0, width / 2,
    0, -height / 2, 0, height / 2,
    0, 0, 1, 0,
    0, 0, 0, 1
  );
  const matrix = viewport.multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse).multiply(plane.worldMatrix);
  // A common homogeneous divisor leaves the projection unchanged and keeps
  // CSS coefficients near one even in the distant scene.
  const e = matrix.elements;
  const centerW = e[3] * width / 2 + e[7] * height / 2 + e[15];
  if (!Number.isFinite(centerW) || centerW <= 0) return null;
  matrix.multiplyScalar(1 / centerW);
  // This is a painted plane in a DOM stacking layer, not CSS depth geometry.
  // Embed its exact X/Y/W homography with an identity local Z axis. Retaining
  // WebGL clip Z here would make browsers misclassify the painting's face.
  matrix.elements[2] = matrix.elements[6] = matrix.elements[14] = 0;
  matrix.elements[8] = matrix.elements[9] = matrix.elements[11] = 0;
  matrix.elements[10] = 1;
  if (!matrix.elements.every(Number.isFinite)) return null;
  return {
    ...plane,
    matrix,
    transform: `matrix3d(${matrix.elements.map(value => Math.abs(value) < 1e-12 ? 0 : value).join(',')})`
  };
}

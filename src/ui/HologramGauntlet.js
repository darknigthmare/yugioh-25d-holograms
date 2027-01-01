import { parts, sculptor, soften, up } from './HologramSculpt.js';

const { abs, cos } = Math;
const jade = '#188b54', teal = '#064835';

// Same curled fingers and folded thumb on the projected figure and its
// much smaller strike. Only the large model needs the extra crease rings.
export function closedHand(local, hand, s, small = false) {
  const curve = small ? rows => rows : soften;
  local.stack(hand + 'palm', 'body', jade, [
    [0, -.177, -.011, .112, .073, .49],
    // The full-size model has a separate inner palm and heel. Close
    // this space here for the travelling hand, without another draw.
    ...(small ? [[0, -.138, -.001, .209, .134, .81], [0, -.042, .008, .237, .183], [0, .053, .004, .218, .169, 1.18]]
      : [[0, -.138, -.038, .209, .097, .81], [0, -.042, -.046, .237, .127], [0, .053, -.039, .218, .126, 1.18]]),
    [0, .147, -.027, .159, .101], [0, .168, -.011, .087, .069, .61]
  ], small ? 8 : 14);
  for (let finger = 0; finger < 4; finger++) {
    const x = s * (.157 - finger * .106), offset = .019 * (1.81 - abs(finger - 1.9));
    const r = .057 - .003 * abs(finger - 2);
    local.sweep(hand + 'knuckle-' + finger, 'body', jade, curve([
      [x, -.077, -.066, r * .98, r * .94, .64], [x, -.159 - offset, -.015, r * 1.04, r * 1.12],
      [x, -.178 - offset, .059, r * 1.12, r * 1.24, 1.06], [x, -.144 - offset, .142, r, r * .99, 1.32],
      [x - s * .009, -.039, .194, r * .94, r * 1.04], [x - s * .009, .029, .183, r * .91, r, 1.17],
      [x - s * .013, .074, .131, r * .89, r * .92], [x - s * .015, .048, .079, r * .69, r * .71, .76]
    ]), small ? 5 : 8, { shape: (p, a) => .79 + .21 * cos(2 * a) });
    if (!small) local.sweep(hand + 'finger-crease-' + finger, 'dark', teal, [
      [x - .038, -.046, .225, .002], [x, -.035, .247, .004], [x + .026, -.039, .233, .002]
    ], 5, { axis: up });
  }
  local.sweep(hand + 'folded-thumb', 'body', jade, curve([
    [-s * .099, .093, -.061, .063, .062, .71], [-s * .187, .096, -.017, .102, .094],
    [-s * .208, .127, .078, .087, .078], [-s * .151, .144, .141, .074, .067, 1.18],
    [-s * .081, .129, .168, .072, .064], [-s * .017, .087, .184, .067, .055],
    [s * .009, .051, .179, .037, .033, .81]
  ]), small ? 6 : 11);
}

export function strikeHand() {
  const batch = parts();
  closedHand(sculptor(batch), '', 1, true);
  // The knuckle edge faces down on the illustrated figure.
  return batch.merge().scale(1, -1, -1).translate(0, 0, .04);
}

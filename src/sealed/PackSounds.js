import { getPackSoundOutput } from '../audio.js';

const durations = { select: 100, foil: 280, tear: 490, box: 475, tin: 580, flip: 193, shine: 351, complete: 690, store: 334 };
const playing = new Map();
let buffers = new WeakMap();

// Build a short stereo sample once per material and finish. One source per
// gesture keeps fast reveals cheap and lets closing the album cut every tail.
function synthesize(ctx, cue, rank) {
  // Bound synthesis work on output devices configured for 96 or 192 kHz.
  const rate = Math.min(ctx.sampleRate, 44100);
  const length = Math.ceil((durations[cue] + 43 + rank * 116) * rate / 1000);
  const buffer = ctx.createBuffer(2, length, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  // The rustle must never consume the random sequence used to collate packs.
  let seed = 34567;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };

  // All onsets, attacks and lengths in ms. Each voice starts and ends at zero.
  function layer(onset, duration, attack, volume, pan, wave) {
    const start = Math.round(onset * rate / 1000);
    const size = Math.min(length - start, Math.ceil(duration * rate / 1000));
    const l = Math.sqrt(1 - pan) * volume, r = Math.sqrt(1 + pan) * volume;
    const rise = Math.max(1, attack * rate / 1000);
    for (let n = 0; n < size; n++) {
      const u = n / (size - 1);
      const tail = 1 - u;
      const v = wave(n / rate, u) * Math.min(1, n / rise) * tail * tail * tail;
      left[start + n] += l * v;
      right[start + n] += r * v;
    }
  }

  function ring(at, ms, hz, volume, pan, end = hz, attack = 1.5) {
    // Fixed tones are a second-order oscillator. A rare finish layers up
    // to nineteen of them, so avoid evaluating sin at every sample.
    if (hz === end) {
      const step = Math.PI * 2 * hz / rate;
      const coefficient = 2 * Math.cos(step);
      let current = 0, previous = -Math.sin(step);
      layer(at, ms, attack, volume, pan, () => {
        const next = coefficient * current - previous;
        previous = current;
        current = next;
        return previous;
      });
    } else {
      layer(at, ms, attack, volume, pan, (t, u) => Math.sin(Math.PI * 2 * t * (hz + (end - hz) * u / 2)));
    }
  }

  // Subtract two low-pass responses to model paper, cardboard and foil.
  function friction(at, ms, hz, volume, pan, attack = 1) {
    let high = 0, low = 0;
    const upper = 1 - Math.exp(-2 * Math.PI * hz * 2.7 / rate);
    const lower = 1 - Math.exp(-2 * Math.PI * hz * .56 / rate);
    layer(at, ms, attack, volume, pan, () => {
      const x = noise();
      high += (x - high) * upper;
      low += (x - low) * lower;
      return high - low;
    });
  }

  function chime(at, ms, hz, volume, pan) {
    ring(at, ms, hz, volume, pan, hz, 6);
    ring(at, ms * .59, hz * 2.013, volume * .28, -pan);
    ring(at + 8, ms * .83, hz * .998, volume * .23, -pan);
  }

  switch (cue) {
    case 'select':
      friction(0, 49, 1750, .57, -.25);
      ring(3, 72, 545, .23, .16, 210);
      break;
    case 'foil':
    case 'tear': {
      const rip = cue === 'tear';
      const span = rip ? 383 : 213;
      friction(5, span, rip ? 1620 : 2700, .6, -.19, 57);
      // Uneven folds pop across the seam. The second hand changes grip in
      // the middle of a crinkle, but a pulled strip tears continuously.
      for (let t = 0; t < span; t += (rip ? 7 : 13) + 5 * noise()) {
        if (!rip && t > 66 && t < 118) continue;
        const pan = (t / span - .5) * 1.24;
        friction(t, 26 + noise() * 20, 3700 + 1900 * noise(), .47 + .28 * noise(), pan, .25);
        ring(t, 12, 1260 + 780 * noise(), .12, pan, 405, .4);
      }
      if (rip) {
        ring(368, 110, 360, .28, .32, 121);
        friction(378, 102, 2100, .52, .37);
      }
      break;
    }
    case 'box':
      friction(1, 243, 830, 1.05, -.28, 16);
      ring(53, 117, 285, .18, .15, 179);
      friction(141, 286, 1230, .96, .22, 51);
      ring(294, 152, 219, .28, .32, 108);
      friction(298, 110, 462, .94, .11);
      break;
    case 'tin':
      // Inharmonic shell modes, followed by the lid rattling free.
      friction(0, 125, 3050, .62, -.18);
      for (const [hz, level, pan] of [[355, .37, -.15], [783, .24, .1], [1371, .2, -.32], [2751, .09, .34]]) {
        ring(18, 226, hz, level, pan);
        ring(167, 403, hz * 1.35, level * .83, pan + .24);
      }
      friction(154, 76, 1860, .78, .3);
      break;
    case 'flip':
      friction(0, 142, 960, 1.28, -.42, 27);
      friction(38, 117, 2460, .77, .36, 28);
      ring(86, 98, 452, .17, .22, 128);
      break;
    case 'shine':
      [659.25, 987.77, 1318.51, 1661.22, 1975.53, 2637.02].slice(0, rank + 1).forEach((hz, i) => {
        const pan = (i % 2 ? 1 : -1) * (.15 + .054 * i);
        chime(47 + i * 67, 291 + rank * 48, hz, 1 / (1 + i * .19), pan);
      });
      if (rank >= 3) ring(0, 390, 164.81, .39, .05, 164.81, 29);
      if (rank >= 4) friction(0, 586, 3400, .42, -.28, 183);
      break;
    case 'complete':
      chime(0, 348, 493.88, .86, -.36);
      chime(86, 415, 622.25, .74, .27);
      chime(185, 500, 739.99, .83, -.09);
      ring(185, 454, 246.94, .47, .18);
      break;
    case 'store':
      friction(0, 250, 1150, 1.1, .29, 21);
      friction(72, 166, 1590, .54, -.28, 23);
      ring(138, 135, 287, .26, -.13, 110);
      ring(177, 117, 235, .14, .09, 119);
      break;
  }

  // Short asymmetric early reflections. Leave headroom for a flip, a
  // highlight and the completion cue to be played together.
  const a = Math.round(rate * .017), b = Math.round(rate * .029);
  let peak = 0;
  for (let i = length - 1; i >= 0; i--) {
    if (i >= a) left[i] += right[i - a] * .14;
    if (i >= b) right[i] += left[i - b] * .09;
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const target = cue === 'shine' ? .052 + rank * .009 : (cue === 'complete' || cue === 'select') ? .085 : .17;
  const gain = target / Math.max(.001, peak);
  for (let i = 0; i < length; i++) {
    left[i] *= gain;
    right[i] *= gain;
  }
  return buffer;
}

function release(source) {
  if (!source) return;
  source.onended = null;
  try { source.stop(); } catch { /* Device already gone. */ }
  try { source.disconnect(); } catch { /* Optional audio. */ }
}

export function stopPackSounds() {
  for (const source of playing.values()) release(source);
  playing.clear();
  buffers = new WeakMap();
}

/** A physical action or a finish chime. Unknown actions and muted events
 * stay silent. The result is the cue played, or null when suppressed. */
export function playPackSound(cue, level = 0) {
  if (typeof cue !== 'string' || !Object.hasOwn(durations, cue)) return null;
  const rank = cue === 'shine' && Number.isInteger(level) ? Math.max(0, Math.min(5, level)) : 0;
  let source;
  try {
    const output = getPackSoundOutput(cue);
    if (!output) return null;
    const ctx = output.context;
    if (!buffers.has(ctx)) buffers.set(ctx, new Map());
    const cache = buffers.get(ctx), key = cue + rank;
    if (!cache.has(key)) cache.set(key, synthesize(ctx, cue, rank));
    source = ctx.createBufferSource();
    source.buffer = cache.get(key);
    source.connect(output);
    source.onended = () => {
      if (playing.get(cue) === source) playing.delete(cue);
      source.disconnect();
    };
    source.start();
    release(playing.get(cue));
    playing.set(cue, source);
    return cue;
  } catch {
    release(source);
    return null;
  }
}

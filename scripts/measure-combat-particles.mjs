// node scripts/measure-combat-particles.mjs > ../combat-cpu.json
// Measures only JS updates and attributes marked for upload. There is no
// renderer, shader compilation, bus throughput or frame-rate measurement.
import assert from 'node:assert/strict';
import { ShaderLib } from 'three';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';

const source = [-2.8, .65, .1], target = [1.6, .65, 0];
const slots = Array.from({ length: 24 }, (_, i) =>
  [-6.3 + 2.49 * (i % 6), .54, -4.2 + Math.floor(i / 6) * 2.8]);
const attack = id => ({ kind: 'attack', attackStage: 'impact', card: { id }, source, target });
const mass = (profile, n = 24) => ({
  profile, source, destructionSlots: slots.slice(0, n),
  ...(profile === 'mixed-return' ? { banishedSource: [3, .62, 3], graveyardCount: n === 2 ? 1 : 7 } : {})
});
const effects = [
  ...[74677422, 89631139, 46986414, 38033121, 97590747, 23771716, 15025844, 1295442, 52265835]
    .map(id => [String(id), attack(id)]),
  ['shatter', { kind: 'destroy', card: { id: 89631139 }, source: target }],
  ...['mixed-return', 'revival-pair', 'field-wave', 'burning-magic', 'big-burn', 'torrential-tribute', 'raigeki']
    .map(profile => [profile, mass(profile)]),
  ...['mixed-return', 'revival-pair', 'burial-return'].map(profile => [profile, mass(profile, 2)])
];

// threadCpuUsage excludes time waiting on other jobs on a shared machine.
// Older Node releases provide only a wall clock for the active thread.
const thread = typeof process.threadCpuUsage === 'function';
function now() {
  if (!thread) return performance.now() * 1000;
  const { user, system } = process.threadCpuUsage();
  return user + system;
}

function measure(fx, count) {
  const start = now();
  for (let i = 0; i < count; i++) fx.update((i % 59 + 1) / 61);
  return (now() - start) / count;
}

function inspect(fx, staged) {
  const buffers = new Set(), extra = new Set();
  fx.group.traverse(o => {
    if (!o.geometry) return;
    if (o.isInstancedMesh && staged) {
      // Supply the same chunks as WebGLRenderer. The browser audit checks
      // actual GLSL execution independently on two graphics backends.
      o.material.onBeforeCompile({ ...ShaderLib.basic, uniforms: {} });
    }
    for (const [key, a] of Object.entries(o.geometry.attributes)) {
      buffers.add(a);
      if (['particleSite', 'particleLaunch', 'swarmSite'].includes(key)) extra.add(a);
    }
    if (o.instanceMatrix) buffers.add(o.instanceMatrix);
    if (o.instanceColor) buffers.add(o.instanceColor);
  });
  fx.update(.73);
  const versions = new Map(Array.from(buffers, a => [a, a.version]));
  fx.update(.75);
  const size = attrs => attrs.reduce((sum, a) => sum + a.array.byteLength, 0);
  return {
    updatedBytes: size([...buffers].filter(a => a.version !== versions.get(a))),
    launchBytes: size([...extra])
  };
}

function sample([name, options]) {
  const fx = [createCombatVisualEffect(options), createCombatVisualEffect(options)];
  try {
    const [fallback, staged] = fx.map((effect, i) => inspect(effect, i === 1));
    assert.equal(staged.launchBytes, fallback.launchBytes);
    assert.ok(staged.updatedBytes <= fallback.updatedBytes);
    if (staged.launchBytes) assert.ok(staged.updatedBytes < fallback.updatedBytes);
    const sites = options.destructionSlots?.length ?? 1;
    // Keep even the shortest samples above the OS accounting tick.
    const repetitions = sites === 24 ? 640 : sites === 2 ? 7600 : 33600;
    const samples = [[], []];
    for (let round = 0; round < 10; round++) {
      for (let order = 0; order < 2; order++) {
        const i = (round + order) % 2;
        const time = measure(fx[i], repetitions);
        if (round >= 2) samples[i].push(time);
      }
    }
    const [fallbackUs, stagedUs] = samples.map(values => {
      values.sort((a, b) => a - b);
      return +((values[3] + values[4]) / 2).toFixed(2);
    });
    return { name, sites, repetitions, launchBytes: staged.launchBytes,
      fallbackBytes: fallback.updatedBytes, stagedBytes: staged.updatedBytes, fallbackUs, stagedUs };
  } finally {
    for (const effect of fx) effect.dispose();
  }
}

console.log(JSON.stringify({
  node: process.version, clock: thread ? 'threadCpuUsage' : 'performance.now',
  scope: 'Median JS update in microseconds, eight paired rounds. Buffer sizes at 0.75. No rendering.',
  results: effects.map(sample)
}, null, 2));

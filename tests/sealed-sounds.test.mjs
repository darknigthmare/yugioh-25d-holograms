import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { playPackSound, stopPackSounds } from '../src/sealed/PackSounds.js';
import { setAudioMix, toggleMute } from '../src/audio.js';

const cues = ['select', 'foil', 'tear', 'box', 'tin', 'flip', 'complete', 'store'];
const levels = [0, 1, 2, 3, 4, 5];

function device(t, sampleRate = 44100) {
  const sources = [];
  let context;
  class AudioContext {
    constructor() {
      context = this;
      this.state = 'running';
      this.destination = {};
      this.currentTime = 0;
      this.sampleRate = sampleRate;
    }
    createGain() {
      return {
        context: this,
        gain: { setValueAtTime(v) { this.value = v; } },
        connect(node) { this.out = node; },
        disconnect() { this.out = null; }
      };
    }
    createBuffer(count, size, sampleRate) {
      const channels = Array.from({ length: count }, () => new Float32Array(size));
      return { sampleRate, getChannelData: i => channels[i] };
    }
    createBufferSource() {
      const node = {
        ...this.createGain(),
        start() { this.active = true; },
        stop() { this.active = false; }
      };
      sources.push(node);
      return node;
    }
  }
  const old = globalThis.window;
  globalThis.window = { AudioContext };
  t.after(() => {
    stopPackSounds();
    if (context) context.state = 'closed';
    if (old) globalThis.window = old;
    else delete globalThis.window;
    setAudioMix({ music: 1, sfx: 1 });
  });
  return { sources, get ctx() { return context; } };
}

test('eight material and action cues plus six rarity levels produce unique, bounded stereo samples', t => {
  const audio = device(t);
  const signatures = new Set();
  let lastDuration = 0;
  for (const [cue, rank] of [...cues.map(c => [c]), ...levels.map(i => ['shine', i])]) {
    assert.equal(playPackSound(cue, rank), cue);
    const source = audio.sources.at(-1);
    const l = source.buffer.getChannelData(0), r = source.buffer.getChannelData(1);
    assert.equal(l.length, r.length);
    assert.ok(l.length < audio.ctx.sampleRate);
    if (cue === 'shine') {
      assert.ok(l.length > lastDuration);
      lastDuration = l.length;
    }
    for (const data of [l, r]) {
      assert.equal(data[0], 0);
      assert.equal(data.at(-1), 0);
      assert.ok(data.every(sample => Math.abs(sample) <= .18));
      assert.ok(data.some(sample => Math.abs(sample) >= .01));
    }
    assert.ok(l.some((sample, i) => Math.abs(sample - r[i]) > .001));
    signatures.add(createHash('sha256').update(l).update(r).digest('hex'));
    source.onended();
    assert.equal(source.out, null);
    audio.ctx.currentTime++;
  }
  assert.equal(signatures.size, 14);
});

test('opening shares the SFX bus, coalesces duplicates and disconnects immediately on mute or close', t => {
  const audio = device(t);
  setAudioMix({ music: 0, sfx: 0 });
  assert.equal(playPackSound('foil'), null);
  assert.equal(audio.ctx, undefined);
  setAudioMix({ sfx: .3 });
  assert.equal(playPackSound('tear'), 'tear');
  const tear = audio.sources[0], bus = tear.out;
  assert.equal(bus.out, audio.ctx.destination);
  assert.equal(bus.gain.value, .3);
  for (let i = 0; i < 100; i++) assert.equal(playPackSound('tear'), null);
  assert.equal(audio.sources.length, 1);
  setAudioMix({ sfx: .72 });
  assert.equal(bus.gain.value, .72);
  toggleMute();
  try {
    assert.equal(playPackSound('tin'), null);
    assert.equal(bus.out, null);
  } finally {
    toggleMute();
  }
  playPackSound('tin');
  assert.notEqual(audio.sources[1].out, bus);
  stopPackSounds();
  assert.ok(audio.sources.every(source => !source.active && !source.out));
  stopPackSounds();
});

test('rapid reveals replace the same voice and reuse samples within the session', t => {
  const audio = device(t);
  for (const level of [0, -1, NaN, '5', 5, 999]) {
    playPackSound('shine', level);
    audio.ctx.currentTime += .06;
    assert.equal(audio.sources.filter(node => node.active && node.out).length, 1);
  }
  const buffers = audio.sources.map(s => s.buffer);
  assert.equal(new Set(buffers).size, 2);
  assert.equal(buffers[0], buffers[3]);
  assert.equal(buffers[4], buffers[5]);
});

test('pack effects avoid the draw generator, cap synthesis rate and survive a device change', t => {
  const audio = device(t, 192000);
  t.mock.method(Math, 'random', () => assert.fail('pack sound advanced global randomness'));
  assert.equal(playPackSound('tear'), 'tear');
  assert.equal(audio.sources[0].buffer.sampleRate, 44100);
  const first = audio.ctx;
  first.state = 'closed';
  assert.equal(playPackSound('tear'), 'tear');
  assert.notEqual(audio.ctx, first);
  assert.notEqual(audio.sources[0].buffer, audio.sources[1].buffer);
  assert.equal(audio.sources[0].out, null);
  assert.equal(audio.sources[1].out.out, audio.ctx.destination);
});

test('unknown actions and unavailable devices leave opening usable', t => {
  const audio = device(t);
  for (const key of [null, {}, 5, 'constructor', '__proto__', 'win']) {
    assert.equal(playPackSound(key), null);
  }
  assert.equal(audio.ctx, undefined);
  delete globalThis.window.AudioContext;
  assert.equal(playPackSound('foil'), null);
  globalThis.window.AudioContext = class { createGain() { throw new Error('device unavailable'); } };
  assert.equal(playPackSound('box'), null);
  stopPackSounds();
});

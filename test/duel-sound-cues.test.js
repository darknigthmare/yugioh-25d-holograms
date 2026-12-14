import assert from 'node:assert/strict';
import test from 'node:test';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { DUEL_SOUND_IDS, resolveDuelSoundCue } from '../src/ui/DuelSoundCues.js';

const main = { controller: 0, location: 4, sequence: 0, position: 1 };
const other = { ...main, controller: 1, sequence: 1 };
const spell = { ...main, location: 8, sequence: 1 };
const chain = { ...spell, type: 70, code: 123, chain_size: 1 };
const move = (location, reason = 0) => ({ type: 50, from: main, to: { ...main, location, sequence: 2 }, card: 123, reason });
const declare = { type: 110, card: main, target: other };
const native = (...messages) => {
  const context = createNativeVisualContext({ getCardAt: () => ({ id: '123' }) });
  return messages.flatMap(message => translateNativeVisualEvents(message, context).events);
};
const ids = events => events.map(resolveDuelSoundCue).filter(Boolean).map(cue => cue.id);

function examples() {
  return [
    ...native(chain, { type: 72, chain_size: 1 }, { type: 73, chain_size: 1 }),
    ...native({ type: 75, chain_size: 1 }, { type: 76, chain_size: 1 }),
    ...native(declare, { type: 112 }), ...native(declare, { type: 13, description: 30 }, { type: 10 }),
    ...native({ type: 100, player: 0, amount: 500 }, { type: 92, player: 0, amount: 500 }, { type: 94, player: 1, lp: 3000 }),
    ...native({ ...main, type: 101, count: 1 }, { ...main, type: 102, count: 1 }),
    ...native({ type: 83, cards: [main] }, { type: 97, card: spell, target: main }, { type: 93, card: spell, target: main }),
    ...native({ ...main, type: 64, code: 123 }, { type: 65 }),
    ...native({ ...chain, sequence: 5 }, { type: 72, chain_size: 1 }, { type: 73, chain_size: 1 }),
    ...native(move(32), move(16), move(64), move(4)),
    ...native({ type: 55, card1: { ...main, code: 123 }, card2: { ...other, code: 234 } }),
    ...native({ type: 32, player: 0 }, { type: 30, cards: [{ ...main, location: 1, code: 123 }] }),
    ...native({ type: 130, player: 0, results: [true] }, { type: 131, player: 1, results: [3] }, { type: 133, results: [2, 3] }),
    ...native({ type: 41, phase: 8 }, { type: 41, phase: 512 }),
    ...[0, 1, 2].flatMap(player => native({ type: 5, player, reason: 1 }))
  ];
}

test('all original cues are reachable from projected native protocol events', () => {
  assert.deepEqual(new Set(ids(examples())), new Set(DUEL_SOUND_IDS));
  assert.equal(DUEL_SOUND_IDS.length, 32);
});

test('chains sound once on resolution, never on solving or after a negation', () => {
  const end = [{ type: 72, chain_size: 1 }, { type: 73, chain_size: 1 }, { type: 74 }];
  assert.deepEqual(ids(native(chain, ...end)), ['link', 'resolve']);
  assert.deepEqual(ids(native(chain, { type: 75, chain_size: 1 }, ...end)), ['link', 'activation-negated']);
  assert.deepEqual(ids(native(chain, end[0], { type: 76, chain_size: 1 }, end[1])), ['link', 'effect-negated']);
  const link = native(chain).find(event => event.type === 'chain-pop');
  assert.ok(resolveDuelSoundCue(link).pitch < resolveDuelSoundCue({ ...link, linkNumber: 2 }).pitch);
  assert.equal(resolveDuelSoundCue({ ...link, linkNumber: 0 }), null);
});

test('these cues cannot duplicate damage, destruction, summoning, draws or attacks', () => {
  assert.deepEqual(ids(native(move(16, 65), move(32, 65), { type: 91, player: 0, amount: 300 },
    { ...main, type: 60, code: 123 }, { type: 61 }, { type: 90, player: 0, drawn: [{ code: 123 }] }, declare,
    { type: 113 }, { type: 111, card: main, target: other })), []);
  assert.deepEqual(ids(native({ type: 100, player: 1, amount: 0 }, { type: 92, player: 1, amount: 0 },
    { type: 94, player: 1, lp: 8000 })), []);
  assert.deepEqual(ids(native({ ...chain, sequence: 5 }, { type: 75, chain_size: 1 }, { type: 73, chain_size: 1 })),
    ['link', 'activation-negated']);
});

test('private, concealed and malformed events stay silent without inspecting cards or private indexes', () => {
  const secret = () => assert.fail('private field read');
  for (const key of ['private', 'hidden', 'faceDown']) {
    assert.equal(resolveDuelSoundCue({ [key]: true, type: 'coin-toss', get results() { return secret(); } }), null);
  }
  const visible = { type: 'reveal', publicReveal: true, target: 'opponent', zoneType: 'hand',
    get card() { return secret(); }, get zoneIndex() { return secret(); } };
  assert.equal(resolveDuelSoundCue(visible).id, 'reveal');
  assert.equal(resolveDuelSoundCue({ type: 'inspect', get card() { return secret(); } }), null);
  assert.deepEqual(ids([{ type: 'dice-roll', nativeRollConfirmed: true, results: [7], target: 'player' },
    { type: 'coin-toss', nativeRollConfirmed: true, results: [1], target: 'player' },
    { type: 'hand-result', player: 1, opponent: 1 }, { type: 'lp-gain', amount: 500 },
    { type: 'native-victory', winner: 'player' }, { type: 'field-source-change', active: true }]), []);
  const sound = player => resolveDuelSoundCue({ type: 'target', zoneType: 'main', zoneIndex: 0, target: player });
  assert.equal(sound('player').pan, -sound('opponent').pan);
});

let seq = 0;
async function audioMock(t, { broken = false } = {}) {
  const timers = new Set(), contexts = [];
  let visibility;
  function param() {
    return { value: 0, setValueAtTime(n) { this.value = n; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  }
  class Context {
    constructor() {
      this.currentTime = 0; this.state = 'running'; this.destination = {};
      this.nodes = []; this.sampleRate = 16;
      contexts.push(this);
    }
    createGain() {
      const node = { gain: param(), frequency: param(), Q: param(), start() {}, stop() {},
        connect(dest) { this.out = dest; }, disconnect() { this.out = null; } };
      this.nodes.push(node);
      return node;
    }
    createOscillator() { if (broken) throw Error('audio device failed'); return this.createGain(); }
    createStereoPanner() { throw Error('stereo unavailable'); }
    createBiquadFilter() { return this.createGain(); }
    createBufferSource() { return this.createGain(); }
    createBuffer() { return { getChannelData: () => new Float32Array(24) }; }
  }
  const document = { hidden: false, addEventListener(name, callback) { if (name === 'visibilitychange') visibility = callback; } };
  const globals = { window: { AudioContext: Context }, document,
    setInterval: callback => { timers.add(callback); return callback; }, clearInterval: callback => timers.delete(callback) };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old);
      else delete globalThis[key];
    });
  }
  const audio = await import('../src/audio.js?mix-test=' + ++seq);
  return { audio, contexts, timers, hide(value) { document.hidden = value; visibility(); } };
}

test('independent live gains, zero levels and master mute preserve only requested music and ambience', async t => {
  const { audio, contexts, timers, hide } = await audioMock(t);
  assert.deepEqual(audio.getAudioMix(), { music: 1, sfx: 1 });
  assert.deepEqual(audio.setAudioMix({ music: -1, sfx: 3 }), { music: 0, sfx: 1 });
  audio.setAudioMix({ music: NaN, sfx: 0 });
  audio.startBGM(); audio.startHologramHum(); audio.playClick();
  assert.equal(contexts.length, 0);
  audio.setAudioMix({ music: .2, sfx: .4 });
  assert.equal(timers.size, 1);
  [...timers][0]();
  const ctx = contexts[0], gains = () => ctx.nodes.filter(n => n.out === ctx.destination).map(n => n.gain.value).sort();
  audio.playAttack(); audio.playClick(); audio.playLpLoss(); audio.playSummon(); audio.playExplosion(); audio.playDrawCard();
  assert.deepEqual(gains(), [.05 * .4, .2, .4]);
  audio.setAudioMix({ sfx: .8 });
  assert.deepEqual(gains(), [.05 * .8, .2, .8]);
  audio.setAudioMix({ sfx: 0 });
  assert.deepEqual(gains(), [.2]);
  assert.equal(audio.playDuelCue({ type: 'shuffle', target: 'player', zoneType: 'deck' }), null);
  hide(true);
  assert.equal(timers.size, 0); assert.deepEqual(gains(), []);
  hide(false);
  assert.equal(timers.size, 1);
  audio.toggleMute(); audio.setAudioMix({ music: .7, sfx: .6 });
  assert.equal(timers.size, 0); assert.deepEqual(gains(), []);
  audio.toggleMute();
  assert.equal(timers.size, 1); assert.deepEqual(gains(), [.05 * .6]);
  audio.stopBGM(); audio.stopHologramHum();
  audio.setAudioMix({ music: .5 });
  assert.equal(timers.size, 0); assert.deepEqual(gains(), []);
});

test('batch size stays bounded, outcomes always play and the next audio window accepts another motif', async t => {
  const { audio, contexts } = await audioMock(t);
  const events = examples();
  for (const event of events) audio.playDuelCue(event);
  const count = contexts[0].nodes.length;
  for (let i = 0; i < 500; i++) for (const event of events) assert.equal(audio.playDuelCue(event), null);
  assert.equal(contexts[0].nodes.length, count);
  contexts[0].currentTime = .1;
  assert.equal(audio.playDuelCue(events.at(-3)), 'win');
  audio.toggleMute();
  assert.equal(audio.playDuelCue(events.at(-2)), null);
  assert.equal(contexts[0].nodes.filter(n => n.out).some(n => n.out === contexts[0].destination), false);
});

test('broken oscillator, missing stereo and invalid event never interrupt play', async t => {
  const { audio, timers } = await audioMock(t, { broken: true });
  for (const name of ['playClick', 'playSummon', 'playLpLoss', 'playDrawCard', 'playAttack', 'playExplosion']) {
    assert.doesNotThrow(() => audio[name]());
  }
  assert.equal(audio.playDuelCue({ get private() { throw Error('bad input'); } }), null);
  assert.equal(audio.playDuelCue(examples().at(-1)), null);
  audio.startBGM(); [...timers][0]();
  assert.equal(timers.size, 0);
});

test('a stale callback cannot schedule music after stop or interfere with a replacement device', async t => {
  const { audio, timers, contexts } = await audioMock(t);
  audio.startBGM();
  const [oldTick] = timers;
  audio.stopBGM();
  oldTick();
  assert.equal(contexts[0].nodes.length, 0);
  contexts[0].state = 'closed';
  audio.startBGM();
  oldTick();
  assert.equal(timers.size, 1);
  [...timers][0]();
  assert.ok(contexts[1].nodes.length > 0);
  audio.stopBGM();
});

test('a device without Web Audio does not prevent muted settings or duel actions', async t => {
  const { audio, contexts } = await audioMock(t);
  delete window.AudioContext;
  assert.equal(audio.playDuelCue(examples().at(-1)), null);
  assert.deepEqual(audio.setAudioMix({ sfx: .32, music: .34 }), { sfx: .32, music: .34 });
  assert.equal(contexts.length, 0);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { DUEL_SOUND_IDS, resolveDuelSoundCue } from '../src/ui/DuelSoundCues.js';
import { ATTACK_SOUND_IDS, synthesizeAttack } from '../src/ui/AttackSounds.js';
import { publicSummonSound, SUMMON_ARPEGGIOS, synthesizeSummon } from '../src/ui/SummonSounds.js';
import { SUPPORTED_HOLOGRAM_MODEL_IDS, resolveCombatVisualProfile } from '../src/ui/CombatVisualProfiles.js';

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
  const tokens = [0x1a,0x82,0x402,0x40,0x10000008,0x80008,0x40048,0x10004a].flatMap(reason => {
    const context = createNativeVisualContext({getCardMetadata:()=>({id:'15341822',isToken:true})});
    const send = m => translateNativeVisualEvents(m,context).events;
    send({type:62,...main,code:15341822});
    send({type:63});
    return send({...move(0,reason),to:{controller:0,location:0,position:0,sequence:0}});
  });
  return [
    ...tokens,
    ...native({...move(4,64),from:{...main,location:32}}),
    ...native(...[16,32].flatMap((location,sequence)=>[
      {...move(4,2048),from:{...main,location},to:{...main,sequence}},
      {...main,sequence,type:62,code:123}
    ]),{type:63}),
    ...[2,3].flatMap(n => native(...Array.from({length:n},(_,sequence)=>[
      {...move(4,2048),from:{...main,location:16},to:{...main,sequence}},
      {...main,sequence,type:62,code:123}
    ]).flat(),{type:63})),
    ...[1,2].flatMap(n => native(...Array.from({length:n},(_,sequence)=>[
      {...move(4,2048),from:{...main,location:32},to:{...main,sequence}},
      {...main,sequence,type:62,code:123}
    ]).flat(),{type:63})),
    ...[48976825,6343408,1154611,24707869,68663748,23701465,76766706,64014615,64014615].flatMap((code,i) =>
      native({...chain,code},{type:72,chain_size:1},{...move(i<5?16:i<7?2:i===7?1:64,i<5?0x20040:64),
        from:{...main,location:32}},{type:73,chain_size:1})),
    ...[90928333,96947648,81191584,99995595,29826127,36280194,16255442,78910579].flatMap(code =>
      native({...chain,code},{type:72,chain_size:1},{...move(2,64),from:{...main,location:16}},{type:73,chain_size:1})),
    ...[32441317,95286165,5650082,94192409].flatMap(code =>
      native({...chain,code},{type:72,chain_size:1},move(code===94192409?2:64,64),{type:73,chain_size:1})),
    ...native(chain, {type:72,chain_size:1}, { ...move(4,0x200008),
      from:{ ...main,overlay_sequence:1 },to:{ ...other,overlay_sequence:2 } },{type:73,chain_size:1}),
    ...[42703248,64697431,5650082,81665333,20522190,18895832,63193536,15155568].flatMap((code,i) =>
      native({...chain,code},{type:72,chain_size:1},move(i<4 ? 2 : 32,64),{type:73,chain_size:1})),
    ...[5758500,95472621,81172176,47475363,48216773,67169062,98954106,46652477,51790181,21840375].flatMap((code,i) =>
      native({...chain,code},{type:72,chain_size:1},{...move(i<3 ? 32 : 1,64),
        from:{...main,location:[3,4].includes(i)?4:16}},{type:73,chain_size:1})),
    ...[12580477,53129443,18144506,14532163,19613556,44095762,53582587,
      17655904,2314238,49702428,75190122,69162969,38411870,1224927,18591904].flatMap(code =>
      native({...chain,code},{type:72,chain_size:1},move(16,65),{type:73,chain_size:1})),
    ...native(chain, { type: 72, chain_size: 1 }, { type: 73, chain_size: 1 }),
    ...native({ type: 75, chain_size: 1 }, { type: 76, chain_size: 1 }),
    ...native(declare, { type: 112 }), ...native(declare, { type: 13, description: 30 }, { type: 10 }),
    ...native({ type: 100, player: 0, amount: 500 }, { type: 92, player: 0, amount: 500 }, { type: 94, player: 1, lp: 3000 }),
    ...native({ ...main, type: 101, count: 1 }, { ...main, type: 102, count: 1 }),
    ...native({ type: 83, cards: [main] }, { type: 97, card: spell, target: main }, { type: 93, card: spell, target: main }),
    ...native({ ...main, type: 64, code: 123 }, { type: 65 }),
    ...native({ ...chain, sequence: 5 }, { type: 72, chain_size: 1 }, { type: 73, chain_size: 1 }),
    ...native(move(32), move(16), move(64), move(4), { ...move(16, 0x4000), from: { ...main, location: 2 } }),
    ...native({ type: 55, card1: { ...main, code: 123 }, card2: { ...other, code: 234 } }),
    ...native({ ...move(4), to:other }, { type:39, player:1 }, { type:42, cards:[{ ...main, location:64, code:123 }] }),
    ...native({ type:53,...main,code:123,prev_position:4 }, { type:53,...main,code:123,prev_position:1,position:4 },
      { ...move(4),to:{ ...other,overlay_sequence:0 } },{ ...move(16),from:{ ...main,overlay_sequence:0 } }),
    ...native({ type: 32, player: 0 }, { type: 30, cards: [{ ...main, location: 1, code: 123 }] }),
    ...native({ type: 130, player: 0, results: [true] }, { type: 131, player: 1, results: [3] }, { type: 133, results: [2, 3] }),
    ...native({ type: 41, phase: 8 }, { type: 41, phase: 512 }),
    ...[0, 1, 2].flatMap(player => native({ type: 5, player, reason: 1 }))
  ];
}

test('all original cues are reachable from projected native protocol events', () => {
  assert.deepEqual(new Set(ids(examples())), new Set(DUEL_SOUND_IDS));
  assert.equal(DUEL_SOUND_IDS.length, 109);
});

test('stance changes sound once on a public turn, Xyz changes pan to the host without reading private fields', () => {
  const turn = { type:53, ...main, code:123 };
  assert.deepEqual(ids(native({ ...turn, prev_position:4 }, { ...turn, prev_position:1,position:4 },
    { ...turn,prev_position:8,position:4 },{ ...turn,prev_position:1,position:8 },{ ...turn,prev_position:1 })),
  ['stance-attack','stance-defense','reveal']);
  const secret = () => assert.fail('private field access');
  for (const change of ['attach','detach']) {
    const event = { type:'move', hidden:false, faceDown:false, nativeMaterial:{ change, zoneType:'extra', zoneIndex:1,
      owner:'opponent' }, to:{ zoneType:change==='attach' ? 'overlay':'graveyard', get zoneIndex(){return secret();} },
      get from(){return secret();},get card(){return secret();} };
    assert.deepEqual(resolveDuelSoundCue(event),{ id:'xyz-'+change, pitch:1, pan:.36 });
  }
});

test('public transfers and Deck actions are heard at their real destination, with no card or pile data', () => {
  const secret = () => assert.fail('private field read');
  const to = { owner:'opponent', zoneType:'main', zoneIndex:0 };
  const from = { ...to, owner:'player' };
  const move = { type:'move', from, to, hidden:false, faceDown:false };
  assert.deepEqual(resolveDuelSoundCue({ ...move, get card(){ return secret(); } }),{ id:'control', pitch:1, pan:.7 });
  assert.deepEqual(ids([{ ...move, from:{ ...to, zoneIndex:3 } }, { ...move,type:'swap' }]), ['relocate','swap']);
  for(const type of ['swap','move']) {
    assert.deepEqual(ids([{ ...move,type,from:to },{ ...move,type,hidden:true },{ ...move,type,from:{ ...from,private:true } },
      { ...move,type,to:{...to,zoneIndex:5} },{ ...move,type,from:{ ...from,zoneType:'hand',get zoneIndex(){return secret();} } }]),[]);
  }
  for (const type of ['shuffle','reveal']) {
    for (const target of ['opponent','player']) {
      const targetPan = target === 'player' ? .68 : -.68;
      const signal = zoneType => ({ type,target,zoneType,publicReveal:true,
        get zoneIndex(){ return secret(); }, get card(){ return secret(); } });
      assert.deepEqual(resolveDuelSoundCue(signal('deck')), { id:type,pitch:1,pan:targetPan });
      assert.deepEqual(resolveDuelSoundCue(signal('extra-deck')), { id:type+'-extra',pitch:1,pan:-targetPan });
    }
  }
  assert.deepEqual(ids([{ type:'reveal',target:'player',zoneType:'deck' },
    { type:'shuffle',target:'opponent',zoneType:'extra-deck',private:true }]),[]);
});

test('pile sounds use the destination side and a confirmed discard, never a hidden source or pile index', () => {
  const secret = () => assert.fail('private field read');
  for (const owner of ['player', 'opponent']) {
    const sign = owner === 'player' ? 1 : -1;
    const arrive = (zoneType, patch) => ({ type:'move', hidden:false, faceDown:false, get card() { return secret(); },
      get from() { return secret(); }, to:{ owner, zoneType, get zoneIndex() { return secret(); } }, ...patch });
    for (const [zone, id, pan] of [['extra-deck','extra-return',-.68], ['graveyard','graveyard',.68],
      ['banished','banish',.53]]) {
      assert.deepEqual(resolveDuelSoundCue(arrive(zone)), { id, pitch:1, pan:pan*sign });
      assert.deepEqual(ids([arrive(zone, { hidden:true }), arrive(zone, { faceDown:true }),
        arrive(zone, { private:true }), arrive(zone, { isHidden:true }), arrive(zone, { nativeDestroyed:true }),
        arrive(zone, { to:{ owner, zoneType:zone, hidden:true } })]), []);
    }
    const discard = { type:'discard', target:owner, publicDiscard:true, get card() { return secret(); } };
    assert.deepEqual(resolveDuelSoundCue(discard), { id:'discard', pitch:1, pan:.68*sign });
    assert.deepEqual(ids([arrive('graveyard',{ nativeDiscard:true }), arrive('banished',{ nativeDiscard:true })]),
      ['discard','banish']);
  }
  assert.deepEqual(ids([{ type:'discard', target:'opponent' }, { type:'discard', publicDiscard:true },
    { type:'move', to:{ owner:'player', zoneType:'graveyard' }, nativeDiscard:true }]), []);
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
    return {
      value: 0, events: [],
      setValueAtTime(value, at) { this.value = value; this.events.push(['set', value, at]); },
      linearRampToValueAtTime(value, at) { this.events.push(['linear', value, at]); },
      exponentialRampToValueAtTime(value, at) { this.events.push(['exponential', value, at]); }
    };
  }
  class Context {
    constructor() {
      this.currentTime = 0; this.state = 'running'; this.destination = {};
      this.nodes = []; this.oscillators = []; this.sampleRate = 16;
      contexts.push(this);
    }
    createGain() {
      const node = { gain: param(), frequency: param(), Q: param(), start() {}, stop() {},
        connect(dest) { this.out = dest; }, disconnect() { this.out = null; } };
      this.nodes.push(node);
      return node;
    }
    createOscillator() {
      if (broken) throw Error('audio device failed');
      const osc = this.createGain();
      osc.start = at => { osc.startAt = at; };
      osc.stop = at => { osc.stopAt = at; };
      this.oscillators.push(osc);
      return osc;
    }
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
  return { audio, Context, contexts, timers, hide(value) { document.hidden = value; visibility(); } };
}

test('all 31 projectile motifs have distinct, bounded two-voice scores routed to the provided output', async t => {
  const { Context } = await audioMock(t);
  const motifs = SUPPORTED_HOLOGRAM_MODEL_IDS.map(id => resolveCombatVisualProfile({ kind: 'attack', card: { id } }).id);
  assert.equal(ATTACK_SOUND_IDS.length, 31);
  assert.deepEqual(new Set(ATTACK_SOUND_IDS), new Set(motifs));
  const signatures = new Set();
  for (const id of ATTACK_SOUND_IDS) {
    const ctx = new Context(), output = ctx.createGain();
    ctx.currentTime = 3.75;
    assert.equal(synthesizeAttack(ctx, output, id), true, id);
    assert.equal(ctx.oscillators.length, 2, id);
    const [mainVoice, accent] = ctx.oscillators;
    assert.equal(mainVoice.startAt, ctx.currentTime, id);
    assert.ok(accent.startAt > ctx.currentTime && accent.startAt <= ctx.currentTime + .2, id);
    for (const voice of ctx.oscillators) {
      assert.equal(voice.out.out, output, id);
      assert.ok(['sine', 'triangle', 'square', 'sawtooth'].includes(voice.type), id);
      const pitch = voice.frequency.events, gain = voice.out.gain.events;
      assert.deepEqual(pitch.map(e => e[0]), ['set', 'exponential'], id);
      assert.deepEqual(gain.map(e => e[0]), ['set', 'linear', 'exponential'], id);
      assert.ok(pitch.every(([, hz]) => Number.isFinite(hz) && hz >= 20 && hz <= 4000), id);
      assert.equal(pitch[0][2], voice.startAt, id);
      assert.equal(gain[0][2], voice.startAt, id);
      const end = pitch[1][2], length = end - voice.startAt;
      assert.ok(length >= .05 && length <= .6, id);
      assert.equal(gain[2][2], end, id);
      assert.ok(gain[1][2] > voice.startAt && gain[1][2] < end, id);
      assert.ok(gain[0][1] > 0 && gain[0][1] <= .001 && gain[0][1] === gain[2][1], id);
      assert.ok(gain[1][1] >= .01 && gain[1][1] <= .15, id);
      assert.ok(voice.stopAt >= end && voice.stopAt <= end + .02, id);
    }
    // Neither track names nor mixer levels are enough to distinguish a score.
    signatures.add(JSON.stringify(ctx.oscillators.map(o => [o.type, o.frequency.events])));
  }
  assert.equal(signatures.size, ATTACK_SOUND_IDS.length);
  const ctx = new Context();
  for (const id of [undefined, 'unknown', 'constructor', '__proto__']) {
    assert.equal(synthesizeAttack(ctx, ctx.destination, id), false);
  }
  assert.equal(ctx.nodes.length, 0);
});

test('only a public successful procedure selects a summoning chord, including a Fusion returning from the GY', () => {
  const base = { type: 'summon', nativeSummonConfirmed: true, card: { type: 'Fusion Monster' } };
  for (const flag of ['private', 'hidden', 'faceDown', 'negated']) {
    assert.equal(publicSummonSound({ ...base, [flag]: true, get card() { assert.fail('hidden'); } }), null);
  }
  for (const summonType of ['special', 'tribute', 'link', 'pendulum', 'xyz', 'fusion', 'synchro', 'ritual']) {
    assert.equal(publicSummonSound({ ...base, summonType }), summonType);
  }
  assert.equal(publicSummonSound({ ...base, nativeSummonConfirmed: false }), null);
  assert.equal(publicSummonSound({ ...base, summonType: 'revival' }), 'normal');
  assert.equal(publicSummonSound({ ...base, summonType: 'special', nativeRevivalConfirmed: true,
    revivalFrom: { zoneType: 'graveyard' } }), 'revival');
});

test('summoning chords differ in pitch and time, end in one second and respect SFX and mute', async t => {
  const { audio, contexts, Context } = await audioMock(t);
  const signatures = new Set();
  for (const type of SUMMON_ARPEGGIOS) {
    const ctx = new Context();
    ctx.currentTime = 2;
    assert.equal(synthesizeSummon(ctx, ctx.destination, type), true);
    assert.ok(ctx.oscillators.length >= 4 && ctx.oscillators.length <= 6);
    for (const voice of ctx.oscillators) {
      assert.equal(voice.out.out, ctx.destination);
      assert.ok(voice.startAt >= 2 && voice.stopAt > voice.startAt && voice.stopAt <= 3);
      assert.ok(voice.frequency.value >= 60 && voice.frequency.value <= 1600);
      assert.ok(voice.out.gain.events[1][1] <= .1);
    }
    signatures.add(JSON.stringify(ctx.oscillators.map(o => o.frequency.events)));
  }
  assert.equal(signatures.size, 9);
  audio.setAudioMix({ sfx: .5 });
  audio.playSummon(0, 'link');
  const current = contexts.at(-1);
  assert.equal(current.oscillators.length, 4);
  audio.setAudioMix({ sfx: 0 });
  audio.playSummon(0, 'ritual');
  audio.setAudioMix({ sfx: .5 });
  audio.toggleMute();
  audio.playSummon(0, 'fusion');
  assert.equal(current.oscillators.length, 4);
});

test('playAttack sends the water sweep through SFX and stays silent while muted or at zero volume', async t => {
  const { audio, contexts } = await audioMock(t);
  audio.setAudioMix({ sfx: .4 });
  audio.playAttack(-.5, .5, 'water');
  const [ctx] = contexts;
  assert.deepEqual(ctx.oscillators.map(o => [o.type, o.startAt, ...o.frequency.events.map(e => e[1])]), [
    ['sine', 0, 167, 601], ['sine', .126, 320, 1040]
  ]);
  const output = ctx.oscillators[0].out.out;
  assert.equal(ctx.oscillators[1].out.out, output);
  assert.equal(output.gain.value, .4);
  assert.equal(output.out, ctx.destination);
  const before = ctx.nodes.length;
  audio.toggleMute();
  assert.equal(output.out, null);
  ctx.currentTime = 1;
  audio.playAttack(-.5, .5, 'water');
  audio.setAudioMix({ sfx: 0 });
  audio.toggleMute();
  ctx.currentTime = 2;
  audio.playAttack(-.5, .5, 'water');
  assert.equal(ctx.nodes.length, before);
  audio.setAudioMix({ sfx: 1 });
  ctx.currentTime = 3;
  audio.playAttack(-.5, .5, 'water');
  assert.equal(ctx.oscillators.length, 4);
  assert.equal(ctx.oscillators[2].out.out.out, ctx.destination);
  ctx.currentTime = 4;
  audio.playAttack(0, 0, 'unknown');
  assert.equal(ctx.oscillators.length, 5);
  assert.equal(ctx.oscillators[4].type, 'sawtooth');
});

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

test('discard audio is mixed once per batch and respects mute, zero SFX and tab visibility', async t => {
  const { audio, contexts, hide } = await audioMock(t);
  const discard = { type:'discard', target:'player', publicDiscard:true };
  const nativeDiscard = native({ ...move(16, 0x4000), from:{ ...main, location:2 } })[0];
  assert.equal(audio.playDuelCue(nativeDiscard), 'discard');
  const ctx = contexts[0];
  assert.ok(ctx.oscillators.length > 1 && ctx.oscillators.every(o => o.startAt >= 0 && o.stopAt < .7));
  assert.equal(audio.playDuelCue(discard), null);
  ctx.currentTime = 1;
  hide(true);
  assert.equal(audio.playDuelCue(discard), null);
  hide(false);
  audio.setAudioMix({ sfx:0 });
  assert.equal(audio.playDuelCue(discard), null);
  audio.setAudioMix({ sfx:1 });
  audio.toggleMute();
  assert.equal(audio.playDuelCue(discard), null);
  audio.toggleMute();
  assert.equal(audio.playDuelCue(discard), 'discard');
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

test('effect fracture and battle impact differ, use the same mixer and coalesce mass destruction', async t => {
  const {audio, contexts, hide} = await audioMock(t);
  audio.playExplosion(0, false);
  const ctx = contexts[0];
  audio.playExplosion(-1, false);
  assert.equal(ctx.oscillators.length, 1);
  ctx.currentTime += .1;
  audio.playExplosion(1, true);
  assert.equal(ctx.oscillators.length, 2);
  assert.deepEqual(ctx.oscillators.map(o=>o.frequency.value),[1870,214]);
  assert.ok(ctx.oscillators.every(o=>o.stopAt-o.startAt <= .61));
  ctx.currentTime += .1;
  hide(true);
  audio.playExplosion();
  hide(false);
  audio.setAudioMix({sfx:0});
  audio.playExplosion();
  assert.equal(ctx.oscillators.length, 2);
});

test('a double return plays one wave per banished pile on the same audio tick', async t => {
  const { audio, contexts } = await audioMock(t);
  for (const [sourceSide, group] of [['player',1], ['opponent',2]]) {
    const event = { type:'native-field-return', group, sourceSide, hidden:false, faceDown:false,
      resolved:true, summoned:true, slots:Array.from({ length:5 }, (_,zoneIndex) => ({
        owner:sourceSide, zoneType:'main', zoneIndex
      })) };
    assert.equal(audio.playDuelCue(event), 'mass-field-wave');
    assert.equal(audio.playDuelCue({ ...event }), null);
    assert.equal(audio.playDuelCue({ ...event, hidden:true }), null);
    assert.equal(contexts[0].oscillators.length, 4 * group);
  }
  assert.ok(contexts[0].oscillators[4].startAt > contexts[0].oscillators[0].startAt);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { campaignSound, cityAcoustics, islandAcoustics, transportAcoustics } from '../src/ui/CampaignSound.js';

let moduleIndex = 0;

async function audioHarness(t, { unsupported = false, constructorFails = false, resumeFails = false, stopFails = false } = {}) {
  const timers = new Map();
  const delays = new Map();
  const handlers = new Map();
  const contexts = [];
  let nextTimer = 0;
  const document = { hidden: false, addEventListener: (name, fn) => handlers.set(name, fn) };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class FakeContext {
    constructor() {
      if (constructorFails) throw new Error('No audio device');
      this.state = 'running';
      this.currentTime = 0;
      this.sampleRate = 16;
      this.destination = {};
      this.nodes = [];
      contexts.push(this);
    }
    node() {
      const node = {
        frequency: param(), gain: param(), Q: param(), pan: param(),
        disconnected: false, stopped: false, started: false,
        connect() {}, disconnect() { this.disconnected = true; },
        start() { this.started = true; },
        stop() { this.stopped = true; if (stopFails) throw new Error('Already stopped'); }
      };
      this.nodes.push(node);
      return node;
    }
    createOscillator() { return this.node(); }
    createGain() { return this.node(); }
    createBiquadFilter() { return this.node(); }
    createStereoPanner() { return this.node(); }
    createBufferSource() { return this.node(); }
    createBuffer(_channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    resume() {
      if (resumeFails) return Promise.reject(new Error('Autoplay denied'));
      this.state = 'running';
      return Promise.resolve();
    }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const values = {
    window: unsupported ? {} : { AudioContext: FakeContext },
    document,
    setInterval: fn => { const id = nextTimer++; timers.set(id, fn); return id; },
    clearInterval: id => timers.delete(id),
    setTimeout: fn => { const id = nextTimer++; delays.set(id, fn); return id; },
    clearTimeout: id => delays.delete(id)
  };
  for (const [key, value] of Object.entries(values)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  const audio = await import(`../src/audio.js?reliability-test=${moduleIndex++}`);
  t.after(() => { audio.stopBGM(); audio.stopHologramHum(); });
  return { audio, contexts, timers, delays, handlers, document, enableDevice: () => { constructorFails = false; } };
}

test('missing Web Audio is silent and never breaks duel actions', async t => {
  const { audio, timers } = await audioHarness(t, { unsupported: true });
  for (const name of ['playClick', 'playDrawCard', 'playSummon', 'playAttack', 'playExplosion', 'playLpLoss', 'startHologramHum', 'stopHologramHum', 'startBGM', 'stopBGM']) {
    assert.doesNotThrow(() => audio[name](), name);
  }
  assert.equal(timers.size, 0);
});

test('failed audio device creation does not leave the BGM marked as running', async t => {
  const { audio, timers, enableDevice } = await audioHarness(t, { constructorFails: true });
  assert.doesNotThrow(() => audio.playClick());
  assert.doesNotThrow(() => audio.startBGM());
  assert.equal(timers.size, 0);
  enableDevice();
  audio.startBGM();
  assert.equal(timers.size, 1);
});

test('unmuting starts music only when the duel requested it and mute preserves that request', async t => {
  const { audio, timers, contexts } = await audioHarness(t);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.toggleMute(), false);
  assert.equal(contexts.length, 0, 'menu unmute must not create an audio context');
  audio.startBGM();
  assert.equal(timers.size, 1);
  audio.toggleMute();
  assert.equal(timers.size, 0, 'even scheduler id zero must be cleared');
  audio.toggleMute();
  assert.equal(timers.size, 1);
  audio.stopBGM();
  audio.toggleMute();
  audio.toggleMute();
  assert.equal(timers.size, 0, 'explicit stop cancels resume intent');
});

test('stalled main thread does not synthesize all missed notes on the next scheduler tick', async t => {
  const { audio, timers, contexts } = await audioHarness(t);
  audio.startBGM();
  const ctx = contexts[0];
  ctx.currentTime = 3600;
  [...timers.values()][0]();
  assert.ok(ctx.nodes.length > 0);
  assert.ok(ctx.nodes.length < 20, `bounded scheduler created ${ctx.nodes.length} nodes`);
});

test('hidden tabs pause music and resume a single scheduler only when visible', async t => {
  const { audio, timers, contexts, handlers, document } = await audioHarness(t);
  audio.startBGM();
  audio.startBGM();
  assert.equal(timers.size, 1);
  document.hidden = true;
  handlers.get('visibilitychange')();
  assert.equal(timers.size, 0);
  assert.equal(contexts[0].state, 'suspended');
  document.hidden = false;
  handlers.get('visibilitychange')();
  handlers.get('visibilitychange')();
  assert.equal(timers.size, 1);
  assert.equal(contexts.length, 1);
});

test('autoplay rejection is handled and stops the unusable music scheduler', async t => {
  const { audio, timers, contexts } = await audioHarness(t, { resumeFails: true });
  audio.playClick();
  contexts[0].state = 'suspended';
  assert.doesNotThrow(() => audio.startBGM());
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(timers.size, 0);
});

test('hum teardown disconnects every persistent node even when stop throws', async t => {
  const { audio, contexts } = await audioHarness(t, { stopFails: true });
  audio.startHologramHum();
  const firstNodes = [...contexts[0].nodes];
  audio.stopHologramHum();
  assert.ok(firstNodes.length >= 4);
  assert.ok(firstNodes.every(node => node.disconnected));
  audio.startHologramHum();
  assert.ok(contexts[0].nodes.length > firstNodes.length, 'teardown must release stale hum state');
});

test('delayed summon chime ignores a device that closed while it was pending', async t => {
  const { audio, contexts, delays } = await audioHarness(t);
  audio.playSummon();
  const ctx = contexts[0];
  const nodeCount = ctx.nodes.length;
  ctx.state = 'closed';
  for (const callback of delays.values()) assert.doesNotThrow(callback);
  assert.equal(ctx.nodes.length, nodeCount);
  audio.playClick();
  assert.equal(contexts.length, 2, 'next user gesture can create a replacement context');
});

test('harbour effects honour mute, tab visibility and the effects level', async t => {
  const { audio, contexts, document } = await audioHarness(t);
  audio.toggleMute();
  audio.playHarbourSound('bell');
  audio.toggleMute();
  document.hidden = true;
  audio.playHarbourSound('bridge');
  document.hidden = false;
  audio.setAudioMix({sfx:0});
  audio.playHarbourSound('step');
  assert.equal(contexts.length,0);
  audio.setAudioMix({sfx:1});
  for (const cue of ['bell','bridge','step','wind','surf','bloom','rain','unknown']) audio.playHarbourSound(cue);
  assert.equal(contexts.length,1);
  assert.equal(contexts[0].nodes.filter(node=>node.started).length,9,'six cues already occupy the current window');
  contexts[0].currentTime=1.04;
  audio.playHarbourSound('rain');
  audio.playHarbourSound('rain');
  const started = contexts[0].nodes.filter(node=>node.started);
  assert.equal(started.length,10);
  assert.ok(started.every(node=>node.stopped));
});

test('outdoor effects respect the mix and reuse the noise sample on the same device',async t=>{
  const {audio,contexts,document}=await audioHarness(t);
  audio.toggleMute();
  assert.equal(audio.getSceneryOutput(),null);
  audio.toggleMute();
  document.hidden=true;
  assert.equal(audio.getSceneryOutput(),null);
  document.hidden=false;
  audio.setAudioMix({sfx:0});
  assert.equal(audio.getSceneryOutput(),null);
  assert.equal(contexts.length,0);
  audio.setAudioMix({sfx:.6});
  const first=audio.getSceneryOutput();
  assert.equal(audio.getSceneryOutput(),null,'one pulse per cue window');
  first.ctx.currentTime=.7;
  const second=audio.getSceneryOutput();
  assert.equal(second.out,first.out);
  assert.equal(second.noise,first.noise);
  first.ctx.state='closed';
  const replacement=audio.getSceneryOutput();
  assert.notEqual(replacement.noise,first.noise);
  assert.equal(replacement.ctx,contexts[1]);
});

test('the sound of each valley follows the camera and flowing water requires a live sluice',()=>{
  const call=(x,z,yaw=0,rain='clear',wet=false)=>cityAcoustics({x,z},yaw,rain,wet);
  assert.deepEqual([-94,-54,-17,17,54,94].map(x=>call(x,-72).kind),
    ['cavern','water','gravel','grass','leaves','ridge']);
  const near=call(91,-72),far=call(86,-72),behind=call(91,-72,Math.PI);
  assert.ok(near.pan>0&&behind.pan<0&&near.level>far.level&&near.level===behind.level);
  assert.equal(call(0,25),null);
  assert.equal(call(132,2).kind,'leaves');
  assert.equal(call(-132,2).kind,'water');
  assert.equal(call(132,2,0,'rain'),null);
  assert.equal(call(0,-90),null);
  assert.equal(call(0,-90,0,'clear',true).kind,'falls');
  assert.equal(call(12,19,0,'clear',true).kind,'fountain');
  assert.equal(call(-54,-33,0,'clear',true).kind,'water');
  for(const [x,z,kind] of [[0,12,'water'],[-30,-33,'leaves'],[30,-33,'ridge'],[0,-33,'ridge']]){
    assert.equal(islandAcoustics({x,z},0).kind,kind);
  }
});

test('motor, spray and train doors track the actual trip rather than the frame count',()=>{
  const rail=t=>transportAcoustics('rail',{},t);
  assert.ok(rail(0).pan<0&&rail(6).pan>0);
  assert.equal(rail(0).kind,'door');
  assert.equal(rail(3).kind,'rail');
  assert.ok(rail(3).level>transportAcoustics('rail',{passenger:true},3).level);
  assert.equal(transportAcoustics('crossing',{duration:4},2).speed,1);
  assert.equal(transportAcoustics('crossing',{duration:4},5),null);
  assert.equal(transportAcoustics('strait',null,2).kind,'engine');
  const sea=(speed,deck=false)=>transportAcoustics('sea',{pose:{speed},turn:1,deck},2);
  assert.equal(sea(0).kind,'water');
  assert.ok(sea(.8).level>sea(.3).level&&sea(.8).level>sea(.8,true).level&&sea(.8).pan>0);
  assert.equal(transportAcoustics('versus',null,1),null);
});

test('ambient pulses are bounded, fully cancelled on pause, and share a two-campaign preference',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const win={localStorage:storage},button={setAttribute(k,v){this[k]=v;}};
  const ended=[],live=[];
  const bay=campaignSound(win,({kind},i)=>{
    live.push(kind);
    return ()=>ended.push(i);
  });
  const emit=t=>bay.sample(t,()=>({kind:'water'}));
  [0,500,700,1130].forEach(emit);
  assert.equal(live.length,2);
  bay.silence();
  assert.deepEqual(ended,[1,2]);
  emit(1140);
  emit(50000);
  assert.equal(live.length,4,'no backlog after a stall');
  bay.toggle(button);
  assert.equal(button['aria-pressed'],'false');
  assert.deepEqual(ended,[1,2,3,4]);
  assert.match(campaignSound(win).button('do'),/aria-pressed="false"/);
  emit(52000);
  assert.equal(live.length,4);
  bay.toggle(button);
  assert.equal(campaignSound(win).enabled,true);
  const privateMode=campaignSound({get localStorage(){throw new Error('unavailable');}});
  privateMode.toggle(button);
  assert.equal(privateMode.enabled,false);
});

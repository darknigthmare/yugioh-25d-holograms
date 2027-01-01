import { resolveDuelSoundCue, synthesizeDuelSound } from './ui/DuelSoundCues.js';
import { activationKinds, playActivationNotes } from './ui/SpellTrapEffects.js';
import { synthesizeAttack } from './ui/AttackSounds.js';
import { synthesizeSummon } from './ui/SummonSounds.js';
import {prepareRecordedDuelSfx,playRecordedDuelSfx} from './ui/RecordedDuelSfx.js';

let audioCtx = null;
let humNode = null;
let humGain = null;
let isMuted = false;

// BGM Sequencer State
let bgmInterval = null;
let bgmTempo = 95;
let bgmStep = 0;
let bgmRequested = false;
let bgmStyle = 'normal'; // 'normal', 'battle', 'danger'
let resumePending = false;

function getAudioContext() {
  // Audio is optional: missing devices/APIs and autoplay denial must never
  // interrupt the duel action which requested a sound.
  try {
    if (!audioCtx || audioCtx.state === 'closed') {
      const AudioContext = globalThis.window?.AudioContext || globalThis.window?.webkitAudioContext;
      if (typeof AudioContext !== 'function') return null;
      stopBGMScheduler();
      releaseHum();
      releaseBus('sfx');
      noiseBuffer = null;
      resumePending = false;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended' && !resumePending) {
      resumePending = true;
      const resumingContext = audioCtx;
      Promise.resolve(resumingContext.resume()).catch(() => {
        if (audioCtx === resumingContext) stopBGMScheduler();
      }).finally(() => {
        if (audioCtx === resumingContext) resumePending = false;
      });
    }
    return audioCtx;
  } catch {
    resumePending = false;
    return null;
  }
}

// Generate 1.5 seconds of white noise for explosions and snare drums
let noiseBuffer = null;
function getNoiseBuffer(ctx) {
  if (noiseBuffer) return noiseBuffer;

  const bufferSize = Math.ceil(ctx.sampleRate * 1.5);
  noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

const buses = { music: null, sfx: null };
const mix = { music: 1, sfx: 1 };
let humRequested = false;
let cueWindow = -Infinity;
const recentCues = new Set();

export function getAudioMix() {
  return { ...mix };
}

function releaseBus(channel) {
  try { buses[channel]?.disconnect(); } catch { /* The device may already be gone. */ }
  buses[channel] = null;
  // Do not resurrect sounds queued before a mute, tab switch or device loss.
  if (channel === 'sfx') {
    cueWindow = -Infinity;
    recentCues.clear();
  }
}

function bus(ctx, channel) {
  if (!buses[channel]) {
    const output = ctx.createGain();
    output.gain.setValueAtTime(mix[channel], ctx.currentTime);
    output.connect(ctx.destination);
    buses[channel] = output;
  }
  return buses[channel];
}

function syncMix() {
  for (const channel of ['music', 'sfx']) {
    if (isMuted || !mix[channel]) {
      releaseBus(channel);
    } else if (buses[channel]) {
      const param = buses[channel].gain;
      try {
        if (param.setTargetAtTime) param.setTargetAtTime(mix[channel], audioCtx.currentTime, .012);
        else param.setValueAtTime(mix[channel], audioCtx.currentTime);
      } catch { releaseBus(channel); }
    }
  }
  if (isMuted || !mix.music) stopBGMScheduler();
  else if (bgmRequested) startBGM();
  if (isMuted || !mix.sfx) releaseHum();
  else if (humRequested && !humNode) startHologramHum();
  else if (humGain) {
    try { humGain.gain.setValueAtTime(.05 * mix.sfx, audioCtx.currentTime); }
    catch { releaseHum(); }
  }
}

/** Linear channel gains. The UI owns persistence. Changing stored settings in
 * the menu must not create an AudioContext or start a soundtrack. */
export function setAudioMix(levels = {}) {
  for (const key of ['music', 'sfx']) {
    const value = levels?.[key];
    if (Number.isFinite(value)) mix[key] = Math.max(0, Math.min(1, value));
  }
  syncMix();
  return getAudioMix();
}

export function toggleMute() {
  isMuted = !isMuted;
  syncMix();
  return isMuted;
}

function panValue(pan) {
  return Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
}

function pannedOutput(ctx, pan, destinationPan) {
  const output = bus(ctx, 'sfx');
  // Safari and WebViews can expose the method yet fail to create the node.
  try {
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panValue(pan), ctx.currentTime);
      if (destinationPan !== undefined) panner.pan.linearRampToValueAtTime(panValue(destinationPan), ctx.currentTime + .4);
      panner.connect(output);
      return panner;
    }
  } catch { /* Keep the sound centered when panning is unsupported. */ }
  return output;
}

const hidden = () => typeof document !== 'undefined' && document.hidden;

// A batch can contain many simultaneous targets, destructions or draws.
// Coalesce repetitions on the audio clock. Always leave room for outcomes.
function effectContext(key, priority = false) {
  if (isMuted || !mix.sfx || hidden()) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.currentTime - cueWindow >= .055) {
    recentCues.clear();
    cueWindow = ctx.currentTime;
  }
  if (recentCues.has(key) || (!priority && recentCues.size >= 6)) return null;
  recentCues.add(key);
  return ctx;
}

// Keep opening sounds on the same device and mixer as the duel. Acquire
// the bus for each gesture since mute and tab changes detach the old one.
export function getPackSoundOutput(cue) {
  const ctx = effectContext('pack:' + cue);
  return ctx ? bus(ctx, 'sfx') : null;
}

// Exploration shares the device, noise sample and effects gain. A fresh
// connection on each short sound avoids retaining a muted or suspended bus.
export function getSceneryOutput() {
  const ctx=effectContext('scenery');
  if(!ctx||ctx.state==='suspended')return null;
  return {ctx,out:bus(ctx,'sfx'),noise:getNoiseBuffer(ctx)};
}

/** Returns the motif scheduled, or null for a silent/unsupported event. */
export function playDuelCue(event) {
  try {
    const cue = resolveDuelSoundCue(event);
    if (!cue) return null;
    const priority = ['win', 'loss', 'tie', 'activation-negated', 'effect-negated', 'attack-negated'].includes(cue.id);
    // A simultaneous return can start from both banished piles. Keep
    // both stereo cues while coalescing repeats from the same origin.
    const origin = event.type === 'native-field-return' ? ':' + event.sourceSide : '';
    const ctx = effectContext(cue.id + ':' + cue.pitch + origin, priority);
    if (!ctx) return null;
    // Separate short motifs emitted in the same synchronous native batch.
    const delay = Math.min(recentCues.size - 1, 5) * .027;
    void prepareRecordedDuelSfx(ctx);
    const output=pannedOutput(ctx,cue.pan);
    if(!playRecordedDuelSfx(ctx,output,cue))synthesizeDuelSound(ctx,output,cue,ctx.currentTime+delay);
    return cue.id;
  } catch { return null; }
}

function playEffect(sound, ...params) {
  try {
    const ctx = effectContext(sound, sound !== clickSound && sound !== drawCardSound);
    if (ctx) sound(ctx, ...params);
  } catch { /* Optional audio cannot block a duel action. */ }
}

export function playActivation(kind, pan = 0) {
  if (!activationKinds.includes(kind)) return;
  try {
    const ctx = effectContext('activate:' + kind);
    if (ctx) playActivationNotes(ctx, pannedOutput(ctx, pan), kind);
  } catch { /* An unavailable audio device must not interrupt play. */ }
}

// Short non-musical impacts on the shared effects bus. No extra context
// or looping sound remains active when exploration hands over to a duel.
const harbourNoise = {
  // Low and high cutoffs, duration, attack, level, stereo spread.
  surf: [570, 2900, 1.24, .32, .114, -.52],
  spout: [1140, 5300, .72, .071, .125, -.41],
  wake: [145, 1300, .94, .16, .19, -.57],
  spray: [4730, 1750, .38, .016, .068, .18],
  tail: [1460, 212, .37, .007, .129, .53],
  plunge: [128, 3230, 1.52, .064, .213, .5],
  wind: [230, 890, 1.4, .45, .087, .4],
  rain: [3600, 4780, 1.48, .41, .061, .12],
  bloom: [1320, 103, 1.19, .035, .24, -.25]
};
export function playHarbourSound(kind) {
  if (!['step', 'bridge', 'bell'].includes(kind) && !Object.hasOwn(harbourNoise,kind)) return;
  try {
    const ctx = effectContext('harbour:' + kind);
    if (!ctx) return;
    const t = ctx.currentTime;
    const out = bus(ctx, 'sfx');
    if (Object.hasOwn(harbourNoise,kind)) {
      const [from,to,duration,attack,level,spread]=harbourNoise[kind];
      const noise=ctx.createBufferSource(), tone=ctx.createBiquadFilter(), env=ctx.createGain();
      noise.buffer=getNoiseBuffer(ctx);
      tone.type=kind==='bloom'?'lowpass':'bandpass';
      tone.Q.setValueAtTime(.72,t);
      tone.frequency.setValueAtTime(from,t);
      tone.frequency.exponentialRampToValueAtTime(to,t+duration*.71);
      env.gain.setValueAtTime(.0001,t);
      env.gain.linearRampToValueAtTime(level,t+attack);
      if(kind==='rain'){
        env.gain.setValueAtTime(level,t+1.04);
        env.gain.linearRampToValueAtTime(.0001,t+duration);
      }else env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      noise.connect(tone);
      tone.connect(env);
      env.connect(pannedOutput(ctx,spread,-spread));
      noise.start(t);
      noise.stop(t+duration);
    } else if (kind === 'bell') {
      for (const [frequency, decay] of [[349, 1.65], [715, 1.13], [1149, .63], [1982, .28]]) {
        const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
        oscillator.frequency.setValueAtTime(frequency, t);
        envelope.gain.setValueAtTime(.055, t);
        envelope.gain.exponentialRampToValueAtTime(.0001, t + decay);
        oscillator.connect(envelope);
        envelope.connect(out);
        oscillator.start(t);
        oscillator.stop(t + decay);
      }
    } else {
      const noise = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), env = ctx.createGain();
      const bridge = kind === 'bridge';
      noise.buffer = getNoiseBuffer(ctx);
      tone.type = 'lowpass';
      tone.frequency.setValueAtTime(bridge ? 440 : 1050, t);
      tone.Q.setValueAtTime(bridge ? 5 : 1, t);
      env.gain.setValueAtTime(.14, t);
      env.gain.exponentialRampToValueAtTime(.0001, t + .12);
      noise.connect(tone);
      tone.connect(env);
      env.connect(out);
      noise.start(t);
      noise.stop(t + .12);
    }
  } catch { /* Optional, like the duel effects. */ }
}

export function playClick(pan = 0) {
  playEffect(clickSound, pan);
}

function clickSound(ctx, pan) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);

  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);

  osc.connect(gain);
  gain.connect(pannedOutput(ctx, pan));

  osc.start();
  osc.stop(ctx.currentTime + 0.05);
}

export function playDrawCard(pan = 0) {
  playEffect(drawCardSound, pan);
}

function drawCardSound(ctx, pan) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.25);

  filter.type = 'bandpass';
  filter.Q.value = 3;
  filter.frequency.setValueAtTime(400, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.25);

  gain.gain.setValueAtTime(0.01, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(pannedOutput(ctx, pan));

  osc.start();
  osc.stop(ctx.currentTime + 0.25);
}

export function playSummon(pan = 0, procedure = 'normal') {
  playEffect(summonSound, pan, procedure);
}

function summonSound(ctx, pan, procedure) {
  if (procedure !== 'normal' && synthesizeSummon(ctx, pannedOutput(ctx, pan), procedure)) return;
  const now = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(60, now);
  osc1.frequency.exponentialRampToValueAtTime(880, now + 0.6);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(62, now);
  osc2.frequency.exponentialRampToValueAtTime(885, now + 0.6);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(100, now);
  filter.frequency.exponentialRampToValueAtTime(3000, now + 0.5);

  gain.gain.setValueAtTime(0.01, now);
  gain.gain.linearRampToValueAtTime(0.15, now + 0.3);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(pannedOutput(ctx, pan));

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.8);
  osc2.stop(now + 0.8);

  const chimeAt = now + .35;
  const chimeOsc = ctx.createOscillator();
  const chimeGain = ctx.createGain();

  chimeOsc.type = 'sine';
  chimeOsc.frequency.setValueAtTime(1200, chimeAt);
  chimeOsc.frequency.setValueAtTime(1500, chimeAt + 0.08);
  chimeOsc.frequency.setValueAtTime(1800, chimeAt + 0.16);

  chimeGain.gain.setValueAtTime(0.08, chimeAt);
  chimeGain.gain.exponentialRampToValueAtTime(0.001, chimeAt + 0.4);

  chimeOsc.connect(chimeGain);
  chimeGain.connect(pannedOutput(ctx, pan));

  chimeOsc.start(chimeAt);
  chimeOsc.stop(chimeAt + 0.4);
}

export function playAttack(pan = 0, destPan = pan, motif) {
  playEffect(attackSound, pan, destPan, motif);
}

function attackSound(ctx, pan, destPan, motif) {
  const output = pannedOutput(ctx, pan, destPan);
  if (motif && synthesizeAttack(ctx, output, motif)) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(120, now + 0.4);

  filter.type = 'peaking';
  filter.frequency.setValueAtTime(2000, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + 0.4);
  filter.Q.value = 5;

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

  osc.connect(filter);
  filter.connect(gain);

  gain.connect(output);

  osc.start(now);
  osc.stop(now + 0.45);
}

export function playExplosion(pan = 0, battle = false) {
  playEffect(explosionSound, pan, battle);
}

function explosionSound(ctx, pan, battle) {
  const now = ctx.currentTime;

  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(battle ? 620 : 1650, now);
  filter.frequency.exponentialRampToValueAtTime(100, now + 0.8);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

  noiseSource.connect(filter);
  filter.connect(gain);
  gain.connect(pannedOutput(ctx, pan));

  const metallicOsc = ctx.createOscillator();
  const metallicGain = ctx.createGain();

  metallicOsc.type = 'triangle';
  metallicOsc.frequency.setValueAtTime(battle ? 214 : 1870, now);
  metallicOsc.frequency.exponentialRampToValueAtTime(battle ? 46 : 192, now + (battle ? .34 : .21));

  metallicGain.gain.setValueAtTime(0.08, now);
  metallicGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

  metallicOsc.connect(metallicGain);
  metallicGain.connect(pannedOutput(ctx, pan));

  // A short second fracture shares the filtered noise buffer. Battle
  // impacts keep the single low transient instead.
  if (!battle) {
    const crack = ctx.createBufferSource();
    crack.buffer = noiseSource.buffer;
    const snap = ctx.createGain();
    snap.gain.setValueAtTime(.047, now+.073);
    snap.gain.exponentialRampToValueAtTime(.0001, now+.14);
    crack.connect(snap);
    snap.connect(pannedOutput(ctx, pan));
    crack.start(now+.073);
    crack.stop(now+.15);
  }
  noiseSource.start(now);
  metallicOsc.start(now);

  noiseSource.stop(now + 1.0);
  metallicOsc.stop(now + 0.6);
}

export function playLpLoss(pan = 0) {
  playEffect(lpLossSound, pan);
}

function lpLossSound(ctx, pan) {
  const now = ctx.currentTime;

  const duration = 0.5;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'square';
  osc.frequency.setValueAtTime(330, now);
  osc.frequency.setValueAtTime(220, now + 0.1);
  osc.frequency.setValueAtTime(330, now + 0.2);
  osc.frequency.setValueAtTime(220, now + 0.3);
  osc.frequency.setValueAtTime(330, now + 0.4);

  gain.gain.setValueAtTime(0.05, now);
  gain.gain.setValueAtTime(0.05, now + 0.4);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(pannedOutput(ctx, pan));

  osc.start(now);
  osc.stop(now + duration);
}

export function startHologramHum() {
  humRequested = true;
  if (isMuted || !mix.sfx || hidden()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx || humNode) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(55, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.5, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(2, now);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    humGain = ctx.createGain();
    humGain.gain.setValueAtTime(.05 * mix.sfx, now);

    osc.connect(humGain);
    humGain.connect(ctx.destination);

    humNode = { osc, lfo, lfoGain };
    lfo.start(now);
    osc.start(now);
  } catch {
    releaseHum();
  }
}

export function stopHologramHum() {
  humRequested = false;
  releaseHum();
}

function releaseHum() {
  if (!humNode) return;
  const now = audioCtx?.currentTime ?? 0;
  for (const source of [humNode.osc, humNode.lfo]) {
    try { source.stop(now); } catch { /* Already stopped or device closed. */ }
  }
  for (const node of [humNode.osc, humNode.lfo, humNode.lfoGain, humGain]) {
    try { node?.disconnect(); } catch { /* Teardown is best effort. */ }
  }
  humNode = null;
  humGain = null;
}

// ----------------------------------------------------
// DYNAMIC ADAPTIVE MUSIC SYNTHESIZER
// ----------------------------------------------------

export function startBGM() {
  bgmRequested = true;
  if (isMuted || !mix.music || hidden() || (bgmInterval !== null && audioCtx?.state !== 'closed')) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  let nextNoteTime = ctx.currentTime;

  function schedule() {
    if (bgmInterval !== handle || ctx !== audioCtx) return;
    if (ctx.state === 'closed' || hidden()) {
      stopBGMScheduler();
      return;
    }
    // A stalled tab must not synthesize minutes of missed notes on one tick.
    nextNoteTime = Math.max(nextNoteTime, ctx.currentTime);
    while (nextNoteTime < ctx.currentTime + 0.1) {
      try { playBgmStep(ctx, nextNoteTime); }
      catch { stopBGMScheduler(); return; }
      const stepDuration = 60.0 / bgmTempo / 2; // Eighth notes scheduler
      nextNoteTime += stepDuration;
    }
  }

  const handle = setInterval(schedule, 50);
  bgmInterval = handle;
}

export function stopBGM() {
  bgmRequested = false;
  stopBGMScheduler();
}

function stopBGMScheduler() {
  releaseBus('music');
  if (bgmInterval !== null) {
    clearInterval(bgmInterval);
    bgmInterval = null;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopBGMScheduler();
      releaseBus('sfx');
      releaseHum();
      try { audioCtx?.suspend?.().catch?.(() => {}); } catch { /* Optional audio device. */ }
    } else syncMix();
  });
}

export function setBGMStyle(style) {
  bgmStyle = style;
  if (style === 'normal') bgmTempo = 95;
  else if (style === 'battle') bgmTempo = 118;
  else if (style === 'danger') bgmTempo = 135;
}

function playBgmStep(ctx, time) {
  if (isMuted) return;

  // Note frequencies (C1 to G2 notes)
  let bassNotes = [32.7, 32.7, 49.0, 49.0, 46.2, 46.2, 43.6, 43.6]; // C1, C1, G2, G2, Bb1, Bb1, F1, F1
  if (bgmStyle === 'battle') {
    bassNotes = [32.7, 38.9, 43.6, 49.0, 32.7, 38.9, 43.6, 49.0]; // faster, rock riffs
  } else if (bgmStyle === 'danger') {
    bassNotes = [32.7, 34.6, 32.7, 30.9, 32.7, 34.6, 32.7, 30.9]; // scary semitone oscillations
  }

  const note = bassNotes[bgmStep % bassNotes.length];

  // Bass Synthesizer note scheduling
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(note, time);

  // Accentuation logic
  const isBeat = bgmStep % 4 === 0;
  const vol = isBeat ? 0.05 : 0.025;

  // Lowpass filter for smooth synth bass
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 150;

  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(bus(ctx, 'music'));

  osc.start(time);
  osc.stop(time + 0.25);

  // Cyber snare drum on beat 2 and 6
  if (bgmStep % 8 === 2 || bgmStep % 8 === 6) {
    const snSource = ctx.createBufferSource();
    snSource.buffer = getNoiseBuffer(ctx);

    const snFilter = ctx.createBiquadFilter();
    snFilter.type = 'bandpass';
    snFilter.frequency.value = 1100;

    const snGain = ctx.createGain();
    snGain.gain.setValueAtTime(0.025, time);
    snGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    snSource.connect(snFilter);
    snFilter.connect(snGain);
    snGain.connect(bus(ctx, 'music'));

    snSource.start(time);
    snSource.stop(time + 0.1);
  }

  // Synthetic high-hats on off-beats
  if (bgmStep % 2 === 1) {
    const hhOsc = ctx.createOscillator();
    const hhGain = ctx.createGain();

    hhOsc.type = 'sine';
    hhOsc.frequency.setValueAtTime(9500, time);

    hhGain.gain.setValueAtTime(0.004, time);
    hhGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

    hhOsc.connect(hhGain);
    hhGain.connect(bus(ctx, 'music'));

    hhOsc.start(time);
    hhOsc.stop(time + 0.04);
  }

  // High-pitch alert beep during danger state
  if (bgmStyle === 'danger' && bgmStep % 16 === 0) {
    const beepOsc = ctx.createOscillator();
    const beepGain = ctx.createGain();

    beepOsc.type = 'sine';
    beepOsc.frequency.setValueAtTime(1300, time);

    beepGain.gain.setValueAtTime(0.015, time);
    beepGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);

    beepOsc.connect(beepGain);
    beepGain.connect(bus(ctx, 'music'));

    beepOsc.start(time);
    beepOsc.stop(time + 0.22);
  }

  bgmStep++;
}

import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const mst = 5318639, yami = 59197169, sanctuary = 65305978, taker = 81510157, skull = 67750322;
const ulcanix = 44455560, ponix = 90681088, barong = 69000994, garunix = 23015896, skyBurn = 91703676;
const aitsu = 48202661, drain = 82732705, fossil = 42009836, mirror = 44095762;
const phantom = 30312361, knight = 41721210, spirit = 89604813, onari = 49451215;
const dragon = 77723643, ariel = 97518132, destruction = 72892473, domain = 70122149;

export async function session({ resources, coreModule: C }, core, ai, cards, run, choose = null) {
  const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I } = C;
  const runtime = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: team });
  const messages = [], offers = [];
  async function idle() {
    for (let step = 0; step < 4096; step++) {
      const batch = runtime.advance({ maxSteps: 3 });
      messages.push(...batch.messages);
      const prompt = batch.prompt;
      if (!prompt) {
        assert.equal(runtime.ended, false);
        continue;
      }
      if (prompt.type === M.SELECT_IDLECMD) return prompt;
      if (prompt.type === M.SELECT_CARD && runtime.sanctuaryPlayer === ai) offers.push(prompt.selects.map(ref => ref.code));
      const scripted = choose?.(prompt, messages, runtime);
      if (scripted) {
        runtime.respond(scripted);
        continue;
      }
      const answer = await resolveNativeDuelPrompt({ prompt, runtime, metadata: resources.metadata,
        side: prompt.player === ai ? 'opponent' : 'player', onDecision(request) {
          if (prompt.type === M.SELECT_CHAIN) {
            const counter = prompt.selects.findIndex(r => r.code === skull);
            return counter >= 0 ? counter : prompt.forced ? 0 : null;
          }
          if (prompt.type === M.SELECT_EFFECTYN) return false;
          if (prompt.type === M.SELECT_CARD) {
            const extra = prompt.selects.findIndex(r => r.code === ulcanix && r.sequence === 2);
            if (extra >= 0) return [request.candidates[extra].uid];
            const field = prompt.selects.findIndex(r => r.controller === ai && r.location === 8 && r.sequence === 5);
            if (field >= 0) return [request.candidates[field].uid];
          }
          if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
          return request.choices[0].value;
        } });
      assert.ok(answer, M[prompt.type]);
      runtime.respond(answer);
    }
    assert.fail('Main Phase did not resume');
  }
  async function activate(code) {
    const command = await idle();
    const index = command.activates.findIndex(ref => ref.code === code);
    assert.ok(index >= 0, 'No activation ' + code);
    runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
    return idle();
  }
  async function end() {
    assert.equal((await idle()).to_ep, true);
    runtime.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: 0 });
    return idle();
  }
  try {
    assert.equal(runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    for (const [code, controller, location, sequence = 0, position = [4, 16].includes(location) ? 1 : 8] of cards) {
      runtime.addCard({ code, controller, location, sequence, position });
    }
    runtime.start();
    const result = await run({ runtime, messages, offers, activate, end, M });
    assert.deepEqual(runtime.errors, []);
    assert.ok(!messages.some(m => m.type === M.RETRY));
    return result;
  } finally { runtime.close(); }
}

const trials = [
  { name: 'live' },
  { name: 'barong', substitute: barong, monster: fossil, blocked: true },
  { name: 'full', hand: true, full: true, blocked: true },
  { name: 'chain', hand: true },
  { name: 'spent', first: true },
  { name: 'spent-negated', first: true, counter: true },
  { name: 'next-turn', first: true, next: true },
  { name: 'spent-next-turn-negated', first: true, counter: true, next: true },
  { name: 'fossil', monster: fossil, blocked: true },
  { name: 'hidden', monster: fossil, hidden: true },
  { name: 'disabled', monster: fossil, disabled: true },
  { name: 'vanity', monster: 47084486, blocked: true },
  { name: 'ruler', monster: 72634965, blocked: true },
  { name: 'own-ruler', monster: 72634965, own: true },
  { name: 'fire-statue', monster: 47961808 },
  ...[10963799, 19740112, 46145256, 73356503, 84478195].map(monster => ({ name: 'statue-' + monster, monster, blocked: true })),
  { name: 'lockdown', spell: 1149109, blocked: true },
  { name: 'macro', spell: 30241314, banish: true },
  { name: 'fissure', spell: 81674782, banish: true },
  { name: 'light', monster: 61528025, banish: true },
  { name: 'radiance', monster: 94853057, banish: true },
];

export async function fire(inputs, core, trial) {
  const { ai, reverse, name, first, counter, monster, spell, own, hidden, disabled, next, blocked, banish } = trial;
  const foe = 1 - ai;
  const candidates = [ulcanix, banish ? aitsu : trial.substitute ?? ponix];
  if (reverse) candidates.reverse();
  const expected = banish ? aitsu : blocked || (first && !next) ? trial.substitute ?? ponix : ulcanix;
  const cards = [[yami, ai, 8, 5, 1], [sanctuary, ai, 8, 0, 1], [mst, foe, 2], [garunix, ai, 1],
    [skyBurn, ai, 1], [46986414, foe, 1], [89631139, ai, 1]];
  candidates.forEach((code, index) => cards.push([code, ai, trial.hand || banish ? 2 : 4, index]));
  if (trial.full) for (let i = 0; i < 5; i++) cards.push([46986414, ai, 4, i]);
  if (first) cards.push([taker, foe, 2], [ulcanix, ai, 4, 2], [garunix, ai, 1]);
  if (counter) cards.push([skull, foe, 2]);
  if (monster) cards.push([monster, own ? ai : foe, 4, 0, hidden ? 8 : 1]);
  if (spell) cards.push([spell, foe, 8, 0, 1]);
  if (disabled) cards.push([drain, foe, 8, 1, 1]);
  if (trial.wall) cards.push([30459350, trial.wall === 'own' ? ai : foe, 8, 2, trial.set ? 8 : 1]);
  if (trial.decree) cards.push([51452091, foe, 8, 3, 1]);
  if (trial.shifter) cards.push([91800273, trial.shifter === 'next' ? ai : foe, 2]);
  if (trial.lancea) cards.push([34267821, ai, 2]);
  return session(inputs, core, ai, cards, async ({ messages, offers, activate, end, M }) => {
    if (trial.shifter === 'next') {
      if (ai) await end();
      await activate(91800273);
      await end();
    } else {
      if (!ai) await end();
      if (trial.shifter) {
        await activate(91800273);
        if (trial.shifter === 'expired') { await end(); await end(); }
      }
    }
    if (first) {
      await activate(taker);
      assert.ok(messages.some(m => m.type === M.CHAINING && m.code === ulcanix));
      assert.equal(messages.some(m => m.type === M.CHAIN_DISABLED), !!counter);
      if (next) { await end(); await end(); }
    }
    const start = messages.length;
    await activate(mst);
    if (trial.lancea) assert.ok(messages.some(m => m.type === M.CHAINING && m.code === 34267821));
    if (trial.shifter) assert.ok(messages.some(m => m.type === M.CHAINING && m.code === 91800273));
    assert.equal(offers.length, 1);
    assert.deepEqual(offers[0].toSorted(), (first && !counter ? [...candidates, garunix] : candidates).toSorted());
    const moves = messages.slice(start).filter(m => m.type === M.MOVE && m.from.controller === ai && (m.reason & ~0x4000000) === 0x1000041);
    assert.equal(moves.length, 1);
    const actual = moves[0].card;
    assert.equal(moves[0].to.location, banish ? 32 : 16);
    if (expected === ponix || expected === barong) await end();
    const resolved = banish || messages.slice(start).some(m => m.type === M.MOVE && m.to.controller === ai &&
      (expected === ulcanix ? m.card === garunix && m.from.location === 1 && m.to.location === 4 && m.to.position === 4
        : expected === barong ? m.card === skyBurn && m.from.location === 1 && m.to.location === 2
        : m.card === ponix && m.from.location === 16 && m.to.location === 2));
    const combo = name !== 'chain' || messages.slice(start).some(m => m.type === M.MOVE && m.card === ponix
      && m.from.location === 2 && m.to.location === 4 && m.to.controller === ai);
    return { family: 'sanctuary', name, ai, reverse, expected, actual, resolved, combo, passed: expected === actual && resolved && combo };
  }, trial.lancea ? (prompt, messages) => {
    const C = inputs.coreModule;
    if (prompt.type !== C.OcgMessageType.SELECT_CHAIN || prompt.player !== ai
      || !messages.some(m => m.type === C.OcgMessageType.CHAINING && m.code === mst)) return null;
    const index = prompt.selects.findIndex(r => r.code === 34267821);
    return index < 0 ? null : { type: C.OcgResponseType.SELECT_CHAIN, index };
  } : null);
}

async function copied(inputs, core, { copy, next, disabled, hand }) {
  const cards = [[destruction, next ? 1 : 0, 2], [phantom, 0, 4], [copy, 0, 16], [domain, 0, 8, 5, 1],
    [mirror, 1, 8], [21011044, 1, 16], [44394295, 0, 16]];
  if (disabled) cards.push([drain, 1, 8, 2, 1]);
  hand.forEach(code => cards.push([code, 1, 2]));
  for (const controller of [0, 1]) for (const code of [40640057, 71625222, 91152256]) cards.push([code, controller, 1]);
  return session(inputs, core, 1, cards, async ({ runtime, messages, activate, end, M }) => {
    await activate(phantom);
    if (next) await end();
    const start = messages.length;
    await activate(destruction);
    const actual = messages.slice(start).filter(m => m.type === M.CHAINING && m.code !== destruction).map(m => m.code);
    const expected = hand.filter(code => next || disabled || code !== (copy === spirit ? ariel : dragon));
    const friendly = messages.slice(start).some(m => m.type === M.BECOME_TARGET && m.cards.some(c => c.controller === 1));
    return {family:'copy',copy,next,disabled,hand,expected,actual,friendly,passed:!friendly && String(expected) === String(actual)};
  });
}

export async function auditNativePublicEffects() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const rows = [];
  async function add(fn, trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const t of trials) for (const ai of [1,0]) for (const reverse of [false,true]) await add(fire,{...t,ai,reverse});
  for (const copy of [knight,spirit,onari]) for (const mode of ['live','disabled','next']) {
    for (const hand of [[copy === spirit ? ariel : dragon], [dragon,ariel], [ariel,dragon]]) {
      await add(copied,{copy,hand,next:mode==='next',disabled:mode==='disabled'});
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativePublicEffects();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}

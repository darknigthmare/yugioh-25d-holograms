import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { session, fire } from './audit-native-public-effects.mjs';

const phantom = 30312361, knight = 41721210, spirit = 89604813, onari = 49451215;
const senet = 63394872, spy = 7672244, swap = 31036355, box = 25774450, heart = 4031928;
const moon = 14087893, sun = 38699854, hole = 53129443, reborn = 83764718;
const dragon = 77723643, ariel = 97518132, destruction = 72892473, domain = 70122149;
const fusion = 44394295, schism = 21011044, crow = 24508238, beast = 3717252;
const aitsu = 48202661, drain = 82732705, magician = 46986414, blue = 89631139;
const routes = [
  { name: 'column', steps: [senet] },
  { name: 'gift', steps: [spy], transfer: true },
  { name: 'exchange', steps: [swap], transfer: true },
  { name: 'box', steps: [box], transfer: true },
  { name: 'regain', steps: [spy,heart] },
  { name: 'face-down-up', steps: [moon,sun], reset: true },
  { name: 'revive', steps: [hole,reborn], reset: true }
];

async function copyAfterMove(inputs, core, { name, steps, copy, reset, transfer, hand }) {
  const defender = transfer ? 1 : 0, ai = 1 - defender;
  const cards = [[phantom,0,4], [copy,0,16], [destruction,0,2], [domain,defender,8,5,1],
    [44095762,ai,8], [schism,1,16], [fusion,0,16]];
  if (steps.includes(swap) || steps.includes(box)) cards.push([91152256,1,4]);
  for (const code of steps) cards.push(code === senet ? [code,0,8,0,1] : [code,0,2]);
  for (const code of hand) cards.push([code,ai,2]);
  for (const side of [0,1]) for (const code of [40640057,71625222,91152256]) cards.push([code,side,1]);
  return session(inputs,core,ai,cards,async ({runtime, messages, activate, M}) => {
    await activate(phantom);
    for (const code of steps) await activate(code);
    const Q = runtime.constants.OcgQueryFlags;
    const sequence = runtime.queryField().players[defender].monsters.findIndex(slot => slot?.position === 1 || slot?.position === 4);
    assert.ok(sequence >= 0);
    const card = runtime.queryCard({ controller: defender, location: 4, sequence,
      flags: Q.CODE | Q.ALIAS | Q.POSITION | Q.STATUS });
    assert.equal(card.code, phantom);
    assert.equal(card.alias, reset ? phantom : copy === knight ? magician : copy);
    if (name === 'column') assert.equal(sequence, 1);
    const observed = runtime.turnEffects.activeCode(card,defender,sequence);
    const start = messages.length;
    await activate(destruction);
    const events = messages.slice(start);
    const actual = events.filter(m => m.type === M.CHAINING && m.code !== destruction).map(m => m.code);
    const protectedCode = copy === spirit ? ariel : dragon;
    const expected = hand.filter(code => reset || code !== protectedCode);
    const friendly = events.some(m => m.type === M.BECOME_TARGET && m.cards.some(c => c.controller === ai));
    const passed = observed === (reset ? phantom : copy) && !friendly && String(expected) === String(actual);
    return {family:'copy',name,copy,hand,defender,sequence,observed,expected,actual,friendly,passed};
  });
}

function restrictions() {
  const cases = [];
  for (const [label,source] of [['macro',{spell:30241314}],['fissure',{spell:81674782}],
    ['light',{monster:61528025}],['radiance',{monster:94853057}]]) {
    for (const wall of ['own','other']) cases.push({name:label+'-'+wall,...source,wall});
    cases.push({name:label+'-set',...source,wall:'other',set:true,banish:true},
      {name:label+'-decree',...source,wall:'own',decree:true,banish:label!=='macro'},
      {name:label+'-lancea',...source,lancea:true});
  }
  for (const shifter of ['now','next','expired']) {
    cases.push({name:'shifter-'+shifter,shifter,banish:shifter!=='expired'});
    if (shifter !== 'expired') cases.push({name:'wall-shifter-'+shifter,shifter,wall:'own'});
  }
  return cases;
}

// Dark Hole destroys several Shaddolls. The human puts a draw trigger
// above recoveries and selects the public targets in the specified order.
async function interrupt(inputs, core, { ai, size, responses, same, reverse }) {
  const owner = 1 - ai;
  const fusions = [20366274, 94977269, 74009824, 74822425].slice(0,size);
  if (reverse) fusions.reverse();
  const order = [...fusions,beast];
  const spells = [fusion,schism,6417578,23912837].slice(0,size);
  const cards = [[hole,0,2],[drain,0,8,2,1],[blue,0,1],[magician,1,1],
    ...order.map((code,i) => [code,owner,4,i]), ...spells.map((code,i) => [code,owner,16,i]),
    ...Array.from({length:responses}, () => [crow,ai,2])];
  const C = inputs.coreModule, R = C.OcgResponseType;
  let declared = 0;
  return session(inputs,core,ai,cards,async ({runtime, messages, activate, M}) => {
    await activate(hole);
    assert.deepEqual(runtime.graveTargets, []);
    const links = messages.filter(m => m.type === M.CHAINING).map(m => m.code);
    const moves = messages.filter(m => m.type === M.MOVE && m.from.location === 16 && m.from.controller === owner);
    const actual = moves.filter(m => m.to.location === 32).map(m => m.card);
    const recovered = moves.filter(m => m.to.location === 2).map(m => m.card);
    const expected = same ? spells.slice(0,1) : spells.slice(-Math.min(size,responses));
    const saved = same ? [] : spells.slice(0, size - expected.length).reverse();
    const expectedLinks = [hole,...order,...expected.map(() => crow)];
    const passed = String(links) === String(expectedLinks) && String(expected) === String(actual) && String(saved) === String(recovered);
    return {family:'chain',ai,size,responses,same,reverse,links,expected,actual,saved,recovered,passed};
  }, (prompt, messages, runtime) => {
    if (prompt.player !== owner) return null;
    if (prompt.type === C.OcgMessageType.SELECT_CHAIN && prompt.spe_count === 127) {
      const code = order[runtime.queryField().chain.length];
      const index = prompt.selects.findIndex(r => r.code === code);
      assert.ok(index >= 0);
      return {type:R.SELECT_CHAIN,index};
    }
    if (prompt.type === C.OcgMessageType.SELECT_CARD && runtime.selectionHint?.id === 506n) {
      const sequence = same ? 0 : declared++;
      const index = prompt.selects.findIndex(r => r.location === 16 && r.sequence === sequence);
      assert.ok(index >= 0);
      return {type:R.SELECT_CARD,indicies:[index]};
    }
    return null;
  });
}

export async function auditNativeChainDecisions() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const route of routes) for (const copy of [knight,spirit,onari]) {
    // A public Senet Switch gives Dragon a second target outside Onari's protection.
    if (copy === onari && route.name === 'column') continue;
    for (const hand of [[copy === spirit ? ariel : dragon], [dragon,ariel], [ariel,dragon]]) {
      await add(copyAfterMove,{...route,copy,hand});
    }
  }
  for (const row of restrictions()) for (const ai of [0,1]) for (const reverse of [false,true]) {
    await add(fire,{...row,ai,reverse,hand:true,substitute:aitsu});
  }
  for (const ai of [0,1]) for (const size of [2,3,4]) for (const reverse of [false,true]) {
    for (const responses of [1,2,3]) await add(interrupt,{ai,size,responses,reverse,same:false});
    await add(interrupt,{ai,size,responses:3,reverse,same:true});
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeChainDecisions();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}

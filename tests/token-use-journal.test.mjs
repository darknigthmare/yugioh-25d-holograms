import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { runTokenRules } from '../scripts/audit-token-rules-2026-10-11.mjs';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { DuelTimeline } from '../src/ui/DuelRecap.js';

const expected = new Map([
  ['mpb-tetherwolf-native-token-link-material', ['link','Vous · Monstre 2 · Jeton Bête Fantôme Méca']],
  ['dandylion-native-face-down-xyz-and-tribute-restrictions', ['tribute','Vous · Monstre 1 · Jeton Fluffy']],
  ['dandylion-native-same-turn-link-material', ['link','Vous · Monstre 1 · Jeton Fluffy']],
  ['dandylion-native-same-turn-synchro-material', ['synchro','Vous · Monstre 2 · Jeton Fluffy']],
  ['fires-of-doomsday-dark-only-tribute-and-banish', ['tribute','Vous · Monstre 1 · Jeton Jugement Dernier']],
  ['ojama-native-no-tribute-link-and-destruction-damage', ['link','Adversaire · Monstre 1 · Jeton Ojama']]
]);
const titles = {tribute:'Jeton sacrifié', link:'Jeton utilisé comme Matériel Lien',
  synchro:'Jeton utilisé comme Matériel Synchro'};

test('WASM confirms two Token Tributes and four material uses, with no false use on destruction or banishment', async () => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const scenarios = await runTokenRules(inputs,core);
  const hits = [];
  for (const {id,status,error,publicEvents} of scenarios) {
    assert.equal(status,'passed',error);
    const timeline = new DuelTimeline();
    for (const event of publicEvents) timeline.receive(event);
    const uses = publicEvents.filter(e=>e.type === 'token-use');
    const displayed = timeline.rows.filter(r=>Object.values(titles).includes(r.title));
    assert.equal(uses.length,expected.has(id)?1:0,id);
    assert.equal(displayed.length,uses.length,id);
    // Compare ordinary destruction separately. Ojama Trio produces three
    // Tokens, only one of which is used as material before Dark Hole.
    const destroyed = publicEvents.filter(e=>e.type==='destroy' && e.card?.isToken && !e.nativeBattleDestruction);
    assert.equal(timeline.rows.filter(r=>r.title==='Jeton détruit').length,destroyed.length,id);
    if (!expected.has(id)) continue;
    hits.push(id);
    const [kind,line] = expected.get(id);
    assert.equal(uses[0].nativeTokenUse,kind,id);
    assert.equal(displayed[0].kind,'zone',id);
    assert.equal(displayed[0].title,titles[kind],id);
    assert.deepEqual(displayed[0].lines,[line],id);
  }
  assert.deepEqual(new Set(hits),new Set(expected.keys()));
});

const secret = () => assert.fail('No private identity, raw passcode or destination query allowed');
const from = {controller:1, location:4, sequence:2, position:4};
const to = {controller:0, location:0, sequence:0, position:0};
function fixture(confirmed=true) {
  const context = createNativeVisualContext({
    getCardMetadata:() => ({id:'15341822',name:'Fluff Token',isToken:true})
  });
  const push = msg => translateNativeVisualEvents(msg,context).events;
  push({type:62,...from,code:15341822});
  if (confirmed) push({type:63});
  context.getCardMetadata = context.getCardAt = context.queryCard = secret;
  return push;
}
const moved = (reason,overrides={}) => ({type:50, from, to, reason, get card(){return secret();}, ...overrides});

test('one known departure yields a single receipt and never exposes a destination or payment details', () => {
  const push = fixture();
  const [move,receipt] = push(moved(0x1a));
  assert.equal(move.type,'move');
  assert.equal(move.card,null);
  assert.equal(move.hidden,true);
  assert.equal(receipt.nativeTokenUse,'tribute');
  assert.equal(receipt.target,'opponent');
  assert.equal(receipt.reason,undefined);
  assert.equal(receipt.to,undefined);
  assert.equal(receipt.summonType,undefined);
  assert.deepEqual(push(moved(0x1a)).map(e=>e.type),['move']);
});

test('no receipt for unconfirmed, hidden, mixed, generic, replaced, or unknown departures', () => {
  const use = events => events.some(e=>e.type==='token-use');
  for (const reason of [undefined,0,2,8,0x18,0x40,0x41,0x80,0x10000000,0x10000009,0x11000008,0x10080008]) {
    assert.equal(use(fixture()(moved(reason))),false,String(reason));
  }
  assert.equal(use(fixture(false)(moved(0x1a))),false);
  for (const overrides of [{from:{...from,position:8}},{from:{...from,sequence:1}},
    {to:{...to,location:1024}},{to:{...to,position:8}}]) {
    assert.equal(use(fixture()(moved(0x1a,overrides))),false);
  }
  const timeline = new DuelTimeline();
  const event = { type:'token-use', nativeTokenUse:'link', target:'opponent', zoneType:'main', zoneIndex:2,
    hidden:false, faceDown:false };
  for (const patch of [{private:true},{hidden:true},{faceDown:true},{zoneType:'hand'},{nativeTokenUse:'xyz'}]) {
    assert.equal(timeline.receive({...event,...patch,get card(){return secret();}}),null);
  }
  assert.deepEqual(timeline.rows,[]);
});

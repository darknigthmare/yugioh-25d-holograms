import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {plans,play} from './audit-star-signatures.mjs';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createTcgFormatPolicy} from '../src/core/tcg/TcgCardLegality.js';
import {isSupportedNativeCatalogueCard} from '../src/core/native/NativeCardCatalogue.js';
import {validateCustomDeck} from '../src/ui/DeckBuilderRules.js';
import {resolveDuelSave} from '../src/ui/DuelResume.js';
import {encodeTransfer,readTransfer,verifyTransfer} from '../src/ui/DuelTransfer.js';
import {freshCircuit,kingdomSites,encounterId,cityEntry,canPlay,circuitRevision,playableDecks,
  allLoadouts,readCircuit,encodeCircuit} from '../src/content/StarCircuit.js';
import {freshSoulCards,reconcileSoulCards} from '../src/content/SoulCards.js';
import {kingdomRecord} from '../src/content/DuelistKingdom.js';
import {locatorRecord} from '../src/content/StarLocator.js';

const inputs=await loadNativeAuditInputs(),{resources,coreModule,initializer}=inputs;
const core=await coreModule.default({...initializer,sync:true});
const options={native:true,format:'TCG',...createTcgFormatPolicy(resources),
  isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s)};
let state=freshCircuit(),checked=0;
state.intro=true;
const rows=[],prior=structuredClone(state);
// Known deterministic samples of the real shuffle, not changes to the Decks
// or to the AI. Checkpoint after a confirmed Fusion before playing to LP zero.
for(const [i,site] of kingdomSites.entries()){
  for(const [name] of allLoadouts){
    const id=encounterId(site,name),decks=playableDecks(id),mission=cityEntry(id);
    for(const [side,list] of Object.entries(decks)){
      assert.deepEqual(list.mainDeck.map(c=>c.id),mission[side+'Deck']);
      assert.deepEqual(list.extraDeck.map(c=>c.id),mission[side+'ExtraDeck']);
      const validation=validateCustomDeck(list,'strict',options);
      assert.equal(validation.valid,true,validation.message);
    }
    checked++;
  }
  const plan=[...plans[2],i===5?141085:131071],id=encounterId(site,plan[0]),entry=cityEntry(id);
  const ticket={id,stake:[2,2,4,0,0,0][i],round:i,resultId:'kingdom-'+i,revision:circuitRevision(state)};
  assert.ok(canPlay(state,entry,ticket));
  const pending=await play(inputs,core,state,ticket,plan,'suspend');
  const bundle=readTransfer(encodeTransfer(pending.text,{circuit:state}));
  assert.deepEqual(bundle.saved.campaign,ticket);
  assert.equal(resolveDuelSave(bundle.saved,null,null,bundle.circuit).mission,entry);
  await verifyTransfer(bundle,resources,options);
  const result=await play(inputs,core,bundle.circuit,ticket,plan,'win',bundle.saved);
  assert.deepEqual(result.field,pending.field);
  assert.deepEqual(result.before,pending.before);
  assert.equal(result.reason,'lp_zero');assert.equal(result.winner,'player');
  assert.throws(()=>resolveDuelSave(bundle.saved,null,null,bundle.circuit));
  state=readCircuit(encodeCircuit(bundle.circuit));
  assert.deepEqual(state,bundle.circuit);
  for(const key of ['stars','fragments','champion','semi','spot','deck'])assert.deepEqual(state[key],prior[key]);
  assert.deepEqual(locatorRecord(state),locatorRecord(prior));
  const glove=kingdomRecord(state),rescued=reconcileSoulCards(freshSoulCards(),state.history).rescued;
  assert.equal(glove.stars,[4,6,10,10,10,10][i]);
  assert.equal(rescued.length,i===5?3:0);
  rows.push({id,seed:plan.at(-1),stake:ticket.stake,stars:glove.stars,winner:result.winner,reason:result.reason,
    turns:result.facts.turnCount,replayed:bundle.saved.record.steps.length,rescued});
}
if(process.env.KINGDOM_CIRCUIT_OUTPUT)await writeFile(process.env.KINGDOM_CIRCUIT_OUTPUT,encodeCircuit(state));
console.log(JSON.stringify({engine:'ocgcore-wasm',checkedDeckPairs:checked,rounds:rows.length,rows},null,2));

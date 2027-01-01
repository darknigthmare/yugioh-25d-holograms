import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadNativeAuditInputs} from '../scripts/native-field-audit-inputs.mjs';
import {createNativeFieldScenarioRunner,perform,endTurn,hasCode,requireChain} from '../scripts/native-field-audit-harness.mjs';
import {createNativeTcgCardTemplate} from '../src/core/native/NativeCardCatalogue.js';
import {cardIdentity} from '../src/ui/CardIdentity.js';

const inputs=await loadNativeAuditInputs();
const {resources,coreModule,initializer}=inputs;
const chess=24056179;

test('all five supplementary OCG fields match a Konami edition and remain outside the pinned TCG pool',async()=>{
  const {rows}=JSON.parse(await readFile(new URL('../docs/audits/artifacts/supplementary-field-konami-v48.json',import.meta.url)));
  assert.equal(rows.length,5);
  for(const {simulatorId:code,cid,edition,cardType} of rows){
    const card=resources.cards.get(code),identity=cardIdentity(code);
    assert.equal(cardType,'フィールド魔法');
    assert.equal(card.type,coreModule.OcgType.SPELL|coreModule.OcgType.FIELD);
    assert.equal(identity.cid,cid);
    assert.ok(identity.editions.includes(edition));
    assert.equal(createNativeTcgCardTemplate(resources,code)==null,true);
    if(code!==chess)assert.notEqual(Number(identity.passcode),code);
  }
  assert.equal(cardIdentity(101403062).passcode,'19832229');
  assert.equal(resources.cards.get(101403062).alias,1295111);
});

test('Capsule Monster Chess promotes by two and three original Levels, but never four',async()=>{
  const core=await coreModule.default({...initializer,sync:true});
  const {run,scenarios}=createNativeFieldScenarioRunner(inputs,core);
  const target=46986414; // Dark Magician, Level 7. The only possible Deck target.
  for(const [code,offset] of [[28546905,2],[36821538,3],[66602787,4]]){
    await run('chess-'+offset,[chess],'Original Level difference '+offset,s=>{
      const {MZONE:M,HAND:H,GRAVE:G}=s.C.OcgLocation;
      assert.equal(resources.cards.get(target).level-resources.cards.get(code).level,offset);
      s.add(chess,0,H).add(code,0,M).baseDecks().start();
      perform(s,'activate',chess);requireChain(s,chess);
      endTurn(s,{chainCodes:[chess]});
      assert.equal(hasCode(s,0,M,target),offset<=3);
      assert.equal(hasCode(s,0,G,code),offset<=3);
      assert.equal(hasCode(s,0,M,code),offset===4);
    });
  }
  assert.deepEqual(scenarios.filter(s=>s.status!=='passed').map(({id,error})=>({id,error})),[]);
});

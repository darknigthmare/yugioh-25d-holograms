import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { NativeDuelGame,NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { createNativeTcgCardTemplate,isSupportedNativeCatalogueCard } from '../src/core/native/NativeCardCatalogue.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { readDuelSave,encodeDuelSave,resolveDuelSave } from '../src/ui/DuelResume.js';
import { encodeTransfer,importTransfer,transferSnapshot } from '../src/ui/DuelTransfer.js';
import { SEALED_CARD_IDS,isSealedPrint } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { ALBUM_KEY,restoreAlbum,addProduct,serializeAlbum } from '../src/sealed/Album.js';
import { constructionTrials,constructionIds,markConstruction } from '../src/content/StarConstruction.js';
import { CIRCUIT_KEY,freshCircuit,readCircuit,encodeCircuit,circuitRevision } from '../src/content/StarCircuit.js';
import { emptyDraft,readDrafts,printInfo,collectionDesk,registerConstruction,resumeConstruction } from '../src/content/StarCollectionDeck.js';

const {resources,coreModule,initializer}=await loadNativeAuditInputs();
const policy={
  ...createTcgFormatPolicy(resources),native:true,format:'TCG',
  isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s),
  resolveCard:c=>createNativeTcgCardTemplate(resources,c)
};
const open=(product,mode)=>serializeAlbum(addProduct(restoreAlbum(),product,()=>.17,mode));
const prints=id=>Object.keys(FINISHES).filter(key=>isSealedPrint(id,key));
const full={read:()=>JSON.stringify({v:1,items:SEALED_CARD_IDS.map(id=>[id,prints(id)[0],4])})};
const nothing={read:()=>null};

test('collection recipes fit the actual stock from both collators',()=>{
  assert.equal(new Set(constructionIds).size,12);
  assert.equal(new Set(constructionTrials.map(x=>x.product)).size,8);
  for(const x of constructionTrials){
    for(const mode of ['classic','standard']){
      let raw=open(x.product,mode);
      const context={read:()=>raw};
      const desk=collectionDesk(x.id,context,policy);
      const draft=desk.suggest();
      assert.equal(desk.validate(desk.adjust()).valid,true,x.id);
      assert.equal(draft.mainDeck.length,40);
      assert.equal(draft.sideDeck.length,x.id==='reserve'?5:0);
      assert.equal(desk.validate(draft).valid,true,x.id);
      assert.ok(registerConstruction(x.id,draft,context,policy));
      const first=structuredClone(draft);
      assert.deepEqual(desk.suggest(draft),first);
      assert.deepEqual(draft,first);
      assert.equal(raw,open(x.product,mode));
      // A stale local draft has no independent right to draw these cards.
      raw=null;
      assert.equal(registerConstruction(x.id,draft,context,policy),null);
      assert.equal(collectionDesk(x.id,context,policy).validate(draft).issues[0].code,'UNOWNED');
      assert.deepEqual(collectionDesk(x.id,context,policy).suggest(),emptyDraft());
    }
  }
});

test('adapt a partial model with owned alternatives and preserve the original draft',()=>{
  const raw=JSON.parse(open('starter'));
  const [missing]=raw.items.find(([id])=>id===14898066);
  raw.items=raw.items.filter(([id])=>id!==missing);
  for(const id of [97590747,48305365,89943723,68462976])raw.items.push([id,prints(id)[0],3]);
  const context={read:()=>JSON.stringify(raw)};
  const desk=collectionDesk('start',context,policy);
  const partial=desk.suggest();
  assert.ok(partial.mainDeck.length<40);
  const source=structuredClone(partial);
  source.sideDeck.push(68462976,1);
  const proposal=desk.adjust(source);
  assert.deepEqual(source.sideDeck,[68462976,1]);
  assert.deepEqual(proposal.sideDeck,[]);
  assert.equal(proposal.mainDeck.includes(68462976),false);
  assert.equal(desk.validate(proposal).valid,true);
  assert.equal(desk.validate(source).valid,false);
  const completelyDifferent=collectionDesk('fusion',full,policy);
  assert.ok(completelyDifferent.validate(completelyDifferent.adjust({mainDeck:[97590747],extraDeck:[],sideDeck:[]})).valid);
});

test('all sealed passcodes are verified and illustrated, restrictions include all three sections and aliases',()=>{
  const desk=collectionDesk('start',full,policy);
  assert.deepEqual(desk.available,SEALED_CARD_IDS);
  const scope=new Map();
  for(const id of desk.available){
    assert.ok(existsSync(new URL('../public'+printInfo(id).src,import.meta.url)));
    const copy=desk.copies(emptyDraft(),id);
    assert.equal(copy.owned,4);
    assert.equal(copy.limit,policy.getCardRestriction(id));
    if(copy.limit<3)scope.set(id,copy.limit);
  }
  assert.equal(scope.get(68462976),0);
  assert.equal(scope.get(83764718),1);
  assert.equal(scope.get(68337209),2);
  assert.equal(scope.size,7);
  for(const [id,limit] of scope){
    const d=emptyDraft();
    for(let i=0;i<limit;i++)assert.equal(desk.add(d,id,'mainDeck').allowed,true);
    assert.equal(desk.add(d,id,'sideDeck').allowed,false);
    d.sideDeck.push(id);
    assert.ok(desk.validate(d).issues.some(v=>v.code==='COPY_LIMIT_EXCEEDED'&&v.allowed===limit));
  }
  const umi=emptyDraft();
  for(const id of [22702055,295517,34103656])assert.ok(desk.add(umi,id).allowed);
  assert.equal(desk.copies(umi,2819435).total,3);
  assert.equal(desk.add(umi,26534688,'sideDeck').allowed,false);
  const d=desk.suggest();
  assert.equal(desk.add(d,44508094,'mainDeck').allowed,false);
  assert.equal(desk.add(d,44508094,'extraDeck').allowed,true);
  assert.equal(desk.add(d,44508094,'sideDeck').allowed,true);
  assert.ok(desk.validate(d).valid);
  d.sideDeck.push(44508094,44508094);
  assert.equal(registerConstruction('start',d,full,policy),null);
  assert.equal(registerConstruction('xyz',d,full,policy),null);
});


test('rarities share stock, personal additions preserve section limits and drafts confer no rights',()=>{
  const id=14898066;
  const items=prints(id).slice(0,2).map(key=>[id,key,1]);
  const context={read:()=>JSON.stringify({v:1,items:[...items,[id,'fake',4],[1,'common',99]]})};
  const desk=collectionDesk('start',context,policy);
  assert.equal(desk.inventory.get(id).count,2);
  const d=emptyDraft();
  assert.equal(desk.add(d,id).allowed,true);
  assert.equal(desk.add(d,id,'sideDeck').allowed,true);
  assert.equal(desk.add(d,id).allowed,false);
  assert.equal(desk.add(d,1).allowed,false);
  assert.equal(desk.add(d,83764718).allowed,false);
  assert.equal(desk.validate({...d,mainDeck:[1]}).issues[0].code,'UNVERIFIED');
  const malformed={...d,sideDeck:Array(16).fill(id)};
  assert.equal(desk.validate(malformed).valid,false);
  assert.equal(registerConstruction('start',{...d,mainDeck:[{id,name:'unknown'}]},context,policy),null);
  assert.deepEqual(readDrafts(JSON.stringify({start:{...d,stock:99},wall:malformed,other:d})),{start:d});
  assert.deepEqual(readDrafts('broken'),{});
  assert.throws(()=>collectionDesk('start',context,{native:false}));
  assert.throws(()=>collectionDesk('start',context,{...policy,asOf:'2026-09-21'}));
  assert.throws(()=>collectionDesk('start',context,{...policy,banlistId:'unrecognized'}));
});

test('construction and Club wins are separate optional marks with no tournament effects',()=>{
  const c=freshCircuit(),before=circuitRevision(c),text=encodeCircuit(c);
  assert.equal(markConstruction(c,'start','player'),false);
  assert.equal(markConstruction(c,'other'),false);
  for(const id of constructionIds){
    assert.ok(markConstruction(c,id));
    assert.equal(markConstruction(c,id),false);
    assert.equal(markConstruction(c,id,'draw'),false);
    assert.equal(markConstruction(c,id,'opponent'),false);
    assert.ok(markConstruction(c,id,'player'));
    assert.equal(markConstruction(c,id,'player'),false);
  }
  assert.equal(circuitRevision(c),before);
  assert.deepEqual(readCircuit(encodeCircuit(c)),c);
  delete c.construction;delete c.clubWins;
  assert.equal(encodeCircuit(c),text);
  for(const bad of [{clubWins:['start']},{clubWins:['start'],construction:['wall']},{construction:['start','start']},{construction:['x']}]){
    assert.equal(readCircuit(JSON.stringify({...JSON.parse(text),...bad})),null);
  }
});
test('each registered Deck can play and resume in the strict WASM Duel',async()=>{
  const core=await coreModule.default({...initializer,sync:true});
  for(const x of constructionTrials){
    const raw=open(x.product),context={read:()=>raw};
    const draft=collectionDesk(x.id,context,policy).suggest();
    const {mission,player,opponent,ticket}=registerConstruction(x.id,draft,context,policy);
    const args=[player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck];
    const startingPlayer=mission.firstPlayerId;
    const options={nativeResources:resources,rulesMode:'strict',aiDelay:0,aiDifficulty:mission.aiDifficulty,
      runtimeOptions:{coreModule,createCore:()=>core},
      seed:[7n,184n,934n,71n],initialShuffleRandomUint32:()=>0};
    let record;
    const callbacks={onDecision:req=>req.choices?.[0]?.value};
    const game=new NativeDuelGame({...callbacks,onCheckpoint:r=>{record=structuredClone(r);}},options);
    const resumed=new NativeDuelGame(callbacks,options);
    try{
      assert.ok(await game.startDuel(...args,{startingPlayer}),game.nativeError);
      assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
      if(game.getAvailableActions().canShuffleHand)assert.ok(await game.shuffleHand());
      const save=readDuelSave(encodeDuelSave({record,turn:game.turnCount,mode:'strict',deck:'kaiba',club:ticket,
        difficulty:mission.aiDifficulty,match:null,clock:null,savedAt:Date.now(),startedAt:Date.now()}));
      assert.ok(resolveDuelSave(save,policy).decks);
      assert.deepEqual(resumeConstruction(save,context,policy)?.ticket,ticket);
      assert.equal(resumeConstruction(save,nothing,policy),null);
      // A transferable Club game includes its playable Decks only. The
      // receiving profile keeps its own notebook, drafts and collection.
      if(x.id==='reserve'){
        const keys={activeDuel:'duel',activeMatch:'match'};
        const city=encodeCircuit({...freshCircuit(),chains:['damage'],construction:['start'],clubWins:['start']});
        const file=encodeTransfer(encodeDuelSave(save));
        assert.equal(JSON.parse(file).circuit,null);
        for(const stock of [null,raw]){
          const map=new Map([[CIRCUIT_KEY,city],[ALBUM_KEY,stock],['ygo_club_decks_v1','{}']]);
          const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
          const dest=await importTransfer(file,{storage,keys,before:transferSnapshot(storage,keys),
            resources,builderOptions:()=>policy,current:()=>true,confirm:()=>true});
          assert.equal(dest.kind,'single');
          assert.deepEqual(dest.saved.club,ticket);
          assert.equal(map.get(CIRCUIT_KEY),city);
          assert.equal(map.get(ALBUM_KEY),stock);
          assert.equal(map.get('ygo_club_decks_v1'),'{}');
          const launch=resumeConstruction(readDuelSave(map.get('duel')),{read:storage.getItem},policy);
          assert.deepEqual(launch?.ticket,stock?ticket:undefined);
        }
      }
      for(const changes of [{mode:'native'},{match:'series'},{campaign:{}},{difficulty:'other'},
        {club:{id:x.id,side:[1]}},{club:{id:'other',side:[]}},
        {record:{...record,startingPlayer:startingPlayer==='player'?'opponent':'player'}}]){
        assert.equal(resumeConstruction({...save,...changes},context,policy),null);
      }
      const wrongDeck=structuredClone(save);
      wrongDeck.record.main[1][0]=1;
      assert.equal(resumeConstruction(wrongDeck,context,policy),null);
      assert.ok(await resumed.startDuel(...args,{startingPlayer,replay:save.record}),resumed.nativeError);
      assert.deepEqual(resumed.runtime.queryField(),game.runtime.queryField());
    }finally{game.dispose();resumed.dispose();}
  }
});

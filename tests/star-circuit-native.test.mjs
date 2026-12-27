import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { readDuelSave, encodeDuelSave, resolveDuelSave } from '../src/ui/DuelResume.js';
import { circuitRevision,venues,loadouts,cityEntry,playableDecks,freshCircuit,settle } from '../src/content/StarCircuit.js';

const nativeResources = await loadNativeCardResources({fetch: async path =>
  new Response(readFileSync(new URL('../public' + path, import.meta.url)))});
for(const [deck]of loadouts) test('native tournament round trips · '+deck,async t=>{
  const circuit=freshCircuit();
  for(const venue of venues){
    const i=venue.index;
    const id='city-'+i+'-'+deck;
    const match=cityEntry(id);
    const {player,opponent}=playableDecks(id);
    const args=[player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck];
    let record;
    const options={nativeResources,rulesMode:'strict',aiDelay:0,aiDifficulty:match.aiDifficulty,
      seed:[7n,184n,934n,71n],initialShuffleRandomUint32:()=>0};
    const callbacks={onDecision:req=>req.choices?.[0]?.value};
    const game=new NativeDuelGame({...callbacks,onCheckpoint:r=>{record=structuredClone(r);}},options);
    const resumed=new NativeDuelGame(callbacks,options);
    const startingPlayer=match.firstPlayerId;
    try {
      assert.ok(await game.startDuel(...args,{startingPlayer}),game.nativeError);
      if(game.getAvailableActions().canShuffleHand) assert.ok(await game.shuffleHand());
      const campaign={id,resultId:'test-'+i,stake:i<6?2:0,round:i,revision:circuitRevision(circuit)};
      const save=readDuelSave(encodeDuelSave({record,turn:game.turnCount,mode:'strict',deck:'kaiba',
        difficulty:match.aiDifficulty,match:null,clock:null,savedAt:Date.now(),startedAt:Date.now(),campaign}));
      assert.equal(resolveDuelSave(save,null,null,circuit).mission,match);
      assert.throws(()=>readDuelSave(encodeDuelSave({...save,campaign:{...campaign,stake:3}})));
      assert.throws(()=>resolveDuelSave(save,null,null,null));
      const other=structuredClone(circuit);
      if (i>0) {
        other.history[0].winner='draw';
        assert.throws(()=>resolveDuelSave(save,null,null,other));
      }
      assert.ok(await resumed.startDuel(...args,{startingPlayer,replay:save.record}),resumed.nativeError);
      assert.deepEqual(resumed.runtime.queryField(),game.runtime.queryField());
      assert.ok(settle(circuit,campaign,'player'));
      assert.throws(()=>resolveDuelSave(save,null,null,circuit));
      t.diagnostic(id+' replay OK');
    } finally { game.dispose(); resumed.dispose(); }
  }
  assert.ok(circuit.champion);
});

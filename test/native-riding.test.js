import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadNativeAuditInputs} from '../scripts/native-field-audit-inputs.mjs';
import {nativeRidingAudit} from '../scripts/audit-native-riding.mjs';
import {nativeRidingSpellsAudit} from '../scripts/audit-native-riding-spells.mjs';
import {nativeRidingPanicAudit} from '../scripts/audit-native-riding-panic.mjs';
import {loadNativeRidingResources} from '../src/core/native/NativeRidingAssets.js';
import {nativeRidingProfile,validateNativeRidingDeck} from '../src/core/native/NativeRidingFormat.js';
import {NativeRidingGame} from '../src/core/native/NativeRidingGame.js';
import {nativeRidingPrintedCards,buildNativeRidingDeck} from '../src/content/NativeRidingDecks.js';
import {isSupportedNativeCatalogueCard} from '../src/core/native/NativeCardCatalogue.js';
import {NATIVE_TCG_DUEL_FLAGS} from '../src/core/native/NativeTCGRuleProfile.js';

const inputs=await loadNativeAuditInputs();
const localFetch=async url=>new Response(await readFile(new URL('../public'+url,import.meta.url),'utf8'));
const resources=await loadNativeRidingResources({nativeResources:inputs.resources,fetch:localFetch});

test('pinned real anime cards remain separate from the TCG pool and retain their source identities',()=>{
  assert.equal(resources.ridingSpeedSpells.size,21);
  assert.equal(resources.cards.size,inputs.resources.cards.size+23);
  assert.equal(inputs.resources.cards.has(513000145),false);
  for(const [code,alias] of resources.ridingSourceAliases){
    assert.equal(resources.metadata.get(code).sourceAlias,alias);
    assert.equal(resources.cards.get(code).alias,0);
    assert.equal(resources.metadata.get(code).printedPasscode,null);
    assert.equal(resources.metadata.get(code).labelledPasscode,null);
    assert.equal(nativeRidingPrintedCards[code].printedPasscode,null);
    assert.equal(isSupportedNativeCatalogueCard(inputs.resources,nativeRidingPrintedCards[code]),false);
    assert.ok(resources.scripts.get('c'+code+'.lua'));
  }
  assert.notEqual(nativeRidingProfile(1).flags,NATIVE_TCG_DUEL_FLAGS);
  assert.equal(NATIVE_TCG_DUEL_FLAGS,inputs.coreModule.OcgDuelMode.MODE_MR5|inputs.coreModule.OcgDuelMode.TCG_SEGOC_NONPUBLIC|inputs.coreModule.OcgDuelMode.TCG_SEGOC_FIRSTTRIGGER);
});

test('both genuine loan Decks validate while game-only, fake, over-copy and later procedures are rejected',()=>{
  for(const name of ['synchron','resonator']){
    const deck=buildNativeRidingDeck(name),check=d=>validateNativeRidingDeck(resources,{mainDeck:d.main,extraDeck:d.extra});
    assert.equal(deck.main.length,40);assert.equal(check(deck).valid,true);
    assert.ok(deck.main.some(c=>resources.ridingSpeedSpells.has(Number(c.id))));
    for(const id of [100100102,511600374,999999999,98978921,84013237,16178681]){
      assert.equal(check({...deck,main:[{id:String(id)},...deck.main.slice(1)]}).valid,false,String(id));
    }
    const baton=deck.main.find(c=>Number(c.id)===513000145);
    assert.equal(check({...deck,main:[...deck.main,baton]}).valid,false);
  }
});

test('corrupt local Riding source is rejected before a runtime is created',async()=>{
  const fetch=async url=>{
    const response=await localFetch(url),text=await response.text();
    return new Response(url.endsWith('cards.json')?text.replace('Angel Baton','Invented Baton'):text);
  };
  await assert.rejects(loadNativeRidingResources({nativeResources:inputs.resources,fetch}),/integrity mismatch/);
  const deck=buildNativeRidingDeck(),game=new NativeRidingGame({}, {nativeResources:inputs.resources,ridingFetch:fetch});
  try{
    assert.equal(await game.initDecks(deck.main,deck.main,deck.extra,deck.extra),false);
    assert.equal(game.runtime,null);assert.ok(game.nativeError);
  }finally{game.dispose();}
});

test('disposal or a superseded session during asynchronous asset loading cannot recreate a Duel',async()=>{
  for(const action of ['dispose','session']){
    let release,active=true;
    const gate=new Promise(resolve=>release=resolve),fetch=async url=>{await gate;return localFetch(url);};
    const game=new NativeRidingGame({}, {nativeResources:inputs.resources,ridingFetch:fetch,isSessionCurrent:()=>active});
    const deck=buildNativeRidingDeck(),pending=game.initDecks(deck.main,deck.main,deck.extra,deck.extra);
    if(action==='dispose')game.dispose();else active=false;
    release();assert.equal(await pending,false);assert.equal(game.runtime,null);assert.equal(game.latestRidingCheckpoint,null);game.dispose();
  }
});

test('the real WASM resolves counters, anime Spell recognition, all three costs and independent versioned replays',async()=>{
  const report=await nativeRidingAudit();
  assert.equal(report.rules.length,7);assert.equal(report.replays.length,2);
  assert.ok(report.replays.every(r=>r.restored&&r.crossVersionRejected&&r.steps>0));
});

test('every delivered Speed Spell has a native resolution with actual prerequisites and end-phase effects',async()=>{
  const report=await nativeRidingSpellsAudit();
  assert.equal(report.delivered,21);assert.equal(report.resolved,21,JSON.stringify(report.rows.filter(r=>!r.resolved)));
  assert.ok(report.rows.every(r=>!r.detail.sourceThresholdMismatch));
});

test('Synchro Panic rejects six, accepts seven without spending counters and replays its corrected sequence',async()=>{
  const report=await nativeRidingPanicAudit();
  assert.equal(report.refusedAt,6);assert.equal(report.acceptedAt,7);assert.equal(report.counterCost,0);
  assert.ok(report.replayed&&report.properSynchroHistory&&report.endPhaseBanished&&report.responses>0);
});

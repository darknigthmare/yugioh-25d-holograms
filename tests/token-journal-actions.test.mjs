import test from 'node:test';
import assert from 'node:assert/strict';
import { auditTokenJournal } from '../scripts/audit-token-journal.mjs';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { publicBoardEffect } from '../src/ui/PublicBoardEffect.js';

test('15 native duels expose exactly 20 named follow-up actions on the 30 generated Fluff Tokens', async () => {
  const cases = await auditTokenJournal();
  assert.equal(cases.length,15);
  assert.equal(cases.reduce((n,r)=>n+r.V26.named,0),20);
  assert.equal(cases.reduce((n,r)=>n+r.V26.filtered,0),50);
  const control = cases.find(r=>r.id==='control');
  assert.deepEqual(control.lines,[
    'Adversaire · Monstre 1 → Vous · Monstre 1 · Jeton Fluffy',
    'Vous · Monstre 1 → Adversaire · Monstre 1 · Jeton Fluffy'
  ]);
});

const refuse = () => assert.fail('Unexpected identity access');
const from = {controller:1,location:4,sequence:2,position:4};
const to = {controller:0,location:0,sequence:0,position:0};
function departure(reason) {
  const ctx = createNativeVisualContext({
    getCardMetadata:()=>({id:'15341822',name:'Fluff Token',isToken:true})
  });
  const push = msg => translateNativeVisualEvents(msg,ctx).events;
  push({type:62,...from,code:15341822});
  push({type:63});
  ctx.getCardMetadata = ctx.queryCard = ctx.getCardAt = refuse;
  const packet = {type:50,from,to,reason,get card(){return refuse();}};
  const timeline = new DuelTimeline();
  for (const event of [...push(packet),...push(packet)]) timeline.receive(event);
  return timeline.entries('token');
}

test('the journal never infers a destination from a Token disappearance and ignores unknown combinations', () => {
  for (const reason of [0x40,0x44]) {
    const rows = departure(reason);
    assert.equal(rows.length,1);
    assert.equal(rows[0].title,'Jeton retiré du Terrain par un effet');
    assert.doesNotMatch(JSON.stringify(rows),/main|banni|Cimetière|15341822|Fluff Token/i);
  }
  for (const reason of [0x100008,0x840048,0x40008,0x10004c,0x102,0x1000082,0x42,0x40000040]) {
    assert.deepEqual(departure(reason),[]);
  }
});

test('one public exchange is counted once even with two Tokens, and the filter expires with the 64-entry history', () => {
  const timeline = new DuelTimeline();
  const loc = owner=>({owner,zoneType:'main',zoneIndex:0});
  const token = controllerId=>({id:'15341822',controllerId,isToken:true,isSetFaceDown:false});
  const swap = {type:'swap',from:loc('player'),to:loc('opponent'),hidden:false,
    card:token('player'),targetCard:token('opponent')};
  const fx = publicBoardEffect(swap);
  timeline.recordZone('Échange','zones',fx,swap);
  const entries = timeline.entries('token');
  assert.equal(entries.length,1);
  assert.equal(entries[0].lines.length,2);
  assert.equal(entries[0],timeline.entries('zone')[0]);
  for (const patch of [{private:true},{hidden:true},{isHidden:true},{faceDown:true},{isSetFaceDown:true}]) {
    const hidden = {...swap,...patch,get card(){return refuse();},get targetCard(){return refuse();}};
    timeline.recordZone('Échange','zones',fx,hidden);
  }
  assert.equal(timeline.entries('token').length,1);
  for(let i=0;i<64;i++) timeline.add('zone','Déplacement',[]);
  assert.deepEqual(timeline.entries('token'),[]);
  timeline.reset();
  assert.deepEqual(timeline.entries('all'),[]);
});

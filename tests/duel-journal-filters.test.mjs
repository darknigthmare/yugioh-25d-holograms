import test from 'node:test';
import assert from 'node:assert/strict';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { auditJournalFilters } from '../scripts/audit-journal-filters.mjs';

test('all 87 side, turn and combined filters preserve the expected public rows of 15 native duels in order', async () => {
  const { current } = await auditJournalFilters();
  assert.deepEqual(current.failures,[]);
  assert.deepEqual(current.side,{passed:30,total:30});
  assert.deepEqual(current.turn,{passed:19,total:19});
  assert.deepEqual(current.combined,{passed:38,total:38});
});

test('a public chain is indexed once for each confirmed participant, without inspecting hidden data', () => {
  const log = new DuelTimeline();
  log.turn=4;
  const row=log.receive({type:'chain-pop',linkNumber:1,target:'player',zoneType:'spell',zoneIndex:2});
  const foe = {side:'opponent',turn:4};
  const target = {type:'target',target:'opponent',linkNumber:1,zoneType:'main'};
  for (const patch of [{private:true},{hidden:true},{faceDown:true},{zoneType:'hand'},{zoneType:'deck'}]) {
    log.receive({...target,...patch,get zoneIndex(){ assert.fail(); },get card(){ assert.fail(); }});
  }
  assert.deepEqual(log.entries('chain',foe),[]);
  assert.deepEqual(log.entries('chain',{side:'player'}),[row]);
  log.receive({...target,zoneIndex:3,get card(){ assert.fail(); }});
  log.receive({type:'chain-pop',linkNumber:2,target:'opponent',zoneType:'spell',zoneIndex:3});
  log.receive({type:'chain-end'});
  assert.deepEqual(log.entries('chain',foe),[row]);
  assert.deepEqual(log.entries('chain',{side:'player'}),[row]);
  assert.deepEqual(log.entries('chain',{...foe,turn:5}),[]);
  assert.deepEqual(row.targets,[[],['Adversaire · Monstre 4']]);
});

test('a battle concerns both players but the Token filter follows the actual destruction', () => {
  const log = new DuelTimeline();
  const attack = {nativeAttackId:'native-public-attack-1',attackerSide:'player',target:'opponent',
    atkZoneType:'main',atkZoneIndex:1,defZoneType:'main',defZoneIndex:2};
  const row=log.receive({...attack,type:'attack-monster'});
  log.receive({type:'damage-step',stage:'start'});
  log.receive({...attack,type:'attack-impact',nativeBattleConfirmed:true,direct:false});
  const destroyed = {type:'destroy',nativeBattleDestruction:true,nativeAttackId:attack.nativeAttackId,
    zoneType:'main',hidden:false,faceDown:false};
  for (const [side,zoneIndex] of [['opponent',2],['player',1]]) {
    assert.deepEqual(log.entries('battle',{side}),[row]);
    assert.deepEqual(log.entries('token',{side}),[]);
    log.receive({...destroyed,target:side,zoneIndex,card:{isToken:true,isSetFaceDown:false,controllerId:side,id:15341822}});
    assert.deepEqual(log.entries('token',{side}),[row]);
  }
  assert.deepEqual(log.entries('token'),[row]);
});

test('no text matching, guessed side or stale results when the 64-entry history expires', () => {
  const log = new DuelTimeline();
  const before=log.add('result','Adversaire',[],'dice',['player']);
  const anonymous=log.add('zone','Vous',[]);
  assert.deepEqual(log.entries('all',{turn:0}),[anonymous,before]);
  assert.deepEqual(log.entries('all',{side:'opponent'}),[]);
  assert.deepEqual(log.entries('all',{side:'player'}),[before]);
  for (let i=1;i<=64;i++) {
    log.turn=i;
    log.add('result','Dégâts',[],'damage',['opponent']);
  }
  assert.equal(log.entries('all',{side:'opponent'}).length,64);
  assert.deepEqual(log.entries('all',{turn:0}),[]);
  log.reset();
  assert.deepEqual(log.entries('all',{side:'opponent'}),[]);
  assert.equal(log.turn,0);
});

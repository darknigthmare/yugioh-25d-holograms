import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRAVEL_KEY, travelState, archives, bridges, posts, errands, errandsOf, receiveLetter, sendLetter,
  postscript, finalWatch
} from '../src/content/BeaconStory.js';
import { createCampaignProgress, recordMissionResult } from '../src/content/SoloCampaign.js';
import { encodeVoyage, readVoyage, restoreVoyage, travelFileLimit } from '../src/content/BeaconBackup.js';

function complete() {
  let progress=createCampaignProgress();
  for(const post of posts) progress=recordMissionResult(progress,post.id,'player',{resultId:post.id}).progress;
  return progress;
}
const oldNotebook={version:1,spot:{x:bridges[1].x,z:bridges[1].z},intro:true,found:archives.map(a=>a.id),ending:null};
const campaign=complete();

test('six distinct letters can be redirected before delivery and never unlock a mission',()=>{
  const souvenirs=new Set();
  for(const quest of errands) {
    for(const [index,route] of quest.routes.entries()) {
      const progress=createCampaignProgress(), state=travelState(null,progress);
      assert.equal(sendLetter(state,quest.archive,index),false);
      state.found.push(quest.archive.id);
      assert.equal(sendLetter(state,quest.archive,9),false);
      assert.equal(receiveLetter(state,route.post),false);
      const alternate=1-index;
      assert.equal(sendLetter(state,quest.archive,alternate),true);
      assert.equal(sendLetter(state,quest.archive,index),true);
      const unfinished=travelState(state,progress);
      assert.equal(errandsOf(unfinished)[quest.archive.region].target,route.post);
      assert.equal(receiveLetter(unfinished,quest.routes[alternate].post),false);
      assert.equal(receiveLetter(unfinished,route.post),true);
      assert.equal(receiveLetter(unfinished,route.post),false);
      assert.equal(sendLetter(unfinished,quest.archive,alternate),false);
      const saved=travelState(unfinished,progress);
      assert.equal(errandsOf(saved)[quest.archive.region].delivered,true);
      assert.equal(postscript(saved,route.post),'');
      assert.deepEqual(progress,createCampaignProgress());
      assert.equal(finalWatch(saved),null);
      souvenirs.add(route.reward);
    }
  }
  assert.equal(souvenirs.size,6);
});

test('each of 12 existing opponents has a different follow-up after the two endings',()=>{
  const lines=posts.flatMap(post=>['dawn','tide'].map(ending=>postscript({...oldNotebook,ending},post)));
  assert.ok(lines.every(line=>line.trim()));
  assert.equal(new Set(lines).size,24);
});

test('all 16 follow-up combinations require an ending and all three letters and survive a transfer',()=>{
  const outcomes=new Set();
  for(const ending of ['dawn','tide']) for(let mask=0;mask<8;mask++) {
    const state=travelState({...oldNotebook,ending},campaign);
    for(const [i,quest] of errands.entries()) {
      const choice=(mask>>i)&1, route=quest.routes[choice];
      assert.ok(sendLetter(state,quest.archive,choice));
      assert.equal(finalWatch(state),null);
      assert.ok(receiveLetter(state,route.post));
      assert.ok(postscript(state,route.post).includes(route.later));
    }
    const text=finalWatch(state)[1];
    assert.equal(finalWatch({...state,ending:null}),null);
    state.morning=true;
    const backup=readVoyage(encodeVoyage(state,campaign));
    assert.deepEqual(backup,{travel:state,progress:campaign});
    assert.equal(finalWatch(backup.travel)[1],text);
    outcomes.add(text);
  }
  assert.equal(outcomes.size,16);
});

test('V39 notebooks and in-progress deliveries round-trip with the campaign results and all result IDs',()=>{
  assert.deepEqual(travelState(oldNotebook,campaign),oldNotebook);
  const state=travelState({...oldNotebook,found:oldNotebook.found.toReversed()},campaign);
  assert.ok(sendLetter(state,archives[0],0));
  const file=encodeVoyage(state,campaign);
  assert.deepEqual(readVoyage(file),{travel:state,progress:campaign});
  const parsed=JSON.parse(file);
  assert.deepEqual(readVoyage(JSON.stringify({version:parsed.version,campaign,travel:state,format:parsed.format})),readVoyage(file));
  assert.equal(recordMissionResult(readVoyage(file).progress,posts[0].id,'player',{resultId:posts[0].id}).duplicate,true);
});

test('restore rejects malformed or incompatible data rather than importing a partial save',()=>{
  const state=travelState(oldNotebook,campaign);
  sendLetter(state,archives[0],1);
  const file=encodeVoyage(state,campaign);
  for(const invalid of ['null','[]','{',file.slice(1),' '.repeat(travelFileLimit+1),JSON.stringify(state),JSON.stringify(campaign)])
    assert.equal(readVoyage(invalid),null);
  for(const edit of [
    b=>b.version++,b=>b.travel.morning=true,b=>b.format='other',b=>b.duel={},b=>b.campaign=null,b=>b.campaign.version++,b=>b.campaign.missions={},
    b=>delete b.campaign.missions[posts[0].id],b=>b.campaign.missions[posts[0].id].bestMedal=9,
    b=>b.campaign.processedResultIds.push(posts[0].id),b=>b.travel.version++,b=>b.travel.spot.x='0',
    b=>b.travel.spot={x:499,z:600},b=>b.travel.found.push('fake'),b=>b.travel.found.push(archives[1].id),
    b=>b.travel.found.shift(),b=>b.travel.ending='unknown',b=>{b.travel.ending='dawn'; b.campaign=createCampaignProgress();},
    b=>{b.travel.ending='tide'; b.travel.found.pop();},b=>b.travel.letters['memory-0'].delivered='true',
    b=>b.travel.letters['memory-0'].post=posts[6].id,b=>b.travel.letters['memory-0'].reward='card',
    b=>b.travel.letters['memory-0'].post='<script>bad()</script>',b=>b.travel.letters['memory-9']={}
  ]) {
    const raw=JSON.parse(file);
    edit(raw);
    assert.equal(readVoyage(JSON.stringify(raw)),null,edit.toString());
  }
});

test('restore requires confirmation with a second duel check, and rolls back a failed medal write',()=>{
  const backup=readVoyage(encodeVoyage(oldNotebook,campaign));
  const before=createCampaignProgress();
  const solo={progress:before,storageBlocked:true,message:'before',persist(){return false;}};
  const store=new Map([[TRAVEL_KEY,'before'],['deck','keep']]);
  const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  let blocked=true;
  const restore=confirm=>restoreVoyage(backup,{solo,hasActiveDuel:()=>blocked},storage,confirm);
  assert.equal(restore(()=>assert.fail()),'blocked');
  blocked=false;
  assert.equal(restore(()=>false),'cancelled');
  assert.equal(restore(()=>{blocked=true; return true;}),'blocked');
  blocked=false;
  assert.equal(restore(()=>true),'failed');
  assert.equal(solo.progress,before);
  assert.equal(solo.storageBlocked,true);
  assert.equal(solo.message,'before');
  assert.equal(store.get(TRAVEL_KEY),'before');
  store.delete(TRAVEL_KEY);
  assert.equal(restore(()=>true),'failed');
  assert.equal(store.has(TRAVEL_KEY),false);
  solo.persist=()=>{throw new Error('quota');};
  assert.throws(()=>restore(()=>true),/quota/);
  assert.equal(solo.progress,before);
  assert.equal(store.has(TRAVEL_KEY),false);
  solo.persist=()=>true;
  assert.equal(restore(message=>message.includes('12/12') && message.includes('12/36')),'saved');
  assert.equal(solo.storageBlocked,false);
  assert.deepEqual(solo.progress,campaign);
  assert.deepEqual(JSON.parse(store.get(TRAVEL_KEY)),oldNotebook);
  assert.equal(store.get('deck'),'keep');
});

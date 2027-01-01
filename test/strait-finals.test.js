import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { finalCrossing,sailingPose } from '../src/ui/BayLink.js';
import { allLoadouts, beaten, canPlay, ceremonyArchive, changePassage, circuitRevision,
  cityEntry, encodeCircuit, freshCircuit, outposts, readCircuit, settle, venues } from '../src/content/StarCircuit.js';
import { finals,finalFor,seriesProgress } from '../src/content/StraitFinals.js';

function ticket(s,id){
  const round=s.history.length;
  return {id,round,resultId:'passage-'+round,stake:0,revision:circuitRevision(s)};
}

function opening(){
  const s=freshCircuit();
  s.discoveries.push(outposts[0].site.id);
  assert.ok(settle(s,ticket(s,'city-8-tribute-investment'),'player'));
  assert.ok(changePassage(s,'accept'));
  return s;
}

for(const [choice,signal,islandFirst] of [['amber','lamp',false],['tide','lanterns',true]]){
  test(signal+' requires the correct light, shore, Deck, order and unspent ticket',()=>{
    const s=opening();
    const [a,b]=[1,2].map(n=>finalFor(signal,n));
    const id=a.key+'link-exchange';
    const end=b.key+'synchronization';
    assert.equal(a.island,islandFirst);
    assert.equal(b.island,!islandFirst);
    assert.notEqual(a.list,b.list);
    assert.equal(seriesProgress(s),null);
    assert.equal(changePassage(s,choice,{first:true,manifest:false}),false);
    assert.ok(changePassage(s,choice,{first:true,manifest:true}));
    assert.equal(settle(s,ticket(s,id),'player'),null);
    assert.ok(changePassage(s,'finish'));
    assert.equal(changePassage(s,'finish'),false);
    assert.equal(seriesProgress(s).next,a);
    for(const heat of finals)for(const [deck] of allLoadouts){
      const key=heat.key+deck;
      const e=cityEntry(key);
      assert.equal(e.venue.heat,heat);
      assert.equal(e.firstPlayerId,heat.leg===1?'player':'opponent');
      assert.equal(e.opponentName,heat.rival);
      assert.equal(e.aiDifficulty,'hard');
      assert.equal(canPlay(s,e,ticket(s,key)),a===heat);
      for(const stake of [1,2,-1])assert.equal(canPlay(s,e,{...ticket(s,key),stake}),false);
    }
    const lose=ticket(s,id);
    assert.equal(canPlay(s,cityEntry(a.key+'rank-four'),lose),false);
    assert.match(settle(s,lose,'opponent'),/Défaite/);
    assert.equal(settle(s,lose,'player'),null);
    assert.match(settle(s,ticket(s,id),'draw'),/Égalité/);
    assert.equal(seriesProgress(s).tally,0);
    assert.equal(settle(s,ticket(s,end),'player'),null);
    const first=ticket(s,id);
    assert.match(settle(s,first,'player',{resultId:first.resultId,linkSummons:2}),/Finition/);
    assert.equal(seriesProgress(s).next,b);
    assert.equal(seriesProgress(s).souvenir,null);
    assert.match(settle(s,ticket(s,id),'player'),/Revanche/);
    assert.equal(seriesProgress(s).next,b);
    assert.match(settle(s,ticket(s,end),'player'),/Souvenir/);
    assert.match(settle(s,ticket(s,end),'player'),/Revanche/);
    assert.equal(seriesProgress(s).tally,2);
    assert.equal(seriesProgress(s).next,undefined);
    assert.equal(seriesProgress(s).souvenir,b.souvenir);
    assert.equal(beaten(s,venues[0]),false);
    assert.equal(s.stars,2);
    assert.equal(s.finish,'link-exchange');
    assert.deepEqual(s.fragments,[]);
    const text=encodeCircuit(s);
    assert.deepEqual(readCircuit(text),s);
    const archive=ceremonyArchive(s);
    assert.equal(archive.length,5);
    assert.equal(archive.filter(item=>item.summary.includes('Souvenir')).length,1);
    assert.equal(archive[1].venue.heat,b);
    for(const edit of [
      x=>delete x.passage,x=>x.passage=islandFirst?'lamp':'lanterns',
      x=>x.history.shift(),x=>x.history.splice(3,2),
      x=>x.history.reverse(),x=>x.history[3].id=a.key+'wrong',
      x=>x.history[3].stake=1,x=>x.history[6].resultId=x.history[0].resultId
    ]){
      const bad=JSON.parse(text);
      edit(bad);
      assert.equal(readCircuit(JSON.stringify(bad)),null);
    }
  });
}

test('the four ferry shots play forward or back, including stable reduced-motion views',()=>{
  const eye=new Vector3(),aim=eye.clone();
  for(const heat of finals)for(const island of [false,true])for(const aspect of [.45,1.8]){
    const pose=(t,reduced=false)=>finalCrossing(eye,aim,heat,t,reduced,aspect,island).pose;
    const departure=sailingPose(island,heat.leg===2?1:0);
    const arrival=sailingPose(island,heat.leg===2?0:1);
    assert.equal(pose(0).z,departure.z);
    assert.equal(pose(10).z,arrival.z);
    const still=pose(0,true);
    const fixed=eye.clone();
    assert.deepEqual(pose(4,true),still);
    assert.equal(still.speed,0);
    assert.ok(eye.equals(fixed));
    let last=pose(0);
    for(let i=1;i<=240;i++){
      const loc=pose(8.4*i/240);
      assert.ok(Math.hypot(loc.x-last.x,loc.z-last.z)<.32);
      assert.ok(eye.distanceTo(aim)>5);
      assert.ok(eye.y>0);
      last=loc;
    }
  }
});

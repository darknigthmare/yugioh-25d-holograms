import test from 'node:test';
import assert from 'node:assert/strict';
import { readyAscent,replayAscent,projectedAttack,onStandby,liftTurn,pairing,liftHeight } from '../src/content/StarAscent.js';
import { freshCircuit,locatorSites,tournamentVenues,unlocked,encounterId,settle,encodeCircuit,readCircuit,
  canPlay,cityEntry,ceremonyArchive,circuitRevision } from '../src/content/StarCircuit.js';
import { locatorRecord } from '../src/content/StarLocator.js';

const permit=(s,v)=>({
  resultId:'branch-'+s.history.length,id:encounterId(v,'rank-four'),
  round:s.history.length,stake:0,revision:circuitRevision(s)
});
function quarter(){
  const s=freshCircuit();
  for(const v of locatorSites.slice(0,6))assert.ok(settle(s,permit(s,v),'player'));
  return s;
}
const available=s=>tournamentVenues.filter(v=>unlocked(s,v));
const branches=[[1,1,1,1],[1,1,2,1],[1,2,1,3,1],[1,2,3,1],[2,1,2,1,2],[2,1,2,2]];

test('all four public reserves contain only real, illustrated, low-level Normal Monsters',()=>{
  const {seats}=readyAscent();
  for(const seat of seats){
    assert.equal(seat.lp,4000);
    assert.equal(liftHeight(seat),-71);
    for(let i=0;i<7;i++){
      const c=seat.card;
      assert.equal(c.type,'Normal Monster');
      assert.ok(c.level>0&&c.level<5&&c.id&&c.name&&c.src);
      assert.equal(c.position,'attack');
      assert.ok(Object.isFrozen(c));
      seat.card=onStandby(seat);
      seat.cursor++;
    }
    assert.equal(seat.card,null);
  }
  assert.equal(readyAscent().seats[0].cursor,1);
});

test('each legal series of choices ends at the second knockout and can be restored at every decision',()=>{
  let nodes=0,ends=0,short=Infinity,long=0;
  const scores=new Map();
  function visit(m,path){
    nodes++;
    assert.deepEqual(replayAscent(path),m);
    assert.ok(path.length<=8);
    const order=pairing(m);
    if(order){
      ends++;
      const key=order.join();
      scores.set(key,(scores.get(key)||0)+1);
      short=Math.min(short,path.length);
      long=Math.max(long,path.length);
      assert.notEqual(order[0],order[1]);
      const out=m.seats.filter(p=>!p.lp);
      assert.equal(out.length,2);
      assert.deepEqual(new Set(m.eliminated),new Set(out.map(s=>s.seat)));
      for(const p of out)assert.ok(Math.abs(liftHeight(p)+.2)<1e-8);
      assert.equal(replayAscent([...path,1]),null);
      assert.equal(liftTurn(m,1),null);
      return;
    }
    assert.equal(m.turn,0);
    assert.ok(m.seats[0].card);
    for(let i=1;i<=3;i++){
      const shot=projectedAttack(m,i);
      if(!shot){
        assert.equal(replayAscent([...path,i]),null);
        continue;
      }
      const next={...m,eliminated:[...m.eliminated],seats:m.seats.map(s=>({...s}))};
      let steps=0;
      do{
        assert.ok(++steps<=32);
        const before=next.seats.map(p=>p.lp);
        const attack=liftTurn(next,i);
        if(steps===1)assert.deepEqual(attack.hit,shot);
        for(const p of next.seats)assert.ok(p.lp>=0&&p.lp<=before[p.seat]);
      }while(!pairing(next)&&(next.turn||!next.seats[0].card));
      visit(next,[...path,i]);
    }
  }
  visit(readyAscent(),[]);
  assert.deepEqual({nodes,ends,short,long},{nodes:139,ends:80,short:2,long:6});
  assert.deepEqual([...scores.keys()].sort(),['4,6','4,7','6,4','6,7','7,4','7,6']);
});

test('seeding is optional, binds saved tickets and locks in the same opponents even after a loss',()=>{
  const seen=new Set(),won=quarter();
  const old=permit(won,locatorSites[6]);
  assert.ok(canPlay(won,cityEntry(old.id),old));
  for(const branch of branches){
    const s=quarter();
    s.ascent=branch.slice(0,1);
    assert.deepEqual(available(s),[]);
    assert.deepEqual(readCircuit(encodeCircuit(s)),s);
    s.ascent=branch;
    assert.ok(!canPlay(s,cityEntry(old.id),old));
    const {draw}=locatorRecord(s);
    seen.add(draw.join());
    for(const host of draw){
      const sites=available(s);
      assert.equal(sites.length,1);
      const [v]=sites;
      assert.equal(v.index,host);
      const ticket=permit(s,v);
      assert.ok(settle(s,ticket,'opponent'));
      assert.deepEqual(available(s),[v]);
      assert.ok(settle(s,permit(s,v),'player'));
      assert.equal(settle(s,ticket,'player'),null);
      assert.deepEqual(readCircuit(encodeCircuit(s)),s);
      assert.deepEqual(ceremonyArchive(s)[0].locator.draw,draw);
    }
    assert.equal(available(s).length,0);
    assert.equal(locatorRecord(s).knockout,3);
    assert.equal(s.stars,2);
    const altered=branches.find(seq=>pairing(replayAscent(seq))[0]!==draw[0]);
    assert.equal(readCircuit(encodeCircuit({...s,ascent:altered})),null);
  }
  assert.equal(seen.size,6);
});

test('invalid input, overlong replays and attempts to bypass the quarter-final are rejected',()=>{
  const s=quarter();
  for(const malformed of [true,'1',{},[null],[-1],[0],[1.5],['1'],[4],[true],Array(9),Array(29).fill(1)]){
    assert.equal(replayAscent(malformed),null);
    const data=JSON.parse(encodeCircuit(s));
    assert.equal(readCircuit(JSON.stringify({...data,ascent:malformed})),null);
  }
  s.history.pop();
  s.ascent=[1];
  assert.equal(readCircuit(encodeCircuit(s)),null);
});

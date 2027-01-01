import test from 'node:test';
import assert from 'node:assert/strict';
import { venues,loadouts,freshCircuit,gate,accessible,cityRoute,streetMove,settle,encodeCircuit,readCircuit,
  circuitRevision,circuitFits,readStoredCircuit,canPlay,cityEntry,unlocked,nextVenue,playableDecks,playableMission } from '../src/content/StarCircuit.js';

const ticket=(state,i,stake=i<6?2:0,deck=loadouts[0][0])=>({
  id:'city-'+i+'-'+deck,resultId:'duel-'+state.history.length,stake,round:state.history.length,revision:circuitRevision(state)
});
const win=(s,i,stake)=>assert.ok(settle(s,ticket(s,i,stake),'player'));

test('a ticket is bound to the named opponent and Deck, and an absent ticket settles nothing',()=>{
  const state=freshCircuit(),saved=encodeCircuit(state);
  const t=ticket(state,0);
  const entry=cityEntry(t.id);
  assert.ok(canPlay(state,entry,t));
  assert.equal(canPlay(state,cityEntry(ticket(state,1).id),t),false);
  assert.equal(canPlay(state,cityEntry('city-0-three-dragons'),t),false);
  assert.equal(canPlay(state,{id:t.id},t),false);
  for(const missing of [undefined,null,{}]){
    assert.equal(canPlay(state,entry,missing),false);
    assert.equal(settle(state,missing,'player'),null);
  }
  assert.equal(encodeCircuit(state),saved);
});
test('packed histories replay the same rules as ordinary rows, including legacy finishes',()=>{
  const {history,...shape}=JSON.parse(encodeCircuit(freshCircuit()));
  const first=['city-0-three-dragons',1,'win','player',1];
  const rematch=['city-0-rank-four',2,'rematch','player',1,'rank-four'];
  const loss=['city-0-three-dragons',1,'loss','opponent'];
  const read=(...ledger)=>readCircuit(JSON.stringify({...shape,ledger}));
  const valid=read(first,rematch,loss);
  assert.equal(valid.stars,4);
  assert.equal(valid.history[0].finish,undefined);
  assert.equal(valid.history[0].signature,1);
  assert.equal(valid.history[1].finish,'rank-four');
  assert.deepEqual(readCircuit(encodeCircuit(valid)),valid);
  assert.equal(readCircuit(JSON.stringify({...shape,history,ledger:[first]})),null);
  for(const rows of [
    [first,first],[rematch],[first,[...rematch,'extra']],[first,[...loss,1]],
    [first,[...loss,null,'classic']],[first,[...rematch.slice(0,5),'three-dragons']],
    [[...first.slice(0,4),null]],[[first[0],0,...first.slice(2)]],
    [['city-8-three-dragons',0,...first.slice(2)]],[loss,rematch],
    [['city-12-three-dragons',0,...first.slice(2)]],[['city-7-three-dragons',0,...first.slice(2)]],
    [[first[0],1,'short']],[{}],[null]
  ])assert.equal(read(...rows),null,JSON.stringify(rows));
});
test('file imports count bytes and only old on-device histories get the bounded recovery path',()=>{
  const text=encodeCircuit(freshCircuit());
  const pad=' '.repeat(2_000_000-text.length);
  assert.ok(circuitFits(text+pad));
  assert.equal(readCircuit(text+pad+' '),null);
  assert.equal(readStoredCircuit(text+pad+' '.repeat(2_000_001)),null);
  const bytes=JSON.stringify({...JSON.parse(text),note:'★'.repeat(700_000)});
  assert.equal(circuitFits(bytes),false);
  assert.equal(readCircuit(bytes),null);
  const packed=JSON.stringify({format:'star-circuit',version:1,ledger:[],spot:{x:0,z:0},deck:loadouts[0][0],intro:true});
  assert.equal(readStoredCircuit(packed+' '.repeat(2_000_000)),null);
});

test('a city title requires six distinct fragments, a full glove and a semifinal, in any qualifying order',()=>{
  let checked=0;
  function play(s,remaining) {
    if(!remaining.length) {
      assert.equal(s.stars,10);
      assert.equal(s.fragments.length,6);
      assert.equal(nextVenue(s),venues[6]);
      assert.equal(unlocked(s,venues[7]),false);
      win(s,6);
      assert.equal(nextVenue(s),venues[7]);
      win(s,7);
      assert.ok(s.champion && s.semi);
      assert.deepEqual(readCircuit(encodeCircuit(s)),s);
      checked++;
      return;
    }
    for(const i of remaining){
      const clone=structuredClone(s);
      assert.equal(unlocked(clone,venues[6]),false);
      win(clone,i);
      play(clone,remaining.filter(j=>j!==i));
    }
  }
  play(freshCircuit(),[0,1,2,3,4,5]);
  assert.equal(checked,720);
});
test('ties, loss, re-entry and rematches keep the correct stake without duplicated rewards',()=>{
  const s=freshCircuit(), t=ticket(s,3);
  assert.equal(settle(s,ticket(s,7),'player'),null);
  assert.ok(settle(s,t,'player'));
  assert.equal(settle(s,t,'player'),null);
  assert.equal(settle(s,{...ticket(s,5),resultId:t.resultId},'player'),null);
  assert.ok(settle(s,ticket(s,4),'draw'));
  assert.equal(s.stars,4);
  assert.ok(settle(s,ticket(s,3),'opponent'));
  assert.ok(settle(s,ticket(s,4,1),'opponent'));
  assert.equal(s.stars,1);
  assert.equal(settle(s,ticket(s,1,2),'player'),null);
  assert.ok(settle(s,ticket(s,1,1),'opponent'));
  assert.equal(s.stars,2);
  assert.equal(s.restarts,1);
  assert.deepEqual(s.fragments,[]);
  for(let i=0;i<6;i++) win(s,i,1);
  assert.equal(nextVenue(s),venues[0]);
  assert.equal(s.stars,8);
  assert.equal(unlocked(s,venues[6]),false);
  win(s,0);
  assert.equal(s.fragments.length,6);
  assert.equal(settle(s,ticket(s,6,2),'player'),null);
  win(s,6); win(s,7);
  assert.equal(settle(s,ticket(s,5,1),'opponent'),null);
  for (const i of [5,6,7]) assert.ok(settle(s,ticket(s,i,0),'opponent'));
  assert.equal(s.stars,10);
  assert.ok(s.champion);
  assert.deepEqual(readCircuit(encodeCircuit(s)),s);
});
test('import derives standings, rejects illegal matches, duplicated results, invalid positions and unknown decks',()=>{
  const s=freshCircuit();
  const t=ticket(s,0);
  win(s,0);
  const data=JSON.parse(encodeCircuit(s)), match=data.history[0];
  assert.deepEqual(readCircuit(JSON.stringify({...data,stars:10,champion:true})),s);
  for(const field of [{version:2},{format:'x'},{spot:{x:99,z:1}},{deck:'custom'},{intro:'yes'},
    {history:[match,match]},{history:[{...match,winner:'x'}]},{history:[null]},
    {history:[{...match,id:ticket(s,7).id,stake:0}]},{history:[{...match,stake:3}]}]){
    assert.equal(readCircuit(JSON.stringify({...data,...field})),null);
  }
  assert.equal(readCircuit(''),null);
  assert.ok(!canPlay(s,cityEntry(t.id),t));
  assert.deepEqual(readCircuit(null),freshCircuit());
});
test('24 strict pairings use independent copies of local cards',()=>{
  for (const v of venues) for(const [deck]of loadouts){
    const t=ticket(freshCircuit(),v.index,0,deck);
    const m=playableMission(t.id);
    assert.equal(m.venue,v);
    const match=playableDecks(t.id);
    for(const side of ['player','opponent']){
      assert.equal(match[side].mainDeck.length,40);
      assert.deepEqual(match[side].mainDeck.map(c=>String(c.id)),m[side+'Deck']);
      assert.deepEqual(match[side].extraDeck.map(c=>String(c.id)),m[side+'ExtraDeck']);
    }
    assert.notEqual(match.player.mainDeck[0],playableDecks(t.id).player.mainDeck[0]);
  }
});
test('guided routes from all doorways and corners never cross a building wall',()=>{
  const grid=[];
  for(let x=-28;x<=28;x+=2)for(let z=-28;z<=18;z+=2)if(accessible({x,z}))grid.push({x,z});
  for (const start of [...grid,...venues.map(gate)]) for(const v of venues){
    const end=gate(v);
    let p=start;
    for(const q of cityRoute(start,end)){
      const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)*4);
      for(let j=0;j<=n;j++){
        const f=j/(n||1);
        assert.ok(accessible({x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f}),[p.x,p.z,q.x,q.z]);
      }
      p=q;
    }
    assert.deepEqual(p,end);
  }
  assert.deepEqual(streetMove({x:17.5,z:7},1,1),{x:17.5,z:8});
});

test('same round in another tournament cannot accept a result or resume an unrelated Duel',()=>{
  const a=freshCircuit(),b=freshCircuit();
  win(a,0);
  assert.ok(settle(b,ticket(b,0),'draw'));
  const t=ticket(a,1);
  assert.equal(t.round,b.history.length);
  assert.ok(canPlay(readCircuit(encodeCircuit(a)),cityEntry(t.id),t));
  assert.equal(canPlay(b,cityEntry(t.id),t),false);
  assert.equal(settle(b,t,'player'),null);
});

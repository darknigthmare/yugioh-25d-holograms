import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { plans, play } from './audit-star-signatures.mjs';
import { auditStarPractice } from './audit-star-practice.mjs';
import { auditStarValley, auditValleyProgress } from './audit-star-valley.mjs';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { isSupportedNativeCatalogueCard } from '../src/core/native/NativeCardCatalogue.js';
import { allLoadouts, allVenues, beaten, canPlay, ceremonyArchive, circuitRevision, cityEntry,
  dawnAvailable, encodeCircuit, freshCircuit, gate, hasFinish, readCircuit, souvenirReply, techniques,
  unlocked, venueDecks, venues } from '../src/content/StarCircuit.js';
import { accessible, pedestrianRoute } from '../src/content/StarWalkways.js';
import { summit } from '../src/content/StarTransit.js';
import { dawnScenes, itinerary, tracked } from '../src/content/StarTrails.js';
import { createTransitUI } from '../src/ui/StarTransitUI.js';
import { createSchool } from '../src/ui/StarSchool.js';
import { cityJournal } from '../src/ui/StarJournal.js';
import { resolveDuelSave } from '../src/ui/DuelResume.js';
import { encodeTransfer, readTransfer, verifyTransfer } from '../src/ui/DuelTransfer.js';

// Venue, club Deck, stake, seeded remainder of the client shuffle. The six
// opening cards for each procedure are fixed by the signature audit. No
// retries, substituted opponents, initial LP changes or synthetic results.
const season=[
  [0,0,1,131071],[1,1,2,131393],[2,2,1,131071],[3,2,2,131071],[4,1,1,131071],[5,2,1,131071],
  [6,2,0,133002],[7,2,0,133321],
  [8,0,0,131071],[9,2,0,133973],[10,2,0,134283],[11,2,0,134607],
  [8,3,0,131071],[4,4,0,135246],[0,5,0,131071]
];

function reload(state){
  const copy=readCircuit(encodeCircuit(state));
  assert.deepEqual(copy,state);
  return copy;
}

// Drive the real notebook, lessons and souvenir controllers headlessly.
// The view records text and receives DOM writes but has no game logic.
function controls(state){
  const nodes=new Map();
  function node(selector){
    if(!nodes.has(selector))nodes.set(selector,{
      querySelector:node,querySelectorAll:()=>[],classList:{add(){},toggle(){}},
      setAttribute(){},focus(){},scrollIntoView(){}
    });
    return nodes.get(selector);
  }
  const screen={};
  const ui={state,reduced:true,has3D:()=>false,layer:node('root'),button:id=>id,face(){},
    show:(view,html)=>Object.assign(screen,{view,html}),travel:visit,save:()=>{screen.save=reload(state);}};
  const transit=createTransitUI(ui),school=createSchool(ui),journal=cityJournal(ui);
  function visit(place){
    const goal=gate(place);
    const path=pedestrianRoute(state.spot,goal,state.champion);
    assert.ok(path.length,place.title);
    for(const to of path){
      const from=state.spot;
      for(let i=0;i<32;i++){
        assert.ok(accessible({x:from.x+(to.x-from.x)*i/32,z:from.z+(to.z-from.z)*i/32},state.champion));
      }
      state.spot=to;
    }
    assert.deepEqual(state.spot,goal);
    if(place.kind==='school')school.menu(place);
    if(place.kind==='site')assert.ok(transit.interact(place));
  }
  function follow(id,expected){
    assert.ok(journal.command('trails'));
    assert.ok(screen.html.includes('track-'+id));
    assert.equal(itinerary(state).find(item=>item.id===id).place,expected);
    assert.ok(journal.command('track-'+id,'trails'));
    assert.equal(state.trail,id);
    assert.deepEqual(state.spot,gate(expected));
  }
  return {screen,node,visit,follow,transit,school,journal};
}

async function practice(state){
  // Use one independently verified native material selection per board.
  const lessons=await auditStarPractice();
  for(const [index,lesson] of lessons.entries()){
    const {follow,school,screen}=controls(state);
    const trail=itinerary(state).find(item=>item.id==='school');
    assert.equal(trail.count,index);
    follow('school',trail.place);
    assert.equal(screen.view,'school');
    assert.ok(screen.html.includes('lesson-'+lesson.id));
    assert.ok(school.command('lesson-'+lesson.id));
    assert.equal(screen.view,'exercise');
    assert.ok(school.command('check'));
    assert.equal(state.practice.length,index);
    for(const slot of lesson.answers[0].split(','))assert.ok(school.command('slot-'+slot));
    assert.ok(school.command('check'));
    assert.deepEqual(screen.save.practice,lessons.slice(0,index+1).map(l=>l.id));
    assert.equal(screen.save.history.length,0);
    assert.equal(screen.save.stars,2);
    assert.equal(screen.save.finish,'classic');
    state=screen.save;
  }
  return state;
}

function prepare(state,venue,deck,stake){
  const {screen,visit,follow}=controls(state);
  const rematch=beaten(state,venue);
  assert.equal(venueDecks(state,venue).length,rematch?6:3);
  if(!rematch){
    if(venue.site){
      assert.ok(!unlocked(state,venue));
      follow('dawn',venue.site);
      assert.equal(screen.view,'site');
      assert.ok(screen.html.includes('Souvenir obtenu · '+venue.site.souvenir));
      assert.ok(screen.save.discoveries.includes(venue.site.id));
      assert.equal(tracked(state).place,venue);
    }
    follow('dawn',venue);
  }else visit(venue);
  assert.ok(unlocked(state,venue));
  state.deck=deck;
  const round=state.history.length;
  const ticket={id:'city-'+venue.index+'-'+deck,stake,round,resultId:'season-'+round,revision:circuitRevision(state)};
  assert.ok(canPlay(state,cityEntry(ticket.id),ticket));
  assert.ok(!canPlay(state,cityEntry(ticket.id),{...ticket,stake:stake?0:1}));
  return ticket;
}

async function duel(inputs,core,options,state,ticket,plan){
  const prior=encodeCircuit(state);
  const suspended=await play(inputs,core,state,ticket,plan,'suspend');
  assert.equal(encodeCircuit(state),prior);
  const bundle=readTransfer(encodeTransfer(suspended.text,{circuit:state}));
  assert.equal(bundle.kind,'city');
  assert.deepEqual(bundle.saved.campaign,ticket);
  assert.equal(resolveDuelSave(bundle.saved,null,null,bundle.circuit).mission,cityEntry(ticket.id));
  await verifyTransfer(bundle,inputs.resources,options);
  assert.equal(encodeCircuit(bundle.circuit),prior);
  // Only NativeDuelGame.onGameOver advances this ledger through settle().
  const result=await play(inputs,core,bundle.circuit,bundle.saved.campaign,plan,'win',bundle.saved);
  assert.deepEqual(result.field,suspended.field);
  assert.deepEqual(result.before,suspended.before);
  assert.throws(()=>resolveDuelSave(bundle.saved,null,null,bundle.circuit));
  return {result,next:reload(bundle.circuit),replayed:bundle.saved.record.steps.length};
}

function tower(state,ready){
  const {screen,transit}=controls(state);
  assert.equal(dawnAvailable(state),ready);
  assert.ok(transit.menu().includes('site-summit'));
  assert.ok(transit.command('site-summit'));
  assert.equal(screen.view,'site');
  assert.deepEqual(state.spot,gate(summit));
  assert.equal(screen.html.includes('dawn-start'),ready);
  if(!ready)assert.ok(screen.html.includes('0/4'));
  return reload(state);
}

function ending(state){
  const {screen,journal,node}=controls(state);
  assert.deepEqual(state.spot,gate(summit));
  assert.ok(journal.command('dawn-start','site'));
  const titles=[];
  for(const scene of dawnScenes){
    assert.equal(screen.view,'dawn');
    assert.equal(node('h2').textContent,scene.title);
    assert.equal(node('p').textContent,scene.text);
    assert.ok(!state.dawn);
    titles.push(node('h2').textContent);
    assert.ok(journal.command('dawn-next','dawn',()=>{}));
  }
  assert.equal(screen.view,'morning');
  assert.equal(screen.save.dawn,true);
  const final=screen.save;
  const replay=controls(final);
  assert.ok(replay.journal.command('trails'));
  assert.ok(replay.screen.html.includes('6/8 parcours terminés'));
  assert.ok(replay.journal.command('dawn-replay','trails'));
  assert.equal(replay.screen.view,'dawn');
  assert.ok(replay.journal.command('dawn-skip','dawn'));
  assert.equal(replay.screen.view,'trails');
  assert.deepEqual(final,state);
  return {final,titles};
}

export async function auditStarSeason(){
  let state=freshCircuit();
  state.intro=true;
  state=await practice(state);
  const inputs=await loadNativeAuditInputs();
  const {resources,coreModule,initializer}=inputs;
  const core=await coreModule.default({...initializer,sync:true});
  const options={native:true,format:'TCG',...createTcgFormatPolicy(resources),
    isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s)};
  const rows=[],films=[],finishes=new Set();
  for(const [index,planIndex,stake,seed] of season){
    const venue=allVenues[index],plan=[...plans[planIndex],seed];
    const [deck,type,target]=plan;
    const ticket=prepare(state,venue,deck,stake);
    const {result,next,replayed}=await duel(inputs,core,options,reload(state),ticket,plan);
    const {winner,reason,facts,summary,steps}=result;
    const newFinish=!finishes.has(deck);
    finishes.add(deck);
    assert.equal(next.stars,state.stars+stake);
    assert.equal(next.lastGain,stake);
    assert.equal(next.restarts,0);
    assert.equal(next.finish,newFinish?deck:state.finish);
    assert.equal(summary.includes(techniques[deck].finish),newFinish);
    assert.equal(facts[techniques[deck].stat],1);
    assert.equal(next.history.at(-1).signature,1);
    assert.equal(next.history.length,rows.length+1);
    assert.deepEqual(next.history.slice(0,-1),state.history);
    assert.deepEqual(next.practice,state.practice);
    assert.deepEqual(next.discoveries,state.discoveries);
    assert.deepEqual(next.spot,gate(venue));
    assert.deepEqual(next.fragments,[0,1,2,3,4,5].slice(0,rows.length+1));
    assert.equal(unlocked(next,venues[6]),rows.length>=5);
    assert.equal(next.semi,rows.length>=6);
    assert.equal(unlocked(next,venues[7]),next.semi);
    assert.equal(next.champion,rows.length>=7);
    assert.equal(accessible(gate(summit),next.champion),next.champion);
    assert.equal(dawnAvailable(next),rows.length>=11);
    assert.ok(beaten(next,venue));
    if(venue.site)assert.ok(souvenirReply(next,venues[venue.friend]).includes(venue.title));
    for(const [id] of allLoadouts)assert.equal(hasFinish(next,id),finishes.has(id));
    films.unshift({venue,deck,summary,round:next.history.length,stars:next.stars,gain:stake,
      badges:Array(6).fill(false),
      finish:next.finish,legacy:false,fragments:next.fragments.length,semi:next.semi,champion:next.champion});
    assert.deepEqual(ceremonyArchive(next),films);
    rows.push({id:ticket.id,venue:venue.title,opponent:venue.opponent.opponentName,type,target,seed,
      first:cityEntry(ticket.id).firstPlayerId,stake,stars:next.stars,fragments:next.fragments.length,
      winner,reason,turns:facts.turnCount,playerLP:facts.playerLP,steps:steps.length,replayed,
      award:newFinish?techniques[deck].finish:null,summary});
    state=index===7?tower(next,false):next;
  }
  const {final:champion,titles}=ending(tower(state,true));
  const final=auditValleyProgress(await auditStarValley(),champion);
  const {journal,screen}=controls(final);
  assert.ok(journal.command('trails'));
  assert.ok(screen.html.includes('7/8 parcours terminés'));
  assert.deepEqual(ceremonyArchive(final),films);
  const trails=itinerary(final).map(({id,count,total})=>({id,count,total}));
  assert.ok(trails.every(t=>t.count===(t.id==='stones'?0:t.total)));
  return {engine:'ocgcore-wasm',rows,finishes:[...finishes],trails,titles,circuit:JSON.parse(encodeCircuit(final))};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await auditStarSeason(),null,2));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {allVenues,venues,loadouts,allLoadouts,outposts,rematchDecks,techniques,beaten,unlocked,souvenirReply,
  displays,valleyVenues,distance,changePassage,passagePhase,passages,
  ceremonyArchive,cityEntry,venueDecks,hasFinish,settle,canPlay,circuitRevision,freshCircuit,gate,readCircuit,encodeCircuit}
  from '../src/content/StarCircuit.js';
import {createCampaignDuelTracker} from '../src/content/CampaignDuelTracker.js';
import {createCeremony} from '../src/ui/StarCityCeremony.js';
import {localGoal,radarZone,radar,atlas} from '../src/ui/StarAtlas.js';
import {terraces,streetSegment,schools,docks} from '../src/content/StarWalkways.js';
import {degrees,valleys,aqueduct} from '../src/content/StarValley.js';
import {railStops,summit} from '../src/content/StarTransit.js';
import {planJourney} from '../src/content/StarJourney.js';
import {directions,previewGoal,previewStops,destinationMenu} from '../src/ui/StarDirections.js';
import {stores} from '../src/ui/StarStores.js';
import {waterways} from '../src/ui/StarWaterways.js';
import {islandClues,islandNote,portLines,stub,notice} from '../src/ui/BayTicket.js';
import {wonCircuit,auditMeetings} from '../scripts/audit-star-meetings.mjs';
import {periods,meetingPeriod,meetings,collected,recordMeeting,streetMatch,combatPreview} from '../src/content/StarMeetings.js';

const ticket=(s,v,deck=loadouts[0][0],stake=v.index>=6||s.semi?0:1)=>({
  id:'city-'+v.index+'-'+deck,resultId:'r'+s.history.length,stake,round:s.history.length,revision:circuitRevision(s)
});
const read=s=>readCircuit(encodeCircuit(s));

test('the night ticket needs both Duels and the manifest, without changing either Duel ledger',()=>{
  const c=freshCircuit(),voyage={found:[],letters:{}},west=outposts[0];
  const proof=()=>islandClues(voyage,1);
  assert.equal(passagePhase(c),0);
  assert.equal(portLines(c),'');
  assert.equal(changePassage(c,'accept'),false);
  assert.equal(changePassage(null,'accept'),false);
  for(const passage of [...passages,'unlisted',null,false,1,{}]){
    assert.equal(readCircuit(JSON.stringify({...JSON.parse(encodeCircuit(c)),passage})),null);
  }
  c.discoveries.push('harbour');
  assert.ok(settle(c,ticket(c,west),'opponent'));
  assert.equal(changePassage(c,'accept'),false);
  assert.ok(settle(c,ticket(c,west),'player'));
  const before=encodeCircuit(c),revision=circuitRevision(c);
  const next=cityEntry('city-0-tribute-investment'),suspended=ticket(c,venues[0]);
  assert.equal(changePassage(c,'amber',proof()),false);
  assert.equal(changePassage(c,'finish'),false);
  assert.equal(changePassage(c,'accept'),true);
  assert.equal(changePassage(c,'accept'),false);
  assert.equal(changePassage(c,'finish'),false);
  assert.equal(passagePhase(read(c)),1);
  assert.match(islandNote(1,proof()),/manifeste/);
  assert.equal(changePassage(c,'amber',proof()),false);
  voyage.found.push('memory-0');
  assert.equal(changePassage(c,'tide',islandClues(voyage,0)),false);
  for(const [i,choice] of ['amber','tide'].entries()){
    const local=read(c);
    assert.equal(changePassage(local,choice,proof()),true);
    assert.equal(passagePhase(read(local)),2+i);
    assert.equal(changePassage(local,'amber',proof()),false);
    assert.equal(changePassage(local,'tide',proof()),false);
    assert.equal(changePassage(local,'finish'),true);
    assert.equal(changePassage(local,'finish'),false);
    const saved=read(local);
    const n=passagePhase(saved);
    assert.equal(n,4+i);
    assert.ok(stub(n).includes('Passage rétabli'));
    assert.match(notice(saved,(k,name)=>name),/3\/3/);
    assert.ok(portLines(saved)&&islandNote(n,proof()));
    assert.equal(circuitRevision(saved),revision);
    assert.ok(canPlay(saved,next,suspended));
    delete saved.passage;
    assert.equal(encodeCircuit(saved),before);
  }
  assert.deepEqual(voyage,{found:['memory-0'],letters:{}});
});

for(const v of outposts)test('exhibition · '+v.title,()=>{
  const s=freshCircuit(), friend=venues[v.friend];
  s.spot=gate(v);
  assert.equal(unlocked(s,v),false);
  assert.equal(souvenirReply(s,friend),'');
  const duel=ticket(s,v);
  assert.equal(canPlay(s,cityEntry(duel.id),duel),false);
  assert.equal(settle(s,duel,'player'),null);
  s.discoveries.push(v.site.id);
  assert.ok(unlocked(s,v));
  const reply=souvenirReply(s,friend);
  assert.ok(reply.includes(v.reply));
  for(const other of outposts.filter(w=>w!==v)){
    assert.equal(souvenirReply(s,venues[other.friend]),'');
    assert.equal(unlocked(s,other),false);
  }
  assert.equal(settle(s,{...duel,stake:1},'player'),null);
  for(const result of ['opponent','draw','player']){
    assert.ok(settle(s,ticket(s,v),result));
    assert.equal(beaten(s,v),result==='player');
    assert.equal(s.lastGain,0);
    assert.deepEqual(read(s),s);
    assert.equal(s.stars,2);
    assert.deepEqual(s.fragments,[]);
    assert.ok(!s.semi&&!s.champion);
  }
  assert.notEqual(souvenirReply(s,friend),reply);
  const films=ceremonyArchive(s);
  assert.equal(films.length,1);
  assert.equal(films[0].gain,0);
  assert.equal(read({...s,discoveries:[]}),null);
  assert.equal(read({...s,history:[{...s.history[0],stake:1}]}),null);
});

for (const [deck,type] of rematchDecks)test('revanche · '+type,()=>{
  const s=freshCircuit(),v=venues[1];
  assert.equal(venueDecks(s,v),loadouts);
  assert.equal(settle(s,ticket(s,v,deck),'player'),null);
  assert.ok(settle(s,ticket(s,v),'draw'));
  assert.ok(settle(s,ticket(s,v),'opponent'));
  assert.equal(venueDecks(s,v),loadouts);
  assert.ok(settle(s,ticket(s,v),'player'));
  assert.equal(venueDecks(s,v),allLoadouts);
  const t=ticket(s,v,deck),tracker=createCampaignDuelTracker(t.resultId);
  assert.equal(settle(s,ticket(s,venues[0],deck),'player'),null);
  const event={type:'summon',summonType:type==='Lien'?'link':type.toLowerCase(),target:'player',card:{uid:'player-1',turnSummoned:1}};
  tracker.recordAnimation({...event,target:'opponent'});
  assert.equal(tracker.snapshot({})[techniques[deck].stat],0);
  tracker.recordAnimation(event);
  tracker.recordAnimation(structuredClone(event));
  const facts=tracker.snapshot({});
  assert.equal(facts[techniques[deck].stat],1);
  for(const result of ['draw','opponent']){
    const copy=read(s);
    assert.ok(settle(copy,t,result,facts));
    assert.ok(!hasFinish(copy,deck));
  }
  const stale=read(s);
  assert.ok(settle(stale,t,'player',{...facts,resultId:'stale'}));
  assert.ok(!hasFinish(stale,deck));
  assert.ok(settle(s,t,'player',facts).includes(techniques[deck].finish));
  assert.equal(s.finish,deck);
  s.deck=deck;
  assert.deepEqual(read(s),s);
  const tampered=structuredClone(s);
  tampered.history[2].winner='draw';
  assert.equal(read(tampered),null);
  tampered.history=s.history.map(row=>({...row}));
  tampered.history.at(-1).finish='classic';
  assert.equal(read(tampered),null);
});

test('historic ceremonies recover capped awards, changed finishes and re-entry without changing the ledger',()=>{
  const s=freshCircuit(),v=venues[0];
  const a=ticket(s,v,'three-dragons');
  settle(s,a,'player',{resultId:a.resultId,fusionSummons:1});
  s.finish='classic';
  for(let i=0;i<5;i++)settle(s,ticket(s,v),'player');
  assert.equal(s.stars,8);
  s.finish='three-dragons';
  settle(s,ticket(s,v),'player');
  settle(s,ticket(s,v,undefined,2),'player');
  settle(s,ticket(s,v,undefined,2),'player');
  assert.equal(s.stars,10);
  while(!s.restarts)settle(s,ticket(s,v,undefined,2),'opponent');
  assert.equal(s.stars,2);
  const before=encodeCircuit(s);
  const films=ceremonyArchive(s);
  assert.equal(encodeCircuit(s),before);
  assert.equal(films.length,9);
  assert.deepEqual(films.map(m=>m.gain),[0,1,1,1,1,1,1,1,1]);
  assert.deepEqual(films.map(m=>m.stars),[10,10,9,8,7,6,5,4,3]);
  assert.deepEqual(films.map(m=>m.finish==='classic'),[false,false,false,true,true,true,true,true,false]);
  assert.deepEqual(ceremonyArchive(read(s)),films);
  const old=structuredClone(s);
  old.history.forEach(row=>delete row.finish);
  assert.equal(circuitRevision(read(old)),circuitRevision(old));
  assert.ok(ceremonyArchive(read(old)).every(m=>m.legacy));
  const broken=structuredClone(s);
  broken.history.at(-1).finish='classic';
  assert.equal(read(broken),null);
});

test('glove, wrist and all seven emblems switch for an archive projection, then restore live state',()=>{
  const s=freshCircuit(),scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone();
  const g={box:new T.BoxGeometry(),star:new T.SphereGeometry(1),orb:new T.SphereGeometry(1)};
  const {update,slots,glove,wearable}=createCeremony(g,s,scene);
  const lit=()=>slots.filter(({slot})=>slot.material.isMeshBasicMaterial).length;
  const colors=new Set();
  for(const [finish] of [['classic'],...allLoadouts]){
    const memory={finish,stars:9,gain:2};
    update('film',{...venues[0],memory},2.4,2.4,false,eye,aim,1.5);
    assert.equal(lit(),9);
    assert.equal(slots.filter(({slot})=>slot.position.z>.34).length,2);
    for(const obj of [glove,wearable]){
      colors.add(obj.children[0].material.color.getHex());
      const shown=obj.children.filter(m=>m.visible&&m.name);
      assert.ok(shown.length&&shown.every(m=>m.name===finish));
    }
    update('walk',null,7,7,false,eye,aim,1.5);
    assert.equal(lit(),2);
    assert.equal(s.finish,'classic');
  }
  assert.equal(colors.size,7);
});

test('twelve venues and two piers are visible on the atlas, the walking goal follows the local quest',()=>{
  const s=freshCircuit();
  assert.equal(allVenues.length,12);
  assert.equal(new Set(allVenues.map(v=>v.opponent.opponentName)).size,12);
  assert.ok(!atlas(s).includes('undefined'));
  for(const v of terraces){
    s.spot=gate(v);
    assert.equal(radarZone(s.spot),v.x);
    assert.equal(localGoal(s),v);
    assert.ok(!radar(s).includes('NaN'));
    for(const q of outposts.filter(x=>x.district===v.district)){
      s.spot=gate(q);
      assert.equal(localGoal(s),q.site);
      s.discoveries.push(q.site.id);
      assert.equal(localGoal(s),q);
      settle(s,ticket(s,q),'player');
    }
    assert.equal(localGoal(s).kind,'station');
  }
});

test('the destination list separates unlocked valley Duels, course menus and the champion tower',()=>{
  const state=freshCircuit(),base=previewStops(state,stores);
  assert.equal(base.length,48);
  assert.equal(planJourney(state,summit,'train'),null);
  assert.equal(previewGoal(base,null,valleyVenues[1]),valleys[1]);
  state.seals=degrees;
  state.champion=true;
  const stops=previewStops(state,stores);
  assert.equal(stops.length,55);
  assert.equal(new Set(stops.map(v=>v.title)).size,stops.length);
  assert.ok(stops.includes(summit));
  for(const arena of valleyVenues){
    assert.equal(previewGoal(stops,null,arena),arena);
    assert.deepEqual(gate(arena),gate(arena.valley));
  }
  const course={...schools[1],combos:true};
  const goal=previewGoal(stops,{kind:'embark',next:course},venues[0]);
  assert.equal(goal,course);
  const menu=destinationMenu(stops,planJourney(state,goal,'foot'),true);
  assert.match(menu,/selected>Cour de l’Extra Deck/);
  assert.equal(menu.match(/ selected>/g).length,1);
  assert.equal(menu.match(/<option /g).length,stops.length);
  assert.equal(previewGoal(stops,{kind:'boarding',to:4},venues[0]),railStops[4].station);
  assert.equal(previewGoal(stops,{kind:'embark',to:docks[1]},venues[0]),docks[1]);
});

test('each preview draws only walkable legs and reaches the selected interaction point after at most one ride',()=>{
  const state={...freshCircuit(),seals:degrees,champion:true};
  const stops=previewStops(state,stores);
  let routes=0;
  for(const spot of [state.spot,gate(aqueduct),gate(docks[0]),gate(railStops[3].station),gate(summit)]){
    state.spot=spot;
    const before=encodeCircuit(state);
    for(const mode of ['foot','train','sea'])for(const v of stops){
      const route=planJourney(state,v,mode);
      assert.ok(route,v.title);
      assert.deepEqual(route.end,gate(v));
      const {walks,ride}=route;
      if(ride){
        assert.equal(route.mode,mode);
        const after={...state,spot:gate(ride.end)};
        const final=planJourney(after,v,mode);
        assert.equal(final.mode,'foot');
        if(final.metres)assert.deepEqual(final.walks[0],walks.at(-1));
      }
      let total=0;
      for(const leg of walks)for(let i=1;i<leg.length;i++){
        assert.ok(streetSegment(leg[i-1],leg[i],true));
        total+=distance(leg[i-1],leg[i]);
      }
      assert.ok(Math.abs(total-route.metres)<1e-8);
      assert.doesNotMatch(directions(route),/NaN|undefined/);
      routes++;
    }
    assert.equal(encodeCircuit(state),before);
  }
  assert.equal(routes,825);
});

test('both valley approaches use the appropriate pier and avoid a second connection through the gates',()=>{
  for(const [field,side] of [[valleys[2],1],[valleys[3],2]]){
    const state=freshCircuit(),from=docks[0],to=docks[side];
    state.spot=gate(from);
    const trip=planJourney(state,field,'sea');
    assert.equal(trip.ride.start,from);
    assert.equal(trip.ride.end,to);
    assert.equal(trip.ride.seconds,8);
    assert.equal(planJourney(state,field,'sea',true).ride.seconds,2);
    const log=[];
    const ferry=waterways({state,has3D:()=>true,show:view=>log.push(view),save(){},face(){},
      travel:v=>log.push(v),button:id=>id,layer:{querySelector:()=>({})}});
    assert.ok(ferry.route(field,trip.ride.start,trip.ride.end));
    ferry.tick(trip.ride.seconds);
    assert.deepEqual(log,['crossing',field]);
    assert.deepEqual(state.spot,gate(to));
    assert.deepEqual(planJourney(state,field,'sea').walks,trip.walks);
    state.spot={x:Math.sign(field.x)*54,z:3.4};
    assert.equal(planJourney(state,field,'train').mode,'foot');
    state.spot.z=3.39;
    for(const mode of ['train','sea']){
      const route=planJourney(state,field,mode);
      assert.equal(route.mode,'foot');
      assert.match(directions(route),/Vallée/);
    }
    state.spot=gate(field);
    assert.equal(planJourney(state,displays[5],'sea').ride.start,to);
  }
});

test('the planned monorail uses the correct side, includes station access and does not backtrack',()=>{
  const state=freshCircuit(),entry=railStops[0].station;
  for(const field of valleys){
    const route=planJourney(state,field,'train');
    assert.equal(route.ride.end,railStops[field.x<0?3:4].station);
    assert.equal(route.ride.start,entry);
    assert.equal(route.walks.length,2);
    assert.deepEqual(route.walks[0].at(-1),gate(entry));
    assert.equal(route.ride.seconds,6);
    assert.equal(planJourney(state,field,'train',true).ride.seconds,2);
    assert.match(atlas(state,route),/data-route="train"/);
    assert.equal(previewGoal(previewStops(state,stores),{kind:'boarding',next:field},venues[0]),field);
  }
  state.spot=gate(entry);
  assert.equal(planJourney(state,valleys[0],'train').walks.length,1);
  assert.equal(directions(planJourney(state,entry,'train')),'Sur place');
  state.spot=gate(aqueduct);
  const direct=planJourney(state,railStops[3].station,'train');
  assert.equal(direct.mode,'foot');
  assert.match(directions(direct),/détour/);
  assert.match(directions(direct,false),/Visite directe/);
});

test('both ticket punches reunite only at the end of the chosen crossing',async()=>{
  const {baySignal}=await import('../src/ui/BaySignal.js');
  for(const island of [false,true])for(const reduced of [false,true])for(const route of [2,3]){
    const scene=new T.Scene(),signal=baySignal(scene,{island,reduced,eco:reduced});
    signal.draw(0,0,true);
    signal.draw(1,1,false);
    assert.equal(scene.children.length,0);
    signal.draw(1,1,true);
    const group=scene.children[0];
    const [post,light]=group.children;
    assert.equal(group.children.length,2);
    const u=post.material.uniforms;
    assert.equal(light.material.uniforms,u);
    assert.equal(u.joinLight.value,0);
    assert.ok(u.tint.value.x>u.tint.value.z);
    const gold=u.tint.value.clone();
    signal.draw(route,2,true);
    assert.equal(u.phase.value,route);
    assert.equal(u.tint.value.x>u.tint.value.z,route===2);
    assert.ok(!gold.equals(u.tint.value));
    const tint=u.tint.value.clone();
    signal.draw(route+2,3,true);
    assert.equal(u.joinLight.value,reduced?1:0);
    signal.draw(route+2,3.55,true);
    assert.ok(reduced?u.joinLight.value===1:Math.abs(u.joinLight.value-.5)<.001);
    signal.draw(route+2,5,true);
    assert.equal(u.time.value,reduced?0:5);
    assert.equal(u.joinLight.value,1);
    assert.ok(tint.equals(u.tint.value));
    signal.draw(route+2,6,false);
    assert.ok(!group.visible);
    signal.draw(0,7,true);
    assert.ok(!group.visible);
    signal.draw(route+2,8,true);
    assert.ok(group.visible);
    assert.equal(u.joinLight.value,1);
    let disposed=0;
    for(const obj of [post,light])for(const resource of [obj.geometry,obj.material]){
      resource.addEventListener('dispose',()=>disposed++);
    }
    signal.dispose();
    signal.dispose();
    assert.equal(disposed,4);
    assert.equal(scene.children.length,0);
  }
});

test('both landings keep the walkway clear, with low lights following both sides of the actual course',async()=>{
  const {baySignal}=await import('../src/ui/BaySignal.js');
  const {sailingPose,westBerth}=await import('../src/ui/BayLink.js');
  for(const island of [false,true])for(const eco of [false,true]){
    const scene=new T.Scene(),signal=baySignal(scene,{island,eco,reduced:false});
    signal.draw(5,2,true);
    const group=scene.children[0],origin=group.position;
    assert.equal(origin.x,island?0:westBerth.x);
    const [post,light]=group.children;
    assert.ok((post.geometry.index.count+light.geometry.index.count)/3<(eco?1600:2700));
    const {position,finish}=post.geometry.attributes;
    const halves=new Set();
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),axis=Math.abs(x)-(island?2.28:3.48);
      assert.ok(island?Math.hypot(axis,z)<.54:origin.z+z>53.35);
      if(finish.getW(i)>=4){
        halves.add([Math.sign(x),Math.sign(z),finish.getW(i)].join('/'));
        if(Math.abs(axis)>.01)assert.equal(axis<0,finish.getW(i)===4);
      }
    }
    assert.equal(halves.size,8);
    const marks=light.geometry.attributes,edges=new Set();
    for(let i=0;i<marks.position.count;i+=4){
      if(marks.light.getX(i)!==3)continue;
      const step=marks.light.getZ(i);
      let lo=0,hi=1;
      for(let j=0;j<20;j++){
        const mid=(lo+hi)/2;
        if(sailingPose(island,mid).progress<step)lo=mid;
        else hi=mid;
      }
      const pose=sailingPose(island,hi);
      const x=marks.position.getX(i)+origin.x-pose.x,z=marks.position.getZ(i)+origin.z-pose.z;
      const along=x*Math.sin(pose.yaw)+z*Math.cos(pose.yaw);
      const across=x*Math.cos(pose.yaw)-z*Math.sin(pose.yaw);
      assert.ok(Math.abs(along)<.001);
      assert.ok(Math.abs(across)>(island?1.1:2));
      if(step===0||step===1)edges.add(step+'/'+Math.sign(across));
    }
    assert.equal(edges.size,4);
    signal.dispose();
  }
});
test('all street appointments require the original venue victory, including in an imported save',()=>{
  const s=freshCircuit(),complete=wonCircuit(),prior=circuitRevision(complete);
  const city=JSON.parse(encodeCircuit(complete));
  assert.equal(Object.hasOwn(city,'sparring'),false);
  for(const sparring of [false,'1',[-1],[12],[1.2],['2'],[1,2,1],Array.from({length:13},(_,i)=>i)]){
    assert.equal(readCircuit(JSON.stringify({...city,sparring})),null);
  }
  assert.deepEqual(meetings(s,'day'),[]);
  assert.deepEqual(meetings(complete,'other'),[]);
  assert.equal(read({...s,sparring:[0]}),null);
  assert.ok(settle(s,ticket(s,venues[0]),'opponent'));
  assert.deepEqual(meetings(s,'day'),[]);
  assert.equal(read({...s,sparring:[0]}),null);
  assert.ok(settle(s,ticket(s,venues[0]),'player'));
  assert.deepEqual(meetings(s,'night').map(p=>p.index),[0]);
  assert.equal(read({...s,sparring:[0,1]}),null);
  assert.deepEqual(read({...s,sparring:[0]}).sparring,[0]);
  for(const period of periods){
    const schedule=meetings(complete,period);
    assert.equal(schedule.length,12);
    assert.equal(new Set(schedule.map(p=>JSON.stringify(gate(p)))).size,12);
    assert.deepEqual(schedule.map(v=>v.venue),allVenues);
    for(const entry of schedule){
      assert.equal(entry.period,period);
      assert.equal(entry.title,entry.venue.opponent.opponentName);
    }
  }
  const place=meetings(complete,'day')[9];
  const m=streetMatch(9),result=combatPreview(m,1).result;
  const duel={attacker:m.attacker,defender:m.defenders[1],field:m.field,result};
  assert.equal(recordMeeting(s,place,duel),false);
  assert.equal(recordMeeting(complete,{...place},duel),false);
  for(const wrong of [{result:null},{attacker:m.defenders[0]},{field:null},{defender:m.defenders[0]},
    {result:{...result,defenderDamage:200}}]){
    assert.equal(recordMeeting(complete,place,{...duel,...wrong}),false);
  }
  assert.equal(collected(complete,9),false);
  assert.equal(recordMeeting(complete,place,duel),true);
  assert.equal(recordMeeting(complete,meetings(complete,'rain')[9],duel),true);
  assert.deepEqual(read(complete).sparring,[9]);
  assert.equal(circuitRevision(read(complete)),prior);
});

test('street appointments move with daylight and all take shelter in the rain',()=>{
  for(const [t,h] of [[0,'day'],[.377,'day'],[.378,'sunset'],[.739,'sunset'],[.74,'night'],[1,'night']]){
    assert.equal(meetingPeriod(t,'clear'),h);
    assert.equal(meetingPeriod(t,'rain'),'rain');
  }
  const s=wonCircuit();
  for(let i=0;i<12;i++){
    assert.equal(new Set(periods.slice(0,3).map(id=>meetings(s,id)[i].quarter)).size>=2,true);
  }
});

test('street appointments neither hide nearby stops nor lose priority at their own interaction point',()=>{
  const s=wonCircuit();
  for(const period of periods){
    const visits=meetings(s,period);
    const stops=previewStops(s,stores,visits);
    for(const visit of visits){
      const spot=gate(visit),gap=distance(spot,visit);
      assert.ok(gap<3.15);
      for(const other of stops){
        if(other===visit)continue;
        assert.ok(distance(spot,other)>gap,`${period} · ${other.title} hides ${visit.title}`);
        const at=gate(other);
        assert.ok(distance(at,visit)>distance(at,other),`${period} · ${visit.title} hides ${other.title}`);
      }
    }
  }
});

test('both attack targets at every street appointment agree with the WASM Duel, even when the cards have the same name',async()=>{
  const report=await auditMeetings();
  assert.equal(Object.values(report.routes).reduce((a,b)=>a+b),3024);
  assert.deepEqual([report.posts,report.cards,report.activations,report.signatures,report.rows.length],[48,22,22,12,24]);
  assert.deepEqual(report.rows.filter(r=>r.index===9).map(r=>[r.defender,r.facing,r.won,r.attackerDestroyed]),
    [['91152256','defense',false,false],['91152256','attack',true,true]]);
});

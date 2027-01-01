import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { resolveObjectURL } from 'node:buffer';
import { PerspectiveCamera, Vector3 } from 'three';
import { allVenues, cityEntry,duelSites,tournamentVenues,airSites } from '../src/content/StarCircuit.js';
import { valleys } from '../src/content/StarValley.js';
import { islands, posts } from '../src/content/BeaconStory.js';
import {
  venueShot, islandShot, photograph, rememberVenue, showVenue, clearVenue,
  trackExhibit, awaitExhibits,scoreRole,scoreStrike
} from '../src/ui/CampaignTable.js';

function board(t){
  const values=new Map();
  const field={
    dataset:{},
    style:{setProperty:(name,value)=>values.set(name,value),removeProperty:name=>values.delete(name)},
    get url(){return values.get('--duel-venue')?.match(/^url\("(blob:[^"]+)"\)$/)?.[1];}
  };
  t.after(()=>clearVenue(field));
  return field;
}

const city=index=>cityEntry('city-'+index+'-tribute-investment');
const picture=name=>new Blob([name],{type:'image/jpeg'});
const stage=blob=>({venuePhoto:()=>Promise.resolve(blob)});

test('the city, islands and valley sites project inside the same 16:10 camera frustum',()=>{
  const camera=new PerspectiveCamera(52,1.6,.1,80);
  const aim=new Vector3(),point=new Vector3(),unique=new Set();
  for(const item of [...allVenues,...posts]){
    if(item.kind==='duel')islandShot(islands[item.region],item,camera.position,aim);
    else venueShot(item.index,camera.position,aim);
    assert.ok(camera.position.y>aim.y&&aim.y>0);
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
    point.set(item.x,1.42,item.z).project(camera);
    assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1,item.id);
    unique.add(camera.position.toArray().join(','));
  }
  const angles=new Set();
  for(const [i,place] of valleys.entries()){
    venueShot(12+i,camera.position,aim);
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
    point.set(place.x,6,place.z).project(camera);
    assert.ok(Math.abs(point.x)<.12&&point.y>.2&&point.y<.65&&Math.abs(point.z)<1,place.title);
    unique.add(camera.position.toArray().join(','));
    angles.add(camera.rotation.y.toFixed(3));
  }
  assert.equal(angles.size,6);
  assert.equal(unique.size,30);
});

test('the backing buffer respects texture limits, keeps its exact aspect and is read before the stage leaves',async()=>{
  for(const [maxTextureSize,width] of [[4096,1536],[1024,1024],[1023,1016]]){
    const order=[];
    let encode;
    const canvas={toBlob(done,format,quality){order.push([format,quality]);encode=done;}};
    const renderer={
      capabilities:{maxTextureSize},getContext:()=>({isContextLost:()=>false}),
      setPixelRatio:ratio=>order.push(['ratio',ratio]),
      setSize:(w,h,style)=>order.push(['size',w,h,style])
    };
    const camera=new PerspectiveCamera(65,.6);
    const task=photograph(canvas,renderer,camera,()=>{
      order.push(['paint',camera.fov,camera.aspect]);
      assert.ok(Math.abs(camera.projectionMatrix.elements[5]/camera.projectionMatrix.elements[0]-1.6)<1e-10);
    });
    assert.deepEqual(order,[['ratio',1],['size',width,width*5/8,false],['paint',52,1.6],['image/jpeg',.91]]);
    const blob=picture('test');
    encode(blob);
    assert.equal(await task,blob);
  }
});

test('no blank capture is exported if the GPU is lost before or during a render',async()=>{
  for(const before of [true,false]){
    let lost=before,renders=0;
    const renderer={
      getContext:()=>({isContextLost:()=>lost}),capabilities:{maxTextureSize:2048},
      setPixelRatio(){},setSize(){}
    };
    const canvas={toBlob:done=>done(picture('blank'))};
    const result=await photograph(canvas,renderer,new PerspectiveCamera(),()=>{lost=true;renders++;});
    assert.equal(result,null);
    assert.equal(renders,before?0:1);
  }
});

test('successive Duels release exactly their own Blob URL, then leave the free-play board clean',async t=>{
  const field=board(t),created=t.mock.method(URL,'createObjectURL'),revoked=t.mock.method(URL,'revokeObjectURL');
  const ids=[];
  for(const [mission,site] of [[city(2),'centre'],[city(8),'harbour'],[city(10),'garden'],[city(12),'valley'],[posts[0],'coast']]){
    const photo=picture(mission.id);
    rememberVenue(mission.id,stage(photo));
    await showVenue(field,mission);
    assert.equal(field.dataset.campaignSite,site);
    assert.ok(field.url);
    assert.equal(await resolveObjectURL(field.url).text(),mission.id);
    for(const id of ids)assert.equal(resolveObjectURL(id),undefined);
    ids.push(field.url);
  }
  await showVenue(field,null);
  clearVenue(field);
  assert.equal(field.url,undefined);
  assert.deepEqual(field.dataset,{});
  assert.equal(created.mock.callCount(),5);
  assert.deepEqual(revoked.mock.calls.map(c=>c.arguments[0]),ids);
  assert.ok(ids.every(id=>!resolveObjectURL(id)));
});

test('leaving, reopening the same encounter and switching to the islands all invalidate late encodes',async t=>{
  const field=board(t),mission=city(10),created=t.mock.method(URL,'createObjectURL');
  for(const next of [null,mission,posts[1]]){
    let finish;
    rememberVenue(mission.id,stage(new Promise(done=>{finish=done;})));
    const first=showVenue(field,mission);
    if(next){
      rememberVenue(next.id,stage(picture('next')));
      await showVenue(field,next);
    }else clearVenue(field);
    const current=field.url;
    finish(picture('late'));
    await first;
    assert.equal(field.url,current);
    if(next)assert.equal(await resolveObjectURL(current).text(),'next');
    else assert.deepEqual(field.dataset,{});
  }
  assert.equal(created.mock.callCount(),2);
});

test('a replaced board loses its old URL and site without reusing the previous image',async t=>{
  const previous=board(t),next=board(t),mission=city(1);
  rememberVenue(mission.id,stage(picture('old')));
  await showVenue(previous,mission);
  const url=previous.url;
  await showVenue(next,mission);
  assert.equal(resolveObjectURL(url),undefined);
  assert.equal(previous.url,undefined);
  assert.deepEqual(previous.dataset,{});
  assert.equal(next.url,undefined);
  assert.equal(next.dataset.campaignSite,'centre');
});

test('only the single matching local image is used, even after errors or a transfer',async t=>{
  const field=board(t),mission=city(8),created=t.mock.method(URL,'createObjectURL');
  rememberVenue(city(9).id,stage(picture('wrong venue')));
  await showVenue(field,mission);
  rememberVenue(mission.id,stage(picture('cancelled')));
  clearVenue(field);
  await showVenue(field,{...mission,url:'https://invalid.local/ignored',photo:picture('transfer')});
  for(const venuePhoto of [()=>null,()=>{throw Error('disabled');},async()=>{throw Error('lost');},async()=>new Blob()]){
    rememberVenue(mission.id,{venuePhoto});
    await showVenue(field,mission);
    assert.equal(field.dataset.campaignSite,'harbour');
    assert.equal(field.url,undefined);
  }
  assert.equal(created.mock.callCount(),0);
});

test('exhibits complete on load or error, without overriding existing paint listeners',async()=>{
  const tasks=[],a=new EventTarget(),b=new EventTarget();
  let painted=0;
  a.addEventListener('load',()=>painted++);
  trackExhibit(tasks,a);
  trackExhibit(tasks,b);
  tasks.push(Promise.reject(Error('decode failed')));
  const ready=awaitExhibits(tasks);
  b.dispatchEvent(new Event('error'));
  a.dispatchEvent(new Event('load'));
  await ready;
  assert.equal(painted,1);
  assert.equal(getEventListeners(a,'load').length,1);
  assert.equal(getEventListeners(a,'error').length,0);
  assert.equal(getEventListeners(b,'load').length,0);
  assert.equal(getEventListeners(b,'error').length,0);
});

test('a cached image does not delay a resume, and timed-out exhibits drop both pending listeners',async()=>{
  const tasks=[],cached=new EventTarget(),pending=new EventTarget();
  Object.assign(cached,{complete:true,src:'local.jpg',naturalWidth:512});
  Object.assign(pending,{complete:true,src:'',naturalWidth:0});
  trackExhibit(tasks,cached);
  trackExhibit(tasks,pending);
  assert.equal(getEventListeners(pending,'load').length,1,'an image without a source is not ready yet');
  assert.equal(getEventListeners(cached,'load').length,0);
  await awaitExhibits(tasks,0);
  assert.equal(getEventListeners(pending,'load').length,0);
  assert.equal(getEventListeners(pending,'error').length,0);
  pending.dispatchEvent(new Event('load'));
  await Promise.all(tasks);
});

test('a late JPEG cannot repaint a cleared Duel after the canvas copy starts',async t=>{
  const field=board(t),mission=city(17),created=t.mock.method(URL,'createObjectURL');
  const renderer={
    getContext:()=>({isContextLost:()=>false}),capabilities:{maxTextureSize:2048},
    setPixelRatio(){},setSize(){}
  };
  let finish,request;
  const canvas={toBlob:done=>{finish=done;}};
  rememberVenue(mission.id,{venuePhoto:(land,state)=>photograph(canvas,renderer,new PerspectiveCamera(),()=>{
    request={land,state};
  })},mission.venue,{intro:true});
  assert.deepEqual(request,{land:mission.venue,state:{intro:true}});
  const loading=showVenue(field,mission);
  assert.equal(field.dataset.campaignSite,'valley');
  clearVenue(field);
  finish(picture('late JPEG'));
  await loading;
  assert.equal(created.mock.callCount(),0);
  assert.deepEqual(field.dataset,{});
});

test('leaving either campaign releases a detached WebGL context before its lazy stage imports finish',async t=>{
  const field=board(t);
  let releases=0;
  const gl={getExtension:name=>name==='WEBGL_lose_context'?{loseContext:()=>releases++}:null};
  globalThis.WebGL2RenderingContext=class {};
  globalThis.document={createElement:()=>({getContext:()=>gl})};
  t.after(()=>{delete globalThis.WebGL2RenderingContext;delete globalThis.document;});
  for(const mission of [city(3),city(17),posts[3]]){
    const before=releases;
    const loading=showVenue(field,mission,{});
    clearVenue(field);
    const immediate=releases;
    await loading;
    assert.equal(immediate,before+1);
    assert.equal(releases,before+1);
    assert.equal(field.url,undefined);
    assert.deepEqual(field.dataset,{});
  }
});
test('campaign portraits follow the 12 hosts across decks, airship, tournament and both shores',async t=>{
  assert.equal(scoreRole({}),null);
  for(const venue of [...duelSites,...tournamentVenues,...airSites]){
    const role=scoreRole({venue});
    assert.equal(role,venue.host??venue.index);
    assert.ok(role>=0&&role<12);
    if(venue.locator)assert.equal(role,venue.locator.host);
  }
  for(const post of posts)assert.equal(scoreRole(post),allVenues.find(v=>v.id===post.id).index);
  assert.equal(scoreRole({venue:{index:7,heat:{island:true}}}),0);
  const el=board(t),classes=new Set(),styles=new Map(),dataset={};
  el.closest=()=>({dataset,classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},
    style:{setProperty:(name,value)=>styles.set(name,value),removeProperty:name=>styles.delete(name)}});
  await showVenue(el,city(0));
  assert.ok(classes.has('venue-board'));
  assert.equal(styles.get('--rival-column'),'0%');
  const impact={type:'attack-impact',nativeAttackId:'strike',nativeBattleConfirmed:true,attackerSide:'opponent',direct:true};
  for(const delta of [{type:'attack-direct'},{nativeBattleConfirmed:false},{nativeAttackId:null},{attackerSide:'x'},{direct:null}]){
    scoreStrike({...impact,...delta});
    assert.deepEqual(dataset,{duelDisplay:'dm'});
  }
  scoreStrike(impact);
  assert.equal(dataset.venueStrike,'opponent');
  scoreStrike({...impact,attackerSide:'player'});
  assert.equal(dataset.venueStrike,'player');
  await showVenue(el,city(6));
  assert.equal(styles.get('--rival-column'),'50%');
  assert.deepEqual(dataset,{duelDisplay:'dm'});
  clearVenue(el);
  scoreStrike(impact);
  assert.deepEqual(dataset,{duelDisplay:'dm'});
  assert.equal(styles.size+classes.size,0);
});

import { valleys } from '../content/StarValley.js';
import { applyLifeDisplay } from './DuelLifeDisplay.js';
import { allVenues } from '../content/StarCircuit.js';
import {renderDuelistAvatarPortrait} from './DuelistAvatarPortrait.js';

// One local shot of the venue, no HTML, hand or log. It lives for the
// current Duel only. A transferred file never supplies pixels or a URL.
const cityCameras=[
  [0,5.9,12.7,0,1.26,-6.5],
  [-8.9,4.1,5.2,-11.6,1.65,18.48],
  [9.47,4.16,4.36,12,1.72,18.8],
  [-12.64,3.54,.48,-26.44,1.33,.12],
  [12.93,3.6,.11,26.26,1.44,.05],
  [-5.98,3.63,-3.22,-14.53,1.43,-12.7],
  [6.82,4.13,-2.16,12.28,1.98,-14.87],
  [.04,3.28,-17.9,0,1.82,-27.1],
  [-116,5.1,-.28,-130.44,1.11,-9.6],
  [-123.52,4.67,1.5,-129.3,1.49,14.54],
  [114.85,4.61,.62,130.23,1.32,-8.7],
  [123.92,4.28,.97,130.4,1.28,14.21],
  // Frame the six basins just above the playing surface. Keep their
  // centre lines tied to the same landmarks as the animated overlook.
  ...valleys.map(({x},i)=>[
    x+[2.7,1.34,3.54,2.1,3.2,1.84][i],4.56,-56.24,x,3.88,-73.8
  ])
];

export function venueShot(index,eye,aim){
  const [x,y,z,look,h,depth]=cityCameras[index];
  eye.set(x,y,z);
  aim.set(look,h,depth);
}

export function islandShot(island,post,eye,aim){
  // Keep the eye on the plaza, inside the ring of trees and the two
  // high, rear spires. Each pair of side stations faces a different pier.
  const [x,y,z,look,h,depth]=[
    [1.32,4.36,13.7, .32,2.08,.67],
    [-11.9,3.8,5.63, -6.73,2.07,-8.02],
    [11.42,3.64,6.21, 6.63,2.13,-8.04],
    [-.72,4.81,-13.93, .26,2.11,-.94]
  ][post.index%4];
  eye.set(island.x+x,y,island.z+z);
  aim.set(island.x+look,h,island.z+depth);
}

export function photograph(canvas,renderer,camera,paint){
  // Read before WebGL swaps the back buffer and before the travel scene
  // is released. Canvas copies its backing store when toBlob is called.
  const gl=renderer.getContext();
  if(gl.isContextLost())return null;
  const w=Math.floor(Math.min(1536,renderer.capabilities.maxTextureSize)/8)*8;
  if(!(w>0))return null;
  const h=w*5/8;
  renderer.setPixelRatio(1);
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.fov=52;
  camera.updateProjectionMatrix();
  paint();
  if(gl.isContextLost())return null;
  return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.91));
}

const exhibitListeners=new WeakMap();
export function trackExhibit(tasks,image){
  // A new Image is also "complete" before its src has been assigned.
  if(!tasks||!image?.addEventListener||(image.complete&&image.src))return;
  let finish;
  const task=new Promise(done=>{
    finish=()=>{
      image.removeEventListener('load',finish);
      image.removeEventListener('error',finish);
      exhibitListeners.delete(task);
      done();
    };
  });
  exhibitListeners.set(task,finish);
  image.addEventListener('load',finish);
  image.addEventListener('error',finish);
  tasks.push(task);
}

// In a detached scene, give the local exhibit atlases one bounded chance
// to finish before capturing the frame. Never wait for them during play.
export async function awaitExhibits(tasks,limit=1200){
  if(!tasks.length)return;
  let id;
  try{
    await Promise.race([Promise.allSettled(tasks),new Promise(resolve=>{id=setTimeout(resolve,limit);})]);
  }finally{
    clearTimeout(id);
    for(const task of tasks)exhibitListeners.get(task)?.();
  }
}

let pending,active;
export function rememberVenue(id,stage,point,state){
  pending=null;
  try {
    const blob=stage?.venuePhoto?.(point,state);
    if(blob)pending={id,blob:blob.catch(()=>null)};
  }catch{ /* A disabled or lost canvas never blocks a Duel. */ }
}

function releaseStage(token){
  const {scene,gl}=token;
  token.scene=token.gl=null;
  try{
    if(scene)scene.dispose();
    else gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{ /* Losing a context must never interrupt the Duel. */ }
}

function resetSite(field){
  const app=field.closest?.('.app-container');
  app?.classList.remove('venue-board');
  if(app?.dataset)delete app.dataset.venueStrike;
  app?.style.removeProperty('--rival-column');
  app?.style.removeProperty('--campaign-opponent-portrait');
  if(app?.dataset)delete app.dataset.namedOpponent;
  field.style.removeProperty('--duel-venue');
  delete field.dataset.campaignSite;
  delete field.dataset.campaignOpponent;
  delete field.dataset.campaignRole;
}

// Do not react to a declaration, a replayed target choice or a negated
// attack. Damage has its own expression driven by the public LP change.
export function scoreStrike(event){
  const owner=active;
  if(!owner?.app?.dataset||event.type!=='attack-impact'||!event.nativeAttackId||
     event.nativeBattleConfirmed!==true||typeof event.direct!=='boolean'||
     !['player','opponent'].includes(event.attackerSide))return;
  clearTimeout(owner.strike);
  owner.app.dataset.venueStrike=event.attackerSide;
  owner.strike=setTimeout(()=>{delete owner.app.dataset.venueStrike;},820);
}

// Use the actors the player met at this particular table. A borrowed
// Deck, a return trip or a different location number never changes a face.
export function scoreRole(mission){
  const venue=mission.venue?.heat?.island?allVenues[0]:
    mission.venue||allVenues.find(v=>v.id===mission.id);
  const role=venue?.host??venue?.index;
  return Number.isInteger(role)&&role>=0&&role<allVenues.length?role:null;
}

export function clearVenue(field){
  const old=active;
  active=null;
  pending=null;
  if(old){
    clearTimeout(old.strike);
    old.lifetime.abort();
    releaseStage(old);
    if(old.url)URL.revokeObjectURL(old.url);
    if(old.field!==field)resetSite(old.field);
  }
  resetSite(field);
}

// A venue may own a short-lived close-up in addition to the board
// photograph. Each has its own canvas and GPU resources. Both use the
// same trusted local location, even for an island heat or a resumed Duel.
async function loadStage(owner,ticket,canvas,reduced,mode){
  const {mission,context,city,islandHeat}=owner;
  const valid=()=>active===owner&&!ticket.disposed;
  let point=city,state;
  if(city){
    const {createCityStage}=await import('./StarCityStage.js');
    if(!valid())return;
    ticket.scene=createCityStage(canvas,context.circuit,reduced,mode);
  }else{
    const [{createBeaconStage},{TRAVEL_KEY,travelState,posts,nextPost}]=await Promise.all([
      import('./BeaconStage.js'),import('../content/BeaconStory.js')
    ]);
    if(!valid())return;
    state=travelState(context.read(TRAVEL_KEY,null),context.progress);
    point=islandHeat?posts[0]:posts.find(p=>p.id===mission.id);
    if(!point)return;
    ticket.scene=createBeaconStage(canvas,nextPost(context.progress).index??posts.length,state.found,reduced,mode);
  }
  if(!ticket.scene)return;
  await ticket.scene.ready(point);
  return valid()?{point,state}:null;
}

export function venuePerspective(){
  const owner=active;
  if(!owner?.context)return null;
  const {signal}=owner.lifetime;
  return {
    label:owner.mission.venue?.title||owner.mission.title||'Duel de campagne',
    signal,
    async open(canvas,reduced,stop,purpose='combat'){
      if(stop.aborted||signal.aborted)return;
      const ticket={};
      function dispose(){
        ticket.disposed=true;
        releaseStage(ticket);
        stop.removeEventListener('abort',dispose);
        signal.removeEventListener('abort',dispose);
      }
      signal.addEventListener('abort',dispose);
      stop.addEventListener('abort',dispose);
      try{
        const table=purpose==='table';
        const view=await loadStage(owner,ticket,canvas,reduced,table?'eco':undefined);
        if(view&&ticket.scene&&table)return (camera,w,h,lp)=>ticket.scene?.perspective(view.point,view.state,camera,w,h,lp);
        if(view&&ticket.scene)return (take,t,dt)=>ticket.scene?.combat(view.point,view.state,take,t,dt);
      }catch{ /* Target selection also works with the printed cards. */ }
      dispose();
    }
  };
}

export async function showVenue(field,mission,context) {
  const shot=pending;
  clearVenue(field);
  if(!mission)return;
  const islandHeat=mission.venue?.heat?.island;
  const city=islandHeat?null:mission.venue;
  const token=active={field,mission,context,city,islandHeat,lifetime:new AbortController()};
  const app=field.closest?.('.app-container');
  const role=scoreRole(mission);
  if(app&&role!==null){
    token.app=app;
    field.dataset.campaignRole=String(role);
    app.classList.add('venue-board');
    if(typeof applyLifeDisplay==='function')applyLifeDisplay(app);
    app.style.setProperty('--rival-column',role*100/12+'%');
  }
  field.dataset.campaignSite=!city?'coast':city.soul?'soul':city.battleCity?'battle-city':city.shadow?'shadow':city.flight||city.locator?.air?'airship':city.locator?.tower?'tower':
    city.locator?.double?'aquarium':city.locator?.index===0?'clock':city.valley?'valley':
      city.district===1?'harbour':city.district===2?'garden':'centre';
  const namedRival=city?.soul?.villainId||city?.opponent?.characterId;
  if(namedRival){
    field.dataset.campaignOpponent=namedRival;
    if(app?.dataset){
      app.dataset.namedOpponent=namedRival;
      app.style.setProperty('--campaign-opponent-portrait',`url("data:image/svg+xml,${encodeURIComponent(renderDuelistAvatarPortrait(namedRival,{decorative:true}))}")`);
    }
  }
  try{
    let blob=shot?.id===mission.id?await shot.blob:null;
    // A restart from the menu, a resumed Duel and an import have no
    // preceding scene. Reconstruct one frame with the same public state.
    if(!blob?.size&&active===token&&globalThis.WebGL2RenderingContext){
      const canvas=document.createElement('canvas');
      token.gl=canvas.getContext('webgl2',{antialias:false});
      if(!token.gl)return;
      const view=await loadStage(token,token,canvas,true,'eco');
      if(!view||active!==token)return;
      const encoded=token.scene.venuePhoto(view.point,view.state);
      // toBlob has already copied the frame. Do not retain the detached
      // stage or its GPU resources while the browser encodes that copy.
      releaseStage(token);
      blob=await encoded;
    }
    if(!blob?.size||active!==token)return;
    token.url=URL.createObjectURL(blob);
    field.style.setProperty('--duel-venue','url("'+token.url+'")');
  }catch{ /* A plain board remains playable without WebGL. */ }
  finally{releaseStage(token);}
}

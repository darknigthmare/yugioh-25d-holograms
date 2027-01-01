import * as T from 'three';
import { cityAccents,coastAccents,createTravellerParts,traveller } from './BeaconTraveller.js';
import { posts } from '../content/BeaconStory.js';
import { allVenues } from '../content/StarCircuit.js';
import { createPublicDuelModels } from './PublicDuelModels.js';
import { podium,arenaContact } from './CampaignPodium.js';

// This layer lives inside the existing renderer and uses its camera. Its
// inputs are the public zone anchors, console gestures and LP totals. No
// snapshot of the game, DOM references or hidden card identifiers.
const pale=new T.Color(0x88f8ff);
const warm=new T.Color(0xff9966);

// The front rail faces the other player's side. The two cast members
// share the field's camera, while their podium stays outside the zones.
function castMember(owner,parts,role,tint){
  const self=owner==='player';
  const actor=traveller(self,tint,parts,role%4,role);
  actor.solo(1,{tails:true,shadow:true});
  actor.root.traverse(o=>{o.castShadow=false;});
  actor.root.scale.setScalar(2.56);
  actor.root.rotation.y=self?2.16:-1.03;
  const group=podium(self?pale:warm,self?1:-1);
  group.name=self?'Challenger':'Host';
  group.position.set(self?-10.08:10.08,.56,self?2.37:-4.41);
  group.add(actor.root);
  const bays=[];
  let previousLP,previousTime,previousSlots,previousGesture,previousLevel;
  function paint(time,lp,gesture,entries){
    let mask=0;
    for(const entry of entries.values()){
      if(entry.owner===owner&&entry.zoneType==='main')mask|=1<<entry.zoneIndex;
    }
    const kind=gesture?.kind;
    const level=gesture?.held?1:gesture?.active?Math.sin(Math.PI*gesture.progress)*gesture.strength:0;
    if(previousTime===time&&previousGesture===kind&&previousSlots===mask&&previousLP===lp&&previousLevel===level)return;
    previousLevel=level;
    previousLP=lp;previousSlots=mask;previousTime=time;previousGesture=kind;
    bays.length=0;
    for(let i=0;i<5;i++)if(mask&(1<<i))bays.push(i);
    const point=kind==='attack'||kind==='casting'||kind==='victory';
    const hit=kind==='damage'||kind==='defeat';
    actor.update(time+(self?1.06:.58));
    actor.duelPose(1,{lp,occupied:bays,order:point?level:0,draw:kind==='summon'?level:0,hit:hit?level:0});
  }
  return {group,paint};
}

export function createCampaignCast(scene,role,coast=false,reduced=false){
  if(!Number.isInteger(role)||role<0||role>=cityAccents.length)throw new RangeError('Unknown campaign role');
  const parts=createTravellerParts({stars:!coast,reduced,compact:true});
  const region=coast?posts.find(post=>post.id===allVenues[role].id)?.region:null;
  const tint=coast?coastAccents[region]??coastAccents[0]:cityAccents[role];
  const people=[castMember('player',parts,0,coast?0x293d68:0x33518c),castMember('opponent',parts,role,tint)];
  return createPublicDuelModels(scene,people,arenaContact());
}

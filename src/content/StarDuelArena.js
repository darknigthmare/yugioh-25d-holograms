import { boardFlight,deckStep } from './StarFlight.js';

// The physical platform fits between the existing hall's rear wall and
// entrance pillars. The tournament keeps its original venue identity.
export const arenaPlace=Object.freeze({
  id:'duel-arena',kind:'arena',title:'Arène à projecteurs',x:0,z:-23.65,
  stand:Object.freeze({x:0,z:-17.2}),venue:7
});
export const arenaBounds=Object.freeze({x:6.16,z:4.52,fieldX:3.72,fieldZ:2.68,y:.137});
export const arenaStations=Object.freeze([
  {id:'player',title:'Cockpit du joueur',x:1.82,z:4.08,shot:1,control:{x:0,y:.9,z:4.08,r:1.25}},
  {id:'opponent',title:'Cockpit adverse',x:1.82,z:-4.08,shot:2,control:{x:0,y:.9,z:-4.08,r:1.25}},
  {id:'projector',title:'Projecteur holographique',x:5.52,z:1.39,shot:3,control:{x:4.27,y:.69,z:2.73,r:.48}},
  {id:'exit',title:'Retour à la ville',x:4.83,z:4.45,shot:0}
].map(Object.freeze));

// Walking stays on the aisles. The playing surface and the two console
// shells are equipment, so the visitor cannot walk through them.
export function arenaWalkable({x,z}){
  return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=arenaBounds.x&&Math.abs(z)<=arenaBounds.z&&
    (Math.abs(x)>=arenaBounds.fieldX||Math.abs(z)>=arenaBounds.fieldZ)&&
    !(Math.abs(x)<1.62&&Math.abs(z)>3.08&&Math.abs(z)<4.87);
}
export function arenaPoint(x,z,last){
  x=Math.max(-arenaBounds.x,Math.min(arenaBounds.x,x));
  z=Math.max(-arenaBounds.z,Math.min(arenaBounds.z,z));
  if(arenaWalkable({x,z}))return {x,z};
  const options=[
    {x:Math.sign(x||last?.x||1)*arenaBounds.fieldX,z},
    {x,z:Math.sign(z||last?.z||1)*arenaBounds.fieldZ},
    {x:Math.sign(x||last?.x||1)*1.62,z},
    {x,z:Math.sign(z||last?.z||1)*4.87}
  ].filter(arenaWalkable);
  const near=last||{x,z};
  options.sort((a,b)=>Math.hypot(a.x-near.x,a.z-near.z)-Math.hypot(b.x-near.x,b.z-near.z));
  return options[0]||{x:arenaBounds.fieldX,z};
}
export function arenaEntrance(){
  return {...boardFlight(),x:4.83,z:4.45,yaw:.55,bearing:Math.PI,selection:null,destination:null};
}
export function arenaTarget(point,goal){
  point.selection=null;
  point.destination=null;
  if(!goal||!arenaWalkable(goal)){point.aim=null;return;}
  const side=Math.sign(point.x)||1;
  const hasCrossing=(Math.abs(point.x)<arenaBounds.fieldX||Math.abs(goal.x)<arenaBounds.fieldX)&&
    Math.sign(point.z)!==Math.sign(goal.z);
  const changesSide=Math.sign(point.x)!==Math.sign(goal.x)&&
    (Math.abs(point.z)<arenaBounds.fieldZ||Math.abs(goal.z)<arenaBounds.fieldZ);
  const route=hasCrossing?[
    {x:side*4.83,z:point.z},{x:side*4.83,z:goal.z},{x:goal.x,z:goal.z}
  ]:changesSide?[
    {x:point.x,z:Math.sign(point.z||1)*2.93},
    {x:goal.x,z:Math.sign(point.z||1)*2.93},{x:goal.x,z:goal.z}
  ]:[{x:goal.x,z:goal.z}];
  point.route=route.filter(q=>Math.hypot(q.x-point.x,q.z-point.z)>.002);
  point.destination=goal;
  point.aim=point.route.shift()||null;
  if(!point.aim){point.selection=goal;point.destination=null;}
}
export function arenaStep(point,dt,guided,keys,stick,reduced){
  const before=point.aim;
  const foot=deckStep(point,dt,guided,keys,stick,reduced,arenaPoint);
  if(before&&!point.aim){
    if(Math.hypot(point.x-before.x,point.z-before.z)<.002){
      point.aim=point.route?.shift()||null;
      if(!point.aim){point.selection=point.destination;point.destination=null;}
    }else{point.destination=null;point.route=null;}
  }
  return foot;
}

export const arenaReferences=Object.freeze([
  'https://yugipedia.com/wiki/Duel_Arena',
  'https://yugipedia.com/wiki/Solid_Vision',
  'https://yugipedia.com/wiki/Castle_Pegasus_Dueling_Arena'
]);

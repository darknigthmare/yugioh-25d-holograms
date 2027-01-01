import { boardFlight,deckStep } from './StarFlight.js';

// The physical platform fits between the existing hall's rear wall and
// entrance pillars. The tournament keeps its original venue identity.
export const arenaPlace=Object.freeze({
  id:'duel-arena',kind:'arena',title:'Arène à projecteurs',x:0,z:-23.65,
  stand:Object.freeze({x:0,z:-17.2}),venue:7
});
export const arenaBounds=Object.freeze({x:5.03,z:4.52,fieldX:3.72,fieldZ:2.68,y:1.1});
export const arenaVariants=Object.freeze([
  Object.freeze({id:'classic',title:'Arène classique',duelists:2}),
  Object.freeze({id:'double',title:'Arène double · Labyrinthe',duelists:4,cardId:67284908})
]);
export function arenaOperators(variant='classic'){
  const y=arenaBounds.y;
  return variant==='double'?
    [[4.31,4.14],[4.31,-4.14],[-4.31,-4.14],[-4.31,4.14]].map(([x,z],i)=>({x,y,z,angle:Math.atan2(-x,-z),team:i<2?'blue':'red'})):
    [{x:0,y,z:4.35,angle:Math.PI,team:'blue'},{x:0,y,z:-4.35,angle:0,team:'red'}];
}
export const arenaStations=Object.freeze([
  {id:'player',title:'Pupitre du joueur',x:1.82,z:4.08,shot:1,control:{x:0,y:arenaBounds.y+.9,z:3.73,r:.9}},
  {id:'opponent',title:'Pupitre adverse',x:1.82,z:-4.08,shot:2,control:{x:0,y:arenaBounds.y+.9,z:-3.73,r:.9}},
  {id:'projector',title:'Projecteur holographique',x:4.85,z:1.39,shot:3,control:{x:4.27,y:3.04,z:3.45,r:.48}},
  {id:'exit',title:'Retour à la ville',x:4.83,z:4.45,shot:0}
].map(Object.freeze));
export function arenaVisitStations(variant='classic'){
  if(variant!=='double')return arenaStations;
  return [...arenaOperators('double').map((op,i)=>({
    id:['player','blue-second','opponent','red-second'][i],title:(i<2?'Équipe bleue':'Équipe rouge')+' · '+(i%2+1),
    x:op.x,z:op.z,shot:i+4,control:{x:op.x+Math.sin(op.angle)*.83,y:op.y+.8,z:op.z+Math.cos(op.angle)*.83,r:.75}
  })),arenaStations[3]];
}

// Walking stays on the aisles. The playing surface and the two console
// shells are equipment, so the visitor cannot walk through them.
export function arenaWalkable({x,z},variant='classic'){
  if(!(Math.hypot(Math.max(0,Math.abs(x)-4.495),Math.max(0,Math.abs(z)-4.19))<=.54))return false;
  if(variant==='double')return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=arenaBounds.x&&Math.abs(z)<=arenaBounds.z&&
    (Math.abs(x)>=4.4||Math.abs(z)>=4.02);
  return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=arenaBounds.x&&Math.abs(z)<=arenaBounds.z&&
    (Math.abs(x)>=arenaBounds.fieldX||Math.abs(z)>=arenaBounds.fieldZ)&&
    !(Math.abs(x)<1.62&&Math.abs(z)>3.08&&Math.abs(z)<4.87);
}
export function arenaPoint(x,z,last,variant='classic'){
  x=Math.max(-arenaBounds.x,Math.min(arenaBounds.x,x));
  z=Math.max(-arenaBounds.z,Math.min(arenaBounds.z,z));
  const dx=Math.max(0,Math.abs(x)-4.495),dz=Math.max(0,Math.abs(z)-4.19),r=Math.hypot(dx,dz);
  if(r>.54){
    if(dx)x=Math.sign(x)*(4.495+dx*.54/r);
    if(dz)z=Math.sign(z)*(4.19+dz*.54/r);
  }
  if(arenaWalkable({x,z},variant))return {x,z};
  if(variant==='double'){
    const near=last||{x,z};
    const options=[{x:Math.sign(x||near.x||1)*4.4,z},{x,z:Math.sign(z||near.z||1)*4.02}].filter(p=>arenaWalkable(p,variant));
    options.sort((a,b)=>Math.hypot(a.x-near.x,a.z-near.z)-Math.hypot(b.x-near.x,b.z-near.z));
    return options[0]||{x:4.83,z};
  }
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
  const variant=point.variant||'classic';
  if(!goal||!arenaWalkable(goal,variant)){point.aim=null;return;}
  const segment=(a,b)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.06));
    for(let i=0;i<=n;i++)if(!arenaWalkable({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},variant))return false;
    return true;
  };
  const row=variant==='double'?4.22:2.93;
  const first=(Math.sign(point.z)||1)*row,last=(Math.sign(goal.z)||Math.sign(point.z)||1)*row;
  const side=(Math.sign(goal.x)||Math.sign(point.x)||1)*4.83;
  const route=segment(point,goal)?[{x:goal.x,z:goal.z}]:[
    {x:point.x,z:first},{x:side,z:first},{x:side,z:last},{x:goal.x,z:last},{x:goal.x,z:goal.z}
  ];
  point.route=route.filter(q=>Math.hypot(q.x-point.x,q.z-point.z)>.002);
  point.destination=goal;
  point.aim=point.route.shift()||null;
  if(!point.aim){point.selection=goal;point.destination=null;}
}
export function arenaStep(point,dt,guided,keys,stick,reduced){
  const before=point.aim;
  const foot=deckStep(point,dt,guided,keys,stick,reduced,(x,z,last)=>arenaPoint(x,z,last,point.variant));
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

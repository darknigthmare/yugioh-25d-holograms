import { advanceGait } from './StarPace.js';

// Coordinates on the open deck are relative to the airship, never
// written to the walking position in a city save.
export const terminal=Object.freeze({
  kind:'airship',title:'Dirigeable du tournoi',x:17.65,z:-12.125,
  stand:{x:16.18,z:-12.125}
});
export const exhibitions=[
  [0,'Parvis des nuages','Échauffement sur le pont. Observe la position des monstres avant de lancer ton attaque.',
    'Le premier feu est allumé. L’Escadre prend le relais au-dessus de la baie.'],
  [5,'Courants ascendants','Mon Escadre attendait ce vent. Montre-moi comment tu combats quand un monstre plus fort prend le terrain.',
    'Deux feux. On distingue les deux rives sous les nuages. L’Examinateur a quitté le Dôme pour le dernier Duel.'],
  [7,'Ciel des dix étoiles','La dernière manche se joue à ciel ouvert. Je vais changer de rythme. Garde une réponse en réserve.',
    'Les trois feux du dirigeable saluent ta victoire. La ville entière a suivi ce Duel.']
].map(([host,title,brief,after],index)=>Object.freeze({
  host,title,brief,after,round:index+1,key:'aero-'+(index+1)+'-'
}));

export function flights(state){
  const winners=new Set();
  for(const row of state.history)if(row.winner==='player')
    for(const f of exhibitions)if(row.id.startsWith(f.key))winners.add(f);
  return winners;
}
export function readyToFly(winners,round){
  return round===1||winners.has(exhibitions[round-2]);
}

export const platform={x:0,z:-2.1};
export const pit={x:0,z:.085};
export const deckPoint=(x,z)=>({
  x:Math.max(-5.83,Math.min(5.83,x)),
  z:Math.max(-10.68,Math.min(10.68,z))
});
export function boardFlight(){
  return {x:0,z:8.3,yaw:0,pitch:0,bearing:Math.PI,first:false,walk:{weight:0,phase:0},aim:null};
}
export function deckStep(p,dt,guided,keys,stick,reduced,limit=deckPoint){
  const press=(...names)=>Number(names.some(k=>keys.has(k)));
  p.yaw+=(press('j')-press('l'))*dt*2;
  p.pitch=keys.has('home')?0:Math.min(.9,Math.max(-.45,p.pitch+dt*(press('k')-press('i'))));
  const dx=press('arrowright','d')-press('arrowleft','q','a')+(stick?.x||0);
  const dz=press('arrowdown','s')-press('arrowup','z','w')+(stick?.z||0);
  let q=p;
  if(dx||dz){
    p.aim=null;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const rate=(press('shift')?7.2:4.08)*dt/Math.max(1,Math.hypot(dx,dz));
    q=limit(p.x+(c*dx+s*dz)*rate,p.z+(c*dz-s*dx)*rate,p);
  }else if(p.aim){
    const dx=p.aim.x-p.x,dz=p.aim.z-p.z,dist=Math.hypot(dx,dz);
    const fraction=dist?Math.min(1,guided*4.77/dist):1;
    q=limit(p.x+dx*fraction,p.z+dz*fraction,p);
    if(fraction===1)p.aim=null;
  }
  const stride=Math.hypot(q.x-p.x,q.z-p.z);
  const blend=reduced?1:1-Math.exp(-dt*13);
  if(stride){
    const change=Math.atan2(q.x-p.x,q.z-p.z)-p.bearing;
    p.bearing+=Math.atan2(Math.sin(change),Math.cos(change))*blend;
    p.x=q.x;p.z=q.z;
  }
  return advanceGait(p.walk,stride,dt,reduced);
}

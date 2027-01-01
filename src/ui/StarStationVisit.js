import { distance,allVenues } from '../content/StarCircuit.js';
import { posters } from '../content/StarPosters.js';
import { railStops,railZone } from '../content/StarTransit.js';
import { gateZ,topZ,boardingZ,booking,stairsTop,stationPosition,throughStation,stationHeight,
  stationStep,stationArea,stationTrain,stationDesk,displayCards } from '../content/StarStation.js';
import { playHarbourSound,playClick } from '../audio.js';
import { doorPositions } from './StarCityMonorail.js';
import { advanceGait } from '../content/StarPace.js';

const central=railStops[0];
function nearestDoor({x,to}){
  // From the central landing the two closest doors are equidistant.
  // Prefer the side the destination arrow pointed to.
  return doorPositions.reduce((a,b)=>{
    const gap=Math.abs(a-x)-Math.abs(b-x);
    return Math.abs(gap)<.001?(to%2?a:b):gap<0?a:b;
  });
}
const ready=p=>p.z<=topZ&&distance(p,{x:nearestDoor(p),z:boardingZ})<1.12;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const enterDuration=.95;
export function stationVisit({state,show,travel,button,layer,reduced,has3D,soundOn,board,exit}){
  let hall;
  function enter(){
    if(!has3D()||railZone(state.spot)!==central)return;
    if(distance(state.spot,central.station)>=3.15){
      travel({...central.station,kind:'hall'});
      return;
    }
    hall=stationPosition();
    show('concourse',`<section class="station-hud">
      <header><div><small>Centre · M03</small><h2 data-hall-area></h2></div>
        <nav>${button('hall-camera','Vue subjective')}${button('hall-exit','Sortir')}</nav>
      </header>
      <footer>
        <div class="sea-stick" aria-hidden="true"><i></i></div>
        <span class="station-keys">ZQSD / WASD · Marcher　 E · Interagir　 V · Vue</span>
        <div class="station-guide">
          <small data-hall-status role="status"></small>
          <nav>${button('hall-return','Hall')}${button('hall-change','Direction')}
            ${button('hall-action','Accéder au quai','primary')}</nav>
        </div>
      </footer>
      <aside class="station-line" hidden><small data-hall-destinations></small>
        <nav>${[1,3,4,2].map(i=>button('hall-to-'+i,(i%2?'← ':'')+railStops[i].title+(i%2?'':' →'))).join('')}</nav>
      </aside>
      <aside class="station-poster" aria-live="polite" hidden></aside>
    </section>`,hall);
    if(reduced)hall.passage=4;
    refresh();
    playClick();
  }
  function leave(){
    if(!hall)return;
    hall=null;
    exit();
  }
  function pick(q){
    if(!hall||hall.entering||!q)return;
    hall.path=throughStation(hall,q);
    if(hall.path.length)hall.menu=hall.poster=false;
    refresh();
  }
  function consult({desk,index}){
    if(desk==='ticket')hall.menu=true;
    else{
      const id=displayCards[index],{card,icon,copies}=posters[id];
      hall.poster=true;
      layer.querySelector('.station-poster').innerHTML=`<img src="${icon}" alt="">
        <div><small>${allVenues[id].opponent.opponentName}</small><h2>${card.name}</h2>
        <strong>ATK ${card.atk} · DEF ${card.def}</strong>
        <p>${copies} exemplaire${copies>1?'s':''} dans le Deck</p></div>`;
    }
    playClick();
  }
  function command(id){
    if(id==='hall-enter'){enter();return;}
    if(!hall)return;
    if(id==='hall-exit'){leave();return;}
    if(hall.entering)return;
    if(id==='hall-camera')hall.first=!hall.first;
    if(id==='hall-return'){
      hall.to=null;
      pick(booking);
    }
    if(id==='hall-change'&&hall.z<=topZ){
      hall.path=[];
      hall.menu=!hall.menu;
    }
    if(id.startsWith('hall-to-')&&hall.menu){
      const dest=railStops.find(d=>'hall-to-'+d.index===id);
      if(!dest||dest===central)return;
      hall.to=dest.index;
      hall.menu=false;
      if(!ready(hall))pick({x:nearestDoor(hall),z:boardingZ});
      else if(!reduced){hall.yaw=0;hall.pitch=0;}
      playClick();
    }
    if(id==='hall-action'){
      const desk=stationDesk(hall);
      if(hall.path.length)hall.path=[];
      else if(hall.poster||hall.menu)hall.poster=hall.menu=false;
      else if(desk)consult(desk);
      else if(!hall.to&&hall.z>topZ)pick(stairsTop);
      else if(!hall.to)hall.menu=true;
      else if(!ready(hall))pick({x:nearestDoor(hall),z:boardingZ});
      else if(stationTrain(hall).open===1){
        hall.entering={x:hall.x,z:hall.z,door:nearestDoor(hall),time:0};
        if(soundOn())playHarbourSound('bridge');
      }
    }
    refresh();
    if(hall.menu)layer.querySelector('[data-city=hall-to-1]').focus({preventScroll:true});
    else if(id.startsWith('hall-to-'))layer.querySelector('[data-city=hall-action]').focus({preventScroll:true});
  }
  const set=(selector,text)=>{
    const el=layer.querySelector(selector);
    if(el.textContent!==text)el.textContent=text;
  };
  function refresh(){
    set('[data-hall-area]',stationArea(hall));
    set('[data-city=hall-camera]',hall.first?'Vue arrière':'Vue subjective');
    const train=stationTrain(hall),desk=stationDesk(hall);
    const up=hall.z<=topZ,waiting=up&&hall.to&&ready(hall)&&train.open<1;
    const label=hall.entering?'Embarquement':hall.path.length?'Arrêter le trajet':hall.menu||hall.poster?'Fermer':
      desk?.desk==='poster'?'Voir la carte':desk?'Prendre un billet':!up?'Accéder au quai':
      !hall.to?'Choisir la direction':!ready(hall)?'Rejoindre la porte':waiting?'Arrivée de la rame':'Monter à bord';
    const stop=hall.to?railStops[hall.to].title:'';
    const note=up?train.open===1?'Portes ouvertes':train.open?'Ouverture':'Rame à l’approche':hall.z>=gateZ?'Monorail · Ligne M':'Quai central ↑';
    set('[data-hall-status]',stop?stop+' · '+note:note);
    set('[data-hall-destinations]',up?'Quai central · Direction':'Billet gratuit · Destination');
    set('[data-city=hall-action]',label);
    layer.querySelector('[data-city=hall-action]').disabled=!!(waiting||hall.entering);
    layer.querySelector('[data-city=hall-return]').hidden=!!(hall.z>gateZ||hall.menu||hall.entering);
    layer.querySelector('[data-city=hall-change]').hidden=!(up&&hall.to&&!hall.menu&&!hall.entering);
    layer.querySelector('.station-line').hidden=!hall.menu;
    layer.querySelector('.station-poster').hidden=!hall.poster;
  }
  function tick(dt,guided,keys,joystick){
    if(!hall)return;
    const arrival=hall.passage;
    if(hall.z< -4.4||arrival>0)hall.passage+=guided;
    if(soundOn()&&arrival<3.12&&hall.passage>=3.12)playHarbourSound('bell');
    const press=(...names)=>Number(names.some(k=>keys.has(k)));
    hall.yaw+=(press('j')-press('l'))*dt*2;
    hall.pitch=keys.has('home')?0:Math.min(.52,Math.max(-.45,hall.pitch+dt*(press('k')-press('i'))));
    const dx=press('arrowright','d')-press('arrowleft','q','a')+(joystick?.x||0);
    const dz=press('arrowdown','s')-press('arrowup','z','w')+(joystick?.z||0);
    const {x,z,yaw}=hall;
    let q,carried=false;
    if(hall.entering){
      const trip=hall.entering;
      trip.time+=guided;
      const u=Math.min(1,trip.time/enterDuration);
      if(u===1||reduced){
        const to=hall.to;
        hall=null;
        board(to);
        return;
      }
      hall.yaw+=wrap(-hall.yaw)*(1-Math.exp(-dt*12));
      hall.pitch*=Math.exp(-dt*12);
      q={x:trip.x+(trip.door-trip.x)*Math.min(1,u*2),z:trip.z+(-19.42-trip.z)*u};
    }else if(dx||dz){
      hall.menu=hall.poster=false;
      hall.path=[];
      const speed=(keys.has('shift')?7.2:4.08)*dt/Math.max(1,Math.hypot(dx,dz));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      q=stationStep(hall,(c*dx+s*dz)*speed,(c*dz-s*dx)*speed);
    }else if(hall.path.length){
      const p=hall.path[0],d=distance(hall,p),speed=guided*4.68;
      if(!reduced){
        const target=Math.atan2(x-p.x,z-p.z);
        const turn=p.z===boardingZ?0:p.desk?-Math.sign(p.x)*Math.PI/2:target;
        hall.yaw+=wrap(turn-hall.yaw)*(1-Math.exp(-dt*5));
        hall.pitch*=Math.exp(-dt*7);
      }
      if(d<=speed)q=hall.path.shift();
      else q={x:x+(p.x-x)*speed/d,z:z+(p.z-z)*speed/d};
    }else if(hall.z<0&&hall.z>topZ&&Math.abs(x)>3){
      const target=x<0?topZ:0;
      carried=true;
      q={x,z:z+Math.sign(target-z)*Math.min(dt*1.72,Math.abs(target-z))};
    }
    if(q?.desk)consult(q);
    const step=q?distance(q,hall):0;
    if(step>0){
      hall.x=q.x;hall.z=q.z;hall.y=stationHeight(q.z);
      const turn=Math.atan2(q.x-x,q.z-z)-hall.bearing;
      hall.bearing+=wrap(turn)*(reduced?1:1-Math.exp(-dt*13));
      if((z>=gateZ)!==(q.z>=gateZ))playClick();
    }
    if(advanceGait(hall.walk,step,dt,reduced,carried)&&soundOn())
      playHarbourSound(z<0&&z>topZ?'bridge':'step');
    refresh();
  }
  return {enter,command,tick,pick,leave};
}

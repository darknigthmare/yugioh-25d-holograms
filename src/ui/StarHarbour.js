import { beacons, channel, marks, arrivedMark, launchAt, seaGoal, seaCourse, steer, approachAngle, rangeTo, nextLeg } from '../content/StarSea.js';
import { sounding, lockSignal } from '../content/StarSoundings.js';
import { gate, distance } from '../content/StarCircuit.js';
import { docks } from '../content/StarWalkways.js';
import { closestBerth } from '../content/StarJourney.js';
import { playHarbourSound, playClick } from '../audio.js';

const color=v=>'#'+v.hue.toString(16).padStart(6,'0');
const count=s=>s.sounding?.length||0;
const lit=(s,p)=>s.sounding?.includes(p.id);
const shoreline='M-155 59H155V102H-31V176H-85V102H-155Z';
const label=p=>p.kind==='buoy'?p.title:p===channel?'Vers les îles':p.title;
const code=p=>p.kind==='buoy'?p.index+1:p===channel?'◆':['C','O','E'][p.index];
const actions=id=>({buoy:'Lire la balise',berth:'Accoster',pass:'Aller aux îles'})[id];
function plot(sea,state,target){
  const symbol=(v,i)=>`<g data-city="sea-mark-${i}" transform="translate(${v.x} ${v.z})">
    <title>${label(v)} · ${rangeTo(sea,v)} m</title>
    <circle r="12" fill="transparent" stroke="${v===target?'#ffcd79':'none'}" stroke-width="1.7"/>
    <circle r="9" stroke="#051626" stroke-width="1.3" fill="${v.hue?lit(state,v)?'#63f9ee':color(v):v===channel?'#f9b372':'#fff4d6'}"/>
    <text text-anchor="middle" fill="#081932" y="3.6" font-size="10" font-weight="800">${code(v)}</text>
  </g>`;
  const {pose:p}=sea;
  const first=nextLeg(sea,target);
  const pointer=`<g pointer-events="none" transform="translate(${p.x} ${p.z}) rotate(${-p.yaw*180/Math.PI})">
    <path d="M0 10L-5 -6L0 -3L5 -6Z" fill="#fff" stroke="#00447a" stroke-width="2"/></g>`;
  return `<svg class="sea-plot" viewBox="-161 49 322 136" role="img" aria-label="Plan de la baie. Le triangle blanc indique la navette. Cap sur ${label(target)}.">
    <path d="${shoreline}" fill="#183d51" stroke="#629cb0"/>
    <path d="M-58 161V86M-140 86H140" stroke="#9cdfd9" stroke-width=".58" stroke-dasharray="2 2"/>
    <path d="M${p.x} ${p.z} L${first.x} ${first.z} L${target.x} ${target.z}" stroke="#ffcd79" fill="none" stroke-width="1.8" stroke-dasharray="4 2"/>
    <text x="34" y="146" font-size="11" fill="#abcfdf" letter-spacing="2">LES ÎLES ↓</text>
    ${marks.map(symbol).join('')}${pointer}
  </svg>`;
}

export function harbour({state,show,travel,button,layer,save,has3D,face,toIslands,backToDock,soundOn=()=>true}){
  let sea,chosen,hud,near,lastHint,nextWake;
  const where=()=>sea?.from;
  function chart(){
    const target=sea.destination||seaGoal(sea,state);
    const stop=p=>`<button data-city="sea-mark-${marks.indexOf(p)}" ${p===target?'class="primary"':''}>
        <b style="--sea:${p.hue?color(p):'#fff1ce'}">${code(p)}</b>
        <span>${label(p)}${lit(state,p)?' ✓':''}</span>
        <em>${rangeTo(sea,p)} m</em></button>`;
    show('sea-chart',`<section class="city-sheet"><small>Navigation libre · ${count(state)}/6 balises</small>
      <h2>Les feux de la baie</h2>
      <p>${count(state)===6?'Les six feux sont allumés. Suivez la ligne dorée jusqu’au détroit.':
        'Les six Terrains de la Vallée sont reliés au port. Pour rétablir leur signal, retrouvez la DEF d’un monstre sous l’effet de deux Terrains.'}</p>
      ${plot(sea,state,target)}
      <nav>${has3D()?button('sea-play',sea.destination?'Continuer':'Prendre la barre','primary'):''}
        ${button('sea-next',count(state)===6?'Vers les îles':'Prochaine balise',has3D()?'':'primary')}
        ${button('sea-exit','Retour au quai')}</nav>
      <p>${has3D()?'Touchez une destination pour enclencher le pilote automatique. En mer, dirigez la navette avec le joystick ou les touches ZQSD et WASD. E pour interagir, M pour la carte, V pour la caméra.':
        'Sélectionnez une destination. La navette rejoint directement le point choisi sur le plan.'}</p>
      <div class="sea-marks">${marks.map(stop).join('')}</div>
    </section>`,sea);
  }
  function stop(){
    seaCourse(sea,null);
    near=arrivedMark(sea);
  }
  function moor(dock){
    if(!docks.includes(dock))return;
    if(dock!==where()&&arrivedMark(sea)?.dock!==dock)return;
    state.spot=gate(dock);
    face(Math.PI);
    save();
    sea=null;
    playHarbourSound('bell');
    backToDock(dock);
  }
  function depart(mark){
    if(!mark||!seaCourse(sea,mark))return;
    if(!has3D()){
      Object.assign(sea.pose,{x:mark.x,z:mark.z});
      stop();
      inspect(mark);
    }else if(arrivedMark(sea)===mark)inspect(mark);
    else{playClick();pilot();}
  }
  function inspect(point){
    if(!point||arrivedMark(sea)!==point)return;
    stop();
    chosen=point;
    if(point.kind==='berth'){moor(point.dock);return;}
    if(point===channel){
      sea.course=sea.pose.yaw=0;
      const on=count(state)===6;
      show('sea-stop',`<section class="city-caption"><small>Passe du détroit · ${count(state)}/6 balises</small>
        <h2>${on?'Les six feux réunis':'Les quais d’ambre'}</h2>
        <p>${on?'Les phares se répondent. La route des îles est claire, même depuis le port.':
          'Vous distinguez les trois phares. La navette peut traverser maintenant ou retourner vers les balises.'}</p>
        <nav>${button('sea-islands','Débarquer sur l’île','primary')}${button('sea-chart','Carte marine')}
          ${has3D()?button('sea-play','À la barre'):''}${button('sea-exit','Retour au quai')}</nav></section>`,sea);
      playHarbourSound(on?'bloom':'bell');
      return;
    }
    read();
  }
  function read(solved=false){
    const v=chosen,{slot,fields,options,detail,result}=sounding(v);
    const {card}=slot;
    const complete=count(state)===6;
    show('sea-stop',`<section class="city-sheet">
      <small>Balise ${code(v)} · ${count(state)}/6 feux rallumés</small>
      <h2>${solved?complete?'Les six feux réunis':'Signal rétabli':v.title}</h2>
      <div class="sea-case">
        <figure><img src="${card.src}" alt=""><figcaption><b>${card.name}</b>${slot.race} · ${slot.attribute}
          <strong>DEF imprimée ${card.def}</strong></figcaption></figure>
        ${fields.map((f,i)=>`<figure><img src="${f.src}" alt="">
          <figcaption><small>${i?'Adversaire':'Vous'}</small><b>${f.name}</b>${f.desc}</figcaption></figure>`).join('')}
      </div>
      ${solved?`<p class="city-prize">${detail} La balise indique ${result} DEF.</p>
        ${complete?'<p>Les six couleurs des balises illuminent le sillage de votre navette. Rejoignez les îles par le chenal.</p>':''}`:
        `<p>Les deux Terrains sont actifs. Quelle est la DEF actuelle du monstre face recto ?</p>
        <nav class="sea-answers">${options.map(n=>button('sea-answer-'+n,n+' DEF')).join('')}</nav>
        <p role="status"></p>`}
      <nav>${solved?button('sea-next',complete?'Vers les îles':'Prochaine balise','primary'):''}
      ${button('sea-chart','Carte marine')}${has3D()?button('sea-play','À la barre'):''}
      ${button('sea-exit','Retour au quai')}</nav></section>`,sea);
  }
  function answer(id){
    if(!beacons.includes(chosen)||arrivedMark(sea)!==chosen)return;
    const other=layer.querySelector('.sea-answers');
    if(!other)return;
    const value=Number(id.slice('sea-answer-'.length));
    if(!sounding(chosen).options.includes(value))return;
    const was=lit(state,chosen);
    if(lockSignal(state,sea,chosen,value)){
      if(!was)save();
      read(true);playHarbourSound(count(state)===6?'bloom':'bell');
    }else{
      layer.querySelector('[role=status]').textContent=sounding(chosen).hint;
      other.querySelector('[data-city="'+id+'"]').disabled=true;
      other.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
      playClick();
    }
  }
  function pilot(){
    if(!has3D()){chart();return;}
    show('sea',`<div class="sea-hud">
      <header><div><small>Baie · ${count(state)}/6 feux</small><p data-sea-log></p></div>
        <nav>${button('sea-chart','Carte') }${button('sea-camera',sea.deck?'Extérieur':'Proue')}${button('sea-exit','Quai')}</nav></header>
      <footer>
        <div class="sea-stick" aria-hidden="true"><i></i></div>
        ${button('sea-action','Prochaine balise','primary')}
        <div class="sea-gauge"><i></i><b></b></div>
      </footer>
    </div>`,sea);
    hud={text:layer.querySelector('[data-sea-log]'),button:layer.querySelector('[data-city=sea-action]'),
      gauge:layer.querySelector('.sea-gauge b'),pointer:layer.querySelector('.sea-gauge i')};
    nextWake=0;lastHint='';
    update();
  }
  function update(){
    near=arrivedMark(sea);
    const v=sea.destination||near||seaGoal(sea,state);
    const set=(el,text)=>{if(text!==el.textContent)el.textContent=text;};
    const hint=sea.blocked?'Eaux peu profondes':label(v);
    set(hud.text,hint);
    set(hud.button,sea.destination?'Couper le moteur':near?actions(near.kind):count(state)===6?'Vers les îles':'Prochaine balise');
    set(hud.gauge,rangeTo(sea,v)+' m');
    const angle=-approachAngle(sea.pose,nextLeg(sea,v));
    hud.pointer.style.transform='rotate('+angle+'rad)';
    if(lastHint!==hint){
      lastHint=hint;
      if(near&&!sea.destination)playHarbourSound('bell');
    }
  }
  function action(){
    if(sea.destination){stop();update();}
    else if(near)inspect(near);
    else depart(seaGoal(sea,state));
  }
  function command(id,view,focus){
    if(!id?.startsWith('sea-'))return false;
    if(id==='sea-open'){
      if(view==='dock'&&docks.includes(focus)&&distance(state.spot,focus)<=3.15){
        sea=launchAt(focus);
        save();chart();
      }else if(view==='map'||view==='account'){
        travel(closestBerth(state));
      }
      return true;
    }
    if(!sea||focus!==sea||!['sea','sea-chart','sea-stop'].includes(view))return true;
    if(id==='sea-chart')chart();
    else if(id==='sea-exit')moor(where());
    else if(id==='sea-play')pilot();
    else if(id==='sea-next')depart(seaGoal(sea,state));
    else if(id==='sea-action'&&view==='sea')action();
    else if(id==='sea-camera'&&view==='sea'){
      sea.deck=!sea.deck;
      layer.querySelector('[data-city=sea-camera]').textContent=sea.deck?'Extérieur':'Proue';
    }
    else if(id.startsWith('sea-mark-')&&view==='sea-chart')depart(marks[Number(id.slice(9))]);
    else if(id.startsWith('sea-answer-')&&view==='sea-stop')answer(id);
    else if(id==='sea-islands'&&view==='sea-stop'&&chosen===channel&&arrivedMark(sea)===channel){
      save();toIslands();
    }
    return true;
  }
  return {command,
    pick(mark){if(beacons.includes(mark))depart(mark);},
    back(view){
      if(!sea)return false;
      if(view==='sea-chart')moor(where());
      else if(view==='sea'||view==='sea-stop')chart();
      else return false;
      return true;
    },
    tick(dt,elapsed,throttle,helm){
      const here=steer(sea,dt,throttle,helm);
      if(here){inspect(here);return;}
      if(sea.pose.speed>.28&&elapsed>=nextWake){if(soundOn())playHarbourSound('surf');nextWake=elapsed+1.93;}
      update();
    }
  };
}

import { playHarbourSound } from '../audio.js';
import { aquarium,aquariumWindow,aquariumLagoon } from '../content/StarAquarium.js';
import { unlocked,distance,aquariumSite } from '../content/StarCircuit.js';

const views=[aquariumWindow,aquarium,aquariumLagoon];
const names=['Sous l’eau','Gradins','Lagune'];
const cues=[[.58,'spout'],[2.09,'wake'],[2.62,'spray'],[4.04,'plunge'],
  [4.4,'tail'],[4.52,'spray'],[5.13,'surf'],[6.25,'spout']];
const duration=8;
const keyframes=[.7,3.3,4.35,6.4];

// One clock drives the camera, the animals, their splashes and the
// progress meter. No timer survives a pause, a scene change or a Duel.
export function oceanVisit({state,show,travel,button,layer,has3D,face,reduced,soundOn,sound=playHarbourSound}){
  function open(panel=1,frame=1,rays=false){
    const place=views[panel];
    if(!place)return;
    const eligible=unlocked(state,aquariumSite);
    const challenge=eligible?button('loc-aquarium','Miser deux cartes','primary'):button('loc-map','Localisation');
    const status=eligible?'Quatre cartes en main · Mise double ouverte':'Mise double à 4 cartes de localisation';
    const tabs=names.map((name,i)=>`<button type="button" aria-pressed="${panel===i}" data-city="aqua-${i}">${name}</button>`).join('');
    face(0);
    if(!has3D()){
      show('aquarium',`<section class="city-sheet"><small>Baie ouest · Aquarium</small>
        <h2>${place.title}</h2><p>${status}. Le spectacle nécessite le rendu 3D.</p>
        <p>La rencontre se joue en TCG strict. Le Deck de l’adversaire contient trois exemplaires d’Umi. La Magie de Terrain doit se résoudre pour modifier les statistiques des monstres.</p>
        <nav>${challenge}${button('walk','Plan')}</nav></section>`,{panel,paused:true,time:3.3});
      return;
    }
    const play=panel===1;
    const time=reduced&&play?keyframes[frame]:0;
    const controls=play?reduced?button('aqua-frame','Pose suivante'):button('aqua-pause','Pause'):
      panel===0?button('aqua-rays',rays?'Banc de poissons':'Voir les raies'):'';
    show('aquarium',`<section class="ocean-show" aria-label="Aquarium de la baie">
      <header><div><small>Port des lanternes　/　Aquarium</small><h2>${place.title}</h2></div>
        ${button('walk','Repartir')}</header>
      <footer>
        <div><small>${status}</small>
          <nav aria-label="Points de vue">${tabs}</nav>
        </div>
        <nav>${controls}${challenge}</nav>
        ${play?`<input type="range" min="0" max="${duration}" step=".01" name="aqua-position" value="${time}" aria-label="Position dans le spectacle">`:''}
      </footer></section>`,{panel,frame,time,rays,paused:reduced});
    layer.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  function command(id,view,focus){
    if(id==='aquarium'){
      if(distance(state.spot,aquarium)<3.15)open();
      else travel(aquarium);
      return true;
    }
    if(id==='aqua-stage'&&view==='talk'&&focus?.locator?.double){open();return true;}
    if(view!=='aquarium'||!id?.startsWith('aqua-')||!has3D())return false;
    if(/^aqua-[0-2]$/.test(id))open(Number(id.at(-1)));
    else if(focus.panel===0&&id==='aqua-rays')open(0,0,!focus.rays);
    else if(focus.panel===1&&id==='aqua-frame'&&reduced)open(1,(focus.frame+1)%keyframes.length);
    else if(focus.panel===1&&id==='aqua-pause'&&!reduced){
      if(focus.time>=duration){
        focus.time=0;
        layer.querySelector('[name=aqua-position]').value=0;
      }
      focus.paused=!focus.paused;
      layer.querySelector('[data-city=aqua-pause]').textContent=focus.paused?'Lire':'Pause';
    }
    return true;
  }
  function tick(focus,dt){
    if(focus.paused||reduced||!has3D())return;
    if(focus.panel!==1){
      // A slow reversible camera track. The fish continue independently.
      focus.phase=(focus.phase||0)+dt;
      focus.time=4-4*Math.cos(focus.phase*.38);
      return;
    }
    const before=focus.time;
    focus.time=Math.min(duration,before+dt);
    if(soundOn())for(const [at,kind] of cues)if(before<at&&focus.time>=at)sound(kind);
    layer.querySelector('[name=aqua-position]').value=focus.time;
    if(focus.time>=duration){
      focus.paused=true;
      layer.querySelector('[data-city=aqua-pause]').textContent='Rejouer';
    }
  }
  function seek(focus,value){
    if(focus.panel!==1||!has3D()||!Number.isFinite(value))return;
    focus.time=Math.max(0,Math.min(duration,value));
    focus.paused=true;
    focus.frame=keyframes.findLastIndex(time=>time<=focus.time);
    if(!reduced)layer.querySelector('[data-city=aqua-pause]').textContent=focus.time<duration?'Lire':'Rejouer';
  }
  function enter(v){
    const panel=views.indexOf(v);
    if(panel<0)return false;
    open(panel);
    return true;
  }
  function keypress(key,focus){
    if(!has3D())return false;
    if(key==='arrowleft'||key==='arrowright'){
      open((focus.panel+(key==='arrowleft'?2:1))%3);
      return true;
    }
    return false;
  }
  return {enter,open,command,tick,keypress,seek};
}

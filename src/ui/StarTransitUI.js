import { summit, railStops, railZone, railArrival, transitDuration } from '../content/StarTransit.js';
import { distance,outposts,dawnAvailable,beaten } from '../content/StarCircuit.js';
import { playHarbourSound, playClick } from '../audio.js';
import { expressTrain, railLine } from './StarRailService.js';
import { stationVisit } from './StarStationVisit.js';

export function createTransitUI({state,show,travel,walk,save,button,layer,reduced,has3D,face,soundOn=()=>true}) {
  let ride,wind,inspection,passenger=false,north=false;
  const current=()=>railZone(state.spot);
  const entrance=()=>!current().index&&has3D()?button('hall-enter','Entrer dans la gare','primary'):'';
  const hall=stationVisit({state,show,travel,button,layer,reduced,has3D,soundOn,
    exit(){face(Math.PI);walk();},
    board(to){passenger=true;north=false;depart(to);}});
  function destinations(){
    const here=current();
    return railLine.filter(d=>d!==here).map(d=>button('rail-'+d.index,
      d.station.x<here.station.x?'← '+d.title:d.title+' →')).join('');
  }
  function menu(){
    const d=current();
    return `<fieldset class="city-rail"><legend>Monorail · ${d.title}</legend>
      <p>Choisissez une destination. Le trajet en monorail est gratuit et le chemin jusqu’à la gare est guidé.</p>
      <nav>${entrance()}${destinations()}${button('rail-stop','Voir la station')}</nav>
      <p>Souvenirs de voyage · ${state.discoveries.length}/4</p>
      ${d.sites.length?`<nav>${d.sites.map(s=>button('site-'+s.id,
        state.discoveries.includes(s.id)?s.title+' · ✓':s.title)).join('')}</nav>`:
        '<p>Deux souvenirs se trouvent au Port et deux aux Jardins. Les accès nord desservent les six Terrains.</p>'}
      ${state.champion?`<nav>${button('site-summit','Après la finale · '+summit.title,'primary')}</nav>`:'<p>La Tour du dernier train ouvre ses portes après la finale.</p>'}
    </fieldset>`;
  }
  function arrive(){
    if(!ride) return;
    const {to,next}=ride;
    ride=null;
    state.spot=railArrival(to);
    face(Math.PI);
    save();
    playHarbourSound('bell');
    if(next) travel(next);
    else walk();
  }
  function depart(to,next){
    const from=current().index;
    if(!railStops[to] || from===to) return;
    ride={from,to,next};
    wind=false;
    if(!has3D()){arrive();return;}
    if(passenger)Object.assign(ride,{passenger,north});
    save();
    playHarbourSound('bell');
    show('rail',`<section class="city-caption">
      <div><small>Monorail · <span data-rail-phase>${reduced?'Trajet direct':expressTrain(ride,0).phase}</span></small>
        <h2>${railStops[to].title}</h2>
        <p>Départ · ${railStops[from].title}${next?' · Puis à pied vers '+next.title:''}</p></div>
      <nav aria-label="Trajet en monorail">
        ${button('rail-view',passenger?'Extérieur':'Vue passager')}
        <span data-rail-side${passenger?'':' hidden'}>${button('rail-bank',north?'Côté baie':'Côté vallée')}</span>
        ${button('rail-arrive','Passer','primary')}
      </nav><progress aria-label="Trajet en monorail" max="${transitDuration}" value="0"></progress>
    </section>`,ride);
  }
  // Only the camera changes. Reopening the dialog would reset the clock,
  // lose keyboard focus and interrupt the transfer to a walking route.
  function changeView(id){
    if(!ride||id==='rail-bank'&&!passenger)return;
    if(id==='rail-view')passenger=!passenger;
    else north=!north;
    Object.assign(ride,{passenger,north});
    layer.querySelector('[data-rail-side]').hidden=!passenger;
    layer.querySelector('[data-city=rail-view]').textContent=passenger?'Extérieur':'Vue passager';
    layer.querySelector('[data-city=rail-bank]').textContent=north?'Côté baie':'Côté vallée';
    playClick();
  }
  function board(to,next){
    const {station}=current();
    if(distance(station,state.spot)<3.15 || !has3D())depart(to,next);
    // Keep the connection on this particular waypoint, not on the notebook.
    // Cancelling the walk also cancels the planned train.
    else travel({...station,kind:'boarding',to,next});
  }
  function route(v){
    const d=railZone(v);
    if(current()===d) return false;
    board(d.index,v);
    return true;
  }
  function command(id){
    if(id?.startsWith('hall-'))hall.command(id);
    else if(id==='souvenir-turn'){
      const control=layer.querySelector('[data-city=souvenir-turn]');
      if(!inspection||!control||!has3D())return false;
      inspection.reverse=!inspection.reverse;
      control.textContent=inspection.reverse?'Voir la face':'Voir le revers';
      playClick();
    }
    else if(id==='rail-arrive') arrive();
    else if(id==='rail-view'||id==='rail-bank')changeView(id);
    else if(id==='rail-stop') travel(current().station);
    else if(id?.startsWith('rail-')){
      const d=railStops.find(d=>'rail-'+d.index===id);
      if(d && d!==current())board(d.index);
    }else if(id?.startsWith('site-')){
      if(id==='site-summit' && state.champion){travel(summit);return true;}
      const site=current().sites.find(s=>'site-'+s.id===id);
      if(site)travel(site);
    }else return false;
    return true;
  }
  function interact(v){
    if(v.kind==='hall'){
      hall.enter();
    }else if(v.kind==='boarding'){
      depart(v.to,v.next);
    }else if(v.kind==='station'){
      face(0);
      show('station',`<section class="city-caption"><small>Monorail · Ligne des cinq gares</small>
        <h2>${current().title}</h2><p>Choisissez votre destination. Trajet direct et gratuit.</p>
        <nav>${entrance()}${destinations()}${button('walk','Repartir')}</nav></section>`,v);
      playClick();
    }else if(v.id===summit.id && state.champion){
      face(0);
      const all=dawnAvailable(state),won=outposts.filter(q=>beaten(state,q)).length;
      show('site',`<section class="city-caption"><small>Épilogue · Champion de la Cité</small>
        <h2>${summit.title}</h2><p>${summit.text}</p>
        <p>${all?'Les quatre souvenirs se mettent à briller.':'Il manque des signaux du Port et des Jardins. Défis remportés · '+won+'/4.'}</p>
        <nav>${all?button('dawn-start',state.dawn?'Revoir la première rame':'Allumer le signal','primary'):button('trails','Voir les parcours','primary')}
          ${has3D()?button('glove','Voir le gant'):''}${button('walk','Repartir')}${button('map','Plan')}</nav></section>`,v);
      playHarbourSound('bell');
    }else if(v.kind==='site' && v.id!==summit.id){
      const novel=!state.discoveries.includes(v.id);
      if(novel){
        state.discoveries.push(v.id);
        save();
        playHarbourSound('bell');
      }
      const opponent=outposts.find(q=>q.site.id===v.id);
      inspection={...v,reverse:false};
      face(Math.atan2(state.spot.x-v.x,state.spot.z-v.z));
      show('site',`<section class="city-caption"><small>${current().title} · ${state.discoveries.length}/4</small>
        <h2>${v.title}</h2><p>${v.text}</p>
        <p><b>${novel?'Souvenir obtenu':'Souvenir'} · ${v.souvenir}</b></p>
        <nav>${opponent?button('challenge-'+opponent.index,'Défier · '+opponent.title,'primary'):''}
          ${has3D()?button('souvenir-turn','Voir le revers'):''}
          ${button('walk','Repartir')}${button('map','Plan')}</nav></section>`,inspection);
    }else return false;
    return true;
  }
  function tick(elapsed){
    if(!ride)return;
    const duration=reduced?2:transitDuration;
    if(!reduced){
      const label=layer.querySelector('[data-rail-phase]');
      const {phase}=expressTrain(ride,elapsed);
      if(label&&label.textContent!==phase)label.textContent=phase;
    }
    if(!wind&&elapsed>.86){
      wind=true;
      if(soundOn())playHarbourSound('wind');
    }
    const bar=layer.querySelector('progress');
    bar.value=transitDuration*elapsed/duration;
    if(elapsed>=duration)arrive();
  }
  return {menu,arrive,tick,command,route,interact,explore:hall.tick,leave:hall.leave,pick:hall.pick};
}

import { summit, districts, districtOf, railArrival, transitDuration } from '../content/StarTransit.js';
import { distance } from '../content/StarCircuit.js';
import { playHarbourSound, playClick } from '../audio.js';

export function createTransitUI({state,show,travel,walk,save,button,layer,reduced,has3D,face}) {
  let ride;
  const current=()=>districtOf(state.spot);
  const destinations=()=>districts.filter(d=>d!==current()).map(d=>button('rail-'+d.index,d.title)).join('');
  function menu(){
    const d=current();
    return `<fieldset><legend>Monorail · ${d.title}</legend>
      <p>Choisissez un quartier. Le trajet jusqu’à la station est guidé et gratuit.</p>
      <nav>${destinations()}${button('rail-stop','Voir la station')}</nav>
      <p>Souvenirs de voyage · ${state.discoveries.length}/4</p>
      ${d.sites.length?`<nav>${d.sites.map(s=>button('site-'+s.id,
        state.discoveries.includes(s.id)?s.title+' · ✓':s.title)).join('')}</nav>`:
        '<p>Deux souvenirs vous attendent dans chaque quartier desservi.</p>'}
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
    if(!districts[to] || from===to) return;
    ride={from,to,next};
    if(!has3D()){arrive();return;}
    save();
    playHarbourSound('bell');
    show('rail',`<section class="city-caption"><small>Monorail · Départ de ${districts[from].title}</small>
      <h2>${districts[to].title}</h2>
      <p>${next?'Puis à pied vers '+next.title+'.':'Le quai donne sur la place. Consultez le plan pour explorer le quartier.'}</p>
      ${button('rail-arrive','Passer le trajet','primary')}<progress aria-label="Trajet en monorail" max="${transitDuration}" value="0"></progress>
    </section>`,ride);
  }
  function board(to,next){
    const {station}=current();
    if(distance(station,state.spot)<3.15 || !has3D())depart(to,next);
    // Keep the connection on this particular waypoint, not on the notebook.
    // Cancelling the walk also cancels the planned train.
    else travel({...station,kind:'boarding',to,next});
  }
  function route(v){
    const d=districtOf(v);
    if(current()===d) return false;
    board(d.index,v);
    return true;
  }
  function command(id){
    if(id==='rail-arrive') arrive();
    else if(id==='rail-stop') travel(current().station);
    else if(id?.startsWith('rail-')){
      const d=districts.find(d=>'rail-'+d.index===id);
      if(d && d!==current())board(d.index);
    }else if(id?.startsWith('site-')){
      if(id==='site-summit' && state.champion){travel(summit);return true;}
      const site=current().sites.find(s=>'site-'+s.id===id);
      if(site)travel(site);
    }else return false;
    return true;
  }
  function interact(v){
    if(v.kind==='boarding'){
      depart(v.to,v.next);
    }else if(v.kind==='station'){
      face(0);
      show('station',`<section class="city-caption"><small>Monorail · Accès libre</small>
        <h2>${v.title}</h2><p>Quelle direction souhaitez-vous prendre ?</p>
        <nav>${destinations()}${button('walk','Repartir')}</nav></section>`,v);
      playClick();
    }else if(v.id===summit.id && state.champion){
      face(0);
      show('site',`<section class="city-caption"><small>Épilogue · Champion de la Cité</small>
        <h2>${summit.title}</h2><p>${summit.text}</p>
        <nav>${has3D()?button('glove','Voir le gant','primary'):''}${button('walk','Repartir')}${button('map','Plan')}</nav></section>`,v);
      playHarbourSound('bell');
    }else if(v.kind==='site' && v.id!==summit.id){
      const novel=!state.discoveries.includes(v.id);
      if(novel){
        state.discoveries.push(v.id);
        save();
        playHarbourSound('bell');
      }
      face(Math.atan2(state.spot.x-v.x,state.spot.z-v.z));
      show('site',`<section class="city-caption"><small>${current().title} · ${state.discoveries.length}/4</small>
        <h2>${v.title}</h2><p>${v.text}</p>
        <p><b>${novel?'Souvenir obtenu':'Souvenir'} · ${v.souvenir}</b></p>
        <nav>${button('walk','Repartir','primary')}${button('map','Plan')}</nav></section>`,v);
    }else return false;
    return true;
  }
  function tick(elapsed){
    const duration=reduced?2:transitDuration;
    const bar=layer.querySelector('progress');
    bar.value=transitDuration*elapsed/duration;
    if(elapsed>=duration)arrive();
  }
  return {menu,arrive,tick,command,route,interact};
}

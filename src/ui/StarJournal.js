import { dawnAvailable } from '../content/StarCircuit.js';
import { dawnDuration, dawnScenes, itinerary, sceneAt, sceneTime, setTrail } from '../content/StarTrails.js';
import { playHarbourSound } from '../audio.js';

export function cityJournal({state,show,travel,button,layer,reduced,has3D,save,account}){
  let replay,page,paused;
  function open(){
    const items=itinerary(state);
    const rows=items.map(v=>{
      const active=state.trail===v.id;
      return `<article class="city-route" data-mark="${active?'pinned':v.done?'done':''}">
        <div><small>${active?'Suivi · ':''}${v.done?'Terminé · ':''}${v.count}/${v.total}</small>
          <h3>${v.title}</h3><progress value="${v.count}" max="${v.total}" aria-label="${v.title}"></progress>
          <p>${v.caption}</p></div><nav>
          ${v.place?button('track-'+v.id,'↗ '+v.place.title,active?'primary':''):''}
          ${active?button('unpin','Ne plus suivre'):''}
          ${v.id==='dawn'&&v.done?button('dawn-replay','Revoir la scène','primary'):''}
          ${v.id==='valley'&&v.done?button('land-aqueduct','Revenir au belvédère','primary'):''}
          ${v.id==='stones'&&v.done?button(has3D()?'glove':'workshop','Contempler le gant','primary')+button('archive','Cérémonies'):''}
        </nav></article>`;
    });
    show('trails',`<section class="city-sheet"><small>Carnet · ${items.filter(x=>x.done).length}/${items.length} parcours terminés</small>
      <h2>Les pistes de la Cité</h2>
      <p>Choisissez une destination. Le gant vous guidera vers l’étape suivante, même si vous quittez le tournoi. Vous pouvez faire un détour à tout moment.</p>
      <nav>${button('walk','Retour')}${button('map','Plan')}${button('account','Carnet')}</nav>
      <div class="city-journal">${rows.join('')}</div>
    </section>`);
  }
  function frame(n){
    if(n===page)return;
    page=n;
    const scene=dawnScenes[n];
    const get=selector=>layer.querySelector(selector);
    get('small').textContent='Épilogue  ·  '+(n+1)+' / '+dawnScenes.length;
    get('h2').textContent=scene.title;
    get('p').textContent=scene.text;
    get('[data-city=dawn-next]').textContent=page===dawnScenes.length-1?'Terminer':'Plan suivant';
    get('progress').value=page*sceneTime;
    get('[data-city=dawn-back]').disabled=page===0;
    playHarbourSound(['bell','wind','bloom','surf'][n]);
  }
  function begin(repeat){
    if(!dawnAvailable(state)||repeat&&!state.dawn)return;
    replay=repeat;page=-1;paused=reduced||!has3D();
    show('dawn',`<section class="city-caption">
      <div aria-live="polite" aria-atomic="true"><small></small><h2></h2><p></p></div>
      <nav>${button('dawn-next','Plan suivant','primary')}${button('dawn-back','Précédent')}
      ${has3D()&&!reduced?button('dawn-pause','Pause'):''}${button('dawn-skip',repeat?'Retour':'Passer')}</nav>
      <progress max="${dawnDuration}" aria-label="Scène" value="0"></progress>
    </section>`);
    frame(0);
  }
  function end(){
    if(replay){open();return;}
    state.dawn=true;
    if(state.trail==='dawn')delete state.trail;
    save();
    show('morning',`<section class="city-caption"><small>Épilogue terminé · Les quatre témoins</small>
      <h2>La ville se réveille</h2><p>Le jour se lève sur la baie. Retrouvez les duellistes pour une revanche ou prolongez la visite au Club.</p>
      <nav>${button('walk','Explorer','primary')}${button('club','Club de Duel')}${button('trails','Parcours')}</nav></section>`);
    playHarbourSound('bell');
  }
  return {
    command(id,view,time){
      if(id==='trails'){open();return true;}
      if(view==='trails'){
        if(id==='unpin'){delete state.trail;save();open();}
        else if(id==='dawn-replay')begin(true);
        else if(id?.startsWith('track-')){
          const place=setTrail(state,id.slice(6));
          if(place){save();travel(place);}
        }else return false;
      }else if(view==='site'&&id==='dawn-start')begin(false);
      else if(view==='dawn'){
        if(id==='dawn-skip'||id==='dawn-next'&&page===dawnScenes.length-1)end();
        else if(id==='dawn-next'||id==='dawn-back'){
          const i=Math.max(0,page+(id==='dawn-next'?1:-1));
          frame(i); time(i*sceneTime);
        }else if(id==='dawn-pause'){
          paused=!paused;
          layer.querySelector('[data-city=dawn-pause]').textContent=paused?'Reprendre':'Pause';
        }else return false;
      }else return false;
      return true;
    },
    get paused(){return paused;},
    tick(t){
      if(paused)return;
      if(t>=dawnDuration){end();return;}
      frame(sceneAt(t));
      layer.querySelector('progress').value=t;
    },
    back(view){
      if(view==='dawn'){end();return true;}
      if(view==='trails'){account();return true;}
      return false;
    }
  };
}

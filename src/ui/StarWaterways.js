import { docks, nearestDock } from '../content/StarWalkways.js';
import { crossingTime, terminal } from '../content/StarFerries.js';
import { gate,distance,changePassage,passagePhase } from '../content/StarCircuit.js';
import { portLines,stub,finalLine,straitAction,title as quest } from './BayTicket.js';
import { playHarbourSound } from '../audio.js';
import { westBerth,sailingTime } from './BayLink.js';

export function waterwayMenu(button) {
  return `<fieldset><legend>Navettes de la baie</legend>
    <p>Rejoignez un ponton à pied pour naviguer dans la baie. La liaison avec les trois îles des Feux du détroit part du ponton du couchant.</p>
    <nav>${docks.map(d=>button('dock-'+d.id,d.title)).join('')}</nav>
    <nav>${button('to-strait','Embarcadère · Les feux du détroit','primary')}${button('sea-open','Ponton le plus proche')}</nav>
  </fieldset>`;
}

export function waterways({state,show,travel,walk,save,button,layer,reduced,has3D,face,toIslands,soundOn=()=>true}) {
  let booking=null, nextWake=0, cue=-1, crossing;
  function epilogue(){
    const n=passagePhase(state);
    if(n<4)return;
    cue=reduced?-1:0;
    show('dock',`<section class="city-caption bay-scene"><small>${quest} · Épilogue</small>
      <h2>${n===4?'Les deux fanaux':'Le chenal secret'}</h2>
      <p>${finalLine(n)}</p>${stub(n)}
      <nav>${straitAction(state,button)}${button('back-pier','Revenir au ponton','primary')}${button('walk','Repartir')}</nav>
    </section>`,{...westBerth,lastLight:n});
    playHarbourSound('bloom');
  }
  function arrive(){
    if(!booking)return;
    const {to,next}=booking;
    booking=null;
    state.spot=gate(to);
    face(0);
    save();
    playHarbourSound('bell');
    if(next)travel(next);
    else walk();
  }
  function board(from,to,next){
    if(booking||from===to||!docks.includes(to)||!docks.includes(from))return;
    if(distance(from,state.spot)>3.15){
      travel({...from,kind:'embark',to,next});
      return;
    }
    const duration=reduced?2:crossingTime(from,to);
    booking={from,to,duration,next};
    nextWake=.67;
    if(!has3D()){arrive();return;}
    save();
    show('crossing',`<section class="city-caption"><small>Baie · ${from.title}</small><h2>${to.title}</h2>
      <p>${next?'À l’arrivée, continuez à pied vers '+next.title+'.':'Vous pourrez débarquer librement et poursuivre à pied.'}</p>
      ${button('land','Passer la traversée','primary')}<progress aria-label="Traversée" max="${duration}" value="0"></progress>
    </section>`,booking);
    playHarbourSound('bell');
  }
  function interact(point){
    if(point.kind==='embark')board(terminal(point.id),point.to,point.next);
    else if(point.kind==='dock'){
      cue=-1;
      face(Math.PI);
      const others=docks.filter(d=>d!==point);
      const line=point===westBerth?portLines(state):'';
      const phase=passagePhase(state);
      show('dock',`<section class="city-caption${line?' bay-scene':''}"><small>${line?quest:'Navettes de la baie · Accès libre'}</small>
        <h2>${point.title}</h2><p>${line||'Choisissez votre escale.'}</p>
        ${line?stub(phase):''}
        <nav>${button('sea-open','Piloter · '+(state.sounding?.length||0)+'/6 balises')}${others.map(d=>button('sail-'+d.id,d.title)).join('')}${button('walk','Repartir')}</nav>
        ${point===westBerth?`<nav>
          ${line&&!phase?button('ticket-take','Prendre le billet','primary'):''}
          ${phase===2||phase===3?button('ticket-return','Allumer les deux quais','primary'):''}
          ${phase>3?button('ticket-replay','Revoir l’arrivée'):''}
          ${straitAction(state,button)}
          ${button('islands','Campagne I · Les feux du détroit',!line||phase===1?'primary':'')}</nav>`:''}
      </section>`,point);
    }else return false;
    return true;
  }
  return {
    interact,arrive,
    chime(elapsed){
      if(cue===0&&elapsed>=1.55){cue++;playHarbourSound('bell');}
      if(cue===1&&elapsed>=3.83){cue=-1;if(soundOn())playHarbourSound('surf');}
    },
    landing(){
      const n=passagePhase(state);
      show('landing',`<section class="city-caption"><small>Traversée du détroit · Campagne II</small>
        <h2>La cité des dix étoiles</h2>
        <p>${n?portLines(state):state.champion?'Les dix étoiles de votre gant brillent dans les reflets de la baie.':'Collectez les fragments en Duel pour atteindre le Dôme.'}</p>
        <nav>${n===2||n===3?button('ticket-land','Débarquer à la borne','primary'):''}
          ${n>=4?button('ticket-land','Débarquer pour les finales','primary'):''}
          ${button('ashore','Débarquer au couchant','primary')}${button('resume-city',state.intro?'Reprendre à ma position':'Voir le prologue')}</nav>
      </section>`,westBerth);
      playHarbourSound('bell');
    },
    sail(elapsed){
      layer.querySelector('progress').value=elapsed;
      const toggle=layer.querySelector('[data-city=voyage-deck]');
      if(toggle&&crossing){
        crossing.auto=!reduced&&elapsed>sailingTime(reduced)*.67;
        const label=(crossing.deckView??crossing.auto)?'Extérieur':'Depuis le pont';
        if(toggle.textContent!==label)toggle.textContent=label;
      }
      if(elapsed>=sailingTime(reduced))toIslands();
      else if(elapsed>=nextWake){if(soundOn())playHarbourSound('surf');nextWake=elapsed+2.35;}
    },
    route(goal,from=nearestDock(state.spot),to=nearestDock(goal)){
      if(from===to||['embark','dock','boarding'].includes(goal.kind))return false;
      board(from,to,goal);
      return true;
    },
    command(id,view,focus){
      if(id==='land')arrive();
      else if(id==='ticket-land'&&view==='landing'&&passagePhase(state)>=2){
        state.spot=gate(westBerth);
        state.intro=true;
        save();
        interact(westBerth);
      }
      else if(id==='back-pier'&&view==='dock'&&focus?.lastLight)interact(westBerth);
      else if(['ticket-take','ticket-return','ticket-replay'].includes(id)){
        if(view!=='dock'||focus!==westBerth||distance(westBerth,state.spot)>3.15)return true;
        if(id==='ticket-replay')epilogue();
        else if(changePassage(state,id==='ticket-take'?'accept':'finish')){
          save();
          if(id==='ticket-take'){interact(westBerth);playHarbourSound('bell');}
          else epilogue();
        }
      }
      else if(id==='islands'&&view==='dock'&&focus===westBerth&&distance(westBerth,state.spot)<=3.15){
        save();
        if(!has3D()){toIslands();return true;}
        crossing={...westBerth,deckView:null,auto:false};
        show('strait',`<section class="city-caption"><small>Ponton du couchant · Traversée du détroit</small>
          <h2>Vers les quais d’ambre</h2><p>Votre tournoi reste enregistré dans la Cité.</p>
          <nav>${button('skip-voyage','Passer','primary')}${button('voyage-deck','Depuis le pont')}${button('cancel-voyage','Retour au quai')}</nav>
          <progress aria-label="Traversée" max="${sailingTime(reduced)}" value="0"></progress></section>`,crossing);
        nextWake=.67;
        playHarbourSound('bell');
      }
      else if(id==='voyage-deck'&&view==='strait'&&focus===crossing){
        crossing.deckView=!(crossing.deckView??crossing.auto);
        layer.querySelector('[data-city=voyage-deck]').textContent=crossing.deckView?'Extérieur':'Depuis le pont';
      }
      else if(id==='skip-voyage'&&view==='strait')toIslands();
      else if(id==='cancel-voyage'&&view==='strait')interact(westBerth);
      else if(id==='ashore'&&view==='landing'){
        state.spot=gate(westBerth);
        state.intro=true;
        face(0);
        save();
        walk();
      }
      else if(id==='to-strait')travel(westBerth);
      else if(id?.startsWith('dock-'))travel(terminal(id.slice(5)));
      else if(id?.startsWith('sail-'))board(nearestDock(state.spot),terminal(id.slice(5)));
      else return false;
      return true;
    },
    tick(elapsed){
      if(!booking)return;
      if(elapsed>=nextWake&&elapsed+1.24<booking.duration){
        if(soundOn())playHarbourSound('surf');
        nextWake=elapsed+2.35;
      }
      layer.querySelector('progress').value=elapsed;
      if(elapsed>=booking.duration)arrive();
    }
  };
}

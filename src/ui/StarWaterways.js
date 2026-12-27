import { docks, nearestDock } from '../content/StarWalkways.js';
import { crossingTime, terminal } from '../content/StarFerries.js';
import { gate,distance } from '../content/StarCircuit.js';
import { playHarbourSound } from '../audio.js';
import { westBerth,sailingTime } from './BayLink.js';

export function waterwayMenu(button) {
  return `<fieldset><legend>Navettes de la baie</legend>
    <p>Rejoignez un ponton à pied pour naviguer dans la baie. La liaison avec les trois îles des Feux du détroit part du ponton du couchant.</p>
    <nav>${docks.map(d=>button('dock-'+d.id,d.title)).join('')}</nav>
    <nav>${button('to-strait','Embarcadère · Les feux du détroit','primary')}</nav>
  </fieldset>`;
}

export function waterways({state,show,travel,walk,save,button,layer,reduced,has3D,face,toIslands}) {
  let booking=null, nextWake=0;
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
      face(Math.PI);
      const others=docks.filter(d=>d!==point);
      show('dock',`<section class="city-caption"><small>Navettes de la baie · Accès libre</small>
        <h2>${point.title}</h2><p>Choisissez votre escale.</p>
        <nav>${others.map(d=>button('sail-'+d.id,d.title)).join('')}${button('walk','Repartir')}</nav>
        ${point===westBerth?`<nav>${button('islands','Campagne I · Les feux du détroit','primary')}</nav>`:''}
      </section>`,point);
    }else return false;
    return true;
  }
  return {
    interact,arrive,
    landing(){
      show('landing',`<section class="city-caption"><small>Traversée du détroit · Campagne II</small>
        <h2>La cité des dix étoiles</h2>
        <p>Deux étoiles pour débuter le tournoi. Collectez les fragments en Duel pour atteindre le Dôme.</p>
        <nav>${button('ashore','Débarquer au couchant','primary')}${button('resume-city',state.intro?'Reprendre à ma position':'Voir le prologue')}</nav>
      </section>`,westBerth);
      playHarbourSound('bell');
    },
    sail(elapsed){
      layer.querySelector('progress').value=elapsed;
      if(elapsed>=sailingTime(reduced))toIslands();
      else if(elapsed>=nextWake){playHarbourSound('surf');nextWake=elapsed+2.35;}
    },
    route(goal){
      const from=nearestDock(state.spot),to=nearestDock(goal);
      if(from===to||['embark','dock','boarding'].includes(goal.kind))return false;
      board(from,to,goal);
      return true;
    },
    command(id,view,focus){
      if(id==='land')arrive();
      else if(id==='islands'&&view==='dock'&&focus===westBerth&&distance(westBerth,state.spot)<=3.15){
        save();
        if(!has3D()){toIslands();return true;}
        show('strait',`<section class="city-caption"><small>Ponton du couchant · Traversée du détroit</small>
          <h2>Vers les quais d’ambre</h2><p>Votre tournoi reste enregistré dans la Cité.</p>
          <nav>${button('skip-voyage','Passer la traversée','primary')}${button('cancel-voyage','Revenir au ponton')}</nav>
          <progress aria-label="Traversée" max="${sailingTime(reduced)}" value="0"></progress></section>`,westBerth);
        nextWake=.67;
        playHarbourSound('bell');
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
        playHarbourSound('surf');
        nextWake=elapsed+2.35;
      }
      layer.querySelector('progress').value=elapsed;
      if(elapsed>=booking.duration)arrive();
    }
  };
}

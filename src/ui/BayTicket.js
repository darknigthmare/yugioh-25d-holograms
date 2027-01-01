import { beaten, outposts, passagePhase } from '../content/StarCircuit.js';
import { seriesProgress } from '../content/StraitFinals.js';

export const title='Le billet sans nom';
const pattern=['','','ambre','marée','ambre','marée'];
const field=['','','verre d’ambre','balises basses','verre d’ambre','balises basses'];
const ending=[
  'Sur chaque quai, les deux moitiés de l’étoile se rejoignent dans le verre. La lumière du phare est visible depuis le dernier train. Les familles du port peuvent enfin attendre la rame sur le bon quai.',
  'Les deux moitiés de l’étoile s’emboîtent. Une ligne turquoise s’allume sous les pontons. Le bac quitte le port dans le noir. À travers le plancher, on distingue chaque balise du chenal.'
];
export const finalLine=phase=>ending[phase-4];
export function straitAction(state,button){
  const series=seriesProgress(state);
  if(!series)return '';
  return button('strait-series',series.tally===2?'Finales du détroit · ✓':'Finales du détroit · '+series.tally+'/2','primary');
}
export function stub(phase){
  if(!phase)return '';
  const label=phase===1?'Première empreinte':phase<4?'Retour à valider':'Passage rétabli';
  return `<div class="bay-ticket" data-signal="${phase}" data-shade="${pattern[phase]}">
    <i aria-hidden="true">★</i><div><small>${label}${field[phase]?' · '+field[phase]:''}</small>
    <strong>Port<span> des lanternes</span>  ⇄  Quais d’ambre</strong></div><b aria-hidden="true">${phase===1?'01':phase<4?'02':'03'}</b>
  </div>`;
}
export function notice(state,button){
  const n=passagePhase(state),found=state.discoveries.includes('harbour');
  const ready=found&&beaten(state,outposts[0]);
  return `<fieldset class="bay-pass"><legend>${title} · ${!n?0:n===1?1:n<4?2:3}/3</legend>
    ${stub(n)}
    <p>${n>=4?'Les deux quais partagent désormais un signal. Vous pouvez revoir l’arrivée.':
       n>=2?'Le poinçon est complet. Rejoignez le ponton du couchant pour éclairer le détroit.':
       n?'Sur les îles, rallumez la première lentille et retrouvez le manifeste. Montrez le billet au Cadet de la salle.':
       ready?'Le poinçon de votre billet dessine une demi-étoile. Au ponton du couchant, le pilote attend le second morceau.':
       found?'Battez le duelliste du Quai des départs pour découvrir à qui appartient le billet de nuit.':
       'Trouvez le billet de nuit à la Jetée des lanternes. Un Duel au Port vous ouvrira une piste jusqu’aux îles.'}</p>
    <nav>${straitAction(state,button)}${ready?button('to-strait','Ponton du couchant','primary'):found?
      button('challenge-8','Quai des départs'):button('find-harbour','Jetée des lanternes')}</nav>
    <small>Quête facultative · Sauvegardée dans le carnet du tournoi</small>
    </fieldset>`;
}

export function portLines(state){
  switch(passagePhase(state)){
    case 0:return beaten(state,outposts[0])?'Deux billets, le même nom. Tu vois la moitié d’étoile sur le bord ? Mon frère a confié l’autre au premier duelliste des quais d’ambre.':'';
    case 1:return 'Le verre du fanal est fendu. Va voir le Cadet de la salle sur les quais d’ambre. Il saura quoi faire du billet.';
    case 2:return 'Le cadet a envoyé un éclat d’ambre. Insère ton billet dans la borne pour rallumer les fanaux des deux quais.';
    case 3:return 'Le cadet a gravé une ligne de balises. Insère ton billet dans la borne pour tracer la route entre les deux quais.';
    case 4:return 'Depuis le train, on distingue le feu de l’autre quai. Le cadet laisse sa lampe allumée.';
    case 5:return 'Le pilote suit les balises sous la surface. Les navires peuvent rentrer sans révéler le chenal.';
  }
}
export function islandClues(state,wins){
  return {first:wins>0,manifest:state.found.includes('memory-0')};
}
export function islandNote(phase,clues,guest=false){
  if(!phase)return '';
  if(phase===1){
    if(!clues.first)return 'Il faut rallumer la première lentille. Gagnez le Duel du Cadet de la salle.';
    if(!clues.manifest)return 'Le demi-poinçon ne suffit pas. Le manifeste se trouve près des caisses, à l’ouest des quais d’ambre.';
    return guest?'Ces entailles sur le manifeste… Ton billet les complète ! On peut guider le bac avec le verre du phare, ou par les balises immergées. Que veux-tu rapporter au pilote ?':
      'Remettez le billet et le manifeste au Cadet de la salle. Vous choisirez le signal des deux quais.';
  }
  if(phase<4)return 'Le billet porte la seconde empreinte. Ramenez-le au ponton du couchant, dans la Cité, pour allumer les deux quais.';
  return phase===4?'Du haut de la jetée, on voit les fanaux se répondre. Quand le train s’arrête au marché, je lève ma lampe.':
    'On ne voit rien du large. À bord, les balises sous la coque dessinent une étoile à mesure que le bac approche.';
}

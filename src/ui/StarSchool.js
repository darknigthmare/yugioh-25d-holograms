import { exercises,solves } from '../content/StarPractice.js';
import { workshops,workshopDone } from '../content/StarWorkshops.js';
import { chainLessons,chainGroups } from '../content/StarChainLessons.js';
import { schools } from '../content/StarWalkways.js';
import { allLoadouts,displays } from '../content/StarCircuit.js';
import { playClick,playSummon } from '../audio.js';

const procedures=['tribute','ritual','fusion','synchro','xyz','link'];
const typeOf=e=>allLoadouts.findIndex(([id])=>id===e.deck);
const lessons=v=>exercises.filter(e=>(typeOf(e)<3)===(v.x<0));
const completed=(state,v)=>lessons(v).filter(e=>state.practice.includes(e.id)).length;

function rank(card){
  if(card.linkRating)return 'Lien-'+card.linkRating;
  if(card.rank)return 'Rang '+card.rank;
  if(!card.level)return card.card_type==='trap'?'Piège':'Magie';
  return 'Niv. '+card.level+(card.type?.includes('Tuner')?' · Syntoniseur':card.race==='Spellcaster'?' · Magicien':'');
}

export function schoolStops(state){
  return `<div class="city-stops">${schools.map(v=>`<button data-city="school-${v.id}">
    <small>Entraînement · ${completed(state,v)}/6</small><strong>${v.title}</strong><span>${v.skills}</span></button>`).join('')}</div>`;
}
export function chainStop(state,v,button){
  const group=+(v.x>0);
  const items=chainLessons.filter(x=>x.group===group);
  const total=items.filter(x=>state.chains?.includes(x.id)).length;
  return button('chain-court-'+v.id,chainGroups[group]+' · '+total+'/'+items.length);
}

export function createSchool({state,show,travel,button,layer,save}){
  let current,active,won;
  const selected=new Set();
  function menu(v=current){
    current=v;
    active=null;
    const items=lessons(v);
    show('school',`<section class="city-sheet"><small>Entraînement libre · ${completed(state,v)}/6</small>
      <h2>${v.title}</h2><p>Choisissez les cartes sur le Terrain ou dans votre main. Chaque exercice se joue sans mise. Vous pouvez essayer plusieurs solutions.</p>
      <nav>${button('combos','Combinaisons guidées · '+workshops.filter(w=>(w.deck<3)===(v.x<0)&&workshopDone(state,w)).length+'/6','primary')}${chainStop(state,v,button)}</nav>
      <div class="city-stops">${items.map(e=>`<button class="school-lesson" data-city="lesson-${e.id}">
        <img src="${e.target.src}" alt=""><span><small>${allLoadouts[typeOf(e)][1]} · ${e.id.at(-1)}</small>
        <strong>${e.target.name}</strong>${state.practice.includes(e.id)?'✓ Réussi':'À jouer'}</span></button>`).join('')}</div>
      <p>Les exercices n’accordent ni étoile ni finition du gant. Pour en gagner, remportez un Duel du tournoi.</p>
      <nav>${button('walk','Explorer','primary')}${button('club','Club de Duel')}${button('school-'+schools[+(v.x<0)].id,'Autre cour')}${button('map','Plan')}</nav></section>`,v);
  }
  function board(e){
    active=e;
    won=false;
    selected.clear();
    const card=(c,i,zone)=>`<button type="button" class="drill-card" data-city="slot-${i}" aria-pressed="false"
        aria-label="${zone} · ${c.name} · ${rank(c)}" title="${c.name}">
        <span>${zone}</span><img src="${c.src}" alt=""><b>${rank(c)}</b><strong>${c.name}</strong></button>`;
    const deck=typeOf(e);
    const slots=e.slots.map(({card:c,zone},i)=>card(c,i,zone));
    const onField=e.slots.map(({zone})=>zone.startsWith('Monstre')||zone.startsWith('Zone Extra'));
    const pile=field=>slots.filter((_,i)=>onField[i]===field).join('');
    show('exercise',`<section class="city-sheet" data-summon="${procedures[deck]}">
      <small>${current.title} · ${allLoadouts[deck][1]} ${e.id.at(-1)}/2</small>
      <div class="drill-goal"><img src="${e.target.src}" alt=""><div><h2>${e.goal}</h2>
      <p>${e.setup} <b>${rank(e.target)}</b></p></div></div>
      <div class="drill-field" role="group" aria-label="Cartes disponibles">
        <div>${pile(true)}</div>${pile(false)?`<div>${pile(false)}</div>`:''}
      </div>
      <p class="drill-readout" role="status">Touchez une carte pour la sélectionner. Touchez-la à nouveau pour l’enlever.</p>
      <div class="drill-actions"><nav>${button('check','Valider','primary')}${button('hint','Indice')}${button('clear','Effacer')}${button('lessons','Exercices')}</nav></div>
      <details class="drill-info"><summary>Consulter les textes des cartes</summary>
      ${[e.target,...new Set(e.slots.map(s=>s.card))].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i).map(c=>
        `<p><b>${c.name} · ${rank(c)}</b><br>${c.rulesText||c.desc||''}</p>`).join('')}</details>
    </section>`,current);
    playClick();
  }
  function note(text,success=false){
    const status=layer.querySelector('.drill-readout');
    status.textContent=text;
    status.classList.toggle('correct',success);
  }
  function validate(){
    if(!solves(active,selected)){
      note(selected.size?'Ces cartes ne permettent pas cette Invocation. Modifiez la sélection ou consultez l’indice.':'Sélectionnez d’abord les cartes à utiliser.');
      return;
    }
    const deck=typeOf(active);
    won=true;
    if(!state.practice.includes(active.id)){
      state.practice.push(active.id);
      save();
    }
    playSummon(0,procedures[deck]);
    const sheet=layer.querySelector('.city-sheet');
    sheet.classList.add('summoned');
    sheet.querySelectorAll('.drill-card').forEach(el=>{el.disabled=true;});
    note('Invocation réussie ! '+active.explanation,true);
    const items=lessons(current);
    const next=items.find(e=>!state.practice.includes(e.id));
    const actions=sheet.querySelector('.drill-actions');
    actions.innerHTML=`<nav>${next?button('lesson-'+next.id,'Exercice suivant','primary'):button('lessons','Cour terminée · 6/6','primary')}
      ${button('lesson-'+active.id,'Rejouer')}${button('display-'+displays[deck].number,'Voir le Deck')}${button('walk','Repartir')}</nav>`;
    actions.querySelector('button').focus({preventScroll:true});
    sheet.querySelector('.drill-readout').scrollIntoView({block:'nearest'});
  }
  function command(id){
    if(id?.startsWith('school-'))travel(schools.find(v=>'school-'+v.id===id));
    else if(id==='lessons'&&current)menu();
    else if(id?.startsWith('lesson-')&&current){
      const e=lessons(current).find(e=>'lesson-'+e.id===id);
      if(e)board(e);
    }else if(!active||won)return false;
    else if(id?.startsWith('slot-')){
      const i=Number(id.slice(5)),slot=active.slots[i];
      if(!slot)return false;
      if(!selected.delete(i))selected.add(i);
      layer.querySelector('[data-city="slot-'+i+'"]').setAttribute('aria-pressed',String(selected.has(i)));
      note(selected.size+' sélectionnée'+(selected.size===1?'':'s')+' · '+slot.card.name+' · '+slot.zone+' · '+rank(slot.card));
      playClick();
    }else if(id==='check')validate();
    else if(id==='hint')note(active.hint);
    else if(id==='clear'){
      selected.clear();
      layer.querySelectorAll('.drill-card').forEach(el=>el.setAttribute('aria-pressed','false'));
      note('Sélection effacée.');
    }else return false;
    return true;
  }
  return {menu,command};
}

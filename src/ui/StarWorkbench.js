import { workshops,markWorkshop,workshopDone } from '../content/StarWorkshops.js';
import { allLoadouts } from '../content/StarCircuit.js';
import { schools } from '../content/StarWalkways.js';
import { playClick,playSummon,playActivation } from '../audio.js';
import { createChainTable } from './StarChainTable.js';
import { chainStop } from './StarSchool.js';

const procedures=['tribute','ritual','fusion','synchro','xyz','link'];
const type=w=>allLoadouts[w.deck][1];
// Keep the full database names in the tooltip, the accessible label, the
// reference sheet and the result, even on a five-column phone board.
const shortNames={
  89631139:'Dragon Blanc',23995346:'Dragon Ultime',84013237:'Utopie',97590747:'La Jinn',
  48305365:'Assaillant',13039848:'Soldat de Pierre',5405694:'Soldat du Lustre',
  66602787:'Saggi',44508094:'Dragon Poussière',77637979:'LANphor­hynchus',
  63977008:'Robot Synchro.',24094653:'Poly­méri­sation',55761792:'Rituel du Lustre'
};
const smallName=c=>shortNames[Number(c.id)]||c.name;
const rank=c=>c.linkRating?'Lien-'+c.linkRating:c.rank?'Rang '+c.rank:c.level?'Niv. '+c.level:'Magie';
const keyLabel=(v)=>v.zone==='field'?(v.index>=5?'Extra '+(v.index-4):'Zone '+(v.index+1)):
  v.zone==='extra'?'Extra Deck':v.zone==='grave'?'Cimetière':v.zone==='spell'?'Magie':'Main';
const stats=c=>c.linkRating?'ATK '+c.atk:'ATK '+c.atk+' · DEF '+c.def;
const action=(k,label,attr='')=>`<button type="button" data-city="pick-${k}" ${attr}>${label}</button>`;

function drawBoard(frame){
  const options=new Map(frame.options.map(c=>[c.key,c]));
  const row=name=>frame.cards.filter(x=>x.zone===name);
  function card(c){
    const type=keyLabel(c), op=options.get(c.key);
    const label=op?.label||(c.overlay?c.overlay+' Matériels':rank(c.card));
    const hidden=c.faceDown?' · verso':'';
    const note=label+' · '+type+hidden+' · '+c.card.name+(op?' · '+rank(c.card):'');
    return action(c.key,`<img src="${c.card.src}" alt=""><b>${label}</b>
      <span>${smallName(c.card)}</span>${c.faceDown?'<em>Verso</em>':''}`,
      `class="bench-card${op?' offered':''}" aria-label="${note}" title="${note}"${op?` aria-pressed="${op.selected}"`:''}`);
  }
  function slot(i){
    const c=row('field').find(t=>t.index===i);
    if(c)return card(c);
    const k='zone-'+i,place=options.get(k);
    if(place)return action(k,`<strong>＋</strong>${place.label}`,'class="bench-zone offered"');
    return `<span class="bench-empty" aria-hidden="true">${i<5?i+1:'E'+(i-4)}</span>`;
  }
  function pile(title,items){
    return items.length?`<div class="bench-pile"><small>${title}</small><div>${items.map(card).join('')}</div></div>`:'';
  }
  const upper=row('field').some(x=>x.index>4)||options.has('zone-5')||options.has('zone-6');
  return `<div class="bench-table" aria-label="Zones du Duel">
    ${upper?`<div class="bench-extra">${slot(5)}${slot(6)}</div>`:''}
    <div class="bench-floor">${[0,1,2,3,4].map(slot).join('')}</div>
    <div class="bench-piles">${pile('Main',row('hand'))}${pile('Extra Deck',row('extra'))}${pile('Magie activée',row('spell'))}${pile('Cimetière',row('grave'))}</div>
  </div>`;
}

function guide(w,frame,k){
  const v=frame.cards.find(x=>x.key===k);
  if(!v)return 'Cette action ne figure pas parmi les choix disponibles.';
  const title=v.card.name+' · '+keyLabel(v)+' · ';
  if(frame.kind==='zone')return title+'Sélectionnez une zone libre marquée du signe +.';
  if(frame.kind==='won')return title+(v.overlay?v.overlay+' Matériels attachés.':rank(v.card));
  if(v.zone==='grave'&&w.deck===2&&v.code===89631139)
    return title+'Polymérisation ne peut pas utiliser cette carte depuis le Cimetière. Rappelez-la d’abord.';
  if(v.zone==='extra'||v.code===24094653||v.code===55761792)return title+'Les conditions ne sont pas encore réunies. '+w.hint;
  if(frame.kind==='card'||frame.kind==='group')return title+'La carte ne correspond pas au choix demandé.';
  return title+rank(v.card)+'. '+(v.card.level?stats(v.card)+'. ':'')+'Consultez l’indice si nécessaire.';
}

export function createWorkbench({state,show,travel,button,layer,save,has3D,celebrate}){
  let attempt=null,serial=0,w=null,current=null,scene=null;
  const chains=createChainTable({state,show,travel,button,layer,save,has3D,celebrate});
  function dispose(){
    chains.dispose();
    serial++;
    attempt?.close();
    attempt=null;
  }
  function catalogue(court=current){
    if(!court)return;
    const west=court.x<0;
    current=schools[+!west];
    const items=workshops.filter(x=>(x.deck<3)===west);
    show('combos',`<section class="city-sheet"><small>${current.title} · ${items.filter(x=>workshopDone(state,x)).length}/6</small>
      <h2>Combinaisons guidées</h2><p>Jouez chaque étape sur le plateau. Le moteur du Duel vérifie les choix. Ces positions préparées ne coûtent aucune étoile.</p>
      <nav>${button('lessons','Exercices courts')}${chainStop(state,current,button)}${button('walk','Repartir')}</nav>
      <div class="city-stops bench-menu">${items.map(x=>`<button class="school-lesson" data-city="combo-${x.id}">
        <img src="${x.target.src}" alt=""><span><small>${type(x)} · ${x.number}</small>
        <strong>${x.name}</strong>${workshopDone(state,x)?'✓ Réussi':'Jouer'}</span></button>`).join('')}</div>
      <p>Les finitions du gant restent réservées aux victoires en Duel.</p>
      <nav>${button('other-combos','Autre cour')}${button('club','Club de Duel')}${button('map','Plan')}</nav></section>`,current);
  }
  function render(note,focusKey){
    const frame=attempt.snapshot(),won=frame.kind==='won';
    const option=k=>frame.options.find(x=>x.key===k);
    const buttons=frame.kind==='trigger'?action('yes','Activer','class="primary"')+action('no','Passer'):
      option('ok')?action('ok','Confirmer','class="primary"'+(option('ok').disabled?' disabled':'')):'';
    const deck=type(w);
    const subject=layer.querySelector('.bench-play');
    const next=workshops.find(x=>(x.deck<3)===(w.deck<3)&&!workshopDone(state,x));
    const status=won?'Invocation réussie':frame.kind==='blocked'?'À reprendre':deck+' · '+w.number+'/2';
    subject.dataset.phase=frame.kind;
    const previous=subject.querySelector('.bench-scroll')?.scrollTop||0;
    subject.innerHTML=`<div class="bench-scroll"><div class="bench-title"><img src="${w.target.src}" alt="">
      <div><small>${status}</small><h2>${won?w.target.name:w.name}</h2>
      <p>${won?stats(w.target):w.prompt}</p></div></div>
      <div class="bench-status"><p role="status">${note||frame.message}</p>${buttons?'<nav>'+buttons+'</nav>':''}</div>
      ${drawBoard(frame)}
      <details class="drill-info"><summary>Cartes et fonctionnement</summary>
      <p>Le plateau utilise les cartes du Deck ${deck} en Main Phase 1. Les emplacements des Magies et la position des monstres sont choisis automatiquement. Seules les actions de cet atelier sont présentées. Vous pouvez revenir sur un choix.</p>
      ${[...new Set([Number(w.target.id),...w.hand,...w.field.map(Math.abs),...w.grave])].map(code=>{
        const c=w.lookup(code);
        return `<p><b>${c.name} · ${rank(c)}</b><br>${c.rulesText||c.desc||''}</p>`;
      }).join('')}</details></div>
      <nav class="bench-actions" aria-label="Actions de l’atelier">${won?
        (next?button('combo-'+next.id,'Suivant','primary'):button('other-combos','Autre cour','primary')):
        (frame.moves?button('bench-undo','Annuler'):'')+button('bench-tip','Indice')}
        ${button('bench-reset',won?'Rejouer':'Repartir à zéro')+button('combos','Exercices')}</nav>`;
    const keep=focusKey&&[...subject.querySelectorAll('.offered')].find(el=>el.dataset.city==='pick-'+focusKey);
    const el=keep||subject.querySelector('.bench-status button:not(:disabled), .offered, .bench-actions button');
    el?.focus({preventScroll:true});
    const body=subject.querySelector('.bench-scroll');
    if(keep)body.scrollTop=previous;
    if(el&&body.contains(el)&&!keep&&el.getBoundingClientRect().top>body.getBoundingClientRect().bottom-35){
      body.scrollTop=Math.max(0,subject.querySelector('.bench-status').offsetTop-4);
    }
  }
  function failed(){
    dispose();
    layer.querySelector('.bench-play').innerHTML=`<h2>Atelier interrompu</h2>
      <p role="alert">Impossible de charger ou de poursuivre cette position. Le tournoi et votre Duel sont conservés.</p>
      <nav>${button('bench-reset','Réessayer','primary')}${button('combos','Exercices')}</nav>`;
    layer.querySelector('.bench-play button').focus({preventScroll:true});
  }
  async function start(item,history=[]){
    if(!workshops.includes(item)||!current||(current.x<0)!==(item.deck<3))return;
    dispose();
    w=item;
    scene={...current,bench:{deck:w.deck,card:Number(w.target.id),won:false}};
    show('workbench',`<section class="city-sheet bench-play" data-flat="${!has3D()}">
      <small>${type(w)}</small><h2>${w.name}</h2><p role="status">Préparation du plateau…</p>
      <nav>${button('combos','Exercices')}</nav></section>`,scene);
    const token=++serial;
    let loaded;
    try{
      const {openWorkshop}=await import('../core/native/NativeWorkshop.js');
      if(token!==serial)return;
      loaded=await openWorkshop(w);
      if(token!==serial){loaded.close();return;}
      attempt=loaded;
      for(const k of history)if(!attempt.play(k))throw new Error('Choix périmé');
      render();
    }catch{
      loaded?.close();
      if(token===serial)failed();
    }
  }
  function command(id,view){
    if(chains.command(id,view))return true;
    if(view==='combos'||view==='workbench'){
      if(id==='other-combos'){travel({...schools[+(current.x<0)],combos:true});return true;}
      if(id?.startsWith('combo-')){start(workshops.find(x=>'combo-'+x.id===id));return true;}
    }
    if(view!=='workbench')return false;
    if(id==='combos'){catalogue();return true;}
    if(id==='bench-reset'){start(w);return true;}
    if(!attempt)return false;
    if(id==='bench-undo'){
      const seq=attempt.history();
      if(seq.length&&!scene.bench.won)start(w,seq.slice(0,-1));
      return true;
    }
    const note=layer.querySelector('.bench-status p');
    function explain(text){
      note.textContent=text;
      note.closest('.bench-scroll').scrollTop=0;
    }
    if(id==='bench-tip'){explain(w.hint);return true;}
    if(!id?.startsWith('pick-'))return false;
    try{
      const k=id.slice(5),before=attempt.snapshot();
      if(!attempt.play(k)){explain(guide(w,before,k));return true;}
      const frame=attempt.snapshot();
      if(frame.kind==='won'&&frame.confirmed){
        scene.bench.won=true;
        if(markWorkshop(state,w))save();
        celebrate();
        playSummon(0,procedures[w.deck]);
      }else if(before.kind==='command'&&before.cards.some(c=>c.key===k&&c.card.card_type==='spell'))playActivation('normal');
      else playClick();
      render(null,frame.kind===before.kind?k:null);
    }catch{failed();}
    return true;
  }
  return {command,catalogue,dispose,court:()=>current,chains};
}

import { chainLessons,chainGroups,chainNotes } from '../content/StarChainLessons.js';
import { schools } from '../content/StarWalkways.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { cardIdentity } from './CardIdentity.js';
import { tokenFrenchNameById } from './TokenNames.js';
import { playClick,playActivation,playSummon,playLpLoss } from '../audio.js';
import { escapeHtml } from '../security.js';

const image=code=>getLocalCardImagePath(code,'small')||getNativeCardReferenceArt(code)?.small?.assetPath;
const name=code=>cardIdentity(code)?.fr||tokenFrenchNameById(code)||'Carte face verso';
const shortNames={
  89631139:'Dragon Blanc',14558127:'Floraison',5318639:'Typhon',44508094:'Dragon Poussière',
  71625222:'Magicien du Temps',63977008:'Robot',82460246:'Calarium',4215636:'Temple',
  71645242:'Jardin',10000020:'Slifer',87902575:'Vision',97590747:'La Jinn',
  14087893:'Livre',26905245:'Slime',44095762:'Miroir',15025844:'Elfe'
};
const short=code=>shortNames[code]||name(code);
const zoneText={grave:'Cimetière',banished:'Banni',hand:'Main',deck:'Deck',field:'Monstre',arena:'Terrain',set:'Magie / Piège'};
const pick=(key,caption,attr='')=>`<button type="button" data-city="link-pick-${key}" ${attr}>${caption}</button>`;

function fieldCards(frame,controller){
  const cards=frame.cards.filter(x=>x.controller===controller);
  const zone=group=>cards.filter(x=>group.includes(x.zone));
  const owner=controller?'Adversaire':'Vous';
  const render=c=>{
    const op=frame.options.find(x=>x.key===c.key);
    const stat=c.zone==='field'&&!c.faceDown?(c.defending?'DEF '+c.defense:'ATK '+c.attack):'';
    const caption=op?.label||stat||(c.faceDown?'Verso':zoneText[c.zone]);
    const note=[owner,zoneText[c.zone],name(c.code),caption].join(' · ');
    return pick(c.key,`${c.code?`<img src="${image(c.code)}" alt="">`:'<i></i>'}<b>${caption}</b><span>${escapeHtml(short(c.code))}</span>`,
      `class="chain-slot${op?' offered':''}" aria-label="${escapeHtml(note)}" title="${escapeHtml(note)}"`);
  };
  const main=zone(['arena','set','field']);
  const pile=(label,list)=>list.length?`<div class="chain-pile"><small>${label}</small><div>${list.map(render).join('')}</div></div>`:'';
  const grave=zone(['grave']);
  const expand=grave.some(c=>frame.options.some(op=>op.key===c.key));
  return `<section class="chain-half" data-owner="${controller}" aria-label="${owner}">
    <header>${owner} <b>${frame.lp[controller].toLocaleString('fr-FR')} LP</b></header>
    <div class="chain-cards">
      ${pile('Terrain',main)}${pile('Main',zone(['hand']))}${pile('Deck',zone(['deck']))}
      ${pile('Cimetière'+(grave.length>1&&!expand?' ×'+grave.length:''),expand?grave:grave.slice(-1))}
      ${pile('Banni',zone(['banished']))}
    </div></section>`;
}

function track(row,index){
  if(!row)return '';
  const count=row.filter(v=>v.solved).length;
  return `<section class="chain-track"><small>Chaîne ${index+1} · ${count===row.length?'Résolue':row.some(v=>v.solving)?'Résolution':'Construction'}</small>
    <ol>${row.map(v=>{
      const state=v.negated?'Activation annulée':v.disabled?'Effet annulé':v.solved?'Résolu':v.solving?'En résolution':'En attente';
      return `<li data-owner="${v.controller}" class="${v.disabled||v.negated?'denied':v.solved?'resolved':v.solving?'solving':'added'}">
        <button type="button" data-city="link-read-${v.number}" title="${escapeHtml(name(v.code))} · ${state}"
          aria-label="Examiner le Maillon ${v.number} · ${v.controller?'Adversaire':'Vous'} · ${escapeHtml(name(v.code))} · ${state}">
        <strong>${v.number}</strong><span>${v.controller?'Adv.':'Vous'}</span>
        <b>${escapeHtml(short(v.code))}</b><em>${state}</em></button></li>`;
    }).join('')}</ol></section>`;
}

function report(frame){
  const piles=frame.cards.filter(c=>c.zone==='grave');
  const cards=[...new Set(frame.cards.map(c=>c.code).filter(Boolean))];
  return `<details class="drill-info"><summary>Cartes visibles et effets utiles</summary>
    <div class="chain-library">${cards.map(code=>`<button type="button" data-city="link-zoom-${code}">
      <img src="${image(code)}" alt=""><span><b>${escapeHtml(name(code))}</b> ${chainNotes[code]||''}</span>
      </button>`).join('')}</div></details><details class="drill-info"><summary>Journal des Maillons et Cimetières</summary>
    ${frame.chains.map((row,index)=>`<p><b>Chaîne ${index+1}</b> · Résolution du dernier au premier Maillon</p>
      <ol>${row.slice().reverse().map(v=>`<li>Maillon ${v.number} · ${v.controller?'Adversaire':'Vous'} · ${escapeHtml(name(v.code))}
        ${v.negated?'· activation annulée':v.disabled?'· effet annulé':v.solved?'· résolu':v.solving?'· en résolution':'· en attente'}</li>`).join('')}</ol>`).join('')}
    ${[1,0].map(i=>`<p>${i?'Cimetière adverse':'Votre Cimetière'} · ${piles.filter(v=>v.controller===i).map(c=>escapeHtml(name(c.code))).join(', ')||'vide'}</p>`).join('')}
    <p>Touchez un Maillon pour le relire. Le moteur de Duel calcule les réponses possibles, les changements de zone et les LP. L’adversaire et le placement sont automatiques. Les cartes des Decks ne sont visibles que pendant une sélection.</p>
    </details>`;
}

export function createChainTable({state,show,travel,button,layer,save,has3D,celebrate}){
  let current,attempt,lesson,scene,serial=0;
  const done=x=>state.chains?.includes(x.id);
  const items=()=>chainLessons.filter(x=>x.group===+(current.x>0));
  function dispose(){
    serial++;
    attempt?.close();
    attempt=null;
  }
  function catalogue(court=current){
    current=schools[+(court.x>0)];
    const list=items();
    const group=list[0].group;
    show('chains',`<section class="city-sheet"><small>${current.title} · ${list.filter(done).length}/${list.length}</small>
      <h2>${chainGroups[group]}</h2><p>${group?'Placez les effets obligatoires, puis les effets optionnels. Dans chaque groupe, le joueur du tour commence. La Chaîne se résout en sens inverse.':'Touchez une carte éclairée pour jouer, ou passez la priorité. Une fenêtre refermée peut laisser passer votre chance.'}</p>
      <nav>${button('chain-court-'+schools[1-group].id,chainGroups[1-group])}${button('lessons','Cour')}</nav>
      <div class="city-stops bench-menu">${list.map(x=>`<button type="button" class="school-lesson" data-city="chain-play-${x.id}">
        <img src="${image(x.cover)}" alt=""><span><small>${String(x.number).padStart(2,'0')} · ${x.foe||x.attack?'Tour adverse':'Votre tour'}</small>
        <strong>${x.name}</strong>${done(x)?'✓ Réussi':'Jouer'}</span></button>`).join('')}</div>
      <p>Chaque exercice est indépendant. Vous pouvez revenir sur un choix et recommencer sans mise.</p>
      <nav>${button('walk','Repartir','primary')}${button('club','Club de Duel')}${button('map','Plan')}</nav></section>`,current);
  }
  function explain(text){
    const status=layer.querySelector('.chain-note');
    status.textContent=text;
    layer.querySelector('.bench-scroll').scrollTop=0;
  }
  function project(code,number){
    scene.bench.active=number;
    scene.bench.card=code||lesson.cover;
    for(const b of layer.querySelectorAll('.chain-track button')){
      b.setAttribute('aria-pressed',String(b.dataset.city==='link-read-'+number));
    }
    celebrate(false);
  }
  function inspect(c,title){
    if(!c.code){explain('Carte adverse face verso.');return;}
    project(c.code,c.number);
    const stat=c.zone==='field'&&!c.faceDown?' · ATK '+c.attack+' · DEF '+c.defense:'';
    const info=chainNotes[c.code];
    explain(title+' · '+name(c.code)+stat);
    if(info){
      const line=document.createElement('span');
      line.textContent=info;
      layer.querySelector('.chain-note').append(line);
    }
  }
  function render(frame){
    const won=frame.kind==='won',finished=won||frame.kind==='blocked';
    const next=items().find(x=>!done(x));
    const subject=layer.querySelector('.chain-play');
    const pass=frame.options.find(op=>op.key==='pass');
    const status=won?'Objectif atteint':finished?'À reprendre':frame.kind==='order'?'Ordre obligatoire':
      frame.kind==='trigger'?'Effet optionnel':frame.windowLabel||({open:'Main Phase 1',card:'Choix de carte',response:'Réponse rapide'})[frame.kind];
    const last=frame.chains.at(-1);
    subject.dataset.phase=frame.kind;
    subject.innerHTML=`<div class="bench-scroll">
      <div class="bench-title"><img src="${image(lesson.cover)}" alt=""><div>
        <small>${lesson.foe||lesson.attack?'Tour adverse':'Votre tour'} · ${lesson.number}/8</small><h2>${lesson.name}</h2><p>${lesson.goal}</p>
      </div></div>
      <div class="bench-status"><div role="status"><small>${status}</small><p>${frame.message}</p><p class="chain-note"></p></div>
        ${pass?`<nav>${pick('pass',pass.label)}</nav>`:''}</div>
      <div class="chain-board">${fieldCards(frame,1)}${track(last,frame.chains.length-1)}${fieldCards(frame,0)}</div>
      ${report(frame)}
      </div>
      <nav class="bench-actions" aria-label="Actions de la Chaîne">${won?
        (next?button('chain-play-'+next.id,'Suivant','primary'):button('chain-court-'+schools[1-lesson.group].id,'Autre cour','primary')):
        (frame.moves?button('link-undo','Annuler'):'')+button('link-tip','Indice')}
        ${button('link-reset',finished?'Rejouer':'Reprendre')}${button('link-list','Exercices')}
      </nav>`;
    scene.bench.links=last;
    const currentLink=last?.find(v=>v.solving&&!v.solved)||last?.at(-1);
    project(currentLink?.code,currentLink?.number);
    const target=subject.querySelector('.offered, .bench-actions button');
    target?.focus({preventScroll:true});
    const body=subject.querySelector('.bench-scroll');
    body.scrollTop=0;
    if(!finished&&target&&target.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom){
      body.scrollTop=Math.min(subject.querySelector('.bench-status').offsetTop,
        Math.ceil(target.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom)+6);
    }
  }
  function failed(){
    dispose();
    layer.querySelector('.chain-play').innerHTML=`<h2>Chaîne interrompue</h2><p role="alert">Impossible de préparer cette position. Votre tournoi est conservé.</p>
      <nav>${button('link-reset','Réessayer','primary')}${button('link-list','Exercices')}</nav>`;
    layer.querySelector('.chain-play button')?.focus({preventScroll:true});
  }
  async function start(item,history=[]){
    if(!current||!items().includes(item))return;
    lesson=item;
    scene={...current,chain:true,bench:{deck:lesson.group*3+(lesson.number-1)%3,card:lesson.cover,won:false}};
    show('workbench',`<section class="city-sheet bench-play chain-play" data-flat="${!has3D()}">
      <small>${chainGroups[lesson.group]}</small><h2>${lesson.name}</h2><p role="status">Préparation du plateau…</p>
      <nav>${button('link-list','Exercices')}</nav></section>`,scene);
    const token=++serial;
    try{
      const {openChainLab}=await import('../core/native/NativeChainLab.js');
      if(token!==serial)return;
      const loaded=await openChainLab(item);
      if(token!==serial){loaded.close();return;}
      attempt=loaded;
      for(const k of history)if(!attempt.play(k))throw new Error('Choix périmé');
      render(attempt.snapshot());
    }catch{if(token===serial)failed();}
  }
  function command(id,view){
    if((view==='chains'||view==='workbench')&&id?.startsWith('chain-play-')){
      start(chainLessons.find(x=>'chain-play-'+x.id===id));return true;
    }
    if(view!=='workbench'||!layer.querySelector('.chain-play'))return false;
    if(id==='link-list'){catalogue();return true;}
    if(id==='link-reset'){start(lesson);return true;}
    if(!attempt)return false;
    if(id==='link-undo'){
      const seq=attempt.history();
      if(seq.length&&!scene.bench.won)start(lesson,seq.slice(0,-1));
      return true;
    }
    if(id==='link-tip'){explain(lesson.hint);return true;}
    if(id.startsWith('link-zoom-')){
      const card=attempt.snapshot().cards.find(c=>c.code&&'link-zoom-'+c.code===id);
      if(card)inspect(card,zoneText[card.zone]);
      return true;
    }
    if(id.startsWith('link-read-')){
      const row=attempt.snapshot().chains.at(-1);
      const link=row?.find(v=>'link-read-'+v.number===id);
      if(link){
        const order=row.length+1-link.number;
        const result=link.negated?'Activation annulée':link.disabled?'Effet annulé':
          link.solved?'Résolution '+order+'/'+row.length:link.solving?'En résolution':'En attente';
        inspect(link,'Maillon '+link.number+' · '+(link.controller?'Adversaire':'Vous')+' · '+result);
      }
      return true;
    }
    if(!id?.startsWith('link-pick-'))return false;
    try{
      const k=id.slice('link-pick-'.length),before=attempt.snapshot();
      const c=before.cards.find(x=>x.key===k);
      if(!attempt.play(k)){
        if(c)inspect(c,(c.controller?'Adversaire':'Vous')+' · '+zoneText[c.zone]);
        return true;
      }
      const frame=attempt.snapshot();
      if(frame.kind==='won'){
        scene.bench.won=true;
        if(!done(lesson)){
          (state.chains??=[]).push(lesson.id);
          save();
        }
        celebrate();
        playSummon();
      }else if(frame.lp[0]<before.lp[0])playLpLoss();
      else if(c&&before.kind!=='card')playActivation(c.zone==='set'?'snare':c.zone==='arena'?'field':'quick');
      else playClick();
      render(frame);
    }catch{failed();}
    return true;
  }
  return {command,catalogue,dispose};
}

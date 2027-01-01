import { duelSites, displays, beaten, techniques, unlocked, hasFinish } from '../content/StarCircuit.js';
import { schools } from '../content/StarWalkways.js';
import { clubDeck,club } from '../content/StarClub.js';
import { chainStop } from './StarSchool.js';

export function clubGuide({state,show,travel,button,layer,save,actions}){
  let active,desk;
  async function trials(result){
    if(desk){desk.trials(result);return;}
    show('construction',`<section class="city-sheet"><h2>Épreuves de construction</h2>
      <p role="status">Ouverture de la collection…</p><nav>${button('club-list','Club de Duel')}</nav></section>`);
    const status=layer.querySelector('[role=status]');
    try{
      const {collectionGuide}=await import('./StarCollectionDesk.js');
      if(!status.isConnected)return;
      desk=collectionGuide({state,show,button,layer,context:actions.club,visit:actions.visit});
      desk.trials(result);
    }catch{if(status.isConnected)status.textContent='Impossible de charger la collection. Réessayez depuis le Club.';}
  }
  function catalogue(){
    show('club',`<section class="city-sheet"><small>Club de Duel · Centre</small>
      <h2>Les six techniques</h2>
      <nav>${button('club-trials','Épreuves de construction · '+(state.construction?.length||0)+'/12','primary')}</nav>
      <p>Consultez les Decks exposés. Après une première victoire, l’adversaire accepte aussi les trois Decks de revanche.</p>
      <div class="city-collection">${displays.map(({deck,name,number})=>{
        const list=clubDeck(deck),cover=list.extra[0]||list.main[0];
        return `<button data-city="display-${number}"><img src="${cover.src}" alt="${cover.name}">
          <strong>${name}</strong><span>${hasFinish(state,deck)?'Finition gagnée':number<3?'Tournoi':'Revanche'}</span></button>`;
      }).join('')}</div>
      <nav>${schools.map(v=>button('school-'+v.id,v.title)).join('')}${button('dock-club','Ponton du Club')}</nav>
      <nav>${schools.map(v=>chainStop(state,v,button)).join('')}</nav>
      <nav>${button('walk','Explorer','primary')}${button('map','Plan')}${button('workshop','Atelier du gant')}</nav></section>`);
  }

  function showCard(index){
    const cards=[...active.list.main,...active.list.extra];
    const c=cards[index];
    if(!c)return;
    const figure=layer.querySelector('.club-card');
    const img=figure.querySelector('img');
    img.src=c.src;
    img.alt=c.name;
    figure.querySelector('h3').textContent=c.name;
    figure.querySelector('small').textContent=c.id+' · '+c.copies+' exemplaire'+(c.copies>1?'s':'');
    figure.querySelector('p').textContent=c.desc;
    figure.querySelector('b').textContent=c.atk==null?'':'ATK '+c.atk+(c.def==null?'':'　 DEF '+c.def);
    for(const node of layer.querySelectorAll('[data-city^="card-"]'))
      node.setAttribute('aria-pressed',String(node.dataset.city==='card-'+index));
  }

  function inspect(display) {
    const {name,deck,number}=display;
    const list=clubDeck(deck),skill=techniques[deck];
    active={display,list};
    const grid=(cards,first)=>`<div class="club-pile">${cards.map((c,i)=>
      `<button data-city="card-${first+i}" aria-label="${c.name} · ${c.copies}"><img src="${c.src}" alt=""><b>×${c.copies}</b></button>`
    ).join('')}</div>`;
    const available=duelSites.filter(v=>unlocked(state,v)&&(number<3||beaten(state,v)));
    show('display',`<section class="city-sheet"><small>Club de Duel · ${number<3?'Tournoi':'Revanche'}</small>
      <h2>${name}</h2><p>${list.briefing}</p>
      <nav>${button('club-list','Les six Decks')}${button('school-'+schools[+(number>=3)].id,'S’entraîner')}${button('club-choose','Jouer ce Deck','primary')}</nav>
      <nav>${button('practice-'+schools[+(number>=3)].id,'Combinaisons guidées')}</nav>
      <div class="club-table"><figure class="club-card" aria-live="polite">
        <img alt=""><figcaption><small></small><h3></h3><b></b><p></p></figcaption>
      </figure><section><h4>Main Deck · ${list.mainCount}</h4>${grid(list.main,0)}
        ${list.extraCount?`<h4>Extra Deck · ${list.extraCount}</h4>${grid(list.extra,list.main.length)}`:''}</section></div>
      <p>${list.strategy}</p>
      <p data-prize>${hasFinish(state,deck)?'Finition obtenue · '+skill.finish:
        'Gagnez après une Invocation '+skill.action+' pour obtenir « '+skill.finish+' ».'}</p>
      <h3 id="club-challenges">Choisir un adversaire</h3>
      ${available.length?`<nav>${available.map(v=>button('duelist-'+v.index,v.title)).join('')}</nav>`:
        '<p>Gagnez d’abord un Duel avec le Deck Sacrifice, Rituel ou Fusion. Les revanches se débloquent chez chaque adversaire battu.</p>'}
      <nav>${button('map','Plan')}${button('walk','Repartir')}</nav></section>`,display);
    showCard(list.extraCount?list.main.length:0);
  }
  function command(id,view){
    if(id==='club-trials'&&view==='account')travel({...club,trials:true});
    else if(id==='club-trials')trials();
    else if(desk?.command(id,view))return true;
    else if(id==='club-list')catalogue();
    else if(id==='club-choose'){
      const section=layer.querySelector('#club-challenges');
      section.scrollIntoView({block:'start'});
      section.nextElementSibling.querySelector('button')?.focus({preventScroll:true});
    }else if(id?.startsWith('display-')){
      const display=displays[Number(id.slice(8))];
      if(display)travel(display);
    }else if(id?.startsWith('card-')&&active)showCard(Number(id.slice(5)));
    else if(id?.startsWith('duelist-')&&active){
      const v=duelSites[Number(id.slice(8))];
      if(!v||!unlocked(state,v)||active.display.number>=3&&!beaten(state,v))return true;
      state.deck=active.display.deck;
      save();
      travel(v);
    }else return false;
    return true;
  }
  function back(view){
    if(view==='construction'){catalogue();return true;}
    return desk?.back(view);
  }
  return {catalogue,inspect,command,back,trials,resume:view=>desk?.resume(view)};
}

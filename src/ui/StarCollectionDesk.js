import { constructionTrials,constructionTrial } from '../content/StarConstruction.js';
import { collectionDesk,emptyDraft,readDrafts,stock,printInfo,exampleDeck,sections,titles,draftKey,listDate } from '../content/StarCollectionDeck.js';
import { getSealedProduct } from '../sealed/Products.js';
import { FINISHES,createFoilCard } from '../sealed/Finishes.js';
import { normalizeCardSearch,cardIdentity } from './CardIdentity.js';
import { escapeHtml as esc } from '../security.js';
import { playClick,playDrawCard } from '../audio.js';

const pad=n=>String(n).padStart(2,'0');
const level=card=>card.linkRating?'Lien-'+card.linkRating:card.rank?'Rang '+card.rank:card.level?'Niveau '+card.level:
  card.card_type==='trap'?'Piège':card.isFieldSpell?'Terrain':'Magie';
const limits=['Interdite','Limitée','Semi-limitée','Libre'];
const all=d=>sections.flatMap(k=>d[k]);
const available=(inventory,d)=>all(d).reduce((n,id,i,ids)=>n+Number(ids.slice(0,i).filter(x=>x===id).length<(inventory.get(id)?.count||0)),0);
const checks=(report,button)=>`<ul class="build-checks">${report.checks.map((v,i)=>{
  const label=`<b>${v.met?'✓':'○'} ${v.count}/${v.minimum}</b> ${v.label}`;
  return `<li data-ok="${v.met}">${button?button('goal-'+i,label,'',`title="Afficher les cartes de cette condition"`):label}</li>`;
}).join('')}</ul>`;
const counter=d=>sections.map((s,i)=>`<span>${titles[i]} <b>${d[s].length}</b><em>/${i?'15':'40–60'}</em></span>`).join('');
const restricted=(desk,d)=>[...new Set(all(d))].flatMap(id=>{
  const c=desk.copies(d,id);
  if(!c.limit||c.limit===3)return [];
  return [`<span>${esc(printInfo(id).name)} · ${c.total}/${c.limit}</span>`];
}).join('');

export function collectionGuide({state,show,button,layer,context,visit}){
  let desk,policy,trial,draft,tab='mainDeck',query='',filter='all',page=0,history=[];
  let previous,storageOK=true,saved=readDrafts(context.read(draftKey));
  const el=sel=>layer.querySelector(sel);
  const action=(id,label,style='',attrs='')=>`<button type="button" class="${style}" data-city="build-${id}" ${attrs}>${label}</button>`;
  const note=text=>{const out=el('.build-note');if(out)out.textContent=text;};
  function trials(result){
    const {inventory,album}=stock(context);
    const last=constructionTrial(result?.club);
    const win=state.clubWins?.length||0;
    show('construction',`<section class="city-sheet build-menu">
      <small>Club de Duel · TCG Advanced · ${listDate}</small>
      <h2>Épreuves de construction</h2>
      <div class="build-count"><span>Collection <b>${album.total.toLocaleString('fr-FR')}</b></span><span>Decks validés <b>${state.construction?.length||0}/12</b></span><span>Victoires <b>${win}/12</b></span></div>
      ${last?`<p data-prize>${last.name} · ${result.winner==='player'?'Victoire du Club':'Deck validé'}.</p>`:''}
      <p>Construisez avec les exemplaires de votre collection. Chaque Deck validé se joue en Duel contre un adversaire de la ville, sans mise. Votre Deck personnalisé reste intact.</p>
      <nav>${last?action('trial-'+last.id,'Rejouer','primary'):''}${button('club-list','Club de Duel')}${button('map','Plan')}${button('walk','Explorer')}</nav>
      <div class="city-stops bench-menu">${constructionTrials.map(x=>{
        const list=exampleDeck(x),count=all(list).length,used=available(inventory,list);
        const status=state.clubWins?.includes(x.id)?'◆ Victoire':state.construction?.includes(x.id)?'✓ Validé':saved[x.id]?'Brouillon':'À jouer';
        return action('trial-'+x.id,`<img src="${printInfo(x.cover).src}" alt=""><span><small>${pad(x.number)} · ${status}</small>
          <strong>${x.name}</strong>${getSealedProduct(x.product).format}<b>Modèle · ${used}/${count}</b></span>`,'school-lesson');
      }).join('')}</div>
      <p>Le modèle est une proposition. Toute autre liste de votre collection qui respecte les conditions est admise.</p>
      <nav>${button('club-list','Club de Duel')}${button('map','Plan')}</nav></section>`);
  }
  async function load(x){
    if(!x)return;
    show('builder',`<section class="city-sheet"><small>Club · ${pad(x.number)}</small><h2>${x.name}</h2>
      <p class="build-loading" role="status">Vérification du catalogue TCG…</p>
      <nav>${button('club-trials','Épreuves')}</nav></section>`);
    const status=el('.build-loading');
    try{
      policy=await context.policy();
      if(!status.isConnected)return;
      if(storageOK)saved=readDrafts(context.read(draftKey));
      trial=x;
      desk=collectionDesk(x.id,context,policy);
      draft=saved[x.id]||emptyDraft();
      query='';filter='all';page=0;tab='mainDeck';history=[];
      editor();
    }catch{if(status.isConnected)status.textContent='Le catalogue n’a pas pu être vérifié. Réessayez depuis les épreuves.';}
  }
  function store(){
    // Only the current trial is replaced. Other drafts from a second tab
    // are preserved. No collection count or trusted template is serialized.
    if(storageOK)saved=readDrafts(context.read(draftKey));
    saved[trial.id]=draft;
    storageOK=context.write(draftKey,JSON.stringify(saved));
  }
  function edit(next,text,focus){
    if(history.length>=50)history.shift();
    history.push(draft);
    draft=next;
    store();
    refresh(text,focus);
    playClick();
  }
  const offer=()=>action('packs','Ouvrir les scellés · '+desk.product.code);
  function editor(message=''){
    const missing=all(desk.recipe).length-available(desk.inventory,desk.recipe);
    show('builder',`<section class="city-sheet build-editor">
      <header class="build-top"><div><small>Club · ${pad(trial.number)}/12 · ${desk.mission.opponentName}</small><h2>${trial.name}</h2></div>
        <nav>${button('club-trials','Épreuves')}${action('review','Contrôle TCG','primary')}</nav></header>
      <div class="build-summary" aria-live="polite"></div>
      <div class="build-layout">
        <section class="build-target">
          <p>${trial.goal}</p>
          <div class="build-goals"></div>
          <section class="build-model">
            <small>Modèle · ${desk.product.code}</small><h3>${desk.product.format}</h3>
            <p>${missing?missing+' exemplaire'+(missing>1?'s manquants':' manquant')+' pour le modèle.':'Toutes les cartes du modèle sont dans votre collection.'}</p>
            <nav>${action('suggest','Compléter avec le modèle',missing?'':'primary')}${action('adjust','Adapter à ma collection',missing&&desk.available.length?'primary':'')}${offer()}</nav>
          </section>
          <details class="build-tools"><summary>Autres options de construction</summary>
            <p>Adapter garde vos cartes admises, cherche les conditions manquantes puis complète le Main Deck avec votre collection. Annuler restaure la liste précédente.</p>
            <p>La copie du Deck personnel conserve uniquement les exemplaires admis de votre collection.</p>
            <nav>${action('personal','Copier mon Deck personnel')}${action('clear','Vider le brouillon')}</nav></details>
        </section>
        <section class="build-pool">
          <header class="build-filter">
            <input type="search" aria-label="Rechercher dans la collection" placeholder="Nom, effet ou numéro" value="${esc(query)}">
            <select aria-label="Filtrer la collection">${[['all','Toutes'],['available','Disponibles'],['used','Dans cette section'],['recipe','Du modèle'],['monster','Monstres'],['spell','Magies'],['trap','Pièges'],['extra','Extra Deck'],['limited','Restrictions'],...trial.tests.map((v,i)=>['goal-'+i,v.label])].map(([key,title])=>`<option value="${key}" ${filter===key?'selected':''}>${title}</option>`).join('')}</select>
          </header>
          <div class="build-list"></div>
        </section>
      </div>
      <footer><p class="build-note" role="status"></p><nav>${action('undo','Annuler')}${action('refresh','Actualiser')}${action('review','Contrôler et jouer','primary')}</nav></footer>
    </section>`);
    const input=el('.build-filter input'),select=el('.build-filter select');
    input.addEventListener('input',()=>{query=input.value;page=0;pool();});
    select.addEventListener('change',()=>selectFilter(select.value));
    refresh(message);
  }
  function selectFilter(value){
    filter=value;page=0;
    el('.build-filter select').value=value;
    if(value.startsWith('goal-')){
      const target=trial.tests[Number(value.slice(5))];
      tab=target.section;
      el('.build-filter input').value=query='';
      note('Condition · '+target.label+' · '+titles[sections.indexOf(tab)]+' Deck.');
    }
    pool();
    if(value.startsWith('goal-'))el('.build-filter').scrollIntoView({block:'start'});
  }
  function pool(focus){
    const used=new Set(all(draft)),recipe=new Set(all(desk.recipe));
    const sorted=new Set([...used,...recipe,...desk.available]);
    const goal=filter.startsWith('goal-')&&trial.tests[Number(filter.slice(5))];
    const deck=goal?desk.visibleDeck(draft):null;
    const q=normalizeCardSearch(query);
    const ids=[...sorted].filter(id=>{
      const c=desk.verified(id),owned=desk.inventory.has(id);
      if(!owned&&!used.has(id)&&filter!=='recipe'&&!goal)return false;
      if(q&&!normalizeCardSearch([id,printInfo(id).name,cardIdentity(id)?.en,c?.rulesText||c?.desc].join(' ')).includes(q))return false;
      if(goal)return c&&(goal.section==='sideDeck'||!!c.extra_type===(goal.section==='extraDeck'))&&
        goal.accepts(c,deck);
      if(filter==='used')return draft[tab].includes(id);
      if(filter==='recipe')return recipe.has(id);
      if(filter==='available')return desk.copies(draft,id).left>0;
      if(filter==='limited')return desk.copies(draft,id).limit<3;
      if(filter==='extra')return !!c?.extra_type;
      if(filter==='monster')return c?.card_type==='monster'&&!c.extra_type;
      return filter==='all'||filter===c?.card_type;
    });
    const pages=Math.max(1,Math.ceil(ids.length/24));
    page=Math.min(page,pages-1);
    const items=ids.slice(24*page,24*(page+1));
    const list=el('.build-list');
    const scroll=focus?(el('.build-grid')?.scrollTop||0):0;
    list.innerHTML=`<nav class="build-tabs" aria-label="Destination des cartes">
      ${sections.map((k,i)=>action('tab-'+i,titles[i]+' · '+draft[k].length,'',`aria-pressed="${k===tab}"`)).join('')}</nav>
      <div class="build-pager"><span>${ids.length} référence${ids.length>1?'s':''} · ${tab==='sideDeck'?'Ajouter au Side':'Ajout en '+titles[sections.indexOf(tab)]}</span>
        ${pages>1?`<nav>${action('prev','←','',`aria-label="Page précédente" ${page?'':'disabled'}`)}
        <b>${page+1}/${pages}</b>${action('next','→','',`aria-label="Page suivante" ${page+1<pages?'':'disabled'}`)}</nav>`:''}</div>
      <div class="build-grid">${items.map(id=>{
        const {src,name}=printInfo(id),c=desk.verified(id),{owned,used,left,limit}=desk.copies(draft,id);
        const n=draft[tab].filter(code=>code===id).length;
        const section=c?.extra_type?'extraDeck':'mainDeck';
        const canAdd=c&&left&&(tab==='sideDeck'||tab===section)&&draft[tab].length<(tab==='mainDeck'?60:15);
        const badge=limit<3?limits[limit]:n?'×'+n:used?'Ailleurs ×'+used:'';
        return `<article class="build-card" data-active="${n>0}">
          ${action('read-'+id,`${src?`<img src="${src}" alt="">`:''}${badge?`<em data-limited="${limit<3}">${badge}</em>`:''}
            <strong>${esc(name)}</strong><span>${owned?used+'/'+owned+' utilisé'+(used>1?'s':''):'Manquante'}</span>`,'build-read',`aria-label="Examiner ${esc(name)} · ${used} sur ${owned} utilisé(s)"`)}
          <div>${action('remove-'+id,'−','',`aria-label="Retirer ${esc(name)}" ${n?'':'disabled'}`)}<b>${n}</b>
            ${action('add-'+id,'+','',`aria-label="Ajouter ${esc(name)}" ${canAdd?'':'disabled'}`)}</div>
          </article>`;
      }).join('')||`<div class="build-empty"><p>${desk.inventory.size?'Aucun résultat dans cette sélection.':'Votre collection est vide. Ouvrez le produit proposé pour obtenir un premier Deck.'}</p>
        ${desk.inventory.size?action('all','Tout afficher'):offer()}</div>`}</div>`;
    const grid=el('.build-grid');
    grid.scrollTop=scroll;
    if(focus){
      const target=el('[data-city="build-'+focus+'"]:not(:disabled)')||el('[data-city="build-read-'+Number(focus.split('-').at(-1))+'"]');
      target?.focus({preventScroll:true});
    }
  }
  function refresh(text,focus){
    const report=desk.validate(draft);
    el('.build-summary').innerHTML=`<div class="build-count">${counter(draft)}<span>Collection <b>${desk.album.total.toLocaleString('fr-FR')}</b></span></div>
      <span class="build-valid" data-ok="${report.valid}">${esc(report.message)}</span>`;
    el('.build-goals').innerHTML=checks(report,action);
    el('[data-city=build-undo]').disabled=!history.length;
    pool(focus);
    note((text||'Touchez une condition pour filtrer les cartes. Les boutons + et − modifient la section choisie.')+(!storageOK?' Brouillon en mémoire uniquement.':''));
  }
  function detail(id){
    const c=desk.verified(id),entry=desk.inventory.get(id);
    if(!c)return;
    const {name}=printInfo(id),{owned,used,left,limit,total}=desk.copies(draft,id);
    const prints=entry?.prints||[];
    const dest=c.extra_type?'extraDeck':'mainDeck';
    show('build-card',`<section class="city-sheet build-detail"><small>${String(id).padStart(8,'0')} · ${level(c)} · ${limits[limit]}</small>
      <h2>${esc(name)}</h2><div class="build-info"><div class="build-foil"></div><div>
      <b>${c.card_type==='monster'?'ATK '+c.atk+(c.def==null?'':' · DEF '+c.def):c.card_type==='trap'?'Carte Piège':'Carte Magie'}</b>
      <p>${esc(c.rulesText||c.desc||'')}</p>
      <p>${prints.map(v=>FINISHES[v.rarity].label+' ×'+v.count).join(' · ')||'Absente de la collection.'}</p>
      <p data-prize>${used}/${owned} utilisé(s) · ${limit?'Limite cumulée '+total+'/'+limit+' en Main, Extra et Side.':'Interdite en TCG Advanced.'}</p>
      </div></div>
      <nav>${action('return','Retour','primary')}${[dest,'sideDeck'].map(k=>action('into-'+sections.indexOf(k)+'-'+id,'+ '+titles[sections.indexOf(k)],'',left?'':'disabled')).join('')}</nav></section>`);
    const rarity=desk.album.equipped.get(id)||prints[0]?.rarity||'common';
    el('.build-foil').appendChild(createFoilCard(c,rarity));
  }
  function review(message=''){
    desk=collectionDesk(trial.id,context,policy);
    const report=desk.validate(draft),{mission}=desk;
    const problems=[...new Set(report.issues.map(x=>x.message))];
    const caution=restricted(desk,draft);
    show('build-review',`<section class="city-sheet build-review"><small>TCG Advanced · Liste du ${listDate}</small>
      <h2>${trial.name}</h2><div class="build-count">${counter(draft)}</div>
      <p class="build-valid" data-ok="${report.valid}">${esc(report.message)}</p>
      ${problems.length>1?`<ul>${problems.slice(1).map(text=>`<li>${esc(text)}</li>`).join('')}</ul>`:''}
      ${checks(report)}
      ${caution?`<div class="build-limits"><small>Restrictions cumulées</small>${caution}</div>`:''}
      <p>Les quantités possédées, les sections, la publication TCG et les limites cumulées ont été contrôlées. Le Side est réservé aux changements entre manches et reste à l’écart de ce Duel unique.</p>
      <section class="build-opponent"><small>${mission.firstPlayerId==='player'?'Vous commencez':'L’adversaire commence'}</small><h3>${mission.opponentName}</h3>
      <p>${esc(mission.opponentPlan)}</p></section>
      <nav>${report.valid?action('launch','Lancer le Duel','primary'):''}${action('return','Modifier le Deck')}${button('club-trials','Épreuves')}</nav>
      <p class="build-note" role="status">${esc(message)}</p>
      ${sections.map((k,i)=>draft[k].length?`<details><summary>${titles[i]} Deck · ${draft[k].length}</summary>
        <div class="build-recap">${[...new Set(draft[k])].map(id=>`<span>×${draft[k].filter(n=>n===id).length} ${esc(printInfo(id).name)}</span>`).join('')}</div></details>`:'').join('')}
      </section>`);
  }
  async function launch(){
    const trigger=el('[data-city=build-launch]');
    if(!trigger||trigger.disabled)return;
    trigger.disabled=true;
    note('Dernière vérification de votre collection…');
    try{
      const problem=await context.launch(trial.id,structuredClone(draft),trigger);
      if(problem&&trigger.isConnected)review(problem);
    }catch{if(trigger.isConnected)review('Le Duel n’a pas pu démarrer. Réessayez depuis le Club.');}
  }
  function reload(message){
    desk=collectionDesk(trial.id,context,policy);
    editor(message);
  }
  function append(code,destination=tab,view){
    const next=structuredClone(draft);
    const check=desk.add(next,code,destination);
    if(view==='build-card'){tab=destination;editor();}
    if(!check.allowed){note(check.message);return;}
    edit(next,printInfo(code).name+' ajouté au '+titles[sections.indexOf(tab)]+' Deck.','add-'+code);
  }
  function command(id,view){
    if(!id?.startsWith('build-'))return false;
    const op=id.slice(6);
    if(view==='construction'&&op.startsWith('trial-'))load(constructionTrial(op.slice(6)));
    else if(view==='build-review'&&op==='launch')launch();
    else if(['build-card','build-review'].includes(view)&&op==='return')reload();
    else if(view==='build-card'&&op.startsWith('into-')){
      const [,index,code]=op.split('-');
      if(sections[index])append(Number(code),sections[index],view);
    }else if(view!=='builder')return false;
    else if(op==='review')review();
    else if(op==='refresh')reload('Collection actualisée.');
    else if(op==='packs'){
      const trigger=el('[data-city=build-packs]');
      visit('packs',trigger,trial.product).then(ok=>{if(!ok)note('Boutique indisponible.');},()=>note('Boutique indisponible.'));
    }else if(op==='adjust'){
      const next=desk.adjust(draft);
      if(JSON.stringify(next)===JSON.stringify(draft))note('Aucun autre ajout disponible pour vos objectifs.');
      else{
        edit(next,'Brouillon adapté à votre collection. Annuler restaure votre liste précédente.');
        playDrawCard();
      }
    }else if(op==='suggest'){
      const next=desk.suggest(draft),n=all(next).length-all(draft).length;
      if(n){edit(next,n+(n>1?' cartes de votre collection ajoutées.':' carte de votre collection ajoutée.'));playDrawCard();}
      else note('Aucun nouvel exemplaire du modèle disponible. Vérifiez la collection et la taille des sections.');
    }else if(op==='personal'){
      const source=context.personal(),next=emptyDraft();
      for(const k of sections)for(const code of source[k])desk.add(next,code,k);
      const n=all(next).length;
      if(n)edit(next,n+' carte(s) copiée(s) sur '+all(source).length+' dans votre Deck personnalisé.');
      else note('Aucun exemplaire admissible en commun avec votre Deck personnalisé.');
    }else if(op==='clear'&&all(draft).length)edit(emptyDraft(),'Brouillon vidé. Annuler restaure votre liste.');
    else if(op==='undo'&&history.length){draft=history.pop();store();refresh('Dernière modification annulée.');}
    else if(op==='prev'||op==='next'){page+=op==='prev'?-1:1;pool();}
    else if(op==='all'){filter='all';query='';page=0;editor();}
    else if(op.startsWith('goal-')&&trial.tests[Number(op.slice(5))])selectFilter(op);
    else if(op.startsWith('tab-')){
      tab=sections[Number(op.slice(4))]||'mainDeck';
      if(filter.startsWith('goal-'))filter=el('.build-filter select').value='all';
      page=0;pool(op);
      note('Section choisie · '+titles[sections.indexOf(tab)]+' Deck.');
    }else if(op.startsWith('read-')){
      previous={sheet:el('.build-editor').scrollTop,grid:el('.build-grid').scrollTop,focus:op};
      detail(Number(op.slice(5)));
    }else if(op.startsWith('add-'))append(Number(op.slice(4)));
    else if(op.startsWith('remove-')){
      const code=Number(op.slice(7)),index=draft[tab].indexOf(code);
      if(index<0)return true;
      const next=structuredClone(draft);
      next[tab].splice(index,1);
      edit(next,printInfo(code).name+' retiré du Deck.',op);
    }else return false;
    if(op==='return'&&view==='build-card'&&previous){
      el('.build-editor').scrollTop=previous.sheet;
      el('.build-grid').scrollTop=previous.grid;
      el('[data-city="build-'+previous.focus+'"]')?.focus({preventScroll:true});
    }
    return true;
  }
  function back(view){
    if(view==='builder'){trials();return true;}
    if(view==='build-review'||view==='build-card')return command('build-return',view);
    return false;
  }
  function resume(view){
    if(view==='builder'&&trial)reload('Collection actualisée. Vous pouvez compléter le modèle.');
  }
  return {trials,back,resume,command};
}

import { playClick,playHarbourSound,playDrawCard } from '../audio.js';
import { escapeHtml as esc } from '../security.js';
import { shelfLayout,approachShelf,services,staff,door,shopEntrance,shopStep,nearestShelf,shelfNames,shopPoint } from '../content/StarShop.js';
import { DRAW_MODE_KEY } from '../sealed/PackPreferences.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { club } from '../content/StarClub.js';
import { venues } from '../content/StarCircuit.js';
import { stores } from './StarStores.js';

const title='Boutique de cartes';
const kinds=['booster','deck','tuck','box','blister','display','tin','calendar'];
const labels=['Boosters','Decks','Étuis','Coffrets','Blisters','Présentoirs','Tins','Calendrier'];
const pads=number=>String(number+1).padStart(2,'0');
const near=(p,item)=>Math.hypot(p.x-item.x,p.z-item.z)<2.78;
const serviceList=[...services,staff,door];

export function shopVisit({show,walk,travel,button,layer,reduced,has3D,actions,talk,soundOn=()=>true}){
  let p,origin,items,entries,choice,controls,group=0,catalogue;
  const $=selector=>layer.querySelector(selector);
  const mode=()=>actions.club?.read(DRAW_MODE_KEY)==='classic'?'classic':'standard';
  function refreshPrints(){
    if(!catalogue||p.mode===mode())return;
    p.mode=mode();
    for(const entry of items)entry.print=catalogue.packagePrint(entry.product,p.mode);
  }
  async function enter(place){
    origin=place;
    p=shopEntrance(place.id);
    show('shop-opening',`<section class="city-sheet"><h2>${title}</h2><p role="status">Ouverture des vitrines…</p>
      <nav>${button('shop-exit','Revenir dans la rue')}</nav></section>`);
    const note=$('[role=status]');
    try{
      catalogue=await import('../sealed/Products.js');
      if(!note.isConnected)return;
      items=shelfLayout(catalogue.PRODUCTS);
      entries=[...items,...serviceList];
      p.items=items;
      refreshPrints();
      group=0;
      if(has3D())room();
      else directory();
      if(soundOn())playHarbourSound('bell');
    }catch{
      if(note.isConnected)note.textContent='Ouverture impossible. Le comptoir reste disponible depuis la rue.';
    }
  }
  function room(){
    if(!has3D())return directory();
    show('shop',`<section class="station-hud shop-hud">
      <header><div><small>Centre · 1ᵉʳ étage</small><h2>${title}</h2></div>
        <nav>${button('shop-eyes',p.first?'Vue extérieure':'Vue subjective')}${button('shop-exit','Sortir')}</nav>
      </header>
      <footer>
        <div class="sea-stick" aria-hidden="true"><i></i></div>
        <span class="station-keys">ZQSD / WASD · Marcher　 E · Interagir　 V · Vue</span>
        <div class="station-guide">
          <small data-shop-target role="status"></small>
          <nav>${button('shop-list','Rayons')}${button('shop-action','Comptoir','primary')}</nav>
        </div>
      </footer></section>`,p);
    controls={note:$('[data-shop-target]'),action:$('[data-city=shop-action]')};
    refresh();
  }
  function refresh(){
    if(p.selection&&!near(p,p.selection))p.selection=null;
    const target=p.selection||nearestShelf(p,entries);
    p.active=target;
    const action=p.aim?'Arrêter':!target?'Comptoir':target===door?'Sortir':
      target===staff?'Parler':target.product?'Examiner':'Consulter';
    const note=p.aim?p.aim.item?.title||'En route':!target?'Touchez un produit ou rejoignez le comptoir':
      target.product?pads(target.index)+'　'+target.title:target.title;
    if(controls.action.textContent!==action)controls.action.textContent=action;
    if(controls.note.textContent!==note)controls.note.textContent=note;
  }
  function directory(){
    const visible=items.filter(item=>item.product.kind===kinds[group]);
    show('shop-list',`<section class="city-sheet shop-directory"><small>Centre · ${items.length} produits · Simulation</small>
      <h2>${title}</h2><nav>${has3D()?button('shop-floor','Retour en boutique'):''}${button('shop-exit','Sortir')}</nav>
      <div role="group" aria-label="Formats">${labels.map((v,i)=>
        `<button data-city="shop-kind-${i}" aria-pressed="${i===group}">${v}</button>`).join('')}</div>
      <div class="shop-items">${visible.map(({index,title,print})=>
        `<button data-city="shop-choose-${index}"><img width="58" height="58" src="${getLocalCardImagePath(print.artworkId,'cropped')}" alt="">
           <small>${pads(index)} · ${print.count} carte${print.count===1?'':'s'}</small>
           <b>${esc(title)}</b><span>${esc(print.name)}</span></button>`).join('')}</div>
      <h3>Services et duels</h3><nav>${services.map(s=>button('shop-service-'+s.id,s.title)).join('')}
      ${button('shop-desk','Comptoir du Club')}</nav></section>`);
  }
  function inspect(item){
    p.aim=null;
    choice=item;
    if(near(p,item))p.selection=item;
    if(item===door)return exit();
    if(item===staff){
      show('shop-desk',`<section class="city-caption"><small>${title} · Comptoir du Club</small>
       <h2>${esc(venues[1].opponent.opponentName)}</h2>
       <p>Les cartes que tu obtiens ici rejoignent ta collection. Au Club, tu peux les réunir dans un Deck de tournoi et disputer une épreuve avec lui.</p>
       <nav>${button('shop-club','Épreuves de construction','primary')}${button('shop-challenge','Duel au marché')}
         ${button('shop-floor','Retour')}</nav></section>`,{...p,showcase:item});
      playClick();return;
    }
    const pack=item.product;
    const service=stores.find(s=>s.id===item.id);
    if(!pack&&!service)return;
    const line=pack?`${pads(item.index)}　 /　 ${shelfNames[item.shelf]}  ·  ${item.print.count} carte${item.print.count===1?'':'s'}`:title;
    const description=pack?`${esc(item.print.name)} · ${esc(pack.composition)}`:esc(service.text);
    show('shop-item',`<section class="city-caption">
      ${pack&&!has3D()?`<img class="shop-cover" width="115" height="115" src="${getLocalCardImagePath(item.print.artworkId,'cropped')}" alt="">`:''}
      <small>${line}</small><h2>${esc(pack?pack.format:service.title)}</h2>
      <p>${description}</p>${pack?'<p class="shop-free">Simulation gratuite · Les cartes rejoignent la collection à l’ouverture.</p>':''}
      <nav>${button('shop-open',pack?'Voir le produit':'Consulter','primary')}
      ${pack?button('shop-prev','Précédent')+button('shop-next','Suivant'):''}
      ${button('shop-list','Rayons')}${has3D()?button('shop-floor','Retour en boutique'):button('shop-exit','Sortir')}</nav>
      <small role="status"></small></section>`,{...p,showcase:item});
    if(pack)playDrawCard();
    else playClick();
  }
  function pick(point){
    if(!point)return;
    if(!entries.includes(point)){p.aim=shopPoint(point.x,point.z);p.selection=null;return;}
    if(near(p,point)||point===door)return inspect(point);
    p.aim={...approachShelf(point),item:point};
    p.selection=null;
    playClick();
  }
  function exit(){
    if(soundOn())playHarbourSound('bell');
    walk();
  }
  function back(view){
    if(view==='shop-opening')talk(origin);
    else if(view==='shop')exit();
    else if(view==='shop-list')has3D()?room():talk(origin);
    else if(view==='shop-item'||view==='shop-desk')room();
    else return false;
    return true;
  }
  function command(id,view,focus){
    if(!id?.startsWith('shop-'))return false;
    if(id==='shop-enter'&&view==='store'){void enter(focus);return true;}
    if(id==='shop-door'&&view==='map'){travel({...stores[1],upstairs:true});return true;}
    if(!view?.startsWith('shop')||!p)return true;
    if(id==='shop-exit')exit();
    else if(!items||view==='shop-opening')return true;
    else if(id==='shop-list')directory();
    else if(id==='shop-floor')room();
    else if(id==='shop-desk')inspect(staff);
    else if(id==='shop-challenge'&&view==='shop-desk')travel(venues[1]);
    else if(id==='shop-club'&&view==='shop-desk')travel({...club,trials:true});
    else if(id==='shop-eyes'&&view==='shop'){
      p.first=!p.first;
      $('[data-city=shop-eyes]').textContent=p.first?'Vue extérieure':'Vue subjective';
    }else if(id==='shop-action'&&view==='shop'){
      if(p.aim)p.aim=null;
      else if(p.active)inspect(p.active);
      else pick(staff);
    }else if(view==='shop-item'&&id==='shop-open'){
      const item=choice,trigger=$('[data-city=shop-open]');
      const failed=()=>{if(trigger.isConnected)$('[role=status]').textContent='Ouverture impossible, réessayez.';};
      actions.visit(item.product?'packs':item.id,trigger,item.product?.id).then(ok=>{if(!ok)failed();},failed);
    }else if(view==='shop-item'&&choice.product&&(id==='shop-prev'||id==='shop-next')){
      inspect(items[(choice.index+items.length+(id==='shop-next'?1:-1))%items.length]);
    }else if(view==='shop-list'){
      if(id.startsWith('shop-kind-')){
        const n=kinds.findIndex((kind,i)=>id==='shop-kind-'+i);
        if(n>=0){group=n;directory();$('[data-city='+id+']').focus({preventScroll:true});}
      }else{
        const entry=entries.find(item=>id===(item.product?'shop-choose-'+item.index:'shop-service-'+item.id));
        if(entry)inspect(entry);
      }
    }
    return true;
  }
  function tick(dt,guided,keys,stick){
    if(keys.size||stick?.x||stick?.z)p.selection=null;
    if(shopStep(p,dt,guided,keys,stick,reduced)&&soundOn())playHarbourSound('bridge');
    refresh();
  }
  function resume(view,focus){
    if(view!=='shop-item')return;
    const previous=p.mode;
    refreshPrints();
    if(previous!==p.mode&&choice.product){
      focus.mode=p.mode;
      const cover=$('.shop-cover');
      if(cover)cover.src=getLocalCardImagePath(choice.print.artworkId,'cropped');
      $('.city-caption p').textContent=choice.print.name+' · '+choice.product.composition;
    }
  }
  return {enter,command,tick,pick,back,resume};
}

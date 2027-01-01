import {battleCityPlaces as places,battleCityEntrance,battleCityTarget,battleCityStep,battleCityNearest,battleCitySouls} from '../content/BattleCityPlaces.js';

export function battleCityVisit({show,walk,button,layer,has3D,challenge,onPlace=()=>{},onSoul=()=>{},reduced=false}){
 let state=null,lastNearby='';
 const actions=place=>`<h3>${place.title}</h3><details class="bc-history"><summary>Repères dans la série</summary><p>${place.text}</p><p class="bc-detail">${place.detail}</p></details>
  <nav>${button('bc-look','Observer le lieu')}${place.duel?button('bc-duel','Exhibition TCG sur ce lieu','primary'):''}
  ${place.id==='kame'?button('bc-soul-solomon','Souvenir de Solomon'):place.id==='kaibacorp'?button('bc-soul-kaiba','Souvenir de Seto')+button('bc-soul-mokuba','Souvenir de Mokuba'):''}</nav>`;
 function render(){
  const place=places.find(v=>v.id===state.place);
  show('battle-city',`<section class="bc-visit" aria-label="Parcours Battle City">
   <header><div><small>Domino · Lieux de la série</small><h2>Parcours Battle City</h2></div>${button('walk','Retour à la baie')}</header>
   <details class="bc-guide"><summary>Destinations · 7 lieux</summary><nav aria-label="Lieux de Domino">${places.map(v=>`<button data-city="bc-go-${v.id}" aria-pressed="${state.place===v.id}">${v.title}</button>`).join('')}</nav>
    <p>Les façades reprennent des références de la série. Ce quartier relie les lieux par une carte adaptée : leurs distances exactes ne sont pas connues.</p></details>
   <footer><p data-bc-status role="status">${place?.title||'Devant Kame Game Store'}</p><div data-bc-place>${place?actions(place):'<p>Approche un repère puis examine-le. Les sceaux dorés ouvrent les souvenirs du Royaume des Duellistes.</p>'}</div>
    <nav>${button('bc-action','Examiner · E')}<button data-city="bc-view" aria-pressed="${state.p.first}">${state.p.first?'Vue extérieure':'Vue subjective · V'}</button>${button('bc-walk','Marcher')}</nav>
    <small>ZQSD / WASD / flèches · Maj courir · V changer de vue · toucher le sol pour marcher</small>
   </footer></section><div class="sea-stick bc-stick" aria-hidden="true"><i></i></div>`,state);
 }
 function enter(placeId='kame'){
  const place=places.find(v=>v.id===placeId)||places[0],p=battleCityEntrance();
  if(place.id!=='kame'){p.x=place.x;p.z=place.z;}
  state={p,place:place.id,examine:false,moving:false,table:false};lastNearby=place.id;render();
 }
 function resume(placeId){if(!state)enter(placeId);else{state.table=false;render();}}
 function inspect(place){
  if(!place)return;state.place=place.id;state.examine=false;onPlace(place.id);
  const target=layer.querySelector('[data-bc-place]');if(target)target.innerHTML=actions(place);
  const status=layer.querySelector('[data-bc-status]');if(status)status.textContent=place.title;
  for(const b of layer.querySelectorAll?.('[data-city^="bc-go-"]')||[])b.setAttribute('aria-pressed',String(b.dataset.city==='bc-go-'+place.id));
 }
 function go(place){
  state.examine=false;
  if(!has3D()){state.p.x=place.x;state.p.z=place.z;inspect(place);const status=layer.querySelector('[data-bc-status]');if(status)status.textContent=place.title+' · déplacement sur le plan, rendu 3D indisponible';return;}
  if(battleCityTarget(state.p,place)){
   const status=layer.querySelector('[data-bc-status]');if(status)status.textContent='En route · '+place.title;
  }
 }
 function memory(id){
  const place=battleCitySouls[id];if(!place)return;
  if(!has3D()||Math.hypot(place.x-state.p.x,place.z-state.p.z)<3.4){onSoul(id);return;}
  state.examine=false;battleCityTarget(state.p,{...place,z:place.z+1.5,soul:id});
  const status=layer.querySelector('[data-bc-status]');if(status)status.textContent='En route vers le souvenir';
 }
 function command(id,view){
  if(id==='battle-city-enter'||id==='bc-enter'){enter();return true;}
  if(id==='bc-resume'){resume();return true;}
  if(view!=='battle-city'||!id?.startsWith('bc-')||!state)return false;
  if(id.startsWith('bc-go-')){const place=places.find(p=>'bc-go-'+p.id===id);if(place)go(place);return true;}
  if(id==='bc-view'){
   state.p.first=!state.p.first;state.examine=false;
   const b=layer.querySelector('[data-city=bc-view]');b?.setAttribute('aria-pressed',String(state.p.first));if(b)b.textContent=state.p.first?'Vue extérieure':'Vue subjective · V';return true;
  }
  if(id==='bc-walk'){state.examine=false;return true;}
  if(id==='bc-action'){inspect(battleCityNearest(state.p));return true;}
  const near=places.find(p=>p.id===state.place);
  if(id==='bc-look'){if(near){if(Math.hypot(near.x-state.p.x,near.z-state.p.z)<4)state.examine=true;else go({...near,action:'look'});}return true;}
  if(id==='bc-duel'){if(near?.duel){if(Math.hypot(near.x-state.p.x,near.z-state.p.z)<4)challenge(near.id);else go({...near,action:'duel'});}return true;}
  if(id.startsWith('bc-soul-')){
   const who=id.slice(8),allowed=who==='solomon'?near?.id==='kame':['kaiba','mokuba'].includes(who)&&near?.id==='kaibacorp';
   if(allowed)memory(who);return true;
  }
  return true;
 }
 function pick(hit){
  if(!state||!hit)return;
  if(hit.soul){memory(hit.id);return;}
  if(hit.place){const p=places.find(v=>v.id===hit.place);if(p)go(p);}
  else if(hit.point){state.examine=false;battleCityTarget(state.p,hit.point);}
 }
 function tick(focus,dt,guided,keys,stick){
  if(focus!==state)return;
  if(keys.size||stick?.x||stick?.z)state.examine=false;
  const x=state.p.x,z=state.p.z;
  battleCityStep(state.p,dt,guided,keys,stick,reduced);
  state.moving=Math.hypot(state.p.x-x,state.p.z-z)>.0001;
  if(state.p.selection){const selected=state.p.selection;state.p.selection=null;if(selected.soul){onSoul(selected.soul);return;}inspect(places.find(p=>p.id===selected.id));if(selected.action==='look')state.examine=true;else if(selected.action==='duel')challenge(selected.id);}
  const nearby=battleCityNearest(state.p);
  if((nearby?.id||'')!==lastNearby){lastNearby=nearby?.id||'';if(nearby)inspect(nearby);}
 }
 return {enter,resume,command,tick,pick,get state(){return state;}};
}

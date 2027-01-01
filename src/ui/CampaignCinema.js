// Preferences belong to the device, never to the campaign save. Remove
// stale keys and reject values of the wrong type on every import.
export const cinemaKey='ygo_campaign_cinema_v1';
const switches={
  clouds:'Nuages en volume',
  bounce:'Lumière indirecte',
  rays:'Rayons dans la brume',
  blur:'Flou de mouvement'
};
const looks={story:'Récit',neutral:'Neutre',warm:'Ambre',cool:'Acier'};

export function cinemaOptions(input){
  return {
    ...Object.fromEntries(Object.keys(switches).map(key=>[key,input?.[key]!==false])),
    look:typeof input?.look==='string'&&Object.hasOwn(looks,input.look)?input.look:'story'
  };
}

export function readCinema(win){
  try{return cinemaOptions(JSON.parse(win.localStorage.getItem(cinemaKey)));}
  catch{return cinemaOptions();}
}

export function cinemaPanel(settings,reduced){
  const switchesHTML=Object.entries(switches).map(([id,label])=>
    `<button type="button" data-cinema="${id}" aria-pressed="${settings[id]}" ${id==='blur'&&reduced?'disabled':''}>
       <span>${label}</span><b>${id==='blur'&&reduced?'Réduit':settings[id]?'Oui':'Non'}</b>
     </button>`).join('');
  return `<details class="campaign-cinema">
    <summary>Image et mouvement</summary>
    <p>Ces choix s’appliquent aux deux campagnes. Les nuages en volume sont visibles dès le mode Standard. Adaptatif allège le ciel en cas de ralentissement.</p>
    <div class="cinema-switches">${switchesHTML}</div>
    <p>En Ultra, les murs et les lampes colorent les surfaces voisines, même hors champ. Les rayons traversent la brume. ${reduced?'Les animations réduites désactivent le flou de mouvement.':'Le flou accompagne les déplacements en troisième personne et disparaît en photo.'}</p>
    <h3>Couleurs du mode Ultra et des photos traitées</h3>
    <nav aria-label="Étalonnage des couleurs">${Object.entries(looks).map(([id,label])=>
      `<button type="button" data-cinema="look-${id}" aria-pressed="${settings.look===id}">${label}</button>`).join('')}</nav>
    <span role="status"></span>
  </details>`;
}

export function applyCinema(button,stage,win,reduced){
  const panel=button.closest('.campaign-cinema');
  const id=button.dataset.cinema;
  if(!panel||!stage.cinema||!id||id==='blur'&&reduced)return false;
  const next=cinemaOptions(stage.cinema);
  if(id.startsWith('look-')&&Object.hasOwn(looks,id.slice(5))){
    next.look=id.slice(5);
    for(const node of panel.querySelectorAll('button[data-cinema^="look-"]'))
      node.setAttribute('aria-pressed',String(node===button));
  }else if(Object.hasOwn(switches,id)){
    next[id]=!next[id];
    button.setAttribute('aria-pressed',String(next[id]));
    button.querySelector('b').textContent=next[id]?'Oui':'Non';
  }else return false;
  stage.setCinema(next);
  const notice=panel.querySelector('[role=status]');
  try{
    win.localStorage.setItem(cinemaKey,JSON.stringify(next));
    notice.textContent='Réglage enregistré pour la ville et les îles.';
  }catch{notice.textContent='Réglage actif pour cette session uniquement.';}
  return true;
}

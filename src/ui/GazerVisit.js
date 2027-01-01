import {readDuelGazer,saveDuelGazer} from '../content/DuelGazer.js';
import {gazerSpecimens} from '../content/GazerSpecimens.js';
import {syncGazerHUD} from './DuelGazer.js';

export function gazerVisit({show,walk,button,layer,has3D,apply,window:win=globalThis.window}){
  const state={enabled:readDuelGazer(win),index:0,scan:false,pinned:null};
  function enter(){
    state.enabled=readDuelGazer(win);state.scan=false;state.pinned=null;
    paint();
  }
  function paint(){
    const card=gazerSpecimens[state.index];
    const pinned=gazerSpecimens[state.pinned],delta=n=>n>0?'+'+n:String(n);
    apply?.(state.enabled);
    show('gazer',`<section class="city-sheet gazer-lesson"><small>ZEXAL · Duel Gazer</small><h2>Vision augmentée</h2>
      <p>Le Gazer superpose une projection à la ville. Activez la lentille pour examiner un monstre public.</p>
      <nav><button data-city="gazer-toggle" aria-pressed="${state.enabled}">${state.enabled?'Retirer le Gazer':'Équiper le Gazer'}</button>
      ${button('gazer-next','Changer de carte')}
      <button data-city="gazer-scan" ${state.enabled?'':'disabled'}>Scanner la projection</button></nav>
      <p role="status">${state.enabled?card.name:'La projection reste invisible sans le Gazer.'}</p>
      ${state.enabled&&state.scan?`<dl class="gazer-statistics"><dt>ATK / DEF</dt><dd>${card.atk} / ${card.def}</dd><dt>Niveau</dt><dd>${card.level}</dd><dt>Attribut · Type</dt><dd>${card.attribute} · ${card.type}</dd></dl>`:''}
      ${state.enabled&&state.scan?`<nav>${button('gazer-pin',pinned?'Effacer la référence':'Mémoriser ce relevé')}</nav>
        ${pinned&&pinned!==card?`<p role="status">Écart avec ${pinned.name} · ATK ${delta(card.atk-pinned.atk)} · DEF ${delta(card.def-pinned.def)}</p>`:pinned?'<p>Relevé mémorisé. Change de carte puis scanne-la pour comparer.</p>':''}`:''}
      ${has3D()?'':'<p>Le rendu 3D est indisponible. Les informations de ces cartes restent consultables.</p>'}
      <p>En Duel 3D, la lentille relève la plus haute valeur publique de chaque camp selon la position des monstres. M désigne la zone principale et E la zone Extra.</p>
      <nav>${button('rivals','Essayer un Duel de rue')}${button('walk','Ville')}${button('map','Plan')}</nav>
    </section>`,state);
    syncGazerHUD(layer,state.enabled&&has3D());
  }
  return {enter,
    command(id,view){
      if(id==='gazer'){enter();return true;}
      if(view!=='gazer'||!id?.startsWith('gazer-'))return false;
      if(id==='gazer-toggle'){state.enabled=!state.enabled;saveDuelGazer(win,state.enabled);state.scan=false;state.pinned=null;}
      else if(id==='gazer-pin'&&state.enabled&&state.scan)state.pinned=state.pinned===null?state.index:null;
      else if(id==='gazer-next'){state.index=(state.index+1)%gazerSpecimens.length;state.scan=false;}
      else if(id==='gazer-scan'&&state.enabled)state.scan=true;
      paint();return true;
    }
  };
}

import { arenaVariants,arenaVisitStations,arenaEntrance,arenaTarget,arenaStep } from '../content/StarDuelArena.js';

export function arenaVisit({show,walk,button,layer,has3D,canDuel,challenge,reduced=false}){
  let state;
  function enter(variant='classic'){
    state={...arenaEntrance(),shot:0,active:false,variant};
    show('arena',`<section class="city-sheet arena-visit"><small>Solid Vision · Dôme des finales</small>
      <h2>${variant==='double'?'Arène double · Labyrinthe':'Arène classique'}</h2><p>${variant==='double'?'Quatre pupitres aux quatre coins. Les deux équipes entourent le Mur du Labyrinthe. Visite de la disposition en équipe.':'Deux pupitres rouges aux extrémités, quatre projecteurs hauts et un socle surélevé entourent le Terrain.'}</p>
      <nav aria-label="Type d’arène">${arenaVariants.map(v=>`<button data-city="arena-mode-${v.id}" aria-pressed="${v.id===variant}">${v.title}</button>`).join('')}</nav>
      <nav aria-label="Postes de l’arène">${arenaVisitStations(variant).filter(s=>s.id!=='exit').map(s=>button('arena-'+s.id,s.title)).join('')}
      ${button('arena-overview','Vue d’ensemble')}</nav>
      <p data-arena-location role="status">Entrée de l’arène</p>
      <nav><button data-city="arena-power" aria-pressed="false">Tester les projecteurs</button>
      ${button('arena-walk','Explorer à pied')}<button data-city="arena-view" aria-pressed="false">Vue subjective</button></nav>
      <p>${has3D()?'ZQSD, WASD ou flèches pour marcher. V change de vue. E examine le poste proche. Touche un poste ou le sol pour le rejoindre.':'Visite des postes disponible en 3D.'}</p>
      <nav><button data-city="arena-duel" ${canDuel()&&variant==='classic'?'':'disabled'}>${variant==='double'?'Visite des quatre postes':'Affronter le finaliste · TCG'}</button>${button('walk','Ville')}${button('map','Plan')}</nav>
      ${variant==='double'?'<p>La visite ne transforme pas le Duel TCG à deux joueurs en Duel en équipe.</p>':canDuel()?'':'<p>Le Duel du Dôme s’ouvre après la demi-finale du tournoi des dix étoiles.</p>'}
    </section><div class="sea-stick arena-stick" aria-hidden="true"><i></i></div>`,state);
  }
  function command(id,view){
    if(id==='arena-enter'){enter();return true;}
    if(view!=='arena'||!id?.startsWith('arena-'))return false;
    if(id==='arena-mode-classic'||id==='arena-mode-double'){enter(id.slice(11));return true;}
    if(id==='arena-duel'){if(canDuel()&&state.variant==='classic')challenge();return true;}
    if(id==='arena-power'){
      state.active=!state.active;
      const b=layer.querySelector('[data-city=arena-power]');
      b?.setAttribute('aria-pressed',String(state.active));
      if(b)b.textContent=state.active?'Éteindre les projecteurs':'Tester les projecteurs';
      return true;
    }
    if(id==='arena-overview'){state.shot=0;return true;}
    if(id==='arena-walk'){state.shot=-1;return true;}
    if(id==='arena-view'){
      state.first=!state.first;state.shot=-1;
      const b=layer.querySelector('[data-city=arena-view]');
      b?.setAttribute('aria-pressed',String(state.first));
      if(b)b.textContent=state.first?'Vue extérieure':'Vue subjective';
      return true;
    }
    if(id==='arena-action'){
      const nearest=arenaVisitStations(state.variant).slice().sort((a,b)=>Math.hypot(a.x-state.x,a.z-state.z)-Math.hypot(b.x-state.x,b.z-state.z))[0];
      if(Math.hypot(nearest.x-state.x,nearest.z-state.z)<1.65){
        if(nearest.id==='exit')walk();else state.shot=nearest.shot;
      }
      return true;
    }
    const target=arenaVisitStations(state.variant).find(s=>'arena-'+s.id===id);
    if(target){
      arenaTarget(state,target);state.shot=-1;
      const status=layer.querySelector('[data-arena-location]');
      if(status)status.textContent='En route vers '+target.title.toLowerCase();
      return true;
    }
    return false;
  }
  return {enter,command,
    pick(point){
      if(!point||!state)return;
      arenaTarget(state,point);state.shot=-1;
      const status=layer.querySelector('[data-arena-location]');
      if(status)status.textContent=point.title?'En route vers '+point.title.toLowerCase():'Exploration de l’arène';
    },
    tick(focus,dt,guided,keys,joystick){
      if(focus!==state)return;
      const control=keys.size||joystick?.x||joystick?.z;
      if(control)state.shot=-1;
      arenaStep(state,dt,guided,keys,joystick,reduced);
      if(state.selection?.id==='exit'){walk();return;}
      if(state.selection&&Number.isInteger(state.selection.shot)){
        state.shot=state.selection.shot;
        const status=layer.querySelector('[data-arena-location]');
        if(status)status.textContent=state.selection.title;
        state.selection=null;
      }
    }
  };
}

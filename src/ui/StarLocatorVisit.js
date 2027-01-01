import { playClick,playActivation,playHarbourSound } from '../audio.js';
import { distance,locatorSites,tournamentVenues,unlocked,cityEntry,aquariumSite } from '../content/StarCircuit.js';
import { ascentVisit } from './StarAscentVisit.js';
import { locatorRecord,eligible,locatorSlots as slot } from '../content/StarLocator.js';
import { clockSquare,clockScreen,inClockCafe } from '../content/StarClockSquare.js';
import { terminal } from '../content/StarFlight.js';

const intro='La première carte indique ton point de départ. Affronte le duelliste sous l’horloge, puis trouve les quatre autres en ville.';
const stake='Une carte de localisation en jeu. La dernière perdue entraîne ton élimination. Ton Deck et tes étoiles sont protégés.';
const victory=[
  ['Tour de Duel','La finale est à toi.',3.34],
  ['Remise du titre','Six cartes pour une coupe.',3.49],
  ['Place de l’Horloge','Toute la ville est au rendez-vous.',5.68]
];
const edge=(x,y,s)=>{
  if(!s)return `l${x} ${y}`;
  const point=(u,v)=>[u*x-.128*v*y*s,u*y+.128*v*x*s].join(' ');
  return `l${point(.4,0)}c${point(.042,0)} ${point(-.123,1)} ${point(.10,1)}s${point(.058,-1)} ${point(.10,-1)}l${point(.4,0)}`;
};
const pieces=slot.map(i=>{
  const col=i%3,row=Math.floor(i/3),side=row===1?1:-1,end=col===1?1:-1;
  return `M${col*116} ${row*136}`+edge(116,0,row?end:0)+edge(0,136,col===2?0:end*side)
    +edge(-116,0,row?0:-end)+edge(0,-136,col?end*side:0)+'Z';
});

// The same clipped map runs under each transparent card. Coordinates
// belong to this city. The air terminal is revealed by the sixth piece.
export function projection(record,fresh=false){
  const n=record.pieces.length;
  const outline=`<path d="M22 111H81V121H112V88H128V62H159V27H194V61H221V90H235V110H274V92H330V170H272V148H236V185H222V194H118V168H111V137H78V170H18Z"/>
    <path d="M24 111V92H80V129H111V145H123V184H155V211H143V201H126M286 161V209H250V164H261V140M31 134H100M285 125H327M59 128H159L175 112L198 134H305M183 118V70M145 139L117 137V110L168 60L220 97V114M175 27V190M129 73L213 161M221 75L133 164M106 173H65V197H54M209 190H232V215H248"/>
    <circle cx="175" cy="121" r="44"/><circle cx="175" cy="121" r="28"/>
    <path d="M200 225C237 184,259 258,309 211M9 200Q53 176 95 208T175 211M110 32L59 86H22M317 79H297L269 51H227"/>
    <path d="M43 40H287M26 50H105M118 51H216M231 52H321M59 42V93M292 50V96M145 26V54M217 26V53M114 44H96V93H106M74 47V83M158 209H190V234H209V220H223"/>`;
  return `<svg class="locator-map" viewBox="-12 -10 372 294" role="img" aria-label="${n} cartes de localisation sur 6${n===6?', gare aérienne révélée':''}">
    <defs>
      <linearGradient id="loc-tint" x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="#57fff5"/><stop offset=".26" stop-color="#71a4ff"/><stop offset=".54" stop-color="#efacff"/>
        <stop offset=".67" stop-color="#ffe394"/><stop offset=".89" stop-color="#4cc8fb"/><stop offset="1" stop-color="#91fff7"/>
      </linearGradient>
      <linearGradient id="loc-glass" x2=".95" y2=".37">
        <stop stop-color="#1bc1ff" stop-opacity=".12"/><stop offset=".41" stop-color="#6482dc" stop-opacity=".26"/>
        <stop offset=".45" stop-color="#96f4ff" stop-opacity=".49"/><stop offset=".55" stop-color="#91ecfa" stop-opacity=".21"/>
        <stop offset=".9" stop-color="#5184d3" stop-opacity=".29"/><stop offset="1" stop-color="#2aa9c3" stop-opacity=".09"/>
      </linearGradient>
      <pattern id="loc-block" x="0" y="0" width="21" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
        <path fill="#79deff" d="M1 1h8v9H1zM11 1h8v9h-8zM1 12h18v5H1zM1 19h12v3H1z"/>
      </pattern>
      <g id="loc-lines" fill="none" stroke="url(#loc-tint)" stroke-width="2" stroke-linejoin="round">${outline}</g>
      <g id="loc-scene">
        <path fill="url(#loc-block)" opacity=".47" d="M23 162V89H96L144 21H216L289 85H322V171H270V216H242V177H199L176 206H127L80 164Z"/>
        <use href="#loc-lines"/>
        <path d="M32 117H151L174 72L204 125H294L277 145L263 137V195" fill="none" stroke="#adfaff" stroke-width="1.25" stroke-dasharray="4 2"/>
        ${[[174,82],[26,126],[268,196],[153,164],[128,126],[202,163]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.1" fill="#061936" stroke="#cefff8" stroke-width="2.4"/>`).join('')}
        ${['PORT','CENTRE','JARDINS'].map((name,i)=>`<text x="${i*116+58}" y="22" text-anchor="middle" fill="#e1faff" font-size="9" font-weight="750" letter-spacing="1.25">${name}</text>`).join('')}
      </g>
    </defs>
    ${pieces.map((d,i)=>`<path d="${d}" fill="#031e33" fill-opacity=".72" stroke="#346685" stroke-width=".79"/>
      <text x="${slot[i]%3*116+58}" y="${slot[i]<3?86:211}" text-anchor="middle" fill="#6390ad" font-weight="650" font-size="14">0${i+1}</text>`).join('')}
    ${record.pieces.map((id,j)=>`<g class="locator-shard${fresh&&j>=n-Number(fresh)?' locator-fresh':''}">
      <clipPath id="loc-piece-${id}"><path d="${pieces[id]}"/></clipPath>
      <path d="${pieces[id]}" fill="#082542"/>
      <path d="${pieces[id]}" fill="url(#loc-glass)" stroke="url(#loc-tint)" stroke-width="2.6"/>
      <use href="#loc-scene" clip-path="url(#loc-piece-${id})"/>
      <rect x="${slot[id]%3*116+26}" y="${slot[id]<3?109:244}" width="64" height="18" rx="3" fill="#03243b"/>
      <text x="${slot[id]%3*116+58}" y="${slot[id]<3?121:256}" text-anchor="middle" fill="white" font-size="9.5" font-weight="750" letter-spacing="2">L / 0${id+1}</text>
    </g>`).join('')}
    ${n===6?`<g transform="translate(202 94)">
      <path d="M0 -62V0L-19 20M0 0L42 -13" fill="none" stroke="#fffba7" stroke-width="1.5"/>
      <circle r="21" fill="none" class="locator-beacon" stroke="#fff5a8" stroke-width="1.25"/>
      <circle r="10" stroke="#fffac4" stroke-width="2.3" fill="#251343"/>
      <path fill="#ffdb52" d="M0 -7L6 0L0 7L-6 0Z"/>
      <rect x="36" y="-25" width="104" height="19" rx="1" fill="#ffeb8e"/>
      <text text-anchor="middle" x="88" y="-12.5" font-size="10.8" font-weight="770" fill="#0b2d42">GARE AÉRIENNE</text>
      </g>`:''}
  </svg>`;
}

export function locatorVisit({state,show,travel,walk,button,has3D,flight,archive,speak,save,layer,reduced,canSeed,soundOn=()=>true}){
  const record=state&&locatorRecord(state);
  const lifts=ascentVisit({state,show,layer,save,has3D,button,canSeed,reduced});
  const canWatch=()=>record.knockout===3&&has3D();
  const replay=()=>canWatch()?button('loc-cup','Remise de la coupe','primary'):'';
  function title(cut=0){
    if(!canWatch()||!victory[cut])return map();
    const [where,caption]=victory[cut];
    const finalist=locatorRecord(state).draw?.[1]??7;
    const film={cut,u:reduced?.52:0,finalist,last:0,paused:false};
    show('loc-title',`<section class="locator-cup" aria-label="Remise de la coupe">
      <header><span>Tournoi de la ville</span><button data-city="loc-map">Fermer</button></header>
      <aside><small>0${cut+1} / 03　 ${where}</small>
        <h2>${caption}</h2>
        <nav>${cut?button('loc-prev','Précédent'):''}
          ${!reduced?button('loc-pause','Pause'):''}
          ${button('loc-next',cut===2?'Retour au tournoi':'Suite','primary')}</nav>
        ${!reduced?'<progress max="1" value="0" aria-label="Progression du plan"></progress>':''}
      </aside></section>`,film);
    if(soundOn())playHarbourSound(cut===0?'bloom':cut===1?'wind':'bell');
  }
  function tick(view,focus,elapsed){
    if(view!=='loc-title')return lifts.tick(view,focus,elapsed);
    if(reduced)return;
    const delta=Math.max(0,elapsed-focus.last);
    focus.last=elapsed;
    if(focus.paused)return;
    focus.u=Math.min(1,focus.u+delta/victory[focus.cut][2]);
    layer.querySelector('progress').value=focus.u;
    if(focus.u>=1)title(focus.cut+1);
  }
  const qualifying=()=>record.knockout===1&&!state.history.some(row=>cityEntry(row.id)?.venue.locator?.tower);
  const marker=v=>v.locator.double?'Deux cartes':v.locator.index<5?v.locator.index===0?'Départ':'Carte 0'+(v.locator.index+2):v.locator.label;
  const action=v=>v===aquariumSite?'loc-aquarium':'loc-go-'+v.locator.index;
  const wager=v=>v.locator.double?
    'Tu joues les cartes 0'+(1+record.pieces[2])+' et 0'+(1+record.pieces[3])+' contre les deux qui te manquent. '+
    'Victoire · 6/6 et départ pour les quarts. Défaite · 2/6. Égalité · 4/6. Aucune carte du Deck en jeu.':stake;
  function link(){
    return button('loc-map','Cartes de localisation · '+record.pieces.length+'/6','locator-link');
  }
  function atHost(v){
    const venue=locatorSites.slice(1,5).find(q=>q.index===v.index&&eligible(record,q.locator));
    return venue?button('loc-go-'+venue.locator.index,'Jouer une carte de localisation'):'';
  }
  function map(){
    const n=record.pieces.length;
    const complete=record.knockout===3;
    const available=tournamentVenues.filter(v=>unlocked(state,v));
    const draw=state.ascent?locatorRecord(state).draw:null;
    const paused=draw&&!draw.length;
    const seeding=qualifying();
    const guide=!n?'Élimination. Réinscris-toi à la prochaine édition pour obtenir ta nouvelle carte de départ.':
      n===1?intro:n===4?'Deux Duels en ville à une carte chacun, ou une seule mise de deux cartes à l’aquarium. Ton Deck reste à toi.':
      n<6?'Choisis un autre adversaire. Une victoire rapporte sa carte. Une défaite te coûte la dernière carte gagnée.':
      complete?'Tu as remporté le tournoi. Retrouve tes victoires dans le carnet.':
      paused?'Le classement des nacelles est en cours. Reprends ton tour pour connaître ton adversaire.':
      seeding&&!draw?'Joue le classement à quatre pour déterminer les demi-finales ou rejoins directement la rencontre prévue.':
      record.knockout?'Prochain adversaire · '+available[0].opponent.opponentName+'. L’ascenseur monte à l’arène.':
      'Les six cartes indiquent le même embarcadère. Rejoins les autres finalistes à la gare aérienne du Centre.';
    show('locators',`<section class="city-sheet locator-panel">
      <div class="locator-screen">${projection(record)}
        <div class="locator-readout"><b>${n} / 6</b>Localisation</div></div>
      <section><small>Battle City · Tournoi de la ville　 /　 Édition ${record.eliminations+1}</small>
        <h2>${complete?'Titre remporté':n<6?'Cartes de localisation':paused?'Les quatre nacelles':available[0].locator.label}</h2><p>${guide}</p>
        <details><summary>Règles adaptées de Battle City</summary>
          <p>Une carte de localisation au départ. Six cartes ouvrent les quarts de finale. La carte rare du perdant reste dans sa collection. Une égalité conserve la mise.</p>
          <p>Au Royaume des Duellistes, tu mises des étoiles sur un gant séparé.</p>
          <nav>${button('soul-kingdom','Royaume des Duellistes')}</nav></details>
        <div class="locator-links">
          ${seeding&&!draw?.length?`<button data-city="lift-open"><span>Classement · 4 duellistes</span>
            <b>${paused?'Reprendre les nacelles':'Jouer sur les nacelles'}</b><i aria-hidden="true">→</i></button>`:''}
          ${complete?replay()+button('archive','Cérémonies'):available.map(v=>`<button data-city="${action(v)}">
          <span>${marker(v)}</span><b>${v.title}</b><i aria-hidden="true">→</i></button>`).join('')}</div>
        <nav>${button('walk',has3D()?'Repartir':'Plan')}${has3D()?button('map','Plan'):''}
          ${record.knockout&&has3D()?button('loc-base','Explorer l’île de la Tour'):''}
          ${draw?.length&&record.knockout===1?button('lift-open','Voir les affiches'):''}
          ${has3D()&&!inClockCafe(state.spot)?button('loc-cafe','Rejoindre le Café'):''}${button('exit','Accueil')}</nav>
      </section></section>`);
  }
  function brief(v){
    if(!unlocked(state,v))return map();
    const finals=v.locator.index>=5;
    show('talk',`<section class="city-caption"><small>${v.locator.label} · ${v.title}</small>
      <h2>${v.opponent.opponentName}</h2><p>${v.brief}</p>
      <p class="city-prize">${finals?'Accès validé · 6 cartes réunies.':wager(v)}</p>
      <nav>${button('prepare','Préparer le Duel','primary')}${button('loc-map','Localisation')}
      ${v.index===3?button('museum-stone','Examiner la stèle'):''}
      ${v.locator.double&&has3D()?button('aqua-stage','Voir le spectacle'):''}
      ${finals&&has3D()?button('loc-stand','Retour à l’arène'):button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  function receipt(v,note,memory=null,win=true){
    const acquired=memory?.locator||record;
    const n=acquired.pieces.length;
    const fresh=v.locator.index<5&&win?(v.locator.double?2:1):0;
    const heading=fresh?(n===6?'Point de rendez-vous':'Carte obtenue'):win?['','Quart de finale remporté','Demi-finale remportée','Titre de la ville'][acquired.knockout]:'Résultat du Duel';
    show('loc-result',`<section class="city-sheet locator-panel">
      <div class="locator-screen">${projection(acquired,fresh)}
        <div class="locator-readout"><b>${n} / 6</b>Localisation</div></div>
      <section><small>${memory?'Carnet · Duel '+memory.round:'Tournoi de la ville'}　 /　 ${v.title}</small>
        <h2>${heading}</h2><p>${memory?.summary||note||v.after}</p>
        <nav>${win&&acquired.knockout===3?replay():''}${memory?button('archive','Retour aux cérémonies','primary'):
          button('loc-map',n===6&&!acquired.knockout?'Voir le rendez-vous':'Tournoi de la ville','primary')+button('walk','Repartir')}</nav>
      </section></section>`,memory?{memory}:null);
    if(win)playActivation('field');
  }
  function visit(v){
    if(!unlocked(state,v))return map();
    if(v.locator.index>=5)flight.takeoff(v);
    else speak(v);
  }
  function command(id,view,focus){
    if((view==='locators'&&record.knockout===1&&(qualifying()||state.ascent)||view==='lifts'||view.startsWith('lift-'))&&lifts.command(id,view))return true;
    if(id==='clock-square'){
      travel(clockSquare);
      return true;
    }
    if(!id?.startsWith('loc-'))return false;
    if(id==='loc-map')map();
    if(id==='loc-base'&&view==='locators'&&record.knockout&&has3D()){
      const site=tournamentVenues.find(v=>v.locator.tower&&unlocked(state,v));
      flight.land(site,()=>map(),record.knockout===1&&!record.draw?.length&&qualifying()?
        ()=>lifts.command('lift-open','locators'):null);
    }
    if(id==='loc-cup'&&canWatch())title();
    if(view==='loc-title'){
      if(id==='loc-prev')title(focus.cut-1);
      if(id==='loc-next')title(focus.cut+1);
      if(id==='loc-pause'&&!reduced){
        focus.paused=!focus.paused;
        layer.querySelector('[data-city=loc-pause]').textContent=focus.paused?'Lire':'Pause';
      }
    }
    if(id==='loc-cafe')travel(clockScreen);
    if(id==='loc-stand'&&view==='talk'&&focus?.locator?.index>=5)flight.board(focus);
    if(id.startsWith('loc-go-')||id==='loc-aquarium'){
      const v=tournamentVenues.find(q=>id===action(q)&&unlocked(state,q));
      if(v&&unlocked(state,v)){
        if(distance(state.spot,v)<3.15)visit(v);
        else travel(v.locator.index>=5?{...terminal,pass:v}:v);
      }
    }
    return true;
  }
  function back(view,focus){
    if(view==='locators')walk();
    else if(view==='loc-title')map();
    else if(view==='lifts'||view.startsWith('lift-'))map();
    else if(view==='loc-result')focus?.memory?archive():map();
    else if(view==='talk'&&focus?.locator)focus.locator.index>=5&&has3D()?flight.board(focus):map();
    else return false;
    return true;
  }
  return {link,atHost,map,brief,visit,receipt,back,command,tick,wager,count:()=>Math.max(1,record.pieces.length)};
}

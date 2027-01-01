import { playClick,playHarbourSound,playActivation } from '../audio.js';
import { airSites,beaten,unlocked,tournamentVenues } from '../content/StarCircuit.js';
import { terminal,flights,platform,pit,boardFlight,deckStep } from '../content/StarFlight.js';
import { land,landingStops,islandTarget,moveAshore,pierHint } from '../content/StarLanding.js';

const duration=5.38;
const onDeck=p=>Math.hypot(p.x-platform.x,p.z-platform.z)<2.79;
const placeLabel='Dirigeable du tournoi';

export function createFlight({state,show,travel,walk,button,layer,reduced,has3D,speak,archive,soundOn=()=>true}){
  let deck,action,info,finalist,leave,classification;
  const total=()=>flights(state).size;
  const active=()=>finalist||airSites.find(v=>!beaten(state,v))||airSites.at(-1);
  function gate(){
    finalist=null;
    deck=null;
    const n=total();
    const round=tournamentVenues.slice(5).find(v=>unlocked(state,v));
    show('flight',`<section class="city-caption"><small>Centre · Gare aérienne</small><h2>${placeLabel}</h2>
      <p>Trois Duels d’exhibition à ciel ouvert. Les étoiles du gant restent en sécurité. ${n}/3 remportés.</p>
      <nav>${button('air-board','Embarquer','primary')}${round?button('loc-go-'+round.locator.index,round.locator.label):''}${button('walk',has3D()?'Repartir':'Plan')}</nav></section>`,terminal);
    playHarbourSound('bell');
  }
  function takeoff(site=null){
    finalist=site;
    deck=boardFlight();
    if(reduced||!has3D())return board();
    show('takeoff',`<section class="city-caption">
      <small>${site?.locator.tower?'Accès aux nacelles':'Gare aérienne'}　 /　 ${site?site.locator.label:'Vol au-dessus de la baie'}</small><h2>${site?.title||'Pont des duellistes'}</h2>
      <nav>${button('air-deck','Passer la scène')}</nav>
      <progress max="${site?.locator.tower?7.4:duration}" value="0"></progress></section>`,site||terminal);
    playHarbourSound('bloom');
  }
  function board(site=finalist){
    if(site!==finalist||deck?.ashore)deck=null;
    finalist=site;
    if(!has3D())return site?speak(site):cup();
    deck??=boardFlight();
    deck.index=active().index;
    deck.locator=site?.locator;
    deck.aim=null;
    show('skydeck',`<section class="station-hud">
      <header><div><small>${site?'Tournoi de la ville · '+site.locator.label:'Pont supérieur · '+total()+'/3'}</small><h2>${site?.title||placeLabel}</h2></div>
        <nav>${button('air-eyes',deck.first?'Vue extérieure':'Vue subjective')}${button('air-land',site?.locator.tower?'Redescendre':'Débarquer')}</nav>
      </header>
      <footer>
        <div class="sea-stick" aria-hidden="true"><i></i></div>
        <span class="station-keys">ZQSD / WASD · Marcher　 E · Interagir　 V · Vue</span>
        <div class="station-guide">
          <small data-air-status role="status"></small>
          <nav>${site?button('loc-map','Tournoi'):button('air-tournament','Exhibitions')}${button('air-action','Rejoindre','primary')}</nav>
        </div>
      </footer></section>`,deck);
    action=layer.querySelector('[data-city="air-action"]');
    info=layer.querySelector('[data-air-status]');
    refresh();
  }
  function refresh(){
    if(deck.ashore){
      const {post,distance,near}=pierHint(deck);
      const label=deck.aim?'Arrêter':near?(post.id==='lift'&&!finalist?'Tournoi':post.action):'Rejoindre';
      if(action.textContent!==label)action.textContent=label;
      const status=post.label+(near?'':' · '+Math.round(distance)+' m');
      if(info.textContent!==status)info.textContent=status;
      return;
    }
    const label=deck.aim?'Arrêter':onDeck(deck)?'Parler':'Rejoindre';
    if(action.textContent!==label)action.textContent=label;
    const distance=Math.round(Math.hypot(deck.x-platform.x,deck.z-platform.z));
    const status=active().opponent.opponentName+(onDeck(deck)?'':' · '+distance+' m');
    if(info.textContent!==status)info.textContent=status;
  }
  function cup(){
    if(finalist){deck=null;finalist=null;}
    const n=total();
    show('skycup',`<section class="city-sheet"><small>${placeLabel} · ${n}/3</small>
      <h2>Duels d’exhibition</h2><p>${n===3?'Les trois feux du pont sont allumés. Rejouez le Duel de votre choix.':'Une victoire ouvre le Duel suivant. Six Decks du Club, sans mise.'}</p>
      <div class="city-stops">${airSites.map(v=>`<button data-city="air-challenge-${v.flight.round}" ${unlocked(state,v)?'':'disabled'}>
        <small>0${v.flight.round} · ${beaten(state,v)?'Victoire':unlocked(state,v)?'Disponible':'Verrouillé'}</small>
        <strong>${v.title}</strong><span>${v.opponent.opponentName}</span></button>`).join('')}</div>
      <nav>${has3D()?button('air-deck','Revenir sur le pont'):''}${button('air-land','Débarquer')}</nav></section>`,terminal);
  }
  function brief(v,note){
    if(finalist){deck=null;finalist=null;}
    if(!unlocked(state,v))return cup();
    show('talk',`<section class="city-caption"><small>Exhibition ${v.flight.round}/3 · ${v.title}</small>
      <h2>${v.opponent.opponentName}</h2><p>${note||v.brief}</p>
      <nav>${button('prepare','Préparer le Duel','primary')}${button('air-tournament','Exhibitions')}
      ${has3D()?button('air-deck','Retour au pont'):button('air-land','Débarquer')}</nav></section>`,v);
    playClick();
  }
  function salute(v,memory){
    show('salute',`<section class="city-caption"><small>${memory?'Carnet · Duel '+memory.round:'Victoire en altitude'}　 /　 ${v.flight.round} sur 3</small>
      <h2>${v.title}</h2><p>${v.after}</p>
      <nav>${memory?button('archive','Cérémonies','primary'):button('air-tournament','Exhibitions','primary')+button('air-land','Débarquer')}</nav>
      ${has3D()&&!reduced?'<progress max="7" value="0"></progress>':''}</section>`,memory?{...v,memory}:v);
    playActivation('field');
  }
  function back(view,focus){
    if(view==='skydeck'&&deck?.lookout){notice();return true;}
    if(view==='skydeck'&&deck?.ashore){leave();return true;}
    if(view==='skydeck'||view==='flight')walk();
    else if(view==='skycup')has3D()?board():gate();
    else if(view==='takeoff')board();
    else if(view==='talk'&&focus?.flight)board();
    else if(view==='salute')focus?.memory?archive():cup();
    else return false;
    return true;
  }
  function tick(view,focus,t,dt,guided,keys,stick){
    if(view==='takeoff'||view==='salute'){
      const bar=layer.querySelector('progress');
      if(!bar)return;
      bar.value=t;
      if(t>=bar.max)back(view,focus);
    }
    if(view!=='skydeck')return;
    if(deck.lookout&&(keys.size||stick))notice();
    const advance=deck.ashore?moveAshore:deckStep;
    if(advance(deck,dt,guided,keys,stick,reduced)&&soundOn())playHarbourSound('bridge');
    refresh();
  }
  function command(id,view){
    if(!id?.startsWith('air-'))return false;
    if(view==='skydeck'&&deck?.ashore&&id!=='air-eyes'){
      if(id==='air-leave')leave();
      else if(id==='air-lifts')classification?.();
      else if(id==='air-close')notice();
      else if(id==='air-action'){
        const {post,near}=pierHint(deck);
        if(deck.aim)pick(null);
        else if(!near)pick(landingStops[0]);
        else if(post.id==='lift')finalist?takeoff(finalist):leave();
        else notice(post.id);
      }else if(id.startsWith('air-pier-'))pick(landingStops.find(s=>id==='air-pier-'+s.id));
      return true;
    }
    if(id==='air-port'){
      if(Math.hypot(state.spot.x-terminal.x,state.spot.z-terminal.z)<3.15)gate();
      else travel(terminal);
    }else if(id==='air-board'&&view==='flight')takeoff();
    else if(id==='air-deck')board();
    else if(id==='air-tournament')cup();
    else if(id==='air-land')walk();
    else if(id==='air-action'&&view==='skydeck'){
      if(!deck.aim&&onDeck(deck))speak(active());
      else deck.aim=deck.aim?null:{...pit};
    }else if(id==='air-eyes'&&view==='skydeck'){
      if(deck.lookout)notice();
      deck.first=!deck.first;
      layer.querySelector('[data-city="air-eyes"]').textContent=deck.first?'Vue extérieure':'Vue subjective';
    }else if(view==='skycup'&&id.startsWith('air-challenge-')){
      const v=airSites.find(v=>id==='air-challenge-'+v.flight.round);
      if(v&&unlocked(state,v))speak(v);
    }
    return true;
  }
  function notice(id=null){
    const pane=layer.querySelector('.pier-bulletin');
    if(!pane)return;
    deck.lookout=id;
    pane.hidden=!id;
    if(!id)return;
    const radio=id==='radio';
    const text=radio?
      (finalist?'La radio annonce la prochaine rencontre. '+finalist.locator.label+' contre '+finalist.opponent.opponentName+'. L’ascenseur est ouvert.':
        classification?'Les quatre duellistes sont attendus dans les nacelles pour le classement.':'Les écrans de la place retransmettent la remise de la coupe.') :
      'Le dernier convoi a laissé les grues à l’arrêt. À travers le chenal, on distingue encore les immeubles de la ville.';
    pane.innerHTML=`<small>${radio?'Fréquence du tournoi':'Quai de service'}</small><p>${text}</p>
        <nav>${radio&&classification?button('air-lifts','Nacelles'):''}${button('air-close','Fermer')}</nav>`;
    if(soundOn())playHarbourSound(radio?'bell':'surf');
  }
  function pick(point){
    if(deck.ashore){
      notice();
      islandTarget(deck,point);
    }else deck.aim=point||null;
  }
  function pier(site,onLeave,seed){
    deck=land();
    leave=onLeave;
    classification=seed;
    finalist=site||null;
    show('skydeck',`<section class="station-hud pier-hud">
      <header><div><small>Île de la Tour</small><h2>Ancienne base</h2></div>
        <nav>${button('air-eyes','Vue subjective')}${button('air-leave','Tournoi')}</nav></header>
      <aside class="station-line pier-bulletin" hidden></aside>
      <footer>
        <div class="sea-stick" aria-hidden="true"><i></i></div>
        <span class="station-keys">ZQSD / WASD · Marcher　 E · Interagir　 V · Vue</span>
        <div class="station-guide">
          <small data-air-status role="status"></small>
          <nav>${button('air-pier-dock','Quai')}${button('air-pier-radio','Radio')}${button('air-action','Rejoindre','primary')}</nav>
        </div>
      </footer></section>`,deck);
    action=layer.querySelector('[data-city="air-action"]');
    info=layer.querySelector('[data-air-status]');
    if(soundOn())playHarbourSound('bell');
    refresh();
  }
  return {gate,brief,salute,tick,command,back,takeoff,board,pick,land:pier};
}

import { photoTools } from './StarCamera.js';
import { equipmentVisit } from './StarEquipmentVisit.js';
import {gazerVisit} from './GazerVisit.js';
import {shadowVisit} from './ShadowVisit.js';
import {battleCityVisit} from './BattleCityVisit.js';
import {soulCardVisit} from './SoulCardVisit.js';
import {readDuelGazer} from '../content/DuelGazer.js';
import {saveShadow} from '../content/MillenniumTrials.js';
import './ShadowWorld.css';
import './StarEquipmentVisit.css';
import { arenaVisit } from './StarDuelArenaVisit.js';
import './StarDuelArenaVisit.css';
import { ridingVisit } from './StarRidingVisit.js';
import { nativeTagVisit } from './NativeTagVisit.js';
import './StarRiding.css';
import {kingdomRecord,kingdomStakes} from '../content/DuelistKingdom.js';
import { ridingSite,nativeRidingSites,shadowSite,soulSites,battleCitySites,kingdomSites } from '../content/StarCircuit.js';
import { cyclePanel,cycleTime,cycleChange,saveCycle } from './CampaignCycle.js';
import { cityCycleKey } from './StarClimate.js';
import { cinemaPanel,applyCinema } from './CampaignCinema.js';
import { cameraPanel,changeCampaignCamera } from './CampaignCamera.js';
import { focusPoint } from './CampaignDepth.js';
import { terminal } from '../content/StarFlight.js';
import { createFlight } from './StarFlightVisit.js';
import { locatorVisit } from './StarLocatorVisit.js';
import { clockSquare,clockScreen,inClockSquare,inClockCafe } from '../content/StarClockSquare.js';
import { aquarium,aquariumWindow,aquariumLagoon,inAquarium } from '../content/StarAquarium.js';
import { oceanVisit } from './StarOceanVisit.js';
import { museumStone } from '../content/StarMuseum.js';
import { museumVisit } from './StarMuseumVisit.js';
import { shopVisit } from './StarShopVisit.js';
import { forecasts,weatherKey,sheltered } from './StarRain.js';
import { compass } from './StarCompass.js';
import { streetControls,watchInvitation } from './StarStreetControls.js';
import { encounterCaption,encounterTime } from './CampaignEncounter.js';
import { valleyStops } from '../content/StarValley.js';
import { valleyGuide,valleyMap } from './StarValleyGuide.js';
import { tracked } from '../content/StarTrails.js';
import { cityJournal } from './StarJournal.js';
import { rememberVenue } from './CampaignTable.js';
import { waterways,waterwayMenu } from './StarWaterways.js';
import { harbour } from './StarHarbour.js';
import { notice as bayNotice,straitAction } from './BayTicket.js';
import { seriesProgress } from '../content/StraitFinals.js';
import { encounterId,locatorSites } from '../content/StarCircuit.js';
import { westBerth } from './BayLink.js';
import { shopPortal,stores,visitStore } from './StarStores.js';
import { posters } from '../content/StarPosters.js';
import { createSchool,schoolStops,chainStop } from './StarSchool.js';
import { createWorkbench } from './StarWorkbench.js';
import { rivals } from './StarRivals.js';
import { completedWorkshops } from '../content/StarWorkshops.js';
import { clubGuide } from './StarClubGuide.js';
import { club,entrance,inClub } from '../content/StarClub.js';
import { radar,radarZone,localGoal,areaAt,atlas,venueTitle as legend } from './StarAtlas.js';
import { onBridge,onPier,docks,terraces,schools,inValley } from '../content/StarWalkways.js';
import { planJourney } from '../content/StarJourney.js';
import { switchView,viewControl } from './CampaignView.js';
import { displays,allVenues,duelSites,valleyVenues,badges,venues,loadouts,allLoadouts,venueDecks,beaten,ceremonyArchive,souvenirReply,outposts,
  rounds,gate,unlocked,nextVenue,streetMove,pedestrianRoute,distance,
  techniques,hasFinish,cityEntry,encodeCircuit,readCircuit,freshCircuit } from '../content/StarCircuit.js';
import { railZone,localStops,districts } from '../content/StarTransit.js';
import { directions,destinationMenu,previewGoal,previewStops } from './StarDirections.js';
import { createTransitUI } from './StarTransitUI.js';
import { cityProfile,citySurvey,readSurvey,surveyTable,cityQualityKey,renderModes,
  frameLimit,recommendSurvey,surveyAdvice,settingsPanel } from './StarCityProfile.js';
import { cityControls,controlsKey,toggles } from './CampaignQuality.js';
import { createCityStage } from './StarCityStage.js';
import { playClick,playHarbourSound,playActivation } from '../audio.js';
import { campaignSound,cityAcoustics,transportAcoustics } from './CampaignSound.js';

const pad=n=>String(n).padStart(2,'0');
const weatherOptions={...forecasts,cycle:'Variable'};
const button=(id,label,style='')=>`<button type="button" class="${style}" data-city="${id}">${label}</button>`;
const saveButtons=button('export','Exporter')+button('import','Importer')+button('reset','Nouvelle inscription');

export function startCity(root,state,result,actions){
  root.innerHTML=`
    <canvas aria-label="Tournoi urbain en trois dimensions"></canvas>
    <div class="city-hud">
      <header><div><small>La cité des dix étoiles</small><h2></h2></div>
        <nav aria-label="Exploration">${streetControls(switchView('city'))}</nav>
      </header>
      <button class="city-stars" data-city="glove"></button>
      <button data-city="target" class="city-target"></button>
      <button type="button" class="city-invitation" data-city="invite" hidden><span></span><b></b></button>
      <button data-city="map" class="city-radar" aria-label="Plan de la ville"></button>
      <div class="city-stick" aria-hidden="true"><i></i></div>
      <footer>${button('action','Rejoindre','primary')}<span><kbd>ZQSD</kbd> / <kbd>WASD</kbd> Marcher　<kbd>Maj</kbd> Courir　<kbd>V</kbd> Vue　<kbd>G</kbd> Gant</span>
        <button data-city="cancel-measure" type="button" hidden>Annuler la mesure</button>
      </footer>
    </div>
    <div class="city-layer" hidden></div>
    <p class="city-message" role="status"></p>
    <input type="file" accept=".json,application/json" hidden>`;
  const $=sel=>root.querySelector(sel);
  let canvas=$('canvas'),canvasController;
  const hud=$('.city-hud'), layer=$('.city-layer'), alert=$('.city-message'), stick=$('.city-stick');
  const clock=hud.querySelector('header small');
  const cityTitle=clock.textContent;
  let lastClock;
  function showClock(){
    const active=stage.hour==='visit',variable=stage.weather==='cycle';
    const stamp=active||variable?stage.conditions:null;
    const label=stamp?.weather==='after'&&window.innerWidth<380?'Humide':forecasts[stamp?.weather];
    const value=stamp?(active?cycleTime(stamp.minute)+' · ':'')+label:cityTitle;
    if(value===lastClock)return;
    lastClock=value;
    clock.toggleAttribute('data-cycle-running',!!stamp);
    clock.textContent=value;
  }
  const cancelMeasure=$('[data-city=cancel-measure]');
  const controller=new AbortController();
  const on=(el,event,handler,params={})=>el.addEventListener(event,handler,{...params,signal:controller.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=new Set();
  const eyes=viewControl(root);
  const scenery=campaignSound(window);
  const footfall=p=>{
    if(scenery.enabled)playHarbourSound(onBridge(p)||onPier(p)||inClockCafe(p)?'bridge':'step');
  };
  let view, focus, destination, path=[], frame, last=0, elapsed=0, drag, joystick, stage;
  let profile,report,survey,comparison,radarCentre,bookPage=0;
  let controls=cityControls(window),previousSettings;
  const photo={shot:'here',light:'story',frozen:false,yaw:0,pitch:0,focal:1,avatar:true,optic:null};
  function setFocus(point={x:.5,y:.5}){
    photo.point=point;
    const indicator=$('.city-focus');
    indicator.hidden=photo.optic!=='portrait';
    indicator.style.setProperty('--aim-x',100*point.x+'%');
    indicator.style.setProperty('--aim-y',100*point.y+'%');
  }
  let travelMode='train',pitch=0,nextRain=0;
  const nearby=()=>[...streets.nearby(),...localStops(state.spot,state.champion),...valleyStops,shopPortal,...stores,...docks,...terraces,...schools,entrance,club,...displays,...allVenues,terminal,clockSquare,museumStone,
    ...inClockCafe(state.spot)?[clockScreen]:[],...inAquarium(state.spot)?[aquarium,aquariumWindow,aquariumLagoon]:[]];
  let yaw=0,zoom=1, stake=1, lost=false, dead=false, dirty=true, settlePrint=false, paused=false;
  const save=()=>{
    if(view==='shadow'&&focus)saveShadow(focus.progress,focus.p,window);
    actions.save();
    if(!lost)alert.textContent=actions.warning();
  };
  const school=createSchool({state,show,travel,button,layer,save});
  const bench=createWorkbench({state,show,travel,button,layer,save,has3D:()=>!!stage,
    celebrate(restart=true){if(restart)elapsed=0;dirty=true;}});
  const gallery=clubGuide({state,show,travel,button,layer,save,actions});
  const streets=rivals({state,show,travel,button,layer,save,reduced,stage:()=>stage});
  const travelUI={state,show,travel,walk,save,button,layer,reduced,has3D:()=>!!stage,
    soundOn:()=>scenery.enabled,face:a=>{yaw=a;}};
  const transit=createTransitUI(travelUI),ferries=waterways({...travelUI,toIslands:actions.toIslands});
  const flight=createFlight({...travelUI,speak:talk,archive});
  const locator=locatorVisit({...travelUI,speak:talk,flight,archive,canSeed:actions.canSeed});
  const shop=shopVisit({...travelUI,talk,actions});
  const museum=museumVisit(travelUI);
  const ocean=oceanVisit(travelUI);
  const equipment=equipmentVisit({show,walk,button,has3D:()=>!!stage,apply:id=>{stage?.setEquipment?.(id);dirty=true;}});
  const arena=arenaVisit({show,walk,button,layer,has3D:()=>!!stage,canDuel:()=>unlocked(state,venues[7]),
    challenge:()=>prepare(venues[7]),reduced});
  const riding=ridingVisit({show,walk,button,layer,reduced,has3D:()=>!!stage,challenge:version=>prepare(nativeRidingSites.find(v=>v.riding.version===version)||ridingSite)});
  const tag=nativeTagVisit({show,walk,button,layer});
  const gazer=gazerVisit({show,walk,button,layer,has3D:()=>!!stage,apply:value=>{stage?.setGazer(value);dirty=true;}});
  const shadow=shadowVisit({show,walk,button,layer,reduced,has3D:()=>!!stage,soundOn:()=>scenery.enabled,challenge:()=>prepare(shadowSite)});
  const battleCity=battleCityVisit({show,walk,button,layer,reduced,has3D:()=>!!stage,
    challenge:id=>{const site=battleCitySites.find(s=>s.battleCity.place===id);if(site)prepare(site);},onSoul:id=>souls.enter(id)});
  const resumeBattle=place=>{if(battleCity.state)battleCity.command('bc-resume',view);else battleCity.enter(place);};
  const souls=soulCardVisit({show,walk,back:()=>resumeBattle(),button,layer,has3D:()=>!!stage,readCircuit:()=>state,soundOn:()=>scenery.enabled,
    enterKingdom:id=>{const site=kingdomSites.find(v=>v.kingdom.id===id);if(site&&unlocked(state,site))prepare(site);},
    challenge:({captiveId})=>{const site=soulSites.find(s=>s.soul.id===captiveId);if(site)prepare(site);}});
  const indoor=()=>view==='concourse'||view==='skydeck'||view==='shop'||view==='arena'||view==='shadow'||view==='battle-city';
  const driving=()=>view==='sea'||indoor();
  const launch=harbour({...travelUI,toIslands:actions.toIslands,backToDock:ferries.interact});
  const valley=valleyGuide(travelUI);
  const journal=cityJournal({...travelUI,account});
  const heading=compass(hud,state);
  const pin=watchInvitation(hud,state);
  let trail,marks=[],lastPosition,lastYaw;
  const objective=()=>trail?.place||localGoal(state);
  let preview=null;
  function itinerary(goal=preview){
    return planJourney(state,goal,stage?travelMode:'foot',reduced);
  }
  function updatePlan(){
    if(view!=='map')return;
    const route=itinerary();
    $('.city-atlas').outerHTML=atlas(state,route,streets.list());
    $('.city-trip output').textContent=directions(route,!!stage);
    $('[data-city=follow-route]').disabled=!route;
  }
  function release(){
    keys.clear();drag=joystick=null;
    stick.firstElementChild.style.transform='';
    const handle=$('.sea-stick i');
    if(handle)handle.style.transform='';
  }
  function stopMeasurement(){
    profile?.dispose();
    profile=null;
    cancelMeasure.hidden=true;
    $('[data-city=action]').hidden=false;
  }
  function show(mode,content='',v=null) {
    scenery.silence();
    if(view==='riding'&&mode!=='riding')riding.dispose();
    if(view==='tag'&&mode!=='tag')tag.dispose();
    streets.cancel();
    if(view==='workbench')bench.dispose();
    release();
    stopMeasurement();
    if(!lost)alert.textContent=actions.warning();
    view=mode; focus=v; destination=null; path=[]; elapsed=0;dirty=true;
    pin.hide();
    settlePrint=false;
    root.dataset.view=mode;
    root.dataset.flat=String(!stage);
    if(!stage&&['dock','landing'].includes(mode))root.dataset.berth=v?.id||'lanterns';
    else delete root.dataset.berth;
    hud.hidden=mode!=='walk';
    layer.hidden=mode==='walk';
    layer.innerHTML=content;
    layer.scrollTop=0;
    (layer.querySelector('button')||root).focus({preventScroll:true});
  }
  function nearest(){
    let best,range=3.15;
    for(const point of nearby()){
      const r=distance(point,state.spot);
      if(r<range){best=point;range=r;}
    }
    return best;
  }
  function update(force=true){
    if(!force&&lastPosition===state.spot&&lastYaw===yaw&&!stage?.commuting?.moving)return;
    lastPosition=state.spot;
    lastYaw=yaw;
    const p=state.spot, n=nearest(), goal=destination||objective();
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
    const origin=radarZone(p), area=inClockSquare(p)?'clock':inAquarium(p)?'aquarium':inValley(p)?'valley'+origin:onPier(p)?'dock'+origin:inClub(p)?'club':origin;
    if(area!==radarCentre){
      $('.city-radar').innerHTML=radar(state,streets.list());
      radarCentre=area;
    }
    streets.radar($('.city-radar'));
    set($('header h2'),areaAt(p,n));
    const route=heading.point(p,yaw,goal,trail,destination?path:null);
    marks=destination||trail?route:[];
    const invite=n?.opponent&&streets.list().some(r=>r.venue===n);
    set($('[data-city="action"]'),destination?'Arrêter le trajet':n?.kind?n.title:
      n?(invite?'Revanche · ':'Parler · ')+n.opponent.opponentName:'Rejoindre l’objectif');
    const scale=onBridge(p)||inValley(p)?1.58:1;
    $('.runner').setAttribute('transform','translate('+(p.x-origin)+' '+p.z+') rotate('+(-yaw*180/Math.PI)+') scale('+scale+')');
    $('.radar-line').setAttribute('d',marks.length?'M'+[p,...marks].map(q=>(q.x-origin)+' '+q.z).join('L'):'');
  }
  function walk(){
    if(!stage){plan();return;}
    state.intro=true;
    show('walk');
    trail=tracked(state);
    const completed=trail?.done?trail:null;
    if(completed){
      delete state.trail;
      trail=null;
    }
    heading.reset();
    radarCentre=null;
    update();
    save();
    if(completed&&!alert.textContent)alert.textContent='Parcours terminé · '+completed.title;
  }
  function film(v=null,memory=null){
    if(v?.kingdom){souls.kingdom(memory?.summary,memory);return;}
    if(v?.locator){locator.receipt(v,result?.summary,memory);return;}
    if(v?.flight){flight.salute(v,memory);return;}
    if(v?.heat){lightShow(v.heat,memory);return;}
    const title=v?(v.site||v.valley?v.title:v.index===7?'Champion de la Cité':v.index===6?'La dernière rame':'Le signal de '+v.title):'La cité des dix étoiles';
    const text=v?v.after:'Deux étoiles au gant. Six fragments à gagner en Duel avant le départ du dernier train. Explore les rives ou remonte le boulevard jusqu’au Dôme.';
    show('film',`<section class="city-caption"><small>${memory?'Carnet · Duel '+memory.round:v?'Victoire · '+rounds[v.index]:'Campagne II  /  Prologue'}</small><h2>${title}</h2><p>${text}</p>
      ${memory?`<p class="city-prize">${memory.stars}/10 ★ · Gain +${memory.gain} ★ · ${techniques[memory.finish]?.finish||'Cuir d’origine'}</p>`:
        v&&result?.summary?`<p class="city-prize">${result.summary}</p>`:''}
      ${memory?button('archive','Retour aux cérémonies','primary'):button('walk','Continuer ›','primary')}${stage?'<progress max="7" value="0"></progress>':''}</section>`,memory?{...v,memory}:v);
    playActivation('field');
  }
  function lightShow(heat,memory){
    show('dock',`<section class="city-caption bay-scene"><small>${memory?'Carnet · Duel '+memory.round:heat.series} · ${heat.leg}/2</small>
      <h2>${heat.title}</h2><p>${heat.outro}</p>
      ${heat.leg===2?`<p class="city-prize">Souvenir · ${heat.souvenir}</p>`:''}
      <nav>${memory?button('archive','Retour aux cérémonies'):button('strait-series','Les deux rives','primary')}${button('walk','Repartir')}</nav>
    </section>`,{...westBerth,lastLight:heat.signal==='lamp'?4:5,heat,memory});
    playHarbourSound('bloom');
  }
  function finalMenu(){
    const series=seriesProgress(state);
    if(!series)return;
    show('strait-series',`<section class="city-sheet"><small>Le billet sans nom · ${series.tally}/2</small>
      <h2>${series.title}</h2><p>Deux Duels en TCG strict. Aucun pari d’étoiles. Le carnet garde chaque victoire.</p>
      ${series.heats.map(heat=>{
        const done=series.tally>=heat.leg,open=series.tally+1>=heat.leg;
        const destination=heat.island?'Traverser depuis le ponton':heat.location;
        return `<fieldset><legend>${done?'✓ ':''}${heat.leg} · ${heat.title}</legend>
          <strong>${heat.rival} · ${heat.location}</strong>
          <p>${open?heat.intro:'Remportez le premier Duel pour ouvrir cette rive.'}</p>
          ${open?`<nav>${button('strait-leg-'+heat.leg,destination,done?'':'primary')}${done?button('strait-film-'+heat.leg,'Revoir la scène'):''}</nav>`:''}</fieldset>`;
      }).join('')}
      ${series.souvenir?`<p class="city-prize">Souvenir · ${series.souvenir}</p>`:''}
      <nav>${button('map','Plan')}${button('walk','Retour')}</nav></section>`);
  }
  function plan(){
    const wins=outposts.filter(v=>beaten(state,v)).length;
    const goal=tracked(state)?.place||objective();
    const stopsForPlan=previewStops(state,stores,streets.list());
    preview=previewGoal(stopsForPlan,destination,goal);
    const route=itinerary();
    const stops=(list)=>list.map(v=>`<button data-visit="${v.index}"><small>${pad(v.index+1)} / ${rounds[v.index]}</small>
      <strong>${v.title}</strong><span>${legend(state,v)}</span></button>`).join('');
    show('map',`<section class="city-sheet"><small>Tournoi · ${state.stars}/10 ★　 ${state.fragments.length}/6 fragments</small><h2>Plan des rencontres</h2>
      <div class="city-planner"><div>
      ${atlas(state,route,streets.list())}
      <nav class="atlas-key"><span>● Vous</span><span>● Disponible</span><span>● Victoire</span><span>● Fermé</span><span>◇ Destination</span>${streets.list().length?'<span class="rival-dot">◆ Rue</span>':''}</nav></div>
      <div class="city-guide">
      ${stage?`<div class="travel-options"><b>Transport préféré</b><div role="group" aria-label="Transport préféré">
        <button data-city="by-train" aria-pressed="${travelMode==='train'}">Monorail</button>
        <button data-city="by-sea" aria-pressed="${travelMode==='sea'}">Navette</button>
        <button data-city="by-foot" aria-pressed="${travelMode==='foot'}">À pied</button></div></div>`:
        '<p>Mode sans 3D · Choisissez un lieu pour le visiter directement.</p>'}
      ${destinationMenu(stopsForPlan,route,!!stage)}
      </div></div>
      <nav>${button('trails','Parcours','primary')}${button('valley-map','Vallée des Terrains')}${button('club','Club de Duel')}${button('stations','Gare · '+railZone(state.spot).title)}${button('workshop','Atelier du gant')}${stage?button('walk','Retour'):button('exit','Quitter')}</nav>
      <nav>${button('bc-enter','Battle City · Domino','primary')}${button('soul-kingdom','Royaume des Duellistes')}${button('souls','Âme des cartes · Sauvetages')}${locator.link()}${button('air-port','Dirigeable du tournoi')}${button('museum-stone','Musée · La stèle')}${button('aquarium','Aquarium')}${button('equipment','Équipements de Duel')}${button('arena-enter','Arène et cockpits')}${button('ride-enter','Circuit de Duel à moto')}${button('tag','Tag · Quatre participants')}${button('gazer','Duel Gazer · AR')}${button('shadow','Jeux des Ombres · Reliques')}${streets.link()}</nav>
      ${schoolStops(state)}
      <section id="city-area-0"><h3>Centre · Tournoi des dix étoiles</h3>
        <div class="city-stops">${stops(venues)}</div>
      </section>
      <h3>Les boutiques du Centre</h3>
      <nav>${button('shop-door','Boutique de cartes · 1ᵉʳ étage','primary')}
      ${stores.map(v=>button('store-'+v.id,v.title)).join('')}</nav>
      <h3>Défis de quartier · ${wins}/4</h3><p>Rapportez le souvenir demandé pour disputer un Duel sans mise.</p>
      ${districts.slice(1).map(d=>`<section id="city-area-${d.index}"><h4>${d.title}</h4>
        <div class="city-stops">${stops(outposts.filter(v=>v.district===d.index))}</div>
        <nav>${d.sites.map(s=>button('find-'+s.id,s.title+(state.discoveries.includes(s.id)?' ✓':''))).join('')}</nav></section>`).join('')}
      <h3>Promenades de la baie</h3>
      <nav>${terraces.map(v=>button('vista-'+v.id,v.title)).join('')}</nav>
      ${waterwayMenu(button)}
      ${bayNotice(state,button)}
      ${valleyMap(state,button)}
      ${transit.menu()}
      <nav>${stage?button('walk','Explorer','primary'):''}${button('account','Carnet')}${button('exit','Quitter')}</nav></section>`);
  }
  function vista(v){
    const challenges=outposts.filter(q=>q.district===v.district);
    const cleared=challenges.filter(q=>beaten(state,q)).length;
    const next=challenges.find(q=>!beaten(state,q));
    const goal=next?(unlocked(state,next)?next:next.site):venues[challenges[1].friend];
    const hint=cleared===2?'Les deux sceaux du quartier illuminent les anneaux. Retrouve ton contact au centre de la ville.':v.text;
    show('vista',`<section class="city-caption"><small>Baie · ${cleared}/2 défis remportés</small><h2>${v.title}</h2>
      <p>${hint}</p><nav>${button('onward',goal.title,'primary')}${button('walk','Repartir')}${button('map','Plan')}</nav></section>`,{...v,goal});
    playHarbourSound('bell');
  }
  function archive(page=bookPage) {
    const films=ceremonyArchive(state),size=6;
    bookPage=Math.max(0,Math.min(page,Math.ceil(films.length/size)-1));
    const first=size*bookPage;
    show('archive',`<section class="city-sheet"><small>Carnet · ${films.length} victoire(s)</small>
      <h2>Cérémonies</h2>
      <p>${films.length?'Les projections conservent les gains du Duel. Votre tournoi actuel reste inchangé.':'Gagnez un Duel pour revoir sa cérémonie ici.'}</p>
      <div class="city-stops">${films.slice(first,first+size).map((m,i)=>`<button data-city="replay-${first+i}">
        <small>Duel ${m.round} · ${m.kingdom?'Royaume · '+m.kingdom.stars+'/10 ★':m.locator?m.locator.pieces.length+'/6 cartes':'+'+m.gain+' ★ · '+m.stars+'/10'}</small><strong>${m.venue.title}</strong>
        <span>${techniques[m.finish]?.finish||'Cuir d’origine'}${m.legacy?' · estimé':''}</span></button>`).join('')}</div>
      ${films.some(m=>m.legacy)?'<p>Pour les anciennes parties, la finition est estimée à partir des déblocages.</p>':''}
      <nav>${first?button('recent','Plus récentes'):''}${first+size<films.length?button('older','Plus anciennes'):''}
      ${button('account','Carnet','primary')}${button('walk','Retour')}</nav></section>`);
  }
  function workshop(){
    const firstWin=state.history.some(row=>row.winner==='player');
    const choices=[['classic','Cuir d’origine'],...(firstWin?allLoadouts:loadouts)];
    const gems=badges(state);
    show('workshop',`<section class="city-sheet"><small>Gant · ${allLoadouts.filter(([id])=>hasFinish(state,id)).length}/6 finitions gagnées</small>
      <h2>Atelier du gant</h2><p>Remportez un Duel avec le Deck indiqué après au moins une Invocation de la technique demandée. La finition reste acquise si vous perdez vos étoiles. Synchro, Xyz et Lien se jouent en revanche chez un adversaire déjà battu.</p>
      <div class="city-stops">${choices.map(([id,name])=>{
        const ready=hasFinish(state,id),selected=id===state.finish;
        return `<button data-city="equip-${id}" aria-pressed="${selected}" ${ready?'':'disabled'}>
        <small>${selected?'Équipée':ready?'Disponible':'Défi · '+name}</small>
        <strong>${techniques[id]?.finish||name}</strong>
        <span>${ready?(selected?'Sur le gant':'Équiper'):'Invocation '+techniques[id].action+' puis victoire'}</span></button>`;
      }).join('')}</div>
      <h3>Pierres de la Vallée · ${gems.filter(Boolean).length}/6</h3>
      <p>Chaque invité apparaît une fois les trois épreuves de son Terrain réussies. Battez-le en Duel pour sertir une pierre sur la manchette.</p>
      <nav>${valleyVenues.map((v,i)=>button('land-'+v.valley.id,(gems[i]?'◆ ':'◇ ')+v.valley.title)).join('')}</nav>
      <nav>${stage?button('glove','Voir le gant','primary'):''}${button('walk','Retour')}${button('account','Carnet')}</nav></section>`);
  }
  function account(){
    const history=state?.history.slice(-6).reverse().map(row=>{
      const v=cityEntry(row.id).venue;
      return `<li>${v.title} · ${{player:'Victoire',opponent:'Défaite',draw:'Égalité'}[row.winner]} · ${v.locator?v.locator.label:row.stake+' ★'}</li>`;
    }).join('');
    show('account',`<section class="city-sheet"><small>Campagne II / Progression locale</small><h2>${state?.champion?'Champion de la Cité':'Carnet du tournoi'}</h2>
      ${state?`<nav>${button('trails','Parcours de la Cité','primary')}${button('workshop','Atelier du gant')}${button('archive','Cérémonies')}${straitAction(state,button)}</nav>
      <p>Départ avec 2 ★. Chaque victoire en qualification gagne la mise, chaque défaite la perd. En cas d’égalité, la mise est rendue. À zéro, le tournoi repart avec 2 ★ et un plan vierge.</p>
      <p>Battez les six adversaires pour compléter le plan. Rejouez pour atteindre 10 ★. La demi-finale puis la finale se jouent sans mise. Une fois la demi-finale gagnée, les qualifications deviennent libres.</p>
      <p>Flèches, ZQSD ou WASD pour marcher, Maj pour courir. Glissez pour tourner, ou utilisez J et L. Touchez la rue pour avancer. E pour parler, G pour voir le gant, M pour le plan, C pour les parcours et P pour le mode photo.</p>
      ${stage?'<p>Touchez le nom au-dessus d’un duelliste ou appuyez sur R pour le rejoindre. À proximité, le même geste ouvre la préparation du Duel ou l’attaque de rue. Utilisez E pour lui parler.</p><p>Appuyez sur V ou sur l’œil pour passer à la première personne. Glissez verticalement ou utilisez I et K pour regarder en haut et en bas. La touche Début remet la vue à plat.</p>':''}
      <nav>${locator.link()}${streets.link()}${button('equipment','Équipements de Duel')}${stage?button('photo','Mode photo')+button('profile','Fluidité et météo'):''}</nav>
      <p>Les feux de la baie · ${state.sounding?.length||0}/6 balises. ${state.sounding?.length===6?
          'Sillage aux six couleurs débloqué.':'Prenez la barre depuis un ponton.'}</p>
      <nav>${button('sea-open','Ponton le plus proche')}</nav>
      <h3>Entraînement · ${state.practice.length}/12</h3>${schoolStops(state)}
      <h3>Combinaisons guidées · ${completedWorkshops(state)}/12</h3>
      <nav>${schools.map(s=>button('practice-'+s.id,s.title)).join('')}</nav>
      <h3>Chaînes sur le plateau · ${state.chains?.length||0}/16</h3>
      <nav>${schools.map(s=>chainStop(state,s,button)).join('')}</nav>
      <nav>${button('club-trials','Épreuves de construction · '+(state.construction?.length||0)+'/12')}</nav>
      ${valleyMap(state,button)}
      <p>Souvenirs · ${state.discoveries.length}/4　${districts.flatMap(d=>d.sites).filter(s=>state.discoveries.includes(s.id)).map(s=>s.souvenir).join(' · ')}</p>
      ${bayNotice(state,button)}
      <details><summary>${state.history.length} duel(s) · ${state.restarts} réinscription(s)</summary><ul>${history||'Aucun Duel enregistré.'}</ul></details>`:
      '<p>Sauvegarde illisible. Le fichier existant est conservé. Importez une sauvegarde valide ou réinscrivez-vous.</p>'}
      <p>Le fichier contient le tournoi et la position. Pour transférer aussi un Duel suspendu, utilisez le menu d’accueil.</p>
      <nav>${state?saveButtons:button('import','Importer')+button('reset','Nouvelle inscription')}</nav>
      <nav>${state?button('walk','Retour','primary')+button('map','Plan')+(stage?button('intro','Prologue'):''):''}${button('exit','Quitter')}</nav></section>`);
  }
  const replies=[
    'Tu as trouvé le premier fragment. Le marchand et la gardienne des fontaines portent la même marque que moi.',
    'Un billet de nuit ? Regarde du côté de la jetée, au Port. Je te garde une place au marché pour ton retour.',
    'La nuit, les reflets des fenêtres se confondent avec les lucioles. Va voir le belvédère, tu comprendras.',
    'Ce vieux gant porte encore des traces de cuivre. Les outils de l’Atelier des marées laissent les mêmes.',
    'Les aiguilles indiquent toutes minuit. Seule l’horloge de la Serre des prismes affiche encore le jour.',
    'Si tu as les six fragments, vérifie tes étoiles. On peut encore jouer pour compléter ton gant.',
    'Je t’ai vu passer les portillons. Le Dôme est ouvert. Veux-tu répéter une dernière fois avant de monter ?',
    'La foule est partie, mais la Tour du dernier train veille encore sur le Port. Prends le monorail, champion.'
  ];
  function talk(v,note=''){
    if(ocean.enter(v))return;
    if(v.locator?.double&&!unlocked(state,v)){ocean.open();return;}
    if(v.kind==='museum-stone'){museum.open();return;}
    if(v.kind==='clock-screen'){yaw=Math.PI/2;locator.map();return;}
    if(v.kind==='clock-square')v=locatorSites[0];
    if(v.pass){locator.visit(v.pass);return;}
    if(v.locator){stake=0;locator.brief(v);return;}
    if(v.kind==='airship'){flight.gate();return;}
    if(v.flight){stake=0;flight.brief(v,note);return;}
    if(v.heat){
      if(v.heat.island||!unlocked(state,v))return finalMenu();
      stake=0;
      show('talk',`<section class="city-caption"><small>${v.heat.series} · ${v.heat.leg}/2</small>
        <h2>${v.heat.rival}</h2><p>${note||v.brief}</p>
        <nav>${button('prepare','Préparer le Duel','primary')}${button('strait-series','Les deux rives')}${button('walk','Repartir')}</nav></section>`,v);
      playClick();
      return;
    }
    if(v.kind==='meeting'){streets.speak(v);return;}
    if(v.kind==='valley'){valley.menu(v);return;}
    if(v.valley&&!unlocked(state,v)){valley.menu(v.valley);return;}
    if(v.kind==='store'){
      yaw=Math.PI;
      if(v.upstairs){void shop.enter(stores.find(s=>s.id===v.id));return;}
      show('store',visitStore(v,state,button),v);
      return;
    }
    if(v.kind==='school'){
      if(v.chains)bench.chains.catalogue(v);
      else if(v.combos)bench.catalogue(v);
      else school.menu(v);
      return;
    }
    if(v===entrance){travel(club);return;}
    if(v.kind==='club'){if(v.trials)gallery.trials();else gallery.catalogue();return;}
    if(v.kind==='display'){gallery.inspect(v);return;}
    if(v.kind==='vista'){vista(v);return;}
    if(transit.interact(v)||ferries.interact(v))return;
    const open=unlocked(state,v);
    stake=state.semi||v.index>=6?0:1;
    const rematch=beaten(state,v);
    const friend=outposts.find(q=>q.friend===v.index&&state.discoveries.includes(q.site.id));
    const reply=souvenirReply(state,v),poster=posters[v.index];
    const briefing=v.valley?(rematch?'La pierre est sertie sur ta manchette. On remet le Terrain en jeu ?':v.brief):v.site?(!open?'Le public attend le signal. Rapporte le souvenir « '+v.site.souvenir+' » de '+v.site.title+' pour entrer dans l’arène.':
      rematch?'Les tribunes connaissent déjà ton nom. Montre-nous une autre technique.':v.brief):
      !open?(v.index===6?'L’accès à la rame est réservé aux duellistes munis du plan complet et des dix étoiles.':'Je te retrouverai sous la coupole quand tu auras gagné ta place à la gare aérienne.'):
      reply||(rematch?replies[v.index]:v.brief);
    const deck=rematch?state.deck:loadouts.find(([id])=>id===state.deck)?.[0]||loadouts[0][0];
    show('talk',`<section class="city-caption"><small>${rounds[v.index]} · ${v.title}</small><h2>${v.opponent.opponentName}</h2>
      <p>${note||briefing}</p>${!open?`<p>${legend(state,v)}</p>`:''}
      ${open?`<details><summary>Conseil de jeu</summary>
      ${poster?`<div class="city-preview"><img src="${poster.icon}" alt=""><div><small>Dans son Deck</small><strong>${poster.card.name}</strong>
      <span>${poster.copies} exemplaire${poster.copies>1?'s':''} · ${poster.card.belongsInExtraDeck?'Extra Deck':'Main Deck'}</span>
      <span>ATK ${poster.card.atk}${poster.card.linkRating?' · LIEN–'+poster.card.linkRating:' · DEF '+poster.card.def}</span></div></div>`:''}<p>${v.opponent.opponentPlan}</p><p>${hasFinish(state,deck)?'Tu as déjà la marque de cette technique. Essaie un autre Deck pour compléter ton gant.':'Tente une Invocation '+techniques[deck].action+' et gagne pour orner ton gant.'}</p></details>`:''}
      ${open&&rematch?'<p class="city-prize">Revanche · Synchro, Xyz et Lien disponibles</p>':''}
      <nav>${open?button('prepare','Préparer le Duel','primary'):v.site?button('find-'+v.site.id,'Trouver le souvenir','primary'):button('map','Voir le plan','primary')}
      ${friend&&!beaten(state,friend)?button('challenge-'+friend.index,friend.title):''}
      ${rematch&&!v.valley?button('meet-'+v.index,'Combat de rue'):''}
      ${locator.atHost(v)}
      ${v.index===3?button('museum-stone','Examiner la stèle'):''}
      ${(v.index===8&&rematch||v.index===1&&friend&&beaten(state,friend))?button('to-strait','Le billet sans nom'):''}
      ${v.index===8?straitAction(state,button):''}
      ${v.index===6||v.index===7?button('air-port','Dirigeable du tournoi'):''}
      ${v.index===1?button('store-packs','Comptoir des boosters'):v.index===2?button('store-art','Bibliothèque des cartes'):''}
      ${v.site&&rematch?button('challenge-'+v.friend,'Voir le contact'):''}${v.valley?button('land-'+v.valley.id,'Épreuves'):''}${button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  // The airship lends six Decks from round one. A borrowed Deck must not
  // become a locked rematch Deck in the ground tournament notebook.
  let airDeck;
  const loan=v=>v?.kingdom||v?.flight||v?.locator||v?.riding||v?.shadow||v?.soul||v?.battleCity;
  const selectedDeck=v=>loan(v)?airDeck:state.deck;
  function prepare(v){
    const glove=v.kingdom?kingdomRecord(state):null;
    const free=glove?v.kingdom.playoff!==null:loan(v)||v.heat||state.semi||v.index>=6;
    const wagers=glove?kingdomStakes(glove,v.kingdom):[1,2],balance=glove?(glove.stars||2):state.stars;
    const available=venueDecks(state,v);
    if(loan(v)){airDeck??=state.deck;if(!available.some(([id])=>id===airDeck))airDeck=available[0][0];stake=free?0:wagers.includes(stake)?stake:1;}
    else if(!available.some(([id])=>id===state.deck))state.deck=available[0][0];
    const selected=selectedDeck(v);
    const terrain=v.terrain||v.valley;
    show('prepare',`<section class="city-sheet"><small>${v.title} / ${glove?'Royaume · '+balance+'/10 ★':v.locator?locator.count()+'/6 cartes':loan(v)?'Sans mise':state.stars+' ★ en poche'}</small>
      <h2>${v.opponent.opponentName}</h2><p>${v.opponent.opponentPlan}</p>
      ${terrain?`<div class="valley-sign"><img src="${terrain.src}" alt=""><div><h3>${terrain.title}</h3>
      <p>Trois exemplaires dans le Deck adverse. L’effet s’applique uniquement si la Magie de Terrain est activée et résolue.</p></div></div>`:''}
      <fieldset><legend>Votre Deck · ${v.riding?.version?'Riding anime · MR1':'TCG strict'}</legend>${available.map(([deck,name,info])=>`<label><input type="radio" name="city-deck" value="${deck}" ${selected===deck?'checked':''}><span><b>${name}</b> · ${info}</span></label>`).join('')}</fieldset>
      <p data-prize aria-live="polite"></p>
      ${v.locator?.index<5?`<p>${locator.wager(v)}</p>`:glove&&free?'<p>Sans mise. '+(v.kingdom.id==='pegasus'?'Le défi reste ouvert en cas de défaite.':'Une défaite au château entraîne l’élimination.')+'</p>':free?'<p>Sans mise. Votre qualification est conservée.</p>':`<fieldset><legend>Étoiles en jeu</legend><div class="city-bets">
        ${wagers.map(n=>`<label><input name="stake" type="radio" value="${n}" ${n===stake?'checked':''}  ${balance<n?'disabled':''}> ${n} ★</label>`).join('')}</div>
        <p data-risk></p></fieldset>`}
      <p>${cityEntry(encounterId(v,selected)).firstPlayerId==='opponent'?'L’adversaire commence.':'Vous commencez.'} ${glove?'Règles TCG du jeu · Rencontre adaptée':v.locator?.label||(v.flight?'Exhibition '+v.flight.round+'/3':v.heat?v.heat.series:legend(state,v))}.</p>
      ${stage?cameraPanel(window):''}
      <nav>${button('duel','Lancer le Duel','primary')}${button('talk','Retour')}</nav></section>`,v);
    describeRisk();
    describePrize();
  }
  function describePrize(){
    const deck=cityEntry(encounterId(focus,selectedDeck(focus))).deck;
    const {action,finish}=techniques[deck];
    $('[data-prize]').textContent=hasFinish(state,deck)?'Finition acquise · '+finish:
      'Bonus facultatif · Gagnez après une Invocation '+action+' pour obtenir la finition « '+finish+' ».';
  }
  function describeRisk(){
    const el=$('[data-risk]');
    if(el&&focus?.kingdom){
      const stars=kingdomRecord(state).stars||2;
      el.textContent='Victoire → '+(stars+stake)+' ★ au Royaume. Défaite → '+(stars===stake?'élimination.':(stars-stake)+' ★.');
      return;
    }
    if(el)el.textContent='Victoire → '+Math.min(10,state.stars+stake)+' ★. Défaite → '+
      (stake===state.stars?'gant vide, retour à 2 ★ et perte des fragments.':(state.stars-stake)+' ★.');
  }
  function travel(v) {
    if(!v)return;
    if(v.kind==='meeting'&&v.goal){
      if(streets.stop(v))return;
      v=v.goal;
    }
    const local=(v.kind==='valley'||v.valley)&&inValley(state.spot);
    if((local||v.kind==='museum-stone'||v.kind?.startsWith('aquarium')||v.upstairs)&&distance(state.spot,gate(v))<.12){talk(v);return;}
    const route=v.title?itinerary(v):null;
    if(v.title&&!route)return;
    if(route?.mode==='sea'&&ferries.route(v,route.ride.start,route.ride.end))return;
    if(route?.mode==='train'&&transit.route(v))return;
    const end=route?.end||v;
    if(!stage){
      state.spot=end;
      save(); talk(v); return;
    }
    walk();
    path=route?(route.walks[0]?.slice(1)||[end]):pedestrianRoute(state.spot,end,state.champion);
    if(!path.length)return;
    destination=v;
    update();
    playClick();
  }
  function interact(){
    if(destination){destination=null;path=[];update();return;}
    const v=nearest();
    if(v)talk(v);
    else travel(objective());
  }
  function invite(){
    if(view!=='walk'||!stage||!pin.current)return;
    const goal=stage.invitation();
    if(goal?.post!==pin.current)return;
    const v=goal.post;
    if(goal.gap>=3.15){travel(v);return;}
    if(v.locator)talk(v);
    else if(v.kind==='meeting')streets.challenge(v);
    else if(!unlocked(state,v))talk(v);
    else {
      stake=state.semi||v.index>=6?0:1;
      prepare(v);
    }
  }
  function back(){
    if(view==='tag'){tag.command('tag-close',view);return;}
    if(view==='battle-city'&&battleCity.back())return;
    if(view==='shadow'){shadow.keypress('escape');dirty=true;return;}
    if(view==='soul'){souls.keypress('escape');dirty=true;return;}
    if(view==='battle-city'){walk();return;}
    if(riding.back(view))return;
    if(view==='aquarium'){walk();return;}
    if(view==='museum'){museum.back(focus);return;}
    if(locator.back(view,focus))return;
    if(shop.back(view))return;
    if(flight.back(view,focus))return;
    if(view==='concourse'){transit.leave();return;}
    if(launch.back(view))return;
    if(view==='spar-choice'){streets.speak(focus.place||focus);return;}
    if(view==='sparring'){streets.speak(focus.place);return;}
    if(view==='versus'){prepare(focus);return;}
    if(journal.back(view))return;
    if(profile){diagnostics(view==='survey'?'.city-calibration':'.city-local-run');return;}
    if(view==='field-test'||view==='confluence'){valley.menu();return;}
    if(view==='strait'){ferries.command('cancel-voyage',view,focus);return;}
    if(view==='dock'&&focus?.heat){if(focus.memory)archive();else finalMenu();return;}
    if(view==='dock'&&focus?.lastLight){ferries.command('back-pier',view,focus);return;}
    if(view==='landing'){command('resume-city');return;}
    if(view==='crossing'){ferries.arrive();return;}
    if(view==='rail'){transit.arrive();return;}
    if(view==='film'&&focus?.memory){archive();return;}
    if(view==='archive'){account();return;}
    if(gallery.back(view))return;
    if(view==='display'){gallery.catalogue();return;}
    if(view==='exercise'){school.menu();return;}
    if(view==='workbench'){if(focus?.chain)bench.chains.catalogue();else bench.catalogue();return;}
    if(view==='chains'){school.menu(focus);return;}
    if(view==='combos'){school.menu(bench.court());return;}
    if(!state||view==='walk'||(!stage&&view==='map')) actions.back();
    else if(view==='prepare'){if(focus?.kingdom)souls.kingdom();else if(focus?.soul)souls.enter(focus.soul.id);else if(focus?.battleCity)resumeBattle(focus.battleCity.place);else if(focus?.shadow)shadow.enter();else if(focus?.riding)riding.enter();else talk(focus);}
    else walk();
  }
  function restore(next){
    if(!next){alert.textContent='Fichier de tournoi invalide. Progression conservée.';return;}
    if(!actions.restore(next))alert.textContent='Import annulé. En cas de Duel suspendu, seul le carnet de ce tournoi est compatible.';
  }
  function diagnostics(anchor){
    const mb=n=>(n/1048576).toFixed(2).replace('.',',')+' Mio';
    const mode=stage.metrics().mode;
    const sameSize=survey&&['width','height','dpr'].every(k=>survey.viewport[k]===stage.viewport()[k]);
    show('profile',`<section class="city-sheet city-settings"><small>Rendu 3D · Mesure locale</small><h2>Fluidité en ville</h2>
      <nav class="city-quality" aria-label="Qualité en ville">${Object.entries(renderModes).map(([id,name])=>
        `<button data-city="quality-${id}" aria-pressed="${id===mode}">${name}</button>`).join('')}</nav>
      <p>Ces réglages concernent la ville. Ultra affine les ombres et les reflets. Adaptatif ajuste le rendu en fonction de la fluidité.</p>
      ${settingsPanel(mode,controls,button,!!previousSettings)}
      ${cinemaPanel(stage.cinema,reduced)}
      ${cameraPanel(window)}
      <section class="city-calibration">
        <h3>Étalonnage du navigateur</h3>
        <p>Quatre vues par temps sec pendant au moins 10 secondes au total. Votre personnage reste en place. Le test se déroule automatiquement et vous pouvez l’arrêter. Aucune donnée n’est envoyée.</p>
        ${survey&&sameSize?surveyAdvice(survey,controls.target,mode,controls,button):
          survey?'<p>Taille d’affichage modifiée. Relancez le test pour obtenir un nouveau conseil.</p>':''}
        <nav>${button('survey','Tester les quatre vues','primary')}${survey?button('save-survey','Enregistrer le relevé')+button('compare','Comparer un relevé'):''}</nav>
        ${survey?surveyTable(survey,comparison):''}
      </section>
      ${cyclePanel(stage.cycle,{weather:false})}
      <h3>Météo</h3>
      <nav class="city-quality" aria-label="Météo en ville">${Object.entries(weatherOptions).map(([id,name])=>
        `<button data-city="weather-${id}" aria-pressed="${id===stage.weather}">${name}</button>`).join('')}</nav>
      <p>En mode Tournoi, la pluie tombe au troisième fragment. Les rues restent mouillées au quatrième. En mode Variable, deux averses passent sur la baie chaque jour. Les menus, les photos et le trajet guidé vers un rival suspendent le cycle.</p>
      <h3>Son de la baie</h3>
      <nav>${scenery.button('city')}</nav>
      <p>Les bruits du paysage et des transports suivent le volume des effets. Ce réglage s’applique aux deux campagnes.</p>
      <section class="city-local-run"><h3>Exploration libre</h3>
      ${report?`<p>${renderModes[report.mode]} · ${report.width} × ${report.height} px · ${report.frame.frames} images${report.backend==='software'?' · rendu logiciel':''}</p>
        <p data-prize>${report.frame.fps.toLocaleString('fr-FR')} i/s en moyenne · 95 % des images en ${report.frame.p95Ms.toLocaleString('fr-FR')} ms ou moins.</p>
        <p>Pour un objectif de ${report.target} i/s, ${report.frame.slowPercent.toLocaleString('fr-FR')} % des images ont pris plus de ${frameLimit(report.target)} ms.</p>
        <p>${report.gpu?'Commandes WebGL au 95ᵉ percentile · '+report.gpu.p95Ms+' ms':'Ce navigateur mesure les intervalles entre images sans chronométrage GPU.'}</p>
        <p>Maximum par image · ${report.max.calls} appels de dessin et ${report.max.triangles.toLocaleString('fr-FR')} triangles, ombres et reflets compris.</p>
        ${report.settings.length>1?`<details><summary>Résolutions pendant le relevé</summary>
          ${report.settings.map(s=>`<p>${s.width} × ${s.height} px · ${s.shadows?'avec':'sans'} ombres dynamiques · ${s.samples} relevé${s.samples===1?'':'s'}</p>`).join('')}</details>`:''}
        <p>${report.max.geometries} géométries et ${report.max.textures} textures. Données de géométrie · ${mb(report.geometryBufferBytes)}.
        Mémoire JavaScript de la page · ${report.jsHeapBytes?mb(report.jsHeapBytes):'indisponible'}. La mémoire vidéo exacte reste inconnue.</p>`:''}
      <p>Marchez ou tournez la caméra pendant six secondes. Ouvrir un autre écran interrompt la mesure. Les résultats restent sur cet appareil.</p>
      <nav>${button('measure','Mesurer pendant 6 s','primary')}${report?button('report','Exporter en JSON'):''}${button('account','Carnet')}${button('walk','Retour')}</nav></section></section>`);
    if(anchor){
      const target=layer.querySelector(anchor);
      target?.scrollIntoView({block:'nearest'});
      target?.querySelector('button')?.focus({preventScroll:true});
      if(target?.matches('button'))target.focus({preventScroll:true});
    }
  }
  function download(name,text){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:'application/json'}));
    a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  let cue=0;
  function duel(){
    if(view!=='prepare'&&view!=='versus')return;
    const key=encounterId(focus,selectedDeck(focus));
    if(view==='prepare'&&stage&&!reduced&&!lost){
      cue=0;
      show('versus',`<section class="city-caption">${encounterCaption(key)}
        <nav>${button('engage','Passer la scène','primary')}${button('prepare','Retour')}</nav>
        <progress aria-label="Début du Duel" max="${encounterTime}" value="0"></progress></section>`,loan(focus)?{...focus,loan:airDeck}:focus);
      playHarbourSound('bell');
      return;
    }
    save();
    rememberVenue(key,stage,focus);
    actions.launch(key,stake);
  }
  function command(id){
    if(state&&tag.command(id,view)){dirty=true;return;}
    if(paused)return;
    if(state&&gazer.command(id,view)){dirty=true;return;}
    if(state&&shadow.command(id,view)){dirty=true;return;}
    if(state&&battleCity.command(id,view)){dirty=true;return;}
    if(state&&souls.command(id,view)){dirty=true;return;}
    if(state&&arena.command(id,view)){dirty=true;return;}
    if(state&&riding.command(id,view)){dirty=true;return;}
    if(state&&equipment.command(id,view))return;
    if(state&&shop.command(id,view,focus))return;
    if(state&&museum.command(id,view))return;
    if(state&&ocean.command(id,view,focus))return;
    if(state&&locator.command(id,view,focus))return;
    if(state&&flight.command(id,view))return;
    if(state&&id==='strait-series'){finalMenu();return;}
    if(state&&view==='strait-series'&&id?.startsWith('strait-')){
      const {heats,tally}=seriesProgress(state);
      const heat=heats.find(item=>id==='strait-leg-'+item.leg||id==='strait-film-'+item.leg);
      if(!heat||tally+1<heat.leg)return;
      if(id.startsWith('strait-film-')){
        if(tally>=heat.leg)lightShow(heat);
      }else if(heat.island){
        if(distance(state.spot,westBerth)<=3.15)ferries.interact(westBerth);
        else travel(westBerth);
      }else{
        const target=cityEntry(heat.key+state.deck).venue;
        if(distance(state.spot,target)<=3.15)talk(target);
        else travel(target);
      }
      return;
    }
    if(id==='scenery'&&view==='profile'){
      scenery.toggle(layer.querySelector('[data-city=scenery]'));
      return;
    }
    if(state&&launch.command(id,view,focus))return;
    if(state&&streets.command(id,view,focus))return;
    if(state&&bench.command(id,view))return;
    if(id==='lessons'&&view==='chains'){school.menu(focus);return;}
    if(id?.startsWith('chain-court-')){
      const court=schools.find(s=>'chain-court-'+s.id===id);
      if(court){
        if((view==='school'||view==='combos')&&focus.id===court.id)bench.chains.catalogue(court);
        else travel({...court,chains:true});
      }
      return;
    }
    if(id==='lessons'&&view==='combos'){school.menu(bench.court());return;}
    if(id==='combos'&&view==='school'){bench.catalogue(focus);return;}
    if(state&&id?.startsWith('practice-')){
      const court=schools.find(s=>'practice-'+s.id===id);
      if(court)travel({...court,combos:true});
      return;
    }
    if(state&&journal.command(id,view,time=>{elapsed=time;dirty=true;}))return;
    if(state&&valley.command(id,view))return;
    if(view==='profile'&&(id?.startsWith('quality-')||id?.startsWith('tune-')||id==='apply-advice')){
      adjustQuality(id);
      return;
    }
    if(id?.startsWith('weather-')&&view==='profile'){
      const key=id.slice(8);
      if(!Object.hasOwn(weatherOptions,key))return;
      stage.setWeather(key);
      for(const b of layer.querySelectorAll('[data-city^="weather-"]'))b.setAttribute('aria-pressed',String(b.dataset.city===id));
      try{
        localStorage.setItem(weatherKey,key);
        if(!saveCycle(window,cityCycleKey,stage.cycle))alert.textContent='Météo active pour cette session seulement.';
      }
      catch{alert.textContent='Météo active pour cette session seulement.';}
      dirty=true;
      return;
    }
    if(id?.startsWith('pin-')){travel(valleyStops.find(v=>v.id===id.slice(4)));return;}
    if(id?.startsWith('store-')){travel(stores.find(v=>v.id===id.slice(6)));return;}
    if(id==='resume-city'&&view==='landing'){if(state.intro)walk();else film();return;}
    if(state&&(school.command(id)||gallery.command(id,view)||transit.command(id)||ferries.command(id,view,focus)))return;
    if(id?.startsWith('district-')){
      const area=$('#city-area-'+id.slice(9));
      area.querySelector('button').focus({preventScroll:true});
      area.scrollIntoView({block:'start'});
      return;
    }
    if(id?.startsWith('challenge-')){travel(duelSites[Number(id.slice(10))]);return;}
    if(id?.startsWith('find-')){travel(districts.flatMap(d=>d.sites).find(v=>v.id===id.slice(5)));return;}
    if(id?.startsWith('vista-')){travel(terraces.find(v=>v.id===id.slice(6)));return;}
    if(id?.startsWith('replay-')&&view==='archive'){
      const m=ceremonyArchive(state)[Number(id.slice(7))];
      if(m)film(m.venue,m);
      return;
    }
    if(id?.startsWith('equip-') && view==='workshop'){
      const deck=id.slice(6);
      if(hasFinish(state,deck)){state.finish=deck; save(); if(stage)command('glove');else workshop();}
      return;
    }
    switch(id){
      case 'stations':{
        const rail=$('.city-sheet .city-rail');
        rail.querySelector('button').focus({preventScroll:true});
        rail.scrollIntoView({block:'start'});
        break;
      }
      case 'club':travel(club);break;
      case 'browse':{
        const trigger=$('[data-city=browse]');
        if(view!=='store'||!trigger)return;
        const failed=()=>{if(!dead&&trigger.isConnected)alert.textContent='Ouverture impossible. Réessayez depuis la boutique.';};
        actions.visit(focus.id,trigger).then(ok=>{if(!ok)failed();},failed);
        break;
      }
      case 'by-foot':case 'by-train':case 'by-sea':
        travelMode=id.slice(3);
        for(const el of layer.querySelectorAll('.travel-options button'))el.setAttribute('aria-pressed',String(el.dataset.city===id));
        updatePlan();
        break;
      case 'follow-route':
        if(view==='map'&&preview)travel(preview);
        break;
      case 'onward':travel(focus.goal);break;
      case 'archive':archive(view==='film'?bookPage:0);break;
      case 'older':archive(bookPage+1);break;
      case 'recent':archive(bookPage-1);break;
      case 'eyes':
        if(view==='walk'&&stage){eyes.turn();release();dirty=true;}
        break;
      case 'photo':
        photo.yaw=photo.pitch=0;
        photo.shot=eyes.first?'eyes':'here';photo.focal=1;photo.weather=stage.weather;
        photo.light=stage.hour;
        photo.minute=photo.light==='visit'?stage.conditions.minute:null;
        photo.optic??=stage.metrics().mode==='ultra'?'cinema':'natural';
        show('photo',photoTools(button,photo),photo);
        setFocus();break;
      case 'photo-freeze':
        photo.frozen=!photo.frozen;
        $('[data-city=photo-freeze]').textContent=photo.frozen?'Animer':'Figer';break;
      case 'photo-save':{
        const control=$('[data-city=photo-save]');
        if(control.getAttribute('aria-busy')==='true')break;
        control.setAttribute('aria-busy','true');
        const name='cite-'+photo.shot+'-'+photo.light+'.png';
        const done=blob=>{
          if(dead)return;
          control.removeAttribute('aria-busy');
          if(control.isConnected&&document.activeElement===document.body)control.focus({preventScroll:true});
          if(!blob){alert.textContent='Photo indisponible sur cet appareil.';return;}
          download(name,blob);
        };
        try {
          stage.draw('photo',photo,yaw,zoom,elapsed,0,photo.shot==='eyes'?eyes.pitch:pitch);
          stage.capture(done);
        }catch{done(null);}
        break;
      }
      case 'profile':diagnostics(view==='survey'?'.city-calibration':undefined);break;
      case 'survey':
        show('survey',`<section class="city-caption"><small>Étalonnage · Objectif ${controls.target} i/s</small><h2 aria-live="polite"></h2>
        ${button('profile','Arrêter')}<progress max="4" value="0" aria-label="Vues testées"></progress></section>`);
        profile=citySurvey(stage,controls.target);
        break;
      case 'compare':$('input[type=file]').click();break;
      case 'save-survey':download('parcours-cite-'+survey.mode+'.json',JSON.stringify(survey,null,2));break;
      case 'measure':
        walk(); profile=cityProfile(stage,6000,controls.target);
        $('[data-city=action]').hidden=true;
        cancelMeasure.hidden=false;
        cancelMeasure.style.setProperty('--elapsed','0%');
        cancelMeasure.focus({preventScroll:true});
        break;
      case 'cancel-measure':if(profile&&view==='walk')diagnostics('.city-local-run');break;
      case 'report':download('fluidite-ville.json',JSON.stringify(report,null,2));break;
      case 'workshop':workshop();break;
      case 'exit':actions.back();break;
      case 'walk':walk();break;
      case 'intro':film();break;
      case 'map':plan();break;
      case 'account':account();break;
      case 'prepare':prepare(focus);break;
      case 'talk':if(focus?.kingdom)souls.kingdom();else if(focus?.soul)souls.enter(focus.soul.id);else if(focus?.battleCity)resumeBattle(focus.battleCity.place);else if(focus?.shadow)shadow.enter();else if(focus?.riding)riding.enter();else talk(focus);break;
      case 'action':interact();break;
      case 'invite':invite();break;
      case 'target':if(destination)interact();else travel(objective());break;
      case 'wrist':case 'glove':{
        const worn=id==='wrist'?!focus?.worn:eyes.first;
        show('glove',`<section class="city-caption${worn?' city-wrist':''}"><small>Gant de qualification</small><h2>${state.stars} / 10 étoiles</h2>
         <p>${state.fragments.length} fragments sur 6 · ${state.champion?'Titre remporté':nextVenue(state).title}</p>
         ${state.sparring?.length?`<p>Couronne du circuit · ${state.sparring.length}/12 signatures</p>`:''}
         <p>${techniques[state.finish]?.finish||'Cuir d’origine'}</p><nav>${button('walk','Retour','primary')}${button('wrist',worn?'Vitrine':'Au poignet')}${button('workshop','Atelier du gant')}${locator.link()}</nav></section>`,{worn});
        playActivation('quick');break;
      }
      case 'engage':if(view==='versus')duel();break;
      case 'duel':if(view==='prepare')duel();break;
      case 'reset':restore(freshCircuit());break;
      case 'export':download('tournoi-dix-etoiles.json',encodeCircuit(state));break;
      case 'import':$('input[type=file]').click();break;
    }
  }
  on(root,'click',e=>{
    if(paused)return;
    const b=e.target.closest('button,.sea-plot [data-city]');
    if(!b)return;
    if(b.dataset.cinema&&view==='profile'){
      if(applyCinema(b,stage,window,reduced)){
        report=null;
        dirty=true;
      }
    }else if(b.dataset.visit!==undefined)travel(allVenues[Number(b.dataset.visit)]);
    else command(b.dataset.city);
  });
  on(root,'change',async e=>{
    const el=e.target;
    if(view==='equipment'&&equipment.change(el))return;
    if(changeCampaignCamera(el,window))return;
    if(view==='profile'&&el.dataset.cycle){
      const current=stage.cycle,next=cycleChange(el,current);
      if(!next)return;
      const seconds=el.dataset.cycle==='period'?stage.cycleElapsed*next.period/current.period:0;
      stage.setCycle(next,seconds);
      if(!saveCycle(window,cityCycleKey,next))alert.textContent='Heure active pour cette session seulement.';
      dirty=true;
    }else if(el.type==='file'){
      const f=el.files[0];el.value='';
      if(!f)return;
      if(view==='profile'){
        let next;
        try{next=f.size<=65536&&readSurvey(await f.text());}catch{}
        if(view==='profile'&&!dead){
          if(!next){alert.textContent='Ce fichier ne contient pas les quatre vues complètes.';return;}
          comparison=next;
          diagnostics('.city-measures');
        }
        return;
      }
      let next;
      try{next=f.size<=2_000_000&&readCircuit(await f.text());}catch{next=null;}
      if(!dead&&view==='account')restore(next);
    }else if(el.name==='city-destination'&&view==='map'){
      const place=previewStops(state,stores,streets.list())[el.selectedIndex];
      if(place){preview=place;updatePlan();}
    }else if(el.name==='city-shot'){
      photo.shot=el.value;
      photo.yaw=photo.pitch=0;
      setFocus();
      $('[name=city-avatar]').disabled=photo.shot!=='here';
    }else if(el.name==='city-avatar'){photo.avatar=el.checked;}
    else if(el.name==='city-time'){photo.light=el.value;}
    else if(el.name==='city-weather'){photo.weather=el.value;}
    else if(el.name==='city-optic'){photo.optic=el.value;setFocus();}
    else if(el.name==='city-deck'){
      if(loan(focus))airDeck=el.value;
      else {state.deck=el.value;save();}
      describePrize();
    }
    else if(el.name==='stake'){stake=Number(el.value);describeRisk();}
  });
  on(root,'input',e=>{
    if(e.target.name==='city-focal')photo.focal=Number(e.target.value);
    if(view==='aquarium'&&e.target.name==='aqua-position'){
      ocean.seek(focus,e.target.valueAsNumber);
      dirty=true;
    }
  });
  const lockTarget=e=>{
    if(view!=='spar-choice'||!focus.place)return;
    const target=e.target.closest('button.lane-card')?.dataset.city;
    if(target==='strike-0'||target==='strike-1'){
      focus.aimAt=Number(target.slice(-1));
      dirty=true;
    }
  };
  on(layer,'pointerover',lockTarget);
  on(layer,'focusin',lockTarget);
  on(root,'keydown',e=>{
    if(paused||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.target.name==='city-destination')return;
    const key=e.key.toLowerCase();
    if(view==='tag'){
      e.stopPropagation();
      if(e.repeat&&(key==='enter'||key===' '))e.preventDefault();
      if(key==='escape'){e.preventDefault();if(!e.repeat)back();}
      return;
    }
    if(view==='soul'&&souls.keypress(key)){e.preventDefault();dirty=true;return;}
    if(view==='battle-city'&&!e.target.closest('input,select,textarea')){
      if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift'].includes(key)){keys.add(key);e.preventDefault();return;}
      if(key==='v'||key==='e'){e.preventDefault();if(!e.repeat)command(key==='v'?'bc-view':'bc-action');return;}
    }
    if(view==='shadow'&&shadow.keypress(key)){e.preventDefault();dirty=true;return;}
    if(view==='shadow'&&['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift'].includes(key)){
      keys.add(key);e.preventDefault();return;
    }
    if(key==='escape'){e.preventDefault();if(!e.repeat)back();return;}
    if(e.target.name==='aqua-position')return;
    if(view==='museum'&&museum.keypress(key,focus)){e.preventDefault();return;}
    if(view==='equipment'&&equipment.keypress(key)){e.preventDefault();dirty=true;return;}
    if(view==='riding'&&riding.keypress(key,view)){
      if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','z','q'].includes(key))keys.add(key);
      e.preventDefault();dirty=true;return;
    }
    if(view==='arena'&&['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift','j','l'].includes(key)){
      keys.add(key);e.preventDefault();return;
    }
    if(view==='aquarium'&&ocean.keypress(key,focus)){e.preventDefault();return;}
    if(view==='lifts'&&/^[1-3]$/.test(key)){
      e.preventDefault();
      if(!e.repeat)command('lift-strike-'+key);
      return;
    }
    if(state&&key==='b'&&['walk','map','locators'].includes(view)){
      e.preventDefault();
      if(!e.repeat)view==='locators'?walk():locator.map();
      return;
    }
    if(view==='photo'&&photo.optic==='portrait'&&key.startsWith('arrow')&&!e.target.closest('select,input')){
      e.preventDefault();
      const {x,y}=photo.point;
      const step=e.shiftKey?.01:.05;
      setFocus(focusPoint(x+step*((key==='arrowright')-(key==='arrowleft')),
        y+step*((key==='arrowdown')-(key==='arrowup')),{left:0,top:0,width:1,height:1}));
      return;
    }
    if(view==='spar-choice'){
      const index=['1','2'].indexOf(key);
      if(index!==-1){
        e.preventDefault();
        if(!e.repeat&&!layer.querySelector('.lane-combat[aria-busy]'))command('strike-'+index);
      }
      if(key==='arrowleft'||key==='arrowright'){
        e.preventDefault();
        layer.querySelector('[data-city="strike-'+Number(key==='arrowright')+'"]')?.focus();
      }
      return;
    }
    if(driving()){
      const action=view==='arena'?{e:'arena-action',v:'arena-view'}[key]:view==='shop'?{e:'shop-action',m:'shop-list',v:'shop-eyes'}[key]:
        view==='skydeck'?{e:'air-action',v:'air-eyes'}[key]:view==='concourse'?{e:'hall-action',v:'hall-camera'}[key]:{e:'sea-action',m:'sea-chart',v:'sea-camera'}[key];
      if(action){e.preventDefault();if(!e.repeat)command(action);}
      else if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown'].includes(key)||view!=='sea'&&['shift','j','l','i','k','home'].includes(key)){
        keys.add(key);e.preventDefault();
      }
      return;
    }
    if(!state||!stage||e.repeat&&['e','m','g','p','c','v'].includes(key))return;
    if(key==='v'&&view==='glove'){command('wrist');return;}
    if(key==='c'&&view==='trails'){walk();return;}
    if(key==='c'&&view==='walk'){command('trails');return;}
    if(key==='m'&&view==='map'||key==='g'&&view==='glove'){walk();return;}
    if(view!=='walk')return;
    if(key==='r'){e.preventDefault();if(!e.repeat)invite();return;}
    if(key==='v'){e.preventDefault();if(!e.repeat)command('eyes');return;}
    if(eyes.first&&['i','k','home'].includes(key)){keys.add(key);e.preventDefault();return;}
    if(key==='p')command('photo');else if(key==='m')plan();else if(key==='g')command('glove');else if(key==='e')interact();
    else if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift','j','l'].includes(key)){
      keys.add(key);e.preventDefault();
    }
  });
  function dispose(){
    tag.dispose();
    souls.dispose();
    riding.dispose();
    scenery.silence();
    streets.cancel();
    bench.dispose();
    dead=true;
    stopMeasurement();
    canvasController?.abort();
    controller.abort(); cancelAnimationFrame(frame);
    if(state)save();
    stage?.dispose(); root.replaceChildren();
  }
  const session={
    dispose,
    pause(){
      scenery.silence();
      paused=true;
      if(view==='survey')diagnostics('.city-calibration');
      stopMeasurement();
      release();
      cancelAnimationFrame(frame);
      root.setAttribute('aria-busy','true');
      save();
    },
    resume(){
      if(dead)return;
      root.removeAttribute('aria-busy');
      paused=false;
      stage?.setGazer?.(readDuelGazer(window));
      gallery.resume(view);
      shop.resume(view,focus);
      dirty=true;
      if(stage)refresh();
    }
  };
  if(!state){account();return session;}
  const v=cityEntry(result?.id)?.venue;
  if(loan(v))airDeck=cityEntry(result.id).choice??cityEntry(result.id).deck;
  // The player can explore elsewhere while a Duel is suspended. Stage
  // its result at the actual venue, without moving nearby duelists or
  // overwriting the saved position for an archive replay.
  if(v&&!v.kingdom&&!v.riding&&!v.shadow&&!v.battleCity&&!v.soul&&distance(state.spot,v)>3.15){
    state.spot=gate(v);
    save();
  }
  try {
    stage=createCityStage(canvas,state,reduced,undefined,undefined,footfall);
  }catch(error){console.warn('Cité 3D indisponible, passage au plan interactif.',error);}
  if(!stage){
    if(v?.kingdom)souls.kingdom(result.summary);
    else if(v?.soul)souls.enter(v.soul.id);
    else if(v?.battleCity)battleCity.enter(v.battleCity.place);
    else if(v?.shadow)shadow.enter();
    else if(v?.riding)riding.enter();
    else if(result?.locators)locator.map();
    else if(result?.club)gallery.trials(result);
    else if(result?.arrival)ferries.landing();
    else if(v&&result.winner==='player')film(v);
    else if(v?.locator)locator.receipt(v,result.summary,null,false);
    else if(v)talk(v,result.summary);
    else plan();
    return session;
  }
  const moveStick=(e,handle=stick)=>{
    const r=handle.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.38,Math.hypot(x,z));
    joystick={id:e.pointerId,x:x/scale,z:z/scale};
    handle.firstElementChild.style.transform='translate('+joystick.x*25+'px,'+joystick.z*25+'px)';
  };
  on(stick,'pointerdown',e=>{root.focus();stick.setPointerCapture(e.pointerId);moveStick(e);});
  on(stick,'pointermove',e=>{if(joystick?.id===e.pointerId)moveStick(e);});
  on(stick,'lostpointercapture',()=>{joystick=null;stick.firstElementChild.style.transform='';});
  on(layer,'pointerdown',e=>{
    const handle=e.target.closest('.sea-stick');
    if(!driving()||!handle)return;
    root.focus();handle.setPointerCapture(e.pointerId);moveStick(e,handle);
  });
  on(layer,'pointermove',e=>{
    if(!driving()||joystick?.id!==e.pointerId)return;
    const handle=e.target.closest('.sea-stick');
    if(handle)moveStick(e,handle);
  });
  on(layer,'lostpointercapture',e=>{
    if(driving()&&joystick?.id===e.pointerId){joystick=null;const nub=e.target.querySelector?.('i');if(nub)nub.style.transform='';}
  });
  function bindCanvas(){
    canvasController?.abort();
    canvasController=new AbortController();
    const connect=(event,listener)=>canvas.addEventListener(event,listener,{signal:canvasController.signal});
    connect('pointerdown',e=>{
      if(view==='sea'){
        const point=stage.pick(e.clientX,e.clientY);
        if(point){drag={x:e.clientX,y:e.clientY,id:e.pointerId,point};canvas.setPointerCapture(e.pointerId);}
        return;
      }
      if(view==='photo'||indoor()){
        const lens=view==='photo'?photo:view==='battle-city'?battleCity.cameraState:view==='shadow'?focus.p:focus;
        drag={x:e.clientX,y:e.clientY,yaw:lens.yaw,pitch:lens.pitch,id:e.pointerId};
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      if(view!=='walk')return;
      root.focus();drag={x:e.clientX,y:e.clientY,yaw,pitch:eyes.first?eyes.pitch:pitch,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);
    });
    connect('pointermove',e=>{if(drag?.id===e.pointerId){
        if(view==='sea')return;
        if(indoor()){
          if(view==='arena'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){focus.shot=-1;focus.selection=null;}
          if(focus.ashore&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){
            focus.track=false;
            if(focus.lookout)flight.command('air-close',view);
          }
          if(view==='shop'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)focus.selection=null;
          const lens=view==='battle-city'?battleCity.cameraState:view==='shadow'?focus.p:focus;
          lens.yaw=drag.yaw+(e.clientX-drag.x)*.0063;
          lens.pitch=Math.max(-.45,Math.min(view==='skydeck'?.9:.52,drag.pitch+(e.clientY-drag.y)*.0037));
          return;
        }
        if(view==='photo'){
          photo.yaw=drag.yaw+(e.clientX-drag.x)*.0063;
          photo.pitch=Math.max(-.86,Math.min(.86,drag.pitch+(e.clientY-drag.y)*.0037));
          return;
        }
        yaw=drag.yaw+(e.clientX-drag.x)*.007;
        if(eyes.first)eyes.drag(drag.pitch,e.clientY-drag.y);
        else pitch=Math.max(-.33,Math.min(.78,drag.pitch+(e.clientY-drag.y)*.0037));
      }});
    connect('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      const d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
      if(view==='walk'&&d<6)travel(stage.pick(e.clientX,e.clientY));
      if(view==='sea'&&d<12)launch.pick(drag.point);
      if(view==='concourse'&&d<8)transit.pick(stage.pick(e.clientX,e.clientY));
      if(view==='skydeck'&&d<8)flight.pick(stage.pick(e.clientX,e.clientY));
      if(view==='shop'&&d<8)shop.pick(stage.pick(e.clientX,e.clientY));
      if(view==='arena'&&d<8)arena.pick(stage.pick(e.clientX,e.clientY));
      if(view==='shadow'&&d<8)shadow.pickTarget(stage.pick(e.clientX,e.clientY));
      if(view==='battle-city'&&d<8)battleCity.pick(stage.pick(e.clientX,e.clientY));
      if(view==='photo'&&photo.optic==='portrait'&&d<8){
        setFocus(focusPoint(e.clientX,e.clientY,canvas.getBoundingClientRect()));
        root.focus({preventScroll:true});
      }
      drag=null;
    });
    connect('lostpointercapture',()=>{drag=null;});
    connect('wheel',e=>{
      if(view==='photo'){
        photo.focal=Math.max(.76,Math.min(1.85,photo.focal-e.deltaY*.0006));
        $('[name=city-focal]').value=photo.focal;
        return;
      }
      if(view==='walk'&&!eyes.first)zoom=Math.max(.58,Math.min(1.63,zoom+e.deltaY*.001));});
    connect('webglcontextlost',e=>{
      e.preventDefault();
      scenery.silence();
      if(view==='survey')diagnostics();
      stopMeasurement();lost=true;release();save();refresh();
      alert.textContent='Affichage interrompu. Votre position est conservée.';
    });
    connect('webglcontextrestored',()=>{lost=false;dirty=true;save();refresh();});
    connect('bench-ready',()=>{
      if(!['workbench','sparring','spar-choice','lifts','lift-hit','museum','aquarium','gazer','shadow','battle-city','soul'].includes(view))return;
      dirty=true;
      // WebKit can present the previous buffer when a static view stops
      // just after the texture upload. Give it one more identical draw.
      settlePrint=reduced;
    });
  }
  bindCanvas();
  function adjustQuality(id){
    const prior={mode:stage.metrics().mode,controls};
    let mode=prior.mode,next=controls;
    const restore=id==='tune-restore';
    if(restore){
      if(!previousSettings)return;
      mode=previousSettings.mode;
      next=previousSettings.controls;
    }else if(id==='apply-advice'){
      const advice=recommendSurvey(survey,controls.target);
      if(!advice)return;
      const viewport=stage.viewport();
      if(!['width','height','dpr'].every(k=>survey.viewport[k]===viewport[k])){
        diagnostics('.city-calibration');
        return;
      }
      mode=advice.mode;
      if(advice.controls)next=advice.controls;
    }else if(id.startsWith('quality-')){
      mode=id.slice(8);
      if(!Object.hasOwn(renderModes,mode))return;
    }else{
      const [,key,value]=id.split('-');
      if(key==='target'&&['30','60'].includes(value))next={...controls,target:Number(value)};
      else if(mode==='adaptive'&&['shadows','reflections'].includes(key)&&toggles.includes(value))next={...controls,[key]:value};
      else return;
    }
    if(mode===prior.mode&&Object.keys(controls).every(k=>controls[k]===next[k]))return;
    const reuse=!lost&&stage.configure(next,mode);
    if(!reuse&&!switchQuality(mode,next))return;
    controls=next;
    previousSettings=restore?null:prior;
    report=null;
    diagnostics(id.startsWith('tune-')&&!restore?'[data-city="'+id+'"]':null);
    // switchQuality already rendered and verified this exact profile view.
    dirty=reuse&&(mode!==prior.mode||mode==='adaptive');
    refresh();
    try {
      localStorage.setItem(cityQualityKey,mode);
      localStorage.setItem(controlsKey,JSON.stringify(controls));
    }catch{alert.textContent='Réglage actif pour cette session seulement.';}
  }
  function switchQuality(mode,values){
    const next=canvas.cloneNode(false);
    canvas.before(next);
    let nextStage;
    try{
      nextStage=createCityStage(next,state,reduced,mode,values,footfall);
      nextStage.setCycle(stage.cycle,stage.cycleElapsed,stage.hour);
      nextStage.draw('profile',null,yaw,zoom,0,0,pitch);
      if(nextStage.context().isContextLost())throw new Error('WebGL');
    }catch{
      nextStage?.dispose();
      next.remove();
      alert.textContent='Ce mode est indisponible. Le réglage précédent est conservé.';
      return;
    }
    const original=stage,previous=canvas;
    canvas=next;
    stage=nextStage;
    bindCanvas();
    previous.remove();
    original.dispose();
    lost=false;
    return true;
  }
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',release);
  on(window,'pagehide',()=>{scenery.silence(); save();});
  on(document,'visibilitychange',()=>{
    scenery.silence();
    if(view==='survey')diagnostics();
    stopMeasurement();release();save();refresh();
  });
  function move(dt,guidedDt){
    const press=(...names)=>Number(names.some(k=>keys.has(k)));
    yaw+=(press('j')-press('l'))*dt*2;
    eyes.keys(keys,dt);
    const dx=press('arrowright','d')-press('arrowleft','q','a')+(joystick?.x||0);
    const dz=press('arrowdown','s')-press('arrowup','z','w')+(joystick?.z||0);
    const p=state.spot;
    if(dx||dz){
      destination=null;path=[];
      const speed=(keys.has('shift')?8.8:5.7)*dt/Math.max(1,Math.hypot(dx,dz));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      state.spot=streetMove(p,(c*dx+s*dz)*speed,(c*dz-s*dx)*speed,state.champion);
    }else if(destination){
      const q=path[0],d=distance(p,q),speed=guidedDt*10;
      if(d<=speed){
        state.spot=path.shift();
        if(!path.length){
          const v=destination; destination=null;
          if(v.title){
            yaw=v.kind==='meeting'?v.angle:v.kind==='club'?Math.PI:v.kind==='display'?-Math.sign(v.x)*Math.PI/2:0;
            save();talk(v);return;
          }
        }
      }else{
        const x=q.x-p.x,z=q.z-p.z;
        if(!reduced){const a=Math.atan2(-x,-z)-yaw;yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*3));}
        state.spot={x:p.x+x*speed/d,z:p.z+z*speed/d};
      }
    }
    update(false);
  }
  function refresh(){last=0;cancelAnimationFrame(frame);if(!document.hidden&&!lost&&!paused)frame=requestAnimationFrame(animate);}
  function surroundings(){
    if(view==='riding')return {kind:'engine',level:focus.paused?.07:.15+.2*Math.min(1,focus.speed/25),speed:focus.paused?0:Math.min(1,focus.speed/38),pan:0};
    if(view==='skydeck'&&focus.ashore)return {kind:'water',level:.58,speed:.48,pan:.24};
    if(view==='skydeck'||view==='takeoff'||view==='flight'||view==='salute')return {kind:'engine',level:.16,speed:.43,pan:0};
    if(view==='walk')return cityAcoustics(state.spot,yaw,stage.conditions.weather,state.sluice);
    if(view==='valley')return cityAcoustics(focus,yaw,stage.conditions.weather,state.sluice);
    if(view==='dock'||view==='landing')return {kind:'water',pan:.12,level:.71};
    return transportAcoustics(view,focus,view==='rail'&&reduced?elapsed*3:elapsed);
  }
  const visit={seconds:0,goal:null,view:null};
  function animate(now){
    if(dead||lost||paused||document.hidden)return;
    // Slow GPUs cap animation and travel more aggressively than the
    // clock. A cold shader compilation must not skip half a day.
    const seconds=last?Math.max(0,(now-last)/1000):0;
    visit.seconds=visit.view===view?Math.min(1,seconds):0;
    visit.view=view;
    const guidedDt=Math.min(.45,seconds);
    const dt=Math.min(.15,guidedDt);
    last=now;
    if(view!=='dawn'||!journal.paused)elapsed+=guidedDt;
    if(view==='dawn')journal.tick(elapsed);
    if(view==='confluence')valley.tick(elapsed);
    if(view==='rail')transit.tick(elapsed);
    if(view==='crossing')ferries.tick(elapsed);
    if(view==='dock'&&focus?.lastLight)ferries.chime(elapsed);
    if(view==='strait'){
      ferries.sail(elapsed);
      if(dead)return;
    }
    if(view==='walk')move(dt,guidedDt);
    if(view==='concourse')transit.explore(dt,guidedDt,keys,joystick);
    if(view==='shop')shop.tick(dt,guidedDt,keys,joystick);
    if(view==='arena')arena.tick(focus,dt,guidedDt,keys,joystick);
    if(view==='shadow')shadow.tick(focus,dt,keys,joystick);
    if(view==='battle-city')battleCity.tick(focus,dt,guidedDt,keys,joystick);
    if(view==='soul')souls.tick();
    if(view==='riding')riding.tick(focus,dt,keys);
    flight.tick(view,focus,elapsed,dt,guidedDt,keys,joystick);
    locator.tick(view,focus,elapsed);
    if(view==='aquarium'&&!focus.paused){
      ocean.tick(focus,dt);
      dirty=true;
    }
    if(view==='await-rival')streets.wait(focus);
    if(view==='sea'){
      const press=(...names)=>Number(names.some(k=>keys.has(k)));
      const helm=press('arrowright','d')-press('arrowleft','q','a')+(joystick?.x||0);
      const throttle=press('arrowup','z','w')-press('arrowdown','s')-(joystick?.z||0);
      launch.tick(guidedDt,elapsed,throttle,helm);
    }
    if(!profile)scenery.sample(now,surroundings);
    if(scenery.enabled&&(view==='walk'||view==='sea')&&now>=nextRain&&stage.conditions.rain>.01&&(view==='sea'||!sheltered(state.spot))){
      nextRain=now+1040+(1-stage.conditions.rain)*2050;
      playHarbourSound('rain');
    }
    if(view==='versus'){
      $('progress').value=elapsed;
      if(elapsed>=encounterTime){duel();return;}
      if(cue===0&&elapsed>=.58){cue=1;playActivation('quick',-.41);}
      if(cue===1&&elapsed>=1.13){cue=2;playActivation('field',.41);}
      if(cue===2&&elapsed>=3.55){cue=3;playHarbourSound('bloom');}
    }
    if(view==='film'){
      $('progress').value=elapsed;
      if(elapsed>=7){if(focus?.memory)archive();else walk();}
    }
    if(view==='survey'){
      const point=profile.view;
      if(focus!==point){
        focus=point;
        $('.city-caption h2').textContent=(Math.floor(profile.progress)+1)+'/4 · '+point.title;
      }
      $('progress').value=profile.progress;
    }
    if(view==='sparring')streets.tick(elapsed,focus);
    const activeScene=['arena','riding','shadow','battle-city','soul'].includes(view)||!reduced&&(['museum','spar-choice','workbench','lifts','lift-hit','lift-pass'].includes(view)||
      view==='loc-title'&&!focus.paused||view==='sparring'&&elapsed<3);
    if(dirty||driving()||view==='shop-item'||view==='shop-desk'||activeScene||view==='dawn'&&!journal.paused||['survey','walk','talk','film','versus','glove','rail','site','station','vista','dock','crossing','strait','landing','photo','store','valley','confluence','await-rival','flight','takeoff','salute'].includes(view)){
      profile?.begin();
      const atEye=view==='photo'&&photo.shot==='eyes'||view==='walk'&&eyes.first||view==='glove'&&focus?.worn;
      const tilt=atEye?eyes.pitch:pitch;
      visit.goal=destination;
      stage.draw(view,focus,yaw,zoom,elapsed,dt,tilt,view==='walk'?marks:[],!!profile,eyes.first,null,visit);
      if(view==='walk'){
        showClock();
        pin.update(!destination&&!profile?stage.invitation():null);
      }
      dirty=settlePrint;
      settlePrint=false;
      const sample=profile?.end(now);
      if(profile&&view==='walk')cancelMeasure.style.setProperty('--elapsed',(100*profile.progress)+'%');
      if(sample){
        if(view==='survey'){
          if(!sample.changed){survey=sample;comparison=null;}
        }else report=sample;
        diagnostics(view==='survey'?'.city-calibration':'.city-local-run');
        if(sample.changed)alert.textContent='Taille d’affichage modifiée. Relancez le parcours pour comparer les mêmes vues.';
      }
    }
    frame=requestAnimationFrame(animate);
  }
  if(v?.kingdom)souls.kingdom(result.summary);
  else if(v?.soul)souls.enter(v.soul.id);
  else if(v?.battleCity)battleCity.enter(v.battleCity.place);
  else if(v?.shadow)shadow.enter();
  else if(v?.riding)riding.enter();
  else if(result?.locators)locator.map();
  else if(result?.club)gallery.trials(result);
  else if(result?.arrival)ferries.landing();
  else if(v&&result.winner==='player')film(v);
  else if(v?.locator)locator.receipt(v,result.summary,null,false);
  else if(v)talk(v,result.summary);
  else if(!state.intro)film();
  else walk();
  refresh();
  return session;
}

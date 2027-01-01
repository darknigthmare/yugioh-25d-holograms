import { displaysFor } from './StarClub.js';
import { chainIds } from './StarChainLessons.js';
import { constructionIds } from './StarConstruction.js';
import { accessible,pedestrianRoute,streetSegment } from './StarWalkways.js';
import { validSeals,degrees,cleared,valleys } from './StarValley.js';
import { invitations,visitingDeck } from './StarValleyDuel.js';
import { districts, districtOf, validDiscoveries } from './StarTransit.js';
import { replayChecksum } from '../core/native/NativeDuelReplay.js';
import { getMission, buildMissionDecks } from './SoloCampaign.js';
import { finals,finalFor,seriesProgress } from './StraitFinals.js';
import { terminal,exhibitions,flights,readyToFly } from './StarFlight.js';
import { stages,otherStages,oceanStage,accountForDuel,eligible,locatorRecord } from './StarLocator.js';
import { aquarium } from './StarAquarium.js';
import { replayAscent } from './StarAscent.js';
import { clockSquare } from './StarClockSquare.js';
import {kingdomStages,kingdomRecord,kingdomEligible,kingdomStakes,accountKingdomDuel} from './DuelistKingdom.js';
import {kingdomProfiles} from './KingdomProfiles.js';
import {buildKingdomDeck} from './KingdomDecks.js';
import {soulEncounters} from './SoulCards.js';
import {battleCityPlaces} from './BattleCityPlaces.js';
import {getPegasusToonProfile,buildPegasusToonDeck} from './PegasusToonDecks.js';
import {ridingAnimeProfiles,ridingAnimeDecks} from './RidingFormat.js';
import {buildNativeRidingDeck} from './NativeRidingDecks.js';

// Tournament entries reference unmodified, strict local Decks. The missions
// and medal prerequisites of the original solo campaign stay independent.
export { accessible,pedestrianRoute };
export const CIRCUIT_KEY = 'ygo_star_circuit_v1';
export const loadouts = [
  ['tribute-investment','Sacrifice','Magicien Sombre et Dragon Blanc aux Yeux Bleus'],
  ['ritual-balance','Rituel','Soldat du Lustre Noir et son Rituel'],
  ['three-dragons','Fusion','Les trois Dragons Blancs et Polymérisation']
];
export const rematchDecks = [
  ['synchronization','Synchro','Robot Synchronique et deux choix dans l’Extra Deck'],
  ['rank-four','Xyz','Deux monstres de Niveau 4 pour Utopie'],
  ['link-exchange','Lien','Deux monstres pour LANphorhynchus']
];
export const allLoadouts=[...loadouts,...rematchDecks];
export const displays=displaysFor(allLoadouts);
export const drills=allLoadouts.flatMap(([id])=>[id+'-1',id+'-2']);
export const techniques = {
  'synchronization': {stat:'synchroSummons', action:'Synchro', finish:'Orbite de platine'},
  'rank-four': {stat:'xyzSummons', action:'Xyz', finish:'Éclipse d’onyx'},
  'link-exchange': {stat:'linkSummons', action:'Lien', finish:'Flèches d’azur'},
  'tribute-investment': {stat:'tributeSummons', action:'Sacrifice', finish:'Couronne d’ambre'},
  'ritual-balance': {stat:'ritualSummons', action:'Rituelle', finish:'Sceau de jade'},
  'three-dragons': {stat:'fusionSummons', action:'Fusion', finish:'Trinité de saphir'}
};
export function hasFinish(state,deck) {
  return deck==='classic' || state.history.some(row=>row.signature && cityEntry(row.id)?.deck===deck);
}
export const venues = [
  ['first-formation',0,4,'Parvis des écrans','Le dernier train quitte la gare à minuit. Il ne s’arrête qu’une fois, sous la coupole des finales.','Une ligne apparaît sous ton pouce. Elle suit les rails du monorail.'],
  ['hold-the-line',-12,11,'Marché de nuit','J’ai vu passer le train vide. Son conducteur cherche encore les six balises de la ville.','Un second tracé enjambe les étals et plonge dans une galerie.'],
  ['terrain-reading',12,11,'Place des fontaines','Dans le reflet, regarde les fenêtres éteintes. Elles indiquent le prochain arrêt.','Une rangée de fenêtres s’éclaire. Sur le plan, une autre voie prend forme.'],
  ['tribute-investment',-25,0,'Hall du musée','Ici repose le premier gant du tournoi. Il avait dix alvéoles, comme le tien.','Le socle projette un fragment du plan directement sur ton gant.'],
  ['synchronization',25,0,'Salle des horloges','À la dernière sonnerie, toutes les horloges de cette salle s’arrêtent. Seuls les rails restent allumés.','La petite aiguille pivote vers le nord. Un nouveau trait d’or se dessine.'],
  ['ritual-balance',-12,-11,'Jardin suspendu','Là-haut, on entend la foule avant même de voir la piste. Prouve que tu peux tenir devant elle.','Un signal descend des gradins et se grave sur ton gant.'],
  ['measured-resistance',12,-11,'Gare aérienne','Le plan est complet. Une seule place reste dans la rame qui monte vers la coupole. Je ne la céderai pas.','Les portillons se lèvent. À travers le verre, tu vois l’arène s’ouvrir au nord.'],
  ['adaptive-finale',0,-25,'Dôme des finales','Tu as rassemblé les six fragments et rempli le gant. Dans cette arène, personne ne mise plus rien. Le titre se gagne en un Duel.','Minuit. Le dernier train traverse enfin la ville. Sous la coupole, les dix étoiles du gant se reflètent sur chaque façade.']
].map(([id,x,z,title,brief,after],index)=>({id,x,z,title,brief,after,index,opponent:getMission(id)}));
// The four exhibitions are independent of the championship. A visit
// reveals the opponent's clue. A victory lights the matching arena seal.
export const outposts = [
  ['three-dragons',1,0,1,'Quai des départs',
    'Ce billet donne droit à un passage après la dernière rame. Le nom du voyageur a disparu. Si tu gagnes, je te montrerai le mien.',
    'Un poinçon en forme d’étoile traverse les deux billets. À contre-jour, ils portent le même nom. Celui du marché.',
    'Tu as trouvé mon billet de nuit. Quand le train s’arrête au marché, j’ouvre le dernier stand pour les duellistes du Port.'],
  ['rank-four',1,1,3,'Forge des médailles',
    'Le cuivre du gant vient de cette forge. Approche ton sceau du mien. Si je perds, le mécanisme libérera la matrice.',
    'La matrice a la forme du gant exposé au musée. Une encoche presque invisible marque la place de la dixième étoile.',
    'Le sceau de cuivre entre pile dans le socle du premier gant. Regarde ici. Une main gauche, comme la tienne.'],
  ['link-exchange',2,0,2,'Galerie des lucioles',
    'Deux chemins de lumière, un seul reflet. Choisis bien quels monstres tu veux garder sur le Terrain.',
    'Les lucioles s’envolent de l’herbier. Leurs traînées rejoignent la grande fontaine de l’autre côté du pont.',
    'Ton herbier brille encore. Plonge une seule feuille dans le bassin. Tu vois les chemins qui mènent au jardin ?'],
  ['pendulum-window',2,1,4,'Rosace des prismes',
    'Tu as rapporté le prisme. Pour mettre l’horloge du Dôme à l’heure, il nous faut la lumière d’un dernier Duel.',
    'Le prisme envoie un rayon à travers la baie. L’aiguille de la grande horloge reprend sa course.',
    'Le prisme est intact ! À travers lui, les heures arrêtées sur mes cadrans indiquent toutes les étapes du tournoi.']
].map(([id,district,site,friend,title,brief,after,reply],i)=>({
  id,index:i+venues.length,opponent:getMission(id),x:district===1?-130:130,z:site?11:-7,
  district,site:districts[district].sites[site],friend,title,brief,after,reply
}));
export const allVenues=[...venues,...outposts];
export const valleyVenues=invitations(allVenues);
export const duelSites=[...allVenues,...valleyVenues];
export const badges=state=>valleyVenues.map(v=>!!state.history&&beaten(state,v));
export const rounds=duelSites.map((v,i)=>v.valley?'Duel de la Vallée':v.site?'Défi de quartier':i<6?'Qualifications':i===6?'Demi-finale':'Finale');
const entries = new Map();
const finalSites=finals.map(heat=>{
  const place=heat.island?venues[0]:outposts[0];
  return Object.freeze({...place,heat,id:heat.list,title:heat.title,after:heat.outro,brief:heat.intro,
    opponent:{...heat.opponent,opponentName:heat.rival}});
});
export const airSites=exhibitions.map(flight=>Object.freeze({...venues[flight.host],
  x:terminal.x,z:terminal.z,stand:terminal.stand,flight,title:flight.title,brief:flight.brief,after:flight.after}));
export const ridingSite=Object.freeze({...venues[6],
  riding:Object.freeze({key:'riding-'}),title:'Exhibition à moto · TCG',
  brief:'Sur le circuit, les deux D-Wheels avancent côte à côte. Le Duel suit les règles TCG. Pour jouer avec les compteurs, choisis Speed World ou Speed World 2 sur le circuit.',
  after:'Exhibition terminée. Les étoiles et les cartes de localisation sont conservées.'});
export const nativeRidingSites=ridingAnimeProfiles.map(profile=>Object.freeze({...ridingSite,id:'synchronization',
  riding:Object.freeze({key:profile.key+'-',version:profile.version}),title:profile.title,
  brief:profile.brief+' '+profile.rules,
  opponent:Object.freeze({...getMission('synchronization'),opponentName:'Jack Atlas',characterId:'jack',
    opponentDeck:ridingAnimeDecks.resonator.main,opponentExtraDeck:ridingAnimeDecks.resonator.extra,
    opponentPlan:'Deck de prêt Resonator adapté pour le Riding, avec de vraies Speed Spells anime. Cette liste ne reproduit pas un épisode précis.'})}));
export const shadowSite=Object.freeze({...venues[7],
  shadow:Object.freeze({key:'shadow-'}),title:'Jeux des Ombres · Duel des sept reliques',
  brief:'Les sept épreuves ont ouvert cette rencontre. Les pouvoirs des reliques restent dans le labyrinthe. Le Duel suit les règles TCG et les informations cachées du moteur restent protégées.',
  after:'Le Duel des sept reliques est terminé. La progression du labyrinthe et celle du tournoi sont conservées.'});
export const legacySoulSites=soulEncounters.map(s=>Object.freeze({...venues[s.host],id:s.mission,
  opponent:{...getMission(s.mission),opponentName:s.villainName,opponentPlan:'Rencontre TCG adaptée. Remporter ce Duel libère '+s.friendName+'.'},
  x:s.x,z:s.z,soul:s,battleCity:Object.freeze({place:s.place,key:s.key}),title:s.title,
  brief:s.canon+' Ce souvenir du Royaume des Duellistes est rejoué ici avec les règles TCG.',
  after:s.friendName+' est libéré de son sceau. Les progressions du tournoi sont conservées.'}));
export const soulSites=legacySoulSites.map(v=>Object.freeze({...v,pegasusToon:true,
  soul:Object.freeze({...v.soul,key:v.soul.key+'toon-v47-'}),
  opponent:Object.freeze({...v.opponent,...getPegasusToonProfile(v.soul.id)}),
  brief:v.soul.canon+' Pegasus emploie une adaptation TCG de ses cartes Toon attestées. Sa liste complète de l’anime reste inconnue.'}));
export const kingdomSites=kingdomStages.map((kingdom,i)=>{
  const guest=valleyVenues[kingdom.terrain],pegasus=kingdom.id==='pegasus';
  const profile=guest?.opponent??(pegasus?getPegasusToonProfile('kaiba'):kingdomProfiles[kingdom.id]);
  const opponent=Object.freeze({...profile,opponentName:kingdom.name,characterId:kingdom.id,
    opponentPlan:profile.opponentPlan+' Liste adaptée au TCG du jeu.'});
  return Object.freeze({...venues[i],kingdom,opponent,terrain:guest?.valley,
    title:kingdom.title+' · '+kingdom.name,brief:opponent.opponentPlan});
});
export const battleCitySites=battleCityPlaces.filter(p=>p.duel).map((p,i)=>Object.freeze({...venues[[0,2,6][i]],
  x:p.x,z:p.z,battleCity:Object.freeze({place:p.id,key:'domino-'+p.id+'-'}),
  title:p.title+' · Exhibition TCG',brief:p.text+' Cette exhibition emploie les Decks TCG du jeu.',
  after:'Exhibition terminée à '+p.title+'. Les étoiles et cartes de localisation sont conservées.'}));
function locatorSite(locator){
  const host=allVenues[locator.host];
  const spot=locator.index===0?clockSquare:locator.index<5?host:terminal;
  return Object.freeze({...host,x:spot.x,z:spot.z,stand:spot.stand,locator,
    title:locator.title,brief:locator.brief,after:locator.after});
}
export const locatorSites=stages.map(locatorSite);
// The same host, TCG Deck, difficulty and first turn as the Umi visitor.
// The valley seals and locator stakes have independent ledgers.
const marine=valleyVenues.find(v=>v.valley.id==='22702055');
export const aquariumSite=Object.freeze({
  ...allVenues[oceanStage.host],x:aquarium.x,z:aquarium.z,stand:aquarium.stand,
  title:aquarium.title,district:aquarium.district,locator:oceanStage,
  opponent:marine.opponent,terrain:marine.valley,brief:oceanStage.brief,after:oceanStage.after
});
export const tournamentVenues=[...locatorSites,...otherStages.map(locatorSite),aquariumSite];
export const encounterId=(venue,deck)=>(venue.kingdom?.key||venue.locator?.key||venue.flight?.key||venue.riding?.key||venue.shadow?.key||venue.soul?.key||venue.battleCity?.key||venue.heat?.key||'city-'+venue.index+'-')+deck;
// Separate choices share the Synchron technique for glove rewards.
const ridingLoans=[
  ['synchronization','synchron','Angel Baton pour la pioche, Vision Wind pour le Cimetière.'],
  ['riding-overdrive','overdrive','Double les points d’ATK avec Final Attack ou garde tes monstres pour Silent Burn en Main Phase 2.'],
  ['riding-recovery','recovery','Après une Invocation Synchro, De-Synchro renvoie le monstre dans l’Extra Deck pour Synchro Panic. De-Synchro t’inflige 2 000 dommages sur les deux Terrains.'],
  ['riding-impact','impact','Détruis un de tes monstres avec Lightning Rod puis rappelle-le avec Zero Reverse.']
].map(([key,id,tip])=>[key,ridingAnimeDecks[id].name,'Liste adaptée. '+tip,id]);
for (const v of [...duelSites,...finalSites,...airSites,ridingSite,...nativeRidingSites,shadowSite,...legacySoulSites,...soulSites,...kingdomSites,...battleCitySites,...tournamentVenues]) {
  for (const [choice,,,ridingLoan] of v.riding?.version?ridingLoans:allLoadouts) {
    const id=encounterId(v,choice),deck=ridingLoan?'synchronization':choice;
    const player = getMission(deck);
    entries.set(id, Object.freeze({id, venue:v, deck, ...(ridingLoan?{choice,ridingLoan}:{}), title:v.title, opponentName:v.opponent.opponentName,
      aiDifficulty:v.kingdom||v.heat||v.terrain||v.index>=6?'hard':v.opponent.aiDifficulty,
      firstPlayerId:v.heat?.firstPlayerId||(v.terrain||v.index%2?'opponent':'player'),
      playerDeck:ridingLoan?ridingAnimeDecks[ridingLoan].main:player.playerDeck,
      playerExtraDeck:ridingLoan?ridingAnimeDecks[ridingLoan].extra:player.playerExtraDeck,
      opponentDeck:v.opponent.opponentDeck, opponentExtraDeck:v.opponent.opponentExtraDeck}));
  }
}
export const cityEntry = id=>entries.get(id);
export function playableMission(id) { return cityEntry(id) || getMission(id); }
export function playableDecks(id) {
  const match=cityEntry(id);
  if (!match) return buildMissionDecks(id);
  const {venue}=match;
  if(venue.riding?.version){
    const player=buildNativeRidingDeck(match.ridingLoan),opponent=buildNativeRidingDeck('resonator');
    return {player:{mainDeck:player.main,extraDeck:player.extra},opponent:{mainDeck:opponent.main,extraDeck:opponent.extra}};
  }
  if(venue.kingdom){
    const opponent=venue.terrain?visitingDeck(venue):venue.kingdom.id==='pegasus'?
      buildPegasusToonDeck('kaiba'):buildKingdomDeck(venue.kingdom.id);
    return {player:buildMissionDecks(match.deck).player,opponent};
  }
  return {player:buildMissionDecks(match.deck).player,
    opponent:venue.pegasusToon?buildPegasusToonDeck(venue.soul.id):venue.valley||venue.terrain?visitingDeck(venue):buildMissionDecks(venue.id).opponent};
}

export const gate = v => v.stand?{...v.stand}:({x:v.x,z:v.z+2.25});
export const start = {x:0,z:10};
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function streetMove(p,dx,dz,champion=false) {
  const x=p.x+dx,z=p.z+dz;
  if(dx&&dz&&streetSegment(p,{x,z},champion))return {x,z};
  if(dx&&streetSegment(p,{x,z:p.z},champion))return {x,z:p.z};
  if(dz&&streetSegment(p,{x:p.x,z},champion))return {x:p.x,z};
  return p;
}
// Keep local navigation separate from crossing a district boundary. A
// station booking still has one rail leg, even when a bridge is in view.
export function cityRoute(p,q,champion=false){
  return districtOf(p)===districtOf(q)?pedestrianRoute(p,q,champion):[];
}

export function freshCircuit(){
  return {stars:2, fragments:[], semi:false, champion:false, restarts:0, history:[],
    discoveries:[], practice:[], seals:[], finish:'classic', lastGain:0, intro:false, spot:{...start}, deck:loadouts[0][0]};
}
export function beaten(state,v){
  return state.history.some(row=>row.winner==='player'&&cityEntry(row.id)?.venue===v);
}
// This optional story is stored with the tournament. The other voyage
// keeps its own Duel results, rewards and archive, including on transfer.
export const passages=['ticket','amber','tide','lamp','lanterns'];
export const passagePhase=state=>passages.indexOf(state?.passage)+1;
export function changePassage(state,step,proof){
  if(!state)return false;
  const phase=passagePhase(state);
  if(step==='accept'&&!phase&&beaten(state,outposts[0]))state.passage='ticket';
  else if((step==='amber'||step==='tide')&&phase===1&&proof?.first===true&&proof.manifest===true)state.passage=step;
  else if(step==='finish'&&(phase===2||phase===3))state.passage=passages[phase+1];
  else return false;
  return true;
}
// A route pin and the closing scene are optional. Neither changes the
// Duel ledger, the round number or a suspended Duel's revision.
export const trailIds=['tournament','lanterns','glass','school','finishes','dawn','valley','stones'];
export function dawnAvailable(state){
  return state.champion && outposts.every(v=>beaten(state,v));
}
export function venueDecks(state,v) {
  if(v.riding?.version)return ridingLoans;
  return v.kingdom||v.locator||v.flight||v.riding||v.shadow||v.soul||v.battleCity||v.heat||beaten(state,v)?allLoadouts:loadouts;
}
export function souvenirReply(state,v){
  const quest=outposts.find(q=>q.friend===v.index);
  if(!quest||!state.discoveries.includes(quest.site.id))return '';
  return quest.reply+(beaten(state,quest)?' Les gradins parlent encore de ta victoire à '+quest.title+'.':
    ' On t’attend au prochain Duel. Rejoins '+quest.title+'.');
}
export function unlocked(state,v) {
  if(v.kingdom)return kingdomEligible(kingdomRecord(state),v.kingdom);
  if(v.riding||v.shadow||v.soul||v.battleCity)return true;
  if(v.locator)return eligible(locatorRecord(state),v.locator);
  if(v.flight)return readyToFly(flights(state),v.flight.round);
  if(v.heat){
    const series=seriesProgress(state);
    return !!series&&series.heats.includes(v.heat)&&v.heat.leg<=series.tally+1&&beaten(state,outposts[0]);
  }
  if(v.valley)return cleared(state,v.valley)===3;
  if(v.site)return state.discoveries.includes(v.site.id);
  return v.index<6 || (v.index===6 ? state.stars===10 && state.fragments.length===6 : state.semi);
}
export function nextVenue(state) {
  return venues.find(v=>!state.fragments.includes(v.index)&&v.index<6)
    || (state.stars<10?venues[0]:state.semi?venues[7]:venues[6]);
}
export function validStake(entry,stake,state,kingdom) {
  if (!entry || entry!==cityEntry(entry.id) || !Number.isInteger(stake)) return false;
  if(entry.venue.kingdom){
    const stage=entry.venue.kingdom;
    if(!state)return stage.playoff===null?stake>=1&&stake<=5:stake===0;
    return kingdomStakes(kingdom??kingdomRecord(state),stage).includes(stake);
  }
  if (entry.venue.locator || entry.venue.flight || entry.venue.riding || entry.venue.shadow || entry.venue.soul || entry.venue.battleCity || entry.venue.heat || entry.venue.index>=6 || state?.semi) return stake===0;
  // Decoding an isolated save precedes checking the current standings.
  return stake===1 || stake===2 || (!state && stake===0);
}
export function circuitRevision(state) {
  // Keep old save tickets valid. Once the four-way exercise starts, a
  // suspended Duel must still belong to the same route through the tower.
  return replayChecksum(JSON.stringify(state.ascent?.length?[state.history,state.ascent]:state.history));
}
export function canPlay(state,entry,ticket){
  // The launch screen passes the entry separately. Once a ticket includes
  // its id it cannot be presented against another site or another Deck.
  const {id,stake,round,resultId,revision}=ticket??{};
  return Boolean(state && validStake(entry,stake,state) && (id===undefined||id===entry.id)
    && (entry.venue.kingdom||unlocked(state,entry.venue)&&stake<=state.stars) &&
    venueDecks(state,entry.venue).some(([id])=>id===(entry.choice??entry.deck)) &&
    round===state.history.length && revision===circuitRevision(state) && typeof resultId==='string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(resultId)
    && !state.history.some(row=>row.resultId===resultId));
}
// Only outcomes from the native game enter the ledger. The importer replays
// the same transitions. It never trusts a submitted total or championship flag.
function apply(state,entry,stake,winner,replay){
  const i=entry.venue.index;
  if(entry.venue.soul)return winner==='player'?entry.venue.after:'Le sceau tient encore. Tu peux reprendre ce Duel sans perdre les autres amis libérés.';
  if(entry.venue.battleCity)return winner==='player'?entry.venue.after:'Exhibition terminée. Une revanche reste disponible sur ce lieu.';
  if(entry.venue.shadow)return (winner==='player'?'Duel des reliques remporté. ':winner==='draw'?'Égalité. ':'Duel des reliques terminé. ')+
    'Les étoiles, les cartes de localisation et les reliques sont conservées.';
  if(entry.venue.riding)return (winner==='player'?(entry.venue.riding.version?'Riding Duel remporté. ':'Exhibition à moto remportée. '):winner==='draw'?'Égalité. ':'Rencontre à moto terminée. ')+
    'Les étoiles et les cartes de localisation sont conservées.';
  const {heat,flight}=entry.venue;
  if(flight){
    if(winner!=='player')return (winner==='draw'?'Égalité. ':'Défaite. ')+'Tu peux reprendre cette exhibition sans perdre d’étoile.';
    return replay?'Revanche remportée à bord · '+flight.title+'.':flight.after;
  }
  if(heat){
    if(winner!=='player')return (winner==='draw'?'Égalité. ':'Défaite. ')+'Tu peux rejouer ici sans perdre d’étoile.';
    if(replay)return 'Revanche du détroit remportée · '+heat.title+'.';
    return heat.leg===1?'Première rive éclairée. Retrouve ton adversaire sur l’autre rive.':
      'Finale du détroit remportée · Souvenir au carnet · '+heat.souvenir+'.';
  }
  if(entry.venue.valley){
    return winner==='player'?'Duel remporté · '+entry.venue.title+'. Revanche ouverte avec les six Decks du Club.':
      winner==='draw'?'Égalité. La rencontre reste disponible.':'Défi libre. Votre sceau et vos étoiles sont conservés.';
  }
  if(entry.venue.site) {
    return winner==='player'?'Défi terminé · '+entry.venue.title+'. Retrouve ton contact à '+venues[entry.venue.friend].title+'.':
      winner==='draw'?'Égalité. Rejoue quand tu veux.':'Défi libre. Tu peux reprendre ce Duel sans perdre d’étoiles.';
  }
  if(winner==='draw') return 'Égalité. La mise est rendue.';
  if(i>=6) {
    if(winner==='opponent') return 'Qualification conservée. Tu peux reprendre ce Duel.';
    if(i===6){ state.semi=true; return 'Le Dôme des finales est ouvert.'; }
    state.champion=true;
    return 'Titre remporté · Champion de la Cité.';
  }
  if(winner==='opponent'){
    if(state.semi) return 'Épreuve libre. Ton accès au Dôme est acquis.';
    state.stars-=stake;
    if(state.stars>0) return 'Mise perdue. Il reste '+state.stars+' ★.';
    state.stars=2; state.fragments=[]; state.restarts++;
    return 'Gant vide. Nouvelle inscription avec 2 ★ et un plan vierge.';
  }
  if(state.semi) return 'Épreuve libre. Titre et qualifications conservés.';
  const novel=!state.fragments.includes(i);
  if(novel) state.fragments.push(i);
  state.stars=Math.min(10,state.stars+stake);
  return (novel?'Fragment obtenu. ':'')+state.stars+'/10 ★ · '+state.fragments.length+'/6 fragments.';
}
// Build the lookup sets once when replaying a long ledger. An old row
// without a finish keeps its original bytes (and its suspended-Duel checksum).
function records(state){
  const ids=new Set(),won=new Set(),finishes=new Set(['classic']),lights=new Set();
  for(const row of state.history){
    ids.add(row.resultId);
    const entry=cityEntry(row.id);
    if(row.winner==='player'){
      if(entry.venue.heat)lights.add(entry.venue.heat);
      else if(!entry.venue.kingdom&&!entry.venue.flight&&!entry.venue.locator&&!entry.venue.riding&&!entry.venue.shadow&&!entry.venue.soul&&!entry.venue.battleCity)won.add(entry.venue.index);
    }
    if(row.signature)finishes.add(entry.deck);
  }
  return {ids,won,finishes,lights,sky:flights(state),city:locatorRecord(state),kingdom:kingdomRecord(state)};
}

function append(state,row,ledger){
  const {id,stake,resultId,winner,finish}=row||{},entry=cityEntry(id);
  const {heat,flight,locator,riding,shadow,soul,battleCity,kingdom}=entry?.venue||{};
  if(locator&&!eligible(ledger.city,locator))return null;
  if(flight&&!readyToFly(ledger.sky,flight.round))return null;
  if(heat&&(state.passage!==heat.signal||!ledger.won.has(outposts[0].index)||
      heat.leg===2&&!ledger.lights.has(finalFor(heat.signal,1))))return null;
  if(!entry || !validStake(entry,stake,state,ledger.kingdom) || !kingdom&&stake>state.stars || !kingdom&&!heat&&!flight&&!locator&&!unlocked(state,entry.venue)
    || (!kingdom&&!flight&&!heat&&!locator&&!riding&&!shadow&&!soul&&!battleCity&&!loadouts.some(([deck])=>deck===entry.deck)&&!ledger.won.has(entry.venue.index))
    || !['opponent','player','draw'].includes(winner) || typeof resultId!=='string'
    || !/^[a-zA-Z0-9._:-]{1,128}$/.test(resultId) || ledger.ids.has(resultId)) return null;
  if(row.signature!==undefined && (winner!=='player' || !Number.isSafeInteger(row.signature) || row.signature<1)) return null;
  const before=state.stars;
  const award=row.signature && !ledger.finishes.has(entry.deck);
  if(finish!==undefined&&(winner!=='player'||(award?finish!==entry.deck:!ledger.finishes.has(finish))))return null;
  ledger.ids.add(resultId);
  const item={id,stake,resultId,winner};
  const replay=flight?ledger.sky.has(flight):heat&&ledger.lights.has(heat);
  if(winner==='player'&&!locator&&!kingdom){
    if(flight)ledger.sky.add(flight);
    else if(heat)ledger.lights.add(heat);
    else if(!riding&&!shadow&&!soul&&!battleCity)ledger.won.add(entry.venue.index);
  }
  if(row.signature)item.signature=row.signature;
  if(finish!==undefined){
    item.finish=finish;
    state.finish=finish;
  }
  state.history.push(item);
  const summary=kingdom?accountKingdomDuel(ledger.kingdom,kingdom,item):locator?accountForDuel(ledger.city,locator,winner):apply(state,entry,stake,winner,replay);
  state.lastGain=winner==='player' ? Math.max(0,state.stars-before) : 0;
  if(!award) return summary;
  ledger.finishes.add(entry.deck);
  state.finish=entry.deck;
  return summary+' Finition obtenue et équipée · '+techniques[entry.deck].finish+'.';
}
export function settle(state,ticket,winner,facts) {
  const entry=cityEntry(ticket?.id);
  if(!canPlay(state,entry,ticket)) return null;
  const count=facts?.[techniques[entry.deck].stat];
  const signature=winner==='player' && facts?.resultId===ticket.resultId && Number.isSafeInteger(count) && count>0 ? count : undefined;
  const ledger=records(state);
  const finish=winner==='player'?(signature&&!ledger.finishes.has(entry.deck)?entry.deck:state.finish):undefined;
  return append(state,{...ticket,winner,signature,finish},ledger);
}

export function ceremonyArchive(state) {
  const copy=freshCircuit(),films=[];
  copy.ascent=state.ascent;
  const ledger=records(copy);
  copy.passage=state.passage;
  copy.discoveries=[...state.discoveries];
  copy.seals=[...state.seals];
  for(const row of state.history){
    const summary=append(copy,row,ledger);
    if(!summary)return [];
    if(row.winner!=='player')continue;
    const {venue,deck}=cityEntry(row.id);
    films.push({venue,deck,summary,round:copy.history.length,stars:copy.stars,gain:copy.lastGain,
      ...(venue.kingdom?{kingdom:{...ledger.kingdom}}:{}),
      ...(venue.locator?{locator:{...ledger.city,pieces:[...ledger.city.pieces]}}:{}),
      badges:valleyVenues.map(v=>ledger.won.has(v.index)),
      finish:copy.finish,legacy:row.finish===undefined,fragments:copy.fragments.length,semi:copy.semi,champion:copy.champion});
  }
  return films.reverse();
}

const circuitLimit=2_000_000;
function fits(text,limit) {
  // All canonical names and ids in a notebook are ASCII. Imported JSON may
  // also contain other strings, so apply the file limit in bytes there too.
  return typeof text==='string' && text.length<=limit &&
    (text.length<=Math.floor(limit/3)||new TextEncoder().encode(text).length<=limit);
}
export const circuitFits=text=>fits(text,circuitLimit);
// Only large notebooks need tuples. Keep passcodes, ids and Deck names as
// text so reordering the menu will never change the meaning of an old row.
function packRow({id,stake,resultId,winner,signature,finish}){
  const row=[id,stake,resultId,winner];
  if(signature!==undefined||finish!==undefined)row.push(signature??null);
  if(finish!==undefined)row.push(finish);
  return row;
}
function unpackRow(row){
  if(!Array.isArray(row)||row.length<4||row.length>6)return null;
  const [id,stake,resultId,winner,signature,finish]=row;
  if(row.length===5&&signature===null)return null;
  return {id,stake,resultId,winner,signature:signature??undefined,finish};
}
export function encodeCircuit(state) {
  const {history,spot,deck,intro,discoveries,finish,practice,trail,dawn,seals,sluice,workshops}=state;
  const data={format:'star-circuit',version:1,history,spot,deck,intro,discoveries,finish,
    practice:practice?.length?practice:undefined,trail,dawn,seals:seals?.length?seals:undefined,sluice,
    workshops:workshops?.length?workshops:undefined,passage:state.passage,
    chains:state.chains?.length?state.chains:undefined,
    construction:state.construction?.length?state.construction:undefined,
    clubWins:state.clubWins?.length?state.clubWins:undefined,
    ascent:state.ascent?.length?state.ascent:undefined,
    sparring:state.sparring?.length?state.sparring:undefined,
    sounding:state.sounding?.length?state.sounding:undefined};
  const text=JSON.stringify(data);
  if(circuitFits(text))return text;
  // Even when too large for another write, keep the full archive available
  // to the player. Never drop rounds to make a notebook fit.
  return JSON.stringify({...data,history:undefined,ledger:history.map(packRow)});
}
export function readCircuit(text) {
  return parseCircuit(text,false);
}
export function readStoredCircuit(text) {
  return parseCircuit(text,true);
}
function parseCircuit(text,local) {
  if(text===null) return freshCircuit();
  try {
    const oversized=!circuitFits(text);
    if(oversized&&(!local||!fits(text,2*circuitLimit)))return null;
    const data=JSON.parse(text);
    const packed=data?.ledger!==undefined;
    // A previous release could store an oversized, uncompressed history.
    // This recovery path is deliberately unavailable for file imports.
    if(packed&&(oversized||data.history!==undefined))return null;
    const rows=packed?data.ledger:data?.history;
    if(data?.format!=='star-circuit'||data.version!==1||!Array.isArray(rows)
      || !data.spot || typeof data.intro!=='boolean'
      || !allLoadouts.some(([id])=>id===data.deck)) return null;
    const {discoveries=[],finish='classic',practice=[],seals=[]}=data;
    if(!validSeals(seals))return null;
    if(!Array.isArray(practice)||practice.length>drills.length||new Set(practice).size!==practice.length
       ||practice.some(id=>!drills.includes(id)))return null;
    if(!validDiscoveries(discoveries))return null;
    const state=freshCircuit();
    if(data.ascent!==undefined){
      if(!data.ascent?.length||!replayAscent(data.ascent))return null;
      state.ascent=data.ascent;
    }
    const ledger=records(state);
    for(const [key,allowed] of [['chains',chainIds],['construction',constructionIds],['clubWins',constructionIds]]){
      const ids=data[key];
      if(ids===undefined)continue;
      if(!Array.isArray(ids)||ids.length>allowed.length||new Set(ids).size!==ids.length||
        ids.some(id=>!allowed.includes(id)))return null;
      if(ids.length)state[key]=ids;
    }
    if(state.clubWins?.some(id=>!state.construction?.includes(id)))return null;
    if(data.workshops!==undefined){
      const ids=data.workshops;
      if(!Array.isArray(ids)||ids.length>drills.length||new Set(ids).size!==ids.length||
        ids.some(id=>!drills.includes(id)))return null;
      if(ids.length)state.workshops=ids;
    }
    if(data.sluice!==undefined){
      if(data.sluice!==true||seals.length!==degrees.length)return null;
      state.sluice=true;
    }
    state.discoveries=discoveries;
    state.seals=seals;
    if(data.passage!==undefined){
      if(!passages.includes(data.passage))return null;
      state.passage=data.passage;
    }
    for(const row of rows) if(!append(state,packed?unpackRow(row):row,ledger)) return null;
    if(state.ascent&&!ledger.city.knockout)return null;
    if(!ledger.won.size&&rematchDecks.some(([id])=>id===data.deck))return null;
    if(data.passage!==undefined&&!ledger.won.has(outposts[0].index))return null;
    if(data.sparring!==undefined){
      const ids=data.sparring;
      if(!Array.isArray(ids)||ids.length>allVenues.length||new Set(ids).size!==ids.length||
        ids.some(i=>!Number.isInteger(i)||!allVenues[i]||!ledger.won.has(i)))return null;
      if(ids.length)state.sparring=ids;
    }
    if(data.sounding!==undefined){
      const ids=data.sounding;
      if(!Array.isArray(ids)||ids.length>valleys.length||new Set(ids).size!==ids.length||
        ids.some(id=>!valleys.some(v=>v.id===id)))return null;
      if(ids.length)state.sounding=ids;
    }
    if(!accessible(data.spot,state.champion)||!hasFinish(state,finish)) return null;
    if(data.trail!==undefined){
      if(!trailIds.includes(data.trail))return null;
      state.trail=data.trail;
    }
    if(data.dawn!==undefined){
      if(data.dawn!==true||!dawnAvailable(state))return null;
      state.dawn=true;
    }
    return {...state,discoveries,practice,seals,finish,intro:data.intro,deck:data.deck,spot:{x:data.spot.x,z:data.spot.z}};
  } catch { return null; }
}

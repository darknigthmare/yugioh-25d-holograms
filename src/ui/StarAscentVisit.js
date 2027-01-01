import { allVenues } from '../content/StarCircuit.js';
import { readyAscent,replayAscent,projectedAttack,onStandby,liftTurn,pairing,liftHeight } from '../content/StarAscent.js';
import { playAttack,playLpLoss,playExplosion,playHarbourSound } from '../audio.js';
import { escapeHtml as esc } from '../security.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';

const who=p=>p.host<0?'Vous':allVenues[p.host].opponent.opponentName;
const amount=n=>n.toLocaleString('fr-FR')+'\u00a0LP';
function elevation(match,observer){
  return `<div class="lift-section" aria-hidden="true">
    <span>84 m</span>${match.seats.map(s=>
      `<i style="--lift:${1-s.lp/4000}" data-selected="${s.seat===observer}"><b>${s.seat||'V'}</b></i>`
    ).join('')}<span>13 m</span></div>`;
}
function meter(seat){
  return `<span class="lift-life"><i style="width:${seat.lp/40}%"></i></span>
    <span class="lift-total">${amount(seat.lp)}　 ${Math.round(84+liftHeight(seat))} m</span>`;
}
const preview=card=>card?`<span class="lift-card"><img src="${card.src}" alt="">
  <span>${esc(card.name)}<b>ATK ${card.atk}</b></span></span>`:'<span class="lift-card"><b>Attaque directe</b></span>';
const text=({hit:h})=>!h?'Réserve épuisée. Le tour passe.':h.attackerDamage?'Retour de '+amount(h.attackerDamage):
  h.defenderDamage?'Dommages de '+amount(h.defenderDamage):'Les deux monstres sont détruits.';

export function ascentVisit({state,show,layer,save,has3D,button,canSeed,reduced}){
  let match,observer=0,cue=0,from;
  const duration=2.26;
  const live=()=>has3D()&&!reduced;
  function choices(){
    const outcome=pairing(match),me=match.seats[0],watch=match.seats[observer];
    const current=outcome?null:me.card;
    const reserve=onStandby(me);
    const actors=match.seats.slice(1).map(s=>{
      const hit=outcome?null:projectedAttack(match,s.seat);
      const note=hit?(hit.attackerDamage?'Risque · −'+hit.attackerDamage+' LP':
        hit.defenderDamage?'Infliger '+hit.defenderDamage+' LP':'Double destruction'):s.lp?'En jeu':'Élimination '+(match.eliminated.indexOf(s.seat)+1);
      return `<article class="lift-entry" data-out="${!s.lp}">
        <button data-city="lift-watch-${s.seat}" aria-pressed="${observer===s.seat}">
          <strong>${s.seat}　${who(s)}</strong>${meter(s)}${preview(s.card)}
        </button>
        ${hit?`<button data-city="lift-strike-${s.seat}" class="primary" aria-label="Attaquer ${who(s)} · ${note}">${note}</button>`:`<span>${note}</span>`}
      </article>`;
    });
    const opponent=outcome&&allVenues[outcome[0]].opponent.opponentName;
    const bracket=outcome&&[match.eliminated,match.seats.map(s=>s.seat).filter(i=>!match.eliminated.includes(i))];
    show('lifts',`<section class="lift-board">
      <header><span><small>Tour de Duel　 /　 Classement</small>
        <h2>${outcome?'Demi-finales':'Les quatre nacelles'}</h2></span>
        ${button('loc-map','Tournoi')}</header>
      <aside class="lift-player"><button data-city="lift-watch-0" aria-pressed="${observer===0}">
        <strong>Vous · Tour ${match.round+2}</strong>${meter(me)}${current?preview(current):''}</button>
        ${reserve&&!outcome?`<small>Relève · ${esc(reserve.name)}</small>`:''}</aside>
      ${elevation(match,observer)}
      <section class="lift-controls">
        ${outcome?`<div class="lift-ranking">
          <small>${match.eliminated.includes(0)?'Première':'Seconde'} demi-finale</small>
          <h2>${opponent}</h2>
          ${bracket.map((pair,i)=>`<p>${i+1}　 ${pair.map(k=>who(match.seats[k])).join('　 /　 ')}</p>`).join('')}
          <nav>${button('loc-go-6','Accéder au sommet','primary')}${button('lift-replay','Revoir les actions')}</nav>
        </div>`:`<div class="lift-intro">
          <b>Choisissez une cible</b>
          <span>${watch.seat?'Vue · '+who(watch):'Les deux premiers à 0 LP s’affrontent en demi-finale.'}</span>
          <details><summary>Règle de l’épreuve</summary>
            <p>Les quatre premiers tours sans attaque sont passés. Chaque nacelle dispose de 4 000 LP et d’un monstre face recto. Une attaque par tour, dans l’ordre des nacelles. Un monstre détruit est remplacé au début du prochain tour de son propriétaire. Entre-temps, la voie est libre pour une attaque directe.</p>
            <p>Le classement détermine les deux affiches. Votre Duel se joue ensuite en TCG strict. Dans l’autre rencontre, le meilleur total de LP se qualifie, puis l’ATK et le numéro de nacelle départagent les égalités.</p>
          </details>
        </div><div class="lift-line">${actors.join('')}</div>`}
      </section>
      </section>`,{match,observer,from});
    from=null;
  }
  function warning(){
    show('lift-warning',`<section class="city-sheet"><h2>Classement en attente</h2>
      <p>Terminez d’abord toute partie en pause. Si une autre fenêtre a modifié le tournoi, rechargez la page pour retrouver sa dernière sauvegarde.</p>
      <nav>${button('loc-map','Retour au tournoi')}</nav></section>`);
  }
  function open(){
    match=replayAscent(state.ascent||[]);
    from=null;
    if(!match||!pairing(match)&&!canSeed())return warning();
    observer=0;
    choices();
  }
  function advance(){
    if(!pairing(match)&&(match.turn||!match.seats[0].card))perform();
    else{
      observer=0;
      choices();
      if(pairing(match))playHarbourSound('bell');
    }
  }
  function perform(index){
    const player=match.seats[match.turn];
    const chosen=player.seat===0&&!!player.card;
    if(chosen&&!canSeed())return warning();
    if(chosen)from=match.seats.map(liftHeight);
    const event=liftTurn(match,index);
    if(!event)return;
    if(chosen){
      (state.ascent??=[]).push(index);
      save();
    }
    const {attacker,defender,hit}=event;
    const target=match.seats[event.target];
    const end=!!pairing(match),again=!end&&!!(match.turn||!match.seats[0].card);
    const title=target?who(player)+' → '+who(target):who(player);
    const action=again?'Suite':end?'Voir les affiches':'À vous';
    const caption=`<section class="lift-foot">
        <small>${title}</small>
        ${!has3D()?`<div class="lift-flat">${preview(attacker)}${target?preview(defender):''}</div>`:''}
        <p>${text(event)}${target?' · '+amount(player.lp)+' / '+amount(target.lp):''}</p>
        <nav>${button('lift-next',action,'primary')}${again?button('lift-fast','Passer les animations'):''}${button('loc-map','Tournoi')}</nav>
        ${live()?`<progress value="0" max="${duration}" aria-label="Action en cours"></progress>`:''}
      </section>`;
    if(hit){
      const take={attacker,defender,slots:[2,defender?2:-1],removed:[hit.attackerDestroyed,hit.defenderDestroyed],
        life:[player.lp,target.lp],side:'player',replay:!reduced};
      cue=live()?1:0;
      show('lift-hit',caption,{locator:{tower:true},attackingHost:player.host,index:target.host,take,hit});
      if(!cue)playAttack(-.4,.4,resolveHologramMonsterProfile(attacker).attack);
    }else{
      cue=0;
      show('lift-pass',caption);
    }
  }
  function tick(view,focus,t){
    if(!live()||!['lift-hit','lift-pass'].includes(view))return;
    if(cue===1&&t>=.4){
      cue=2;
      playAttack(-.4,.4,resolveHologramMonsterProfile(focus.take.attacker).attack);
    }
    if(cue===2&&t>=1.08){
      cue=0;
      if(focus.hit.defenderDestroyed||focus.hit.attackerDestroyed)playExplosion(.35,true);
      if(focus.hit.attackerDamage||focus.hit.defenderDamage)playLpLoss(focus.hit.attackerDamage?-.3:.3);
    }
    const bar=layer.querySelector('progress');
    if(bar)bar.value=t;
    if(t>=duration)advance();
  }
  function record(){
    const log=[],round=readyAscent();
    for(const choice of state.ascent){
      do{
        const event=liftTurn(round,choice),a=round.seats[event.turn],b=round.seats[event.target];
        log.push(`<li>${who(a)}${b?' → '+who(b):''} · ${text(event)}</li>`);
      }while(!pairing(round)&&(round.turn||!round.seats[0].card));
    }
    show('lift-record',`<section class="city-sheet"><small>Tour de Duel · Classement</small>
      <h2>Actions des nacelles</h2><ol>${log.join('')}</ol>
      <nav>${button('lift-open','Affiches','primary')}${button('loc-map','Tournoi')}</nav></section>`);
  }
  function command(id,view){
    if(!id?.startsWith('lift-'))return false;
    if(id==='lift-open')open();
    else if(view==='lifts'&&id==='lift-replay'&&pairing(match))record();
    else if(view==='lifts'&&/^lift-watch-[0-3]$/.test(id)){
      observer=Number(id.at(-1));choices();
    }else if(view==='lifts'&&/^lift-strike-[1-3]$/.test(id)&&!match.turn)perform(Number(id.at(-1)));
    else if(view==='lift-hit'||view==='lift-pass'){
      if(id==='lift-next')advance();
      else if(id==='lift-fast')open();
    }
    return true;
  }
  return {command,tick};
}

import { attackReadout, monsterSlot } from './BoardAttackDrag.js';
import { liveCombat } from './CampaignCombat.js';

// A preview, not a claim that a defender can be attacked. The core can
// narrow or change the target list after declaration costs or on a replay.
// Keep the physical left-to-right order even in the opponent's mirrored row.
export function battleTargets(board, direct) {
  const targets = [...board.querySelectorAll('.card-zone.can-target')]
    .filter(zone => zone.dataset.directTarget !== 'true' && zone.dataset.side === 'opponent')
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  // Five empty red slots are shortcuts for the same single direct attack.
  if (direct && !direct.hidden && !direct.disabled) targets.push(direct);
  return targets;
}

export function battleAimLabel(game, source, target) {
  const readout = attackReadout(game, source, target);
  if (!readout) return null;
  if (target.id === 'btn-attack-direct') return { name: 'LP adverses', readout };
  const slot = monsterSlot(target);
  const card = game.getMonsterEntry('opponent', slot)?.card;
  if (!card) return null;
  const position = (slot.zoneType === 'extra' ? 'Extra ' : 'Zone ') + (slot.zoneIndex + 1);
  const name = card.isSetFaceDown ? position : position + ' · ' + card.name;
  return { name, readout };
}

// All declarations use the very same zone/button listeners as a tap on the
// field. No attack, hidden identity lookup or payment is performed here.
export function bindBattleTargeting({ board, currentGame, blocked, cancel, stadium }) {
  const doc = board.ownerDocument;
  const field = doc.getElementById('parallax-container');
  const direct = doc.getElementById('btn-attack-direct');
  const bar = doc.createElement('section');
  bar.hidden = true;
  bar.className = 'battle-aim';
  bar.setAttribute('aria-label', 'Choisir la cible de l’attaque');
  field.after(bar);
  let aim;

  function add(tag, name, parent = bar) {
    const element = doc.createElement(tag);
    element.className = 'battle-aim-' + name;
    parent.appendChild(element);
    return element;
  }
  function button(name, caption, label, action) {
    const control = add('button', name);
    control.type = 'button';
    control.textContent = caption;
    control.title = label;
    control.setAttribute('aria-label', label);
    control.addEventListener('click', () => {
      if (aim && !blocked()) action();
    });
    return control;
  }
  bar.addEventListener('click', e => e.stopPropagation());
  const prev = button('prev', '‹', 'Cible précédente', () => step(-1));
  const summary = add('div', 'summary');
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-atomic', 'true');
  const title = add('span', 'target', summary);
  const stats = add('strong', 'stats', summary);
  const next = button('next', '›', 'Cible suivante', () => step(1));
  const attack = button('attack', 'ATTAQUER', 'Déclarer l’attaque', submit);
  button('cancel', '×', 'Annuler le choix de l’attaquant', reset);
  const street = stadium && button('street','ARÈNE','Viser dans le lieu du Duel',openStreet);
  if(street)street.hidden=true;
  let aiming;

  function clear() {
    if (!aim) return;
    aiming?.abort();
    aiming=null;
    aim.target?.classList.remove('battle-aimed');
    aim = null;
    bar.hidden = true;
    title.textContent = title.title = stats.textContent = '';
    attack.removeAttribute('aria-label');
  }

  function reveal(element) {
    if (element === direct) element.scrollIntoView({ behavior: 'instant', block: 'nearest' });
    else if (field.classList.contains('board-pan-mode')) {
      const area = field.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      field.scrollBy({ left: (rect.left + rect.right - area.left - area.right) / 2,
        top: (rect.top + rect.bottom - area.top - area.bottom) / 2, behavior: 'instant' });
    }
  }

  function reset() {
    const source = aim?.source;
    clear();
    cancel();
    if (source?.isConnected) {
      source.focus({ preventScroll: true });
      reveal(source);
    }
  }

  function current() {
    if (!aim || blocked()) return false;
    const { game, source, turn, uid } = aim;
    if (game !== currentGame() || game.turnCount !== turn || game.currentTurn !== 'player'
      || game.currentPhase !== 'battle' || game.winner || game.nativeError || game._duelEnded
      || game.isResolvingAction || !source.classList.contains('attacker-active')
      || game.getMonsterEntry('player', monsterSlot(source))?.card?.uid !== uid
      || game.hasMonsterAttacked?.(monsterSlot(source))) {
      clear();
      cancel();
      return false;
    }
    return true;
  }

  function select(target, move = false) {
    if (!current() || !aim.targets.includes(target)) return;
    const label = battleAimLabel(aim.game, aim.source, target);
    if (!label) return reset();
    aim.target?.classList.remove('battle-aimed');
    aim.target = target;
    aim.defender = target === direct ? null : aim.game.getMonsterEntry('opponent', monsterSlot(target)).card;
    target.classList.add('battle-aimed');
    const n = aim.targets.length;
    const prefix = n > 1 ? (aim.targets.indexOf(target) + 1) + '/' + n + ' · ' : '';
    title.textContent = prefix + label.name;
    title.title = label.name;
    stats.textContent = label.readout;
    attack.setAttribute('aria-label', 'Attaquer · ' + label.name + ' · ' + label.readout);
    prev.hidden = next.hidden = n < 2;
    if(street)street.hidden=!(aim.game.engine==='ocgcore-wasm'&&stadium.available());
    bar.hidden = false;
    if (move) reveal(target);
  }

  function step(direction) {
    if (!current()) return;
    const { targets, target } = aim;
    select(targets[(targets.indexOf(target) + direction + targets.length) % targets.length], true);
  }

  function validDefender() {
    if (!current()) return false;
    const { game, target, defender, uid } = aim;
    // Never turn a vanished defender into a direct attack or submit against
    // a replacement in the same slot. Compare references, never private UIDs.
    if (!battleTargets(board, direct).includes(target)
      || (target === direct ? direct.dataset.attacker !== String(uid)
        || game.engine==='ocgcore-wasm'&&!game.getAvailableActions('player').directAttackCardUids.includes(uid)
        : game.getMonsterEntry('opponent', monsterSlot(target))?.card !== defender)){
      reset();
      return false;
    }
    return true;
  }

  function submit() {
    if(validDefender())aim.target.click();
  }

  function openStreet(){
    if(street.hidden||!validDefender())return;
    const now=aim;
    const {game,targets,source,uid}=now;
    const choices=targets.map(hit=>{
      const ref=hit===direct?null:monsterSlot(hit);
      return {hit,ref,original:ref&&game.getMonsterEntry('opponent',ref)?.card};
    });
    aiming?.abort();
    const cancellation=new AbortController();
    aiming=cancellation;
    function lens(index){
      if(now!==aim||cancellation.signal.aborted||!validDefender()||!choices[index])return;
      const {hit,ref,original}=choices[index];
      if(!game.getAvailableActions('player').attackCardUids.includes(uid)
        ||!battleTargets(board,direct).includes(hit)
        || (ref?game.getMonsterEntry('opponent',ref)?.card!==original:
          direct.dataset.attacker!==String(uid)||!game.getAvailableActions('player').directAttackCardUids.includes(uid))){
        reset();
        return;
      }
      select(hit);
      if(now!==aim||aim.target!==hit)return;
      return liveCombat(game,monsterSlot(source),ref,stats.textContent);
    }
    stadium.choose({index:targets.indexOf(aim.target),count:targets.length,lens,signal:cancellation.signal,
      declare:index=>{
        if(!lens(index))return;
        cancellation.abort();
        submit();
      }});
  }

  function refresh() {
    const game = currentGame();
    const source = board.querySelector('.attacker-active');
    const targets = battleTargets(board, direct);
    const uid = source && game?.getMonsterEntry('player', monsterSlot(source))?.card?.uid;
    if (uid == null || !targets.length || blocked()) return clear();
    const same = aim?.source === source && aim.game === game && aim.uid === uid && aim.turn === game.turnCount;
    const previous = same && aim.target;
    clear();
    aim = { game, turn: game.turnCount, uid, source, targets };
    select(targets.includes(previous) ? previous : targets[0], !same);
  }

  function follow(event) {
    if (!aim || blocked() || aiming&&!aiming.signal.aborted&&stadium?.active()) return;
    const target = event.target.closest('.can-target, #btn-attack-direct');
    if (target && target !== aim.target && aim.targets.includes(target)) select(target);
  }
  doc.addEventListener('focusin', follow);
  doc.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') follow(event);
  });
  doc.addEventListener('keydown', event => {
    if (!aim || blocked() || event.altKey || event.ctrlKey || event.metaKey
      || event.target.closest('input, select, textarea, [contenteditable], [role="dialog"]')) return;
    const key = event.key;
    const escape = key === 'Escape';
    const onBar = bar.contains(event.target);
    if (!escape && !onBar && event.target !== doc.body && event.target !== direct
      && !board.contains(event.target) && event.target !== field) return;
    if (!escape && !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (escape) return reset();
    if (key === 'Home' || key === 'End') select(aim.targets.at(key === 'Home' ? 0 : -1), true);
    else step(key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 1);
    // Leave Enter/Space to the native button. No second copy of the attack
    // handler, no automatic confirmation after moving to another defender.
    if (aim && (!onBar || event.target !== attack)) attack.focus({ preventScroll: true });
  }, true);

  return { clear, refresh };
}

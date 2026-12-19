import { bindBoardDrag, boardDropTarget } from './BoardDrag.js';

const SOURCE = '.card-zone.attack-drag-source';
const TARGET = '.card-zone.can-target, #btn-attack-direct:not([hidden]):enabled';

export function monsterSlot(element) {
  return { zoneType: element.dataset.zoneType === 'extra-monster' ? 'extra' : 'main',
    zoneIndex: Number(element.dataset.index) };
}

// Only the battle command can authorize a drag. No reading card names or
// pictures on the opponent's side, including when the defender is face down.
export function attackSource(game, zone, actions) {
  if (!game || game.currentTurn !== 'player' || game.currentPhase !== 'battle'
    || game.isResolvingAction || game._duelEnded || game.winner || game.nativeError
    || zone?.dataset.side !== 'player' || !['monster', 'extra-monster'].includes(zone.dataset.zoneType)) return null;
  const card = game.getMonsterEntry?.('player', monsterSlot(zone))?.card;
  if (card?.uid == null || card.isSetFaceDown) return null;
  const offered = (actions ?? game.getAvailableActions?.('player'))?.attackCardUids;
  return Array.isArray(offered) && offered.includes(card.uid) ? card.uid : null;
}

export function markAttackSources(board, game, actions) {
  for (const zone of board.querySelectorAll('.player-m-zone, .extra-m-zone')) {
    zone.classList.toggle('attack-drag-source', attackSource(game, zone, actions) !== null);
  }
}

export function dropTarget(doc, x, y) {
  return boardDropTarget(doc, x, y, TARGET, '.card-zone.can-target');
}

// Compare public battle stats only. No prediction about damage, responses,
// piercing or redirection. Never consult the front of a concealed monster.
export function attackReadout(game, zone, hit) {
  const source = game.getMonsterEntry('player', monsterSlot(zone))?.card;
  if (!source || source.isSetFaceDown || !hit) return '';
  const stat = (name, value) => name + ' ' + (Number.isInteger(value) && value >= 0 ? value : '?');
  const start = stat('ATK', source.currentAtk ?? source.atk);
  if (hit.id === 'btn-attack-direct' || hit.dataset.directTarget === 'true') return start + ' → Attaque directe';
  const target = game.getMonsterEntry('opponent', monsterSlot(hit))?.card;
  if (!target) return '';
  if (target.isSetFaceDown) return start + ' → Carte face cachée';
  const opposing = target.position === 'defense'
    ? stat('DEF', target.currentDef ?? target.def) : stat('ATK', target.currentAtk ?? target.atk);
  return start + ' → ' + opposing;
}

function arrow(doc) {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'attack-guide');
  const path = doc.createElementNS(svg.namespaceURI, 'path');
  const tip = doc.createElementNS(svg.namespaceURI, 'path');
  tip.setAttribute('d', 'M -17 -8 L 0 0 L -17 8 L -12 0 Z');
  svg.append(path, tip);
  const readout = doc.createElement('output');
  readout.className = 'attack-readout';
  readout.hidden = true;
  doc.body.append(svg, readout);
  return {
    move(zone, x, y, hit, game) {
      const label = attackReadout(game, zone, hit);
      const r = zone.getBoundingClientRect();
      const sx = r.left + r.width / 2, sy = r.top + r.height / 2;
      const dx = x - sx, dy = y - sy;
      const bend = Math.min(66, Math.hypot(dx, dy) * .19);
      const cx = sx + dx / 2, cy = sy + dy / 2 - bend;
      svg.classList.toggle('aimed', Boolean(hit));
      if (readout.textContent !== label) readout.textContent = label;
      readout.hidden = !label;
      if (label) {
        const { innerWidth, innerHeight } = doc.defaultView;
        const half = readout.offsetWidth / 2;
        readout.style.left = Math.max(half + 7, Math.min(innerWidth - half - 7, x)) + 'px';
        readout.style.top = Math.max(5, Math.min(innerHeight - 45, y < 90 ? y + 47 : y - 84)) + 'px';
      }
      path.setAttribute('d', `M ${sx} ${sy} Q ${cx} ${cy} ${x} ${y}`);
      tip.setAttribute('transform', `translate(${x} ${y}) rotate(${Math.atan2(y - cy, x - cx) * 180 / Math.PI})`);
    },
    remove() { svg.remove(); readout.remove(); }
  };
}

export function bindAttackDrag(options) {
  return bindBoardDrag({ ...options, source: SOURCE, authorize: attackSource,
    dropTarget, guide: arrow, highlight: 'attack-drop',
    selected: zone => zone.classList.contains('attacker-active') });
}

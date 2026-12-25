import { bindBoardDrag, boardDropTarget } from './BoardDrag.js';

const TARGET = '.card-zone.active-zone[data-side="player"]:not([data-zone-locked="true"])';

export function handDragSource(game, source) {
  if (source?.dataset.cardVisible !== 'true' || !source.dataset.uid
    || !source.classList.contains('hand-drag-source') || !game || game.currentTurn !== 'player'
    || !['main1', 'main2'].includes(game.currentPhase) || game.isResolvingAction
    || game.pendingSummon || game.pendingExtraSummon || game.isDiscarding
    || game.nativeError || game._duelEnded || game.winner) return null;
  return game.playerHand.find(card => String(card.uid) === source.dataset.uid)?.uid ?? null;
}

export function handDropTarget(doc, x, y) {
  const hit = boardDropTarget(doc, x, y, TARGET);
  if (!hit || !/^[0-4]$/.test(hit.dataset.index)) return null;
  const { zoneType, index } = hit.dataset;
  return zoneType === 'monster' || zoneType === 'spell' || (zoneType === 'field' && index === '0') ? hit : null;
}

export function handPlacementLabel(hit, monster) {
  if (!hit) return 'Glissez sur une zone éclairée';
  const { zoneType, index } = hit.dataset;
  if (zoneType === 'field') return 'Zone Terrain';
  if (zoneType === 'spell' && monster) return index === '0' ? 'Échelle gauche' : 'Échelle droite';
  return (zoneType === 'monster' ? 'Monstre' : 'Magie / Piège') + ' · ' + (Number(index) + 1);
}

// Reuse only the visible front in the human's hand, never the destination,
// an opponent's card, or hidden metadata. The preview cannot intercept input.
function handGuide(doc, source) {
  const preview = doc.createElement('div');
  preview.className = 'placement-guide';
  preview.inert = true;
  preview.setAttribute('aria-hidden', 'true');
  const caption = doc.createElement('span');
  preview.append(source.querySelector('.card-front').cloneNode(true), caption);
  doc.body.append(preview);
  return {
    move(zone, x, y, hit) {
      const label = handPlacementLabel(hit, zone.dataset.cardType === 'monster');
      if (caption.textContent !== label) caption.textContent = label;
      preview.classList.toggle('aimed', Boolean(hit));
      const { innerWidth, innerHeight } = doc.defaultView;
      const left = Math.max(6, Math.min(innerWidth - preview.offsetWidth - 6, x - preview.offsetWidth / 2));
      const top = Math.max(6, Math.min(innerHeight - preview.offsetHeight - 6,
        y < preview.offsetHeight + 34 ? y + 25 : y - preview.offsetHeight - 25));
      preview.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    },
    remove() { preview.remove(); }
  };
}

export function bindHandDrag(options) {
  return bindBoardDrag({ ...options, source: '.card-entity.hand-drag-source',
    authorize: handDragSource, dropTarget: handDropTarget, guide: handGuide, highlight: 'drag-over',
    selected: source => source.classList.contains('selected-hand-card'),
    // Leave the horizontal swipe free to inspect a long hand on mobile.
    acceptsMove: (e, origin) => e.pointerType !== 'touch'
      || Math.abs(e.clientX - origin.x) <= Math.abs(e.clientY - origin.y) });
}

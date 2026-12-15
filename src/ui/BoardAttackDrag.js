const SOURCE = '.card-zone.attack-drag-source';
const TARGET = '.card-zone.can-target, #btn-attack-direct:not([hidden]):enabled';
const distance = (event, origin) => Math.hypot(event.clientX - origin.x, event.clientY - origin.y);
const inside = (rect, x, y) => rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right
  && y >= rect.top && y <= rect.bottom;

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

// A single unambiguous hit can be forwarded when the CSS3D plane rather
// than the actual card receives the browser's hit test.
export function dropTarget(doc, x, y) {
  const hit = doc.elementFromPoint(x, y);
  const exact = hit?.closest(TARGET);
  if (exact) return exact;
  if (!hit?.closest('#parallax-container, #duel-board') || hit.closest('.card-zone, button, [role="dialog"]')) return null;
  const matches = [...doc.querySelectorAll('.card-zone.can-target')]
    .filter(zone => inside(zone.getBoundingClientRect(), x, y));
  return matches.length === 1 ? matches[0] : null;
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
    move(zone, x, y, hit, label) {
      const r = zone.getBoundingClientRect();
      const sx = r.left + r.width / 2, sy = r.top + r.height / 2;
      const dx = x - sx, dy = y - sy;
      const bend = Math.min(66, Math.hypot(dx, dy) * .19);
      const cx = sx + dx / 2, cy = sy + dy / 2 - bend;
      svg.classList.toggle('aimed', hit);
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

// Bind once to the board's lifetime. Ordinary taps and keyboard choices
// stay with their original handlers. A drag never submits a native response
// itself: the existing button/zone performs all final checks and costs.
export function bindAttackDrag({ board, currentGame, begin, end, blocked }) {
  const doc = board.ownerDocument, win = doc.defaultView;
  const field = doc.getElementById('parallax-container');
  let drag, suppressClick = false, scrollFrame;
  const valid = () => drag && !blocked() && currentGame() === drag.game && drag.zone.isConnected
    && drag.game.turnCount === drag.turn && attackSource(drag.game, drag.zone) === drag.uid;
  const aim = () => {
    const { x, y, zone, guide } = drag;
    const hit = dropTarget(doc, x, y);
    if (hit !== drag.hit) {
      drag.hit?.classList.remove('attack-drop');
      drag.hit = hit;
      hit?.classList.add('attack-drop');
    }
    guide.move(zone, x, y, Boolean(hit), attackReadout(drag.game, zone, hit));
    return hit;
  };
  function scroll() {
    scrollFrame = null;
    if (!drag?.guide || !field?.classList.contains('board-pan-mode')) return;
    const r = field.getBoundingClientRect();
    if (!inside(r, drag.x, drag.y)) return;
    const step = (pos, low, high) => pos < low + 32 ? -7 : pos > high - 32 ? 7 : 0;
    const x = field.scrollLeft, y = field.scrollTop;
    field.scrollBy(step(drag.x, r.left, r.right), step(drag.y, r.top, r.bottom));
    if (x === field.scrollLeft && y === field.scrollTop) return;
    aim();
    scrollFrame = win.requestAnimationFrame(scroll);
  }
  function finish(hit = null) {
    if (!drag) return;
    const { zone, id, guide } = drag;
    drag.hit?.classList.remove('attack-drop');
    drag = null;
    if (!guide) return;
    suppressClick = true;
    if (scrollFrame != null) win.cancelAnimationFrame(scrollFrame);
    scrollFrame = null;
    guide.remove();
    if (zone.hasPointerCapture(id)) zone.releasePointerCapture(id);
    if (hit) hit.click();
    else end();
  }
  const cancel = () => finish();
  doc.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (drag) { cancel(); return; }
    if (!event.isPrimary || event.button !== 0 || blocked()) return;
    const zone = event.target.closest(SOURCE);
    if (!zone || !board.contains(zone)) return;
    const game = currentGame();
    const uid = attackSource(game, zone);
    if (uid == null) return;
    drag = { zone, uid, game, turn: game.turnCount, id: event.pointerId, x: event.clientX, y: event.clientY };
  }, true);
  doc.addEventListener('dragstart', e => { if (drag && drag.zone.contains(e.target)) e.preventDefault(); }, true);
  doc.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.guide) {
      if (distance(e, drag) < 9) return;
      if (!valid()) return cancel();
      try { drag.zone.setPointerCapture(e.pointerId); } catch { return cancel(); }
      begin(drag.zone);
      drag.guide = arrow(doc);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    aim();
    if (scrollFrame == null) scrollFrame = win.requestAnimationFrame(scroll);
  }, true);
  doc.addEventListener('pointerup', e => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.guide || !valid() || !drag.zone.classList.contains('attacker-active')) return cancel();
    drag.x = e.clientX;
    drag.y = e.clientY;
    finish(aim());
  }, true);
  doc.addEventListener('pointercancel', e => { if (e.pointerId === drag?.id) cancel(); }, true);
  // Touch implicitly captures the card image. Its lostpointercapture is
  // expected when the enclosing zone takes over after the drag threshold.
  doc.addEventListener('lostpointercapture', e => {
    if (e.pointerId === drag?.id && e.target === drag.zone) cancel();
  }, true);
  win.addEventListener('blur', cancel);
  doc.addEventListener('visibilitychange', cancel);
  doc.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); }, true);
  doc.addEventListener('click', e => {
    if (!suppressClick || e.detail === 0) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return cancel;
}

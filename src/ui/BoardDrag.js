const distance = (event, origin) => Math.hypot(event.clientX - origin.x, event.clientY - origin.y);
const inside = (rect, x, y) => rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right
  && y >= rect.top && y <= rect.bottom;

// A single unambiguous hit can be forwarded when the CSS3D plane rather
// than the actual card receives the browser's hit test.
export function boardDropTarget(doc, x, y, selector, fallback = selector) {
  const hit = doc.elementFromPoint(x, y);
  const exact = hit?.closest(selector);
  if (exact) return exact;
  if (!hit?.closest('#parallax-container, #duel-board') || hit.closest('.card-zone, button, [role="dialog"]')) return null;
  const matches = [...doc.querySelectorAll(fallback)]
    .filter(zone => inside(zone.getBoundingClientRect(), x, y));
  return matches.length === 1 ? matches[0] : null;
}

// Bind once to the board's lifetime. Ordinary taps and keyboard choices
// stay with their original handlers. A drag never submits a native response
// itself: the existing button/zone performs all final checks and costs.
export function bindBoardDrag({ board, currentGame, begin, end, blocked, source, authorize,
  dropTarget, guide, highlight, selected, acceptsMove }) {
  const doc = board.ownerDocument, win = doc.defaultView;
  const field = doc.getElementById('parallax-container');
  let drag, suppressClick = false, scrollFrame;
  const valid = () => drag && !blocked() && currentGame() === drag.game && drag.zone.isConnected
    && drag.game.turnCount === drag.turn && drag.game.currentPhase === drag.phase
    && authorize(drag.game, drag.zone) === drag.uid;
  const aim = () => {
    const { x, y, zone } = drag;
    const hit = dropTarget(doc, x, y);
    if (hit !== drag.hit) {
      drag.hit?.classList.remove(highlight);
      drag.hit = hit;
      hit?.classList.add(highlight);
    }
    drag.guide.move(zone, x, y, hit, drag.game);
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
    drag.hit?.classList.remove(highlight);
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
    const zone = event.target.closest(source);
    if (!zone || !board.contains(zone)) return;
    const game = currentGame();
    const uid = authorize(game, zone);
    if (uid == null) return;
    drag = { zone, uid, game, turn: game.turnCount, phase: game.currentPhase, id: event.pointerId, x: event.clientX, y: event.clientY };
  }, true);
  doc.addEventListener('dragstart', e => { if (drag && drag.zone.contains(e.target)) e.preventDefault(); }, true);
  doc.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.guide) {
      if (distance(e, drag) < 9) return;
      if ((acceptsMove && !acceptsMove(e, drag)) || !valid()) return cancel();
      try { drag.zone.setPointerCapture(e.pointerId); } catch { return cancel(); }
      begin(drag.zone, drag.uid);
      drag.guide = guide(doc, drag.zone);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    aim();
    if (scrollFrame == null) scrollFrame = win.requestAnimationFrame(scroll);
  }, true);
  doc.addEventListener('pointerup', e => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.guide || !valid() || !selected(drag.zone)) return cancel();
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

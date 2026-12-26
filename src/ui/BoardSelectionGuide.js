// Fixed screen-space elements stay upright when the CSS3D camera tilts the
// field. Use the actual zone projection instead of assuming a board scale.
const gap = 8;
const inside = (a, frame) => a.left >= frame.left && a.right <= frame.right
  && a.top >= frame.top && a.bottom <= frame.bottom;
const intersects = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
const centerX = rect => (rect.left + rect.right) / 2;
const centerY = rect => (rect.top + rect.bottom) / 2;
const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

// If no side is safe the original confirmation in the dock stays available.
export function boardConfirmationBox(frame, target, obstacles, width, height) {
  if (!target || !width || !height || !inside(box(centerX(target), centerY(target), 0, 0), frame)) return null;
  const x = clamp(centerX(target) - width / 2, frame.left, frame.right - width);
  const y = clamp(centerY(target) - height / 2, frame.top, frame.bottom - height);
  return [
    box(x, target.top - gap - height, width, height),
    box(x, target.bottom + gap, width, height),
    box(target.left - gap - width, y, width, height),
    box(target.right + gap, y, width, height)
  ].find(r => inside(r, frame) && !obstacles.some(rect => intersects(r, rect))) ?? null;
}

function position(node, rect) {
  const hidden = !rect;
  if (node.hidden !== hidden) node.hidden = hidden;
  if (hidden) return;
  const transform = 'translate3d(' + Math.round(rect.left) + 'px,' + Math.round(rect.top) + 'px,0)';
  if (node.style.transform !== transform) node.style.transform = transform;
}

// The real renderer resets the scroll origin to align its two canvases.
// On returning to the panned phone view, restore the selected slot once.
// Restrict movement to the board so the hand and the dock do not scroll.
export function centerBoardTarget(field, element) {
  if (!field?.classList.contains('board-pan-mode') || !element?.isConnected) return;
  const frame = field.getBoundingClientRect();
  const zone = element.getBoundingClientRect();
  field.scrollLeft += centerX(zone) - centerX(frame);
  field.scrollTop += centerY(zone) - centerY(frame);
}

export function showBoardSelection({ host, targets, placement, selected, confirm, labelFor }) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const field = doc.getElementById('parallax-container');
  if (!field || !win?.requestAnimationFrame) return null;
  const zones = targets.filter(t => t.element.closest('.card-zone') && t.boardRef && !t.pile);
  const last = [...selected].at(-1);
  const anchor = !confirm.disabled && zones.find(t => String(t.value) === last);
  const badges = [];
  for (const zone of zones) {
    // All numbers come from a public zone or an explicitly offered cost.
    // Avoid reading the face of a concealed card, even for its Level.
    const text = placement ? labelFor(zone).replace(/^Adv\. /, '') : zone.weights?.join(' / ');
    if (!text) continue;
    const node = doc.createElement('span');
    node.className = 'board-zone-marker';
    node.textContent = text;
    node.setAttribute('aria-hidden', 'true');
    node.dataset.selected = String(selected.has(String(zone.value)));
    node.dataset.paymentReady = zone.element.getAttribute('data-payment-ready') ?? 'false';
    node.dataset.unavailable = zone.element.getAttribute('aria-disabled') ?? 'false';
    badges.push({ zone, node });
  }
  if (!badges.length && !anchor) return null;
  const layer = doc.createElement('div');
  layer.className = 'board-selection-guide';
  for (const badge of badges) layer.appendChild(badge.node);
  let action;
  if (anchor) {
    action = doc.createElement('button');
    action.className = 'board-direct-confirm';
    action.type = 'button';
    action.textContent = '✓ Confirmer';
    action.setAttribute('aria-label', selected.size > 1
      ? 'Confirmer les ' + selected.size + ' choix' : 'Confirmer · ' + labelFor(anchor));
    action.setAttribute('aria-describedby', 'board-decision-status');
    action.addEventListener('click', event => {
      event.stopPropagation();
      if (layer.isConnected && !action.hidden && anchor.element.isConnected && !confirm.disabled
        && !host.closest('[inert]') && !doc.body.classList.contains('modal-open') && host.contains(confirm)) confirm.click();
    });
    layer.appendChild(action);
  }
  doc.body.appendChild(layer);
  let frameId;
  const clear = () => {
    win.cancelAnimationFrame(frameId);
    layer.remove();
  };
  const paint = () => {
    if (!host.isConnected || !field.isConnected || !layer.isConnected) { clear(); return; }
    const bounds = field.getBoundingClientRect();
    const frame = {
      left: Math.max(0, bounds.left) + 3, top: Math.max(0, bounds.top) + 3,
      right: Math.min(win.innerWidth, bounds.left + field.clientWidth) - 3,
      bottom: Math.min(win.innerHeight, bounds.top + field.clientHeight) - 3
    };
    const rects = new Map(targets.map(t => [t, t.element.getBoundingClientRect()]));
    const controls = [host, field.querySelector('.real-duel-camera-controls')]
      .filter(Boolean).map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
    const reserved = [...controls];
    // Measure in one pass, then write. Visibility preserves intrinsic sizes
    // while a target is clipped by a scrolling phone or a camera transition.
    const locations = badges.map(({ zone, node }) => {
      const r = rects.get(zone);
      const w = node.offsetWidth, h = node.offsetHeight;
      const mark = box(centerX(r) - w / 2, centerY(r) - h / 2, w, h);
      if (!r.width || !r.height || !inside(mark, frame) || reserved.some(o => intersects(mark, o))) return null;
      reserved.push(mark);
      return mark;
    });
    const target = rects.get(anchor);
    const actionBox = target?.width && target.height && !controls.some(r => intersects(r, target))
      && boardConfirmationBox(frame, target,
        [...reserved, ...rects.values()], action.offsetWidth, action.offsetHeight);
    badges.forEach(({ node }, i) => position(node, locations[i]));
    if (action) position(action, actionBox);
    frameId = win.requestAnimationFrame(paint);
  };
  paint();
  return clear;
}

import { nativeBoardTargetSelector } from './NativeDuelBoardInteractionModel.js';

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

function fieldFrame(field, win) {
  const bounds = field.getBoundingClientRect();
  return {
    left: Math.max(0, bounds.left) + 3, top: Math.max(0, bounds.top) + 3,
    right: Math.min(win.innerWidth, bounds.left + field.clientWidth) - 3,
    bottom: Math.min(win.innerHeight, bounds.top + field.clientHeight) - 3
  };
}

function position(node, rect) {
  const hidden = !rect;
  if (node.hidden !== hidden) node.hidden = hidden;
  if (hidden) return;
  const transform = 'translate3d(' + Math.round(rect.left) + 'px,' + Math.round(rect.top) + 'px,0)';
  if (node.style.transform !== transform) node.style.transform = transform;
}

// On the short portrait field the page, not the board, can be scrolled.
// Make room for a pending decision once, without chasing the user's swipe.
export function revealOverview(field, host, trayHeight=0) {
  if (!field?.classList.contains('board-overview') || !host?.isConnected || host.classList.contains('hidden')) return;
  const doc = field.ownerDocument, win=doc.defaultView;
  if (!win?.scrollBy || doc.querySelector('#player-hand .board-decision-target') ||
      !field.querySelector('.board-decision-target')) return;
  const frame=field.getBoundingClientRect(),dock=host.getBoundingClientRect();
  if (!frame.height || !dock.height || dock.top<=0) return;
  const overlap=frame.bottom + (trayHeight ? trayHeight+12 : 4) - dock.top;
  if (frame.top<0 || overlap>0) win.scrollBy({top:Math.ceil(Math.min(frame.top,overlap)),behavior:'instant'});
}

export function materialShelf(frame, dock, w, h) {
  if (!w || !h || !dock?.height || w>frame.right-frame.left) return null;
  const top=frame.bottom+7;
  if (top+h+3>dock.top) return null;
  return box(centerX(frame)-w/2,top,w,h);
}

// The real renderer resets the scroll origin to align its two canvases.
// On returning to the panned phone view, restore the selected slot once.
// Restoring the previous page scroll can put the board entirely above
// the viewport. Bring it back only for a restored or opened Xyz stack.
export function centerBoardTarget(field, element, leaveRoomForStack = false) {
  if (!field?.classList.contains('board-pan-mode') || !element?.isConnected) return;
  let frame = field.getBoundingClientRect();
  const dock = leaveRoomForStack && field.ownerDocument?.getElementById('board-decision-prompt')?.getBoundingClientRect();
  // On short phones the board can fit the viewport while its lower third
  // is covered by the dock, leaving no room for the open material tray.
  if (leaveRoomForStack && (frame.top < 0 || frame.bottom > field.ownerDocument?.defaultView?.innerHeight
      || (frame.top > 0 && dock?.height && frame.bottom > dock.top))) {
    field.scrollIntoView?.({block:'start',inline:'nearest',behavior:'instant'});
    frame = field.getBoundingClientRect();
  }
  const zone = element.getBoundingClientRect();
  field.scrollLeft += centerX(zone) - centerX(frame);
  // A transfer opens its tray immediately below the source. Keep a little
  // vertical space for the tray without scrolling the card past the top.
  const offset = leaveRoomForStack ? clamp((frame.bottom-frame.top-zone.bottom+zone.top)/2 - 12, 0, 32) : 0;
  field.scrollTop += centerY(zone) - centerY(frame) + offset;
}

export function showBoardSelection({ host, targets, placement, selected, confirm, labelFor, route, finishTransfer }) {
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
  // The receiving monster need not itself be eligible to give a material.
  // Never turn this passive endpoint into a candidate or change its tab order.
  if (route && anchor) {
    for (const [endpoint,caption] of [['from','Départ'],['to','Arrivée']]) {
      const loc = route[endpoint];
      if (!['main','extra'].includes(loc?.zoneType)) continue;
      const selector = nativeBoardTargetSelector({ side:loc.owner,zoneIndex:loc.zoneIndex,
        zoneType:loc.zoneType === 'main' ? 'monster' : 'extra-monster' });
      const element = selector && doc.querySelector(selector);
      if (!element) continue;
      const node = doc.createElement('span');
      node.className = 'board-zone-marker board-transfer-marker';
      node.textContent = caption;
      node.dataset.endpoint = endpoint;
      node.setAttribute('aria-hidden','true');
      badges.push({zone:{element},node,caption});
    }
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
    action.textContent = finishTransfer ? '✓ Transférer' : '✓ Confirmer';
    action.setAttribute('aria-label', route
      ? (finishTransfer ? 'Transférer · ' : 'Confirmer la pile de départ · ') + route.label
      : selected.size > 1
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
    const frame = fieldFrame(field, win);
    const rects = new Map(targets.map(t => [t, t.element.getBoundingClientRect()]));
    for (const {zone} of badges) if (!rects.has(zone)) rects.set(zone,zone.element.getBoundingClientRect());
    const controls = [host, field.querySelector('.real-duel-camera-controls')]
      .filter(Boolean).map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
    const reserved = [...controls];
    // Measure in one pass, then write. Visibility preserves intrinsic sizes
    // while a target is clipped by a scrolling phone or a camera transition.
    const locations = badges.map(({ zone, node, caption }) => {
      const r = rects.get(zone);
      const w = node.offsetWidth, h = node.offsetHeight;
      let x = centerX(r) - w / 2, y = centerY(r) - h / 2;
      if (caption) {
        // A panned phone can show only one stack. Keep the missing endpoint
        // at the field edge, with a compass arrow instead of a false target.
        const edgeX = clamp(x,frame.left,frame.right-w);
        // The mobile dock can overlap the lower half of a visible monster.
        // Use the exposed edge above the dock, including space for the arrow.
        const dock = controls[0];
        const aboveDock = dock && dock.top > frame.top && dock.bottom >= frame.bottom
          && edgeX < dock.right && edgeX+w > dock.left;
        const bottom = aboveDock ? Math.min(frame.bottom, dock.top-gap) : frame.bottom;
        const edgeY = clamp(y,frame.top,bottom-h);
        const outside = Math.abs(x-edgeX) > 1 || Math.abs(y-edgeY) > 1;
        const arrow = outside ? ['→','↘','↓','↙','←','↖','↑','↗'][
          (Math.round(Math.atan2(y-edgeY,x-edgeX)*4/Math.PI)+8)%8] : '';
        if (node.dataset.bearing !== arrow) node.dataset.bearing = arrow;
        x = edgeX;
        y = edgeY;
      }
      const mark = box(x,y,w,h);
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

// Mirror only the choices in the open pile. The projected host itself cannot
// identify a material, and its displayed order need not match a wire index.
export function showMaterialStack({ host, pile, buttons, confirm, route }) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const field = doc.getElementById('parallax-container');
  if (!field || !win?.requestAnimationFrame) return null;
  const layer = doc.createElement('div');
  layer.className = 'board-selection-guide';
  const tray = layer.appendChild(doc.createElement('div'));
  tray.className = 'board-xyz-stack';
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', pile.label);
  let zone = pile.element;
  const mirror = (parent, source, css) => {
    const button = parent.appendChild(doc.createElement('button'));
    button.type = 'button';
    button.className = css;
    button.setAttribute('aria-describedby', 'board-decision-status');
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (layer.isConnected && !tray.hidden && zone.isConnected && host.contains(source)
        && !source.disabled && !source.hidden && !host.closest('[inert]')
        && !doc.body.classList.contains('modal-open')) source.click();
    });
    return button;
  };
  const strip = tray.appendChild(doc.createElement('div'));
  strip.className = 'board-xyz-materials';
  const sources = new Map(buttons.map(({ value, button }) => [value, button]));
  const cards = [...pile.choices].sort((a,b) => a.materialNumber - b.materialNumber).map(choice => {
    const source = sources.get(choice.value);
    const button = mirror(strip, source, 'board-xyz-material');
    button.title = choice.label;
    button.dataset.number = String(choice.materialNumber);
    const image = source.querySelector('img');
    if (image) {
      const print = button.appendChild(doc.createElement('img'));
      print.alt = '';
      print.draggable = false;
      print.addEventListener('error', () => { print.hidden = true; }, { once: true });
      print.src = image.src;
    }
    button.appendChild(doc.createElement('span')).textContent = choice.name || choice.label;
    return { button, source, value: choice.value };
  });
  const action = mirror(tray, confirm, 'board-xyz-confirm');
  action.textContent = route ? 'Transférer\n' + route : 'Confirmer';
  if (route) action.classList.add('board-xyz-route');
  tray.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const items = [...cards.map(item => item.button), action].filter(b => !b.disabled);
    const index = items.indexOf(event.target);
    if (index < 0 || !['ArrowRight','ArrowLeft','Home','End','ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : index + (['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1);
    items[next]?.focus({ preventScroll: true });
    if (items[next] && items[next] !== action) {
      strip.scrollLeft += centerX(items[next].getBoundingClientRect()) - centerX(strip.getBoundingClientRect());
    }
  });
  doc.body.appendChild(layer);
  let frameId,lastLayout;
  const clear = () => {
    win.cancelAnimationFrame(frameId);
    layer.remove();
  };
  const paint = () => {
    if (!host.isConnected || !field.isConnected || !layer.isConnected) { clear(); return; }
    const overview=field.classList.contains('board-overview');
    const layout=overview ? [win.innerWidth,win.innerHeight,tray.offsetHeight,host.offsetHeight,field.offsetTop].join('/') : '';
    if (overview && lastLayout!==layout) revealOverview(field,host,tray.offsetHeight);
    lastLayout=layout;
    const frame = fieldFrame(field, win);
    const obstacles = [host, field.querySelector('.real-duel-camera-controls'),
      ...field.querySelectorAll('.board-decision-target')].filter(Boolean).map(el => el.getBoundingClientRect());
    const rect = zone.getBoundingClientRect();
    const shelf=overview && materialShelf(frame,obstacles[0],tray.offsetWidth,tray.offsetHeight);
    position(tray, rect.width && rect.height && (shelf || boardConfirmationBox(frame, rect, obstacles, tray.offsetWidth, tray.offsetHeight)));
    frameId = win.requestAnimationFrame(paint);
  };
  paint();
  return {
    clear,
    first: () => !tray.hidden ? cards.find(item => !item.button.disabled)?.button : null,
    focusSelected() {
      const current = cards.find(c => c.button.getAttribute('aria-pressed') === 'true');
      if (!current) return;
      if (tray.hidden) current.source.focus({ preventScroll: true });
      else {
        current.button.focus({ preventScroll: true });
        strip.scrollLeft += centerX(current.button.getBoundingClientRect()) - centerX(strip.getBoundingClientRect());
      }
    },
    update(element, ranks) {
      zone = element;
      for (const { button, source, value } of cards) {
        const rank = ranks.get(String(value));
        button.disabled = source.disabled;
        button.setAttribute('aria-pressed', String(Boolean(rank)));
        button.setAttribute('aria-label', source.getAttribute('aria-label'));
        button.dataset.pick = rank ? '✓ ' + rank : '';
      }
      action.disabled = confirm.disabled;
      action.setAttribute('aria-label', route
        ? 'Transférer de ' + route.replace(' → ', ' vers ') + ' · ' + ranks.size
        : 'Confirmer la sélection · ' + ranks.size);
    }
  };
}

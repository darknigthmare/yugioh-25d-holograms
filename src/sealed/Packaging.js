import { getLocalCardImagePath } from '../LocalCardImagePaths.js';

// Shelf previews are decorative inside labelled controls. Only the caller handles a
// draw, the opening sequence and when to advance to the first revealed card.
export const PACKAGING_OPEN_MS = 1100;

// Different print runs can share a cover painting, but use their own
// foil stock, artwork crop and die-cut frame. A batch inside a larger box
// gets the standard wrapper even when it carries the parent product ID.
const stocks = new Map([
  ['silver', ['tournament', 'astral', 'champion', 'shatter', 'legends-battle']],
  ['onyx', ['ots', 'turbo', 'duelist', 'builder', 'arsenal']],
  ['battle', ['battle', 'mosaic', 'speed', 'legend']],
  ['gold', ['gold', 'gold-series', 'premium-gold', 'premium', 'mega']],
  ['prism', ['foil', 'star', 'rarity', 'anniversary']],
  ['pearl', ['ghosts', 'promo', 'sample']]
].flatMap(([stock, ids]) => ids.map(id => [id, stock])));

const kinds = new Set(['booster', 'deck', 'tuck', 'box', 'display', 'tin', 'blister', 'calendar']);

// One inherited reference updates mounted wrappers and their nested inserts
// without copying an uploaded image into every shelf item. The importer has
// already decoded the bitmap. Only admit raster data URLs at this CSS sink.
export function setPackagingLogo(dataUrl) {
  if (dataUrl !== null && (typeof dataUrl !== 'string'
    || !/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(dataUrl))) return false;
  const page = globalThis.document?.documentElement;
  if (!page) return false;
  if (dataUrl === null) {
    page.style.removeProperty('--pkg-logo');
    delete page.dataset.pkgLogo;
  } else {
    const value = `url("${dataUrl}")`;
    page.style.setProperty('--pkg-logo', value);
    // Browsers silently reject excessively long custom properties. In that
    // case keep the previous print or the supplied French artwork visible.
    if (page.style.getPropertyValue('--pkg-logo') !== value) return false;
    page.dataset.pkgLogo = 'custom';
  }
  return true;
}

function layer(name, text) {
  const node = document.createElement('span');
  node.className = 'pkg-' + name;
  if (text != null) node.textContent = String(text);
  return node;
}

function coverNumber(product) {
  return getLocalCardImagePath(product.artworkId,'cropped') ? String(product.artworkId).padStart(8, '0') : '';
}

function print(panel, product, miniature) {
  const wordmark = layer('mark');
  wordmark.append(layer('label', 'Yu-Gi-Oh!'));
  panel.append(wordmark);
  if (miniature) return;
  const name = layer('title', product.name);
  const letters = Array.from(product.name).length;
  name.style.fontSize = Math.min(10, (letters > 25 ? 168 : 123) / letters) + 'cqw';
  if (letters > 25) name.classList.add('pkg-long');
  const info = layer('info');
  info.append(layer('type', product.format), name, layer('count',
    product.count + (product.count === 1 ? ' carte' : ' cartes')));
  panel.append(layer('edition', 'Simulation'), layer('code', coverNumber(product)), info);
}

function crimp(panel) {
  panel.append(layer('seal-top'), layer('seal-foot'));
}

function innerPacks(product, kind) {
  const packets = layer('inserts');
  const count = kind === 'blister' ? (product.packs === 3 ? 3 : 1) : 2;
  for (let i = 0; i < count; i++) {
    const insert = layer('insert');
    print(insert, product, true);
    crimp(insert);
    packets.append(insert);
  }
  if (count === 3) packets.classList.add('pkg-triple');
  if (kind === 'blister') packets.append(layer('plastic'));
  return packets;
}

function perspective(root) {
  const reset = () => {
    for (const key of ['--pkg-x', '--pkg-y', '--pkg-light']) root.style.removeProperty(key);
  };
  root.addEventListener('pointermove', e => {
    if (root.classList.contains('is-opening') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = root.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const clamp = n => Math.min(1, Math.max(0, n));
    const x = clamp((e.clientX - bounds.left) / bounds.width);
    const y = clamp((e.clientY - bounds.top) / bounds.height);
    root.style.setProperty('--pkg-x', (0.5 - y) * 11 + 'deg');
    root.style.setProperty('--pkg-y', (x - 0.5) * 23 + 'deg');
    root.style.setProperty('--pkg-light', (x * 150 - 25) + '%');
  });
  root.addEventListener('pointerleave', reset);
  root.addEventListener('pointercancel', reset);
}

export function createPackaging(product, { small = false } = {}) {
  const kind = kinds.has(product.kind) ? product.kind : 'booster';
  const theme = Number.isInteger(product.theme) && product.theme >= 0 && product.theme <= 5 ? product.theme : 0;
  const root = document.createElement('span');
  root.className = 'packaging' + (small ? ' pkg-small' : '');
  if (small) root.setAttribute('aria-hidden', 'true');
  else {
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', `Yu-Gi-Oh! · ${product.format} · ${product.name} · Simulation`);
  }
  root.dataset.shape = kind;
  root.dataset.ink = theme;
  const path = getLocalCardImagePath(product.artworkId, 'cropped');
  root.style.setProperty('--pkg-art', path ? `url("${path}")` : 'none');
  if (path) root.dataset.artworkId = String(product.artworkId);
  root.style.setProperty('--pkg-duration', PACKAGING_OPEN_MS + 'ms');
  const fit = layer('fit'), solid = layer('solid'), front = layer('front');
  print(front, product, small);
  if (kind === 'booster') {
    root.dataset.stock = stocks.get(product.id) ?? 'classic';
    if (product.count >= 16) root.dataset.volume = 'large';
    else if (product.count <= 2) root.dataset.volume = 'mini';
    if (product.id === 'anniversary' || product.id === 'premium-gold') {
      front.append(layer('stamp', product.id === 'anniversary' ? '25' : '✦'));
    }
    crimp(front);
    if (!small) solid.append(layer('tear'));
  } else if (kind === 'blister') {
    front.append(layer('hook'), innerPacks(product, kind));
  } else {
    const side = layer('spine', small ? '' : product.name);
    if (!small) side.append(layer('imprint', coverNumber(product)));
    solid.append(side, layer('lid', kind === 'display' ? '' : coverNumber(product)));
    if (!small && ['box', 'tin'].includes(kind)) solid.append(layer('tray'));
    if (kind === 'tin' && product.id === 'mini-tin') root.dataset.volume = 'mini';
    if (kind === 'display') {
      solid.append(innerPacks(product, kind));
      if (!small) front.append(layer('quantity', '×' + product.packs));
    } else if (kind === 'calendar' && !small) {
      const doors = layer('doors');
      for (let n = 1; n <= 24; n++) {
        const door = layer('door', n);
        door.style.animationDelay = (100 + n * 15) + 'ms';
        doors.append(door);
      }
      front.append(doors);
    } else if (kind === 'deck') {
      const preview = layer('window');
      const cover = getLocalCardImagePath(product.coverCard, 'small');
      if (cover) preview.style.setProperty('--pkg-cover', 'url("' + cover + '")');
      front.append(preview);
    }
  }
  if (!small) {
    solid.append(layer('cards'));
    front.append(layer('sheen'));
    perspective(root);
  }
  solid.append(front);
  fit.append(solid);
  root.append(fit);
  return root;
}

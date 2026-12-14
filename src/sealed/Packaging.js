import { getLocalCardImagePath } from '../LocalCardImagePaths.js';

// Products are decorative inside labelled buttons. Only the caller handles a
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

// An original, outlined four-letter die, reused at every scale on the print.
// A standalone image keeps the foil gradients independent of other instances.
const die = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 130">
 <defs>
  <linearGradient id="gold" x2="0" y2="1">
   <stop stop-color="#fffce7"/><stop offset=".23" stop-color="#fbc563"/>
   <stop offset=".41" stop-color="#fffbd2"/><stop offset=".48" stop-color="#af490b"/>
   <stop offset=".73" stop-color="#ffcc39"/><stop offset="1" stop-color="#fffac2"/>
  </linearGradient>
  <linearGradient id="ruby" x2=".05" y2="1">
   <stop stop-color="#ffeace"/><stop offset=".26" stop-color="#ff665b"/>
   <stop offset=".43" stop-color="#f51c26"/><stop offset=".47" stop-color="#7c001a"/>
   <stop offset=".78" stop-color="#ee1026"/><stop offset="1" stop-color="#f8ac65"/>
  </linearGradient>
  <path id="letters" fill-rule="evenodd" d="M62 25 L125 33 L142 50 L135 80 L113 98 L54 107 L64 95 L77 38Z
  M96 47 L88 82 L106 79 L115 70 L118 55 L111 48Z
  M136 34 L173 35 L164 44 L158 73 L164 78 L174 75 L182 44 L178 35 H212 L204 43 L193 84 L177 94 L148 96 L135 82 L145 44Z
  M207 36 L268 31 L256 51 L253 47 L227 49 L225 57 L253 55 L242 71 L221 69 L219 80 L249 82 L254 78 L254 96 L189 93 L197 85 L214 43Z
  M266 31 L304 24 L293 38 L280 82 L304 84 L319 71 L309 106 L250 96 L257 84 L272 41Z"/>
 </defs>
 <g fill="#0c0919" stroke="#0a0612" stroke-width="6">
  <path d="M7 28 L151 30 L179 8 L208 30 L352 18 L295 65 L348 95 L227 95 L182 125 L137 95 L18 100 L65 64Z"/>
  <path stroke="url(#gold)" stroke-width="3.5" d="M8 29 L160 32 L180 6 L202 31 L353 17 L296 62 L346 94 L203 95 L182 125 L154 95 L21 101 L77 61Z"/>
  <path fill="url(#gold)" stroke="none" d="M19 34 L79 43 L76 54 L44 53ZM29 92 L73 67 L69 88ZM339 25 L301 52 L302 38ZM180 15 L191 30 L167 30ZM182 116 L171 101 H193Z"/>
  <use href="#letters" stroke-width="14"/>
  <use href="#letters" stroke="url(#gold)" stroke-width="9"/>
  <use href="#letters" stroke="#290616" stroke-width="3" fill="url(#ruby)"/>
 </g>
 <path fill="white" d="M294 0 L295 22 L316 23 L296 26 L293 49 L292 26 L273 24 L292 22ZM66 80 L67 99 L84 101 L67 103 L65 120 L64 103 L48 101 L64 99Z"/>
</svg>`);

function layer(name, text) {
  const node = document.createElement('span');
  node.className = 'pkg-' + name;
  if (text != null) node.textContent = String(text);
  return node;
}

function print(panel, product, miniature) {
  const wordmark = layer('mark');
  wordmark.style.backgroundImage = 'url("' + die + '")';
  panel.append(wordmark);
  if (miniature) return;
  const name = layer('title', product.name);
  const letters = Array.from(product.name).length;
  name.style.fontSize = Math.min(10, 129 / letters) + 'cqw';
  const info = layer('info');
  info.append(layer('type', product.format), name, layer('count',
    product.count + (product.count === 1 ? ' carte' : ' cartes')));
  panel.append(layer('edition', 'Édition française'), layer('code', product.code), info);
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
  root.setAttribute('aria-hidden', 'true');
  root.dataset.shape = kind;
  root.dataset.ink = theme;
  root.style.setProperty('--pkg-art', `url("/sealed/${theme}.webp")`);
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
    if (!small) side.append(layer('barcode'));
    solid.append(side, layer('lid'));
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

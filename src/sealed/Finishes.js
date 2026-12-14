import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { createCardPrint } from '../ui/CardPrint.js';

// Levels drive presentation (sound, reveal), never pull rates. A finish is a
// simulation of a printing technique, independent of a card's official prints.
function finish(label, level, description, nameInk = '', pattern = '', coverage = 'art', trim = '') {
  return Object.freeze({ label, level, description, nameInk, pattern, coverage, trim });
}

export const FINISHES = Object.freeze({
  common: finish('Commune', 0, 'Impression mate, sans dorure ni trame.', '', '', 'none'),
  rare: finish('Rare', 1, 'Lettrage argenté, illustration mate.', 'silver', '', 'none'),
  super: finish('Super Rare', 2, 'Reflet holographique sur l’illustration, l’attribut et les étoiles.'),
  ultra: finish('Ultra Rare', 3, 'Nom doré sur une illustration holographique.', 'gold'),
  secret: finish('Secrète Rare', 4, 'Nom irisé et fines hachures holographiques en diagonale.', 'rainbow', 'diagonal'),
  ultimate: finish('Ultime Rare', 4, 'Nom doré, relief des contours, étoiles et bordure gravées.', 'gold', 'engraved', 'art', 'bronze'),
  ghost: finish('Fantôme Rare', 5, 'Illustration en relief blanc argenté qui se révèle à la lumière.', 'rainbow', 'ghost'),
  gold: finish('Gold Rare', 3, 'Titre et encadrements métallisés à l’or jaune.', 'gold', '', 'art', 'gold'),
  prismatic: finish('Secrète Prismatique', 4, 'Quadrillage holographique horizontal et vertical dans l’illustration.', 'rainbow', 'grid'),
  collector: finish('Collector’s Rare', 4, 'Éclats dans les gravures du dessin et son encadrement.', 'rainbow', 'etched', 'face', 'opal'),
  starlight: finish('Starlight Rare', 5, 'Fine grille prismatique sur toute la carte, bordure comprise.', 'rainbow', 'grid', 'face'),
  parallel: finish('Ultra Parallèle Rare', 3, 'Nom doré et film holographique continu sur toute la surface.', 'gold', 'parallel', 'face'),
  quarter: finish('Secrète Quart de Siècle', 5, 'Reflets croisés, titre doré et filigrane 25 dans le texte.', 'gold', 'quarter', 'face'),
  platinum: finish('Platinum Rare', 3, 'Surface argentée et encadrement platine.', 'silver', 'satin', 'face', 'platinum'),
  shatter: finish('Shatterfoil Rare', 2, 'Facettes de verre brisé sur l’ensemble de la carte.', '', 'shatter', 'face'),
  mosaic: finish('Mosaïque Rare', 2, 'Petites tesselles prismatiques sur toute la carte.', '', 'mosaic', 'face'),
  starfoil: finish('Starfoil Rare', 2, 'Petites étoiles irisées sur un film transparent.', '', 'stars', 'face'),
  platinumSecret: finish('Secrète Platine', 4, 'Stries diagonales jusque dans la bordure argentée.', 'rainbow', 'diagonal', 'face', 'platinum'),
  goldSecret: finish('Secrète Gold', 4, 'Stries secrètes dans l’image et cadres d’or.', 'gold', 'diagonal', 'art', 'gold'),
  premiumGold: finish('Premium Gold Rare', 4, 'Liserés épais et reliefs métallisés à l’or.', 'gold', 'gilded', 'art', 'gold')
});

function surfaceElement(doc, className) {
  const span = doc.createElement('span');
  span.className = className;
  return span;
}

// Only the title strip is sampled. Key by document to keep previews and the
// game independent, and bound both the number and size of stored textures.
const titleMasks = new WeakMap();
const embossMasks = new WeakMap();

function maskFor(img, cache, size, key, create) {
  const doc = img.ownerDocument;
  let entries = cache.get(doc);
  if (!entries) {
    entries = new Map();
    cache.set(doc, entries);
  }
  if (entries.has(key)) return entries.get(key);
  const canvas = doc.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  // Browsers can deny access to pixel data. Keep the original print visible
  // and skip the affected optical layer in that case.
  try {
    create(canvas, ctx);
    const value = 'url(' + canvas.toDataURL() + ')';
    if (entries.size >= size) entries.delete(entries.keys().next().value);
    entries.set(key, value);
    return value;
  } catch (error) {
    if (error?.name === 'SecurityError') return '';
    throw error;
  }
}

// The local scans have different type weights. Retain fractional edge
// coverage on the compressed 268 px scans, and use the ink polarity of
// each family. The Japanese Ritual Sanctuary has bronze letters on blue.
function metallicTitle(img, title, lightInk, photographed) {
  const key = img.src + (lightInk ? 'light' : 'dark');
  const mask = maskFor(img, titleMasks, 64, key, (canvas, ctx) => {
    const w = img.naturalWidth, h = img.naturalHeight;
    canvas.width = Math.round(w * .755);
    canvas.height = Math.round(h * .057);
    ctx.drawImage(img, -Math.round(w * .0675), -Math.round(h * .049));
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rgb = pixels.data;
    for (let i = 0; i < rgb.length; i += 4) {
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      const ink = lightInk ? Math.min(r, g, b) : 255 - Math.max(r, g, b);
      rgb[i + 3] = photographed ? (r - b + 46) * 6 : (ink - 114) * 3.1;
      // A neutral alpha plate compresses better than a copy of the scan.
      rgb[i] = rgb[i + 1] = rgb[i + 2] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  if (mask) {
    title.style.maskImage = mask;
    title.hidden = false;
  }
}

// Estimate a die from luminance gradients, not from printed colours. The
// same static edge mask can be re-illuminated in different directions.
function embossArtwork(img, relief) {
  const mask = maskFor(img, embossMasks, 16, img.src, (canvas, ctx) => {
    const w = canvas.width = Math.min(366, img.naturalWidth);
    const h = canvas.height = Math.round(w * img.naturalHeight / img.naturalWidth);
    ctx.drawImage(img, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h);
    const rgb = pixels.data;
    const luma = new Uint8Array(w * h);
    for (let i = 0; i < luma.length; i++) {
      luma[i] = (rgb[4 * i] * 54 + rgb[4 * i + 1] * 183 + rgb[4 * i + 2] * 19) >> 8;
    }
    rgb.fill(0);
    // Avoid extracting the name, rules and attack text, including the
    // bottom Pendulum box. CSS further crops to each specific artwork.
    const top = Math.max(1, Math.floor(h * .16)), bottom = Math.min(h - 1, Math.ceil(h * .72));
    for (let y = top; y < bottom; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const dx = luma[i + 1] - luma[i - 1];
        const dy = luma[i + w] - luma[i - w];
        const contrast = Math.sqrt(dx * dx + dy * dy);
        rgb[4 * i + 3] = (contrast - 22) * 2.1;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  if (mask) relief.style.setProperty('--foil-edges', mask);
}

const LINK_MARKERS = ['top-left', 'top', 'top-right', 'left', 'right', 'bottom-left', 'bottom', 'bottom-right'];

function addSymbols(surface, doc, card, code) {
  surface.appendChild(surfaceElement(doc, 'foil-attribute'));
  if (card.card_type !== 'monster') {
    if (card.race && card.race !== 'Normal') surface.appendChild(surfaceElement(doc, 'foil-subtype'));
    return;
  }
  if (card.isPendulumMonster || /Pendulum/i.test(card.type)) {
    const pair = surfaceElement(doc, 'foil-scales');
    for (const side of ['left', 'right']) {
      const scale = surfaceElement(doc, 'foil-scale');
      scale.dataset.side = side;
      pair.appendChild(scale);
    }
    surface.appendChild(pair);
  }
  if (card.isLinkMonster || /Link/i.test(card.type)) {
    const arrows = Array.isArray(card.linkArrows) ? card.linkArrows : code === '98978921' ? ['bottom'] : [];
    const frame = surfaceElement(doc, 'foil-arrows');
    for (const direction of LINK_MARKERS) {
      const marker = surfaceElement(doc, 'foil-arrow');
      marker.dataset.direction = direction;
      if (arrows.includes(direction)) marker.dataset.active = 'true';
      frame.appendChild(marker);
    }
    surface.appendChild(frame);
    return;
  }
  const xyz = card.isXyzMonster || /xyz/i.test(card.type);
  const stars = xyz ? card.rank || card.level : card.level;
  if (!Number.isInteger(stars) || stars < 1) return;
  const row = surfaceElement(doc, 'foil-stars');
  row.style.setProperty('--stars', String(Math.min(13, stars)));
  if (xyz) row.dataset.rank = 'true';
  if (stars > 11) row.dataset.centered = 'true';
  surface.appendChild(row);
}

function reflect(card) {
  function aim(event) {
    if (!event.isPrimary) return;
    const { left, top, width, height } = card.getBoundingClientRect();
    if (!width || !height) return;
    const clamp = ratio => Math.min(1, Math.max(0, ratio));
    const x = clamp((event.clientX - left) / width);
    const y = clamp((event.clientY - top) / height);
    card.style.setProperty('--foil-x', (x * 100).toFixed(1) + '%');
    card.style.setProperty('--foil-y', (y * 100).toFixed(1) + '%');
    card.style.setProperty('--foil-yaw', (x * 16 - 8).toFixed(1) + 'deg');
    card.style.setProperty('--foil-pitch', (7 - y * 14).toFixed(1) + 'deg');
    // Diffraction bands shift across (not along) their etched grooves.
    card.style.setProperty('--foil-angle', (100 + x * 35 - y * 13).toFixed(1) + 'deg');
    card.style.setProperty('--foil-phase', (x * 69 + y * 31).toFixed(1) + '%');
    card.dataset.lit = 'true';
  }
  function reset() {
    delete card.dataset.lit;
    for (const key of ['x', 'y', 'yaw', 'pitch', 'angle', 'phase']) card.style.removeProperty('--foil-' + key);
  }
  // No capture, scroll cancellation or global listeners, including on mobile.
  card.addEventListener('pointermove', aim);
  card.addEventListener('pointerdown', aim);
  card.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') reset(); });
  card.addEventListener('pointerleave', reset);
  card.addEventListener('pointercancel', reset);
}

/** Render a public collection template, outside the live duel and its private zones. */
export function createFoilCard(card, rarity, doc = globalThis.document) {
  const root = surfaceElement(doc, 'foil-card');
  root.setAttribute('role', 'img');
  if (!card || card.hidden || card.private || card.isHidden || card.isSetFaceDown || card.location || !card.name) {
    root.setAttribute('aria-label', 'Carte face cachée');
    root.dataset.concealed = 'true';
    return root;
  }
  const key = typeof rarity === 'string' && Object.hasOwn(FINISHES, rarity) ? rarity : 'common';
  const { label, nameInk, pattern, coverage, trim } = FINISHES[key];
  const code = String(card.id ?? '').replace(/^0+(?=\d)/, '');
  root.dataset.rarity = key;
  if (/^\d{1,10}$/.test(code)) root.dataset.passcode = code;
  root.dataset.coverage = coverage;
  if (card.isLinkMonster || /Link/i.test(card.type)) root.dataset.link = 'true';
  if (card.isXyzMonster || /Xyz/i.test(card.type)) root.dataset.xyz = 'true';
  if (nameInk) root.dataset.ink = nameInk;
  if (pattern) root.dataset.pattern = pattern;
  if (trim) root.dataset.trim = trim;
  if (card.isPendulumMonster || /Pendulum/i.test(card.type)) root.dataset.pendulum = 'true';
  root.setAttribute('aria-label', card.name + ' · ' + label);

  const surface = surfaceElement(doc, 'foil-surface');
  root.appendChild(surface);
  surface.setAttribute('aria-hidden', 'true');
  const url = getNativeCardReferenceArt(code)?.full.assetPath || getLocalCardImagePath(code, 'small');
  function fallback() {
    root.dataset.print = 'local';
    delete root.dataset.photo;
    surface.replaceChildren(createCardPrint(card, null, doc));
    if (coverage !== 'none') surface.appendChild(surfaceElement(doc, 'foil-film'));
  }
  if (!url) {
    fallback();
  } else {
    const img = doc.createElement('img');
    img.alt = '';
    img.className = 'foil-scan';
    img.draggable = false;
    img.addEventListener('error', fallback, { once: true });
    surface.appendChild(img);
    const photographed = code === '95658967';
    if (photographed) root.dataset.photo = 'true';
    if (nameInk) {
      const title = surfaceElement(doc, 'foil-title');
      title.hidden = true;
      const lightInk = ['spell', 'trap'].includes(card.card_type) || /xyz|link/i.test(card.type);
      img.addEventListener('load', () => metallicTitle(img, title, lightInk, photographed), { once: true });
      const stamp = surfaceElement(doc, 'foil-stamp');
      stamp.appendChild(title);
      surface.appendChild(stamp);
    }
    if (coverage !== 'none') {
      if (['ghost', 'engraved', 'gilded', 'etched'].includes(pattern)) {
        const relief = surfaceElement(doc, 'foil-relief');
        if (pattern === 'ghost') relief.style.backgroundImage = 'url(' + url + ')';
        img.addEventListener('load', () => embossArtwork(img, relief), { once: true });
        surface.appendChild(relief);
      }
      surface.appendChild(surfaceElement(doc, 'foil-film'));
      addSymbols(surface, doc, card, code);
      if (trim) {
        surface.appendChild(surfaceElement(doc, 'foil-border'));
        surface.appendChild(surfaceElement(doc, 'foil-mat'));
        if (trim === 'gold' || trim === 'bronze' || trim === 'opal') {
          surface.appendChild(surfaceElement(doc, 'foil-heading'));
          surface.appendChild(surfaceElement(doc, 'foil-rules'));
        }
      }
      if (key === 'quarter') {
        const seal = surfaceElement(doc, 'foil-anniversary');
        seal.textContent = '25';
        surface.appendChild(seal);
      }
    }
    img.src = url;
  }
  if (key !== 'common') reflect(root);
  return root;
}

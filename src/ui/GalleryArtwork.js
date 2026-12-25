import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { getFieldSpellReferenceArtEntry } from './FieldSpellReferenceArtManifest.js';
import { cardIdentity } from './CardIdentity.js';
import { artworkOrigin, mountArtwork } from './LocalArtwork.js';
import bundled from './BundledArtwork.json' with { type: 'json' };

// Front and crop paths must both belong to this exact public card ID. Never
// substitute a related monster, a generator, a shared CID or a card back.
function frontPath(id) {
  return getNativeCardReferenceArt(id)?.full.assetPath || getLocalCardImagePath(id, 'small');
}

export function galleryOrigin(id) {
  return frontPath(id) ? 'front' : artworkOrigin(id) || 'missing';
}

export function galleryPaths(id) {
  const front = frontPath(id);
  const crop = front ? getFieldSpellReferenceArtEntry(id)?.assetPath
    || getNativeCardReferenceArt(id)?.cropped.assetPath || getLocalCardImagePath(id, 'cropped')
    : artworkOrigin(id) === 'bundled' ? bundled[Number(id)] : null;
  return { front, crop };
}

export function matchesSource(id, source) {
  if (!source || source === 'all') return true;
  const origin = galleryOrigin(id);
  return source === 'illustrated' ? origin !== 'missing' : source === origin;
}

// Browsing starts with the available images. A search keeps the exact match
// first, including cards whose only local material is the catalogue record.
export function artworkFirst(entries) {
  const illustrated = [], missing = [];
  for (const entry of entries) {
    (galleryOrigin(entry.card.id) === 'missing' ? missing : illustrated).push(entry);
  }
  return illustrated.concat(missing);
}

export const sourceOptions = `
  <option value="illustrated">Avec image</option>
  <option value="front">Carte complète</option>
  <option value="bundled">Illustration seule</option>
  <option value="personal">Mes imports</option>
  <option value="missing">Sans image</option>`;

function renderImage(node, id, url, unavailable) {
  if (url) {
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.onerror = () => { if (node.contains(img)) unavailable(); };
    img.src = url;
    node.replaceChildren(img);
  } else if (artworkOrigin(id) === 'personal' && mountArtwork(node, id, {crop: false})) {
    node.addEventListener('artwork-unavailable', unavailable, { once: true });
  } else {
    unavailable();
  }
}

export function galleryThumbnail(node, entry, info) {
  const id = entry.card.id;
  const {crop, front} = galleryPaths(id);
  node.setAttribute('aria-hidden', 'true');
  renderImage(node, id, crop || front, () => {
    node.classList.add('gallery-record');
    const label = document.createElement('strong');
    label.textContent = info;
    const number = document.createElement('span');
    number.textContent = entry.identity.numberLabel.split(' · ')[0];
    node.replaceChildren(label, number);
  });
}

export function viewerMarkup(prefix) {
  return `<div id="${prefix}-source" class="gallery-source" aria-describedby="${prefix}-credit"></div>
    <div id="${prefix}-tools" class="gallery-tools" hidden>
      <select id="${prefix}-version" aria-label="Vue de la carte"></select>
      <input id="${prefix}-zoom" type="range" min="1" max="3" step=".1" value="1" aria-label="Zoom de l’image">
      <button id="${prefix}-center" title="Rétablir la taille initiale" aria-label="Réinitialiser le zoom"></button>
    </div>`;
}

export class GalleryViewer {
  constructor($) {
    this.$ = $;
    $('version').onchange = () => this.view();
    $('zoom').oninput = () => this.zoom(Number($('zoom').value));
    $('center').onclick = () => this.zoom(1);
    $('source').ondblclick = () => {
      if (!$('tools').hidden) this.zoom($('zoom').value === '1' ? 2 : 1);
    };
  }

  clear() {
    this.item = null;
    this.choices = [];
    const $ = this.$;
    $('source').replaceChildren();
    $('source').removeAttribute('aria-label');
    $('source').removeAttribute('tabindex');
    $('source').removeAttribute('role');
    $('version').replaceChildren();
    $('tools').hidden = true;
  }

  show(item, variants = []) {
    this.clear();
    this.item = item;
    const $ = this.$, id = item.card.id;
    this.origin = galleryOrigin(id);
    const {crop, front} = galleryPaths(id);
    if (crop) this.choices.push([front ? 'Illustration' : 'Illustration fournie', crop]);
    if (front) this.choices.push(['Carte complète', front]);
    if (this.origin === 'personal') this.choices.push(['Import personnel', null]);
    for (const [i, variant] of variants.entries()) this.choices.push(['Variante ' + (i + 1), variant.url]);
    for (const [i, [name]] of this.choices.entries()) $('version').add(new Option(name, String(i)));
    $('version').hidden = this.choices.length < 2;
    this.view();
  }

  view() {
    const $ = this.$, source = $('source'), item = this.item;
    const choice = this.choices[$('version').selectedIndex];
    if (!choice) return this.missing();
    const [label, url] = choice;
    $('credit').dataset.origin = this.origin;
    $('credit').textContent = label;
    const host = document.createElement('div');
    host.className = 'gallery-photo';
    source.replaceChildren(host);
    source.tabIndex = 0;
    source.setAttribute('role', 'img');
    source.setAttribute('aria-label', [label, item.identity.name, item.identity.other].filter(Boolean).join(' · '));
    $('tools').hidden = false;
    this.zoom(1);
    renderImage(host, item.card.id, url, () => {
      if (this.item === item && source.contains(host)) this.missing();
    });
  }

  missing() {
    const $ = this.$;
    const entry = cardIdentity(this.item.card.id);
    const source = $('source');
    const note = document.createElement('div');
    note.className = 'gallery-record';
    const title = document.createElement('strong');
    title.textContent = entry?.cid ? 'CID ' + entry.cid : this.item.identity.numberLabel;
    note.append(title);
    const print = document.createElement('span');
    print.textContent = entry?.editions.slice(0, 3).join(' · ') || entry?.unnumbered[0]?.name || '';
    note.append(print);
    source.replaceChildren(note);
    source.removeAttribute('tabindex');
    source.removeAttribute('role');
    source.removeAttribute('aria-label');
    $('credit').dataset.origin = 'missing';
    $('credit').textContent = this.origin === 'missing' ? 'Sans illustration locale' : 'Illustration indisponible';
    $('tools').hidden = this.choices.length < 2;
    $('zoom').hidden = $('center').hidden = true;
  }

  zoom(value) {
    const $ = this.$, source = $('source');
    const photo = source.querySelector('.gallery-photo');
    if (!photo) return;
    const x = (source.scrollLeft + source.clientWidth / 2) / source.scrollWidth;
    const y = (source.scrollTop + source.clientHeight / 2) / source.scrollHeight;
    const percent = Math.round(value * 100) + ' %';
    $('zoom').hidden = $('center').hidden = false;
    $('zoom').value = String(value);
    $('zoom').setAttribute('aria-valuetext', percent);
    $('center').textContent = percent;
    photo.style.width = photo.style.height = Math.round(value * 100) + '%';
    if (value === 1) source.scrollLeft = source.scrollTop = 0;
    else {
      source.scrollLeft = x * source.scrollWidth - source.clientWidth / 2;
      source.scrollTop = y * source.scrollHeight - source.clientHeight / 2;
    }
  }
}

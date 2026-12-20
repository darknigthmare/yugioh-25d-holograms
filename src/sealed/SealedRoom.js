import { cardIdentity } from '../ui/CardIdentity.js';
import { getTcgAdvancedRestriction } from '../core/tcg/TcgAdvancedFormat.js';
import { PRODUCTS, productGuide, getSealedCard, SEALED_CARD_IDS } from './Products.js';
import { ALBUM_KEY, addProduct, printKey, restoreAlbum, serializeAlbum } from './Album.js';
import { FINISHES, createFoilCard } from './Finishes.js';
import { createPackaging, PACKAGING_OPEN_MS, setPackagingLogo } from './Packaging.js';
import { DRAW_MODE_KEY, PACK_LOGO_KEY, readPackLogo } from './PackPreferences.js';
import { hasPrintReference, printDescription, printReferences } from './PrintReferences.js';
import { playPackSound, stopPackSounds } from './PackSounds.js';
import { useCollection } from './WornFinish.js';
import './Packaging.css';
import './SealedRoom.css';

const kinds = {all:'Tout', booster:'Boosters', deck:'Decks', tuck:'Tuckboxes', box:'Coffrets',
  display:'Displays', tin:'Tins', blister:'Blisters', calendar:'Calendriers'};
const themes = ['106 173 255','255 108 56','61 226 157','230 157 255','45 235 239','215 99 255'];
const shine = ['#c5cfe1','#d1efff','#6aefec','#ffdb71','#e0aaff','#ffafdc'];
const icons = {
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  pack:'M5 3h14v18H5zM5 6h14M5 18h14m-7-9 3 3-3 3-3-3z',
  album:'M7 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM4 18a3 3 0 0 1 3-3h13M9 7h6',
  gem:'M3 9l4-5h10l4 5-9 11zM3 9h18M12 4 9 9l3 11 3-11z',
  right:'m9 5 7 7-7 7', left:'m15 5-7 7 7 7', close:'M5 5l14 14M5 19 19 5',
  sound:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9v6h4l5 4V5L7 9zM16 10l5 5m-5 0 5-5',
  open:'M4 10v10h16V10M12 3v10m-4-4 4 4 4-4M3 7h3m12 0h3',
  star:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d', icons[name]);
  svg.append(path);
  return svg;
}
function node(tag, cls = '', ...children) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children);
  return el;
}
const div = (cls, ...children) => node('div', cls, ...children);
const span = (cls, label) => node('span', cls, label);
function button(text, fn, id, cls = '', mark) {
  const b = node('button', cls);
  b.type = 'button';
  if (id) b.id = id;
  if (mark) b.append(icon(mark));
  if (cls.includes('se-icon')) {
    b.title = text;
    b.setAttribute('aria-label', text);
  } else if (text) b.append(span('', text));
  b.addEventListener('click', fn);
  return b;
}
function select(options, value, label, onChange) {
  const pick = node('select');
  pick.setAttribute('aria-label', label);
  for (const [id, title] of options) pick.add(new Option(title, id));
  pick.value = value;
  pick.onchange = () => onChange(pick.value);
  return pick;
}
function finishTag(key) {
  const f = FINISHES[key];
  const tag = span('se-tag', f.label);
  tag.style.setProperty('--tint', shine[f.level]);
  return tag;
}
const finishes = Object.entries(FINISHES).map(([key, f]) => [key, f.label]);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = n => String(n).padStart(2, '0');
const cardName = c => getSealedCard(c.id).name;
const normalized = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const format = n => n.toLocaleString('fr-FR');
const pageSize = 36;
const passcode = id => String(id).padStart(8,'0');
const references = card => printReferences(card.id,card.rarity);
const isListed = card => hasPrintReference(card.id,card.rarity);
const printCaption = card => references(card)[0]?.code ?? 'Finition libre';
const printBadge = card => span('se-proxy', 'Proxy · ' + printCaption(card));
const drawLabel = mode => mode === 'classic' ? 'Finitions libres' : 'Raretés répertoriées';
const productPackaging = (product, mode, options) => createPackaging(mode === 'classic' && product.classicCoverCard
  ? { ...product, coverCard: product.classicCoverCard } : product, options);
const matchCard = (card, query) => {
  const c = getSealedCard(card.id);
  const identity = cardIdentity(c.id);
  return [c.name, c.name_en, identity?.fr, identity?.en, identity?.masterDuel, passcode(card.id), identity?.cid && 'CID '+identity.cid]
    .some(term => term && normalized(term).includes(query))
    || references(card).some(r => normalized(r.code + ' ' + r.expansion).includes(query));
};

// Pull from either end of the upper crimp. Preserve vertical scrolling,
// including on small phones. A cancelled partial drag must not credit a pack.
function bindTear(hero, pack, open) {
  hero.classList.add('se-tearable');
  const strip = span('se-rip', '');
  const face = pack.querySelector('.pkg-front');
  face.append(strip);
  let gesture, suppressTap = false;
  const reset = () => {
    gesture = null;
    strip.removeAttribute('style');
    pack.classList.remove('se-drag');
  };
  hero.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressTap = false;
    const rect = face.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.top + rect.height * .3) return;
    gesture = {start:event.clientX, dir:event.clientX < rect.left + rect.width/2 ? 1 : -1,
      size:rect.width, id:event.pointerId};
    hero.setPointerCapture(event.pointerId);
  });
  hero.addEventListener('pointermove', e => {
    if (!gesture || e.pointerId !== gesture.id) return;
    const distance = (e.clientX - gesture.start) * gesture.dir;
    if (Math.abs(distance) < 7 && !suppressTap) return;
    if (!suppressTap) playPackSound('foil');
    suppressTap = true;
    pack.classList.add('se-drag');
    const ratio = Math.min(1, Math.max(0,distance / (gesture.size * .44)));
    strip.style.transformOrigin = gesture.dir === 1 ? 'left' : 'right';
    strip.style.transform = 'scaleX(' + ratio + ')';
    if (ratio >= 1) {
      reset();
      open();
    }
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) hero.addEventListener(event, reset);
  hero.addEventListener('click', e => {
    if (suppressTap && e.detail) e.stopImmediatePropagation();
    suppressTap = false;
  }, true);
}

// The divider compares the same local scan in place, at the same tilt.
// The album, draws and the actual foil worn in a duel stay untouched.
function printControls(sample) {
  const panel = div('se-lighting');
  const angle = node('input');
  angle.type = 'range';
  angle.min = '-60';
  angle.max = '60';
  angle.value = '0';
  angle.setAttribute('aria-label','Angle de la lumière');
  const degrees = node('output');
  const split = node('input');
  split.type = 'range';
  split.value = '50';
  split.setAttribute('aria-label','Part de la carte sans film');
  const divider = node('label','se-split',span('','Sans film'),split,span('','Avec film'));
  const toggle = button('Comparer', () => {
    toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true'));
    refresh();
  }, 'se-compare','se-link');
  toggle.setAttribute('aria-pressed','false');
  const illuminate = () => {
    const n = Number(angle.value);
    const label = (n > 0 ? '+' : '') + n + '°';
    degrees.textContent = label;
    angle.setAttribute('aria-valuetext', label);
    if (n) {
      sample.style.setProperty('--guide-x', (50 + n * .78) + '%');
      sample.style.setProperty('--guide-y', (44 + n * .36) + '%');
      sample.style.setProperty('--guide-angle', (110 + n * .37) + 'deg');
      sample.style.setProperty('--guide-phase', (50 + n * .8) + '%');
    }
    sample.classList.toggle('se-lit', n !== 0);
  };
  const divide = () => {
    sample.style.setProperty('--split', split.value + '%');
    split.setAttribute('aria-valuetext', split.value + ' % sans film');
  };
  const refresh = () => {
    const card = sample.firstChild;
    const scan = card.querySelector('.foil-scan');
    panel.hidden = !scan || card.dataset.rarity === 'common';
    const comparing = !panel.hidden && toggle.getAttribute('aria-pressed') === 'true';
    divider.hidden = !comparing;
    card.querySelector('.se-matte')?.remove();
    if (comparing) {
      const matte = span('se-matte','');
      matte.append(scan.cloneNode());
      scan.parentElement.append(matte);
    }
    illuminate();
    divide();
  };
  angle.oninput = illuminate;
  split.oninput = divide;
  panel.append(node('label','se-lamp',span('','Lumière'),angle,degrees),toggle,divider);
  return {panel,refresh};
}


export class SealedRoom {
  constructor(root, hooks) {
    this.root = root;
    this.hooks = hooks;
    this.product = PRODUCTS[0];
    this.kind = 'all';
    this.timers = [];
    this.album = restoreAlbum(hooks.read(ALBUM_KEY));
    this.mode = hooks.read(DRAW_MODE_KEY) === 'classic' ? 'classic' : 'standard';
    const logo = hooks.read(PACK_LOGO_KEY);
    this.logo = logo && logo.length <= 1000000 && setPackagingLogo(logo) ? logo : null;
    useCollection(this.album);
    this.exemplar = {id: SEALED_CARD_IDS[0], rarity:'secret'};

  }

  open() {
    this.bar = node('header', 'se-bar');
    this.content = div('se-content');
    this.notice = div('se-notice');
    this.notice.setAttribute('role','status');
    this.root.replaceChildren(this.bar, this.notice, this.content);
    this.catalogue();
  }

  dismiss(imported = false) {
    if (this.popup && !imported) return this.hidePopup();
    this.cancel();
    this.popup = null;
    this.root.replaceChildren();
    this.hooks.close(imported);
  }

  cancel() {
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
    stopPackSounds();
  }

  after(ms, fn) {
    this.timers.push(setTimeout(fn, ms));
  }

  screen(view) {
    this.cancel();
    this.refreshGuide = null;
    this.root.dataset.page = view;
    const catalogue = view === 'catalogue';
    const tab = (label, fn, id, active, mark) => {
      const b = button(label, fn, id, 'se-tab', mark);
      b.setAttribute('aria-pressed', String(active));
      return b;
    };
    const owned = span('se-amount', format(this.album.total));
    owned.id = 'se-owned';
    owned.dataset.total = this.album.total;
    const library = tab('Collection', () => this.library(), 'se-library', view === 'library', 'album');
    library.append(owned);
    const title = node('h2','se-brand', icon('star'), 'SCELLÉS');
    title.id = 'se-title';
    const soundButton = () => button(this.hooks.muted() ? 'Activer le son' : 'Couper le son', e => {
      this.hooks.toggle();
      const next = soundButton();
      e.currentTarget.replaceWith(next);
      next.focus();
      playPackSound('select');
    }, 'se-sound', 'se-icon', this.hooks.muted() ? 'mute' : 'sound');
    const nav = node('nav','se-nav',
      tab('Packs', () => this.catalogue(), catalogue ? 'se-catalogue' : 'se-back', catalogue, 'pack'),
      library, tab('Raretés', () => this.guide(), 'se-guide', view === 'guide', 'gem'));
    const settings = button('Logo et tirages', () => this.preferences(), 'se-settings','se-icon','settings');
    settings.disabled = view === 'opening';
    this.bar.replaceChildren(title, nav, settings, soundButton(), button('Fermer', () => this.dismiss(), 'se-close', 'se-icon','close'));
    this.content.replaceChildren();
    this.content.scrollTop = 0;
    this.notice.textContent = this.unsaved ? 'Stockage indisponible. Cette collection reste disponible jusqu’à la fermeture de la page.' : '';
  }

  catalogue() {
    this.screen('catalogue');
    const shelf = div('se-shelf');
    const products = div('se-products');
    const filters = div('se-filters');
    const stage = div('se-stage');
    const scroll = direction => products.scrollBy({left: direction * products.clientWidth * .85, behavior:reduced() ? 'instant' : 'smooth'});
    const arrows = div('se-controls',
      button('Produits précédents', () => scroll(-1), null, 'se-icon','left'),
      button('Produits suivants', () => scroll(1), null, 'se-icon','right'));
    shelf.append(div('se-shelf-head',filters,arrows),products);
    this.content.append(stage,shelf);
    const renderStage = product => {
      this.product = product;
      this.theme(product);
      for (const b of products.children) {
        const current = b.dataset.productId === product.id;
        b.setAttribute('aria-pressed', String(current));
        if (current) {
          const delta = b.getBoundingClientRect().left - products.getBoundingClientRect().left;
          if (delta < 0 || delta + b.offsetWidth > products.clientWidth)
            products.scrollLeft += delta - (products.clientWidth - b.offsetWidth) / 2;
        }
      }
      const pack = productPackaging(product,this.mode);
      const hero = button('', event => {
        if (event.target.closest('.pkg-fit')) this.unseal();
      }, null, 'se-hero');
      hero.setAttribute('aria-hidden','true');
      hero.tabIndex = -1;
      hero.append(pack);
      if (product.kind === 'booster') bindTear(hero, pack, () => this.unseal());
      const open = button('Ouvrir', () => this.unseal(), 'se-open', 'se-primary','open');
      const info = div('se-copy',
        div('se-kicker', product.format, span('', product.code)),
        node('h3','se-headline', product.name),
        node('p','se-desc', product.description),
        div('se-facts', div('',icon('pack'),product.composition),div('',icon('gem'),product.guarantee)),
        div('se-actions', open, button('Voir les raretés', () => this.guide(product), 'se-product-guide', 'se-link')),
        node('p','se-note',product.kind === 'booster'
          ? 'Glissez le doigt sur le haut du sachet pour le déchirer.'
          : 'Touchez l’emballage ou utilisez le bouton Ouvrir.'));
      if (this.album.last) info.append(button('Dernier tirage', () => this.summary(0), 'se-last','se-last','grid'));
      stage.replaceChildren(div('se-pedestal', hero), info);
    };
    const show = key => {
      this.kind = key;
      const visible = PRODUCTS.filter(p => key === 'all' || p.kind === key);
      for (const b of filters.children) b.setAttribute('aria-pressed', String(b.dataset.filter === key));
      products.replaceChildren();
      products.scrollLeft = 0;
      for (const product of visible) {
        const thumb = div('se-thumb', productPackaging(product,this.mode, {small:true}));
        const b = button('', () => {
          playPackSound('select');
          renderStage(product);
          this.content.scrollTop = 0;
        }, null,'se-product');
        Object.assign(b.dataset, {productId:product.id,kind:product.kind,count:product.count});
        b.append(thumb, span('se-product-name',product.format),span('se-product-size',product.count + (product.count === 1 ? ' carte' : ' cartes')));
        b.title = product.name;
        products.append(b);
      }
      renderStage(visible.includes(this.product) ? this.product : visible[0]);
    };
    for (const [key,label] of Object.entries(kinds)) {
      const filter = button(label, () => { playPackSound('select'); show(key); }, null, 'se-filter');
      filter.dataset.filter = key;
      filters.append(filter);
    }
    show(this.kind);
    const active = filters.querySelector('[aria-pressed="true"]');
    filters.scrollLeft = active.offsetLeft - filters.offsetLeft - 20;
    stage.querySelector('#se-open').focus({preventScroll:true});
  }

  theme(product) {
    this.root.style.setProperty('--glow', themes[product.theme]);
    this.root.style.setProperty('--mural', 'url("/sealed/' + product.theme + '.webp")');
  }

  unseal(repeat = false) {
    if (!['catalogue','summary'].includes(this.root.dataset.page)) return;
    const product = this.product;
    // Re-read the compact record before each new draw, including openings
    // made in other tabs. Retain session progress if storage is blocked.
    const raw = this.hooks.read(ALBUM_KEY);
    const stored = !this.unsaved && raw ? restoreAlbum(raw) : null;
    const base = stored && stored.total >= this.album.total ? stored : this.album;
    this.album = addProduct(base, product, Math.random, this.mode);
    this.save();
    this.openBatch(0,repeat);
  }

  save() {
    this.unsaved = !this.hooks.write(ALBUM_KEY,serializeAlbum(this.album));
    useCollection(this.album);
  }

  openBatch(index, repeat = false) {
    const {product, batches} = this.album.last;
    this.product = product;
    if (this.kind !== 'all' && this.kind !== product.kind) this.kind = 'all';
    this.theme(product);
    const current = !repeat && !index && this.content.querySelector('.se-hero .packaging');
    const part = index ? {...product, kind:batches[index].deck ? 'tuck':'booster',count:batches[index].cards.length,
      format:batches[index].label} : product;
    const pack = current || productPackaging(part,this.album.last.mode);
    this.screen('opening');
    const wrapper = div('se-hero', pack);
    const label = node('h3','se-opening-title',index ? part.format : product.name);
    const skip = button('Passer', () => this.reveal(index,0), 'se-skip','se-link');
    this.content.append(div('se-unwrapping',div('se-pedestal',wrapper),label,skip));
    const foil = ['booster','blister'].includes(part.kind);
    playPackSound(foil ? 'foil' : part.kind === 'tin' ? 'tin' : 'box');
    const quick = reduced();
    if (foil && !quick) this.after(285, () => playPackSound('tear'));
    pack.classList.add('is-opening');
    skip.focus({preventScroll:true});
    this.after(quick ? 60 : PACKAGING_OPEN_MS, () => this.reveal(index,0));
  }

  reveal(index, step) {
    const {product, batches} = this.album.last;
    const batch = batches[index];
    const card = batch.cards[step];
    const template = getSealedCard(card.id);
    const finish = FINISHES[card.rarity];
    this.screen('reveal');
    this.exemplar = card;
    const last = step === batch.cards.length - 1;
    const forward = () => last ? this.summary(index) : this.reveal(index, step + 1);
    const next = button(last ? 'Voir le lot' : 'Carte suivante', forward,'se-next-c','se-primary','right');
    const art = button('',forward,null,'se-pull');
    art.setAttribute('aria-label', cardName(card) + ' · ' + finish.label + ' · Continuer');
    const reveal = div('se-flip',createFoilCard(template,card.rarity));
    reveal.id = 'se-reveal';
    art.append(reveal);
    const counter = div('se-kicker', batches.length > 1 ? 'Lot ' + (index+1) + ' / ' + batches.length : product.format,
      span('',pad(step+1) + ' / ' + pad(batch.cards.length)));
    const meter = node('progress','se-meter');
    meter.setAttribute('aria-label','Cartes révélées');
    meter.max = batch.cards.length;
    meter.value = step+1;
    const row = div('se-actions',next);
    if (last) next.id = 'se-all';
    else row.append(button('Tout révéler', () => this.summary(index), 'se-all', 'se-link','grid'));
    const copy = div('se-copy',counter,meter,finishTag(card.rarity),
      node('h3','se-card-title',template.name),printBadge(card),node('p','se-desc',finish.description),row,
      button('Examiner la carte', () => this.inspect(card),'se-zoom','se-link','gem'));
    copy.setAttribute('aria-live','polite');
    const stage = div('se-stage se-revealing', div('se-pedestal', art), copy);
    stage.style.setProperty('--aura',shine[finish.level]);
    stage.dataset.level = finish.level;
    this.content.append(stage);
    playPackSound('flip');
    this.after(reduced() ? 20 : 270, () => playPackSound('shine',finish.level));
    next.focus({preventScroll:true});
  }

  print(card, inventory = false) {
    const b = button('', () => this.inspect(card), null, 'se-print');
    const label = cardName(card);
    b.append(createFoilCard(getSealedCard(card.id),card.rarity),
      finishTag(card.rarity),span('se-print-title',label),printBadge(card));
    if (inventory) b.append(span('se-qty','×' + format(card.count)));
    if (this.album.equipped.get(card.id) === card.rarity) b.classList.add('se-equipped');
    b.dataset.print = printKey(card);
    b.setAttribute('aria-label',label + ' · ' + FINISHES[card.rarity].label + ' · Proxy · ' + printCaption(card) + (inventory ? ' ×' + card.count : ''));
    return b;
  }

  summary(index) {
    this.screen('summary');
    const {product, batches} = this.album.last;
    this.theme(product);
    this.product = product;
    const batch = batches[index];
    const actions = div('se-actions');
    const move = index + 1 < batches.length;
    if (batch.deck) actions.append(button('Utiliser le Deck', () => this.useDeck(batch), 'se-import','se-primary','pack'));
    if (move) actions.append(button('Ouvrir le lot suivant', () => this.openBatch(index+1),'se-next-batch','se-primary','open'));
    else actions.append(button('Ouvrir à nouveau', () => this.unseal(true),'se-repeat',batch.deck ? 'se-link':'se-primary','open'));
    const head = div('se-page-head',div('',div('se-kicker',product.format),node('h3','',product.name)),actions);
    const note = div('se-receipt',icon('album'),product.count + (product.count === 1 ? ' carte ajoutée' : ' cartes ajoutées')
      + ' à la collection' + (batches.length > 1 ? ' · ' + batches.length + ' lots' : '')
      + ' · ' + drawLabel(this.album.last.mode));
    if (batches.length > 1) {
      const pick = select(batches.map((b,i) => [String(i),pad(i+1) + ' · ' + b.label + ' (' + b.cards.length + ')']),
        String(index),'Consulter un lot',value => this.summary(Number(value)));
      note.append(pick);
    }
    this.content.append(head,note);
    const list = div('se-grid');
    if (batch.deck) {
      this.content.append(node('h4','se-label','Main Deck · ' + batch.mainCount));
      list.append(...batch.cards.slice(0,batch.mainCount).map(card => this.print(card)));
      this.content.append(list);
      if (batch.mainCount < batch.cards.length) this.content.append(
        node('h4','se-label','Extra Deck · ' + (batch.cards.length - batch.mainCount)),
        div('se-grid', ...batch.cards.slice(batch.mainCount).map(card => this.print(card))));
    } else {
      list.append(...batch.cards.map(card => this.print(card)));
      this.content.append(list);
    }
    this.content.append(button('Retour aux packs',() => this.catalogue(),null,'se-link','left'));
    actions.firstChild.focus({preventScroll:true});
    playPackSound('complete');
  }

  library() {
    this.screen('library');
    const all = [...this.album.prints.values()].reverse();
    const unique = new Set(all.map(c => c.id)).size;
    const stats = div('se-kicker',format(unique) + ' / ' + SEALED_CARD_IDS.length + ' cartes différentes',
      span('',(100 * unique / SEALED_CARD_IDS.length).toLocaleString('fr-FR',{maximumFractionDigits:2}) + ' %'));
    const actions = div('se-actions');
    if (this.album.last) actions.append(button('Dernier tirage', () => this.summary(0), 'se-last','se-link','grid'));
    this.content.append(div('se-page-head',div('',stats,node('h3','','Ma collection')),actions));
    if (!all.length) {
      const first = button('Choisir un pack', () => this.catalogue(),null,'se-primary','pack');
      this.content.append(div('se-empty',icon('album'),node('p','','Ouvrez votre premier pack pour remplir le classeur.'),first));
      return first.focus();
    }
    const grid = div('se-grid');
    const footer = div('se-pagination');
    const note = node('p','se-note',format(this.album.opened) + ' produits ouverts · ' + all.length
      + ' variantes · Sauvegarde locale dans ce navigateur');
    let page = 0;
    const search = node('input');
    search.type = 'search';
    search.placeholder = 'Nom, numéro ou extension';
    search.setAttribute('aria-label','Rechercher dans la collection');
    const reset = () => { page = 0; draw(); };
    const rarity = select([['','Toutes les raretés'],...finishes],'','Filtrer par rareté',reset);
    const order = select([['recent','Derniers tirages'],['value','Rareté'],['qty','Quantité'],['name','Nom de carte']],
      'recent','Trier les cartes',reset);
    const status = select([['','Tous les proxies'],['listed','Raretés répertoriées'],['free','Finitions libres']],
      '','Filtrer par impression',reset);
    const tools = div('se-tools', search, rarity, order, status);
    const draw = () => {
      const q = normalized(search.value.trim());
      const found = all.filter(c => (!rarity.value || rarity.value === c.rarity)
        && (!status.value || isListed(c) === (status.value === 'listed'))
        && (!q || matchCard(c,q)));
      if (order.value === 'value') found.sort((a,b) => FINISHES[b.rarity].level - FINISHES[a.rarity].level);
      if (order.value === 'qty') found.sort((a,b) => b.count - a.count);
      if (order.value === 'name') found.sort((a,b) => cardName(a).localeCompare(cardName(b),'fr'));
      grid.replaceChildren(...found.slice(page*pageSize,(page+1)*pageSize).map(c => this.print(c,true)));
      footer.replaceChildren();
      if (!found.length) footer.append('Aucune carte ne correspond à cette recherche.');
      if (found.length <= pageSize) return;
      const turn = delta => { page += delta; draw(); this.content.scrollTop = 0; grid.firstChild.focus({preventScroll:true}); };
      const left = button('Page précédente', () => turn(-1),null,'se-icon','left');
      const right = button('Page suivante', () => turn(1),null,'se-icon','right');
      left.disabled = page === 0;
      right.disabled = (page+1)*pageSize >= found.length;
      footer.append(left,(page+1) + ' / ' + Math.ceil(found.length/pageSize),right);
    };
    search.oninput = reset;
    this.content.append(note, tools,grid,footer);
    draw();
    if (!matchMedia('(pointer:coarse)').matches) search.focus({preventScroll:true});
    else rarity.focus({preventScroll:true});
  }

  guide(product) {
    this.screen('guide');
    let recipe = product && productGuide(product, this.mode);
    const controls = div('se-keylist');
    const demo = div('se-demo');
    const anchor = div('se-guide-copy');
    const go = button(product ? 'Retour au pack' : 'Voir les packs', () => this.catalogue(),null,'se-link','left');
    const enlarged = div('se-sample');
    let current = this.exemplar.rarity, sampleId = this.exemplar.id, displayed;
    const mode = recipe
      ? select(recipe.map((lot, i) => [String(i), pad(i+1) + ' · ' + lot.label]),
        '0', 'Lot du produit', () => populate())
      : select([['listed','Exemples répertoriés'],['same','Comparer sur la même carte']],
        'listed','Mode de comparaison', () => {
          sampleId = displayed;
          update(current,false);
        });
    if (recipe?.length === 1) mode.disabled = true;
    const examples = node('select');
    examples.setAttribute('aria-label','Exemple de carte');
    const stats = div('se-print-stats');
    stats.setAttribute('aria-live','polite');
    const lighting = printControls(enlarged);
    const title = node('h3');
    const lot = () => recipe?.[Number(mode.value)];
    const show = id => {
      displayed = id;
      const template = getSealedCard(id);
      const f = FINISHES[current];
      enlarged.replaceChildren(createFoilCard(template,current));
      const scan = enlarged.querySelector('.foil-scan');
      scan?.addEventListener('error', () => {
        if (enlarged.isConnected && !enlarged.querySelector('.foil-scan')) lighting.refresh();
      }, {once:true});
      lighting.refresh();
      anchor.replaceChildren(finishTag(current), node('p','se-desc',f.description),
        printBadge({id,rarity:current}));
      const count = this.album.prints.get(printKey({id,rarity:current}))?.count ?? 0;
      stats.replaceChildren(div('se-owner', span('', 'Nº ' + passcode(id)),
        span('', count ? '×' + format(count) + ' en collection' : 'À collectionner')));
      if (recipe) {
        const batch = lot();
        const lines = new Map();
        batch.slots.forEach((slot,i) => {
          const chance = slot.find(row => row.rarity === current && row.ids.includes(id));
          if (!chance) return;
          const part = !batch.mainCount ? 'Position' : i < batch.mainCount ? 'Main Deck' : 'Extra Deck';
          const key = part + '/' + chance.weight + '/' + chance.total;
          if (!lines.has(key)) lines.set(key, { part, chance, positions:[] });
          const offset = part === 'Extra Deck' ? batch.mainCount : 0;
          lines.get(key).positions.push(i + 1 - offset);
        });
        for (const {part, chance, positions} of lines.values()) {
          const rate = (chance.weight / chance.total).toLocaleString('fr-FR',{style:'percent',maximumFractionDigits:2});
          const section = part === 'Position' && positions.length > 1 ? 'Positions' : part;
          stats.append(div('se-slot', span('',section + ' ' + positions.join(', ')), node('strong','',rate)));
        }
      }
    };
    examples.onchange = () => {
      sampleId = Number(examples.value);
      show(sampleId);
    };
    const pool = key => recipe
      ? [...new Set(lot().slots.flat().filter(row => row.rarity === key).flatMap(row => row.ids))]
      : SEALED_CARD_IDS.filter(n => hasPrintReference(n,key));
    const update = (id, sound) => {
      current = id;
      for (const b of controls.children) b.setAttribute('aria-pressed', String(b.dataset.finish === id));
      const ids = mode.value === 'same' ? [sampleId] : pool(id);
      const selectedId = ids.includes(sampleId) ? sampleId : ids[0];
      examples.replaceChildren(...ids.map(n => new Option(getSealedCard(n).name,n)));
      examples.value = String(selectedId);
      examples.disabled = ids.length === 1;
      show(selectedId);
      if (sound) playPackSound('shine',FINISHES[id].level);
    };
    const populate = () => {
      controls.replaceChildren();
      const offered = recipe && new Set(lot().slots.flat().map(row => row.rarity));
      const choices = finishes.filter(([id]) => !offered || offered.has(id));
      for (const [key, label] of choices) {
        const item = button(label, () => update(key,true),null,'se-swatch');
        item.style.setProperty('--tint',shine[FINISHES[key].level]);
        item.dataset.finish = key;
        if (recipe) {
          const count = pool(key).length;
          item.append(span('se-stock', String(count)));
          item.setAttribute('aria-label', label + ' · ' + count + (count === 1 ? ' carte' : ' cartes'));
        }
        controls.append(item);
      }
      title.textContent = choices.length + (choices.length > 1 ? ' finitions' : ' finition');
      update(choices.some(([key]) => key === current) ? current : choices[0][0],false);
    };
    demo.append(enlarged,anchor);
    populate();
    const options = div('se-guide-options',div('se-example',mode,examples),stats);
    if (recipe) options.append(node('p','se-note','Les taux indiquent la chance de cette rareté à chaque position. Le choix de la carte dépend des autres tirages du lot.'));
    const note = node('p','se-note');
    const productNote = () => drawLabel(this.mode) + ' · Tirages propres au jeu. Les nombres indiquent les cartes possibles par rareté.';
    note.textContent = recipe ? productNote()
      : 'Inclinez la carte au doigt ou réglez la lumière. Chaque aperçu est un proxy. Le code donne un exemple d’impression. L’illustration peut varier selon l’édition.';
    options.append(controls,lighting.panel,note);
    if (recipe) this.refreshGuide = () => {
      sampleId = displayed;
      recipe = productGuide(product,this.mode);
      note.textContent = productNote();
      populate();
    };
    this.content.append(div('se-page-head',div('',div('se-kicker',product?.name || 'Guide d’impression'),title),go),
      div('se-guide-layout',demo,options));
    go.focus({preventScroll:true});
  }

  preferences() {
    const close = button('Fermer les réglages', () => this.hidePopup(),'se-pref-close','se-icon','close');
    const status = node('p','se-note');
    status.setAttribute('role','status');
    const hint = node('p','se-desc');
    const describe = () => {
      hint.textContent = this.mode === 'standard'
        ? 'Chaque proxy reprend la rareté d’une impression répertoriée pour ce numéro. Les séries et les chances de tirage sont propres au jeu.'
        : 'La rareté est indépendante des impressions connues. Seules les cartes du catalogue peuvent être tirées.';
    };
    const mode = select(['standard','classic'].map(key => [key,drawLabel(key)]),this.mode,
      'Mode de tirage', value => {
        this.mode = value;
        describe();
        status.textContent = this.hooks.write(DRAW_MODE_KEY,value)
          ? 'Mode enregistré pour les prochains tirages.' : 'Mode valable pour cette session.';
      });
    describe();
    const image = node('img','se-logo-preview');
    image.alt = 'Logo des produits';
    const input = node('input');
    input.type = 'file';
    input.id = 'se-logo';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.setAttribute('aria-label','Choisir un logo');
    const restore = button('Rétablir le logo français', () => apply(null),'se-logo-reset','se-link');
    const refresh = () => {
      image.src = this.logo || '/sealed/marque-fr.webp';
      restore.disabled = !this.logo;
    };
    const apply = url => {
      if (!setPackagingLogo(url)) return void (status.textContent = 'Impossible d’appliquer cette image.');
      this.logo = url;
      refresh();
      status.textContent = this.hooks.write(PACK_LOGO_KEY,url ?? '')
        ? 'Logo enregistré sur cet appareil.' : 'Logo appliqué pour cette session.';
    };
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      input.disabled = restore.disabled = true;
      try {
        const url = await readPackLogo(file);
        if (input.isConnected) apply(url);
      } catch (error) {
        status.textContent = error.message;
      } finally {
        input.value = '';
        input.disabled = false;
        restore.disabled = !this.logo;
      }
    };
    refresh();
    const box = div('se-panel se-confirm se-prefs', close, node('h3','','Logo et tirages'),mode,hint,
      node('h4','','Logo des emballages'),image,input,
      node('p','se-note','PNG, JPEG ou WebP · 5 Mo maximum. Le fichier reste sur cet appareil.'),
      restore,status);
    this.showPopup(box,'se-preferences');
    this.modeBeforeSettings = this.mode;
  }

  showPopup(box, id) {
    this.previous = document.activeElement;
    this.popup = div('se-popup',box);
    this.popup.id = id;
    this.popup.setAttribute('role','dialog');
    this.popup.setAttribute('aria-modal','true');
    this.popup.setAttribute('aria-labelledby','se-popup-label');
    box.querySelector('h3').id = 'se-popup-label';
    this.popup.onclick = e => { if (e.target === this.popup) this.hidePopup(); };
    this.content.inert = this.bar.inert = true;
    this.root.append(this.popup);
    this.popup.querySelector('button').focus({preventScroll:true});
  }

  hidePopup() {
    const redraw = this.popup.id === 'se-preferences' && ['catalogue','guide'].includes(this.root.dataset.page)
      && this.modeBeforeSettings !== this.mode;
    this.preview?.dispose();
    this.preview = null;
    this.popup.remove();
    this.popup = null;
    this.content.inert = this.bar.inert = false;
    if (redraw && this.root.dataset.page === 'guide') this.refreshGuide?.();
    if (redraw && this.root.dataset.page === 'catalogue') {
      this.catalogue();
      this.bar.querySelector('#se-settings').focus({preventScroll:true});
    } else this.previous?.focus({preventScroll:true});
  }

  inspect(card) {
    this.exemplar = card;
    const qty = this.album.prints.get(printKey(card))?.count || 0;
    const template = getSealedCard(card.id);
    const message = node('p','se-note');
    message.setAttribute('role','status');
    const add = button('Ajouter à mon Deck', async () => {
      add.disabled = true;
      try {
        message.textContent = await this.hooks.addCard(card.id, () => message.isConnected);
        if (message.isConnected) playPackSound('store');
      } catch { message.textContent = 'Catalogue TCG indisponible. Réessayez dans un instant.'; }
      finally { add.disabled = false; }
    }, 'se-add','se-primary','pack');
    if (getTcgAdvancedRestriction(card.id).copyLimit === 0) {
      add.disabled = true;
      add.textContent = 'Interdite en TCG';
      message.textContent = 'Vous pouvez conserver cette carte dans la collection. La liste Advanced actuelle interdit son ajout au Deck.';
    }
    const close = button('Fermer la carte', () => this.hidePopup(), 'se-inspect-close','se-icon','close');
    const equip = button('', () => {
      const undo = this.album.equipped.get(card.id) === card.rarity;
      if (undo) this.album.equipped.delete(card.id);
      else this.album.equipped.set(card.id,card.rarity);
      this.save();
      this.hooks.refreshDeck();
      playPackSound('shine',FINISHES[card.rarity].level);
      message.textContent = this.unsaved ? 'Préférence valable pour cette session.' : undo
        ? 'Aspect d’origine rétabli.' : 'Finition appliquée à vos exemplaires visibles en duel.';
      for (const b of this.content.querySelectorAll('.se-print')) {
        if (b.dataset.print.startsWith(card.id + '/'))
          b.classList.toggle('se-equipped', !undo && b.dataset.print === printKey(card));
      }
      refresh();
    }, 'se-equip','se-link');
    const refresh = () => {
      const enabled = this.album.equipped.get(card.id) === card.rarity;
      equip.setAttribute('aria-pressed',String(enabled));
      equip.replaceChildren(icon('gem'),enabled ? 'Retirer la finition' : 'Porter en duel');
    };
    refresh();
    const buttons = div('se-actions',add);
    if (qty > 0 && card.rarity !== 'common') buttons.append(equip);
    const sample = div('se-sample',createFoilCard(template,card.rarity));
    if (template.card_type === 'monster') {
      const art = sample.firstChild;
      const model = button('Modèle 3D', async () => {
        if (this.preview) {
          this.preview.dispose();
          this.preview = null;
          sample.replaceChildren(art);
          model.lastChild.textContent = 'Modèle 3D';
          message.textContent = '';
          return;
        }
        model.disabled = true;
        try {
          const { CollectionPreview } = await import('./CollectionPreview.js');
          if (!sample.isConnected) return;
          const host = div('se-model');
          host.tabIndex = 0;
          host.setAttribute('aria-label','Pivoter avec les flèches ou le doigt');
          const pose = button('Défense', () => {
            const defense = !this.preview.defense;
            this.preview.setPose(defense ? 'defense' : 'attack');
            pose.firstChild.textContent = defense ? 'Attaque' : 'Défense';
          }, 'se-pose', 'se-link');
          const controls = div('se-turn',
            button('Tourner à gauche', () => this.preview.rotateBy(-Math.PI / 6), null, 'se-icon','left'),
            button('Recentrer', () => this.preview.recenter(),null,'se-icon','star'),
            button('Tourner à droite', () => this.preview.rotateBy(Math.PI / 6), null, 'se-icon','right'));
          if (!template.extra_type?.toLowerCase().includes('link')) controls.append(pose);
          sample.replaceChildren(host,controls);
          this.preview = new CollectionPreview(host, template);
          model.lastChild.textContent = 'Voir la carte';
          message.textContent = 'Faites glisser le monstre pour le tourner.';
        } catch {
          sample.replaceChildren(art);
          message.textContent = 'Aperçu 3D indisponible sur cet appareil.';
        } finally { model.disabled = false; }
      }, 'se-model', 'se-link','star');
      buttons.append(model);
    }
    const editions = references(card);
    const disclosure = node('details','se-sources',node('summary','',editions.length
      ? 'Proxy · ' + editions[0].code + (editions.length > 1 ? ' · ' + editions.length + ' références' : '')
      : 'Proxy · Finition libre'));
    const list = node('ul');
    const keys = editions.length ? [[card.rarity,'']] : finishes;
    for (const [key,label] of keys) {
      for (const ref of printReferences(card.id,key)) {
        list.append(node('li','',node('strong','',ref.code), ' · ',ref.expansion,
          ...(label ? [' · ' + label] : []), ...(ref.cid ? [' · Konami nº ' + ref.cid] : [])));
      }
    }
    disclosure.append(node('p','',editions.length
      ? 'Cette rareté existe pour ce numéro. Le visuel peut provenir d’une autre édition.'
      : 'Cette rareté est simulée. Voici les impressions répertoriées pour cette carte.'),
      list,node('small','','Sources YGOPRODeck et base Konami · Relevé partiel'));
    const box = div('se-panel se-detail',close,
      sample,div('se-detail-info',
        div('se-kicker','Nº ' + passcode(card.id),span('','×' + qty)),
        node('h3','se-card-title',template.name),finishTag(card.rarity),
        node('p','se-desc',FINISHES[card.rarity].description),disclosure,
        node('p','se-text',printDescription(template)),buttons,message));
    this.showPopup(box,'se-inspect');
    playPackSound('select');
  }

  useDeck(batch) {
    const perform = () => {
      if (this.popup) this.hidePopup();
      const error = this.hooks.importDeck(batch);
      if (error) this.notice.textContent = error;
      else this.dismiss(true);
    };
    if (!this.hooks.hasDeck()) return perform();
    const box = div('se-panel se-confirm',node('h3','','Remplacer votre Deck personnalisé ?'),
      node('p','se-desc','Le Main Deck, l’Extra Deck et le Side Deck seront remplacés. Votre collection restera intacte.'),
      div('se-actions',button('Annuler', () => this.hidePopup(), null, 'se-link'),
        button('Remplacer',perform,'se-confirm','se-primary')));
    this.showPopup(box,'se-replace');
  }
}

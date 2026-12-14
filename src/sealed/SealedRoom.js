import { PRODUCTS, getSealedCard, SEALED_CARD_IDS } from './Products.js';
import { ALBUM_KEY, addProduct, printKey, restoreAlbum, serializeAlbum } from './Album.js';
import { FINISHES, createFoilCard } from './Finishes.js';
import { createPackaging, PACKAGING_OPEN_MS } from './Packaging.js';
import { playPackSound, stopPackSounds } from './PackSounds.js';
import { useCollection } from './WornFinish.js';
import './Packaging.css';
import './SealedRoom.css';

const kinds = {all:'Tout', booster:'Boosters', deck:'Decks', tuck:'Tuckboxes', box:'Coffrets',
  display:'Displays', tin:'Tins', blister:'Blisters', calendar:'Calendriers'};
const themes = ['106 173 255','255 108 56','61 226 157','230 157 255','45 235 239','215 99 255'];
const shine = ['#c5cfe1','#d1efff','#6aefec','#ffdb71','#e0aaff','#ffafdc'];
const icons = {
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

export class SealedRoom {
  constructor(root, hooks) {
    this.root = root;
    this.hooks = hooks;
    this.product = PRODUCTS[0];
    this.kind = 'all';
    this.timers = [];
    this.album = restoreAlbum(hooks.read(ALBUM_KEY));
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
    this.bar.replaceChildren(title, nav, soundButton(), button('Fermer', () => this.dismiss(), 'se-close', 'se-icon','close'));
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
      const pack = createPackaging(product);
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
        div('se-actions', open, button('Voir les raretés', () => this.guide(product), null, 'se-link')),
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
        const thumb = div('se-thumb', createPackaging(product, {small:true}));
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
    this.album = addProduct(base, product);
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
    const pack = current || createPackaging(part);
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
      node('h3','se-card-title',template.name),node('p','se-desc',finish.description),row,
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
      finishTag(card.rarity),span('se-print-title',label));
    if (inventory) b.append(span('se-qty','×' + format(card.count)));
    if (this.album.equipped.get(card.id) === card.rarity) b.classList.add('se-equipped');
    b.dataset.print = printKey(card);
    b.setAttribute('aria-label',label + ' · ' + FINISHES[card.rarity].label + (inventory ? ' ×' + card.count : ''));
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
      + ' à la collection' + (batches.length > 1 ? ' · ' + batches.length + ' lots' : ''));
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
    search.placeholder = 'Nom ou numéro de carte';
    search.setAttribute('aria-label','Rechercher dans la collection');
    const reset = () => { page = 0; draw(); };
    const rarity = select([['','Toutes les raretés'],...finishes],'','Filtrer par rareté',reset);
    const order = select([['recent','Derniers tirages'],['value','Rareté'],['qty','Quantité'],['name','Nom de carte']],
      'recent','Trier les cartes',reset);
    const tools = div('se-tools', search, rarity, order);
    const draw = () => {
      const q = normalized(search.value.trim());
      const found = all.filter(c => (!rarity.value || rarity.value === c.rarity)
        && (!q || normalized(cardName(c) + ' ' + String(c.id).padStart(8,'0')).includes(q)));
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
    const choices = product ? finishes.filter(([id]) => product.rarities.includes(id)) : finishes;
    const sample = getSealedCard(this.exemplar.id);
    const controls = div('se-keylist');
    const demo = div('se-demo');
    const anchor = div('se-guide-copy');
    const go = button(product ? 'Retour au pack' : 'Voir les packs', () => this.catalogue(),null,'se-link','left');
    const enlarged = div('se-sample');
    const update = (id, sound) => {
      const f = FINISHES[id];
      for (const b of controls.children) b.setAttribute('aria-pressed', String(b.dataset.finish === id));
      enlarged.replaceChildren(createFoilCard(sample,id));
      anchor.replaceChildren(finishTag(id), node('p','se-desc',f.description));
      if (sound) playPackSound('shine',f.level);
    };
    for (const [key, label] of choices) {
      const item = button(label, () => update(key,true),null,'se-swatch');
      item.style.setProperty('--tint',shine[FINISHES[key].level]);
      item.dataset.finish = key;
      controls.append(item);
    }
    demo.append(enlarged,anchor);
    const selected = choices.some(([k]) => k === this.exemplar.rarity) ? this.exemplar.rarity : choices[0][0];
    update(selected,false);
    this.content.append(div('se-page-head',div('',div('se-kicker',product?.name || 'Guide d’impression'),
      node('h3','',choices.length + (choices.length > 1 ? ' finitions' : ' finition'))),go),
      div('se-guide-layout',demo,div('',node('p','se-desc','Choisissez une finition, puis inclinez la carte avec le pointeur ou le doigt.'),
        controls,node('p','se-note','Aperçu sur une même carte. Les variantes simulées sont indépendantes des éditions imprimées.'))));
    go.focus({preventScroll:true});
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
    this.preview?.dispose();
    this.preview = null;
    this.popup.remove();
    this.popup = null;
    this.content.inert = this.bar.inert = false;
    this.previous?.focus({preventScroll:true});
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
    if (card.rarity !== 'common') buttons.append(equip);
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
    const box = div('se-panel se-detail',close,
      sample,div('se-detail-info',
        div('se-kicker','Nº ' + String(card.id).padStart(8,'0'),span('','×' + qty)),
        node('h3','se-card-title',template.name),finishTag(card.rarity),
        node('p','se-desc',FINISHES[card.rarity].description),
        node('p','se-text',template.desc || template.type || ''),buttons,message));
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

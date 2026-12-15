import { showGalleryIdentity } from './GalleryIdentity.js';
import './GalleryIdentity.css';
import './MonsterGallery.css';
import { getCardCroppedImageUrl } from '../cards.js';
import { applyPortrait } from './ProxyPortraits.js';
import { mountArtwork } from './LocalArtwork.js';
import { galleryPage, galleryResults, galleryType, monsterArtwork } from './MonsterGalleryCatalogue.js';
import { MonsterGalleryPreview } from './MonsterGalleryPreview.js';
import { referenceView } from './MonsterGalleryReferences.js';
import { resolveCombatVisualProfile } from './CombatVisualProfiles.js';

export { galleryCatalogue } from './MonsterGalleryCatalogue.js';

const attributes = { DARK: 'Ténèbres', EARTH: 'Terre', FIRE: 'Feu', LIGHT: 'Lumière',
  WATER: 'Eau', WIND: 'Vent', DIVINE: 'Divin' };
const ranks = value => Number.isInteger(value) && value >= 0 ? String(value) : '?';
const label = card => card.extra_type === 'link' ? 'Lien ' + card.linkRating
  : card.extra_type === 'xyz' ? 'Rang ' + card.rank : 'Niv. ' + card.level;
const count = number => number.toLocaleString('fr-FR');
const size = 12;

const credits = {
  reference: 'Illustration locale · Cadrage prédéfini',
  bundled: 'Illustration fournie · Cadrage manuel',
  personal: 'Import personnel · Cadrage manuel',
  portrait: 'Proxy · Portrait du modèle 3D'
};

function mountPortrait(node, card) {
  if (mountArtwork(node, card.id)) {
    node.addEventListener('artwork-unavailable', () => {
      if (node.isConnected) applyPortrait(node, card.id);
    }, { once: true });
    return;
  }
  if (applyPortrait(node, card.id)) return;
  const src = getCardCroppedImageUrl(card.id);
  if (src !== '/custom-card-back.png') {
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    node.append(image);
  } else {
    node.dataset.attribute = card.attribute;
    node.textContent = attributes[card.attribute] || card.attribute;
  }
}

export class MonsterGallery {
  constructor(root, catalogue, actions) {
    this.root = root;
    this.catalogue = catalogue;
    this.actions = actions;
    this.page = 0;
    this.$ = id => root.querySelector('#mg-' + id);
    const $ = this.$;
    // Static shell only. All card metadata and feedback use textContent.
    root.innerHTML = `
      <div class="mg-layout">
        <header><div><small>DUEL 2.5D &nbsp; / &nbsp; MODÈLES 3D</small><h2 id="mg-title">Galerie des monstres</h2></div>
          <div class="mg-nav"><button id="mg-mute"></button><button id="mg-close">Fermer &nbsp; ×</button></div></header>
        <section class="mg-browse" aria-label="Catalogue des monstres">
          <div class="mg-filters">
            <input type="search" id="mg-query" placeholder="Nom FR/EN ou nº" aria-label="Nom français, anglais ou numéro de carte">
            <select id="mg-mode" aria-label="Modèles et format">
              <option value="individual">3D individuelle</option>
              <option value="recent">Nouveautés V13</option><option value="previous">Ajouts V12</option>
              <option value="v11">Ajouts V11</option>
              <optgroup label="Visuel">
                <option value="illustrated">Illustrations</option>
                <option value="reference">Cadrage prédéfini</option>
                <option value="bundled">Ajouts locaux</option>
                <option value="personal">Mes imports</option>
                <option value="portrait">Proxys 3D</option>
              </optgroup>
              <option value="all">Tout le catalogue</option>
              <option value="tcg">Jouables en TCG</option>
              <option value="extra">Extra Deck</option>
              <option value="forbidden">Interdites en TCG</option><option value="outside">Hors TCG</option>
            </select>
            <select id="mg-race" aria-label="Type"><option value="">Tous les Types</option></select>
            <select id="mg-attribute" aria-label="Attribut"><option value="">Tous les Attributs</option></select>
          </div>
          <div class="mg-coverage">
            <span id="mg-coverage"></span>
            <meter id="mg-meter" min="0" max="1" value="0" aria-labelledby="mg-coverage"></meter>
          </div>
          <div class="mg-pager"><output id="mg-count"></output>
            <button id="mg-prev" aria-label="Page précédente">‹</button>
            <label class="mg-jump"><input type="text" inputmode="numeric" id="mg-page" aria-label="Aller à la page">
              <span id="mg-pages"></span></label>
            <button id="mg-next" aria-label="Page suivante">›</button></div>
          <div id="mg-grid"></div>
          <button id="mg-reset" hidden>Effacer les filtres et voir tout le catalogue</button>
        </section>
        <section id="mg-view" aria-labelledby="mg-name">
          <div class="mg-bar"><div><small id="mg-code"></small><h3 id="mg-name"></h3></div><span id="mg-attribute-tag"></span></div>
          <div class="gallery-reference"><span id="mg-credit"></span>
            <a id="mg-official" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a>
          </div>
          <div id="mg-comparison" hidden>
            <button id="mg-compare" aria-pressed="false">Comparer à la carte</button>
            <button id="mg-overlay" aria-pressed="false" hidden>Superposer</button>
            <button id="mg-whole" aria-pressed="false" hidden>Vue entière</button>
          </div>
          <div class="mg-stage" id="mg-stage">
            <div class="mg-frames">
              <div id="mg-source" role="img" aria-describedby="mg-credit" hidden></div>
              <div id="mg-host" tabindex="0" aria-label="Rotation au doigt ou à la souris. Flèches du clavier pour tourner et incliner."></div>
              <div id="mg-divider" hidden aria-hidden="true"></div>
            </div>
            <small id="mg-model"></small>
            <button id="mg-back" aria-label="Monstre précédent">‹</button>
            <button id="mg-forward" aria-label="Monstre suivant">›</button>
            <div class="mg-view-tools">
              <button id="mg-left" aria-label="Tourner à gauche">↶</button>
              <button id="mg-center" aria-label="Recentrer et réinitialiser le zoom">◎</button>
              <button id="mg-right" aria-label="Tourner à droite">↷</button>
              <button id="mg-up" aria-label="Voir de plus haut" title="Voir de plus haut">↑</button>
              <button id="mg-down" aria-label="Voir de plus bas" title="Voir de plus bas">↓</button>
              <input id="mg-zoom" aria-label="Zoom" type="range" value="1" min=".75" max="1.8" step=".05">
            </div>
          </div>
          <label id="mg-split" hidden>Carte
            <input id="mg-reveal" type="range" min="0" max="100" value="50" aria-label="Part visible du modèle 3D">
            Modèle 3D
          </label>
          <div class="mg-stats"><span id="mg-type"></span><strong id="mg-atk"></strong><strong id="mg-def"></strong></div>
          <div id="mg-controls"><button id="mg-pose">Défense</button><button id="mg-summon">Invocation</button><button id="mg-attack">Attaque</button></div>
          <div id="mg-timeline">
            <label id="mg-action" for="mg-time">Attaque</label>
            <input id="mg-time" type="range" min="0" max="100" value="0" aria-label="Décomposer l’animation">
            <button id="mg-stop" disabled>Repos</button>
          </div>
          <details id="mg-text"><summary>Texte de la carte</summary><p id="mg-description"></p></details>
          <div class="mg-actions"><span id="mg-format"></span><button id="mg-add">+ Ajouter au Deck</button></div>
          <div id="mg-note" role="status"></div>
        </section>
      </div>`;
    if (!actions.close) $('close').hidden = true;
    if (!actions.addCard) $('add').hidden = true;
    $('close').onclick = actions.close;
    $('mute').hidden = !actions.toggle;
    $('mute').onclick = () => { actions.toggle(); this.soundLabel(); };
    $('back').onclick = () => this.navigate(-1);
    $('forward').onclick = () => this.navigate(1);
    $('compare').onclick = () => {
      this.wantsComparison = !this.comparing;
      this.compare(this.wantsComparison);
    };
    $('overlay').onclick = () => {
      this.overlay = !this.overlay;
      this.layoutComparison();
    };
    $('reveal').oninput = () => this.reveal();
    const divider = $('divider');
    divider.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || this.drag != null) return;
      event.preventDefault();
      divider.setPointerCapture(event.pointerId);
      this.drag = event.pointerId;
    };
    divider.onpointermove = event => {
      if (event.pointerId !== this.drag) return;
      const { left, width } = divider.parentElement.getBoundingClientRect();
      if (!width) return;
      $('reveal').value = String(Math.round(100 * (1 - (event.clientX - left) / width)));
      this.reveal();
    };
    divider.onpointerup = divider.onpointercancel = divider.onlostpointercapture = event => {
      if (event.pointerId === this.drag) this.stopDrag();
    };
    $('whole').onclick = () => {
      this.whole = !this.whole;
      $('zoom').value = '1';
      this.preview.zoom(1);
      this.preview.recenter();
      this.framing();
    };
    for (const key of ['race', 'attribute']) {
      const display = name => key === 'attribute' ? attributes[name] || name : galleryType(name);
      const values = [...new Set(catalogue.map(({ card }) => card[key]))].filter(Boolean);
      for (const name of values.sort((a, b) => display(a).localeCompare(display(b), 'fr'))) {
        $(key).add(new Option(display(name), name));
      }
    }
    for (const key of ['query', 'mode', 'race', 'attribute']) {
      $(key).oninput = () => {
        if (key === 'query') {
          clearTimeout(this.searchDelay);
          this.searchDelay = setTimeout(() => this.filter(), 120);
        } else {
          if (key === 'mode') this.wantsComparison = ['reference', 'illustrated', 'bundled', 'personal'].includes($('mode').value);
          this.filter();
        }
      };
    }
    $('reset').onclick = () => {
      $('query').value = $('race').value = $('attribute').value = '';
      $('mode').value = 'all';
      this.wantsComparison = false;
      this.filter();
      $('query').focus();
    };
    $('next').onclick = () => this.draw(this.page + 1);
    $('prev').onclick = () => this.draw(this.page - 1);
    $('page').onfocus = () => $('page').select();
    $('page').onchange = () => {
      const value = galleryPage($('page').value, Math.ceil(this.results.length / size));
      if (value !== null && value !== this.page) this.draw(value);
      else $('page').value = String(this.page + 1);
    };
    $('page').onkeydown = event => {
      if (!['Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') $('page').value = String(this.page + 1);
      else $('page').onchange();
      $('page').blur();
    };
    $('host').addEventListener('token-atlas-preview-unavailable', () => this.fallback());
    $('source').addEventListener('artwork-unavailable', () => this.unavailable());
    $('host').addEventListener('artwork-unavailable', () => this.unavailable());
    $('left').onclick = () => this.preview?.rotateBy(-Math.PI / 6);
    $('right').onclick = () => this.preview?.rotateBy(Math.PI / 6);
    $('up').onclick = () => this.preview?.tilt(15);
    $('down').onclick = () => this.preview?.tilt(-15);
    $('host').addEventListener('keydown', e => {
      if (this.preview?.referenceCamera || e.altKey || e.ctrlKey || e.metaKey || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      this.preview?.tilt(e.key === 'ArrowUp' ? 15 : -15);
    });
    $('center').onclick = () => {
      $('zoom').value = '1';
      this.preview?.zoom(1);
      this.preview?.recenter();
    };
    $('zoom').oninput = () => this.preview?.zoom(Number($('zoom').value));
    $('pose').onclick = () => this.togglePose();
    $('time').oninput = () => {
      const value = Number($('time').value);
      if (this.action === 'attack' && this.preview?.defense) this.togglePose();
      this.preview?.seek(this.action, value / 100);
    };
    $('stop').onclick = () => {
      this.preview?.stopAnimation();
      this.preview?.render();
    };
    for (const kind of ['attack', 'summon']) {
      $(kind).onclick = () => {
        this.action = kind;
        this.progress(null);
        if (kind === 'attack' && this.preview?.defense) this.togglePose();
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.preview?.animate(kind);
        else {
          this.preview?.seek(kind, .5);
          $('note').textContent = 'Mouvement réduit · Faites glisser le curseur pour explorer la pose.';
        }
        actions[kind]?.(resolveCombatVisualProfile({ kind, card: this.selection.card }).id);
      };
    }
    $('add').onclick = async () => {
      const selected = this.selection;
      const current = () => selected === this.selection;
      $('add').disabled = true;
      try {
        const feedback = await actions.addCard(selected.card.id, current);
        if (current()) $('note').textContent = feedback || '';
      } catch {
        if (current()) $('note').textContent = 'Ajout impossible. Vérifiez le Deck.';
      } finally {
        if (current()) $('add').disabled = false;
      }
    };
  }

  progress(value) {
    const $ = this.$;
    const percent = Math.round(100 * (value ?? 0));
    const label = this.action === 'summon' ? 'Invocation' : 'Attaque';
    $('action').textContent = label;
    $('time').value = String(percent);
    $('time').setAttribute('aria-valuetext', label + ' · ' + percent + ' %');
    $('stop').disabled = value == null;
  }

  open() {
    this.root.scrollTop = 0;
    this.soundLabel();
    this.filter(this.page, this.lastId);
  }

  soundLabel() {
    const muted = this.actions.muted?.() === true;
    this.$('mute').textContent = muted ? 'Son coupé' : 'Son actif';
    this.$('mute').setAttribute('aria-pressed', String(!muted));
  }

  navigate(delta) {
    const index = this.results.findIndex(item => item.card.id === this.lastId) + delta;
    const next = this.results[index];
    if (!next) return;
    if (Math.floor(index / size) !== this.page) this.draw(Math.floor(index / size), next.card.id);
    else this.select(next);
  }

  filter(page = 0, initial) {
    clearTimeout(this.searchDelay);
    const $ = this.$;
    this.stopDrag();
    // Coverage always uses the full Type and Attribute search.
    const pool = galleryResults(this.catalogue, {
      query: $('query').value, race: $('race').value, attribute: $('attribute').value
    });
    const unique = pool.reduce((sum, entry) => sum + Number(entry.individual), 0);
    const ratio = pool.length ? unique / pool.length : 0;
    const percent = ratio.toLocaleString('fr-FR', { style: 'percent', maximumFractionDigits: 2 });
    $('coverage').textContent = pool.length
      ? '3D individuelle · ' + count(unique) + ' / ' + count(pool.length) + ' · ' + percent
      : 'Aucun monstre trouvé';
    $('meter').value = ratio;
    this.results = galleryResults(pool, { mode: $('mode').value });
    this.draw(page, initial);
  }

  draw(page, initial) {
    const $ = this.$;
    const pages = Math.ceil(this.results.length / size);
    this.page = Math.max(0, Math.min(page, pages - 1));
    const start = this.page * size;
    const items = this.results.slice(start, start + size);
    $('grid').replaceChildren();
    $('count').textContent = count(this.results.length) + (this.results.length === 1 ? ' monstre' : ' monstres');
    $('page').value = String(pages ? this.page + 1 : 0);
    $('page').disabled = pages <= 1;
    $('pages').textContent = '/ ' + pages;
    $('prev').disabled = !this.page;
    $('next').disabled = this.page + 1 >= pages;
    $('view').hidden = !items.length;
    $('reset').hidden = !!items.length;
    if (!items.length) {
      this.preview?.stopAnimation();
      this.preview?.setVisible(false);
      this.clearSource();
      $('official').removeAttribute('href');
      this.selection = null;
      return;
    }
    for (const item of items) {
      const button = document.createElement('button');
      const portrait = document.createElement('span');
      const name = document.createElement('span');
      portrait.className = 'mg-portrait';
      portrait.setAttribute('aria-hidden', 'true');
      mountPortrait(portrait, item.card);
      name.textContent = item.identity.name;
      name.lang = item.identity.lang;
      button.title = item.identity.label;
      button.setAttribute('aria-label', item.identity.label);
      button.dataset.id = item.card.id;
      button.append(portrait, name);
      button.onclick = () => this.select(item);
      $('grid').append(button);
    }
    this.select(items.find(i => i.card.id === initial) || items[0]);
  }

  select(item) {
    const $ = this.$;
    const { card, individual, limit } = item;
    const source = monsterArtwork(card.id);
    this.selection = { card, source, name: [item.identity.name, item.identity.other].filter(Boolean).join(' · ') };
    $('credit').textContent = credits[source];
    $('credit').dataset.origin = source;
    this.action = 'attack';
    this.progress(null);
    this.lastId = card.id;
    $('back').disabled = this.results[0] === item;
    $('forward').disabled = this.results.at(-1) === item;
    const grid = $('grid');
    for (const button of grid.children) {
      const selected = button.dataset.id === card.id;
      button.setAttribute('aria-pressed', String(selected));
      if (selected && grid.scrollWidth > grid.clientWidth) {
        grid.scrollLeft += button.getBoundingClientRect().left - grid.getBoundingClientRect().left
          - (grid.clientWidth - button.clientWidth) / 2;
      }
    }
    showGalleryIdentity($, item);
    $('code').textContent = item.identity.numberLabel + '   /   ' + galleryType(card.race);
    $('attribute-tag').textContent = attributes[card.attribute] || card.attribute;
    $('model').textContent = !individual ? 'Silhouette partagée'
      : source === 'portrait' ? 'Interprétation sans image locale' : 'Modèle avec illustration';
    $('atk').textContent = 'ATK ' + ranks(card.atk);
    $('def').textContent = card.extra_type === 'link' ? '' : 'DEF ' + ranks(card.def);
    $('type').textContent = label(card) + (card.isPendulumMonster ? ' · Échelles ' + card.lscale + ' / ' + card.rscale : '')
      + (card.extra_type === 'link' ? '  ' + (card.linkArrows || []).map(key =>
        ({ top: '↑', bottom: '↓', left: '←', right: '→', top_left: '↖', top_right: '↗', bottom_left: '↙', bottom_right: '↘' })[key.replace('-', '_')]).join(' ') : '');
    $('description').textContent = card.desc || card.rulesText || '';
    $('text').hidden = !$('description').textContent;
    $('format').textContent = limit == null ? 'Hors TCG' : ['Interdite en TCG', 'TCG · Limitée', 'TCG · Semi-limitée', 'TCG · 3 exemplaires maximum'][limit];
    $('add').disabled = !limit;
    $('note').textContent = '';
    $('zoom').value = '1';
    $('pose').disabled = card.extra_type === 'link';
    $('pose').textContent = 'Défense';
    const available = individual && source !== 'portrait';
    $('comparison').hidden = !available;
    this.comparing = Boolean(available && this.wantsComparison);
    try {
      if (!this.preview) {
        $('host').replaceChildren();
        this.preview = new MonsterGalleryPreview($('host'), card);
      } else {
        this.preview.defense = false;
        this.preview.comparing = this.comparing;
        this.preview.setAvatar(card);
        this.preview.setVisible(true);
      }
      this.preview.onProgress = value => this.progress(value);
      $('controls').hidden = $('timeline').hidden = $('zoom').parentElement.hidden = false;
      this.compare(this.comparing);
    } catch { this.fallback(); }
  }

  clearSource() {
    const source = this.$('source');
    source.replaceChildren();
    source.removeAttribute('aria-label');
    source.hidden = true;
  }

  unavailable() {
    if (!this.selection) return;
    const $ = this.$;
    if (this.comparing) this.compare(false);
    $('comparison').hidden = true;
    $('credit').dataset.origin = 'portrait';
    $('credit').textContent = credits.portrait;
    if (this.preview) $('model').textContent = 'Modèle 3D';
    $('note').textContent = this.selection.source === 'personal'
      ? 'Import personnel indisponible.' : 'Illustration locale indisponible.';
  }

  compare(active) {
    const $ = this.$;
    const selected = this.selection;
    const calibrated = selected.source === 'reference';
    this.clearSource();
    const source = $('source');
    if (active) {
      source.setAttribute('aria-label', 'Illustration de ' + selected.name);
      if (calibrated) {
        const image = document.createElement('img');
        image.alt = '';
        image.onerror = () => {
          if (this.selection !== selected || !image.isConnected) return;
          this.unavailable();
        };
        image.src = getCardCroppedImageUrl(selected.card.id);
        source.append(image);
      } else if (!mountArtwork(source, selected.card.id)) {
        // A personal scan can be deleted between visits to the gallery.
        this.clearSource();
        active = false;
        $('comparison').hidden = true;
        $('note').textContent = 'Illustration indisponible.';
      }
    }
    this.comparing = active;
    $('compare').setAttribute('aria-pressed', String(active));
    $('compare').textContent = active ? 'Modèle seul' : 'Comparer à la carte';
    $('overlay').hidden = !active;
    $('up').hidden = $('down').hidden = active && calibrated;
    $('model').hidden = active;
    $('source').hidden = !active;
    $('zoom').value = '1';
    this.layoutComparison();
    this.preview?.compare(active);
    this.framing();
  }

  framing() {
    const button = this.$('whole');
    button.hidden = !this.comparing || !(referenceView(this.lastId)?.magnification > 1);
    button.setAttribute('aria-pressed', String(!!this.whole));
    button.textContent = this.whole ? 'Cadrage carte' : 'Vue entière';
    this.preview?.fullView(!!this.whole);
  }

  layoutComparison() {
    this.stopDrag();
    const $ = this.$;
    const overlay = Boolean(this.comparing && this.overlay);
    $('stage').classList.toggle('mg-pair', this.comparing);
    $('stage').classList.toggle('mg-overlay', overlay);
    $('overlay').textContent = overlay ? 'Côte à côte' : 'Superposer';
    $('overlay').setAttribute('aria-pressed', String(overlay));
    $('split').hidden = !overlay;
    $('reveal').value = '50';
    this.reveal();
    this.preview?.render();
  }

  stopDrag() {
    if (this.drag == null) return;
    const id = this.drag;
    this.drag = null;
    const divider = this.$('divider');
    if (divider.hasPointerCapture(id)) divider.releasePointerCapture(id);
    this.reveal();
  }

  reveal() {
    const $ = this.$;
    const value = Number($('reveal').value);
    $('stage').style.setProperty('--mg-edge', (100 - value) + '%');
    $('reveal').setAttribute('aria-valuetext', value + ' % du modèle 3D');
    $('divider').hidden = $('split').hidden || (this.drag == null && (value === 0 || value === 100));
  }

  togglePose() {
    const preview = this.preview;
    if (!preview || this.selection.card.extra_type === 'link') return;
    preview.setPose(preview.defense ? 'attack' : 'defense');
    preview.zoom(Number(this.$('zoom').value));
    this.$('pose').textContent = preview.defense ? 'Position ATK' : 'Défense';
  }

  fallback() {
    const $ = this.$;
    this.preview?.dispose();
    this.preview = null;
    if (!this.selection) return;
    this.compare(false);
    $('comparison').hidden = true;
    $('controls').hidden = $('timeline').hidden = $('zoom').parentElement.hidden = true;
    $('host').replaceChildren();
    const fallback = document.createElement('span');
    fallback.className = 'mg-portrait';
    mountPortrait(fallback, this.selection.card);
    $('host').append(fallback);
    $('model').textContent = 'Aperçu fixe · WebGL indisponible';
  }

  close() {
    this.stopDrag();
    clearTimeout(this.searchDelay);
    this.preview?.dispose();
    this.preview = this.selection = null;
    this.clearSource();
    this.$('official').removeAttribute('href');
    this.$('grid').replaceChildren();
    this.$('host').replaceChildren();
  }
}

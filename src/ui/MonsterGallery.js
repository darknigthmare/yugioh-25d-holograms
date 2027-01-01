import { showGalleryIdentity } from './GalleryIdentity.js';
import './GalleryIdentity.css';
import './MonsterGallery.css';
import './GalleryArtwork.css';
import { artworkFirst, galleryOrigin, galleryThumbnail, GalleryViewer, sourceOptions, viewerMarkup } from './GalleryArtwork.js';
import { artworkVariants } from './ArtworkVariants.js';
import { galleryPage, galleryResults, galleryType } from './MonsterGalleryCatalogue.js';
import { resolveCombatVisualProfile } from './CombatVisualProfiles.js';
import {MonsterModelComparison} from './MonsterModelComparison.js';

export { galleryCatalogue } from './MonsterGalleryCatalogue.js';

const attributes = { DARK: 'Ténèbres', EARTH: 'Terre', FIRE: 'Feu', LIGHT: 'Lumière',
  WATER: 'Eau', WIND: 'Vent', DIVINE: 'Divin' };
const ranks = value => Number.isInteger(value) && value >= 0 ? String(value) : '?';
const label = card => card.extra_type === 'link' ? 'Lien ' + card.linkRating
  : card.extra_type === 'xyz' ? 'Rang ' + card.rank : 'Niv. ' + card.level;
const count = number => number.toLocaleString('fr-FR');
const size = 12;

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
        <header><div><small>DUEL 2.5D &nbsp; / &nbsp; CATALOGUE</small><h2 id="mg-title">Galerie des monstres</h2></div>
          <div class="mg-nav"><button id="mg-mute"></button><button id="mg-close">Fermer &nbsp; ×</button></div></header>
        <section class="mg-browse" aria-label="Catalogue des monstres">
          <div class="mg-filters">
            <input type="search" id="mg-query" placeholder="Nom, numéro, CID ou édition" aria-label="Nom français ou anglais, numéro, CID ou édition">
            <select id="mg-images" aria-label="Visuel"><option value="">Tous les visuels</option>${sourceOptions}</select>
            <select id="mg-mode" aria-label="Format">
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
          <button id="mg-compare" aria-expanded="false" aria-controls="mg-model-panel">Comparer en 3D</button>
          <div id="mg-inspection"><div class="mg-stage" id="mg-stage">
            <button id="mg-back" aria-label="Monstre précédent">‹</button>
            <div id="mg-host">${viewerMarkup('mg')}</div>
            <button id="mg-forward" aria-label="Monstre suivant">›</button>
          </div><section id="mg-model-panel" hidden aria-label="Comparaison du modèle du Duel">
            <div id="mg-model-host" tabindex="0" aria-label="Rotation du modèle avec les flèches"></div>
            <nav class="mg-model-controls"><button id="mg-model-left" aria-label="Tourner le modèle à gauche">↶</button><button id="mg-model-center">Recentrer</button><button id="mg-model-right" aria-label="Tourner le modèle à droite">↷</button></nav>
            <label><input id="mg-model-reference" type="checkbox"> Vue de l’illustration</label>
            <p id="mg-model-status" role="status"></p><button id="mg-model-export">Exporter le relevé visuel</button>
          </section></div>
          <div class="mg-stats"><span id="mg-type"></span><strong id="mg-atk"></strong><strong id="mg-def"></strong></div>
          <div id="mg-controls"><button id="mg-summon">Son d’invocation</button><button id="mg-attack">Son d’attaque</button></div>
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
    this.viewer = new GalleryViewer($);
    this.comparison=new MonsterModelComparison(root,$);
    for (const key of ['race', 'attribute']) {
      const display = name => key === 'attribute' ? attributes[name] || name : galleryType(name);
      const values = [...new Set(catalogue.map(({ card }) => card[key]))].filter(Boolean);
      for (const name of values.sort((a, b) => display(a).localeCompare(display(b), 'fr'))) {
        $(key).add(new Option(display(name), name));
      }
    }
    for (const key of ['query', 'mode', 'race', 'attribute', 'images']) {
      $(key).oninput = () => {
        if (key === 'query') {
          clearTimeout(this.searchDelay);
          this.searchDelay = setTimeout(() => this.filter(), 120);
        } else {
          this.filter();
        }
      };
    }
    $('reset').onclick = () => {
      $('query').value = $('race').value = $('attribute').value = '';
      $('mode').value = 'all';
      $('images').value = '';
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
    root.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || !this.selection
        || event.target.closest('input,select,.gallery-source,#mg-model-host,.mg-model-controls')) return;
      const delta = {ArrowLeft:-1, ArrowRight:1, PageUp:-size, PageDown:size}[event.key];
      if (!delta) return;
      event.preventDefault();
      this.navigate(delta);
      if (event.target.closest('#mg-grid')) $('grid').querySelector('[aria-pressed="true"]')?.focus();
    });
    for (const kind of ['attack', 'summon']) {
      $(kind).hidden = !actions[kind];
      $(kind).onclick = () => {
        if (this.selection) actions[kind]?.(resolveCombatVisualProfile({ kind, card: this.selection.card }).id);
      };
    }
    $('add').onclick = async () => {
      const selected = this.selection;
      if (!selected?.limit || $('add').disabled) return;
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
    const current = this.results.findIndex(item => item.card.id === this.lastId);
    const index = Math.max(0, Math.min(this.results.length - 1, current + delta));
    if (index === current) return;
    const next = this.results[index];
    if (!next) return;
    if (Math.floor(index / size) !== this.page) this.draw(Math.floor(index / size), next.card.id);
    else this.select(next);
  }

  filter(page = 0, initial) {
    clearTimeout(this.searchDelay);
    const $ = this.$;
    const pool = galleryResults(this.catalogue, {
      query: $('query').value, race: $('race').value, attribute: $('attribute').value, mode: $('mode').value
    });
    const illustrated = pool.reduce((sum, entry) => sum + Number(galleryOrigin(entry.card.id) !== 'missing'), 0);
    const ratio = pool.length ? illustrated / pool.length : 0;
    const percent = ratio.toLocaleString('fr-FR', { style: 'percent', maximumFractionDigits: 2 });
    $('coverage').textContent = pool.length
      ? 'Avec image · ' + count(illustrated) + ' / ' + count(pool.length) + ' · ' + percent
      : 'Aucun monstre trouvé';
    $('meter').value = ratio;
    const source = $('images').value;
    this.results = source ? galleryResults(pool, { source }) : $('query').value.trim() ? pool : artworkFirst(pool);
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
      this.comparison.select(null);
      delete $('host').dataset.monster;
      this.viewer.clear();
      $('official').removeAttribute('href');
      this.selection = null;
      return;
    }
    for (const item of items) {
      const button = document.createElement('button');
      const thumb = document.createElement('span');
      const name = document.createElement('span');
      thumb.className = 'mg-thumb';
      galleryThumbnail(thumb, item, label(item.card));
      name.textContent = item.identity.name;
      name.lang = item.identity.lang;
      button.title = item.identity.label;
      button.setAttribute('aria-label', item.identity.label);
      button.dataset.id = item.card.id;
      button.append(thumb, name);
      button.onclick = () => this.select(item);
      $('grid').append(button);
    }
    this.select(items.find(i => i.card.id === initial) || items[0]);
  }

  select(item) {
    const $ = this.$;
    const { card, limit } = item;
    this.selection = {card, limit};
    this.comparison.select(card,artworkVariants[card.id]);
    $('host').dataset.monster = card.id;
    this.viewer.show(item, artworkVariants[card.id]);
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
    $('text').open = galleryOrigin(card.id) === 'missing';
  }

  close() {
    this.comparison.select(null);
    clearTimeout(this.searchDelay);
    this.selection = null;
    delete this.$('host').dataset.monster;
    this.viewer.clear();
    this.$('official').removeAttribute('href');
    this.$('grid').replaceChildren();
  }
}

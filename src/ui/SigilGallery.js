import { showGalleryIdentity } from './GalleryIdentity.js';
import './GalleryIdentity.css';
import './SigilGallery.css';
import './GalleryArtwork.css';
import { artworkFirst, galleryThumbnail, GalleryViewer, sourceOptions, viewerMarkup } from './GalleryArtwork.js';
import { activationKind, showActivation } from './SpellTrapEffects.js';
import { familyName, statusLabel, sigilResults } from './SigilCatalogue.js';
export { sigilCatalogue } from './SigilCatalogue.js';

const size = 12;
const races = { Normal:'Normal', Continuous:'Continu', 'Quick-Play':'Jeu-Rapide',
  Field:'Terrain', Ritual:'Rituel', Equip:'Équipement', Counter:'Contre-Piège' };
const count = n => n.toLocaleString('fr-FR');

export class SigilGallery {
  constructor(root, cards, actions) {
    this.root = root;
    this.actions = actions;
    this.cards = cards;
    this.$ = id => root.querySelector('#sg-' + id);
    const $ = this.$;
    root.innerHTML = `
      <div class="sg-shell">
        <header>
          <div><small>Duel 2.5D &nbsp; / &nbsp; Catalogue</small><h2 id="sg-title">Magies et Pièges</h2></div>
          <div class="sg-row"><button id="sg-sound"></button><button id="sg-close">Fermer</button></div>
        </header>
        <section class="sg-browser" aria-label="Rechercher une carte">
          <div class="sg-tools">
            <input id="sg-query" type="search" placeholder="Nom, effet, numéro, CID ou édition" aria-label="Nom français ou anglais, numéro, CID, édition ou effet">
            <button id="sg-reset">Effacer</button>
          </div>
          <div class="sg-filters">
            <select id="sg-family" aria-label="Famille"><option value="">Magies et Pièges</option><option value="spell">Magies</option><option value="trap">Pièges</option></select>
            <select id="sg-race" aria-label="Type"><option value="">Tous les types</option></select>
            <select id="sg-format" aria-label="Restrictions"><option value="">Toutes les cartes</option><option value="legal">Jouables en TCG</option>
              <option value="limited">Limitées à 1 ou 2</option><option value="banned">Interdites</option><option value="out">Hors TCG</option></select>
            <select id="sg-images" aria-label="Visuel"><option value="">Tous les visuels</option>${sourceOptions}</select>
          </div>
          <div class="sg-nav"><output id="sg-count"></output>
            <button id="sg-prev" aria-label="Page précédente">‹</button>
            <input id="sg-page" aria-label="Numéro de page" type="text" inputmode="numeric">
            <span id="sg-pages"></span><button id="sg-next" aria-label="Page suivante">›</button>
          </div>
          <div id="sg-grid"></div>
          <p hidden id="sg-empty">Aucun résultat. Essayez un nom français ou anglais, un numéro ou un autre filtre.</p>
        </section>
        <article id="sg-detail" aria-labelledby="sg-name">
          <small id="sg-meta"></small>
          <h3 id="sg-name"></h3>
          <div class="sg-stage"><button id="sg-back" aria-label="Carte précédente">‹</button>
            <div id="sg-art">${viewerMarkup('sg')}</div><button id="sg-forward" aria-label="Carte suivante">›</button></div>
          <div class="gallery-reference"><span id="sg-credit"></span>
            <a id="sg-official" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a>
          </div>
          <strong id="sg-status"></strong>
          <div class="sg-actions"><button id="sg-demo">Jouer l’effet</button><button id="sg-add">Ajouter au Deck</button></div>
          <output id="sg-note" aria-live="polite"></output>
          <h4>Texte de la carte</h4><p id="sg-text"></p>
        </article>
      </div>`;
    for (const [value,label] of Object.entries(races)) $('race').add(new Option(label,value));
    $('close').onclick = actions.close;
    this.viewer = new GalleryViewer($);
    $('close').hidden = !actions.close;
    $('add').hidden = !actions.addCard;
    $('sound').onclick = () => { actions.toggle(); this.soundLabel(); };
    $('demo').onclick = () => {
      const effect = activationKind(this.results[this.index]?.card);
      if (!effect) return;
      showActivation($('art'),effect);
      actions.sound(effect);
    };
    $('add').onclick = async () => {
      const version = this.version;
      const current = () => this.active && version === this.version;
      const entry = this.results[this.index];
      if (!current() || !entry?.limit || $('add').disabled) return;
      $('add').disabled = true;
      try {
        const feedback = await actions.addCard(entry.card.id, current);
        if (current()) $('note').textContent = feedback;
      } catch {
        if (current()) $('note').textContent = 'Ajout impossible. Réessayez depuis le constructeur de Deck.';
      } finally { if (current()) $('add').disabled = false; }
    };
    const filters = ['family','race','format','images'];
    for (const key of filters) $(key).onchange = () => this.filter();
    $('query').oninput = () => this.filter();
    $('reset').onclick = () => {
      for (const key of ['query',...filters]) $(key).value = '';
      this.filter();
      $('query').focus();
    };
    $('page').onfocus = () => $('page').select();
    $('page').onchange = () => {
      const n = $('page').value.trim();
      if (/^[1-9]\d*$/.test(n) && (Number(n)-1)*size < this.results.length) this.draw((Number(n)-1)*size);
      else $('page').value = String(this.page+1);
    };
    $('page').onkeydown = e => {
      if (!['Enter','Escape'].includes(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      if (e.key === 'Escape') $('page').value = String(this.page+1);
      $('page').blur();
    };
    $('prev').onclick = () => this.draw((this.page-1)*size);
    $('next').onclick = () => this.draw((this.page+1)*size);
    $('back').onclick = () => this.draw(this.index-1);
    $('forward').onclick = () => this.draw(this.index+1);
    root.addEventListener('keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,select,.gallery-source') || !this.results.length) return;
      const step = {ArrowLeft:-1, ArrowRight:1, PageUp:-size, PageDown:size}[e.key];
      if (typeof step !== 'number') return;
      e.preventDefault();
      this.draw(Math.max(0,Math.min(this.results.length-1,this.index+step)));
      if (e.target.closest('#sg-grid')) $('grid').querySelector('[aria-pressed="true"]')?.focus();
    });
    this.version = 0;
  }

  soundLabel() {
    const sound = this.$('sound'), muted = this.actions.muted();
    sound.textContent = muted ? 'Son coupé' : 'Son actif';
    sound.setAttribute('aria-pressed', String(!muted));
  }

  open() {
    this.active = true;
    this.soundLabel();
    this.filter(this.results?.[this.index]?.card.id);
  }

  close() {
    this.active = false;
    this.version++;
    this.$('official').removeAttribute('href');
    this.viewer.clear();
    this.$('grid').replaceChildren();
  }

  filter(previousId) {
    const $ = this.$;
    const filters = Object.fromEntries(['query','family','race','format'].map(k => [k,$(k).value]));
    filters.source = $('images').value;
    this.results = sigilResults(this.cards,filters);
    if (!filters.source && !filters.query.trim()) this.results = artworkFirst(this.results);
    this.page = -1;
    const index = previousId ? this.results.findIndex(entry => entry.card.id === previousId) : 0;
    this.draw(Math.max(0, index));
  }

  draw(index) {
    const $ = this.$, total = this.results.length;
    if (index < 0 || (total && index >= total)) return;
    this.version++;
    this.index = index;
    const page = Math.floor(index/size), pages = Math.ceil(total/size);
    $('count').textContent = count(total) + (total === 1 ? ' carte' : ' cartes');
    $('page').disabled = pages <= 1;
    $('page').value = String(total ? page+1 : 0);
    $('pages').textContent = '/ ' + pages;
    $('prev').disabled = !page;
    $('next').disabled = page+1 >= pages;
    $('detail').hidden = !total;
    $('empty').hidden = !!total;
    $('note').textContent = '';
    if (page !== this.page) {
      this.page = page;
      $('grid').replaceChildren();
      for (const [offset,item] of this.results.slice(page*size,(page+1)*size).entries()) {
        const {card,identity} = item;
        const button = document.createElement('button');
        button.dataset.family = card.card_type;
        button.setAttribute('aria-label',familyName(card)+' · '+identity.label);
        button.title = identity.label;
        const thumb = document.createElement('span');
        thumb.className = 'sg-picture';
        galleryThumbnail(thumb, item, item.subtype || familyName(card));
        button.append(thumb);
        const name = document.createElement('span');
        name.textContent = identity.name;
        name.lang = identity.lang;
        button.append(name);
        button.onclick = () => this.draw(page*size+offset);
        $('grid').append(button);
      }
    }
    $('art').querySelector('.st-burst')?.remove();
    if (!total) { this.viewer.clear(); $('official').removeAttribute('href'); return; }
    const { card, limit, subtype } = this.results[index];
    [...$('grid').children].forEach((el, i) => el.setAttribute('aria-pressed',String(i === index%size)));
    const current = $('grid').children[index%size];
    if ($('grid').scrollWidth > $('grid').clientWidth) {
      $('grid').scrollLeft = current.offsetLeft - ($('grid').clientWidth-current.offsetWidth)/2;
    }
    $('back').disabled = index === 0;
    $('forward').disabled = index+1 === total;
    $('detail').dataset.family = card.card_type;
    $('meta').textContent = familyName(card)+' · '+subtype+'    /    '+this.results[index].identity.numberLabel;
    showGalleryIdentity($, this.results[index]);
    this.viewer.show(this.results[index]);
    $('status').textContent = statusLabel(limit);
    $('add').disabled = !limit;
    $('text').textContent = card.desc || 'Texte indisponible dans le catalogue.';
  }
}

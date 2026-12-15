import { showGalleryIdentity } from './GalleryIdentity.js';
import './GalleryIdentity.css';
import './SigilGallery.css';
import { mountArtwork } from './LocalArtwork.js';
import { applySigil, proxySigil } from './ProxySigils.js';
import { activationKind, showActivation } from './SpellTrapEffects.js';
import { familyName, statusLabel, sigilArtwork, sigilImagePath, sigilResults } from './SigilCatalogue.js';
export { sigilCatalogue } from './SigilCatalogue.js';

const size = 12;
const races = { Normal:'Normal', Continuous:'Continu', 'Quick-Play':'Jeu-Rapide',
  Field:'Terrain', Ritual:'Rituel', Equip:'Équipement', Counter:'Contre-Piège' };
const count = n => n.toLocaleString('fr-FR');

function art(host,card) {
  host.replaceChildren();
  const el = document.createElement('span');
  el.className = 'sg-picture';
  if (mountArtwork(el, card.id)) {
    el.addEventListener('artwork-unavailable', () => {
      if (el.isConnected) applySigil(el, card.id, card.card_type);
    }, { once: true });
  } else if (!applySigil(el, card.id, card.card_type)) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = sigilImagePath(card.id);
    el.append(img);
  }
  host.append(el);
}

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
            <input id="sg-query" type="search" placeholder="Nom FR/EN, nº, effet, motif…" aria-label="Nom français ou anglais, numéro, effet ou motif">
            <button id="sg-reset">Effacer</button>
          </div>
          <div class="sg-filters">
            <select id="sg-family" aria-label="Famille"><option value="">Magies et Pièges</option><option value="spell">Magies</option><option value="trap">Pièges</option></select>
            <select id="sg-race" aria-label="Type"><option value="">Tous les types</option></select>
            <select id="sg-format" aria-label="Restrictions"><option value="">Toutes les cartes</option><option value="legal">Jouables en TCG</option>
              <option value="limited">Limitées à 1 ou 2</option><option value="banned">Interdites</option><option value="out">Hors TCG</option></select>
            <select id="sg-source" aria-label="Visuel"><option value="">Tous les visuels</option>
              <option value="illustrated">Illustrations</option>
              <option value="image">D’origine</option>
              <option value="bundled">Ajouts locaux</option>
              <option value="personal">Mes imports</option>
              <option value="emblem">Proxys visibles</option>
              <option value="proxy">Tous les proxys</option></select>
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
            <div id="sg-art"></div><button id="sg-forward" aria-label="Carte suivante">›</button></div>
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
    $('art').addEventListener('artwork-unavailable', () => {
      const { card } = this.results[this.index];
      $('credit').dataset.origin = 'emblem';
      $('credit').textContent = 'Proxy · Emblème ' + proxySigil(card.id, card.card_type).motif;
      $('note').textContent = 'Import personnel indisponible.';
    });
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
    const filters = ['family','race','format','source'];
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
      if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,select') || !this.results.length) return;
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
    this.$('art').replaceChildren();
    this.$('grid').replaceChildren();
  }

  filter(previousId) {
    const $ = this.$;
    const filters = Object.fromEntries(['query','family','race','format','source'].map(k => [k,$(k).value]));
    this.results = sigilResults(this.cards,filters);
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
      for (const [offset,{card,identity}] of this.results.slice(page*size,(page+1)*size).entries()) {
        const button = document.createElement('button');
        button.dataset.family = card.card_type;
        button.setAttribute('aria-label',familyName(card)+' · '+identity.label);
        button.title = identity.label;
        art(button, card);
        const name = document.createElement('span');
        name.textContent = identity.name;
        name.lang = identity.lang;
        button.append(name);
        button.onclick = () => this.draw(page*size+offset);
        $('grid').append(button);
      }
    }
    if (!total) { $('art').replaceChildren(); $('official').removeAttribute('href'); return; }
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
    art($('art'),card);
    const source = sigilArtwork(card);
    $('credit').dataset.origin = source;
    $('credit').textContent = source === 'emblem' ? 'Proxy · Emblème ' + proxySigil(card.id,card.card_type).motif
      : source === 'personal' ? 'Import personnel'
      : source === 'bundled' ? 'Illustration fournie'
      : 'Illustration locale';
    $('status').textContent = statusLabel(limit);
    $('add').disabled = !limit;
    $('text').textContent = card.desc || 'Texte indisponible dans le catalogue.';
  }
}

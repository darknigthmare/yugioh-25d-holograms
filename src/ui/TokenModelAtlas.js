import { TOKEN_PRESENTATION_CATALOG, getTokenPresentationProfile } from './TokenMonsterProfiles.js';
import { escapeHtml } from '../security.js';
import { tokenFace } from './TokenPortraits.js';
import { cardIdentity, normalizeCardSearch, officialSearch } from './CardIdentity.js';
import { getInspectionImageUrl } from '../cards.js';
import bundled from './BundledArtwork.json' with { type: 'json' };

export const TOKEN_ATLAS_PAGE_SIZE = 24;
const KIND_LABELS = Object.freeze({ duel: 'Jeton de Duel', decorative: 'Carte Jeton imprimée' });
const RACE_LABELS = Object.freeze({ Warrior: 'Guerrier', Spellcaster: 'Magicien', Fairy: 'Elfe', Fiend: 'Démon', Zombie: 'Zombie', Machine: 'Machine', Aqua: 'Aqua', Pyro: 'Pyro', Rock: 'Rocher', 'Winged Beast': 'Bête Ailée', Plant: 'Plante', Insect: 'Insecte', Thunder: 'Tonnerre', Dragon: 'Dragon', Beast: 'Bête', 'Beast-Warrior': 'Bête-Guerrier', Dinosaur: 'Dinosaure', Fish: 'Poisson', 'Sea Serpent': 'Serpent de Mer', Reptile: 'Reptile', Psychic: 'Psychique', 'Divine-Beast': 'Bête Divine', 'Creator God': 'Dieu Créateur', Wyrm: 'Wyrm', Cyberse: 'Cyberse', Illusion: 'Illusion' });
const ATTRIBUTE_LABELS = Object.freeze({ EARTH: 'TERRE', WATER: 'EAU', FIRE: 'FEU', WIND: 'VENT', LIGHT: 'LUMIÈRE', DARK: 'TÉNÈBRES', DIVINE: 'DIVIN' });
const ILLUSTRATED_CHARACTER_LABELS = Object.freeze({
  'Yami Yugi': 'Yami Yugi', 'Dark Magician': 'Magicien Sombre', 'Seto Kaiba': 'Seto Kaiba',
  'Blue-Eyes White Dragon': 'Dragon Blanc aux Yeux Bleus', 'Joey Wheeler': 'Joey Wheeler',
  'Red-Eyes Black Dragon': 'Dragon Noir aux Yeux Rouges'
});
const illustratedCharacterNames = profile => (profile.illustratedCharacters || []).map(name => ILLUSTRATED_CHARACTER_LABELS[name] || name);

// The three internal placeholders have no corresponding playable or printed Token.
const records = TOKEN_PRESENTATION_CATALOG.filter(p => Object.hasOwn(KIND_LABELS, p.kind));
const printedCards = new Map(records.filter(p => p.kind === 'decorative' && p.imageId)
  .map(p => [p.referenceArtPath, p]));

export const normalizeTokenAtlasSearch = normalizeCardSearch;

export function formatTokenAtlasStat(value) {
  if (value === -2 || value === -1) return '?';
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? String(value) : '—';
}

export function tokenAtlasSource(profile) {
  const path = profile?.referenceArtPath;
  if (!path || getTokenPresentationProfile(profile.presentationId) !== profile) return 'none';
  if (profile.kind === 'decorative') {
    if (profile.physicalSetCode && path === `/tokens/commemorative/${profile.physicalSetCode}.png`) return 'direct';
    if (profile.imageId && path === `/tokens/reference/${profile.imageId}.jpg`) return 'direct';
  }
  if (profile.kind === 'duel') {
    if (tokenFace(profile.cardId)?.path === path) return 'direct';
    const code = profile.referenceSourceCardCode;
    if (profile.referenceKind === 'generator' && profile.generatorCodes.includes(code)
      && path === `/tokens/generators/${code}.jpg`) return 'generator';
  }
  return 'none';
}

// A generator has a separate, opt-in figure. It never becomes a Token thumbnail.
export function tokenAtlasComparison(presentationId, showCreator = false) {
  const profile = getTokenPresentationProfile(presentationId);
  const source = tokenAtlasSource(profile);
  if (source === 'direct') {
    return {
      kind: 'illustration', path: profile.referenceArtPath,
      caption: profile.physicalSetCode ? 'Carte Jeton commémorative' : 'Illustration du Jeton'
    };
  }
  if (source !== 'generator' || !showCreator) return null;
  const identity = cardIdentity(profile.referenceSourceCardCode);
  return {
    kind: 'generator', path: profile.referenceArtPath,
    caption: `Carte génératrice · ${identity.fr || identity.en}`
  };
}

export function tokenAtlasPrint(presentationId) {
  const profile = getTokenPresentationProfile(presentationId);
  if (tokenAtlasSource(profile) !== 'direct') return null;
  const printed = printedCards.get(profile.referenceArtPath);
  if (!printed || !Number.isInteger(printed.imageId)) return null;
  return { path: `/tokens/cards/${printed.imageId}.jpg`, caption: 'Carte Jeton complète', kind: 'card' };
}

// These two print records have no CDB alias. The CDB text and characteristics
// match the Tokens named by the effects, and the scripts instantiate
// TOKEN_WORLD_LEGACY and TOKEN_FIREBALL. Never substitute the other print's art.
const relatedTokens = new Map([[69811711, 46647145], [98596597, 23116809]]);
const creatorsByToken = new Map();
const empty = Object.freeze([]);
for (const token of records) {
  if (token.kind !== 'duel') continue;
  const tokenCode = token.directlyCreatedByArchivedScripts ? token.code
    : token.nativeAliasCode || relatedTokens.get(token.code);
  const summoned = getTokenPresentationProfile('duel:' + tokenCode);
  if (!summoned?.directlyCreatedByArchivedScripts) continue;
  const creators = summoned.generatorCodes.map(code => {
    const identity = cardIdentity(code);
    if (!identity?.cid) return null;
    return Object.freeze({ code, tokenCode, identity: Object.freeze(identity),
      path: getInspectionImageUrl(code) || bundled[code] || '' });
  }).filter(Boolean);
  creatorsByToken.set(token.code, Object.freeze(creators));
}

export function tokenAtlasCreators(profile) {
  if (!profile || getTokenPresentationProfile(profile.presentationId) !== profile) return empty;
  return creatorsByToken.get(profile.code) || empty;
}

export function tokenCreatorEffect(profile, code, { resources, toolkit }) {
  if (!tokenAtlasCreators(profile).some(entry => entry.code === code)) return null;
  const card = toolkit.createNativeCardTemplate(resources, code);
  if (!card || Number(card.id) !== code || !card.desc) return null;
  const tcg = toolkit.createNativeTcgCardTemplate(resources, code);
  return { text: card.desc, limit: tcg?.tcgCopyLimit ?? null };
}

function printSets(profile) {
  return profile.printedSets || printedCards.get(profile.referenceArtPath)?.printedSets || [];
}

function searchable(profile) {
  const creators = tokenAtlasCreators(profile).flatMap(({ code, identity }) => {
    return [code, identity.passcode, identity.fr, identity.en, identity.masterDuel, ...identity.editions];
  });
  const sets = printSets(profile).flatMap(set => [set.code, set.name]);
  return normalizeCardSearch([profile.name, ...(profile.aliases || []), profile.cardId, profile.presentationId,
    profile.race, RACE_LABELS[profile.race], profile.attribute, ATTRIBUTE_LABELS[profile.attribute], KIND_LABELS[profile.kind],
    /\bsheep\b/i.test(profile.name) ? 'mouton' : '', ...profile.generatorNames, ...creators, ...sets,
    profile.referenceSet, profile.physicalSetCode, ...(profile.illustratedCharacters || []),
    ...illustratedCharacterNames(profile)].join(' '));
}

const searchIndex = new Map(records.map(p => [p.presentationId, searchable(p)]));

export function filterTokenAtlasProfiles({ query = '', kind = 'all', race = 'all', attribute = 'all', source = 'all' } = {}) {
  const normalized = normalizeCardSearch(query);
  const terms = normalized.split(/\s+/).filter(Boolean);
  const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(normalized);
  return records.filter(profile => {
    if (source === 'missing') {
      if (profile.kind !== 'duel' || tokenAtlasSource(profile) === 'direct') return false;
    } else if (source !== 'all' && tokenAtlasSource(profile) !== source) return false;
    if (kind !== 'all' && profile.kind !== kind) return false;
    if (race !== 'all' && profile.race !== race) return false;
    if (attribute !== 'all' && profile.attribute !== attribute) return false;
    if (cid) return tokenAtlasCreators(profile).some(entry => entry.identity.cid === Number(cid[1]));
    if (/^\d{6,9}$/.test(normalized)) {
      return (profile.cardId != null && Number(profile.cardId) === Number(normalized))
        || tokenAtlasCreators(profile).some(({ code, identity }) => code === Number(normalized)
          || (identity.passcode && Number(identity.passcode) === Number(normalized)));
    }
    const text = searchIndex.get(profile.presentationId);
    return terms.every(term => text.includes(term));
  });
}

function creatorDetails(profile) {
  const creators = tokenAtlasCreators(profile);
  if (!creators.length) return '';
  const tokenCode = creators[0].tokenCode;
  const note = tokenCode === profile.code ? '' : `<p class="token-atlas-related">Cette variante représente le Jeton ${tokenCode} invoqué par le moteur.</p>`;
  const links = creators.map(({ code, identity }) => {
    const name = escapeHtml(identity.fr || identity.en);
    const link = officialSearch({ id: code });
    return `<li><a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${name} ↗</a>
      <span>${escapeHtml(identity.passcode || code)} · CID ${escapeHtml(identity.cid)}</span>
      <button type="button" class="token-atlas-button" data-creator-code="${code}"
        aria-label="Fiche de ${name}" aria-expanded="false" aria-controls="token-atlas-effect-${code}">Voir la fiche</button>
      <div id="token-atlas-effect-${code}" class="token-atlas-effect" hidden></div></li>`;
  });
  if (links.length === 1) return note + `<div class="token-atlas-creators">Carte génératrice · Konami<ul>${links[0]}</ul></div>`;
  return note + `<details class="token-atlas-creators"${links.length <= 2 ? ' open' : ''}><summary>${links.length} cartes génératrices · Konami</summary><ul>${links.join('')}</ul></details>`;
}

function editionDetails(profile) {
  const sets = printSets(profile);
  if (!sets.length) return '';
  const items = sets.map(({code, name}) => `<li>${escapeHtml(code)} · ${escapeHtml(name)}</li>`).join('');
  return `<details class="token-atlas-editions"><summary>Éditions répertoriées pour ce Jeton (${sets.length})</summary><ul>${items}</ul></details>`;
}

function stats(profile) {
  if (profile.kind !== 'duel') return '';
  const values = [['Type', RACE_LABELS[profile.race] || profile.race], ['Attribut', ATTRIBUTE_LABELS[profile.attribute] || profile.attribute],
    ['Niveau', formatTokenAtlasStat(profile.level)], ['ATK', formatTokenAtlasStat(profile.atk)], ['DEF', formatTokenAtlasStat(profile.def)]];
  return `<dl class="token-atlas-stats">${values.map(([key,value]) => `<div><dt>${key}</dt><dd>${escapeHtml(value || '—')}</dd></div>`).join('')}</dl>`;
}

function tile(profile, selected) {
  const view = tokenAtlasComparison(profile.presentationId);
  const thumbnail = view ? `<img loading="lazy" decoding="async" alt="" src="${escapeHtml(view.path)}">` : '';
  const label = profile.kind === 'duel'
    ? [profile.cardId, RACE_LABELS[profile.race], ATTRIBUTE_LABELS[profile.attribute]].filter(Boolean).join(' · ')
    : profile.physicalSetCode || `Carte imprimée · ${profile.cardId}`;
  return `<button type="button" class="token-atlas-card" data-token-presentation-id="${escapeHtml(profile.presentationId)}"
    data-token-card-id="${escapeHtml(profile.cardId)}" aria-pressed="${selected}">
    <span class="token-atlas-card-icon" aria-hidden="true">${thumbnail}</span>
    <span class="token-atlas-card-copy"><strong>${escapeHtml(profile.name)}</strong><span>${escapeHtml(label)}</span></span>
    ${view ? '' : '<span class="token-atlas-missing">Sans image</span>'}</button>`;
}

const filters = ['kind', 'race', 'attribute', 'source'];
function options(key, labels) {
  const available = new Set(records.map(profile => profile[key]));
  return Object.entries(labels).filter(([id]) => available.has(id)).sort(([,a],[,b]) => a.localeCompare(b, 'fr'))
    .map(([id,label]) => `<option value="${escapeHtml(id)}">${escapeHtml(label)}</option>`).join('');
}

function layout() {
  const duel = records.filter(p => p.kind === 'duel');
  const direct = duel.filter(p => tokenAtlasSource(p) === 'direct');
  return `<div class="modal-content token-atlas-dialog" tabindex="-1">
    <header class="token-atlas-heading"><div><h2 id="token-atlas-title">Atlas des Jetons</h2>
      <p id="token-atlas-summary" class="token-atlas-summary">${duel.length} Jetons de Duel, dont ${direct.length} illustrés · ${records.length - duel.length} présentations imprimées</p></div>
      <button id="token-atlas-close" class="token-atlas-button" type="button">Fermer <span aria-hidden="true">×</span></button>
    </header>
    <div class="token-atlas-tools">
      <label class="token-atlas-search-label">Jeton ou carte génératrice<input id="token-atlas-search" type="search" maxlength="120" placeholder="Nom, numéro, CID, édition…" autocomplete="off"></label>
      <label>Présentation<select id="token-atlas-kind"><option value="all">Toutes</option><option value="duel">Jetons de Duel</option><option value="decorative">Cartes imprimées</option></select></label>
      <label>Illustration<select id="token-atlas-source"><option value="all">Toutes les fiches</option><option value="direct">Jeton illustré</option>
        <option value="missing">Jeton sans image</option><option value="generator">Génératrice seule</option><option value="none">Aucune image</option></select></label>
      <label>Type de monstre<select id="token-atlas-race"><option value="all">Tous les types</option>${options('race',RACE_LABELS)}</select></label>
      <label>Attribut<select id="token-atlas-attribute"><option value="all">Tous</option>${options('attribute',ATTRIBUTE_LABELS)}</select></label>
    </div>
    <div class="token-atlas-body">
      <section class="token-atlas-collection" aria-label="Liste des Jetons">
        <nav class="token-atlas-pagination" aria-label="Pages de Jetons"><button id="token-atlas-prev" type="button" class="token-atlas-button" aria-label="Page précédente">←</button>
          <p id="token-atlas-results" role="status"></p><span id="token-atlas-page"></span>
          <button id="token-atlas-next" type="button" class="token-atlas-button" aria-label="Page suivante">→</button></nav>
        <div id="token-atlas-list" class="token-atlas-list"></div>
        <div id="token-atlas-empty" class="token-atlas-empty" hidden><p>Aucun résultat pour cette recherche.</p>
          <button id="token-atlas-reset-filters" type="button" class="token-atlas-button">Effacer les filtres</button></div>
      </section>
      <aside id="token-atlas-detail" class="token-atlas-detail" aria-label="Jeton sélectionné" aria-live="polite">
        <div id="token-atlas-info" class="token-atlas-info"></div>
      </aside>
    </div>
  </div>`;
}

function figure(view, name) {
  const alt = view.kind === 'generator' ? view.caption : `${view.caption} · ${name}`;
  return `<figure id="token-atlas-source-panel" data-source="${view.kind}">
    <img id="token-atlas-reference-image" alt="${escapeHtml(alt)}" src="${escapeHtml(view.path)}">
    <figcaption>${escapeHtml(view.caption)}</figcaption></figure>`;
}

function referenceMarkup(profile, showFull) {
  const id = profile.presentationId;
  const full = tokenAtlasPrint(id);
  const primary = tokenAtlasComparison(id);
  if (!primary) return '<p class="token-atlas-unavailable">Illustration du Jeton indisponible.</p>';
  const action = full ? `<button type="button" class="token-atlas-button" id="token-atlas-print">${showFull ? 'Voir l’illustration' : 'Voir la carte complète'}</button>` : '';
  return `${figure(showFull && full ? full : primary, profile.name)}
    <div class="token-atlas-actions">${action}<button type="button" class="token-atlas-button" id="token-atlas-zoom" aria-pressed="false">Agrandir</button></div>`;
}

function information(profile) {
  const duel = profile.kind === 'duel';
  const name = profile.physicalSetCode || profile.cardId;
  const subjects = illustratedCharacterNames(profile);
  const description = duel
    ? 'Un effet crée ce Jeton sur le Terrain. Il cesse d’exister lorsqu’il quitte le Terrain.'
    : 'Ce repère imprimé ne peut pas être ajouté à un Deck.';
  const source = tokenAtlasSource(profile);
  return `<div class="token-atlas-eyebrow">${KIND_LABELS[profile.kind]} · ${escapeHtml(name)}${profile.referenceSet ? ' · ' + escapeHtml(profile.referenceSet) : ''}</div>
    <h3>${escapeHtml(profile.name)}</h3>
    <div id="token-atlas-media">${referenceMarkup(profile, !duel)}</div>
    ${subjects.length ? `<p class="token-atlas-subjects">${escapeHtml(subjects.join(' · '))}</p>` : ''}
    ${stats(profile)}
    <p class="token-atlas-kind-description">${description}</p>
    ${creatorDetails(profile)}
    ${source === 'generator' ? `<button type="button" id="token-atlas-creator" class="token-atlas-button" aria-expanded="false" aria-controls="token-atlas-generator">Voir l’image de la carte génératrice</button>
      <div id="token-atlas-generator" hidden></div>` : ''}
    ${editionDetails(profile)}`;
}

/** Read-only catalogue. It never needs a live duel snapshot or a 3D renderer. */
export class TokenModelAtlas {
  constructor({ dialogElement, openDialog, closeDialog, loadCatalogue } = {}) {
    if (!dialogElement) throw new TypeError('L’Atlas des Jetons nécessite une fenêtre.');
    this.dialogElement = dialogElement;
    this.openDialog = openDialog;
    this.closeDialog = closeDialog;
    this.loadCatalogue = loadCatalogue;
    this.selectedId = null;
    this._reset();
    dialogElement.innerHTML = layout();
    this.searchElement = this._element('search');
    this.listeners = {
      click: event => this._click(event.target.closest?.('button')),
      input: event => {
        if (event.target !== this.searchElement) return;
        this.query = event.target.value.slice(0, 120);
        this.page = 0;
        this.render();
      },
      change: event => {
        const key = filters.find(field => this._element(field) === event.target);
        if (!key) return;
        this[key] = event.target.value;
        this.page = 0;
        this.render();
      },
      keydown: event => this._key(event)
    };
    for (const [type, handler] of Object.entries(this.listeners)) dialogElement.addEventListener(type, handler);
    this._onImageError = event => {
      const img = event.target;
      if (img.tagName !== 'IMG') return;
      if (img.id === 'token-atlas-reference-image') {
        img.closest('figure').querySelector('figcaption').textContent = 'Image locale indisponible.';
        if (this._element('zoom')) this._element('zoom').hidden = true;
      }
      img.remove();
    };
    dialogElement.addEventListener('error', this._onImageError, true);
  }

  _reset() {
    this.query = '';
    this.page = 0;
    for (const field of filters) this[field] = 'all';
  }

  _element(id) {
    return this.dialogElement.querySelector('#token-atlas-' + id);
  }

  _click(button) {
    if (!button || this.disposed) return;
    if (button.dataset.tokenPresentationId) {
      this._select(button);
      if (this.dialogElement.ownerDocument.defaultView.matchMedia('(max-width: 700px)').matches) {
        this._element('detail').scrollIntoView({ block: 'start' });
      }
      return;
    }
    const profile = getTokenPresentationProfile(this.selectedId);
    if (button.dataset.creatorCode) return this._toggleCreator(button, profile);
    switch (button.id) {
      case 'token-atlas-close': this.close(); break;
      case 'token-atlas-prev': this.page--; this.render(); break;
      case 'token-atlas-next': this.page++; this.render(); break;
      case 'token-atlas-reset-filters':
        this._reset();
        this.render();
        this.searchElement.focus();
        break;
      case 'token-atlas-creator': {
        const element = this._element('generator');
        const show = element.hidden;
        element.innerHTML = show ? figure(tokenAtlasComparison(this.selectedId, true), profile.name) : '';
        element.hidden = !show;
        button.textContent = show ? 'Masquer l’image de la carte génératrice' : 'Voir l’image de la carte génératrice';
        button.setAttribute('aria-expanded', String(show));
        if (show) element.scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'token-atlas-print': {
        const full = this._element('source-panel').dataset.source !== 'card';
        this._element('media').classList.remove('is-large');
        this._element('media').innerHTML = referenceMarkup(profile, full);
        this._element('print').focus({ preventScroll: true });
        break;
      }
      case 'token-atlas-zoom': {
        const active = this._element('media').classList.toggle('is-large');
        button.textContent = active ? 'Réduire' : 'Agrandir';
        button.setAttribute('aria-pressed', String(active));
        this._element('media').scrollIntoView({ block: 'nearest' });
        break;
      }
    }
  }

  async _toggleCreator(button, profile) {
    const code = Number(button.dataset.creatorCode);
    const entry = tokenAtlasCreators(profile).find(item => item.code === code);
    if (!entry) return;
    const panel = this._element('effect-' + code);
    const show = panel.hidden;
    panel.hidden = !show;
    button.setAttribute('aria-expanded', String(show));
    button.textContent = show ? 'Masquer la fiche' : 'Voir la fiche';
    if (!show) { panel.replaceChildren(); return; }
    // The existing opt-in creator image for an unillustrated Token stays
    // separate. The effect panel can also show other supplied card fronts.
    const image = entry.path && profile.referenceSourceCardCode !== code
      ? `<img alt="Carte génératrice · ${escapeHtml(entry.identity.fr || entry.identity.en)}" src="${escapeHtml(entry.path)}">` : '';
    const editions = entry.identity.editions.map(escapeHtml).join(' · ');
    panel.innerHTML = `${image}<p class="token-atlas-effect-status" role="status">Chargement de l’effet…</p>
      <p class="token-atlas-effect-text"></p>
      <details><summary>Éditions (${entry.identity.editions.length})</summary><p>${editions}</p></details>`;
    const status = panel.querySelector('.token-atlas-effect-status');
    status.scrollIntoView({ block: 'nearest' });
    try {
      const effect = tokenCreatorEffect(profile, code, await this.loadCatalogue());
      if (!effect) throw new Error();
      if (!this.visible || !status.isConnected) return;
      const { limit, text } = effect;
      status.textContent = limit === null ? 'Hors catalogue TCG' : limit === 0 ? 'Interdite en TCG'
        : `TCG · ${limit} exemplaire${limit > 1 ? 's' : ''}`;
      panel.querySelector('.token-atlas-effect-text').textContent = text;
    } catch {
      status.textContent = 'Effet indisponible. Rouvrez la fiche pour réessayer.';
    }
  }

  _key(event) {
    if (event.key === 'Escape' && this.visible && !this.closeDialog) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (!event.target.dataset.tokenPresentationId) return;
    const list = this._element('list');
    const target = {
      ArrowUp: event.target.previousElementSibling, ArrowDown: event.target.nextElementSibling,
      Home: list.firstElementChild, End: list.lastElementChild
    };
    if (!Object.hasOwn(target, event.key)) return;
    event.preventDefault();
    const card = target[event.key];
    if (card) {
      this._select(card);
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'nearest' });
    }
  }

  _select(button) {
    const list = this._element('list');
    list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button?.setAttribute('aria-pressed', 'true');
    this.selectedId = button?.dataset.tokenPresentationId || null;
    const profile = getTokenPresentationProfile(this.selectedId);
    const detail = this._element('detail');
    detail.hidden = !profile;
    detail.dataset.tokenPresentationId = this.selectedId || '';
    detail.dataset.tokenCardId = profile?.cardId || '';
    this._element('info').innerHTML = profile ? information(profile) : '';
  }

  render() {
    if (this.disposed) return;
    const profiles = filterTokenAtlasProfiles(this);
    const pages = Math.max(1, Math.ceil(profiles.length / TOKEN_ATLAS_PAGE_SIZE));
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    const visible = profiles.slice(this.page * TOKEN_ATLAS_PAGE_SIZE, (this.page + 1) * TOKEN_ATLAS_PAGE_SIZE);
    if (this.searchElement.value !== this.query) this.searchElement.value = this.query;
    for (const key of filters) this._element(key).value = this[key];
    this._element('results').textContent = `${profiles.length} fiche${profiles.length > 1 ? 's' : ''}`;
    this._element('page').textContent = `${this.page + 1} / ${pages}`;
    this._element('prev').disabled = this.page === 0;
    this._element('next').disabled = this.page + 1 >= pages;
    this._element('empty').hidden = profiles.length > 0;
    const list = this._element('list');
    list.innerHTML = visible.map(p => tile(p, p.presentationId === this.selectedId)).join('');
    this._select(list.querySelector('[aria-pressed="true"]') || list.firstElementChild);
    list.scrollTop = 0;
  }

  open({ cardId, presentationId } = {}) {
    if (this.disposed) return;
    this.returnFocus = this.dialogElement.ownerDocument.activeElement;
    this._reset();
    const requested = records.find(p => p.presentationId === presentationId)
      || records.find(p => p.kind === 'duel' && p.cardId === String(cardId));
    this.selectedId = requested?.presentationId || this.selectedId;
    this.page = Math.max(0, Math.floor(records.findIndex(p => p.presentationId === this.selectedId) / TOKEN_ATLAS_PAGE_SIZE));
    this.render();
    this.visible = true;
    if (this.openDialog) this.openDialog(this.dialogElement, this.searchElement);
    else { this.dialogElement.classList.remove('hidden'); this.dialogElement.hidden = false; this.searchElement.focus(); }
    this.dialogElement.querySelector('.token-atlas-dialog').scrollTop = 0;
    const list = this._element('list');
    const active = list.querySelector('[aria-pressed="true"]');
    if (active) list.scrollTop = Math.max(0, active.getBoundingClientRect().top - list.getBoundingClientRect().top - 6);
  }

  close() {
    if (this.disposed || !this.visible) return;
    this.visible = false;
    if (this.closeDialog) this.closeDialog(this.dialogElement);
    else { this.dialogElement.classList.add('hidden'); if (this.returnFocus?.isConnected) this.returnFocus.focus(); }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.visible = false;
    for (const [type, handler] of Object.entries(this.listeners)) this.dialogElement.removeEventListener(type, handler);
    this.dialogElement.removeEventListener('error', this._onImageError, true);
  }
}

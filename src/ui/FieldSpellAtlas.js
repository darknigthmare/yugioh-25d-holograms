import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { FIELD_SPELL_COVERAGE, getFieldSpellCoverageSummary, filterFieldSpellCoverage } from './FieldSpellCoverage.js';
import { personalField, personalFieldIds } from './PersonalField.js';
import { importArtwork, refreshArtwork, removeArtwork } from './ArtworkStorage.js';
import { mountArtwork } from './LocalArtwork.js';
import { getFieldEnvironment, FALLBACK_FIELD_ENVIRONMENT_ID, getFieldEnvironmentForCardId } from './FieldEnvironmentRegistry.js';
import { cardIdentity, cardReference } from './CardIdentity.js';
import {getNativeCardReferenceArt} from '../core/native/NativeCardReferenceArt.js';
import {getFieldSpellReferenceArtEntry} from './FieldSpellReferenceArtManifest.js';

const PAGE_SIZE = 12;
const limits = ['Interdit en TCG', 'TCG · 1 exemplaire', 'TCG · 2 exemplaires', 'TCG · 3 exemplaires'];
const formatLimit = card => limits[card.tcgLimit] ?? 'Hors catalogue TCG';
const illustrated = new Set(FIELD_SPELL_COVERAGE.map(card => card.cardId));
// Scenarios verified separately from the illustrated snapshot. Each key is
// exercised in scripts/audit-supplementary-fields.mjs against the bundled core.
export const supplementaryChecks = Object.freeze({
  24056179: Object.freeze({
    'continuous': 'Le monstre ciblé devient une Magie Continue face recto.',
    'opponent': 'Seul le joueur du tour utilise son propre Cimetière.',
    'promotion': 'En End Phase, envoyer un monstre de Niveau 6 au Cimetière permet d’invoquer un monstre de Niveau 7 du même Type et du même Attribut.'
  }),
  101403056: Object.freeze({
    'dragon': 'Un Dragon de la main permet de chercher un Insecte du même Niveau.',
    'same-name': 'Le jeu exclut les monstres du même nom ou d’un Niveau différent.',
    'disrupted': 'Le coût reste payé quand le Terrain est retiré en Chaîne.'
  }),
  101403059: Object.freeze({
    'search': 'L’activation ajoute un monstre autorisé et interdit une seconde activation.',
    'protection': 'Le Terrain protège les monstres de la série contre un effet de destruction.',
    'trap': 'Le Piège est posé depuis le Cimetière en End Phase.'
  }),
  101403062: Object.freeze({
    'draw': 'Deux cartes de la série sont mélangées dans le Deck avant la pioche de deux cartes.',
    'link': 'Une Invocation Lien utilise comme unique Matériel un monstre Lien de même nom.',
    'fire': 'Le monstre de la série résiste à l’effet activé par un monstre FEU adverse.'
  }),
  101403071: Object.freeze({
    'seasons': 'Le nombre de compteurs correspond à la main adverse.',
    'transfer': 'La nouvelle saison reçoit les compteurs au début de la Battle Phase.',
    'substitution': 'Le Terrain au Cimetière est banni pour éviter une destruction.'
  }),
});

export function supplementaryFields(resources, toolkit) {
  const cards = toolkit.searchNativeCardCatalogue(resources, '', {
    limit: 1000, predicate: card => card.isFieldSpell && !illustrated.has(card.id)
  });
  return cards.map(card => {
    const identity = cardIdentity(card.id);
    const checks = Object.values(supplementaryChecks[card.id] ?? {});
    const art=getNativeCardReferenceArt(card.id),referenceArt=getFieldSpellReferenceArtEntry(card.id);
    const geometry=getFieldEnvironmentForCardId(card.id)?.geometryProfile;
    return {
      cardId: card.id, identity, reference: cardReference(card),
      name: identity?.fr || identity?.en || card.name, localizedName: card.name,
      effectText: card.desc, textOnly: !referenceArt, sourceArtUrl: referenceArt?.assetPath??null, scan:art?.full.assetPath??null,hasSourceArt: !!referenceArt,
      hasDedicatedGeometry:!!geometry?.hasDedicatedLandmark,hasInspectedGeometry:!!geometry?.inspectedArt,
      hasSourceReconstructedGeometry:!!geometry?.hasDedicatedLandmark&&!!geometry?.inspectedArt,
      motifs:geometry?.inspectedArt?.motifs??Object.freeze([]),
      checks, scenarioCount: checks.length, nativeEffectTested: checks.length > 0,
      nativeGameplayAvailable: toolkit.isSupportedNativeCatalogueCard(resources, card, 'main'),
      tcgLimit: toolkit.createNativeTcgCardTemplate(resources, card.id)?.tcgCopyLimit ?? null
    };
  }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

const mayAdd = (card, free) => free ? card?.nativeGameplayAvailable : card?.tcgLimit > 0;

export async function addAtlasField(view) {
  const card = view.selection;
  const free = Boolean(view.isFreeMode?.());
  if (!view.visible || !mayAdd(card, free) || !view.addCard || view.add.disabled) return;
  const revision = view.generation;
  const current = () => view.visible && view.generation === revision && view.selection === card
    && Boolean(view.isFreeMode?.()) === free;
  view.add.disabled = true;
  view.feedback.textContent = 'Vérification du Deck…';
  try {
    const message = await view.addCard(card.cardId, current);
    if (current()) view.feedback.textContent = message;
  } catch {
    if (current()) view.feedback.textContent = 'Ajout impossible. Réessayez après le chargement du catalogue.';
  } finally {
    if (current()) view.add.disabled = false;
  }
}


export class FieldSpellAtlas {
  constructor(dialog, { engine = 'native', updateArtworkCount, addCard = null, sound = null, loadCatalogue = null, isFreeMode = () => false } = {}) {
    this.dialog = dialog;
    this.engine = engine;
    this.mode = 'study';
    this.camera = 'player';
    this.effects = dialog.querySelector('.field-atlas-fx');
    const timeline = dialog.querySelector('#field-atlas-time');
    const show = () => this.preview?.showEffect?.('activate', t => {
      timeline.value = String(Math.round(t * 100));
    });
    dialog.querySelector('#field-atlas-play').addEventListener('click', () => {
      if (show()) sound?.();
    });
    timeline.addEventListener('input', () => {
      const t = Number(timeline.value) / 100;
      if (!this.preview?.effect && !show()) return;
      this.preview.seek(t);
    });
    this.updateArtworkCount = updateArtworkCount;
    this.files = dialog.querySelector('#field-atlas-files');
    this.report = dialog.querySelector('#field-atlas-report');
    this.remove = dialog.querySelector('#field-atlas-remove');
    this.upload = dialog.querySelector('#field-atlas-import');
    const picker = dialog.querySelector('#field-atlas-file');
    this.upload.addEventListener('click', () => picker.click());
    picker.addEventListener('change', () => {
      const files = Array.from(picker.files);
      picker.value = '';
      if (files.length) void this.changeFiles(files);
    });
    this.remove.addEventListener('click', () => {
      if (this.selection?.personal && window.confirm('Retirer cette image personnelle de l’Atlas et de la bibliothèque sur cet appareil ?')) {
        void this.changeFiles(null);
      }
    });
    this.addCard = addCard;
    this.isFreeMode = isFreeMode;
    this.add = dialog.querySelector('#field-atlas-add');
    this.feedback = dialog.querySelector('#field-atlas-feedback');
    this.add.addEventListener('click', () => void addAtlasField(this));
    this.detail = dialog.querySelector('#field-atlas-detail');
    this.status = dialog.querySelector('#field-atlas-preview-status');
    this.detail.addEventListener('artwork-unavailable', () => {
      if (!this.selection?.personal) return;
      const message = this.dialog.querySelector('#field-atlas-reference');
      message.hidden = false;
      message.textContent = 'Import illisible. Retirez le fichier avant de le réimporter.';
    });
    this.control = (attr, key) => {
      for (const node of dialog.querySelectorAll('[' + attr + ']')) {
        node.setAttribute('aria-pressed', String(node.getAttribute(attr) === String(key)));
      }
    };
    for (const button of dialog.querySelectorAll('[data-atlas-mode]')) {
      button.addEventListener('click', () => {
        if (!this.selection || this.selection.textOnly || (this.mode === button.dataset.atlasMode && (this.mode === 'study' || this.preview))) return;
        this.mode = button.dataset.atlasMode;
        this.control('data-atlas-mode', this.mode);
        this.detail.dataset.mode = this.mode;
        void this.select(this.selection);
      });
    }
    for (const button of dialog.querySelectorAll('[data-atlas-camera]')) {
      button.addEventListener('click', () => {
        this.camera = button.dataset.atlasCamera;
        this.control('data-atlas-camera', this.camera);
        this.preview?.setCamera?.(this.camera);
      });
    }
    this.page = 0;
    this.selection = null;
    this.selectedId = null;
    this.preview = null;
    this.generation = 0;
    this.visible = false;
    this.loadCatalogue = loadCatalogue;
    this.scope = dialog.querySelector('#field-atlas-scope');
    this.scope.parentElement.hidden = !loadCatalogue;
    this.expand = dialog.querySelector('#field-atlas-expand');
    this.emptyMessage = dialog.querySelector('#field-atlas-empty-message');
    this.query = dialog.querySelector('#field-atlas-search');
    this.filter = dialog.querySelector('#field-atlas-filter');
    this.scope.addEventListener('change', () => {
      this.page = 0;
      this.filter.value = 'all';
      this.render();
    });
    this.expand.addEventListener('click', () => {
      this.scope.value = 'complete';
      this.filter.value = 'all';
      this.page = 0;
      this.query.focus();
      this.render();
    });
    this.query.addEventListener('input', () => { this.page = 0; this.render(); });
    this.filter.addEventListener('change', () => { this.page = 0; this.render(); });
    dialog.querySelector('#field-atlas-prev').addEventListener('click', () => { this.page--; this.render(); });
    dialog.querySelector('#field-atlas-next').addEventListener('click', () => { this.page++; this.render(); });
    dialog.querySelectorAll('[data-atlas-focus]').forEach(button => button.addEventListener('click', () => {
      this.detail.dataset.focus = button.dataset.atlasFocus;
      this.control('data-atlas-focus', this.detail.dataset.focus);
    }));
  }

  open() {
    this.visible = true;
    const count = getFieldSpellCoverageSummary();
    const effects = this.engine === 'native'
      ? `${count.nativeAvailable} effets disponibles · ${count.nativeEffectTested} Terrains vérifiés en scénarios`
      : `${count.implementedRules} effets jouables`;
    this.illustratedSummary = `Atlas illustré · ${count.total} Terrains · ${count.sourceArt} illustrations originales · ${count.total} cartes complètes · ${effects}`;
    this.dialog.querySelector('#field-atlas-summary').textContent = this.illustratedSummary;
    const playableOption = this.filter.querySelector?.('option[value="playable"]');
    if (playableOption) playableOption.textContent = this.engine === 'native' ? 'Effets disponibles' : 'Effets jouables';
    if (this.loadCatalogue && this.scope.value === 'illustrated' && !this.supplement && personalFieldIds.some(personalField)) {
      void this.loadSupplement();
    } else this.render();
  }

  close() {
    this.visible = false;
    this.supplementRequest = null;
    this.dialog.querySelectorAll?.('.atlas-import').forEach(node => node.remove());
    this.generation++;
    this.preview?.dispose();
    this.preview = null;
  }

  async changeFiles(files) {
    const card = this.selection;
    if (this.upload.disabled || !card?.identity || !this.visible) return;
    const generation = this.generation;
    const id = Number(card.cardId);
    this.upload.disabled = this.remove.disabled = true;
    this.report.textContent = 'Mise à jour des images locales…';
    let message;
    try {
      if (files) {
        const accepted = files.length === 1 ? [id] : personalFieldIds.map(Number);
        const catalogue = new Map(accepted.map(id => [id, { id }]));
        const result = await importArtwork(files, catalogue);
        message = [
          result.added && 'Imports réussis · ' + result.added,
          result.existing && 'Déjà présents · ' + result.existing,
          result.invalid && 'Images illisibles ou trop grandes · ' + result.invalid,
          result.unknown && (files.length === 1 ? 'Nom de fichier différent du Terrain affiché.' : 'Hors des cinq Terrains · ' + result.unknown)
        ].filter(Boolean).join(' / ');
      } else {
        await removeArtwork(id);
        message = 'Image retirée de cet appareil.';
      }
    } catch {
      message = 'Enregistrement interrompu. Vérifiez le stockage du navigateur.';
    } finally {
      try {
        const count = await refreshArtwork();
        this.updateArtworkCount?.(count);
      } catch {
        message = 'Stockage local inaccessible. Vérifiez les autorisations du navigateur.';
      }
      this.upload.disabled = this.remove.disabled = false;
    }
    if (!this.visible) return;
    const current = generation === this.generation;
    if (current && !!personalField(id) !== !!card.personal) {
      this.scope.value = 'complete';
      this.filter.value = 'all';
      this.query.value = card.identity.passcode || card.cardId;
      this.page = 0;
      this.clearSelection();
    }
    this.render();
    if (current) this.report.textContent = message;
  }

  async loadSupplement() {
    // Typing changes the selection while the native catalogue is loading.
    // Invalidate only on closure or on a newer catalogue request.
    const request = this.supplementRequest = {};
    try {
      const { resources, toolkit } = await this.loadCatalogue();
      if (!this.visible || request !== this.supplementRequest) return;
      this.supplement = supplementaryFields(resources, toolkit);
    } catch {
      if (!this.visible || request !== this.supplementRequest) return;
      if (this.scope?.value === 'illustrated') {
        this.render();
        this.dialog.querySelector('#field-atlas-summary').textContent += ' · Imports indisponibles. Réessayez dans le catalogue complet.';
        return;
      }
      this.dialog.querySelector('#field-atlas-results').textContent = 'Catalogue indisponible';
      this.emptyMessage.textContent = 'Les fiches supplémentaires n’ont pas pu être chargées. L’Atlas illustré reste accessible.';
      this.expand.textContent = 'Réessayer dans le catalogue complet';
      this.expand.hidden = false;
      return;
    }
    this.render();
  }

  render() {
    const scope = this.scope.value;
    const list = this.dialog.querySelector('#field-atlas-list');
    const results = this.dialog.querySelector('#field-atlas-results');
    const summary = this.dialog.querySelector('#field-atlas-summary');
    this.expand.hidden = true;
    list.replaceChildren();
    if (scope !== 'illustrated' && !this.supplement) {
      this.clearSelection();
      summary.textContent = '';
      this.emptyMessage.textContent = '';
      results.textContent = 'Chargement des fiches…';
      this.dialog.querySelector('#field-atlas-prev').disabled = true;
      this.dialog.querySelector('#field-atlas-next').disabled = true;
      void this.loadSupplement();
      return;
    }
    const extras = (this.supplement || []).map(card => {
      const file = personalField(card.cardId);
      return file ? { ...card, personal:true, scan:file.kind === 'scan', textOnly:false, hasSourceArt:true } : card;
    });
    const imported = extras.filter(card => card.personal);
    const missing = extras.filter(card => card.textOnly);
    const byName = (a,b) => a.name.localeCompare(b.name, 'fr');
    const illustratedEntries = imported.length ? [...FIELD_SPELL_COVERAGE, ...imported].sort(byName) : FIELD_SPELL_COVERAGE;
    if (this.supplement) {
      this.scope.querySelector('[value="illustrated"]').textContent = imported.length
        ? 'Atlas 3D et imports · ' + illustratedEntries.length
        : 'Atlas 3D illustré · ' + illustratedEntries.length;
      this.scope.querySelector('[value="text"]').textContent = 'Fiches sans image · ' + missing.length;
    }
    // Include each additional Field exactly once, whether it has a supplied
    // illustration, a personal scan, or only a catalogue record.
    const entries = scope === 'illustrated' ? illustratedEntries : scope === 'text' ? missing : [...FIELD_SPELL_COVERAGE, ...extras].sort(byName);
    const personalCount = imported.length ? ' · ' + imported.length + (imported.length === 1 ? ' import personnel' : ' imports personnels') : '';
    summary.textContent = scope === 'illustrated' ? this.illustratedSummary + personalCount : scope === 'text'
      ? `${entries.length} ${entries.length === 1 ? 'fiche' : 'fiches'} sans image · Éditions, effets et scénarios en Duel libre`
      : `${entries.length} Terrains · ${entries.filter(card=>card.hasSourceArt&&!card.personal).length} illustrés${personalCount} · ${missing.length} ${missing.length === 1 ? 'fiche' : 'fiches'} sans image`;
    const cards = filterFieldSpellCoverage({ query: this.query.value, status: this.filter.value, engine: this.engine }, entries);
    const pages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    const visible = cards.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);
    list.classList.toggle('field-atlas-text-list', visible.length > 0 && visible.every(card => card.textOnly));
    results.textContent = `${cards.length} Terrain${cards.length > 1 ? 's' : ''} · page ${this.page + 1}/${pages}`;
    this.dialog.querySelector('#field-atlas-prev').disabled = this.page === 0;
    this.dialog.querySelector('#field-atlas-next').disabled = this.page === pages - 1;
    visible.forEach(card => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'field-atlas-card';
      button.dataset.fieldId = card.cardId;
      button.setAttribute('aria-pressed', String(card.cardId === this.selectedId));
      if (card.personal) {
        const thumb = document.createElement('span');
        thumb.className = 'atlas-import';
        button.append(thumb);
        mountArtwork(thumb, card.cardId);
      } else if (card.sourceArtUrl) {
        const image = document.createElement('img');
        image.src = card.sourceArtUrl;
        image.alt = '';
        image.loading = 'lazy';
        image.width = 160;
        image.height = 160;
        button.append(image);
      } else {
        const edition = document.createElement('span');
        edition.textContent = card.identity?.editions[0] || 'Fiche texte';
        button.append(edition);
      }
      const name = document.createElement('strong');
      name.textContent = card.name;
      const status = document.createElement('span');
      const available = this.engine === 'native' ? card.nativeGameplayAvailable : card.gameplayImplemented;
      status.textContent = available ? (this.engine === 'native' ? 'Effet disponible' : 'Effet jouable') : 'Effet à intégrer';
      if (this.engine === 'native' && available) status.textContent = formatLimit(card);
      if (card.textOnly) status.textContent = 'Sans image · ' + formatLimit(card);
      if (card.personal) status.textContent = 'Import personnel · ' + formatLimit(card);
      status.className = available ? 'atlas-playable' : 'atlas-pending';
      button.append(name, status);
      button.addEventListener('click', () => {
        if (this.selectedId !== card.cardId || !this.preview) void this.select(card);
        if (window.matchMedia('(max-width: 860px)').matches) {
          this.detail.focus({ preventScroll:true });
          this.detail.scrollIntoView({ block:'start' });
        }
      });
      list.append(button);
    });
    if (!visible.some(card => card.cardId === this.selectedId)) {
      if (visible[0]) void this.select(visible[0]);
      else {
        this.clearSelection();
        this.emptyMessage.textContent = 'Aucun Terrain ne correspond à cette recherche.';
        this.expand.textContent = 'Rechercher dans les 344 fiches';
        this.expand.hidden = !this.loadCatalogue || (scope === 'complete' && this.filter.value === 'all');
      }
    } else if (!this.preview && this.visible) {
      void this.select(visible.find(card => card.cardId === this.selectedId));
    }
  }

  clearSelection() {
    this.detail.querySelectorAll('.atlas-import').forEach(node => node.remove());
    this.generation++;
    this.selection = null;
    this.selectedId = null;
    this.preview?.dispose();
    this.preview = null;
    this.dialog.querySelector('#field-atlas-detail').hidden = true;
    this.dialog.querySelector('#field-atlas-empty').hidden = false;
  }

  async select(card) {
    this.files.hidden = !card.identity;
    this.remove.hidden = !card.personal;
    this.upload.hidden = !!card.personal;
    this.report.textContent = '';
    this.selection = card;
    this.selectedId = card.cardId;
    const generation = ++this.generation;
    this.dialog.querySelector('#field-atlas-detail').hidden = false;
    this.dialog.querySelector('#field-atlas-empty').hidden = true;
    this.dialog.querySelectorAll('[data-field-id]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.fieldId === card.cardId)));
    this.dialog.querySelector('#field-atlas-name').textContent = card.name;
    const passcode = card.identity ? card.identity?.passcode : card.cardId.padStart(8, '0');
    this.dialog.querySelector('#field-atlas-passcode').textContent = [
      passcode && 'Passcode ' + passcode, card.identity?.cid && 'CID ' + card.identity.cid,
      card.identity && Number(passcode) !== Number(card.cardId) && 'ID du jeu ' + card.cardId
    ].filter(Boolean).join(' · ');
    this.dialog.querySelector('#field-atlas-publication').textContent = card.publication
      ? `${card.publication.formats.join(' / ')} · ${card.publication.status === 'announced' ? 'Sortie annoncée' : 'Publié le'} ${card.publication.regionalReleaseDates?.TCG_EU || card.publication.releaseDate}` : '';
    this.dialog.querySelector('#field-atlas-limit').textContent = formatLimit(card);
    this.dialog.querySelector('#field-atlas-scenarios').textContent = card.scenarioCount === 1
      ? '1 scénario vérifié' : card.scenarioCount + ' scénarios vérifiés';
    if (this.add) {
      this.add.hidden = !this.addCard;
      const free = this.isFreeMode();
      this.add.disabled = !mayAdd(card, free);
      this.add.textContent = free ? 'Ajouter au Deck libre' : 'Ajouter au Deck';
      this.feedback.textContent = '';
    }
    const image = this.dialog.querySelector('#field-atlas-source');
    const scan = this.dialog.querySelector('#field-atlas-scan');
    const textOnly = Boolean(card.textOnly);
    this.detail.querySelectorAll('.atlas-import').forEach(node => node.remove());
    const print = this.dialog.querySelector('#field-atlas-print');
    const single = card.personal && !card.scan;
    print.hidden = !!single;
    this.detail.classList.toggle('atlas-art-only', !!single);
    image.parentElement.querySelector('figcaption').textContent = card.personal
      ? (card.scan ? 'Zone illustrée · cadrage automatique' : 'Illustration personnelle')
      : 'Illustration originale conservée intégralement';
    print.querySelector('figcaption').textContent = card.personal ? 'Carte complète · import personnel' : 'Carte complète · exemplaire fourni';
    for (const node of [image, scan]) {
      node.hidden = !!card.personal;
      if (!card.personal || (node === scan && single)) continue;
      const frame = document.createElement('span');
      frame.className = 'atlas-import';
      node.after(frame);
      mountArtwork(frame, card.cardId, {crop:node === image});
    }
    this.dialog.querySelector('.field-atlas-mode').hidden = textOnly;
    this.dialog.querySelector('.field-atlas-comparison').hidden = textOnly;
    this.dialog.querySelector('.field-atlas-cameras').hidden = textOnly || this.mode !== 'duel';
    this.dialog.querySelector('.field-atlas-focus').hidden = textOnly || !!single || this.mode === 'duel';
    const reference = this.dialog.querySelector('#field-atlas-reference');
    reference.hidden = !textOnly;
    const cases = this.dialog.querySelector('#field-atlas-checks');
    cases.hidden = !card.checks?.length;
    cases.open = false;
    if (card.identity) {
      if (textOnly) {
        this.preview?.dispose();
        this.preview = null;
        this.effects.hidden = true;
        this.status.textContent = '';
        this.dialog.querySelector('#field-atlas-canvas').replaceChildren();
      }
      if(textOnly || card.personal){for (const node of [image, scan]) {node.removeAttribute('src');node.alt='';}}
      else {image.src=card.sourceArtUrl;image.alt='Illustration originale de '+card.name;scan.src=card.scan;scan.alt='Carte complète de '+card.name;}
      const edition = card.identity?.editions.join(' · ');
      const announced = card.identity?.announced && 'Nom français annoncé par KONAMI · ' + card.identity.announced;
      const sourceName = card.name !== card.localizedName ? 'Nom utilisé par le moteur · ' + card.localizedName : '';
      this.dialog.querySelector('#field-atlas-publication').textContent = [edition, announced, sourceName].filter(Boolean).join('\n');
      cases.querySelector('ul').replaceChildren(...card.checks.map(text => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
      }));
      reference.textContent = 'Magie de Terrain · Fiche sans illustration. Sur cet appareil, importez ' + (passcode || card.cardId) + '.jpg ou son équivalent PNG ou WebP. Pour un lot, utilisez les numéros, CID ou codes d’édition des cinq Terrains.'
        + (card.nativeGameplayAvailable ? ' · Jouable en Duel libre' : '');
      this.dialog.querySelector('#field-atlas-model-status').textContent = '';
      this.dialog.querySelector('#field-atlas-rule-status').textContent = 'Effet en anglais';
      this.dialog.querySelector('#field-atlas-effect').textContent = card.effectText;
      const link = this.dialog.querySelector('#field-atlas-rules-link');
      link.hidden = !card.reference;
      link.textContent = card.reference ? 'Fiche ' + card.reference.provider + ' ↗' : '';
      if (card.reference) link.href = card.reference.url;
      else link.removeAttribute('href');
      if (textOnly) return;
    } else {
      image.src = card.sourceArtUrl;
      image.alt = `Illustration originale de ${card.name}`;
      scan.src = getLocalCardImagePath(card.cardId, 'small');
      scan.alt = 'Carte complète de ' + card.name;
      this.dialog.querySelector('#field-atlas-rule-status').textContent = this.engine === 'native'
        ? card.nativeGameplayAvailable
          ? `Moteur natif · initialisation vérifiée.${card.nativeEffectTested ? ' Effet vérifié en scénario.' : ' Scénarios d’effets à compléter.'}`
          : 'Effet à intégrer au moteur de duel'
        : card.gameplayImplemented ? 'Effet intégré au mode strict' : 'Effet à intégrer au moteur de duel';
      this.dialog.querySelector('#field-atlas-effect').textContent = card.rulesText || card.effectText;
      const link = this.dialog.querySelector('#field-atlas-rules-link');
      const rulesSourceUrl = card.rulesSourceUrl || (this.engine === 'native' ? card.nativeRulesSourceUrl : null);
      link.hidden = !rulesSourceUrl;
      link.textContent = card.rulesSourceUrl ? 'Texte officiel Konami' : 'Source de l’effet — Project Ignis';
      if (rulesSourceUrl) link.href = rulesSourceUrl;
    }
    this.dialog.querySelector('#field-atlas-model-status').textContent = this.mode === 'duel'
      ? 'L’illustration du Terrain suit la perspective de la caméra.' : '';
    if (!this.visible) return;
    const container = this.dialog.querySelector('#field-atlas-canvas');
    delete this.detail.dataset.unavailable;
    if (this.mode !== 'duel') {
      this.preview?.dispose();
      this.preview = null;
      container.replaceChildren();
      this.effects.hidden = true;
      this.status.textContent = '';
      return;
    }
    const environment = card.personal
      ? { ...getFieldEnvironment(FALLBACK_FIELD_ENVIRONMENT_ID), fieldSpellCardId:card.cardId, backdropFit:'contain', backdropUrl:null }
      : getFieldEnvironmentForCardId(card.cardId);
    const current = () => generation === this.generation && this.visible;
    const ready = message => {
      if (!current()) return;
      this.effects.hidden = !!message;
      this.status.textContent = message || 'Vue du plateau sans les cartes. Sélectionnez une caméra.';
    };
    this.effects.hidden = true;
    this.status.textContent = 'Chargement du décor…';
    try {
      if (this.preview?.setEnvironment) {
        this.preview.onStatus = ready;
        this.preview.setEnvironment(environment);
        ready();
        return;
      }
      this.preview?.dispose();
      this.preview = null;
      container.replaceChildren();
      const { FieldDuelPreview } = await import('./FieldDuelPreview.js');
      if (!current()) return;
      this.preview = new FieldDuelPreview(container, environment, this.camera, ready);
      ready();
    } catch {
      if (!current()) return;
      this.preview?.dispose();
      this.preview = null;
      container.replaceChildren();
      this.detail.dataset.unavailable = 'true';
      ready('Vue 3D indisponible. L’illustration et les règles restent consultables.');
    }
  }
}

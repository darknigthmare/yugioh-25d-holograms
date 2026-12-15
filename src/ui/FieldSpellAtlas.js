import { getFieldSpellCoverageSummary, filterFieldSpellCoverage } from './FieldSpellCoverage.js';
import { getFieldEnvironmentForCardId } from './FieldEnvironmentRegistry.js';

const PAGE_SIZE = 12;
const limits = ['Interdit en TCG', 'TCG · 1 exemplaire', 'TCG · 2 exemplaires', 'TCG · 3 exemplaires'];
const formatLimit = card => limits[card.tcgLimit] ?? 'Hors catalogue TCG';

export async function addAtlasField(view) {
  const card = view.selection;
  if (!view.visible || !(card?.tcgLimit > 0) || !view.addCard || view.add.disabled) return;
  const revision = view.generation;
  const current = () => view.visible && view.generation === revision && view.selection === card;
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
  constructor(dialog, { engine = 'native', addCard = null, sound = null } = {}) {
    this.dialog = dialog;
    this.engine = engine;
    this.mode = 'study';
    this.camera = 'player';
    this.angle = 0;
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
    this.addCard = addCard;
    this.add = dialog.querySelector('#field-atlas-add');
    this.feedback = dialog.querySelector('#field-atlas-feedback');
    this.add.addEventListener('click', () => void addAtlasField(this));
    this.detail = dialog.querySelector('#field-atlas-detail');
    this.status = dialog.querySelector('#field-atlas-preview-status');
    this.control = (attr, key) => {
      for (const node of dialog.querySelectorAll('[' + attr + ']')) {
        node.setAttribute('aria-pressed', String(node.getAttribute(attr) === String(key)));
      }
    };
    this.control('data-atlas-angle', 0);
    for (const button of dialog.querySelectorAll('[data-atlas-mode]')) {
      button.addEventListener('click', () => {
        if (!this.selection || (this.mode === button.dataset.atlasMode && this.preview)) return;
        this.mode = button.dataset.atlasMode;
        this.control('data-atlas-mode', this.mode);
        this.detail.dataset.mode = this.mode;
        const duel = this.mode === 'duel';
        dialog.querySelector('.field-atlas-cameras').hidden = !duel;
        dialog.querySelector('.field-atlas-angles').hidden = duel;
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
    this.query = dialog.querySelector('#field-atlas-search');
    this.filter = dialog.querySelector('#field-atlas-filter');
    this.query.addEventListener('input', () => { this.page = 0; this.render(); });
    this.filter.addEventListener('change', () => { this.page = 0; this.render(); });
    dialog.querySelector('#field-atlas-prev').addEventListener('click', () => { this.page--; this.render(); });
    dialog.querySelector('#field-atlas-next').addEventListener('click', () => { this.page++; this.render(); });
    dialog.querySelectorAll('[data-atlas-angle]').forEach(button => button.addEventListener('click', () => {
      this.angle = Number(button.dataset.atlasAngle);
      this.control('data-atlas-angle', this.angle);
      this.preview?.setAngle?.(this.angle);
    }));
  }

  open() {
    this.visible = true;
    const count = getFieldSpellCoverageSummary();
    const effects = this.engine === 'native'
      ? `${count.nativeAvailable} effets disponibles · ${count.nativeEffectTested} Terrains vérifiés en scénarios`
      : `${count.implementedRules} effets jouables`;
    this.dialog.querySelector('#field-atlas-summary').textContent = `${count.total} Terrains · ${count.sourceArt} illustrations originales · ${count.inspectedGeometry} décors étudiés · ${count.sourceReconstructedGeometry} volumes reconstruits · ${effects}`;
    const playableOption = this.filter.querySelector?.('option[value="playable"]');
    if (playableOption) playableOption.textContent = this.engine === 'native' ? 'Effets disponibles' : 'Effets jouables';
    this.render();
  }

  close() {
    this.visible = false;
    this.generation++;
    this.preview?.dispose();
    this.preview = null;
  }

  render() {
    const cards = filterFieldSpellCoverage({ query: this.query.value, status: this.filter.value, engine: this.engine });
    const pages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    const visible = cards.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);
    const list = this.dialog.querySelector('#field-atlas-list');
    list.replaceChildren();
    this.dialog.querySelector('#field-atlas-results').textContent = `${cards.length} Terrain${cards.length > 1 ? 's' : ''} · page ${this.page + 1}/${pages}`;
    this.dialog.querySelector('#field-atlas-prev').disabled = this.page === 0;
    this.dialog.querySelector('#field-atlas-next').disabled = this.page === pages - 1;
    visible.forEach(card => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'field-atlas-card';
      button.dataset.fieldId = card.cardId;
      button.setAttribute('aria-pressed', String(card.cardId === this.selectedId));
      const image = document.createElement('img');
      image.src = card.sourceArtUrl;
      image.alt = '';
      image.loading = 'lazy';
      image.width = 160;
      image.height = 160;
      const name = document.createElement('strong');
      name.textContent = card.name;
      const status = document.createElement('span');
      const available = this.engine === 'native' ? card.nativeGameplayAvailable : card.gameplayImplemented;
      status.textContent = available ? (this.engine === 'native' ? 'Effet disponible' : 'Effet jouable') : 'Effet à intégrer';
      if (this.engine === 'native' && available) status.textContent = formatLimit(card);
      status.className = available ? 'atlas-playable' : 'atlas-pending';
      button.append(image, name, status);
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
      else this.clearSelection();
    } else if (!this.preview && this.visible) {
      void this.select(visible.find(card => card.cardId === this.selectedId));
    }
  }

  clearSelection() {
    this.generation++;
    this.selection = null;
    this.selectedId = null;
    this.preview?.dispose();
    this.preview = null;
    this.dialog.querySelector('#field-atlas-detail').hidden = true;
    this.dialog.querySelector('#field-atlas-empty').hidden = false;
  }

  async select(card) {
    this.selection = card;
    this.selectedId = card.cardId;
    const generation = ++this.generation;
    this.dialog.querySelector('#field-atlas-detail').hidden = false;
    this.dialog.querySelector('#field-atlas-empty').hidden = true;
    this.dialog.querySelectorAll('[data-field-id]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.fieldId === card.cardId)));
    this.dialog.querySelector('#field-atlas-name').textContent = card.name;
    this.dialog.querySelector('#field-atlas-passcode').textContent = `Passcode ${card.cardId.padStart(8, '0')}`;
    this.dialog.querySelector('#field-atlas-publication').textContent = card.publication
      ? `${card.publication.formats.join(' / ')} · ${card.publication.status === 'announced' ? 'Sortie annoncée' : 'Publié le'} ${card.publication.regionalReleaseDates?.TCG_EU || card.publication.releaseDate}` : '';
    this.dialog.querySelector('#field-atlas-limit').textContent = formatLimit(card);
    this.dialog.querySelector('#field-atlas-scenarios').textContent = card.scenarioCount === 1
      ? '1 scénario vérifié' : card.scenarioCount + ' scénarios vérifiés';
    if (this.add) {
      this.add.hidden = !this.addCard;
      this.add.disabled = !(card.tcgLimit > 0);
      this.feedback.textContent = '';
    }
    const image = this.dialog.querySelector('#field-atlas-source');
    image.src = card.sourceArtUrl;
    image.alt = `Illustration originale de ${card.name}`;
    this.dialog.querySelector('#field-atlas-model-status').textContent = card.hasSourceReconstructedGeometry
      ? 'Volumes reconstruits depuis l’illustration et adaptés au plateau.'
      : card.hasInspectedGeometry ? 'Décor 3D adapté au plateau d’après l’illustration.'
      : card.hasDedicatedGeometry ? 'Première silhouette dédiée, détails à compléter.' : 'Décor commun à cette famille de Terrains.';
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
    if (!this.visible) return;
    const container = this.dialog.querySelector('#field-atlas-canvas');
    delete this.detail.dataset.unavailable;
    const environment = getFieldEnvironmentForCardId(card.cardId);
    const duel = this.mode === 'duel';
    const current = () => generation === this.generation && this.visible;
    const ready = message => {
      if (!current()) return;
      this.effects.hidden = !duel || !!message;
      this.status.textContent = message || (duel ? 'Vue 3D · Décor du duel sans les cartes. Sélectionnez une caméra.'
        : 'Vue 3D : glissez pour tourner ou choisissez un angle.');
    };
    this.effects.hidden = true;
    this.status.textContent = 'Chargement du décor…';
    try {
      if (duel && this.preview?.setEnvironment) {
        this.preview.onStatus = ready;
        this.preview.setEnvironment(environment);
        ready();
        return;
      }
      this.preview?.dispose();
      this.preview = null;
      container.replaceChildren();
      if (duel) {
        const { FieldDuelPreview } = await import('./FieldDuelPreview.js');
        if (!current()) return;
        this.preview = new FieldDuelPreview(container, environment, this.camera, ready);
      } else {
        const { FieldSpellAtlasPreview } = await import('./FieldSpellAtlasPreview.js');
        if (!current()) return;
        this.preview = new FieldSpellAtlasPreview(container, environment, () => {
          this.angle = 0;
          this.control('data-atlas-angle', null);
        });
        this.preview.setAngle(this.angle);
        this.control('data-atlas-angle', this.angle);
      }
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

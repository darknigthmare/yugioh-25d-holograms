import { boardPaymentExamples } from './BoardPayment.js';
import { centerBoardTarget, showBoardSelection, showMaterialStack, revealOverview } from './BoardSelectionGuide.js';
import { renderChainRows } from './BoardDuelEvents.js';
import { createPlacementMap, navigateBoardCards } from './BoardPlacement.js';
import { announcementForPrint, createBoardAnnouncement, isBoardAnnouncement } from './BoardAnnouncement.js';
import { BROWSE_PILE } from './NativePileActions.js';
import { createCardPrint } from './CardPrint.js';
import { boardSequenceRequest, createSequenceEditor } from './BoardSequenceEditor.js';
import { nativeBoardTargetSelector } from './NativeDuelBoardInteractionModel.js';

const PILE_NAMES = new Map([
  ['deck', 'Deck'], ['extra', 'Extra Deck'], ['graveyard', 'Cimetière'], ['banished', 'Cartes bannies']
]);
const compareLabels = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' }).compare;
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr');
const isDeck = option => option?.boardRef?.zoneType === 'deck';
const handTarget = target => Boolean(target.element.closest?.('#player-hand'));
const selectionKinds = new Set(['SELECT_CARD', 'SELECT_TRIBUTE', 'SELECT_SUM']);
const placementKinds = new Set(['SELECT_PLACE', 'SELECT_DISFIELD']);

function slotLabel(target) {
  const ref = target.boardRef;
  if (handTarget(target)) return '#' + (Number(target.element.dataset.handIndex) + 1);
  if (target.materialNumber) return (ref.side === 'opponent' ? 'Adv. ' : '')
    + (ref.zoneType === 'extra-monster' ? 'Extra ' : 'M') + (ref.zoneIndex + 1) + ' · Xyz ' + target.materialNumber;
  if (target.pile) return target.pile;
  if (!ref) return '';
  const name = { spell: 'M/P', monster: 'M', field: 'Terrain', 'extra-monster': 'Extra' }[ref.zoneType];
  return name ? (ref.side === 'opponent' ? 'Adv. ' : '') + name + (ref.zoneType === 'field' ? '' : ref.zoneIndex + 1) : '';
}

// Sort only the Deck slots, preserving all opaque response values and the
// order of public piles, placed cards and answers such as "pass priority".
export function orderBoardOptions(options) {
  if (!options?.some(isDeck)) return options;
  const deck = options.filter(isDeck).sort((a, b) => compareLabels(a.label || a.name, b.label || b.name));
  let index = 0;
  return options.map(option => isDeck(option) ? deck[index++] : option);
}
const CONTEXTUAL_NATIVE_KINDS = new Set(['SELECT_EFFECTYN', 'SELECT_YESNO', 'SELECT_OPTION',
  'SELECT_POSITION', 'ANNOUNCE_NUMBER', 'SELECT_COUNTER', 'ROCK_PAPER_SCISSORS']);
const OPTIONAL_EFFECT_TYPES = new Set(['activate-monster-effect', 'activate-hand-effect',
  'activate-field-effect', 'activate-graveyard-effect', 'activate-trap']);
const effectQuestion = request => request.nativeKind === 'SELECT_EFFECTYN' || OPTIONAL_EFFECT_TYPES.has(request.type);
const chainResponse = request => request.nativeKind === 'SELECT_CHAIN' || request.type === 'chain-response';
const BOARD_CONTROLS = '.card-zone, .card-entity, .monster-hologram-entity, #duel-board, .duel-board-shadow-box, .board-decision-target, #player-hand, button.phase-step, #btn-next-phase, #btn-native-actions, #btn-end-turn';
const TARGET_ATTRIBUTES = ['tabindex', 'role', 'aria-label', 'aria-pressed', 'aria-disabled',
  'aria-describedby', 'aria-expanded', 'data-decision-order', 'aria-haspopup', 'data-board-decision-label',
  'data-payment-value', 'data-payment-ready', 'data-board-response'];
const selectionKey = values => JSON.stringify(values.map(String).sort());

function bounds(request) {
  const minimum = Math.max(0, Math.floor(Number(request.minimum) || 0));
  const maximum = request.maximum == null ? request.candidates?.length ?? 0
    : Math.max(minimum, Math.floor(Number(request.maximum) || 0));
  return { minimum, maximum };
}

/** A presentation check only; the engine remains the authority on legality. */
export function isBoardDecisionSelectionValid(request, selected) {
  if (!Array.isArray(selected) || new Set(selected.map(String)).size !== selected.length) return false;
  const allowed = new Set((request.candidates ?? []).map(candidate => String(candidate.uid)));
  if (selected.some(value => !allowed.has(String(value)))) return false;
  return validKnownChoices(request, selected);
}

// Candidate identity is already established while iterating the offers.
function validKnownChoices(request, selected) {
  const { minimum, maximum } = bounds(request);
  if (selected.length < minimum || selected.length > maximum) return false;
  if (Array.isArray(request.validSelections)
    && !request.validSelections.some(selection => selectionKey(selection) === selectionKey(selected))) return false;
  try {
    return typeof request.validateSelection !== 'function' || Boolean(request.validateSelection([...selected]));
  } catch { return false; }
}

/**
 * Presents already-authorized answers on the visible playmat. No card lookup,
 * inference of hidden identities, automatic choice, or engine mutation occurs.
 * Returning false from show leaves the ordinary decision UI in charge.
 */
export class DuelBoardDecisionController {
  constructor({ documentRef = globalThis.document, hostElement, onFinish, onFallback, onSelectionChange, announce, cardImage, promptStamp } = {}) {
    this.documentRef = documentRef;
    this.host = hostElement ?? documentRef?.getElementById?.('board-decision-prompt');
    this.onFinish = onFinish;
    this.onFallback = onFallback;
    this.onSelectionChange = onSelectionChange;
    this.announce = announce;
    this.cardImage = cardImage;
    this.promptStamp = promptStamp;
    this._positionZones = new WeakMap();
    this._request = null;
    this._targets = [];
    this._decorated = [];
    this._selected = new Set();
    this._listeners = [];
  }

  get active() { return this._request !== null; }

  // A replay can restore a local draft only for one-shot multiple prompts.
  // Never save identities, an uncommitted swap or a step owned by the core.
  selectedValues() {
    return this._request?.multiple && (selectionKinds.has(this._request.nativeKind) || placementKinds.has(this._request.nativeKind))
      ? [...this._selected] : null;
  }

  _selectionChanged() {
    this._exampleIndex = 0;
    this._updateSelection();
    const values = this.selectedValues();
    if (values) this.onSelectionChange?.(values);
  }

  show(request, selected = []) {
    const placement = this._lastPlacement;
    this._lastPlacement = null;
    this.clear({ restoreFocus: false });
    if (!this.host || request?.side !== 'player' || (request.searchable && !isBoardAnnouncement(request)) || request.sequence) return false;
    request = boardSequenceRequest(request);
    const plan = this._plan(request);
    if (!plan) return false;
    this._request = request;
    this._boardView = this.documentRef.getElementById('parallax-container')?.dataset.duelView;
    if (request.nativeKind === 'SELECT_POSITION' && placement && this._nextPrompt(placement)) {
      this._positionZones.set(request, placement);
    }
    this._previousFocus = this.documentRef.activeElement;
    this._previousFocusUid = this._previousFocus?.dataset?.uid;
    this._sequenceSelection = request.boardSequence ? selected.slice() : [];
    this._announcementSelection = plan.mode === 'announcement' ? selected : null;
    const allowed = new Set(request.candidates?.map(item => String(item.uid)));
    this._selected = new Set(request.multiple && Array.isArray(selected) ? selected.map(String).filter(value => allowed.has(value)) : []);
    // A resumed transfer may have already selected a material. Reopen
    // only its current public pile and use the fresh native option ordinals.
    const material = request.xyzRoute && request.nativeKind === 'SELECT_CARD' && this._selected.size === 1
      ? plan.targets.find(t => t.pile && t.choices?.every(c => c.materialNumber)
        && t.choices.some(c => this._selected.has(String(c.value)))) : null;
    this._groupValue = request.type === 'native-pile-actions' ? plan.targets[0]?.value : material?.value;
    this._render(plan);
    this._listen('click', event => this._click(event));
    this._listen('keydown', event => this._keydown(event));
    for (const type of ['dragstart', 'drop', 'contextmenu']) this._listen(type, event => {
      if (!this._inSecondaryDialog(event.target) && this._isBoardControl(event.target)) this._stop(event);
    });
    this._listen('pointerdown', event => {
      // Keep hand/zone gesture handlers from starting another action. Native
      // focus and the subsequent touch/click activation remain available.
      if (!this._inSecondaryDialog(event.target)
        && !this.host.contains(event.target) && this._isBoardControl(event.target)) event.stopImmediatePropagation();
    });
    this._listen('focusin', event => {
      this._focusedTargetValue = this._targets.find(target => target.element === event.target)?.value;
    });
    const focusPanel = request.type === 'native-pile-actions' || plan.mode === 'announcement';
    if (!request.multiple && !focusPanel && !this._stepSelection) this._promptForTarget();
    // A selection made in the optional list may sit beyond the visible hand.
    const lastPick = this._selectionStrip && [...this._selected].at(-1);
    const initial = material || (lastPick && this._targets.find(t => String(t.value) === lastPick))
      || (this._hasHandChoice() && this._targets.find(handTarget)) || this._targets[0];
    const first = focusPanel ? this._actions.querySelector('input, button')
      : initial?.element ?? this._actions?.querySelector('button');
    this._focusedTargetValue = initial?.value;
    if (material) {
      centerBoardTarget(this.documentRef.getElementById('parallax-container'), material.element, true);
      this._materialStack?.focusSelected();
    } else first?.focus?.({ preventScroll: true });
    // A resumed Xyz route may start on the opposite half of a panned
    // board. Recenter only this restored choice, never the passive endpoint.
    if (request.xyzRoutes && lastPick && initial && String(initial.value) === lastPick) {
      centerBoardTarget(this.documentRef.getElementById('parallax-container'), initial.element, true);
    }
    if (this._hasHandChoice() && initial && handTarget(initial)) {
      first?.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: 'instant' });
    } else if (!material) revealOverview(this.documentRef.getElementById('parallax-container'),this.host);
    return true;
  }

  _hasHandChoice() {
    return this.host.classList.contains('board-hand-choice');
  }

  _promptForTarget() {
    if (this._positionButtons?.length) this._status('Touchez une position ou utilisez les flèches puis Entrée.');
    else if (this._mode === 'contextual') this._status(effectQuestion(this._request)
      ? 'Confirmez ou refusez l’effet.' : 'Choisissez une action.');
    else if (this._mode === 'effect') this._status('Touchez la carte éclairée pour répondre oui.');
    else if (chainResponse(this._request)) {
      const count = this._targets.reduce((n, t) => n + (t.choices?.length ?? 1), 0);
      if (count === 1 && this._targets[0].pile) this._status('Touchez la pile éclairée pour voir l’effet.');
      else this._status(count === 1 ? 'Touchez la carte éclairée pour choisir son effet.'
        : `${count} effets disponibles. Touchez une carte ou une pile éclairée.`);
    } else this._status('Touchez une carte ou une zone éclairée.');
  }

  /** Rebind after a board/hand render, preserving valid selections by value. */
  refresh() {
    if (!this.active) return false;
    const plan = this._plan(this._request);
    if (!plan) {
      this._fallback();
      return false;
    }
    const focused = this.documentRef.activeElement;
    const focusedTarget = this._targets.find(target => target.element === focused)
      ?? (focused === this.documentRef.body ? this._targets.find(target =>
        target.value === this._focusedTargetValue && target.element.isConnected === false) : null);
    const values = new Set(plan.targets.flatMap(target =>
      (target.choices || [target]).map(choice => String(choice.value))));
    this._selected = new Set([...this._selected].filter(value => values.has(value)));
    if (!this._selected.has(this._replacing)) this._replacing = null;
    if (this._swaps.some(edit => !values.has(edit.before) || !values.has(edit.after))) this._swaps = [];
    if (this._mode !== plan.mode) {
      this._render(plan);
      if (effectQuestion(this._request)) this._promptForTarget();
    } else {
      this._planSnapshot = plan;
      this._restoreTargets();
      this._targets = plan.targets;
      if (plan.mode === 'announcement') this.host.classList.toggle('board-hand-choice', this._targets.some(handTarget));
      for (const target of this._targets) this._decorateTarget(target);
      if (plan.anchor) this._decorate(plan.anchor,
        this._request.card?.label || this._request.card?.name || 'Carte concernée');
      if (this._editor) this._editor.refresh();
      else if (this._stepSelection) this._showStep();
      else if (this._request.multiple) this._updateSelection();
    }
    const field = this.documentRef.getElementById('parallax-container');
    if (field && field.dataset.duelView !== this._boardView) {
      this._boardView = field.dataset.duelView;
      const last = this._replacing ?? this._swaps.at(-1)?.after ?? [...this._selected].at(-1);
      const target = this._targets.find(t => !t.pile && !handTarget(t) && String(t.value) === last);
      if (target) centerBoardTarget(field, target.element);
      else if (this._materialStack && this._request.xyzRoute) {
        const pile = this._targets.find(t => t.value === this._groupValue);
        if (pile) centerBoardTarget(field, pile.element, true);
      }
    }
    if (focusedTarget?.element.isConnected === false) {
      this._targets.find(target => target.value === focusedTarget.value)?.element.focus?.({ preventScroll: true });
    }
    return true;
  }

  _fallback() {
    const request = this._request;
    const selection = this._editor?.values() ?? [...this._selected];
    this.clear({ restoreFocus: false });
    this.onFallback?.(request, selection);
  }

  clear({ restoreFocus = true } = {}) {
    this._removePositionPreview();
    this._materialStack?.clear();
    this._materialStack = null;
    this._positionButtons = null;
    const wasActive = this.active;
    this._request = null;
    this._restoreTargets();
    for (const [type, listener] of this._listeners) this.documentRef?.removeEventListener?.(type, listener, true);
    this._listeners = [];
    this._targets = [];
    this._selected.clear();
    this._replacing = null;
    this._replacements = null;
    this._swaps = [];
    this._sequenceSelection = [];
    this._editor = null;
    this._announcementSelection = null;
    this._groupValue = undefined;
    this._planSnapshot = this._statusElement = this._actions = this._confirm = this._undo = null;
    this._selectionStrip = null;
    this._exampleIndex = 0;
    this._nextExample = null;
    this._placementMap = null;
    this._stepSelection = false;
    this._pileButtons = [];
    this.documentRef?.body?.classList.remove('board-decision-active');
    if (this.host) {
      this.host.classList.remove('board-name-compact', 'board-pile-open', 'board-discard-open', 'board-hand-choice', 'board-picking');
      this.host.classList.add('hidden');
      this.host.hidden = true;
      this.host.replaceChildren();
    }
    if (wasActive && restoreFocus) {
      const previous = this._previousFocus?.isConnected !== false && this._visible(this._previousFocus)
        ? this._previousFocus : this._cardByUid(this._previousFocusUid);
      previous?.focus?.({ preventScroll: true });
    }
    this._previousFocus = null;
    this._previousFocusUid = null;
    this._focusedTargetValue = undefined;
  }

  _listen(type, listener) {
    this.documentRef.addEventListener(type, listener, true);
    this._listeners.push([type, listener]);
  }

  _visible(element) {
    if (!element || element.isConnected === false || element.hidden
      || element.closest?.('[hidden], .hidden, [aria-hidden="true"]')) return false;
    if (typeof element.getClientRects === 'function' && element.getClientRects().length === 0) return false;
    const style = this.documentRef.defaultView?.getComputedStyle?.(element);
    return style?.display !== 'none' && style?.visibility !== 'hidden';
  }

  _cardByUid(uid) {
    if (uid == null) return null;
    return [...(this.documentRef.querySelectorAll?.('.card-entity[data-uid]') ?? [])]
      .find(element => String(element.dataset.uid) === String(uid) && this._visible(element)) ?? null;
  }

  _elementFor(option, request) {
    if (option?.boardRef) {
      const selector = nativeBoardTargetSelector(option.boardRef);
      const element = selector ? this.documentRef.querySelector(selector) : null;
      return this._visible(element) ? element : null;
    }
    // Native uids are wire indices. Never interpret one as a rendered identity.
    return this._cardByUid(option?.cardUid ?? (!request.nativeKind ? option?.uid : null));
  }

  // A name declaration can use a visible print as a shortcut. Never read a
  // hidden card, infer a name from a pile or use a board UID as the answer.
  _announcedPrint(element, choices) {
    const face = element.closest('#player-hand') ? element
      : element.querySelector('.card-entity[data-card-visible="true"]');
    if (!face || face.dataset.cardVisible !== 'true' || face.dataset.concealed === 'true'
      || face.classList.contains('concealed-card') || face.classList.contains('placed-facedown')
      || face.querySelector('.card-inner.face-down') || !this._visible(face) || !this._visible(element)) return null;
    return announcementForPrint(choices, face.dataset.id);
  }

  _announcementTargets(request) {
    const targets = [];
    if (request.nativeKind !== 'ANNOUNCE_CARD' || !Array.isArray(request.choices)) return targets;
    const elements = this.documentRef.querySelectorAll('#player-hand .card-entity[data-card-visible="true"], '
      + '.card-zone[data-zone-type="monster"], .card-zone[data-zone-type="extra-monster"], '
      + '.card-zone[data-zone-type="spell"], .card-zone[data-zone-type="field"]');
    for (const element of elements) {
      const row = this._announcedPrint(element, request.choices);
      if (row) targets.push({ element, value: row.value, label: 'Proposer le nom « ' + row.name + ' »' });
    }
    return targets;
  }

  _plan(request) {
    if (isBoardAnnouncement(request)) return { mode: 'announcement', targets: this._announcementTargets(request), auxiliary: [] };
    const choices = OPTIONAL_EFFECT_TYPES.has(request.type) ? [
      { value: true, label: 'OUI, ACTIVER' }, { value: false, label: 'NON' }
    ] : request.choices;
    const hasChoices = Array.isArray(choices) && choices.length > 0;
    // A boolean question is bound to a single location supplied by the
    // decision. Clicking a pile must never consent for one of its cards.
    if (effectQuestion(request) && !request.multiple && hasChoices && choices.length === 2
      && choices.some(c => c.value === true) && choices.some(c => c.value === false)) {
      const ref = request.card?.boardRef ?? request.boardRef;
      const selector = nativeBoardTargetSelector(ref);
      const element = selector ? this.documentRef.querySelector(selector)
        : !request.nativeKind ? this._cardByUid(request.card?.uid) : null;
      if (!PILE_NAMES.has(ref?.zoneType) && !ref?.material && this._visible(element)) {
        return { mode: 'effect', targets: [{ element, value: true,
          label: `Oui · ${request.description || request.card?.label || request.card?.name || 'Activer cet effet'}` }],
          auxiliary: choices };
      }
    }
    const options = hasChoices ? choices : request.candidates;
    if (!Array.isArray(options) || (!options.length && !request.multiple)) return null;
    const targets = [], auxiliary = [];
    let unresolved = false;
    for (const option of orderBoardOptions(options)) {
      const value = hasChoices ? (typeof option === 'object' ? option.value : option)
        : request.multiple ? String(option.uid) : option.uid;
      const label = typeof option === 'object' ? option.label ?? option.name ?? '' : String(option);
      const element = this._elementFor(option, request);
      if (element) {
        const ref = option.boardRef;
        const pile = ref?.material
          ? `Matériels Xyz · ${ref.zoneType === 'extra-monster' ? 'Extra' : 'Zone'} ${ref.zoneIndex + 1}`
          : PILE_NAMES.get(ref?.zoneType);
        targets.push({ value, label, element, pile: pile && (ref.side === 'player' ? pile : pile + ' · Adversaire'),
          name: option.name, boardRef: ref, selected: option.selected === true, weights: option.nativeWeights,
          materialNumber: ref?.material ? option.materialNumber : undefined,
          artId: pile ? option.artId : undefined,
          printCard: request.type === 'native-pile-actions' && ref?.side === 'player' ? option.printCard : null });
      }
      else if (hasChoices && value === null) auxiliary.push({ value, label });
      else unresolved = true;
    }
    const distinct = new Set(targets.map(target => target.element));
    // A card-specific menu already has its target, even with a single action.
    const anchored = request.type === 'native-available-actions' && request.anchorUid != null
      && hasChoices && choices.length <= 8 && distinct.size === 1;
    if (!anchored && !unresolved && (targets.length || request.multiple)) {
      const groups = new Map();
      for (const target of targets) {
        const group = groups.get(target.element);
        if (!group) {
          groups.set(target.element, { ...target, choices: [target] });
        } else {
          // One physical Extra Zone may have two legal addresses. Require
          // the player to pick the side explicitly, retaining both wire IDs.
          const shared = placementKinds.has(request.nativeKind)
            && group.boardRef?.zoneType === 'extra-monster' && target.boardRef?.zoneType === 'extra-monster'
            && group.boardRef.side !== target.boardRef.side && group.choices.length === 1;
          if (shared) group.pile = `Zone Monstre Extra ${group.boardRef.zoneIndex + 1}`;
          else if (!target.pile && !group.pile && (!hasChoices || request.multiple)) return null;
          else if (Boolean(target.pile) !== Boolean(group.pile)) {
            group.pile = 'Monstre et Matériels Xyz';
          }
          group.choices.push(target);
        }
      }
      const grouped = [...groups.values()];
      for (const group of grouped) {
        if (group.pile) group.label = this._pileLabel(group);
        else if (group.choices.length > 1) group.label = group.choices.map(choice => choice.label).join(' / ');
      }
      if (request.boardSequence === 'counters' && grouped.some(target => target.pile)) return null;
      if (grouped.some(target => target.pile)
          || (distinct.size < targets.length && (chainResponse(request) || distinct.size > 1 || targets.length > 8))) {
        return { mode: 'grouped', targets: grouped, auxiliary };
      }
      if (distinct.size === targets.length) return { mode: 'spatial', targets, auxiliary };
    }
    // Explicit short action choices remain beside the board. Card choices with
    // an unavailable location always retain the complete conventional picker.
    const contextual = hasChoices && choices.length <= 8 && !request.multiple
      && (OPTIONAL_EFFECT_TYPES.has(request.type) || request.anchorUid != null
        || (!request.nativeKind && !choices.some(choice => choice?.cardUid || choice?.boardRef))
        || CONTEXTUAL_NATIVE_KINDS.has(request.nativeKind)
        || (!unresolved && distinct.size === 1));
    if (!contextual) return null;
    const anchorSelector = nativeBoardTargetSelector(request.card?.boardRef ?? request.boardRef);
    const anchor = request.anchorUid != null ? this._cardByUid(request.anchorUid)
      : anchorSelector ? this.documentRef.querySelector(anchorSelector)
        : !request.nativeKind ? this._cardByUid(request.card?.uid) : null;
    return { mode: 'contextual', targets: [], auxiliary: choices.map(choice => ({
      value: typeof choice === 'object' ? choice.value : choice,
      label: typeof choice === 'object' ? choice.label : String(choice)
    })), anchor: this._visible(anchor) ? anchor : distinct.size === 1 ? targets[0].element : null };
  }

  _render(plan) {
    this._restoreTargets();
    this._mode = plan.mode;
    this._planSnapshot = plan;
    this._targets = plan.targets;
    this.host.replaceChildren();
    this.host.hidden = false;
    this.host.classList.remove('hidden');
    this.host.setAttribute('role', 'region');
    this.host.setAttribute('aria-labelledby', 'board-decision-title');
    this.documentRef.body.classList.add('board-decision-active');
    const optionalEffect = OPTIONAL_EFFECT_TYPES.has(this._request.type);
    // On touch screens a hand response can cover the normal camera control.
    // Forward only the view action, never an answer to the pending prompt.
    const camera = this._request.chainRows?.length && this.documentRef.getElementById?.('btn-toggle-view');
    if (camera) {
      const shortcut = this._button('VUE', 'board-chain-view', () => camera.click(), this.host);
      shortcut.setAttribute('aria-label','Changer la vue du terrain sans répondre à la Chaîne');
      shortcut.setAttribute('aria-controls','parallax-container');
    }
    const heading = this._append('h2', 'board-decision-heading', this._request.title
      || (optionalEffect ? 'ACTIVER UN EFFET ?' : 'À VOUS DE JOUER'));
    heading.id = 'board-decision-title';
    if (plan.mode === 'announcement' && plan.targets.length) {
      const toggle = this._button('VOIR LE TERRAIN', 'board-announce-toggle', () => {
        const compact = !this.host.classList.contains('board-name-compact');
        this.host.classList.toggle('board-name-compact', compact);
        toggle.textContent = compact ? 'RECHERCHER' : 'VOIR LE TERRAIN';
        toggle.setAttribute('aria-expanded', String(!compact));
        if (!compact) this._actions.querySelector('input')?.focus?.({ preventScroll: true });
      }, this.host);
      toggle.setAttribute('aria-expanded', 'true');
    }
    const damage = this._request.damage ? ` pour éviter ${this._request.damage} dommages` : '';
    const description = this._append('p', 'board-decision-description', this._request.description
      || (optionalEffect && `Activer l’effet de ${this._request.card?.name || 'cette carte'}${damage} ?`)
      || (plan.mode === 'spatial' ? 'Sélectionnez les cibles éclairées sur le terrain.' : 'Choisissez une action.'));
    if (this._request.nativeKind === 'SELECT_POSITION' && this._request.description === 'Sélectionnez une option autorisée.') {
      description.hidden = true;
    }
    if (this._request.chainRows?.length) {
      const chain = this._append('ol', 'duel-chain-current', '');
      chain.setAttribute('aria-label', 'Chaîne en cours, ordre de résolution');
      renderChainRows(chain, this._request.chainRows, { compact: true });
    }
    if (this._request.includedCandidates?.length) this._append('p', 'board-decision-included',
      `Déjà inclus : ${this._request.includedCandidates.map(candidate => candidate.label || candidate.name).join(' ; ')}`);
    this._statusElement = this._append('p', 'board-decision-status', '');
    this._statusElement.id = 'board-decision-status';
    this._statusElement.setAttribute('role', 'status');
    this._statusElement.setAttribute('aria-live', 'polite');
    this._placementMap = placementKinds.has(this._request.nativeKind) && this._request.multiple
      ? createPlacementMap(this.host, plan.targets, value => {
        const target = this._targets.find(t => t.value === value);
        if (!target) return;
        if (!this._visible(target.element)) { this.refresh(); return; }
        target.element.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        this._choose(target);
      }) : null;
    if (this._placementMap && this._request.description === 'Choisissez une zone disponible.') description.hidden = true;
    const handDiscard = this._request.discard && this._request.multiple && plan.mode === 'spatial'
      && this._targets.length > 0 && this._targets.every(handTarget);
    this._stepSelection = this._request.nativeKind === 'SELECT_UNSELECT_CARD' && this._targets.length > 0;
    const picking = this._stepSelection || handDiscard || (this._request.multiple
      && (selectionKinds.has(this._request.nativeKind)
        || (placementKinds.has(this._request.nativeKind) && bounds(this._request).maximum > 1)));
    this.host.classList.toggle('board-discard-open', Boolean(handDiscard));
    this.host.classList.toggle('board-hand-choice', (picking || plan.mode === 'effect' || plan.mode === 'announcement' || chainResponse(this._request))
      && this._targets.some(handTarget));
    this.host.classList.toggle('board-picking', Boolean(picking));
    this._selectionStrip = picking
      ? this._append('div', 'board-picks' + (handDiscard ? ' board-discard-strip' : ''), '') : null;
    if (this._selectionStrip) {
      this._selectionStrip.setAttribute('role', 'group');
      this._selectionStrip.setAttribute('aria-label', 'Sélection en cours. Touchez un choix pour le retirer.');
    }
    if (this._selectionStrip && this._request.paymentTarget) {
      this._nextExample = this._button('', 'board-payment-next', () => {
        this._exampleIndex++;
        this._updateSelection();
      }, this.host);
      this._nextExample.hidden = true;
    }
    this._actions = this._append('div', 'board-decision-actions', '');
    for (const target of this._targets) this._decorateTarget(target);
    if (plan.anchor) this._decorate(plan.anchor, this._request.card?.label || this._request.card?.name || 'Carte concernée');
    this._renderActions(plan);
  }

  _renderActions(plan) {
    this._materialStack?.clear();
    this._materialStack = null;
    this._actions.replaceChildren();
    this._confirm = this._undo = null;
    const group = plan.mode === 'grouped' && plan.targets.find(target => target.value === this._groupValue);
    this._pileButtons = [];
    this.host.classList.toggle('board-pile-open', Boolean(group?.pile));
    for (const target of this._targets) {
      if (chainResponse(this._request) && !target.pile && target.choices?.length > 1) {
        this._setState(target.element, 'aria-expanded', String(group === target));
      }
      if (!target.pile) continue;
      this._setState(target.element, 'aria-expanded', String(group === target));
      if (!group && !this._placementMap) this._button(this._pileLabel(target), 'board-pile-shortcut', () => {
        // The hand and board can be rebuilt while this shortcut retains focus.
        const current = this._targets.find(item => item.value === target.value);
        if (current) this._choose(current);
      });
    }
    if (group) {
      if (group.pile) this._renderPile(group);
      else for (const choice of group.choices) this._button(choice.label, 'board-decision-option', () => this._finish(choice.value));
      if (this._request.type === 'native-pile-actions') {
        this._button('VOIR TOUTE LA PILE', 'board-pile-view-all', () => this._finish(BROWSE_PILE));
      } else this._button(this._placementMap ? 'RETOUR AUX ZONES' : 'RETOUR AUX CARTES', 'board-decision-back', () => this._closeGroup());
    }
    for (const choice of plan.auxiliary) {
      const button = this._button(choice.label, 'board-decision-option', () => this._finish(choice.value));
      if (this._request.nativeKind === 'SELECT_POSITION' && [1, 2, 4, 8].includes(choice.value)) {
        button.setAttribute('data-stance', String(choice.value));
        (this._positionButtons ??= []).push(button);
        for (const event of ['focus', 'pointerenter']) {
          button.addEventListener(event, () => this._previewPosition(button));
        }
      }
      if (choice.value === null && chainResponse(this._request)) {
        button.classList.add(this._request.required ? 'board-trigger-decline' : 'board-priority-pass');
      }
      if (effectQuestion(this._request)) {
        button.classList.add(choice.value === true ? 'board-effect-accept' : 'board-effect-decline');
      }
      if (this._stepSelection && choice.value === null && this._request.required) {
        button.classList.add('board-decision-confirm');
        this._confirm = button;
      }
    }
    if (plan.mode === 'announcement') {
      this._editor = createBoardAnnouncement({ parent: this._actions, request: this._request,
        selection: this._announcementSelection, cardImage: this.cardImage,
        onSelection: chosen => {
          for (const target of this._targets) {
            const selected = chosen.includes(target.value);
            target.element.classList.toggle('board-decision-selected', selected);
            this._setState(target.element, 'aria-pressed', String(selected));
          }
        },
        onStatus: (message, idle) => this._status(idle && this._targets.length
          ? 'Touchez une carte éclairée ou cherchez un nom.' : message),
        onAnswer: (_, value) => this._finish(value) });
      this._confirm = this._actions.querySelector('.board-decision-confirm');
    } else if (this._request.boardSequence) {
      this._editor = createSequenceEditor({
        parent: this._actions, request: this._request, selection: this._sequenceSelection,
        onChange: state => this._showSequence(state),
        onEdit: this.onSelectionChange,
        onAnswer: (_, value) => this._finish(value)
      });
    } else if (this._request.multiple) {
      if (bounds(this._request).maximum > 1) {
        this._undo = this._button('↶ RETIRER', 'board-selection-undo', () => {
          if (this._replacing !== null) return this._replacePick(null);
          if (this._swaps.length) {
            const { before, after } = this._swaps.pop();
            this._selected = new Set([...this._selected].map(id => id === after ? before : id));
            this._selectionChanged();
            return;
          }
          const last = [...this._selected].at(-1);
          if (last == null) return;
          this._toggle(last);
          if (!this._selected.size) {
            const target = this._pileButtons.find(item => String(item.value) === last && !item.button.hidden)?.button
              ?? this._targets.find(item => (item.choices ?? [item]).some(choice => String(choice.value) === last))?.element;
            target?.focus?.({ preventScroll: true });
          }
        });
      }
      this._confirm = this._button('CONFIRMER', 'board-decision-confirm', () => {
        if (isBoardDecisionSelectionValid(this._request, [...this._selected])) this._finish([...this._selected]);
      });
      this._updateSelection();
    } else if (this._stepSelection) this._showStep();
    if (this.onFallback) this._button('CHOIX EN LISTE', 'board-decision-fallback', () => this._fallback());
    if (!this._request.required && !plan.auxiliary.some(choice => choice.value === null)
      && !OPTIONAL_EFFECT_TYPES.has(this._request.type)) {
      this._button(this._request.type === 'chain-response' ? 'PASSER LA PRIORITÉ' : 'ANNULER',
        'board-decision-cancel', () => this._replacing !== null ? this._replacePick(null) : this._finish(null));
    }
  }

  _markAmount(element, amount) {
    if (amount) this._setState(element, 'data-decision-order', String(amount));
    else {
      element.removeAttribute('data-decision-order');
      this._decorated.find(entry => entry.element === element)?.applied.set('data-decision-order', null);
    }
  }

  _showSequence({ values, status, amountFor }) {
    this._sequenceSelection = values;
    const mark = (element, amount, label) => {
      this._setState(element, 'aria-pressed', String(amount > 0));
      this._markAmount(element, amount);
      const detail = this._request.boardSequence === 'order' ? 'position' : 'retrait';
      this._setState(element, 'aria-label', amount ? `${label} · ${detail} ${amount}` : label);
    };
    for (const target of this._targets) {
      if (target.pile) {
        const count = target.choices.filter(choice => amountFor(choice.value) > 0).length;
        target.element.classList.toggle('board-decision-selected', count > 0);
        this._setState(target.element, 'aria-pressed', String(count > 0));
      } else {
        const amount = amountFor(target.value);
        target.element.classList.toggle('board-decision-selected', amount > 0);
        mark(target.element, amount, target.label);
      }
    }
    for (const { button, value, label } of this._pileButtons) mark(button, amountFor(value), label);
    this._status(status);
  }

  _pileLabel(group) {
    return `${group.pile} · ${group.choices.length}`;
  }

  _closeGroup() {
    const value = this._groupValue;
    this._groupValue = undefined;
    this._renderActions(this._planSnapshot);
    this._targets.find(target => target.value === value)?.element.focus?.({ preventScroll: true });
    if (!this._request.multiple && !this._stepSelection) this._promptForTarget();
  }

  _renderPile(group) {
    const strip = this.documentRef.createElement('div');
    const xyz = this._request.nativeKind === 'SELECT_CARD' && group.choices.every(c => c.materialNumber && c.name);
    strip.className = 'board-pile-cards' + (xyz ? ' board-xyz-options' : '');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', group.label);
    const filter = group.choices.length > 6 && this.documentRef.createElement('input');
    const summary = this.documentRef.createElement('span');
    summary.className = 'board-pile-name';
    summary.textContent = group.label;
    summary.setAttribute('role', 'status');
    this._actions.appendChild(summary);
    if (group.choices.length > 2) {
      const hint = this.documentRef.createElement('span');
      hint.className = 'board-pile-swipe';
      hint.textContent = xyz ? 'Autres Matériels ↓' : 'Glissez pour voir la suite ↔';
      this._actions.appendChild(hint);
    }
    if (filter) {
      filter.type = 'search';
      filter.placeholder = 'Filtrer par nom';
      filter.setAttribute('aria-label', 'Filtrer les choix de la zone');
      filter.addEventListener('input', () => {
        if (!this.host.contains(filter)) return;
        const needle = normalize(filter.value.trim());
        let count = 0;
        for (const { button, label } of this._pileButtons) {
          button.hidden = !normalize(label).includes(needle);
          if (!button.hidden) count++;
        }
        summary.textContent = needle ? `${group.pile} · ${count}/${group.choices.length}` : group.label;
        strip.scrollLeft = strip.scrollTop = 0;
      });
      this._actions.appendChild(filter);
    }
    this._actions.appendChild(strip);
    for (const choice of group.choices) {
      const { value, label, artId } = choice;
      const button = this._button('', 'board-pile-option', () => {
        if (this._request.multiple) this._toggle(value);
        else this._finish(value);
      }, strip);
      button.setAttribute('aria-label', label);
      const src = /^[1-9]\d{0,9}$/.test(artId) && this.cardImage?.(artId);
      if (src && src !== '/custom-card-back.png' && src !== '/cards/native-unknown.png') {
        const image = this.documentRef.createElement('img');
        image.alt = '';
        image.draggable = false;
        image.src = src;
        image.addEventListener('error', () => { image.hidden = true; }, { once: true });
        button.appendChild(image);
      } else if (choice.printCard) {
        const print = createCardPrint(choice.printCard, src, this.documentRef);
        if (print) {
          const frame = this.documentRef.createElement('span');
          frame.className = 'board-pile-print';
          frame.appendChild(print);
          button.appendChild(frame);
        }
      }
      const caption = this.documentRef.createElement('span');
      // The stack heading already gives the side and zone. Keep the full
      // native label on the button and use the public slot on small screens.
      caption.textContent = xyz ? choice.materialNumber + '. ' + choice.name : label;
      button.appendChild(caption);
      this._pileButtons.push({ button, label, value });
    }
  }

  _append(tag, className, text) {
    const element = this.documentRef.createElement(tag);
    element.className = className;
    element.textContent = text;
    this.host.appendChild(element);
    return element;
  }

  _button(label, className, action, parent = this._actions) {
    const button = this.documentRef.createElement('button');
    button.type = 'button';
    button.className = `btn ${className}`;
    button.textContent = label;
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (this.active && !button.hidden && !button.disabled && this.host.contains(button)) action();
    });
    parent.appendChild(button);
    return button;
  }

  _setState(element, name, value) {
    element.setAttribute(name, value);
    this._decorated.find(entry => entry.element === element)?.applied.set(name, value);
  }

  _decorateTarget(target) {
    const { element, label, pile, choices } = target;
    const chain = chainResponse(this._request);
    this._decorate(element, label, pile || (chain && choices?.length > 1));
    if (chain || this._mode === 'effect') {
      const badge = this._mode === 'effect' ? 'OUI'
        : choices?.length > 1 ? `${choices.length} EFFETS` : 'EFFET';
      this._setState(element, 'data-board-response', badge);
    }
  }

  _decorate(element, label, pile) {
    const attributes = new Map(TARGET_ATTRIBUTES.map(name => [name, element.getAttribute(name)]));
    element.classList.add('board-decision-target');
    element.setAttribute('data-board-decision-label', label);
    element.setAttribute('tabindex', '0');
    element.setAttribute('role', 'button');
    element.setAttribute('aria-label', label || 'Cible autorisée');
    if (pile) {
      element.removeAttribute('aria-haspopup');
      element.setAttribute('aria-expanded', String(this._targets.some(target =>
        target.element === element && target.value === this._groupValue)));
    }
    element.setAttribute('aria-disabled', 'false');
    element.setAttribute('aria-describedby', 'board-decision-title board-decision-status');
    this._decorated.push({ element, attributes,
      applied: new Map(TARGET_ATTRIBUTES.map(name => [name, element.getAttribute(name)])) });
  }

  _restoreTargets() {
    this._clearSelectionGuide?.();
    this._clearSelectionGuide = null;
    for (const { element, attributes, applied } of this._decorated) {
      element.classList.remove('board-decision-target', 'board-decision-selected', 'board-decision-unavailable');
      for (const [name, value] of attributes) {
        // A board render may have supplied a newer accessible label/state.
        // Remove only attributes still owned by this presentation layer.
        if (element.getAttribute(name) !== applied.get(name)) continue;
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
    }
    this._decorated = [];
  }

  _isBoardControl(element) { return Boolean(element?.closest?.(BOARD_CONTROLS)); }

  _inSecondaryDialog(element) {
    return Boolean(element?.closest?.('[role="dialog"][aria-modal="true"], .private-card-inspection'));
  }

  _stop(event) { event.preventDefault(); event.stopImmediatePropagation(); }

  _targetFor(event) {
    const direct = this._targets.find(target => target.element === event.target || target.element.contains?.(event.target));
    if (direct) return direct;
    // CSS 3D can flatten hit testing onto the board plane. Do not guess if two
    // projected targets overlap at the pointer position.
    if (event.type !== 'click' || !this._isBoardControl(event.target)
      || event.target.closest?.('button, input, select, textarea, a, .card-zone, .card-entity, [role="button"]')
      || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)
      || (event.clientX === 0 && event.clientY === 0)) return null;
    const hits = this._targets.filter(target => {
      const rect = target.element.getBoundingClientRect?.();
      return rect && event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
    });
    return hits.length === 1 ? hits[0] : null;
  }

  _click(event) {
    if (!this.active || this.host.contains(event.target) || this._inSecondaryDialog(event.target)) return;
    const target = this._targetFor(event);
    if (!target && !this._isBoardControl(event.target)) return;
    this._stop(event);
    if (target) this._choose(target);
    else if (effectQuestion(this._request)) this._focusQuestion(event.target);
    else if (this._mode === 'announcement') this._editor.refresh();
    else this._status('Sélectionnez une carte ou une zone éclairée, ou une action du bandeau.');
  }

  _focusQuestion(element) {
    // A pile or an Xyz host is only a shared address, never an individual
    // effect. Bring its question into focus without returning any value.
    if (this._planSnapshot.anchor?.contains(element)) {
      this._actions.querySelector('.board-effect-accept')?.focus();
    }
    this._promptForTarget();
  }

  _keydown(event) {
    if (!this.active || event.key === 'Tab' || this._inSecondaryDialog(event.target)) return;
    if (event.key === 'Escape') {
      this._stop(event);
      if (this._replacing !== null) this._replacePick(null);
      else if (this._groupValue !== undefined && this._request.type !== 'native-pile-actions') this._closeGroup();
      else if (effectQuestion(this._request)) this._status('Choisissez explicitement oui ou non.');
      else if (chainResponse(this._request) && this._request.required
        && this._planSnapshot.auxiliary.some(choice => choice.value === null)) {
        this._status('Choisissez un effet ou renoncez explicitement aux effets proposés.');
      } else if (!this._request.required) this._finish(null);
      else if (this._positionButtons?.length) this._promptForTarget();
      else if (this._mode === 'announcement') this._editor.refresh();
      else this._status('Ce choix est obligatoire. Sélectionnez une cible autorisée.');
      return;
    }
    if (this._positionButtons?.includes(event.target) && !event.altKey && !event.metaKey && !event.ctrlKey
      && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      this._stop(event);
      const items = this._positionButtons;
      const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
        : (items.indexOf(event.target) + step + items.length) % items.length;
      items[index].focus();
      return;
    }
    if (this._placementMap?.navigate(event, this._targets)
      || ((this._stepSelection || selectionKinds.has(this._request.nativeKind))
        && navigateBoardCards(event, this._targets))) {
      this._stop(event);
      return;
    }
    if (this.host.contains(event.target) || !this._isBoardControl(event.target)) return;
    if (this._hasHandChoice() && !event.ctrlKey && !event.metaKey && !event.altKey
      && ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(event.key)) {
      const current = this._targets.find(target => target.element === event.target);
      if (!current || !handTarget(current)) return;
      this._stop(event);
      if (event.key === 'ArrowUp') {
        if (this._confirm && !this._confirm.disabled) this._confirm.focus();
        return;
      }
      // Wire indices need not be in the same order as the visible hand.
      const hand = this._targets.filter(handTarget).sort((a, b) =>
        Number(a.element.dataset.handIndex) - Number(b.element.dataset.handIndex));
      const next = event.key === 'Home' ? hand[0] : event.key === 'End' ? hand.at(-1)
        : hand[hand.indexOf(current) + (event.key === 'ArrowLeft' ? -1 : 1)];
      next?.element.focus({ preventScroll: true });
      next?.element.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'instant' });
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      this._stop(event);
      const target = this._targetFor(event);
      if (target) this._choose(target);
      else if (effectQuestion(this._request)) this._focusQuestion(event.target);
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
      this._stop(event); // A position-change shortcut cannot consume a target.
      const target = this._targetFor(event);
      if (target && !target.pile && this._selected.has(target.value)
        && this.host.querySelector('.board-pick-swap') && !event.repeat) {
        this._replacePick(target.value === this._replacing ? null : target.value);
      }
    }
  }

  _choose(target) {
    if (!this._visible(target.element)) { this.refresh(); return; }
    if (this._mode === 'announcement') {
      // A redraw can replace the print without replacing its zone.
      const current = this._announcedPrint(target.element, this._request.choices);
      if (!current || current.value !== target.value) { this.refresh(); return; }
      this._editor.pick(current.value);
      return;
    }
    if (target.element.classList.contains('board-decision-unavailable')) {
      this._status(this._replacing !== null ? 'Remplacement impossible. Votre sélection est conservée.'
        : 'Cette carte ne permet pas de payer le coût avec votre sélection actuelle.');
      return;
    }
    if (this._placementMap && !target.pile && this._groupValue !== undefined) {
      this._groupValue = undefined;
      this._renderActions(this._planSnapshot);
    }
    if (target.pile || target.choices?.length > 1) {
      this._groupValue = target.value;
      if (this._request.xyzRoute) {
        this.host.scrollTop = 0;
        centerBoardTarget(this.documentRef.getElementById('parallax-container'), target.element, true);
      }
      this._renderActions(this._planSnapshot);
      (this._materialStack?.first() ?? this._actions.querySelector('button'))?.focus?.({ preventScroll: true });
      if (!this._request.multiple && !this._stepSelection) this._status(target.pile
        ? 'Choisissez une carte dans la zone.' : 'Choisissez l’action de cette carte.');
      return;
    }
    if (!this._request.multiple) { this._finish(target.value); return; }
    this._toggle(target.value);
  }

  _singlePreview() {
    return (this._placementMap || selectionKinds.has(this._request.nativeKind))
      && bounds(this._request).maximum === 1;
  }

  _replacePick(value) {
    const source = value ?? this._replacing;
    this._replacing = value;
    this._updateSelection();
    const button = this._pileButtons.find(item => item.value === source && !item.button.hidden)?.button;
    const target = this._targets.find(t => (t.choices ?? [t]).some(c => c.value === source));
    (button ?? target?.element)?.focus?.({ preventScroll: true });
  }

  _toggle(raw) {
    if (this._editor) { this._editor.pick(raw); return; }
    const value = String(raw);
    if (this._replacing !== null) {
      if (this._replacing === value) return this._replacePick(null);
      if (!this._replacements.has(value)) return;
      // Reverting a middle-rank edit must not remove the last material.
      this._swaps.push({ before: this._replacing, after: value });
      if (this._swaps.length > 32) this._swaps.shift();
      this._selected = new Set([...this._selected].map(id => id === this._replacing ? value : id));
      this._replacing = null;
    } else if (this._selected.has(value)) {
      this._swaps = [];
      this._selected.delete(value);
    } else if (this._singlePreview()) {
      // Only a preview. The engine receives the choice on explicit confirmation.
      if ((this._request.canAddToSelection && !this._request.canAddToSelection([], value))
        || !isBoardDecisionSelectionValid(this._request, [value])) {
        this._status('Cette carte ne convient pas. Votre choix précédent est conservé.');
        return;
      }
      this._selected = new Set([value]);
    } else if (this._request.canAddToSelection && !this._request.canAddToSelection([...this._selected], value)) {
      this._status('Cette carte ne permet pas de payer le coût avec votre sélection actuelle.');
      return;
    } else if (this._selected.size < bounds(this._request).maximum) {
      this._swaps = [];
      this._selected.add(value);
    } else { this._status(`Limite de sélection atteinte (${bounds(this._request).maximum}).`); return; }
    this._selectionChanged();
  }

  _updateSelection() {
    const values = [...this._selected];
    const { minimum, maximum } = bounds(this._request);
    // Ordinals only reflect the player's picks. Neither native response indices
    // nor the original order of the Deck may appear in the UI.
    const ranks = new Map(values.map((value, i) => [value, i + 1]));
    const canAdd = this._request.canAddToSelection;
    const weighted = this._request.nativeKind === 'SELECT_SUM' || this._request.nativeKind === 'SELECT_TRIBUTE';
    const valid = isBoardDecisionSelectionValid(this._request, values);
    const editing = this._replacing !== null;
    // Keep the actual picks untouched until a replacement is chosen. A
    // complete payment must remain complete, even when a smaller contribution
    // could be extended with another card. Check the original response order.
    const base = this._singlePreview() ? [] : values.filter(id => id !== this._replacing);
    const ready = new Set();
    const possible = new Set();
    const check = Boolean(canAdd) || editing;
    if (check) for (const { uid } of this._request.candidates) {
      const id = String(uid);
      if (ranks.has(id)) {
        if (!editing || id === this._replacing) possible.add(id);
        continue;
      }
      if (canAdd && !canAdd(base, id)) continue;
      const next = editing ? values.map(v => v === this._replacing ? id : v) : [...base, id];
      const complete = validKnownChoices(this._request, next);
      if (editing && !complete && Array.isArray(this._request.validSelections)
        && !this._request.validSelections.some(set => next.every(id => set.map(String).includes(id)))) continue;
      if (editing && !complete && (valid || next.length === maximum)) continue;
      possible.add(id);
      if (weighted && complete) ready.add(id);
    }
    this._replacements = editing ? possible : null;
    for (const target of this._targets) {
      const choices = target.choices || [target];
      const count = choices.filter(choice => ranks.has(String(choice.value))).length;
      const selected = count > 0;
      target.element.classList.toggle('board-decision-selected', selected);
      this._setState(target.element, 'aria-pressed', String(selected));
      const rank = ranks.get(String(target.value));
      let label = target.label;
      // Use only payment amounts exposed by the prompt. A monster's printed
      // Level can differ from its value for a particular cost.
      if (handTarget(target) && target.weights?.length) {
        this._setState(target.element, 'data-payment-value', target.weights.join(' ou '));
      }
      if (maximum > 1) {
        this._markAmount(target.element, target.pile ? count : rank);
        if (selected) label += target.pile ? ` · sélection de ${count}` : ` · choix ${rank}`;
      }
      if (check || selectionKinds.has(this._request.nativeKind)) {
        const unavailable = check && !choices.some(choice => possible.has(String(choice.value)));
        const completes = choices.some(choice => ready.has(String(choice.value)));
        if (weighted) this._setState(target.element, 'data-payment-ready', String(completes));
        if (completes) label += target.pile ? ' · contient un paiement possible' : ' · complète le coût';
        target.element.classList.toggle('board-decision-unavailable', unavailable);
        this._setState(target.element, 'aria-disabled', String(unavailable));
        if (unavailable) label += selected ? ' · choix conservé' : ' · combinaison impossible';
        if (editing && choices.some(choice => choice.value === this._replacing)) label += ' · annuler le remplacement';
      }
      this._setState(target.element, 'aria-label', label || 'Cible autorisée');
    }
    for (const { button, value, label } of this._pileButtons) {
      const rank = ranks.get(String(value));
      button.setAttribute('aria-pressed', String(Boolean(rank)));
      if (maximum > 1) {
        this._markAmount(button, rank);
        button.setAttribute('aria-label', rank ? `${label} · choix ${rank}` : label);
      }
      button.disabled = check && !possible.has(String(value));
      if (weighted) {
        const completes = ready.has(String(value));
        button.setAttribute('data-payment-ready', String(completes));
        if (completes) button.setAttribute('aria-label', label + ' · complète le coût');
        else if (maximum === 1) button.setAttribute('aria-label', label);
      }
    }
    if (this._undo) {
      this._undo.disabled = !values.length;
      this._undo.textContent = editing ? '↶ ANNULER LE REMPLACEMENT'
        : this._swaps.length ? `↶ RÉTABLIR LE CHOIX ${ranks.get(this._swaps.at(-1).after)}`
        : values.length ? `↶ RETIRER LE CHOIX ${values.length}` : '↶ RETIRER';
      this._undo.title = this._undo.textContent.slice(2);
      this._undo.setAttribute('aria-label', this._undo.title);
    }
    this._confirm.disabled = editing || !valid;
    const pile = this._groupValue === undefined ? null : this._targets.find(t => t.value === this._groupValue);
    if (pile && this._request.nativeKind === 'SELECT_CARD' && pile.choices.every(c => c.materialNumber)) {
      this._materialStack ??= showMaterialStack({
        host: this.host, pile, buttons: this._pileButtons, confirm: this._confirm, route: this._request.xyzRoute
      });
      this._materialStack?.update(pile.element, ranks);
    }
    this._placementMap?.update(this._selected);
    this._clearSelectionGuide?.();
    this._clearSelectionGuide = null;
    if ((this._placementMap || selectionKinds.has(this._request.nativeKind)) && this._groupValue === undefined) {
      const routes = this._request.xyzRoutes;
      const route = routes && values.length === 1
        ? routes[this._request.candidates.findIndex(c => c.uid === values[0])] : null;
      this._clearSelectionGuide = showBoardSelection({ host: this.host, targets: this._targets,
        placement: Boolean(this._placementMap), selected: this._selected, confirm: this._confirm, labelFor: slotLabel,
        route, finishTransfer: !!route && this._request.confirmLabel === 'TRANSFÉRER' });
    }
    const verb = this._request.confirmLabel || 'CONFIRMER';
    this._confirm.textContent = weighted
      ? `${verb} · ${values.length} CARTE${values.length > 1 ? 'S' : ''}`
      : `${verb} (${values.length}/${maximum})`;
    let example;
    if (this._selectionStrip) {
      const choices = new Map(this._targets.flatMap(target => target.choices ?? [target])
        .map(item => [String(item.value), item]));
      const picks = values.map(value => choices.get(value));
      const examples = weighted && valid && !editing && picks.length >= 2 ? boardPaymentExamples(this._request, picks) : [];
      if (examples.length) {
        this._exampleIndex %= examples.length;
        example = examples[this._exampleIndex];
      }
      if (this._nextExample) {
        this._nextExample.hidden = examples.length < 2;
        if (!this._nextExample.hidden) {
          this._nextExample.textContent = `Autre calcul · ${this._exampleIndex + 1}/${examples.length} ›`;
          this._nextExample.setAttribute('aria-label', `Voir une autre répartition des valeurs. Exemple ${this._exampleIndex + 1} sur ${examples.length}.`);
        }
      }
      this._showPicks(picks, example);
    }
    if (editing) {
      const rank = ranks.get(this._replacing);
      const n = possible.size - 1;
      this._status(n ? `Remplacer le choix ${rank} · ${n} carte${n > 1 ? 's disponibles' : ' disponible'}. ↶ pour annuler.`
        : `Aucun remplacement pour le choix ${rank}. ↶ pour le conserver.`);
      return;
    }
    if (this.host.classList.contains('board-discard-open')) {
      this._showDiscards(values, minimum);
      return;
    }
    if (this._placementMap && maximum === 1) {
      const current = this._request.candidates.find(c => String(c.uid) === values[0]);
      this._status(this._groupValue !== undefined && !current ? 'Choisissez un camp pour la zone partagée.'
        : current ? current.label + ' · Confirmez ou changez de zone.' : 'Touchez une zone éclairée ou son numéro.');
      return;
    }
    const summary = typeof this._request.selectionSummary === 'function'
      ? this._request.selectionSummary(values) : '';
    if (selectionKinds.has(this._request.nativeKind) && maximum === 1 && values.length && !this._confirm.disabled) {
      this._status((summary ? summary + ' ' : '') + 'Confirmez ou touchez une autre carte.');
      return;
    }
    if (example) {
      const label = example.multiple ? 'Exemple · ' : '';
      const note = example.required ? ' (obligatoires entre parenthèses)' : '';
      this._status(label + example.expression + note + ' · Coût atteint.');
      return;
    }
    if (weighted && summary) {
      const hint = ready.size ? ` ✓ ${ready.size} carte${ready.size > 1 ? 's complètent' : ' complète'} le coût.` : '';
      this._status(summary + (this._confirm.disabled ? hint : ' Coût atteint.'));
      return;
    }
    const filtered = canAdd && possible.size < this._request.candidates.length;
    const needed = minimum - values.length;
    const remaining = needed > 0 ? ` Encore ${needed} choix au minimum.` : '';
    this._status(`Sélection · ${values.length} sur ${maximum}.${remaining}${summary ? ` ${summary}` : ''}`
      + (filtered ? ' Les cartes grisées ne conviennent pas.' : ''));
  }

  _showDiscards(values, minimum) {
    const handSize = this.documentRef.querySelectorAll('#player-hand .card-entity').length;
    const needed = minimum - values.length;
    const message = needed > 0 ? `Encore ${needed} choix.`
      : this._confirm.disabled ? 'Vérifiez votre choix.' : 'Confirmez la défausse.';
    const projected = values.length ? `${handSize} → ${handSize - values.length}`
      : `${handSize} carte${handSize > 1 ? 's' : ''}`;
    this._status(`Main · ${projected} · ${message}`);
  }

  // Each toggle is a fresh native decision. Never reconstruct materials from
  // the previous click or infer confirmation from the advertised maximum.
  _showStep() {
    const picks = [];
    for (const target of this._targets) {
      const selected = (target.choices ?? [target]).filter(item => item.selected);
      picks.push(...selected);
      target.element.classList.toggle('board-decision-selected', selected.length > 0);
      this._setState(target.element, 'aria-pressed', String(selected.length > 0));
      if (target.pile) this._markAmount(target.element, selected.length);
    }
    for (const { button, value } of this._pileButtons) {
      button.setAttribute('aria-pressed', String(picks.some(item => item.value === value)));
    }
    this._showPicks(picks);
    this._status(this._confirm ? 'Confirmez ou ajustez la sélection.'
      : picks.length ? 'Touchez un choix pour le retirer.' : 'Touchez une carte éclairée pour l’ajouter.');
  }

  _showPicks(picks, example) {
    const strip = this._selectionStrip;
    const discard = this.host.classList.contains('board-discard-open');
    const editable = !discard && selectionKinds.has(this._request.nativeKind)
      && bounds(this._request).maximum > 1 && picks.length < this._request.candidates.length;
    const compact = !discard && selectionKinds.has(this._request.nativeKind)
      && picks.length >= 3 && picks.every(target => !target.pile);
    strip.classList.toggle('board-picks-compact', compact);
    strip.classList.toggle('board-picks-grid', compact && picks.length >= 4 && picks.length <= 6);
    strip.hidden = !picks.length;
    strip.replaceChildren();
    for (const [index, target] of picks.entries()) {
      // Reuse only the public label supplied with the decision. Never read
      // card metadata or look up an opaque SELECT_CARD response as a uid.
      const row = editable ? strip.appendChild(this.documentRef.createElement('div')) : strip;
      if (editable) row.className = 'board-pick-row';
      const button = this._button('', 'board-pick' + (discard ? ' board-discard-pick' : ''), () => {
        if (!this._visible(target.element)) { this.refresh(); return; }
        if (this._stepSelection) { this._finish(target.value); return; }
        this._toggle(target.value);
        const active = this._pileButtons.find(item => item.value === target.value && !item.button.hidden);
        (active?.button ?? target.element).focus();
      }, row);
      if (target.materialNumber && !editable) button.classList.add('board-xyz-pick');
      button.disabled = this._replacing !== null;
      button.setAttribute('aria-label', this._stepSelection ? target.label : `Retirer le choix ${index + 1} · ${target.label}`);
      button.title = button.getAttribute('aria-label');
      const amount = example?.amounts[index];
      if (amount !== undefined) {
        button.setAttribute('data-payment-example', String(amount));
        button.setAttribute('aria-label', button.title + ' · ' + (example.multiple ? 'exemple ' : 'valeur ') + amount);
      }
      const caption = this.documentRef.createElement('span');
      const prefix = this._stepSelection ? '' : `${index + 1}. `;
      caption.textContent = prefix + (target.name || target.label);
      button.appendChild(caption);
      const slot = this.documentRef.createElement('span');
      const source = slotLabel(target);
      slot.textContent = `${source} ×`.trim();
      if (compact) {
        const location = source.replace('Adv. ', 'A·');
        const detail = amount === undefined ? target.weights?.join('/') : String(amount);
        button.setAttribute('data-pick-rank', String(index + 1));
        button.setAttribute('data-pick-slot', detail ? `${location}·${detail}` : location);
        button.title = button.getAttribute('aria-label');
      }
      button.appendChild(slot);
      if (editable) {
        const active = this._replacing === target.value;
        const swap = this._button(active ? '↶' : '⇄', 'board-pick-swap',
          () => this._replacePick(active ? null : target.value), row);
        swap.setAttribute('aria-pressed', String(active));
        if (!target.pile) swap.setAttribute('aria-keyshortcuts', 'R');
        swap.title = (active ? 'Annuler le remplacement' : 'Remplacer le choix ' + (index + 1)) + ' · ' + target.label;
        swap.setAttribute('aria-label', swap.title);
      }
    }
    const rank = this._replacing ?? this._swaps.at(-1)?.after;
    if (rank != null) {
      const index = picks.findIndex(item => item.value === rank);
      strip.children[index]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } else {
      strip.scrollLeft = strip.scrollWidth;
      strip.scrollTop = strip.scrollHeight;
    }
  }

  _status(message) {
    if (this._statusElement) this._statusElement.textContent = message;
    this.announce?.(message);
  }

  // A position prompt does not identify a card. Only reuse the player's
  // explicit placement if the very next core prompt asks for orientation.
  _nextPrompt(placement) {
    const stamp = this.promptStamp?.();
    return Number.isSafeInteger(placement.serial) && stamp?.duel === placement.duel
      && stamp?.serial === placement.serial + 1;
  }

  _removePositionPreview() {
    this._previewZone?.removeAttribute('data-position-preview');
    this._previewZone = null;
  }

  _previewPosition(button) {
    if (!this._positionButtons?.includes(button) || !this.host.contains(button)) return;
    this._removePositionPreview();
    const placement = this._positionZones.get(this._request);
    if (!placement || !this._nextPrompt(placement)) return;
    const zone = this.documentRef.querySelector(placement.selector);
    if (!this._visible(zone) || zone.querySelector('.card-entity, .monster-hologram-entity')) return;
    zone.setAttribute('data-position-preview', button.dataset.stance);
    this._previewZone = zone;
  }

  _finish(value) {
    let placement = null;
    if (this._request.nativeKind === 'SELECT_PLACE' && Array.isArray(value) && value.length === 1) {
      const ref = this._request.candidates.find(item => String(item.uid) === value[0])?.boardRef;
      const selector = nativeBoardTargetSelector(ref);
      if (selector && ref.side === 'player' && ['monster', 'extra-monster'].includes(ref.zoneType)) {
        placement = { selector, ...this.promptStamp?.() };
      }
    }
    this.clear();
    this._lastPlacement = placement;
    this.onFinish?.(value);
  }
}

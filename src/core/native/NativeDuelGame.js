import { keepNativeHandTrap, reserveNativeResponse } from './NativeDisruptionStrategy.js';
import { preserveMultipleAttacks, chooseBattleCommand, chooseBattleTarget, continueNativeAttack, nativeAttackDefenses } from './NativeBattleStrategy.js';
import { CardState } from '../CardState.js';
import { FieldState } from '../FieldState.js';
import { MatchEngine } from '../MatchEngine.js';
import { validateCustomDeck } from '../../ui/DeckBuilderRules.js';
import { NATIVE_TCG_DUEL_FLAGS } from './NativeTCGRuleProfile.js';
import { MAX_DUEL_RESPONSES, deckCodes, encodeReplay, orderedReplayMain, replayChecksum,
  replayRevision, verifyReplay } from './NativeDuelReplay.js';
import { createChainCheckpointTracker, sameChainTransition, decisionCheckpoint, matchesDecision, validDecisionCheckpoint } from './NativeDecisionCheckpoint.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { createNativeCardPresentationTemplate, isSupportedNativeCatalogueCard,
  getNativeCardCopyIdentity, isPublicNativeDeclaration } from './NativeCardCatalogue.js';
import { resolveNativeDuelPrompt, validateNativeDuelResponse } from './NativeDuelDecisions.js';
import { createFieldTargetTracker, fieldProtectionState } from './NativeFieldProtection.js';
import { createNativeVisualContext, nativeLocationToCardRef, translateNativeVisualEvents } from './NativeDuelVisualEvents.js';
import { nativeCardKind, nativeCardTypeLabel, nativeRaceName, nativeAttributeName } from './NativeCardCharacteristics.js';
import { nativeEffectStringReference } from '../../ui/NativeDuelPresentationModel.js';
import { createNativePublicRevealPolicy } from './NativePublicRevealPolicy.js';
import { createTcgFormatPolicy } from '../tcg/TcgCardLegality.js';
import { createNativeBattleLifecycle, observeNativeBattleLifecycle,
  nativeVictoryPresentation } from './NativeBattleLifecycle.js';
import { collectNativeExodiaPublicConfirmations } from './NativeExodiaRevealPolicy.js';
import { getNativeCardReferenceArt } from './NativeCardReferenceArt.js';

const SIDES = ['player', 'opponent'];
const frozen = values => Object.freeze(values);
const freezeNested = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const entry of Object.values(value)) freezeNested(entry);
  return Object.freeze(value);
};
// Copy the printed data before freezing it. In particular, the CDB's string
// tables and the local templates are shared with other Duels and the editor.
function printedSnapshot(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return frozen(value.map(printedSnapshot));
  const copy = { ...value };
  for (const key of Object.keys(copy)) copy[key] = printedSnapshot(copy[key]);
  return frozen(copy);
}
// Native queries contain numbers, BigInts, flags, nested references and
// arrays. Compare all fields, including any added by a later core version.
function sameQuery(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (!Object.hasOwn(b, key) || !sameQuery(a[key], b[key])) return false;
  }
  return true;
}
export { NATIVE_TCG_DUEL_FLAGS } from './NativeTCGRuleProfile.js';

function secureShuffleWords() {
  const words = new Uint32Array(128);
  let cursor = words.length;
  return () => {
    if (cursor === words.length) {
      globalThis.crypto.getRandomValues(words);
      cursor = 0;
    }
    return words[cursor++];
  };
}

/** The core expects an initially shuffled Main Deck from its client. Each
 * bounded sample rejects the incomplete Uint32 interval to avoid modulo bias.
 * The optional word source exists for deterministic tests; production uses
 * cryptographic randomness. Subsequent duel shuffles belong entirely to Lua/core.
 */
export function shuffleNativeMainDeck(cards, randomUint32 = secureShuffleWords()) {
  if (!Array.isArray(cards)) throw new TypeError('Main Deck must be an array');
  if (typeof randomUint32 !== 'function') throw new TypeError('Shuffle word source must be a function');
  const result = [...cards];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const range = index + 1;
    const limit = 0x100000000 - (0x100000000 % range);
    let word;
    do {
      word = randomUint32();
      if (!Number.isInteger(word) || word < 0 || word > 0xffffffff) {
        throw new TypeError('Shuffle word source must return a Uint32');
      }
    } while (word >= limit);
    const chosen = word % range;
    [result[index], result[chosen]] = [result[chosen], result[index]];
  }
  return result;
}
const slotKey = card => `${card.controller}:${card.location}:${card.sequence}:${card.overlay_sequence ?? '-'}`;
const lookup = (map, code) => map?.get?.(Number(code)) ?? map?.get?.(String(code));
const mainZoneIndex = index => (Number.isInteger(index) && index >= 0 && index < 5)
  || (typeof index === 'string' && /^[0-4]$/.test(index));
// The core lists a Special Summon once per registered procedure, but the
// command selects only the card. SpecialSummonRule asks SELECT_OPTION for
// actual alternatives afterwards. Keep the first wire index of each copy.
function specialSummonEntries(references) {
  const seen = new Set();
  return references.flatMap((ref, index) => {
    const key = slotKey(ref);
    if (seen.has(key)) return [];
    seen.add(key);
    return [[index, ref]];
  });
}
// proc_pendulum.lua and the individual scale activations use system string
// 1160. A monster can independently have a costly ignition effect in hand.
const scaleActivation = ref => ref.description === 1160n || ref.description === 1160;

/** CardState-compatible presentation. Every dynamic value comes from a query. */
class NativeCardProjection extends CardState {
  getAtk() { return this.currentAtk; }
  getDef() { return this.isLinkMonster ? null : this.currentDef; }
  getLevel() { return this.currentLevel; }
  getRank() { return this.rank; }
  getName(locale = 'en') { return locale === 'en' ? this.name_en || this.name : this.name; }
}

/**
 * UI façade for the authoritative WASM/Lua duel. It never invokes the JavaScript
 * effect, summon, battle, phase or continuous-rule engines. Cards and zones are
 * immutable render projections; commands answer an action offered by the core.
 */
export class NativeDuelGame {
  constructor(callbacks = {}, options = {}) {
    this.options = { ...callbacks.options, ...options };
    this.callbacks = {
      onStateChange() {}, onLog() {}, onAnimation() {}, onGameOver() {},
      onDecision() {}, ...callbacks
    };
    this.engine = 'ocgcore-wasm';
    this.rulesMode = this.options.rulesMode || 'strict';
    this.aiDifficulty = this.options.aiDifficulty || 'normal';
    this.match = options.match || new MatchEngine(options.matchOptions);
    this.runtime = null;
    this._duelGeneration = 0;
    this._pumpPromise = null;
    this.reset();
    // This compatibility reader delegates to the native command list, rather
    // than recreating prohibitions from card names or text.
    this.defense = frozen({ isActionProhibited: (side, action, card) => {
      const available = this.getAvailableActions(side);
      if (action === 'ACTIVATE_EFFECT') return !this._activationCandidates(side)
        .some(candidate => this._matchesCard(candidate, card));
      if (action === 'SPECIAL_SUMMON') return !available.specialSummonCardUids.includes(card?.uid);
      if (action === 'NORMAL_SUMMON') return !available.normalSummonCardUids.includes(card?.uid);
      return true;
    } });
  }

  reset() {
    this.runtime?.close();
    this.runtime = null;
    this._duelGeneration += 1;
    this._pumpPromise = null;
    this._metadata = new Map();
    this._printedMetadata = new Map();
    this._cardsByRef = new Map();
    this._visualContext = null;
    this._slotIds = new Map();
    this._nextCardId = 0;
    this._annotations = new Map();
    this._fieldActivations = new Map();
    this._fieldTargets = createFieldTargetTracker();
    this._fieldActivationSequence = 0;
    this._disabledFieldMask = 0;
    this._statusFlags = new Map();
    this._resolvingLink = null;
    this._chainStatus = 'idle';
    this._chainCheckpoint = createChainCheckpointTracker();
    this._intent = null;
    this._summonProcedure = null;
    this._prompt = null;
    this._promptSerial = 0;
    this._record = this._replay = null;
    this.pendingNativeDecision = null;
    this._aiActionCount = 0;
    this._aiAttacker = null;
    this._battlePair = null;
    this._duelEnded = false;
    this._gameOverNotified = false;
    this.nativeError = null;
    this.winner = null;
    this.endReason = null;
    this.currentTurn = 'player';
    this.currentPhase = 'draw';
    this.turnCount = 0;
    this.startingPlayerId = 'player';
    this.playerController = 0;
    this.playerLP = this.opponentLP = 8000;
    this.isResolvingAction = false;
    this.isResolvingEffect = false;
    this.pendingSummon = this.pendingExtraSummon = null;
    this.isDiscarding = false;
    this.normalSummonedThisTurn = false;
    this.attackedMonsters = new Set();
    this._nativeBattleLifecycle = createNativeBattleLifecycle();
    this.nativeBattleStep = null;
    for (const side of SIDES) {
      this[`${side}Deck`] = frozen([]);
      this[`${side}Hand`] = frozen([]);
      this[`${side}ExtraDeck`] = frozen([]);
    }
    this.field = this._freezeField(new FieldState());
    this.chain = frozen({ chainStatus: 'idle', links: frozen([]) });
  }

  setRulesMode(mode) {
    if (!['strict', 'native', 'sandbox'].includes(mode) || this.runtime?.started) return false;
    this.rulesMode = mode;
    return true;
  }
  setAIDifficulty(level) {
    if (!['easy', 'normal', 'hard'].includes(level)) return false;
    this.aiDifficulty = level;
    return true;
  }
  sideForPlayer(controller) { return controller === this.playerController ? 'player' : 'opponent'; }
  controllerForSide(side) { return side === 'player' ? this.playerController : 1 - this.playerController; }
  isDuelGenerationCurrent(generation) {
    if (generation !== this._duelGeneration || this._duelEnded) return false;
    if (this.options.isSessionCurrent && this.options.isSessionCurrent() !== true) return false;
    return generation === this._duelGeneration && !this._duelEnded;
  }
  _respondIfCurrent(response, generation = this._duelGeneration, runtime = this.runtime) {
    if (!runtime || runtime !== this.runtime || !this.isDuelGenerationCurrent(generation) || runtime.closed
      || !this._prompt || runtime.pendingPrompt !== this._prompt) return false;
    const { OcgResponseType: R, SelectIdleCMDAction: I } = runtime.constants;
    const reposition = response.type === R.SELECT_IDLECMD && response.action === I.SELECT_POS_CHANGE
      ? this._prompt?.pos_changes?.[response.index] : null;
    const confirmed = this._record && !this._replay && this._decisionCheckpoint(true);
    // Overlay Eater chooses an opposing material before requesting its
    // destination. Remember only the public host of the accepted answer,
    // including while replaying. No material index or card identity survives.
    const link = this._visualContext?.resolvingLink;
    const hint = runtime.selectionHint;
    const material = link?.loc.code === 81816475 && link.card && !link.negated
      && response.type === R.SELECT_CARD && response.indicies?.length === 1
      && hint?.player === this.playerController && Number(hint.id) === 81816475 * 2 ** 20 + 2
      ? this._prompt.selects?.[response.indicies[0]] : null;
    runtime.respond(response);
    if (material?.location === 4 && material.controller !== this.playerController
      && Number.isInteger(material.overlay_sequence) && material.overlay_sequence >= 0) {
      const host = nativeLocationToCardRef({controller:material.controller, location:4,
        sequence:material.sequence}, this.playerController);
      if (host) link.transferOrigin = host;
    }
    if (this._record) {
      if (this._record.steps.length === MAX_DUEL_RESPONSES) {
        this._record = null;
        this.callbacks.onCheckpoint?.(null);
      } else {
        this._record.steps.push([this._record.trace, structuredClone(response)]);
        // The native response is now queued. Preserve it even if the page
        // closes before the next advance (including costs and targets).
        if (confirmed) this._checkpoint(confirmed);
      }
    }
    // POS_CHANGE also fires for effects and combat reveals. Only the accepted
    // manual command uses the regular change of battle position for this turn.
    if (reposition) {
      const key = slotKey(reposition);
      this._annotations.set(key, { ...this._annotations.get(key), hasChangedPositionThisTurn: true });
    }
    return true;
  }
  log(message, type = 'system') { this.callbacks.onLog(message, type); }
  stateChanged() { this.callbacks.onStateChange(this); }
  get playerMonsters() { return this.field.playerMonsterZones; }
  get opponentMonsters() { return this.field.opponentMonsterZones; }
  get playerSpells() { return this.field.playerSpellZones; }
  get opponentSpells() { return this.field.opponentSpellZones; }
  get playerGraveyard() { return this.field.playerGraveyard; }
  get opponentGraveyard() { return this.field.opponentGraveyard; }
  get playerBanished() { return this.field.playerBanished; }
  get opponentBanished() { return this.field.opponentBanished; }
  get playerFaceUpExtraDeck() { return this.field.playerFaceUpExtraDeck; }
  get opponentFaceUpExtraDeck() { return this.field.opponentFaceUpExtraDeck; }
  get extraMonsterZones() { return this.field.extraMonsterZones; }
  get playerFieldSpell() { return this.field.playerFieldSpellZone; }
  get opponentFieldSpell() { return this.field.opponentFieldSpellZone; }

  validateDeckForCurrentMode(mainDeck, extraDeck = []) {
    if (this.options.validateDeck) return this.options.validateDeck({ mainDeck, extraDeck }, this.rulesMode);
    if (this.rulesMode === 'sandbox') return { valid: mainDeck.length > 0, issues: [] };
    if (this.rulesMode === 'native') {
      const resources = this.resources || this.options.nativeResources || this.options.resources;
      if (!resources) return { valid: false, issues: [{ code: 'NATIVE_RESOURCES_NOT_LOADED',
        message: 'Chargez les données du moteur natif avant de valider le Deck.' }] };
      return validateCustomDeck({ mainDeck, extraDeck, sideDeck: [] }, 'native', {
        native: true, format: 'TCG',
        isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(resources, card, section),
        getCopyIdentity: card => getNativeCardCopyIdentity(resources, card)
      });
    }
    const resources = this.resources || this.options.nativeResources || this.options.resources;
    return validateCustomDeck({ mainDeck, extraDeck, sideDeck: [] }, 'strict', {
      native: true, format: 'TCG', ...(resources ? createTcgFormatPolicy(resources) : {}),
      ...(resources ? { isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(resources, card, section) } : {})
    });
  }

  async initDecks(playerDeck, opponentDeck, playerExtra = [], opponentExtra = [], duelOptions = {}) {
    this.reset();
    const generation = this._duelGeneration;
    this.isResolvingAction = true;
    const mainDecks = [playerDeck, opponentDeck];
    const extras = [playerExtra, opponentExtra];
    if (mainDecks.some(deck => !Array.isArray(deck) || deck.length === 0)) {
      this.isResolvingAction = false;
      return this._invalidDeck(['Le Main Deck ne peut pas être vide.']);
    }
    try {
      const resources = this.options.nativeResources || this.options.resources
        || await (await import('./NativeCardData.js')).loadNativeCardResources();
      if (!this.isDuelGenerationCurrent(generation)) return false;
      this.resources = resources;
      const issues = [];
      for (let index = 0; index < 2; index += 1) {
        const validation = this.validateDeckForCurrentMode(mainDecks[index], extras[index] || []);
        issues.push(...validation.issues.map(issue => `${SIDES[index]} : ${issue.message || validation.message || issue.code}`));
      }
      if (issues.length) {
        this.isResolvingAction = false;
        return this._invalidDeck(issues);
      }
      this.startingPlayerId = duelOptions.startingPlayer === 'opponent' ? 'opponent' : 'player';
      this.playerController = this.startingPlayerId === 'opponent' ? 1 : 0;
      this.currentTurn = this.startingPlayerId;
      for (const deck of [...mainDecks, ...extras]) {
        for (const card of deck || []) {
          const code = this._canonicalCode(Number(card.id ?? card.code));
          const trusted = createNativeCardPresentationTemplate(resources, code);
          if (trusted) this._metadata.set(code, trusted);
        }
      }
      const replay = duelOptions.replay;
      if (replay) {
        verifyReplay(replay, resources, this.startingPlayerId, mainDecks, extras);
        if (!validDecisionCheckpoint(replay)) throw new Error('Choix enregistré incompatible.');
      }
      const teams = duelOptions.teams || this.options.teams || [];
      const runtime = await (this.options.createRuntime || createNativeDuelRuntime)({
        ...this.options.runtimeOptions, cards: resources.cards, scripts: resources.scripts,
        canonicalCodeToSource: resources.canonicalCodeToSource,
        sourceCodeToCanonical: resources.sourceCodeToCanonical,
        flags: duelOptions.flags ?? this.options.flags ?? NATIVE_TCG_DUEL_FLAGS,
        seed: replay?.seed ?? duelOptions.seed ?? this.options.seed,
        team1: teams[0] || this.options.team1,
        team2: teams[1] || this.options.team2
      });
      if (!this.isDuelGenerationCurrent(generation)) { runtime.close(); return false; }
      this.runtime = runtime;
      const { OcgLocation: L, OcgPosition: P } = runtime.constants;
      const injections = [];
      if (replay || this.callbacks.onCheckpoint) {
        this._replay = replay;
        this._record = { revision: replayRevision(resources), seed: runtime.seed,
          startingPlayer: this.startingPlayerId, main: mainDecks.map(deckCodes), extra: extras.map(deckCodes),
          shuffled: [], steps: [], trace: undefined };
      }
      const initialShuffleRandomUint32 = this.options.initialShuffleRandomUint32 || secureShuffleWords();
      for (let index = 0; index < 2; index += 1) {
        const controller = this.controllerForSide(SIDES[index]);
        const shuffledMainDeck = replay ? orderedReplayMain(mainDecks[index], replay.shuffled[index])
          : shuffleNativeMainDeck(mainDecks[index], initialShuffleRandomUint32);
        if (this._record) this._record.shuffled.push(deckCodes(shuffledMainDeck));
        for (const [deck, location] of [[shuffledMainDeck, L.DECK], [extras[index] || [], L.EXTRA]]) {
          for (const card of deck) injections.push({
            code: Number(card.id ?? card.code), controller, team: controller,
            location, sequence: 0, position: P.FACEDOWN_DEFENSE
          });
        }
      }
      await runtime.addCards(injections);
      if (generation !== this._duelGeneration || runtime.closed) return false;
      this.playerLP = Number(teams[this.playerController]?.startingLP ?? 8000);
      this.opponentLP = Number(teams[1 - this.playerController]?.startingLP ?? 8000);
      this._visualContext = createNativeVisualContext({
        playerController: this.playerController,
        isPublicReveal: createNativePublicRevealPolicy(this.resources, { scriptReader: runtime.options.scriptReader }),
        lifePoints: this.playerController === 0 ? [this.playerLP, this.opponentLP] : [this.opponentLP, this.playerLP],
        getCardMetadata: code => this._getMetadata(code),
        getCardAt: reference => this._resolveCard(reference),
        isActiveField: reference => {
          const card = this._resolveCard(reference);
          return card?.active === true && card.nativeCode === Number(reference.code);
        },
        getPublicSummonType: reference => this._annotations.get(slotKey(reference))?.summonType,
        queryCard: reference => runtime.queryCard({ ...reference,
          location: reference.overlay_sequence == null ? reference.location : reference.location | L.OVERLAY,
          overlaySequence: reference.overlaySequence ?? reference.overlay_sequence ?? 0,
          flags: reference.flags ?? this._queryFlags() }),
        getLifePoints: controller => this[`${this.sideForPlayer(controller)}LP`]
      });
      this.isResolvingAction = false;
      this._synchronize();
      return true;
    } catch (error) {
      if (generation === this._duelGeneration) this._fail(error);
      return false;
    }
  }

  async startDuel(...args) { return await this.initDecks(...args) && await this.start(); }
  async start() {
    const generation = this._duelGeneration;
    const runtime = this.runtime;
    if (!runtime || runtime.started || !this.isDuelGenerationCurrent(generation)) return false;
    try {
      await runtime.start();
      if (!this.isDuelGenerationCurrent(generation) || runtime !== this.runtime || runtime.closed) return false;
      if (!this._replay) {
        this.callbacks.onDuelStarted?.();
        if (!this.isDuelGenerationCurrent(generation)) return false;
        this.log('Le duel commence !', 'duel-start');
      }
      return await this._pump();
    } catch (error) {
      if (this.isDuelGenerationCurrent(generation)) this._fail(error);
      return false;
    }
  }

  _invalidDeck(issues) {
    this.log(`Deck refusé : ${issues.join(' | ')}`, 'danger');
    this.callbacks.onAnimation({ type: 'deck-invalid', issues });
    this.stateChanged();
    return false;
  }
  _fail(error) {
    this.nativeError = error;
    if (this._replay) { this.runtime?.close(); return; }
    this.isResolvingAction = this.isResolvingEffect = false;
    this.log(`Le moteur natif est arrêté : ${error.message}`, 'danger');
    this.stateChanged();
  }
  _canonicalCode(code) { return lookup(this.resources?.sourceCodeToCanonical, code) ?? Number(code); }
  _getMetadata(code) {
    const cached = this._printedMetadata.get(code);
    if (cached) return cached;
    const canonical = this._canonicalCode(code);
    const database = lookup(this.resources?.metadata, canonical) || lookup(this.resources?.metadata, code) || {};
    const data = lookup(this.resources?.cards, code) || {};
    const template = createNativeCardPresentationTemplate(this.resources, canonical) || {};
    const referenceArt = getNativeCardReferenceArt(canonical);
    const metadata = printedSnapshot({ ...template, ...database, card_type: nativeCardKind(data.type) || 'monster',
      type: this.runtime ? this._printedType(data.type || 0) : '',
      race: this.runtime ? nativeRaceName(data.race) : '',
      ...this._metadata.get(canonical), id: canonical,
      ...(referenceArt ? { image_url: referenceArt.full.assetPath,
        image_url_cropped: referenceArt.cropped.assetPath } : {}) });
    // Key by the physical source code. A copied name uses a separate lookup
    // and must never replace the printed card's own illustration or text.
    if (this.runtime) this._printedMetadata.set(code, metadata);
    return metadata;
  }
  _queryFlags() {
    return Object.values(this.runtime.constants.OcgQueryFlags).reduce((mask, flag) => mask | flag, 0);
  }
  _statusFlag(name) {
    if (this._statusFlags.has(name)) return this._statusFlags.get(name);
    const script = this.resources?.scripts?.get('constant.lua') || '';
    const value = script.match(new RegExp(`\\bSTATUS_${name}\\s*=\\s*(0x[\\da-fA-F]+|\\d+)`))?.[1];
    const mask = value ? Number(value) : 0;
    this._statusFlags.set(name, mask);
    return mask;
  }
  _printedType(type) {
    return nativeCardTypeLabel(type);
  }

  _identityFor(previous, code) {
    if (previous?.code === code) return previous;
    const identity = { code, uid: `native_${this._duelGeneration}_${++this._nextCardId}` };
    // A hidden shuffle can disclose the new location of a material stack
    // without disclosing the host. Give the host a fresh identity.
    if (previous?.materials && !previous.uid) identity.materials = previous.materials;
    return identity;
  }

  // field::reset_sequence closes gaps in a pile, unlike a Monster or
  // Spell/Trap Zone. Each MOVE is relative to the state after the last one.
  // Shift only the existing identities, without looking up any card codes.
  _shiftPile(ref, delta) {
    const L = this.runtime.constants.OcgLocation;
    if (![L.HAND, L.EXTRA, L.GRAVE, L.REMOVED, L.DECK].includes(ref.location)) return;
    const { controller, location } = ref;
    const prefix = `${controller}:${location}:`;
    const moved = [];
    for (const [key, identity] of this._slotIds) {
      if (!key.startsWith(prefix)) continue;
      const sequence = Number(key.split(':')[2]);
      if (sequence < ref.sequence) continue;
      this._slotIds.delete(key);
      moved.push([slotKey({ controller, location, sequence: sequence + delta }), identity]);
    }
    for (const [key, identity] of moved) this._slotIds.set(key, identity);
  }

  _takeIdentity(ref) {
    if (ref.overlay_sequence != null) {
      const { controller, location, sequence } = ref;
      const host = this._slotIds.get(slotKey({ controller, location, sequence }));
      return host?.materials?.splice(ref.overlay_sequence, 1)[0];
    }
    const key = slotKey(ref);
    const identity = this._slotIds.get(key);
    this._slotIds.delete(key);
    this._annotations.delete(key);
    this._fieldActivations.delete(key);
    this._shiftPile(ref, -1);
    return identity;
  }

  _putIdentity(ref, identity) {
    if (!ref.location) return; // A Token that left the field no longer exists.
    if (ref.overlay_sequence != null) {
      // An Xyz Summon attaches its materials while the host is still in
      // the Extra Deck. They travel with the host and compact on detach.
      const { controller, location, sequence } = ref;
      const host = this._slotIds.get(slotKey({ controller, location, sequence }));
      if (host) (host.materials ??= [])[ref.overlay_sequence] = identity;
      return;
    }
    this._shiftPile(ref, 1);
    const key = slotKey(ref);
    if (identity) {
      identity.faceUpExtra = ref.location === this.runtime.constants.OcgLocation.EXTRA
        && Boolean(ref.position & this.runtime.constants.OcgPosition.FACEUP);
      this._slotIds.set(key, identity);
    } else this._slotIds.delete(key);
  }

  _forgetPile(controller, location, preserveFaceUp = false) {
    const prefix = `${controller}:${location}:`;
    for (const [key, identity] of this._slotIds) {
      if (!key.startsWith(prefix) || (preserveFaceUp && identity.faceUpExtra)) continue;
      this._slotIds.delete(key);
      this._annotations.delete(key);
    }
  }

  _projectCard(query, controller, location, sequence, key = slotKey({ controller, location, sequence })) {
    if (!query || !query.code) return null;
    const { OcgType: T, OcgLocation: L, OcgPosition: P } = this.runtime.constants;
    const identity = this._identityFor(this._slotIds.get(key), Number(query.code));
    this._slotIds.set(key, identity);
    // Only reuse an immutable pile snapshot in the same slot. A shuffle
    // retires the identity even for identical copies. Field annotations,
    // activations and material stacks always follow the full path below.
    if (location !== L.MZONE && location !== L.SZONE && !identity.materials?.length && !this._annotations.has(key)) {
      const previous = this._cardsByRef.get(key);
      if (previous?.uid === identity.uid && !previous.xyzMaterials.length && sameQuery(query, previous.nativeQuery)) {
        identity.faceUpExtra = previous.isFaceUpInExtraDeck;
        return previous;
      }
    }
    const id = this._canonicalCode(query.code);
    const data = lookup(this.resources?.cards, id) || lookup(this.resources?.cards, query.code) || {};
    const metadata = this._getMetadata(query.code);
    const nativeAlias = Number(query.alias ?? query.code);
    const currentNameCode = nativeAlias > 0 ? this._canonicalCode(nativeAlias) : id;
    const currentName = currentNameCode === id ? metadata : this._getMetadata(nativeAlias);
    const printedName = metadata.name || `Carte ${id}`;
    const printedNameEn = metadata.name_en || metadata.name || `Card ${id}`;
    const type = Number(query.type ?? data.type ?? 0);
    const cardType = nativeCardKind(type) || 'monster';
    const position = query.position ?? P.FACEDOWN_DEFENSE;
    const faceDown = Boolean(position & (P.FACEDOWN_ATTACK | P.FACEDOWN_DEFENSE));
    const nativeRef = frozen({ controller, location, sequence, code: Number(query.code) });
    const card = new NativeCardProjection({
      ...metadata, uid: identity.uid, id,
      name: currentName.name || printedName, name_en: currentName.name_en || currentName.name || printedNameEn,
      desc: metadata.description || metadata.desc || '', card_type: cardType,
      type: this._printedType(type), atk: data.attack, def: data.defense,
      level: data.level, race: cardType === 'spell' && (type & T.FIELD) ? 'Field' : metadata.race,
      isFieldSpell: Boolean(type & T.FIELD), isPendulumMonster: Boolean(type & T.PENDULUM)
    });
    const fieldSpell = location === L.SZONE && sequence === 5;
    const extraMonster = location === L.MZONE && sequence >= 5;
    const scale = location === L.SZONE && Boolean(type & T.PENDULUM) && [0, 4, 6, 7].includes(sequence);
    const locations = { [L.DECK]: 'deck', [L.HAND]: 'hand', [L.MZONE]: 'monster_zone',
      [L.SZONE]: 'spell_zone', [L.GRAVE]: 'graveyard', [L.REMOVED]: 'banished', [L.EXTRA]: 'extra_deck' };
    card.nativeRef = nativeRef;
    card.nativeCode = Number(query.code);
    card.nativeAlias = nativeAlias;
    card.currentNameCode = currentNameCode;
    card.printedName = printedName;
    card.printedName_en = printedNameEn;
    card.nativeType = type;
    card.nativeStatus = Number(query.status ?? 0);
    card.nativePosition = position;
    card.location = fieldSpell ? 'field_zone' : extraMonster ? 'extra_monster_zone' : locations[location];
    card.zoneIndex = fieldSpell ? 0 : extraMonster ? this._sharedExtraIndex(controller, sequence) : sequence;
    card.controllerId = this.sideForPlayer(controller);
    card.ownerId = this.sideForPlayer(query.owner ?? controller);
    card.runtimeInstanceId = `${identity.uid}:${key}`;
    card.position = position & (P.FACEUP_DEFENSE | P.FACEDOWN_DEFENSE) ? 'defense' : 'attack';
    card.isSetFaceDown = faceDown;
    card.currentAtk = Number(query.attack ?? data.attack ?? 0);
    card.currentDef = Number(query.defense ?? data.defense ?? 0);
    card.baseAtk = Number(query.baseAttack ?? data.attack ?? 0);
    card.baseDef = Number(query.baseDefense ?? data.defense ?? 0);
    card.currentLevel = Number(query.level ?? (type & (T.XYZ | T.LINK) ? 0 : data.level) ?? 0);
    card.rank = Number(query.rank ?? 0);
    card.linkRating = query.link?.rating ?? (type & T.LINK ? data.level : null);
    card.isLinkMonster = Boolean(type & T.LINK);
    card.extra_type = ['FUSION', 'SYNCHRO', 'XYZ', 'LINK'].find(name => type & T[name])?.toLowerCase() || null;
    card.belongsInExtraDeck = Boolean(card.extra_type);
    card.isTuner = Boolean(type & T.TUNER);
    card.isRitualMonster = Boolean(type & T.RITUAL) && cardType === 'monster';
    card.isRitualSpell = Boolean(type & T.RITUAL) && cardType === 'spell';
    card.isPendulumMonster = Boolean(type & T.PENDULUM);
    card.isEffectMonster = Boolean(type & T.EFFECT);
    card.isToken = Boolean(type & T.TOKEN);
    card.currentRace = nativeRaceName(query.race ?? data.race);
    card.currentAttribute = nativeAttributeName(query.attribute ?? data.attribute).toUpperCase();
    if (cardType === 'monster') card.race = card.currentRace;
    card.attribute = card.currentAttribute;
    card.pendulumScale = Number(query.leftScale ?? data.lscale ?? 0);
    card.leftScale = Number(query.leftScale ?? data.lscale ?? 0);
    card.rightScale = Number(query.rightScale ?? data.rscale ?? 0);
    card.isPendulumScale = scale;
    card.isFaceUpInExtraDeck = location === L.EXTRA && !faceDown;
    identity.faceUpExtra = card.isFaceUpInExtraDeck;
    card.linkArrows = frozen(Object.entries(this.runtime.constants.OcgLinkMarker || {})
      .filter(([, marker]) => (query.link?.marker ?? data.link_marker ?? 0) & marker)
      .map(([name]) => name.toLowerCase().replaceAll('_', '-')));
    identity.materials = (query.overlayCards || []).map((code, index) =>
      this._identityFor(identity.materials?.[index], code));
    card.xyzMaterials = frozen(identity.materials.map(({ code, uid }) => frozen({
      ...this._getMetadata(code), id: this._canonicalCode(code),
      uid, nativeCode: code, location: 'overlay'
    })));
    card.counters = frozen({ ...(query.counters || {}) });
    card.effectNegated = Boolean(card.nativeStatus & this._statusFlag('DISABLED'));
    card.wasProperlySpecialSummoned = Boolean(card.nativeStatus & this._statusFlag('PROC_COMPLETE'));
    card.nativeQuery = freezeNested({ ...query, counters: card.counters, overlayCards: frozen([...(query.overlayCards || [])]) });
    Object.assign(card, this._annotations.get(key) || {});
    const activation = fieldSpell && !faceDown && card.isFieldSpell
      ? this._fieldActivations.get(key) : null;
    // Some continuous effects return a card without creating a Chain. Only
    // an observed arrival AND a subsequent native enablement are sufficient.
    if (activation?.state === 'pending' && activation.link == null
      && (card.nativeStatus & this._statusFlag('EFFECT_ENABLED'))) this._resolveField(activation);
    card.fieldActivationState = fieldSpell ? faceDown ? 'set' : activation?.state || null : null;
    card.fieldActivationSequence = activation?.sequence || 0;
    card.fieldActivationRuntimeInstanceId = card.fieldActivationState ? card.runtimeInstanceId : null;
    card.resolvedSuccessfully = activation?.state === 'resolved';
    // An effect can be disabled temporarily without negating the activation.
    // The original ordering becomes visible again when the core lifts it.
    if (fieldSpell) card.active = card.resolvedSuccessfully && !card.effectNegated
      && !(card.nativeStatus & this._statusFlag('FORBIDDEN'));
    card.activeModifiers = frozen([]);
    card.effectUsage = frozen({});
    return freezeNested(card);
  }

  _sharedExtraIndex(controller, sequence) {
    return controller === this.playerController ? sequence - 5 : 6 - sequence;
  }
  _freezeField(field) {
    for (const key of Object.keys(field)) if (Array.isArray(field[key])) field[key] = frozen(field[key]);
    field.monsterFieldRevision = frozen({ ...field.monsterFieldRevision });
    return frozen(field);
  }
  _synchronize() {
    if (!this.runtime || this.runtime.closed) return;
    const { OcgLocation: L } = this.runtime.constants;
    const nativeField = this.runtime.queryField();
    const flags = this._queryFlags();
    const field = new FieldState();
    const cardsByRef = new Map();
    for (const side of SIDES) {
      const controller = this.controllerForSide(side);
      const zones = {};
      for (const location of [L.DECK, L.HAND, L.MZONE, L.SZONE, L.GRAVE, L.REMOVED, L.EXTRA]) {
        zones[location] = this.runtime.queryLocation({ controller, location, flags })
          .map((query, sequence) => {
            if (!query?.code) return null;
            const key = slotKey({ controller, location, sequence });
            const card = this._projectCard(query, controller, location, sequence, key);
            cardsByRef.set(key, card);
            return card;
          });
      }
      this[`${side}Deck`] = frozen(zones[L.DECK].filter(Boolean));
      this[`${side}Hand`] = frozen(zones[L.HAND].filter(Boolean));
      this[`${side}ExtraDeck`] = frozen(zones[L.EXTRA].filter(card => card && !card.isFaceUpInExtraDeck));
      field[`${side}FaceUpExtraDeck`] = zones[L.EXTRA].filter(card => card?.isFaceUpInExtraDeck);
      field[`${side}MonsterZones`] = Array.from({ length: 5 }, (_, index) => zones[L.MZONE][index] || null);
      field[`${side}SpellZones`] = Array.from({ length: 5 }, (_, index) => zones[L.SZONE][index] || null);
      field[`${side}FieldSpellZone`] = zones[L.SZONE][5] || null;
      field[`${side}Graveyard`] = zones[L.GRAVE].filter(Boolean);
      field[`${side}Banished`] = zones[L.REMOVED].filter(Boolean);
      for (const sequence of [5, 6]) {
        const card = zones[L.MZONE][sequence];
        if (card) field.extraMonsterZones[this._sharedExtraIndex(controller, sequence)] = frozen({ card, controllerId: side });
      }
      const lp = nativeField.players?.[controller]?.lp;
      // field.h stores LP as int32_t, but QueryField serializes uint32_t.
      // Lethal damage may leave negative LP (e.g. -300 becomes 4294966996).
      // Display zero and wait for MSG_WIN to establish the actual winner.
      if (Number.isInteger(lp)) this[`${side}LP`] = Math.max(0, lp | 0);
    }
    // DRAW removes cards from the Deck without emitting a MOVE. Never let
    // an emptied slot lend its identity to a future duplicate.
    for (const key of this._slotIds.keys()) if (!cardsByRef.has(key)) this._slotIds.delete(key);
    this._cardsByRef = cardsByRef;
    this.field = this._freezeField(field);
    const links = frozen((nativeField.chain || []).map(link => frozen({ ...link })));
    this.chain = frozen({ links, chainStatus: this._chainStatus });
  }

  _resolveCard(reference) {
    if (!reference) return null;
    if (reference.overlay_sequence != null) {
      const host = this._cardsByRef?.get(slotKey({ ...reference, overlay_sequence: undefined }));
      return host?.xyzMaterials?.[reference.overlay_sequence] || null;
    }
    return this._cardsByRef?.get(slotKey(reference)) || null;
  }

  _isPublicCard(reference) {
    const { OcgLocation: L, OcgPosition: P } = this.runtime.constants;
    if (!reference || reference.code === 0 || ![L.MZONE, L.SZONE, L.EXTRA, L.REMOVED].includes(reference.location)) return false;
    const card = this._resolveCard(reference);
    return Boolean(card && (card.nativePosition & (P.FACEUP_ATTACK | P.FACEUP_DEFENSE))
      && !(card.nativePosition & (P.FACEDOWN_ATTACK | P.FACEDOWN_DEFENSE)));
  }
  _matchesCard(reference, card) {
    // A new copy can occupy the very same zone while an old projection is
    // still referenced by an open detail panel.
    return Boolean(card?.nativeRef && slotKey(reference) === slotKey(card.nativeRef)
      && this._resolveCard(reference)?.uid === card.uid);
  }
  _observeFieldArrival(destination) {
    const { OcgLocation: L, OcgPosition: P } = this.runtime.constants;
    if (destination.location !== L.SZONE || destination.sequence !== 5) return;
    const key = slotKey(destination);
    this._fieldActivations.delete(key);
    if (!(destination.position & P.FACEUP) || (destination.position & P.FACEDOWN)) return;
    // A normal activation moves first and declares its Chain link next.
    // A placement by an effect belongs to the link already being resolved.
    this._fieldActivations.set(key, { state: 'pending', sequence: 0, link: this._resolvingLink });
  }
  _resolveField(activation) {
    activation.state = 'resolved';
    activation.sequence = ++this._fieldActivationSequence;
    activation.link = null;
  }
  _processMessages(messages) {
    const { OcgMessageType: M, OcgPhase: P, OcgLocation: L } = this.runtime.constants;
    for (const message of messages) {
      this._fieldTargets.observe(message, this.runtime.constants);
      const battle = observeNativeBattleLifecycle(this._nativeBattleLifecycle, message);
      this.nativeBattleStep = this._nativeBattleLifecycle.battleStep;
      if (!this._nativeBattleLifecycle.activeAttacker) this._battlePair = null;
      else if (message.type === M.ATTACK) this._battlePair = { attacker: message.card, target: message.target };
      if (message.type === M.NEW_TURN) {
        this.currentTurn = this.sideForPlayer(message.player);
        this.turnCount += 1;
        this.normalSummonedThisTurn = false;
        this._aiActionCount = 0;
        this.attackedMonsters.clear();
        for (const annotation of this._annotations.values()) {
          annotation.hasAttacked = false;
          annotation.hasChangedPositionThisTurn = false;
          annotation.attacksDeclaredThisTurn = 0;
        }
      } else if (message.type === M.NEW_PHASE) {
        const phaseNames = { [P.DRAW]: 'draw', [P.STANDBY]: 'standby', [P.MAIN1]: 'main1',
          [P.MAIN2]: 'main2', [P.END]: 'end' };
        this.currentPhase = phaseNames[message.phase] || 'battle';
      } else if (message.type === M.FIELD_DISABLED) {
        // FIELD_DISABLED replaces both controllers' masks, including when a
        // zone opens again. Unlike SELECT_PLACE, the halves are absolute.
        this._disabledFieldMask = message.field_mask >>> 0;
      } else if (message.type === M.MOVE) {
        const { from, to } = message;
        const history = from.location === to.location && [L.MZONE, L.SZONE].includes(to.location)
          && from.overlay_sequence == null && to.overlay_sequence == null && this._annotations.get(slotKey(from));
        const identity = this._takeIdentity(message.from);
        this._putIdentity(message.to, identity);
        if (history) this._annotations.set(slotKey(to), history);
        this._observeFieldArrival(message.to);
      } else if (message.type === M.SET) {
        const key = slotKey(message);
        this._fieldActivations.delete(key);
        const history = { turnSet: this.turnCount };
        // MonsterSet consumes the Normal Summon/Set action. An effect
        // turning an existing monster face-down sends POS_CHANGE instead.
        if (message.location === L.MZONE) {
          history.turnSummoned = this.turnCount;
          this.normalSummonedThisTurn = true;
        }
        this._annotations.set(key, history);
      } else if (message.type === M.REMOVE_CARDS) {
        // The core writes every original location before removing the group.
        const removed = [...(message.cards ?? [])].sort((a, b) => b.sequence - a.sequence);
        for (const ref of removed) this._takeIdentity(ref);
      } else if (message.type === M.SWAP_GRAVE_DECK) {
        // This bulk exchange also redirects eligible Graveyard cards to the
        // Extra Deck without emitting individual MOVE records.
        for (const location of [L.DECK, L.GRAVE, L.EXTRA]) this._forgetPile(message.player, location);
      } else if (message.type === M.REVERSE_DECK) {
        for (const controller of [0, 1]) this._forgetPile(controller, L.DECK);
      } else if ([M.SHUFFLE_HAND, M.SHUFFLE_DECK, M.SHUFFLE_EXTRA].includes(message.type)) {
        // Do not follow a shuffled copy even if its passcode did not change.
        // The core shuffles the face-down part of the Extra Deck only.
        const location = message.type === M.SHUFFLE_HAND ? L.HAND
          : message.type === M.SHUFFLE_EXTRA ? L.EXTRA : L.DECK;
        this._forgetPile(message.player, location, location === L.EXTRA);
      } else if (message.type === M.SHUFFLE_SET_CARD) {
        // ShuffleSetCard writes every source first. Only a monster with
        // materials has an explicit destination. Move those stacks atomically
        // and retire all hidden hosts, including those staying in place.
        const stacks = new Map();
        for (const { from, to } of message.cards ?? []) {
          if (from?.location !== L.MZONE || to?.location !== L.MZONE || from.controller !== to.controller) continue;
          const materials = this._slotIds.get(slotKey(from))?.materials;
          if (materials?.length) stacks.set(slotKey(to), { materials });
        }
        for (const { from, to } of message.cards ?? []) {
          for (const loc of [from, to]) {
            if (!loc?.location) continue;
            const key = slotKey(loc);
            this._slotIds.delete(key);
            this._annotations.delete(key);
            this._fieldActivations.delete(key);
          }
        }
        for (const [key, stack] of stacks) this._slotIds.set(key, stack);
      } else if (message.type === M.SWAP) {
        // SWAP carries both pre-swap locations. Transfer the projection identities
        // atomically; the next native query supplies the new controllers/stats.
        const first = slotKey(message.card1), second = slotKey(message.card2);
        const firstIdentity = this._slotIds.get(first), secondIdentity = this._slotIds.get(second);
        const firstHistory = this._annotations.get(first), secondHistory = this._annotations.get(second);
        this._slotIds.delete(first);
        this._slotIds.delete(second);
        if (firstIdentity) this._slotIds.set(second, firstIdentity);
        if (secondIdentity) this._slotIds.set(first, secondIdentity);
        this._annotations.delete(first);
        this._annotations.delete(second);
        if (message.card1.location === message.card2.location) {
          if (firstHistory) this._annotations.set(second, firstHistory);
          if (secondHistory) this._annotations.set(first, secondHistory);
        }
        this._fieldActivations.delete(first);
        this._fieldActivations.delete(second);
      } else if ([M.SUMMONING, M.SPSUMMONING, M.FLIPSUMMONING].includes(message.type)) {
        if (this._intent?.pendulumCards) this._intent = null;
        this._annotations.set(slotKey(message), {
          ...this._annotations.get(slotKey(message)),
          turnSummoned: this.turnCount,
          summonType: message.type === M.SUMMONING ? 'normal' : message.type === M.FLIPSUMMONING ? 'flip'
            : this._summonProcedure === 'pendulum' ? 'pendulum' : 'special'
        });
        if (message.type === M.SUMMONING) this.normalSummonedThisTurn = true;
      } else if (message.type === M.SPSUMMONED) {
        this._summonProcedure = null;
      } else if (message.type === M.POS_CHANGE) {
        this._observeFieldArrival(message);
        if (message.position & this.runtime.constants.OcgPosition.FACEDOWN) {
          const key = slotKey(message);
          this._annotations.set(key, { ...this._annotations.get(key), turnSet: this.turnCount });
        }
      } else if (message.type === M.ATTACK) {
        // The native declaration has consumed the requested attack target.
        // Effect targets and replay targets are independent later decisions.
        if (this._intent && Object.hasOwn(this._intent, 'attackTarget')) this._intent = null;
        const key = slotKey(message.card);
        const annotation = this._annotations.get(key) || {};
        this._annotations.set(key, { ...annotation, hasAttacked: true,
          attacksDeclaredThisTurn: (annotation.attacksDeclaredThisTurn || 0) + (battle.replayed ? 0 : 1) });
      } else if (message.type === M.CHAINING) {
        // A link already exists while its controller pays costs and chooses
        // targets. The opponent can still respond before CHAIN_SOLVING.
        this._chainStatus = 'building';
        if (message.location === L.SZONE && message.sequence === 5) {
          const activation = this._fieldActivations.get(slotKey(message));
          // Ignitions and triggered effects of an active Field do not give
          // that Field a new activation or displace the other player's art.
          if (activation?.state === 'pending' && activation.link == null) activation.link = message.chain_size;
        }
      } else if (message.type === M.CHAIN_SOLVING) {
        this._chainStatus = 'resolving';
        this._resolvingLink = message.chain_size;
      } else if (message.type === M.CHAIN_NEGATED) {
        // CHAIN_DISABLED only suppresses the effect. CHAIN_NEGATED prevents
        // the card activation itself from ever becoming a resolved Field.
        for (const [key, activation] of this._fieldActivations) {
          if (activation.link === message.chain_size) this._fieldActivations.delete(key);
        }
      } else if (message.type === M.CHAIN_SOLVED) {
        for (const activation of this._fieldActivations.values()) {
          if (activation.link === message.chain_size) this._resolveField(activation);
        }
        this._resolvingLink = null;
      } else if (message.type === M.CHAIN_END) {
        this._chainStatus = 'idle';
        this._resolvingLink = null;
        for (const [key, activation] of this._fieldActivations) {
          if (activation.link != null) this._fieldActivations.delete(key);
        }
      } else if (message.type === M.WIN) {
        const victory = nativeVictoryPresentation(message, this.playerController);
        if (!victory) continue;
        this.winner = victory.winner;
        this.endReason = victory.reason;
        this.nativeWinReason = message.reason;
        this._duelEnded = true;
      }
    }
  }

  async _pump() {
    if (this._pumpPromise) return this._pumpPromise;
    const generation = this._duelGeneration;
    const runtime = this.runtime;
    const work = this._advanceUntilPlayerCommand(runtime, generation);
    this._pumpPromise = work;
    try { return await work; }
    catch (error) { if (generation === this._duelGeneration) this._fail(error); return false; }
    finally { if (this._pumpPromise === work) this._pumpPromise = null; }
  }
  async _applyPlayerResponse(response) {
    const generation = this._duelGeneration;
    if (!this._respondIfCurrent(response)) return false;
    this._prompt = this.pendingNativeDecision = null;
    // A board listener can immediately accept an unlocked command while
    // the previous pump is still publishing that state. The previous pump
    // will finish at the old prompt. Give the accepted answer its own advance
    // after those notifications instead of returning the old result.
    this.isResolvingAction = true;
    if (this._pumpPromise) {
      try { if (!await this._pumpPromise) return false; }
      catch { return false; } // The running pump reports its own failure.
      if (!this.isDuelGenerationCurrent(generation) || this.nativeError || this.runtime?.closed) return false;
    }
    return this._pump();
  }
  async _advanceUntilPlayerCommand(runtime, generation) {
    const { OcgMessageType: M, OcgProcessResult: S } = runtime.constants;
    this.isResolvingAction = true;
    while (generation === this._duelGeneration && !runtime.closed && !this._duelEnded) {
      if (!this.isDuelGenerationCurrent(generation) || runtime.closed) return false;
      const batch = await runtime.advance();
      if (!this.isDuelGenerationCurrent(generation) || runtime.closed || this._duelEnded) return false;
      if (this._record) {
        if (batch.messages.some(message => message.type === M.RETRY)) throw new Error('Réponse refusée par le moteur.');
        this._record.trace = replayChecksum(encodeReplay(batch.messages), this._record.trace);
      }
      this._processMessages(batch.messages || []);
      this._visualContext.nativePublicExodiaConfirmations = collectNativeExodiaPublicConfirmations(batch.messages || []);
      if (batch.prompt && batch.prompt !== this._prompt) this._promptSerial += 1;
      this._prompt = batch.prompt;
      this.pendingNativeDecision = batch.prompt;
      this._synchronize();
      const command = batch.prompt && [M.SELECT_IDLECMD, M.SELECT_BATTLECMD].includes(batch.prompt.type);
      const playerCommand = command && this.sideForPlayer(batch.prompt.player) === 'player';
      if (playerCommand) { this._intent = null; this._summonProcedure = null; }
      this.isResolvingAction = !playerCommand;
      this.isResolvingEffect = this.chain.chainStatus === 'resolving';
      const priority = batch.prompt?.type === M.SELECT_CHAIN && this.chain.chainStatus === 'building'
        ? this.chain.links.length : 0;
      const transitions = new Map();
      if (this._record) {
        for (const [offset,message] of batch.messages.entries()) {
          const point = this._chainCheckpoint(message, M, offset, this.playerController);
          if (point) transitions.set(offset,point);
        }
      }
      let firstLive = 0;
      if (this._replay?.transition && this._record.steps.length === this._replay.steps.length
        && this._record.trace === this._replay.trace) {
        // The core advances atomically to the next offer. Verify the complete
        // batch before publishing its replayed prefix. Only the remaining
        // messages can produce live sounds, animations or further saves.
        const point = this._replay.transition;
        if (batch.status === S.END || this._duelEnded || !sameChainTransition(point,transitions.get(point.offset))) {
          throw new Error('Le déroulement de la Chaîne a changé.');
        }
        firstLive = point.offset + 1;
        const prefix = batch.messages.slice(0,firstLive)
          .map(message => translateNativeVisualEvents(message, this._visualContext));
        this.callbacks.onReplayBatch?.(this,prefix);
        if (!this._finishReplay(generation)) return false;
      } else if (this._replay) {
        // Rebuild private views and battle context silently. Never emit a
        // second animation, speech, decision, victory or statistics update.
        const translated = batch.messages.map(message => translateNativeVisualEvents(message, this._visualContext));
        this.callbacks.onReplayBatch?.(this, translated);
        if (batch.status === S.END || this._duelEnded) throw new Error('Duel terminé pendant la reprise.');
        if (!batch.prompt) continue;
        const index = this._record.steps.length;
        const next = this._replay.steps[index];
        if (index < this._replay.steps.length) {
          if (!Array.isArray(next) || next[0] !== this._record.trace || !this._validateResponse(batch.prompt, next[1])) {
            throw new Error('Les décisions enregistrées divergent du moteur.');
          }
          const response = next[1];
          if (command) this._restoreCommandContext(batch.prompt, response);
          const accepted = index + 1 === this._replay.steps.length && this._replay.confirmed !== undefined;
          if (accepted && (this._replay.priority !== undefined || this._record.trace !== this._replay.trace
            || !matchesDecision(this._replay, this._decisionCheckpoint(true)))) {
            throw new Error('La confirmation ne correspond pas au choix enregistré.');
          }
          if (!this._respondIfCurrent(response, generation, runtime)) return false;
          this._prompt = this.pendingNativeDecision = null;
          if (accepted && !this._finishReplay(generation)) return false;
          if (index % 32 === 31) await new Promise(resolve => setTimeout(resolve, 0));
          continue;
        }
        const isPriority = this._replay.priority !== undefined;
        if (this._replay.transition || this._record.trace !== this._replay.trace || this._replay.confirmed !== undefined
          || (this._replay.pending !== undefined && !matchesDecision(this._replay, this._decisionCheckpoint(false)))
          || (isPriority ? !priority || priority !== this._replay.priority : batch.prompt.player !== this.playerController)) {
          throw new Error('La décision en attente a changé.');
        }
        firstLive = batch.messages.length;
        if (!this._finishReplay(generation)) return false;
      }
      // Do not unlock a following command until this batch's intermediate
      // saves are complete. A listener might otherwise submit the next turn.
      const publishing = firstLive < batch.messages.length && transitions.size > 0;
      if (playerCommand) {
        if (publishing) this.isResolvingAction = true;
        else this._checkpoint();
      }
      this.stateChanged();
      if (generation !== this._duelGeneration || runtime.closed) return false;
      for (let offset=firstLive; offset<batch.messages.length; offset++) {
        const message = batch.messages[offset];
        const translated = translateNativeVisualEvents(message, this._visualContext);
        for (const event of translated.events || []) {
          this.callbacks.onAnimation(event);
          if (generation !== this._duelGeneration || runtime.closed) return false;
        }
        for (const entry of translated.logs || []) {
          this.log(entry.message, entry.type);
          if (generation !== this._duelGeneration || runtime.closed) return false;
        }
        const point = transitions.get(offset);
        if (point && !this._duelEnded && batch.status !== S.END) {
          this._checkpoint({transition:point});
          if (!this.isDuelGenerationCurrent(generation) || runtime.closed) return false;
        }
      }
      // A priority checkpoint consumes the whole batch on replay. Publish
      // targets before saving, even if this batch has no Chain transition.
      if ((publishing || priority) && !this._duelEnded && batch.status !== S.END) {
        if (playerCommand) {
          this.isResolvingAction = false;
          this._checkpoint();
          this.stateChanged();
        } else if (priority) this._checkpoint({priority});
        if (!this.isDuelGenerationCurrent(generation) || runtime.closed) return false;
      }
      if (this._duelEnded || batch.status === S.END) {
        if (!this._duelEnded) throw new Error('Native duel ended without a WIN message');
        this.isResolvingAction = this.isResolvingEffect = false;
        this.pendingNativeDecision = this._prompt = null;
        this.stateChanged();
        this._notifyGameOver();
        return true;
      }
      if (!batch.prompt) { await Promise.resolve(); continue; }
      const side = this.sideForPlayer(batch.prompt.player);
      if (playerCommand) return true;
      if (command) this._aiAttacker = null;
      const preferred = side === 'player' ? this._preferredResponse(batch.prompt) : this._aiAttackTarget(batch.prompt);
      const response = preferred || (command ? this._chooseAICommand(batch.prompt) : await resolveNativeDuelPrompt({
        prompt: batch.prompt, runtime, side, metadata: this.resources.metadata, aiDifficulty: this.aiDifficulty,
        transferOrigin: side === 'player' && batch.prompt.type === M.SELECT_CARD && !this._visualContext?.resolvingLink?.negated
          ? this._visualContext?.resolvingLink?.transferOrigin : undefined,
        transferExchanges: side === 'player' && batch.prompt.type === M.SELECT_CARD
          ? this._visualContext?.resolvingLink?.transferExchanges?.size : undefined,
        transferControls: side === 'player' && batch.prompt.type === M.SELECT_CARD
          ? this._visualContext?.resolvingLink?.transferControls?.size : undefined,
        transferHosts: side === 'player' && batch.prompt.type === M.SELECT_CARD && !this._visualContext?.resolvingLink?.negated
          && !this._visualContext?.resolvingLink?.transferLost
          ? this._visualContext?.resolvingLink?.transferHosts : undefined,
        fieldProtection: side === 'opponent' && batch.prompt.type === M.SELECT_EFFECTYN
          ? fieldProtectionState(this.opponentFieldSpell, this._statusFlag('DESTROY_CONFIRMED'),
            this._fieldTargets.targets(this._resolvingLink))
          : null,
        battle: side === 'opponent' && batch.prompt.type === M.SELECT_CHAIN ? this._aiDamageStep() : null,
        attack: side === 'opponent' && [M.SELECT_CHAIN, M.SELECT_EFFECTYN, M.SELECT_CARD].includes(batch.prompt.type)
          ? this._aiAttackDeclaration() : null,
        isPublicDeclaration: code => isPublicNativeDeclaration(this.resources, this.rulesMode, code),
        resolveCard: reference => this._resolveCard(reference),
        isPublicCard: reference => this._isPublicCard(reference),
        sideForPlayer: player => this.sideForPlayer(player),
        onDecision: request => {
          if (!priority && side === 'player' && this.isDuelGenerationCurrent(generation)) {
            this._checkpoint(this._decisionCheckpoint(false));
          }
          return this.callbacks.onDecision({ ...request, rulesMode: this.rulesMode,
            turn: this.currentTurn, phase: this.currentPhase });
        },
        generation, isCurrent: () => this.isDuelGenerationCurrent(generation)
      }));
      if (generation !== this._duelGeneration || runtime.closed || this._duelEnded) return false;
      if (!response) {
        this.isResolvingAction = false;
        this.stateChanged();
        return true;
      }
      if (!this._validateResponse(batch.prompt, response)) {
        throw new Error('Decision adapter returned an illegal native response');
      }
      if (!this._respondIfCurrent(response, generation, runtime)) return false;
      this._prompt = this.pendingNativeDecision = null;
      // Yield to paint between AI actions; no timers survive a reset/disposal.
      if (side === 'opponent') await new Promise(resolve => setTimeout(resolve, this.options.aiDelay ?? 20));
    }
    return false;
  }

  _decisionCheckpoint(confirmed) {
    return decisionCheckpoint(this._prompt, this.playerController, this.chain, this._resolvingLink,
      this.runtime.selectionHint, confirmed);
  }

  get pendingSelectionRecord() {
    if (!this._record || this._replay || this._prompt !== this.runtime?.pendingPrompt) return null;
    const pending = this._decisionCheckpoint(false);
    return pending ? { ...this._record, ...pending } : null;
  }

  _finishReplay(generation) {
    this._replay = null;
    this.callbacks.onDuelStarted?.();
    if (!this.isDuelGenerationCurrent(generation)) return false;
    this.log('Duel repris sur cet appareil.', 'system');
    return true;
  }

  _checkpoint(boundary) {
    if (this._record && this.callbacks.onCheckpoint) {
      // Do not append later answers to a checkpoint retained by the caller.
      this.callbacks.onCheckpoint({ ...this._record, steps:this._record.steps.slice(), ...boundary });
    }
  }

  _restoreCommandContext(prompt, response) {
    const { OcgMessageType: M, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    const ai = prompt.player !== this.playerController;
    if (ai) this._aiAttacker = null;
    if (prompt.type === M.SELECT_IDLECMD) {
      if (ai) this._aiActionCount++;
      this._summonProcedure = response.action === I.SELECT_SPECIAL_SUMMON
        && this._resolveCard(prompt.special_summons[response.index])?.isPendulumScale ? 'pendulum' : null;
    } else if (ai && response.action === B.SELECT_BATTLE) {
      this._rememberAttacker(prompt,response.index);
    }
  }

  _rememberAttacker(prompt, index) {
    const offered = prompt.attacks.map(ref => this._resolveCard(ref)?.uid);
    this._aiAttacker = { uid: offered[index], offered,
      direct: this.getMonsterEntries('player').length > 0 && prompt.attacks[index].can_direct === true };
  }

  _validateResponse(prompt, response) {
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    if (!response || !prompt) return false;
    // The ABI packs the action and index into one integer. A string key
    // must never gain authority via JS property lookup or bitwise coercion.
    if ((prompt.type === M.SELECT_IDLECMD || prompt.type === M.SELECT_BATTLECMD)
      && !Number.isInteger(response.action)) return false;
    if (prompt.type === M.SELECT_IDLECMD) {
      if (response.type !== R.SELECT_IDLECMD) return false;
      const lists = { [I.SELECT_SUMMON]: 'summons', [I.SELECT_SPECIAL_SUMMON]: 'special_summons',
        [I.SELECT_POS_CHANGE]: 'pos_changes', [I.SELECT_MONSTER_SET]: 'monster_sets',
        [I.SELECT_SPELL_SET]: 'spell_sets', [I.SELECT_ACTIVATE]: 'activates' };
      if (lists[response.action]) return Number.isInteger(response.index) && response.index >= 0
        && response.index < (prompt[lists[response.action]]?.length || 0);
      return response.index === null && Boolean(({ [I.TO_BP]: prompt.to_bp,
        [I.TO_EP]: prompt.to_ep, [I.SHUFFLE]: prompt.shuffle })[response.action]);
    }
    if (prompt.type === M.SELECT_BATTLECMD) {
      if (response.type !== R.SELECT_BATTLECMD) return false;
      const list = response.action === B.SELECT_CHAIN ? prompt.chains : response.action === B.SELECT_BATTLE ? prompt.attacks : null;
      if (list) return Number.isInteger(response.index) && response.index >= 0 && response.index < list.length;
      return response.index === null && Boolean(({ [B.TO_M2]: prompt.to_m2, [B.TO_EP]: prompt.to_ep })[response.action]);
    }
    return validateNativeDuelResponse(prompt, response, {
      constants: this.runtime.constants, metadata: this.resources.metadata,
      cardReader: this.runtime.options?.cardReader,
      isCardDeclarable: this.runtime.isCardDeclarable?.bind(this.runtime),
      isPublicDeclaration: code => isPublicNativeDeclaration(this.resources, this.rulesMode, code),
      resolveCard: reference => this._resolveCard(reference),
      isPublicCard: reference => this._isPublicCard(reference)
    });
  }

  _preferredResponse(prompt) {
    const { OcgMessageType: M, OcgResponseType: R, OcgPosition: P } = this.runtime.constants;
    // There is no player choice when the core offers no chainable effect.
    if (prompt.type === M.SELECT_CHAIN && !prompt.forced && prompt.selects.length === 0) {
      return { type: R.SELECT_CHAIN, index: null };
    }
    const intent = this._intent;
    if (!intent) return null;
    let response = null;
    if (prompt.type === M.SELECT_PLACE && prompt.count === 1 && intent.place) {
      // A click specifies only this command's first placement. Consume even a
      // rejected location before asking for its replacement, so later effects
      // cannot reuse the original wish after that location becomes available.
      this._intent = { ...intent, place: null };
      // A hand effect can place a different card from the Deck. The core
      // sends the card being placed as the immediately preceding SELECTMSG.
      // Never apply this click to another card's placement or a stale prompt.
      const hint = this.runtime.selectionHint;
      if (prompt === this.runtime.pendingPrompt && hint?.player === this.playerController
        && prompt.player === this.playerController && Number(hint.id) === intent.placeCode) {
        response = { type: R.SELECT_PLACE, places: [intent.place] };
      }
    } else if (prompt.type === M.SELECT_POSITION && intent.position) {
      const position = intent.position === 'defense' ? P.FACEUP_DEFENSE : P.FACEUP_ATTACK;
      if (prompt.positions & position) response = { type: R.SELECT_POSITION, position };
    } else if (Object.hasOwn(intent, 'attackTarget') && prompt === this.runtime.pendingPrompt
      && prompt.player === this.playerController) {
      // BattleCommand pays attack costs first. A cost can itself ask for a
      // card or a yes/no decision. Only the core's direct-attack question
      // (31) and subsequent HINTMSG_ATTACKTARGET (549) belong to this click.
      const target = intent.attackTarget;
      const hint = this.runtime.selectionHint;
      if (prompt.type === M.SELECT_YESNO && [31, 31n].includes(prompt.description)) {
        if (target === null) this._intent = null;
        else if (!this._matchesCard(target.nativeRef, target)) {
          this._intent = null;
          return null;
        }
        response = { type: R.SELECT_YESNO, yes: target === null };
      } else if (prompt.type === M.SELECT_CARD && hint?.player === prompt.player && [549, 549n].includes(hint.id)) {
        // The core can exclude a protected defender or have replaced it
        // during costs. Ask for a legal choice and never reuse the click.
        this._intent = null;
        if (target && prompt.min === 1 && prompt.max === 1) {
          const index = prompt.selects.findIndex(card => this._matchesCard(card, target));
          if (index >= 0) response = { type: R.SELECT_CARD, indicies: [index] };
        }
      }
    } else if (intent.pendulumCards?.length) {
      // proc_pendulum.lua repeatedly uses HINTMSG_SPSUMMON with
      // SelectUnselect. If a requested monster isn't offered, hand control
      // back permanently. Never undo a replacement chosen by the player.
      this._intent = null;
      const hint = this.runtime.selectionHint;
      if (prompt !== this.runtime.pendingPrompt || prompt.player !== this.playerController
        || prompt.type !== M.SELECT_UNSELECT_CARD || hint?.player !== prompt.player
        || ![509, 509n].includes(hint.id)) return null;
      const selected = prompt.unselect_cards.map(reference => this._resolveCard(reference)?.uid);
      const offered = prompt.select_cards.map(reference => this._resolveCard(reference)?.uid);
      const missing = intent.pendulumCards.filter(uid => !selected.includes(uid));
      if (selected.some(uid => !intent.pendulumCards.includes(uid))
        || missing.some(uid => !offered.includes(uid))) return null;
      if (!missing.length && prompt.can_finish) response = { type: R.SELECT_UNSELECT_CARD, index: null };
      else if (missing.length) {
        this._intent = intent;
        response = { type: R.SELECT_UNSELECT_CARD, index: offered.indexOf(missing[0]) };
      }
    }
    return response && this._validateResponse(prompt, response) ? response : null;
  }

  _aiBattleBoard() {
    const rows = [...this.playerSpells, ...this.opponentSpells, this.playerFieldSpell, this.opponentFieldSpell]
      .filter(card => card && !card.isSetFaceDown);
    const monsters = SIDES.flatMap(side => this.getMonsterEntries(side, { faceUpOnly: true }))
      .map(entry => entry.card);
    const ranks = monsters.reduce((sum, card) => sum + card.rank, 0);
    return { rows, ranks, monsters };
  }

  // Project only public battle stats for attack responses. The core can
  // open a chain on declaration before asking about the defending traps.
  _aiAttackDeclaration() {
    const pair = this._battlePair;
    if (!pair || this._nativeBattleLifecycle.damageStepActive || this._nativeBattleLifecycle.replayCount) return null;
    const attacker = this._resolveCard(pair.attacker);
    if (!attacker || attacker.isSetFaceDown) return null;
    const target = this._resolveCard(pair.target);
    const attacking = attacker.controllerId === 'opponent';
    const board = this._aiBattleBoard();
    const duel = target && !target.isSetFaceDown && target.controllerId !== attacker.controllerId
      ? { own: attacking ? attacker : target, other: attacking ? target : attacker,
        attacking, opposingLP: this.playerLP, board } : null;
    if (attacking) return { defending: false, duel,
      protectedByWaboku: this.runtime.turnEffects?.waboku(this.playerController) };
    const visible = target && !target.isSetFaceDown && target.controllerId === 'opponent';
    const offensive = this.getMonsterEntries('player', { faceUpOnly: true })
      .filter(({ card }) => card.position === 'attack');
    const slot = card => ({ controller: card.nativeRef.controller, sequence: card.nativeRef.sequence });
    return {
      duel,
      ...nativeAttackDefenses(attacker, board.rows,
        this._statusFlag('EFFECT_ENABLED'), this.runtime.options.cardReader),
      attackerSlot: slot(attacker), defenderSlot: visible ? slot(target) : null,
      protectedByWaboku: this.runtime.turnEffects?.waboku(this.controllerForSide('opponent')),
      defending: true, direct: !pair.target, atk: attacker.currentAtk, opposingLP: this.playerLP,
      inAttackPosition: attacker.position === 'attack',
      canSet: !attacker.isLinkMonster && !attacker.isToken,
      attackers: offensive.length,
      highest: Math.max(0, ...offensive.map(({ card }) => card.currentAtk)),
      defender: visible ? (target.position === 'attack' ? target.currentAtk : target.currentDef) : null,
      defendingInAttack: Boolean(visible && target.position === 'attack'),
      deckSize: this.opponentDeck.length
    };
  }

  _aiDamageStep() {
    const pair = this._battlePair;
    if (!pair || !this._nativeBattleLifecycle.damageStepActive) return null;
    const attacker = this._resolveCard(pair.attacker);
    const target = this._resolveCard(pair.target);
    if (!attacker || attacker.isSetFaceDown || (pair.target && (!target || target.isSetFaceDown))) return null;
    const attacking = attacker.controllerId === 'opponent';
    if (target ? target.controllerId === attacker.controllerId : !attacking) return null;
    if (this.runtime.turnEffects?.waboku(attacking ? this.playerController : 1 - this.playerController)) return null;
    return { own: attacking ? attacker : target, other: attacking ? target : attacker,
      attacking, opposingLP: this.playerLP, board: this._aiBattleBoard() };
  }

  _aiAttackTarget(prompt) {
    const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L } = this.runtime.constants;
    if (!this._aiAttacker || this.aiDifficulty === 'easy' || this.currentTurn !== 'opponent'
      || prompt !== this.runtime.pendingPrompt || prompt.player !== this.controllerForSide('opponent')
      || ![M.SELECT_YESNO, M.SELECT_CARD].includes(prompt.type)) return null;
    const attacker = this.getMonsterEntries('opponent').find(entry => entry.card.uid === this._aiAttacker.uid)?.card;
    if (!attacker) return null;
    if (prompt.type === M.SELECT_YESNO) {
      if (![30, 30n].includes(prompt.description) || !this._nativeBattleLifecycle.replayOffered
        || this._resolveCard(this._battlePair?.attacker)?.uid !== attacker.uid) return null;
      const defenders = this.getMonsterEntries('player').map(entry => entry.card);
      const yes = continueNativeAttack(attacker, defenders, this._aiAttacker.direct, this.aiDifficulty,
        this.runtime.turnEffects?.waboku(this.playerController), this._aiBattleBoard());
      return { type: R.SELECT_YESNO, yes };
    }
    // Costs and choices made for another player's attack are independent.
    const hint = this.runtime.selectionHint;
    if (hint?.player !== prompt.player || ![549, 549n].includes(hint.id) || prompt.min !== 1 || prompt.max !== 1
      || !prompt.selects.every(ref => ref.controller === this.playerController
        && ref.location === L.MZONE && ref.overlay_sequence == null)) return null;
    const board = this._aiBattleBoard();
    board.followers = board.monsters.filter(card => card.controllerId === 'opponent'
      && card.uid !== attacker.uid && card.position === 'attack' && this._aiAttacker.offered.includes(card.uid));
    const index = chooseBattleTarget(prompt, attacker, ref => this._resolveCard(ref), this.aiDifficulty, this.playerLP,
      this.runtime.turnEffects?.waboku(this.playerController), board);
    return index == null ? null : { type: R.SELECT_CARD, indicies: [index] };
  }

  _chooseAICommand(prompt) {
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    const pick = (type, action, index = null) => ({ type, action, index });
    const best = (list, reserve = false) => list
      .map((card, index) => ({ card, index, value: this._resolveCard(card)?.currentAtk || 0 }))
      .filter(({ card }) => !reserve || this.aiDifficulty === 'easy'
        || !keepNativeHandTrap(card, this.runtime.options?.cardReader))
      .sort((a, b) => b.value - a.value)[0]?.index;
    if (prompt.type === M.SELECT_BATTLECMD) {
      const defenders = this.getMonsterEntries('player').map(entry => entry.card);
      const index = chooseBattleCommand(prompt, ref => this._resolveCard(ref), defenders, this.aiDifficulty, this.playerLP,
        this.runtime.turnEffects?.waboku(this.playerController), this._aiBattleBoard());
      if (index != null) {
        this._rememberAttacker(prompt,index);
        return pick(R.SELECT_BATTLECMD, B.SELECT_BATTLE, index);
      }
      if (prompt.to_m2) return pick(R.SELECT_BATTLECMD, B.TO_M2);
      if (prompt.to_ep) return pick(R.SELECT_BATTLECMD, B.TO_EP);
      if (prompt.chains.length) return pick(R.SELECT_BATTLECMD, B.SELECT_CHAIN, 0);
    } else {
      this._aiActionCount += 1;
      if (this._aiActionCount <= 16) {
        // Preserve the original wire index when keeping hand traps available.
        const summon = best(prompt.summons, true);
        if (summon != null) return pick(R.SELECT_IDLECMD, I.SELECT_SUMMON, summon);
        if (prompt.special_summons.length) {
          const index = best(prompt.special_summons);
          this._summonProcedure = this._resolveCard(prompt.special_summons[index])?.isPendulumScale ? 'pendulum' : null;
          return pick(R.SELECT_IDLECMD, I.SELECT_SPECIAL_SUMMON, index);
        }
        const opposingBackRow = Boolean(this.playerFieldSpell || this.playerSpells.some(Boolean));
        const activation = prompt.activates.findIndex(ref =>
          !reserveNativeResponse(ref, opposingBackRow, this.runtime.options?.cardReader)
          && !(prompt.to_bp && this.aiDifficulty !== 'easy' && ref.location === 4
            && preserveMultipleAttacks(ref,this._resolveCard(ref),this.getMonsterEntries('player').map(e => e.card))));
        if (activation >= 0) return pick(R.SELECT_IDLECMD, I.SELECT_ACTIVATE, activation);
        const set = best(prompt.monster_sets, true);
        if (set != null) return pick(R.SELECT_IDLECMD, I.SELECT_MONSTER_SET, set);
        if (prompt.spell_sets.length) return pick(R.SELECT_IDLECMD, I.SELECT_SPELL_SET, 0);
      }
      if (prompt.to_bp) return pick(R.SELECT_IDLECMD, I.TO_BP);
      if (prompt.to_ep) return pick(R.SELECT_IDLECMD, I.TO_EP);
      // When a phase change is unavailable, choose an offered action even after
      // the heuristic budget. The core decides whether it is repeatable.
      if (prompt.summons.length) return pick(R.SELECT_IDLECMD, I.SELECT_SUMMON, best(prompt.summons));
      if (prompt.special_summons.length) return pick(R.SELECT_IDLECMD, I.SELECT_SPECIAL_SUMMON, best(prompt.special_summons));
      if (prompt.monster_sets.length) return pick(R.SELECT_IDLECMD, I.SELECT_MONSTER_SET, best(prompt.monster_sets));
      if (prompt.spell_sets.length) return pick(R.SELECT_IDLECMD, I.SELECT_SPELL_SET, 0);
      if (prompt.pos_changes.length) return pick(R.SELECT_IDLECMD, I.SELECT_POS_CHANGE, 0);
      if (prompt.activates.length) return pick(R.SELECT_IDLECMD, I.SELECT_ACTIVATE, 0);
    }
    throw new Error('Native command prompt offers no executable action');
  }

  _activationCandidates(side) {
    const M = this.runtime?.constants.OcgMessageType;
    const prompt = this._prompt;
    if (!M || !prompt || this.sideForPlayer(prompt.player) !== side) return [];
    return prompt.type === M.SELECT_IDLECMD ? prompt.activates : prompt.type === M.SELECT_BATTLECMD ? prompt.chains : [];
  }
  _effectDescription(reference, fallback = '') {
    if (scaleActivation(reference)) return 'Placer en Échelle Pendule';
    const string = nativeEffectStringReference(reference?.description);
    return string ? this._getMetadata(string.code).strings?.[string.index] || fallback : fallback;
  }
  getAvailableActions(side = 'player') {
    const available = { normalSummonCardUids: [], monsterSetCardUids: [], spellSetCardUids: [],
      spellActivationCardUids: [], specialSummonCardUids: [], positionChangeCardUids: [],
      normalSetCardUids: [], nativeActions: [], monsterEffects: [], fusionExtraUids: [], synchroExtraUids: [], xyzExtraUids: [], linkExtraUids: [],
      canShuffleHand: false,
      attackCardUids: [], directAttackCardUids: [], canPendulumSummon: false, canBattlePhase: false, canMainPhase2: false, canEndPhase: false };
    const prompt = this._prompt;
    const M = this.runtime?.constants.OcgMessageType;
    if (!prompt || !M || this.nativeError || this._duelEnded || this.isResolvingAction
      || this.sideForPlayer(prompt.player) !== side) return available;
    const uids = references => (references || []).map(card => this._resolveCard(card)?.uid).filter(Boolean);
    const special = specialSummonEntries(prompt.special_summons || []);
    if (prompt.type === M.SELECT_IDLECMD) {
      available.normalSummonCardUids = uids(prompt.summons);
      available.monsterSetCardUids = uids(prompt.monster_sets);
      available.normalSetCardUids = available.monsterSetCardUids;
      available.spellSetCardUids = uids(prompt.spell_sets);
      available.specialSummonCardUids = uids(special.map(([, ref]) => ref));
      available.positionChangeCardUids = uids(prompt.pos_changes);
      available.canBattlePhase = prompt.to_bp;
      available.canShuffleHand = prompt.shuffle === true;
      available.canEndPhase = prompt.to_ep;
      for (const [, reference] of special) {
        const card = this._resolveCard(reference);
        if (card?.extra_type) available[`${card.extra_type}ExtraUids`].push(card.uid);
        if (card?.isPendulumScale) available.canPendulumSummon = true;
      }
    } else if (prompt.type === M.SELECT_BATTLECMD) {
      available.attackCardUids = uids(prompt.attacks);
      available.directAttackCardUids = uids(prompt.attacks.filter(attack => attack.can_direct === true));
      available.canMainPhase2 = prompt.to_m2;
      available.canEndPhase = prompt.to_ep;
    }
    for (const reference of this._activationCandidates(side)) {
      const card = this._resolveCard(reference);
      if (card?.card_type === 'monster' && ['monster_zone', 'extra_monster_zone'].includes(card.location)) {
        available.monsterEffects.push({ cardUid: card.uid, zoneIndex: card.zoneIndex,
          zoneType: card.location === 'extra_monster_zone' ? 'extra' : 'main', description: reference.description });
      } else if (card) available.spellActivationCardUids.push(card.uid);
    }
    const lists = prompt.type === M.SELECT_IDLECMD
      ? [['summons', 'SELECT_SUMMON'], ['special_summons', 'SELECT_SPECIAL_SUMMON'],
        ['pos_changes', 'SELECT_POS_CHANGE'], ['monster_sets', 'SELECT_MONSTER_SET'],
        ['spell_sets', 'SELECT_SPELL_SET'], ['activates', 'SELECT_ACTIVATE']]
      : [['attacks', 'SELECT_BATTLE'], ['chains', 'SELECT_ACTIVATE']];
    const labels = { SELECT_SUMMON: 'Invoquer', SELECT_SPECIAL_SUMMON: 'Invoquer spécialement',
      SELECT_POS_CHANGE: 'Changer la position', SELECT_MONSTER_SET: 'Poser', SELECT_SPELL_SET: 'Poser',
      SELECT_ACTIVATE: 'Activer', SELECT_BATTLE: 'Attaquer avec' };
    for (const [list, kind] of lists) {
      const entries = list === 'special_summons' ? special : (prompt[list] || []).entries();
      for (const [index, reference] of entries) {
        const card = this._resolveCard(reference);
        const description = reference.description;
        const effectLabel = this._effectDescription(reference);
        // The engine offers a Gemini Summon from the Monster Zone, using
        // the same SELECT_SUMMON opcode as a Normal Summon from hand.
        const verb = kind === 'SELECT_SUMMON' && reference.location === this.runtime.constants.OcgLocation.MZONE
          ? 'Invocation Normale Gémeau de' : kind === 'SELECT_SPECIAL_SUMMON' && card?.isPendulumScale
            ? 'Invocation Pendule avec' : labels[kind];
        available.nativeActions.push(frozen({ id: `${this._duelGeneration}:${this._promptSerial}:${prompt.type}:${list}:${index}`,
          kind, cardUid: card?.uid, card, description,
          label: `${verb} ${card?.name || 'une carte'}${effectLabel ? ` : ${effectLabel}` : ''}`,
          nativeRef: frozen({ ...reference }), index, list }));
      }
    }
    return available;
  }
  canActivateSpell(card, side = 'player') {
    return !this.isResolvingAction && this._activationCandidates(side).some(reference => this._matchesCard(reference, card));
  }
  canActivatePendulumScale(card, side = 'player', zoneIndex = null) {
    if (!card?.isPendulumMonster || card.location !== 'hand' || !SIDES.includes(side)
      || this.isResolvingAction || this._duelEnded || this.nativeError) return false;
    const zones = this.getSideState(side).spells;
    const disabled = this._disabledFieldMask >>> (16 * this.controllerForSide(side) + 8);
    if (![0, 4].some(index => (zoneIndex == null || zoneIndex === index)
      && !zones[index] && !(disabled & (1 << index)))) return false;
    return this._activationCandidates(side).some(ref => scaleActivation(ref) && this._matchesCard(ref, card));
  }
  canSetSpell(card, side = 'player') { return this.getAvailableActions(side).spellSetCardUids.includes(card?.uid); }
  async activateNativeAction(id, side = 'player') {
    if (!this.isDuelGenerationCurrent(this._duelGeneration)) return false;
    const action = this.getAvailableActions(side).nativeActions.find(candidate => candidate.id === id);
    if (!action || !this._prompt) return false;
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    const idle = this._prompt.type === M.SELECT_IDLECMD;
    const response = { type: idle ? R.SELECT_IDLECMD : R.SELECT_BATTLECMD,
      action: idle ? I[action.kind] : action.kind === 'SELECT_ACTIVATE' ? B.SELECT_CHAIN : B[action.kind],
      index: action.index };
    if (!this._validateResponse(this._prompt, response)) return false;
    this._summonProcedure = action.kind === 'SELECT_SPECIAL_SUMMON' && action.card?.isPendulumScale ? 'pendulum' : null;
    return this._applyPlayerResponse(response);
  }
  getPendulumOptions(side = 'player') {
    return { valid: this.getAvailableActions(side).canPendulumSummon,
      fromHand: [], fromExtraDeck: [], nativeSelectionRequired: true };
  }
  getPendulumScales(side = 'player') {
    const spells = this.getSideState(side).spells;
    // MR5 scales occupy the actual outer Spell/Trap zones. A single scale
    // must never be projected into both sides of the Pendulum pair.
    return { left: spells[0]?.isPendulumScale ? spells[0] : null,
      right: spells[4]?.isPendulumScale ? spells[4] : null };
  }

  async _submitCommand(kind, listName, card, side = 'player', intent = null) {
    if (!this.isDuelGenerationCurrent(this._duelGeneration)) return false;
    if (!this.runtime || this._duelEnded || this.nativeError || this.isResolvingAction || !card) return false;
    const prompt = this._prompt;
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    if (!prompt || this.sideForPlayer(prompt.player) !== side) return false;
    const idle = prompt.type === M.SELECT_IDLECMD;
    const battle = prompt.type === M.SELECT_BATTLECMD;
    if (!idle && !battle) return false;
    const candidates = idle ? prompt[listName] : listName === 'activates' ? prompt.chains : listName === 'attacks' ? prompt.attacks : [];
    const indices = (candidates || []).map((candidate, index) => this._matchesCard(candidate, card)
      && (!intent?.scale || scaleActivation(candidate)) ? index : -1).filter(index => index >= 0);
    if (!indices.length) return false;
    let index = indices[0];
    if (indices.length > 1 && kind !== 'SELECT_SPECIAL_SUMMON') {
      this.isResolvingAction = true;
      const generation = this._duelGeneration;
      let choice;
      try {
        choice = await this.callbacks.onDecision({ type: 'native-action-effect', side,
          title: card.name, anchorUid: card.uid, description: 'Choisissez l’effet à activer.', required: false,
          choices: indices.map((value, offset) => ({ value,
            label: this._effectDescription(candidates[value], `Effet ${offset + 1}`) })) });
      } finally {
        if (this.isDuelGenerationCurrent(generation) && prompt === this._prompt) {
          this.isResolvingAction = false;
          // The decision UI dismissed while this command was locked. Without
          // another core message a cancellation would leave all controls off.
          if (!Number.isInteger(choice) || !indices.includes(choice)) this.stateChanged();
        }
      }
      if (!this.isDuelGenerationCurrent(generation) || prompt !== this._prompt) return false;
      // Modal dismissal, booleans and numeric-looking strings are not consent
      // to activate an effect or pay its cost. Only an offered typed index is.
      index = Number.isInteger(choice) && indices.includes(choice) ? choice : -1;
      if (index < 0) return false;
    }
    const response = { type: idle ? R.SELECT_IDLECMD : R.SELECT_BATTLECMD,
      action: idle ? I[kind] : kind === 'SELECT_ACTIVATE' ? B.SELECT_CHAIN : B[kind], index };
    if (!this._validateResponse(prompt, response)) return false;
    this._intent = intent?.place ? { ...intent, placeCode: card.nativeCode } : intent;
    this._summonProcedure = kind === 'SELECT_SPECIAL_SUMMON' && card.isPendulumScale ? 'pendulum' : null;
    return this._applyPlayerResponse(response);
  }
  _handCard(uid, side = 'player') { return this.getSideState(side).hand.find(card => card.uid === uid); }
  _placement(side, location, sequence) { return { player: this.controllerForSide(side), location, sequence }; }
  _handCommand(kind, list, uid, zoneIndex, zone) {
    // Omission delegates placement to the core. Reject malformed clicks
    // before a Tribute or other cost, without coercing them into zone 0.
    if (!this.runtime || (zoneIndex !== undefined && !mainZoneIndex(zoneIndex))) return false;
    const intent = zoneIndex === undefined ? null
      : { place: this._placement('player', this.runtime.constants.OcgLocation[zone], Number(zoneIndex)) };
    return this._submitCommand(kind, list, this._handCard(uid), 'player', intent);
  }
  async summonMonster(uid, zoneIndex) {
    return this._handCommand('SELECT_SUMMON', 'summons', uid, zoneIndex, 'MZONE');
  }
  async setMonsterFaceDown(uid, zoneIndex) {
    return this._handCommand('SELECT_MONSTER_SET', 'monster_sets', uid, zoneIndex, 'MZONE');
  }
  async playSpellTrap(uid, zoneIndex) {
    return this._handCommand('SELECT_ACTIVATE', 'activates', uid, zoneIndex, 'SZONE');
  }
  async setSpellTrapFaceDown(uid, zoneIndex) {
    return this._handCommand('SELECT_SPELL_SET', 'spell_sets', uid, zoneIndex, 'SZONE');
  }
  async activateFieldSpellFromHand(uid, side = 'player') {
    const card = SIDES.includes(side) && this._handCard(uid, side);
    if (!card?.isFieldSpell) return false;
    return this._submitCommand('SELECT_ACTIVATE', 'activates', card, side, {
      place: this._placement(side, this.runtime.constants.OcgLocation.SZONE, 5) });
  }
  async setFieldSpellFaceDownFromHand(uid, side = 'player') {
    const card = SIDES.includes(side) && this._handCard(uid, side);
    if (!card?.isFieldSpell) return false;
    return this._submitCommand('SELECT_SPELL_SET', 'spell_sets', card, side, {
      place: this._placement(side, this.runtime.constants.OcgLocation.SZONE, 5) });
  }
  async activateSetFieldSpell(side = 'player') {
    return this._submitCommand('SELECT_ACTIVATE', 'activates', this[`${side}FieldSpell`], side);
  }
  async activateSetSpellTrap(zoneIndex, side = 'player') {
    if (!SIDES.includes(side) || !mainZoneIndex(zoneIndex)) return false;
    return this._submitCommand('SELECT_ACTIVATE', 'activates', this.getSideState(side).spells[zoneIndex], side);
  }
  async activatePendulumScale(uid, zoneIndex, side = 'player') {
    const card = SIDES.includes(side) && this._handCard(uid, side);
    if (!this.canActivatePendulumScale(card, side, zoneIndex)) return false;
    return this._submitCommand('SELECT_ACTIVATE', 'activates', card, side, {
      scale: true, place: zoneIndex == null ? null : this._placement(side, this.runtime.constants.OcgLocation.SZONE, zoneIndex) });
  }
  async activateMonsterEffect(reference, side = 'player') {
    return this._submitCommand('SELECT_ACTIVATE', 'activates', this._commandMonster(side, reference), side);
  }
  async toggleMonsterPosition(reference, side = 'player') {
    return this._submitCommand('SELECT_POS_CHANGE', 'pos_changes', this._commandMonster(side, reference), side);
  }
  async summonExtraDeck(uid, side = 'player') {
    const card = [...this.getSideState(side).extraDeck, ...this.getSideState(side).faceUpExtraDeck].find(card => card.uid === uid);
    return this._submitCommand('SELECT_SPECIAL_SUMMON', 'special_summons', card, side);
  }
  async performPendulumSummon(side = 'player', requestedUids = null) {
    if (requestedUids !== null) {
      if (!Array.isArray(requestedUids) || !requestedUids.length || new Set(requestedUids).size !== requestedUids.length
        || side !== 'player') return false;
      const held = new Set([...this.playerHand, ...this.playerFaceUpExtraDeck].map(card => card.uid));
      if (![...requestedUids].every(uid => held.has(uid))) return false;
    }
    const reference = this._prompt?.special_summons?.find(reference => this._resolveCard(reference)?.isPendulumScale);
    return this._submitCommand('SELECT_SPECIAL_SUMMON', 'special_summons', this._resolveCard(reference), side,
      { pendulumCards: requestedUids?.slice() });
  }
  _commandMonster(side, reference) {
    // Reject malformed clicks before any non-refundable cost. Normalizing
    // e.g. false or an empty string with Number() would pick zone zero.
    if (!SIDES.includes(side)) return null;
    if (reference && typeof reference === 'object') {
      if (reference.zoneType != null && !['main', 'extra', 'extra_monster'].includes(reference.zoneType)) return null;
      const index = reference.zoneIndex ?? reference.index;
      if (!Number.isInteger(index) && !(typeof index === 'string' && /^\d+$/.test(index))) return null;
    } else if (!Number.isInteger(reference)
      && !(typeof reference === 'string' && /^(?:(?:main|extra|extra_monster):)?\d+$/.test(reference))) return null;
    const card = this.getMonsterEntry(side, reference)?.card;
    const uid = reference.card?.uid ?? reference.cardUid ?? reference.uid;
    return uid == null || uid === card?.uid ? card : null;
  }
  async executeAttack(attackerReference, defenderReference) {
    const attacker = this._commandMonster('player', attackerReference);
    if (!attacker) return false;
    // Omission lets the core ask for a target. An explicit null requests a
    // direct attack, which only SELECT_BATTLECMD can authorize for this card.
    let intent = null;
    if (defenderReference === null) {
      if (!this.getAvailableActions().directAttackCardUids.includes(attacker.uid)) return false;
      intent = { attackTarget: null };
    } else if (defenderReference !== undefined) {
      const defender = this._commandMonster('opponent', defenderReference);
      if (!defender) return false;
      const { controller, location, sequence } = defender.nativeRef;
      intent = { attackTarget: { uid: defender.uid, nativeRef: { controller, location, sequence } } };
    }
    return this._submitCommand('SELECT_BATTLE', 'attacks', attacker, 'player', intent);
  }
  async shuffleHand() {
    if (!this.getAvailableActions('player').canShuffleHand) return false;
    const { OcgResponseType: R, SelectIdleCMDAction: I } = this.runtime.constants;
    return this.respondNative({ type: R.SELECT_IDLECMD, action: I.SHUFFLE, index: null });
  }
  async changePhase(phase) {
    if (!this.isDuelGenerationCurrent(this._duelGeneration)) return false;
    if (!this.runtime || this.isResolvingAction || this._duelEnded || this.nativeError) return false;
    const prompt = this._prompt;
    if (!prompt || this.sideForPlayer(prompt.player) !== 'player') return false;
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I, SelectBattleCMDAction: B } = this.runtime.constants;
    let response = null;
    if (prompt.type === M.SELECT_IDLECMD && phase === 'battle' && prompt.to_bp) response = { type: R.SELECT_IDLECMD, action: I.TO_BP, index: null };
    if (prompt.type === M.SELECT_IDLECMD && phase === 'end' && prompt.to_ep) response = { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
    if (prompt.type === M.SELECT_BATTLECMD && phase === 'main2' && prompt.to_m2) response = { type: R.SELECT_BATTLECMD, action: B.TO_M2, index: null };
    if (prompt.type === M.SELECT_BATTLECMD && phase === 'end' && prompt.to_ep) response = { type: R.SELECT_BATTLECMD, action: B.TO_EP, index: null };
    if (!response) return false;
    return this._applyPlayerResponse(response);
  }
  async respondNative(response) {
    if (!this.isDuelGenerationCurrent(this._duelGeneration)) return false;
    if (!this.runtime || this.nativeError || this.isResolvingAction || !this._prompt
      || this.runtime.pendingPrompt !== this._prompt || this._prompt.player !== this.playerController
      || !this._validateResponse(this._prompt, response)) return false;
    return this._applyPlayerResponse(response);
  }

  getSideState(side) {
    return { hand: this[`${side}Hand`], deck: this[`${side}Deck`], monsters: this[`${side}Monsters`],
      spells: this[`${side}Spells`], graveyard: this[`${side}Graveyard`], extraDeck: this[`${side}ExtraDeck`],
      faceUpExtraDeck: this[`${side}FaceUpExtraDeck`], extraMonsters: this.field.getControlledExtraMonsters(side) };
  }
  getMonsterEntries(side, { faceUpOnly = false } = {}) {
    return [...this[`${side}Monsters`].map((card, zoneIndex) => card && { card, zoneType: 'main', zoneIndex }),
      ...this.extraMonsterZones.map((entry, zoneIndex) => entry?.controllerId === side && { card: entry.card, zoneType: 'extra', zoneIndex })]
      .filter(entry => entry && (!faceUpOnly || !entry.card.isSetFaceDown));
  }
  getControlledFieldCards(side) {
    return [...this.getMonsterEntries(side).map(entry => entry.card), ...this[`${side}Spells`].filter(Boolean),
      ...[this[`${side}FieldSpell`]].filter(Boolean)];
  }
  normalizeMonsterZoneReference(reference, defaultZoneType = 'main') {
    if (reference && typeof reference === 'object') {
      const zoneIndex = Number(reference.zoneIndex ?? reference.index);
      return Number.isInteger(zoneIndex) ? { zoneType: ['extra', 'extra_monster'].includes(reference.zoneType) ? 'extra' : 'main', zoneIndex } : null;
    }
    if (typeof reference === 'string' && reference.includes(':')) {
      const [zoneType, index] = reference.split(':');
      return this.normalizeMonsterZoneReference({ zoneType, zoneIndex: index });
    }
    const zoneIndex = Number(reference);
    return Number.isInteger(zoneIndex) ? { zoneType: defaultZoneType, zoneIndex } : null;
  }
  getMonsterEntry(side, reference, defaultZoneType = 'main') {
    const normalized = this.normalizeMonsterZoneReference(reference, defaultZoneType);
    return normalized ? this.getMonsterEntries(side).find(entry => entry.zoneType === normalized.zoneType && entry.zoneIndex === normalized.zoneIndex) || null : null;
  }
  getMonsterZoneKey(reference) {
    const normalized = this.normalizeMonsterZoneReference(reference);
    return normalized ? `${normalized.zoneType}:${normalized.zoneIndex}` : null;
  }
  hasMonsterAttacked(reference) {
    const card = reference?.card || this.getMonsterEntry(this.currentTurn, reference)?.card;
    if (!card) return false;
    const prompt = this._prompt;
    const M = this.runtime?.constants.OcgMessageType;
    // The existing UI uses this method to gate attack selection. Native attacks
    // are authoritative even for monsters allowed several attacks in one turn.
    if (prompt?.type === M?.SELECT_BATTLECMD) return !prompt.attacks.some(candidate => this._matchesCard(candidate, card));
    return Boolean(card.hasAttacked);
  }
  hasAvailablePlayerAction() {
    const actions = this.getAvailableActions();
    return Object.values(actions).some(value => Array.isArray(value) ? value.length : value === true);
  }
  canStartFieldSpellAction(side) {
    return Boolean(this._prompt && !this.isResolvingAction && !this.nativeError && !this._duelEnded
      && this._prompt.type === this.runtime?.constants.OcgMessageType.SELECT_IDLECMD
      && this.sideForPlayer(this._prompt.player) === side);
  }
  getFieldSpellForSide(side) { return this[`${side}FieldSpell`]; }
  getOpponentSide(side) { return side === 'player' ? 'opponent' : 'player'; }
  // Mid-duel card injection and synthetic outcomes are intentionally absent
  // from the native protocol. Surrender terminates the local session explicitly.
  addCardToHand() { this.log('L’ajout de cartes pendant un duel natif est indisponible.', 'system'); return null; }
  drawCard() { return null; }
  discardCard() { return false; }
  selectSummonTribute() { return false; }
  selectSynchroMaterial() { return false; }
  cancelSummonTribute() { return false; }
  cancelExtraSummon() { return false; }
  async performXyzSummon(side, uid) { return this.summonExtraDeck(uid, side); }
  async performLinkSummon(side, uid) { return this.summonExtraDeck(uid, side); }
  endGame(winner, reason = 'surrender') {
    if (this._duelEnded || reason !== 'surrender' || !SIDES.includes(winner)) return false;
    this.winner = winner;
    this.endReason = reason;
    this._duelEnded = true;
    this.isResolvingAction = this.isResolvingEffect = false;
    this._duelGeneration += 1;
    this.runtime?.close();
    this.pendingNativeDecision = this._prompt = null;
    this.stateChanged();
    this._notifyGameOver();
    return true;
  }
  _notifyGameOver() {
    if (this._gameOverNotified) return;
    this._gameOverNotified = true;
    this.callbacks.onGameOver(this.winner, { winner: this.winner,
      loser: this.winner === 'draw' ? null : this.getOpponentSide(this.winner),
      reason: this.endReason, source: this.engine, nativeReason: this.nativeWinReason });
  }
  cancelPendingAsyncWork() { this._duelGeneration += 1; }
  dispose() {
    this.cancelPendingAsyncWork();
    this._duelEnded = true;
    this.runtime?.close();
    this.pendingNativeDecision = this._prompt = null;
  }
}

export default NativeDuelGame;

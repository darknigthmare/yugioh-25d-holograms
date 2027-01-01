import { loadJapaneseNames } from '../src/ui/CardIdentity.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { DuelGame } from '../src/game.js';
import { boardSequenceRequest } from '../src/ui/BoardSequenceEditor.js';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { NATIVE_CARDS } from '../src/core/native/NativeCardRegistry.js';
import { MatchController } from '../src/ui/MatchController.js';
import { renderSideTools } from '../src/ui/MatchSideDeck.js';
import { duelThreeSave } from '../scripts/match-duel3-fixture.mjs';
import { validateCustomDeck } from '../src/ui/DeckBuilderRules.js';
import { normalizeStrictCardId } from '../src/core/StrictCardRegistry.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { isSupportedNativeCatalogueCard, createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { TCGMatchClock } from '../src/ui/TCGMatchClock.js';
import { duelPhaseActions } from '../src/ui/DuelPhaseActions.js';
import { getDuelistAvatar, DEFAULT_DUELIST_AVATAR_ID } from '../src/content/DuelistAvatarCatalog.js';

const mainSource = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const nativeResources = loadNativeCardResources({ fetch: async path => (
  new Response(readFileSync(new URL(`../public${path}`, import.meta.url)))
) });
const trustedResources = await nativeResources;
const trustedTcgPolicy = createTcgFormatPolicy(trustedResources);

function productionFunction(name) {
  const match = mainSource.match(new RegExp(`(?:async )?function ${name}\\([^]*?\\n\\}`));
  assert.ok(match, `missing production function ${name}`);
  return match[0];
}

function betweenGamesSave({ swiss = false } = {}) {
  const normal = STARTER_CARDS.filter(card => card.card_type === 'monster' && card.type === 'Normal Monster');
  const deck = {
    mainDeck: normal.slice(0, 20).flatMap(card => [card, card]),
    extraDeck: [EXTRA_DECK_CARDS.find(card => String(card.id) === '44508094')],
    sideDeck: [STARTER_CARDS.find(card => String(card.id) === '2084239'),
      EXTRA_DECK_CARDS.find(card => String(card.id) === '77637979')]
  };
  assert.equal(validateCustomDeck(deck).valid, true);
  const controller = new MatchController();
  controller.startMatch({ playerIds: ['player', 'opponent'], firstPlayerId: 'player',
    ...(swiss ? { tournamentPolicy: 'TCG_EU_SWISS', timeLimitMinutes: 50 } : {}),
    decks: { player: deck, opponent: deck } });
  controller.recordDuelResult('opponent');
  return { controller, deck, payload: { version: 1, controller: controller.serialize(),
    selectedDeckId: 'custom', aiDifficulty: 'hard' } };
}

function element() {
  const attrs = new Map();
  const classes = new Set();
  return {
    innerHTML: '', textContent: '', disabled: false, dataset: {},
    classList: {
      add: token => classes.add(token), remove: token => classes.delete(token),
      contains: token => classes.has(token),
      toggle: (token, force = !classes.has(token)) => force ? classes.add(token) : classes.delete(token)
    },
    setAttribute: (name, value) => attrs.set(name, value),
    getAttribute: name => attrs.get(name)
  };
}

// Exercise production restore/launch handlers with the real serialized Match
// and Duel engines. Audio, rendering and automatic phase timers are unrelated
// to this transaction and are stopped at the initial-hand boundary.
function uiFixture(payload, { nativeStartGate = null, catalogueGate = null } = {}) {
  class InitialHandDuel extends DuelGame {
    constructor(callbacks, options) {
      super(callbacks, options);
      this.startPhaseFlow = () => {};
      this.scheduleAction = () => 0;
    }
  }
  class InitialHandNativeDuel extends NativeDuelGame {
    async start() {
      await nativeStartGate?.();
      // Preserve the production start guard when this test boundary releases
      // after a Swiss deadline has already disposed the native Duel.
      if (!this.runtime || this._duelEnded) return false;
      this.runtime.start();
      // Preserve real native initialization and opening draws, then stop before
      // the first command so opponent AI does not alter the registered decks.
      const batch = this.runtime.advance();
      this._processMessages(batch.messages);
      this._prompt = this.pendingNativeDecision = batch.prompt;
      this._synchronize();
      return true;
    }
  }
  const loads = { nativeModule: 0, nativeResources: 0, nativeCatalogue: 0 };
  const clockState = { wall: 1_000_000, mono: 0 };
  const intervals = new Map();
  const removals = [];
  const optionModes = [];
  class ControlledMatchClock extends TCGMatchClock {
    constructor(options) { super({ ...options, wallNow: () => clockState.wall, monotonicNow: () => clockState.mono }); }
  }
  const privateInspection = { cards: ['previous Duel inspection'], clears: 0,
    clear() { this.cards = []; this.clears += 1; } };
  const writes = new Map();
  const notices = [];
  const nodes = new Map();
  const getElement = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const templates = NATIVE_CARDS;
  const noop = () => {};
  const context = vm.createContext({
    STARTER_CARDS, EXTRA_DECK_CARDS, MatchController, renderSideTools, DuelGame: InitialHandDuel,
    validateCustomDeck, normalizeStrictCardId,
    nativeBuilderOptions: (mode = context.selectedGameMode) => {
      optionModes.push(mode);
      return { native: mode !== 'sandbox', format: mode === 'native' ? 'ALL' : 'TCG',
        ...(mode === 'strict' ? trustedTcgPolicy : {}),
        isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(trustedResources, card, section) };
    },
    loadJapaneseNames,
    ensureNativeCatalogue: async () => { loads.nativeCatalogue += 1; await catalogueGate?.(); return trustedResources; },
    activeLibraryTemplates: () => context.selectedGameMode === 'sandbox' ? [...STARTER_CARDS, ...EXTRA_DECK_CARDS] : NATIVE_CARDS,
    loadNativeDuelModule: async () => { loads.nativeModule += 1; return { NativeDuelGame: InitialHandNativeDuel }; },
    loadNativeCardResources: async () => { loads.nativeResources += 1; return nativeResources; },
    resolveOpeningFirstPlayer: async () => ({ chooser: 'player', firstPlayer: 'player' }),
    knownCardTemplates: new Map(templates.map(card => [String(card.id), card])),
    canonicalCardTemplates: new Map(templates.map(card => [normalizeStrictCardId(card.id), card])),
    STORAGE_KEYS: { activeMatch: 'active', gameMode: 'mode', duelSeries: 'series', difficulty: 'difficulty' },
    readStoredJson: () => payload,
    writeStoredValue: (key, value) => { writes.set(key, value); return true; },
    clearPersistedMatch: () => { removals.push('active'); writes.delete('active'); },
    clearDuelSave: noop, persistActiveDuel: noop,
    TCGMatchClock: ControlledMatchClock,
    setInterval: callback => { const id = intervals.size + 1; intervals.set(id, callback); return id; },
    clearInterval: id => intervals.delete(id),
    matchClock: null, matchClockInterval: null, duelLaunchGeneration: 0,
    matchController: null, pendingMatchLaunch: null, lastMatchSave: null, staleSideDeck: false,
    game: null, duelViewController: null,
    duelHUD: { reset: noop, stopEffects: noop },
    privateCardInspection: privateInspection,
    publicCardConfirmation: { clear: noop },
    boardEvents: { reset: noop, handle: noop, withContext: request => request },
    activeCampaignMissionId: null, clubMatch: null, campaignTracker: null, getMission: () => null,
    selectedDuelSeries: 'single', selectedGameMode: 'strict', selectedAiDifficulty: 'normal',
    currentSelectedDeckId: 'kaiba',
    customDeckMainIds: [], customDeckExtraIds: [], customDeckSideIds: [],
    choiceCards: ['kaiba', 'yugi', 'joey', 'custom'].map(id => ({ ...element(), dataset: { deckId: id } })),
    deckBuilderSec: element(), startBtn: element(), startModal: element(), sideDeckFeedback: element(),
    initDeckBuilderUI: noop, updateModeControls: noop,
    getDuelistAvatar, DEFAULT_DUELIST_AVATAR_ID,
    duelistAvatarProfile: { selectedAvatarId: 'yugi' }, currentOpponentAvatarId: 'kaiba',
    closeDialog: noop, openDialog: noop,
    announceStatus: message => notices.push(message),
    document: { getElementById: getElement, querySelectorAll: () => [], body: element() },
    lpAnimationFrames: new Map(), cancelAnimationFrame: noop,
    cancelUiAnimations: noop, cancelBoardAnimations: noop,
    activeDuelInProgress: false, lastDuelResult: null,
    activeDialog: null, recordedFinishedGames: new WeakSet(),
    duelPhaseActions, restartBtn: element(), nextPhaseBtn: getElement('btn-next-phase'),
    endTurnBtn: getElement('btn-end-turn'), gameoverModal: element(),
    pendingDecisionResolver: null, selectedAttackerIndex: null,
    currentDraggedUid: null, selectedHandUid: null, pendingAction: null,
    previousPendulumAvailable: false,
    actionModal: null, extraModal: null, publicZoneModal: null, settingsModal: null,
    updateUI: noop, handleGameAnimations: noop, handleGameOver: noop,
    boardSequenceRequest, requestUiDecision: noop, requestUiChainOpportunity: () => null,
    sanitizePublicLogMessage: message => message, addLogEntry: noop, handleLogSpeech: noop,
    positionMobileBoardForPlayer: noop, startBGM: noop, stopBGM: noop, stopHologramHum: noop, setBGMStyle: noop,
    window: { speechSynthesis: { cancel: noop } }
  });
  const presetBegin = mainSource.indexOf('const SANDBOX_PREMADE_DECKS =');
  const presetEnd = mainSource.indexOf('\nlet selectedGameMode =', presetBegin);
  assert.ok(presetBegin >= 0 && presetEnd > presetBegin);
  vm.runInContext(mainSource.slice(presetBegin, presetEnd), context);
  for (const name of ['isTemplateExtraDeckCard', 'canonicalCustomDeckIds', 'normalizeCustomDeckIds',
    'getCustomDeckCards', 'selectDeckChoice', 'matchPreparationChanged', 'showMatchConflict', 'persistMatchBetweenDuels',
    'updateMatchScoreboard', 'stopMatchClock', 'syncMatchClock', 'syncPendingDecisionControls', 'finishMatchAtTime',
    'restorePersistedMatchBetweenDuels', 'synchronizeDuelistAvatarAppearance', 'initGameInstance']) {
    // Module loading is the UI boundary, analogous to the existing audio and
    // rendering injection. The loaded class still runs the real WASM engine.
    const source = productionFunction(name).replace(
      "import('./src/core/native/NativeDuelGame.js')", 'loadNativeDuelModule()'
    );
    vm.runInContext(source, context);
  }
  context.openSideDeckEditor = () => { context.persistMatchBetweenDuels(); };
  return { context, writes, notices, nodes, loads, privateInspection, clockState, intervals, removals, optionModes };
}

// Use the actual Side editor coordinator and native startup. Only DOM
// painting and audio remain mocked at this boundary.
function sideFixture(payload) {
  const fixture = uiFixture(payload);
  const { context } = fixture;
  Object.assign(context, {
    structuredClone,
    sideDeckDraft: null, selectedSideDeckCard: null, firstPlayerChoice: element(),
    sideDeckScore: element(), sideDeckModal: element(), startNextDuelBtn: element(),
    abandonMatchBtn: element(), clearSideSelectionBtn: element(),
    sideDeckEditor: { querySelector: () => element() },
    nextFirstPlayerInputs: ['player', 'opponent'].map(value => ({ ...element(), value })),
    renderSideDeckEditor() {}, startHologramHum() {},
    loadNativeDuelModule: async () => ({ NativeDuelGame })
  });
  context.document.querySelector = () => context.nextFirstPlayerInputs.find(input => !input.disabled);
  context.openDialog = (dialog, focus) => { context.activeDialog = dialog; context.focus = focus; };
  context.closeDialog = dialog => { if (context.activeDialog === dialog) context.activeDialog = null; };
  for (const name of ['getCardStrategicScore', 'isExtraDeckCard', 'buildAISideDeckDraft',
    'updateNextDuelButtonState', 'openSideDeckEditor', 'startNextDuel']) {
    vm.runInContext(productionFunction(name), context);
  }
  return fixture;
}

test('Side reload keeps the already chosen starter and focuses the visible launch button when the AI decides', () => {
  const { deck, controller, payload } = betweenGamesSave();
  const withoutSide = { ...deck, sideDeck: [] };
  controller.startMatch({ decks: { player: withoutSide, opponent: withoutSide } });
  controller.recordDuelResult('player');
  controller.chooseFirstPlayer('opponent', 'player');
  const { context, nodes } = sideFixture({ ...payload, controller: controller.serialize() });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  assert.match(context.sideDeckFeedback.textContent, /Match restauré avant le Duel 2/);
  assert.match(context.sideDeckFeedback.textContent, /Vous commencerez/);
  assert.equal(nodes.get('match-status').textContent, 'MATCH · DUEL 1\nVous 1-0 IA');
  assert.equal(nodes.get('side-deck-order').textContent, 'Duel 2 · Vous commencez');
  assert.ok(context.nextFirstPlayerInputs.every(input => input.disabled));
  assert.equal(context.focus, context.startNextDuelBtn);
  assert.equal(context.startNextDuelBtn.disabled, false);
  assert.equal(context.matchController.getViewModel().nextDuel.firstPlayerId, 'player');
});

test('strict solo resume rejects an incomplete registration or Speed Duel before changing preferences', () => {
  const { deck, controller, payload } = betweenGamesSave();
  const speed = { ...deck, mainDeck: deck.mainDeck.slice(0, 20) };
  for (const setup of [{ decks: { player: deck } },
    { formatId: 'SPEED_DUEL', decks: { player: speed, opponent: speed } }]) {
    controller.startMatch(setup);
    controller.recordDuelResult('opponent');
    const { context, writes, removals } = sideFixture({ ...payload, controller: controller.serialize() });
    assert.equal(context.restorePersistedMatchBetweenDuels(), false);
    assert.equal(context.matchController, null);
    assert.equal(context.selectedDuelSeries, 'single');
    assert.equal(writes.size, 0);
    assert.equal(removals.length, 1);
  }
});

test('failed native loading restores the Side, clock and choice, then a real retry commits before the opening draw', async () => {
  const { controller, deck, payload } = betweenGamesSave({ swiss: true });
  const swapped = structuredClone(deck);
  [swapped.extraDeck[0], swapped.sideDeck[1]] = [swapped.sideDeck[1], swapped.extraDeck[0]];
  assert.equal(controller.stageSideDeck('player', swapped).valid, true);
  controller.chooseFirstPlayer('player', 'player');
  const { context, writes, removals, intervals, clockState, nodes } = sideFixture({
    ...payload, controller: controller.serialize(), clock: { version: 1, deadlineEpochMs: 1_120_000 }
  });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  assert.equal(nodes.get('side-deck-clock').textContent, 'SWISS TCG · 02:00');
  const clock = context.matchClock;
  let rejectImport, reachedImport;
  const loading = new Promise(resolve => { reachedImport = resolve; });
  context.loadNativeDuelModule = () => new Promise((_, reject) => { rejectImport = reject; reachedImport(); });
  const pending = context.startNextDuel();
  await loading;
  const saved = JSON.parse(writes.get('active'));
  const savedMatch = MatchController.deserialize(saved.controller);
  assert.equal(savedMatch.getViewModel().status, 'between_games');
  assert.deepEqual(savedMatch.getSideDeckEditorModel('player').draftDeck, swapped);
  assert.equal(savedMatch.getViewModel().nextDuel.firstPlayerId, 'player');
  const generation = context.duelLaunchGeneration;
  await context.startNextDuel();
  assert.equal(context.duelLaunchGeneration, generation, 'a second click cannot start another Duel');
  clockState.wall += 10_000;
  clockState.mono += 10_000;
  rejectImport(new Error('network unavailable'));
  await pending;
  assert.equal(removals.length, 0);
  assert.equal(context.pendingMatchLaunch, null);
  assert.equal(context.matchController.getViewModel().status, 'between_games');
  assert.equal(context.matchController.getViewModel().nextDuel.firstPlayerId, 'player');
  assert.deepEqual(context.matchController.getViewModel().scores, { player: 0, opponent: 1 });
  assert.deepEqual(context.sideDeckDraft, swapped);
  assert.equal(context.activeDialog, context.sideDeckModal);
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(context.matchClock, clock);
  assert.equal(intervals.size, 1);
  [...intervals.values()][0]();
  assert.equal(nodes.get('side-deck-clock').textContent, 'SWISS TCG · 01:50');
  const cleared = [];
  context.clearPersistedMatch = () => {
    cleared.push([context.game.runtime.started, context.game.playerHand.length]);
    writes.delete('active');
  };
  context.loadNativeDuelModule = async () => ({ NativeDuelGame });
  await context.startNextDuel();
  assert.equal(context.activeDuelInProgress, true);
  assert.equal(context.matchController.getViewModel().gameNumber, 2);
  assert.equal(context.game.playerHand.length, 5);
  assert.equal(String(context.game.playerExtraDeck[0].id), String(swapped.extraDeck[0].id));
  assert.equal(writes.has('active'), false);
  assert.deepEqual(cleared, [[true, 0]]);
  context.game.dispose();
});

test('a Swiss cutoff before the Side launch click stays between Duels and cannot append a phantom Duel', async () => {
  const { controller, payload } = betweenGamesSave({ swiss: true });
  controller.chooseFirstPlayer('player', 'player');
  const { context, clockState, writes } = sideFixture({
    ...payload, controller: controller.serialize(), clock: { version: 1, deadlineEpochMs: 1_001_000 }
  });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  clockState.wall += 1000;
  clockState.mono += 1000;
  await context.startNextDuel();
  const result = context.matchController.getViewModel();
  assert.equal(result.isDoubleLoss, true);
  assert.equal(result.gameNumber, 1);
  assert.equal(result.games.length, 1);
  assert.equal(result.currentDuel.completed, true);
  assert.equal(context.game, null);
  assert.equal(writes.has('active'), false);
});

function renderSideFixture(context) {
  const node = () => ({
    ...element(), children: [], dataset: {},
    focus() { context.document.activeElement = this; },
    scrollIntoView() {},
    appendChild(child) { this.children.push(child); },
    append(...children) { this.children.push(...children); },
    addEventListener(name, listener) { this[name] = listener; },
    contains(target) { return this === target || this.children.some(child => child.contains(target)); }
  });
  const editor = node();
  Object.defineProperty(editor, 'innerHTML', { set() { this.children = []; } });
  editor.querySelector = selector => editor.children.find(child => '.' + child.className === selector) || null;
  context.sideDeckEditor = editor;
  context.document.createElement = node;
  vm.runInContext(productionFunction('renderSideDeckEditor'), context);
  context.renderSideDeckEditor();
  return editor;
}

test('the Side editor ignores detached buttons and stops an exchange at the exact Swiss deadline', () => {
  const { payload } = betweenGamesSave({ swiss: true });
  const { context, clockState, writes } = sideFixture({
    ...payload, clock: { version: 1, deadlineEpochMs: 1_001_000 }
  });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  const editor = renderSideFixture(context);
  const original = structuredClone(context.sideDeckDraft);
  const firstMain = editor.children[1].children[0].children[1].children[0];
  const sideButton = () => editor.children[2].children[1].children[0];
  const staleButton = sideButton();
  firstMain.click();
  assert.equal(context.selectedSideDeckCard.section, 'mainDeck');
  assert.equal(editor.contains(staleButton), false);
  staleButton.click();
  assert.deepEqual(context.sideDeckDraft, original);
  assert.equal(context.selectedSideDeckCard.section, 'mainDeck');
  clockState.wall += 1000;
  clockState.mono += 1000;
  sideButton().click();
  assert.deepEqual(context.sideDeckDraft, original);
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  assert.equal(writes.has('active'), false);
});

test('Duel 3 editor resets only the intended swaps and rejects stale or late reset clicks', () => {
  const { controller, deck, payload } = betweenGamesSave({ swiss: true });
  const duel2 = structuredClone(deck);
  [duel2.mainDeck[0], duel2.sideDeck[0]] = [duel2.sideDeck[0], duel2.mainDeck[0]];
  controller.chooseFirstPlayer('player', 'opponent');
  assert.ok(controller.prepareNextDuel({ player: duel2 }).valid);
  controller.recordDuelResult('player');
  controller.chooseFirstPlayer('opponent', 'player');
  const draft = structuredClone(duel2);
  [draft.extraDeck[0], draft.sideDeck[1]] = [draft.sideDeck[1], draft.extraDeck[0]];
  assert.ok(controller.stageSideDeck('player', draft).valid);
  const { context, clockState, writes } = sideFixture({
    ...payload, controller: controller.serialize(), clock: { version: 1, deadlineEpochMs: 1_001_000 }
  });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  const editor = renderSideFixture(context);
  const summary = () => editor.querySelector('.side-deck-summary');
  const reset = baseline => summary().children.find(child => child.dataset.reset === baseline);
  const persisted = () => MatchController.deserialize(JSON.parse(writes.get('active')).controller);
  const baselineRows = id => summary().children.filter(child => child.dataset.baseline === id);
  const initial = () => summary().children.find(child => child.className === 'side-deck-registration');
  assert.match(initial().textContent, /^2 échanges par rapport au Duel 1$/);
  assert.equal(baselineRows('registered').length, 2);
  assert.equal(baselineRows('active').length, 1);
  assert.ok(baselineRows('registered')[0].textContent.includes(duel2.mainDeck[0].name));
  assert.ok(baselineRows('registered')[1].textContent.includes(draft.extraDeck[0].name));
  const stale = reset('registered');
  assert.ok(stale);
  reset('active').click();
  assert.match(initial().textContent, /^1 échange par rapport au Duel 1$/);
  assert.equal(baselineRows('registered').length, 1);
  assert.equal(baselineRows('active').length, 0);
  assert.deepEqual(context.sideDeckDraft, duel2);
  assert.equal(context.document.activeElement, summary());
  assert.equal(reset('active'), undefined);
  stale.click();
  assert.deepEqual(context.sideDeckDraft, duel2);
  assert.equal(persisted().getSideDeckEditorModel('player').hasStagedChanges, false);
  reset('registered').click();
  assert.equal(reset('registered'), undefined);
  assert.equal(initial().textContent, 'Composition du Duel 1 rétablie');
  assert.equal(baselineRows('registered').length, 0);
  assert.equal(baselineRows('active').length, 1);
  assert.deepEqual(context.sideDeckDraft, deck);
  assert.deepEqual(persisted().getSideDeckEditorModel('player').draftDeck, deck);
  assert.deepEqual(persisted().getSideDeckEditorModel('player').activeDeck, duel2);
  assert.equal(persisted().getViewModel().nextDuel.firstPlayerId, 'player');
  clockState.wall += 1000;
  clockState.mono += 1000;
  reset('active').click();
  assert.deepEqual(context.sideDeckDraft, deck);
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  assert.equal(writes.has('active'), false);
});

test('restoring a saved custom Match preserves its selected identity, registered Side and next-Duel choice', () => {
  const { controller, payload } = betweenGamesSave();
  const { context, writes } = uiFixture(payload);
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  assert.equal(context.currentSelectedDeckId, 'custom');
  assert.equal(context.choiceCards.find(card => card.dataset.deckId === 'custom').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(context.matchController.getViewModel(), controller.getViewModel());
  assert.deepEqual(context.matchController.getSideDeckEditorModel('player').activeDeck,
    controller.getSideDeckEditorModel('player').activeDeck);
  assert.equal(context.matchController.getSideDeckEditorModel('player').activeDeck.sideDeck.length, 2);
  const persisted = JSON.parse(writes.get('active'));
  assert.equal(persisted.selectedDeckId, 'custom', 'restoration must not relabel and resave the Match as Kaiba');
  assert.equal(MatchController.deserialize(persisted.controller).getViewModel().status, 'between_games');
});

test('a restored registered custom Duel launches its actual Main/Extra snapshot even when the editable builder draft is empty', async () => {
  const { payload } = betweenGamesSave();
  const { context, notices, nodes } = uiFixture(payload);
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  assert.equal(context.getCustomDeckCards().mainDeck.length, 0);
  assert.equal(validateCustomDeck(context.getCustomDeckCards()).valid, false);
  context.matchController.chooseFirstPlayer('player', 'opponent');
  const prepared = context.matchController.prepareNextDuel();
  assert.equal(prepared.valid, true);
  await context.initGameInstance(prepared.launch);
  assert.ok(context.game instanceof NativeDuelGame);
  assert.equal(context.activeDuelInProgress, true);
  assert.equal(context.game.currentTurn, 'opponent');
  assert.equal(context.game.rulesMode, 'strict');
  assert.equal(context.pendingMatchLaunch, prepared.launch);
  const actualMain = [...context.game.playerDeck, ...context.game.playerHand].map(card => normalizeStrictCardId(card.id)).sort();
  assert.deepEqual(actualMain, prepared.launch.decks.player.mainDeck.map(card => normalizeStrictCardId(card.id)).sort());
  assert.deepEqual(context.game.playerExtraDeck.map(card => normalizeStrictCardId(card.id)),
    prepared.launch.decks.player.extraDeck.map(card => normalizeStrictCardId(card.id)));
  assert.equal(context.game.playerHand.length, 5);
  assert.equal(context.game.playerDeck.length, 35);
  assert.equal(actualMain.includes('2084239'), false, 'registered Side cards are never added to the starting draw pile');
  assert.equal(nodes.get('player-label').textContent, 'YUGI MUTO (VOUS)');
  assert.ok(notices.some(message => message.includes('Duel 2 du Match')));
  assert.equal(context.customDeckMainIds.length, 0, 'starting a registered Duel does not rewrite the editable draft');
  context.game.dispose();
});

test('an empty custom draft still blocks a fresh Match that has no registered launch snapshot', async () => {
  const { context, notices } = uiFixture(null);
  context.currentSelectedDeckId = 'custom';
  context.selectedDuelSeries = 'match';
  await context.initGameInstance();
  assert.equal(context.game, null);
  assert.equal(context.activeDuelInProgress, false);
  assert.ok(notices.some(message => message.includes('40 à 60')));
});

test('the UI awaits native startup before marking a registered Duel active', async () => {
  const { payload } = betweenGamesSave();
  let releaseStart;
  let reachedStart;
  const started = new Promise(resolve => { reachedStart = resolve; });
  const gate = new Promise(resolve => { releaseStart = resolve; });
  const { context, privateInspection } = uiFixture(payload, { nativeStartGate: () => { reachedStart(); return gate; } });
  context.restorePersistedMatchBetweenDuels();
  context.matchController.chooseFirstPlayer('player', 'player');
  const prepared = context.matchController.prepareNextDuel();
  const launch = context.initGameInstance(prepared.launch);
  await started;
  assert.equal(privateInspection.clears, 1, 'previous private inspections are cleared before native startup completes');
  assert.deepEqual(privateInspection.cards, []);
  assert.ok(context.game instanceof NativeDuelGame);
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(context.game.runtime.started, false);
  releaseStart();
  await launch;
  assert.equal(context.activeDuelInProgress, true);
  assert.equal(context.game.runtime.started, true);
  context.game.dispose();
});

test('the Sandbox launch preserves the legacy engine without loading native resources', async () => {
  const { context, loads } = uiFixture(null);
  context.selectedGameMode = 'sandbox';
  await context.initGameInstance();
  assert.ok(context.game instanceof DuelGame);
  assert.equal(context.game.rulesMode, 'sandbox');
  assert.equal(context.activeDuelInProgress, true);
  assert.deepEqual(loads, { nativeModule: 0, nativeResources: 0, nativeCatalogue: 0 });
  context.game.dispose();
});

test('restoration applies strict TCG legality independently of a saved Duel libre preference', () => {
  const { payload } = betweenGamesSave();
  const saved = JSON.parse(payload.controller);
  const forbidden = createNativeTcgCardTemplate(trustedResources, 55144522);
  saved.engine.state.registeredDecks.player.mainDeck[0] = forbidden;
  saved.engine.state.activeDecks.player.mainDeck[0] = forbidden;
  const { context, optionModes, removals } = uiFixture({ ...payload, controller: JSON.stringify(saved) });
  context.selectedGameMode = 'native';
  assert.equal(context.restorePersistedMatchBetweenDuels(), false);
  assert.equal(context.matchController, null);
  assert.deepEqual(optionModes, ['strict']);
  assert.equal(removals.length, 1);
});

test('Swiss restoration keeps its saved remaining time and expiry closes the Match without adding a Duel', () => {
  const { payload } = betweenGamesSave({ swiss: true });
  payload.clock = { version: 1, deadlineEpochMs: 1_001_000 };
  const { context, clockState, intervals, writes, removals, nodes } = uiFixture(payload);
  context.selectedGameMode = 'native';
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  assert.equal(context.selectedGameMode, 'strict');
  assert.equal(context.matchClock.label(), '00:01');
  assert.equal(JSON.parse(writes.get('active')).clock.deadlineEpochMs, 1_001_000);
  const gamesBefore = context.matchController.engine.getMatchState().games;
  clockState.wall += 1000; clockState.mono += 1000;
  [...intervals.values()][0]();
  const result = context.matchController.getViewModel();
  assert.equal(result.status, 'complete');
  assert.equal(result.isDoubleLoss, true);
  assert.equal(result.winnerId, null);
  assert.deepEqual(context.matchController.engine.getMatchState().games, gamesBefore);
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(context.matchClock, null);
  assert.equal(intervals.size, 0);
  assert.ok(removals.length > 0);
  assert.match(nodes.get('gameover-title').textContent, /DOUBLE DÉFAITE/);
  for (const id of ['phase-battle', 'phase-main2', 'phase-end', 'btn-next-phase', 'btn-end-turn']) {
    assert.equal(nodes.get(id).disabled, true, id);
    assert.equal(nodes.get(id).getAttribute('aria-disabled'), 'true', id);
  }
});

test('an already expired Swiss save never launches or obtains a fresh 50-minute round', () => {
  const { payload } = betweenGamesSave({ swiss: true });
  payload.clock = { version: 1, deadlineEpochMs: 999_999 };
  const { context, loads, intervals, writes } = uiFixture(payload);
  context.selectedGameMode = 'native';
  context.selectedDuelSeries = 'single';
  assert.equal(context.restorePersistedMatchBetweenDuels(), false);
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  assert.equal(context.game, null);
  assert.equal(context.matchClock, null);
  assert.equal(intervals.size, 0);
  assert.equal(context.selectedGameMode, 'strict');
  assert.equal(context.selectedDuelSeries, 'match');
  assert.equal(writes.get('mode'), 'strict');
  assert.equal(writes.get('series'), 'match');
  assert.deepEqual(loads, { nativeModule: 0, nativeResources: 0, nativeCatalogue: 0 });
});

test('Swiss expiry during real native initialization cannot reactivate the finished Match', async () => {
  const { payload } = betweenGamesSave({ swiss: true });
  payload.clock = { version: 1, deadlineEpochMs: 1_001_000 };
  let releaseStart, reachedStart;
  const gate = new Promise(resolve => { releaseStart = resolve; });
  const reached = new Promise(resolve => { reachedStart = resolve; });
  const { context, clockState, intervals, notices } = uiFixture(payload,
    { nativeStartGate: () => { reachedStart(); return gate; } });
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  context.matchController.chooseFirstPlayer('player', 'player');
  const prepared = context.matchController.prepareNextDuel();
  const launch = context.initGameInstance(prepared.launch);
  await reached;
  assert.ok(context.game instanceof NativeDuelGame);
  const nativeGame = context.game;
  assert.equal(nativeGame.runtime.started, false);
  clockState.wall += 1000; clockState.mono += 1000;
  [...intervals.values()][0]();
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  releaseStart();
  await launch;
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(nativeGame.runtime.started, false);
  assert.equal(nativeGame.winner, null, 'clock expiry does not invent a core WIN');
  assert.equal(context.pendingMatchLaunch, null);
  assert.ok(notices.some(message => message.includes('Double défaite')));
  assert.equal(notices.some(message => message.includes('Duel lancé')), false);
});

test('a missing Swiss clock invalidates the save before assigning a live controller', () => {
  const { payload } = betweenGamesSave({ swiss: true });
  const { context, removals } = uiFixture(payload);
  assert.equal(context.restorePersistedMatchBetweenDuels(), false);
  assert.equal(context.matchController, null);
  assert.equal(context.matchClock, null);
  assert.equal(removals.length, 1);
});

test('an invalidated view transition cannot dispose a newer Duel or continue native loading', async () => {
  let releaseView;
  const gate = new Promise(resolve => { releaseView = resolve; });
  const { context, loads } = uiFixture(null);
  context.duelViewController = { setMode: () => gate };
  const launch = context.initGameInstance();
  let disposals = 0;
  const newerGame = { dispose: () => { disposals += 1; } };
  context.game = newerGame;
  context.duelLaunchGeneration += 1;
  releaseView();
  await launch;
  assert.equal(context.game, newerGame);
  assert.equal(disposals, 0);
  assert.equal(loads.nativeCatalogue, 0);
  assert.equal(loads.nativeModule, 0);
});

test('invalidation during catalogue loading cannot reopen or activate a Duel', async () => {
  let releaseCatalogue, reachedCatalogue;
  const gate = new Promise(resolve => { releaseCatalogue = resolve; });
  const reached = new Promise(resolve => { reachedCatalogue = resolve; });
  const { context, loads } = uiFixture(null, { catalogueGate: () => { reachedCatalogue(); return gate; } });
  const launch = context.initGameInstance();
  await reached;
  context.duelLaunchGeneration += 1;
  releaseCatalogue();
  await launch;
  assert.equal(context.game, null);
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(loads.nativeModule, 0);
  assert.equal(loads.nativeResources, 0);
});

test('an invalidated catalogue rejection cannot reopen the previous configuration', async () => {
  let rejectCatalogue, reachedCatalogue;
  const gate = new Promise((resolve, reject) => { rejectCatalogue = reject; });
  const reached = new Promise(resolve => { reachedCatalogue = resolve; });
  const { context, notices } = uiFixture(null, { catalogueGate: () => { reachedCatalogue(); return gate; } });
  let opened = 0;
  context.openDialog = () => { opened += 1; };
  const launch = context.initGameInstance();
  await reached;
  context.duelLaunchGeneration += 1;
  rejectCatalogue(new Error('late network failure'));
  await launch;
  assert.equal(opened, 0);
  assert.equal(notices.some(message => message.includes('a échoué')), false);
  assert.equal(context.game, null);
});

test('a restored historical May Match launches with its registered list rather than the current list', async () => {
  const { deck } = betweenGamesSave();
  const maxx = createNativeTcgCardTemplate(trustedResources, 23434538);
  const historical = { ...deck, mainDeck: [maxx, ...deck.mainDeck.slice(1)] };
  const controller = new MatchController();
  controller.startMatch({ banlistId: 'TCG_EU_2026_05_18', firstPlayerId: 'player',
    decks: { player: historical, opponent: deck } });
  controller.recordDuelResult('opponent');
  const payload = { version: 1, controller: controller.serialize(), selectedDeckId: 'custom', aiDifficulty: 'normal' };
  assert.equal(validateCustomDeck(historical, 'strict', {
    native: true, ...trustedTcgPolicy,
    isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(trustedResources, card, section)
  }).valid, false, 'the same Deck is forbidden under the current list');
  const { context } = uiFixture(payload);
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  context.matchController.chooseFirstPlayer('player', 'player');
  const prepared = context.matchController.prepareNextDuel();
  assert.equal(prepared.launch.banlistId, 'TCG_EU_2026_05_18');
  await context.initGameInstance(prepared.launch);
  assert.ok(context.game instanceof NativeDuelGame);
  assert.equal(context.activeDuelInProgress, true);
  assert.equal(context.game.runtime.started, true);
  const initialized = [...context.game.playerDeck, ...context.game.playerHand].map(card => normalizeStrictCardId(card.id));
  assert.ok(initialized.includes('23434538'));
  assert.equal(initialized.length, 40);
  context.game.dispose();
});

for (const operation of ['changePhase', 'respondNative', 'activateNativeAction', '_submitCommand', '_pump']) {
  test(`Swiss deadline before the interval tick stops ${operation} before a native response or advance`, async () => {
    const { controller, deck, payload } = betweenGamesSave({ swiss: true });
    const normal = STARTER_CARDS.filter(card => card.card_type === 'monster'
      && card.type === 'Normal Monster' && card.level <= 4
      && trustedTcgPolicy.getCardRestriction(card) === 3);
    assert.ok(normal.length >= 14);
    const lowLevelDeck = { ...deck, mainDeck: normal.slice(0, 14).flatMap(card => [card, card, card]).slice(0, 40) };
    controller.startMatch({ firstPlayerId: 'player', tournamentPolicy: 'TCG_EU_SWISS', timeLimitMinutes: 50,
      decks: { player: lowLevelDeck, opponent: lowLevelDeck } });
    controller.recordDuelResult('opponent');
    payload.controller = controller.serialize();
    payload.clock = { version: 1, deadlineEpochMs: 1_001_000 };
    const { context, clockState, intervals, notices } = uiFixture(payload);
    assert.equal(context.restorePersistedMatchBetweenDuels(), true);
    context.matchController.chooseFirstPlayer('player', 'player');
    const prepared = context.matchController.prepareNextDuel();
    await context.initGameInstance(prepared.launch);
    const nativeGame = context.game;
    assert.ok(nativeGame instanceof NativeDuelGame);
    assert.equal(nativeGame.playerHand.length, 5);
    assert.equal(nativeGame.playerDeck.length, 35);
    assert.equal(context.activeDuelInProgress, true);
    const runtime = nativeGame.runtime;
    const { OcgMessageType: M, OcgResponseType: R, SelectIdleCMDAction: I } = runtime.constants;
    assert.equal(nativeGame._prompt.type, M.SELECT_IDLECMD);
    assert.equal(nativeGame._prompt.to_ep, true);
    const action = nativeGame.getAvailableActions('player').nativeActions.find(entry => entry.kind === 'SELECT_SUMMON');
    assert.ok(action, 'the real initial hand offers a valid low-level Normal Summon');
    const response = { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
    assert.equal(nativeGame._validateResponse(nativeGame._prompt, response), true);
    let responses = 0, advances = 0;
    const originalRespond = runtime.respond.bind(runtime);
    const originalAdvance = runtime.advance.bind(runtime);
    runtime.respond = value => { responses += 1; return originalRespond(value); };
    runtime.advance = (...args) => { advances += 1; return originalAdvance(...args); };
    const recordedDuels = context.matchController.engine.getMatchState().games;
    clockState.wall += 1000;
    clockState.mono += 1000;
    assert.equal(context.matchClock.expired, true);
    assert.equal(context.matchController.getViewModel().status, 'active', 'no interval tick has closed the Match yet');
    assert.equal(intervals.size, 1);
    const result = operation === 'changePhase' ? await nativeGame.changePhase('end')
      : operation === 'respondNative' ? await nativeGame.respondNative(response)
        : operation === 'activateNativeAction' ? await nativeGame.activateNativeAction(action.id)
          : operation === '_submitCommand' ? await nativeGame._submitCommand(action.kind, action.list, action.card)
            : await nativeGame._pump();
    assert.equal(responses, 0, 'no typed response may cross the exact Swiss deadline');
    assert.equal(advances, 0, 'the core may not process an additional action after the Swiss deadline');
    assert.equal(result, false);
    assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
    assert.deepEqual(context.matchController.engine.getMatchState().games, recordedDuels);
    assert.equal(nativeGame.winner, null, 'the Match cutoff never fabricates an OCG WIN');
    assert.equal(context.activeDuelInProgress, false);
    assert.equal(runtime.closed, true);
    assert.equal(intervals.size, 0);
    assert.ok(notices.some(message => message.includes('Double défaite')));
  });
}

test('Swiss expiry while awaiting a real native SELECT_PLACE discards the delayed decision before responding', async () => {
  const { controller, deck, payload } = betweenGamesSave({ swiss: true });
  const normal = STARTER_CARDS.filter(card => card.card_type === 'monster'
    && card.type === 'Normal Monster' && card.level <= 4
    && trustedTcgPolicy.getCardRestriction(card) === 3);
  assert.ok(normal.length >= 14);
  const registered = { ...deck, mainDeck: normal.slice(0, 14).flatMap(card => [card, card, card]).slice(0, 40) };
  controller.startMatch({ firstPlayerId: 'player', tournamentPolicy: 'TCG_EU_SWISS', timeLimitMinutes: 50,
    decks: { player: registered, opponent: registered } });
  controller.recordDuelResult('opponent');
  payload.controller = controller.serialize();
  payload.clock = { version: 1, deadlineEpochMs: 1_001_000 };
  const { context, clockState } = uiFixture(payload);
  assert.equal(context.restorePersistedMatchBetweenDuels(), true);
  context.matchController.chooseFirstPlayer('player', 'player');
  await context.initGameInstance(context.matchController.prepareNextDuel().launch);
  const nativeGame = context.game, runtime = nativeGame.runtime;
  let releaseDecision, reachedDecision;
  const gate = new Promise(resolve => { releaseDecision = resolve; });
  const reached = new Promise(resolve => { reachedDecision = resolve; });
  context.requestUiDecision = request => { reachedDecision(request); return gate; };
  let responsesAfterDeadline = 0, advancesAfterDeadline = 0, responsesBeforeDeadline = 0;
  const respond = runtime.respond.bind(runtime), advance = runtime.advance.bind(runtime);
  runtime.respond = response => {
    if (clockState.mono >= 1000) responsesAfterDeadline += 1; else responsesBeforeDeadline += 1;
    return respond(response);
  };
  runtime.advance = (...args) => {
    if (clockState.mono >= 1000) advancesAfterDeadline += 1;
    return advance(...args);
  };
  const action = nativeGame.getAvailableActions('player').nativeActions.find(entry => entry.kind === 'SELECT_SUMMON');
  assert.ok(action);
  const pending = nativeGame.activateNativeAction(action.id);
  const descriptor = await reached;
  assert.equal(descriptor.nativeKind, 'SELECT_PLACE');
  assert.equal(responsesBeforeDeadline, 1, 'the legitimate Summon command reaches the core before expiration');
  assert.equal(nativeGame._prompt.type, runtime.constants.OcgMessageType.SELECT_PLACE);
  assert.ok(descriptor.candidates.some(candidate => candidate.uid === '0'));
  const recorded = context.matchController.engine.getMatchState().games;
  clockState.wall += 1000; clockState.mono += 1000;
  assert.equal(context.matchClock.expired, true);
  assert.equal(context.matchController.getViewModel().status, 'active');
  releaseDecision(['0']);
  assert.equal(await pending, false);
  assert.equal(responsesAfterDeadline, 0);
  assert.equal(advancesAfterDeadline, 0);
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  assert.deepEqual(context.matchController.engine.getMatchState().games, recorded);
  assert.equal(nativeGame.winner, null);
  assert.equal(nativeGame.pendingNativeDecision, null);
  assert.equal(runtime.closed, true);
  assert.equal(context.activeDuelInProgress, false);
});

for (const draw of [false, true]) {
  test(`Duel 3 after ${draw ? 'a draw' : 'a tied score'} retains both staged Decks across a failed start and reload`, async () => {
    const payload = duelThreeSave({ draw, now: 1_000_000 });
    const original = MatchController.deserialize(payload.controller);
    const expected = original.prepareNextDuel().launch;
    const { context, writes } = sideFixture(payload);
    assert.ok(context.restorePersistedMatchBetweenDuels());
    const before = context.matchController.getViewModel();
    assert.equal(before.nextDuel.gameNumber, 3);
    assert.equal(before.nextDuel.chooserPlayerId, draw ? 'player' : 'opponent');
    assert.equal(before.nextDuel.firstPlayerId, 'player');
    assert.equal(context.matchClock.sideLabel(), '02:20');
    assert.deepEqual(context.buildAISideDeckDraft(), expected.decks.opponent);
    context.loadNativeDuelModule = async () => { throw new Error('test: native import unavailable'); };
    await context.startNextDuel();
    assert.match(context.sideDeckFeedback.textContent, /Réessayez/);
    const saved = JSON.parse(writes.get('active'));
    assert.equal(saved.clock.sideEndsAtRemainingMs, payload.clock.sideEndsAtRemainingMs);
    assert.deepEqual(MatchController.deserialize(saved.controller).prepareNextDuel().launch, expected);
    const restored = sideFixture(saved).context;
    assert.ok(restored.restorePersistedMatchBetweenDuels());
    assert.deepEqual(restored.matchController.getViewModel().nextDuel, before.nextDuel);
    await restored.startNextDuel();
    try {
      assert.equal(restored.activeDuelInProgress, true);
      assert.equal(restored.matchClock.sideLabel(), null);
      assert.deepEqual(restored.matchController.getDuelLaunchConfig(), expected);
      const ids = cards => cards.map(c => normalizeStrictCardId(c.id)).sort();
      for (const side of ['player', 'opponent']) {
        const live = [...restored.game[side + 'Hand'], ...restored.game[side + 'Deck']];
        assert.deepEqual(ids(live), ids(expected.decks[side].mainDeck));
        assert.deepEqual(ids(restored.game[side + 'ExtraDeck']), ids(expected.decks[side].extraDeck));
      }
    } finally { restored.game?.dispose(); }
  });
}

test('a drawn Duel resolves the random chooser once and remembers that winner when the other player starts', () => {
  const { controller, payload } = betweenGamesSave();
  const deck = controller.getSideDeckEditorModel('player').activeDeck;
  controller.startMatch({ decks: { player: deck, opponent: deck } });
  controller.recordDuelResult('draw');
  const first = sideFixture({ ...payload, controller: controller.serialize() });
  let draws = 0;
  first.context.chooseRandomParticipant = () => { draws += 1; return 'opponent'; };
  assert.ok(first.context.restorePersistedMatchBetweenDuels());
  assert.equal(draws, 1);
  assert.match(first.context.sideDeckScore.textContent, /L’IA a gagné le tirage au sort/);
  first.context.matchController.chooseFirstPlayer('opponent', 'player');
  assert.ok(first.context.persistMatchBetweenDuels());
  const second = sideFixture(JSON.parse(first.writes.get('active'))).context;
  second.chooseRandomParticipant = () => assert.fail('Reload must not reroll a decided draw');
  assert.ok(second.restorePersistedMatchBetweenDuels());
  assert.match(second.sideDeckScore.textContent, /L’IA a gagné le tirage au sort/);
  assert.match(second.sideDeckFeedback.textContent, /Vous commencerez/);
  const { nextDuel } = second.matchController.getViewModel();
  assert.equal(nextDuel.chooserPlayerId, 'opponent');
  assert.equal(nextDuel.firstPlayerId, 'player');
  assert.equal(nextDuel.randomDecisionRequired, false);
});

test('surrender preserves the Match while loading, then counts during the very first AI turn', async () => {
  const { payload } = betweenGamesSave();
  const { context } = sideFixture(payload);
  let onClick;
  const confirmations = [];
  context.resetBtn = { addEventListener(_, callback) { onClick = callback; } };
  context.window.confirm = text => { confirmations.push(text); return true; };
  context.returnToConfiguration = () => assert.fail('surrender may not discard an active Match');
  vm.runInContext(mainSource.match(/resetBtn\.addEventListener\('click',[\s\S]*?\n\}\);/)[0],context);
  vm.runInContext(productionFunction('abandonCurrentDuel'),context);
  assert.equal(context.restorePersistedMatchBetweenDuels(),true);
  onClick();
  context.matchController.chooseFirstPlayer('player','opponent');
  let ended;
  context.handleGameOver = winner => {
    ended = context.matchController.recordDuelResult(winner);
    context.activeDuelInProgress = false;
    context.recordedFinishedGames.add(context.game);
  };
  context.loadNativeDuelModule = async () => ({NativeDuelGame:class extends NativeDuelGame {
    async start() {
      onClick();
      assert.equal(confirmations.length,0);
      this.runtime.start();
      this.callbacks.onDuelStarted();
      assert.ok(context.activeDuelInProgress);
      assert.ok(context.duelStartedAt > 0);
      onClick();
      return true;
    }
  }});
  await context.startNextDuel();
  assert.equal(confirmations.length,1);
  assert.match(confirmations[0],/Abandonner le Duel 2/);
  assert.equal(ended?.winnerId,'opponent');
  assert.equal(ended.scores.opponent,2);
  assert.equal(context.activeDuelInProgress,false);
  context.game.dispose();
});

test('Side history replays the last edit after native startup failure, ignores detached clicks and respects the deadline', async () => {
  const { payload } = betweenGamesSave({ swiss: true });
  const { context, writes, clockState } = sideFixture({
    ...payload, clock: { version: 1, deadlineEpochMs: 1_020_000 }
  });
  assert.ok(context.restorePersistedMatchBetweenDuels());
  context.matchController.chooseFirstPlayer('player', 'player');
  const editor = renderSideFixture(context);
  const action = key => editor.querySelector('.side-deck-summary')
    .children.find(child => child.className === 'side-history').children.find(button => button.dataset.history === key);
  const original = structuredClone(context.sideDeckDraft);
  editor.children[1].children[0].children[1].children[0].click();
  editor.children[2].children[1].children[0].click();
  const first = structuredClone(context.sideDeckDraft);
  editor.children[1].children[1].children[1].children[0].click();
  editor.children[2].children[1].children[1].click();
  const second = structuredClone(context.sideDeckDraft);
  assert.notDeepEqual(first, original);
  assert.notDeepEqual(first, second);
  const stale = action('undo');
  stale.click();
  stale.click();
  assert.deepEqual(context.sideDeckDraft, first);
  assert.equal(context.matchController.getSideDeckReview('player').undo, 1);
  context.loadNativeDuelModule = async () => { throw new Error('test: native startup unavailable'); };
  await context.startNextDuel();
  assert.match(context.sideDeckFeedback.textContent, /Réessayez/);
  action('redo').click();
  assert.deepEqual(context.sideDeckDraft, second);
  const restored = MatchController.deserialize(JSON.parse(writes.get('active')).controller);
  assert.deepEqual(restored.stepSideDeck('player', 'undo'), first);
  assert.equal(restored.getViewModel().nextDuel.firstPlayerId, 'player');
  clockState.wall += 20_000;
  action('undo').click();
  assert.equal(context.matchController.getViewModel().isDoubleLoss, true);
  assert.deepEqual(context.sideDeckDraft, second);
  assert.equal(writes.has('active'), false);
});

test('quota warning survives selection feedback and retry writes the latest legal Side without restarting a clock', () => {
  const { payload } = betweenGamesSave({ swiss: true });
  const { context, writes, nodes, clockState } = sideFixture({
    ...payload, clock: { version: 1, deadlineEpochMs: 1_120_000 }
  });
  assert.ok(context.restorePersistedMatchBetweenDuels());
  const editor = renderSideFixture(context);
  const retry = nodes.get('side-save-retry');
  const status = nodes.get('side-save-status');
  const backup = writes.get('active');
  const write = context.writeStoredValue;
  context.writeStoredValue = () => false;
  editor.children[1].children[0].children[1].children[0].click();
  editor.children[2].children[1].children[0].click();
  assert.equal(retry.hidden, false);
  assert.equal(writes.get('active'), backup);
  editor.children[1].children[0].children[1].children[0].click();
  assert.match(status.textContent, /non sauvegardées/);
  assert.equal(nodes.get('result-save-alert').classList.contains('hidden'), false);
  retry.addEventListener = (_, callback) => { retry.click = callback; };
  status.focus = () => { context.document.activeElement = status; };
  vm.runInContext(mainSource.match(/document.getElementById\('side-save-retry'\).addEventListener[\s\S]*?\n\}\);/)[0], context);
  context.writeStoredValue = write;
  clockState.wall += 5_000;
  retry.click();
  assert.equal(retry.hidden, true);
  assert.equal(context.document.activeElement, status);
  assert.equal(nodes.get('result-save-alert').classList.contains('hidden'), true);
  const saved = JSON.parse(writes.get('active'));
  assert.equal(saved.clock.remainingMs, 115_000);
  assert.deepEqual(MatchController.deserialize(saved.controller).getSideDeckEditorModel('player').draftDeck,
    context.sideDeckDraft);
});

test('compact Duel 3 saves require the verified catalogue and restore both seats with full history', t => {
  const options = { engineOptions: {
    resolveCard: id => createNativeTcgCardTemplate(trustedResources, id),
    ...trustedTcgPolicy,
    isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(trustedResources, card, section)
  } };
  const legacy = JSON.parse(duelThreeSave().controller);
  delete legacy.controller.sideHistory;
  const match = MatchController.deserialize(legacy, options);
  const original = match.getSideDeckEditorModel('player');
  assert.equal(match.getSideDeckReview('player').undo, 0);
  match.resetSideDeckDraft('player', 'active');
  match.stepSideDeck('player', 'undo');
  const checkpoint = match.serializeCheckpoint();
  assert.ok(Buffer.byteLength(checkpoint) < Buffer.byteLength(match.serialize()) / 5);
  t.diagnostic(`Duel 3 controller with history, full ${Buffer.byteLength(match.serialize())} UTF-8 bytes, compact ${Buffer.byteLength(checkpoint)}`);
  assert.throws(() => MatchController.deserialize(checkpoint), /catalogue/);
  const data = JSON.parse(checkpoint);
  for (const decks of [data.engine.state.activeDecks, data.engine.state.registeredDecks, data.controller.stagedDecks]) {
    for (const deck of Object.values(decks)) for (const card of Object.values(deck).flat()) {
      assert.deepEqual(Object.keys(card), ['id']);
    }
  }
  const recovered = MatchController.deserialize(checkpoint, options);
  assert.deepEqual(recovered.getViewModel(), match.getViewModel());
  assert.deepEqual(recovered.getSideDeckEditorModel('player'), original);
  assert.deepEqual(recovered.getSideDeckEditorModel('opponent'), match.getSideDeckEditorModel('opponent'));
  assert.equal(recovered.getSideDeckReview('player').redo, 1);
  data.controller.stagedDecks.opponent.mainDeck[0].id = 0;
  assert.throws(() => recovered.restore(data), /Unknown saved card/);
  assert.equal(recovered.serializeCheckpoint(), checkpoint);
  assert.deepEqual(recovered.prepareNextDuel().launch, match.prepareNextDuel().launch);
});

function twoTabSide() {
  const { controller, payload } = betweenGamesSave({ swiss: true });
  controller.chooseFirstPlayer('player', 'player');
  const saved = { ...payload, controller: controller.serialize(), clock: { version: 1, deadlineEpochMs: 1_120_000 } };
  const fixture = sideFixture(saved);
  const { context, writes } = fixture;
  writes.set('active', JSON.stringify(saved));
  context.localStorage = { getItem: key => writes.get(key) ?? null };
  context.removeStoredValue = key => writes.delete(key);
  vm.runInContext(productionFunction('clearPersistedMatch'), context);
  assert.ok(context.restorePersistedMatchBetweenDuels());
  fixture.nodes.get('side-save-retry').focus = () => { context.focus = fixture.nodes.get('side-save-retry'); };
  return fixture;
}

test('clock refresh in another tab is harmless, while a changed choice survives stale pagehide, launch and expiry', async () => {
  const { context, writes, nodes, clockState } = twoTabSide();
  const remote = JSON.parse(writes.get('active'));
  remote.savedAt += 5_000;
  remote.clock.remainingMs -= 5_000;
  writes.set('active', JSON.stringify(remote));
  clockState.wall += 5_000;
  assert.ok(context.persistMatchBetweenDuels());
  assert.ok(!context.staleSideDeck);
  const other = MatchController.deserialize(remote.controller);
  other.chooseFirstPlayer('player', 'opponent');
  const updated = JSON.stringify({ ...remote, controller: other.serialize() });
  writes.set('active', updated);
  assert.equal(context.persistMatchBetweenDuels(), false);
  assert.equal(context.focus, nodes.get('side-save-retry'));
  assert.equal(context.startNextDuelBtn.disabled, true);
  assert.equal(context.sideDeckEditor.inert, true);
  await context.startNextDuel();
  assert.equal(context.game, null);
  clockState.wall += 120_000;
  assert.equal(context.finishMatchAtTime(), false);
  assert.equal(context.matchController.getViewModel().status, 'between_games');
  context.clearPersistedMatch();
  assert.equal(writes.get('active'), updated);
  assert.equal(context.sideDeckEditor.inert, false);
  assert.equal(context.staleSideDeck, false);
});

test('a consumed Side cannot be resurrected during a delayed import of the next native Duel', async () => {
  const { context, writes } = twoTabSide();
  const load = context.loadNativeDuelModule;
  context.loadNativeDuelModule = async () => {
    writes.delete('active');
    return load();
  };
  await context.startNextDuel();
  assert.equal(context.game, null);
  assert.equal(context.activeDuelInProgress, false);
  assert.equal(context.activeDialog, context.sideDeckModal);
  assert.equal(context.staleSideDeck, true);
  assert.equal(context.startNextDuelBtn.disabled, true);
  assert.equal(context.persistMatchBetweenDuels(), false);
  assert.equal(writes.has('active'), false);
});

test('a browser storage exception keeps the launch and the quota warning available in the local tab', async () => {
  const { context, nodes, writes } = twoTabSide();
  const previous = writes.get('active');
  context.localStorage.getItem = () => { throw new Error('Storage unavailable'); };
  context.writeStoredValue = context.removeStoredValue = () => false;
  assert.equal(context.persistMatchBetweenDuels(), false);
  assert.equal(context.staleSideDeck, false);
  assert.equal(nodes.get('side-save-retry').hidden, false);
  assert.equal(context.startNextDuelBtn.disabled, false);
  await context.startNextDuel();
  assert.equal(context.activeDuelInProgress, true);
  assert.equal(context.matchController.getViewModel().gameNumber, 2);
  assert.equal(writes.get('active'), previous);
  context.game.dispose();
});

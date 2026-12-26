import { tokenDisplayName } from '../src/ui/TokenNames.js';
import { duelPhaseActions } from '../src/ui/DuelPhaseActions.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { createBoardAnnouncement, isBoardAnnouncement } from '../src/ui/BoardAnnouncement.js';
import { boardSequenceRequest, createSequenceEditor } from '../src/ui/BoardSequenceEditor.js';
import { isBoardDecisionSelectionValid, orderBoardOptions } from '../src/ui/DuelBoardDecisionController.js';
import { DuelGame } from '../src/game.js';
import { CardState } from '../src/core/CardState.js';
import { STARTER_CARDS } from '../src/cards.js';
import { markFieldSpellResolved } from '../src/core/FieldSpellRules.js';
import { isSpellCardActivationPermitted } from '../src/core/FieldRuleRuntime.js';

const mainSource = readFileSync(new URL('../main.js', import.meta.url), 'utf8');

// Exercise the shipped handlers independently of audio, network and bootstrap.
function productionFunction(name) {
  const pattern = new RegExp(`(?:async )?function ${name}\\([^]*?\\n\\}`);
  const match = mainSource.match(pattern);
  assert.ok(match, `Missing production handler: ${name}`);
  return match[0];
}

function placementDialogFixture() {
  const game = new DuelGame();
  game.phases.currentTurnOwner = 'player';
  game.phases.currentPhase = 'main1';
  game.phases.turnCount = 2;
  const button = () => {
    const classes = new Set();
    return { disabled: false, classList: {
      add: name => classes.add(name), remove: name => classes.delete(name),
      contains: name => classes.has(name)
    } };
  };
  const context = vm.createContext({ game, isSpellCardActivationPermitted,
    btnFaceUp: button(), btnFaceDown: button(), btnCancel: {},
    actionModalTitle: {}, actionModalDescription: {} });
  vm.runInContext(productionFunction('canActivateHandPendulumScale'), context);
  vm.runInContext(productionFunction('prepareActionDialog'), context);
  vm.runInContext(productionFunction('getActionDialogInitialFocus'), context);
  let nextUid = 0;
  function card(id, side = 'player') {
    const printed = STARTER_CARDS.find(value => String(value.id) === String(id));
    assert.ok(printed, `Missing supported card ${id}`);
    const value = new CardState({ ...printed, uid: `dialog-${nextUid++}` });
    value.ownerId = value.controllerId = side;
    return value;
  }
  function hand(id) {
    const value = card(id); value.location = 'hand'; game.playerHand.push(value); return value;
  }
  function field(id, side = 'opponent') {
    const value = card(id, side); game.field.placeFieldSpell(side, value);
    markFieldSpellResolved(value, 1); return value;
  }
  function monster(id, side = 'opponent', zone = 0) {
    const value = card(id, side); game.field.setMonsterZone(side, zone, value); return value;
  }
  return { context, game, hand, field, monster };
}

for (const lock of ['village', 'forest', 'destroyed-forest']) {
  test(`hand Field choices show the actual ${lock} lock while preserving Set and keyboard focus`, () => {
    const fixture = placementDialogFixture();
    const { context, game } = fixture;
    if (lock === 'village') {
      fixture.field('68462976'); fixture.monster('46986414');
    } else {
      const forest = fixture.field('78082039');
      if (lock === 'destroyed-forest') {
        game.fieldRules.recordDestroyedCard(game, forest);
        game.removeCardFromCurrentZone(forest);
      }
    }
    const umi = fixture.hand('22702055');
    context.prepareActionDialog(umi, { zoneType: 'field', index: 0 });
    assert.equal(game.canActivateSpell(umi, 'player'), false);
    assert.equal(context.btnFaceUp.disabled, true);
    assert.equal(context.btnFaceDown.disabled, false);
    assert.equal(context.getActionDialogInitialFocus(), context.btnFaceDown);
    assert.match(context.actionModalDescription.textContent, /poser face cachée/);
  });
}

test('Village locks a Pendulum Spell activation and selects Cancel without exposing an impossible Set action', () => {
  const fixture = placementDialogFixture();
  fixture.field('68462976'); fixture.monster('46986414');
  const scale = fixture.hand('94415058');
  fixture.context.prepareActionDialog(scale, { zoneType: 'spell', index: 0, isPendulumScale: true });
  assert.equal(fixture.context.btnFaceUp.disabled, true);
  assert.equal(fixture.context.btnFaceDown.classList.contains('hidden'), true);
  assert.equal(fixture.context.getActionDialogInitialFocus(), fixture.context.btnCancel);
});

test('a legal hand Pendulum scale stays available without a legal Normal Summon, including after the Normal Summon allowance is spent', () => {
  const fixture = placementDialogFixture();
  const scale = fixture.hand('94415058');
  assert.equal(fixture.game.getAvailableActions().normalSummonCardUids.includes(scale.uid), false);
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), true);
  fixture.context.prepareActionDialog(scale, { zoneType: 'spell', index: 0, isPendulumScale: true });
  assert.equal(fixture.context.btnFaceUp.disabled, false);
  fixture.game.summons.normalSummonAllowance.used = 1;
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), true);
  const timegazer = fixture.hand('20409757');
  assert.equal(fixture.context.canActivateHandPendulumScale(timegazer), true);
  fixture.monster('23115241', 'player');
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), true);
  assert.equal(fixture.context.canActivateHandPendulumScale(timegazer), false);
});

test('hand Pendulum availability follows actual Scale-zone occupancy and Village permissions', () => {
  const fixture = placementDialogFixture();
  const scale = fixture.hand('94415058');
  const left = fixture.hand('22702055');
  fixture.game.field.setSpellZone('player', 0, left);
  assert.equal(fixture.context.canActivateHandPendulumScale(scale, 0), false);
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), true);
  fixture.game.field.setSpellZone('player', 4, fixture.hand('50913601'));
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), false);
  fixture.game.playerSpells[4] = null;
  const village = fixture.field('68462976'); fixture.monster('46986414');
  assert.equal(fixture.context.canActivateHandPendulumScale(scale), false);
  fixture.game.removeCardFromCurrentZone(village);
  assert.equal(fixture.context.canActivateHandPendulumScale(scale, 4), true);
});

test('Zombie World blocks both Tribute Summon and Tribute Set choices using the actual available actions', () => {
  const fixture = placementDialogFixture();
  fixture.field('4064256'); fixture.monster('23115241', 'player');
  const monster = fixture.hand('43793530');
  fixture.context.prepareActionDialog(monster, { zoneType: 'monster', index: 1 });
  assert.equal(fixture.context.btnFaceUp.disabled, true);
  assert.equal(fixture.context.btnFaceDown.disabled, true);
  assert.equal(fixture.context.getActionDialogInitialFocus(), fixture.context.btnCancel);
});

test('an allowed Ocean-reduced normal procedure resets both buttons after a denied action', () => {
  const fixture = placementDialogFixture();
  const zombieWorld = fixture.field('4064256');
  fixture.monster('23115241', 'player');
  const monster = fixture.hand('43793530');
  fixture.context.prepareActionDialog(monster, { zoneType: 'monster', index: 1 });
  assert.equal(fixture.context.btnFaceDown.disabled, true);
  fixture.game.removeCardFromCurrentZone(zombieWorld);
  fixture.field('295517');
  fixture.context.prepareActionDialog(monster, { zoneType: 'monster', index: 1 });
  assert.equal(monster.getLevel(), 4);
  assert.equal(fixture.context.btnFaceUp.disabled, false);
  assert.equal(fixture.context.btnFaceDown.disabled, false);
  assert.equal(fixture.context.getActionDialogInitialFocus(), fixture.context.btnFaceUp);
  fixture.context.prepareActionDialog(fixture.hand('295517'), { zoneType: 'field', index: 0 });
  assert.equal(fixture.context.btnFaceUp.disabled, false);
});

function zone(side, type, { visible = false, occupied = true, classes = [] } = {}) {
  const attributes = new Map([['aria-label', `${side} ${type}`]]);
  return {
    dataset: { side, zoneType: type, index: '0', baseAriaLabel: `${side} ${type}` },
    classList: { contains: value => classes.includes(value) },
    querySelector: selector => occupied && (
      selector.includes('data-card-visible="false"') ? !visible
        : !selector.includes('data-card-visible') || visible
    ) ? {} : null,
    getAttribute: name => attributes.get(name),
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
    attributes,
    tabIndex: -1
  };
}

test('own Set monster, Spell and Field zones remain keyboard reachable without exposing opposing Set cards', () => {
  const zones = [zone('player', 'monster'), zone('player', 'spell'), zone('player', 'field'),
    zone('opponent', 'monster'), zone('opponent', 'spell'), zone('player', 'monster', { occupied: false })];
  const context = vm.createContext({ document: { querySelectorAll: () => zones } });
  vm.runInContext(productionFunction('updateBoardZoneAccessibility'), context);
  context.updateBoardZoneAccessibility();
  for (const own of zones.slice(0, 3)) {
    assert.equal(own.tabIndex, 0);
    assert.equal(own.attributes.get('aria-disabled'), 'false');
  }
  for (const inaccessible of zones.slice(3)) {
    assert.equal(inaccessible.tabIndex, -1);
    assert.equal(inaccessible.attributes.get('aria-disabled'), 'true');
  }
});

test('opposing Set monster stays keyboard reachable when it is a legal battle target', () => {
  const target = zone('opponent', 'monster', { classes: ['can-target'] });
  const context = vm.createContext({ document: { querySelectorAll: () => [target] } });
  vm.runInContext(productionFunction('updateBoardZoneAccessibility'), context);
  context.updateBoardZoneAccessibility();
  assert.equal(target.tabIndex, 0);
  assert.match(target.attributes.get('aria-label'), /cible d’attaque, vérification par le moteur/);
});

function monsterMenuFixture(overrides = {}, onDecision) {
  const card = {
    name: 'Monstre posé', uid: 'set-card', runtimeInstanceId: 'on-field-1',
    isSetFaceDown: true, isLinkMonster: false, extra_type: '', turnSummoned: 1,
    hasChangedPositionThisTurn: false, hasAttacked: false, attacksDeclaredThisTurn: 0,
    ...overrides
  };
  const entry = { card, zoneIndex: 0, zoneType: 'main' };
  const calls = [];
  const requests = [];
  const game = {
    currentTurn: 'player', currentPhase: 'main1', turnCount: 2, isResolvingAction: false,
    pendingSummon: null, pendingExtraSummon: null, isDiscarding: false,
    chain: { chainStatus: 'idle' },
    getMonsterEntry: () => entry, hasMonsterAttacked: () => false,
    getAvailableActions: () => ({ monsterEffects: [{ zoneIndex: 0, zoneType: 'main' }] }),
    toggleMonsterPosition: reference => calls.push(['position', reference]),
    activateMonsterEffect: reference => calls.push(['effect', reference])
  };
  const context = vm.createContext({
    game, tokenDisplayName, announceStatus: () => {},
    requestUiDecision: async request => {
      requests.push(request);
      return onDecision ? onDecision({ request, card, game, entry, context }) : 'position';
    }
  });
  vm.runInContext(productionFunction('openMonsterActionMenu'), context);
  return { context, card, game, entry, calls, requests };
}

test('touch activation of an eligible Set monster offers Flip Summon and dispatches the real position action', async () => {
  const fixture = monsterMenuFixture();
  await fixture.context.openMonsterActionMenu(0);
  assert.equal(fixture.requests.length, 1);
  assert.deepEqual(Array.from(fixture.requests[0].choices, choice => choice.value), ['position']);
  assert.match(fixture.requests[0].choices[0].label, /FLIP/i);
  assert.deepEqual(fixture.calls, [['position', 0]]);
});

for (const [reason, fields] of [
  ['Set this turn', { turnSummoned: 2 }],
  ['already changed position', { hasChangedPositionThisTurn: true }],
  ['already declared an attack', { attacksDeclaredThisTurn: 1, hasAttacked: true }]
]) {
  test(`the Set monster action menu never offers an illegal Flip Summon: ${reason}`, async () => {
    const fixture = monsterMenuFixture(fields);
    await fixture.context.openMonsterActionMenu(0);
    assert.equal(fixture.requests.length, 0);
    assert.deepEqual(fixture.calls, []);
  });
}

test('a pending monster menu cannot act on a replacement duel', async () => {
  const fixture = monsterMenuFixture({}, ({ context, game }) => {
    context.game = { ...game };
    return 'position';
  });
  await fixture.context.openMonsterActionMenu(0);
  assert.deepEqual(fixture.calls, []);
});

test('a pending monster menu cannot follow a card that left and re-entered its zone', async () => {
  const fixture = monsterMenuFixture({}, ({ card }) => {
    card.runtimeInstanceId = 'on-field-reentered';
    return 'position';
  });
  await fixture.context.openMonsterActionMenu(0);
  assert.deepEqual(fixture.calls, []);
});

function outsideClickFixture() {
  const start = mainSource.indexOf('// Click outside board zones cancels');
  const end = mainSource.indexOf('\n});', start) + '\n});'.length;
  assert.ok(start >= 0 && end > start, 'Missing outside-board click handler');
  const cancellations = [];
  let handler;
  const context = vm.createContext({
    document: {
      addEventListener: (_, listener) => { handler = listener; },
      querySelectorAll: () => []
    },
    game: {
      pendingSummon: {}, pendingExtraSummon: {},
      cancelSummonTribute: () => cancellations.push('tribute'),
      cancelExtraSummon: () => cancellations.push('extra')
    },
    selectedAttackerIndex: 0, selectedHandUid: 'hand-card',
    updateBattleHighlights: () => {},
    clearSelectedHandCard: () => cancellations.push('hand')
  });
  vm.runInContext(mainSource.slice(start, end), context);
  return { handler, context, cancellations };
}

test('the view selector preserves in-progress tribute, Extra and hand selections', () => {
  const fixture = outsideClickFixture();
  fixture.handler({ target: { closest: selector => selector === '#btn-toggle-view' ? {} : null } });
  assert.deepEqual(fixture.cancellations, []);
  assert.equal(fixture.context.selectedAttackerIndex, 0);
  assert.equal(fixture.context.selectedHandUid, 'hand-card');
});

test('an actual click outside duel controls still cancels local selections', () => {
  const fixture = outsideClickFixture();
  fixture.handler({ target: { closest: () => null } });
  assert.deepEqual(fixture.cancellations, ['tribute', 'extra', 'hand']);
  assert.equal(fixture.context.selectedAttackerIndex, null);
});

function setCardMenuFixture(zoneType, onDecision, fields = {}) {
  const card = { name: 'Carte posée', card_type: 'spell', isSetFaceDown: true,
    uid: 'set-spell', runtimeInstanceId: 'set-instance', ...fields };
  const calls = [];
  const requests = [];
  const game = {
    currentTurn: 'player', currentPhase: 'main1', turnCount: 2,
    isResolvingAction: false, pendingSummon: null, pendingExtraSummon: null, isDiscarding: false,
    chain: { chainStatus: 'idle' }, playerFieldSpell: zoneType === 'field' ? card : null,
    playerSpells: zoneType === 'spell' ? [card] : [],
    canActivateSpell: () => true,
    activateSetFieldSpell: side => calls.push(['field', side]),
    activateSetSpellTrap: index => calls.push(['spell', index])
  };
  const context = vm.createContext({ game, announceStatus: () => {},
    requestUiDecision: async request => {
      requests.push(request);
      return onDecision ? onDecision({ card, game, context }) : 'activate';
    }
  });
  vm.runInContext(productionFunction('openSetCardActionMenu'), context);
  return { context, game, card, calls, requests };
}

for (const zoneType of ['spell', 'field']) {
  test(`a Set ${zoneType} activates through the shared game action after an accessible choice`, async () => {
    const fixture = setCardMenuFixture(zoneType);
    await fixture.context.openSetCardActionMenu(zoneType, 0);
    assert.equal(fixture.requests.length, 1);
    assert.deepEqual(fixture.calls, [[zoneType, zoneType === 'field' ? 'player' : 0]]);
  });

  test(`a cancelled Set ${zoneType} choice never activates its card`, async () => {
    const fixture = setCardMenuFixture(zoneType, () => null);
    await fixture.context.openSetCardActionMenu(zoneType, 0);
    assert.deepEqual(fixture.calls, []);
  });

  test(`a Set ${zoneType} menu never follows a card that left and returned`, async () => {
    const fixture = setCardMenuFixture(zoneType, ({ card }) => {
      card.runtimeInstanceId = 'returned-set-instance';
      return 'activate';
    });
    await fixture.context.openSetCardActionMenu(zoneType, 0);
    assert.deepEqual(fixture.calls, []);
  });
}

test('Set Traps route to their effect response windows instead of activating freely in Main Phase', async () => {
  const fixture = setCardMenuFixture('spell', null, { card_type: 'trap' });
  await fixture.context.openSetCardActionMenu('spell', 0);
  assert.equal(fixture.requests.length, 0);
  assert.deepEqual(fixture.calls, []);
});

for (const zoneType of ['spell', 'field']) {
  test(`a locked Set ${zoneType} never offers activation and revalidates a changing restriction`, async () => {
    const locked = setCardMenuFixture(zoneType);
    locked.game.canActivateSpell = () => false;
    await locked.context.openSetCardActionMenu(zoneType, 0);
    assert.equal(locked.requests.length, 0);
    assert.deepEqual(locked.calls, []);

    const changed = setCardMenuFixture(zoneType, ({ game }) => {
      game.canActivateSpell = () => false;
      return 'activate';
    });
    await changed.context.openSetCardActionMenu(zoneType, 0);
    assert.equal(changed.requests.length, 1);
    assert.deepEqual(changed.calls, []);
  });
}

function decisionUiFixture({ spatial = false } = {}) {
  const element = (tagName = 'div') => {
    const attributes = new Map(), classes = new Set(), listeners = new Map();
    return {
      tagName, dataset: {}, children: [], disabled: false,
      get ownerDocument() { return { createElement: element }; },
      removeAttribute: name => attributes.delete(name),
      classList: {
        add: name => classes.add(name), remove: name => classes.delete(name),
        contains: name => classes.has(name),
        toggle: (name, enabled = !classes.has(name)) => enabled ? classes.add(name) : classes.delete(name)
      },
      setAttribute: (name, value) => attributes.set(name, value),
      getAttribute: name => attributes.get(name),
      set innerHTML(value) { this.children = []; },
      appendChild(child) { this.children.push(child); return child; },
      replaceChildren(...children) { this.children = children; },
      contains(node) { return this === node || this.children.some(child => child.contains(node)); },
      querySelector() {
        for (const child of this.children) {
          if (child.tagName === 'button' || child.tagName === 'input') return child;
          const nested = child.querySelector?.();
          if (nested) return nested;
        }
        return null;
      },
      addEventListener: (name, listener) => listeners.set(name, listener),
      click: () => listeners.get('click')?.({ stopPropagation() {} })
    };
  };
  const buttons = new Map(['phase-battle', 'phase-main2', 'phase-end', 'btn-next-phase', 'btn-end-turn', 'btn-native-actions', 'btn-pendulum-summon']
    .map(id => [id, element('button')]));
  buttons.get('btn-pendulum-summon').disabled = true;
  const actions = { nativeActions: [{ id: 'core-offered-action' }], canBattlePhase: true,
    canMainPhase2: false, canEndPhase: true, canPendulumSummon: false };
  const game = { currentTurn: 'player', currentPhase: 'main1', turnCount: 2,
    isResolvingAction: false, activateNativeAction() {}, getAvailableActions: () => actions };
  const body = element('body');
  const board = { active: false, shown: [], clears: 0,
    show(request) { this.shown.push(request); this.active = spatial; return spatial; },
    clear() { this.active = false; this.clears += 1; } };
  const opened = [], closed = [];
  const context = vm.createContext({ duelPhaseActions, game, boardDecision: board, pendingDecisionResolver: null,
    duelHUD: { decision() {} },
    drafts: [], savePendingSelection(values) { context.drafts.push([...values]); },
    isBoardAnnouncement, createBoardAnnouncement, getCardImageUrl: () => null,
    isBoardDecisionSelectionValid, orderBoardOptions, boardSequenceRequest, createSequenceEditor,
    decisionModal: element(), decisionTitle: element(), decisionDescription: element(),
    decisionOptions: element(), decisionCancelBtn: element('button'),
    document: { body, getElementById: id => buttons.get(id), createElement: element },
    openDialog: dialog => opened.push(dialog), closeDialog: dialog => closed.push(dialog),
    announceStatus() {}
  });
  for (const name of ['syncPendingDecisionControls', 'finishDecision', 'requestUiDecision']) {
    vm.runInContext(productionFunction(name), context);
  }
  return { context, board, body, buttons, actions, game, opened, closed };
}

test('a required single-target fallback hides cancellation and resolves the chosen identity', async () => {
  const { context, board, body, buttons } = decisionUiFixture();
  const choice = context.requestUiDecision({ side: 'player', type: 'select-required-target',
    required: true, candidates: [{ uid: 'selected-target', name: 'Cible publique' }] });
  assert.equal(board.active, false);
  assert.equal(context.decisionCancelBtn.classList.contains('hidden'), true);
  assert.equal(context.decisionModal.dataset.dismissible, 'false');
  assert.equal(body.classList.contains('duel-decision-pending'), true);
  assert.equal(buttons.get('btn-end-turn').disabled, true);
  context.decisionOptions.children[0].click();
  assert.equal(await choice, 'selected-target');
  assert.equal(context.pendingDecisionResolver, null);
  assert.equal(body.classList.contains('duel-decision-pending'), false);
  assert.equal(buttons.get('btn-end-turn').disabled, false);
});

test('switching a required board choice to its complete picker preserves the original awaiting resolver', async () => {
  const { context, board, body, opened } = decisionUiFixture({ spatial: true });
  const request = { side: 'player', type: 'select-required-target', required: true,
    candidates: [{ uid: 'core-index-2', name: 'Cible publique' }] };
  let settled = false;
  const choice = context.requestUiDecision(request);
  choice.then(() => { settled = true; });
  const originalResolver = context.pendingDecisionResolver;
  assert.equal(board.active, true);
  assert.equal(opened.length, 0);
  const migration = context.requestUiDecision(request, { forceModal: true, reuseResolver: true });
  assert.equal(migration, undefined);
  assert.equal(context.pendingDecisionResolver, originalResolver);
  assert.equal(board.active, false);
  assert.equal(opened.length, 1);
  assert.equal(context.decisionModal.dataset.dismissible, 'false');
  assert.equal(context.decisionCancelBtn.classList.contains('hidden'), true);
  assert.equal(body.classList.contains('duel-decision-pending'), true);
  await Promise.resolve();
  assert.equal(settled, false);
  context.decisionOptions.children[0].click();
  assert.equal(await choice, 'core-index-2');
  assert.equal(context.pendingDecisionResolver, null);
});

test('a now-empty board fallback releases the original waiter and suspended phase controls', async () => {
  const { context, body, buttons } = decisionUiFixture({ spatial: true });
  const choice = context.requestUiDecision({ side: 'player', type: 'select-required-target', required: true,
    candidates: [{ uid: '0', name: 'Cible publique' }] });
  assert.equal(buttons.get('btn-next-phase').disabled, true);
  assert.equal(buttons.get('btn-end-turn').disabled, true);
  context.requestUiDecision({ side: 'player', type: 'select-required-target', required: true },
    { forceModal: true, reuseResolver: true });
  assert.equal(await choice, undefined);
  assert.equal(context.pendingDecisionResolver, null);
  assert.equal(body.classList.contains('duel-decision-pending'), false);
  assert.equal(buttons.get('btn-next-phase').disabled, false);
  assert.equal(buttons.get('btn-end-turn').disabled, false);
});

test('finishing a pending choice rechecks current phase authority instead of blindly enabling old commands', async () => {
  const { context, buttons, actions } = decisionUiFixture({ spatial: true });
  const choice = context.requestUiDecision({ side: 'player', type: 'select-required-target', required: true,
    candidates: [{ uid: '0', name: 'Cible publique' }] });
  actions.canBattlePhase = false;
  actions.canMainPhase2 = false;
  actions.canEndPhase = false;
  actions.nativeActions = [];
  context.finishDecision('0');
  assert.equal(await choice, '0');
  for (const id of ['phase-battle', 'phase-main2', 'phase-end', 'btn-next-phase', 'btn-end-turn', 'btn-native-actions']) {
    assert.equal(buttons.get(id).disabled, true, `${id} has no current core authority`);
    assert.equal(buttons.get(id).getAttribute('aria-disabled'), 'true');
    assert.equal(buttons.get(id).dataset.decisionSuspended, undefined);
  }
});

test('nonmodal card placement blocks pointer, drag and position shortcuts until it finishes', () => {
  const dialog = { id: 'action-modal', contains: () => false };
  const announcements = [];
  const context = vm.createContext({ activeDialog: dialog, announceStatus: text => announcements.push(text) });
  vm.runInContext(productionFunction('blockPendingPlacementCommand'), context);
  const event = (type, key) => ({ type, key, target: { closest: () => ({}) }, prevented: false, stopped: false,
    preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; } });
  for (const [type, key] of [['click'], ['contextmenu'], ['dragstart'], ['drop'],
    ['keydown', 'r'], ['keydown', 'R'], ['keydown', 'Enter'], ['keydown', ' ']]) {
    const command = event(type, key);
    context.blockPendingPlacementCommand(command);
    assert.equal(command.prevented && command.stopped, true, `${type} ${key ?? ''}`);
  }
  assert.equal(announcements.length, 8);
  const tab = event('keydown', 'Tab');
  context.blockPendingPlacementCommand(tab);
  assert.equal(tab.prevented, false);
  dialog.contains = () => true;
  const insideDialog = event('click');
  context.blockPendingPlacementCommand(insideDialog);
  assert.equal(insideDialog.prevented, false);
  context.activeDialog = null;
  const ordinaryCommand = event('contextmenu');
  context.blockPendingPlacementCommand(ordinaryCommand);
  assert.equal(ordinaryCommand.prevented, false);
});

test('the complete picker returns both selections to the board without allowing detached controls to resolve them', async () => {
  const { context, board } = decisionUiFixture({ spatial: true });
  const request = { side: 'player', required: true, type: 'select-required-target', multiple: true,
    minimum: 1, maximum: 2, candidates: ['Zinc', 'Écho', 'Aube'].map((label, uid) => ({
      label, uid, boardRef: { zoneType: 'deck', side: 'player' }
    })) };
  let selected;
  board.show = (_, values) => { selected = [...values]; return true; };
  const choice = context.requestUiDecision(request);
  const pending = context.pendingDecisionResolver;
  context.requestUiDecision(request, { forceModal: true, reuseResolver: true, selection: ['1'], fromBoard: true });
  const [back, first, second, third, confirm] = context.decisionOptions.children;
  assert.deepEqual([first.textContent, second.textContent, third.textContent], ['Aube', 'Écho', 'Zinc']);
  assert.equal(second.getAttribute('aria-pressed'), 'true');
  first.click();
  back.click();
  assert.deepEqual(selected, ['1', '2']);
  confirm.click();
  assert.equal(context.pendingDecisionResolver, pending);
  context.finishDecision(selected);
  assert.deepEqual(await choice, ['1', '2']);
});

test('the order picker round-trips numeric ranks through the board and ignores detached controls', async () => {
  const { context, board, buttons } = decisionUiFixture({ spatial: true });
  const request = { side: 'player', title: 'Ordre des coûts', nativeKind: 'SORT_CHAIN',
    sort: { index: 0, total: 2, canKeepOrder: true },
    choices: [{ label: 'X', value: 0 }, { label: 'Y', value: 1 }] };
  const choice = context.requestUiDecision(request);
  const control = name => context.decisionOptions.children.find(child => child.className?.includes(name));
  const migrate = selection => context.requestUiDecision(request, { forceModal: true, fromBoard: true,
    reuseResolver: true, selection });
  migrate([1]);
  assert.equal(context.decisionModal.dataset.dismissible, 'false');
  assert.equal(context.decisionCancelBtn.classList.contains('hidden'), true);
  const stale = control('board-decision-confirm');
  assert.equal(stale.disabled, true);
  control('board-order-list').children[0].click();
  assert.equal(stale.disabled, false);
  let saved;
  board.show = (_, values) => { saved = values; return true; };
  control('decision-return-board').click();
  assert.deepEqual([...saved], [1, 0]);
  assert.deepEqual(context.drafts, [[1,0]]);
  migrate(saved);
  stale.click();
  assert.ok(context.pendingDecisionResolver);
  assert.equal(buttons.get('btn-end-turn').disabled, true);
  control('board-decision-confirm').click();
  assert.deepEqual([...(await choice)], [1, 0]);
  assert.equal(context.pendingDecisionResolver, null);
});

test('a counter payment with no visible source is editable and validated in the complete picker', async () => {
  const { context } = decisionUiFixture();
  const request = { side: 'player', title: 'Compteurs', nativeKind: 'SELECT_COUNTER',
    counter: { index: 0, total: 2, type: 1, sources: [
      { uid: '0', label: 'A', count: 1 }, { uid: '1', label: 'B', count: 2 }
    ] } };
  const choice = context.requestUiDecision(request);
  const rows = context.decisionOptions.children.find(child => child.className === 'board-counter-grid').children;
  const confirm = context.decisionOptions.children.find(child => child.className?.includes('board-decision-confirm'));
  const plus = i => rows[i].children.find(child => child.className?.includes('board-counter-plus'));
  plus(0).click();
  assert.equal(plus(0).disabled, true);
  assert.equal(confirm.disabled, true);
  plus(1).click();
  assert.equal(confirm.disabled, false);
  confirm.click();
  assert.deepEqual([...(await choice)], [1, 1]);
  assert.deepEqual(context.drafts, [[1,0],[1,1]]);
});

test('interrupting a mandatory sort is distinct from choosing to keep the original order', async () => {
  const { context } = decisionUiFixture();
  const request = { side: 'player', nativeKind: 'SORT_CARD', title: 'Classer',
    sort: { index: 0, total: 1, canKeepOrder: true }, choices: [{ value: 0, label: 'X' }] };
  const interrupted = context.requestUiDecision(request);
  const keep = context.requestUiDecision(request);
  assert.equal(await interrupted, undefined);
  context.decisionOptions.children.find(child => child.className?.includes('board-order-keep')).click();
  assert.equal(await keep, null);
});

test('declaration list and board share a pending request, search and typed value until explicit confirmation', async () => {
  const { context, board } = decisionUiFixture({ spatial: true });
  const request = { side: 'player', nativeKind: 'ANNOUNCE_CARD', title: 'Nom', searchable: true, required: true,
    choices: [{ value: 21, name: 'Océan', label: 'Ocean', passcode: '24' }] };
  const control = name => context.decisionOptions.children.find(child => child.className?.includes(name));
  const pending = context.requestUiDecision(request);
  const selection = { query: 'Océan', page: 0, chosen: [21] };
  const migrate = () => context.requestUiDecision(request, { forceModal: true, fromBoard: true,
    reuseResolver: true, selection });
  migrate();
  assert.equal(control('board-announce-search').value, selection.query);
  const stale = control('board-decision-confirm');
  assert.equal(stale.disabled, false);
  let saved;
  board.show = (_, values) => { saved = values; return true; };
  control('decision-return-board').click();
  assert.deepEqual(saved, selection);
  migrate();
  stale.click();
  assert.ok(context.pendingDecisionResolver);
  control('board-decision-confirm').click();
  assert.equal(await pending, 21);
});

test('a face-up Gemini can use the Normal Summon command from its own zone', async () => {
  const f = monsterMenuFixture({ isSetFaceDown: false, name: 'King Pyron' }, ({request}) => request.choices[0].value);
  f.game.getAvailableActions = () => ({ positionChangeCardUids: [], nativeActions: [
    { kind: 'SELECT_SUMMON', cardUid: f.card.uid, nativeRef: { location: 2 }, id: 'hand' },
    { kind: 'SELECT_SUMMON', cardUid: 'other', nativeRef: { location: 4 }, id: 'other-zone' },
    { kind: 'SELECT_SUMMON', cardUid: f.card.uid, nativeRef: { location: 4 }, id: 'field', label: 'Invocation Normale Gémeau' }
  ] });
  f.game.activateNativeAction = id => f.calls.push(id);
  await f.context.openMonsterActionMenu(0);
  assert.deepEqual(f.calls, ['field']);
  assert.equal(f.requests[0].choices.length, 1);
  f.card.isSetFaceDown = true;
  await f.context.openMonsterActionMenu(0);
  assert.deepEqual(f.calls, ['field']);
});

test('a Token offers actions under its French name without replacing its native identity', async () => {
  const f = monsterMenuFixture({ name: 'Sheep Token', id: 73915054, isToken: true, isSetFaceDown: false });
  await f.context.openMonsterActionMenu(0);
  assert.equal(f.requests[0].title, 'Jeton Mouton');
  assert.equal(f.card.name, 'Sheep Token');
});

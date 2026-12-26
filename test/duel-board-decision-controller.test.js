import assert from 'node:assert/strict';
import test from 'node:test';
import { translateNativePrompt } from '../src/core/native/NativeDuelDecisions.js';
import { DuelBoardDecisionController, isBoardDecisionSelectionValid } from '../src/ui/DuelBoardDecisionController.js';

// Small DOM fixture with actual bubbling/capture boundaries, attributes and
// replacement semantics. The controller has no dependency on a browser global.
class Element {
  constructor(document, tag = 'div') {
    this.ownerDocument = document;
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.dataset = {};
    this.hidden = false;
    this.textContent = '';
    this.classList = {
      add: (...names) => { this.className = [...new Set([...this.className.split(' ').filter(Boolean), ...names])].join(' '); },
      remove: (...names) => { this.className = this.className.split(' ').filter(value => !names.includes(value)).join(' '); },
      contains: name => this.className.split(' ').includes(name),
      toggle: (name, force) => { const next = force ?? !this.classList.contains(name); this.classList[next ? 'add' : 'remove'](name); return next; }
    };
  }
  get className() { return this.attributes.get('class') ?? ''; }
  set className(value) { this.attributes.set('class', value); }
  get id() { return this.attributes.get('id') ?? ''; }
  set id(value) { this.attributes.set('id', value); }
  get isConnected() { return this === this.ownerDocument.body || Boolean(this.parentElement?.isConnected); }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = String(value);
  }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name.startsWith('data-')) delete this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())];
  }
  appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
  replaceChildren(...children) {
    if (this.contains(this.ownerDocument.activeElement)) this.ownerDocument.activeElement = this.ownerDocument.body;
    for (const child of this.children) child.parentElement = null;
    this.children = [];
    children.forEach(child => this.appendChild(child));
  }
  contains(element) { return element === this || this.children.some(child => child.contains(element)); }
  matches(selector) {
    return selector.split(',').some(part => {
      const terms = part.trim().split(/\s+/);
      const own = terms.pop();
      const id = own.match(/#([\w-]+)/)?.[1];
      if (id && this.id !== id) return false;
      const tag = own.match(/^([a-z]+)/)?.[1];
      if (tag && this.tagName !== tag.toUpperCase()) return false;
      if ([...own.matchAll(/\.([\w-]+)/g)].some(match => !this.classList.contains(match[1]))) return false;
      if ([...own.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)]
        .some(([, name, value]) => name === 'hidden' ? !this.hidden
          : value === undefined ? this.getAttribute(name) === null : this.getAttribute(name) !== value)) return false;
      return !terms.length || Boolean(this.parentElement?.closest(terms.join(' ')));
    });
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null; }
  querySelectorAll(selector) {
    return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  removeEventListener(type, listener) { this.listeners.set(type, (this.listeners.get(type) ?? []).filter(value => value !== listener)); }
  focus() { this.ownerDocument.activeElement = this; }
  getClientRects() { return this.isConnected && !this.hidden ? [{}] : []; }
  getBoundingClientRect() { return this.rect ?? { left: 20, top: 20, right: 80, bottom: 100 }; }
  click() { return this.ownerDocument.dispatch('click', this); }
}

function fixture() {
  const document = {
    listeners: new Map(),
    createElement: tag => new Element(document, tag),
    defaultView: { getComputedStyle: () => ({ display: 'block', visibility: 'visible' }) },
    addEventListener(type, listener, capture) {
      assert.equal(capture, true);
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
    },
    removeEventListener(type, listener) { this.listeners.set(type, (this.listeners.get(type) ?? []).filter(value => value !== listener)); },
    querySelectorAll(selector) { return this.body.querySelectorAll(selector); },
    querySelector(selector) { return this.body.querySelector(selector); },
    getElementById(id) { return this.querySelector(`#${id}`); },
    dispatch(type, target, fields = {}) {
      const event = { type, target, key: '', prevented: false, stopped: false,
        preventDefault() { this.prevented = true; },
        stopPropagation() { this.stopped = true; },
        stopImmediatePropagation() { this.stopped = true; this.immediate = true; }, ...fields };
      for (const listener of this.listeners.get(type) ?? []) { listener(event); if (event.immediate) break; }
      if (!event.immediate) for (const listener of target.listeners.get(type) ?? []) listener(event);
      return event;
    }
  };
  document.body = new Element(document, 'body');
  document.activeElement = document.body;
  const make = (tag, parent, attributes) => {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes ?? {})) element.setAttribute(key, value);
    parent.appendChild(element);
    return element;
  };
  const before = make('button', document.body, { id: 'btn-next-phase' });
  before.focus();
  const board = make('div', document.body, { id: 'duel-board' });
  const hand = make('div', document.body, { id: 'player-hand' });
  const host = make('section', document.body, { id: 'board-decision-prompt', class: 'hidden' });
  host.hidden = true;
  const zone = (index, side = 'player') => make('div', board,
    { class: 'card-zone', 'data-zone-type': 'monster', 'data-side': side, 'data-index': index, tabindex: '-1', 'aria-label': 'Zone initiale' });
  const card = uid => make('div', hand,
    { class: 'card-entity', 'data-uid': uid, 'data-hand-index': hand.children.length, tabindex: '-1', 'aria-disabled': 'true' });
  const results = [], fallbacks = [], announcements = [];
  const controller = new DuelBoardDecisionController({ documentRef: document, hostElement: host,
    onFinish: value => results.push(value), onFallback: request => fallbacks.push(request), announce: value => announcements.push(value) });
  return { document, board, hand, host, before, zone, card, make, controller, results, fallbacks, announcements };
}

const boardRef = (zoneIndex, side = 'player') => ({ side, zoneType: 'monster', zoneIndex });
const nativeChain = () => ({ side: 'player', nativeKind: 'SELECT_CHAIN', required: true,
  choices: [{ value: 0, label: 'Activer cet effet', boardRef: boardRef(1) }] });

test('a native board choice captures the card activation and preserves its numeric wire response', () => {
  const f = fixture();
  const zone = f.zone(1);
  const child = f.make('span', zone);
  assert.equal(f.controller.show(nativeChain()), true);
  assert.equal(f.host.getAttribute('role'), 'region');
  assert.equal(f.host.getAttribute('aria-modal'), null);
  assert.equal(zone.getAttribute('aria-label'), 'Activer cet effet');
  assert.equal(zone.classList.contains('board-decision-target'), true);
  assert.equal(f.document.dispatch('keydown', zone, { key: 'Tab' }).prevented, false);
  const requiredEscape = f.document.dispatch('keydown', zone, { key: 'Escape' });
  assert.equal(requiredEscape.prevented, true);
  assert.equal(f.controller.active, true);
  const click = f.document.dispatch('click', child);
  assert.equal(click.immediate, true);
  assert.deepEqual(f.results, [0]);
  assert.equal(f.controller.active, false);
  assert.equal(f.document.activeElement, f.before);
  assert.equal(zone.getAttribute('aria-label'), 'Zone initiale');
  assert.equal(zone.getAttribute('tabindex'), '-1');
  assert.equal(zone.classList.contains('board-decision-target'), false);
  assert.equal([...f.document.listeners.values()].flat().length, 0);
});

test('Enter selects a highlighted target and Escape cancels only an optional choice', () => {
  const f = fixture(); const zone = f.zone(1);
  f.controller.show(nativeChain());
  assert.equal(f.document.dispatch('keydown', zone, { key: 'Enter' }).immediate, true);
  assert.deepEqual(f.results, [0]);
  f.controller.show({ ...nativeChain(), required: false });
  f.document.dispatch('keydown', zone, { key: 'Escape' });
  assert.deepEqual(f.results, [0, null]);
});

test('multi-selection keeps exact combinations, maximum and engine validation on the terrain', () => {
  const f = fixture();
  const a = f.card('a'), b = f.card('b'), c = f.card('c');
  const request = { side: 'player', required: true, multiple: true, minimum: 1, maximum: 2,
    candidates: ['a', 'b', 'c'].map(uid => ({ uid, name: uid })),
    validSelections: [['a', 'c']], validateSelection: values => values.includes('c'),
    selectionSummary: values => `Valeur : ${values.length * 2}.` };
  assert.equal(f.controller.show(request), true);
  const confirm = f.host.querySelector('.board-decision-confirm');
  assert.equal(confirm.disabled, true);
  a.click(); b.click();
  assert.equal(confirm.disabled, true);
  c.click(); // Maximum reached; no hidden auto-deselection.
  assert.equal(c.getAttribute('aria-pressed'), 'false');
  b.click(); c.click();
  assert.equal(confirm.disabled, false);
  assert.equal(f.host.querySelector('.board-decision-status').textContent.includes('Valeur : 4.'), true);
  assert.equal(a.classList.contains('board-decision-selected'), true);
  confirm.click();
  assert.deepEqual(f.results, [['a', 'c']]);
  assert.equal(a.getAttribute('aria-disabled'), 'true');
  assert.equal(a.getAttribute('aria-pressed'), null);
});

test('native hand discards mark click order, undo only the last choice and send the exact wire indices', () => {
  const f = fixture();
  const cards = ['hand-a', 'hand-b', 'hand-c'].map(f.card);
  const hidden = () => assert.fail('A face-down candidate must not trigger identity or image resolution');
  f.controller.cardImage = hidden;
  const decision = translateNativePrompt({
    type: 15, player: 0, min: 2, max: 2, can_cancel: false,
    selects: [0, 1, 2].map(sequence => ({ controller: 0, location: 2, sequence, code: 0 }))
  }, { selectionHint: 501, resolveCard: hidden });
  assert.ok(f.controller.show(decision.request));
  assert.equal(f.host.querySelector('.board-decision-heading').textContent, 'CARTES À DÉFAUSSER');
  assert.equal(f.host.querySelector('.board-decision-cancel'), null);
  const undo = f.host.querySelector('.board-selection-undo');
  const confirm = f.host.querySelector('.board-decision-confirm');
  const status = f.host.querySelector('.board-decision-status');
  const ranks = () => cards.map(card => card.getAttribute('data-decision-order'));
  assert.equal(undo.disabled, true);
  assert.equal(confirm.textContent, 'DÉFAUSSER (0/2)');
  cards[2].click();
  assert.deepEqual(ranks(), [null, null, '1']);
  assert.match(status.textContent, /Encore 1 choix/);
  assert.equal(confirm.disabled, true);
  confirm.click();
  cards[1].click();
  assert.equal(undo.textContent, '↶ RETIRER LE CHOIX 2');
  assert.equal(confirm.disabled, false);
  assert.deepEqual(ranks(), [null, '2', '1']);
  undo.click();
  assert.deepEqual(ranks(), [null, null, '1']);
  assert.equal(confirm.disabled, true);
  assert.equal(cards[1].getAttribute('aria-pressed'), 'false');
  assert.doesNotMatch(cards[1].getAttribute('aria-label'), /choix/);
  undo.focus();
  undo.click();
  assert.equal(undo.disabled, true);
  assert.equal(f.document.activeElement, cards[2]);
  assert.deepEqual(ranks(), [null, null, null]);
  f.document.dispatch('keydown', cards[2], { key: 'Enter' });
  cards[0].click();
  assert.ok(f.controller.refresh());
  assert.deepEqual(ranks(), ['2', null, '1']);
  assert.match(cards[2].getAttribute('aria-label'), /^Carte face verso .* · choix 1$/);
  assert.match(cards[0].getAttribute('aria-label'), /^Carte face verso .* · choix 2$/);
  assert.equal(confirm.textContent, 'DÉFAUSSER (2/2)');
  assert.doesNotMatch(status.textContent, /Encore/);
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(f.results, [['2', '0']]);
  assert.deepEqual(decision.toResponse(f.results[0]), { type: 5, indicies: [2, 0] });
  assert.deepEqual(ranks(), [null, null, null]);
  assert.equal(f.document.activeElement, f.before);
  assert.equal(f.host.querySelector('img'), null);
});

test('the validation helper rejects duplicates, unknown cards, invalid subsets and failed engine checks', () => {
  const request = { candidates: [{ uid: 'a' }, { uid: 'b' }], minimum: 0, maximum: 1,
    validSelections: [[], ['a']], validateSelection: values => !values.includes('b') };
  assert.equal(isBoardDecisionSelectionValid(request, []), true);
  assert.equal(isBoardDecisionSelectionValid(request, ['a']), true);
  for (const values of [['a', 'a'], ['missing'], ['b'], ['a', 'b']])
    assert.equal(isBoardDecisionSelectionValid(request, values), false);
  assert.equal(isBoardDecisionSelectionValid({ ...request, validateSelection: () => { throw Error('stale'); } }, ['a']), false);
  assert.equal(isBoardDecisionSelectionValid({ ...request, maximum: 0 }, ['a']), false);
});

test('discard strip removes any chosen copy and arrows follow the displayed hand instead of wire order', () => {
  const f = fixture();
  const cards = ['a', 'b', 'c', 'd'].map(f.card);
  const decision = translateNativePrompt({
    type: 15, player: 0, min: 2, max: 2, can_cancel: false,
    selects: [2, 0, 3, 1].map(sequence => ({ controller: 0, location: 2, sequence, code: 0 }))
  }, { selectionHint: 501, resolveCard: () => assert.fail('An unknown candidate cannot be resolved') });
  assert.ok(f.controller.show(decision.request));
  const key = key => f.document.dispatch('keydown', f.document.activeElement, { key });
  const confirm = f.host.querySelector('.board-decision-confirm');
  const strip = f.host.querySelector('.board-discard-strip');
  assert.ok(strip.hidden);
  assert.equal(f.document.activeElement, cards[2]);
  key('ArrowRight');
  assert.equal(f.document.activeElement, cards[3]);
  key(' ');
  key('ArrowUp');
  assert.equal(f.document.activeElement, cards[3]);
  key('Home');
  assert.equal(f.document.activeElement, cards[0]);
  key('Enter');
  assert.ok(!strip.hidden);
  assert.equal(strip.children.length, 2);
  assert.deepEqual(strip.children.map(button => button.children[1].textContent), ['#4 ×', '#1 ×']);
  assert.match(strip.children[0].getAttribute('aria-label'), /Carte face verso/);
  const staleButton = strip.children[0];
  staleButton.click();
  assert.equal(f.document.activeElement, cards[3]);
  assert.equal(confirm.disabled, true);
  assert.equal(cards[0].getAttribute('data-decision-order'), '1');
  assert.equal(cards[3].getAttribute('aria-pressed'), 'false');
  key('ArrowLeft');
  key('Enter');
  staleButton.click();
  assert.match(f.host.querySelector('.board-decision-status').textContent, /4 → 2/);
  key('ArrowUp');
  assert.equal(f.document.activeElement, confirm);
  confirm.click();
  assert.deepEqual(f.results, [['1', '0']]);
  assert.ok(!f.host.classList.contains('board-discard-open'));
});

test('weighted choices show the offered values, including alternatives, and clear them after confirmation', () => {
  const f = fixture();
  const [four, six, eight] = ['copy-a', 'copy-b', 'copy-c'].map(f.card);
  const d = translateNativePrompt({ type: 23, player: 0, amount: 10, select_max: 0, min: 1, max: 3,
    selects: [4 | (3 << 16), 6, 8].map((amount, sequence) => ({ controller: 0, location: 2, sequence, amount,
      code: 0 })) }, { selectionHint: 504, resolveCard: () => assert.fail('Payment must not look up hidden cards') });
  assert.ok(f.controller.show(d.request));
  assert.equal(four.getAttribute('data-payment-value'), '4 ou 3');
  assert.equal(six.getAttribute('data-payment-value'), '6');
  assert.equal(eight.getAttribute('aria-disabled'), 'true');
  const confirm = f.host.querySelector('.board-decision-confirm');
  four.click(); six.click();
  assert.ok(!confirm.disabled);
  assert.equal(confirm.textContent, 'CONFIRMER · 2 CARTES');
  assert.match(f.host.querySelector('.board-decision-status').textContent, /Coût atteint/);
  f.controller.refresh();
  assert.equal(four.getAttribute('data-payment-value'), '4 ou 3');
  confirm.click();
  assert.equal(four.getAttribute('data-payment-value'), null);
  assert.equal(six.getAttribute('data-payment-value'), null);
  assert.deepEqual(d.toResponse(f.results[0]), { type: 14, indicies: [0, 1] });
});

test('a pending target prevents unrelated cards, drag gestures and position shortcuts from mutating play', () => {
  const f = fixture(); f.zone(1); const other = f.zone(2);
  f.controller.show(nativeChain());
  assert.equal(other.click().immediate, true);
  assert.equal(f.document.dispatch('dragstart', other).prevented, true);
  assert.equal(f.document.dispatch('pointerdown', other).immediate, true);
  assert.equal(f.document.dispatch('keydown', other, { key: 'r' }).prevented, true);
  assert.deepEqual(f.results, []);
  assert.equal(f.controller.active, true);
});

test('native response indices are never mistaken for rendered card identities', () => {
  const f = fixture(); const zero = f.card('0');
  assert.equal(f.controller.show({ side: 'player', nativeKind: 'SELECT_CARD', multiple: true,
    candidates: [{ uid: '0', name: 'Carte face verso' }] }), false);
  assert.equal(zero.classList.contains('board-decision-target'), false);
  assert.equal(f.host.hidden, true);
});

test('piles, missing targets and partial visibility keep the complete conventional picker', () => {
  const f = fixture(); f.zone(1);
  for (const candidates of [
    [{ uid: '0', boardRef: { side: 'player', zoneType: 'graveyard' } }],
    [{ uid: '0', boardRef: boardRef(1) }, { uid: '1', boardRef: boardRef(2) }],
    [{ uid: '0', boardRef: boardRef(1) }, { uid: '1' }]
  ]) assert.equal(f.controller.show({ side: 'player', nativeKind: 'SELECT_CARD', multiple: true, candidates }), false);
  assert.equal(f.document.querySelector('.board-decision-target'), null);
});

test('hidden zones are unavailable without invoking any card identity resolver', () => {
  const f = fixture(); const zone = f.zone(1); zone.hidden = true;
  assert.equal(f.controller.show(nativeChain()), false);
  assert.equal(f.host.hidden, true);
});

test('rerender refresh rebinds targets, preserves selection and restores detached attributes', () => {
  const f = fixture(); const a = f.card('a');
  f.controller.show({ side: 'player', multiple: true, minimum: 1, maximum: 1, candidates: [{ uid: 'a', name: 'A' }] });
  a.click(); a.focus();
  const confirm = f.host.querySelector('.board-decision-confirm');
  f.hand.replaceChildren();
  const replacement = f.card('a');
  assert.equal(f.controller.refresh(), true);
  assert.equal(f.host.querySelector('.board-decision-confirm'), confirm, 'refresh keeps the prompt buttons stable');
  assert.equal(replacement.getAttribute('aria-pressed'), 'true');
  assert.equal(f.document.activeElement, replacement);
  assert.equal(a.classList.contains('board-decision-target'), false);
  confirm.click();
  assert.deepEqual(f.results, [['a']]);
});

test('a disappearing target migrates once to fallback without fabricating an answer', () => {
  const f = fixture(); f.zone(1); const request = nativeChain();
  f.controller.show(request);
  f.board.replaceChildren();
  assert.equal(f.controller.refresh(), false);
  assert.equal(f.controller.active, false);
  assert.deepEqual(f.fallbacks, [request]);
  assert.deepEqual(f.results, []);
  assert.equal([...f.document.listeners.values()].flat().length, 0);
});

test('closing a secondary modal cannot silently pass a pending priority choice', () => {
  const f = fixture(); f.zone(1);
  f.controller.show({ ...nativeChain(), required: false });
  const modal = f.make('section', f.document.body, { role: 'dialog', 'aria-modal': 'true' });
  const close = f.make('button', modal);
  assert.equal(f.document.dispatch('keydown', close, { key: 'Escape' }).prevented, false);
  assert.equal(f.controller.active, true);
  assert.deepEqual(f.results, []);
  const otherCard = f.make('div', modal, { class: 'card-entity' });
  assert.equal(otherCard.click().prevented, false);
});

test('cleanup preserves newer accessibility state written by a board render', () => {
  const f = fixture(); const zone = f.zone(1);
  f.controller.show(nativeChain());
  zone.setAttribute('aria-label', 'Nouvelle carte sur le terrain');
  zone.setAttribute('aria-disabled', 'true');
  f.controller.clear();
  assert.equal(zone.getAttribute('aria-label'), 'Nouvelle carte sur le terrain');
  assert.equal(zone.getAttribute('aria-disabled'), 'true');
  assert.equal(zone.getAttribute('data-board-decision-label'), null);
});

test('a short anchored action menu keeps all actions and releases the board after fallback', () => {
  const f = fixture(); const card = f.card('my-card');
  const request = { side: 'player', anchorUid: 'my-card', type: 'monster-field-action',
    choices: [{ value: 'attack', label: 'ATTAQUER' }, { value: 'effect', label: 'EFFET' }] };
  assert.equal(f.controller.show(request), true);
  assert.equal(card.classList.contains('board-decision-target'), true);
  assert.equal(f.host.querySelectorAll('.board-decision-option').length, 2);
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(f.fallbacks, [request]);
  assert.deepEqual(f.results, []);
  assert.equal(card.classList.contains('board-decision-target'), false);
});

test('a native replacement accepts only on its own zone, retains both typed answers and survives redraws', () => {
  const f = fixture(), a = f.zone(0), b = f.zone(1);
  const decision = translateNativePrompt({ type: 12, player: 0, controller: 0,
    code: 2525268, location: 4, sequence: 1, description: 96n });
  assert.ok(f.controller.show(decision.request));
  assert.equal(a.getAttribute('data-board-response'), null);
  assert.equal(b.getAttribute('data-board-response'), 'OUI');
  a.click();
  f.document.dispatch('keydown', b, { key: 'Escape' });
  assert.deepEqual(f.results, []);
  f.board.replaceChildren();
  const replacement = f.zone(1);
  assert.ok(f.controller.refresh());
  assert.equal(b.getAttribute('data-board-response'), null);
  assert.equal(replacement.getAttribute('data-board-response'), 'OUI');
  const stale = f.host.querySelector('.board-effect-decline');
  f.document.dispatch('keydown', replacement, { key: 'Enter' });
  assert.equal(replacement.getAttribute('data-board-response'), null);
  assert.ok(f.controller.show(decision.request));
  stale.click();
  f.host.querySelector('.board-effect-decline').click();
  assert.ok(f.controller.show(decision.request));
  f.host.querySelector('.board-effect-accept').click();
  assert.deepEqual(f.results, [true, false, true]);
  assert.deepEqual(decision.toResponse(f.results[1]), { type: 2, yes: false });
});

test('an effect in a shared pile points to its question and never activates by clicking the pile', () => {
  const f = fixture(), banished = makePile(f, 'banished');
  const decision = translateNativePrompt({ type: 12, player: 0, controller: 0,
    code: 18940725, location: 32, sequence: 0, description: 221n });
  assert.ok(f.controller.show(decision.request));
  assert.ok(banished.classList.contains('board-decision-target'));
  assert.equal(banished.getAttribute('data-board-response'), null);
  banished.click();
  assert.equal(f.document.activeElement, f.host.querySelector('.board-effect-accept'));
  assert.deepEqual(f.results, []);
  f.host.querySelector('.board-effect-decline').click();
  assert.deepEqual(f.results, [false]);
});

test('a hidden opposing hand never binds a native boolean to a matching local uid or discloses private data', () => {
  const f = fixture(), mine = f.card('0');
  const decision = translateNativePrompt({ type: 12, player: 0, controller: 1, location: 2, sequence: 0,
    get code() { assert.fail('private code'); }, get description() { assert.fail('private text'); } });
  assert.ok(f.controller.show(decision.request));
  assert.equal(f.document.querySelector('[data-board-response]'), null);
  mine.click();
  assert.deepEqual(f.results, []);
  f.host.querySelector('.board-effect-decline').click();
  assert.deepEqual(f.results, [false]);
});

test('optional and forced simultaneous triggers on one card keep all indices and only the offered decline', () => {
  const f = fixture(), zone = f.zone(0);
  const ref = { controller: 0, code: 100, location: 4, sequence: 0 };
  const trigger = forced => translateNativePrompt({ type: 16, player: 0, forced, spe_count: 0x7f,
    selects: [{ ...ref, description: 10n }, { ...ref, description: 11n }] },
  { resolveDescription: id => id === 10n ? 'Effet A' : 'Effet B' });
  for (const forced of [true, false]) {
    const decision = trigger(forced);
    assert.ok(f.controller.show(decision.request));
    assert.equal(zone.getAttribute('data-board-response'), '2 EFFETS');
    assert.equal(zone.getAttribute('aria-expanded'), 'false');
    assert.equal(f.host.querySelector('.board-priority-pass'), null);
    assert.equal(Boolean(f.host.querySelector('.board-trigger-decline')), !forced);
    zone.click();
    assert.equal(zone.getAttribute('aria-expanded'), 'true');
    const effects = f.host.querySelectorAll('.board-decision-option');
    assert.match(effects[0].textContent, /Effet A/);
    assert.match(effects[1].textContent, /Effet B/);
    f.document.dispatch('keydown', effects[0], { key: 'Escape' });
    assert.equal(zone.getAttribute('aria-expanded'), 'false');
    f.document.dispatch('keydown', zone, { key: 'Escape' });
    assert.ok(f.controller.active);
    if (forced) {
      zone.click();
      f.host.querySelectorAll('.board-decision-option')[1].click();
    } else f.host.querySelector('.board-trigger-decline').click();
    assert.equal(zone.getAttribute('aria-expanded'), null);
    assert.deepEqual(decision.toResponse(f.results.at(-1)), { type: 8, index: forced ? 1 : null });
  }
  assert.deepEqual(f.results, [1, null]);
});

test('quick responses in hand follow visible ordinals and preserve the index or the explicit pass', () => {
  const f = fixture(), a = f.card('a'), b = f.card('b'), c = f.card('c');
  const decision = translateNativePrompt({ type: 16, player: 0, forced: false,
    selects: [2, 0].map(sequence => ({ controller: 0, code: 70046172, location: 2, sequence })) });
  assert.ok(f.controller.show(decision.request));
  assert.ok(f.host.classList.contains('board-hand-choice'));
  assert.equal(b.getAttribute('data-board-response'), null);
  f.document.dispatch('keydown', c, { key: 'ArrowLeft' });
  assert.equal(f.document.activeElement, a);
  f.document.dispatch('keydown', a, { key: ' ' });
  assert.deepEqual(decision.toResponse(f.results[0]), { type: 8, index: 1 });
  assert.ok(f.controller.show(decision.request));
  f.host.querySelector('.board-priority-pass').click();
  assert.deepEqual(f.results, [1, null]);
  assert.equal(f.document.querySelector('[data-board-response]'), null);
});

test('the sandbox optional hand effect shows the damage and only the offered copy accepts', () => {
  const f = fixture(), a = f.card('a'), b = f.card('b');
  assert.ok(f.controller.show({ side: 'player', type: 'activate-hand-effect',
    damage: 500, card: { uid: 'b', name: 'Kuriboh' } }));
  assert.match(f.host.querySelector('.board-decision-description').textContent, /Kuriboh.*500/);
  a.click();
  f.document.dispatch('keydown', b, { key: 'Escape' });
  assert.deepEqual(f.results, []);
  b.click();
  assert.deepEqual(f.results, [true]);
});

test('native priority passing returns null and duplicate effects remain available by card', () => {
  const f = fixture(); f.zone(1); f.zone(2);
  const request = { ...nativeChain(), required: false,
    choices: [...nativeChain().choices, { value: null, label: 'PASSER LA PRIORITÉ' }] };
  assert.equal(f.controller.show(request), true);
  assert.equal(f.host.querySelector('.board-decision-cancel'), null);
  f.host.querySelector('.board-decision-option').click();
  assert.deepEqual(f.results, [null]);
  assert.equal(f.controller.show({ ...nativeChain(), choices: [
    { value: 0, label: 'Premier effet', boardRef: boardRef(1) },
    { value: 1, label: 'Second effet', boardRef: boardRef(1) },
    { value: 2, label: 'Troisième effet', boardRef: boardRef(2) }
  ] }), true);
  assert.equal(f.host.querySelectorAll('.board-decision-option').length, 0);
  f.document.querySelector('.card-zone[data-index="1"]').click();
  assert.deepEqual(f.host.querySelectorAll('.board-decision-option').map(button => button.textContent), ['Premier effet', 'Second effet']);
  assert.deepEqual(f.results, [null], 'choosing a card cannot automatically select one of its effects');
  f.host.querySelector('.board-decision-back').click();
  assert.equal(f.host.querySelectorAll('.board-decision-option').length, 0);
  assert.equal(f.controller.active, true);
  f.document.querySelector('.card-zone[data-index="1"]').click();
  f.host.querySelectorAll('.board-decision-option')[1].click();
  assert.deepEqual(f.results, [null, 1]);
});

test('nine effects on one physical zone stay reachable on the board without auto-selecting an action', () => {
  const f = fixture(), zone = f.zone(1);
  const choices = Array.from({ length: 9 }, (_, i) => ({
    value: 50 - i, label: 'Effet ' + (i + 1), boardRef: boardRef(1)
  }));
  assert.ok(f.controller.show({ ...nativeChain(), choices }));
  const options = () => f.host.querySelectorAll('.board-decision-option');
  assert.equal(options().length, 0);
  zone.click();
  assert.deepEqual(options().map(button => button.textContent), choices.map(choice => choice.label));
  const stale = options()[8];
  f.host.querySelector('.board-decision-back').click();
  assert.equal(f.document.activeElement, zone);
  stale.click();
  assert.deepEqual(f.results, []);
  zone.click();
  options()[8].click();
  assert.deepEqual(f.results, [42]);
  assert.deepEqual(f.fallbacks, []);
});

test('grouped contextual choices survive a rerender and return to the replacement card', () => {
  const f = fixture(); const first = f.zone(1); f.zone(2);
  const request = { side: 'player', type: 'native-available-actions', choices: [
    { value: 'summon:a', label: 'INVOQUER A', boardRef: boardRef(1) },
    { value: 'set:a', label: 'POSER A', boardRef: boardRef(1) },
    { value: 'summon:b', label: 'INVOQUER B', boardRef: boardRef(2) }
  ] };
  f.controller.show(request);
  first.click();
  const options = f.host.querySelectorAll('.board-decision-option');
  f.board.replaceChildren();
  const replacement = f.zone(1); f.zone(2);
  assert.equal(f.controller.refresh(), true);
  assert.equal(f.host.querySelector('.board-decision-option'), options[0]);
  f.host.querySelector('.board-decision-back').click();
  assert.equal(f.document.activeElement, replacement);
  replacement.click();
  f.host.querySelectorAll('.board-decision-option')[1].click();
  assert.deepEqual(f.results, ['set:a']);
});

test('projected pointer fallback only selects an unambiguous highlighted target', () => {
  const f = fixture(); const zone = f.zone(1);
  f.controller.show(nativeChain());
  assert.equal(f.document.dispatch('click', f.board, { clientX: 30, clientY: 40 }).immediate, true);
  assert.deepEqual(f.results, [0]);
  const second = f.zone(2); second.rect = zone.getBoundingClientRect();
  f.controller.show({ ...nativeChain(), choices: [...nativeChain().choices,
    { value: 1, label: 'Autre effet', boardRef: boardRef(2) }] });
  f.document.dispatch('click', f.board, { clientX: 30, clientY: 40 });
  assert.deepEqual(f.results, [0]);
  assert.equal(f.controller.active, true);
});

const pileRef = (zoneType, side = 'player') => ({ side, zoneType });
function makePile(f, zoneType, side = 'player') {
  return f.make('div', f.board, { id: `${side}-${zoneType}-zone`, class: 'card-zone', 'aria-label': 'Pile' });
}

test('in-progress material groups mark only the current native picks and require explicit completion', () => {
  const f = fixture();
  const [first, second] = ['a', 'b'].map(f.card);
  const extra = makePile(f, 'extra');
  const hand = sequence => ({ controller: 0, location: 2, code: 0, sequence });
  const prompt = { type: 26, player: 0, min: 1, max: 1, can_finish: true, can_cancel: false,
    select_cards: [hand(1)], unselect_cards: [{ controller: 0, location: 64, code: 0, sequence: 1 }, hand(0)] };
  const decision = translateNativePrompt(prompt, { selectionHint: 509 });
  assert.equal(f.controller.show(decision.request), true);
  assert.equal(first.getAttribute('aria-pressed'), 'true');
  assert.equal(second.getAttribute('aria-pressed'), 'false');
  assert.equal(extra.getAttribute('data-decision-order'), '1');
  extra.click();
  assert.equal(f.host.querySelector('.board-pile-option').getAttribute('aria-pressed'), 'true');
  assert.ok(f.controller.refresh());
  assert.ok(first.classList.contains('board-decision-selected'));
  const picks = f.host.querySelectorAll('.board-pick');
  assert.equal(picks.length, 2);
  assert.equal(picks[1].children[1].textContent, '#1 ×');
  f.document.dispatch('keydown', first, { key: 'Escape' }); // Close pile
  f.document.dispatch('keydown', first, { key: 'Escape' }); // Never confirms
  picks[1].click(); // Detached controls cannot remove a choice
  assert.deepEqual(f.results, []);
  f.host.querySelectorAll('.board-pick')[1].click();
  assert.deepEqual(f.results, [2]);
  assert.deepEqual(decision.toResponse(f.results[0]), { type: 7, index: 2 });
  assert.equal(extra.getAttribute('data-decision-order'), null);
  assert.equal(first.getAttribute('aria-pressed'), null);
  const next = translateNativePrompt({ ...prompt, can_finish: false, unselect_cards: [hand(1)], select_cards: [hand(0)] });
  f.controller.show(next.request);
  assert.equal(first.getAttribute('aria-pressed'), 'false');
  assert.equal(second.getAttribute('aria-pressed'), 'true');
  assert.equal(f.host.querySelector('.board-decision-confirm'), null);
  assert.equal(f.host.querySelector('.board-decision-cancel'), null);
  second.click();
  assert.deepEqual(f.results, [2, 1]);
  f.controller.show(decision.request);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [2, 1, null]);
  assert.deepEqual(decision.toResponse(null), { type: 7, index: null });
});

test('removable selections work across a filtered pile, a monster and two copies in hand without submitting', () => {
  const f = fixture();
  const [first, second] = ['hand-copy-a', 'hand-copy-b'].map(f.card);
  const monster = f.zone(3), deck = makePile(f, 'deck');
  const refs = [{ controller: 0, location: 2, sequence: 1 }, { controller: 0, location: 4, sequence: 3 },
    { controller: 0, location: 2, sequence: 0 }, ...Array.from({ length: 8 }, (_, sequence) =>
      ({ controller: 0, location: 1, sequence }))];
  const d = translateNativePrompt({ type: 15, player: 0, min: 2, max: 3, can_cancel: true, selects: refs });
  assert.ok(f.controller.show(d.request));
  f.document.dispatch('keydown', second, { key: 'ArrowLeft' });
  assert.equal(f.document.activeElement, first);
  first.click(); monster.click(); deck.click();
  const option = f.host.querySelectorAll('.board-pile-option')[5];
  option.click();
  const filter = f.host.querySelector('input');
  filter.value = 'inconnu';
  f.document.dispatch('input', filter);
  assert.equal(option.hidden, true);
  const picks = f.host.querySelectorAll('.board-pick');
  assert.deepEqual(picks.map(button => button.children[1].textContent), ['#1 ×', 'M4 ×', 'Deck ×']);
  picks[2].click();
  assert.equal(option.getAttribute('aria-pressed'), 'false');
  assert.equal(deck.getAttribute('aria-pressed'), 'false');
  f.host.querySelector('.board-pick').click();
  assert.equal(first.getAttribute('aria-pressed'), 'false');
  assert.equal(monster.getAttribute('data-decision-order'), '1');
  assert.ok(f.host.querySelector('.board-decision-confirm').disabled);
  second.click();
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['1', '0']]);
  assert.deepEqual(d.toResponse(f.results[0]), { type: 5, indicies: [1, 0] });
});

test('homonymous Tokens stay distinguishable in French by their side and zone, including removable picks', () => {
  const f = fixture();
  const left = f.zone(1), right = f.zone(3, 'opponent');
  const refs = [
    {code:35268888,controller:0,location:4,sequence:1,position:1},
    {code:69890968,controller:1,location:4,sequence:3,position:4}
  ];
  const d = translateNativePrompt({ type:15, player:0, min:1, max:2, selects:refs }, { metadata:[
    {code:35268888,name:'Ghost Token'}, {code:69890968,name:'Phantasm Token'}
  ] });
  assert.ok(f.controller.show(d.request));
  assert.match(left.getAttribute('aria-label'), /Jeton Fantôme — Votre Zone Monstre 2/);
  assert.match(right.getAttribute('aria-label'), /Jeton Fantôme — Adversaire — Zone Monstre 4/);
  right.click();
  left.click();
  const picks = f.host.querySelectorAll('.board-pick');
  assert.deepEqual(picks.map(button => button.children[0].textContent), ['1. Jeton Fantôme','2. Jeton Fantôme']);
  assert.deepEqual(picks.map(button => button.children[1].textContent), ['Adv. M4 ×','M2 ×']);
  picks[1].click();
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(d.toResponse(f.results[0]), {type:5, indicies:[1]});
  assert.equal(right.getAttribute('aria-label'), 'Zone initiale');
});

test('the two sides of an Extra Monster Zone can be selected explicitly and retain the original address', () => {
  for (const type of [18, 24]) {
    const f = fixture(), extra = f.make('div', f.board, { class: 'card-zone', 'data-zone-type': 'extra-monster', 'data-index': 0 });
    const d = translateNativePrompt({ type, player: 0, count: 1, field_mask: ~(1 << 5 | 1 << 22) });
    assert.ok(f.controller.show(d.request));
    extra.click();
    const options = f.host.querySelectorAll('.board-pile-option');
    assert.equal(options.length, 2);
    assert.match(options[0].getAttribute('aria-label'), /Votre/);
    assert.match(options[1].getAttribute('aria-label'), /Adversaire/);
    assert.deepEqual(f.results, []);
    options[1].click();
    f.host.querySelector('.board-decision-confirm').click();
    assert.deepEqual(f.results, [['1']]);
    assert.deepEqual(d.toResponse(f.results[0]).places, [{ player: 1, location: 4, sequence: 6 }]);
  }
});

test('opponent hand choices stay anonymous and incomplete selections use the safe fallback', () => {
  const f = fixture();
  f.card('0');
  const hidden = { controller: 1, location: 2, sequence: 6,
    get code() { assert.fail('No private lookup'); }, get description() { assert.fail('No private text'); } };
  const d = translateNativePrompt({ type: 26, player: 0, select_cards: [hidden],
    unselect_cards: [{ controller: 0, location: 2, sequence: 0 }] });
  assert.equal(f.controller.show(d.request), false);
  assert.equal(f.host.querySelector('.board-pick'), null);
  assert.equal(d.request.choices[0].boardRef, null);
  assert.equal(d.request.choices[0].name, 'Carte face verso');
  assert.doesNotMatch(d.request.choices[0].label, /\d/);
  const cancel = translateNativePrompt({ type: 26, player: 0, can_cancel: true,
    select_cards: [{ controller: 0, location: 2, sequence: 0 }], unselect_cards: [] });
  f.controller.show(cancel.request);
  assert.equal(f.host.querySelector('.board-decision-confirm'), null);
  f.document.dispatch('keydown', f.hand, { key: 'Escape' });
  assert.deepEqual(f.results, [null]);
});

test('Deck filtering preserves duplicate wire identities and never submits a filtered-out choice', () => {
  const f = fixture(), deck = makePile(f, 'deck');
  const labels = ['Zinc', 'Écho', 'Feu', 'Lame', 'Aube', 'Écho', 'Ciel'];
  const choices = labels.map((label, index) => ({ value: index, label, boardRef: pileRef('deck') }));
  f.controller.show({ side: 'player', nativeKind: 'SELECT_UNSELECT_CARD', choices, required: true });
  assert.equal(f.host.querySelectorAll('.board-pile-option').length, 0);
  f.document.dispatch('keydown', deck, { key: 'Enter' });
  const options = f.host.querySelectorAll('.board-pile-option');
  assert.deepEqual(options.map(button => button.getAttribute('aria-label')),
    ['Aube', 'Ciel', 'Écho', 'Écho', 'Feu', 'Lame', 'Zinc']);
  assert.deepEqual(choices.map(item => item.label), labels);
  const filter = f.host.querySelector('input');
  filter.value = ' ECHO ';
  f.document.dispatch('input', filter);
  assert.equal(f.host.querySelector('.board-pile-name').textContent, 'Deck · 2/7');
  options[0].click();
  assert.deepEqual(f.results, []);
  options.filter(button => !button.hidden)[1].click();
  assert.deepEqual(f.results, [5]);
  assert.equal(deck.getAttribute('aria-label'), 'Pile');
  assert.equal(deck.getAttribute('aria-expanded'), null);
});

test('Deck badges count selected cards without exposing wire indices, even when undoing a filtered choice', () => {
  const f = fixture(), deck = makePile(f, 'deck');
  f.controller.cardImage = () => assert.fail('An opaque option ID is not an art ID');
  const candidates = ['Zinc', 'Écho', 'Feu', 'Lame', 'Aube', 'Écho', 'Ciel'].map((label, index) =>
    ({ uid: 9234100 + index, label, boardRef: pileRef('deck') }));
  assert.ok(f.controller.show({ side: 'player', nativeKind: 'SELECT_CARD', required: true,
    minimum: 2, maximum: 3, multiple: true, candidates }));
  deck.click();
  const options = f.host.querySelectorAll('.board-pile-option');
  const undo = f.host.querySelector('.board-selection-undo');
  const filter = f.host.querySelector('input');
  const [aube, ciel, firstEcho, secondEcho] = options;
  secondEcho.click();
  aube.click();
  firstEcho.click();
  assert.equal(deck.getAttribute('data-decision-order'), '3');
  assert.match(deck.getAttribute('aria-label'), /sélection de 3$/);
  assert.equal(secondEcho.getAttribute('aria-label'), 'Écho · choix 1');
  assert.equal(firstEcho.getAttribute('aria-label'), 'Écho · choix 3');
  aube.click();
  assert.equal(firstEcho.getAttribute('data-decision-order'), '2');
  assert.equal(aube.getAttribute('data-decision-order'), null);
  filter.value = 'Ciel';
  f.document.dispatch('input', filter);
  assert.equal(firstEcho.hidden, true);
  undo.click();
  assert.equal(firstEcho.getAttribute('aria-label'), 'Écho');
  assert.equal(deck.getAttribute('data-decision-order'), '1');
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, true);
  ciel.click();
  for (const element of [deck, ...options, ...f.host.querySelectorAll('button')]) {
    assert.doesNotMatch([element.textContent, ...element.attributes.values()].join(' '), /923410/);
  }
  assert.equal(f.host.querySelector('img'), null);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['9234105', '9234106']]);
  assert.equal(deck.getAttribute('data-decision-order'), null);
  assert.equal(deck.getAttribute('aria-label'), 'Pile');
});

test('mixed board and pile costs preserve selection, bounds and validation across replacement and fallback', () => {
  const f = fixture(), first = f.zone(0), graveyard = makePile(f, 'graveyard');
  const request = { side: 'player', nativeKind: 'SELECT_SUM', required: true, multiple: true,
    minimum: 2, maximum: 2, validSelections: [['8', '2']], candidates: [
      { uid: 2, label: 'Terrain', boardRef: boardRef(0) },
      { uid: 4, label: 'Premier', boardRef: pileRef('graveyard') },
      { uid: 8, label: 'Second', boardRef: pileRef('graveyard') }
    ] };
  let returned;
  f.controller.onFallback = (original, selected) => { assert.equal(original, request); returned = selected; };
  f.controller.show(request);
  first.click();
  graveyard.click();
  const [wrong, right] = f.host.querySelectorAll('.board-pile-option');
  wrong.click();
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, true);
  right.click();
  assert.equal(right.getAttribute('aria-pressed'), 'false');
  wrong.click();
  right.click();
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, false);
  f.document.dispatch('keydown', right, { key: 'Escape' });
  assert.equal(f.document.activeElement, graveyard);
  assert.deepEqual(f.results, []);
  const shortcut = f.host.querySelector('.board-pile-shortcut');
  f.board.replaceChildren();
  const replacement = makePile(f, 'graveyard'), zone = f.zone(0);
  assert.equal(f.controller.refresh(), true);
  assert.equal(zone.getAttribute('aria-pressed'), 'true');
  assert.equal(replacement.getAttribute('aria-pressed'), 'true');
  shortcut.click();
  assert.equal(replacement.getAttribute('aria-expanded'), 'true');
  right.click(); // A detached button from the old pile cannot deselect the live choice.
  assert.equal(f.host.querySelectorAll('.board-pile-option')[1].getAttribute('aria-pressed'), 'true');
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(returned, ['2', '8']);
  f.controller.show(request, [...returned, 'stale']);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['2', '8']]);
});

test('an unrevealed opposing pile never performs an art lookup, even with a numeric option ID', () => {
  const f = fixture(), pile = makePile(f, 'banished', 'opponent');
  f.controller.cardImage = () => assert.fail('No card identity was offered to the player');
  const request = { side: 'player', nativeKind: 'SELECT_CARD', candidates: [
    { uid: 12345678, id: 12345678, boardRef: pileRef('banished', 'opponent'), label: 'Carte face verso' }
  ] };
  f.controller.show(request);
  pile.click();
  assert.equal(f.host.querySelector('img'), null);
  assert.equal(f.host.querySelector('.board-pile-name').textContent, 'Cartes bannies · Adversaire · 1');
  f.document.dispatch('keydown', pile, { key: 'Escape' });
  assert.equal(f.controller.active, true);
  f.document.dispatch('keydown', pile, { key: 'Escape' });
  assert.deepEqual(f.results, [null]);
});

test('an empty projection wrapper can forward an unambiguous hit, another physical zone cannot', () => {
  const f = fixture(), wrapper = f.make('div', f.board, { class: 'duel-board-shadow-box' });
  const blocked = f.zone(0); f.zone(1);
  f.controller.show(nativeChain());
  const pointer = { clientX: 45, clientY: 45 };
  f.document.dispatch('click', blocked, pointer);
  assert.deepEqual(f.results, []);
  f.document.dispatch('click', wrapper, pointer);
  assert.deepEqual(f.results, [0]);
});

const counterPayment = () => ({
  nativeKind: 'SELECT_COUNTER', side: 'player',
  counter: { type: 1, total: 2, index: 0, sources: [
    { uid: '0', label: 'A', count: 3, boardRef: boardRef(0) },
    { uid: '1', label: 'B', count: 1, boardRef: boardRef(1) }
  ] }
});

test('a split payment is tentative, bounded and rebound after rendering the board', () => {
  const f = fixture(), first = f.zone(0), second = f.zone(1);
  assert.ok(f.controller.show(counterPayment()));
  const confirm = f.host.querySelector('.board-decision-confirm');
  const inputs = f.host.querySelectorAll('.board-counter-input');
  first.click();
  f.document.dispatch('keydown', second, { key: 'Enter' });
  assert.deepEqual(inputs.map(input => input.value), ['1', '1']);
  assert.equal(confirm.disabled, false);
  assert.equal(first.getAttribute('data-decision-order'), '1');
  assert.equal(second.getAttribute('aria-label'), 'B · retrait 1');
  inputs[0].value = '3';
  f.document.dispatch('input', inputs[0]);
  assert.equal(inputs[0].getAttribute('aria-invalid'), 'true');
  assert.equal(confirm.disabled, true);
  confirm.click();
  f.document.dispatch('blur', inputs[0]);
  assert.equal(inputs[0].value, '1');
  f.host.querySelectorAll('.board-counter-minus')[1].click();
  assert.equal(confirm.disabled, true);
  assert.equal(second.getAttribute('data-decision-order'), null);
  f.board.replaceChildren();
  const fresh = f.zone(0);
  f.zone(1);
  assert.ok(f.controller.refresh());
  assert.equal(first.getAttribute('data-decision-order'), null);
  assert.equal(fresh.getAttribute('data-decision-order'), '1');
  f.host.querySelector('.board-counter-plus').click();
  assert.equal(fresh.getAttribute('data-decision-order'), '2');
  f.document.dispatch('keydown', fresh, { key: 'Escape' });
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(f.results, [[2, 0]]);
  assert.equal(fresh.getAttribute('data-decision-order'), null);
  assert.equal(fresh.getAttribute('aria-label'), 'Zone initiale');

  // An enabled button from a detached prompt cannot settle the next one.
  assert.ok(f.controller.show(counterPayment(), [1, 1]));
  confirm.click();
  assert.ok(f.controller.active);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [[2, 0], [1, 1]]);
});

test('sorting duplicate cards preserves wire identities across undo, pile navigation and list fallback', () => {
  const f = fixture(), deck = makePile(f, 'deck');
  const request = { side: 'player', nativeKind: 'SORT_CARD', sort: { total: 3, index: 0, canKeepOrder: true },
    choices: ['Z', 'A', 'A'].map((label, value) => ({ label, value, boardRef: pileRef('deck') })) };
  let saved;
  f.controller.onFallback = (request, selection) => { saved = [request, selection]; };
  const options = () => f.host.querySelectorAll('.board-pile-option');
  assert.ok(f.controller.show(request));
  deck.click();
  options()[1].click();
  options()[0].click();
  f.host.querySelector('.board-order-undo').click();
  assert.deepEqual(options().map(el => el.getAttribute('data-decision-order')), [null, '1', null]);
  f.document.dispatch('keydown', deck, { key: 'Escape' });
  assert.equal(options().length, 0);
  assert.ok(f.host.querySelector('.board-order-keep').disabled);
  deck.click();
  options()[2].click();
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(saved[1], [2, 0]);
  assert.deepEqual(f.results, []);
  assert.ok(f.controller.show(...saved));
  deck.click();
  options()[1].click();
  assert.equal(options()[2].getAttribute('data-decision-order'), '1');
  options()[0].click();
  options()[1].click();
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, false);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [[0, 1, 2]]);
  assert.equal(deck.getAttribute('aria-expanded'), null);
  assert.ok(f.controller.show(request));
  f.document.dispatch('keydown', deck, { key: 'Escape' });
  assert.equal(f.results.length, 1);
  f.host.querySelector('.board-order-keep').click();
  assert.deepEqual(f.results, [[0, 1, 2], null]);
});

test('an action requested for a specific card is offered immediately, global actions retain their targets', () => {
  const f = fixture(), card = f.card('my-card');
  const request = { side: 'player', type: 'native-available-actions',
    choices: [{ cardUid: 'my-card', label: 'Activer', value: 'effect' }] };
  assert.ok(f.controller.show({ ...request, anchorUid: 'my-card' }));
  const button = f.host.querySelector('.board-decision-option');
  assert.equal(button.textContent, 'Activer');
  button.click();
  assert.deepEqual(f.results, ['effect']);
  assert.ok(f.controller.show(request));
  assert.equal(f.host.querySelector('.board-decision-option'), null);
  card.click();
  assert.deepEqual(f.results, ['effect', 'effect']);
});

test('a declaration searches only offered names and clears a stale choice before sending the native code', () => {
  const f = fixture();
  const request = { side: 'player', nativeKind: 'ANNOUNCE_CARD', required: true, searchable: true, choices: [
    { value: 51, name: 'Océan', label: 'Ocean', name_en: 'Ocean', passcode: '7123', aliases: ['Une mer oubliée'] },
    { value: 71, name: 'Ciel', label: 'Sky', name_en: 'Sky', passcode: '7711' }
  ] };
  assert.ok(f.controller.show(request));
  const options = () => f.host.querySelectorAll('.board-announce-option');
  const search = f.host.querySelector('input');
  const confirm = f.host.querySelector('.board-decision-confirm');
  const type = text => { search.value = text; f.document.dispatch('input', search); };
  assert.equal(f.document.activeElement, search);
  assert.equal(confirm.disabled, true);
  type('mer OUBLIEE');
  assert.equal(options().length, 1);
  const old = options()[0];
  old.click();
  assert.equal(old.dataset.code, '7123');
  assert.equal(confirm.disabled, false);
  type('inconnue');
  old.click();
  confirm.click();
  assert.equal(options().length, 0);
  assert.deepEqual(f.results, []);
  type('oceAn');
  assert.equal(options().length, 1);
  type('00007123');
  options()[0].click();
  f.controller.refresh();
  assert.equal(options()[0].getAttribute('aria-pressed'), 'true');
  f.document.dispatch('keydown', search, { key: 'Escape' });
  assert.ok(f.controller.active);
  confirm.click();
  assert.deepEqual(f.results, [51]);
});

test('large declaration catalogues page through every allowed choice without changing their native response', () => {
  const f = fixture();
  const request = { side: 'player', required: true, nativeKind: 'ANNOUNCE_CARD', searchable: true,
    choices: Array.from({ length: 51 }, (_, i) => ({ label: 'Carte ' + (51 - i), value: 8100 + i })) };
  assert.ok(f.controller.show(request));
  const rows = () => f.host.querySelectorAll('.board-announce-option');
  const next = () => f.host.querySelector('.board-announce-next');
  const first = rows()[0];
  const codes = new Set(rows().map(row => row.dataset.code));
  assert.equal(codes.size, 24);
  next().click();
  rows().forEach(row => codes.add(row.dataset.code));
  next().click();
  rows().forEach(row => codes.add(row.dataset.code));
  assert.equal(codes.size, 51);
  assert.ok(next().disabled);
  first.click();
  assert.ok(f.host.querySelector('.board-decision-confirm').disabled);
  rows().at(-1).click();
  let saved;
  f.controller.onFallback = (_, state) => { saved = state; };
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(saved, { page: 2, query: '', chosen: [8100] });
  assert.ok(f.controller.show(request, saved));
  assert.equal(rows().length, 3);
  assert.equal(rows().at(-1).getAttribute('aria-pressed'), 'true');
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [8100]);
});

test('announcing two distinct attributes or a number requires explicit confirmation, including index zero', () => {
  const f = fixture();
  const choices = ['TERRE', 'FEU', 'EAU'].map((label, i) => ({ label, uid: String(i) }));
  assert.ok(f.controller.show({ side: 'player', nativeKind: 'ANNOUNCE_ATTRIB', multiple: true, required: true,
    minimum: 2, maximum: 2, candidates: choices }));
  const [earth, fire, water] = f.host.querySelectorAll('.board-announce-option');
  const confirm = f.host.querySelector('.board-decision-confirm');
  earth.click();
  assert.ok(confirm.disabled);
  fire.click();
  assert.ok(water.disabled);
  water.click();
  earth.click();
  assert.equal(water.disabled, false);
  water.click();
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(f.results, [['1', '2']]);
  assert.ok(f.controller.show({ side: 'player', nativeKind: 'ANNOUNCE_NUMBER', required: true,
    choices: [{ value: 0, label: '500' }, { value: 1, label: '1000' }] }));
  const [five, ten] = f.host.querySelectorAll('.board-announce-option');
  ten.click();
  five.click();
  assert.equal(ten.getAttribute('aria-pressed'), 'false');
  confirm.click();
  assert.equal(f.results.length, 1);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['1', '2'], 0]);
});

test('clicking a playable pile opens it once and Escape cancels the entire shortcut', () => {
  const f = fixture(), extra = makePile(f, 'extra');
  const request = { type: 'native-pile-actions', side: 'player',
    choices: [{ value: 'turn:1', label: 'Invoquer', boardRef: pileRef('extra') }] };
  assert.ok(f.controller.show(request));
  const option = f.host.querySelector('.board-pile-option');
  assert.equal(f.document.activeElement, option);
  assert.equal(extra.getAttribute('aria-expanded'), 'true');
  f.document.dispatch('keydown', option, { key: 'Escape' });
  assert.deepEqual(f.results, [null]);
  assert.equal(extra.getAttribute('aria-expanded'), null);
  assert.ok(f.controller.show(request));
  option.click();
  assert.equal(f.results.length, 1);
  f.host.querySelector('.board-pile-view-all').click();
  assert.deepEqual(f.results, [null, 'browse-current-pile']);
  assert.ok(f.controller.show(request));
  f.host.querySelector('.board-pile-option').click();
  assert.deepEqual(f.results, [null, 'browse-current-pile', 'turn:1']);
});

test('a partial payment dims only impossible extensions, including after refresh, and leaves removal available', () => {
  const f = fixture();
  const a = f.card('a'), b = f.card('b'), c = f.card('c');
  const request = { side: 'player', nativeKind: 'SELECT_SUM', required: true,
    multiple: true, minimum: 1, maximum: 2, candidates: ['a', 'b', 'c'].map((uid, zoneIndex) => ({ uid, name: uid,
      boardRef: { side: 'player', zoneType: 'hand', zoneIndex } })),
    canAddToSelection: (selected, uid) => !selected.length || (uid === 'c') === selected.includes('c'),
    validateSelection: selected => selected.includes('c') ? selected.length === 1 : selected.length === 2 };
  assert.ok(f.controller.show(request));
  a.click();
  assert.equal(c.getAttribute('aria-disabled'), 'true');
  assert.equal(a.getAttribute('aria-disabled'), 'false');
  c.click();
  assert.equal(c.getAttribute('aria-pressed'), 'false');
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, true);
  f.controller.refresh();
  assert.equal(c.classList.contains('board-decision-unavailable'), true);
  b.click();
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, false);
  a.click(); b.click();
  assert.equal(c.getAttribute('aria-disabled'), 'false');
  c.click();
  assert.equal(a.getAttribute('aria-disabled'), 'true');
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['c']]);
  assert.equal(a.classList.contains('board-decision-unavailable'), false);
  assert.equal(c.getAttribute('aria-disabled'), 'true');
});

test('declared links stay separate from the current native action buttons', () => {
  const f = fixture();
  const zone = f.zone(1);
  const request = { ...nativeChain(), chainRows: [{ n: 1, name: 'Source publique', state: 'En attente',
    source: { side: 'player' }, targets: [{ side: 'opponent', name: 'Monstre 1' }], status: 'pending' }] };
  assert.ok(f.controller.show(request));
  assert.equal(f.host.querySelector('.duel-link-name').textContent, 'Source publique');
  assert.match(f.host.querySelector('.duel-link-meta').textContent, /Adversaire · Monstre 1/);
  zone.click();
  assert.deepEqual(f.results, [0]);
  assert.equal(f.host.querySelector('.duel-link-name'), null);
});

function positionFixture() {
  const f = fixture();
  const zone = f.zone(2);
  const stamp = { duel: 2, serial: 9 };
  f.controller.promptStamp = () => stamp;
  const place = { nativeKind: 'SELECT_PLACE', side: 'player', required: true, multiple: true,
    candidates: [{ uid: '0', boardRef: boardRef(2), label: 'Zone 3' }], minimum: 1, maximum: 1 };
  f.controller.show(place);
  zone.click();
  f.host.querySelector('.board-decision-confirm').click();
  f.controller.clear({ restoreFocus: false }); // requestUiDecision removes the previous prompt
  stamp.serial++;
  const position = translateNativePrompt({ type: 19, player: 0, positions: 15,
    get code() { assert.fail('no identity access'); } });
  return { ...f, zone, stamp, position };
}

test('position cards retain the native bit values, follow keyboard focus and never submit on arrows or Escape', () => {
  const f = positionFixture();
  f.controller.show(f.position.request);
  const items = f.host.querySelectorAll('[data-stance]');
  assert.deepEqual(items.map(b => b.dataset.stance), ['1', '2', '4', '8']);
  assert.equal(f.document.activeElement, items[0]);
  assert.ok(f.document.dispatch('keydown', items[0], { key: 'ArrowLeft' }).prevented);
  assert.equal(f.document.activeElement, items[3]);
  f.document.dispatch('focus', items[3]);
  assert.equal(f.zone.dataset.positionPreview, '8');
  f.document.dispatch('keydown', items[3], { key: 'Home' });
  assert.equal(f.document.activeElement, items[0]);
  f.document.dispatch('keydown', items[0], { key: 'Escape' });
  assert.deepEqual(f.results, [['0']]);
  f.document.dispatch('pointerenter', items[2]);
  assert.equal(f.zone.dataset.positionPreview, '4');
  items[2].click();
  assert.deepEqual(f.results, [['0'], 4]);
  assert.equal(f.position.toResponse(f.results.at(-1)).position, 4);
  f.document.dispatch('focus', items[0]);
  assert.equal(f.zone.dataset.positionPreview, undefined);
});

test('position preview survives list round trips and disappears after accepting only an offered position', () => {
  const f = positionFixture();
  const request = translateNativePrompt({ type: 19, player: 0, positions: 9 }).request;
  f.controller.show(request);
  const old = f.host.querySelector('[data-stance="1"]');
  f.document.dispatch('focus', old);
  f.host.querySelector('.board-decision-fallback').click();
  assert.equal(f.zone.dataset.positionPreview, undefined);
  f.controller.show(f.fallbacks[0]);
  assert.equal(f.host.querySelector('[data-stance="4"]'), null);
  const down = f.host.querySelector('[data-stance="8"]');
  f.document.dispatch('focus', down);
  old.click();
  assert.equal(f.zone.dataset.positionPreview, '8');
  down.click();
  assert.deepEqual(f.results, [['0'], 8]);
});

test('no preview on a stale zone, occupied zone, interrupted placement or another duel', () => {
  for (const change of [
    f => { f.stamp.duel++; },
    f => { f.stamp.serial++; },
    f => { f.zone.hidden = true; },
    f => { f.make('div', f.zone, { class: 'card-entity' }); },
    f => { f.controller.show({ side: 'player', nativeKind: 'SELECT_YESNO',
      choices: [{ label: 'OUI', value: true }, { label: 'NON', value: false }] }); }
  ]) {
    const f = positionFixture();
    change(f);
    f.controller.show(f.position.request);
    f.document.dispatch('focus', f.host.querySelector('[data-stance="1"]'));
    assert.equal(f.zone.dataset.positionPreview, undefined);
  }
});

const nameCall = (...choices) => ({ side: 'player', nativeKind: 'ANNOUNCE_CARD', required: true,
  searchable: true, choices });
const publicCard = (f, parent, id) => f.make('div', parent, {
  class: 'card-entity', 'data-card-visible': 'true', 'data-id': id
});

test('a visible hand or opposing print can propose an alias, but the explicit answer stays in the offered domain', () => {
  const f = fixture();
  const hand = publicCard(f, f.hand, 295517);
  const zone = f.zone(1, 'opponent');
  const face = publicCard(f, zone, 22702055);
  const other = publicCard(f, f.hand, 46986414);
  const request = nameCall({ value: 22702055, name: 'Umi', aliasPasscodes: ['295517'] });
  assert.ok(f.controller.show(request));
  assert.equal(other.classList.contains('board-decision-target'), false);
  assert.match(hand.getAttribute('aria-label'), /Umi/);
  const confirm = f.host.querySelector('.board-decision-confirm');
  f.document.dispatch('keydown', hand, { key: 'Enter' });
  assert.equal(f.host.querySelector('input').value, '22702055');
  assert.equal(zone.getAttribute('aria-pressed'), 'true');
  assert.equal(hand.getAttribute('aria-pressed'), 'true');
  assert.equal(confirm.disabled, false);
  face.click();
  assert.equal(confirm.disabled, true);
  assert.equal(hand.getAttribute('aria-pressed'), 'false');
  zone.click();
  f.document.dispatch('keydown', hand, { key: 'ArrowUp' });
  assert.equal(f.document.activeElement, confirm);
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(f.results, [22702055]);
  assert.equal(zone.getAttribute('aria-label'), 'Zone initiale');
  assert.equal(hand.getAttribute('aria-pressed'), null);
});

test('board announcement ignores concealed cards, piles, opposing hand, ambiguous codes and stale targets', () => {
  const f = fixture();
  const zone = f.zone(1, 'opponent');
  const face = publicCard(f, zone, 46986414);
  const set = publicCard(f, f.zone(2), 46986414);
  f.make('div', set, { class: 'card-inner face-down' });
  const concealed = publicCard(f, f.zone(3, 'opponent'), 46986414);
  concealed.setAttribute('data-concealed', 'true');
  const deck = publicCard(f, makePile(f, 'deck'), 46986414);
  const hidden = publicCard(f, f.make('div', f.board, { id: 'opponent-hand' }), 46986414);
  const ambiguous = publicCard(f, f.hand, 295517);
  for (const card of [set, concealed, deck, hidden]) {
    Object.defineProperty(card.dataset, 'id', { get() { assert.fail('Hidden identifier accessed'); } });
  }
  assert.ok(f.controller.show(nameCall(
    { value: 46986414, label: 'Magicien Sombre', aliasPasscodes: ['295517'] },
    { value: 22702055, label: 'Umi', aliasPasscodes: ['295517'] })));
  assert.equal(f.document.querySelectorAll('.board-decision-target').length, 1);
  assert.equal(ambiguous.getAttribute('aria-pressed'), null);
  face.setAttribute('data-id', '22702055');
  zone.click();
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, true);
  assert.match(zone.getAttribute('aria-label'), /Umi/);
  face.setAttribute('data-card-visible', 'false');
  f.controller.refresh();
  assert.equal(zone.getAttribute('aria-label'), 'Zone initiale');
  assert.deepEqual(f.results, []);
});

test('name declarations match local French names, CIDs, sets and printed numbers without leaking other legal codes', () => {
  const f = fixture();
  const request = nameCall({ value: 101402095, label: 'Entrée du moteur', passcode: '12845564' },
    { value: 483, label: 'Parallel Teleport' }, { value: 22702055, label: 'Umi', aliasPasscodes: ['295517'] });
  const hand = publicCard(f, f.hand, 12845564);
  assert.ok(f.controller.show(request));
  const search = f.host.querySelector('input');
  const find = value => {
    search.value = value;
    f.document.dispatch('input', search);
    return f.host.querySelectorAll('.board-announce-option').map(el => el.dataset.code);
  };
  for (const query of ['DUAD-FR059', 'duadfr059', 'teleportation parallele', 'CID 21470', '00000483']) {
    assert.deepEqual(find(query), ['483']);
  }
  for (const query of ['SD4-FR020', 'CID 5387', '00295517']) assert.deepEqual(find(query), ['22702055']);
  for (const query of ['CID 4007', 'LDD-F001', '101402095', 'Magicien Sombre']) assert.deepEqual(find(query), []);
  hand.click();
  const confirm = f.host.querySelector('.board-decision-confirm');
  assert.equal(confirm.disabled, false);
  assert.equal(search.value, '12845564');
  find('Magicien Sombre');
  assert.equal(confirm.disabled, true);
  assert.equal(hand.getAttribute('aria-pressed'), 'false');
  hand.click();
  let state;
  f.controller.onFallback = (_, selection) => { state = selection; };
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(state, { chosen: [101402095], page: 0, query: '12845564' });
  assert.ok(f.controller.show(request, state));
  confirm.click();
  assert.deepEqual(f.results, []);
  assert.equal(hand.getAttribute('aria-pressed'), 'true');
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [101402095]);
});

test('the mobile camera shortcut leaves the chain response open and expires with its prompt', () => {
  const f = fixture();
  const camera = f.make('button', f.document.body, { id:'btn-toggle-view' });
  let toggles = 0;
  camera.addEventListener('click', () => { toggles++; f.controller.refresh(); });
  const held = f.card('a');
  const decision = translateNativePrompt({ type:16, player:0, forced:false,
    selects:[{ controller:0, code:70046172, location:2, sequence:0 }] });
  const chainRows = [{ n:1, name:'Livre de la Lune', status:'pending', targets:[], source:{side:'player'} }];
  assert.ok(f.controller.show({...decision.request, chainRows}));
  const shortcut = f.host.querySelector('.board-chain-view');
  shortcut.click();
  assert.equal(toggles, 1);
  assert.deepEqual(f.results, []);
  assert.ok(f.controller.active);
  held.click();
  assert.deepEqual(f.results,[0]);
  assert.ok(f.controller.show(decision.request));
  assert.equal(f.host.querySelector('.board-chain-view'), null);
  shortcut.click();
  assert.equal(toggles, 1);
  f.host.querySelector('.board-priority-pass').click();
  assert.deepEqual(f.results,[0,null]);
});

function zoneMapFixture(type, bits, count = 1) {
  const f = fixture();
  const field_mask = ~bits.reduce((mask, bit) => mask | (1 << bit), 0) >>> 0;
  const adapter = translateNativePrompt({ type, player: 0, field_mask, count });
  const slots = new Map();
  for (const { boardRef } of adapter.request.candidates) {
    const { zoneType, zoneIndex } = boardRef;
    const side = zoneType === 'extra-monster' ? 'shared' : boardRef.side;
    const key = [side, zoneType, zoneIndex].join('-');
    if (!slots.has(key)) slots.set(key, f.make('div', f.board, { class: 'card-zone',
      'data-zone-type': zoneType, 'data-side': side, 'data-index': zoneIndex }));
  }
  assert.ok(f.controller.show(adapter.request));
  return { ...f, adapter, slots,
    buttons: f.host.querySelectorAll('.board-placement-slot'),
    confirm: () => f.host.querySelector('.board-decision-confirm').click() };
}

test('direct placement follows the visible columns, skips gaps and waits for confirmation', () => {
  const f = zoneMapFixture(18, [0, 3, 4]);
  const [left, middle, right] = f.buttons;
  assert.deepEqual(f.buttons.map(b => b.textContent), ['1','4','5']);
  assert.equal(f.host.querySelectorAll('.board-placement-gap').length, 2);
  assert.ok(f.document.dispatch('keydown', left, { key:'ArrowRight' }).prevented);
  assert.equal(f.document.activeElement, middle);
  assert.equal(middle.getAttribute('aria-pressed'), 'false');
  assert.equal(f.document.dispatch('keydown', middle, { key:'Home', ctrlKey:true }).prevented, false);
  middle.click();
  const fifth = f.slots.get('player-monster-4');
  fifth.click();
  assert.equal(right.getAttribute('aria-pressed'), 'true');
  assert.equal(middle.getAttribute('aria-pressed'), 'false');
  assert.match(f.host.querySelector('#board-decision-status').textContent, /Zone Monstre 5/);
  f.document.dispatch('keydown', fifth, { key:'Home' });
  assert.equal(f.document.activeElement, f.slots.get('player-monster-0'));
  f.document.dispatch('keydown', f.document.activeElement, { key:'Enter' });
  assert.deepEqual(f.results, []);
  assert.equal(left.getAttribute('aria-pressed'), 'true');
  f.confirm();
  assert.deepEqual(f.results, [['0']]);
  assert.equal(f.host.querySelector('.board-placement'), null);
  assert.equal(fifth.getAttribute('aria-pressed'), null);
  right.click();
  assert.deepEqual(f.results, [['0']]);
});

test('both camps keep their column order and multi-zone prompts keep all earlier choices at capacity', () => {
  const f = zoneMapFixture(24, [0, 1, 16, 20], 2);
  assert.deepEqual(f.buttons.map(b => b.textContent), ['5','1','1','2']);
  const [away, other, home, second] = f.buttons;
  f.document.dispatch('keydown', other, { key:'ArrowDown' });
  assert.equal(f.document.activeElement, second);
  f.document.dispatch('keydown', home, { key:'ArrowUp' });
  assert.equal(f.document.activeElement, away);
  second.click(); away.click(); other.click();
  assert.equal(other.getAttribute('aria-pressed'), 'false');
  assert.equal(f.slots.get('opponent-monster-4').getAttribute('aria-pressed'), 'true');
  f.host.querySelector('.board-selection-undo').click();
  assert.equal(away.getAttribute('aria-pressed'), 'false');
  home.click();
  f.confirm();
  assert.deepEqual(f.adapter.toResponse(f.results[0]), { type: 9, places: [
    { player:0, location:4, sequence:1 }, { player:0, location:4, sequence:0 }
  ] });
});

test('the map never assumes which player owns an Extra Zone and keeps the selected wire address', () => {
  const f = zoneMapFixture(18, [5,22]);
  assert.equal(f.buttons.length, 1);
  f.buttons[0].click();
  assert.equal(f.buttons[0].getAttribute('aria-pressed'), 'false');
  assert.equal(f.host.querySelector('.board-decision-confirm').disabled, true);
  const picks = f.host.querySelectorAll('.board-pile-option');
  assert.equal(picks.length, 2);
  picks[0].click();
  picks[1].click();
  assert.equal(f.buttons[0].getAttribute('aria-pressed'), 'true');
  assert.deepEqual(f.results, []);
  f.confirm();
  assert.deepEqual(f.adapter.toResponse(f.results[0]), { type:10, places:[{player:1,location:4,sequence:6}] });
});

test('a map button uses the new zone after a redraw and falls back without answering when it disappears', () => {
  const f = zoneMapFixture(24, [0,4]);
  const [left, right] = f.buttons;
  left.click();
  f.board.replaceChildren();
  f.zone(0);
  const last = f.zone(4);
  f.controller.refresh();
  right.click();
  assert.equal(last.getAttribute('aria-pressed'), 'true');
  assert.equal(left.getAttribute('aria-pressed'), 'false');
  f.board.replaceChildren();
  left.click();
  assert.equal(f.fallbacks.length, 1);
  assert.deepEqual(f.results, []);
  assert.equal(f.host.querySelector('.board-placement'), null);
});

test('a single choice can move between camps, then be cleared, without exposing a face or submitting early', () => {
  const f = fixture();
  const here = f.zone(1), there = f.zone(3, 'opponent');
  const prompt = translateNativePrompt({ type: 15, player: 0, min: 1, max: 1, can_cancel: false,
    selects: [{ controller: 1, location: 4, sequence: 3, code: 0 }, { controller: 0, location: 4, sequence: 1, code: 0 }]
  }, { resolveCard: () => assert.fail('Concealed identity') });
  assert.ok(f.controller.show(prompt.request));
  const confirm = f.host.querySelector('.board-decision-confirm');
  here.click();
  there.click();
  assert.equal(here.getAttribute('aria-pressed'), 'false');
  assert.equal(there.getAttribute('aria-pressed'), 'true');
  assert.match(f.host.querySelector('.board-decision-status').textContent, /autre carte/);
  there.click();
  assert.equal(confirm.disabled, true);
  there.click();
  here.click();
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(prompt.toResponse(f.results[0]), { type: 5, indicies: [1] });
});

test('a new single material uses the new payment alone and an invalid one preserves the old choice', () => {
  for (const type of [20, 23]) {
    const f = fixture();
    const [a, b, invalid] = [0, 1, 2].map(n => f.zone(n));
    const prompt = translateNativePrompt({ type, player: 0, min: type === 20 ? 2 : 1, max: 1,
      amount: 2, select_max: 0, selects: [2, 2, 1].map((amount, sequence) =>
        ({ controller: 0, location: 4, sequence, amount, release_param: amount, code: 0 })) });
    assert.ok(f.controller.show(prompt.request));
    a.click();
    assert.equal(b.getAttribute('aria-disabled'), 'false');
    f.controller.refresh();
    assert.equal(invalid.getAttribute('aria-disabled'), 'true');
    b.click();
    invalid.click();
    assert.equal(a.getAttribute('aria-pressed'), 'false');
    assert.equal(b.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(f.results, []);
    f.host.querySelector('.board-decision-confirm').click();
    assert.deepEqual(prompt.toResponse(f.results[0]), { type: type === 20 ? 12 : 14, indicies: [1] });
  }
});

test('arrow navigation follows the facing player and skips absent cards without changing a selection', () => {
  const f = fixture();
  const p = f.zone(1), left = f.zone(4, 'opponent'), right = f.zone(0, 'opponent');
  const prompt = translateNativePrompt({ type: 15, player: 0, min: 1, max: 1, can_cancel: false,
    selects: [right, p, left].map(el => ({ controller: +(el !== p), location: 4, sequence: +el.dataset.index, code: 0 })) });
  assert.ok(f.controller.show(prompt.request));
  p.click();
  const move = (from, key, to) => {
    assert.equal(f.document.dispatch('keydown', from, { key }).prevented, true);
    assert.equal(f.document.activeElement, to);
  };
  move(p, 'ArrowUp', left);
  move(left, 'ArrowRight', right);
  move(right, 'Home', left);
  move(left, 'End', right);
  move(right, 'ArrowDown', p);
  assert.equal(f.document.dispatch('keydown', p, { key: 'ArrowUp', altKey: true }).prevented, false);
  assert.equal(p.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(f.results, []);
});

function projectedFixture() {
  const f = fixture();
  const field = f.make('main', f.document.body, { id: 'parallax-container' });
  field.rect = { left: 0, top: 0, right: 480, bottom: 400 };
  field.clientWidth = 480;
  field.clientHeight = 400;
  f.host.rect = { left: 0, top: 420, right: 400, bottom: 500, width: 400, height: 80 };
  const callbacks = new Set();
  Object.assign(f.document.defaultView, {
    innerWidth: 480, innerHeight: 500,
    requestAnimationFrame(fn) { callbacks.add(fn); return fn; },
    cancelAnimationFrame(fn) { callbacks.delete(fn); }
  });
  const create = f.document.createElement;
  f.document.createElement = tag => {
    const node = create(tag);
    node.style = {};
    node.offsetWidth = tag === 'button' ? 106 : 28;
    node.offsetHeight = tag === 'button' ? 44 : 22;
    node.remove = () => {
      if (!node.parentElement) return;
      node.parentElement.children = node.parentElement.children.filter(el => el !== node);
      node.parentElement = null;
    };
    return node;
  };
  return { ...f, callbacks };
}

test('projected costs use offered values and only the live confirmation can submit after substitution', () => {
  const f = projectedFixture();
  const { callbacks } = f;
  const a = f.zone(0), b = f.zone(1);
  a.rect = { left: 80, top: 120, right: 155, bottom: 225, width: 75, height: 105 };
  b.rect = { left: 180, top: 120, right: 255, bottom: 225, width: 75, height: 105 };
  const d = translateNativePrompt({ type: 23, player: 0, amount: 4, min: 1, max: 1, select_max: 0,
    selects: [4, (4 << 16) | 2].map((amount, sequence) => ({ controller: 0, location: 4, sequence, amount, code: 0 }))
  }, { resolveCard: () => assert.fail('Hidden card') });
  assert.ok(f.controller.show(d.request));
  const direct = () => f.document.querySelector('.board-direct-confirm');
  assert.deepEqual(f.document.querySelectorAll('.board-zone-marker').map(m => m.textContent), ['4', '2 / 4']);
  assert.equal(direct(), null);
  a.click();
  const stale = direct();
  b.click();
  stale.click();
  assert.deepEqual(f.results, []);
  assert.equal(callbacks.size, 1);
  assert.equal(direct().getAttribute('aria-label'), 'Confirmer · M2');
  direct().click();
  assert.deepEqual(d.toResponse(f.results[0]), { type: 14, indicies: [1] });
  assert.equal(callbacks.size, 0);
  assert.equal(f.document.querySelector('.board-selection-guide'), null);
});

test('a completed payment can replace one rank after a camera redraw without losing a required or double-valued material', () => {
  const f = fixture();
  const field = f.make('div', f.document.body, { id: 'parallax-container', 'data-duel-view': 'flat' });
  const create = () => [0, 1, 2, 3, 4].map(n => f.zone(n));
  const [a, b, copy, partial] = create();
  const decision = translateNativePrompt({ type: 23, player: 0, amount: 10, select_max: 0, min: 2, max: 3,
    selects_must: [{ controller: 1, location: 4, sequence: 0, code: 0, amount: 1 }],
    selects: [4, 5, (4 << 16) | 2, 3, 1].map((amount, sequence) =>
      ({ controller: 0, location: 4, sequence, amount, code: 0 })) },
  { resolveCard() { assert.fail('A payment cannot use the identity of a hidden card'); } });
  assert.ok(f.controller.show(decision.request));
  const confirm = f.host.querySelector('.board-decision-confirm');
  a.click();
  assert.equal(b.getAttribute('data-payment-ready'), 'true');
  assert.match(b.getAttribute('aria-label'), /complète le coût/);
  assert.equal(copy.getAttribute('data-payment-ready'), 'false');
  assert.equal(partial.getAttribute('aria-disabled'), 'false');
  b.click();
  assert.equal(confirm.disabled, false);
  const old = f.host.querySelector('.board-pick-swap');
  old.click();
  assert.equal(confirm.disabled, true);
  assert.equal(copy.getAttribute('data-payment-ready'), 'true');
  // 3 + 5 + the required 1 can be extended but does not pay immediately.
  assert.equal(partial.getAttribute('aria-disabled'), 'true');
  partial.click(); b.click(); confirm.click();
  assert.equal(a.getAttribute('data-decision-order'), '1');
  f.board.replaceChildren();
  const [first, second, fresh] = create();
  field.dataset.duelView = 'tilted';
  assert.ok(f.controller.refresh());
  old.click();
  assert.equal(a.getAttribute('data-payment-ready'), null);
  assert.equal(first.getAttribute('data-decision-order'), '1');
  assert.equal(fresh.getAttribute('data-payment-ready'), 'true');
  assert.equal(f.host.querySelector('.board-pick-swap').getAttribute('aria-pressed'), 'true');
  fresh.click();
  assert.equal(first.getAttribute('aria-pressed'), 'false');
  assert.equal(fresh.getAttribute('data-decision-order'), '1');
  assert.equal(second.getAttribute('data-decision-order'), '2');
  assert.equal(confirm.disabled, false);
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(decision.toResponse(f.results[0]), { type: 14, indicies: [2, 1] });
  assert.ok(decision.validate(decision.toResponse(f.results[0])));
  assert.equal(fresh.getAttribute('data-payment-ready'), null);
});

test('replacement supports partial tributes, keyboard and touch cancellation, and ignores secondary dialogs', () => {
  const f = fixture();
  const [one, two, last, copy] = [0, 1, 2, 3].map(n => f.zone(n));
  const decision = translateNativePrompt({ type: 20, player: 0, min: 3, max: 2, can_cancel: true,
    selects: [1, 2, 1, 1].map((release_param, sequence) =>
      ({ controller: 0, location: 4, sequence, release_param, code: 0 })) });
  const key = (node, key) => f.document.dispatch('keydown', node, { key });
  const edit = () => f.host.querySelector('.board-pick-swap');
  const confirm = () => f.host.querySelector('.board-decision-confirm');
  assert.ok(f.controller.show(decision.request));
  one.click();
  key(one, 'r');
  assert.equal(edit().getAttribute('aria-pressed'), 'true');
  assert.equal(last.getAttribute('aria-disabled'), 'false');
  assert.equal(last.getAttribute('data-payment-ready'), 'false');
  key(last, 'Enter');
  assert.equal(two.getAttribute('data-payment-ready'), 'true');
  two.click();
  const dialog = f.make('div', f.document.body, { role: 'dialog', 'aria-modal': 'true' });
  for (const cancel of [() => key(last, 'Escape'), () => edit().click(), () => last.click(),
    () => f.host.querySelector('.board-selection-undo').click(), () => f.host.querySelector('.board-decision-cancel').click()]) {
    edit().click();
    assert.equal(copy.getAttribute('data-payment-ready'), 'true');
    assert.equal(two.getAttribute('aria-disabled'), 'true');
    key(dialog, 'Escape');
    assert.equal(confirm().disabled, true);
    cancel();
    assert.equal(two.getAttribute('aria-disabled'), 'false');
    assert.equal(confirm().disabled, false);
    assert.equal(last.getAttribute('data-decision-order'), '1');
    assert.equal(two.getAttribute('data-decision-order'), '2');
  }
  assert.deepEqual(f.results, []);
  confirm().click();
  assert.deepEqual(decision.toResponse(f.results[0]), { type: 12, indicies: [2, 1] });
});

test('ordinary multiple picks can change between field and pile without leaking a stale disabled state', () => {
  const f = fixture(), a = f.zone(1), b = f.zone(2), pile = makePile(f, 'graveyard');
  const request = { side: 'player', nativeKind: 'SELECT_CARD', required: true, multiple: true,
    minimum: 2, maximum: 3, validSelections: [['a', 'b'], ['c', 'b'], ['d', 'a', 'b']],
    candidates: [{ uid: 'a', label: 'M2', boardRef: boardRef(1) }, { uid: 'b', label: 'M3', boardRef: boardRef(2) },
      { uid: 'c', label: 'Cimetière', boardRef: pileRef('graveyard') },
      { uid: 'd', label: 'Cimetière', boardRef: pileRef('graveyard') }] };
  let saved;
  f.controller.onFallback = (_, choices) => { saved = choices; };
  assert.ok(f.controller.show(request, ['a', 'b']));
  const swap = () => f.host.querySelector('.board-pick-swap').click();
  swap();
  pile.click();
  const [c, d] = f.host.querySelectorAll('.board-pile-option');
  assert.equal(d.disabled, true);
  d.click(); c.click();
  assert.equal(d.disabled, false);
  assert.equal(c.getAttribute('data-decision-order'), '1');
  assert.equal(b.getAttribute('aria-disabled'), 'false');
  assert.equal(a.getAttribute('aria-pressed'), 'false');
  swap();
  f.host.querySelector('.board-decision-fallback').click();
  assert.deepEqual(saved, ['c', 'b']);
  assert.ok(f.controller.show(request, saved));
  assert.equal(f.host.querySelector('.board-pick-swap').getAttribute('aria-pressed'), 'false');
  assert.deepEqual(f.results, []);
  f.host.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results, [['c', 'b']]);
});

test('three materials show a real total and undo successive changes in place after redraw, including rank zero', () => {
  const f = fixture();
  const zones = () => [0, 1, 2, 3, 4].map(n => f.zone(n));
  const [a, b, c, otherA, otherB] = zones();
  const d = translateNativePrompt({ type: 23, player: 0, amount: 10, select_max: 0, min: 3, max: 3,
    selects: [2, 4, 4, 1 | (2 << 16), 3 | (4 << 16)].map((amount, sequence) =>
      ({ controller: 0, location: 4, sequence, amount, code: 0 })) },
  { resolveCard() { assert.fail('A payment cannot use the identity of a hidden card'); } });
  assert.ok(f.controller.show(d.request));
  const confirm = f.host.querySelector('.board-decision-confirm');
  const undo = f.host.querySelector('.board-selection-undo');
  const swap = index => f.host.querySelectorAll('.board-pick-swap')[index].click();
  const status = () => f.host.querySelector('.board-decision-status').textContent;
  const amounts = () => f.host.querySelectorAll('.board-pick').map(el => el.getAttribute('data-payment-example'));
  a.click(); b.click();
  assert.ok(confirm.disabled);
  assert.deepEqual(amounts(), [null, null]);
  c.click();
  assert.match(status(), /2 \+ 4 \+ 4 = 10/);
  assert.ok(f.host.querySelector('.board-picks-compact'));
  swap(1);
  assert.deepEqual(amounts(), [null, null, null]);
  assert.ok(confirm.disabled);
  otherB.click();
  assert.match(status(), /Exemple · 2 \+ 4 \+ 4 = 10/);
  assert.deepEqual(amounts(), ['2', '4', '4']);
  swap(0);
  otherA.click();
  assert.match(undo.textContent, /RÉTABLIR LE CHOIX 1/);
  f.board.replaceChildren();
  const fresh = zones();
  const ranks = () => fresh.map(el => el.getAttribute('data-decision-order'));
  assert.ok(f.controller.refresh());
  assert.deepEqual(ranks(), [null, null, '3', '1', '2']);
  swap(1);
  undo.click(); // Only cancel the uncommitted replacement.
  assert.deepEqual(ranks(), [null, null, '3', '1', '2']);
  undo.click();
  assert.deepEqual(ranks(), ['1', null, '3', null, '2']);
  undo.click();
  assert.deepEqual(ranks(), ['1', '2', '3', null, null]);
  assert.match(undo.textContent, /RETIRER LE CHOIX 3/);
  assert.deepEqual(f.results, []);
  confirm.click();
  assert.deepEqual(d.toResponse(f.results[0]), { type: 14, indicies: [0, 1, 2] });
});

test('a later removal, a new prompt or list fallback cannot undo an edit from another selection', () => {
  const f = fixture();
  const [a, b, c, copy] = [0,1,2,3].map(n => f.zone(n));
  const d = translateNativePrompt({ type: 15, player: 0, min: 3, max: 3,
    selects: [0,1,2,3].map(sequence => ({ controller: 0, location: 4, sequence, code: 0 })) });
  const button = name => f.host.querySelector('.board-' + name);
  assert.ok(f.controller.show(d.request));
  a.click(); b.click(); c.click();
  button('pick-swap').click(); copy.click();
  const stale = button('selection-undo');
  c.click();
  assert.match(stale.textContent, /RETIRER LE CHOIX 2/);
  c.click();
  button('pick-swap').click(); a.click();
  let selected;
  f.controller.onFallback = (_, choices) => { selected = choices; };
  button('decision-fallback').click();
  assert.deepEqual(selected, ['0','1','2']);
  assert.ok(f.controller.show(d.request, selected));
  stale.click();
  assert.match(button('selection-undo').textContent, /RETIRER LE CHOIX 3/);
  button('decision-confirm').click();
  assert.deepEqual(f.results, [selected]);
});

test('selection snapshots track only actual removals, additions, replacements and undo on eligible requests', () => {
  for (const type of [15, 20, 23]) {
    const f = fixture();
    const [a, b, c, d, copy] = [0, 1, 2, 3, 4].map(n => f.zone(n));
    const snapshots = [];
    f.controller.onSelectionChange = selected => {
      snapshots.push([...selected]);
      selected.length = 0; // A caller cannot change the active or next selection.
    };
    assert.equal(f.controller.selectedValues(), null);
    const decision = translateNativePrompt({ type, player: 0, min: 4, max: 4, amount: 4, select_max: 0,
      selects: [0, 1, 2, 3, 4].map(sequence => ({ controller: 0, location: 4, sequence, amount: 1, release_param: 1, code: 0 })) });
    assert.ok(f.controller.show(decision.request, ['2', '0']));
    assert.deepEqual(f.controller.selectedValues(), ['2', '0']);
    f.controller.selectedValues().pop();
    f.controller.refresh();
    assert.deepEqual(snapshots, []);
    b.click(); d.click();
    assert.deepEqual(f.controller.selectedValues(), ['2', '0', '1', '3']);
    const swap = () => f.host.querySelector('.board-pick-swap').click();
    swap();
    assert.deepEqual(f.controller.selectedValues(), ['2', '0', '1', '3']);
    f.controller.refresh();
    swap();
    assert.equal(snapshots.length, 2);
    swap(); copy.click();
    f.host.querySelector('.board-selection-undo').click();
    a.click(); b.click(); c.click(); d.click();
    assert.deepEqual(snapshots, [
      ['2', '0', '1'], ['2', '0', '1', '3'], ['4', '0', '1', '3'], ['2', '0', '1', '3'],
      ['2', '1', '3'], ['2', '3'], ['3'], []
    ]);
    f.controller.clear();
    assert.equal(f.controller.selectedValues(), null);
    assert.ok(f.controller.show(nativeChain()));
    assert.equal(f.controller.selectedValues(), null);
    assert.equal(snapshots.length, 8);
    assert.deepEqual(f.results, []);
  }
});

test('five variable materials cycle through complete examples without changing ranks, notifying persistence or answering', () => {
  const f = fixture();
  const picks = [0, 1, 2, 3, 4].map(n => f.zone(n));
  const d = translateNativePrompt({ type: 23, player: 0, min: 5, max: 5, amount: 7, select_max: 0,
    selects: picks.map((_, sequence) => ({ controller: 0, location: 4, sequence, amount: (2 << 16) | 1, code: 0 })) });
  const snapshots = [];
  f.controller.onSelectionChange = values => snapshots.push(values);
  assert.ok(f.controller.show(d.request));
  const next = f.host.querySelector('.board-payment-next');
  const confirm = f.host.querySelector('.board-decision-confirm');
  const ranks = ['3','2','1','4','0'];
  for (const index of ranks) {
    assert.equal(next.hidden, true);
    picks[index].click();
  }
  assert.ok(f.host.querySelector('.board-picks-grid'));
  const examples = new Set();
  for (let n = 0; n < 10; n++) {
    assert.equal(next.hidden, false);
    assert.equal(confirm.disabled, false);
    assert.deepEqual(f.controller.selectedValues(), ranks);
    const amounts = f.host.querySelectorAll('.board-pick').map(el => el.getAttribute('data-payment-example'));
    assert.equal(amounts.reduce((sum, amount) => sum + Number(amount), 0), 7);
    examples.add(amounts.join());
    assert.match(next.textContent, new RegExp((n + 1) + '/10'));
    next.click();
    f.controller.refresh();
  }
  assert.equal(examples.size, 10);
  assert.equal(snapshots.length, 5);
  assert.deepEqual(f.results, []);
  assert.match(next.textContent, /1\/10/);
  next.click();
  picks[0].click();
  assert.ok(next.hidden);
  assert.ok(confirm.disabled);
  picks[0].click();
  assert.match(next.textContent, /1\/10/);
  confirm.click();
  next.click();
  assert.deepEqual(f.results, [ranks]);
  assert.deepEqual(d.toResponse(f.results[0]), { type: 14, indicies: [3, 2, 1, 4, 0] });
});

function materialFixture(selects, maximum = 1, options = {}) {
  const f = projectedFixture();
  const zone = f.zone(2, selects[0].controller === 1 ? 'opponent' : 'player');
  zone.rect = { left: 120, top: 180, right: 195, bottom: 285, width: 75, height: 105 };
  const decision = translateNativePrompt({ type: 15, player: 0, min: maximum, max: maximum,
    can_cancel: false, selects }, options);
  assert.ok(f.controller.show(decision.request));
  return { ...f, decision, zone, cards: () => f.document.querySelectorAll('.board-xyz-material'),
    direct: () => f.document.querySelector('.board-xyz-confirm') };
}

const materialAt = overlay_sequence => ({ controller: 0, code: 97590747, location: 4, sequence: 2, overlay_sequence });

test('the Xyz tray follows physical order, keeps nonconsecutive duplicates and confirms only a live wire choice', () => {
  const f = materialFixture([materialAt(4), materialAt(0), materialAt(2)]);
  assert.equal(f.cards().length, 0);
  f.zone.click();
  const cards = f.cards();
  assert.deepEqual(cards.map(card => card.dataset.number), ['1','3','5']);
  assert.equal(f.direct().disabled, true);
  cards[0].click();
  assert.deepEqual(f.controller.selectedValues(), ['1']);
  assert.equal(f.direct().disabled, false);
  cards[1].click();
  assert.deepEqual(f.controller.selectedValues(), ['2']);
  assert.equal(cards[0].getAttribute('aria-pressed'), 'false');
  assert.equal(cards[1].getAttribute('aria-pressed'), 'true');
  assert.equal(f.host.querySelector('.board-pick').children[1].textContent, 'M3 · Xyz 3 ×');
  f.controller.refresh();
  assert.equal(f.callbacks.size, 1);
  assert.equal(f.cards()[1].getAttribute('aria-pressed'), 'true');
  const stale = f.direct();
  f.document.dispatch('keydown', cards[1], { key: 'Escape' });
  assert.equal(f.cards().length, 0);
  assert.equal(f.callbacks.size, 0);
  f.zone.click();
  stale.click();
  cards[2].click();
  assert.deepEqual(f.results, []);
  assert.deepEqual(f.controller.selectedValues(), ['2']);
  f.direct().click();
  assert.deepEqual(f.decision.toResponse(f.results[0]), { type: 5, indicies: [2] });
  assert.equal(f.callbacks.size, 0);
  assert.equal(f.cards().length, 0);
});

test('the Xyz tray rejects incomplete costs, preserves pick order and mirrors replacement and undo', () => {
  const f = materialFixture([materialAt(2), materialAt(1), materialAt(0)], 2);
  f.zone.click();
  const [a, b, c] = f.cards();
  c.click();
  f.direct().click();
  assert.equal(f.direct().disabled, true);
  a.click();
  f.host.querySelector('.board-pick-swap').click();
  assert.equal(a.disabled, true);
  assert.equal(b.disabled, false);
  assert.equal(f.direct().disabled, true);
  b.click();
  assert.deepEqual(f.controller.selectedValues(), ['1','2']);
  assert.equal(b.dataset.pick, '✓ 1');
  assert.equal(a.dataset.pick, '✓ 2');
  f.host.querySelector('.board-selection-undo').click();
  assert.equal(c.dataset.pick, '✓ 1');
  assert.deepEqual(f.results, []);
  f.direct().click();
  assert.deepEqual(f.decision.toResponse(f.results[0]), { type: 5, indicies: [0,2] });
});

test('a masked Xyz choice reveals only its offered ordinal and inert trays cannot answer', () => {
  const f = materialFixture([{ controller: 1, location: 4, sequence: 2, position: 8, overlay_sequence: 4,
    get code() { throw Error('private identity'); }
  }], 1, { resolveCard: () => assert.fail('hidden card'), isPublicCard: () => assert.fail('host consulted') });
  f.controller.cardImage = () => assert.fail('unknown material');
  f.zone.click();
  const [choice] = f.cards();
  assert.equal(choice.dataset.number, '5');
  const fallback = f.host.querySelector('.board-xyz-options').children[0];
  assert.equal(fallback.children[0].textContent,'5. Carte face verso');
  assert.equal(fallback.getAttribute('aria-label'),choice.getAttribute('aria-label'));
  assert.match(choice.getAttribute('aria-label'), /Carte face verso.*Matériel Xyz adverse.*Carte 5/);
  assert.equal(choice.querySelector('img'), null);
  f.host.setAttribute('inert', '');
  choice.click();
  assert.deepEqual(f.controller.selectedValues(), []);
  f.host.removeAttribute('inert');
  choice.click();
  f.document.body.classList.add('modal-open');
  f.direct().click();
  assert.deepEqual(f.results, []);
  f.document.body.classList.remove('modal-open');
  f.direct().click();
  assert.deepEqual(f.decision.toResponse(f.results[0]), { type: 5, indicies: [0] });
});

test('a host mixed with its own Xyz materials stays in the complete picker', () => {
  const f = materialFixture([materialAt(0), { controller: 0, code: 12014404, location: 4, sequence: 2 }]);
  f.zone.click();
  assert.equal(f.cards().length, 0);
  assert.equal(f.host.querySelectorAll('.board-pile-option').length, 2);
  assert.deepEqual(f.results, []);
  f.controller.clear();
});

test('Xyz route is available only for one source in an announced pair, and never reads the material identity', () => {
  const a = {owner:'opponent',zoneType:'main',zoneIndex:2};
  const b = {owner:'player',zoneType:'extra',zoneIndex:1};
  const concealed = {controller:1,location:4,sequence:2,overlay_sequence:3,position:8,
    get code(){ assert.fail('hidden card read'); }};
  const f = materialFixture([concealed],1,{transferHosts:[b,a],selectionHint:578n});
  f.zone.click();
  assert.equal(f.decision.request.xyzRoute,'Adv. M3 → Extra 2');
  assert.match(f.direct().textContent,/Transférer\nAdv. M3 → Extra 2/);
  assert.match(f.direct().getAttribute('aria-label'), /Adv. M3 vers Extra 2/);
  assert.equal(f.direct().disabled,true);
  f.cards()[0].click();
  f.direct().click();
  assert.deepEqual(f.decision.toResponse(f.results[0]), {type:5,indicies:[0]});
  for (const [transferHosts,selectionHint,selects] of [
    [[a,b],532,[concealed]], [[a,a],578,[concealed]], [[a,b],578,[materialAt(1)]],
    [[a,b],578,[concealed, { ...materialAt(1), sequence:6 }]], [[a],578,[concealed]], [[a,b],501,[concealed]]
  ]) {
    const { request } = translateNativePrompt({type:15,player:0,min:1,max:1,can_cancel:false,selects},
      {transferHosts,selectionHint});
    assert.equal(request.xyzRoute,undefined);
  }
});

test('cross-field preview reverses with the donor and an offscreen receiver stays a passive marker', () => {
  const f = projectedFixture();
  const own = f.zone(0), opposing = f.zone(0,'opponent');
  own.rect = {left:-220,top:220,right:-152,bottom:321,width:68,height:101};
  opposing.rect = {left:220,top:119,right:288,bottom:220,width:68,height:101};
  const hosts = ['player','opponent'].map(owner => ({owner,zoneType:'main',zoneIndex:0}));
  const prompt = {type:15,player:0,min:1,max:1,can_cancel:false,selects:[0,1].map(controller =>
    ({controller,location:4,sequence:0,position:1,code:0}))};
  const decision = translateNativePrompt(prompt,{transferHosts:hosts,selectionHint:532});
  assert.ok(f.controller.show(decision.request));
  own.click();
  const stale = f.document.querySelector('.board-direct-confirm');
  assert.match(stale.getAttribute('aria-label'), /M1 → Adv. M1/);
  opposing.click();
  stale.click();
  assert.deepEqual(f.results,[]);
  const markers = f.document.querySelectorAll('.board-transfer-marker');
  assert.deepEqual(markers.map(m => m.textContent),['Départ','Arrivée']);
  assert.deepEqual(markers.map(m => m.dataset.bearing),['','←']);
  assert.match(f.document.querySelector('.board-direct-confirm').getAttribute('aria-label'),/Adv. M1 → M1/);
  f.document.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results,[['1']]);
  assert.equal(f.document.querySelectorAll('.board-transfer-marker').length,0);
  const target = translateNativePrompt({...prompt,selects:[prompt.selects[0]]},{
    transferOrigin:hosts[1],selectionHint:81816475 * 2 ** 20 + 1});
  assert.equal(target.request.title,'PILE D’ARRIVÉE');
  assert.ok(f.controller.show(target.request));
  own.click();
  assert.equal(opposing.classList.contains('board-decision-target'),false);
  assert.match(f.document.querySelector('.board-direct-confirm').getAttribute('aria-label'), /Transférer · Adv. M1 → M1/);
  f.document.querySelector('.board-decision-confirm').click();
  assert.deepEqual(f.results,[['1'],['0']]);
  assert.equal(f.callbacks.size,0);
  const field = f.document.getElementById('parallax-container');
  field.classList.add('board-pan-mode');
  field.scrollLeft = field.scrollTop = 0;
  opposing.rect = {left:590,top:520,right:650,bottom:620,width:60,height:100};
  assert.ok(f.controller.show(decision.request,['1']));
  assert.deepEqual([field.scrollLeft,field.scrollTop],[380,402]);
  assert.deepEqual(f.controller.selectedValues(),['1']);
  field.scrollLeft = 0;
  assert.ok(f.controller.refresh());
  assert.equal(field.scrollLeft,0);
  f.controller.clear();
  assert.equal(f.callbacks.size,0);
});

test('an Overlay Eater destination preview cannot copy private, malformed or unoffered route data', () => {
  const hint = 81816475 * 2 ** 20 + 1;
  const target = {controller:0,location:4,sequence:1,position:1,code:0};
  const source = {owner:'opponent',zoneType:'extra',zoneIndex:0};
  const secret = () => assert.fail('material identity or concealed host was read');
  const request = (transferOrigin, ref = target, selectionHint = hint) => translateNativePrompt({
    type:15,player:0,min:1,max:1,can_cancel:false,selects:[ref]
  },{transferOrigin,selectionHint}).request;
  const valid = request({...source, get card(){return secret();}, get code(){return secret();}});
  assert.deepEqual(valid.xyzRoutes[0].from,source);
  assert.ok(Object.isFrozen(valid.xyzRoutes[0].from));
  assert.equal(valid.selectionSummary(['0']),'Adv. Extra 1 → M2.');
  assert.equal(valid.selectionSummary(['7']),'');
  for (const patch of [{owner:'player'}, {hidden:true}, {isHidden:true}, {faceDown:true}, {private:true},
    {zoneType:'hand',get zoneIndex(){return secret();}}, {zoneIndex:2}]) {
    const origin = Object.defineProperties({...source},Object.getOwnPropertyDescriptors(patch));
    assert.equal(request(origin).xyzRoutes,undefined);
  }
  assert.equal(request(source,{...target,sequence:5}).xyzRoutes,undefined);
  assert.equal(request(source,{...target,controller:1}).xyzRoutes,undefined);
  assert.equal(request(source,target,hint+1).xyzRoutes,undefined);
});

test('resuming a material reopens its offered stack and focuses the selected copy without answering', () => {
  const hosts = [{owner:'player',zoneType:'main',zoneIndex:2},{owner:'opponent',zoneType:'main',zoneIndex:2}];
  const f = materialFixture([materialAt(4),materialAt(1)],1,{transferHosts:hosts,selectionHint:578});
  const request = f.decision.request;
  assert.ok(request.xyzRoute);
  assert.ok(f.controller.show(request,['9']));
  assert.equal(f.cards().length,0);
  assert.ok(f.controller.show(request,['0']));
  assert.deepEqual(f.cards().map(c=>c.dataset.number),['2','5']);
  assert.equal(f.cards()[1].getAttribute('aria-pressed'),'true');
  assert.equal(f.document.activeElement,f.cards()[1]);
  assert.deepEqual(f.results,[]);
  f.direct().click();
  assert.deepEqual(f.decision.toResponse(f.results[0]),{type:5,indicies:[0]});
});

test('Arktos only offers same-field slots from the core without resolving a concealed opponent', () => {
  const f=projectedFixture();
  const a=f.zone(0,'opponent'), b=f.zone(3,'opponent');
  const slot = sequence=>({controller:1,location:4,sequence,position:8,get code(){assert.fail('concealed');}});
  const options={selectionHint:50687050n*2n**20n+5n,resolveCard(){assert.fail('private');}};
  const prompt={type:26,player:0,min:2,max:2,can_finish:false,can_cancel:false,select_cards:[slot(0),slot(3)],unselect_cards:[]};
  const decision=translateNativePrompt(prompt,options);
  assert.equal(decision.request.title,'ÉCHANGER LES ZONES');
  assert.ok(f.controller.show(decision.request));
  assert.match(a.getAttribute('aria-label'),/Carte face verso/);
  assert.match(b.getAttribute('aria-label'),/Carte face verso/);
  b.click();
  assert.deepEqual(f.results,[1]);
  const next=translateNativePrompt({...prompt,select_cards:[slot(0)],unselect_cards:[slot(3)]},options);
  assert.match(next.request.description,/second monstre/);
  assert.ok(f.controller.show(next.request));
  a.click();
  assert.deepEqual(f.results,[1,0]);
  assert.notEqual(translateNativePrompt({...prompt,max:3},options).request.title,decision.request.title);
});

test('a resumed Xyz stack brings a phone board back into view without touching unrelated scroll areas', () => {
  const hosts=[{owner:'player',zoneType:'main',zoneIndex:2},{owner:'opponent',zoneType:'main',zoneIndex:2}];
  const f=materialFixture([materialAt(1),materialAt(0)],1,{transferHosts:hosts,selectionHint:578});
  const field=f.document.getElementById('parallax-container');
  field.classList.add('board-pan-mode');
  field.scrollLeft=field.scrollTop=0;
  let restores=0;
  field.rect={left:0,top:-410,right:480,bottom:-10};
  field.scrollIntoView=({block})=>{
    restores++;
    assert.equal(block,'start');
    field.rect={left:0,top:0,right:480,bottom:400};
  };
  assert.ok(f.controller.show(f.decision.request,['1']));
  assert.equal(restores,1);
  assert.ok(f.controller.refresh());
  assert.equal(restores,1);
  assert.deepEqual(f.results,[]);
});

test('Xyz transfer markers stay above a short phone dock and track its moving edge', () => {
  const f = projectedFixture();
  const field = f.document.getElementById('parallax-container');
  field.rect = {left:0,top:158,right:320,bottom:458};
  field.clientWidth = 320;
  field.clientHeight = 300;
  Object.assign(f.document.defaultView,{innerWidth:320,innerHeight:568});
  f.host.rect = {left:8,top:344,right:312,bottom:560,width:304,height:216};
  const donor = f.zone(1), recipient = f.zone(0);
  donor.rect = {left:0,top:285,right:80,bottom:401,width:80,height:116};
  recipient.rect = {left:0,top:156,right:80,bottom:268,width:80,height:112};
  const hosts = [0,1].map(zoneIndex => ({owner:'player',zoneType:'main',zoneIndex}));
  const prompt = {type:15,player:0,min:1,max:1,can_cancel:false,selects:[0,1].map(sequence =>
    ({controller:0,location:4,sequence,position:1,code:0}))};
  const decision = translateNativePrompt(prompt,{transferHosts:hosts,selectionHint:532});
  assert.ok(f.controller.show(decision.request));
  donor.click();
  const [start,end] = f.document.querySelectorAll('.board-transfer-marker');
  assert.equal(start.hidden,false);
  assert.equal(end.hidden,false);
  assert.equal(start.style.transform,'translate3d(26px,314px,0)');
  assert.equal(start.dataset.bearing,'↓');
  assert.equal(end.dataset.bearing,'');
  f.host.rect.top = 400;
  f.host.rect.height = 160;
  for (const tick of [...f.callbacks]) tick();
  assert.equal(start.style.transform,'translate3d(26px,332px,0)');
  assert.equal(start.dataset.bearing,'');
  assert.deepEqual(f.results,[]);
  f.controller.clear();
});

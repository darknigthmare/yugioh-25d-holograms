import test from 'node:test';
import assert from 'node:assert/strict';
import { compareDecks, deckSignature } from '../src/ui/DeckComparison.js';
import { bindDeckExchange } from '../src/ui/DeckExchange.js';

const cards = ids => ids.map(id => ({ id }));
const deck = (main = [], extra = [], side = []) => ({
  mainDeck: cards(main), extraDeck: cards(extra), sideDeck: cards(side)
});
const blue = 89631139, first = 36996508, second = 46986414;

test('count a transfer once, retain copies and distinguish two numbers sharing a name', () => {
  const before = deck([blue, blue, blue, first], [], [second]);
  const after = deck([blue, second], [], [blue, second]);
  const diff = compareDecks(before, after);
  assert.deepEqual([diff.added, diff.removed, diff.moved], [1, 2, 1]);
  assert.ok(diff.changes[0].rows.some(r => r.id === blue && r.kind === 'out' && r.other === 'Side'));
  assert.ok(diff.changes[2].rows.some(r => r.id === blue && r.kind === 'in' && r.other === 'Main'));
  assert.ok(diff.changes[0].rows.some(r => r.id === first && r.kind === 'removed'));
  assert.ok(diff.changes[0].rows.some(r => r.id === second && r.kind === 'added'));
});

test('different order is visible and a provisional number resolves to the same identity', () => {
  const before = deck(['00000483', '77699839'], [], [first, second]);
  const same = deck([483, 131313131], [], [first, second]);
  const changed = deck([483, 131313131], [], [second, first]);
  assert.equal(deckSignature(before), deckSignature(same));
  assert.equal(compareDecks(before, same).reordered, false);
  assert.equal(compareDecks(before, changed).reordered, true);
});

test('every one-card distribution across three sections conserves all copies', () => {
  const counts = [];
  for (let a = 0; a <= 3; a++) for (let b = 0; b + a <= 3; b++) {
    for (let c = 0; a + b + c <= 3; c++) counts.push([a, b, c]);
  }
  const total = a => a.reduce((x, y) => x + y, 0);
  const copies = a => deck(...a.map(n => Array(n).fill(blue)));
  for (const a of counts) for (const b of counts) {
    const changes = compareDecks(copies(a), copies(b));
    const fixed = total(a.map((n, i) => Math.min(n, b[i])));
    assert.equal(changes.added, Math.max(0, total(b) - total(a)));
    assert.equal(changes.removed, Math.max(0, total(a) - total(b)));
    assert.equal(changes.moved, Math.min(total(a), total(b)) - fixed);
    for (const [i, section] of changes.changes.entries()) {
      const shifts = section.rows.map(({ kind, count }) => ['in','added'].includes(kind) ? count : -count);
      assert.equal(a[i] + total(shifts), b[i]);
    }
  }
});

// Exercise asynchronous reads independently of the speed of a browser's
// filesystem, and fail if a stale read even reaches the card resolver.
function fixture() {
  const state = { deck:deck([blue]), mode:'strict', stored:'initial' };
  const handlers = {};
  const root = {
    open:true,
    querySelector: key => handlers[key.slice(5)] ??= {
      hidden:true, value:'initial', replaceChildren() {}, removeAttribute() {}, focus() {}
    },
    addEventListener: (key, cb) => { handlers[key] = cb; }
  };
  bindDeckExchange(root, {
    ready:async () => {}, context:() => ({mode:state.mode}), read:() => state.deck,
    stored:() => state.stored, resolve:() => assert.fail('stale file reached the catalogue'),
    replace:() => assert.fail('replaced before confirmation')
  });
  const start = () => {
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    const check = handlers.file.onchange({target:{files:[{size:15, text:() => pending}]}});
    return async () => { finish('#main\n89631139'); await check; };
  };
  return {state, handlers, root, start};
}

for (const [name, mutate] of [
  ['another preset', state => {state.deck = deck([first]);}],
  ['another mode', state => {state.mode = 'native';}],
  ['another tab', state => {state.stored = 'new';}]
]) test('discard a pending YDK read after a change from ' + name, async () => {
  const {state, handlers, start} = fixture();
  const finish = start();
  mutate(state);
  await finish();
  assert.match(handlers.status.textContent, /changé/);
  assert.equal(handlers.text.value, 'initial');
  assert.equal(handlers.preview.hidden, true);
});

test('typing, dismissal and a later check invalidate earlier file reads', async () => {
  const {handlers, root, start} = fixture();
  const older = start(), newer = start();
  await older();
  assert.match(handlers.status.textContent, /Vérification/);
  handlers.text.value = 'draft';
  handlers.text.oninput();
  await newer();
  assert.equal(handlers.text.value, 'draft');
  const last = start();
  root.open = false;
  handlers.toggle();
  await last();
  assert.equal(handlers.text.value, 'draft');
  assert.equal(handlers.status.textContent, '');
  assert.equal(handlers.apply.hidden, true);
});

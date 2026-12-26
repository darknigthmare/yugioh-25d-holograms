import test from 'node:test';
import assert from 'node:assert/strict';
import { boardPaymentExample, boardPaymentExamples } from '../src/ui/BoardPayment.js';

function example(goal, rows, exact = true, must = []) {
  return boardPaymentExample({ paymentTarget: goal, paymentExact: exact,
    includedCandidates: must.map(nativeWeights => ({ nativeWeights })) }, rows.map(weights => ({ weights })));
}

test('the example preserves mandatory, selected and alternative values in separate ranks', () => {
  const displayed = example(14, [[3, 9], [4], [2, 5]], true, [[1, 2]]);
  assert.deepEqual(displayed, { amounts: [3, 4, 5], expression: '(2) + 3 + 4 + 5 = 14', multiple: true, required: 1 });
  assert.equal(example(9, [[2, 4], [2, 4], [2, 4]]), null);
  assert.equal(example(13, [[3, 9], [5], [2]]), null);
  assert.deepEqual(example(10, [[1, 8], [2, 6], [3, 7]], false).amounts, [1, 2, 7]);
  assert.equal(example(8, [[3], [3], [3]], false).expression, '3 + 3 + 3 = 9');
});

test('the example ignores unsupported values, illegal final zero and overly large displays', () => {
  assert.equal(example(3, [[1], [1, -3], [1]]), null);
  assert.equal(example(3, [[1], [2], [0, 4]]), null);
  assert.equal(example(3, [[0, 4], [2], [1]]).expression, '0 + 2 + 1 = 3');
  assert.equal(example(33, Array.from({ length: 33 }, () => [1])), null);
  assert.equal(example(3, [[1], [1], undefined]), null);
});

test('examples agree with all attainable totals for five two-valued materials, including overpayment', () => {
  const weights = [[1, 5], [2, 9], [2, 4], [3, 6], [4, 7]];
  const sums = weights.reduce((sums, row) => sums.flatMap(sum => row.map(n => sum + n)), [0]);
  for (const exact of [true, false]) for (let target = 1; target <= 33; target++) {
    const expected = Math.min(...sums.filter(sum => exact ? sum === target : sum >= target));
    const actual = example(target, weights, exact);
    if (!Number.isFinite(expected)) assert.equal(actual, null);
    else {
      assert.equal(actual.amounts.reduce((sum, n) => sum + n, 0), expected);
      assert.ok(actual.amounts.every((n, i) => weights[i].includes(n)));
    }
  }
});

test('alternate examples preserve mandatory weights and remove duplicates across four picks', () => {
  const request = { paymentTarget: 7, paymentExact: true, includedCandidates: [{ nativeWeights: [1, 2] }] };
  const picks = [[1, 2], [1, 2], [1, 2], [1, 1]].map(weights => ({ weights }));
  const all = boardPaymentExamples(request, picks);
  assert.deepEqual(all[0], boardPaymentExample(request, picks));
  assert.equal(all.length, 6);
  assert.equal(new Set(all.map(ex => ex.expression)).size, 6);
  for (const ex of all) {
    assert.match(ex.expression, /^\([12]\) \+ [12] \+ [12] \+ [12] \+ 1 = 7$/);
    assert.equal(ex.amounts.length, 4);
  }
  assert.deepEqual(boardPaymentExamples({ ...request, paymentTarget: 33 }, picks), []);
});

test('overpayment examples keep the minimum first and bound enumeration independently of native legality', () => {
  const request = { paymentTarget: 10, paymentExact: false };
  const picks = [[1, 2], [2, 4], [3, 5], [1, 2]].map(weights => ({ weights }));
  const all = boardPaymentExamples(request, picks);
  assert.equal(all[0].amounts.reduce((sum, n) => sum + n, 0), 10);
  assert.ok(all.every(ex => ex.amounts.reduce((sum, n) => sum + n, 0) >= 10));
  const long = Array.from({ length: 9 }, () => ({ weights: [1, 2] }));
  assert.deepEqual(boardPaymentExamples(request, long), [boardPaymentExample(request, long)]);
  assert.deepEqual(boardPaymentExamples({ paymentTarget: 4, paymentExact: true },
    [{ weights: [1, 3] }, { weights: [1, 3] }, { weights: [0, 2] }]).map(row => row.amounts), [[1, 1, 2]]);
});

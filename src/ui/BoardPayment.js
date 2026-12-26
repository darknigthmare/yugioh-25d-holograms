// Display one possible payment in pick order. The caller has already checked
// the whole selection with the native validator. No chosen value goes on wire.
export function boardPaymentExample(request, picks) {
  const { paymentTarget: goal, paymentExact: exact, includedCandidates: must = [] } = request;
  if (!Number.isInteger(goal) || goal <= 0) return null;
  const weights = [...must.map(card => card.nativeWeights), ...picks.map(card => card.weights)];
  if (weights.length < 2 || weights.length > 32 || weights.some(row =>
    !row?.length || row.some(value => !Number.isInteger(value) || value < 0))) return null;

  // Keep a single path per reachable sum. At a threshold, a larger sum
  // already over the target cannot improve on the smallest one above it.
  let totals = new Map([[0, null]]);
  for (const [index, options] of weights.entries()) {
    const next = new Map();
    let over = Infinity;
    for (const [sum, prev] of totals) for (const value of options) {
      if (exact && index === weights.length - 1 && !value) continue;
      const total = sum + value;
      if (next.has(total) || (exact && total > goal)) continue;
      if (!exact && total >= goal) {
        if (total >= over) continue;
        next.delete(over);
        over = total;
      }
      next.set(total, { prev, value });
      if (next.size > 4096) return null;
    }
    totals = next;
  }
  const total = [...totals.keys()].find(sum => sum >= goal);
  if (total === undefined) return null;
  const values = [];
  for (let node = totals.get(total); node; node = node.prev) values.unshift(node.value);
  return paymentLine(values, must.length, total, weights.some(row => row.length > 1));
}

function paymentLine(values, fixed, total, multiple) {
  const required = values.slice(0, fixed);
  const amounts = values.slice(fixed);
  const expression = (required.length ? '(' + required.join(' + ') + ') + ' : '') + amounts.join(' + ');
  return { amounts, expression: expression + ' = ' + total,
    multiple, required: required.length };
}

// Enumerate alternative assignments only for small, public combinations.
// Exceeding the display budget retains the original bounded single example.
export function boardPaymentExamples(request, picks) {
  const first = boardPaymentExample(request, picks);
  if (!first) return [];
  const examples = [first];
  if (!first.multiple) return examples;
  const must = request.includedCandidates ?? [];
  const weights = [...must.map(card => card.nativeWeights), ...picks.map(card => card.weights)];
  if (weights.reduce((n, row) => n * row.length, 1) > 256) return examples;
  const seen = new Set([first.expression]);
  const path = [];
  function visit(index, sum) {
    if (index < weights.length) {
      for (const value of weights[index]) {
        if (request.paymentExact && (sum + value > request.paymentTarget
          || (!value && index === weights.length - 1))) continue;
        path.push(value);
        visit(index + 1, sum + value);
        path.pop();
      }
      return;
    }
    if (sum < request.paymentTarget) return;
    const example = paymentLine(path, must.length, sum, true);
    if (!seen.has(example.expression)) {
      seen.add(example.expression);
      examples.push(example);
    }
  }
  visit(0, 0);
  return examples;
}

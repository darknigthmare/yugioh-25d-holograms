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
  const required = values.slice(0, must.length);
  const amounts = values.slice(must.length);
  const expression = (required.length ? '(' + required.join(' + ') + ') + ' : '') + amounts.join(' + ');
  return { amounts, expression: expression + ' = ' + total,
    multiple: weights.some(row => row.length > 1), required: required.length };
}

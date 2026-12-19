import assert from 'node:assert/strict';
import test from 'node:test';
import { updateHologramStats } from '../src/board.js';

test('live stat changes reuse the two numbers, including zero and absent Link DEF', () => {
  const number = () => ({
    textContent: '',
    classList: { toggle(name, on) { this[name] = on; } }
  });
  const atk = number();
  const def = number();
  const holo = {
    dataset: {},
    querySelector: selector => ({
      '.stat-badge.atk .holo-value': atk,
      '.stat-badge.def .holo-value': def
    })[selector]
  };
  updateHologramStats(holo, 10000, 0);
  assert.equal(atk.textContent, '10000');
  assert.equal(atk.classList['wide-value'], true);
  assert.equal(def.textContent, '0');
  updateHologramStats(holo, 1000, null);
  assert.equal(atk.textContent, '1000');
  assert.equal(atk.classList['wide-value'], false);
  assert.equal(def.textContent, '—');
});

test('concealed opponent holograms never receive numbers', () => {
  const holo = { dataset: { concealed: 'true' }, querySelector: () => assert.fail() };
  updateHologramStats(holo, 10000, 0);
});

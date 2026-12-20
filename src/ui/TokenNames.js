import frenchNames from './TokenFrenchNames.json' with { type: 'json' };

// The French effect, the printed Token and the native name can differ.
// Keep all three verbatim. These exceptions are indexed by physical ID.
const printNames = Object.freeze({ 28355719:'Jeton Double Je', 46173680:'Jeton Feu Noir',
  46173681:'Jeton Feu Noir', 47658965:'Jeton Laval', 75732623:'Jeton Broyeur' });
const modernNames = Object.freeze({ 3129528:'Sacrificial Sheep Token', 41458362:'Dwimmered Stone Token',
  52768391:'Lord of Darkness Token' });

// Only the explicit CDB aliases are equivalent for a projected name. An
// effect changing a Token into another name must keep the new name, even
// when two different English names happen to share the same French text.
const aliases = new Map();
for (const [source, ...codes] of [
  [11050416, 11050417, 11050418, 11050419, 18027139, 18027140, 18027141],
  [15341822, 15341823], [21770261, 79387393], [29843092, 14470846, 14470847, 29843093, 29843094],
  [31533705, 904186, 4417408, 16943771, 20368764, 22110648, 30811117, 31480216, 41329459,
    44026394, 44097051, 66200211, 67489920, 67922703, 70875956, 72291079, 94973029],
  [46173680, 46173681], [48068379, 85243785], [52900001, 25415053], [53855410, 53855411],
  [60764582, 60764583], [64382840, 64382841], [67284108, 67284109, 67284110, 67284111],
  [73915052, 73915053, 73915054, 73915055]
]) for (const code of codes) aliases.set(code, source);

function tokenCode(id) {
  if (typeof id === 'number') return Number.isSafeInteger(id) && id > 0 ? id : 0;
  return typeof id === 'string' && /^\d{1,9}$/.test(id) ? Number(id) : 0;
}

export const tokenFrenchNameById = id => frenchNames[tokenCode(id)] ?? null;
export const tokenPrintedNameById = id => printNames[tokenCode(id)] ?? null;
export const tokenEffectNameEnById = id => modernNames[tokenCode(id)] ?? null;

// For authorized UI descriptors only. No mutation, English name matching,
// network lookup, or dependency on the Atlas and its renderer.
export function tokenDisplayName(card) {
  if (!card || card.hidden || card.private || card.isHidden) return '';
  if (card.isToken !== true) return card.name;
  const id = tokenCode(card.id);
  if (!id) return card.name;
  if (card.currentNameCode != null) {
    const current = tokenCode(card.currentNameCode);
    if (current !== id && current !== aliases.get(id)) return card.name;
  }
  return tokenFrenchNameById(id) ?? card.name;
}

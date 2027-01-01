/** Presentation labels for authoritative native characteristics, not card rules. */
import { OcgType, OcgRace, OcgAttribute } from './vendor/ocgcore/index.js';

const compoundRaces = Object.freeze({
  WINGEDBEAST: 'Winged Beast', BEASTWARRIOR: 'Beast-Warrior', SEASERPENT: 'Sea Serpent',
  DIVINE: 'Divine-Beast', CREATORGOD: 'Creator-God', MAGICALKNIGHT: 'Magical Knight',
  HIGHDRAGON: 'High Dragon', OMEGAPSYCHIC: 'Omega Psychic', CELESTIALWARRIOR: 'Celestial Warrior'
});
const title = name => name.toLowerCase().replace(/(^|_)([a-z])/g, (_, separator, letter) => `${separator ? '-' : ''}${letter.toUpperCase()}`);
const monsterLabels = ['FUSION', 'RITUAL', 'SYNCHRO', 'XYZ', 'PENDULUM', 'LINK', 'TUNER', 'TOKEN',
  'TRAPMONSTER', 'FLIP', 'SPIRIT', 'UNION', 'GEMINI', 'TOON', 'EFFECT', 'NORMAL']
  .map(name => [OcgType[name], name === 'TRAPMONSTER' ? 'Trap' : title(name)]);

export function nativeCardKind(type) {
  return type & OcgType.MONSTER ? 'monster' : type & OcgType.SPELL ? 'spell' : type & OcgType.TRAP ? 'trap' : null;
}

export function nativeCardTypeLabel(type) {
  const kind = nativeCardKind(type);
  if (kind === 'spell') return 'Spell Card';
  if (kind === 'trap') return 'Trap Card';
  if (kind !== 'monster') return '';
  let label = '';
  for (const [bit, name] of monsterLabels) if (type & bit) label += name + ' ';
  return label + 'Monster';
}

// Build the two finite dictionaries once. Keep the native bit width and the
// original enum order when an effect gives a card several characteristics.
function maskName(names, format) {
  const exact = new Map([[0n, '']]), bits = [];
  for (const [name, code] of Object.entries(names)) {
    if (typeof code !== 'number' && typeof code !== 'bigint') continue;
    const bit = BigInt(code);
    const label = format(name);
    exact.set(bit, label);
    if (bit > 0n && (bit & (bit - 1n)) === 0n) bits.push([bit, label]);
  }
  return value => {
    if (value == null) return '';
    let mask;
    try { mask = BigInt(value); } catch { return ''; }
    return exact.get(mask) ?? bits.filter(([bit]) => mask & bit).map(([, label]) => label).join(' / ');
  };
}

export const nativeRaceName = maskName(OcgRace, name => compoundRaces[name] || title(name));
export const nativeAttributeName = maskName(OcgAttribute, title);

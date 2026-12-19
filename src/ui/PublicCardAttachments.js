import { escapeHtml } from '../security.js';

// Numbers come from the bundled CardScripts card_counter_constants.lua.
// Preserve the full type, including flags. Unknown types stay distinguishable.
const COUNTERS = Object.freeze({
  1: 'Magie', 3: 'Bushido', 0x10: 'Plume', 0x37: 'Kaiju',
  0x211: 'Résonance', 0x217: 'EC', 0x1009: 'Venin', 0x100e: 'A',
  0x1019: 'Brouillard', 0x1041: 'Prédateur', 0x1148: 'Signal'
});

function counterType(value) {
  if (value === 'spell') return 1; // Sandbox
  if (typeof value === 'string' && /^\d{1,5}$/.test(value)) value = Number(value);
  return Number.isInteger(value) && value >= 0 && value <= 0xffff ? value : null;
}

export function publicCounterLabel(type) {
  const code = counterType(type);
  if (code === null) return 'Compteur';
  return 'Compteur ' + (COUNTERS[code] ?? 'n°' + code);
}

const BOARD = new Set(['monster_zone', 'extra_monster_zone', 'spell_zone', 'field_zone', 'pendulum_zone']);

function concealed(card) {
  return !card || card.isSetFaceDown || card.hidden || card.private || card.faceDown
    || card.isHidden || (card.nativePosition != null && ![1, 4, 5].includes(card.nativePosition));
}

export function isPublicBoardCard(card) {
  return !concealed(card) && BOARD.has(card.location);
}

// Read the projected face-up card only. No core queries, raw overlay codes,
// pile lookups, private identities or previous card instances are involved.
export function publicCardAttachments(card) {
  if (!isPublicBoardCard(card)) return null;
  const materials = Array.isArray(card.xyzMaterials) ? card.xyzMaterials : [];
  const xyz = materials.length > 0 || (['monster_zone', 'extra_monster_zone'].includes(card.location)
    && (card.extra_type === 'xyz' || card.isXyzMonster === true));
  const counters = [];
  let total = 0;
  for (const [key, count] of Object.entries(card.counters || {})) {
    const type = counterType(key);
    if (type === null || !Number.isInteger(count) || count <= 0 || count > 0xffff) continue;
    counters.push({ label: publicCounterLabel(type), count });
    total += count;
  }
  if (!xyz && !total) return null;
  const materialNames = materials.map(material => {
    if (concealed(material) || !['overlay', 'xyz_material'].includes(material.location)) return 'Matériel masqué';
    const name = material.name || material.name_en;
    return typeof name === 'string' && name.trim() ? name.trim().slice(0, 160) : 'Matériel sans nom';
  });
  return { xyz, materialNames, counters, total };
}

// The inspector follows a public host between board zones, never into piles
// or hands. In particular the old projection can stay immutable after detach.
export function findPublicBoardCard(game, uid) {
  if (!game || !uid) return null;
  const slots = [
    ...(game.playerMonsters || []), ...(game.opponentMonsters || []),
    ...(game.extraMonsterZones || []).map(entry => entry?.card),
    ...(game.playerSpells || []), ...(game.opponentSpells || []),
    game.playerFieldSpell, game.opponentFieldSpell
  ];
  return slots.find(card => isPublicBoardCard(card) && String(card.uid) === String(uid)) ?? null;
}

const materialCount = count => count === 1 ? '1 Matériel Xyz' : count + ' Matériels Xyz';
const counterCount = counter => counter.label + ' × ' + counter.count;

export function publicAttachmentSummary(data) {
  if (!data) return '';
  return [...(data.xyz ? [materialCount(data.materialNames.length)] : []),
    ...data.counters.map(counterCount)].join(', ');
}

export function publicAttachmentDetails(data) {
  if (!data) return '';
  const items = names => names.map(name => '<li>' + escapeHtml(name) + '</li>').join('');
  const names = data.materialNames;
  const materials = data.xyz ? '<strong>' + materialCount(names.length) + '</strong>'
    + (names.length ? '<ol class="public-material-list">' + items(names) + '</ol>' : '') : '';
  const counters = data.total ? '<ul class="public-counter-list">'
    + items(data.counters.map(counterCount)) + '</ul>' : '';
  return '<section class="public-card-attachments" aria-label="Matériels et compteurs">'
    + materials + counters + '</section>';
}

export function syncPublicCardBadges(zone, data) {
  let row = zone.querySelector('.public-card-badges');
  if (!data) {
    row?.remove();
    return;
  }
  const span = className => {
    const element = zone.ownerDocument.createElement('span');
    element.className = className;
    return element;
  };
  if (!row) {
    row = span('public-card-badges');
    row.setAttribute('aria-hidden', 'true'); // The zone carries the spoken summary.
    zone.appendChild(row);
  }
  const badge = (className, value) => {
    let item = row.querySelector('.' + className);
    if (value === null) { item?.remove(); return; }
    if (!item) {
      item = span(className);
      row.appendChild(item);
    }
    if (item.textContent !== value) item.textContent = value;
  };
  badge('public-xyz-badge', data.xyz ? 'Xyz ' + data.materialNames.length : null);
  badge('public-counter-badge', data.total ? String(data.total) : null);
}

import { cardIdentity } from './CardIdentity.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { hasArtwork, isPersonalScan, mountArtwork } from './LocalArtwork.js';
import { applyPortrait } from './ProxyPortraits.js';
import { applySigil } from './ProxySigils.js';
import { applyTokenFace } from './TokenPortraits.js';

// Public, printed characteristics only. No script, remote image or lookup of
// the duel instance. The caller decides whether a card is being shown.
const labels = {
  normal: 'Normal', effect: 'Effet', ritual: 'Rituel', fusion: 'Fusion',
  synchro: 'Synchro', xyz: 'Xyz', link: 'Lien', pendulum: 'Pendule',
  token: 'Jeton', spell: 'Magie', trap: 'Piège', monster: 'Monstre', card: 'Carte'
};

// OcgType flags from the native projection. Keeping the four presentation
// flags local avoids importing the WASM runtime on the initial UI path.
const spellKinds = [
  [0x10000, 'Quick-Play', 'Jeu-Rapide'],
  [0x20000, 'Continuous', 'Continu'],
  [0x40000, 'Equip', 'Équipement'],
  [0x100000, 'Counter', 'Contre']
];

function familyOf(card) {
  if (card.card_type === 'spell' || card.card_type === 'trap') return card.card_type;
  if (card.card_type !== 'monster') return 'card';
  if (card.isToken) return 'token';
  if (card.isLinkMonster) return 'link';
  if (card.isXyzMonster) return 'xyz';
  const extra = ['fusion', 'synchro', 'xyz', 'link'].find(family =>
    card.extra_type === family || String(card.type).toLowerCase().includes(family));
  if (extra) return extra;
  if (card.isRitualMonster || /Ritual/i.test(card.type)) return 'ritual';
  if (card.isPendulumMonster || /Pendulum/i.test(card.type)) return 'pendulum';
  if (card.isEffectMonster || /Effect/i.test(card.type)) return 'effect';
  return /Normal/i.test(card.type) ? 'normal' : 'monster';
}

export function spellTrapSubtype(card) {
  if (card.isFieldSpell || card.race === 'Field') return 'Terrain';
  if (card.isRitualSpell || card.race === 'Ritual') return 'Rituelle';
  for (const [flag, kind, text] of spellKinds) {
    if (card.race === kind || (card.nativeType & flag)) {
      return kind === 'Continuous' && card.card_type === 'spell' ? 'Continue' : text;
    }
  }
  if (card.race !== 'Normal' && !Number.isInteger(card.nativeType)) return '';
  return card.card_type === 'spell' ? 'Normale' : 'Normal';
}

function rating(card, family) {
  if (family === 'link') return card.linkRating ?? card.baseLevel ?? card.level;
  if (family === 'xyz') return card.rank || card.baseLevel || card.level;
  return card.baseLevel ?? card.level;
}

function points(value) {
  return Number.isInteger(value) && value >= 0 ? String(value) : '?';
}

const directions = ['top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left', 'top-left'];

function monsterDetails(gem, card, family, span) {
  const portrait = span('card-print-portrait');
  if (family === 'token' ? applyTokenFace(portrait, card.id) : applyPortrait(portrait, card.id)) {
    gem.dataset.portrait = 'true';
    gem.appendChild(portrait);
  }
  if (family === 'link' && Array.isArray(card.linkArrows)) {
    const arrows = new Set(card.linkArrows.filter(v => typeof v === 'string')
      .map(v => v.toLowerCase().replace('_', '-')));
    for (const [index, direction] of directions.entries()) {
      if (!arrows.has(direction)) continue;
      const arrow = span('card-print-arrow');
      arrow.dataset.direction = direction;
      arrow.style.transform = 'rotate(' + index * 45 + 'deg)';
      gem.appendChild(arrow);
    }
  }
  if (card.isPendulumMonster || /Pendulum/i.test(card.type)) {
    for (const [side, value] of [['left', card.leftScale ?? card.lscale], ['right', card.rightScale ?? card.rscale]]) {
      if (!Number.isInteger(value) || value < 0 || value > 13) continue;
      const scale = span('card-print-scale', String(value));
      scale.dataset.side = side;
      gem.appendChild(scale);
    }
  }
}

export function createCardPrint(card, imageUrl, documentRef = globalThis.document) {
  if (imageUrl && !/(?:^|\/)(?:native-unknown|custom-card-back)\.png(?:[?#].*)?$/i.test(imageUrl)) return null;
  if (!card || card.hidden || card.private || card.isHidden || card.location === 'deck') return null;
  // The native core can mark even the local player's hand or Extra Deck
  // face down. Only the authorized local view may print those faces.
  if (card.controllerId !== 'player' && (card.isSetFaceDown || card.location === 'hand'
    || (card.location === 'extra_deck' && !card.isFaceUpInExtraDeck))) return null;
  if (card.isSetFaceDown && !['hand', 'extra_deck', 'banished'].includes(card.location)) return null;
  if (!card.name) return null;

  const family = familyOf(card);
  const span = (className, text) => {
    const node = documentRef.createElement('span');
    node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const face = span('card-print');
  face.dataset.family = family;
  face.setAttribute('aria-hidden', 'true');
  const localFront = imageUrl && family !== 'token' && getLocalCardImagePath(card.id, 'small');
  if (localFront) {
    face.dataset.front = 'true';
    face.style.backgroundImage = 'url("' + localFront + '")';
    return face;
  }
  const title = span('card-print-title', card.name);
  if (card.name.length > 22) title.dataset.fit = card.name.length > 38 ? 'compact' : 'long';
  if (card.name.length > 62) title.dataset.fit = 'extended';
  const header = span('card-print-family', labels[family]);
  const footer = span('card-print-details');
  if (card.card_type === 'monster') {
    const value = rating(card, family);
    if (Number.isInteger(value) && value > 0) {
      const prefix = family === 'xyz' ? 'Rang ' : family === 'link' ? '' : 'Niv. ';
      header.appendChild(span('card-print-rating', prefix + value));
    }
    footer.appendChild(span('card-print-attack', 'ATK ' + points(card.baseAtk ?? card.atk)));
    if (family !== 'link') {
      footer.appendChild(span('card-print-defense', 'DEF ' + points(card.baseDef ?? card.def)));
    }
  } else if (family === 'spell' || family === 'trap') {
    footer.textContent = spellTrapSubtype(card);
  }
  face.appendChild(header);
  const gem = span('card-print-gem');
  if (card.card_type === 'monster') monsterDetails(gem, card, family, span);
  if (family === 'spell' || family === 'trap') {
    const emblem = span('card-print-sigil');
    if (applySigil(emblem, card.id, family)) {
      gem.dataset.sigil = 'true';
      gem.appendChild(emblem);
      header.appendChild(span('card-print-badge', 'Proxy'));
    }
  }
  face.appendChild(gem);
  face.appendChild(title);
  face.appendChild(footer);
  // The face is still usable if the local image cannot be decoded. Only
  // a complete scan covers the frame, ATK/DEF and Link markers.
  const printed = family !== 'token' && cardIdentity(card.id);
  if (printed) {
    gem.dataset.reference = printed.passcode || String(card.id);
    if (!printed.passcode) gem.dataset.internal = 'true';
  }
  if (family !== 'token' && hasArtwork(card.id)) {
    const scan = isPersonalScan(card.id);
    mountArtwork(scan ? face : gem, card.id, { crop: false });
  }
  return face;
}

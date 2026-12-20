import { tokenDisplayName } from './TokenNames.js';
import { ChainTargetGuide } from './ChainTargetGuide.js';
import { nativeBoardReference, nativeBoardTargetSelector } from './NativeDuelBoardInteractionModel.js';

// FIELD_DISABLED is an absolute bit set for player 0, then player 1. This is
// different from SELECT_PLACE, whose bits are relative and indicate exclusions.
export function disabledBoardZones(mask, controller) {
  if (!Number.isInteger(mask) || mask < 0 || mask > 0xffffffff || ![0, 1].includes(controller)) return null;
  const zones = new Map();
  for (const player of [0, 1]) {
    for (const [location, offset, count] of [[4, 0, 7], [8, 8, 6]]) {
      for (let sequence = 0; sequence < count; sequence++) {
        if (!((mask >>> (player * 16 + offset + sequence)) & 1)) continue;
        const ref = nativeBoardReference({ location, controller: player, sequence },
          { choosingPlayer: controller, side: 'player' });
        // Both players can report the same physical Extra Monster Zone.
        const selector = nativeBoardTargetSelector(ref);
        if (!zones.has(selector)) zones.set(selector, ref);
      }
    }
  }
  return [...zones.values()];
}

const publicLocations = new Map([
  ['main', ['monster', 'Monstre']], ['extra', ['extra-monster', 'Extra']],
  ['spell', ['spell', 'Magie/Piège']], ['field', ['field', 'Terrain']],
  ['graveyard', ['graveyard', 'Cimetière']], ['banished', ['banished', 'Bannies']],
  ['hand', ['hand', 'Main']], ['deck', ['deck', 'Deck']], ['extra-deck', ['extra', 'Extra Deck']]
]);

function address(event) {
  const side = event.target ?? event.owner;
  const kind = publicLocations.get(event.zoneType);
  if (!kind || !['player', 'opponent'].includes(side)) return null;
  const [zoneType, name] = kind;
  const slot = ['monster', 'extra-monster', 'spell', 'field'].includes(zoneType);
  // A pile, including either hand, never exposes an ordinal. Its original
  // position could point to an unrelated card after the cost has been paid.
  const selector = slot ? nativeBoardTargetSelector({ side, zoneType, zoneIndex: event.zoneIndex }) : null;
  if (slot && !selector) return null;
  const number = slot && zoneType !== 'field' ? ' ' + (event.zoneIndex + 1) : '';
  return { side, selector, name: name + number };
}

const results = { pending: 'En attente', solving: 'Résolution', resolved: 'Résolu',
  effect: 'Effet annulé', activation: 'Activation annulée' };

// Only translated public events enter this state. Never keep a card object,
// a private choice, or a reference to the game's live field or hand.
export class PublicChain {
  constructor() { this.reset(); }

  reset() {
    this.links = new Map();
    this.finished = false;
  }

  receive(event) {
    if (!event || event.private || event.type === 'inspect') return false;
    const n = event.linkNumber;
    if (event.type === 'chain-pop') {
      if (!Number.isInteger(n) || n < 1 || n > 255) return false;
      if (n === 1) this.reset();
      if (this.finished || n !== this.links.size + 1) return false;
      const source = address(event);
      const card = event.hidden || event.faceDown ? null : event.card;
      const name = card && !card.hidden && !card.private && !card.isSetFaceDown && !card.isHidden && tokenDisplayName(card);
      this.links.set(n, { n, name: typeof name === 'string' && name ? name.slice(0, 120) : 'Effet',
        source, targets: [], status: 'pending', complete: false });
      return true;
    }
    if (!this.links.size || this.finished) return false;
    if (event.type === 'chain-end') {
      this.finished = true;
      return true;
    }
    if (event.type === 'move' || event.type === 'swap') {
      // A declaration stays in the history when its source or target moves.
      // Never mark the next occupant of the zone as the original card.
      const changed = [event.from, event.to].map(loc => loc && address(loc)?.selector).filter(Boolean);
      let dirty = false;
      for (const link of this.links.values()) {
        for (const loc of [link.source, ...link.targets]) {
          if (loc?.selector && changed.includes(loc.selector)) {
            loc.selector = null;
            dirty = true;
          }
        }
      }
      return dirty;
    }
    const link = this.links.get(n);
    if (!link || link.complete) return false;
    if (event.type === 'target') {
      const loc = address(event);
      if (!loc || link.status !== 'pending') return false;
      link.targets.push(loc);
    } else if (event.type === 'chain-negated') {
      link.status = event.negation === 'activation' ? 'activation' : 'effect';
    } else if (event.type === 'chain-resolve' && ['solving', 'resolved'].includes(event.stage)) {
      if (!['effect', 'activation'].includes(link.status)) link.status = event.stage;
      link.complete = event.stage === 'resolved';
    } else return false;
    return true;
  }

  // Resolution order, most recent first. No inferences about cards being
  // destroyed, or whether an effect did anything, from a resolved link.
  rows() {
    return [...this.links.values()].reverse().map(link => ({
      ...link, state: results[link.status], live: !this.finished && !link.complete
    }));
  }
}

const owner = side => side === 'opponent' ? 'Adversaire' : side === 'player' ? 'Vous' : '';
const place = loc => [owner(loc?.side), loc?.name].filter(Boolean).join(' · ');

export function renderChainRows(parent, rows, { compact = false } = {}) {
  const doc = parent.ownerDocument;
  parent.replaceChildren();
  const make = (container, tag, cls, label) => {
    const element = doc.createElement(tag);
    element.className = cls;
    if (label) element.textContent = label;
    container.appendChild(element);
    return element;
  };
  for (const row of rows) {
    const item = make(parent, 'li', 'duel-link');
    item.setAttribute('data-side', row.source?.side ?? '');
    item.setAttribute('data-resolution', row.status);
    const badge = make(item, 'span', 'duel-link-index', String(row.n));
    badge.setAttribute('aria-label', 'Maillon ' + row.n);
    const details = make(item, 'span', 'duel-link-details');
    make(details, 'strong', 'duel-link-name', row.name);
    const from = compact ? owner(row.source?.side) : place(row.source);
    const targets = row.targets.map(place).join(', ');
    const state = row.status === 'pending' && compact ? '' : row.state;
    make(details, 'small', 'duel-link-meta', [from, state, targets && 'Cible · ' + targets].filter(Boolean).join(' / '));
  }
}

export class BoardDuelEvents {
  constructor(doc) {
    this.doc = doc;
    this.history = doc.getElementById('duel-chain-history');
    this.chain = new PublicChain();
    this.guide = new ChainTargetGuide(doc);
    this.marked = new Set();
    this.locks = new Set();
  }

  reset() {
    this.chain.reset();
    this.guide.clear();
    this._clearMarkers();
    this._applyLocks([]);
    this.history.hidden = true;
    this.history.open = false;
    this.history.querySelector('ol').replaceChildren();
  }

  _clearMarkers() {
    for (const zone of this.marked) {
      zone.removeAttribute('data-chain-source');
      zone.removeAttribute('data-chain-target');
    }
    this.marked.clear();
  }

  _applyLocks(refs) {
    for (const zone of this.locks) zone.removeAttribute('data-zone-locked');
    this.locks.clear();
    for (const ref of refs) {
      const zone = this.doc.querySelector(nativeBoardTargetSelector(ref));
      if (!zone) continue;
      zone.setAttribute('data-zone-locked', 'true');
      zone.classList.remove('active-zone', 'drag-over');
      this.locks.add(zone);
    }
  }

  handle(event, playerController) {
    if (event?.private) return;
    if (event?.type === 'field-disabled') {
      const refs = disabledBoardZones(event.fieldMask, playerController);
      if (refs) this._applyLocks(refs);
      return;
    }
    if (!this.chain.receive(event)) return;
    const rows = this.chain.rows();
    this.guide.show(rows);
    const mark = (loc, type, n) => {
      if (!loc?.selector) return;
      const zone = this.doc.querySelector(loc.selector);
      if (!zone) return;
      const key = 'data-chain-' + type;
      const prior = zone.getAttribute(key);
      zone.setAttribute(key, prior ? prior + '·' + n : String(n));
      this.marked.add(zone);
    };
    this._clearMarkers();
    for (const link of rows) {
      if (!link.live || ['activation', 'effect'].includes(link.status)) continue;
      mark(link.source, 'source', link.n);
      for (const target of link.targets) mark(target, 'target', link.n);
    }
    this.history.hidden = false;
    this.history.querySelector('summary').textContent = (this.chain.finished ? 'Dernière Chaîne' : 'Chaîne en cours')
      + ' · ' + rows.length + (rows.length === 1 ? ' Maillon' : ' Maillons');
    renderChainRows(this.history.querySelector('ol'), rows);
  }

  withContext(request) {
    if (request?.side !== 'player' || !request.nativeKind || this.chain.finished || !this.chain.links.size) return request;
    const rows = this.chain.rows().filter(link => link.live);
    return rows.length ? { ...request, chainRows: rows } : request;
  }
}

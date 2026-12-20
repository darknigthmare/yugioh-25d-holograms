import { cardIdentity, nativeArtworkId } from './CardIdentity.js';

const sections = ['mainDeck', 'extraDeck', 'sideDeck'];
const names = ['Main', 'Extra', 'Side'];
const ids = deck => sections.map(key => (deck[key] ?? []).map(card => nativeArtworkId(card.id)));

// Compare physical cards, not the shared names used for copy limits.
// In particular, two different print numbers can share a CID and a name.
export const deckSignature = deck => JSON.stringify(ids(deck));

export function compareDecks(before, after) {
  const original = ids(before), next = ids(after);
  const changes = names.map((name, i) => ({
    name, before: original[i].length, after: next[i].length, rows: []
  }));
  const counts = new Map();
  for (const [decks, sign] of [[original, -1], [next, 1]]) {
    decks.forEach((list, i) => {
      for (const id of list) {
        if (!counts.has(id)) counts.set(id, [0, 0, 0]);
        counts.get(id)[i] += sign;
      }
    });
  }
  let added = 0, removed = 0, moved = 0;
  for (const [id, delta] of counts) {
    // Match in-section copies first. Pair only the residual quantities,
    // so a Main → Side transfer is counted exactly once in the summary.
    for (let from = 0; from < delta.length; from++) {
      if (delta[from] >= 0) continue;
      for (let to = 0; to < delta.length && delta[from] < 0; to++) {
        const count = Math.min(-delta[from], delta[to]);
        if (count <= 0) continue;
        changes[from].rows.push({ id, count, kind: 'out', other: names[to] });
        changes[to].rows.push({ id, count, kind: 'in', other: names[from] });
        delta[from] += count;
        delta[to] -= count;
        moved += count;
      }
    }
    delta.forEach((count, i) => {
      if (!count) return;
      if (count > 0) added += count;
      else removed -= count;
      changes[i].rows.push({ id, count: Math.abs(count), kind: count > 0 ? 'added' : 'removed' });
    });
  }
  const reordered = !added && !removed && !moved && JSON.stringify(original) !== JSON.stringify(next);
  return { added, removed, moved, reordered, changes, next };
}

const plural = (value, label) => value + ' ' + label + (value > 1 ? 's' : '');
function cardLabel(id) {
  const row = cardIdentity(id);
  const name = row?.fr || row?.announced || row?.en || 'Carte non identifiée';
  return name + ' · ' + (row?.passcode || id);
}

export function displayDeckComparison(host, before, after) {
  const { added, removed, moved, reordered, changes, next } = compareDecks(before, after);
  const node = (parent, tag, text, cls) => {
    const element = host.ownerDocument.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  };
  host.replaceChildren();
  const total = node(host, 'div', '', 'ydk-delta');
  total.id = 'ydk-delta';
  Object.assign(total.dataset, { added, removed, moved });
  if (added || removed || moved) {
    node(total, 'span', plural(added, 'ajout'), 'ydk-added');
    node(total, 'span', plural(removed, 'retrait'), 'ydk-removed');
    node(total, 'span', plural(moved, 'transfert'), 'ydk-moved');
  } else {
    total.textContent = reordered ? 'Seul l’ordre des cartes change.' : 'Aucun changement.';
  }
  const group = node(host, 'div', '', 'ydk-sections');
  changes.forEach(({ name, before, after, rows }, i) => {
    const detail = node(group, 'details', '', 'ydk-section');
    node(detail, 'summary', name + ' Deck · ' + before + ' → ' + after);
    if (rows.length) {
      const list = node(detail, 'ul', '', 'ydk-list');
      for (const { id, count, kind, other } of rows) {
        const item = node(list, 'li', '', 'ydk-change');
        const prefix = { in: 'Depuis ' + other, out: 'Vers ' + other, added: 'Ajout', removed: 'Retrait' };
        node(item, 'strong', prefix[kind] + ' × ' + count, 'ydk-' + (other ? 'moved' : kind));
        node(item, 'span', cardLabel(id));
      }
    } else {
      node(detail, 'p', 'Composition inchangée.');
    }
    if (next[i].length) {
      const all = node(detail, 'details');
      node(all, 'summary', 'Ordre après import');
      const list = node(all, 'ol', '', 'ydk-list');
      for (const id of next[i]) node(list, 'li', cardLabel(id));
    }
  });
  return total.textContent;
}

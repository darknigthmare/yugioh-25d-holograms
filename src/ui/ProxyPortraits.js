import catalogue from './ProxyPortraits.json' with { type: 'json' };

// Only the trusted offline index supplies filenames. No request is built
// from card metadata. Use the printed passcode, never the duel instance ID.
const cells = new Map();
for (const { file, ids } of catalogue.sheets) {
  ids.forEach((id, index) => cells.set(id, { path: '/portraits/' + file, index }));
}

export function proxyPortrait(id) {
  // Some native-only cards are indexed with nine-digit database codes.
  if (typeof id === 'string' && /^\d{1,9}$/.test(id)) id = Number(id);
  return cells.get(id);
}

export function applyPortrait(node, id) {
  const cell = proxyPortrait(id);
  if (!cell) return false;
  const { cols } = catalogue;
  const step = 100 / (cols - 1);
  node.style.backgroundImage = 'url("' + cell.path + '")';
  node.style.backgroundSize = cols * 100 + '% ' + cols * 100 + '%';
  node.style.backgroundPosition = cell.index % cols * step + '% ' + Math.floor(cell.index / cols) * step + '%';
  return true;
}

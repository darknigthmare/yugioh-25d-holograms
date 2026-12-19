import index from './ProxySigils.json' with { type: 'json' };

// A pair (family, printed code) identifies an original proxy. Do not infer
// a card from a player, instance identifier, name, effect or foreign URL.
const emblems = new Map();
for (const { file, ids, motifs, type } of index.sheets) {
  ids.forEach((id, i) => emblems.set(id, Object.freeze({
    type, index: i, path: '/sigils/' + file, motif: index.motifs[motifs[i]]
  })));
}

export function proxySigil(id, type) {
  if (typeof id === 'string' && /^\d{1,9}$/.test(id)) id = Number(id);
  const cell = emblems.get(id);
  if (cell && cell.type === type) return cell;
}

export function applySigil(node, id, type) {
  const cell = proxySigil(id, type);
  if (!cell) return false;
  const { cols } = index;
  const step = 100 / (cols - 1);
  node.style.backgroundImage = 'url("' + cell.path + '")';
  node.style.backgroundSize = cols * 100 + '% ' + cols * 100 + '%';
  node.style.backgroundPosition = cell.index % cols * step + '% ' + Math.floor(cell.index / cols) * step + '%';
  return true;
}

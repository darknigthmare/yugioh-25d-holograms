// The map follows the mat as seen by the player. The native response stays
// opaque, including the two possible addresses of a shared Extra Monster Zone.
function position({ side, zoneType, zoneIndex }) {
  const away = side === 'opponent';
  const column = away ? 4 - zoneIndex : zoneIndex;
  switch (zoneType) {
    case 'spell': return [away ? 0 : 6, column];
    case 'field': return [away ? 1 : 5, away ? 4 : 0];
    case 'monster': return [away ? 2 : 4, column];
    case 'extra-monster': return [3, zoneIndex ? 3 : 1];
  }
}

const names = ['Magies et Pièges adverses', 'Terrain adverse', 'Monstres adverses',
  'Monstres Extra', 'Vos monstres', 'Votre Terrain', 'Vos Magies et Pièges'];

export function createPlacementMap(host, targets, choose) {
  const doc = host.ownerDocument;
  const cells = [];
  const rows = new Map();
  for (const target of targets) {
    const [row, column] = position(target.boardRef) ?? [];
    if (row === undefined) return null;
    if (!rows.has(row)) rows.set(row, new Map());
    rows.get(row).set(column, target);
  }
  if (!rows.size) return null;

  const map = doc.createElement('div');
  map.className = 'board-placement';
  map.setAttribute('role', 'group');
  map.setAttribute('aria-label', 'Zones disponibles sur le plateau');
  host.appendChild(map);
  for (const row of [...rows.keys()].sort((a, b) => a - b)) {
    const group = doc.createElement('div');
    group.className = 'board-placement-row';
    const title = doc.createElement('span');
    title.className = 'board-placement-side';
    title.textContent = names[row];
    group.appendChild(title);
    map.appendChild(group);
    for (let column = 0; column < 5; column++) {
      const target = rows.get(row).get(column);
      if (!target) {
        const gap = doc.createElement('span');
        gap.className = 'board-placement-gap';
        gap.setAttribute('aria-hidden', 'true');
        group.appendChild(gap);
        continue;
      }
      const { value, label, boardRef, choices } = target;
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'board-placement-slot';
      button.textContent = boardRef.zoneType === 'field' ? 'T' : String(boardRef.zoneIndex + 1);
      const full = target.pile ? 'Choisir le camp · ' + label : label;
      button.title = full;
      button.setAttribute('aria-label', full);
      button.setAttribute('aria-describedby', 'board-decision-status');
      button.addEventListener('click', event => {
        event.stopPropagation();
        if (host.contains(button)) choose(value);
      });
      group.appendChild(button);
      cells.push({ button, row, column, value, options: (choices ?? [target]).map(c => String(c.value)) });
    }
  }

  return {
    update(selected) {
      for (const { button, options } of cells) {
        button.setAttribute('aria-pressed', String(options.some(value => selected.has(value))));
      }
    },
    // Current elements are supplied at keydown, as a camera change can replace
    // all zones without replacing the panel. Never commit on navigation.
    navigate(event, current) {
      return navigate(event, cells, new Map(current.map(t => [t.value, t.element])));
    }
  };
}

// Card selections use the same visual order as the placement map, even
// when the wire order is reversed. Ignore the hand and public piles.
export function navigateBoardCards(event, targets) {
  const cells = [];
  const byValue = new Map();
  for (const { boardRef, element, value, pile } of targets) {
    if (!boardRef || pile) continue;
    const [row, column] = position(boardRef) ?? [];
    if (row === undefined) continue;
    cells.push({ row, column, value });
    byValue.set(value, element);
  }
  cells.sort((a, b) => a.row - b.row || a.column - b.column);
  return navigate(event, cells, byValue);
}

function navigate(event, cells, byValue) {
  const { key } = event;
  if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey
      || !['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(key)) return false;
  const origin = cells.find(c => event.target === c.button || event.target === byValue.get(c.value));
  if (!origin) return false;
  const vertical = key === 'ArrowDown' || key === 'ArrowUp';
  const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
  const line = cells.filter(c => c.row === origin.row);
  let next;
  if (vertical) {
    const rowsAhead = cells.filter(c => (c.row - origin.row) * direction > 0);
    const nearest = (direction > 0 ? rowsAhead[0] : rowsAhead.at(-1))?.row;
    next = rowsAhead.filter(c => c.row === nearest).sort((a,b) =>
      Math.abs(a.column - origin.column) - Math.abs(b.column - origin.column))[0];
  } else {
    next = key === 'Home' ? line[0] : key === 'End' ? line.at(-1) : line[line.indexOf(origin) + direction];
  }
  if (next) {
    const item = origin.button && origin.button === event.target ? next.button : byValue.get(next.value);
    item?.focus({ preventScroll: true });
    item?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
  return true;
}

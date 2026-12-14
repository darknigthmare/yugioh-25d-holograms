// Only the core's offered domain is indexed. Never search the current Deck,
// the opponent's cards or the general catalogue to expand a restricted list.
const kinds = new Set(['ANNOUNCE_CARD', 'ANNOUNCE_NUMBER', 'ANNOUNCE_RACE', 'ANNOUNCE_ATTRIB']);
const PAGE = 24;
const normalize = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compare = new Intl.Collator('fr', { sensitivity: 'base', numeric: true }).compare;
const indexed = new WeakMap();

export function isBoardAnnouncement(request) {
  if (!kinds.has(request?.nativeKind) || request.side !== 'player') return false;
  const entries = request.multiple ? request.candidates : request.choices;
  return Array.isArray(entries) && entries.length > 0;
}

function indexChoices(choices) {
  if (indexed.has(choices)) return indexed.get(choices);
  const entries = choices.map(choice => {
    const code = String(choice.passcode ?? choice.value);
    const name = choice.name_fr || choice.name || choice.label;
    const terms = [name, choice.name_en, choice.label, ...(choice.aliases || [])];
    return { name, code, value: choice.value, artId: choice.artId || code, text: normalize(terms.join(' ')),
      aliasPasscodes: choice.aliasPasscodes };
  });
  entries.sort((a, b) => compare(a.name, b.name) || compare(a.code, b.code));
  indexed.set(choices, entries);
  return entries;
}

export function findAnnounceCards(choices, query) {
  const rows = indexChoices(choices);
  const needle = normalize(query);
  if (!needle) return rows;
  if (/^\d+$/.test(needle)) {
    const code = needle.replace(/^0+(?=\d)/, '');
    const exact = rows.find(row => row.code === code) ?? rows.find(row => row.aliasPasscodes?.includes(code));
    if (exact) return [exact];
  }
  const terms = needle.split(' ');
  return rows.filter(row => terms.every(term => row.text.includes(term) || row.code.includes(term)));
}

// Shared by the dock and its optional full-screen list. The tentative state
// is local to this prompt. Only the confirmation button submits a wire value.
export function createBoardAnnouncement({ parent, request, selection, cardImage, onStatus, onAnswer }) {
  const doc = parent.ownerDocument;
  const active = control => parent.isConnected !== false && parent.contains(control);
  const node = (tag, className, label, host = parent) => {
    const el = doc.createElement(tag);
    el.className = className;
    if (label != null) el.textContent = label;
    host.appendChild(el);
    return el;
  };
  const button = (className, label, action, host) => {
    const el = node('button', 'btn ' + className, label, host);
    el.type = 'button';
    el.addEventListener('click', event => {
      event.stopPropagation();
      if (!el.disabled && !el.hidden && active(el)) action(el);
    });
    return el;
  };
  const cards = request.nativeKind === 'ANNOUNCE_CARD';
  const multiple = Boolean(request.multiple);
  const entries = cards ? indexChoices(request.choices) : (multiple ? request.candidates : request.choices)
    .map(choice => ({ value: multiple ? String(choice.uid) : choice.value, name: choice.label }));
  const byValue = new Map(entries.map(item => [item.value, item]));
  const count = multiple ? request.minimum : 1;
  const chosen = new Set(Array.isArray(selection?.chosen)
    ? selection.chosen.filter(value => byValue.has(value)).slice(0, count) : []);
  let page = cards && Number.isInteger(selection?.page) ? selection.page : 0;
  let search, previous, next, pageLabel, pager;
  let results = entries;
  let visible = [];
  const values = () => ({ chosen: [...chosen], query: search?.value ?? '', page });
  if (cards) {
    search = node('input', 'board-announce-search');
    search.type = 'search';
    search.value = typeof selection?.query === 'string' ? selection.query : '';
    search.placeholder = 'Nom ou numéro';
    search.autocomplete = 'off';
    search.setAttribute('aria-label', 'Rechercher parmi les cartes autorisées par nom ou numéro');
    results = findAnnounceCards(request.choices, search.value);
  }
  const list = node('div', 'board-announce-grid' + (cards ? ' board-announce-cards' : ''));
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', request.title || 'Annonces possibles');
  if (cards) {
    pager = node('div', 'board-announce-pages');
    previous = button('board-announce-previous', '‹', () => { page--; render(); }, pager);
    previous.setAttribute('aria-label', 'Page précédente');
    pageLabel = node('span', 'board-announce-page', '', pager);
    next = button('board-announce-next', '›', () => { page++; render(); }, pager);
    next.setAttribute('aria-label', 'Page suivante');
  }
  const confirm = button('board-decision-confirm', 'CONFIRMER', el => {
    if (chosen.size === count) onAnswer(el, multiple ? [...chosen] : [...chosen][0]);
  });
  const refresh = () => {
    for (const { el, value } of visible) {
      el.setAttribute('aria-pressed', String(chosen.has(value)));
      el.disabled = count > 1 && chosen.size === count && !chosen.has(value);
    }
    confirm.disabled = chosen.size !== count;
    const names = [...chosen].map(value => byValue.get(value).name).join(', ');
    onStatus(names ? (count > 1 ? chosen.size + '/' + count + ' · ' : 'Annonce · ') + names
      : cards ? results.length === 0 ? 'Aucune carte autorisée pour cette recherche.'
        : results.length + (results.length === 1 ? ' carte autorisée' : ' cartes autorisées')
        : count === 1 ? 'Choisissez une réponse.' : 'Choisissez ' + count + ' réponses.');
  };
  const render = () => {
    list.replaceChildren();
    visible = [];
    if (cards) {
      const pages = Math.ceil(results.length / PAGE);
      page = Math.max(0, Math.min(page, pages - 1));
      pager.hidden = pages < 2;
      previous.disabled = page === 0;
      next.disabled = page + 1 >= pages;
      pageLabel.textContent = (page + 1) + ' / ' + pages;
    }
    for (const item of cards ? results.slice(page * PAGE, (page + 1) * PAGE) : results) {
      const { value, name } = item;
      const el = button('board-announce-option', cards ? null : name, () => {
        if (chosen.has(value)) chosen.delete(value);
        else {
          if (count === 1) chosen.clear();
          if (chosen.size < count) chosen.add(value);
        }
        refresh();
      }, list);
      if (cards) {
        el.setAttribute('data-code', item.code);
        el.setAttribute('aria-label', name + ' · ' + item.code);
        const src = /^[1-9]\d{0,9}$/.test(item.artId) && cardImage?.(item.artId);
        if (src && !/\/(?:custom-card-back|native-unknown)\.png$/.test(src)) {
          const image = node('img', 'board-announce-image', null, el);
          image.alt = '';
          image.draggable = false;
          image.addEventListener('error', () => { image.hidden = true; }, { once: true });
          image.src = src;
        }
        const label = node('span', 'board-announce-name', name, el);
        node('small', 'board-announce-code', item.code, label);
      }
      visible.push({ el, value });
    }
    list.scrollTop = list.scrollLeft = 0;
    refresh();
  };
  search?.addEventListener('input', () => {
    if (!active(search)) return;
    results = findAnnounceCards(request.choices, search.value);
    chosen.clear();
    page = 0;
    render();
  });
  render();
  return { values, refresh };
}

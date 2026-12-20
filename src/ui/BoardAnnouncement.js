import { cardIdentity, normalizeCardSearch } from './CardIdentity.js';

// Only the core's offered domain is indexed. Never search the current Deck,
// the opponent's cards or the general catalogue to expand a restricted list.
const kinds = new Set(['ANNOUNCE_CARD', 'ANNOUNCE_NUMBER', 'ANNOUNCE_RACE', 'ANNOUNCE_ATTRIB']);
const PAGE = 24;
const normalize = text => normalizeCardSearch(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compare = new Intl.Collator('fr', { sensitivity: 'base', numeric: true }).compare;
const indexed = new WeakMap();

export function isBoardAnnouncement(request) {
  if (!kinds.has(request?.nativeKind) || request.side !== 'player') return false;
  const entries = request.multiple ? request.candidates : request.choices;
  return Array.isArray(entries) && entries.length > 0;
}

const numberKey = text => String(text).replace(/^0+(?=\d)/, '');

function indexChoices(choices) {
  if (indexed.has(choices)) return indexed.get(choices);
  // A passcode shown on a card may be an alias (e.g. Océan Légendaire
  // announces Umi). Keep the native response separate from the public key.
  const byCode = new Map();
  const entries = choices.map(choice => {
    const code = String(choice.passcode ?? choice.value);
    const codes = [code, ...(choice.aliasPasscodes ?? [])];
    const primary = cardIdentity(code);
    const records = [primary, ...(choice.aliasPasscodes ?? []).map(cardIdentity)].filter(Boolean);
    const name = primary?.fr || choice.name_fr || choice.name || choice.label;
    const terms = [name, choice.name, choice.name_en, choice.name_fr, choice.label, ...(choice.aliases || [])];
    const names = new Set(terms.concat(records.flatMap(row => [row.fr, row.en, row.masterDuel,
      row.announced, row.aliasEn, row.ja, row.reading, row.aliasJa, row.aliasReading]))
      .filter(Boolean).map(normalize).filter(Boolean));
    const item = { name, code, printed: primary?.passcode, value: choice.value, artId: choice.artId || code, records,
      names, text: [...names].join(' ') };
    for (const id of [...codes, ...records.map(row => row.passcode)]) {
      if (!id || !/^\d+$/.test(id)) continue;
      const key = numberKey(id);
      // Do not guess if the prompt itself attributes one number to two names.
      if (!byCode.has(key)) byCode.set(key, item);
      else if (byCode.get(key) !== item) byCode.set(key, null);
    }
    return item;
  });
  entries.sort((a, b) => compare(a.name, b.name) || compare(a.code, b.code));
  // The actual print list is authoritative, including alphanumeric suffixes
  // such as BLAR-FR10K. An edition can match several legal choices.
  const editions = new Map();
  for (const item of entries) for (const row of item.records) for (const code of row.editions) {
    const key = code.replaceAll('-', '').toLowerCase();
    const matches = editions.get(key);
    if (!matches) editions.set(key, [item]);
    else if (matches.at(-1) !== item) matches.push(item);
  }
  const result = { entries, byCode, editions };
  indexed.set(choices, result);
  return result;
}

export function announcementForPrint(choices, id) {
  if (!/^\d{1,9}$/.test(id)) return null;
  return indexChoices(choices).byCode.get(numberKey(id)) ?? null;
}

export function findAnnounceCards(choices, query) {
  const { entries: rows, byCode, editions } = indexChoices(choices);
  const needle = normalize(query);
  if (!needle) return rows;
  if (/^\d+$/.test(needle)) {
    const exact = byCode.get(numberKey(needle));
    if (exact) return [exact];
  }
  const cid = /^cid\s*(\d+)$/.exec(needle);
  if (cid) return rows.filter(item => item.records.some(row => row.cid && row.cid === Number(cid[1])));
  const pid = /^pid\s*(\d+)$/.exec(needle);
  if (pid) return rows.filter(item => item.records.some(row => row.unnumbered.some(p => Number(p.pid) === Number(pid[1]))));
  const prints = editions.get(needle.replaceAll(' ', ''));
  if (prints) return prints.slice();
  // Preserve all homonyms and the existing alphabetical order within
  // each group. A tentative search must never submit a response itself.
  const terms = needle.split(' ');
  const exact = [], partial = [];
  for (const row of rows) {
    if (row.names.has(needle)) exact.push(row);
    else if (terms.every(term => row.text.includes(term) || row.code.includes(term))) partial.push(row);
  }
  return exact.concat(partial);
}

// Shared by the dock and its optional full-screen list. The tentative state
// is local to this prompt. Only the confirmation button submits a wire value.
export function createBoardAnnouncement({ parent, request, selection, cardImage, onStatus, onAnswer, onSelection }) {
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
  const entries = cards ? indexChoices(request.choices).entries : (multiple ? request.candidates : request.choices)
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
    search.placeholder = 'Nom, numéro, CID, PID ou édition';
    search.autocomplete = 'off';
    search.setAttribute('aria-label', 'Rechercher parmi les cartes autorisées par nom, numéro, CID, PID ou édition');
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
    if (cards) onSelection?.([...chosen]);
    const names = [...chosen].map(value => byValue.get(value).name).join(', ');
    onStatus(names ? (count > 1 ? chosen.size + '/' + count + ' · ' : 'Annonce · ') + names
      : cards ? results.length === 0 ? 'Aucune carte autorisée pour cette recherche.'
        : results.length + (results.length === 1 ? ' carte autorisée' : ' cartes autorisées')
        : count === 1 ? 'Choisissez une réponse.' : 'Choisissez ' + count + ' réponses.',
      cards && !names && !search.value);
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
        el.setAttribute('aria-label', name + ' · ' + (item.printed || item.code));
        const src = /^[1-9]\d{0,9}$/.test(item.artId) && cardImage?.(item.artId);
        if (src && !/\/(?:custom-card-back|native-unknown)\.png$/.test(src)) {
          const image = node('img', 'board-announce-image', null, el);
          image.alt = '';
          image.draggable = false;
          image.addEventListener('error', () => { image.hidden = true; }, { once: true });
          image.src = src;
        }
        const label = node('span', 'board-announce-name', name, el);
        node('small', 'board-announce-code', item.printed || item.code, label);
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
  // The chosen name remains tentative until the player confirms in the
  // dock. Reuse its exact number so a round trip through the list is stable.
  const pick = value => {
    const item = byValue.get(value);
    if (!cards || !item || !active(search)) return;
    const toggleOff = chosen.has(value);
    chosen.clear();
    if (!toggleOff) chosen.add(value);
    search.value = item.printed || item.code;
    results = [item];
    page = 0;
    render();
  };
  return { values, refresh, pick };
}

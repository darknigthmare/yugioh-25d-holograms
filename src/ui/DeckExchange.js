import { displayDeckCorrections } from './DeckCorrections.js';
import { deckSignature, displayDeckComparison } from './DeckComparison.js';
import { getDeckCopyIdentity } from '../core/CardNameRules.js';
import { getTcgSnapshotCopyIdentity } from '../core/tcg/TcgAdvancedFormat.js';
import { cardIdentity, identityResults, nativeArtworkId, normalizeCardSearch } from './CardIdentity.js';
import { validateCustomDeck } from './DeckBuilderRules.js';

const sections = ['mainDeck','extraDeck','sideDeck'];
const markers = ['#main','#extra','!side'];
const labels = ['Main','Extra','Side'];
export const YDK_MAX_BYTES = 65536;

// Keep file locations out of the Deck copied into a Duel or a saved preset.
const locations = new WeakMap();

function numberSuggestions(value) {
  // An unknown number is never interpreted as a CID. "7" is also a card title.
  if (value.length > 256) return [];
  const query = normalizeCardSearch(value);
  if (!query || (/^\d+$/.test(query) && value !== '7')) return [];
  const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(query);
  const print = query.replaceAll(' ', '').toUpperCase();
  const suggestions = [];
  for (const id of identityResults(value)) {
    const row = cardIdentity(id);
    // Catalogue search also returns partial matches and product names.
    // Offer only complete card titles, edition codes or explicit CIDs.
    if (!(cid && row.cid && row.cid === Number(cid[1])) &&
        !row.editions.some(code => code.replace('-', '') === print) &&
        ![row.fr,row.en,row.announced,row.masterDuel,row.aliasEn,row.ja,row.reading,row.aliasJa,row.aliasReading]
          .some(title => title && normalizeCardSearch(title) === query)) continue;
    const title = row.fr || row.announced || row.masterDuel || row.en;
    const name = row.passcode ? title : title + ' · identifiant du jeu';
    suggestions.push({ id, number:row.passcode || String(id), name });
  }
  return suggestions;
}

// Bound both the work on a malformed file and the number of controls rendered.
// A complete Deck has at most 60 Main, 15 Extra and 15 Side cards.
const limits = [60,15,15];
const maxProblems = limits.reduce((sum,n) => sum + n, 0);
function checkSize(source) {
  if (typeof source !== 'string' || source.length > YDK_MAX_BYTES || new TextEncoder().encode(source).length > YDK_MAX_BYTES) {
    throw new Error('Fichier YDK trop volumineux. Maximum 64 Kio.');
  }
}

export function parseDeckList(source, resolve) {
  checkSize(source);
  const result = {mainDeck:[],extraDeck:[],sideDeck:[]};
  const lines = {mainDeck:[],extraDeck:[],sideDeck:[]};
  const seen = new Set(), lookups = new Map(), problems = [];
  const counts = [0,0,0];
  let section = -1, truncated = false;
  for (const [index, raw] of source.split(/\r\n?|\n/).entries()) {
    const row = raw.trim();
    if (!row || /^#created by\b/i.test(row) || row.startsWith('//')) continue;
    if (problems.length === maxProblems) {
      truncated = true;
      break;
    }
    const marker = markers.indexOf(row.toLowerCase());
    const report = (reason, suggest = false) => {
      if (suggest && !lookups.has(row)) lookups.set(row, numberSuggestions(row));
      problems.push({lineNumber:index + 1, input:raw, reason, suggestions:suggest ? lookups.get(row) : []});
    };
    if (marker >= 0) {
      if (seen.has(marker) || marker < section || (marker && !seen.has(0))) {
        report('Sections YDK dans le mauvais ordre.');
        continue;
      }
      section = marker;
      seen.add(marker);
      continue;
    }
    if (section < 0) {
      report('La section #main est requise.');
      continue;
    }
    // A malformed card still takes a slot. Never propose a correction that
    // would silently create a 61st Main or 16th Extra/Side card.
    if (++counts[section] > limits[section]) {
      report('Trop de cartes dans le ' + labels[section] + ' Deck.');
      continue;
    }
    if (!/^\d{1,9}$/.test(row) || !Number(row)) {
      report('Un seul numéro de carte est attendu.',true);
      continue;
    }
    const card = resolve(nativeArtworkId(row));
    if (!card || !cardIdentity(card.id)) {
      report('Numéro ' + row + ' inconnu du catalogue.',true);
      continue;
    }
    result[sections[section]].push(card);
    lines[sections[section]].push(index + 1);
  }
  if (problems.length) {
    // The first error keeps the V25 contract for single-line callers.
    const {lineNumber, reason, suggestions} = problems[0];
    const choices = suggestions.map(s => s.name + ' (' + s.number + ')');
    const hint = choices.length ? ' ' + choices.join(' ou ') : '';
    throw Object.assign(new Error('Ligne ' + lineNumber + ' · ' + reason + hint),
      { lineNumber, suggestions, problems, truncated });
  }
  if (!result.mainDeck.length) throw new Error('Le Main Deck est vide.');
  locations.set(result, lines);
  return result;
}

// Preserve comments, original line endings and all unresolved rows. A single
// selection can disambiguate one line. A batch never chooses between numbers.
export function correctDeckLines(source, problems, selection) {
  checkSize(source);
  const parts = source.split(/(\r\n?|\n)/);
  for (const {lineNumber, input, suggestions} of problems) {
    const index = (lineNumber - 1) * 2;
    if (selection ? lineNumber !== selection.lineNumber : suggestions.length !== 1) continue;
    const match = selection ? suggestions.find(s => s.number === selection.number) : suggestions[0];
    if (!match) continue;
    if (parts[index] !== input) throw new Error('La liste a changé. Vérifiez-la à nouveau.');
    parts[index] = match.number;
  }
  const corrected = parts.join('');
  checkSize(corrected);
  return corrected;
}

export function deckText(deck) {
  const lines = ['#created by Duel 2.5D'];
  for (const [i,section] of sections.entries()) {
    lines.push(markers[i]);
    const cards = deck[section] ?? [];
    if (cards.length > limits[i]) throw new Error('Trop de cartes dans le ' + labels[i] + ' Deck.');
    for (const card of cards) {
      const row = cardIdentity(card?.id);
      if (!row) throw new Error('Numéro non vérifié dans le ' + labels[i] + ' Deck.');
      lines.push(String(Number(row.passcode || card.id)));
    }
  }
  return lines.join('\r\n') + '\r\n';
}

export function deckReview(deck, mode, options) {
  const validation = validateCustomDeck(deck, mode, options);
  const sizes = sections.map((section,i) => labels[i] + ' ' + deck[section].length).join(' · ');
  const lines = locations.get(deck);
  const sectionMessages = {
    INVALID_MAIN_CARD:'Cette carte va dans l’Extra Deck.',
    INVALID_EXTRA_CARD:'Cette carte va dans le Main Deck.',
    INVALID_MAIN_SIZE:'Le Main Deck doit contenir 40 à 60 cartes.',
    UNSUPPORTED_NATIVE_CARD:'Carte indisponible dans cette section.',
    UNSUPPORTED_STRICT_CARD:'Carte indisponible en mode strict.'
  };
  // A wrong section can also trigger a generic "unsupported" issue on the
  // same line. Keep the more useful message that gives the correct section.
  const misplaced = new Set(validation.issues
    .filter(issue => issue.code === 'INVALID_MAIN_CARD' || issue.code === 'INVALID_EXTRA_CARD')
    .map(issue => issue.section + ':' + issue.index));
  const issues = validation.issues.filter(issue => {
    const unsupported = issue.code === 'UNSUPPORTED_NATIVE_CARD' || issue.code === 'UNSUPPORTED_STRICT_CARD';
    return !unsupported || !misplaced.has(issue.section + ':' + issue.index);
  }).map(issue => {
    if (issue.code === 'COPY_LIMIT_EXCEEDED') {
      const info = cardIdentity(issue.cardId);
      const identity = options?.getCopyIdentity ?? (mode === 'sandbox' ? getDeckCopyIdentity : getTcgSnapshotCopyIdentity);
      const copies = lines ? sections.flatMap(section => deck[section].flatMap((card,i) =>
        Number(identity(card)) === Number(issue.cardId) ? [lines[section][i]] : [])) : [];
      const location = copies.length ? (copies.length === 1 ? 'Ligne ' : 'Lignes ') + copies.join(', ') + ' · ' : '';
      return location + (info?.fr || info?.en || issue.cardId) + ' · ' + (issue.allowed === 0 ? 'interdite' :
        issue.found + ' exemplaires sur ' + issue.allowed + ' autorisé' + (issue.allowed > 1 ? 's' : ''));
    }
    const card = deck[issue.section]?.[issue.index];
    const row = card && cardIdentity(card.id);
    const line = lines?.[issue.section]?.[issue.index];
    return [line && 'Ligne ' + line, row?.fr || row?.en, sectionMessages[issue.code] || issue.message || validation.message]
      .filter(Boolean).join(' · ');
  });
  return { valid: validation.valid, sizes, issues:[...new Set(issues)] };
}

export function bindDeckExchange(root, {ready, resolve, read, replace, context, stored = () => null}) {
  const at = id => root.querySelector('#ydk-' + id);
  const status = at('status'), field = at('text');
  const suggestions = at('suggestions'), panel = at('preview'), comparison = at('comparison');
  const tools = at('tools'), undo = at('undo');
  const history = [];
  let preview, change = 0;
  const message = (text, problems=[]) => {
    status.textContent = text;
    at('issues').replaceChildren(...problems.map(reason=>{
      const li = root.ownerDocument.createElement('li');
      li.textContent = reason;
      return li;
    }));
  };
  function reset(keepHistory = false) {
    if (!keepHistory) history.length = 0;
    tools.hidden = true;
    for (const id of ['batch','confirm','back','undo']) {
      at(id).hidden = true;
      at(id).onclick = null;
    }
    change++;
    preview = null;
    panel.hidden = suggestions.hidden = at('apply').hidden = true;
    comparison.replaceChildren();
    suggestions.replaceChildren();
    field.removeAttribute('aria-invalid');
    message('');
  }
  // Catalogue loading can hydrate metadata without changing a single ID.
  // Compare just the ordered identities, the game mode and the saved value.
  const snapshot = () => ({ mode: context().mode, current: deckSignature(read()), stored: stored() });
  function unchanged(saved) {
    const now = snapshot();
    if (now.stored !== saved.stored && now.current === saved.current) {
      message('Le Deck enregistré a changé dans un autre onglet. Rechargez la page pour le consulter.');
      return false;
    }
    if (saved.mode !== now.mode || saved.current !== now.current) {
      message('Le Deck ou le mode a changé. Vérifiez à nouveau la liste.');
      return false;
    }
    return true;
  }
  function draftCurrent(ticket, text, before) {
    if (ticket !== change) return false;
    if (field.value === text && unchanged(before)) return true;
    const warning = field.value !== text ? 'La liste a changé. Vérifiez-la à nouveau.' : status.textContent;
    reset();
    message(warning);
    at('check').focus();
    return false;
  }
  function showProblem(error) {
    if (!error.problems) {
      message(error.message || 'Impossible de vérifier le Deck.');
      return;
    }
    const text = field.value, ticket = change, before = snapshot();
    const current = () => draftCurrent(ticket, text, before);
    const correct = selection => {
      let next;
      try {
        next = correctDeckLines(text, error.problems, selection);
      } catch (e) {
        message(e.message);
        return;
      }
      if (next === text) return;
      history.push({before,text,next});
      field.value = next;
      return check();
    };
    displayDeckCorrections(root, error, { message,current,correct });
  }
  function showUndo() {
    const entry = history.at(-1);
    if (!entry || entry.next !== field.value) return;
    tools.hidden = undo.hidden = false;
    const ticket = change;
    undo.onclick = () => {
      if (entry !== history.at(-1) || !draftCurrent(ticket, entry.next, entry.before)) return;
      history.pop();
      field.value = entry.text;
      return check();
    };
  }
  function review() {
    const {mode, options} = context();
    const deck = parseDeckList(field.value,resolve);
    const result = deckReview(deck,mode,options);
    const lines = [result.sizes, mode === 'strict' ? 'TCG Advanced' : mode === 'native' ? 'Duel libre' : 'Sandbox',
      result.valid ? 'Deck valide' : 'Import refusé'];
    message(lines.join(' · '),result.issues);
    return result.valid ? deck : null;
  }
  async function check(file) {
    reset(!file && history.at(-1)?.next === field.value);
    const ticket = change;
    message('Vérification du Deck…');
    try {
      const before = snapshot(), original = field.value;
      const previous = history.at(-1)?.before;
      if (previous && (previous.mode !== before.mode || previous.current !== before.current || previous.stored !== before.stored)) {
        history.length = 0;
      }
      if (file && file.size > YDK_MAX_BYTES) throw new Error('Fichier trop volumineux. Maximum 64 Kio.');
      const [text] = await Promise.all([file ? file.text() : original,ready()]);
      if (ticket !== change) return;
      if (field.value !== original || !unchanged(before)) return;
      field.value = text;
      field.scrollTop = 0;
      showUndo();
      const deck = review();
      if (!deck) return;
      displayDeckComparison(comparison, read(), deck);
      preview = {...before, text:field.value, next:deckSignature(deck)};
      panel.hidden = at('apply').hidden = false;
      at('heading').focus();
    } catch (e) { if (ticket === change) showProblem(e); }
  }
  field.oninput = () => reset();
  root.addEventListener('keydown', event => {
    if (event.isComposing) return;
    // Holding Enter to open the batch must not also confirm it.
    if (event.repeat && event.key === 'Enter' && (event.target !== field || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && !at('back').hidden) {
      event.preventDefault();
      event.stopPropagation();
      at('back').click();
    } else if (event.target === field && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      check();
    }
  });
  at('open').onclick = () => at('file').click();
  at('file').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) return check(file);
  };
  at('check').onclick = () => check();
  at('cancel').onclick = () => {
    reset();
    message('Import annulé. Votre Deck est inchangé.');
    at('check').focus();
  };
  at('apply').onclick = () => {
    const saved = preview;
    reset();
    at('check').focus();
    try {
      if (!saved || saved.text !== field.value) {
        message('Vérifiez à nouveau la liste.');
        return;
      }
      if (!unchanged(saved)) return;
      const deck = review();
      if (!deck) return;
      if (deckSignature(deck) !== saved.next) {
        message('Le catalogue a changé. Vérifiez à nouveau la liste.');
        return;
      }
      const persisted = replace(deck);
      field.value = '';
      message(persisted ? 'Deck importé et enregistré sur cet appareil.' : 'Deck importé pour cette session. Stockage indisponible.');
    } catch (error) { showProblem(error); }
  };
  at('export').onclick = () => {
    reset();
    try {
      const deck = read();
      if (!deck.mainDeck.length) throw new Error('Ajoutez au moins une carte au Main Deck.');
      const content = deckText(deck);
      const link = root.ownerDocument.createElement('a');
      link.href = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
      link.download = 'mon-deck.ydk';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      message('Liste exportée. Les trois sections sont conservées.');
    } catch (e) { message(e.message); }
  };
  root.addEventListener('toggle', () => { if (!root.open) reset(); });
}

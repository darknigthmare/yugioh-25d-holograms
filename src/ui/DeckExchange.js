import { cardIdentity, nativeArtworkId } from './CardIdentity.js';
import { validateCustomDeck } from './DeckBuilderRules.js';

const sections = ['mainDeck','extraDeck','sideDeck'];
const markers = ['#main','#extra','!side'];
const labels = ['Main','Extra','Side'];
export const YDK_MAX_BYTES = 65536;

export function parseDeckList(source, resolve) {
  if (typeof source !== 'string' || source.length > YDK_MAX_BYTES) throw new Error('Fichier YDK trop volumineux.');
  const result = {mainDeck:[],extraDeck:[],sideDeck:[]};
  const seen = new Set();
  let section = -1;
  for (const [index, raw] of source.split(/\r\n?|\n/).entries()) {
    const row = raw.trim();
    if (!row || /^#created by\b/i.test(row) || row.startsWith('//')) continue;
    const marker = markers.indexOf(row.toLowerCase());
    const fail = reason => { throw new Error('Ligne ' + (index + 1) + ' · ' + reason); };
    if (marker >= 0) {
      if (seen.has(marker) || marker < section || (marker && !seen.has(0))) fail('Sections YDK dans le mauvais ordre.');
      section = marker;
      seen.add(marker);
      continue;
    }
    if (section < 0) fail('La section #main est requise.');
    if (!/^\d{1,9}$/.test(row) || !Number(row)) fail('Un seul numéro de carte est attendu.');
    const card = resolve(nativeArtworkId(row));
    if (!card || !cardIdentity(card.id)) fail('Numéro ' + row + ' inconnu du catalogue.');
    const cards = result[sections[section]];
    cards.push(card);
    if (cards.length > (section ? 15 : 60)) fail('Trop de cartes dans le ' + labels[section] + ' Deck.');
  }
  if (!result.mainDeck.length) throw new Error('Le Main Deck est vide.');
  return result;
}

export function deckText(deck) {
  const lines = ['#created by Duel 2.5D'];
  for (const [i,section] of sections.entries()) {
    lines.push(markers[i]);
    for (const card of deck[section] ?? []) {
      const row = cardIdentity(card.id);
      if (!row) throw new Error('Numéro non vérifié dans le ' + labels[i] + ' Deck.');
      lines.push(String(Number(row.passcode || card.id)));
    }
  }
  return lines.join('\r\n') + '\r\n';
}

export function deckReview(deck, mode, options) {
  const validation = validateCustomDeck(deck, mode, options);
  const sizes = sections.map((section,i) => labels[i] + ' ' + deck[section].length).join(' · ');
  const issues = validation.issues.map(issue => {
    if (issue.code === 'COPY_LIMIT_EXCEEDED') {
      const info = cardIdentity(issue.cardId);
      return (info?.fr || info?.en || issue.cardId) + ' · ' + (issue.allowed === 0 ? 'interdite' :
        issue.found + ' exemplaires sur ' + issue.allowed + ' autorisé' + (issue.allowed > 1 ? 's' : ''));
    }
    const card = deck[issue.section]?.[issue.index];
    const row = card && cardIdentity(card.id);
    return [row?.fr || row?.en,issue.message || validation.message].filter(Boolean).join(' · ');
  });
  return { valid: validation.valid, sizes, issues:[...new Set(issues)] };
}

export function bindDeckExchange(root, {ready, resolve, read, replace, context}) {
  const at = id => root.querySelector('#ydk-' + id);
  const status = at('status'), field = at('text');
  let preview, change = 0;
  const message = (text, problems=[]) => {
    status.textContent = text;
    at('issues').replaceChildren(...problems.map(reason=>{
      const li = document.createElement('li');
      li.textContent = reason;
      return li;
    }));
  };
  function reset() {
    change++;
    preview = null;
    at('apply').hidden = true;
    message('');
  }
  function review() {
    const {mode, options} = context();
    const deck = parseDeckList(field.value,resolve);
    const result = deckReview(deck,mode,options);
    const lines = [result.sizes, mode === 'strict' ? 'TCG Advanced' : mode === 'native' ? 'Duel libre' : 'Sandbox',
      result.valid ? 'Deck valide' : 'Import refusé'];
    message(lines.join(' · '),result.issues);
    if (result.valid) {
      preview = {mode, text:field.value, current:JSON.stringify(read())};
      at('apply').hidden = false;
    }
    return deck;
  }
  async function check(file) {
    reset();
    const ticket = change;
    message('Vérification du Deck…');
    try {
      if (file && file.size > YDK_MAX_BYTES) throw new Error('Fichier trop volumineux. Maximum 64 Kio.');
      const [text] = await Promise.all([file ? file.text() : field.value,ready()]);
      if (ticket !== change) return;
      field.value = text;
      field.scrollTop = 0;
      review();
    } catch (e) { if (ticket === change) message(e.message || 'Impossible de vérifier le Deck.'); }
  }
  field.oninput = reset;
  at('open').onclick = () => at('file').click();
  at('file').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) check(file);
  };
  at('check').onclick = () => check();
  at('apply').onclick = () => {
    const saved = preview;
    reset();
    if (!saved || saved.text !== field.value || saved.mode !== context().mode || saved.current !== JSON.stringify(read())) {
      message('Le Deck ou le mode a changé. Vérifiez à nouveau la liste.');
      return;
    }
    const deck = review();
    if (!preview) return;
    reset();
    const stored = replace(deck);
    field.value = '';
    message(stored ? 'Deck importé et enregistré sur cet appareil.' : 'Deck importé pour cette session. Stockage indisponible.');
  };
  at('export').onclick = () => {
    reset();
    try {
      const deck = read();
      if (!deck.mainDeck.length) throw new Error('Ajoutez au moins une carte au Main Deck.');
      const content = deckText(deck);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
      link.download = 'mon-deck.ydk';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      message('Liste exportée. Les trois sections sont conservées.');
    } catch (e) { message(e.message); }
  };
  root.addEventListener('toggle', () => { if (!root.open) reset(); });
}

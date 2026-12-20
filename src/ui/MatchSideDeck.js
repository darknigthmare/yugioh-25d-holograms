import { cardIdentity, cardReference, normalizeCardSearch } from './CardIdentity.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { mountArtwork } from './LocalArtwork.js';

// Search only the Duelist's own draft. The same code may occupy multiple
// slots. Keep every slot in place so the editor always acts on that copy.
export function sideCardEntry(card) {
  const identity = cardIdentity(card.id);
  const names = [identity?.fr, identity?.en, card.name, card.name_en, identity?.masterDuel,
    identity?.announced, identity?.aliasEn, identity?.ja, identity?.reading,
    identity?.aliasJa, identity?.aliasReading].filter(Boolean);
  const codes = [card.id, identity?.passcode].filter(Boolean).map(Number);
  const labels = names.map(normalizeCardSearch);
  const editions = identity?.editions.map(code => code.replace('-', '').toLowerCase()) || [];
  const matches = text => {
    const query = normalizeCardSearch(text);
    if (!query) return true;
    const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(query);
    if (cid) return identity?.cid === Number(cid[1]);
    const pid = /^pid\s*[:#]?\s*(\d+)$/.exec(query);
    if (pid) return Boolean(identity?.unnumbered.some(row => Number(row.pid) === Number(pid[1])));
    if (/^\d+$/.test(query)) return labels.includes(query) || codes.includes(Number(query));
    return labels.some(label => label.includes(query)) || editions.includes(query.replaceAll(' ', ''));
  };
  const rating = card.linkRating ? 'Lien ' + card.linkRating : card.rank ? 'Rang ' + card.rank
    : card.level ? 'Niveau ' + card.level : '';
  const points = value => Number.isInteger(value) && value >= 0 ? value : '?';
  const stats = card.card_type === 'monster'
    ? [rating, 'ATK ' + points(card.atk), !card.linkRating && !/Link/i.test(card.type) && 'DEF ' + points(card.def)]
    : [card.card_type === 'spell' ? 'Magie' : 'Piège', card.race];
  return { matches, name: names[0], stats: stats.filter(Boolean).join(' · '),
    number: identity?.passcode ? 'Nº ' + identity.passcode : 'ID ' + card.id,
    reference: cardReference(card), description: card.rulesText || card.desc || '' };
}

// The controls live only for this render. Selecting an exchange partner
// starts a fresh search without carrying a filter into the next Duel.
export function renderSideTools(doc, editor, draft, selected, clearSelection) {
  const element = (tag, className, text) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const tools = element('section', 'side-tools');
  tools.setAttribute('aria-label', 'Recherche et inspection de votre Deck');
  const search = element('input', 'side-search');
  search.type = 'search';
  search.maxLength = 100;
  search.autocomplete = 'off';
  search.placeholder = 'Nom, n°, CID, PID ou édition';
  search.setAttribute('aria-label', 'Rechercher dans votre Main, Extra et Side Deck par nom français, anglais ou japonais, lecture, numéro, CID, PID ou édition');
  const count = element('span', 'side-result');
  count.setAttribute('role','status');
  const reset = element('button', 'side-clear', 'Effacer');
  reset.type = 'button';
  reset.hidden = true;
  tools.append(search, reset, count);
  let jump;
  const only = element('input');
  only.type = 'checkbox';
  if (selected) {
    const card = draft[selected.section][selected.index];
    const entry = sideCardEntry(card);
    const label = element('label', 'side-only');
    label.append(only, element('span', '', 'Échanges compatibles'));
    const preview = element('div', 'side-preview');
    const art = element('div', 'side-art');
    const path = getLocalCardImagePath(card.id,'small');
    if (path) {
      const image = element('img');
      image.alt = '';
      image.src = path;
      art.appendChild(image);
      preview.appendChild(art);
    } else if (mountArtwork(art, card.id, { crop: false })) preview.appendChild(art);
    const body = element('div', 'side-details');
    const title = element('strong','', entry.name);
    const origin = {mainDeck:'Main',extraDeck:'Extra',sideDeck:'Side'}[selected.section];
    body.append(title, element('span','',origin + ' · ' + entry.number + ' · ' + entry.stats));
    if (entry.description) {
      const details = element('details');
      details.append(element('summary', '', 'Texte de la carte'), element('p','',entry.description));
      body.appendChild(details);
    }
    const actions = element('div','side-preview-actions');
    jump = element('button','side-target');
    jump.type = 'button';
    jump.addEventListener('click', () => {
      const target = editor.querySelector('.side-deck-card.compatible:not([hidden])');
      target?.focus({preventScroll: true});
      target?.scrollIntoView({block:'center'});
    });
    const cancel = element('button','','Annuler');
    cancel.type = 'button';
    cancel.addEventListener('click', () => clearSelection(cancel));
    actions.append(jump, cancel);
    if (entry.reference) {
      const link = element('a','',entry.reference.provider + ' ↗');
      link.href = entry.reference.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.appendChild(link);
    }
    preview.append(body, actions);
    tools.append(label, preview);
  }
  editor.appendChild(tools);
  const rows = [];
  function filter() {
    let total = 0, compatible = 0;
    for (const {button, entry} of rows) {
      const valid = button.classList.contains('compatible');
      button.hidden = (only.checked && !valid) || !entry.matches(search.value);
      if (!button.hidden) {
        total++;
        if (valid) compatible++;
      }
    }
    reset.hidden = !search.value;
    count.textContent = total ? total + ' / ' + rows.length + ' cartes' : 'Aucune carte trouvée';
    if (selected) {
      jump.textContent = compatible ? 'Voir (' + compatible + ')' : 'Aucun choix';
      jump.setAttribute('aria-label', 'Rejoindre les échanges compatibles (' + compatible + ')');
      jump.disabled = !compatible;
    }
  }
  search.addEventListener('input', filter);
  only.addEventListener('change', filter);
  reset.addEventListener('click', () => {
    search.value = '';
    filter();
    search.focus();
  });
  return { add(button, card) { rows.push({button, entry:sideCardEntry(card)}); }, filter };
}

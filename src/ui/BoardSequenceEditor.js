import { publicCounterLabel } from './PublicCardAttachments.js';

// The native adapter also supports one question per source. Only the very
// first prompt offers a simultaneous response, in the original wire domain.
export function boardSequenceRequest(request) {
  if (request?.boardSequence || request?.sequence || request?.side !== 'player') return request;
  const { nativeKind, sort, counter, choices } = request;
  if (nativeKind === 'SELECT_COUNTER' && counter?.index === 0 && Array.isArray(counter.sources) && counter.sources.length) {
    return { ...request, boardSequence: 'counters', multiple: true, required: true,
      candidates: counter.sources, choices: undefined,
      description: `${publicCounterLabel(counter.type)} · Touchez les cartes ou réglez les quantités à retirer.` };
  }
  if (['SORT_CARD', 'SORT_CHAIN'].includes(nativeKind) && sort?.index === 0
    && Array.isArray(choices) && choices.length === sort.total && sort.total > 0) {
    const costs = nativeKind === 'SORT_CHAIN';
    return { ...request, boardSequence: 'order', multiple: true, required: true,
      candidates: choices.map(option => ({ ...option, uid: String(option.value) })), choices: undefined,
      description: costs ? 'Touchez les coûts dans leur ordre de paiement avant l’attaque.'
        : 'Sélectionnez les cartes dans l’ordre voulu. Touchez à nouveau une carte pour la retirer du classement.' };
  }
  return request;
}

// An editor only owns tentative amounts or click order. It never spends a
// counter, moves a card, or maps destinations back to native response ranks.
export function createSequenceEditor({ parent, request, selection = [], listOptions, onChange, onEdit, onAnswer }) {
  const doc = parent.ownerDocument;
  const node = (tag, className, label, host = parent) => {
    const element = doc.createElement(tag);
    element.className = className;
    if (label != null) element.textContent = label;
    host.appendChild(element);
    return element;
  };
  const active = control => parent.isConnected !== false && parent.contains(control);
  const button = (className, label, action, host) => {
    const el = node('button', 'btn ' + className, label, host);
    el.type = 'button';
    el.addEventListener('click', event => {
      event.stopPropagation();
      if (!el.disabled && active(el)) action(el);
    });
    return el;
  };
  const { candidates, counter, sort } = request;
  const paying = request.boardSequence === 'counters';
  const total = paying ? counter.total : sort.total;
  const byId = new Map(candidates.map(option => [String(option.uid), option]));
  const ordered = [];
  const amounts = [];
  const rows = [];
  const choices = [];
  const values = () => paying ? amounts.slice() : ordered.slice();
  let summary, undo, confirm, keep;
  const sum = () => amounts.reduce((acc, value) => acc + value, 0);
  const room = index => Math.min(candidates[index].count, total - sum() + amounts[index]);
  const amountFor = raw => paying ? amounts[Number(raw)] : ordered.indexOf(Number(raw)) + 1;
  const refresh = () => {
    const count = paying ? sum() : ordered.length;
    if (paying) {
      rows.forEach(({ minus, plus, input }, i) => {
        minus.disabled = amounts[i] === 0;
        plus.disabled = amounts[i] >= room(i);
        input.max = String(room(i));
      });
    } else {
      undo.disabled = !ordered.length;
      summary.replaceChildren();
      for (const value of ordered) {
        const item = byId.get(String(value));
        node('li', 'board-order-entry', item.name || item.label, summary);
      }
      summary.hidden = ordered.length === 0;
      summary.scrollTop = summary.scrollHeight;
      for (const { el, value } of choices) {
        const rank = amountFor(value);
        el.setAttribute('aria-pressed', String(rank > 0));
        if (rank) el.setAttribute('data-decision-order', String(rank));
        else el.removeAttribute('data-decision-order');
      }
      if (keep) keep.disabled = count > 0;
    }
    const invalid = paying && rows.some(({ input }) => input.getAttribute('aria-invalid') === 'true');
    confirm.disabled = invalid || count !== total || (!paying && total > 128);
    confirm.textContent = `CONFIRMER (${count}/${total})`;
    const status = invalid ? 'Corrigez les quantités indiquées.'
      : paying ? `Retrait · ${count} sur ${total}` : `Ordre · ${count} sur ${total}`;
    onChange({ status, values: values(), amountFor });
  };
  // Redrawing a prompt must not overwrite an existing checkpoint.
  const edited = () => { refresh(); onEdit?.(values()); };
  const setAmount = (index, value) => {
    const { input } = rows[index];
    const valid = Number.isInteger(value) && value >= 0 && value <= room(index);
    if (valid) {
      amounts[index] = value;
      input.value = String(value);
    }
    input.setAttribute('aria-invalid', String(!valid));
    if (valid) edited();
    else refresh();
  };
  const pick = raw => {
    if (!byId.has(String(raw)) || (!paying && total > 128)) return;
    const value = Number(raw);
    if (paying) {
      if (amounts[value] < room(value)) setAmount(value, amounts[value] + 1);
      return;
    }
    const index = ordered.indexOf(value);
    if (index < 0) ordered.push(value);
    else ordered.splice(index, 1);
    edited();
  };
  if (paying) {
    const grid = node('div', 'board-counter-grid');
    candidates.forEach((source, index) => {
      const amount = selection[index];
      amounts.push(Number.isInteger(amount) && amount >= 0 && amount <= Math.min(source.count, total - sum()) ? amount : 0);
      const row = node('div', 'board-counter-row', null, grid);
      const label = `${source.label} · ×${source.available ?? source.count}`;
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', label);
      node('span', 'board-counter-source', label, row);
      const minus = button('board-counter-minus', '−', () => setAmount(index, amounts[index] - 1), row);
      minus.setAttribute('aria-label', 'Diminuer le retrait sur ' + source.label);
      const input = node('input', 'board-counter-input', null, row);
      input.setAttribute('aria-label', 'Quantité à retirer sur ' + source.label);
      input.type = 'number';
      input.inputMode = 'numeric';
      input.min = '0';
      input.step = '1';
      input.value = String(amounts[index]);
      input.addEventListener('input', () => {
        if (active(input)) setAmount(index, /^\d+$/.test(input.value) ? Number(input.value) : NaN);
      });
      input.addEventListener('blur', () => {
        if (active(input) && input.getAttribute('aria-invalid') === 'true') setAmount(index, amounts[index]);
      });
      const plus = button('board-counter-plus', '+', () => setAmount(index, amounts[index] + 1), row);
      plus.setAttribute('aria-label', 'Augmenter le retrait sur ' + source.label);
      rows.push({ input, minus, plus });
    });
  } else {
    for (const value of selection) {
      if (Number.isInteger(value) && byId.has(String(value)) && !ordered.includes(value)) ordered.push(value);
    }
    if (listOptions) {
      const list = node('div', 'board-order-list');
      for (const option of listOptions) {
        const el = button('decision-card-option', option.label, () => pick(option.value), list);
        choices.push({ el, value: option.value });
      }
    }
    summary = node('ol', 'board-order-preview');
    summary.setAttribute('aria-label', 'Ordre choisi');
    undo = button('board-order-undo', 'RETIRER LE DERNIER', () => { ordered.pop(); edited(); });
    if (sort.canKeepOrder) keep = button('board-order-keep', 'GARDER L’ORDRE INITIAL', el => onAnswer(el, null));
  }
  confirm = button('board-decision-confirm', 'CONFIRMER', el => onAnswer(el, values()));
  refresh();
  return { pick, values, refresh };
}

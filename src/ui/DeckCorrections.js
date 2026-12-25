// The proposed choices act only on the draft. The caller owns validation,
// undo, asynchronous read protection and confirmation of Deck replacement.
export function displayDeckCorrections(root, error, { message, current, correct }) {
  const at = id => root.querySelector('#ydk-' + id);
  const field = at('text'), list = at('suggestions'), batch = at('batch');
  const confirm = at('confirm'), back = at('back');
  const {problems, truncated} = error;
  const lines = field.value.split('\n');
  const offsets = [0];
  for (const line of lines) offsets.push(offsets.at(-1) + line.length + 1);
  function select(lineNumber, focus) {
    const start = offsets[lineNumber - 1];
    if (focus) field.focus();
    field.setSelectionRange(start, start + lines[lineNumber - 1].length);
  }

  const count = problems.filter(p => p.suggestions.length === 1).length;
  const grouped = count >= 2 && !truncated;
  const summary = truncated
    ? 'Vérification interrompue après ' + problems.length + ' erreurs. Corrigez la liste puis relancez la vérification.'
    : problems.length === 1 ? error.message
      : problems.length + ' lignes à corriger.' + (grouped ? ' ' + count + ' ont une seule correspondance.' : '');
  const rows = [];
  let firstAction;
  field.setAttribute('aria-invalid', 'true');
  select(problems[0].lineNumber, false);
  for (const {lineNumber, reason, suggestions} of problems) {
    const row = root.ownerDocument.createElement('div');
    row.className = 'ydk-problem';
    row.dataset.line = lineNumber;
    const label = root.ownerDocument.createElement('p');
    label.className = 'ydk-reason';
    const value = lines[lineNumber - 1].trim();
    label.textContent = 'Ligne ' + lineNumber + ' · ' + (value.length > 80 ? value.slice(0,77) + '…' : value) + ' · ' + reason;
    row.append(label);
    const action = (kind, title, handler) => {
      const button = root.ownerDocument.createElement('button');
      button.type = 'button';
      button.className = 'btn ydk-' + kind;
      button.dataset.line = lineNumber;
      button.textContent = title;
      button.onclick = () => { if (current()) return handler(); };
      row.append(button);
      firstAction ??= button;
      return button;
    };
    if (problems.length > 1) {
      action('select', 'Aller à la ligne ' + lineNumber, () => select(lineNumber,true));
    }
    for (const {number, name} of suggestions) {
      const button = action('fix', 'Ligne ' + lineNumber + ' · Utiliser ' + number + ' · ' + name,
        () => correct({lineNumber,number}));
      button.dataset.number = number;
    }
    if (suggestions.length === 1) rows.push({row,label,description:label.textContent});
    list.append(row);
  }
  list.hidden = false;
  list.scrollTop = 0;
  message(summary);
  if (!grouped) {
    (firstAction ?? field).focus();
    return;
  }

  at('tools').hidden = batch.hidden = false;
  batch.textContent = 'Examiner les ' + count + ' corrections';
  confirm.textContent = 'Confirmer les ' + count + ' corrections';
  const stage = active => {
    if (!current()) return;
    confirm.hidden = back.hidden = !active;
    batch.hidden = active;
    for (const {row,label,description} of rows) {
      row.classList.toggle('ydk-pending',active);
      label.textContent = active ? 'Sélectionnée · ' + description : description;
    }
    message(active ? count + ' lignes ont une seule correspondance. Confirmez pour y inscrire les numéros proposés. Les autres lignes resteront inchangées.' : summary);
    (active ? confirm : batch).focus();
  };
  batch.onclick = () => stage(true);
  back.onclick = () => stage(false);
  confirm.onclick = () => { if (!confirm.hidden && current()) return correct(); };
  batch.focus();
}

// Reuse the already loaded scan. Its physical finish can differ from the
// selected proxy. This toggle is local to the inspector and never equips it.
export function bindScanToggle(button, sample, name) {
  const foil = sample.querySelector('.foil-card');
  const scan = foil?.querySelector('.foil-scan');
  if (!scan) return false;
  const label = foil.getAttribute('aria-label');
  const showScan = enabled => {
    sample.classList.toggle('se-scan-only',enabled);
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent = enabled ? 'Voir le proxy' : 'Voir le scan';
    foil.setAttribute('aria-label',enabled ? name + ' · Scan sans effet ajouté' : label);
  };
  showScan(false);
  button.addEventListener('click', () => showScan(button.getAttribute('aria-pressed') !== 'true'));
  scan.addEventListener('error', () => {
    showScan(false);
    button.remove();
  }, {once:true});
  return true;
}

import './ArtworkLibrary.css';
import { artworkVariants } from './ArtworkVariants.js';
import { artworkCatalogue, sourceOf, normalizeSearch, missingCsv, officialSearch, importArtwork, removeArtwork, refreshArtwork } from './ArtworkStorage.js';
import { artworkInfo } from './LocalArtwork.js';
import { createCardPrint } from './CardPrint.js';

const quantity = (n,one,many) => fmt(n) + ' ' + (n === 1 ? one : many);
const fmt = value => value.toLocaleString('fr-FR');
const labels = { front:'Carte complète',bundled:'Illustration incluse',personal:'Import personnel',missing:'Proxy' };
const families = { monster:'Monstre', spell:'Magie', trap:'Piège' };
const PAGE = 12;
const layout = `
  <div class="al-wrap">
    <header class="al-head">
      <div><small>COLLECTION  /  CATALOGUE</small><h2 id="al-title">Illustrations</h2></div>
      <button id="al-close" type="button">Retour au menu</button>
    </header>
    <div class="al-total"><strong id="al-ratio"></strong><span id="al-counts"></span>
      <button id="al-export">Exporter les manquantes</button>
    </div>
    <details class="al-load">
      <summary>Importer des images sur cet appareil</summary>
      <p>Choisissez vos scans ou illustrations en JPG, PNG ou WebP. Nommez chaque fichier par numéro de carte, par exemple 483.jpg ou 00000483.jpg. Le numéro est contrôlé, le dessin reste à vérifier. Les images déjà disponibles sont conservées.</p>
      <p>De 128 à 6 000 pixels par côté, 16 Mpx et 12 Mio maximum par image. Le stockage dépend de l’espace du navigateur. Les fichiers restent dans ce profil et peuvent être effacés avec les données du site.</p>
      <div class="al-import">
        <select id="al-kind" aria-label="Format de l’import"><option value="auto">Détection automatique</option><option value="scan">Cartes entières</option><option value="art">Illustrations seules</option></select>
        <input hidden multiple id="al-files" type="file" accept=".jpeg,.jpg,.webp,.png">
        <input hidden multiple id="al-folder" type="file" webkitdirectory>
        <button id="al-select">Choisir les fichiers</button><button id="al-directory">Choisir un dossier</button>
        <button hidden id="al-cancel">Arrêter</button>
      </div>
    </details>
    <div id="al-info" role="status"></div>
    <div class="al-filters">
      <input id="al-search" aria-label="Nom ou numéro de carte" type="search" placeholder="Nom ou numéro" autocomplete="off">
      <select id="al-filter" aria-label="Source des images">
        <option value="local">Images disponibles</option><option value="all">Toutes les cartes</option>
        <option value="variants">Avec variantes</option><option value="front">Cartes complètes</option><option value="bundled">Illustrations seules</option>
        <option value="personal">Mes imports</option><option value="missing">Images manquantes</option>
      </select>
      <select id="al-family" aria-label="Type de carte"><option value="all">Tous les types</option><option value="monster">Monstres</option><option value="spell">Magies</option><option value="trap">Pièges</option></select>
      <select id="al-scope" aria-label="Sélection"><option value="all">Catalogue complet</option><option value="tcg">Jouables en TCG</option><option value="deck">Mon Deck</option></select>
    </div>
    <div class="al-split">
      <section>
        <div class="al-pages"><span id="al-results" aria-live="polite"></span>
          <button id="al-prev" aria-label="Page précédente">←</button><button id="al-next" aria-label="Page suivante">→</button>
        </div>
        <div id="al-grid" aria-label="Cartes"></div>
      </section>
      <section class="al-view">
        <div id="al-detail">
          <div id="al-preview"></div>
          <div class="al-meta">
            <small id="al-code"></small><h3 id="al-name"></h3><span id="al-origin"></span>
            <div id="al-variants" hidden>
              <label for="al-version">Illustration affichée</label>
              <select id="al-version"></select>
            </div>
            <p id="al-rule"></p><button id="al-add">Ajouter au Deck</button>
            <a id="al-link" target="_blank" rel="noopener noreferrer">Rechercher chez Konami ↗</a>
            <button hidden id="al-remove">Retirer mon image</button>
          </div>
        </div>
        <div id="al-empty" hidden>Aucune carte trouvée. Essayez un autre filtre.</div>
      </section>
    </div>
  </div>`;

function preview(node, row, full = false) {
  node.replaceChildren();
  if (row.front) {
    const img = document.createElement('img');
    img.src = full ? row.front : row.thumb;
    img.alt = '';
    node.append(img);
  } else {
    node.append(createCardPrint(row.card,null));
  }
}

export function openLibrary(root, resources, toolkit, { close, addCard, deck, updateCount, storageReady }) {
  root.innerHTML = layout;
  const $ = id => root.querySelector('#al-' + id);
  const items = artworkCatalogue(resources,toolkit);
  const cards = [...items.values()].sort((a,b) => a.card.name.localeCompare(b.card.name,'fr'));
  const included = cards.filter(item => ['front','bundled'].includes(sourceOf(item))).length;
  let page = 0, selected, matches, controller, busy = false, closed = false;
  const current = () => !closed && !root.classList.contains('hidden');
  const message = text => { $('info').textContent = text; };

  function counts() {
    const personal = cards.filter(row => sourceOf(row) === 'personal').length;
    const total = included + personal;
    $('ratio').textContent = fmt(total) + ' / ' + fmt(cards.length) + ' · ' + fmt(Number((100*total/cards.length).toFixed(2))) + ' %';
    $('counts').textContent = fmt(included) + ' incluses  ·  ' + fmt(personal) + ' personnelles  ·  ' + fmt(cards.length-total) + ' manquantes';
    $('export').disabled = total === cards.length;
    updateCount(personal);
  }
  function select(row) {
    selected = row;
    for (const tile of $('grid').children) tile.setAttribute('aria-pressed',String(Number(tile.dataset.card) === row?.id));
    $('detail').hidden = !row;
    $('empty').hidden = Boolean(row);
    if (!row) { $('preview').replaceChildren(); return; }
    const { card, limit, id } = row;
    const versions = artworkVariants[id] ?? [];
    $('variants').hidden = !versions.length;
    $('version').replaceChildren(new Option('Carte complète',''), ...versions.map((v,i) =>
      new Option('Variante ' + (i+1) + ' / ' + versions.length, v.id)));
    showVersion();
    const source = sourceOf(row);
    $('code').textContent = families[card.card_type] + '  /  ' + String(id).padStart(8,'0');
    $('name').textContent = card.name;
    $('rule').textContent = limit === null ? 'Hors catalogue TCG' : limit === 0 ? 'Interdite en TCG' :
      'TCG · ' + limit + ' exemplaire' + (limit > 1 ? 's' : '') + ' maximum';
    $('add').disabled = !limit;
    $('link').href = officialSearch(card);
    $('remove').hidden = source !== 'personal';
  }
  function showVersion() {
    const { id } = selected;
    const version = artworkVariants[id]?.find(v => v.id === $('version').value);
    if (!version) {
      preview($('preview'),selected,true);
      const info = artworkInfo(id);
      $('origin').textContent = labels[sourceOf(selected)] + (info ? ' · ' + (info.kind === 'scan' ? 'Scan' : 'Image') + ' ' + info.width + ' × ' + info.height : '');
      return;
    }
    const image = new Image();
    image.src = version.url;
    image.alt = selected.card.name + ' · illustration ' + version.id;
    $('preview').replaceChildren(image);
    $('origin').textContent = 'Illustration ' + version.id;
  }
  $('version').onchange = showVersion;
  function render() {
    const start = page * PAGE;
    const visible = matches.slice(start,start+PAGE);
    $('results').textContent = (visible.length ? fmt(start+1) + '–' + fmt(start+visible.length) + ' sur ' : '') + fmt(matches.length);
    $('prev').disabled = !page;
    $('next').disabled = start + PAGE >= matches.length;
    $('grid').replaceChildren(...visible.map(row => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.dataset.card = row.id;
      const frame = document.createElement('span');
      frame.className = 'al-frame';
      preview(frame,row);
      const label = document.createElement('span');
      label.textContent = row.card.name;
      tile.title = row.card.name + ' · ' + labels[sourceOf(row)];
      tile.append(frame,label);
      tile.onclick = () => {
        select(row);
        if (matchMedia('(max-width: 760px)').matches) $('detail').scrollIntoView({block:'nearest'});
      };
      return tile;
    }));
    select(visible[0]);
  }
  function filter() {
    const q = normalizeSearch($('search').value);
    const code = /^\d+$/.test(q) ? String(Number(q)) : null;
    const scope = $('scope').value, family = $('family').value, source = $('filter').value;
    const owned = new Set(deck().map(Number));
    matches = cards.filter(row => {
      if (scope === 'tcg' && !row.limit || scope === 'deck' && !owned.has(row.id)) return false;
      if (family !== 'all' && family !== row.card.card_type) return false;
      if (q && !(code ? row.id === Number(code) : row.key.includes(q))) return false;
      if (source === 'variants') return Object.hasOwn(artworkVariants,row.id);
      return source === 'all' || (source === 'local' ? sourceOf(row) !== 'missing' : sourceOf(row) === source);
    });
    page = 0;
    render();
  }

  function lock(value) {
    busy = value;
    for (const id of ['select','directory','kind','remove','export']) $(id).disabled = value || (!storageReady && id !== 'export');
    $('cancel').hidden = !value || !controller;
  }
  async function change(action) {
    if (busy || !storageReady) return;
    lock(true);
    try { await action(); }
    catch (e) {
      message(e?.name === 'QuotaExceededError' ? 'Espace insuffisant. Les images déjà enregistrées sont conservées.' : 'Le navigateur n’a pas pu enregistrer les images.');
    } finally {
      try { await refreshArtwork(); }
      catch { message('Stockage local inaccessible. Les images incluses restent disponibles.'); }
      controller = null;
      lock(false);
      counts();
      filter();
    }
  }
  function load(files) {
    if (!files.length || busy || !storageReady) return;
    controller = new AbortController();
    const progress = r => message(fmt(r.processed) + ' / ' + fmt(files.length) + ' fichiers lus · ' + fmt(r.added) + ' ajouts');
    change(async () => {
      const report = await importArtwork(files,items,{ kind:$('kind').value,signal:controller.signal,progress });
      const { added,existing,unknown,invalid,stopped } = report;
      message((stopped ? 'Import arrêté. ' : '') + quantity(added,'ajout','ajouts')
        + ' · ' + quantity(existing,'déjà disponible','déjà disponibles') + ' · '
        + quantity(unknown,'numéro ou nom invalide','numéros ou noms invalides') + ' · '
        + quantity(invalid,'image invalide','images invalides'));
      if (added) {
        $('filter').value = 'personal';
        $('family').value = $('scope').value = 'all';
        $('search').value = '';
      }
    });
  }
  function dismiss() {
    if (busy) {
      controller?.abort();
      message('Fin de l’enregistrement en cours. Les ajouts terminés seront conservés.');
      return;
    }
    closed = true;
    root.replaceChildren();
    close();
  }
  $('close').onclick = dismiss;
  $('prev').onclick = () => { page--; render(); };
  $('next').onclick = () => { page++; render(); };
  for (const id of ['family','scope','filter']) $(id).onchange = filter;
  $('search').oninput = () => {
    if ($('filter').value === 'local' && $('search').value) $('filter').value = 'all';
    filter();
  };
  $('add').onclick = async () => {
    const row = selected;
    $('add').disabled = true;
    try {
      const response = await addCard(row.id,() => current() && selected === row);
      if (current() && selected === row && response) message(row.card.name + ' · ' + response);
    } finally { if (current() && selected === row) $('add').disabled = !row.limit; }
  };
  $('remove').onclick = () => {
    const row = selected;
    if (row && confirm('Retirer l’image personnelle de « ' + row.card.name + ' » de ce navigateur ?')) {
      change(async () => {
        await removeArtwork(row.id);
        message('Image retirée. La carte et le Deck restent disponibles.');
      });
    }
  };
  $('cancel').onclick = () => controller?.abort();
  $('select').onclick = () => $('files').click();
  $('directory').hidden = !('webkitdirectory' in $('folder'));
  $('directory').onclick = () => $('folder').click();
  for (const id of ['files','folder']) $(id).onchange = e => {
    load(Array.from(e.target.files)); e.target.value = '';
  };
  $('export').onclick = () => {
    const link = document.createElement('a');
    link.download = 'illustrations-manquantes.csv';
    link.href = URL.createObjectURL(new Blob([missingCsv(cards)],{type:'text/csv;charset=utf-8'}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  };
  if (!storageReady) message('Le stockage local est désactivé. Les cartes incluses restent disponibles.');
  lock(false);
  counts();
  filter();
  root.scrollTop = 0;
  return { dismiss };
}

import './ArtworkLibrary.css';
import { frenchReviewDate, reviewedFrenchTitle } from './FrenchTitleReview.js';
import { getTcgAdvancedRestriction } from '../core/tcg/TcgAdvancedFormat.js';
import { TCG_ADVANCED_BANLIST_METADATA as previousList } from '../core/tcg/TcgSeptember2026.js';
import { artworkVariants } from './ArtworkVariants.js';
import { readCatalogueReference, saveCatalogueReference, catalogueReference, catalogueChanges, catalogueChangesCsv,
  artworkPreferenceSummary, exportArtworkPreferences, parseArtworkPreferences, restoreArtworkPreferences,
  MAX_PREFERENCE_BYTES } from './ArtworkStorage.js';
import { preferArtwork, artworkEdition, canRepairArtwork, repairArtwork, verifyArtwork, artworkFinding, artworkNeedsReview, artworkReviewCsv } from './ArtworkStorage.js';
import { artworkCatalogue, sourceOf, normalizeSearch, missingCsv, missingFrench, frenchReviewCsv, frenchReference, officialSearch, importArtwork, removeArtwork, refreshArtwork } from './ArtworkStorage.js';
import { identityResults, nativeArtworkId, cardReference, isNumberedQuery, isFrenchEdition, releaseDate, releaseLabel } from './CardIdentity.js';
import { personalArtworks } from './LocalArtwork.js';
import { createCardPrint } from './CardPrint.js';

const quantity = (n,one,many) => fmt(n) + ' ' + (n === 1 ? one : many);
const fmt = value => value.toLocaleString('fr-FR');
const labels = { front:'Carte complète',bundled:'Illustration incluse',personal:'Import personnel',missing:'Illustration absente' };
const families = { monster:'Monstre', spell:'Magie', trap:'Piège' };
const PAGE = 12;
const layout = `
  <div class="al-wrap">
    <header class="al-head">
      <div><small>COLLECTION  /  RÉFÉRENCES</small><h2 id="al-title">Cartes et éditions</h2></div>
      <button id="al-close" type="button">Retour au menu</button>
    </header>
    <div class="al-total"><strong id="al-ratio"></strong><span id="al-counts"></span>
      <button id="al-check" hidden>Vérifier mes imports</button>
      <button id="al-report" hidden>Rapport CSV</button>
      <button id="al-export">Exporter les manquantes</button>
      <button id="al-export-fr" hidden>Exporter les titres à vérifier</button>
      <button id="al-export-selection" hidden>Manquantes du filtre</button>
    </div>
    <div class="al-options">
      <span id="al-coverage"></span>
      <span>Sans image, la carte affiche son numéro et ses caractéristiques.</span>
    </div>
    <details class="al-load">
      <summary>Importer des images sur cet appareil</summary>
      <p>Choisissez vos scans ou illustrations en JPG, PNG ou WebP. Nommez le fichier par numéro, identifiant du jeu, édition ou CID. Cette carte accepte les noms 00000483.jpg, 483.jpg, DUAD-FR059.jpg et CID-21470.jpg. Les références qui désignent plusieurs entrées sont ignorées. Un code d’édition unique est conservé et contrôlé à la réparation. Vérifiez le dessin sur la carte. Plusieurs éditions de la même carte peuvent coexister. Chaque ajout exige un autre code d’édition. Les images déjà disponibles sont conservées.</p>
      <p>De 128 à 6 000 pixels par côté, 16 Mpx et 12 Mio maximum par image. Le stockage dépend de l’espace du navigateur. Les fichiers restent dans ce profil et peuvent être effacés avec les données du site.</p>
      <div class="al-import">
        <select id="al-kind" aria-label="Format de l’import"><option value="auto">Détection automatique</option><option value="scan">Cartes entières</option><option value="art">Illustrations seules</option></select>
        <input hidden multiple id="al-files" type="file" accept=".jpeg,.jpg,.webp,.png">
        <input hidden multiple id="al-folder" type="file" webkitdirectory>
        <button id="al-select">Choisir les fichiers</button><button id="al-directory">Choisir un dossier</button>

      </div>
    </details>
    <details id="al-preferences" class="al-preferences">
      <summary>Préférences d’édition pour les Duels</summary>
      <p>Choisissez « Utiliser en Duel » sur la fiche d’une carte. Le fichier JSON contient uniquement les identifiants et les codes d’édition choisis. Les images restent sur cet appareil.</p>
      <p id="al-preference-count"></p>
      <div class="al-import">
        <button id="al-save-preferences">Exporter mes choix</button>
        <button id="al-load-preferences">Importer mes choix</button>
        <input hidden id="al-preference-file" type="file" accept=".json,application/json">
      </div>
      <p>Vous pouvez importer les choix avant vos images. En attendant le fichier correspondant, le Duel utilise une image disponible ou la carte sans illustration.</p>
    </details>
    <details class="al-preferences" id="al-inventory" hidden>
      <summary>Suivi du catalogue<span id="al-inventory-count"></span></summary>
      <p id="al-inventory-status" role="status"></p>
      <p>Les titres français, les CID, les éditions et les images disponibles sont comparés sur cet appareil à chaque ouverture et après chaque import. Aucun fichier image n’est copié. Le CSV inclut aussi les fiches retirées.</p>
      <div class="al-import">
        <button id="al-inventory-save">Mémoriser le catalogue</button>
        <button id="al-inventory-show" hidden>Voir les fiches modifiées</button>
        <button id="al-inventory-export" hidden>Exporter les changements</button>
      </div>
    </details>
    <button hidden id="al-cancel">Arrêter</button>
    <div id="al-info" role="status"></div>
    <div class="al-filters">
      <input id="al-search" aria-label="Nom français, anglais ou japonais, numéro, CID, PID ou édition" type="search" placeholder="Nom, numéro, CID, PID ou édition" autocomplete="off">
      <select id="al-filter" aria-label="Source des images">
        <option value="all">Toutes les cartes</option><option value="local">Images disponibles</option>
        <option value="variants">Avec variantes</option><option value="front">Cartes complètes</option><option value="bundled">Illustrations seules</option>
        <option value="personal">Mes imports</option><option value="issues" hidden>Imports à vérifier</option><option value="missing">Images manquantes</option>
      </select>
      <select id="al-family" aria-label="Type de carte"><option value="all">Tous les types</option><option value="monster">Monstres</option><option value="spell">Magies</option><option value="trap">Pièges</option></select>
      <select id="al-scope" aria-label="Sélection"><option value="all">Catalogue complet</option><option value="tcg">Jouables en TCG</option><option value="inventory" hidden>Fiches modifiées</option><option value="changes">Changements TCG depuis la V19</option><option value="ban">Interdites</option><option value="one">Limitées</option><option value="two">Semi-limitées</option><option value="deck">Mon Deck</option><option value="review">Mon Deck · limites dépassées</option><option value="cid">Avec fiche Konami</option><option value="noCid">Sans fiche confirmée</option><option value="fr">Nom français imprimé ou indexé</option><option value="md">Alias Master Duel</option>
        <option value="announced">Titres français annoncés</option>
        <option value="frEditions">Éditions avec un code -FR</option>
        <option value="ja">Titres et alias japonais</option>
        <option value="missingJa">Sans titre ni alias japonais</option>
        <option value="missingFields">Terrains sans illustration</option>
        <option value="missingFr">Sans titre ni alias français</option>
        <option value="missingFrTcg">Sans titre français · TCG</option>
        <option value="missingFrOutside">Sans titre français · Hors TCG</option>
        <option value="missingFrCid">Sans titre français · CID à revérifier</option>
        <option value="missingFrNoCid">Sans titre français · CID à confirmer</option>
        <option value="noNumber">Numéro non attribué ou non confirmé</option><option value="history">Séries japonaises sans numéro</option><option value="noCode">Sans code d’édition</option></select>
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
            <small id="al-code"></small><h3 id="al-name"></h3><p id="al-en" lang="en"></p>
            <span id="al-origin"></span>
            <p id="al-finding" hidden></p>
            <button type="button" id="al-repair" hidden aria-describedby="al-finding">Réparer cet import</button>
            <input hidden id="al-replacement" type="file" accept=".jpeg,.jpg,.webp,.png">
            <p id="al-stats"></p>
            <div id="al-prints" hidden>
              <label for="al-edition" id="al-editions-label"></label>
              <select id="al-edition" aria-describedby="al-edition-note"></select>
              <p id="al-edition-note" role="status" hidden></p>
            </div>
            <div id="al-variants" hidden>
              <label for="al-version">Illustration affichée</label>
              <select id="al-version"></select>
              <button type="button" id="al-prefer" hidden>Utiliser en Duel</button>
            </div>
            <p id="al-rule"></p>
            <p id="al-owned"></p><button id="al-add">Ajouter au Deck</button>
            <a id="al-link" target="_blank" rel="noopener noreferrer">Rechercher chez Konami ↗</a>
            <a hidden id="al-community" target="_blank" rel="noopener noreferrer"></a>
            <button hidden id="al-remove">Retirer mon image</button>
          </div>
        </div>
        <div id="al-empty" hidden>Aucune carte trouvée. Essayez un autre filtre.</div>
        <div id="al-reading">
          <p id="al-delta" hidden></p>
          <div id="al-reference"></div>
          <div id="al-alias"></div>
          <a id="al-announcement" hidden target="_blank" rel="noopener noreferrer"></a>
          <p id="al-reviewed" hidden></p>
          <p id="al-field-check" hidden></p>
          <a id="al-review" hidden target="_blank" rel="noopener noreferrer"></a>
          <nav id="al-review-nav" aria-label="Fiches à revérifier" hidden>
            <button type="button" id="al-review-prev" aria-label="Fiche précédente">←</button>
            <span id="al-review-position" aria-live="polite" aria-atomic="true"></span>
            <button type="button" id="al-review-next">Fiche suivante →</button>
          </nav>
          <div id="al-japanese" lang="ja"></div>
          <div id="al-other" lang="en"></div>
          <div id="al-history"></div>
          <details id="al-text"><summary>Consulter le texte du jeu</summary><p id="al-description"></p></details>
        </div>
      </section>
    </div>
  </div>`;

function preview(node, row, full = false, key) {
  node.replaceChildren();
  if (sourceOf(row) === 'front') {
    const img = document.createElement('img');
    img.src = full ? row.front : row.thumb;
    img.alt = '';
    node.append(img);
  } else {
    node.append(createCardPrint({...row.card, name:row.title},null,document,key));
  }
}

export function openLibrary(root, resources, toolkit, { close, addCard, deck, updateCount, storageReady, fromDeck = false }) {
  root.innerHTML = layout;
  const $ = id => root.querySelector('#al-' + id);
  const items = artworkCatalogue(resources,toolkit);
  const changes = new Map();
  for (const {id,limit} of items.values()) {
    if (limit === null) continue;
    const before = getTcgAdvancedRestriction(id, {asOf:previousList.asOf});
    const after = getTcgAdvancedRestriction(id);
    // Perfectron joined the regional catalogue on the delayed November date.
    if (before.copyLimit !== limit) changes.set(id, {
      previous:id === 13203964 ? 'Hors TCG' : String(before.copyLimit),
      date:after.effectiveDate.split('-').reverse().join('/')
    });
  }
  const copies = new Map();
  const copyKey = id => toolkit.getNativeCardCopyIdentity(resources,id);
  function updateCopies() {
    copies.clear();
    for (const id of deck().map(nativeArtworkId)) {
      const key = copyKey(id);
      if (key) copies.set(key,(copies.get(key) || 0)+1);
    }
  }
  function showCopies(row) {
    const count = copies.get(copyKey(row.id)) || 0;
    const over = count > (row.limit || 0);
    $('owned').textContent = count ? 'Mon Deck · ' + count + (over ? ' · Limite dépassée' : ' / ' + row.limit) : '';
    $('owned').classList.toggle('over',over);
    $('add').disabled = !row.limit || count >= row.limit;
  }
  const sort = new Intl.Collator('fr',{numeric:true,sensitivity:'base'});
  const cards = [...items.values()].sort((a,b) =>
    Number(!a.front) - Number(!b.front) || sort.compare(a.title,b.title) || a.id-b.id);
  $('coverage').textContent = fmt(cards.filter(row => row.identity?.cid).length) + ' entrées reliées à Konami · '
    + fmt(cards.filter(row => row.identity?.fr).length) + ' noms en français · '
    + fmt(cards.filter(row => row.identity?.announced).length) + ' titres annoncés';
  let page = 0, selected, matches, controller, busy = false, closed = false;
  let findings = null;
  let currentPrint;
  const needsReview = item => artworkNeedsReview(findings?.get(item.id));
  const issues = $('filter').querySelector('[value="issues"]');
  function clearFindings() {
    findings = null;
    $('report').hidden = issues.hidden = true;
    if ($('filter').value === 'issues') $('filter').value = 'personal';
  }
  const current = () => !closed && !root.classList.contains('hidden');
  const message = text => { $('info').textContent = text; };

  let reference, deltas = new Map(), saving = false;
  const inventoryScope = $('scope').querySelector('[value="inventory"]');
  function compare() {
    if (!reference) return;
    deltas = catalogueChanges(reference, catalogueReference(cards));
    const total = [...deltas.keys()].filter(id=>items.has(id)).length;
    inventoryScope.hidden = $('inventory-show').hidden = !total;
    $('inventory-export').hidden = !deltas.size;
    $('inventory-count').textContent = ' · '+quantity(deltas.size,'fiche modifiée','fiches modifiées');
    $('inventory-status').textContent = 'Comparaison avec le relevé du '+new Date(reference.date).toLocaleString('fr-FR')+'.';
    $('inventory-save').textContent = 'Actualiser le relevé';
    if (!total && $('scope').value === 'inventory') $('scope').value = 'all';
  }
  if (storageReady) readCatalogueReference().then(saved=>{
    if (!current()) return;
    $('inventory').hidden = false;
    if (!saved) {
      $('inventory-status').textContent = 'Mémorisez le catalogue actuel pour suivre les prochains changements.';
      return;
    }
    if (!(saved.rows instanceof Map) || !Number.isFinite(saved.date)
      || [...saved.rows.values()].some(row=>!Array.isArray(row) || !Array.isArray(row[4]) || !Array.isArray(row[6]))) throw Error();
    reference = saved;
    compare();
    if (selected) showDelta(selected);
  }).catch(()=>{
    reference = undefined;
    $('inventory').hidden = false;
    $('inventory-status').textContent = 'Relevé inaccessible. Vous pouvez en enregistrer un nouveau.';
  });
  $('inventory-save').onclick = async () => {
    if (busy || saving || !storageReady) return;
    if (reference && deltas.size && !confirm('Remplacer le relevé par le catalogue actuel et remettre le compteur à zéro ?')) return;
    const next = catalogueReference(cards);
    saving = $('inventory-save').disabled = true;
    try {
      await saveCatalogueReference(next);
      if (!current()) return;
      reference = next;
      compare();
      filter();
    } catch { $('inventory-status').textContent = 'Enregistrement impossible. Le relevé précédent est conservé.'; }
    finally { saving = $('inventory-save').disabled = false; }
  };
  $('inventory-export').onclick = () => download('changements-catalogue.csv',catalogueChangesCsv(deltas,items));
  $('inventory-show').onclick = () => {
    $('search').value = '';
    $('filter').value = $('family').value = 'all';
    $('scope').value = 'inventory';
    filter();
    $('scope').focus();
    $('scope').scrollIntoView({block:'center'});
  };
  function showDelta(row) {
    const lines = deltas.get(row.id);
    $('delta').hidden = !lines;
    $('delta').textContent = lines?.join('\n') || '';
  }
  function counts() {
    const included = cards.filter(item => ['front','bundled'].includes(sourceOf(item))).length;
    const personal = cards.filter(row => sourceOf(row) === 'personal').length;
    const total = included + personal;
    $('check').hidden = !personal || !storageReady;
    const preferences = artworkPreferenceSummary();
    $('save-preferences').disabled = !storageReady || !preferences.total;
    $('preference-count').textContent = quantity(preferences.total,'choix enregistré','choix enregistrés')
      + ' · ' + fmt(preferences.pending) + ' en attente d’image';
    $('ratio').textContent = fmt(total) + ' / ' + fmt(cards.length) + ' · ' + fmt(Number((100*total/cards.length).toFixed(2))) + ' %';
    $('counts').textContent = fmt(included) + ' incluses  ·  ' + fmt(personal) + ' personnelles  ·  ' + fmt(cards.length-total) + ' manquantes';
    $('export').disabled = total === cards.length;
    updateCount(personal);
  }
  function select(row) {
    selected = row;
    for (const tile of $('grid').children) tile.setAttribute('aria-pressed',String(Number(tile.dataset.card) === row?.id));
    $('reading').hidden = $('detail').hidden = !row;
    $('empty').hidden = Boolean(row);
    if (!row) { $('preview').replaceChildren(); return; }
    showDelta(row);
    const { card, limit, id } = row;
    const imports = personalArtworks(id);
    const versions = artworkVariants[id] ?? [];
    $('variants').hidden = !versions.length && imports.length < 2;
    $('version').replaceChildren(new Option('Carte complète',''), ...versions.map((v,i) =>
      new Option('Variante ' + (i+1) + ' / ' + versions.length, v.id)));
    if (imports.length) {
      $('version').replaceChildren(...imports.map((item,i) =>
        new Option((artworkEdition(id,item.id) || 'Sans édition')+(i ? '' : ' · Duel'), String(item.id))));
    }
    const {fr,en,passcode,cid,editions,locale} = row.identity;
    $('code').textContent = families[card.card_type] + '  /  ' + (passcode || 'ID ' + id);
    $('name').textContent = row.title;
    $('name').lang = fr || row.identity.announced ? 'fr' : 'en';
    $('en').textContent = en !== row.title ? en : '';
    $('stats').textContent = card.card_type === 'monster' ? 'ATK ' + (card.atk < 0 ? '?' : card.atk)
      + (card.extra_type === 'link' ? ' · LIEN ' + card.linkRating : ' · DEF ' + (card.def < 0 ? '?' : card.def)) : '';
    $('reference').textContent = [cid ? 'CID ' + cid : 'Fiche Konami non confirmée',
      passcode && Number(passcode) !== id ? 'ID du jeu ' + id : '',
      row.identity.numberSource === 'Communauté' ? 'Numéro de source communautaire'
        : !passcode ? (row.identity.numberSource === 'Non attribué' ? 'Sans numéro imprimé répertorié' : 'Numéro imprimé non confirmé') : ''
    ].filter(Boolean).join(' · ');
    const { ja, reading, aliasJa, aliasReading, aliasEn, announced, announcementUrl, announcementDate } = row.identity;
    $('japanese').textContent = aliasJa
      ? 'Alias japonais communautaire · ' + [aliasJa,aliasReading].filter(Boolean).join(' · ')
      : [ja,reading].filter(Boolean).join('  ·  ');
    $('other').textContent = aliasEn || '';
    const announcement = $('announcement');
    announcement.hidden = !announced;
    announcement.removeAttribute('href');
    announcement.textContent = '';
    if (announced) {
      announcement.href = announcementUrl;
      announcement.textContent = 'Titre français annoncé par KONAMI · Sortie prévue le ' + releaseLabel(announcementDate) + ' ↗';
    }
    const {masterDuel, unnumbered} = row.identity;
    $('alias').textContent = masterDuel && masterDuel !== fr ? 'Nom français dans Master Duel · ' + masterDuel : '';
    const reviewed = $('reviewed');
    reviewed.hidden = !reviewedFrenchTitle(row);
    reviewed.textContent = reviewed.hidden ? '' : 'Contrôle du ' + releaseLabel(frenchReviewDate) + ' · '
      + (cid ? 'Aucun titre publié sur la fiche française de Konami.' : 'CID non confirmé. Aucune fiche française à consulter directement.')
      + ' Aucun titre trouvé dans les deux index complémentaires.';
    const scope = $('scope').value;
    const field = scope === 'missingFields';
    const reference = $('field-check');
    reference.hidden = !field;
    reference.textContent = field ? [editions[0], passcode && 'Nº imprimé ' + passcode,
      cid && 'CID ' + cid, 'Fichier attendu ' + id + '.jpg'].filter(Boolean).join(' · ') : '';
    const reviewNav = $('review-nav');
    reviewNav.hidden = !field && !scope.startsWith('missingFr');
    if (!reviewNav.hidden) {
      const index = matches.indexOf(row);
      $('review-position').textContent = 'Fiche ' + (index+1) + ' / ' + matches.length;
      $('review-prev').disabled = index<=0;
      $('review-next').disabled = index+1>=matches.length;
    }
    const review = $('review');
    review.hidden = !field && !missingFrench(row);
    review.removeAttribute('href');
    review.textContent = '';
    if (field) {
      review.href = officialSearch(card);
      review.textContent = (cid ? 'Vérifier cette édition chez Konami' : 'Rechercher le Terrain chez Konami')
        + (locale ? ' · ' + locale.toUpperCase() : '') + ' ↗';
    } else if (!review.hidden) {
      review.href = frenchReference(card);
      review.textContent = (reviewed.hidden ? 'Titre français non confirmé · ' : '')
        + (cid ? 'Vérifier la fiche française' : 'Rechercher par nom chez Konami') + ' ↗';
    }
    $('history').replaceChildren(...unnumbered.map(({name,date,url,pid}) => {
      const link = document.createElement('a');
      link.textContent = name + ' · Japon · ' + date.split('-').reverse().join('/') + ' · Sans numéro ↗';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const series = document.createElement('button');
      series.type = 'button';
      series.textContent = 'Voir les cartes de cette série · PID ' + pid;
      series.onclick = () => {
        $('scope').value = $('family').value = $('filter').value = 'all';
        $('search').value = 'PID ' + pid;
        filter();
        $('search').focus();
      };
      const group = document.createElement('div');
      group.append(link, series);
      return group;
    }));
    $('description').textContent = card.desc || '';
    $('text').hidden = !card.desc;
    $('text').open = false;
    $('prints').hidden = !editions.length;
    $('editions-label').textContent = quantity(editions.length,'référence d’édition','références d’édition');
    $('edition').replaceChildren(...editions.map(v => {
      const date = releaseDate(id,v);
      return new Option(date ? v + ' · Annoncée ' + releaseLabel(date) : v,v);
    }));
    const ref = normalizeSearch($('search').value).replaceAll(' ','');
    const exact = editions.find(v => normalizeSearch(v).replaceAll(' ','') === ref);
    const issue = $('filter').value === 'issues' && imports.find(needsReview);
    const chosen = imports.find(item=>item.edition===exact && exact) || issue || imports[0];
    const edition = artworkEdition(id,chosen?.id);
    if (exact || edition) $('edition').value = exact || edition;
    if (chosen) $('version').value = String(chosen.id);
    showVersion();
    $('link').textContent = (cid ? 'Fiche Konami · ' + locale.toUpperCase() : 'Rechercher chez Konami') + ' ↗';
    $('rule').textContent = limit === null ? 'Hors catalogue TCG' : limit === 0 ? 'Interdite en TCG' :
      'TCG · ' + limit + ' exemplaire' + (limit > 1 ? 's' : '') + ' maximum';
    const change = changes.get(id);
    if (change) {
      const badge = document.createElement('span');
      badge.textContent = change.previous + ' → ' + limit + ' · ' + change.date;
      $('rule').append(badge);
    }
    showCopies(row);
    $('link').href = officialSearch(card);
    const community = $('community');
    community.hidden = Boolean(cid);
    community.removeAttribute('href');
    if (!cid) {
      const record = cardReference(card);
      community.href = record.url;
      community.textContent = 'Fiche communautaire · ' + record.provider + ' ↗';
    }
  }
  function showVersion() {
    const { id } = selected;
    const imports = personalArtworks(id);
    currentPrint = imports.find(item => String(item.id) === $('version').value);
    const finding = findings?.get(currentPrint?.id);
    const print = artworkEdition(id,currentPrint?.id);
    $('remove').hidden = !currentPrint;
    $('remove').textContent = print ? 'Retirer '+print : 'Retirer mon image';
    $('prefer').hidden = !currentPrint || currentPrint === imports[0] || artworkNeedsReview(finding);
    $('repair').hidden = !canRepairArtwork(selected,finding);
    $('repair').textContent = 'Réparer l’image ' + id;
    $('finding').hidden = !finding;
    $('finding').textContent = artworkFinding(finding);
    $('finding').classList.toggle('over',artworkNeedsReview(finding));
    showEdition();
    const version = artworkVariants[id]?.find(v => v.id === $('version').value);
    if (!version) {
      preview($('preview'),selected,true,currentPrint?.id);
      const info = currentPrint;
      $('origin').textContent = labels[sourceOf(selected)] + (info ? ' · ' + (info.kind === 'scan' ? 'Scan' : 'Image') + ' ' + info.width + ' × ' + info.height : '');
      return;
    }
    const image = new Image();
    image.src = version.url;
    image.alt = selected.card.name + ' · illustration ' + version.id;
    $('preview').replaceChildren(image);
    $('origin').textContent = 'Illustration ' + version.id;
  }
  function showEdition() {
    const note = $('edition-note');
    const code = artworkEdition(selected.id,currentPrint?.id);
    note.hidden = sourceOf(selected) !== 'personal' && !$('version').value;
    if (note.hidden) return;
    note.textContent = code === false ? 'Édition de l’import incohérente.'
      : !code ? 'Aucune édition confirmée pour cette illustration.'
      : $('edition').value === code ? 'Code du fichier conforme à cette édition. Vérifiez le dessin.'
      : 'L’image affichée a été importée pour une autre édition (' + code + ').';
    note.classList.toggle('over',code === false || !!code && code !== $('edition').value);
  }
  $('edition').onchange = () => {
    const match = personalArtworks(selected.id).find(item => item.edition === $('edition').value);
    if (match) $('version').value = String(match.id);
    showVersion();
  };
  $('version').onchange = () => {
    const match = personalArtworks(selected.id).find(item => String(item.id) === $('version').value);
    if (match?.edition) $('edition').value = match.edition;
    showVersion();
  };
  $('prefer').onclick = () => {
    const row = selected, item = currentPrint;
    if (busy || !item) return;
    change(async () => {
      const updated = await preferArtwork(row.id,item.id);
      if (updated) $('search').value = String(row.id);
      message(updated ? 'Image choisie pour les Duels sur cet appareil.' : 'L’import a changé. Vérifiez la fiche.');
    },true);
  };
  function render(offset = 0) {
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
      label.textContent = row.title;
      tile.title = row.title + ' · ' + labels[sourceOf(row)];
      tile.append(frame,label);
      tile.onclick = () => {
        select(row);
        if (matchMedia('(max-width: 760px)').matches) $('detail').scrollIntoView({block:'nearest'});
      };
      return tile;
    }));
    select(visible[offset]);
  }
  function filter() {
    const q = normalizeSearch($('search').value);
    const ranked = new Map((q ? identityResults(q,items.size) : []).map((id,i)=>[id,i]));
    const scope = $('scope').value, family = $('family').value, source = $('filter').value;
    const owned = new Set(deck().map(nativeArtworkId));
    updateCopies();
    matches = cards.filter(row => {
      if (scope === 'tcg' && !row.limit || scope === 'deck' && !owned.has(row.id)) return false;
      if (scope === 'inventory' && !deltas.has(row.id)) return false;
      if (scope === 'changes' && !changes.has(row.id)
        || scope === 'ban' && row.limit !== 0 || scope === 'one' && row.limit !== 1
        || scope === 'two' && row.limit !== 2
        || scope === 'review' && (!owned.has(row.id) || copies.get(copyKey(row.id)) <= (row.limit || 0))) return false;
      if (family !== 'all' && family !== row.card.card_type) return false;
      if (scope === 'cid' && !row.identity.cid || scope === 'noCid' && row.identity.cid
        || scope === 'fr' && !row.identity.fr || scope === 'md' && !row.identity.masterDuel
        || scope === 'announced' && !row.identity.announced
        || scope === 'frEditions' && !row.identity.editions.some(isFrenchEdition)
        || scope === 'ja' && !(row.identity.ja || row.identity.aliasJa)
        || scope === 'missingJa' && (row.identity.ja || row.identity.aliasJa)
        || scope === 'missingFields' && (!row.card.isFieldSpell || sourceOf(row) !== 'missing')
        || scope.startsWith('missingFr') && !missingFrench(row)
        || scope === 'missingFrTcg' && row.limit == null
        || scope === 'missingFrOutside' && row.limit != null
        || scope === 'missingFrCid' && (!row.identity.cid || !reviewedFrenchTitle(row))
        || scope === 'missingFrNoCid' && row.identity.cid
        || scope === 'noNumber' && row.identity.passcode
        || scope === 'history' && !row.identity.unnumbered.length
        || scope === 'noCode' && row.identity.editions.length) return false;
      if (q && !ranked.has(row.id) && (isNumberedQuery(q) || /^\d+$/.test(q) || !row.key.includes(q))) return false;
      if (source === 'issues') return personalArtworks(row.id).some(needsReview);
      if (source === 'variants') return Object.hasOwn(artworkVariants,row.id) || personalArtworks(row.id).length > 1;
      return source === 'all' || (source === 'local' ? sourceOf(row) !== 'missing' : sourceOf(row) === source);
    });
    if (q) matches.sort((a,b) => (ranked.get(a.id) ?? items.size) - (ranked.get(b.id) ?? items.size));
    const review = scope.startsWith('missingFr');
    $('export-fr').hidden = !review || !matches.length;
    $('export-selection').hidden = review || !(q || family !== 'all' || scope !== 'all' || source !== 'all')
      || !matches.some(row => sourceOf(row) === 'missing');
    $('empty').textContent = scope === 'review' && !q && family === 'all' && source === 'all'
      ? 'Aucun dépassement de limite sur les cartes reconnues du Deck. L’éditeur vérifie aussi sa taille et ses sections.'
      : 'Aucune carte trouvée. Essayez un autre filtre.';
    page = 0;
    render();
  }

  function lock(value) {
    busy = value;
    for (const id of ['select','directory','kind','remove','prefer','repair','export','check','report','save-preferences','load-preferences']) $(id).disabled = value || (!storageReady && id !== 'export');
    $('cancel').hidden = !value || !controller;
  }
  async function change(action, keepReport=false) {
    if (busy || !storageReady) return;
    lock(true);
    if (!keepReport) clearFindings();
    try { await action(); }
    catch (e) {
      message(e?.name === 'QuotaExceededError' ? 'Espace insuffisant. Les images déjà enregistrées sont conservées.' : 'Le navigateur n’a pas pu enregistrer les images.');
    } finally {
      try { await refreshArtwork(); }
      catch { message('Stockage local inaccessible. Les images incluses restent disponibles.'); }
      controller = null;
      lock(false);
      counts();
      compare();
      filter();
    }
  }
  $('check').onclick = () => {
    if (busy || !storageReady) return;
    controller = new AbortController();
    change(async () => {
      const rows = cards.filter(row=>sourceOf(row)==='personal');
      const files = rows.reduce((count,row)=>count+personalArtworks(row.id).length,0);
      const progress = n => message('Vérification locale · '+fmt(n)+' / '+fmt(files));
      progress(0);
      try {
        findings = await verifyArtwork(rows,{signal:controller.signal,progress});
      } catch {
        message('Lecture des imports impossible. Vérifiez le stockage du navigateur.');
        return;
      }
      if (!findings) { message('Vérification arrêtée. Tous les fichiers sont conservés.'); return; }
      const flagged = [...findings.values()].filter(artworkNeedsReview).length;
      issues.hidden = !flagged;
      issues.textContent = 'Imports à vérifier · '+fmt(flagged);
      $('report').hidden = false;
      $('filter').value = flagged ? 'issues' : 'personal';
      $('family').value = $('scope').value = 'all';
      $('search').value = '';
      message(quantity(findings.size,'import contrôlé','imports contrôlés')+' · '+fmt(flagged)
        +' à vérifier. Seuls les fichiers identiques sont repérés comme doublons. Comparez le dessin à la fiche de la carte.');
    });
  };
  $('report').onclick = () => {
    if (findings && !busy) download('verification-des-imports.csv',artworkReviewCsv(findings,items));
  };
  function load(files) {
    if (!files.length || busy || !storageReady) return;
    controller = new AbortController();
    const progress = r => message(fmt(r.processed) + ' / ' + fmt(files.length) + ' fichiers lus · ' + fmt(r.added) + ' ajouts');
    change(async () => {
      const report = await importArtwork(files,items,{ kind:$('kind').value,signal:controller.signal,progress });
      const { added,existing,unknown,invalid,stopped } = report;
      message((stopped ? 'Import arrêté. ' : '') + quantity(added,'ajout','ajouts')
        + ' · ' + quantity(existing,'déjà disponible','déjà disponibles') + ' · '
        + quantity(unknown,'numéro ou nom invalide ou ambigu','numéros ou noms invalides ou ambigus') + ' · '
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
      message('Arrêt en cours. Les ajouts terminés seront conservés.');
      return;
    }
    closed = true;
    root.replaceChildren();
    close();
  }
  $('close').onclick = dismiss;
  $('prev').onclick = () => { page--; render(); };
  $('next').onclick = () => { page++; render(); };
  function stepReview(delta) {
    const index = matches.indexOf(selected)+delta;
    if ($('review-nav').hidden || !matches[index]) return;
    if (page === Math.floor(index/PAGE)) select(matches[index]);
    else {
      page = Math.floor(index/PAGE);
      render(index%PAGE);
    }
    // Keep the new reference and its controls in view when the number
    // of editions or the last grid page changes the height on mobile.
    $('review').focus({preventScroll:true});
    $('review-nav').scrollIntoView({block:'nearest'});
    $($('field-check').hidden ? 'reviewed' : 'field-check').scrollIntoView({block:'nearest'});
  }
  $('review-prev').onclick = () => stepReview(-1);
  $('review-next').onclick = () => stepReview(1);
  for (const id of ['family','scope','filter']) $(id).onchange = filter;
  $('search').oninput = filter;
  $('add').onclick = async () => {
    const row = selected;
    $('add').disabled = true;
    try {
      const response = await addCard(row.id,() => current() && selected === row);
      if (current() && selected === row && response) message(row.title + ' · ' + response);
    } finally {
      if (current() && selected === row) {
        updateCopies();
        showCopies(row);
      }
    }
  };
  $('repair').onclick = () => {
    const row = selected;
    const finding = findings?.get(currentPrint?.id);
    if (busy || !canRepairArtwork(row,finding)) return;
    const picker = $('replacement');
    picker.value = '';
    picker.onchange = () => {
      picker.onchange = null;
      const file = picker.files[0];
      picker.value = '';
      if (!file || busy || !current() || selected !== row || findings?.get(currentPrint?.id) !== finding) return;
      controller = new AbortController();
      change(async () => {
        const status = await repairArtwork(row,finding,file,{kind:$('kind').value,signal:controller.signal});
        if (status === 'repaired' || status === 'changed') {
          clearFindings();
          $('filter').value = 'personal';
          $('search').value = String(row.id);
        }
        message({
          repaired:'Image '+row.id+' réparée. Relancez la vérification pour actualiser le rapport.',
          changed:'Cet import a changé. Aucun remplacement effectué. Relancez la vérification.',
          protected:'Cet import ne peut pas être remplacé.',
          edition:'Édition différente. Utilisez '+(artworkEdition(row.id,finding.key) || row.id)+'.jpg, .png ou .webp.',
          mismatch:'Vérifiez le nom du fichier. Pour cette carte, utilisez '+row.id+'.png, '+row.id+'.jpg ou '+row.id+'.webp.',
          invalid:'Image invalide. Choisissez un JPG, PNG ou WebP conforme aux limites d’import.',
          cancelled:'Réparation annulée. Fichier conservé.'
        }[status]);
      },true);
    };
    picker.click();
  };
  $('remove').onclick = () => {
    const row = selected;
    const item = currentPrint;
    if (row && item && confirm('Retirer l’image '+(artworkEdition(row.id,item.id) || 'personnelle')+' de « ' + row.card.name + ' » de ce navigateur ?')) {
      change(async () => {
        await removeArtwork(row.id,item.id);
        message('Image retirée. La carte et le Deck restent disponibles.');
      });
    }
  };
  $('cancel').onclick = () => controller?.abort();
  $('save-preferences').onclick = () => {
    if (!busy && artworkPreferenceSummary().total) {
      download('preferences-editions.json',exportArtworkPreferences(),'application/json');
    }
  };
  $('load-preferences').onclick = () => $('preference-file').click();
  $('preference-file').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || busy || !current()) return;
    change(async () => {
      let text, choices;
      try {
        if (file.size > MAX_PREFERENCE_BYTES) throw new Error();
        text = await file.text();
        choices = parseArtworkPreferences(text);
      } catch {
        message('Fichier de préférences invalide. Aucun choix modifié.');
        return;
      }
      const {pending,changed} = artworkPreferenceSummary(choices);
      if (!changed) { message('Tous ces choix sont déjà enregistrés.'); return; }
      if (!current() || !confirm('Enregistrer '+fmt(changed)+' choix'
        +' sur cet appareil ? '+fmt(pending)+' en attente d’image. Les autres cartes et les fichiers seront conservés.')) {
        message('Import annulé. Aucun choix modifié.');
        return;
      }
      const applied = await restoreArtworkPreferences(text);
      message(applied ? quantity(changed,'choix enregistré','choix enregistrés')+' · '+fmt(pending)+' en attente d’image.'
        : 'Les préférences ont changé dans un autre onglet. Aucun remplacement effectué.');
    },true);
  };
  $('select').onclick = () => $('files').click();
  $('directory').hidden = !('webkitdirectory' in $('folder'));
  $('directory').onclick = () => $('folder').click();
  for (const id of ['files','folder']) $(id).onchange = e => {
    load(Array.from(e.target.files)); e.target.value = '';
  };
  $('export-fr').onclick = () => download('titres-francais-a-verifier.csv', frenchReviewCsv(matches));
  $('export').onclick = () => downloadMissing(cards);
  $('export-selection').onclick = () => downloadMissing(matches,true);
  function downloadMissing(rows, filtered=false) {
    download(filtered ? 'illustrations-manquantes-selection.csv' : 'illustrations-manquantes.csv', missingCsv(rows));
  }
  function download(name, data, type='text/csv;charset=utf-8') {
    const link = document.createElement('a');
    link.download = name;
    link.href = URL.createObjectURL(new Blob([data],{type}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  }
  if (!storageReady) message('Le stockage local est désactivé. Les cartes incluses restent disponibles.');
  if (fromDeck) {
    $('close').textContent = 'Retour au Deck';
    $('scope').value = 'deck';
    const ids = new Set(deck().map(nativeArtworkId));
    if (cards.some(row => ids.has(row.id) && sourceOf(row) === 'missing')) $('filter').value = 'missing';
  }
  lock(false);
  counts();
  filter();
  root.scrollTop = 0;
  return { dismiss };
}

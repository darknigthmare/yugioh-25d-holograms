# Cartes et duel · V20 du 20 décembre 2026

La version de départ est la V19, révision `d1ee19f`. Les pourcentages ci-dessous portent sur les entrées du catalogue embarqué. Une entrée peut partager son identifiant KONAMI avec une autre impression. Un lien vers une fiche, un portrait 3D ou un emblème ne compte jamais comme une illustration locale.

## Trouver une carte et vérifier ses éditions

Dans Bibliothèque, saisir `DUAD-FR059`, `CID 21470`, `00000483` ou « Téléportation Parallèle » donne accès à la même fiche. Les filtres TCG montrent notamment les changements depuis la V19 et les dépassements de limite du Deck. Un fichier personnel peut porter un code d’édition ou un CID si celui-ci ne désigne qu’une entrée. En cas d’ambiguïté, utiliser le nom de fichier de l’inventaire. Le jeu vérifie le numéro et le décodage. Le dessin et son adéquation à l’impression restent à contrôler visuellement.

| Indicateur | V20 | Taux |
|---|---:|---:|
| Au moins un tirage identifié | 14 356 / 14 356 | 100 % |
| Au moins un code d’édition | 14 240 / 14 356 | 99,19 % |
| Numéro imprimé renseigné | 14 349 / 14 356 | 99,95 % |
| Lien direct vers une fiche KONAMI | 14 350 / 14 356 | 99,96 % |
| Nom français du catalogue ou d’une édition imprimée | 14 016 / 14 356 | 97,63 % |
| Recherche en français, alias du jeu vidéo inclus | 14 215 / 14 356 | 99,02 % |
| Face complète ou illustration recadrée | 498 / 14 356 | 3,47 % |
| Face complète | 406 / 14 356 | 2,83 % |
| Monstre avec image locale pour comparaison | 105 / 9 375 | 1,12 % |

Les 133 entrées qui restaient à identifier en V19 se répartissent entre 17 cartes ayant reçu 30 codes et 116 entrées rattachées uniquement à des tirages historiques sans numéro. Les 16 produits japonais référencés totalisent 714 associations avec 639 entrées du moteur. Au total, l’index contient 73 582 associations avec 73 494 codes distincts. Il ne dresse pas la liste exhaustive des réimpressions. Les six fiches sans CID confirmé restent signalées comme telles. Les 209 noms français supplémentaires comprennent dix titres d’éditions imprimées et 199 alias de Master Duel utilisés pour la recherche. Les sources et empreintes des rapprochements figurent dans [le relevé V20](artifacts/card-identities-v20.json).

L’entrée 36996508 partage le CID 4041 avec 46986414. Le fichier du projet dans `docs/audits/artifacts/multireference-monsters-2026-10-13/references/36996508.jpg` est repris à l’identique. La nouvelle association fait passer le total de 497 à 498 entrées couvertes, dont 92 recadrages. Il reste 13 858 entrées sans image locale fournie. Aucun dessin n’a été généré pour combler les trous.

## Construire un Deck et conserver sa collection

- Dans Créer mon Deck, ouvrir le panneau YDK. Coller le texte ou sélectionner un fichier, vérifier le résultat et confirmer le remplacement. Une erreur de carte, de section, de limite ou de taille empêche le remplacement. Si le Deck change entre la vérification et la confirmation, relancer la vérification. Il reste possible d’exporter un brouillon.
- L’index TCG contient 13 849 entrées, dont 13 693 autorisées à un exemplaire ou plus. Les 256 restrictions de la [liste Advanced du 19 octobre](https://www.yugioh-card.com/en/limited/list_2026-10-19/) concordent avec les tables Neuron française et anglaise consultées le 20 décembre. On compte 156 interdictions, 93 limitations à un et 7 à deux. Les 45 différences avec la V19 comprennent 43 changements de statut et deux écarts avec le précédent tableau embarqué. La carte 13203964 est admise à un exemplaire à partir du 11 novembre. Les données de sorties régionales reposent encore sur le catalogue du 8 octobre, avec cette admission différée.
- Les matchs sauvegardés avec les listes de mai et de septembre gardent leurs propres règles. Le contenu des 50 produits reste lié à sa date de référence, le 8 octobre. Une interdiction ultérieure ne supprime ni les exemplaires détenus ni leur finition. Pour Village Secret des Magiciens, la fiche reste consultable et l’ajout au Deck TCG est bloqué. Les 394 cartes de collection conservent leurs 1 057 associations de rareté répertoriées.

## Jouer sur le terrain

Quand un effet demande de déclarer un nom, toucher une carte autorisée de la main ou une carte visible sur le terrain, puis confirmer. La recherche par nom, numéro, CID et code d’édition reste disponible. L’IA évalue mieux les occasions d’annuler une Invocation avec 19 cartes en Main Phase. Elle tient compte du coût et du contexte. Le moteur natif conserve la décision de légalité.

Entre deux duels, la recherche du Side Deck aide à choisir une carte à échanger. Une correction conserve le score lorsque le joueur abandonne tôt pendant le tour de l’IA. Le parcours de contrôle en trois duels reproduit une défaite, une victoire par Exodia après échange de la cinquième pièce, puis un abandon pour un score final de 1 à 2.

## Portée des contrôles

- Les quatre groupes Node totalisent 5 040 tests réussis, sans échec, abandon ni omission. Les 35 nouveaux scénarios natifs de réponse à une Invocation et leur test unitaire sont compris dans ce total.
- Les 13 849 entrées TCG s’initialisent chacune dans une instance de duel isolée. L’audit du format vérifie les restrictions, les trois Decks préconstruits, 24 configurations de campagne et 14 cas de cycle de Match. [Rapport du format](artifacts/tcg-advanced-2026-12-20.json)
- Les 339 Terrains ont une référence locale et au moins trois séquences recensées par carte. Les parcours Chromium couvrent le bureau et les petites largeurs de 390 et 320 pixels. Les contrôles incluent la bibliothèque, le YDK, les annonces, neuf fins de tour, le Match et la reprise.
- Ces mesures ne certifient ni toutes les interactions de règles ni la fidélité visuelle des modèles. Les contrôles de navigateur utilisent Chromium avec rendu logiciel. Le rendu sur matériel mobile et les performances de chargement des gros fichiers restent à mesurer.

## Reproduire les contrôles

Après installation des dépendances, lancer les commandes suivantes à la racine du dépôt. Les parcours navigateur nécessitent Python, Playwright et Chromium.

```sh
python3 scripts/tcg-banlist-diff.py --check
node scripts/audit-tcg-complete-format.mjs
npm run audit:field-assets
npm run build
python3 -B scripts/audit-artwork-library.py --output /tmp/v20-bibliotheque
python3 -B scripts/audit-deck-exchange.py --output /tmp/v20-ydk
python3 -B scripts/audit-board-announce.py --output /tmp/v20-annonces
python3 -B scripts/audit-board-discard.py --width 1440 --width 390 --width 320 --output /tmp/v20-defausse
python3 -B scripts/audit-match-full.py --output /tmp/v20-match
python3 -B scripts/audit-match-resume.py --output /tmp/v20-reprise
```

## Prochaines priorités

1. Vérifier les six CID et les sept numéros imprimés non confirmés. Rechercher des sources pour les 141 noms français manquants, dont huit dans le catalogue TCG. Contrôler les nouvelles sorties régionales.
2. Étendre les scénarios d’interactions entre effets simultanés, Chaînes et calcul des dommages. Réduire les décisions encore présentées sous forme de listes.
3. Rapprocher les images fournies des entrées restantes avec un contrôle par impression, en priorité pour les cartes jouées. Vérifier les cadrages des modèles sur les références disponibles.
4. Mesurer les temps de chargement, l’usage mémoire et la lisibilité du plateau sur téléphone physique.

# Cartes et Duel V31 • 26 décembre 2026

Référence de comparaison V30 au commit `4af1caf`. Chaque taux correspond à un ensemble précis de contrôles. La couverture globale des règles du TCG et la fidélité visuelle de chaque carte restent à établir.

| Chantier et mesure | V30 | V31 |
|---|---:|---:|
| 1. Choix de trois attaquants | 12/24 | 24/24 (100 %) |
| 1. Deux attaques d’un même monstre et une attaque alliée | 14/24 | 24/24 (100 %) |
| 2. Protection temporaire et immunités pendant la Damage Step | 12/40 | 40/40 (100 %) |
| 3. Sélections confirmées sur la pile Xyz projetée | 0/336 | 336/336 (100 %) |
| 3. Réponses dans l’ordre choisi, bandeau inclus | 336/336 | 336/336 (100 %) |
| 4. Trois Chaînes successives avec dépenses et LP attendus | 0/384 | 384/384 (100 %) |
| 5. Codes d’édition distincts vérifiés, ambiguïtés comprises | — | 73 497/73 497 (100 %) |
| 5. Terrains illustrés | 339/344 | 339/344 (98,55 %) |
| 6. Appels de dessin avec six effets mixtes | 50 | 35 (−30 %) |
| 7. Effets de groupe testés des deux points de vue | — | 22/22 (100 %) |
| 7. Signatures sonores du répertoire de Duel | 71 | 81 |
| 8. Types de sélection partielle conservés | 3/5 | 5/5 (100 %) |
| 8. Entrées du journal détaillé retrouvées sur six reprises | 0/51 | 51/51 (100 %) |

## 1, 2 et 4 · Combat et réponses

Les mêmes 472 positions déterministes sont jouées sur les deux versions avec le moteur WASM local. La V30 réussit 38 scénarios (8,05 %), la V31 en réussit 472. Les Decks réduits et les positions préparées servent à isoler les décisions. Ces résultats ne donnent pas un taux de victoire en tournoi.

L’IA compare jusqu’à trois déclarations d’attaque sur cibles visibles. Elle privilégie la victoire immédiate puis l’élimination des défenseurs, l’économie des Matériels et les dégâts. Le moteur reste seul habilité à proposer chaque attaque. Un contrôle supplémentaire de 112 duels confirme la seconde attaque libre de 12 monstres et la seconde attaque réservée aux monstres de quatre autres. Les contrôles incluent Absorption de Compétence, les LP et le refus d’une troisième attaque.

Les 40 combats avec protection couvrent les effets annulés, les immunités, les dégâts mortels et huit expirations de la protection de Bye Bye Damage au combat suivant. Les 384 essais de Chaînes enchaînent une pioche, des dégâts fixes puis Trou Noir ou Raigeki. Dans la moitié des essais, deux réponses sont disponibles. La survie seule passe de 64/384 à 384/384. Le critère du tableau ajoute les dépenses et la séquence des activations.

L’IA réévalue les informations publiques à chaque demande. Elle ne lit pas la prochaine carte adverse. Pour les quatre Magies de dégâts testées, elle peut conserver une réponse si ses LP dépassent le double des dégâts de base. Les attaques supplémentaires conditionnelles, certains dégâts perçants et les multiplicateurs de dégâts demandent encore des contrôles.

## 3 · Détachement Xyz sur le plateau

Touchez le monstre, choisissez un Matériel numéroté sur la pile puis confirmez. Les flèches du clavier permettent de changer de choix. Le bandeau reste disponible pour la recherche, les demandes mixtes et les cas où le plateau manque d’espace.

Les 336 sélections sur plateau simulé couvrent les deux points de vue et les sept zones par camp. Elles incluent 96 choix en Zone Monstre Extra et 168 sélections doubles. Dans 28 autres duels WASM, deux exemplaires portent le même nom. Le moteur détache l’exemplaire demandé, garde l’autre sous Gagaga Cowboy et applique 800 points de dommages. Les trois parcours Chromium en TCG Advanced vérifient chacun deux détachements, dont un avec Cyclone Spatial, à 320, 390 et 1 440 px. Les 15 cibles mesurées font au moins 44 × 44 px.

## 5 · Illustrations et éditions

La Bibliothèque reconnaît 73 409 codes uniques et refuse les 88 codes ambigus parmi les 73 497 codes distincts du catalogue. Un fichier importé avec un code d’édition doit conserver cette édition lors de sa réparation. La fiche et le CSV rappellent le code déclaré. Le nom du fichier ne prouve pas l’identité du dessin. Les anciens imports par identifiant numérique ou CID restent utilisables. Sur trois formats, les six réparations réussissent et trois remplacements par une autre édition sont refusés.

Les 1 375 fichiers distribués se décodent et leurs empreintes sont inchangées. Parmi les 14 356 cartes, 406 faces complètes et 92 illustrations seules sont disponibles (3,47 %). La recherche locale dans 74 archives n’a retrouvé aucun autre original utilisable. Aucune illustration de remplacement ni aucun nouveau modèle de monstre n’a été ajouté.

Les 329 Terrains du périmètre TCG sont illustrés. Cinq fiches supplémentaires hors de ce périmètre restent sans image. Leur import a été vérifié avec des fichiers temporaires vierges sur cinq caméras et trois largeurs, soit 75 projections. Ces fichiers de test sont exclus de la distribution.

| Terrain au catalogue | Code accepté pour un import JPG, PNG ou WebP | CID |
|---|---|---:|
| Capsule Monster Chess | VJMP-JP291 | 23409 |
| Reindsurm Carnation | IMPH-JP056 | 23867 |
| The Deep Forest of the White Crow | IMPH-JP059 | 23870 |
| Salamangreat Shrine | IMPH-JP062 | 23873 |
| Autumn | IMPH-JP071 | 23882 |

## 6 · Rendu 3D

Dans **Fluidité 3D**, cochez **Six effets simultanés** pour mesurer deux effets Xyz, deux effets de compteurs et deux annulations sur l’appareil utilisé. Le rapport JSON compare les modes Standard et Éco lorsque leurs résolutions diffèrent. Il indique le nombre d’images, le 95ᵉ percentile, les appels de dessin et les triangles. Le réglage à trois effets de Jetons reste disponible.

Avec six effets mixtes, le rendu passe de 50 à 35 appels de dessin et de 49 à 34 géométries, à 3 460 triangles constants. Le premier essai à 31 appels modifiait la transparence des cristaux de compteur. Leur ordre de rendu est préservé dans la version retenue. Les 12 comparaisons de pixels à progression fixe sont identiques avec zéro, un, trois et six effets sur les trois largeurs. Les mesures de temps sont effectuées séparément dans Chromium avec SwiftShader.

Trois passages de 36 images par version à 390 × 604 px donnent une moyenne de 36,40 puis 35,47 ms et une médiane de 34,15 puis 32,65 ms. Le 95ᵉ percentile passe de 47,9 à 47,6 ms. Ces mesures synchronisées de la scène WebGL isolée dépendent de la charge de la machine. Elles ne démontrent pas un gain de fréquence sur téléphone physique. Aucun appareil physique n’était connecté.

## 7 · Retours au Deck et bannissements

Les départs sont regroupés par Maillon résolu. Quarante cartes quittent 17 emplacements dans les onze positions testées, vérifiées du point de vue de chaque joueur. Le Cimetière reçoit un repère par camp, avec le nombre de cartes concernées. Le journal reste accessible en mouvement réduit. Le son tient compte du nombre de cartes de chaque côté. Les indices dans les piles, les identités des cartes cachées et l’ordre du Deck restent hors du signal collectif.

Les quatre sources de bannissement sont Libération d’Âme, Carbonisation, Fiend Comedian et Système H.S. Ce dernier regroupe le Terrain et le Cimetière. Les sept sources de retour au Deck sont Force de Miroir de la Noyade, Dispositif d’Échappement Obligatoire, Pot d’Avarice, Jarre d’Avarice, La Prophétie de la Transmigration, Pot de Bienveillance et Livre de Magie Dissimulé. Les coûts, effets annulés, bannissements cachés et redirections vers l’Extra Deck sont exclus.

## 8 · Sauvegarde et reprise

Reprenez une partie dans le même navigateur, sur la même adresse et le même port. La sauvegarde garde désormais les sélections de placement et de condamnation de zones, en plus des cartes, sommes et Sacrifices. Les indices sont vérifiés avant restitution. Le moteur attend toujours la confirmation du joueur.

Les six parcours de reprise à trois largeurs retrouvent les 51 entrées détaillées, les 15 lignes filtrées, les 15 résultats et les 21 effets de zone. Quatre duels supplémentaires rejouent 206 réponses du moteur. Les cinq parcours existants couvrent le Duel libre, le TCG Advanced, le Match Swiss, la campagne et une sélection partielle.

Le journal public est reconstruit, les filtres par catégorie, camp et tour sont rétablis. Limites de 64 entrées détaillées, 180 lignes de combat et 24 lignes par liste de résultats ou d’effets de zone. Les deux Decks et les décisions restent dans le stockage local, dans la limite de 2 048 réponses et de 524 288 caractères. Une version compatible est nécessaire. Le temps Swiss continue à courir. Le bac à sable et la relecture des anciennes animations restent exclus.

## Vérifications

**5 871 tests Node.js 24 réussis** en cinq lots, sans échec, annulation ni test ignoré. Les 14 356 cartes, dont 13 849 du catalogue TCG, atteignent la première décision du moteur. Les 339 projections natives de Terrain passent. Le tableau de suivi conserve 34 indicateurs au maximum sur 52. La liste TCG intégrée date du 19 octobre 2026 avec l’entrée différée du 11 novembre.

Commandes depuis le dépôt avec les dépendances, Python, Chromium et Playwright installés.

```sh
npm run check
npm run audit:progress
npm run audit:security
node scripts/audit-native-battle-sequences.mjs
node scripts/audit-artwork-editions.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-french-review.mjs ../titres.csv
python3 scripts/audit-board-xyz.py --width 320 --width 390 --width 1440 --output ../xyz
python3 scripts/audit-active-duel-resume.py --output ../reprise
python3 scripts/audit-board-duel-events.py zones --resume --width 1440 --width 390 --width 320 --output ../zones
python3 scripts/audit-board-duel-events.py hud --resume --width 1440 --width 390 --width 320 --output ../journal
python3 scripts/audit-artwork-verification.py --output ../imports
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
```

## Huit priorités suivantes

1. Étendre l’anticipation aux attaques supplémentaires sous condition et aux attaques de chaque monstre adverse.
2. Tester les dégâts perçants, doublés, réduits et redirigés pendant le même combat.
3. Permettre les transferts de Matériels entre deux piles Xyz depuis le plateau.
4. Évaluer les Chaînes où le premier effet modifie les coûts ou les réponses légales des suivants.
5. Conserver plusieurs éditions personnelles d’une même carte et associer les cinq fichiers de Terrain lorsqu’ils seront disponibles.
6. Mesurer les effets mixtes sur appareils physiques et isoler les ralentissements en résolution élevée.
7. Étendre le regroupement aux retours à l’Extra Deck et aux effets de récupération collective.
8. Restaurer les choix d’ordre en cours et vérifier la reprise après une longue série de Chaînes.

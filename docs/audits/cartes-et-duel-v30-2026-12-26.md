# Cartes et Duel V30 • 26 décembre 2026

La comparaison prend pour référence la V29 au commit `d255d83`. Les pourcentages ci-dessous portent chacun sur un ensemble d’essais ou de ressources identifié. Ils ne mesurent ni un taux de victoire ni la fidélité à l’ensemble du TCG.

| Chantier et mesure | V29 | V30 |
|---|---:|---:|
| 1. Deux attaques avec la dépense de Matériels attendue | 16/32 | 32/32 (100 %) |
| 2. Ordre des cibles et protection réévaluée | 0/48 | 48/48 (100 %) |
| 3. Calculs accessibles pour quatre ou cinq cartes | 168/2 886 | 2 886/2 886 (100 %) |
| 4. Contre-Piège conservé pour la deuxième Chaîne, coût et LP vérifiés | 8/96 | 96/96 (100 %) |
| 5. Images disponibles pour les cartes du catalogue | 498/14 356 | 498/14 356 (3,47 %) |
| 5. Remplacements ciblés de fichiers absents ou illisibles | — | 6/6 (100 %) |
| 6. Appels de dessin avec six effets de Jetons | 50 | 20 (−60 %) |
| 7. Effets de déplacement collectif, deux points de vue | — | 16/16 (100 %) |
| 7. Signatures sonores du répertoire de Duel | 63 | 71 |
| 8. Missions reprises avec journal et objectifs concordants | — | 12/12 (100 %) |

## 1, 2 et 4 · Choix de l’adversaire

Les 176 duels natifs comparent les mêmes positions préparées et les mêmes critères sur les deux versions. La V29 en réussit 24 (13,64 %), la V30 en réussit 176. Les Decks réduits permettent d’isoler une décision. Certains scénarios utilisent des cartes interdites en tournoi.

- L’IA compare deux attaques sur les cibles visibles et recalcule ses choix à chaque demande. Les 32 essais de Numéro 37, 62, S39 et C73 consomment au total 20 Matériels contre 40 auparavant.
- Dans 40 cas avec Drillroid, le choix dépend de la présence de Mira, Buio ou Dragonmaid Cehrmba. Huit autres essais vérifient que l’IA renonce à poursuivre une attaque devenue inutile après un changement de contrôle de Mira.
- Une première Chaîne de pioche précède Trou Noir ou Raigeki. L’IA réserve une réponse coûteuse à la deuxième menace, sans lire les cartes cachées. La seule survie du monstre passe de 48/96 à 96/96. Le critère plus strict du tableau inclut la séquence des activations et le coût.

## 3 · Sélections sur le plateau

Le bandeau permet de modifier un rang, de revenir sur un remplacement et de parcourir les calculs possibles avant confirmation. Les valeurs illustrent la sélection. Seules les cartes confirmées sont envoyées au moteur, dans l’ordre choisi.

Sur un plateau simulé, les 168 sélections à valeurs multiples donnent accès à 1 590 calculs pour quatre cartes et 1 296 pour cinq. Au-delà de 256 combinaisons brutes, l’interface revient à un exemple dans la limite de 32 cartes et de 4 096 sommes simultanées.

Les six duels dans Chromium vérifient le paiement de Tokusano Shinkyojin, l’échange d’exemplaires, l’annulation et la pioche à 320, 390 et 1 440 px. À 320 px, le débordement horizontal passe de 88 et 182 px à zéro. Un défilement vertical de 26 px reste utile à 320 × 568 px. Ces duels en mode libre testent un paiement de Niveaux. Ils ne valident pas chaque procédure d’Invocation.

## 5 · Bibliothèque

Dans **Bibliothèque → Vérifier mes imports**, ouvrez une fiche signalée pour remplacer son fichier absent ou illisible. Le contrôle vérifie l’identifiant et le décodage. La transaction refuse de remplacer un fichier valide réparé entre-temps dans un autre onglet. Les trois largeurs totalisent 18 diagnostics, six réparations et trois conflits évités. L’édition et le contenu du dessin restent à vérifier visuellement.

Les empreintes des 1 375 fichiers distribués sont inchangées et tous se décodent. Plusieurs fichiers peuvent concerner une même carte. Le catalogue contient 406 faces complètes et 92 illustrations recadrées. La recherche par identifiants dans 72 archives locales n’a retrouvé aucun autre original utilisable pour les 13 858 cartes restantes. Aucun visuel de substitution n’a été ajouté.

- Terrains illustrés et projetés sur le plateau • 339/344 (98,55 %), dont 329/329 dans le périmètre TCG.
- Jetons avec leur propre image • 143/240 (59,58 %). Noms retrouvés dans les effets français • 239/240 (99,58 %).
- Recherche française, annonces et alias compris • 14 234/14 356 (99,15 %). Fiches KONAMI identifiées • 14 350/14 356 (99,96 %).

## 6 et 7 · Rendu et effets de groupe

Six motifs répétitifs partagent leur géométrie de rendu. Trois effets de Jetons passent de 32 à 20 appels et six de 50 à 20, avec 2 528 triangles dans ce dernier cas. Les 12 comparaisons de pixels à progression fixe couvrent zéro, un, trois et six effets à trois largeurs. Les images sont identiques dans cette pose de la caméra joueur. À 390 px, les 36 mesures par version sous Chromium et SwiftShader donnent une moyenne de 36,01 puis 33,33 ms et un 95ᵉ percentile de 56,8 puis 45,8 ms. Les résultats sur appareil physique restent à mesurer.

Quatre sources de retour en main et quatre sources de bannissement regroupent les départs du Terrain par Maillon résolu. Le HUD, le plateau 3D et le son utilisent les emplacements publics confirmés. Les cartes cachées restent anonymes. Un renvoi à l’Extra Deck ne compte pas comme un retour en main. Le journal reste disponible en mouvement réduit. Le contrôle WebGL porte sur huit effets, 22 emplacements et trois instants par effet. Les départs du Cimetière restent hors de ce regroupement.

## 8 · Sauvegarde locale

Utilisez **Options → Sauvegarder et quitter**, puis **Reprendre le Duel** au menu. La reprise reconstruit les objectifs et le journal public à partir des réponses du moteur. Les 12 missions vérifiées totalisent 122 réponses et 58 entrées du journal. Les indices d’une sélection de cartes, de Sacrifices ou d’une somme sont revalidés avant restitution. Les cinq parcours navigateur couvrent le Duel libre, le TCG Advanced, le Match Swiss, la campagne et une sélection partielle avec paiement unique.

Le stockage dépend du profil, de l’adresse, du port et d’une version compatible. Il contient les deux Decks et les décisions. Limites de 2 048 réponses et de 524 288 caractères, avec 180 entrées du journal de combat au maximum, marqueur de reprise compris. Le chronomètre Swiss continue. Le bac à sable, les animations passées et le journal détaillé du HUD restent exclus.

## Vérification

Les cinq lots Node.js 24 totalisent **5 842 tests réussis**, sans échec, annulation ni test ignoré. Les 14 356 cartes du catalogue, dont 13 849 du périmètre TCG, atteignent la première décision du moteur. La liste TCG intégrée date du 19 octobre 2026 avec l’entrée différée du 11 novembre. Le tableau de suivi conserve 34 indicateurs au maximum sur 52. Les tests de cette version sont comptés séparément.

Commandes de contrôle depuis le dépôt avec ses dépendances, Python, Playwright et Chromium installés.

```sh
npm run check
npm run audit:progress
npm run audit:security
node scripts/audit-native-battle-plans.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-catalogue-start.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-french-review.mjs ../titres-a-verifier.csv
python3 scripts/audit-board-extra.py --four --width 320 --width 390 --width 1440 --output ../quatre
python3 scripts/audit-board-extra.py --five --width 320 --width 390 --width 1440 --output ../cinq
python3 scripts/audit-active-duel-resume.py --output ../reprise
python3 scripts/audit-artwork-verification.py --output ../imports
python3 scripts/audit-token-duel.py --camera-tour --output ../jetons
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-board-duel-events.py chain --width 1440 --width 390 --width 320 --output ../chaines
```

## Huit priorités suivantes

1. Étendre l’anticipation à trois attaquants et aux attaques multiples d’un même monstre.
2. Tester les protections qui changent au milieu de la Damage Step.
3. Manipuler les Matériels superposés d’une Invocation Xyz directement sur la pile du plateau.
4. Comparer plusieurs réponses possibles sur trois Chaînes successives.
5. Contrôler les variantes par édition et intégrer les cinq illustrations de Terrain quand leurs fichiers seront disponibles.
6. Mesurer les effets simultanés sur téléphone physique et optimiser les effets mixtes.
7. Étendre le regroupement aux bannissements depuis le Cimetière et aux retours dans le Deck.
8. Restaurer les choix de zones en cours et les filtres du journal détaillé.

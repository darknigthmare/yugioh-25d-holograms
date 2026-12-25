# V17 du 15 décembre 2026 · Décisions sur le plateau et Terrains

La base de comparaison est la V16 `0f02a68`. Le catalogue Advanced et la liste des restrictions embarquée restent ceux du relevé du 8 octobre 2026. La V17 conserve les identités de cartes et les recettes des produits.

## En duel

Touchez la carte ou la pile éclairée pour examiner les effets disponibles. Lorsqu’une seule carte propose plusieurs réponses, ses choix restent groupés. Une question d’activation permet d’accepter ou de refuser. En présence de plusieurs déclencheurs simultanés, renoncer aux effets restants est une décision distincte du passage de priorité. Une liste reste disponible pour les demandes qui ne peuvent pas être placées sur le plateau.

L’adversaire contrôlé par le jeu traite davantage d’effets simultanés au Cimetière. Il sait notamment répondre avec Illusionniste d’Effet ou Infinie Éphémère au monstre qui a déclenché le maillon adverse, quand le moteur l’autorise. L’illustration alternative conserve son identifiant pour le paiement. Le choix reste une stratégie de l’IA, pas une obligation de règle pour le joueur.

Quatre signaux visuels et sonores indiquent le passage en Attaque et en Défense, l’ajout de Matériels Xyz et leur détachement vers le Cimetière. Le dernier signal vise un monstre déjà sur le Terrain. Le journal conserve les 24 derniers événements de zone publics. Le lecteur d’écran peut annoncer l’événement même lorsque le mouvement est réduit.

## Mesure des Terrains

| Indicateur | V16 | V17 |
|---|---:|---:|
| Terrains avec trois séquences de jeu distinctes ou plus | 31 / 339 | 339 / 339 |
| Contrôles d’effet réussis | 719 | 1 028 |
| Séquences distinctes selon les messages et décisions du moteur | 718 | 1 027 |
| Remplacements face cachée réussis, comptés séparément | 678 / 678 | 678 / 678 |
| Terrains admissibles dans le format TCG embarqué | 328 / 339 | 328 / 339 |

Les 309 nouveaux contrôles comprennent 140 cas dans le lot F, 42 dans chacun des lots G, H, I et J et un cas complémentaire. Les deux vérifications historiques portant sur les mêmes actions de Dream Mirror of Terror ne valent qu’une séquence dans l’Atlas. Leurs requêtes couvrent aussi Dream Mirror of Joy. Le nouveau contrôle vérifie que quatre Jetons invoqués simultanément par Bouc Émissaire déclenchent une seule fois les 300 points de dégâts.

Le décompte compare les messages et les décisions du moteur. Il ignore les descriptions et les lectures supplémentaires de l’état du plateau. Les scripts de Duel Tower et Dice Dungeon utilisent les corrections déjà enregistrées avec leurs empreintes. Les contrôles historiques sont rattachés au fichier de référence par SHA-256 et à la version du moteur. Le script de vérification conserve les cas historiques avec leur propre provenance. Les résultats décrivent les interactions testées et ne certifient pas toutes les combinaisons possibles du TCG.

## Guide des packs

Sur la fiche d’un produit, choisissez **Voir les raretés**. Pour un produit contenant plusieurs lots, sélectionnez un lot puis une rareté et une carte. Les pourcentages indiquent la probabilité de la finition à chaque emplacement selon les poids du jeu. Les doublons et les réservations modifient ensuite le choix du numéro. Les taux commerciaux réels ne sont pas connus.

Le mode standard propose uniquement des paires carte et rareté référencées. Le mode libre conserve les anciennes recettes de proxies de cartes existantes. Le contrôle par affectation de cartes distinctes vérifie les 29 038 possibilités du mode standard et les 44 589 possibilités du mode libre. Les Decks fixes autorisent les répétitions. La Série Gold réserve Force de Miroir avant ses Communes, même si sa position dans le paquet est plus tardive.

Le bouton **Comparer** superpose le scan local à sa version avec traitement de surface. Le curseur partage les deux vues et le réglage de lumière fonctionne aussi au clavier. Cette comparaison ne mesure ni le gaufrage d’une carte physique ni l’identité de l’illustration entre éditions.

## Avatars et modèles

Le sélecteur d’avatars précise les prochains objectifs de déblocage, les conditions de campagne et les médailles. Onze avatars sont accessibles au départ. Les tests utilisent une sauvegarde temporaire pour vérifier les déblocages, la navigation et la conservation du choix. Aucun objectif du profil réel du joueur n’est modifié par ces tests.

Onze modèles d’oiseaux ont reçu un nouveau plumage, des pattes et des becs détaillés, ainsi que des ailes articulées. Leurs géométries d’attaque passent de 59 540 à 89 138 triangles au total. Neuf planches de portraits ont été réactualisées. Sur une projection complémentaire à 320 pixels dans la caméra Console, un sommet du faucon dépasse théoriquement de 0,02 pixel à 2,5 % de l’attaque. Les contrôles de cadrage sur terrain vide ne mesurent pas les occultations entre voisins.

## Reproduire les contrôles

- `npm run test` pour la suite Node. Les tests de bataille, de chaînes et de dés peuvent régénérer leurs traces locales.
- `node scripts/field-atlas-evidence.mjs` puis `node scripts/audit-duel-progress.mjs` pour contrôler les données de l’Atlas et du bilan.
- `node scripts/audit-sealed-draws.mjs` pour comparer les tirages des deux modes. Les essais par emplacements sont dans `tests/sealed-guides.test.mjs`.
- `npm run audit:field-assets`, `npm run audit:security` et `npm run build` pour les ressources et la compilation.
- Après compilation, les scripts Python `scripts/audit-sealed.py`, `scripts/audit-duelist-avatar-goals.py`, `scripts/audit-board-discard.py` et `scripts/audit-field-perspective.py` utilisent Playwright et Chromium pour les parcours sur le site local.

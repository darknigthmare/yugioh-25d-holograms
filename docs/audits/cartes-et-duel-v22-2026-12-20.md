# Duel 2.5D · Bilan V22 du 20 décembre 2026

Le périmètre est celui du catalogue embarqué. Cette version conserve les 14 356 identités de la V21. Elle ne modifie ni les droits de jeu en TCG ni les images livrées. Les taux ci-dessous mesurent des opérations précises. Aucun test de démarrage ne suffit à garantir tous les effets d’une carte.

## Jeu et collection

| Fonction contrôlée | V21 | V22 |
| --- | ---: | ---: |
| Terrains consultables dans l’Atlas | 339/344 | 344/344 |
| Terrains avec au moins trois séquences distinctes vérifiées | 339/344 | 344/344 |
| Remplacement par un Terrain posé face cachée | 339/344 | 344/344 |
| Jetons donnant accès à une carte génératrice | 238/240 | 240/240 |
| Titre français publié ou annoncé pour les fiches avec un code -FR | 13 943/13 949 | 13 949/13 949 |
| Recherche en français avec les alias et annonces | 14 215/14 356 | 14 234/14 356 |
| Numéros documentés, sources communautaires comprises | 14 349/14 356 | 14 350/14 356 |
| Pièges conservés par l’IA sous Décret Royal dans les essais | 0/21 | 21/21 |

L’Atlas comprend les 339 Terrains illustrés et cinq fiches textuelles supplémentaires. Les identifiants du moteur sont 24056179, 101403056, 101403059, 101403062 et 101403071. Les cinq fiches donnent accès aux textes, aux résultats des essais et à l’ajout en Duel libre. Le jeu prend en compte les identités partagées pour la limite de trois exemplaires. Sur les 344 Terrains, 327 sont autorisés dans le format TCG intégré, deux sont interdits et quinze sont hors du catalogue TCG.

Le relevé des Terrains illustrés regroupe 406 scénarios initiaux et 622 essais complémentaires. Les cinq autres Terrains ont fait l’objet de 15 séquences distinctes et de cinq remplacements dans le moteur WebAssembly. Le relevé antérieur est conservé séparément pour distinguer les essais de chaque version.

L’Atlas des Jetons donne accès à 429 associations avec 243 cartes génératrices distinctes. Les deux variantes nouvellement reliées sont signalées. Seuls 143 Jetons ont une image propre. Les 97 restants gardent une fiche textuelle. Une image de génératrice, lorsqu’elle existe, reste identifiée comme telle.

## Décisions de combat

Les 126 essais croisent 21 Pièges, deux modes de décision (humain ou IA) et trois situations (attaque ordinaire, Décret Royal, immunité). L’IA économise ses 21 Pièges sous Décret Royal. Contre les attaquants insensibles retenus, elle en conserve 19 et utilise Lumenize et Enchanted Javelin pour leurs effets encore utiles. Le choix de la cible tient aussi compte de l’attaquant en cas d’égalité pour Widespread Ruin et du défenseur pour Lumenize. Les décisions proposées à l’humain restent celles du moteur. Ces essais ne couvrent pas toutes les chaînes et immunités conditionnelles.

## Recherche et données

- Les 73 585 associations entre cartes et codes d’édition sont retrouvées par recherche exacte. Les 73 497 codes distincts peuvent désigner plusieurs entrées. Les 116 fiches dépourvues de code d’édition sont accessibles via les identifiants de produits japonais. Essayer `PID 3301001`.
- Les 14 016 noms français répertoriés, les alias Master Duel et les 19 [titres annoncés par KONAMI pour Le Phénix Éternel](https://www.yugioh-card.com/eu/fr/product/immortal-phoenix/) sont distingués. La sortie annoncée pour le 28 janvier 2027 ne rend aucune carte jouable par anticipation. Il reste 122 fiches sans terme de recherche français.
- La recherche japonaise couvre 14 324 entrées, dont les 290 fiches liées à la base japonaise de KONAMI. Les sources et les empreintes des index sont fournies avec l’inventaire.
- Quatre anciennes fiches ont changé de numéro ou de référence d’édition. Le numéro 20240828 de Decoy est marqué comme communautaire, comme le numéro de Tyler. Six entrées n’ont pas de CID KONAMI confirmé. Les numéros du moteur, les numéros imprimés et les CID sont trois champs distincts.
- Le format Advanced utilise la [liste du 19 octobre 2026](https://www.yugioh-card.com/en/limited/list_2026-10-19/) et son entrée différée du 11 novembre. Les sorties régionales depuis le 8 octobre n’ont pas toutes été revues.

## Vérifications reproductibles

Les 5 260 tests Node répartis en cinq groupes ont réussi sans échec, annulation ni omission. Le dossier de contrôles contient les listes des fichiers, les journaux et les rapports des 16 contrôles de navigateur, dont neuf fins de tour, six reprises et un Match en trois Duels. Les contrôles d’affichage couvrent les largeurs de 320, 390 et 1 440 pixels. Le jeu a été compilé avec Vite.

```sh
npm run build
npm run audit:field-assets
npm run audit:progress
node scripts/audit-reference-distribution.mjs > references.json
node scripts/audit-supplementary-fields.mjs > terrains-supplementaires.json
node scripts/audit-catalogue-start.mjs 1/2 > start1.json
node scripts/audit-catalogue-start.mjs 2/2 > start2.json
node --test tests/native-attack-protections.test.mjs tests/supplementary-fields.test.mjs test/card-reference-search.test.js
```

Le contrôle de démarrage ouvre un Duel par entrée, vérifie la carte dans le moteur, atteint la première décision et libère la partie. Il a réussi pour 14 356 identités distinctes sans nouvelle tentative, dont 13 849 du catalogue TCG et 507 autres. Les restrictions de construction du Deck s’appliquent séparément.

## Priorités suivantes

1. Vérifier les 122 entrées sans terme français, les 32 titres japonais absents et les six CID sans correspondance confirmée.
2. Étendre les essais aux changements d’immunité pendant une chaîne, aux effets simultanés et aux décisions de l’IA face à plusieurs attaquants.
3. Compléter les cinq images de Terrain et les 97 images de Jeton à partir de fichiers authentifiés. Les 1 375 fichiers visuels livrés, variantes et miniatures comprises, sont identiques à la V21. Les 406 faces complètes et 92 recadrages représentent 498 cartes distinctes. Les 13 858 autres entrées restent textuelles. Aucun visuel de remplacement ni nouveau modèle 3D n’a été créé.

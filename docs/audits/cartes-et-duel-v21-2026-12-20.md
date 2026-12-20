# V21 du 20 décembre 2026

## Ce que voit le joueur

Les cartes, les Jetons et les emballages utilisent les visuels fournis qui correspondent à leurs identifiants. Sans fichier, une fiche affiche le nom, les caractéristiques et le texte disponibles. Une ancienne préférence de proxy ne réactive aucun dessin. La bibliothèque et les galeries proposent le zoom et les variantes disponibles. Les inspections publiques et privées résolvent le numéro exact de la carte. Elles ignorent les anciennes adresses d’images.

L’éditeur compte les références distinctes du Deck principal, de l’Extra Deck et du Side Deck. « Voir les images manquantes » ouvre la sélection dans la Bibliothèque. « Manquantes du filtre » exporte les identifiants à rechercher. Les fichiers personnels restent locaux au profil du navigateur. Le jeu vérifie l’identifiant et le décodage, sans pouvoir certifier le dessin.

Les modèles de personnages et de monstres générés sont désactivés dans les parcours du jeu. Le plateau conserve les indications de position, les effets de zone, les sons et les commandes de combat. Les profils affichent les noms, séries et conditions de déblocage. Onze sont disponibles au départ et 181 se débloquent. L’Atlas sépare les images des Jetons de celles des cartes qui les créent. Une carte génératrice illustrée peut être consultée séparément pour 96 des 97 Jetons sans visuel propre.

Les 50 produits simulés prennent leur illustration parmi les cartes de leur tirage. La collection permet de comparer le scan et la finition sélectionnée. L’ouverture et les effets de rareté sont des simulations.

## Couverture mesurée

| Périmètre | Disponibles | Part |
|---|---:|---:|
| Entrées avec au moins une édition identifiée | 14 356 / 14 356 | 100 % |
| Liens par identifiant KONAMI confirmé | 14 350 / 14 356 | 99,96 % |
| Recherche par titre français, y compris les alias du jeu vidéo | 14 215 / 14 356 | 99,02 % |
| Cartes avec face complète ou illustration recadrée | 498 / 14 356 | 3,47 % |
| Cartes TCG avec image | 483 / 13 849 | 3,49 % |
| Monstres avec image | 105 / 9 375 | 1,12 % |
| Magies avec image | 374 / 2 894 | 12,92 % |
| Pièges avec image | 19 / 2 087 | 0,91 % |
| Jetons de Duel avec image propre | 143 / 240 | 59,58 % |
| Terrains de l’Atlas avec illustration et face de carte | 339 / 339 | 100 % |
| Cartes des produits avec image | 394 / 394 | 100 % |
| Profils consultables par nom | 192 / 192 | 100 % |

Le catalogue et les images de cartes restent ceux de la V20. Les 406 faces complètes et 92 recadrages correspondent à 498 entrées distinctes. Les 13 858 autres entrées restent sans image incluse. Les six entrées sans CID confirmé conservent leurs références communautaires. Le catalogue contient 13 849 entrées TCG dont 13 693 autorisées à un exemplaire au moins dans le format intégré. La liste Advanced du 19 octobre 2026 tient compte du changement différé du 11 novembre. Toutes les publications régionales depuis le 8 octobre n’ont pas été revues.

L’Atlas comprend 327 Terrains jouables au format intégré, deux interdits et dix hors format. Cinq autres entrées de type Terrain hors TCG ne figurent pas dans l’Atlas. Les cinq angles de vue projettent les illustrations sur le plateau. Ces taux mesurent la présence de fichiers et le fonctionnement des commandes. Ils ne mesurent ni la fidélité des modèles 3D ni la proportion de toutes les interactions TCG implémentées.

## Combat et règles

Le moteur natif décide quelles actions sont légales. L’IA choisit désormais parmi 21 Pièges répondant à une déclaration d’attaque, contre trois auparavant. Elle évalue les dégâts, les autres attaquants et les cartes qu’elle peut préserver. Elle sait attendre la résolution d’un effet, préserver les Matériels d’Utopie pendant sa propre attaque gagnante et choisir un seul Pendulier de Combat parmi deux exemplaires. Elle ne prédit pas toutes les immunités ni les variations futures d’ATK.

## Reproduire les contrôles

- `npm run build` puis `node scripts/audit-reference-distribution.mjs > references.json` comparent les fichiers livrés aux sources locales. Le contrôle vérifie les 14 356 entrées, les chemins d’inspection, les Jetons, les Terrains et les couvertures. Les 1 375 fichiers vérifiés par SHA-256 comprennent les variantes et miniatures. Cette comparaison ne certifie pas la provenance éditoriale des dessins.
- `npm run audit:field-assets` vérifie les ressources des Terrains dans les sources. `npm run audit:progress` vérifie les compteurs. Les mesures de scénarios déjà publiées restent celles du relevé antérieur.
- Les 5 091 tests Node sont répartis en cinq groupes. Les listes et journaux figurent dans l’archive de contrôles. Les 268 tests de combat ciblés font partie de cette suite. Les anciens tests géométriques portent sur les modules conservés dans les sources.
- Les contrôles Chromium couvrent notamment les cinq caméras, le filtrage, les profils au clavier, les galeries, les ouvertures de produits, l’export ciblé des images manquantes et neuf fins de tour. Le match de trois Duels et les essais de reprise couvrent aussi le Side Deck et les changements de joueur initial.

La compilation limite les ressources publiques distribuées. Les anciens fichiers et outils de génération restent dans les sources pour les essais historiques. Un serveur de développement peut encore servir ces fichiers par adresse directe. Distribuer le dossier `dist` produit par Vite. Les versions antérieures et les imports personnels ne sont pas effacés.

## Prochaines priorités

1. Vérifier les six CID manquants, les éditions sans numéro et les mises à jour régionales du format.
2. Contrôler les prochains visuels fournis par numéro et par variante. Commencer par les cartes des Decks joués, les Pièges et les 97 Jetons sans image propre.
3. Étendre les scénarios de combat aux protections contre le ciblage, aux immunités et aux changements d’ATK en Chaîne.
4. Vérifier les cinq Terrains hors Atlas et leurs conditions d’accès sans les ajouter au format TCG par défaut.
5. Mesurer le chargement à froid sur mobile et fractionner les plus gros modules JavaScript avant de réévaluer les performances.

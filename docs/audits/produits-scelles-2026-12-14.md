# Boosters et collection · 14 décembre 2026

En V7, les 50 produits utilisent par défaut le mode **Raretés répertoriées**. Le [relevé des impressions](cartes-et-impressions-2026-12-14.md) décrit les références, la compatibilité avec les anciennes collections et les 233 modèles supplémentaires.

Dans la préparation de partie, choisissez **Ouvrir les packs**. Les ouvertures sont gratuites et illimitées. La collection, les préférences visuelles, les Decks et les résultats sont locaux au navigateur et à l’adresse utilisée. La collection n’impose aucune restriction au Duel libre.

## De l’ouverture à la partie

1. Filtrez le rayon ou parcourez les produits horizontalement. Le nom, la quantité et la garantie de chaque produit figurent sur sa fiche. **Voir les raretés** compare les rendus possibles pour cette édition.
2. Cliquez sur l’emballage ou sur **Ouvrir**. Pour un booster, vous pouvez aussi glisser d’un côté à l’autre du haut du sachet. Une déchirure interrompue ne valide aucun tirage. **Passer** abrège l’animation.
3. Cliquez sur la carte pour révéler la suivante, ou choisissez **Tout révéler**. Les lots d’une boîte sont tirés ensemble dès la première ouverture. Le sélecteur permet de passer d’un lot à l’autre. **Dernier tirage** restitue la dernière ouverture, même après rechargement. **Ouvrir à nouveau** crée un nouveau tirage.
4. Ouvrez **Collection** pour rechercher par nom ou numéro, trier, filtrer par rareté et consulter le nombre d’exemplaires de chaque variante. Le compteur du haut inclut les doubles. Le pourcentage du classeur compte une seule fois chaque numéro de carte.
5. Touchez une carte pour la voir en grand. **Porter en duel** applique la finition obtenue à tous vos exemplaires visibles de cette carte dans votre Deck, votre main et sur votre terrain. **Retirer la finition** rétablit sa présentation de base. La présentation laisse les valeurs et les décisions du moteur inchangées.
6. **Modèle 3D** permet de tourner un monstre en faisant glisser le doigt ou avec les flèches. Alternez attaque et défense pour comparer les poses. Un monstre Lien reste en attaque. Le rendu nécessite WebGL 2. En cas d’indisponibilité, la carte et sa fiche restent accessibles.
7. **Ajouter à mon Deck** passe par le contrôle des limites du constructeur TCG. Le bouton **Utiliser le Deck** sur le bilan d’un Deck complet ouvre le constructeur en TCG Advanced. Le remplacement d’un Deck existant demande confirmation. Le Side Deck du nouveau Deck est vide.

## Produits et tirages

| Famille | Éditions | Exemple |
| --- | ---: | --- |
| Booster ou enveloppe | 28 | Astre d’Argent, neuf cartes avec une Rare ou mieux en cinquième position |
| Deck à fenêtre | 4 | Éveil des Cendres, 40 cartes et deux monstres d’Extra Deck |
| Tuckbox | 1 | Boîte à rabat avec Deck fixe |
| Coffret | 8 | Kit double, collection, promos ou Deck avec renfort |
| Blister | 2 | Un booster ou trois boosters avec carte bonus |
| Display | 3 | 24 boosters de neuf cartes pour le modèle classique |
| Tin | 3 | Boîte métallique, mini-boîte et édition de collection |
| Calendrier | 1 | 24 fenêtres, chacune avec une carte |

Une ouverture de chacun des **50 produits** donne **163 lots** et **1 349 exemplaires**, dont 11 listes de Decks prêtes à jouer en comptant celles incluses dans des coffrets. Le catalogue distingue 394 cartes accessibles avec illustration dans le profil TCG du dépôt, dont 51 monstres. Il propose 20 finitions réparties entre les produits. Les fenêtres des quatre Decks révèlent l’Ultra Rare incluse.

Le [catalogue des produits](../../src/sealed/Products.js) définit les populations, les emplacements fixes et les poids de chaque finition. Dans Astre d’Argent, la cinquième carte est Rare à 72 %, Super Rare à 18 %, Ultra Rare à 8 % et Secrète Rare à 2 %. Les tirages aléatoires évitent de répéter la même carte dans un même sachet. Les Decks préconstruits conservent leurs copies fixes. Les noms, les six illustrations d’emballage et les sons sont propres au simulateur. La version française du logo en V7 est adaptée de la photo du sachet fournie par le joueur. Les cartes illustrées utilisent les fichiers déjà fournis par le projet.

Le [guide des finitions](../../src/sealed/Finishes.js) décrit le traitement du nom, de l’illustration, des étoiles, de l’attribut et des cadres. Le déplacement du pointeur ou du doigt change les reflets. Les effets de papier, d’encre métallique, de diffraction et de relief sont des simulations à l’écran. Les couleurs dépendent de l’appareil et des scans disponibles, dont certains portent déjà des inscriptions ou un reflet imprimé. Les 50 éditions, leurs proportions et leurs probabilités sont des créations du projet. Le guide permet des combinaisons visuelles indépendantes des tirages.

## Modèles et contrôles

En V6, les modèles individuels du catalogue libre passent de **34 à 152 sur 9 374** (1,62 %). Les 9 222 autres monstres avaient une silhouette partagée. Parmi les 118 nouvelles géométries, 17 utilisent des illustrations locales comme référence et 101 reposent sur des formes originales. Les 51 monstres proposés dans les produits ont chacun un modèle individuel. La métrique porte sur la présence de la géométrie. La ressemblance avec un objet physique ou un personnage n’a pas de score vérifiable.

Les tests inclus couvrent notamment les 394 cartes accessibles, les limites de copies et le démarrage des 11 Decks dans le moteur natif, le rechargement du classeur, les variantes, les géométries, les finitions, la gestion des sons et les animations. La couverture des règles reste limitée aux scénarios réellement exercés.

```sh
npm run check
npm run audit:security
npm run audit:progress
python3 -B scripts/audit-sealed.py --width 390 --all-products --output /tmp/produits
python3 -B scripts/audit-sealed.py --width 1440 --width 320 --output /tmp/formats
python3 -B scripts/audit-collection-preview.py --output /tmp/collection
```

Les scripts Python utilisent Playwright et Chromium. Ils émulent les petits écrans et le tactile. Ils n’évaluent pas les performances d’un téléphone physique. Les commandes de compilation et d’audit s’exécutent depuis la racine du dépôt.

# Jouer depuis le terrain en TCG Advanced

## Choisir une attaque

Touchez un attaquant pendant la Battle Phase. Si un effet est aussi disponible, choisissez l’effet ou la désignation d’une cible. Pour attaquer un monstre, touchez sa zone. Pour attaquer le joueur, touchez **Attaque directe** sur ses points de vie. Ce bouton dépend de l’attaquant, même quand un monstre occupe le terrain adverse.

Dans le duel de contrôle, Jinzo nº 7 peut infliger 500 points directement ou attaquer le monstre et perdre 700 points au combat. La Jinn, dans la même situation, doit viser le monstre et inflige 600 points de dégâts de combat.

Le moteur peut demander un coût avant de fournir la liste définitive des défenseurs. Le premier geste indique alors votre intention. Si la cible est protégée, choisissez parmi les cibles que le moteur autorise ou annulez si le jeu le permet. Une nouvelle carte arrivée dans la même zone ne reprend pas la sélection. Une nouvelle décision reste possible en cas de replay ou quand l’adversaire choisit la cible.

## Utiliser une pile et annoncer une carte

- Touchez l’Extra Deck, le Cimetière ou les cartes bannies quand la pile indique des actions. Chaque choix correspond à un exemplaire et à une commande du moteur. Faites glisser les choix sur mobile. Vous pouvez aussi consulter toute la pile.
- Pour une Invocation Pendule, ouvrez la commande dans l’Extra Deck, sélectionnez les monstres de la main et de l’Extra Deck face recto, puis choisissez leurs zones. Ouvrir la pile ne présélectionne aucun monstre.
- Pour une annonce, cherchez le nom ou le numéro puis confirmez. Les variantes de nom et traductions disponibles localement fonctionnent aussi. La recherche ignore les accents et reste limitée aux réponses autorisées. Les résultats sont répartis par groupes de 24. Le passage en liste conserve la recherche, la page et la sélection.
- Pour annoncer un Type, un Attribut ou un nombre, touchez les réponses demandées puis confirmez. Une réponse numérique correspond à sa position parmi les options du moteur, y compris si plusieurs valeurs sont identiques.

Les essais sur ordinateur et écran tactile couvrent le choix du deuxième exemplaire de Gagaga Cowboy, un effet de Performapal Gentrude depuis l’Extra Deck face recto et le coût de 500 LP de Volcanic Shell au Cimetière. Dans le scénario Pendule sans flèches Lien, les deux Zones Monstre Extra sont proposées pour Odd-Eyes et les cinq zones principales pour La Jinn depuis la main. Le filtrage des actions des cartes bannies a été testé avec des commandes simulées.

Le parcours des annonces enchaîne Crossout Designator, Abyssal Designator, Star Blast et Prohibition. Il vérifie notamment que les annonces restreintes excluent les cartes non admissibles et qu’un monstre passé du Niveau 7 au Niveau 4 peut être Invoqué sans Sacrifice. La disponibilité des noms français dépend des traductions du catalogue local.

## Lire les cartes et les effets

Quand une carte visible n’a pas d’illustration locale, un cadre indique son nom et les caractéristiques disponibles selon sa famille. Ce rendu est utilisé dans la main, sur le terrain, dans l’inspecteur, les piles et le constructeur. Les cartes cachées gardent leur dos. Les contrôles ont porté sur des exemples en 320, 390 et 1 440 pixels de large.

En Vue Réelle, les effets suivants utilisent les informations publiques après la réussite de l’Invocation.

| Invocation | Ce que montre l’effet |
| --- | --- |
| Fusion | Un flux par déplacement de Matériel observé |
| Synchro | Des étoiles selon le Niveau |
| Xyz | Des cristaux selon le Rang |
| Lien | Les directions des flèches, orientées selon le côté |
| Pendule | Des balanciers synchronisés pour les monstres Invoqués ensemble |

Si des informations manquent, le motif de base reste disponible. Le test WebGL 2 isole les effets sous Chromium avec SwiftShader. Il contrôle aussi la libération des ressources après interruption. Les performances sur un appareil mobile physique restent à mesurer.

## Reproduire les contrôles

Depuis la racine du dépôt avec les dépendances installées, Python, Playwright et Chromium disponibles, exécutez les commandes suivantes. Les scénarios navigateur utilisent des Decks et mélanges déterminés à l’avance.

```sh
npm run check
npm run audit:security
node scripts/audit-native-field-projection.mjs > /tmp/terrains-duel.json
python3 -B scripts/audit-board-direct.py --dist dist --sweep --output /tmp/duel-direct
python3 -B scripts/audit-board-announce.py --dist dist --output /tmp/duel-annonces
python3 -B scripts/audit-board-extra.py --dist dist --output /tmp/duel-extra
python3 -B scripts/audit-board-extra.py --dist dist --effect --output /tmp/duel-effet
python3 -B scripts/audit-board-extra.py --dist dist --graveyard --output /tmp/duel-cimetiere
python3 -B scripts/audit-board-extra.py --dist dist --pendulum --output /tmp/duel-pendule
```

La suite locale compte 3 028 tests réussis. Voir les cas de [combat](../../tests/native-attack-selection.test.mjs), d’[annonces](../../tests/native-announcements.test.mjs), de [piles](../../test/native-pile-actions.test.js), d’[affichage des cartes](../../test/card-print.test.js) et d’[Invocation](../../test/native-summon-procedure-effects.test.js).

Le contrôle des Terrains relie 339 cartes à 339 fonds et 339 profils distincts avec des points de projection simulés. Il ne mesure pas leur ressemblance avec chaque illustration. Les parcours de duel couvrent les interactions décrites ici. La conformité de toutes les combinaisons de cartes et de règles TCG reste à vérifier.

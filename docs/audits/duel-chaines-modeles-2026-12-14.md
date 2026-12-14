# Chaînes, coûts et modèles 3D du 14 décembre 2026

## Suivre un effet sur le plateau

Pendant une réponse, lisez la Chaîne en commençant par le dernier Maillon posé. **M1** repère la source du premier Maillon, **◎ 1** sa cible. Sur téléphone, faites défiler les Maillons horizontalement. Touchez une réponse disponible ou choisissez **Passer la priorité**. Le Journal de combat conserve la dernière Chaîne avec son ordre de résolution. Il distingue une activation annulée d’un effet annulé.

Le [suivi des Maillons](../../src/ui/BoardDuelEvents.js) utilise les événements publics. Quand une carte se déplace, le Journal conserve la zone annoncée au départ et le marquage quitte le plateau. Une autre carte placée au même endroit ne récupère pas le marqueur. Une résolution terminée ne garantit pas que la cible a subi l’effet.

Les hachures rouges signalent une zone condamnée. Si le moteur lève la restriction, le plateau et les commandes de pose en Échelle acceptent à nouveau cette zone. Le test avec Zany Zebra vérifie le blocage et la réouverture pour les deux joueurs.

## Payer un coût et jouer depuis une carte

- Pour un total obligatoire, sélectionnez les cartes éclairées. Avec Tokusano Shinkyojin, une main de Niveaux 8, 6 et 4 permet de payer 6 + 4. Le Niveau 8 reste grisé si aucun complément n’est disponible. On peut vérifier sa sélection en liste et revenir au plateau.
- Le moteur tient compte des valeurs alternatives et des cartes imposées. Si une valeur atypique rend l’ordre du paiement ambigu, l’interface conserve le choix et vérifie la réponse complète avant de la soumettre. Une procédure Lien peut encore proposer un Matériel supplémentaire après une première sélection.
- Pour un monstre Gémeau déjà en jeu, touchez le monstre et choisissez son Invocation Normale quand elle est autorisée. King Pyron peut ensuite activer son effet depuis la même zone.
- Une carte Pendule peut proposer une Échelle et un effet depuis la main. Les commandes sont distinctes. Si une préférence de Matériel devient impossible, la sélection revient au joueur sans boucle de répétition.
- Le bouton **Mélanger ma main** apparaît si le moteur autorise la commande. Après un mélange, les anciens identifiants de la main sont abandonnés, y compris pour les exemplaires identiques.

## Entre deux Duels

Les échanges avec le Side Deck commencent après un Duel terminé. La reprise du Match vérifie l’historique et la composition des Decks. Une revanche repart avec la composition initiale.

En rondes suisses, le rappel de trois minutes commence au résultat du Duel. Ce temps fait partie des 50 minutes de la ronde. Recharger la page ne réinitialise aucun des deux compteurs. Le rappel indique le dépassement sans appliquer de sanction automatique. La [politique de tournoi KDE-E v2.5](https://www.yugioh-card.com/eu/play/policy-documents/), pages 44 et 50, demande de terminer les échanges en moins de trois minutes.

## Géométrie en Vue Réelle

| Ensemble | Ce qui change | Portée du contrôle |
| --- | --- | --- |
| [Monstres](../../src/ui/HologramCreatureAnatomy.js) | Huit silhouettes articulées pour les Bêtes Ailées, Bêtes, Plantes, Aqua, Poissons, Serpents de Mer, Elfes et Reptiles | Ces types regroupent 2 369 entrées du catalogue hors Jetons, variantes comprises. Un modèle individuel garde la priorité. |
| [Jetons à circuits](../../src/ui/HologramTokenCircuitModels.js) et [minéraux](../../src/ui/HologramTokenMineralModels.js) | Dix variantes pour onze codes de Jetons, avec des volumes distincts pour les cristaux, la bobine et l’horloge | Les 229 autres codes conservent les mêmes coordonnées de sommets. |
| [Terrains](../../src/ui/FieldArchitecturalSurfaces.js) | 2 179 blocs chanfreinés, 1 166 fûts arrondis et 50 colonnes cannelées | 3 395 éléments de 152 Terrains répartis sur 24 familles. Le nombre d’appels de rendu reste stable par décor. |

Les huit modèles génériques utilisent chacun de 5 976 à 9 580 triangles en attaque, hors marqueurs Lien. Les onze Jetons affinés utilisent de 2 024 à 5 644 triangles. Les mesures WebGL 2 proviennent de scènes isolées sous Chromium avec SwiftShader. Les performances sur téléphone physique restent à mesurer.

Le contrôle des 339 Terrains vérifie la liaison de 339 fonds et de 339 profils avec des repères de projection simulés. Les captures avant et après permettent de comparer la géométrie à caméra constante. Ces mesures ne certifient ni une reproduction exacte des illustrations ni l’exhaustivité des interactions TCG.

## Reproduire les essais

Depuis la racine du dépôt, avec les dépendances du projet, Python, Playwright et Chromium installés, lancez les contrôles suivants. Les parcours utilisent le jeu compilé et des mélanges déterministes.

```sh
npm run check
npm run audit:security
node scripts/audit-native-field-projection.mjs > /tmp/duel-terrains.json
for cas in chain cost zones trigger gemini
do
  python3 -B scripts/audit-board-duel-events.py "$cas" --dist dist --output "/tmp/duel-$cas"
done
python3 -B scripts/audit-match-resume.py --dist dist --output /tmp/duel-match
python3 -B scripts/audit-board-extra.py --pendulum --dist dist --output /tmp/duel-pendule
python3 -B scripts/audit-board-direct.py --sweep --dist dist --output /tmp/duel-attaque
```

Les [tests des coûts](../../tests/native-material-payments.test.mjs), [commandes natives](../../tests/native-command-procedures.test.mjs), [événements publics](../../test/public-chain-board.test.js) et [échanges entre Duels](../../test/match-siding-policy.test.js) détaillent les cas couverts.

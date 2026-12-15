# V16 du 15 décembre 2026 · Terrains et sélections en duel

La base de comparaison est la V15 `f94ab26`. Le catalogue de cartes reste inchangé. Le format Advanced suit la liste embarquée du 21 septembre 2026, datée dans le jeu. Les résultats décrivent les données disponibles localement.

## Explorer un Terrain

Dans **Explorer les terrains**, rechercher un nom, un numéro ou des mots de l’effet. Le texte en anglais est aussi consultable. Le filtre **Autorisés en TCG** renvoie 328 cartes sur 339. Parmi elles, quatre sont limitées et une semi-limitée. Une carte est interdite et dix sont hors du catalogue TCG. Le contrôle final de l’ajout au Deck personnalisé vérifie de nouveau le format, la capacité et les exemplaires, Side Deck compris.

Le bouton **Sur le plateau** utilise la scène, le décor, les lumières, les cinq caméras et la projection du duel. Le quadrillage représente les zones vides. Aucun état de partie n’est chargé. Les angles du modèle restent disponibles dans **Illustration et modèle**. Le bouton **Voir l’activation** joue l’effet visuel de la carte et le son de Terrain si le son est activé. Le curseur permet d’arrêter le mouvement à l’instant voulu. Si le navigateur demande une réduction des mouvements, l’aperçu s’ouvre à mi-parcours. Les changements de carte conservent la caméra de la scène et interrompent l’effet précédent.

## Règles vérifiées par le moteur natif

| Indicateur | V15 | V16 |
|---|---:|---:|
| Terrains avec au moins deux scénarios d’effet | 76 / 339 | 339 / 339 |
| Scénarios distincts réussis | 456 | 719 |
| Terrains avec au moins trois scénarios | 31 | 31 |

Le relevé historique contient 406 scénarios. Le lot C en ajoute 50. Les lots D et E partent chacun de ce même ensemble de 456 et ajoutent respectivement 132 et 131 cas. Les 719 identifiants sont vérifiés en commun. Deux scénarios historiques couvrent chacun deux Terrains. Ils contribuent une fois par Terrain et une seule fois au total des scénarios. La répartition est de 308 Terrains à deux scénarios, 24 à trois, quatre à quatre, deux à cinq et un à sept.

Le test de remplacement effectue deux poses successives par Terrain. Une pose remplace un Terrain actif, la suivante remplace la carte posée. L’envoi au Cimetière par règle, l’absence de destruction et de nouvelle Chaîne, le retrait du décor et la reprise à la résolution de l’activation suivante sont contrôlés. Les 678 transitions n’entrent pas dans le total de 719 scénarios d’effet. Le contrôle de projection utilise une autre situation, avec placement par effet. Il vérifie l’association avec le décor et les effets visuels dans la scène.

Le relevé historique conserve ses propres empreintes. Les contrôles modernes de l’Atlas et de la pose sont séparés du compteur historique d’intégration.

## Jouer sur le plateau

La sélection des coûts et des Matériels permet de retirer un exemplaire précis et de confirmer un choix autorisé. Les options non localisables conservent la liste de sélection. Les parcours du navigateur vérifient le paiement d’un total de dix avec un Niveau 6 et la deuxième copie d’un Niveau 4, puis une Invocation Pendule depuis la Main et l’Extra Deck. Les trois parcours de défausse de fin de tour sont rejoués aux mêmes largeurs.

Les cinq nouveaux signaux visuels indiquent un déplacement, un échange, un changement de contrôle, un mélange ou une révélation publique. Les signaux de pile ne dépendent pas du nom de la carte. Le jeu compte 16 effets de zone et 36 signatures sonores de duel.

## Comparer les modèles

Les 240 Jetons de Duel disposent d’un comparateur, avec 143 illustrations propres disponibles localement et 97 portraits 3D. Sur 96 fiches, la carte génératrice reste consultable séparément. La transparence, le zoom et la reprise de l’angle du portrait permettent de vérifier le cadrage. La comparaison d’un modèle avec son propre rendu ne mesure pas sa ressemblance avec une illustration source.

Neuf quadrupèdes ont des mâchoires et des pattes retravaillées. Huit planches de portraits ont été régénérées. Les 143 autres conservent leurs fichiers précédents. Les mesures d’attaque passent de 62 312 à 77 478 triangles pour ces neuf modèles.

## Reproduire les contrôles

- `npm run test` exécute les fichiers de tests du projet. `node --test --test-isolation=none` détaille les assertions enregistrées comme tests individuels.
- `npm run audit:progress` vérifie les indicateurs depuis les ressources locales, les modèles et les scénarios. Pour régénérer les deux relevés, utiliser `node scripts/audit-duel-progress.mjs --write`.
- `node scripts/field-atlas-evidence.mjs` vérifie les restrictions du catalogue, les identifiants et les compteurs par Terrain en rejouant les lots C à E.
- `node scripts/audit-field-replacement.mjs` et `node scripts/audit-native-field-projection.mjs` vérifient les deux parcours complémentaires.
- `npm run audit:field-assets` contrôle les ressources, puis `npm run build` compile le jeu.
- `python3 -B scripts/audit-field-perspective.py --dist dist --output ../terrains` teste le Deck et les cinq caméras avec Chromium et Playwright.
- `python3 -B scripts/audit-board-extra.py --payment --dist dist --output ../paiement` teste les coûts. Remplacer `--payment` par `--pendulum` et changer la sortie pour contrôler les Matériels Pendule.
- `python3 -B scripts/audit-token-comparison.py --dist dist --output ../comparaison` teste les références et la superposition des Jetons.

Ces essais ne certifient ni la conformité exhaustive aux règles du TCG ni la fidélité visuelle 1:1. Les modèles et portraits du jeu restent des interprétations.

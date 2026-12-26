# Duel 2.5D · V27 du 26 décembre 2026

La version part de `95db093`, après la fusion de la PR 10. Les comparaisons utilisent les mêmes scénarios sur la V26 (`28ee769`) et la V27. Les taux décrivent les cas vérifiés. La couverture exhaustive des règles du TCG reste inconnue.

## Sur le plateau

Pour un choix unique de carte, de sacrifice ou de Matériel, toucher une autre cible autorisée remplace le choix sans l’envoyer au moteur. Une sélection invalide laisse le choix précédent en place. Les flèches changent de case. Début et Fin se déplacent dans la ligne. Le bouton de confirmation suit la zone sélectionnée et laisse la place aux autres commandes. Le panneau reste disponible si la place manque.

Le journal filtre les 64 derniers événements par camp, tour et catégorie. Il distingue le camp impliqué du joueur actif, y compris pour les Chaînes et les transferts de contrôle. Les filtres se réinitialisent entre les duels.

Une coche turquoise identifie la résolution d’un Maillon public. La croix rouge correspond à une activation annulée et le cercle violet barré à un effet annulé. La résolution seule ne prouve pas qu’une cible est toujours présente. Le journal fonctionne aussi quand les animations sont réduites. Les destructions au combat et par effet ont des sons distincts. Les 18 éclats d’une destruction individuelle retombent sur le plateau.

## Mesures comparées

| Contrôle | V26 | V27 |
|---|---:|---:|
| Sanctuaire du Roi du Feu, effets déjà utilisés et restrictions | 28/100 | 100/100 |
| Protections copiées par Fantôme du Chaos | 18/27 | 27/27 |
| Waboku, négations, attaques et conservation d’Honest | 12/36 | 36/36 |
| Remplacement direct d’une sélection unique | 0/560 | 560/560 |
| Filtrage des Jetons dans 15 duels | 37/87 | 87/87 |
| Effets de zone du HUD avec équivalent 3D | 20/20 | 21/21 |

Les 163 duels de règles et d’IA utilisent le moteur natif. L’IA tient notamment compte de l’effet d’Ulcanix déjà utilisé, des déclencheurs simultanés d’Ulcanix et Ponix et de la résolution effective de Waboku. Le moteur conserve la décision de légalité. Les copies sont suivies sur leur emplacement public. Un déplacement ou un changement de contrôle peut faire perdre le suivi à l’IA.

Les 560 paires de choix sur DOM simulé couvrent 380 changements de carte, 90 de sacrifice et 90 de Matériel avec valeur imposée. L’adaptateur natif valide chaque réponse. En navigateur, le contrôle du repère et du bouton porte sur huit états par écran, en 320, 390 et 1440 pixels. La V26 ignorait les filtres du journal et renvoyait parfois la même liste que celle attendue.

### Éclairage et ombres

Les dix objets fixes partagent leur carte d’ombre entre mouvements de caméra. Le changement de résolution ou la restauration du contexte WebGL invalide cette carte. La lumière de rebond et l’opacité au sol dépendent de l’environnement. La projection des illustrations reste indépendante.

Dans Chromium avec SwiftShader, quatre séries de six rendus aux largeurs 320, 390, 1440 puis 320 donnent 240 dessins d’ombres en V26 et 30 en V27, soit une réduction de 87,5 %. À 600 pixels ou moins, la carte d’ombre passe de 1024² à 512² pixels. Ces résultats ne mesurent pas la fréquence d’affichage sur téléphone.

## Cartes et Terrains

Les 14 356 fiches démarrent dans le moteur, dont 13 849 entrées TCG. Les 52 indicateurs du jeu conservent 34 objectifs atteints. Les scénarios ci-dessus sont suivis séparément. La liste TCG et les données de cartes restent celles de la V26.

- Le jeu inclut 498 visuels de cartes, dont 406 faces complètes et 92 illustrations seules. Aucun dessin de substitution ajouté.
- Les 339 illustrations de Terrain fournies sont inchangées. Les 344 Terrains ont chacun trois scénarios vérifiés. Les cinq fiches supplémentaires peuvent utiliser une image locale dans l’Atlas et en vue réelle après résolution publique.
- Les cinq numéros de fichier sont `24056179`, `10177359`, `19954877`, `19832229` et `06771402`. La bibliothèque accepte les extensions JPG, PNG et WebP. Les scans utilisent un cadrage automatique. L’identifiant et le format sont contrôlés, le contenu de l’image reste à vérifier.
- L’essai des cinq imports utilise des images vierges temporaires dans un profil de navigateur isolé. Le changement de caméra, le rechargement et le retrait du fichier sont vérifiés. La couverture fournie reste de 339/344.
- La recherche française couvre 14 234 entrées, annonces et alias Master Duel inclus. Les 122 restantes se répartissent en 8 TCG et 114 hors TCG. Lors de la consultation de la base KONAMI en français, les 116 identifiants connus ont renvoyé un titre de page générique sans nom de carte. Le contrôle positif CID 21470 a renvoyé « Téléportation Parallèle ». Six entrées n’ont pas de CID confirmé. Aucun titre déduit ou traduit automatiquement.
- Dans la bibliothèque, choisir « Sans titre ni alias français » ou l’un des trois sous-ensembles pour exporter les fiches à vérifier. Les liens permettent de refaire la vérification à la publication d’une nouvelle édition.

## Reproduire les contrôles

Avec Node.js 24 et les dépendances du dépôt, puis Chromium et Playwright pour les parcours en navigateur, lancer depuis la racine du projet les commandes suivantes.

```sh
node scripts/audit-native-public-effects.mjs
node scripts/audit-native-battle-protection.mjs
node scripts/audit-journal-filters.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-catalogue-start.mjs
node scripts/audit-french-review.mjs ../titres-a-verifier.csv
npm run audit:progress
npm run audit:security
npm run check
python3 scripts/audit-token-duel.py --camera-tour --output ../controle-selection
python3 scripts/audit-board-duel-events.py chain --width 1440 --width 390 --width 320 --output ../controle-chaines
python3 scripts/audit-artwork-library.py --output ../controle-bibliotheque
python3 scripts/audit-personal-fields.py --output ../controle-imports
```

## Suite proposée

1. Vérifier les copies après déplacement, changement de contrôle et retour sur le Terrain.
2. Tester les conflits entre redirection vers le bannissement et Mur de Fer Impérial. Mesurer aussi les attaques utiles malgré Waboku.
3. Étendre le changement de cible au paiement de plusieurs Matériels et conserver les sélections légales lors d’une interruption.
4. Mesurer la fluidité sur des téléphones physiques. Contrôler les cinq visuels restants dès que des fichiers de référence sont disponibles.

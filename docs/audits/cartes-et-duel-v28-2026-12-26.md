# Duel 2.5D · V28 du 26 décembre 2026

La comparaison prend la V27 (`6ecdaa6`) comme référence. Les deux versions jouent les mêmes positions de départ avec le moteur WASM du projet. Les pourcentages décrivent les cas vérifiés. La couverture exhaustive des règles du TCG reste inconnue.

## Huit axes

| Axe | Mesure | V27 | V28 |
|---|---|---:|---:|
| 1. Copies | Protection après déplacement, changement de contrôle, mise face verso ou retour | 18/60 | 60/60 |
| 2. Bannissement | Substitution et destination dans les scénarios du Sanctuaire | 44/100 | 100/100 |
| 3. Plateau | Ordre conservé après remplacement d’un choix parmi deux | 336/672 | 672/672 |
| 3. Plateau | Repère explicite de paiement complet sur les sélections pondérées | 0/432 | 432/432 |
| 4. IA | Réponse à une récupération dans une chaîne de 4 à 8 Maillons | 0/48 | 48/48 |
| 4. IA | Attaques utiles et attaques à éviter sous Waboku | 64/96 | 96/96 |
| 5. Terrains | Illustrations fournies | 339/344 | 339/344 |
| 6. 3D | Téléphones physiques testés | 0 | 0 |
| 7. Jetons | Effets de zone du HUD avec rendu 3D | 21/21 | 29/29 |
| 7. Jetons | Signatures sonores du répertoire de duel | 40 | 48 |
| 8. Match | Annuler puis rétablir les échanges après deux rechargements | 0/64 | 64/64 |

Les quatre lignes de duels natifs totalisent **304/304 en V28 contre 126/304 en V27**. Les 163 scénarios antérieurs ont aussi réussi. Les cas du Sanctuaire vérifient le choix de l’IA lorsque les effets de Lancea ou de Dimension Shifter sont présents ou expirent. Pour les chaînes, un à trois Corbeaux D.D. doivent viser des cartes précises sans dépenser deux réponses sur la même cible. Dans les essais sous Waboku, huit attaquants possèdent un effet obligatoire. Les attaques utiles font quitter le Terrain au monstre adverse sans perte de LP.

## Utilisation

- **Matériels**. Touchez le rang à remplacer, puis une carte compatible. Les autres choix gardent leur place. Les repères montrent les cartes qui complètent le paiement. Échap quitte le remplacement. La validation reste explicite. Les 672 cas utilisent un plateau simulé et la validation native. Le scénario navigateur paie un total de Niveau 10 avec deux exemplaires de Niveau 4 au choix et un monstre de Niveau 6.
- **Atlas des Terrains**. Dans « Fiches sans image », importez un fichier de la carte affichée ou un lot des cinq Terrains. JPG, PNG et WebP sont acceptés par numéro, code d’édition ou CID. Les numéros attendus sont `24056179`, `10177359`, `19954877`, `19832229` et `06771402`. Le jeu vérifie l'identifiant, le format et les dimensions. L’authenticité du contenu reste à vérifier. Le retrait après confirmation s’applique aussi à la bibliothèque du navigateur. Les 75 essais de projection emploient cinq images vierges temporaires, cinq caméras et trois tailles d’écran. Ils ne changent pas le nombre d’illustrations livrées.
- **Fluidité 3D**. Au menu d’accueil, lancez « Tester cet appareil ». Le test affiche l’arène et trois effets à résolution standard, puis à résolution réduite si la densité de l’écran le permet. Pendant chaque passage, la mesure commence après un échauffement et couvre au moins 2,4 secondes. Le navigateur mesure ses intervalles d’affichage, dont le 95e centile. L’export JSON est local et ne contient aucune carte. Le choix de résolution s’applique à la prochaine création de la Vue Réelle.
- **Jetons**. Les huit signaux distinguent sacrifice pour Invocation, coût, autre sacrifice, départ par effet et usages Fusion, Rituel, Synchro ou Lien. La confirmation publique est requise. L’effet part de l’ancien emplacement et ne révèle aucune destination. Le journal conserve une seule entrée. Les mouvements réduits laissent la description textuelle.
- **Match**. Entre deux Duels, annulez et rétablissez les 32 dernières modifications du Side Deck par joueur. Utilisez les boutons ou Ctrl/Cmd + Z et Ctrl/Cmd + Maj + Z. Une nouvelle modification remplace la suite annulée. Les listes enregistrées sont vérifiées par rapport au Deck inscrit, y compris les exemplaires multiples. En cas d’échec, gardez la page ouverte et utilisez « Réessayer la sauvegarde ». La reprise en plein Duel reste à développer.

## Mesures et limites

Le catalogue initialise 14 356/14 356 cartes, dont 13 849 du catalogue TCG. Le contrôle vérifie la première décision du moteur pour chaque carte. La liste intégrée reste celle du 19 octobre 2026 avec l’entrée différée du 11 novembre. Le tableau de couverture conserve 34 indicateurs complets sur 52. La bibliothèque fournit 406 faces complètes et 92 illustrations recadrées. Sur les 344 Terrains, les 329 du périmètre TCG ont une illustration. Aucun dessin de substitution n’a été ajouté.

Dans le scénario de préparation du Duel 3 à 1–1, la sauvegarde initiale passe de 89 471 à 7 520 octets UTF-8. Après 38 échanges alternés entre Deck principal, Extra Deck et Side Deck, elle occupe 25 307 octets. L’ordre et la configuration du Duel lancé restent identiques. Les six parcours navigateur couvrent notamment une défaillance du stockage, la reprise, une égalité et un Match sans limite de temps.

Le test de fluidité s’exécute dans Chromium avec SwiftShader à 320, 390 et 1 440 px. À 390 px avec une densité simulée de 2, le rendu passe de 492 × 507 à 328 × 338 pixels, soit 55,56 % de pixels en moins. La courte mesure logicielle varie avec la charge du serveur. Aucun chiffre d’images par seconde sur téléphone physique n’en est déduit.

## Reproduire les contrôles

Avec Node.js 24 et les dépendances installées, les cinq lots de tests totalisent 5 781 réussites. Les listes de fichiers et leurs sorties sont dans l’archive de contrôles. Les scripts Python utilisent Playwright et Chromium.

```sh
npm run check
npm run audit:progress
npm run audit:security
node scripts/audit-native-chain-decisions.mjs
node scripts/audit-native-effect-attacks.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-catalogue-start.mjs
node scripts/audit-french-review.mjs ../titres-a-verifier.csv
python3 scripts/audit-board-extra.py --payment --width 1440 --width 390 --width 320 --output ../paiements
python3 scripts/audit-match-resume.py --output ../match
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-token-duel.py --camera-tour --output ../jetons
python3 scripts/audit-board-duel-events.py chain --width 1440 --width 390 --width 320 --output ../chaines
```

## Étapes suivantes

1. Vérifier les effets d’attaque facultatifs avec coûts et les protections adverses contre les effets de carte.
2. Étendre les remplacements sur le plateau à des cas avec trois choix ou plus et des Matériels de valeurs multiples.
3. Enregistrer et rejouer les décisions déjà validées pour reprendre un Duel interrompu sans exposer de main privée.
4. Comparer les mesures exportées sur des téléphones physiques. Contrôler les cinq fichiers de Terrain si des sources sont fournies.

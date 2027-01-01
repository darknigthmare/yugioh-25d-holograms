# Duel 2.5D · V29 du 26 décembre 2026

La comparaison utilise la V28 (`afd82e4`). Les deux versions ont joué les 212 mêmes positions avec le moteur WASM du projet. Les comportements attendus passent de **76/212 (35,85 %) à 212/212**. Ce sont des tests de décisions sur des positions préparées. Ils ne mesurent ni le taux de victoire de l’IA ni la conformité exhaustive aux règles du TCG.

## Les huit chantiers

| Axe | Mesure | V28 | V29 |
|---|---|---:|---:|
| 1. Combat | Choix d’un effet Xyz facultatif et de son paiement | 44/76 | 76/76 |
| 2. Protections | Décision face aux immunités et protections concurrentes | 32/64 | 64/64 |
| 3. Plateau | Annulation du remplacement parmi trois à cinq choix | 0/968 | 968/968 |
| 3. Plateau | Exemple de paiement chiffré par rang | 0/608 | 608/608 |
| 4. IA | Ordre et conservation des Contre-Pièges | 0/72 | 72/72 |
| 5. Images | Illustrations de Terrain disponibles | 339/344 | 339/344 |
| 5. Images | Diagnostic et rapport d’import, six fichiers sur trois écrans | — | 18/18 |
| 6. 3D | Appels de dessin par image sur le plateau vide | 23 | 14 |
| 6. 3D | Rendus à l’initialisation | 3 | 1 |
| 7. Effets | Sources de destructions groupées parmi les quinze testées | 7/15 | 15/15 |
| 7. Effets | Procédures d’Invocation avec détails dynamiques parmi les huit ciblées | 5/8 | 8/8 |
| 7. Sons | Signatures sonores du répertoire de Duel | 48 | 63 |
| 8. Reprise | Restaurations suivies d’une poursuite dans le moteur | — | 4/4 |
| 8. Reprise | Rechargement ou suspension dans Chromium | — | 3/3 |

### 1, 2 et 4 · Combat et décisions

Les tests de Numéro 96, 37, 62, S39 et C73 vérifient les attaques déclarées, les LP et les Matériels consommés. L’IA peut conserver le coût quand l’attaque gagne déjà ou quand l’effet ne changera rien. L’effet de Numéro 62 privilégie le détachement d’un autre Matériel quand le Dragon Photon aux Yeux Galactiques peut rester attaché. Des essais opposent destruction et renvoi au Deck avec des immunités actives ou annulées.

Dans les Chaînes de trois à neuf Maillons, le critère impose l’ordre des paiements. La première défense seule réussissait déjà dans 32 des 72 cas, elle réussit dans les 72 en V29. Dans 24 de ces duels, une Magie suit en Main Phase 2. L’IA conserve alors une réponse dans 24 cas contre zéro auparavant. Ces essais utilisent des positions préparées, y compris une Magie interdite en tournoi. Le format de construction du Deck reste inchangé.

### 3 · Paiement sur le plateau

Touchez le rang à modifier puis la carte de remplacement. La flèche de retour retrouve la combinaison précédente. L’historique conserve jusqu’à 32 remplacements consécutifs pour une même demande. Un ajout ou un retrait le remet à zéro. Les 968 parcours avec plateau simulé conservent l’ordre sur les deux versions. Les 608 paiements font partie de ces 968 parcours. L’exemple chiffré illustre une combinaison possible pour un paiement valide. Les valeurs illustratives restent locales. Seule la sélection confirmée est transmise au moteur.

Dans Chromium, un Duel TCG réel utilise Tokusano Shinkyojin avec une somme de 2 + 4 + 4. Le joueur remplace le deuxième choix par un autre exemplaire, annule, répète l’échange puis confirme. Le contrôle vérifie les cartes passées au Cimetière et celle gardée en main à 320, 390 et 1 440 px.

### 5 · Bibliothèque et références

Après un import personnel, utilisez **Bibliothèque → Vérifier mes imports**. Le rapport CSV distingue fichiers lisibles, absents, illisibles, de taille ou dimensions modifiées et doublons exacts. La comparaison binaire reste locale et signale son indisponibilité en l’absence de Web Crypto. Le contrôle ne supprime aucun fichier et ne confirme pas le dessin ou l’édition. Six fichiers de test ont été vérifiés à chacune des trois largeurs. Les fichiers de test ne font pas partie du catalogue.

Les 1 375 fichiers du relevé de distribution se décodent et leurs empreintes sont inchangées. Plusieurs fichiers peuvent concerner une même carte. Le catalogue contient 406 faces complètes et 92 illustrations seules, soit **498/14 356 (3,47 %)**. Les recherches par identifiant dans les archives locales ont retrouvé des captures de modèles, exclues de ce compte. Les 329 Terrains du périmètre TCG ont une illustration. Les cinq fiches supplémentaires sans illustration restent accessibles avec leur texte. Les 143 Jetons illustrés sur 240 conservent leurs ressources fournies. Aucun nouveau dessin ni monstre de substitution n’a été ajouté.

### 6 et 7 · Rendu, sons et journal

Onze éléments fixes du plateau utilisent deux groupes d’instances. À géométrie visible constante (312 triangles sur le plateau vide), le nombre d’appels de dessin diminue de 39,13 %. Cinq caméras ont été exercées à trois largeurs. À 390 px, les 36 mesures par version dans Chromium avec SwiftShader donnent une moyenne de 21,55 puis 22,16 ms et un 95ᵉ percentile de 33,4 puis 33,2 ms. Aucun gain de fréquence sur téléphone physique n’a été établi.

Huit sources supplémentaires regroupent les destructions par Maillon résolu. Les marqueurs suivent les zones effectivement libérées. Le journal reste lisible en mode mouvement réduit et n’identifie pas les cartes cachées. Les Invocations Sacrifice, Rituel et de Jetons disposent de nouveaux détails visuels. Les tests couvrent les deux points de vue du Duel, les variantes, les annulations et les protections.

### 8 · Reprendre un Duel

La sauvegarde automatique conserve la dernière décision proposée au joueur. Durant une phase de commande, utilisez **Options → Sauvegarder et quitter**, puis **Reprendre le Duel** au menu. Les trois parcours navigateur couvrent le Duel libre, le TCG Advanced et le Match Swiss. Sur mobile, le jeu retrouve le tour 3 après 42 réponses. Le temps Swiss continue de courir. Une reprise ne doit pas compter une deuxième fois le score du Match.

Le moteur reconstruit la partie à partir des deux Decks, de la graine, de l’ordre des cartes et des réponses. Le stockage est local au profil, à l’adresse et au port. Il contient des informations privées. Les contrôles de cohérence détectent une divergence ou des données endommagées. Huit altérations ont été refusées. La reprise suppose une version compatible, au maximum 2 048 réponses et 524 288 caractères. En cas d’alerte, gardez la page ouverte. La campagne et le bac à sable restent exclus. Le journal, les animations passées et les sélections partielles non confirmées ne sont pas restaurés.

## Vérification

Les cinq lots exécutés avec Node.js 24 totalisent **5 815 tests réussis**. Leurs listes et sorties figurent dans l’archive des contrôles. Les 14 356 entrées dont 13 849 du catalogue TCG atteignent la première décision du moteur. La recherche française couvre 14 234 entrées en incluant les alias et les annonces. La liste TCG intégrée date du 19 octobre 2026, avec l’entrée différée du 11 novembre. Le tableau de couverture conserve 34 indicateurs au maximum sur 52. Les tests ciblés de cette version sont comptés séparément.

Depuis le dépôt avec les dépendances installées, utiliser Node.js 24, Python, Playwright et Chromium pour les vérifications suivantes.

```sh
npm run check
npm run audit:progress
npm run audit:security
node scripts/audit-native-combat-responses.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-catalogue-start.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-french-review.mjs ../titres-a-verifier.csv
python3 scripts/audit-board-extra.py --triple --width 1440 --width 390 --width 320 --output ../trois
python3 scripts/audit-active-duel-resume.py --output ../reprise
python3 scripts/audit-match-resume.py --output ../match
python3 scripts/audit-artwork-verification.py --output ../imports
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-token-duel.py --camera-tour --output ../jetons
python3 scripts/audit-board-duel-events.py chain --width 1440 --width 390 --width 320 --output ../chaines
```

## Priorités suivantes

1. Répartir les coûts facultatifs entre plusieurs attaquants pendant une même Battle Phase.
2. Vérifier les protections qui expirent ou changent de contrôleur entre deux combats.
3. Étendre les duels sur le plateau aux Invocations avec quatre ou cinq Matériels dont la valeur varie.
4. Tester les réserves de réponses de l’IA sur deux Chaînes successives avec des coûts concurrents.
5. Contrôler les cinq illustrations de Terrain restantes dès que les fichiers sources seront disponibles.
6. Mesurer la fluidité sur des téléphones physiques lors des effets multiples.
7. Étendre le journal aux bannissements simultanés et aux retours de groupe en main.
8. Étudier une reprise conservant le journal et les choix partiels, puis la campagne.

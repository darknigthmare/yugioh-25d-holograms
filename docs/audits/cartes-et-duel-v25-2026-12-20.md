# Duel 2.5D · V25 du 20 décembre 2026

La version de référence est la V24, révision `8617fe0`. Sur les 52 indicateurs du jeu, 34 atteignent leur objectif. Les 64 indicateurs du classeur V24 restent à 44 objectifs atteints. Les quatre groupes d’essais supplémentaires ont été exécutés sur les deux versions. À périmètre commun de 68 indicateurs, on passe de 44 objectifs atteints à 48, soit de 64,71 % à 70,59 %. Cette proportion ne permet pas de déduire une fidélité aux règles ou aux illustrations.

| Mesure ajoutée | V24 | V25 |
|---|---:|---:|
| Activations de Dragon et Ariel face à six protections | 28/54 | 54/54 |
| Arbitrage des protections de Terrain | 88/128 | 128/128 |
| Noms français attestés dans les choix et le journal, deux camps | 0/478 | 478/478 |
| Numéros proposés pour les références textuelles d’une liste YDK | 0/140 054 | 140 054/140 054 |

## Décisions sur le Terrain

Quand l’effet de Dragon ou d’Ariel devient disponible, l’IA vérifie à présent les protections continues visibles avant de s’engager. Les tests reproduisent 26 pertes alliées évitables en V24 et conservent 28 activations utiles. Les cas incluent une protection partielle, un effet annulé et la présence de Plasma sous D - Force. Les cartes adverses Posées ne sont pas interrogées. Le moteur reste seul responsable de la légalité des activations et des cibles.

Le statut de destruction peut rester actif un court instant après un remplacement réussi. L’IA vérifie également le motif de déplacement de son Terrain avant de dépenser Multi-Universe ou Autumn. Elle conserve par défaut Blockout Curtain au Cimetière si seule une carte adverse peut être sauvée. Des interactions particulières peuvent justifier un autre choix stratégique. Les 128 cas incluent 24 cas de concurrence corrigés, 16 cas de Blockout Curtain corrigés et 88 témoins. Lors des 104 secondes menaces où une protection reste possible, 104 Terrains sont sauvés, contre 80 en V24. Les anciennes séries de 64 protections et de 344 coexistences restent intégralement réussies.

## Journal des Jetons

Les choix proposés au joueur utilisent le nom français attesté quand il existe. La sélection conserve son indice, sa zone et son camp, y compris pour deux Jetons homonymes. Dans le Journal du duel, le filtre « Zones » permet de revoir les invocations et destructions publiques. Le journal distingue désormais un Sacrifice pour une Invocation et l’utilisation comme Matériel Lien ou Synchro. Ces mentions décrivent le départ du Jeton. Elles ne préjugent pas de la réussite de l’Invocation suivante.

Les contrôles sur messages de test couvrent les 240 identités de chaque côté, soit 480 combinaisons. Les 239 noms français donnent 478 combinaisons, dont 470/470 pour les 235 références marquées TCG. Wyvern Token conserve son nom anglais dans les deux camps. Les vérifications portent également sur 960 réponses du moteur et sur la dissimulation de 480 sélections et 960 événements.

Onze scénarios distincts dans le moteur WebAssembly confirment deux Sacrifices, trois utilisations Lien et une Synchro. Les autres départs ne produisent aucune mention de ce type. Dans le navigateur, Bouc Émissaire et Rite de l’Aramesir vérifient le journal avant et après Trou Noir, les illustrations propres aux quatre Jetons Mouton et la présentation textuelle du Jeton Aventurier.

## Import et comparaison de Decks

Dans le Deck personnalisé, ouvrir « Importer ou exporter un Deck YDK ». Sélectionner un fichier ou coller une liste puis la vérifier. Chaque section indique les quantités avant et après, les cartes ajoutées, retirées ou transférées et l’ordre du Deck proposé. Les exemplaires qui restent dans la même section sont appariés en premier. Un transfert est affiché des deux côtés et compté une seule fois dans le résumé. Un simple changement d’ordre est signalé séparément.

Une ligne telle que « LDD-F001 » propose le numéro correspondant. « Magicien Sombre » laisse le choix entre les deux références. Une correction nécessite un choix explicite puis une nouvelle validation de la liste complète. Les erreurs de placement, d’interdiction et d’exemplaires en surnombre indiquent leurs lignes. La limite de 64 Kio tient compte des octets UTF-8. Les sept cartes dépourvues de numéro imprimé vérifié sont signalées quand une suggestion emploie leur identifiant de jeu.

Le contrôle exhaustif vérifie que chacune des 140 054 associations de texte avec une identité propose le numéro attendu parmi les possibilités. Il inclut noms, alias, lectures japonaises, CID et éditions. Les références saisies en toutes lettres restent refusées par le format YDK. Les 14 356 identités conservent leur numéro lors d’un export suivi d’une réimportation. Ces listes de test à une carte ne sont pas des Decks légaux.

Pour reproduire la comparaison, exporter le Deck Kaiba et importer le fichier depuis le Deck Yugi. L’aperçu indique 23 ajouts, 22 retraits et 9 transferts. Annuler préserve le Deck actuel. Une modification de la liste, un changement de Deck ou de mode pendant la lecture, ou une nouvelle sauvegarde dans un autre onglet pendant la vérification invalide le remplacement. La vérification finale contrôle à nouveau le Deck proposé avant de l’enregistrer.

## Reproduction

Avec les dépendances du projet installées, exécuter depuis la racine du dépôt. Les parcours de navigateur nécessitent Chromium et Playwright pour Python.

```sh
node --test --test-isolation=none tests/native-removal-protection.test.mjs tests/native-field-rivals.test.mjs tests/native-simultaneous-chains.test.mjs
node --test --test-isolation=none tests/token-decisions.test.mjs tests/token-use-journal.test.mjs test/deck-comparison.test.js test/deck-exchange.test.js
node scripts/audit-field-rivals.mjs
node scripts/audit-field-protection.mjs
node scripts/audit-field-coexistence.mjs
node scripts/audit-announce-search.mjs --full
npm run audit:field-assets
npm run audit:progress
npm run build
python3 scripts/audit-deck-exchange.py --output ../verification-ydk
python3 scripts/audit-token-duel.py --output ../verification-mouton
python3 scripts/audit-token-duel.py --scenario adventurer --output ../verification-aventurier
```

Le contrôle d’initialisation atteint la première décision du moteur pour 14 356 entrées dont 13 849 en TCG. Il ne valide pas tous les effets individuels. Les visuels restent ceux du projet, dont 498 cartes illustrées sur 14 356, 339 Terrains sur 344 et 143 Jetons sur 240. Aucune nouvelle illustration ni aucun modèle n’a été ajouté.

## Suite suggérée

1. Vérifier les protections temporaires, leur expiration et les effets copiés. Tester les choix de monstre FEU avec Fire King Sanctuary et une protection au Cimetière.
2. Afficher plusieurs erreurs YDK simultanément, garder la confirmation pour chaque homonyme et permettre de revenir sur la dernière correction.
3. Étendre le journal aux autres utilisations de Jetons dès qu’un motif public non ambigu est reproduit dans le moteur.
4. Rapprocher les cinq illustrations de Terrain encore absentes des fichiers source autorisés, puis vérifier les proportions dans chaque vue.

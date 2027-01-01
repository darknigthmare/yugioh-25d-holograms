# Duels, progression et informations publiques · V48

## Périmètre mesuré

Les ratios ci-dessous portent sur les [cas vérifiés et leurs résultats chiffrés](artifacts/gameplay-v48.json). Ils ne mesurent ni la conformité totale du TCG ni la fidélité visuelle des modèles.

| Vérification | Résultat |
|---|---:|
| Nouvelles interactions TCG en WASM, avec reprise | 7/7 |
| Speed Spells accessibles dans les prêts des deux Terrains | 21/21 par Terrain |
| Positions Riding contrôlées, résolues et rejouées | 42/42 |
| Couples prêt et Terrain Riding avec transfert puis fin de Duel identique | 8/8 |
| Paires de Decks du Royaume vérifiées en TCG | 36/36 |
| Duels du parcours témoin joués jusqu’à zéro LP après transfert | 6/6 |
| Terrains supplémentaires confirmés dans la base OCG de Konami | 5/5 |

## TCG et Tag

Les sept interactions couvrent le coût de Magic Jammer contre Raigeki, D.D. Crow en réponse à Monster Reborn, Dispositif d’Évacuation Obligatoire en réponse à Raigeki Break, deux fenêtres de Damage Step avec Kuriboh et Honest et deux Invocations annulées par Jugement Solennel. Le test vérifie les événements natifs, les coûts, les zones et la relecture. Le journal public du Tag distingue l’annulation de l’activation, l’annulation de l’effet, les dommages et le paiement de LP. Il n’annonce une Invocation qu’après confirmation.

Le Tag local EDOPro conserve deux Terrains partagés. Le contrôle `audit-tag-client.mjs` constate deux groupes de zones natifs et deux valeurs de joueur possibles pour les décisions. L’API du projet refuse les contrôleurs 2 et 3. Les quatre participants se relaient. Un changement d’interface seul ne suffirait pas à autoriser les deux adversaires à répondre sur une Chaîne, chacun depuis son propre Terrain.

- [Procédure des effets rapides de Konami](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- [Règles du Tag de Konami](https://www.yugioh-card.com/en/play/tagduel/)
- [Cinq fiches OCG, sources Konami et empreintes des pages consultées](artifacts/supplementary-field-konami-v48.json)

Capsule Monster Chess peut promouvoir un monstre de même Type et Attribut avec un écart de Niveau d’origine de un à trois. Les contrôles supplémentaires vérifient +2, +3 et le refus de +4. La base japonaise confirme le type Magie de Terrain. Les cinq fiches restent hors du catalogue TCG daté du jeu.

## Riding

Les quatre choix se trouvent dans le circuit, en Speed World et Speed World 2. Synchron et le Deck Resonator adverse conservent leur ordre. Accélération, Retour Synchro et Contre-attaque sont des prêts adaptés utilisant des cartes existantes. De-Synchro est une Magie ordinaire qui inflige 2 000 dommages à son utilisateur sur les deux Terrains. Elle permet notamment le retour d’une Synchro dans l’Extra Deck pour Synchro Panic.

La V47 testait déjà les effets des 21 Speed Spells et la reprise de Synchron sur chaque Terrain. La V48 conserve ces contrôles et ajoute six combinaisons de prêt et de Terrain. Les huit reprises incluent à présent le transfert de la sauvegarde, avec 49 réponses enregistrées par Duel, soit 392 au total. Le joueur passe ses tours dans ce test de continuité.

Un premier essai dans la version compilée a montré qu’ouvrir les Options ou choisir « Sauvegarder et quitter » remplaçait la sauvegarde automatique par un enregistrement sans identité Riding. Les deux commandes conservent désormais le Terrain, la version des scripts et les paramètres des équipes. Le test `native-riding.test.js` exécute les deux commandes sur les huit parties, compare les seize écritures aux sauvegardes automatiques et vérifie le transfert à partir de la sauvegarde manuelle. Les contrôles d’import restent inchangés. Cette correction prévient la perte des données de format. Elle ne répare pas les anciens fichiers déjà incomplets.

Les 42 positions contrôlées prélèvent les cartes de la main, du Terrain et du Cimetière sur les deux vraies listes. Les compteurs arrivent au fil des Standby Phases. Chaque scénario compare la suite intégrale des événements au rechargement. Leur relecture couvre 928 décisions. Ces positions sont testées séparément des huit Duels complets.

## Royaume des Duellistes

Depuis le plan de la ville ou le souvenir d’un ami, ouvrir le Royaume. Deux étoiles au départ, dix pour accéder au château, élimination à zéro. Le joueur peut miser une à cinq étoiles selon le solde de son gant et les emplacements encore libres. Les six cartes de localisation de Battle City, les fragments de la Cité et la collection restent indépendants. L’historique conserve chaque mise et chaque résultat. Les totaux sont recalculés à l’import.

Ce parcours solo suit les rencontres de Yugi contre Mai puis Joey, et enfin Pegasus. L’invitation au défi de Pegasus est incluse. Le jeu reprend les règles TCG locales. Il ne simule ni les 48 heures, ni la compétition simultanée pour les quatre places, ni les procédures spéciales de l’anime. Les qualifications proposent trois Decks de Terrain adaptés et la défaite au château élimine le joueur avant le défi final. Une revanche contre Pegasus est possible. Le vaincre à ce stade libère simultanément les trois âmes. Les sauvetages individuels existants restent accessibles. Les souvenirs de l’Œil Millénium et les exercices du labyrinthe n’autorisent aucune lecture de carte cachée en Duel.

Les Decks de Mai et Joey utilisent des cartes attestées dans la série. Les ajouts de Battle City et les cartes du Royaume figurent dans deux listes séparées de `KingdomProfiles.js`. Les quantités relèvent de l’adaptation au TCG. Le parcours témoin joue trois qualifications à 2, 2 et 4 étoiles, puis les trois Duels au château. Il utilise un mélange déterministe et les décisions du moteur de production. Il couvre 51 tours et 399 réponses rejouées.

- [Étoiles du gant](https://yugipedia.com/wiki/Star_Chip) et [tournoi du Royaume](https://yugipedia.com/wiki/Duelist_Kingdom)
- [Mai Valentine](https://yugipedia.com/wiki/Mai_Valentine#Decks) et [Joey Wheeler](https://yugipedia.com/wiki/Joey_Wheeler%27s_Decks)
- [Œil Millénium](https://yugipedia.com/wiki/Millennium_Eye) et [Battle City](https://yugipedia.com/wiki/Battle_City)

## Images personnelles des Terrains

L’Atlas conserve 339 décors dédiés. La vue « Tous les Terrains illustrés » présente les 344 cartes, dont les cinq fiches supplémentaires sans maquette dédiée. Le contrôle Chromium sur les sources à 1 280 px vérifie les cinq illustrations et leurs cartes complètes, le rejet en mode strict et la limite commune de trois exemplaires de Shrine et Sanctuary en Duel libre. Les deux cartes conservent leurs visuels distincts.

Dans la [version compilée](artifacts/gameplay-release-v48.json), Chromium à 390 px avec WebGL logiciel a rechargé cinq imports de test et vérifié les 25 projections correspondantes sur cinq caméras. Après retrait d’un fichier depuis l’Atlas et d’un second depuis la Bibliothèque, l’image fournie redevient la source sélectionnée. Trois fichiers non valides et un doublon ont été écartés. Le test utilise des images vierges temporaires dans un profil isolé.

## Duel Gazer

Dans la démonstration de la ville, équiper la lentille, scanner une carte, mémoriser le relevé, changer de carte et scanner à nouveau. Les écarts d’ATK et de DEF sont calculés localement. En vue 3D du Duel, le viseur indique la plus forte valeur publique par camp à chaque mise à jour. Il prend l’ATK en position d’attaque et la DEF en défense. Le relevé n’inclut aucun identifiant de carte. Il disparaît si le monstre est retourné face verso.

## Reproduire les vérifications

Depuis la racine du dépôt, avec Node et les dépendances du projet installés, exécuter les contrôles suivants.

```sh
node --test --test-isolation=none test/native-tcg-interactions.test.js test/ocg-supplementary-fields.test.js test/native-riding.test.js
node --test --test-isolation=none test/duelist-kingdom.test.js test/city-duel-formats.test.js test/star-circuit.test.js test/star-locator.test.js test/duel-gazer.test.js test/public-duel-visuals.test.js test/real-duel-scene-privacy.test.js
node scripts/audit-tag-client.mjs
node scripts/audit-native-riding-loans.mjs
node scripts/audit-native-riding.mjs
mkdir -p ../kingdom-qa
KINGDOM_CIRCUIT_OUTPUT=../kingdom-qa/circuit.json node scripts/audit-kingdom-duels.mjs
```

Le contrôle d’interface a réussi sous Chromium à 390 × 820 et 1 280 × 820 sur le serveur de développement et la [version compilée](artifacts/gameplay-release-v48.json). Il reprend une partie à six étoiles, vérifie la perte de la mise de quatre étoiles après abandon, puis recharge le parcours terminé. Il confirme les trois sauvetages, la consultation de leur histoire, le maintien d’une carte de localisation à Battle City et la comparaison de deux relevés du Gazer. Ce contrôle tactile utilise un profil isolé avec WebGL désactivé. Les tests de données publiques vérifient séparément le retrait des statistiques cachées.

Pour la vérification d’interface, lancer le serveur local puis exécuter cette commande dans un second terminal avec Playwright Python et Chromium. Le script utilise uniquement le serveur local et son propre profil de test. Adapter le port à celui annoncé par Vite.

```sh
python scripts/audit-kingdom-ui.py --url http://127.0.0.1:5295/ --circuit ../kingdom-qa/circuit.json --output ../kingdom-qa
```

Le test de transfert Riding ouvre les Options en Duel, suspend la partie et exporte le fichier. Un second profil isolé refuse un fichier tronqué, annule un import valide, puis l’accepte. La reprise compare la main du joueur, les compteurs, le billet du circuit et les réponses enregistrées. Ce parcours a réussi de 1 280 vers 390 px avec Retour Synchro sur Speed World 2 dans la version compilée et avec Contre-attaque sur Speed World en développement. Les rapports publics omettent les deux Decks, les mains et le contenu du fichier de sauvegarde.

```sh
python scripts/audit-riding-native-ui.py --compiled --flat --url http://127.0.0.1:5327/ --version 2 --loan riding-recovery --width 1280 --transfer-width 390 --output ../kingdom-qa/riding
```

Pour rejouer le contrôle des imports avec le dossier compilé dans `dist`, utiliser la commande suivante.

```sh
python scripts/audit-personal-fields.py --dist dist --width 390 --output ../kingdom-qa/fields
```

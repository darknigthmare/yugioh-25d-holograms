# Tag et interactions natives · V49

Le Tag officiel à quatre Terrains reste **0/1**. Le blocage se trouve dans le core C++ et son protocole, pas seulement dans l’interface. Deux défauts du Tag partagé sont corrigés : le nom du participant dans le journal après rotation et l’acceptation d’injections secondaires que le WASM supprimait silencieusement. Le format et les sauvegardes V48 sont conservés.

## Règles officielles et capacité du moteur

La [page Konami](https://www.yugioh-card.com/en/play/tagduel/), relue le 1 janvier 2027, impose un Terrain individuel par duelliste, une première Battle Phase au quatrième tour et des fenêtres de réponse ouvertes aux partenaires et aux deux adversaires. Les effets et attaques restent attachés au duelliste qui contrôle la carte. Les références, courts extraits et empreintes des pages consultées figurent dans [les preuves officielles et amont](artifacts/tag-official-sources-v49.json).

Les sources archivées du core `38d04c9f` montrent les limites suivantes. Le contrôle vérifie d’abord les SHA-256 des archives livrées, puis relève les lignes et empreintes de chaque fichier.

| Source | Capacité constatée |
| --- | --- |
| [field.h, ligne 400](https://github.com/edo9300/ygopro-core/blob/38d04c9feb1a26617407091380634c87262fe3f8/field.h#L400) | `std::array<player_info,2>` : deux propriétaires de groupes de zones. |
| [ocgapi.cpp, ligne 85](https://github.com/edo9300/ygopro-core/blob/38d04c9feb1a26617407091380634c87262fe3f8/ocgapi.cpp#L85) | Un duelliste secondaire n’accepte que Deck et Extra Deck. |
| [ocgapi.cpp, ligne 256](https://github.com/edo9300/ygopro-core/blob/38d04c9feb1a26617407091380634c87262fe3f8/ocgapi.cpp#L256) | La requête native de Terrain sérialise deux joueurs. |
| [field.cpp, ligne 1129](https://github.com/edo9300/ygopro-core/blob/38d04c9feb1a26617407091380634c87262fe3f8/field.cpp#L1129) | Une rotation échange Main Deck, main et Extra Deck ; elle ne crée pas de Terrain individuel. |
| [queries.ts, ligne 123](https://github.com/n1xx1/ocgcore-wasm/blob/768af363e79bd5c646e9b59f4e74aaeac0625784/src/queries.ts#L123) | Le wrapper décode lui aussi exactement deux joueurs. |

L’amont consulté, `e7f3e9b461c09c1aca63a291883bb33ac21d6f58`, conserve les deux joueurs dans `field.h`, les deux groupes sérialisés et la même restriction des duellistes secondaires dans `ocgapi.cpp`. Ces deux fichiers ont été téléchargés à cette révision précise et inspectés. Ce core amont n’a pas été compilé ni exécuté.

Le [contrôle de capacité](artifacts/tag-capability-v49.json) exécute aussi neuf tours en mode partagé puis neuf en Relay. Les deux modes retournent deux groupes de zones et des décisions adressées uniquement à 0 ou 1. Le [Duel natif complet](artifacts/tag-native-v49.json) constate une première Battle Phase proposée dès le deuxième tour. Ce comportement est celui de la variante partagée conservée ; il ne satisfait pas la règle officielle du quatrième tour.

Une extension native doit distinguer quatre contrôleurs et propriétaires de cartes, conserver leurs zones simultanément, gérer les fenêtres et déclencheurs des quatre duellistes et appliquer les portées d’effets par équipe. Quatre panneaux ou deux Duels indépendants ne fourniraient pas ces interactions. Aucun faux runtime officiel n’est ajouté ; le libellé EDOPro partagé reste explicite dans la ville.

## Corrections observées

Le core émet `NEW_TURN` avant `TAG_SWAP`. Au deuxième tour, le journal affichait « Équipe 2 · B » alors que la décision appartenait à 2A. L’écriture du nom attend maintenant le message suivant et tient compte de la rotation native. Le contrôle compare le journal au siège réel sur les 141 tours comportant une commande. Le 142e tour se termine directement par épuisement du Deck.

L’API JavaScript acceptait une carte avec `duelist: 1` en Zone Monstre et renvoyait un succès. Le WASM l’ignorait. Le contrôle appelle directement le WASM avec des identifiants de camp valides : la Zone Monstre reste vide. La même carte avec `duelist: 0` occupe bien une zone. L’API refuse désormais les zones non prises en charge pour un duelliste secondaire, le contrôleur discordant et les indices hors de l’octet natif. Les injections secondaires dans Deck et Extra Deck restent autorisées.

Le Duel témoin utilise une graine et un mélange fixes : quatre participants, quatre attaques déclarées, 142 tours, 338 réponses enregistrées, 617 passes sans choix et une victoire native par épuisement. Les mains non autorisées restent masquées ; les réponses périmées, traces altérées et empreintes invalides restent refusées.

La [fixture de sauvegarde V48](../../tests/fixtures/tag-shared-v48.json) a été produite par l’implémentation `NativeTagSession.js` du commit `5d63ee4`, avec le même WASM et les mêmes scripts livrés. Elle contient onze réponses jusqu’au neuvième tour. La V49 la reprend et la réexporte à l’octet près, avec la trace `404263678` et le journal corrigé. Son SHA-256 est `c965d2ce89036a4fc4a588a8693b43c99b7a10caa67f432c41fbb171899da507`.

## Positions TCG et Riding supplémentaires

Les [huit positions contrôlées](artifacts/native-rules-v49.json) passent dans le WASM livré, avec relecture intégrale identique. Ce sont des positions préparées avant `Start`, pas huit matchs avec des Decks validés ni une mesure exhaustive du TCG. Le refus initial d’une activation demande zéro réponse ; les sept autres positions enregistrent 84 réponses au total.

| Interaction | Résultat natif |
| --- | --- |
| Gouttelette de l’Interdit sans Macro Cosmos | Le coût atteint le Cimetière ; Junk Synchron passe de 1 300 à 650 ATK. |
| Gouttelette de l’Interdit sous Macro Cosmos | Activation absente : le coût exige un envoi effectif au Cimetière. |
| Brouilleur Magique sous Macro Cosmos | La défausse est autorisée et bannie ; Raigeki est annulé ; le monstre adverse reste présent. |
| Force Exilée sous Absorption de Compétence | Le Sacrifice payé retire le monstre du Terrain ; son effet détruit la cible. |
| Raigeki annulé par Jugement Solennel, SW1 et SW2 | Les 2 000 dommages de Speed World restent infligés. Le paiement de 2 000 LP par Judgment n’est pas un dommage et ne retire aucun compteur adverse. |
| Angel Baton annulé par Jugement Solennel, SW1 et SW2 | Aucune pénalité de Magie ordinaire, aucune pioche et aucun compteur retiré pour le paiement de LP. |

Les huit relectures portent sur 387 événements. Ces cas confirment des interactions déjà traitées par le moteur ; aucun effet Lua ni calcul de règles parallèle n’a été ajouté pour les faire réussir. Ils ne changent pas le résultat du Tag officiel.

## Reproduction

Depuis la racine du dépôt, avec Node et `tar` disponibles :

```sh
node scripts/audit-tag-capability.mjs
node scripts/audit-tag-client.mjs
node scripts/audit-native-rules-v49.mjs
node --test --test-isolation=none tests/native-duel-runtime.test.js tests/native-tag-client.test.mjs test/native-tcg-interactions.test.js test/native-rule-boundaries-v49.test.js tests/native-tcg-rule-profile.test.mjs tests/native-duel-summoning.test.mjs
```

La vérification ciblée couvre 42 tests. Les contrôles natifs n’attestent ni une conformité TCG exhaustive, ni le multijoueur réseau, ni un rendu sur GPU physique.

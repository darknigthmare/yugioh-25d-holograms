# V47 — Riding Duel natif, Speed World et Speed World 2

## Résultat

Deux formats anime distincts du TCG fonctionnent dans le moteur WASM/Lua existant. Les compteurs, conditions d’activation, coûts, dommages, choix de carte, pioche et défausse proviennent du cœur et des scripts publics Project Ignis. Aucun effet de Speed World n’est simulé par le JavaScript du HUD.

Le profil utilise les procédures MR1 de la période 5D’s, cinq colonnes, 4 000 LP par défaut, cinq cartes initiales et la pioche du premier joueur au premier tour. `ONE_FACEUP_FIELD` est retiré afin de représenter les deux réserves indépendantes par une instance native du Terrain pour chaque contrôleur. Les Terrains sont préinstallés hors Deck avant le démarrage du cœur. Leur présentation porte `fieldActivationState: 'preinstalled'` et leur activité suit `STATUS_EFFECT_ENABLED` : aucune activation ou Chaîne fictive n’est annoncée.

Le pool comprend les cartes TCG connues compatibles avec ces procédures, ainsi que 21 Magies de Vitesse anime vérifiées. Il applique les tailles Main 40–60 / Extra 0–15 et trois copies par identité. Il exclut Xyz, Lien, Pendule, Tokens et les cartes anime non vérifiées. Ce pool libre ne revendique aucune liste Advanced historique. Le format TCG existant conserve ses données et ses drapeaux.

## Sources et identités

| Source | Révision figée |
| --- | --- |
| [Project Ignis BabelCDB](https://github.com/ProjectIgnis/BabelCDB), `cards-unofficial.cdb` | `c23498625e10960aa1de8011a90d9adcf3f53324` |
| [Project Ignis CardScripts](https://github.com/ProjectIgnis/CardScripts), `unofficial/` | `8767d36053cf3efcc2d2cbd172772921d84c2ffc` |

`public/native/riding/` contient seulement les 23 lignes retenues et les 23 scripts correspondants, avec manifeste et empreintes SHA-256. Les données et scripts totalisent environ 52 Ko. La base complète a été consultée en mémoire ; aucun dépôt amont ou lot d’images n’a été copié. Les commentaires et attributions des scripts sont conservés.

Speed World anime utilise l’identifiant amont `511600373`, Speed World 2 anime `511600374`. Ces nombres sont des identifiants techniques EDOPro, **pas des passcodes officiels imprimés**. `printedPasscode` et `labelledPasscode` restent nuls pour les cartes anime. Aucun identifiant, texte, carte OC ou illustration de remplacement n’a été inventé.

Les variantes Tag Force qui modifient les conditions ou coûts sont exclues. Speed World Neo est également exclu de ces deux formats. Les 21 Spells retenus représentent un sous-ensemble des cartes anime existantes, pas leur catalogue exhaustif.

## Compatibilité des données amont

Les fichiers source distribués restent inchangés. L’adaptateur applique deux normalisations à ses copies de données natives, avec journal `ridingNormalizations` :

- Les variantes anime possèdent des alias vers des variantes de jeu dont les textes diffèrent. Les alias voisins des deux Terrains faisaient charger les mauvais scripts ; d’autres alias remplaçaient aussi l’identité de série des Spells. L’alias utilisé par le cœur est remis à zéro pour ces variantes fonctionnelles. L’alias source reste disponible dans `sourceAlias` et `ridingSourceAliases`, notamment pour le contrôle des copies.
- Certaines Spells anime portent le tag de série `0x200`, alors que les scripts Speed World recherchent `0x500`. L’adaptateur ajoute cet alias de série pour les seuls Spells anime retenus. Le tag et les données brutes du CDB restent conservés.

Ces corrections ont été nécessaires dans le vrai cœur : sans elles, les Terrains ne s’initialisaient pas, ou Angel Baton recevait à tort la pénalité des Magies ordinaires.

Une troisième correction, isolée dans `NativeRidingScriptCorrections.js`, corrige le seuil de Synchro Panic : le Lua amont testait trois compteurs, contrairement au texte de carte qui en exige sept. Deux transcriptions indépendantes concordent : [AtWiki, 5 mars 2011](https://w.atwiki.jp/lucs/pages/1010.html) et [Yugipedia, révision 5667238](https://yugipedia.com/index.php?title=Speed_Spell_-_Synchro_Panic&oldid=5667238), avec apparition dans l’épisode 150. Le japonais précise « スピードカウンターが７つ以上 ». Seul `c100100525.lua` portant SHA-256 `9def90e51ffde4aee0b29aa4e59048786024542f7fa5a2e2300f9d80d4ab7530` reçoit le remplacement ciblé `>=3` → `>=7` dans la copie exécutée. Le fichier original distribué reste intact.

## Intégration

`new NativeRidingGame(callbacks, { ridingVersion: 1 | 2, nativeResources, ...optionsNatives })` conserve l’interface de `NativeDuelGame`. `initDecks` charge et contrôle les archives séparées avant l’initialisation. Il remplace la validation TCG par celle du pool Riding. Une annulation ou un changement de session pendant ce chargement ne peut pas recréer une partie.

`ridingState` expose les réserves **interrogées dans le cœur**, dans l’ordre humain/adversaire : `{ version, format, player: {controller, code, present, count}, opponent: … }`.

Les modules légers `RidingFormat.js` et `NativeRidingDecks.js` permettent l’utilisation synchrone dans la ville. Deux prêts adaptés utilisent chacun 40 vraies cartes, dont sept Magies de Vitesse, avec un Extra Deck Synchro : `buildNativeRidingDeck('synchron' | 'resonator')`. Les 54 templates imprimés nécessaires sont tirés des CDB, sans import WASM ni nouvelle image. Ces Decks sont des propositions de jeu ; ils ne sont pas annoncés comme les listes exactes d’un épisode.

Dans la visite, `ride-native-1` et `ride-native-2` appellent `challenge(1)` et `challenge(2)`. L’exhibition TCG garde `challenge()` sans version. L’atelier pédagogique reste séparé.

Chaque checkpoint et chaque sélection enregistrée conservent `record.riding`. La révision de replay comprend le profil SW1/SW2, les empreintes des archives et `native-riding-panic7-v1`. Une reprise avec l’autre version ou l’ancienne révision est refusée. Le journal natif, le mélange initial enregistré, les contrôleurs, les décisions et les requêtes reconstruisent l’état ; aucune sauvegarde de compteurs indépendante n’est réinjectée.

## Vérification réelle

`node scripts/audit-native-riding.mjs /workspace/v47-qa/riding` contrôle sans API Lua de débogage :

- initialisation dans WASM des 21 Spells et des deux Terrains ; aucune erreur Lua ;
- zéro compteur au premier tour, un par réserve au deuxième, plafond de douze ;
- dommage de 200 puis de 800 en deux événements : aucune réduction adverse sous SW1 ; dommage de 1 000 : une réduction ;
- pénalité unique de 2 000 pour une Magie ordinaire, avec réduction des compteurs sous SW1 seulement ;
- Angel Baton anime : condition de deux compteurs, vraie pioche de deux et défausse d’une, sans pénalité et sans coût Tag Force ;
- SW2 : quatre compteurs donnent 2 400 dommages pour trois Speed Spells en main, sept donnent une vraie pioche, dix détruisent une carte choisie dans le cœur ;
- deux parties complètes utilisant les prêts, snapshots après 49 réponses, reprise exacte des LP, mains, Terrains et compteurs, refus du profil opposé, puis résultat identique à LP zéro au tour quatre.

Les scénarios de seuils utilisent 20 000 LP et aucune pioche normale pour isoler plusieurs effets dans un même Duel. Les parties complètes et leurs replays emploient bien les 4 000 LP et les pioches du profil. Les tests de données, Decks, corruption et annulation figurent dans `test/native-riding.test.js`.

`scripts/export-native-riding-attack.mjs` produit aussi un checkpoint avant une attaque humaine légale, avec les deux prêts exacts, mélange standard non forcé, `record.riding`, journal natif et seules références publiques de l’attaque.

Le checkpoint d’attaque existant a été revalidé après la correction : les listes exactes des deux prêts excluent Synchro Panic ; les 81 réponses et 178 messages produisent exactement la même trace native, les mêmes LP et la même attaque légale de Sonic Chick au tour trois. Seuls les en-têtes de révision du fichier QA ont ensuite été migrés explicitement. La copie antérieure est conservée. Cette procédure contrôlée n’est pas une migration silencieuse des sauvegardes utilisateur.

### Résolution des 21 Magies de Vitesse

`scripts/audit-native-riding-spells.mjs` prépare uniquement de vraies cartes dans des zones publiques avant le démarrage, puis gagne les compteurs par les Standby Phases normales. Aucune API de débogage Lua ou injection de compteur n’est utilisée. Les 21 cartes du lot disposent chacune d’une résolution ciblée réussie : dommages et récupération, modification et remise à zéro d’ATK, changement de position, coût de sacrifice, destruction, protection par type et contrôleur, verrou d’Invocation et expiration, récupération depuis le Cimetière, vraie Synchro avec matériaux bannis, réinvocations et bannissements différés. Les effets accordés par Curse of Fate et les trois tours de blocage d’Overspeed sont aussi exercés.

`scripts/audit-native-riding-panic.mjs` prouve spécifiquement le refus à six compteurs, l’acceptation à exactement sept pour le contrôleur 1, l’absence de dépense de compteurs, les effets désactivés et l’ATK zéro, puis le bannissement de fin de tour. Cinquante réponses et chaque prompt natif sont rejoués ; le journal et les requêtes finales sont identiques.

Le lot atteint donc **21/21 résolutions ciblées**, distinctes d’une couverture exhaustive des interactions. Les 16 tests ciblés incluent ces contrôles, les deux Duels complets et leurs reprises. L’intégration réelle passe également en source 320 px plat, puis dans le build commun à 390 et 1280 px pour SW1 et SW2 : lancement, reprise, abandon, retour au circuit, position et Deck de ville conservés. Les captures ont été inspectées. Ces dernières passes compilées précèdent la correction ciblée de Panic ; le build final doit intégrer sa révision et employer les checkpoints revalidés.

## Limites conservées

Les 21 cartes ont une résolution ciblée, avec des vérifications supplémentaires des effets accordés et différés. Toutes les combinaisons avec les milliers d’autres cartes ne sont pas couvertes. Les autres cartes anime, les règles de course supplémentaires et les variantes Speed World Neo restent à compléter. Aucune protection globale non écrite dans les scripts fournis n’a été inventée pour rendre les Terrains indestructibles.

Les cartes anime sans illustration locale vérifiée utilisent le visuel d’absence existant. Aucune image de moto refusée en V46 n’a été récupérée ou contournée. La fidélité visuelle 1:1 de ces cartes n’est pas déclarée achevée.

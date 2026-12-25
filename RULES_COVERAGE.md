# Couverture des règles — 14 décembre 2026

Le [contrôle du 14 décembre](docs/audits/galerie-3d-2026-12-14.md) a initialisé les 13 848 cartes du catalogue TCG dans le moteur natif, y compris les 121 cartes interdites en construction. Le contrôle enregistre les effets au démarrage de chaque carte. Les scénarios de duel vérifient séparément les résolutions, les coûts et les annulations. Les résultats d’octobre ci-dessous restent datés.

Les Duels **TCG Advanced strict** et **Duel libre** utilisent le moteur natif EDOPro/WASM et les scripts Lua de Project Ignis. Les **339 Magies de Terrain sont intégrées**, avec données et scripts locaux ; leurs **339 initialisations** passent sans erreur Lua. **406 / 406 scénarios natifs passent sur les 339 Terrains**, avec au moins un effet réel par Terrain. Cette continuation conserve les **377 scénarios de la vague précédente** et ajoute **29 branches sur 13 Terrains** dans les lots continuation A/B. La vague précédente conservait les 353 historiques et ajoutait 24 branches. Les 353 scénarios regroupaient les 128 cas antérieurs et les 225 cas qui achevaient les 224 Terrains sans effet exercé. Une initialisation prouve l’enregistrement des effets, pas toutes les branches du script ; ce document ne certifie pas le TCG complet.

La [nouvelle vague TCG](docs/audits/tcg-complete-wave-2026-10-08.md) ajoute **13 847/13 847 initialisations natives sans erreur Lua**, **70 cas d’Invocation**, **17 de Chaînes**, **56 de combat/fin de Duel**, la liste Advanced complète et la politique Swiss optionnelle. Les preuves historiques de Terrain ci-dessous sont conservées distinctement.

## Autorité et modes

| Route | Cartes proposées | Règles et disponibilité |
| --- | --- | --- |
| Strict natif, par défaut | Recherche dans **13 848 cartes TCG**, avec 390 références historiques initialement affichées. | Main 40–60, Extra/Side 0–15, copies Main+Extra+Side par identité de confiance, liste Advanced complète et disponibilité au 8 octobre. Les interdits restent inspectables ; OCG et prépublications non confirmées sont exclus de la recherche strict. |
| Duel libre natif | 339 Terrains, TCG/OCG/annoncés, plus le catalogue CDB chargé de **14 356 identités** normalisées. | Même format de Deck, trois copies par nom sans liste F&L. Les alias véritables regroupent variantes permanentes et illustrations alternatives. Les cartes partenaires restent soumises à la présence de données/scripts et à leur classification réelle. |
| Anime Sandbox historique | Pool JavaScript de **80 cartes**, dont **29 effets de Terrain**, avec inspection API. | Résolutions locales explicitement implémentées. La recherche de métadonnées n’ajoute pas automatiquement un script de carte. Les règles et tests historiques restent séparés du moteur natif. |

Le moteur natif possède phases, Invocations, coûts, cibles, matériaux, restrictions, fenêtres de décision, chaînes, déplacements, compteurs et calcul des dommages. La façade JavaScript envoie une réponse typée parmi les choix proposés et projette ses requêtes vers les vues. Les ATK/DEF, Niveaux/Rangs, Types actuels et positions viennent du moteur ; ni le renderer ni les anciens helpers de Terrain ne recalculent un effet sur cette route.

MR5 et les flags `TCG_SEGOC_NONPUBLIC | TCG_SEGOC_FIRSTTRIGGER` constituent le profil natif par défaut et sont explicitement appliqués aux preuves de règles TCG. Les vrais Duels utilisent une seed issue du générateur cryptographique ; les tests utilisent une seed fixe et leurs positions initiales sont documentées. Les archives Lua/CDB/WASM conservent leurs octets d’origine. Deux corrections explicites des sources exécutées, pour Dice Dungeon et Duel Tower, sont appliquées à la lecture sous garde SHA-256 ; leur provenance, leur justification textuelle et les comparaisons avant/après sont séparées de celles des archives. Les autres scripts gardent leur source livrée.

## Niveaux de preuve

| Contrôle | Résultat | Portée exacte |
| --- | --- | --- |
| Données et Lua locaux | **339 / 339 Terrains** | CDB, chemins sources, commits, SHA-256 et dépendances archivés. |
| Initialisation native | **339 / 339** | `initial_effect`, enregistrement, requête et démarrage de 339 handles distincts, sans diagnostic Lua. |
| Scénarios de règles | **406 scénarios / 339 Terrains** | Au moins une branche significative par Terrain, avec messages, décisions, queries et fixtures ; 377 objets historiques conservés + 29 branches nouvelles sur 13 Terrains. |
| Procédures d’Invocation historiques | **20 cas natifs** | Fusion, Rituel, Synchro, Xyz, Lien, Pendule et Flip, matériaux, restrictions, annulations et zones MR5. |
| Combats et replays historiques | **21 scénarios natifs** | Damage Step, calcul réel, doubles dégâts, annulation, contrôle, deux attaques, pioche privée et match nul. |
| Choix supplémentaires | **8 parcours officiels + 3 contrats wire** | Déclarations filtrées, poids et préfixes, ajout/retrait, annulation et descriptions cachées. |
| Chaînes et projection | **26 / 26 cas réussis** | 25 cas historiques, plus trois Poses réelles par Call of the Forgotten, restriction native et permutation masquée ; la première livraison du 8 octobre a déjà validé le dernier cas. |
| Continuation des choix | **13 parcours officiels** | Options, positions, contreparties, compteurs, ordre du Deck et déclarations. |
| Fenêtres de décision | **15 scénarios officiels + 1 garde de confidentialité** | Déclarations, sommes, compteurs, ordre du Deck, chaînes obligatoires et Damage Step. |
| Navigateur compilé | **Preuves historiques des 7 et première livraison du 8 octobre** | Parcours et builds archivés séparément ; le gate de la nouvelle vague consigne sa propre validation compilée, sans étendre les anciennes captures aux nouveaux changements. |
| Géométrie et source visuelle | **339 illustrations exactes, 339 décors dédiés, 339 références inspectées, 339 reconstructions** | Les six lots du 7 octobre ont achevé les 209 volumes restants. Ces volumes adaptés au duel restent distincts d’une reconstruction spatiale intégrale 1:1. |
| Modèles des monstres | **36 modèles dédiés, 17 familles de repli** | Les huit nouveaux profils Dieux égyptiens/partenaires populaires ont 48 comparaisons source/ancien/nouveau et préservent les 28 anciens buffers/matériaux. Les lots historiques restent documentés séparément. Profondeurs/proportions adaptées. |
| Détails de Terrain | **9 Terrains enrichis en deux vagues** | Trois premiers Terrains conservés, puis Musée, Restaurant, P.U.N.K. et trois Trickstar : 379 volumes nouveaux, 36 captures avant/après et six planches source. |
| Formes d’attaque et d’effet | **11 présentations en deux vagues, 8 attaques natives** | Quatre attaques de monstres, destruction, réanimation confirmée et négation ; comparaison graphique isolée, sans certification générale des animations. |
| Emplacements des choix | **4 scénarios natifs** | Reborn, Polymérisation, Typhon, Livre de la Lune, Springans Exblowrer et Anti-Spell : copies, zones, EMZ inversées, matériels Xyz, compteurs répartis, indices inchangés et cibles cachées anonymes. |
| Audience des confirmations | **22 nouveaux scénarios natifs, 2 spectateurs par cas** | Huit sources publiques épinglées, coût et résolution du lien actif, quatre inspections privées et deux excavations. Les dix cas historiques restent archivés ; une inspection privée ne publie aucune identité ni statistique cachée. |
| Corrections des textes de cartes | **Dice Dungeon et Duel Tower** | Transformations bornées de la source exécutée, gardes SHA et duels avant/après ; archives d’origine inchangées. |

La [matrice native courante](docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json) garde `bundled`, `initialized`, `effectTested` et `integrationTested` distincts. Les 339 lignes de l’audit Node ne reçoivent pas artificiellement une preuve navigateur générale. Le [rapport navigateur](docs/audits/artifacts/native-duel-ui-2026-10-07/report.json) couvre son parcours public précis. L’atlas affiche séparément disponibilité du moteur, initialisation et scénario exercé, tout en conservant les 29 effets JavaScript historiques.

## Effets exercés dans le moteur natif

Les six lots du **8 octobre** terminent la couverture des **224 Terrains restants** : [A](docs/audits/native-field-batch-a-2026-10-08.md), [B](docs/audits/native-field-batch-b-2026-10-08.md), [C](docs/audits/native-field-batch-c-2026-10-08.md), [D](docs/audits/native-field-batch-d-2026-10-08.md), [E](docs/audits/native-field-batch-e-2026-10-08.md) et [F](docs/audits/native-field-batch-f-2026-10-08.md). Leurs **225 nouveaux scénarios** comprennent recherches, origines/cibles, coûts, restrictions, fenêtres, combat, compteurs et Invocations. La matrice consolidée marque les **339 effets exercés** ; les branches non certifiées restent indiquées par ID dans les audits. Elle garde `integrationTested: 0` car un résultat headless ne prouve pas le parcours de l’interface.

La [nouvelle vague A](docs/audits/native-field-branch-wave-a-2026-10-08.md) ajoute 12 scénarios sur 6 Terrains : retours de Calarium, remplacements Wedju, compteurs et Invocations supplémentaires du Laboratoire, noms distincts/écarts de Boot Sector, conditions de Token de l’École et limites de Xyz Override. La [vague F](docs/audits/native-field-branch-wave-f-2026-10-08.md) ajoute 12 scénarios sur 7 Terrains : pioche Malefic, conditions et échange Dream Mirror, retours Future Visions, Sacrifices/réponses Metaphys, recherche/combat Galloping Gaia et transformation/conditions Argostars. Les **377 cas** restent des preuves de branches nommées, avec contrôles négatifs, et non une exécution de chaque interaction. Le [JSON courant](docs/audits/artifacts/native-field-runtime-wave-2026-10-08.json) conserve les 353 cas historiques sans réécrire leurs audits.

La baseline du **7 octobre** conserve ses 128 scénarios sur 115 Terrains. Son second lot avait ajouté 51 scénarios et 50 Terrains distincts : Weather Forecast et vrais matériaux Lien, Centurion et ses Pièges Continus devenus monstres, Magnacarrier et ses Xyz/superpositions, Patent License, Sangen Summoning et Pseudo Space copiant Wetlands. Ces comptes historiques ne sont pas réécrits.

Les cas conservés du 7 octobre exercent aussi Domain (sacrifice, verrou Extra, bonus au calcul), Toon Kingdom, Lair, Lemuria, Marincess via vrai Crystal Heart, Sanctuary, Secret Village, PSY-Frame, Salamangreat, Traptrip, Rikka, Gates, Triamid, Dark Sanctuary, Orichalcos et Pandemonium. Les branches et partenaires précis figurent dans [l’audit natif des Terrains](docs/audits/native-field-rules-2026-10-07.md).

Les [128 scénarios de la baseline et leur protocole complet](docs/audits/native-field-rules-2026-10-07.md) couvraient notamment :

- **Zombie World, Necrovalley, Molten Destruction, Gaia Power, Wetlands et A Legendary Ocean** : changements de Type/Niveau et statistiques, plancher de DEF, alias Umi et Monster Reborn légalement activé puis annulé à la résolution par Necrovalley.
- **Dragon Ravine et Gateway to Chaos** : défausse en coût distincte de l’envoi par effet, choix du mode, recherche du véritable monstre Rituel et ajout depuis le Deck.
- **Fusion Gate et Extra Net** : choix de Fusion et matériaux, bannissement des trois Blue-Eyes, Invocation Fusion native, trois Fusions successives dans les Main Monster Zones MR5 et pioche déclenchée de l’adversaire.
- **Summon Breaker et Venom Swamp** : troisième Invocation déclenchant le passage en End Phase ; trigger d’End Phase, compteur et perte d’ATK vérifiés par requête.
- **Mausoleum of the Emperor, Harpies’ Hunting Ground et Geartown** : paiement natif de LP pour une Invocation sans Sacrifice, cible/destruction obligatoire après Invocation et effet déclenché depuis le Cimetière après Typhon.
- **Magical Citadel of Endymion et Black Garden** : compteur créé par résolution puis consommé dans un choix de remplacement de destruction ; ATK divisée par deux et véritable Rose Token adverse créé par le script.
- **Union Hangar, Lost World, Pacifis, Dragonic Diagram, Revolving Switchyard, Runick Fountain et Sky Striker Airspace – Area Zero** : équipement et restrictions, remplacement de destruction, jeton et verrou de type, recherche conditionnée à une véritable destruction, limite partagée, recyclage/pioche et effet depuis le Cimetière. Les partenaires réellement utilisés et leurs scripts sont archivés avec les scénarios.

Les [fenêtres natives](docs/audits/native-rule-windows-2026-10-07.md) vérifient notamment Honest dans la Damage Step, Book of Moon exclu de cette réponse, l’ordre de Sangan/Witch obligatoires, les choix de Type/Attribut et les sommes des coûts. La [suite d’Invocations](tests/native-duel-summoning.test.mjs) distingue les vraies procédures de leurs réanimations. Le [parcours Pendule du navigateur](docs/audits/native-pendulum-ui-2026-10-07.md) complète cette preuve sur desktop et mobile.

La présence du moteur et des scripts amont apporte aussi les procédures de Contact Fusion, Invocations alternatives et recettes particulières que le moteur JavaScript historique n’implémentait pas universellement. Elles ne sont plus présentées comme absentes de cette route. Les scénarios ci-dessus ne prouvent toutefois pas chaque recette, fenêtre ou combinaison ni chaque sélection de l’interface.

## Corrections locales des sources exécutées

[Dice Dungeon](docs/audits/native-dice-dungeon-correction-2026-10-08.md) applique le dé de chaque joueur à ses propres monstres, y compris quand le contrôleur du Terrain n’est pas le joueur du tour. Les jets et messages RNG restent natifs ; 24 duels corrigés couvrent les résultats 1 à 6 et le retour aux statistiques imprimées en End Phase.

[Duel Tower](docs/audits/native-duel-tower-correction-2026-10-08.md) suit la clause d’égalité explicite des textes Konami FR/EN : chaque joueur éligible peut invoquer ou refuser indépendamment. Les deux Invocations acceptées forment un événement natif simultané ; les monstres attaquent réellement directement malgré le monstre adverse. Onze scénarios conservent les cas avant/après, ATK inégales, aucun monstre révélé, camp plein et autre contrôleur du Terrain.

Les transformateurs vérifient les SHA-256 de l’original et du résultat et ne s’appliquent qu’à leurs fichiers épinglés. Les sources originales, CDB et WASM demeurent byte-identiques. La source effective modifiée est déclarée dans les preuves, plutôt que présentée comme une nouvelle version officielle de Project Ignis.

## Identités, disponibilité TCG et ressources

La déclaration de nom s’appuie sur les fiches publiques du mode de jeu. En TCG, les 13 848 fiches donnent 13 830 noms déclarables après résolution des alias. Une interdiction de construction du Deck n’empêche pas la déclaration. Les codes privés et les fiches techniques sont écartés par le moteur et par l’interface.

Le Dragon Métallique des Ténèbres aux Yeux Rouges, nº 88264978, utilise une adaptation locale contrôlée de la source pré-errata 88264988 présente dans l’archive. La procédure d’Invocation depuis la main compte les Invocations réussies, tandis que l’effet de résurrection compte les utilisations. Six scénarios natifs et un test d’intégrité couvrent ces règles, y compris les annulations et les coûts.

Les **335 Terrains dont Project Ignis connaît déjà le passcode canonique** utilisent leur source officielle correspondante. Quatre références conservent des scripts de prépublication :

| Canonique affiché | Code natif amont | Carte |
| --- | --- | --- |
| 12845564 | 101402095 | Angelechy Endgame Problem |
| 46273941 | 100458006 | Pere-Zenet Em Heru |
| 88288421 | 100459016 | Field Power Bonus |
| 33700664 | 100458039 | Trirealm Rift Territory - Valvols |

Ces correspondances conservent le code et le véritable alias CDB, le contenu Lua et les descriptions sources ; les images utilisent les passcodes canoniques. Un script provisoire ne confirme ni sortie TCG ni admissibilité de tournoi.

Le constructeur strict applique désormais la **liste Advanced complète** : 121 interdits, 94 limités, 7 semi-limités, plus 9 retours à trois copies vérifiés, avec les dates particulières du 28 septembre. Les **339 Terrains** conservent leurs statuts OCG comme métadonnées séparées. Le relevé historique du 7 octobre refusait cinq sorties TCG futures et six Terrains sans sortie TCG dans les éléments disponibles. Les dates/formats du fournisseur restent distingués des preuves Konami disponibles pour les trois ajouts récents. La sortie primaire d’Angelechy Endgame Problem est annoncée au **8 octobre en Europe / 9 octobre en Amérique du Nord**. Une absence dans une liste Forbidden/Limited ne prouve pas une disponibilité régionale.

Dans tous les modes natifs, les cinq noms toujours traités comme **Umi** partagent leur limite Main/Extra/Side. En Duel libre, les autres noms permanents et variantes d’illustration sont également regroupés par leur alias CDB réel : deux Harpie Lady 1 et deux Harpie Lady 2 font quatre copies du même nom et sont refusées. L’identité physique du passcode reste disponible pour le moteur, l’inventaire et la présentation.

Les archives locales contiennent **14 984 lignes CDB** et **13 702 Lua**, avec 13 541 scripts officiels, 135 scripts de prépublication et 26 helpers. Le catalogue de sélection normalise les variantes, filtre les scopes et types hors Duel ordinaire et demande un script réel, sauf pour un monstre Normal simple. Les jetons sont présents dans les données du moteur mais ne sont pas sélectionnables comme cartes de Deck. Voir [ressources, licences et reproduction](docs/audits/native-card-resources-2026-10-07.md).

## Projection publique et limites

Les [événements visuels natifs](docs/audits/native-duel-integration-2026-10-07.md) reconstruisent une projection publique. Les pioches adverses, poses face verso et mouvements vers des zones cachées ne publient pas leur passcode. Les positions Extra Monster Zones et superpositions Xyz sont conservées ; une carte déplacée en coût ne devient pas une destruction inventée. Un Terrain apparaît après résolution réussie, puis réagit à son retrait, remplacement ou annulation.

Le décodage de `MSG_SHUFFLE_SET_CARD` suit le wire du core : compte `uint8`, bloc de positions sources puis bloc de destinations. Des destinations nulles masquent volontairement la permutation des cartes posées. La façade traite cette association comme inconnue et conserve des événements anonymes ; le 26e cas de chaînes vérifie les trois Poses et la restriction de Call of the Forgotten. Les **26 cas sont réussis**, comme le confirme le [gate de la première livraison du 8 octobre](docs/audits/native-completion-2026-10-08.md). La validation de la nouvelle vague est consignée séparément dans [son gate courant](docs/audits/native-wave-2026-10-08.md).

La [passe de présentation publique](docs/audits/native-public-presentation-wave-2026-10-08.md) corrige aussi les caches après échange de contrôle et renumérotation du Cimetière. Le profil de réanimation exige un vrai `MOVE` Cimetière → Zone Monstre, suivi de `SPSUMMONING` et `SPSUMMONED` ; Necrovalley annulant Reborn ne produit aucune réanimation, et une Invocation Spéciale depuis la main garde son profil ordinaire. Les sept scénarios associés restent distincts du compte des Terrains.

Les [choix de copies](docs/audits/gameplay-wave-c-2026-10-08.md) ajoutent les contextes de zones sans changer UID de sélection, indices, ordre des réponses ou légalité native. Ces libellés ne divulguent pas l’ordre du Deck, de l’Extra Deck ou de la main adverse. Les [dix scénarios d’audience](docs/audits/artifacts/native-confirmation-privacy-2026-10-08.json) vérifient qu’une inspection privée n’accède pas aux métadonnées d’un autre spectateur, ne publie aucun log ni identité de Terrain et ne déclenche aucune requête de statistiques cachées.

Une vraie annulation d’attaque retire uniquement le projectile et les poses liés à son propriétaire/type de zone/index publics, avant l’impact ; une simple négation de chaîne ne supprime pas l’attaque. Les gardes [du renderer](test/real-duel-attack-negation.test.js) contrôlent aussi le mouvement réduit, l’onglet caché et la libération des ressources, séparément de la QA du bundle. Les [sept formes graphiques](docs/audits/effects-wave-2026-10-08.md), les [trois anatomies de monstres](docs/audits/model-wave-2026-10-08.md) et les [trois Terrains détaillés](docs/audits/field-detail-wave-2026-10-08.md) conservent leur portée graphique adaptée.

Les limites restantes concernent la preuve et la plateforme : les milliers de scripts et leurs interactions n’ont pas tous été exercés ; tous les parcours de choix complexes ne sont pas couverts dans le navigateur ; le catalogue libre ne possède pas une vérification exhaustive des listes ou dates territoriales de toutes ses cartes. Rush Duel, Speed Duel, règlement de tournoi chronométré, multijoueur complet et sauvegarde intégrale d’un Duel ne sont pas annoncés comme livrés. Le jeu solo et les modèles procéduraux ne constituent pas une certification Konami ni une reproduction de l’anime 1:1.

Le moteur historique garde ses régressions, ses 29 effets de Terrain et leurs sources/rulings antérieurs. Les [audits du lot JavaScript](docs/audits/terrain-rules-release-batch2-2026-10-07.md) restent consultables comme historique ; leurs chiffres de couverture ne décrivent plus le mode natif par défaut.

## Architecture et validation reproductible

- [NativeDuelRuntime](src/core/native/NativeDuelRuntime.js) possède le handle, les readers synchrones, les décisions typées et les requêtes de l’OCG core.
- [NativeDuelGame](src/core/native/NativeDuelGame.js) projette l’état natif et orchestre les décisions du joueur, de l’IA et des vues ; [NativeDuelDecisions](src/core/native/NativeDuelDecisions.js) traduit les sélections.
- [NativeCardData](src/core/native/NativeCardData.js), [NativeCardRegistry](src/core/native/NativeCardRegistry.js) et [NativeCardCatalogue](src/core/native/NativeCardCatalogue.js) séparent données factuelles, bibliothèque statique et catalogue du Duel libre.
- [DeckBuilderRules](src/ui/DeckBuilderRules.js) conserve les defaults historiques et exige l’option native explicite, avec prédicats de support et identité issus des ressources chargées pour le catalogue libre.

```sh
npm run audit:security
npm run check
node scripts/audit-native-field-runtime.mjs
node scripts/generate-native-field-coverage.mjs
git diff --check
```

`check` exécute les tests Node, audite les 339 JPEG sources et les 339 replis locaux, puis compile Vite. Les assertions natives utilisent le WASM et les scripts réellement livrés, sans mock d’effets ni `skip` en cas d’asset absent. Les tests du constructeur couvrent restrictions, publications, Umi et alias du catalogue libre, sans modifier les tests stricts historiques. Les preuves détaillées et captures restent liées depuis les audits ; [le gate courant de la nouvelle vague](docs/audits/native-wave-2026-10-08.md) consigne 134 fichiers de tests réussis, Vite 108 modules, zéro vulnérabilité et les parcours du bundle gelé sur ordinateur/mobile. La CI et l’aperçu sont vérifiés séparément sur le SHA publié réel. Le [gate de la première livraison du 8 octobre](docs/audits/native-completion-2026-10-08.md) conserve ses propres comptes et empreintes historiques.

## Sources et licences

- [Project Ignis CardScripts, commit épinglé](https://github.com/ProjectIgnis/CardScripts/tree/37f270dc813a12d123707ae255f2bda7922999c4) et [BabelCDB, commit épinglé](https://github.com/ProjectIgnis/BabelCDB/tree/fdf92aea31033cd6c44afa89987c5e00665205e2).
- [Offre complète de sources](public/native/sources/README.md), [notice du sous-système natif](public/native/NOTICE.md) et [NOTICE du wrapper corrigé](src/core/native/vendor/ocgcore/NOTICE.md) : AGPL-3.0-or-later pour le moteur, CardScripts et les nouveaux adaptateurs ; notices MIT propres au wrapper et à Lua. La licence des données et illustrations n’est pas remplacée par celle du code.
- [Rulebook officiel](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf), [Master Rule 2020](https://www.yugioh-card.com/japan/howto/masterrule2020/), [Fast Effect Timing](https://www.yugioh-card.com/en/play/fast-effect-timing/) et [Damage Step](https://www.yugioh-card.com/eu/play/damage-step-rules/).
- [Liste Advanced TCG du 21 septembre 2026](https://www.yugioh-card.com/en/limited/list_2026-09-21/) et [liste OCG du 1er octobre 2026](https://www.yugioh-card.com/japan/event/limitregulation/?list=202610), avec sources et rapprochement détaillés dans [le relevé des 339 Terrains](docs/audits/artifacts/field-banlists-2026-10-07.json).

## Continuation des choix et confirmations

[20 nouveaux scénarios de gameplay](docs/audits/continuation-gameplay-2026-10-08.md) vérifient les trois effets Gateway pour les deux contrôleurs, dix rejets de choix sans coût ni réponse au core, les options de Dragon Ravine et les échelles MR5 gauche/droite. Les descriptions sont décodées selon le `utility.lua` livré (`code << 20 | index`), plutôt que selon l’ancien décalage de quatre bits.

[22 nouveaux scénarios de confirmations](docs/audits/continuation-confirmation-2026-10-08.md) appliquent en production une politique bornée à huit scripts exacts : Gaia, Duel Tower, ROTA, Terraforming, Ravine, Hangar, Sangan et Witch. Une source simplement présente ailleurs dans la Chaîne n’autorise jamais la révélation : seul le lien natif en coût ou en résolution et ses octets exécutés vérifiés sont pris en compte. Smartfon en défense et Diabolos gardent leur audience privée ; les excavations publiques ne changent pas. La classification de toutes les confirmations du catalogue reste à étendre à partir de sources vérifiées.

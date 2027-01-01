# Yu-Gi-Oh! 2.5D Hologram Duel Simulator

Simulateur de duel solo dans le navigateur, inspiré des arènes holographiques de l’anime. Les modes **TCG Advanced strict** et **Duel libre** utilisent désormais le moteur EDOPro compilé en WebAssembly et les véritables scripts Lua de Project Ignis. Le projet fonctionne sans compte ni backend : le Duel reste dans la page, les préférences et les Matchs entre deux Duels utilisent `localStorage`.

**Deux campagnes dans la baie** — Choisir **Entrer en ville** à l’accueil. Les victoires du tournoi allument les étoiles du gant et débloquent les revanches. Le Club propose douze combinaisons à jouer sur le plateau. Pour rejoindre les trois îles des **Feux du Détroit**, prendre le bac au Ponton du couchant. Les deux aventures gardent chacune leur sauvegarde. La quête **Le billet sans nom** relie les quais.

**M** ouvre le plan de la Cité, **C** les parcours du Carnet et **G** le gant. Sur l’eau comme à pied, **V** change de point de vue. Les commandes tactiles sont disponibles à l’écran. Le Plan donne aussi accès aux **Équipements de Duel**, à l’**Arène et ses cockpits** et au **Circuit de Duel à moto**. Le Duel à moto utilise actuellement les règles TCG, les effets de Speed World restent à intégrer. [Lieux, équipements et contrôles de la livraison actuelle](docs/audits/campagne-duel-v43-2026-12-28.md).

Les [techniques graphiques partagées](docs/audits/techniques-v43-2026-12-28.md) couvrent les matériaux PBR, le ciel HDR, les nuages en volume, le cycle jour et nuit, la météo, les reflets et l’éclairage indirect. Les options de la ville et de l’aide des îles adaptent les effets au profil de l’appareil.

La [V47](docs/audits/ville-v47-2027-01-01.md) ajoute les Decks Toon de Pegasus, deux formats Riding natifs, un Tag local à quatre et l’intérieur de Kame. Les taux bornés, preuves et limites de fidélité sont détaillés dans le rapport.

La [V48 et ses vingt chantiers](docs/audits/ville-v48-2027-01-01.md) complète les images des 344 Terrains, ajoute 18 modèles individuels, le parcours Royaume, des espaces publics de Domino, les prises des pilotes et la comparaison visuelle. Les limites de fidélité et du Tag officiel restent explicites.

La [V49](docs/audits/ville-v49-2027-01-01.md) ajoute les cinq géométries de Terrain restantes, les 22 anatomies Riding manquantes, les deux images de décor autorisées et la première moto de Ren. L’Atlas sépare 74 références numériques optionnelles des illustrations propres aux Jetons. Les comparaisons, corrections du Tag partagé et limites du format officiel sont documentées.

### Personnages et Jetons

**Mon personnage** réunit 192 profils des huit séries. Recherchez un nom ou filtrez par série et par disponibilité. Chaque fiche indique sa condition de déblocage et votre progression. Le nom choisi s’affiche en Duel. Dans **Collection et sauvegarde**, les boutons **Exporter ma collection** et **Importer ma collection** transfèrent les déblocages entre navigateurs en conservant les personnages déjà obtenus.

Dans l’**Atlas des Jetons**, basculez entre **Par Jeton** et **Par génératrice**. Les 240 Jetons de Duel ont une carte génératrice identifiée. Le filtre **Jeton illustré** en retrouve 143 avec leur propre image. Les fiches sans illustration peuvent montrer séparément la génératrice. Le moteur crée les Jetons pendant le Duel.

Les [avatars](docs/audits/duelist-avatar-wave-2026-10-09.md), [animations](docs/audits/duelist-avatar-motion-wave-2026-10-11.md), [modèles de Jetons](docs/audits/token-models-wave-2026-10-11.md), [volumes](docs/audits/model-fidelity-wave-2026-10-11.md), [références croisées](docs/audits/multireference-wave-2026-10-13.md) et [compositions](docs/audits/illustration-compositions-wave-2026-10-15.md) décrits dans les archives d’octobre correspondent à des essais antérieurs. La version actuelle utilise les images disponibles et les informations des cartes. Les personnages de campagne se déplacent en 3D. Voir aussi les [contrôles des règles des Jetons](docs/audits/token-rules-2026-10-11.md).

## Boosters et collection

Depuis la préparation de partie, **Ouvrir les packs** propose 50 produits originaux. Déchirez le haut du sachet ou appuyez sur **Ouvrir**. Les ouvertures gratuites alimentent un classeur local. Examinez les cartes et leurs reflets, comparez les 20 finitions et choisissez celle à porter en Duel. Les Decks se chargent dans le constructeur TCG après confirmation si vous avez déjà un Deck personnalisé.

Le mode **Raretés répertoriées**, actif par défaut, associe chaque carte à une rareté documentée pour son numéro. La fiche du proxy indique les références connues. **Logo et tirages** permet aussi de choisir les finitions libres des anciens packs. Les 50 séries et leurs probabilités sont propres au jeu. Voir le [guide des produits scellés](docs/audits/produits-scelles-2026-12-14.md) et les [contrôles des cartes et des impressions](docs/audits/cartes-et-impressions-2026-12-14.md).

## Jouer sur le plateau

En Main Phase, faites glisser une carte depuis votre main vers une zone éclairée. Sur écran tactile, démarrez le geste vers le haut. Un balayage horizontal fait défiler la main. Le repère identifie la zone de Monstre, de Magie et Piège, de Terrain ou l’Échelle Pendule. Relâchez hors cible ou appuyez sur Échap pour annuler. Les éventuels coûts et choix restent à confirmer selon la demande du moteur.

Sur le plateau, la phase actuelle est soulignée en bleu. Les cases dorées permettent de passer directement en **BP** (combat), **M2** (Main Phase 2) ou **EP** (fin du tour). Le moteur vérifie chaque transition. Les cases se verrouillent pendant les choix de cartes et les réponses aux chaînes. Lors d’une sélection multiple, les numéros sur les cartes indiquent leur ordre. Le compteur de chaque pile indique combien de cartes sont sélectionnées. Vous pouvez retirer le dernier choix avant de confirmer.

En **Battle Phase**, faites glisser un monstre autorisé à attaquer vers une carte ciblable ou le bouton d’attaque directe près des points de vie adverses. La flèche devient dorée sur une cible. Le repère compare l’ATK de l’attaquant à la valeur publique en ATK ou DEF de la cible. Une cible cachée reste masquée. Le moteur résout les effets et les dégâts après déclaration. Relâchez ailleurs ou appuyez sur Échap pour annuler. Les commandes au clic et au clavier restent disponibles.

## Cartes et illustrations

Dans **Bibliothèque**, cherchez un nom, un numéro, un CID ou un code d’édition. Le jeu inclut 406 faces complètes et 92 illustrations recadrées. Les 13 858 autres entrées conservent leurs données sans dessin de remplacement. On peut importer ses propres fichiers et choisir l’édition affichée. Les images personnelles restent dans le profil du navigateur.

- **Voir les monstres** ouvre la galerie. Filtrez par Type, Attribut, format et origine du visuel. La jauge indique combien de monstres ont une image parmi ceux de la recherche. Choisissez une vue disponible, ajustez le zoom ou essayez les sons d’Invocation et d’attaque.
- Dans **Magies et Pièges**, choisissez **Voir les cartes**. La recherche accepte aussi un extrait d’effet. Filtrez par famille, type et restriction. **Jouer l’effet** donne un aperçu sonore et visuel.
- **Ajouter au Deck** propose la section adaptée à la carte. Vérifiez le format actif dans le constructeur.

Les bilans [V13](docs/audits/galerie-3d-v13-2026-12-15.md) et [V14](docs/audits/galerie-3d-v14-2026-12-15.md) documentent les anciens portraits et emblèmes de remplacement. La galerie actuelle indique l’absence de visuel sur la fiche.

## Couverture du jeu

Ouvrez **Couverture du jeu · cartes, images et règles** dans la préparation du Duel. Chaque taux correspond à un ensemble précis de cartes, d’images ou de scénarios. Vérifiez les nombres de la version courante avec `npm run audit:progress`. Le [relevé du 14 décembre](docs/audits/duel-hud-et-couverture-2026-12-14.md) conserve les chiffres de cette ancienne version.

## Journal, chaînes et reprises

Sur téléphone, **Vue entière** garde les 32 zones accessibles. Utilisez **Agrandir** pour examiner le terrain de plus près. Pour interrompre un Duel natif, ouvrez **Options** puis **Sauvegarder et quitter**. Choisissez **Reprendre le Duel** à l’accueil. Les décisions enregistrées permettent au moteur de reconstruire la partie. Le chronomètre d’un Match chronométré continue de tourner pendant l’interruption. Le fichier d’export contient les deux Decks et leurs choix. Conservez-le en privé.

L’en-tête indique le joueur actif, le tour, la phase, le nombre de cartes en main et les LP. Ouvrez **LP et lancers** dans le Journal pour retrouver les derniers coûts, dégâts, soins, dés et pièces. Dans **Options**, réglez séparément le volume des effets et de la musique.

Pendant une Chaîne, **M1** indique la source du premier Maillon et **◎ 1** sa cible. Touchez une réponse ou passez la priorité, puis ouvrez la dernière Chaîne dans le Journal de combat. Les zones hachurées en rouge sont condamnées. Le [guide des Chaînes et des modèles 3D](docs/audits/duel-chaines-modeles-2026-12-14.md) explique aussi les coûts, les commandes Gémeau et Pendule, le rappel du Side Deck et les changements de géométrie.

En combat, choisissez votre attaquant, puis touchez un monstre ou le bouton **Attaque directe** sur les points de vie adverses quand il apparaît. Pour jouer depuis l’Extra Deck ou le Cimetière, touchez la pile éclairée et choisissez l’exemplaire voulu. Les annonces de carte, de Type, d’Attribut et de nombre se confirment sur le plateau. Le [guide du 14 décembre](docs/audits/duel-actions-combat-2026-12-14.md) présente ces choix et les cinq effets d’Invocation de la Vue Réelle.

Quand une pile s’éclaire, touchez le Deck, l’Extra Deck, le Cimetière ou les cartes bannies pour consulter les choix autorisés. Vous pouvez filtrer les grandes piles, sélectionner plusieurs exemplaires, passer en liste et revenir au terrain en conservant vos choix. En fin de tour, jouez une réponse depuis la main ou le terrain, ou passez la priorité. Le moteur confirme l’impact des attaques et le remplacement des décors.

Pour détacher un Matériel Xyz, touchez le monstre éclairé. Pour retirer des compteurs, touchez chaque source et ajustez les quantités avant de confirmer. Pour classer des cartes, touchez-les dans l’ordre souhaité. Les numéros sur les vignettes indiquent leur rang. Le [guide des choix sur le terrain](docs/audits/duel-board-advanced-2026-12-13.md) détaille ces gestes, les corrections en Défense et les sept effets de destruction de la Vue Réelle.

La [vérification du 13 décembre 2026](docs/audits/duel-fidelity-2026-12-13.md) décrit les contrôles de règles, le cadrage des cinq caméras, les effets des 339 Terrains et la reprise du Match entre deux duels.

## Modes et bibliothèque

| Mode | Moteur et cartes | Validation du Deck |
| --- | --- | --- |
| **TCG Advanced strict**, par défaut | Moteur natif. Le relevé du 20 décembre 2026 identifie **13 849 cartes TCG**, dont **13 693 admissibles** dans un Deck. | Main 40–60, Extra/Side 0–15, copies cumulées et liste Advanced intégrée du 19 octobre 2026, avec l’entrée différée du 11 novembre. Les interdictions restent consultables. Toutes les sorties régionales récentes n’ont pas été revues. |
| **Duel libre** | Même moteur natif. Recherche dans le catalogue CDB local, y compris les Terrains hors TCG. | Même taille et mêmes sections. Trois copies combinées par nom, sans liste Forbidden/Limited. Les véritables alias de nom et d’illustration partagent cette limite. |
| **Anime Sandbox** | Moteur JavaScript historique, 80 cartes de départ et recherche dans le catalogue local. L’API peut suggérer des numéros si une recherche par nom échoue. | Le jeu vérifie chaque numéro et récupère les caractéristiques locales. Certains effets restent simplifiés, avec **29 scripts de Terrain JavaScript**. |

Le catalogue de Duel libre contient **14 356 identités de cartes** après normalisation des illustrations alternatives et des doublons provisoires. Il accepte les cartes ordinaires dont les données et scripts sont présents, ainsi que les monstres Normal sans script nécessaire. Les jetons restent créés par le moteur pendant le Duel. Cette présence technique ne certifie pas toutes leurs interactions. Dix cartes hors bibliothèque historique disposent de leurs références JPEG exactes locales, dont les trois Dieux égyptiens, Cyber Dragon, Néos, Utopie, Black Luster Soldier et Floraison de Cendres. Les cartes sans image locale restent consultables sous forme de fiches.

Le moteur natif décide des phases, Invocations, coûts, cibles, matériaux, zones, chaînes et résultats du combat. L’interface affiche ses décisions et les statistiques qu’il retourne. Les procédures particulières, dont Contact Fusion ou Invocations alternatives, appartiennent aux scripts amont ; leur présence dans le moteur ne vaut pas preuve d’un parcours UI complet pour chaque carte.

Les trois decks intégrés sont des presets légaux **inspirés** de Kaiba, Yugi et Joey. L’application propose trois profils d’IA, un constructeur Main/Extra/Side persistant, un Duel unique, un **Match au premier à deux victoires** en strict et un parcours original de **12 défis** avec médailles et progression locale. Les Duels nuls peuvent prolonger un Match ; la reprise persistante conserve aussi le Side en préparation entre Duels. Le chronomètre Swiss KDE-E optionnel continue pendant le Side et après rechargement : 50 minutes puis double défaite si le Match est inachevé, sans inventer un résultat de Duel. La reprise d’un Duel en cours est disponible pour le moteur natif.

L’interface reste **solo contre l’IA**. Le protocole WebRTC présent dans le dépôt constitue un socle testé ; il n’est pas annoncé comme un multijoueur complet. Les cartes adverses cachées sont anonymisées dans le DOM et les événements de présentation. La page propose contrôles clavier et tactiles, glisser-déposer, inspection des zones publiques, préférences audio et réduction des animations.

## Portée vérifiée

La [vague TCG complète](docs/audits/tcg-complete-wave-2026-10-08.md) vérifie **13 847 initialisations natives**, la liste complète de **231 lignes officielles**, **70 scénarios d’Invocation**, **17 de Chaînes** et **56 de combat/fin de Duel**. MR5 et les deux flags SEGOC TCG sont désormais le profil natif par défaut. Ces mesures distinguent le chargement de chaque carte des interactions réellement exercées ; elles ne certifient pas toutes les combinaisons du catalogue.

Les **339 Terrains possèdent leurs données et scripts locaux, s’initialisent sans erreur Lua et disposent d’au moins un effet natif réellement exercé**. La [continuation du 8 octobre](docs/audits/native-continuation-wave-2026-10-08.md) porte la preuve à **406 / 406 scénarios sur 339 / 339 Terrains** : elle conserve les **377 scénarios de la vague précédente** et ajoute **29 branches sur 13 Terrains** dans les lots [A](docs/audits/continuation-field-a-2026-10-08.md) et [B](docs/audits/continuation-field-b-2026-10-08.md). Les 377 cas avaient déjà conservé les 353 historiques et ajouté 24 branches. Statistiques, coûts, restrictions, chaînes, déplacements, compteurs, phases, Invocations et combats sont vérifiés pour les branches nommées ; les autres interactions restent non certifiées. Les quatre scripts provisoires conservent leur correspondance explicite vers leurs passcodes canoniques.

Deux défauts de résolution sont corrigés localement d’après les textes : [Dice Dungeon](docs/audits/native-dice-dungeon-correction-2026-10-08.md) attribue à chaque joueur son propre dé ; [Duel Tower](docs/audits/native-duel-tower-correction-2026-10-08.md) permet aux deux joueurs d’invoquer en cas d’égalité. Les archives Lua/CDB/WASM restent byte-identiques. Le lecteur applique des transformations bornées à deux sources exécutées, avec vérification SHA-256 de l’original et du résultat et provenance séparée. Le moteur continue de résoudre les effets et de proposer les choix ; ces corrections ne simulent pas les résultats dans la façade.

Le parcours **archivé du 7 octobre**, sur son build de production en **desktop 1280 × 900 et mobile 390 × 844**, vérifie la bibliothèque, le lancement natif, Invocation Normale, pose de Magie, accès Extra Deck, tour de l’IA, pioche suivante et confidentialité adverse, sans erreur JavaScript, échec d’asset natif ni violation CSP. Ces preuves ne sont pas étendues automatiquement aux 339 branches de scripts ou à toutes les cartes du catalogue complet.

Les [21 nouveaux scénarios de combat](docs/audits/native-battle-timing-2026-10-07.md) contrôlent replays, Damage Step, coûts, changement de contrôle et match nul. Le choix de cible d’un effet ne réutilise plus la cible de l’attaque précédente. Les [8 parcours officiels de choix et 3 contrats](docs/audits/native-choice-flows-2026-10-07.md) vérifient déclarations, sommes et confidentialité.

Les suites exécutent aussi **20 cas de procédures d’Invocation** et **15 scénarios de fenêtres de décision**, avec les mêmes données et scripts officiels. Elles couvrent matériaux, zones MR5, coûts, restrictions, annulation d’Invocation et réponses de Damage Step. Le [parcours Pendule desktop/mobile](docs/audits/native-pendulum-ui-2026-10-07.md) invoque réellement depuis la main et l’Extra Deck face recto via les choix du moteur.

Les [25 scénarios de chaînes du 7 octobre](docs/audits/native-chain-interactions-2026-10-07.md) conservent leurs preuves de Creature Swap et des Pièges devenus monstres. La [suite validée du 8 octobre compte 26 cas réussis](docs/audits/artifacts/native-chain-interactions-2026-10-08.json), dont le 26e est déjà confirmé par le [gate de la première livraison](docs/audits/native-completion-2026-10-08.md) : Call of the Forgotten Pose trois Pièges, impose sa restriction native et masque la permutation des cartes face verso. Le wrapper décode le compte `uint8` puis les deux blocs de positions de `MSG_SHUFFLE_SET_CARD` ; une destination masquée ne divulgue aucune association entre identité et zone. Les [13 parcours supplémentaires de choix](docs/audits/native-choice-continuation-2026-10-07.md) exercent options, positions, compteurs, sommes, Types et Attributs. Les noms et caractéristiques actuels viennent des requêtes natives, sans changer l’identité physique de la carte. Les libellés de Hazy Flame Sphynx et les statistiques de l’inspecteur sont corrigés.

Voir [la couverture et ses limites](RULES_COVERAGE.md), [le gate TCG courant](docs/audits/tcg-complete-wave-2026-10-08.md), [la matrice native de 406 scénarios](docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json), [le gate historique de la première livraison du 8 octobre](docs/audits/native-completion-2026-10-08.md), [l’audit précédent des règles](docs/audits/native-field-rules-2026-10-07.md), [les fenêtres de décision](docs/audits/native-rule-windows-2026-10-07.md), [l’intégration et les visuels publics](docs/audits/native-duel-integration-2026-10-07.md) et [le rapport navigateur compilé](docs/audits/artifacts/native-duel-ui-2026-10-07/report.json). Le projet ne constitue pas une certification exhaustive TCG ni un arbitre de tournoi.

Les [choix de copies de même nom](docs/audits/gameplay-wave-c-2026-10-08.md) affichent les emplacements et positions fournis par le moteur, y compris les Zones Monstre Extra adverses inversées, sans changer les indices des réponses ni révéler l’ordre du Deck ou les identités cachées. La [présentation publique corrigée](docs/audits/native-public-presentation-wave-2026-10-08.md) distingue une vraie réanimation — mouvement Cimetière → Zone Monstre suivi de `SPSUMMONING` puis `SPSUMMONED` — d’une Invocation Spéciale ordinaire ou annulée. Les inspections privées ne deviennent pas des révélations publiques ; une attaque réellement annulée retire son projectile et son impact différé. Les preuves ciblées et la validation du nouveau navigateur restent distinguées dans le gate courant.

## Vues et Terrains

La vue **Compacte** reste initiale ; **Arène** et **Vue Réelle** partagent le même Duel. La Vue Réelle est chargée à son premier affichage : console et tapis du joueur, plateforme en perspective et adversaire derrière son terminal. Elle propose les décors de base **Clairière KaibaCorp** et **Grotte / Ruines**.

Les **339 illustrations originales** de Terrain sont réhébergées localement, entières, avec proportions et octets JPEG préservés, sans filtre de couleur. Leurs URL, dimensions, palettes et SHA-256 sont archivés. Les **339 cadres de carte complets** sont également locaux. Une carte posée ou encore en chaîne ne devient pas un décor actif ; l’environnement suit la résolution native réussie, son annulation, retrait et remplacement.

La géométrie compte désormais **339 décors dédiés**, **339 références inspectées** et **339 reconstructions depuis leurs sources**. Les six lots du **7 octobre** ont achevé les **209 Terrains restants** : scènes et architectures, espaces mystiques, machines, villes et jardins, sanctuaires et phénomènes naturels. Leurs **627 comparaisons avant/source/après** sont archivées avec leurs empreintes. Ces volumes ne revendiquent pas une reconstruction 3D intégrale 1:1. Les volumes restent adaptés à la lisibilité du plateau. Les 336 WebP originaux servent de repli ; les trois nouvelles références utilisent leur JPEG exact en repli. Les captures de l’anime ne sont pas utilisées comme textures.

Le bouton **EXPLORER LES TERRAINS** distingue illustration exacte, géométrie étudiée, volumes reconstruits, script natif disponible, initialisation vérifiée et scénario d’effet exercé. Ses filtres et ses 29 pages donnent accès aux 339 Terrains. Les profils de monstres ordinaires comptent **36 modèles dédiés et 17 familles de repli**, auxquels s’ajoutent les **240 identités natives de Jetons et leurs 42 familles anatomiques**. Les [trois Dieux égyptiens](docs/audits/popular-gods-models-2026-10-08.md) et [cinq partenaires populaires](docs/audits/popular-staples-models-2026-10-08.md) ajoutent huit anatomies distinctes, **48 comparaisons source/ancien/nouveau** et une conservation intégrale des 28 anciens profils/buffers/matériaux. [Battle Ox, Saggi et Curse of Dragon](docs/audits/continuation-monster-2026-10-08.md) ajoutent trois silhouettes, 18 comparaisons et une preuve de conservation intégrale des 25 anciens modèles. [La Jinn, Mystical Elf et Beaver Warrior](docs/audits/model-wave-2026-10-08.md) ajoutent trois anatomies volumétriques issues de leurs JPEG inspectés, avec **18 comparaisons source/ancien/nouveau** sur trois angles au repos et en pose. Ils complètent les [modèles Slime et Apophis](docs/audits/trap-monster-models-2026-10-08.md), dont la livraison historique avait porté le total de 20 à 22 et conservé 12 comparaisons. Le rig et le mouvement réduit sont pris en compte ; les modèles n’utilisent aucune plaque d’illustration comme corps. Leurs profondeurs/proportions restent adaptées et la robe basse de Mystical Elf est extrapolée : aucun 1:1 spatial intégral n’est certifié. Les procédures Fusion, Synchro, Xyz, Lien, Rituel, Pendule et Flip disposent de sept effets visuels distincts, déclenchés par la procédure native réussie ; une Fusion réanimée reste une Invocation Spéciale et reçoit le motif de réanimation lorsque son retour du Cimetière est confirmé par le core. Les personnages de certaines illustrations ne possèdent pas tous un modèle 3D. Quatre motifs de résolution de Terrain (ondes, croissance, ombres, lumière) complètent ces effets. Les révélations de combat ou par effet utilisent une présentation distincte d’une Invocation Flip. Voir [l’audit des modèles](docs/audits/monster-fidelity-2026-10-07.md), les nouvelles références [urbaines](docs/audits/urban-terrain-references-2026-10-07.md), [technologiques](docs/audits/field-technology-references-2026-10-07.md), [mystiques](docs/audits/field-mystical-references-2026-10-07.md) ainsi que les nouveaux lots [végétaux](docs/audits/field-wild-references-2026-10-07.md), [aquatiques](docs/audits/field-aquatic-references-2026-10-07.md), [sombres](docs/audits/field-dark-references-2026-10-07.md) et [les détails visuels restants](TERRAIN_REFERENCE_AUDIT.md).

La [passe de détails des Terrains](docs/audits/field-detail-wave-2026-10-08.md) enrichit **Chicken Game, Chorus of Sanctuary et Archfiend Palabyrinth** avec personnages, véhicules, chérubin, signes musicaux et visages sculptés : **18 captures avant/après**, sans remplacer leurs illustrations exactes ni certifier les détails des 336 autres Terrains. Une [passe distincte de sept formes d’attaque et d’effet](docs/audits/effects-wave-2026-10-08.md) affine les attaques du Dragon Blanc, du Dragon Noir, du Gardien Celte et du Crâne Invoqué, ainsi que destruction, réanimation et négation. Les quatre attaques sont réellement exercées par le core ; la comparaison graphique reste distincte du parcours compilé de la [nouvelle vague navigateur](docs/audits/native-wave-ui-2026-10-08.md).

## Développement

Utilisez Node.js 20.19 ou plus récent. La V42 a été vérifiée sur Node.js 24.22.3.

```sh
npm ci
npm run dev
```

Pour vérifier le projet, lancez les commandes suivantes.

```sh
npm run audit:security
npm run check
```

`check` exécute les tests Node, les audits des 339 JPEG sources et des 336 fichiers WebP, puis produit le build Vite dans `dist/`. Aucun script lint/typecheck séparé n’est défini. Les tests natifs chargent les assets WASM, CDB et Lua livrés ; ils ne simulent pas les résultats des scripts de carte. La [reprise avec références croisées du 13 octobre](docs/audits/multireference-wave-2026-10-13.md) compte **2 798 tests réussis** et un build de **147 modules**. La [vague de fidélité précédente](docs/audits/model-fidelity-wave-2026-10-11.md) conserve son relevé de **2 783 tests réussis** et son build de **146 modules**. La [vague Jetons précédente du 11 octobre](docs/audits/token-models-wave-2026-10-11.md) conserve son relevé de **2 731 tests réussis**, build de **146 modules** et zéro vulnérabilité. Les parcours compilés et les preuves de livraison y sont relevés séparément. Le [gate du 8 octobre](docs/audits/native-wave-2026-10-08.md) conserve ses **134 fichiers de tests réussis**, son build de **108 modules**, zéro vulnérabilité et ses parcours historiques sur ordinateur/mobile. Les preuves de publication sont relevées séparément sur leur SHA distant réel. Le [gate historique de la première livraison du 8 octobre](docs/audits/native-completion-2026-10-08.md) conserve ses **125 fichiers de tests réussis** et son build de **104 modules** ; ces comptes ne sont pas ceux du nouveau build. Le [gate du 7 octobre](docs/audits/native-progress-2026-10-07.md) conserve ses **121 fichiers de tests réussis**, comparaisons visuelles et preuves navigateur sur son build historique. Le [gate précédent](docs/audits/native-expansion-2026-10-07.md) conserve son relevé historique de 113 fichiers de tests. La [continuation précédente](docs/audits/native-continuation-2026-10-07.md) conserve son relevé historique de 44 décors.

Ces deux commandes régénèrent les relevés du moteur.

```sh
node scripts/audit-native-field-runtime.mjs
node scripts/generate-native-field-coverage.mjs
```

Les archives de référence d’octobre contiennent **14 984 lignes CDB** et **13 702 sources Lua**, dont 13 541 scripts officiels, 135 de prépublication et 26 helpers. La provenance, les correspondances et les instructions de reproduction figurent dans [l’audit des ressources](docs/audits/native-card-resources-2026-10-07.md). Le chargement natif reste local, sans API distante pendant le Duel.

## Sources, licences et images

Le sous-système natif, le moteur EDOPro et CardScripts sont distribués sous **AGPL-3.0-or-later**. Le wrapper amont et l’interpréteur Lua conservent leurs notices **MIT**. Les attributions et la portée des licences sont décrites dans [la notice native](public/native/NOTICE.md) ; [le texte de licence du sous-système](public/native/licenses/native-subsystem-AGPL-3.0.txt) est livré avec les assets. Les déclarations des composants historiques restent distinctes.

L’[offre de sources accessible depuis l’application](public/native/sources/README.md) fournit les archives complètes épinglées du moteur, Lua et wrapper, les empreintes et les instructions de reconstruction. Les sources de l’application, interfaces portées, loaders et correctifs sont accessibles dans [le dépôt public](https://github.com/darknigthmare/yugioh-25d-holograms/tree/codex/duel-v27-20261226). Les Lua exacts et leurs crédits sont servis dans `/native/scripts.json`, avec leur texte COPYING. BabelCDB ne déclare pas de licence dans le snapshot amont : sa provenance ne remplace pas une autorisation de redistribution des données ou textes.

Les métadonnées Sandbox proviennent de YGOPRODeck. Les images locales suivent sa [consigne de téléchargement et réhébergement](https://api.ygoprodeck.com/api-guide/) ; l’application ne hotlinke pas les illustrations de Terrain. Yu-Gi-Oh!, les cartes et marques associées appartiennent à leurs ayants droit. Ce projet fan, non commercial et non officiel n’est ni produit, ni approuvé, ni soutenu par Konami. L’[audit de préparation commerciale](docs/audits/commercial-readiness-2026-09-08.md) conserve les prérequis de droits distincts des licences du code.

## Références de règles

- [Official Rulebook](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf)
- [Tournament Policy v2.5](https://www.yugioh-card.com/en/downloads/penalty_guide/YGOTCG_Tournament_Policy_v_2_5.pdf)
- [Master Rule 2020](https://www.yugioh-card.com/japan/howto/masterrule2020/)
- [Liste Advanced du 21 septembre 2026](https://www.yugioh-card.com/en/limited/list_2026-09-21/)

Les [six Terrains enrichis](docs/audits/continuation-terrain-details-2026-10-08.md) ajoutent 379 volumes : Musée, Restaurant, P.U.N.K., Light Arena, Live Stage et Light Stage. Les 333 autres décors et les 339 illustrations restent identiques. Les [quatre nouvelles attaques](docs/audits/continuation-effects-2026-10-08.md) distinguent Magicien Sombre, Magicienne des Ténèbres, Castor et La Jinn.

Le [gameplay corrigé](docs/audits/continuation-gameplay-2026-10-08.md) décode les descriptions officielles sur vingt bits, exige un choix explicite entre plusieurs effets sans consommer de coût après annulation, et conserve chaque échelle Pendule à son emplacement MR5 réel. Les [confirmations publiques](docs/audits/continuation-confirmation-2026-10-08.md) reposent sur huit scripts exécutés épinglés et le lien natif actif ; les inspections de Deck restent réservées au destinataire, dans un panneau séparé. Les deux panneaux sont nettoyés à la fin ou au remplacement du Duel.

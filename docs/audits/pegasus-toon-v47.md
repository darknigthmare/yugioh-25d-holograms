# Pegasus et les Decks Toon · V47

Les trois sauvetages peuvent maintenant affronter des listes de Pegasus fondées sur ses cartes attestées du Royaume des Duellistes. Ce sont trois adaptations TCG de quarante cartes. Les quantités et la répartition des trois rencontres sont des choix du jeu. L’anime ne révèle pas trois listes complètes permettant de certifier leur reproduction exacte.

## Sources et choix canoniques

La [liste des Decks de Pegasus](https://yugipedia.com/wiki/Maximillion_Pegasus%27_Decks) a été consultée en texte. Son tableau du Royaume identifie les cartes utilisées contre Yugi et Kaiba. Les pages des épisodes ont également été lues pour contrôler les principaux noyaux.

- [Épisode 27](https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_027) présente Toon World et Blue-Eyes Toon Dragon.
- [Épisode 38](https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_038) présente Dark-Eyes Illusionist, Black Illusion Ritual et Relinquished.
- [Épisode 39](https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_039) présente Relinquished, Polymerization, Thousand-Eyes Idol et Thousand-Eyes Restrict.

La section Doma du même index décrit ensuite Alister utilisant le Deck en se faisant passer pour Pegasus. L’épisode 151 ne montre que Thousand-Eyes Restrict dans le souvenir de la défaite contre Mai. Toon Table of Contents a donc été écarté de ces trois listes, faute de preuve directe suffisante pour l’attribuer ici au véritable Pegasus du Royaume. Les cartes anime sans équivalent TCG et les règles spéciales du Royaume ne sont pas reproduites comme si elles étaient légales en Advanced.

| Souvenir | Noyau | Main | Extra |
| --- | --- | --- | --- |
| Solomon | Toon World et les quatre premiers Toons, avec les monstres du Royaume | 40 | 0 |
| Mokuba | Toons, Relinquished et Black Illusion Ritual | 40 | 0 |
| Seto | Toons et la Fusion exacte Relinquished + Thousand-Eyes Idol | 40 | 3 Thousand-Eyes Restrict |

Les 22 identités sont de vraies cartes du catalogue local. Aucune carte, aucun passcode et aucun effet n’ont été inventés. Le passcode numérique 2964201 est la représentation normalisée de 02964201 pour Ryu-Ran. Les trois profils respectent la liste Advanced du projet datée du 20 décembre 2026.

## Fidélité des règles

Toon World reste une Magie Continue dans une Zone Magie/Piège. Il ne devient pas une Magie de Terrain. Les premiers Toons utilisent leurs textes TCG, avec les conditions de présence de Toon World, l’attente avant leur première attaque et le coût de leurs attaques. Toon Alligator reste un Monstre Normal. Son nom ne lui attribue pas les effets des Monstres Toon.

Les Invocations Rituelles et Fusion utilisent réellement les cartes nécessaires. L’absorption de Relinquished et de Thousand-Eyes Restrict ainsi que le verrou d’attaque de ce dernier sont résolus par les scripts Lua et le cœur natif existants. La Magie d’Équipement Shine Palace conserve ses restrictions TCG, même lorsque celles de l’anime diffèrent. Aucune lecture des mains adverses ni modification du mélange de production n’est ajoutée.

## API et intégration

`PegasusToonDecks.js` exporte `pegasusToonProfiles`, `getPegasusToonProfile(id)` et `buildPegasusToonDeck(id)`. Les identifiants sont `solomon`, `mokuba` et `kaiba`. Un profil contient ses listes de passcodes, son plan adverse, ses sources et sa distinction entre canon et adaptation. La factory renvoie synchroniquement `{mainDeck, extraDeck, sideDeck}`.

`PegasusToonCards.js` est généré depuis les données locales et le convertisseur TCG natif par `scripts/generate-pegasus-toon-cards.mjs`. Le hash SHA256 du CDB source est `4d663cc458934cff2b944204f641838f03803bffac3d12106082171d9dee5d8d`. Les modèles imprimés restent figés, les projections de Duel possèdent leur état mutable. Le module ne modifie ni SoloCampaign ni les règles du moteur.

L’intégration racine versionne les nouvelles rencontres Toon et conserve les anciennes rencontres V46 pour leurs historiques et Duels suspendus. Modifier une composition adverse sans cette distinction invaliderait la reproduction d’une ancienne partie.

## Vérification bornée

| Mesure | Résultat | Portée |
| --- | --- | --- |
| Profils Main/Extra validés en TCG | 3/3 · 100% | Ces trois listes seulement |
| Identités et modèles imprimés conformes au catalogue natif | 22/22 · 100% | Cartes sélectionnées pour ces profils |
| Scripts nécessaires réellement disponibles | 14/14 · 100% | Huit Monstres Normaux ne nécessitent pas de script |
| Scénarios ciblés d’effets réussis | 6/6 · 100% | Cas décrits ci-dessous, pas une preuve exhaustive de tous les effets |
| Duels représentatifs terminés | 3/3 · 100% | Ouvertures de régression contrôlées et documentées |
| Duels supplémentaires avec mélange non contraint | 3/3 · 100% | Un seed de test fixe, aucune estimation du taux de victoire |
| Rectos disponibles via le résolveur local | 22/22 · 100% | Petit recto de Polymerization conservé ; 21 autres rectos canoniques ajoutés, avec leurs miniatures et illustrations publiées |
| Listes anime complètes reproduites exactement | Inconnu | Quantités complètes non révélées, aucune affirmation 1:1 |

Les deux tests de `tests/pegasus-toon-decks.test.mjs` comparent les 22 modèles au convertisseur natif, contrôlent les scripts, les types, les quantités, la légalité et les distinctions Toon World/Toon Alligator.

Les six positions publiques préparées de `scripts/audit-pegasus-toon-effects.mjs` vérifient les points suivants.

1. Toon Mermaid ne peut pas être Invoquée avant Toon World. Celui-ci coûte 1 000 LP. Une Invocation Normale peut attaquer le même tour où le Toon doit attendre. Au tour suivant, le Toon attaque directement malgré un défenseur non Toon et paie 500 LP.
2. Un Toon adverse supprime cette possibilité d’attaque directe.
3. Détruire Toon World détruit le Toon original associé.
4. Black Illusion Ritual utilise un véritable Sacrifice, Invoque Relinquished et son absorption reprend l’ATK 1 900 de la cible.
5. Polymerization ne propose pas cette Fusion quand Thousand-Eyes Idol manque.
6. La Fusion avec les deux véritables Matériels aboutit à Thousand-Eyes Restrict. Son absorption reprend l’ATK 1 300 de la cible et son verrou empêche l’autre monstre d’attaquer.

Ces positions isolées ne constituent pas les Decks de campagne. Les Duels complets de `scripts/audit-pegasus-toon-games.mjs` utilisent les vraies listes validées, 8 000 LP, les règles TCG et l’IA habituelle. Trois ouvertures de régression permettent d’observer l’IA activer Toon World, Invoquer ses Toons, réaliser le Rituel de Mokuba et la Fusion de Seto. Leurs 20 tours produisent 581 réponses enregistrées. Les trois parties supplémentaires avec `--unconstrained` totalisent 20 tours et 503 réponses. Les six fins viennent du cœur natif par LP à zéro, sans RETRY ni erreur Lua. Les ouvertures et seeds restent dans le script d’audit, jamais dans la factory du produit.

Les rapports des règles sont conservés sous `/workspace/v47-qa/pegasus` dans `unit.log`, `effects.json`, `games.json` et `games-seed19.json`. Le lot n’ajoute aucune copie de build. Les 63 JPEG ajoutés occupent exactement 5 614 712 octets, en plus des références textuelles et preuves.

## Provenance des véritables images

La recherche dans les fichiers locaux et 100 archives ZIP n’a trouvé aucun des 21 rectos manquants. Deux homonymes numériques étaient des captures de modèles 3D ; ils ont été inspectés puis écartés. Le relevé détaillé reste dans `/workspace/v47-qa/pegasus-art/local-search.json`. Les dépendances, caches et archives de sources natives sont exclus de ce relevé borné.

Le [guide YGOPRODeck](https://ygoprodeck.com/api-guide/#card-images), consulté le 1 janvier 2027, demande de conserver et réhéberger les images plutôt que de les appeler continuellement à distance. Le pipeline d’archivage existant applique déjà ce fonctionnement. Les noms et les passcodes des 21 cartes ont été comparés au [snapshot de l’API](artifacts/pegasus-card-art-v47-api.json) avant acquisition. Seule l’image dont l’identifiant est exactement le passcode canonique est retenue.

Le [manifeste](artifacts/pegasus-card-art-v47.json) fournit l’URL source, le SHA-256, la taille et les dimensions de chaque fichier. Les trois variantes publiées par le fournisseur sont enregistrées séparément : recto complet, miniature et illustration recadrée par le fournisseur. Les octets JPEG restent inchangés ; aucun redimensionnement, détourage, filtre, génération ou remplacement de personnage n’est appliqué. Le petit recto existant de Polymerization reste intact. Le script `scripts/archive-pegasus-card-art.py` conserve les fichiers existants, limite les requêtes à une simultanée et espace les nouveaux appels de 0,6 seconde. Toute erreur arrête l’acquisition sans nouvelle tentative ni autre source.

L’index `NativeCardReferenceArt.js` sert la bibliothèque, les inspections, les Decks et les projections natives avec des chemins locaux. Le module Pegasus est régénéré depuis ce même résolveur. Aucun hotlink d’image n’est ajouté en production.

Ces images sont les véritables cartes TCG publiées pour ces identifiants ; leur langue, leur édition ou les variations d’illustration ne sont pas présentées comme les rectos exacts de chaque épisode. Le taux **22/22** porte sur leur disponibilité, pas sur la fidélité des modèles 3D. Les volumes Toon, poses, animations et performances sur téléphone restent à comparer et mesurer séparément.

Le catalogue tous formats passe de **498/14 356** à **519/14 356** cartes avec une image locale, dont **427/14 356** avec un recto complet et 92 illustrations seules. Le sous-ensemble des fiches TCG passe de **483/13 849** à **504/13 849** ; il inclut les cartes interdites consultables et ne doit pas être divisé par les 13 693 entrées autorisées en Deck. Ces mesures sont distinctes des 22 cartes Pegasus.

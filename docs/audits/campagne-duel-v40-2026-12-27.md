# Duel V40 · La cité des dix étoiles

Cette version prolonge la V39, révision `4582816`. Le nouveau tournoi urbain et l’archipel sont accessibles séparément dès l’accueil. Les deux utilisent les cartes existantes et le même moteur de Duel TCG strict. Leurs progressions restent indépendantes.

## Campagne II · Guide de jeu

Choisir **Entrer en ville**. Le dernier monorail dessert le Dôme des finales. Pour monter à bord, il faut remplir le gant et reconstituer le plan des six qualifications. Ce scénario original combine un gant à étoiles et une chasse aux fragments dans une ville nocturne. Ses règles de tournoi sont propres à cette campagne.

1. Partir avec deux étoiles. Utiliser **Plan** pour se rendre à une rencontre, ou marcher avec les flèches, ZQSD, WASD ou le joystick. Toucher la rue permet de rejoindre un point. Un déplacement manuel interrompt le trajet.
2. Appuyer sur E pour parler. Choisir le Deck Sacrifice, Rituel ou Fusion. Les trois Decks sont des sélections strictes déjà présentes dans le jeu. La mise peut être d’une ou deux étoiles selon le solde. Le menu indique les conséquences avant de s’engager.
3. Chaque victoire en qualification rapporte la mise, dans la limite de dix étoiles. La première victoire sur chaque adversaire fournit un fragment. Un Duel nul rend la mise. Une défaite la retire. Un gant vide entraîne une réinscription avec deux étoiles et un plan vierge.
4. Réunir les six fragments dans l’ordre souhaité. Rejouer des qualifications au besoin pour atteindre dix étoiles. La demi-finale à la gare aérienne ouvre le Dôme. Les deux derniers Duels sont sans mise. Après la demi-finale, les anciennes qualifications se rejouent librement.
5. Le bouton **Retour en ville** ramène à la rencontre et permet de voir la séquence de victoire. Une défaite ou une égalité propose un nouvel essai. Les résultats proviennent du moteur de Duel.

G ouvre le gant en 3D. M ouvre le plan. Maj permet de courir. J et L tournent la caméra. La molette règle le recul. Le mode de réduction des mouvements stabilise la caméra des séquences. Si WebGL ne démarre pas, le plan donne accès aux rencontres en 2D.

### Sauvegarde

Dans **Carnet**, exporter le fichier du tournoi pour changer de navigateur. Les Duels de l’historique servent à recalculer les étoiles, fragments, réinscriptions et qualifications. L’import demande une confirmation. Un Duel suspendu accepte uniquement le carnet dont l’historique correspond à son point de reprise. L’empreinte locale sert à détecter une divergence accidentelle. Les fichiers restent modifiables par leur propriétaire.

Le fichier du tournoi ne transporte pas un Duel en cours. **Options → Sauvegarder et quitter**, puis **Reprendre le Duel** restent associés au navigateur, à l’hôte et au port. Pour changer d’appareil, terminer la rencontre puis exporter. La progression du tournoi utilise `ygo_star_circuit_v1`.

## Les huit chantiers

| Axe | Ajout | Contrôle |
| --- | --- | --- |
| 1 · Rendu | Mer animée en volume, reflets, végétation, matières et éclairage évolutif. Immeubles, voies et fenêtres instanciés en ville. | 13 états de lumière au fil des victoires dans l’archipel |
| 2 · Exploration | La ville compte huit lieux de rencontre, dont trois intérieurs accessibles à pied. Le monorail anime le quartier de la gare. | 3 288 trajets vérifiés depuis 403 points du quadrillage et huit positions devant les adversaires |
| 3 · Cinématiques | Plans des douze victoires de l’archipel, panoramique du premier matin, prologue urbain et plans de victoire en ville. | 60 projections des trois phares vérifiées, à cinq instants et sur quatre formats |
| 4 · Animation | Chevilles, poignets, capes, visières et gestes des projections masquées. Gant équipé et inspectable. | 4 familles de gestes de dialogue et 10 logements d’étoiles |
| 5 · Quêtes | Trois lettres dans l’archipel, deux destinataires par lettre et un souvenir par remise. Dialogues après les deux fins et scène bonus. | 6 choix, 24 répliques et 16 variantes du texte final contrôlés |
| 6 · Sauvegardes | Le carnet des îles transfère position, archives, choix, quêtes, fin et médailles. Le carnet de ville transfère le tournoi. | 31 fichiers invalides refusés pour les îles. Essais de transfert du carnet sur trois formats Chromium |
| 7 · Coûts et Xyz | Reprise de la priorité, libellé de détachement et retour public du porteur à l’Extra Deck. Le journal garde le numéro du Maillon et ne lit pas les cartes cachées. | 434/442 → 442/442 événements de reprise identiques dans 20 Duels. 28 détachements identifiés, 28 reprises anciennes et 12 retours à l’Extra Deck |
| 8 · IA | Choix entre plusieurs remplacements de pioche, interruptions et restriction de Jeu de Pénalité. | 104/244 → 244/244 décisions attendues. Les défaites évitables par épuisement du Deck passent de 24 à 0 sur ce groupe |

Dans l’archipel, ouvrir **M → Quêtes** pour suivre une lettre. Choisir **Sauvegarde** pour exporter l’ensemble du voyage, médailles comprises. L’export du parcours solo classique reste limité aux résultats. Le premier matin devient accessible après les trois remises et le dénouement. Le jour persiste ensuite au rechargement.

## Méthode et limites

- Le test de progression simule les 720 ordres possibles de qualification. Les 24 combinaisons de trois Decks et huit adversaires ont été lancées puis reprises dans le moteur natif avec comparaison de l’état du Terrain. Les 3 288 trajets concernent les chemins calculés et la géométrie des limites.
- Chromium sous SwiftShader a servi à vérifier le tournoi. Sur ordinateur, le premier Duel a été suspendu, restauré et abandonné avec deux étoiles en jeu. Le test de développement simule ensuite une victoire par abandon adverse. Le test tactile utilise une sauvegarde préparée pour montrer le gant complet et vérifier l’accès à la finale.
- Les contrôles des îles utilisent notamment une progression préparée de 24 médailles pour examiner la scène bonus et la réexportation. Les 244 décisions de pioche comprennent 156 cas concurrents, 40 interruptions et 48 restrictions.
- Les 315 fichiers de tests Node donnent 6 218 réussites en six groupes, sans échec, abandon ni test ignoré. La compilation Vite signale des modules de plus de 500 ko et la résolution du WASM au chargement. L’audit npm des dépendances de production indique zéro vulnérabilité connue.
- Le rendu est stylisé et les dialogues restent écrits. Les silhouettes réutilisent les adversaires existants. La première campagne conserve ses bâtiments de fond. La ville possède trois intérieurs, un seul quartier parcourable et des façades décoratives. Le monorail est animé et le déplacement vers l’arène se fait à pied ou via le plan.
- Il reste à jouer tout le tournoi avec des victoires humaines et à mesurer la fluidité sur GPU physiques. Le niveau AAA et la reproduction 1:1 ne sont pas établis. Les pourcentages s’appliquent aux groupes vérifiés, sans estimation globale de la conformité TCG.

Le catalogue reste identique avec 498 illustrations locales sur 14 356 cartes, 143 illustrations de Jetons sur 240, 329 Terrains illustrés sur 329 dans le périmètre TCG et 339 sur 344 au total. Le tableau de bord historique reste à 34 indicateurs au maximum sur 52.

## Reproduire les essais

Les tests spécifiques sont [la progression du tournoi](../../test/star-circuit.test.js), [les reprises natives](../../tests/star-circuit-native.test.mjs), [les quêtes](../../test/beacon-voyage.test.js), [les plans de caméra](../../test/beacon-stage.test.js), [les coûts Xyz](../../tests/native-xyz-costs.test.mjs) et [les remplacements de pioche](../../tests/native-competing-draws.test.mjs). Les deux scripts Python exigent Chromium et Playwright. Lancer le serveur local dans une autre console.

```sh
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
python3 scripts/audit-star-city.py --url http://127.0.0.1:5187/ --output ../controle-ville
python3 scripts/audit-beacon-voyage.py --url http://127.0.0.1:5187/ --output ../controle-iles
```

## Huit prolongements possibles

1. Mesurer les temps d’image et l’utilisation mémoire sur GPU mobiles et cartes dédiées.
2. Rendre le monorail utilisable et ouvrir une seconde zone après la finale.
3. Donner une scène de remise des étoiles à chaque qualification.
4. Ajouter des routines de déplacement et de conversation aux adversaires hors Duel.
5. Ajouter des objectifs facultatifs propres aux trois Decks du tournoi.
6. Prévoir un transfert des Duels suspendus avec vérification de la version des scripts.
7. Étendre les reprises aux coûts fractionnés après plusieurs changements de contrôle.
8. Tester les choix de l’IA sur des suites de plusieurs tours avec restrictions croisées.

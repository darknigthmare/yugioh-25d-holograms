# Choix sur le terrain et effets de destruction

Cette suite du [premier bilan du 13 décembre](duel-fidelity-2026-12-13.md) concerne les duels natifs. Les scénarios de jeu ci-dessous utilisent les commandes de l’interface. Les contrôles du moteur et du rendu isolé sont indiqués séparément.

## Jouer un coût ou une sélection

- **Matériels Xyz.** Touchez le monstre éclairé. Choisissez le ou les Matériels proposés, puis confirmez. Le nombre sur la zone et le détail dans l’inspecteur suivent la carte après le détachement. Une carte en Défense repose à l’horizontale. Le badge reste lisible à l’endroit.
- **Compteurs.** Touchez une source pour augmenter son retrait, ou réglez chaque quantité avec les boutons et le champ numérique. Les marques jaunes indiquent les retraits proposés. Les badges indiquent les quantités présentes. La confirmation exige le total exact et des quantités disponibles.
- **Ordre.** Touchez les cartes dans l’ordre voulu. Le rang apparaît sur chaque choix. Pour corriger, touchez une carte déjà classée ou utilisez **Retirer le dernier**. **Garder l’ordre initial** est disponible quand le classement est vide.
- **Navigation.** La sélection est conservée entre la pile, le terrain et la liste. Échap referme d’abord la pile. Une décision obligatoire reste ouverte. Une commande propre à une carte peut être choisie dès l’ouverture de son menu. Si une option ne correspond à aucune zone visible, le sélecteur complet présente les choix autorisés par le moteur.

## Duels contrôlés dans Chromium

| Situation | Résultat contrôlé |
| --- | --- |
| Gagaga Cowboy en Défense en zone principale sur ordinateur et en zone Extra sur mobile | Le deuxième Matériel, Vorse Raider, rejoint le Cimetière. L’adversaire passe de 8 000 à 7 200 LP. Space Cyclone détache ensuite La Jinn. Le badge passe de 2 à 1 puis 0 et le monstre reste en jeu. |
| Magical Exemplar, Defender, the Magical Knight et Magical Citadel of Endymion face à Trou Noir | Les trois cartes portent respectivement 4, 1 et 1 compteurs. Après paiement de deux compteurs et résolution, il reste 5, 1 et 1 sur ordinateur et 5, 0 et 2 sur mobile, selon la répartition choisie. Une quantité excessive bloque la confirmation. |
| Même situation avec refus de la protection | Les deux monstres sont détruits. La Citadelle atteint sept compteurs. |
| Materiactor Meltthrough, puis trois pioches de deux cartes avec Trade-In | Le classement modifié et l’ordre conservé sont vérifiés par les 24 cartes piochées sur les quatre parcours. Sur écran étroit, le carrousel défile horizontalement. La confirmation reste visible et cliquable au sixième choix. |
| Reprise entre deux duels | Le Match reprend sur ordinateur et en émulation tactile. Les tests simulent également un échec de chargement du moteur suivi d’une reprise, et une échéance Swiss à 50 minutes. |

Le [contrôle de géométrie](../../scripts/audit-board-piles.py) vérifie aussi l’élément effectivement atteint au centre des 32 zones. Il combine neuf tailles de fenêtre, cinq inclinaisons et deux vues, Compacte et Arène. Un panneau transparent qui intercepte un clic fait désormais échouer le contrôle.

## Règles et confidentialité

La [passerelle native](../../src/core/native/NativeDuelDecisions.js) vérifie les quantités, les bornes signées du protocole et la permutation des rangs. Elle convertit une seule fois l’ordre de sélection en rang par indice d’origine. Le moteur embarqué emploie `SORT_CHAIN` pour plusieurs coûts d’attaque. Les effets déclencheurs simultanés passent par `SELECT_CHAIN`. Interrompre le dialogue ne vaut pas accord pour garder l’ordre initial.

Les réponses restent attachées aux indices proposés par le moteur, y compris pour deux exemplaires identiques. Une pile de Deck autorisée est présentée par ordre alphabétique. L’emplacement physique d’un monstre Xyz sert à ouvrir ses Matériels. L’inspecteur suit l’instance publique et cesse de la suivre si elle est cachée ou quitte le terrain. Les compteurs dont le type n’est pas traduit conservent leur numéro.

Les [tests natifs](../../tests/native-decision-fidelity.test.mjs), les [contrôles de l’inspecteur](../../tests/public-card-attachments.test.mjs) et les [tests des choix du terrain](../../test/duel-board-decision-controller.test.js) couvrent ces cas et les commandes périmées.

## Vue Réelle

Les valeurs ATK et DEF suivent les monstres sur le plateau et dans les zones Extra. Sur écran étroit, le survol ou le focus agrandit les informations. Les cartes sans illustration locale utilisent toujours un titre de substitution.

Sept animations originales distinguent les éclairs de Raigeki et de Tempête Foudroyante, les tourbillons de Trou Noir, les plumes du Plumeau de Dame Harpie, les tornades de Violent Orage, les rayons de Force de Miroir et les vagues d’Hommage Torrentiel. Le [test de résolution](../../test/native-mass-destruction-visuals.test.js) contrôle les deux modes de Tempête Foudroyante, les protections, les redirections et les annulations. Le rendu regroupe les emplacements effectivement détruits par le maillon résolu et ignore l’identité des cartes cachées.

Le contrôle WebGL 2 sur scène isolée utilise ANGLE et SwiftShader. Les huit résolutions produisent 31 emplacements d’impact. Les compteurs de ressources graphiques suivis reviennent au niveau initial après les animations, 24 interruptions et huit effets concurrents pour six places. Cette mesure logicielle ne prédit pas les performances d’un téléphone.

Le balayage de 339 Terrains vérifie le choix du fond et du profil d’activation dans la scène avec des ancrages simulés. Il ne couvre ni toutes les combinaisons d’effets, ni chaque détail visuel sous chaque angle. Le profil reste celui du [catalogue TCG intégré](../../RULES_COVERAGE.md).

## Reproduire les contrôles

Utiliser Node.js 24 et les dépendances du projet. Les parcours navigateur nécessitent Python 3, Playwright et Chromium. Les essais tactiles sont émulés. Chaque commande écrit ses captures et son rapport hors du dépôt.

```sh
npm run check
npm run audit:security
node scripts/audit-native-field-projection.mjs > /tmp/projection-339.json
python3 -B scripts/audit-board-xyz.py --dist dist --output /tmp/duel-xyz
python3 -B scripts/audit-board-counters.py --dist dist --output /tmp/duel-compteurs
python3 -B scripts/audit-board-counters.py --decline --dist dist --output /tmp/duel-refus
python3 -B scripts/audit-board-order.py --dist dist --output /tmp/duel-tri
python3 -B scripts/audit-board-order.py --keep --dist dist --output /tmp/duel-ordre
python3 -B scripts/audit-board-piles.py --dist dist --output /tmp/duel-piles
python3 -B scripts/audit-board-piles.py --multiple --dist dist --output /tmp/duel-multiple
python3 -B scripts/audit-board-piles.py --geometry --dist dist --output /tmp/duel-geometrie
python3 -B scripts/audit-board-gameplay-2026-10-15.py --dist dist --output /tmp/duel-tour
python3 -B scripts/audit-match-resume.py --dist dist --output /tmp/duel-match
```

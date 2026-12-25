# Du choix sur le plateau à la résolution du duel

Cette passe s’appuie sur la [Bible du jeu](../BIBLE_JEU.md) du commit `2f412f7`. Le moteur natif détermine les réponses légales en TCG Advanced et en Duel libre. L’interface présente ces réponses, conserve leur identité pendant un changement de vue et attend les événements du moteur pour confirmer le résultat.

## Jouer sur le terrain

- Lorsqu’une décision concerne le Deck, l’Extra Deck, le Cimetière ou les cartes bannies, toucher la pile éclairée ouvre les choix proposés par le moteur. Le bandeau offre aussi un raccourci si la pile est hors écran. Une recherche apparaît au-delà de six cartes. Les résultats du Deck sont classés par nom.
- Plusieurs exemplaires identiques restent sélectionnables séparément. Les boutons **Choix en liste** et **Retour au terrain** conservent les sélections en attente. **Échap** ferme d’abord la pile. Les réponses obligatoires restent ouvertes jusqu’à un choix valide.
- Les choix de fin de tour se font depuis les cartes éclairées. Une réponse en cours suspend les commandes de phase. En émulation tactile, le bandeau change de bord lorsque la main intervient.
- Si le plateau ne représente pas tous les choix sans ambiguïté, la fenêtre complète reste disponible. On la retrouve aussi pour annoncer une carte dans le catalogue. En l’absence d’une illustration locale, une carte face recto reste identifiable par son nom.

## Contrôles de règles et de présentation

| Situation | Comportement exercé | Preuve reproductible |
| --- | --- | --- |
| Coûts, défausse, sélection de matériels, annonces et décisions de fin de tour des deux camps | L’indication de sélection est rattachée à la bonne fenêtre et au bon joueur. La confirmation des matériels est explicite. Les sommes et les combinaisons sont contrôlées avant transmission. | [Scénarios de décisions](../../tests/native-decision-fidelity.test.mjs) |
| Révélation et inspection | Initialement visible dans les projections historiques, la position interne d’une carte dans le Deck disparaît des événements publics. Les révélations conservent leurs identités, leur ordre et leur audience. | [Confidentialité](../../tests/native-confirmation-privacy.test.mjs) et [confirmations publiques](../../tests/native-public-confirmation-continuation.test.mjs) |
| Déclaration, annulation et replay d’attaque | La déclaration prépare l’attaque. Le message de calcul du moteur déclenche le projectile et l’impact sur la cible effective. Un paiement de LP est distinct des dégâts. | [Présentation du combat](../../test/native-combat-presentation.test.js) et [56 scénarios natifs](../../tests/tcg-battle-complete-2026-10-08.test.mjs) |
| Typhon d’Espace Mystique et Livre de la Lune | L’effet de destruction ou de retournement suit le changement de la cible pendant la résolution du bon maillon. Une annulation ne joue pas ce résultat. | [Cas avec et sans Jugement Solennel](../../test/native-combat-presentation.test.js) |
| Magie de Terrain posée, activée, remplacée ou neutralisée | Le décor suit le Terrain actif, y compris après une pose par effet, une seconde copie sur le même emplacement et la fin d’une neutralisation temporaire. | [Résolution des Terrains](../../tests/native-field-resolution.test.mjs) |
| Match TCG entre deux duels | Le score, les échanges Main/Side, le choix du premier joueur et le temps Swiss éventuel restent récupérables jusqu’au démarrage du moteur. Un import interrompu autorise un nouvel essai. | [Restauration](../../test/custom-match-restore.test.js), [chronomètre](../../test/tcg-match-clock.test.js) et [parcours navigateur](../../scripts/audit-match-resume.py) |

## Décors et cadrage

Les cinq caméras projettent le fond à partir de la même scène que la plateforme. Les paysages panoramiques couvrent les angles du cadre. Les illustrations de Terrain gardent leurs proportions sur un plan éloigné avec des marges issues de leur image. Les volumes du décor, les cartes et les hologrammes ont des profondeurs distinctes.

Le balayage **Land Flipping** place deux Terrains par effet dans chaque duel. Sur les 339 identités du catalogue, il vérifie la sélection de 339 fonds et profils distincts, répartis en 16 motifs d’activation. Il exerce la scène Three.js avec des points d’ancrage simulés, puis vérifie sa libération. Les effets individuels des 339 cartes et leur apparence sous chaque angle nécessitent des scénarios distincts.

En navigateur, le centre horizontal de la zone Monstre centrale coïncide dès l’ouverture de la Vue Réelle avec celui du rendu 3D à 1 440 × 1 000 et 390 × 844. Les vues Compacte et Arène ont été contrôlées sur neuf dimensions et cinq inclinaisons chacune. Les 32 zones restent entières dans les 90 configurations, soit 2 880 mesures. Les écrans étroits conservent le défilement du plateau.

## Résultats du 13 décembre

- Les 2 944 tests Node passent, sans test ignoré. Les audits des ressources de Terrain et la compilation Vite réussissent. L’audit npm ne signale aucune vulnérabilité avec Vite 8.1.7.
- Les essais navigateur utilisent le même build local, avec les fichiers `index-DfRY6bh_.js`, `index-BnjW5MYQ.css` et `RealDuelView-BlNXZiH3.js`. Les parcours de jeu, de sélection multiple et de reprise ne signalent aucune erreur JavaScript ou violation CSP.
- Le contrôle de perspective en navigateur porte sur la clairière et le Mausolée, avec cinq angles, deux formats d’écran et quatre redimensionnements sans rechargement. Les 24 captures de ce contrôle complètent le balayage automatique des 339 Terrains.

## Reproduire les contrôles

Depuis la racine, avec Node.js 24, puis Python 3, Playwright et Chromium pour les parcours navigateur. Les commandes navigateur utilisent le build local, les en-têtes CSP du projet et un navigateur isolé. Les tests tactiles utilisent une émulation Chromium.

```sh
npm ci
npm run audit:security
npm run check
node scripts/audit-native-field-projection.mjs > /tmp/duel-field-projection.json
python3 -B scripts/audit-board-gameplay-2026-10-15.py --dist dist --output /tmp/duel-gameplay
python3 -B scripts/audit-board-piles.py --dist dist --output /tmp/duel-piles
python3 -B scripts/audit-board-piles.py --multiple --dist dist --output /tmp/duel-multiple
python3 -B scripts/audit-board-piles.py --geometry --dist dist --output /tmp/duel-geometry
python3 -B scripts/audit-match-resume.py --dist dist --output /tmp/duel-match
```

Les scénarios de duel vérifient notamment une Invocation Lien dans la Zone Monstre Extra, un retour depuis le Cimetière, un bannissement, la sélection de deux exemplaires avec Dragon du Tonnerre, une réponse en End Phase et une attaque de 1 800 points. Les trois parcours Match incluent une panne volontaire de chargement et une échéance simulée pendant le Side.

## Limites

Le [profil TCG et ses sources](../../RULES_COVERAGE.md) restent ceux du dépôt. Les interactions non exercées, les rulings ultérieurs et les formats hors du profil intégré ne sont pas certifiés. La reprise concerne l’intervalle entre deux duels. Les modèles restent stylisés et les images projetées ne fournissent pas les surfaces cachées d’un décor 3D. Cette passe ne crée aucune nouvelle illustration de carte ni aucun nouveau personnage.

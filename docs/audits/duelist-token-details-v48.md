# V48 — acteurs et compositions des Jetons

Cette passe corrige des défauts visibles dans les scans commémoratifs locaux. Elle concerne les apparences Yugi/Atem, Kaiba et Joey, les quatre acteurs imprimés YGLD/LDK2 et les trois scènes comprenant un duelliste et son monstre. Elle ne modifie ni les personnages Traveller de la ville ni leurs équipements.

## Changements vérifiables

- Les franges de Yugi/Atem et Kaiba suivent des courbes individuelles plus fines. Joey reçoit un volume de chevelure balayé et quatre pointes, avec une profondeur réelle.
- Les manches de Kaiba restent noires sous le manteau blanc. Les trois sangles de chaque avant-bras suivent désormais le segment coude-poignet et ses os, au lieu de flotter au-dessus du coude.
- L'acteur Kaiba imprimé porte les sangles, boucles et le pendentif à chaîne visibles sur son scan.
- Les mains des quatre acteurs imprimés ont trois phalanges par doigt, des articulations arrondies et des ongles. La main levée du Jeton Yugi garde deux doigts allongés ; les autres doigts se replient autour des cartes de décor.
- Le repère de tête des dragons provient désormais du même cadre cranien que leur géométrie réelle. L'ancien repère et la flexion de 70° faisaient sortir la tête de Blue-Eyes du cadre illustré.
- La flexion de Blue-Eyes est corrigée et ses griffes restent derrière le plan du duelliste. Le placement XY inspecté de la tête reste conservé. La charge lumineuse suit la vraie bouche.
- Les trois compositions conservent leurs deux sujets : Yugi et Dark Magician, Kaiba et Blue-Eyes, Joey et Red-Eyes. Les scans restent inchangés.

Le helper `getArmoredDrakeHeadFrame` est partagé par le constructeur du dragon et la composition : une future correction du cadre cranien peut suivre les deux chemins. Les objets de décor n'ont aucune identité de carte jouable et ne reçoivent aucun état privé de Duel.

## Couverture bornée

| Contrôle du lot | Réalisé / périmètre | Pourcentage |
| --- | ---: | ---: |
| Acteurs imprimés avec mains détaillées et raccords de poignet | 4 / 4 | 100 % |
| Scènes commémoratives multi-sujets conservant les deux personnages et la position XY inspectée | 3 / 3 | 100 % |
| Scènes de dragons avec crâne recalé et griffes derrière le premier plan | 2 / 2 | 100 % |
| Fidélité anatomique/spatiale 1:1 certifiée des quatre acteurs | 0 / 4 | 0 % |

Ces pourcentages décrivent les vérifications du lot. Ils ne mesurent pas une qualité AAA globale, une fidélité de tous les personnages de la série ou une reconstruction des surfaces absentes des scans.

## Preuves

`test/duelist-token-details-v48.test.js` contrôle les volumes de doigts, les manches noires réelles, les sangles sur les segments d'avant-bras, leurs os, les repères XY et la profondeur des dragons. Les tests existants des avatars, acteurs imprimés et effets de composition restent appliqués.

Le pilote conservé `audit-duelist-illustration-actors-2026-10-15.py` rend les quatre acteurs sous douze vues. Chaque acteur reste à cinq lots de rendu, avec des normales unitaires, des buffers statiques et une libération exacte des ressources. Le ratio maximal reste inférieur au plafond de cinq fois la géométrie initiale.

La comparaison CPU `audit-avatar-preservation-v48.mjs` construit les 192 apparences avant/après `bf00051`. Seuls Yugi, Atem, Kaiba et Joey changent ; les buffers, noms de pièces, échelles et matériaux des 188 autres apparences restent identiques. Ce contrôle de conservation ne certifie pas leur fidélité visuelle.

`scripts/audit-token-details-v48.py` réutilise intégralement les assertions du pilote historique : six présentations, quatre vues chacune, isolation des personnages et effets, pixels effectivement rendus, normales, buffers, scans et libération GPU. Il fige le graphe ESM réellement importé, plutôt que tous les fichiers de la ville : les modifications d'une salle sans lien avec les modèles ne rendent plus l'audit artificiellement invalide. Les premiers rapports larges ont signalé des changements de sources pendant les travaux parallèles ; ils ne sont pas présentés comme une certification de gel.

Les mesures et planches conservées sont dans `artifacts/model-wave-v48/`. Les comparatifs détaillés de travail restent dans `/workspace/v48-qa/actors-before/`, `/workspace/v48-qa/actors-final/` et `/workspace/v48-qa/token-compositions-release/`.

Le relevé final comprend 54 comparatifs des 18 monstres, 24 vues des six compositions, douze vues des quatre acteurs et huit parcours de comparaison Toon dans la Galerie (quatre cartes en 1280 et 390 px). Les parcours publics vérifient rotation, recentrage, bascule de caméra, export du relevé et conservation des sauvegardes de jeu. Aucun test de cette passe n'invente une victoire de Duel.

## Limites

Les visages et les corps restent des adaptations procédurales. Les proportions, peaux et coiffures demandent encore une sculpture de référence plus fine. Le fond, les tenues non visibles et les profondeurs non imprimées restent interprétés. Les quatre acteurs commémoratifs ont des poses statiques de présentation ; les gestes des avatars sélectionnables gardent leur rig existant.

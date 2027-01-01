# Prise des commandes et contrôle des équipements · V48

La pose des pilotes est corrigée dans `RunnerRiderFit.js`. Les paumes suivent l’axe des poignées et les quatre doigts se referment avec leurs propres articulations. Le pouce prend une pose de préhension. Le squelette garde les longueurs de ses bras, jambes et phalanges ; aucune mise à l’échelle d’un membre ne sert à atteindre une commande.

L’ancien solveur mesurait la chaîne en coordonnées monde. Le corps du rival étant élargi différemment en X/Z et Y (1,12 / 1,07 / 1,12), la distance changeait selon la direction d’un membre. Il pouvait rester environ 17 mm de jeu à la prise. Le triangle de l’articulation est maintenant résolu dans le repère du corps, puis orienté dans la scène. Les deux centres de prise des deux pilotes rejoignent les commandes à l’erreur numérique près. Les doigts occupent la largeur de la poignée, avec leurs bouts à environ 19–21 mm de son axe selon le gabarit. La géométrie des commandes existantes reste inchangée.

Ce correctif s’applique aussi après changement de machine, dans le circuit, en inspection et pendant les présentations de Duel qui réutilisent ces pilotes. Il ne modifie ni carte, ni règle Speed World, ni résultat, ni sauvegarde.

## Contrôles

Les 23 tests de ce lot passent : les cinq suites listées ci-dessous couvrent notamment les 87 châssis en Eco et Standard, leurs limites de route, les caméras pilote/poursuite, les lignes de vue, les changements de machine, les deux visites d’arène et le déploiement des équipements. Le nouveau test vérifie les contacts des deux pilotes sur trois châssis à deux instants, l’axe des mains, les doigts et la conservation des longueurs des membres. Les tests de catalogue préexistants parcourent les 87 machines ; le nouveau test de doigts n’est pas annoncé comme 87 comparaisons visuelles.

```sh
node --test --test-isolation=none test/runner-rider-fit.test.js test/star-riding.test.js test/star-riding-catalogue.test.js test/duel-equipment.test.js test/star-duel-arena.test.js
```

La vraie interface à 390 × 820 passe huit vues d’inspection : Yusei Go et Blackbird, chacune sous quatre angles, sans débordement horizontal ni erreur JavaScript/console. Les captures sont dans `/workspace/v48-qa/domino/runner-poses-final`. Quatre gros plans supplémentaires, rendus séparément avec les géométries Standard et le même `ridingScene`, vérifient les mains gauche et droite des deux pilotes dans `/workspace/v48-qa/domino/grip-closeups`. Ces gros plans isolés ne sont pas présentés comme une vue utilisateur de l’application complète.

Les contrôles existants des deux arènes et des disques n’ont pas révélé de nouveau défaut nécessitant une modification de leur modèle dans cette seconde vague. Les deux banques rigides 3+2 de Battle City et Duel Academy gardent leur articulation de repos/combat et leur attache au bras gauche. Aucun code partagé d’acteur, aucun Terrain natif et aucune zone de carte ne sont déplacés.

## Limites de fidélité

La correction vérifie une prise mécanique et une pose crédible, pas une certification 1:1 des mains de chaque personnage de l’anime. Les pilotes du circuit restent les acteurs génériques existants. Choisir la machine de Crow ne remplace pas automatiquement le joueur par Crow. Les châssis, leurs dimensions estimées et leurs surfaces n’ont pas été reconstruits à partir de nouvelles vues dans cette seconde vague. Les limites des références précédentes restent consignées dans [l’audit des arènes et disques V45](arene-disques-v45-2027-01-01.md) et [l’audit des machines V45](riding-v45-2026-12-28.md). Aucune capture externe ou acquisition de référence refusée n’a été retentée.

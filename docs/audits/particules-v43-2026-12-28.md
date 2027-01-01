# Particules, projections et éclairage de combat, V43

Le 28 décembre 2026, les **13 styles d’attaque** ont été exercés sur le plateau et en Duel de rue. Les contrôles portent sur les effets visibles, le temps du contact, le coût des mises à jour et la libération des ressources. Ils ne mesurent ni la conformité du moteur de règles ni la fidélité à une série animée. Les deux navigateurs ont utilisé un rendu logiciel sous Linux. Il reste à chronométrer la compilation, les images et la consommation sur les appareils des joueurs.

## Rendu

Les attaques utilisent le même instant de contact pour les vagues, les étincelles, la trajectoire et le recul de la cible. La préparation reste à la source pendant une fenêtre de réponse. Le recul déjà prévu disparaît quand l’attaque est annulée. Les marqueurs publics restent à leur place.

- Les deux épées, les gardes, le bouclier ajouré et les poings projetés reprennent les contours des modèles locaux. La lame atteint la cible par la pointe. Les poignets suivent les doigts pendant la double spirale. Le livre de récupération a deux pages courbes jointes à la reliure.
- Pour les modèles `89631139`, `74677422` et `23995346`, le calcul du souffle suit la position de chaque gueule après l’animation du corps, dans la rue et sur les projections de campagne. Les trois tirs de `23995346` convergent sur la même cible en deux appels, un pour les noyaux et un pour les enveloppes. Quand le joueur repasse aux cartes imprimées pendant le tir, les origines reviennent à la zone publique.
- Les effets de souffle, d’éclair, de spirale et de magie reçoivent des bandes de lumière animées. Le halo utilise les émetteurs additifs visibles du plateau. Les gouttes et les éclats de glace gardent leur dégradé sans halo propre. L’option Éco, la désactivation du relief et le niveau adaptatif 2 coupent la passe de halo.
- En Duel de rue, les étincelles suivent les sources mobiles, y compris les trois gueules d’une même créature. Un seul point lumineux suit la convergence et la riposte. Les surfaces des monstres reçoivent sa lumière pendant leur passe habituelle, avec la même réponse des métaux et des peaux. Cette approximation n’ajoute ni lumière à toute la ville ni carte d’ombre dédiée. Le mode Éco coupe cet éclairage. La réduction des animations supprime le tir et ses particules.

## Coût du plateau

Les 23 vues de contrôle comparent la V42 (`43d14e2`) et la V43 au même instant, à 540 × 324 pixels. Les vingt attaques couvrent huit effets propres à une carte et douze autres exemples. Les trois autres vues montrent la préparation, une destruction et un effet de groupe sur 24 zones. Chaque vue rend son effet isolément. Les totaux additionnent **23 images différentes**.

| Mesure | V42 | V43 |
| --- | ---: | ---: |
| Appels de la passe principale, cumul | 162 | 142 |
| Appels de la passe principale, maximum sur une vue | 14 | 9 |
| Vues avec halo visible | 9 | 20 |
| Appels supplémentaires du halo, cumul | 36 | 83 |
| Appels avec halo activé, cumul | 198 | 225 |
| Appels avec halo activé, maximum sur une vue | 14 | 14 |
| Triangles de la passe principale, cumul | 71 969 | 72 068 |
| Triangles supplémentaires du halo, cumul | 2 216 | 4 516 |
| Points de la passe principale, cumul | 764 | 764 |

Les rayons de choc, marques d’horloge et faisceaux de bénédiction partagent chacun un lot d’instances. Les anneaux qui accompagnent un rayon s’arrêtent à la cible. Ces regroupements et retraits économisent 22 appels sur les vues concernées. L’épée celtique reste visible pendant le contact et ajoute deux appels à l’instant mesuré. Les maillages plus détaillés augmentent le nombre de triangles sur certaines attaques, notamment le bouclier, les poings et les pages. La passe de halo fait monter le cumul global de 27 appels. Elle réutilise la profondeur, le masque des consoles, la sélection d’émetteurs et les deux filtres d’`ArenaBloom.js`.

## Calcul des trajectoires

`HologramParticles.js` partage la projection des étincelles entre le plateau et les Duels de rue. Le moteur renseigne l’origine, l’impulsion et le retard au départ. Par exemple, pour 24 zones de 14 étincelles, l’impulsion ajoute 5 376 octets et les 4 032 octets de positions restent fixes. La préparation converge vers la source. Une fois l’attaque confirmée, les particules partent de la cible.

Les jets élémentaires ajoutent 32 octets par instance pour les paramètres initiaux. Feu et glace, éclairs et eau utilisent les mêmes courbes que les matrices calculées par le processeur. La couleur des braises refroidit dans le programme de sommets. Une fois le programme prêt, les lots de 240 braises, 264 gouttes ou 120 éclairs évitent respectivement 18 240, 16 896 ou 7 680 octets de matrices et couleurs par mise à jour active.

`HologramSwarms.js` partage une origine et un retard entre tous les éclats d’une zone, soit 16 octets par zone et par lot. Les deux sources d’un retour simultané conservent leurs couleurs et sens de rotation. Les anneaux, certains rubans et les petits ensembles de décor restent animés par des matrices ordinaires. Le moteur continue à transmettre l’horloge et les autres paramètres uniformes. Le calcul des trajectoires est reporté sur les sommets, donc le coût dépend aussi de la complexité des maillages.

### Mesure JavaScript

Le script `measure-combat-particles.mjs` compare le calcul de secours des instances à la mise à jour après installation des programmes de sommets. Ces deux chemins de la **V43** exécutent la même progression et les mêmes animations résiduelles. Le comptage couvre les attributs dont la version change de 73 à 75 % de progression. Il exclut les paramètres uniformes, les étincelles déjà calculées par le programme de sommets dans les deux cas, les copies internes du pilote et le coût de la première compilation.

| Effet | Zones | Octets initiaux ajoutés aux instances | Octets réécrits en secours → après installation | Temps JS médian en µs, secours → après installation |
| --- | ---: | ---: | ---: | ---: |
| Destruction simple | 1 | 16 | 1 152 → 0 | 7,97 → 0,26 |
| Jet d’eau | 1 | 576 | 1 152 → 0 | 2,11 → 0,59 |
| Retour simultané | 2 | 32 | 2 432 → 384 | 11,27 → 1,52 |
| Double rappel | 2 | 64 | 3 200 → 384 | 14,16 → 1,58 |
| Retour au Cimetière | 2 | 32 | 2 048 → 512 | 8,27 → 2,04 |
| `mixed-return` | 24 | 384 | 29 184 → 4 608 | 154,78 → 18,21 |
| `revival-pair` | 24 | 768 | 38 400 → 4 608 | 188,33 → 18,06 |
| `field-wave` | 24 | 384 | 26 112 → 6 144 | 120,68 → 21,21 |
| `burning-magic` | 24 | 8 064 | 38 208 → 4 608 | 143,46 → 16,73 |
| `big-burn` | 24 | 8 064 | 44 352 → 4 608 | 186,17 → 23,23 |
| `torrential-tribute` | 24 | 8 448 | 19 968 → 3 072 | 69,12 → 8,16 |
| `raigeki` | 24 | 3 840 | 13 824 → 6 144 | 54,55 → 24,33 |

Les sept essais à 24 zones sollicitent la limite du moteur de présentation, même quand les règles d’une carte n’autorisent que quelques cibles. Au total, ils demandent 29 952 octets d’attributs initiaux supplémentaires et réécrivent **33 792 octets au lieu de 210 048** (−83,91 %). Le résultat additionne sept effets mesurés séparément. Les tampons alloués incluent encore les matrices de secours.

Les temps proviennent de `process.threadCpuUsage` sous Node 24.22.3. Les séries alternent leur ordre sur dix tours, dont deux tours de chauffe exclus de la médiane. Chaque tour exécute 33 600 mises à jour pour une zone, 7 600 pour deux et 640 pour vingt-quatre. Ces temps varient selon le système. Les témoins sans déplacement du calcul gardent des temps proches, par exemple 2,37 et 2,38 µs pour le souffle blanc, 2,52 et 2,54 µs pour les deux poings. Ce banc ne dessine aucune image.

## Contrôles de rendu

Pour chacun des deux navigateurs, Chromium 156.0.8078.79 et WebKit 26.5, les 88 cas comprennent 10 jets élémentaires, 27 autres lots d’éclats et de rayons, les 23 effets sur le plateau et 28 combats de rue. Ces derniers utilisent 14 attaquants, dont un à trois sources, en qualité standard et Éco. Les cartes et poses viennent des modules du projet.

| Mesure | Chromium, SwiftShader | WebKit, WPE |
| --- | ---: | ---: |
| Cas réussis | 88 / 88 | 88 / 88 |
| Écarts sur les pixels actifs des 10 jets élémentaires | 579 / 91 976 | 36 / 91 988 |
| Écarts sur les pixels actifs des 27 autres lots | 4 033 / 778 075 | 53 / 778 075 |
| Plus grand écart sur un lot | 1,341 % | 0,080 % |
| Pixels modifiés par la traînée, standard | 3 390 à 5 962 | 3 397 à 6 018 |
| Pixels modifiés par la traînée, Éco | 2 815 à 3 890 | 2 800 à 3 915 |
| Pixels modifiés par la lumière au contact, standard | 6 589 à 16 185 | 6 475 à 16 099 |

Le contrôle des 37 lots compare le rendu de chaque lot à celui de sa référence CPU à quatre instants. Chaque lot demande un seul appel de rendu, sans mise à jour des tampons après compilation. Un pixel actif diffère du fond de plus d’un niveau cumulé sur les trois canaux. Un écart dépasse 18 niveaux cumulés. Le seuil d’alerte est de 4 % par lot sur les quatre images réunies. Les petites différences de précision peuvent déplacer une arête fine entre deux pixels.

Pour les combats de rue, le banc isole la contribution de la traînée et celle de la lumière par deux rendus avec et sans chaque contribution. Le seuil est de cinq niveaux cumulés. La traînée utilise un seul appel pour 132 points en standard et 54 en Éco. Les 14 personnages attaquants et leurs adversaires, avec leurs effets, demandent de 10 à 14 appels hors paysage. Chaque contre modifie l’image. Une relecture à l’identique après déplacement de l’horloge reproduit les pixels. En fin d’essai, les compteurs Three.js de géométries et textures reviennent à zéro sur les deux navigateurs.

### Avec la ville

Sept vues en qualité Ultra à 1 120 × 630 comparent la même ville et les mêmes modèles V43 avant et après le travail sur les particules et la lumière de contact. Quatre conservent respectivement 140, 142, 142 et 146 appels. À 0,93 s, trois autres passent de 141, 132 et 128 à 143, 134 et 130 appels. La traînée est désormais présente entre le vol et le choc dans le rendu direct et dans le reflet. Le maximum observé reste à 146 appels. Les triangles et textures sont inchangés à chaque instant, entre 414 180 et 477 963 triangles et entre 22 et 26 textures.

## Réemploi

- Pour une nouvelle émission dispersée, employer `addEnergySparks` avec un point d’origine public ou les zones publiques déjà validées. Pour l’eau et les autres jets, passer le même instant de contact à `addWaterSpray` ou `addElementalParticles` qu’à la vague et au recul.
- Pour une couche d’instances répétées par zone, utiliser `bindSwarm` avec un nombre entier identique d’instances par zone. Conserver la fonction qui calcule les matrices quand les fragments de programme Three.js sont indisponibles. Comparer les deux rendus lors du prochain ajout.
- Pour un motif lumineux, `signatureLight` anime les matériaux dans la durée de l’effet. Réserver `userData.bloom` aux noyaux additifs visibles. Conserver les protections des cartes privées, de l’annulation, des mouvements réduits et de la fin de Duel.
- Pour un point de départ sur le corps, renseigner l’ancre locale par `emitter`. `posedOutlet` suit le corps sous le même pivot que le programme de sommets. Une ancre sur une articulation distincte demanderait d’appliquer sa rotation locale avant celle du corps.

## Reproduire les mesures

Avec les dépendances du projet installées, Python Playwright, Chromium dans `/usr/bin/chromium` et un exécutable WPE compatible avec Playwright, lancer les commandes depuis la racine du dépôt. Les pages du banc sont servies localement. `--before` peut être omis pour le seul contrôle de la V43. Il attend un dossier local contenant les sources V42. Il utilise la même version de Three.js pour les deux rendus et aligne chaque capture sur l’instant choisi pour la V43.

```sh
node scripts/measure-combat-particles.mjs
python3 -B scripts/audit-combat-particles.py --output ../combat-chromium --capture --before ../v42
python3 -B scripts/audit-combat-particles.py --output ../combat-wpe --webkit /chemin/vers/pw_run.sh
python3 -B scripts/audit-arena-burst.py --width 320 --output ../combat-arene
node --test test/hologram-particles.test.js test/real-duel-pose-routing.test.js test/real-duel-attack-negation.test.js test/elemental-particles.test.js test/water-spray.test.js test/native-mass-destruction-visuals.test.js test/star-street-battle.test.js
```

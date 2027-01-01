# Heure, météo et rendez-vous en ville · V43

Dans **Carnet → Fluidité et météo → Heure et lumière**, le réglage **Tournoi** conserve l’éclairage de l’histoire. La météo du tournoi déclenche une averse au troisième fragment et laisse les rues humides au quatrième. L’ancienne préférence locale de météo reste valable.

Pour revoir la place de l’Horloge au lever du jour, saisir **06 h 20**. La saisie choisit **Heure fixe** depuis le mode Tournoi. Pour voir passer la journée, sélectionner **Cycle accéléré** et choisir 2, 5 ou 15 minutes. Le choix **Variable** fait évoluer la météo indépendamment de l’éclairage, même à heure fixe. Pour revenir au déroulement initial, remettre l’éclairage et la météo sur **Tournoi**.

## Ce que suit la visite

- Les aiguilles des heures et des minutes des quatre cadrans de la place et des deux cadrans du Centre suivent l’heure choisie. En accéléré, la trotteuse conserve une vitesse de défilement naturelle pour rester lisible. L’option de réduction des animations bloque son balayage, les traînées de pluie et les ondulations animées du sol.
- La direction du soleil, les ombres, les enseignes, les façades, la couverture nuageuse, la brume, les étoiles, les bassins et les pavés utilisent la même horloge. Les deux averses variables s’étendent de 04 h 14 à 06 h 33 et de 13 h 29 à 16 h 24. Les nuages arrivent progressivement avant les gouttes. Les sols sèchent ensuite plus lentement. Cette séquence locale se répète chaque jour.
- En ville, chacun des douze rivaux débloqués rejoint son prochain rendez-vous à pied. Quatre emplois du temps couvrent le jour, l’aube ou le crépuscule, la nuit et la pluie. Les averses ont priorité. Choisir un rendez-vous suspend le cycle jusqu’au dialogue, y compris pendant le monorail ou la traversée. Une visite libre peut reprendre à tout moment. Le carnet des combats de rue permet de choisir temporairement une période puis de retrouver son cycle.
- Le mode photo propose l’heure et la météo de la visite avec l’option **Ici**. Ses autres réglages restent locaux au cliché. Les menus, la mesure de fluidité, les dialogues et les séquences de Duel suspendent le cycle. Les films et le plateau de Duel gardent l’éclairage de l’histoire. Une météo variable y reprend les conditions du scénario.
- Les préférences sont séparées entre ville et îles dans `ygo_city_cycle_v1` et `ygo_isles_cycle_v1`. La ville reconnaît aussi `ygo_city_weather`. Un changement de profil graphique conserve le temps écoulé. Une nouvelle visite démarre à l’heure configurée. L’onglet masqué ne fait pas avancer le cycle. Le temps compté par image est plafonné à une seconde pour limiter les sauts lors d’une compilation lente. Ni la progression ni les cartes ne dépendent de ces options.

## Contrôles de la simulation

```sh
node --test --test-isolation=none test/campaign-cycle.test.js test/star-climate.test.js
```

**10 tests réussis sur 10**. Ils couvrent les préférences et leur lecture en cas de stockage indisponible, le comportement Tournoi, trois passages de minuit, la météo indépendante, les contrôles du panneau, la compatibilité des anciennes options locales, les pauses et les prises de vue, les déplacements, les six cadrans et les signaux du ciel, de la pluie et des surfaces.

Les trois durées sont parcourues minute par minute, soit 4 320 échantillons de lumière et de météo. Les parcours complets à 8 Hz comparent 126 684 positions successives de rivaux, à 4,08 m/s maximum et avec au moins 1,17 m de séparation à la tolérance numérique près. Les sauvegardes avant et après sont identiques.

Un contrôle supplémentaire fait varier l’heure de départ parmi 13 possibilités et l’intervalle entre deux images parmi 0,125, 0,28, 0,62 et 1 s. Les 156 combinaisons parcourent chacune 1,1 journée avec le déplacement limité à 0,15 s par image. Les 720 717 pas en mouvement restent dans la zone de marche et sous la vitesse limite. Les 5 425 124 comparaisons de distance impliquant au moins un rival en mouvement respectent la séparation.

## Contrôles du jeu

Chromium avec WebGL logiciel SwiftShader a parcouru le carnet, l’heure fixe, le mode photo, le cycle, les rendez-vous et le retour au mode Tournoi à 320 × 658, 390 × 822 et 961 × 570. La dernière vue inclut un passage d’Éco à Standard. Le trajet tactile à 811 × 373 conserve 13 h 31 depuis les Jardins jusqu’au dialogue avec Bastion patient au Port. Après la reprise, l’averse transfère le rendez-vous à l’Atelier des marées.

Les relevés du ciel, des façades, des aiguilles, du sol et de la pluie sur 31 images de la place, du Centre, du Port, de l’aquarium et des Jardins correspondent à la simulation. Les 16 vues Éco sont animées, les 9 vues Standard et les 6 vues Ultra utilisent la réduction des animations.

Huit prises supplémentaires en vue subjective Ultra suivent la position du soleil de 12 h 28 à 17 h 34. L’éclat de l’objectif et la lumière dans la brume varient progressivement avec les nuages. Lorsque leur couverture passe de 59,3 % à 68,7 %, le coefficient d’éclat passe de 0,407 à 0,313, puis à zéro au maximum de l’averse. Les 39 vues et les 17 relevés par profil se terminent sans erreur WebGL.

## Coût du cycle

Dans la même scène, deux comparaisons par profil confrontent l’heure fixe au cycle accéléré de deux minutes. Le premier couple est sec à 10 h 10. Le second est sous l’averse à 14 h 51. Les **huit paires** ont les mêmes nombres d’appels, de triangles, de textures et d’octets de géométrie à conditions identiques. Les relevés incluent la passe de réflexion lorsqu’elle est active.

| Profil à 540 × 304 | Appels à sec | Triangles à sec | Appels sous l’averse | Triangles sous l’averse | Octets de géométrie |
| --- | ---: | ---: | ---: | ---: | ---: |
| Éco | 66 | 143 603 | 67 | 145 483 | 7 254 806 |
| Standard | 79 | 343 699 | 81 | 350 651 | 11 823 500 |
| Adaptatif, reflets activés et ombres coupées | 132 | 490 332 | 133 | 496 406 | 11 844 332 |
| Ultra | 146 | 590 961 | 148 | 597 707 | 11 844 332 |

La dix-septième vue coupe les reflets en mode Adaptatif sous l’averse. À définition et niveau de détail identiques, les appels passent de 133 à 69 et les triangles de 496 406 à 252 571. La passe de réflexion représentait 64 appels. Le chargement à la demande garde désormais les objets réfléchis hors cadre uniquement quand cette passe est prévue. Les gouttes partagent un seul lot de 940 rectangles en Éco et jusqu’à 3 140 dans les autres profils.

Pour reproduire les comparaisons, créer une scène `createCityStage` par profil avec les animations activées, un canevas de 540 × 304 à densité 1 et une partie vierge après l’introduction. Placer le joueur en `{x:87,z:47.25}`. Dessiner une première fois à 10 h 10 par temps sec puis attendre `stage.ready()` et une image. Pour chaque ligne, exécuter les quatre prises suivantes avant de relâcher la scène.

```js
for(const [mode,minute,weather] of [
  ['fixed',610,'clear'],['cycle',610,'cycle'],
  ['fixed',891,'rain'],['cycle',891,'cycle']
]){
  stage.setCycle({mode,minute,weather,period:120});
  stage.draw('walk',null,0,1,1,0);
  console.log(stage.metrics(),stage.geometryBytes(),stage.context().getError());
}
```

Le test logique sous Node 24, sans rendu, simule une journée de deux minutes à 60 Hz en 7 200 pas. Il inclut l’horloge, l’éclairage solaire, le formatage de l’heure, les décisions de trajet et les déplacements des douze rivaux. Sur sept répétitions après amorçage, la médiane des temps cumulés relevés atteint 15,6 ms à heure fixe et 93,7 ms en accéléré avec météo variable, soit environ 0,013 ms par pas en accéléré. Les six réaffectations par journée demandent davantage de travail. Parmi les 42 changements mesurés, la médiane est de 0,34 ms et le plus lent a pris 27,6 ms sur cette machine partagée.

Les temps reflètent l’environnement de test. Les octets de géométrie excluent les textures, les caches du navigateur et les allocations internes du pilote. La première compilation de matériaux, les reflets et les ombres peuvent encore ralentir une scène. Ces mesures ne garantissent aucune fréquence d’affichage sur téléphone.

## Raccorder un nouveau lieu

Utiliser `cycleFrame` de `CampaignCycle.js` pour la simulation partagée et `cityClimate.shot` pour les exceptions de mise en scène. Les valeurs continues `night`, `dawn`, `rain`, `clouds` et `wet` vont de zéro à un. Dans la vue urbaine, `overcast` reprend `clouds`, `minute` vaut `null` lorsque le scénario choisit une ambiance, et `wetSurface(weather)` accepte les anciennes conditions nommées comme les transitions. Les décisions de rendez-vous utilisent `meetingPeriod` avec la météo nommée. Réutiliser les géométries et modifier les paramètres des matériaux en place.

// The situations are partial, open teaching positions. The goal inspects
// the result of a real TCG chain, never the buttons chosen by the player.
const hole=53129443,sangan=26202165,dragon=89631139,baby=88819587,time=71625222,tuner=63977008;
const axe=48305365,garden=71645242,rose=71645243,shrine=4215636,stardust=44508094,slime=26905245;
const mirror=44095762,mst=5318639,moon=14087893,ash=14558127,kuri=40640057,raigeki=12580477;
const trap=4206964,jinn=97590747,elf=15025844,slifer=10000020,future=87902575,calarium=82460246;
const attack={attack:dragon,us:{hand:[kuri],set:[mirror]},them:{field:[dragon,axe]}};
const twin={us:{field:[slifer],arena:[future]},them:{hand:[jinn]},summon:jinn,foe:true};
const both={field:[sangan],deck:[kuri,elf,dragon]};
const temples={field:[sangan,baby],arena:[shrine],deck:[baby,kuri,time,dragon]};

// Short reminders for the particular windows used on the mat. The core
// owns all card text, timing, costs, choices and results.
export const chainNotes={
  [trap]:'Cible le monstre adverse qui vient d’être Invoqué Normalement ou par Flip si son ATK est d’au moins 1 000. Trappe le détruit à la résolution.',
  [mirror]:'Lors d’une déclaration d’attaque adverse, détruit tous les monstres adverses en Position d’Attaque, sans les cibler.',
  [kuri]:'Pendant le calcul des dommages, vous pouvez défausser Kuriboh pour réduire à zéro les dommages de combat que vous allez recevoir.',
  [moon]:'Magie Jeu-Rapide qui cible un monstre face recto et le retourne en Position de Défense face verso.',
  [mst]:'Détruit une Magie ou un Piège ciblé sur le Terrain. Une destruction seule n’annule ni l’activation ni l’effet.',
  [slime]:'Ce Piège Continu devient un monstre en Défense et reste un Piège. Il doit rester face recto pour se résoudre.',
  [stardust]:'En réponse directe à un effet qui va détruire une carte sur le Terrain, le Dragon peut se Sacrifier pour annuler l’activation puis détruire la carte.',
  [raigeki]:'Détruit tous les monstres de l’adversaire de la personne qui active cette Magie.',
  [hole]:'Détruit tous les monstres sur le Terrain, de chaque côté.',
  [sangan]:'Du Terrain au Cimetière, son effet obligatoire ajoute un monstre de 1 500 ATK ou moins depuis le Deck. Ce nom ne pourra plus être activé ce tour.',
  [ash]:'Défaussez-la pour annuler l’effet du dernier Maillon si celui-ci peut ajouter du Deck à la main, Invoquer Spécialement depuis le Deck ou envoyer du Deck au Cimetière. Une fois par tour.',
  [slifer]:'Un monstre Invoqué Normalement ou Spécialement en Attaque chez l’adversaire perd 2 000 ATK. Si cela réduit son ATK à zéro, Slifer le détruit.',
  [future]:'Après une Invocation Normale, cible le monstre et le bannit. Il revient en Attaque à la prochaine Standby Phase de son contrôleur.',
  [tuner]:'Lors de son Invocation Normale, peut cibler un monstre de Niveau 2 ou moins dans votre Cimetière et le ramener en Défense avec ses effets annulés.',
  [garden]:'Une Invocation Normale ou Spéciale face recto réduit de moitié l’ATK du monstre, puis place un Jeton Rose chez son adversaire. Le Jardin ignore ses propres Invocations.',
  [rose]:'Plante TÉNÈBRES de Niveau 2, 800 ATK et 800 DEF. Le Jardin l’Invoque en Position d’Attaque.',
  [calarium]:'Une fois par tour, si votre Syntoniseur face recto est détruit au combat ou par un effet, vous pouvez le cibler et l’Invoquer Spécialement.',
  [shrine]:'Une fois par tour hors Damage Step, si un monstre VENT détruit par un effet va dans votre Cimetière, vous pouvez Invoquer un VENT de Niveau 3 ou moins depuis la main ou le Deck. Ses effets sont annulés.',
  [dragon]:'Monstre Normal de Niveau 8 avec 3 000 ATK.',
  [jinn]:'Monstre Normal de Niveau 4 avec 1 800 ATK.',
  [axe]:'Monstre Normal de Niveau 4 avec 1 700 ATK.',
  [elf]:'Monstre Normal de Niveau 4 avec 800 ATK et 2 000 DEF.',
  [time]:'Magicien du Temps est un monstre de Niveau 2 avec 500 ATK et 400 DEF.',
  [baby]:'Monstre Normal VENT de Niveau 3 avec 1 200 ATK.'
};

export const chainGroups=['Fenêtres de réponse','Effets simultanés'];
export const chainLessons=[
  {
    id:'arrival',cover:trap,name:'À peine Invoqué',
    foe:true,summon:jinn,us:{set:[trap,mirror]},them:{hand:[jinn]},
    goal:'Détruisez La Jinn dès son Invocation Normale.',
    hint:'Vérifiez son ATK. Trappe se joue après une Invocation Normale ou Flip. Force de Miroir attend une attaque.',
    lesson:'Trappe a détruit un monstre déjà Invoqué. Son Invocation Normale a bien eu lieu.',
    retry:'La Jinn est encore en jeu. La fenêtre ouverte par son Invocation est refermée.',
    success:s=>s.has(1,'grave',jinn)&&s.has(0,'set',mirror)
  },
  {
    id:'declaration',cover:mirror,name:'La première attaque',...attack,
    goal:'Détruisez les deux attaquants adverses et gardez Kuriboh.',
    hint:'La déclaration d’attaque est le moment où Force de Miroir peut atteindre tous les monstres adverses en Position d’Attaque.',
    lesson:'La déclaration du Dragon a suffi. Force de Miroir a aussi détruit Axe Raider avant le calcul des dommages.',
    retry:'La fenêtre de Force de Miroir est passée. Kuriboh peut éviter les dommages de ce combat, mais les deux monstres restent.',
    success:s=>s.has(1,'grave',dragon)&&s.has(1,'grave',axe)&&s.has(0,'hand',kuri)
  },
  {
    id:'damage',cover:kuri,name:'Au dernier instant',...attack,
    goal:'Évitez les 3 000 dommages de l’attaque directe sans utiliser votre Piège.',
    hint:'Passez à la déclaration. Kuriboh peut se défausser au calcul des dommages.',
    lesson:'Kuriboh a annulé les dommages de ce seul combat. L’adversaire garde ses monstres. Force de Miroir est encore posée.',
    retry:'Il faut à la fois conserver Force de Miroir et vos 8 000 LP. Comparez les deux fenêtres de cette attaque.',
    success:s=>s.lp[0]===8000&&s.has(0,'set',mirror)&&s.has(0,'grave',kuri)
  },
  {
    id:'continuous',cover:mst,name:'Briser le piège',
    foe:true,cast:slime,us:{set:[mst,trap]},them:{set:[slime]},
    goal:'Empêchez le Slime Métallique de devenir un monstre et conservez Trappe.',
    hint:'Chaînez Typhon d’Espace Mystique et désignez le Piège Continu adverse sur le Terrain.',
    lesson:'Le Slime devait rester face recto pour appliquer son effet. Le Typhon l’a détruit. Aucune activation n’a été annulée.',
    retry:'Le Slime doit quitter le Terrain avant sa résolution. Vérifiez le côté de votre cible.',
    success:s=>s.chained(mst,slime)&&s.has(1,'grave',slime)&&s.has(0,'set',trap)
  },
  {
    id:'negate',cover:stardust,name:'Arrêter Raigeki',
    foe:true,cast:raigeki,us:{field:[stardust,elf],set:[mst]},them:{hand:[raigeki]},
    goal:'Sauvez Elfe Mystique en annulant l’activation de Raigeki. Gardez le Typhon.',
    hint:'Le Dragon Poussière d’Étoile doit répondre directement à Raigeki. Laissez ensuite la Chaîne se résoudre.',
    lesson:'Le Dragon a été Sacrifié comme coût. Il a annulé l’activation de Raigeki. Détruire cette Magie Normale avec le Typhon l’aurait laissée agir.',
    retry:'Le Dragon répond au dernier Maillon. Si le Typhon s’intercale, c’est son activation que le Dragon peut annuler.',
    success:s=>s.has(0,'field',elf)&&s.has(0,'set',mst)&&s.negated(raigeki)
  },
  {
    id:'priority',cover:moon,name:'Céder la priorité',
    summon:jinn,us:{hand:[jinn,moon]},them:{set:[trap]},
    goal:'Invoquez La Jinn puis sauvez-le de Trappe en le retournant face verso.',
    hint:'Après l’Invocation, passez la priorité à l’adversaire. Quand il active Trappe, chaînez Le Livre de la Lune sur La Jinn.',
    lesson:'Le Livre a été ajouté après Trappe et s’est résolu en premier. La Jinn face verso n’était plus une cible valide pour la destruction.',
    retry:'Si Le Livre est le premier Maillon, Trappe se résout avant lui. Attendez l’activation adverse.',
    success:s=>s.has(0,'field',jinn)?.faceDown&&s.has(1,'grave',trap)
  },
  {
    id:'reverse',cover:axe,name:'Ordre inverse',
    attack:dragon,us:{set:[moon,mirror]},them:{field:[dragon,axe]},
    goal:'Détruisez uniquement le Dragon qui attaque. Laissez Axe Raider face verso.',
    hint:'Activez d’abord Force de Miroir puis Le Livre de la Lune sur Axe Raider.',
    lesson:'Le deuxième Maillon a retourné Axe Raider. Au premier, seul le Dragon était encore en Position d’Attaque.',
    retry:'Un monstre encore en Position d’Attaque quand Force de Miroir se résout sera détruit. Vérifiez l’ordre des cartes et votre cible.',
    success:s=>s.has(1,'grave',dragon)&&s.faceDownMonster(1,axe)
  },
  {
    id:'next-chain',cover:ash,name:'Après Trou Noir',
    cast:hole,us:{hand:[hole,ash]},them:{field:[sangan],deck:[kuri,dragon]},
    goal:'Détruisez Sangan puis empêchez l’adversaire d’ajouter une carte à sa main.',
    hint:'Activez Trou Noir. Floraison de Cendres peut répondre à l’effet de Sangan qui commence la Chaîne suivante.',
    lesson:'Trou Noir avait fini de se résoudre. Sangan a ouvert une autre Chaîne. Floraison a annulé son effet, après défausse.',
    retry:'L’adversaire a obtenu sa carte. Répondez à Sangan dès que son effet commence une nouvelle Chaîne.',
    success:s=>s.disabled(sangan,1)&&s.has(1,'grave',sangan)&&s.has(0,'grave',ash)
  },
  {
    id:'destruction',cover:slifer,name:'La foudre de Slifer',...twin,
    goal:'Ordonnez vos deux effets obligatoires pour envoyer La Jinn au Cimetière.',
    hint:'Choisissez le premier Maillon. Placez Vision du Futur avant Slifer pour résoudre la perte de 2 000 ATK en premier.',
    lesson:'Slifer, au deuxième Maillon, a réduit les 1 800 ATK à zéro et détruit La Jinn. Vision du Futur n’a plus rien à bannir.',
    retry:'Vision du Futur a banni La Jinn avant que Slifer ne puisse le détruire. Inversez les Maillons.',
    success:s=>s.has(1,'grave',jinn)
  },
  {
    id:'banish',cover:future,name:'La même Invocation',...twin,
    goal:'Cette fois, bannissez La Jinn pour éviter son passage au Cimetière.',
    hint:'Choisissez Slifer comme premier Maillon. Le deuxième Maillon se résoudra d’abord.',
    lesson:'Vision du Futur s’est résolue avant Slifer. La Jinn est banni jusqu’à la prochaine Standby Phase de son contrôleur.',
    retry:'La Jinn a été détruit avant que Vision du Futur puisse le bannir. Quel effet doit se résoudre en premier ?',
    success:s=>s.has(1,'banished',jinn)
  },
  {
    id:'roses',cover:garden,name:'Deux floraisons',
    summon:tuner,us:{hand:[tuner],arena:[garden],grave:[kuri,time]},
    goal:'Invoquez Robot Synchronique et rappelez un Niveau 2 pour faire apparaître deux Jetons Rose.',
    hint:'Acceptez le déclencheur du Robot après Jardin Infernal et ciblez Magicien du Temps.',
    lesson:'Le Jardin a réagi à l’Invocation Normale puis, dans une nouvelle Chaîne, au retour du Magicien. Les deux monstres ont perdu la moitié de leur ATK.',
    retry:'Le Robot doit ramener Magicien du Temps, de Niveau 2. Son Invocation déclenche à nouveau Jardin Infernal.',
    success:s=>s.has(0,'field',time)?.attack===250&&s.count(1,'field',rose)===2
  },
  {
    id:'cover',cover:calarium,name:'Protéger la recherche',
    cast:hole,us:{...both,hand:[hole],field:[sangan,tuner],arena:[calarium]},them:{hand:[ash]},
    goal:'Après Trou Noir, récupérez Robot Synchronique sur le Terrain et Elfe Mystique en main malgré Floraison.',
    hint:'Ajoutez l’effet optionnel de Calarium au-dessus de celui de Sangan. Floraison ne peut répondre à un rappel depuis le Cimetière.',
    lesson:'Le dernier Maillon rappelait un monstre du Cimetière. Floraison ne pouvait plus répondre directement à la recherche de Sangan.',
    retry:'Calarium peut rappeler le Syntoniseur détruit et protéger la recherche. Choisissez ensuite Elfe Mystique dans le Deck.',
    success:s=>s.has(0,'field',tuner)&&s.has(0,'hand',elf)
  },
  {
    id:'my-turn',cover:sangan,name:'Votre tour',
    cast:hole,us:{...both,hand:[hole,ash]},them:both,
    goal:'Détruisez les deux Sangan. Bloquez la recherche adverse et récupérez Kuriboh.',
    hint:'Vos effets obligatoires passent d’abord. Celui de l’adversaire sera le dernier Maillon lorsque Floraison pourra répondre.',
    lesson:'Votre Sangan était Maillon 1, le sien Maillon 2. Floraison a répondu au sien. Votre recherche a abouti.',
    retry:'Vérifiez à qui appartient le dernier Maillon, puis choisissez Kuriboh dans le Deck.',
    success:s=>s.has(0,'hand',kuri)&&s.disabled(sangan,1)&&!s.disabled(sangan,0)
  },
  {
    id:'their-turn',cover:elf,name:'Au tour adverse',
    foe:true,cast:hole,us:{...both,hand:[ash]},them:{...both,hand:[hole]},
    goal:'Gardez Floraison et récupérez Elfe Mystique avec votre Sangan.',
    hint:'L’adversaire est le joueur du tour. Son effet obligatoire arrive d’abord. Passez pour éviter d’annuler le vôtre.',
    lesson:'Votre propre Sangan était le dernier Maillon. Les deux recherches ont abouti et vous gardez Floraison pour une autre Chaîne.',
    retry:'Floraison répondrait à votre propre Sangan. Passez puis désignez Elfe Mystique.',
    success:s=>s.has(0,'hand',ash)&&s.has(0,'hand',elf)
  },
  {
    id:'priority-groups',cover:tuner,name:'Trois Maillons',
    foe:true,summon:tuner,us:{...twin.us,set:[trap]},them:{hand:[tuner],grave:[time]},
    goal:'Bannissez Robot Synchronique sans dépenser Trappe. Magicien du Temps doit revenir.',
    hint:'Ajoutez Slifer en premier. L’effet optionnel du Robot viendra ensuite au-dessus de Vision du Futur. Gardez Trappe en réserve.',
    lesson:'Vos deux effets obligatoires ont précédé le déclencheur optionnel adverse. La fenêtre de Trappe est venue seulement ensuite. Le Robot a rappelé sa cible avant son bannissement.',
    retry:'Vision doit se résoudre avant Slifer. Laissez les trois effets agir sans ajouter Trappe.',
    success:s=>s.has(1,'banished',tuner)&&s.has(1,'field',time)&&s.has(0,'set',trap)
  },
  {
    id:'five-links',cover:shrine,name:'Cinq Maillons',
    cast:hole,us:{...temples,hand:[hole,ash]},them:temples,
    goal:'Après Trou Noir, bloquez le Temple adverse. Invoquez Bébé Dragon et prenez Magicien du Temps en main.',
    hint:'Ajoutez votre Temple. Quand le Temple adverse devient Maillon 4, répondez avec Floraison. Choisissez ensuite Bébé Dragon puis Magicien du Temps.',
    lesson:'Les deux Sangan obligatoires ont précédé les deux Temples optionnels, dans chaque groupe en commençant par le joueur du tour. Floraison, Maillon 5, a annulé le Temple adverse.',
    retry:'Laissez votre Temple se placer avant celui de l’adversaire. Floraison doit répondre à son Temple. Les recherches viennent après l’Invocation.',
    success:s=>s.disabled(shrine,1)&&s.has(0,'field',baby)&&s.has(0,'hand',time)&&!s.has(1,'field',baby)
  }
].map((lesson,index)=>Object.freeze({...lesson,number:1+index%8,group:Math.floor(index/8)}));
export const chainIds=chainLessons.map(x=>x.id);

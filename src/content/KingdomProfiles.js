// Actual TCG printings of documented anime cards. Counts and later additions
// adapt the incomplete Kingdom lists to legal 40-card single-duel Decks.
const expand=rows=>rows.flatMap(([id,n])=>Array(n).fill(id));
const profile=(source,opponentPlan,kingdom,battleCity,extra=[])=>Object.freeze({
  source,opponentPlan,
  kingdom:Object.freeze([...kingdom,...extra].map(([id])=>id)),
  battleCity:Object.freeze(battleCity.map(([id])=>id)),
  opponentDeck:Object.freeze(expand([...kingdom,...battleCity])),
  opponentExtraDeck:Object.freeze(expand(extra))
});
export const kingdomProfiles=Object.freeze({
  mai:profile('https://yugipedia.com/wiki/Mai_Valentine#Decks',
    'Mai joue les Harpies avec Cyber Shield et Elegant Egotist. Des Amazones de Battle City complètent ce prêt TCG.',
    [['76812113',3],['12206212',2],['52040216',1],['35565537',1],['63224564',2],['19159413',2],
      ['90219263',3],['18144506',1],['58621589',2],['22359980',3],['83764718',1]],
    [['12493482',3],['29654737',2],['55821894',3],['94004268',3],['65475294',2],['67987611',3],['80193355',3]]),
  joey:profile('https://yugipedia.com/wiki/Joey_Wheeler%27s_Decks',
    'Joey mise sur ses Guerriers et le Dragon Noir aux Yeux Rouges. Polymérisation, attestée à Battle City, permet de réunir Bébé Dragon et Magicien du Temps selon les règles TCG.',
    [['48305365',3],['49791927',3],['44287299',3],['88819587',3],['71625222',3],['15480588',3],['55550921',3],
      ['20394040',2],['40453765',2],['26376390',2],['74677422',2],['37390589',3],['04206964',3],['52097679',2]],
    [['24094653',3]],[['41462083',2]])
});

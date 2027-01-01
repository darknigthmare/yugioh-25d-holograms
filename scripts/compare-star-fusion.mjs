// Comparer les quatre stratégies sur des mélanges appariés. Depuis la racine
// node scripts/compare-star-fusion.mjs 48 habituel.jsonl fusion.jsonl equilibre.jsonl tempo.jsonl
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cityEntry,duelSites,encounterId } from '../src/content/StarCircuit.js';

const deck='three-dragons';
const pilots=['habituel','fusion','equilibre','tempo'];
const wins=r=>r.vainqueur==='player';
const empty=r=>r.raison==='deck_out';
const events={
  epuisements:empty,
  deckDuPilote:r=>empty(r)&&!wins(r),
  deckAdverse:r=>empty(r)&&wins(r),
  victoires:wins,
  victoiresAuxLP:r=>!empty(r)&&wins(r),
  fusions:r=>r.technique,
  victoiresAvecFusion:r=>r.technique&&wins(r)
};

function summarize(rows) {
  const total=key=>rows.reduce((n,r)=>n+r[key],0);
  const tours=total('tours');
  const counts=Object.entries(events).map(([name,test])=>[name,rows.filter(test).length]);
  const sorted=rows.map(r=>r.tours).sort((a,b)=>a-b);
  const mediane=(sorted[Math.floor((rows.length-1)/2)]+sorted[Math.floor(rows.length/2)])/2;
  return {duels:rows.length,...Object.fromEntries(counts),tours,moyenne:tours/rows.length,mediane,
    commandes:total('moves'),decisions:total('decisions')};
}

// Test exact de McNemar bilatéral sur les seules paires discordantes.
// Partir du mode de la binomiale évite les factorielles et les très grands
// coefficients. Les événements secondaires sont exploratoires.
function probability(a,b) {
  const n=a+b;
  let total=0,tail=0,weight=1;
  for(let k=Math.floor(n/2);k>=0;k--) {
    const pair=k===n-k?weight:2*weight;
    total+=pair;
    if(k<=Math.min(a,b))tail+=pair;
    weight*=k/(n-k+1);
  }
  return tail/total;
}

function paired(previous,tempo) {
  return Object.fromEntries(Object.entries(events).map(([name,test])=>{
    let apparitions=0,disparitions=0;
    previous.forEach((r,i)=>{
      const before=test(r), after=test(tempo[i]);
      if(!before&&after)apparitions++;
      if(before&&!after)disparitions++;
    });
    return [name,{apparitions,disparitions,p:probability(apparitions,disparitions)}];
  }));
}

export function compareFusion(shuffles,groups) {
  assert.ok(Number.isSafeInteger(shuffles)&&shuffles>0,'Nombre de séries invalide');
  assert.equal(groups.length,pilots.length);
  const root=groups[0][0]?.seed?.split('/').slice(0,-2).join('/');
  assert.ok(root,'Racine des mélanges absente');
  const runs=pilots.map((pilot,index)=>{
    const rows=groups[index];
    const bySeed=new Map(rows.map(r=>[r.seed,r]));
    assert.equal(rows.length,shuffles*duelSites.length,'Série incomplète ou excédentaire');
    assert.equal(bySeed.size,rows.length,'Mélange en double');
    const ordered=[];
    for(let i=0;i<shuffles;i++)for(const site of duelSites) {
      const match=cityEntry(encounterId(site,deck));
      const key=root+'/'+match.id+'/'+i;
      const r=bySeed.get(key);
      assert.ok(r,key+' manquant');
      assert.ok(!Object.hasOwn(r,'erreur')&&r.pilote===pilot&&r.deck===deck&&r.site===site.index
        && r.debut===match.firstPlayerId&&r.niveau===match.aiDifficulty
        && r.lieu===match.title&&r.adversaire===match.opponentName,key+' hors protocole');
      assert.ok(['opponent','player'].includes(r.vainqueur)&&typeof r.technique==='boolean'
        && Number.isInteger(r.tours)&&r.tours>0&&r.tours<=100
        && Number.isInteger(r.moves)&&r.moves>0&&r.moves<=900
        && Number.isInteger(r.decisions)&&r.decisions>=0&&r.decisions<=700,key+' inachevé');
      const [winner,loser]=wins(r)?[r.lp,r.lpIA]:[r.lpIA,r.lp];
      assert.ok(Number.isInteger(winner)&&Number.isInteger(loser)&&winner>0&&
        (empty(r)?loser>0:r.raison==='lp_zero'&&loser===0),key+' fin incohérente');
      ordered.push(r);
    }
    return ordered;
  });
  const totals=site=>Object.fromEntries(pilots.map((p,i)=>[p,summarize(
    site?runs[i].filter(r=>r.site===site.index):runs[i])]));
  const bilans=totals();
  const parLieu=duelSites.map(v=>({lieu:v.title,debut:cityEntry(encounterId(v,deck)).firstPlayerId,
    bilans:totals(v)}));
  const passageATempo=Object.fromEntries(pilots.slice(0,-1).map((p,i)=>[p,paired(runs[i],runs.at(-1))]));
  return {racine:root,series:shuffles,lieux:duelSites.length,bilans,passageATempo,parLieu};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [,,count,...files]=process.argv;
  const groups=files.map(file=>readFileSync(file,'utf8').trimEnd().split('\n').map(line=>JSON.parse(line)));
  console.log(JSON.stringify(compareFusion(Number(count),groups),null,2));
}

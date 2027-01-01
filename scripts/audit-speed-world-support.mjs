import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function inspectSpeedWorldSupport(data,archive){
  const rows=data.rows.map(row=>Object.fromEntries(data.columns.map((key,i)=>[key,row[i]])));
  const candidates=rows.filter(c=>/^Speed World(?: 2)?$|^Speed Spell\s*[-–]/i.test(c.name));
  const cards=candidates.map(c=>({id:c.id,name:c.name,anime:!!(c.ot&4),script:!!archive.scripts['c'+c.id+'.lua']}));
  const constants=archive.scripts['constant.lua']||'';
  return {rawRecords:rows.length,animeRecords:rows.filter(c=>c.ot&4).length,
    scriptFiles:Object.keys(archive.scripts).length,cards,
    modeSpeedDefinition:constants.split('\n').find(line=>line.startsWith('DUEL_MODE_SPEED ='))||null,
    dataAndScriptsAvailable:cards.some(c=>c.name==='Speed World'&&c.script)&&cards.some(c=>c.name==='Speed World 2'&&c.script)&&cards.some(c=>/^Speed Spell/.test(c.name)&&c.script),
    nativeRidingExecutionVerified:false,availableRidingFormat:false,
    tcgUnchanged:true,createdCards:0,
    prerequisites:[
      'Verified records and scripts for the existing anime cards, without fabricated passcodes.',
      'A separate Riding format, retaining five columns and implementing the actual Speed World rules.',
      'Native counters, effect costs, legal responses, public messages and replay/transfer coverage.',
      'Deck validation for the real Speed Spells and the intended anime ruleset.'
    ]};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const root=new URL('../public/native/',import.meta.url);
  const data=JSON.parse(await readFile(new URL('card-data.json',root),'utf8'));
  const scripts=JSON.parse(await readFile(new URL('scripts.json',root),'utf8'));
  console.log(JSON.stringify(inspectSpeedWorldSupport(data,scripts),null,2));
}

#!/usr/bin/env python3
"""Render the real Riding factories beside V48 and the unchanged local card JPEGs."""
import importlib.util
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('model_wave',ROOT/'scripts/audit-pegasus-models.py')
wave=importlib.util.module_from_spec(spec);spec.loader.exec_module(wave)
wave.CARDS={
 '2322421':'Road Warrior','4906301':'Necro Gardna','9365703':'Speed Warrior','13708425':'Flare Resonator',
 '14943837':'Debris Dragon','18013090':'Nitro Warrior','19665973':'Battle Fader','19974580':'Iron Chain Dragon',
 '20932152':'Quickdraw Synchron','22754505':'Small Piece Golem','23571046':'Quillbolt Hedgehog',
 '28859794':'Shield Wing','36472900':'Sonic Chick','40225398':'Twin-Sword Marauder',
 '40529384':'Exploder Dragonwing','44508094':'Stardust Dragon','46195773':'Turbo Warrior',
 '51925772':'Dread Dragon','54343893':'Vice Dragon','58843503':'Medium Piece Golem','60800381':'Junk Warrior',
 '63977008':'Junk Synchron','70902743':'Red Dragon Archfiend','92676637':'Tuningware',
 '94664694':'Mad Archfiend','97021916':'Dark Resonator'
}
wave.base.BASELINE='5d63ee4'
start=wave.base.HTML.index('const fixtures=')+len('const fixtures=')
end=wave.base.HTML.index(';const card=',start)
wave.base.HTML=wave.base.HTML[:start]+json.dumps({id:{'name':name,'type':'Effect Monster'}for id,name in wave.CARDS.items()})+wave.base.HTML[end:]
wave.base.HTML=wave.base.HTML.replace('bf00051','5d63ee4').replace('Pegasus · volumes illustrés','Riding · 26 illustrations locales')
wave.base.HTML=wave.base.HTML.replace('async function preservation(ids){','async function preservation(ids){ids=ids.filter(id=>!["63977008","44508094"].includes(id));')

if __name__=='__main__':
 if '--output-dir' not in sys.argv:sys.argv.extend(['--output-dir','/workspace/v49-qa/models/final'])
 wave.main()
 output=Path(sys.argv[sys.argv.index('--output-dir')+1]);path=output/'measurements.json'
 report=json.loads(path.read_text());report['baseline']='5d63ee4'
 report['limits']=['Only the archived local JPEG is a source; hidden surfaces are interpreted.',
  'Dedicated geometry is not a measured or certified 1:1 reconstruction.',
  'Frontal, three-quarter, attack, defense and GPU disposal use the actual production factory.',
  'The four preserved classic identities exclude the two explicitly refitted Riding classics.',
  'No music, card artwork, new character or playable rule was generated.']
 path.write_text(json.dumps(report,indent=2)+'\n')

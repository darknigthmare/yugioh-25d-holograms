#!/usr/bin/env python3
"""Compare four actual refits to their captured first-pass V49 source modules."""
import importlib.util
import json
import sys
from pathlib import Path
from urllib.parse import unquote,urlsplit

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('riding_wave',ROOT/'scripts/audit-riding-models-v49.py')
riding=importlib.util.module_from_spec(spec);spec.loader.exec_module(riding)
wave=riding.wave;base=wave.base
SNAPSHOT=ROOT/'docs/audits/artifacts/model-wave-v49/priority-before-sources'
FROZEN={name:(SNAPSHOT/(name+'.txt'))for name in ['HologramRidingPoolModels.js','HologramRidingPoolMachines.js','HologramRidingPoolDragons.js']}
assert all(path.is_file()for path in FROZEN.values()),'The first-pass source snapshot is required.'
all_cards=wave.CARDS.copy()
wave.CARDS={code:wave.CARDS[code]for code in ['2322421','18013090','46195773','14943837']}
unmodified=[code for code in all_cards if code not in wave.CARDS]
base.HTML=base.HTML.replace('async function preservation(ids){ids=ids.filter(id=>!["63977008","44508094"].includes(id));','async function preservation(ids){ids=Array.from(new Set([...ids,...'+json.dumps(unmodified)+']));')
start=base.HTML.index('const fixtures=')+len('const fixtures=');end=base.HTML.index(';const card=',start)
base.HTML=base.HTML[:start]+json.dumps({id:{'name':name,'type':'Effect Monster'}for id,name in wave.CARDS.items()})+base.HTML[end:]
base.HTML=base.HTML.replace('Ancien modèle — 5d63ee4','Première passe V49 — modules archivés')
base.HTML=base.HTML.replace("import * as THREE from 'three';","import * as THREE from 'three';\nimport {referenceView} from '/src/ui/MonsterGalleryReferences.js';")
old="view.camera.position.set(Math.sin(a)*7.0,2.3,Math.cos(a)*7.0);view.camera.lookAt(0,1.6,0);"
new="""view.model.rotation.y=angle==='front'?referenceView(id).yaw:0;
 if(angle==='front'){const preset=referenceView(id),center=new THREE.Box3().setFromObject(view.model).getCenter(new THREE.Vector3());view.camera.position.set(0,center.y+Math.sin(preset.pitch)*7,Math.cos(preset.pitch)*7);view.camera.lookAt(center);view.camera.rotateZ(preset.roll);}
 else {view.camera.position.set(Math.sin(a)*7.0,2.3,Math.cos(a)*7.0);view.camera.lookAt(0,1.6,0);}"""
assert old in base.HTML;base.HTML=base.HTML.replace(old,new)

class FrozenHandler(base.Handler):
 def do_GET(self):
  path=unquote(urlsplit(self.path).path)
  if path.startswith('/__baseline__/src/'):
   relative=path.removeprefix('/__baseline__/')
   if '..' in Path(relative).parts:self.send_error(400);return
   file=FROZEN.get(Path(relative).name,ROOT/relative)
   if not file.is_file():self.send_error(404);return
   body=file.read_bytes();self.send_response(200);self.send_header('Content-Type','text/javascript; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
  super().do_GET()
base.Handler=FrozenHandler
camera_sha=base.sha(ROOT/'src/ui/MonsterGalleryReferences.js')

if __name__=='__main__':
 if '--output-dir' not in sys.argv:sys.argv.extend(['--output-dir','/workspace/v49-qa/models/priority-final'])
 wave.main()
 output=Path(sys.argv[sys.argv.index('--output-dir')+1]);path=output/'measurements.json';report=json.loads(path.read_text())
 report['baseline']='first-pass-v49';report['baselineModules']={name:{'path':str(path),'sha256':base.sha(path)}for name,path in FROZEN.items()}
 assert camera_sha==base.sha(ROOT/'src/ui/MonsterGalleryReferences.js'),'Source cameras changed during the audit'
 report['sourceCameraFile']={'path':'src/ui/MonsterGalleryReferences.js','sha256':camera_sha}
 report['captureAngles']={'front':'same current reference yaw/pitch/roll for both real factories','three-quarter':'same fixed camera','attack':'same fixed camera and actual GPU attack rig'}
 report['limits']=['Only four refitted cards are rerendered here; earlier 26-card proof predates these four refits.','Single archived illustration; hidden surfaces interpreted; no certified 1:1 reconstruction.','The front capture uses the source camera preset, not a pure frontal projection.']
 path.write_text(json.dumps(report,indent=2)+'\n')

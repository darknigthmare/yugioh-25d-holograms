#!/usr/bin/env python3
"""Archive unchanged provider JPEGs for the printed TCG Riding pool."""
import json
import subprocess
from archive_campaign_card_art import ROOT, archive

if __name__ == '__main__':
    identities = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        "import{nativeRidingPrintedCards as c}from'./src/content/NativeRidingDecks.js';console.log(JSON.stringify(Object.fromEntries(Object.values(c).filter(c=>c.printedPasscode).map(c=>[c.id,c.name_en]))));"], cwd=ROOT))
    archive(identities,'docs/audits/artifacts/riding-card-art-v48-api.json',
        'docs/audits/artifacts/riding-card-art-v48.json','src/core/native/RidingCardReferenceArt.js',
        'RIDING_CARD_REFERENCE_ART','Printed TCG identities in Riding loans; anime simulator IDs excluded')

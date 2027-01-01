#!/usr/bin/env python3
"""Archive unchanged provider JPEGs for the real Mai and Joey loan cards."""
import json
import subprocess
from archive_campaign_card_art import ROOT, archive

if __name__ == '__main__':
    identities = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        "import{kingdomCards as c}from'./src/content/KingdomCards.js';console.log(JSON.stringify(Object.fromEntries(Object.values(c).map(c=>[c.id,c.name_en]))));"], cwd=ROOT))
    archive(identities,'docs/audits/artifacts/kingdom-card-art-v48-api.json',
        'docs/audits/artifacts/kingdom-card-art-v48.json','src/core/native/KingdomCardReferenceArt.js',
        'KINGDOM_CARD_REFERENCE_ART','Real printed cards for adapted Mai and Joey loans, not exact episode Decks')

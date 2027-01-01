#!/usr/bin/env python3
"""Bind five real OCG Field images using their checked printed passcodes."""
import json
from archive_campaign_card_art import ROOT, archive

if __name__ == '__main__':
    mapping = json.loads((ROOT / 'docs/audits/artifacts/supplementary-field-image-identities-v48.json').read_text())
    identities = {str(r['imageId']): r['providerName'] for r in mapping['entries']}
    native_ids = {str(r['imageId']): r['nativeId'] for r in mapping['entries']}
    archive(identities,'docs/audits/artifacts/supplementary-field-card-art-v48-api.json',
        'docs/audits/artifacts/supplementary-field-card-art-v48.json',
        'src/core/native/SupplementaryFieldReferenceArt.js','SUPPLEMENTARY_FIELD_REFERENCE_ART',
        'Five published OCG Field Spells; prerelease native codes retain an explicit printed identity mapping',native_ids)

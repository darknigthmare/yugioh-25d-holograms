#!/usr/bin/env python3
"""Exercise eight Riding reference cameras through the actual public gallery."""
import importlib.util
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('riding_gallery',ROOT/'scripts/audit-toon-model-comparison.py')
gallery=importlib.util.module_from_spec(spec);spec.loader.exec_module(gallery)
gallery.IDS=['2322421','18013090','46195773','14943837','20932152','23571046','97021916','40529384']
if '--priority' in sys.argv:
 gallery.IDS=gallery.IDS[:4];sys.argv.remove('--priority')

if __name__=='__main__':gallery.main()

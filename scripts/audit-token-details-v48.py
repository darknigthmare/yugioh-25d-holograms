#!/usr/bin/env python3
"""Run the retained 24-view composition audit, pinning its actual ESM dependency graph.

Other workers can edit unrelated city rooms during this source-only audit.
All original geometry, pixel, subject-isolation and disposal assertions remain.
"""
import importlib.util
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
def load(name,path):
 spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module

recipe=load('token_composition_recipe',ROOT/'scripts/audit-illustration-compositions-2026-10-15.py')
graph=load('model_dependency_graph',ROOT/'scripts/audit-popular-staples-models-2026-10-08.py')
graph.ENTRY_MODULES=['src/ui/TokenModelAtlasPreview.js','src/ui/DuelistIllustrationActor.js']

def used_source_pins(root):
 if root.resolve()!=ROOT.resolve():raise ValueError('This audit pins the shared source workspace')
 return {path:recipe.pin(ROOT/path)for path in graph.module_dependencies()}

recipe.source_pins=used_source_pins
if __name__=='__main__':recipe.main()

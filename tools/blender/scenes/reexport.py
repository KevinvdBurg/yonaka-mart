"""Export a prepared scene again from its saved file, without baking: run.sh reexport <scene>."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import yonaka
from yonaka import *
scene = sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, ".cache", f"{scene}.blend"))
yonaka.PREPARE = False; export(scene)

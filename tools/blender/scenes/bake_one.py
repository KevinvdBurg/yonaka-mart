"""Bake one group from a prepared scene: run.sh bake_one <scene> <group>. See --prepare in yonaka.py."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from yonaka import *
scene, group = sys.argv[-2:]
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, ".cache", f"{scene}.blend"))
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = d.type == "METAL"
ob = bpy.data.objects[group]; size, samples, brush, lights = ob["bake_args"].split()
bake_textures(scene, group, ob, int(size), int(samples), int(brush), lights.split(","), time.time())

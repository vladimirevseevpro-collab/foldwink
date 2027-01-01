"""Procedural origami crane -> turntable frames per Foldwink desk theme.

Run: blender -b -P crane.py -- <out_dir> [frames] [size]
Writes <out_dir>/<theme>_<i>.png with a transparent background.
"""
import math
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
OUT = argv[0]
FRAMES = int(argv[1]) if len(argv) > 1 else 9
SIZE = int(argv[2]) if len(argv) > 2 else 400
YAW = 30.0  # degrees either side of the resting pose

THEMES = {
    "walnut": (0.93, 0.87, 0.74),
    "matcha": (0.62, 0.72, 0.53),
    "midnight": (0.22, 0.27, 0.55),
    "manila": (0.76, 0.58, 0.38),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(c):
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


# ---- geometry -------------------------------------------------------------
# X = tail -> head, Y = wing span, Z = up. Every part is a flat paper facet.
V = {
    "pf": (0.26, 0.0, 0.16), "pb": (-0.26, 0.0, 0.16), "m": (0.0, 0.0, 0.12),
    "k": (0.0, 0.0, -0.22), "sl": (0.0, 0.17, 0.0), "sr": (0.0, -0.17, 0.0),
    "wl": (-0.1, 0.85, 0.62), "wr": (-0.1, -0.85, 0.62),
    "wlm": (0.03, 0.42, 0.3), "wrm": (0.03, -0.42, 0.3),
    "nl": (0.2, 0.035, -0.02), "nr": (0.2, -0.035, -0.02), "nk": (0.16, 0.0, -0.14),
    "nt": (0.78, 0.0, 0.78),
    "hl": (0.78, 0.02, 0.78), "hr": (0.78, -0.02, 0.78), "ht": (0.95, 0.0, 0.66),
    "tl": (-0.2, 0.035, -0.02), "tr": (-0.2, -0.035, -0.02), "tk": (-0.16, 0.0, -0.14),
    "tt": (-0.86, 0.0, 0.74),
}
F = [
    # belly
    ("pf", "sl", "k"), ("pb", "k", "sl"), ("pf", "k", "sr"), ("pb", "sr", "k"),
    ("pf", "m", "sl"), ("m", "pb", "sl"), ("pf", "sr", "m"), ("m", "sr", "pb"),
    # wings, each folded along a soft crease (wlm / wrm)
    ("pf", "wlm", "m"), ("m", "wlm", "pb"), ("pf", "wl", "wlm"), ("wlm", "wl", "pb"),
    ("pf", "m", "wrm"), ("m", "pb", "wrm"), ("pf", "wrm", "wr"), ("wrm", "pb", "wr"),
    # neck and head
    ("nl", "nt", "nk"), ("nr", "nk", "nt"), ("nl", "nr", "nt"),
    ("hl", "ht", "hr"),
    # tail
    ("tl", "tk", "tt"), ("tr", "tt", "tk"), ("tl", "tt", "tr"),
]
names = list(V)
mesh = bpy.data.meshes.new("crane")
mesh.from_pydata([V[n] for n in names], [], [tuple(names.index(n) for n in f) for f in F])
mesh.update()
crane = bpy.data.objects.new("crane", mesh)
scene.collection.objects.link(crane)
sol = crane.modifiers.new("paper", "SOLIDIFY")
sol.thickness = 0.006
crane.rotation_mode = "XYZ"

mat = bpy.data.materials.new("paper")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.85
tex = nt.nodes.new("ShaderNodeTexNoise")
tex.inputs["Scale"].default_value = 180.0
bump = nt.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = 0.08
nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
crane.data.materials.append(mat)

# ---- light + camera -------------------------------------------------------
# Key light from the top-left, as the desk lamp in the painted scenes.
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.2
sun.data.angle = math.radians(12)
sun.rotation_euler = (math.radians(40), math.radians(-25), math.radians(-35))
scene.collection.objects.link(sun)
fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "SUN"))
fill.data.energy = 0.7
fill.rotation_euler = (math.radians(-50), math.radians(30), math.radians(140))
scene.collection.objects.link(fill)
world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
scene.world = world

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.6
elev = math.radians(34)
cam.location = Vector((0, -math.cos(elev) * 6, math.sin(elev) * 6 + 0.25))
cam.rotation_euler = (math.pi / 2 - elev, 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = int(SIZE * 3 / 4)
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"

for theme, colour in THEMES.items():
    bsdf.inputs["Base Color"].default_value = (*lin(colour), 1.0)
    for i in range(FRAMES):
        t = i / (FRAMES - 1) * 2 - 1
        # resting pose turned a little towards the viewer, swinging with the pointer
        crane.rotation_euler = (0, 0, math.radians(-18 + t * YAW))
        scene.render.filepath = f"{OUT}/{theme}_{i}.png"
        bpy.ops.render.render(write_still=True)
print("DONE")

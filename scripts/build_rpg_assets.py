import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector

OUT_DIR = "/Users/ai_tap_tap/workspace/shibuya-kotoba/game/assets/models"
PREVIEW_DIR = "/Users/ai_tap_tap/.gemini/antigravity/brain/85f2cfbb-72d2-4c6e-8eac-9015fc405182/scratch"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, hex_color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    r = ((hex_color >> 16) & 0xFF) / 255.0
    g = ((hex_color >> 8) & 0xFF) / 255.0
    b = (hex_color & 0xFF) / 255.0

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    bsdf.inputs["Base Color"].default_value = (lin(r), lin(g), lin(b), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        er = ((emission >> 16) & 0xFF) / 255.0
        eg = ((emission >> 8) & 0xFF) / 255.0
        eb = (emission & 0xFF) / 255.0
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (lin(er), lin(eg), lin(eb), 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def set_mat(obj, mat):
    if mat is None:
        return
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def shade_smooth(obj):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def add_sphere(name, r, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), segs=16, rings=10, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return obj


def add_cone(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), verts=14, mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return obj


def add_cyl(name, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), verts=16, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return obj


def add_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = min(bevel, min(size) * 0.28)
        mod.segments = 2
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(obj)
    set_mat(obj, mat)
    return obj


def add_torus(name, mr, sr, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=mr, minor_radius=sr, major_segments=22, minor_segments=10, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return obj


def export_wrapped(filename):
    root = bpy.data.objects.new("AssetRoot", None)
    bpy.context.collection.objects.link(root)
    for obj in list(bpy.context.scene.objects):
        if obj != root and obj.parent is None:
            obj.parent = root
    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=False,
        export_animations=False
    )
    print(f"EXPORTED {filename}: {os.path.getsize(out_path)/1024:.1f} KB")


# =====================================================================
# 8 DISTINCT 3D MONSTERS + 10F MID-BOSS TENGU (Blender -Y = Forward!)
# =====================================================================

def build_mob_slime():
    clear_scene()
    m_ink = make_mat("InkBody", 0x1b2238, roughness=0.18, metallic=0.1)
    m_glow = make_mat("InkGlow", 0x38bdf8, roughness=0.2, emission=0x00e5ff, emission_strength=0.95)
    m_eye = make_mat("SlimeEye", 0xffd53d, roughness=0.1, emission=0xffd53d, emission_strength=0.95)
    m_pupil = make_mat("SlimePupil", 0x0b0f1c, roughness=0.1)

    add_sphere("SlimeBody", 0.56, loc=(0, 0, 0.44), scale=(1.12, 1.08, 0.84), mat=m_ink)
    add_cone("SlimePeak", 0.28, 0.04, 0.42, loc=(0, 0.04, 0.92), rot=(-0.18, 0, 0), mat=m_ink)
    add_sphere("SlimeDrop", 0.11, loc=(0, 0.12, 1.16), mat=m_glow)
    # Ink puddles around base
    for i in range(5):
        a = (2 * math.pi * i) / 5.0
        add_sphere(f"Drip_{i}", 0.15, loc=(math.cos(a) * 0.52, math.sin(a) * 0.52, 0.08), scale=(1.2, 1.2, 0.42), mat=m_ink)
    # Expressive glowing eyes facing -Y
    for sx in (-1, 1):
        add_sphere(f"Eye_{sx}", 0.11, loc=(sx * 0.21, -0.52, 0.52), scale=(1.0, 0.55, 1.1), mat=m_eye)
        add_sphere(f"Pupil_{sx}", 0.055, loc=(sx * 0.21, -0.57, 0.52), scale=(1.0, 0.5, 1.0), mat=m_pupil)
    export_wrapped("mob_slime.glb")


def build_mob_bat():
    clear_scene()
    m_body = make_mat("BatViolet", 0x4c1d95, roughness=0.45)
    m_wing = make_mat("BatWing", 0x2e1065, roughness=0.4)
    m_rune = make_mat("BatRune", 0x00f0ff, roughness=0.15, emission=0x00f0ff, emission_strength=0.95)
    m_eye = make_mat("BatEye", 0xffd53d, roughness=0.1, emission=0xffd53d, emission_strength=0.95)
    m_fang = make_mat("BatFang", 0xffffff, roughness=0.2)

    add_sphere("BatTorso", 0.34, loc=(0, 0, 1.05), scale=(1.0, 0.92, 1.05), mat=m_body)
    for sx in (-1, 1):
        add_cone(f"Ear_{sx}", 0.11, 0.015, 0.28, loc=(sx * 0.18, 0, 1.44), rot=(0.1, sx * 0.28, 0), mat=m_body)
        add_sphere(f"Eye_{sx}", 0.072, loc=(sx * 0.13, -0.29, 1.12), mat=m_eye)
        add_cone(f"Fang_{sx}", 0.028, 0.005, 0.09, loc=(sx * 0.075, -0.32, 0.94), rot=(math.pi, 0, 0), mat=m_fang)
        # Sculpted bat wing (upper + lower lobe + cyan rune bar)
        add_box(f"WingMain_{sx}", (0.72, 0.05, 0.36), loc=(sx * 0.62, 0.06, 1.12), rot=(0.15, -sx * 0.22, -sx * 0.12), bevel=0.015, mat=m_wing)
        add_cone(f"WingTip_{sx}", 0.18, 0.02, 0.45, loc=(sx * 1.04, 0.08, 1.18), rot=(0, sx * 1.3, 0), scale=(1.0, 0.25, 1.0), mat=m_wing)
        add_box(f"WingRune_{sx}", (0.34, 0.07, 0.06), loc=(sx * 0.64, 0.04, 1.12), rot=(0.15, -sx * 0.22, -sx * 0.12), bevel=0.01, mat=m_rune)
    export_wrapped("mob_bat.glb")


def build_mob_tanuki():
    clear_scene()
    m_fur = make_mat("TanukiBrown", 0x9c6644, roughness=0.58)
    m_cream = make_mat("TanukiCream", 0xfef3c7, roughness=0.55)
    m_dark = make_mat("TanukiMask", 0x2b1d14, roughness=0.5)
    m_leaf = make_mat("TanukiLeaf", 0x40c057, roughness=0.4)
    m_white = make_mat("TanukiShine", 0xffffff, roughness=0.1, emission=0xffffff, emission_strength=0.9)

    add_sphere("Body", 0.46, loc=(0, 0.04, 0.52), scale=(1.08, 1.02, 1.08), mat=m_fur)
    add_sphere("Belly", 0.36, loc=(0, -0.22, 0.48), scale=(1.02, 0.68, 0.98), mat=m_cream)
    add_sphere("Head", 0.36, loc=(0, -0.14, 1.02), scale=(1.1, 0.96, 0.95), mat=m_fur)
    add_sphere("Snout", 0.16, loc=(0, -0.45, 0.94), scale=(1.15, 0.85, 0.8), mat=m_cream)
    add_sphere("Nose", 0.052, loc=(0, -0.58, 0.97), mat=m_dark)
    for sx in (-1, 1):
        add_sphere(f"Mask_{sx}", 0.125, loc=(sx * 0.15, -0.41, 1.05), scale=(1.15, 0.45, 0.92), mat=m_dark)
        add_sphere(f"Eye_{sx}", 0.052, loc=(sx * 0.14, -0.455, 1.06), mat=m_white)
        add_sphere(f"Ear_{sx}", 0.11, loc=(sx * 0.24, -0.12, 1.32), scale=(0.95, 0.55, 1.05), mat=m_dark)
        add_cyl(f"Foot_{sx}", 0.11, 0.24, loc=(sx * 0.20, -0.05, 0.12), mat=m_dark)
    # Iconic magic green leaf on head!
    add_sphere("MagicLeaf", 0.18, loc=(0.04, -0.15, 1.38), scale=(1.1, 1.45, 0.22), rot=(0.2, 0.25, 0.3), mat=m_leaf)
    # Big fluffy striped tanuki tail (+Y)
    add_sphere("Tail1", 0.24, loc=(0, 0.52, 0.48), scale=(0.92, 1.35, 0.95), mat=m_fur)
    add_torus("TailStripe", 0.21, 0.05, loc=(0, 0.58, 0.49), rot=(math.pi * 0.5, 0, 0), mat=m_dark)
    export_wrapped("mob_tanuki.glb")


def build_mob_mushroom():
    clear_scene()
    m_stem = make_mat("ShroomStem", 0xfef9ef, roughness=0.52)
    m_cap = make_mat("ShroomCap", 0x16a34a, roughness=0.45)
    m_spot = make_mat("ShroomGlow", 0x5eead4, roughness=0.2, emission=0x2dd4bf, emission_strength=0.9)
    m_eye = make_mat("ShroomEye", 0x1e1b18, roughness=0.2)

    add_cyl("Stem", 0.30, 0.62, loc=(0, 0, 0.42), mat=m_stem)
    add_sphere("Cap", 0.64, loc=(0, 0, 0.86), scale=(1.15, 1.15, 0.68), mat=m_cap)
    # Glowing spore spots on cap
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_sphere(f"Spot_{i}", 0.115, loc=(math.cos(a) * 0.52, math.sin(a) * 0.52, 0.98), scale=(1.0, 1.0, 0.6), mat=m_spot)
    add_sphere("SpotTop", 0.14, loc=(0, 0, 1.28), scale=(1.0, 1.0, 0.45), mat=m_spot)
    for sx in (-1, 1):
        add_sphere(f"Eye_{sx}", 0.062, loc=(sx * 0.12, -0.29, 0.48), mat=m_eye)
        add_sphere(f"Foot_{sx}", 0.12, loc=(sx * 0.16, -0.04, 0.10), scale=(1.0, 1.35, 0.78), mat=m_stem)
    export_wrapped("mob_mushroom.glb")


def build_mob_fude():
    clear_scene()
    m_cloth = make_mat("GhostWhite", 0xf1f5f9, roughness=0.5, emission=0xe2e8f0, emission_strength=0.25)
    m_bamboo = make_mat("BrushWood", 0xd97706, roughness=0.42)
    m_ink = make_mat("BrushInk", 0x1e1b4b, roughness=0.2, emission=0x38bdf8, emission_strength=0.8)
    m_eye = make_mat("GhostEye", 0xff2a7a, roughness=0.1, emission=0xff2a7a, emission_strength=0.95)

    # Floating ghost scroll robe
    add_cone("GhostCloak", 0.44, 0.18, 0.92, loc=(0, 0, 0.88), mat=m_cloth)
    add_sphere("GhostHead", 0.30, loc=(0, 0, 1.34), mat=m_cloth)
    for sx in (-1, 1):
        add_sphere(f"Eye_{sx}", 0.065, loc=(sx * 0.11, -0.27, 1.36), mat=m_eye)
    # Giant calligraphy brush held diagonally
    add_cyl("BrushShaft", 0.065, 1.15, loc=(0.42, -0.15, 0.98), rot=(0.45, 0.32, 0), mat=m_bamboo)
    add_cone("BrushTip", 0.12, 0.015, 0.36, loc=(0.24, -0.45, 0.48), rot=(2.6, 0.32, 0), mat=m_ink)
    export_wrapped("mob_fude.glb")


def build_mob_golem():
    clear_scene()
    m_stone = make_mat("GolemStone", 0x64748b, roughness=0.78)
    m_dark = make_mat("GolemDark", 0x334155, roughness=0.72)
    m_core = make_mat("GolemCore", 0xffd53d, roughness=0.15, emission=0xffd53d, emission_strength=0.95)
    m_cyan = make_mat("GolemRune", 0x00f0ff, roughness=0.15, emission=0x00f0ff, emission_strength=0.95)

    add_box("Torso", (0.95, 0.68, 0.98), loc=(0, 0, 0.92), bevel=0.06, mat=m_stone)
    add_box("Head", (0.52, 0.48, 0.44), loc=(0, -0.04, 1.62), bevel=0.05, mat=m_dark)
    add_box("Visor", (0.36, 0.12, 0.10), loc=(0, -0.26, 1.64), bevel=0.02, mat=m_cyan)
    add_box("ChestCore", (0.34, 0.16, 0.34), loc=(0, -0.34, 0.98), rot=(0, math.pi * 0.25, 0), bevel=0.03, mat=m_core)
    for sx in (-1, 1):
        add_box(f"Shoulder_{sx}", (0.38, 0.44, 0.42), loc=(sx * 0.68, 0, 1.24), rot=(0, sx * 0.2, 0), bevel=0.05, mat=m_dark)
        add_box(f"Fist_{sx}", (0.34, 0.38, 0.46), loc=(sx * 0.72, -0.18, 0.68), bevel=0.05, mat=m_stone)
        add_box(f"Leg_{sx}", (0.32, 0.38, 0.44), loc=(sx * 0.28, 0, 0.22), bevel=0.04, mat=m_dark)
    export_wrapped("mob_golem.glb")


def build_mob_kitsunebi():
    clear_scene()
    m_white = make_mat("KitsuneWhite", 0xfff8f0, roughness=0.38)
    m_red = make_mat("KitsuneRed", 0xe11d48, roughness=0.35)
    m_fire = make_mat("SpiritFire", 0xff6b00, roughness=0.1, emission=0xff5c00, emission_strength=0.95)
    m_cyan = make_mat("SpiritCore", 0x38bdf8, roughness=0.1, emission=0x00f0ff, emission_strength=0.95)

    add_sphere("FoxHead", 0.36, loc=(0, -0.06, 1.05), scale=(1.08, 1.15, 0.92), mat=m_white)
    add_cone("FoxSnout", 0.18, 0.04, 0.28, loc=(0, -0.44, 0.98), rot=(math.pi * 0.5, 0, 0), mat=m_white)
    for sx in (-1, 1):
        add_cone(f"Ear_{sx}", 0.13, 0.02, 0.34, loc=(sx * 0.22, 0.02, 1.44), rot=(0.12, sx * 0.25, 0), mat=m_white)
        add_cone(f"EarIn_{sx}", 0.08, 0.01, 0.22, loc=(sx * 0.22, -0.04, 1.42), rot=(0.12, sx * 0.25, 0), mat=m_red)
        add_box(f"Eye_{sx}", (0.14, 0.06, 0.05), loc=(sx * 0.15, -0.38, 1.10), rot=(0, sx * 0.25, -sx * 0.2), bevel=0.01, mat=m_cyan)
    # 3 flame tails & orbiting spirit fireballs
    for i, ang in enumerate((-0.65, 0.0, 0.65)):
        add_cone(f"FlameTail_{i}", 0.16, 0.02, 0.65, loc=(math.sin(ang) * 0.36, 0.44, 0.95 + abs(ang) * 0.15),
                 rot=(-0.7, ang * 0.6, 0), mat=m_fire)
        ox = math.cos(i * 2.1) * 0.72
        oy = math.sin(i * 2.1) * 0.55
        add_sphere(f"Orb_{i}", 0.14, loc=(ox, oy, 1.15 + i * 0.12), mat=m_fire if i != 1 else m_cyan)
    export_wrapped("mob_kitsunebi.glb")


def build_mob_oni():
    clear_scene()
    m_red = make_mat("OniCrimson", 0xdc2626, roughness=0.42)
    m_gold = make_mat("OniGold", 0xfbbf24, roughness=0.25, metallic=0.5)
    m_dark = make_mat("OniIron", 0x1e293b, roughness=0.35, metallic=0.55)
    m_cloth = make_mat("TigerCloth", 0xf59e0b, roughness=0.6)
    m_eye = make_mat("OniEye", 0xfef08a, roughness=0.1, emission=0xfde047, emission_strength=0.95)

    add_sphere("Torso", 0.50, loc=(0, 0, 0.78), scale=(1.08, 0.92, 1.05), mat=m_red)
    add_cyl("Loincloth", 0.48, 0.28, loc=(0, 0, 0.46), mat=m_cloth)
    add_sphere("Head", 0.38, loc=(0, -0.06, 1.38), mat=m_red)
    for sx in (-1, 1):
        add_cone(f"Horn_{sx}", 0.085, 0.015, 0.34, loc=(sx * 0.17, -0.08, 1.78), rot=(-0.2, sx * 0.25, 0), mat=m_gold)
        add_sphere(f"Eye_{sx}", 0.075, loc=(sx * 0.15, -0.40, 1.42), mat=m_eye)
        add_cyl(f"Leg_{sx}", 0.15, 0.44, loc=(sx * 0.24, 0, 0.22), mat=m_red)
        add_sphere(f"Arm_{sx}", 0.18, loc=(sx * 0.58, -0.1, 0.88), mat=m_red)
    # Giant spiked iron Kanabo club!
    add_cyl("Kanabo", 0.12, 1.25, loc=(0.74, -0.35, 1.08), rot=(0.45, 0.2, 0), mat=m_dark)
    for k in range(6):
        a = k * math.pi / 3.0
        add_cone(f"Spike_{k}", 0.045, 0.01, 0.12, loc=(0.74 + math.cos(a) * 0.12, -0.46 + math.sin(a) * 0.12, 1.35),
                 rot=(0, math.pi * 0.5, a), mat=m_gold)
    export_wrapped("mob_oni.glb")


def build_mob_tengu():
    clear_scene()
    m_red = make_mat("TenguRed", 0xc81e3a, roughness=0.4)
    m_white = make_mat("TenguWhite", 0xf8fafc, roughness=0.55)
    m_wing = make_mat("TenguWing", 0x1e1b2e, roughness=0.45)
    m_gold = make_mat("TenguGold", 0xffca28, roughness=0.25, metallic=0.55)
    m_eye = make_mat("TenguEye", 0x00f0ff, roughness=0.1, emission=0x00f0ff, emission_strength=0.95)

    add_cone("Robe", 0.58, 0.34, 1.15, loc=(0, 0, 0.72), mat=m_white)
    add_box("Sash", (0.72, 0.58, 0.18), loc=(0, 0, 0.82), bevel=0.03, mat=m_red)
    add_sphere("Head", 0.36, loc=(0, -0.04, 1.48), mat=m_red)
    # Iconic long Tengu nose (-Y = forward!)
    add_cyl("TenguNose", 0.072, 0.44, loc=(0, -0.52, 1.46), rot=(math.pi * 0.5, 0, 0), mat=m_red)
    add_cone("Beard", 0.24, 0.04, 0.34, loc=(0, -0.28, 1.16), rot=(math.pi, 0, 0), mat=m_white)
    # Black Tokin forehead cap
    add_cyl("TokinCap", 0.12, 0.16, loc=(0, -0.14, 1.84), rot=(0.25, 0, 0), mat=m_wing)
    add_torus("TokinBand", 0.13, 0.025, loc=(0, -0.14, 1.78), rot=(0.25, 0, 0), mat=m_gold)
    for sx in (-1, 1):
        add_sphere(f"Eye_{sx}", 0.072, loc=(sx * 0.15, -0.36, 1.54), mat=m_eye)
        # Giant raven wings
        add_box(f"WingA_{sx}", (0.95, 0.08, 0.52), loc=(sx * 0.78, 0.26, 1.28), rot=(0.2, -sx * 0.35, -sx * 0.25), bevel=0.02, mat=m_wing)
        add_box(f"WingB_{sx}", (0.72, 0.07, 0.38), loc=(sx * 1.15, 0.34, 1.02), rot=(0.2, -sx * 0.5, -sx * 0.35), bevel=0.02, mat=m_wing)
    # Tengu Feather Fan (Uchiwa)
    add_sphere("Fan", 0.36, loc=(0.66, -0.35, 0.92), scale=(1.1, 0.15, 1.1), mat=m_red)
    add_cyl("FanHandle", 0.045, 0.45, loc=(0.66, -0.35, 0.52), mat=m_gold)
    export_wrapped("mob_tengu.glb")


# =====================================================================
# 7 DUNGEON & OUTSKIRTS PROPS (Ore, Chest, Pot, Ladder, Herb, Mushroom, Torii)
# =====================================================================

def build_dng_ore():
    clear_scene()
    m_rock = make_mat("OreRock", 0x475569, roughness=0.82)
    m_crys = make_mat("OreCrystal", 0x00f0ff, roughness=0.12, metallic=0.2, emission=0x00f0ff, emission_strength=0.85)
    add_sphere("RockBase", 0.58, loc=(0, 0, 0.36), scale=(1.15, 1.05, 0.78), segs=9, rings=6, mat=m_rock)
    for i, (cx, cy, cz, rx, ry) in enumerate([
        (0.18, -0.15, 0.68, 0.35, -0.25),
        (-0.22, 0.12, 0.62, -0.3, 0.35),
        (0.02, 0.22, 0.58, -0.45, 0.1),
    ]):
        add_cone(f"Shard_{i}", 0.13, 0.015, 0.48, loc=(cx, cy, cz), rot=(rx, ry, 0), verts=6, mat=m_crys)
    export_wrapped("dng_ore.glb")


def build_dng_chest():
    clear_scene()
    m_wood = make_mat("ChestWood", 0x92400e, roughness=0.6)
    m_gold = make_mat("ChestGold", 0xffca28, roughness=0.22, metallic=0.65)
    m_glow = make_mat("ChestLock", 0x00f0ff, roughness=0.1, emission=0x00f0ff, emission_strength=0.95)
    add_box("Base", (0.95, 0.68, 0.52), loc=(0, 0, 0.26), bevel=0.03, mat=m_wood)
    add_cyl("Lid", 0.34, 0.95, loc=(0, 0, 0.52), rot=(0, math.pi * 0.5, 0), mat=m_wood)
    for sx in (-0.36, 0.36):
        add_box(f"Band_{sx}", (0.09, 0.72, 0.56), loc=(sx, 0, 0.28), bevel=0.01, mat=m_gold)
    add_box("LockPlate", (0.20, 0.10, 0.22), loc=(0, -0.35, 0.46), bevel=0.02, mat=m_gold)
    add_sphere("LockGem", 0.065, loc=(0, -0.40, 0.46), mat=m_glow)
    export_wrapped("dng_chest.glb")


def build_dng_pot():
    clear_scene()
    m_clay = make_mat("PotClay", 0xc2410c, roughness=0.58)
    m_rim = make_mat("PotRim", 0xf59e0b, roughness=0.45)
    add_sphere("PotBody", 0.38, loc=(0, 0, 0.38), scale=(1.0, 1.0, 1.18), mat=m_clay)
    add_torus("PotNeck", 0.24, 0.06, loc=(0, 0, 0.78), mat=m_rim)
    export_wrapped("dng_pot.glb")


def build_dng_ladder():
    clear_scene()
    m_stone = make_mat("HatchStone", 0x334155, roughness=0.75)
    m_hole = make_mat("HatchHole", 0x090b18, roughness=0.9)
    m_wood = make_mat("LadderWood", 0xd97706, roughness=0.55)
    m_glow = make_mat("LadderGlow", 0x47ff9c, roughness=0.15, emission=0x47ff9c, emission_strength=0.95)
    add_box("Frame", (1.35, 1.35, 0.12), loc=(0, 0, 0.06), bevel=0.03, mat=m_stone)
    add_box("Hole", (0.98, 0.98, 0.14), loc=(0, 0, 0.065), bevel=0.01, mat=m_hole)
    add_torus("GlowRing", 0.78, 0.035, loc=(0, 0, 0.14), mat=m_glow)
    for sx in (-0.28, 0.28):
        add_cyl(f"Rail_{sx}", 0.045, 0.95, loc=(sx, 0.22, 0.48), rot=(0.22, 0, 0), mat=m_wood)
    for rz in (0.24, 0.48, 0.72):
        add_cyl(f"Rung_{rz}", 0.035, 0.56, loc=(0, 0.22 + (rz - 0.48) * 0.22, rz), rot=(0, math.pi * 0.5, 0), mat=m_wood)
    export_wrapped("dng_ladder.glb")


def build_dng_herb():
    clear_scene()
    m_green = make_mat("HerbGreen", 0x22c55e, roughness=0.45)
    m_light = make_mat("HerbMint", 0x4ade80, roughness=0.45)
    m_dew = make_mat("HerbDew", 0xffd53d, roughness=0.1, emission=0xffd53d, emission_strength=0.9)
    for i in range(6):
        a = (2 * math.pi * i) / 6.0
        add_sphere(f"Leaf_{i}", 0.24, loc=(math.cos(a) * 0.22, math.sin(a) * 0.22, 0.22 + (i % 2) * 0.1),
                   scale=(1.45, 0.55, 0.32), rot=(0.35, 0, a), mat=m_green if i % 2 == 0 else m_light)
    add_sphere("DewOrb", 0.12, loc=(0, 0, 0.44), mat=m_dew)
    export_wrapped("dng_herb.glb")


def build_dng_mushroom():
    clear_scene()
    m_stem = make_mat("FShroomStem", 0xfff8eb, roughness=0.55)
    m_cap = make_mat("FShroomCap", 0xe63946, roughness=0.42)
    m_spot = make_mat("FShroomSpot", 0xfffdf9, roughness=0.4)
    for idx, (mx, my, sc) in enumerate([(0, 0, 1.0), (-0.28, -0.14, 0.68), (0.26, 0.12, 0.76)]):
        add_cyl(f"St_{idx}", 0.11 * sc, 0.34 * sc, loc=(mx, my, 0.17 * sc), mat=m_stem)
        add_sphere(f"Cp_{idx}", 0.26 * sc, loc=(mx, my, 0.36 * sc), scale=(1.1, 1.1, 0.65), mat=m_cap)
        add_sphere(f"Sp_{idx}", 0.06 * sc, loc=(mx + 0.08 * sc, my - 0.12 * sc, 0.44 * sc), mat=m_spot)
    export_wrapped("dng_mushroom.glb")


def build_dng_torii():
    clear_scene()
    m_red = make_mat("ToriiRed", 0xdc2626, roughness=0.4)
    m_black = make_mat("ToriiBlack", 0x18181b, roughness=0.45)
    m_gold = make_mat("ToriiGold", 0xffca28, roughness=0.25, metallic=0.6)
    for sx in (-1.65, 1.65):
        add_cyl(f"Pillar_{sx}", 0.22, 4.2, loc=(sx, 0, 2.1), mat=m_red)
        add_cyl(f"Base_{sx}", 0.30, 0.48, loc=(sx, 0, 0.24), mat=m_black)
    add_box("LowerBeam", (4.3, 0.34, 0.32), loc=(0, 0, 3.35), bevel=0.03, mat=m_red)
    add_box("TopBeam", (5.1, 0.48, 0.38), loc=(0, 0, 4.15), bevel=0.04, mat=m_red)
    add_box("TopCap", (5.4, 0.56, 0.20), loc=(0, 0, 4.38), bevel=0.03, mat=m_black)
    add_box("Plaque", (0.55, 0.42, 0.72), loc=(0, 0, 3.74), bevel=0.03, mat=m_black)
    add_box("PlaqueTrim", (0.40, 0.45, 0.52), loc=(0, 0, 3.74), bevel=0.01, mat=m_gold)
    export_wrapped("dng_torii.glb")


def render_preview():
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 680
    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.color = (0.14, 0.18, 0.26)

    row1 = ["mob_slime.glb", "mob_bat.glb", "mob_tanuki.glb", "mob_mushroom.glb", "mob_fude.glb"]
    row2 = ["mob_golem.glb", "mob_kitsunebi.glb", "mob_oni.glb", "mob_tengu.glb", "dng_chest.glb"]

    for i, fname in enumerate(row1):
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, fname))
        roots = [o for o in bpy.context.selected_objects if o.parent is None]
        for r in roots:
            r.location = ((i - 2) * 2.1, -1.2, 0.0)
            r.rotation_euler = (0, 0, 0.35)

    for i, fname in enumerate(row2):
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, fname))
        roots = [o for o in bpy.context.selected_objects if o.parent is None]
        for r in roots:
            r.location = ((i - 2) * 2.2, 1.5, 0.0)
            r.rotation_euler = (0, 0, 0.25)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 36
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (0.0, -7.8, 4.1)
    direction = Vector((0.0, 0.2, 0.85)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    out_png = os.path.join(PREVIEW_DIR, "rpg_monsters_preview.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print("RENDERED PREVIEW:", out_png)


def main():
    build_mob_slime()
    build_mob_bat()
    build_mob_tanuki()
    build_mob_mushroom()
    build_mob_fude()
    build_mob_golem()
    build_mob_kitsunebi()
    build_mob_oni()
    build_mob_tengu()

    build_dng_ore()
    build_dng_chest()
    build_dng_pot()
    build_dng_ladder()
    build_dng_herb()
    build_dng_mushroom()
    build_dng_torii()

    if "--preview" in sys.argv:
        render_preview()


if __name__ == "__main__":
    main()

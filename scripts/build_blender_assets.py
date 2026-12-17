import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

OUT_DIR = "/Users/ai_tap_tap/workspace/shibuya-kotoba/game/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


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
    # sRGB to linear for Blender Principled BSDF so glTF exports exact vibrant storybook hues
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
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_bevel(obj, width=0.03, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def shade_smooth_safe(obj):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def add_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        add_bevel(obj, width=min(bevel, min(size) * 0.25), segments=2)
    if mat:
        set_mat(obj, mat)
    return obj


def add_cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=20, mat=None, smooth=True, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if smooth:
        shade_smooth_safe(obj)
    if mat:
        set_mat(obj, mat)
    return obj


def add_cone(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=20, mat=None, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if smooth:
        shade_smooth_safe(obj)
    if mat:
        set_mat(obj, mat)
    return obj


def add_sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), segs=18, rings=12, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth_safe(obj)
    if mat:
        set_mat(obj, mat)
    return obj


def add_torus(name, major_r, minor_r, loc=(0, 0, 0), rot=(0, 0, 0), major_seg=24, minor_seg=10, mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r, minor_radius=minor_r,
        major_segments=major_seg, minor_segments=minor_seg,
        location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    shade_smooth_safe(obj)
    if mat:
        set_mat(obj, mat)
    return obj


def export_glb(filename):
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
    sz = os.path.getsize(out_path)
    print(f"EXPORTED {filename}: {sz / 1024:.1f} KB")


# =====================================================================
# 1. GIANT SCULPTURAL RAMEN BOWL WITH NOODLES, NARUTOMAKI, EGG, STEAM
# =====================================================================
def build_ramen_bowl():
    clear_scene()
    m_bowl_out = make_mat("BowlCrimson", 0xc81e1e, roughness=0.28)
    m_bowl_in = make_mat("BowlCream", 0xfff8eb, roughness=0.3)
    m_broth = make_mat("BrothGold", 0xf59e0b, roughness=0.22, emission=0xf59e0b, emission_strength=0.18)
    m_noodle = make_mat("NoodleYellow", 0xfef08a, roughness=0.5, emission=0xfde047, emission_strength=0.15)
    m_egg_w = make_mat("EggWhite", 0xfffdf7, roughness=0.35, emission=0xffffff, emission_strength=0.12)
    m_egg_y = make_mat("EggYolk", 0xff7b00, roughness=0.25)
    m_nori = make_mat("Nori", 0x1b4332, roughness=0.7)
    m_naruto = make_mat("Naruto", 0xffffff, roughness=0.4, emission=0xffffff, emission_strength=0.15)
    m_pink = make_mat("NarutoPink", 0xff2a7a, roughness=0.35)
    m_chop = make_mat("Chopstick", 0xd97706, roughness=0.35)
    m_steam = make_mat("Steam", 0xffffff, roughness=0.9, emission=0xffffff, emission_strength=0.95)
    m_gold = make_mat("GoldRim", 0xffd166, roughness=0.28, metallic=0.45)

    # Foot + sculpted crimson lacquer bowl with double gold bands
    add_cyl("Foot", 0.38, 0.16, (0, 0, 0.08), verts=24, mat=m_bowl_out)
    add_cone("BowlOuter", 0.40, 0.92, 0.70, (0, 0, 0.48), verts=28, mat=m_bowl_out)
    add_torus("GoldBandTop", 0.91, 0.05, (0, 0, 0.82), major_seg=28, mat=m_gold)
    add_torus("GoldBandMid", 0.72, 0.035, (0, 0, 0.52), major_seg=28, mat=m_gold)
    add_cyl("BowlInner", 0.86, 0.14, (0, 0, 0.76), verts=28, mat=m_bowl_in)
    add_cyl("Broth", 0.82, 0.06, (0, 0, 0.80), verts=28, mat=m_broth)

    # Heaped golden wavy noodles clearly visible above rim
    for i in range(8):
        ang = i * 0.8
        add_torus(f"Noodle_{i}", 0.28 + (i % 3) * 0.1, 0.065,
                  (math.cos(ang) * 0.16, math.sin(ang) * 0.14, 0.88 + (i % 2) * 0.06),
                  (0.22 * math.sin(ang), 0.22 * math.cos(ang), ang), major_seg=16, minor_seg=8, mat=m_noodle)

    # Soft-boiled egg half (prominent front-left)
    add_sphere("EggWhite", 0.22, (-0.36, -0.28, 0.94), scale=(1.15, 0.95, 0.5), mat=m_egg_w)
    add_sphere("EggYolk", 0.13, (-0.36, -0.28, 1.00), scale=(1.0, 0.88, 0.52), mat=m_egg_y)

    # Narutomaki fishcake + vivid pink swirl (prominent front-right)
    add_cyl("Naruto", 0.21, 0.07, (0.36, -0.26, 0.96), rot=(0.45, -0.15, 0), verts=18, mat=m_naruto)
    add_torus("NarutoSwirl", 0.10, 0.028, (0.36, -0.28, 0.99), rot=(0.45, -0.15, 0), major_seg=14, minor_seg=6, mat=m_pink)

    # Two crisp Nori seaweed sheets standing proudly in back rim
    add_box("Nori1", (0.36, 0.04, 0.52), (-0.30, 0.58, 1.08), rot=(-0.22, 0, 0.28), mat=m_nori, bevel=0.008)
    add_box("Nori2", (0.36, 0.04, 0.52), (0.06, 0.64, 1.12), rot=(-0.22, 0, -0.12), mat=m_nori, bevel=0.008)

    # Floating chopsticks lifting a waterfall of golden noodles!
    add_cone("Chop1", 0.032, 0.015, 1.45, (0.30, -0.08, 1.62), rot=(0, 1.38, -0.10), verts=10, mat=m_chop)
    add_cone("Chop2", 0.032, 0.015, 1.45, (0.30, -0.18, 1.54), rot=(0, 1.44, -0.16), verts=10, mat=m_chop)
    for k in range(5):
        add_cyl(f"LiftNoodle_{k}", 0.032, 0.68, (-0.12 + k * 0.06, -0.12, 1.24), rot=(0.08, 0.04 * (k - 2), 0), verts=8, mat=m_noodle)

    # Luminous rising steam puffs
    for sx, sy, sz, sr in [(-0.28, -0.05, 1.56, 0.14), (-0.18, 0.08, 1.84, 0.18), (0.28, 0.10, 1.86, 0.15), (0.16, 0.0, 2.14, 0.19)]:
        add_sphere(f"Steam_{sz}", sr, (sx, sy, sz), scale=(1.05, 0.85, 1.15), segs=12, rings=8, mat=m_steam)

    # Tilt entire bowl assembly 20° forward toward street (-Y) while keeping base flush at z=0!
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(0, 0, 0.35))
    pivot = bpy.context.active_object
    for obj in list(bpy.context.scene.objects):
        if obj != pivot:
            obj.parent = pivot
    pivot.rotation_euler = (math.radians(-20), 0, 0)
    pivot.location = (0, 0, 0.20)
    bpy.context.view_layer.update()

    export_glb("prop_ramen_bowl.glb")


# =====================================================================
# 2. NEOCLASSICAL BANK PORTICO (4 FLUTED DORIC COLUMNS + PEDIMENT)
# =====================================================================
def build_bank_columns():
    clear_scene()
    m_stone = make_mat("MarbleCream", 0xf4efe6, roughness=0.5)
    m_stone_dark = make_mat("MarbleTrim", 0xdad2c4, roughness=0.55)
    m_navy = make_mat("BankNavy", 0x1d4ed8, roughness=0.35)
    m_gold = make_mat("BankGold", 0xf59e0b, roughness=0.28, metallic=0.65)

    # Stepped granite plinth
    add_box("PlinthL", (2.1, 1.35, 0.22), (-2.4, 0, 0.11), mat=m_stone_dark, bevel=0.03)
    add_box("PlinthR", (2.1, 1.35, 0.22), (2.4, 0, 0.11), mat=m_stone_dark, bevel=0.03)

    # 4 Fluted Doric columns (2 left, 2 right flanking the grand doorway)
    for i, cx in enumerate([-3.0, -1.75, 1.75, 3.0]):
        add_box(f"ColBase_{i}", (0.64, 0.64, 0.18), (cx, 0, 0.31), mat=m_stone_dark, bevel=0.03)
        add_torus(f"ColTorus_{i}", 0.25, 0.06, (cx, 0, 0.43), major_seg=18, mat=m_stone)
        add_cone(f"ColShaft_{i}", 0.24, 0.20, 3.45, (cx, 0, 2.18), verts=14, mat=m_stone, smooth=False)
        add_torus(f"ColNeck_{i}", 0.21, 0.045, (cx, 0, 3.92), major_seg=18, mat=m_gold)
        add_box(f"ColCap_{i}", (0.66, 0.66, 0.18), (cx, 0, 4.04), mat=m_stone_dark, bevel=0.03)

    # Heavy Classical Entablature & Blue Trust Frieze
    add_box("Architrave", (7.1, 1.32, 0.42), (0, 0, 4.34), mat=m_stone, bevel=0.04)
    add_box("BlueFrieze", (6.7, 1.36, 0.24), (0, 0, 4.34), mat=m_navy, bevel=0.02)
    add_box("Cornice", (7.5, 1.54, 0.18), (0, 0, 4.64), mat=m_stone_dark, bevel=0.03)

    # Sculpted Triangular Classical Pediment via bmesh prism
    mesh = bpy.data.meshes.new("Pediment")
    bm = bmesh.new()
    hw, hd, h = 3.75, 0.76, 1.32
    v1 = bm.verts.new((-hw, -hd, 4.72))
    v2 = bm.verts.new((hw, -hd, 4.72))
    v3 = bm.verts.new((0, -hd, 4.72 + h))
    v4 = bm.verts.new((-hw, hd, 4.72))
    v5 = bm.verts.new((hw, hd, 4.72))
    v6 = bm.verts.new((0, hd, 4.72 + h))
    bm.faces.new((v1, v2, v3))
    bm.faces.new((v6, v5, v4))
    bm.faces.new((v1, v4, v5, v2))
    bm.faces.new((v2, v5, v6, v3))
    bm.faces.new((v3, v6, v4, v1))
    bm.to_mesh(mesh)
    bm.free()
    ped = bpy.data.objects.new("Pediment", mesh)
    bpy.context.collection.objects.link(ped)
    set_mat(ped, m_stone)
    add_bevel(ped, width=0.04, segments=2)

    # Golden Bank Crest Medallion in Pediment Center (front = -Y in Blender -> +Z in Three.js!)
    add_cyl("BankCrest", 0.38, 0.12, (0, -0.78, 5.22), rot=(math.pi / 2, 0, 0), verts=24, mat=m_gold)
    add_torus("BankCrestRing", 0.34, 0.045, (0, -0.83, 5.22), rot=(math.pi / 2, 0, 0), major_seg=24, mat=m_navy)

    export_glb("prop_bank_columns.glb")


# =====================================================================
# 3. JAPANESE BANK ATM KIOSK
# =====================================================================
def build_bank_atm():
    clear_scene()
    m_body = make_mat("AtmBlue", 0x1e40af, roughness=0.35)
    m_white = make_mat("AtmWhite", 0xf8fafc, roughness=0.35)
    m_dark = make_mat("AtmDark", 0x1e293b, roughness=0.4)
    m_screen = make_mat("AtmScreen", 0x38bdf8, roughness=0.15, emission=0x38bdf8, emission_strength=0.9)
    m_green = make_mat("AtmLed", 0x22c55e, roughness=0.2, emission=0x22c55e, emission_strength=1.1)
    m_silver = make_mat("AtmSilver", 0xcbd5e1, roughness=0.3, metallic=0.6)

    # Main ATM kiosk cabinet (facing -Y)
    add_box("CabinetBase", (0.92, 0.72, 1.02), (0, 0, 0.51), mat=m_body, bevel=0.04)
    add_box("UpperHood", (0.94, 0.68, 0.92), (0, 0.04, 1.46), mat=m_white, bevel=0.04)
    # Privacy side wings
    add_box("WingL", (0.08, 0.32, 0.72), (-0.43, -0.34, 1.46), mat=m_body, bevel=0.02)
    add_box("WingR", (0.08, 0.32, 0.72), (0.43, -0.34, 1.46), mat=m_body, bevel=0.02)
    # Glowing ATM header lightbox
    add_box("Header", (0.96, 0.72, 0.28), (0, 0.02, 2.04), mat=m_body, bevel=0.03)
    add_box("HeaderGlow", (0.76, 0.06, 0.16), (0, -0.34, 2.04), mat=m_green, bevel=0.01)
    # Tilted touchscreen & keypad shelf
    add_box("ScreenFrame", (0.64, 0.08, 0.44), (0, -0.29, 1.48), rot=(0.2, 0, 0), mat=m_dark, bevel=0.015)
    add_box("ScreenGlow", (0.56, 0.04, 0.36), (0, -0.32, 1.48), rot=(0.2, 0, 0), mat=m_screen, bevel=0.008)
    add_box("Shelf", (0.86, 0.26, 0.08), (0, -0.4, 1.02), mat=m_silver, bevel=0.015)
    add_box("Keypad", (0.28, 0.16, 0.04), (-0.18, -0.41, 1.07), rot=(0.22, 0, 0), mat=m_dark, bevel=0.008)
    add_box("CardSlot", (0.18, 0.06, 0.06), (0.24, -0.34, 1.2), mat=m_green, bevel=0.008)
    add_box("CashTray", (0.42, 0.1, 0.12), (0, -0.36, 0.82), mat=m_dark, bevel=0.015)

    export_glb("prop_bank_atm.glb")


# =====================================================================
# 4. BANK VAULT DOOR (INTERIOR HERO PROP)
# =====================================================================
def build_bank_vault():
    clear_scene()
    m_steel = make_mat("VaultSteel", 0x64748b, roughness=0.32, metallic=0.75)
    m_dark = make_mat("VaultDark", 0x334155, roughness=0.45, metallic=0.6)
    m_chrome = make_mat("VaultChrome", 0xe2e8f0, roughness=0.18, metallic=0.9)
    m_gold = make_mat("VaultGold", 0xf59e0b, roughness=0.25, metallic=0.8)

    add_box("Frame", (2.6, 0.45, 2.6), (0, 0, 1.3), mat=m_dark, bevel=0.06)
    add_cyl("DoorOuter", 1.08, 0.32, (0, -0.2, 1.3), rot=(math.pi / 2, 0, 0), verts=28, mat=m_steel, bevel=0.04)
    add_torus("DoorTrim", 0.96, 0.07, (0, -0.34, 1.3), rot=(math.pi / 2, 0, 0), major_seg=28, mat=m_gold)
    add_cyl("Hub", 0.22, 0.22, (0, -0.42, 1.3), rot=(math.pi / 2, 0, 0), verts=18, mat=m_chrome)
    add_torus("Wheel", 0.56, 0.05, (0, -0.48, 1.3), rot=(math.pi / 2, 0, 0), major_seg=24, mat=m_chrome)
    for i in range(6):
        ang = i * (math.pi / 3)
        add_cyl(f"Spoke_{i}", 0.032, 0.54, (math.cos(ang) * 0.28, -0.48, 1.3 + math.sin(ang) * 0.28),
                rot=(0, math.pi / 2 - ang, 0), verts=10, mat=m_chrome)
    # Hinges on right side
    add_box("Hinge1", (0.28, 0.28, 0.34), (1.06, -0.26, 1.85), mat=m_gold, bevel=0.03)
    add_box("Hinge2", (0.28, 0.28, 0.34), (1.06, -0.26, 0.75), mat=m_gold, bevel=0.03)

    export_glb("prop_bank_vault.glb")


# =====================================================================
# 5. PHARMACY GLOWING GREEN CROSS + GIANT 3D CAPSULE SCULPTURE
# =====================================================================
def build_pharmacy_cross():
    clear_scene()
    m_white = make_mat("PharmWhite", 0xffffff, roughness=0.22, emission=0xffffff, emission_strength=0.18)
    m_green = make_mat("PharmGreen", 0x16a34a, roughness=0.22, emission=0x22c55e, emission_strength=0.95)
    m_red = make_mat("PillRed", 0xef4444, roughness=0.22)
    m_mint = make_mat("PharmMint", 0x16a34a, roughness=0.35)

    # Framed Emerald Medical Cross Sign (Left, generous separation from pill!)
    add_box("CrossBack", (1.36, 0.24, 1.36), (-0.95, 0, 0.82), mat=m_white, bevel=0.09)
    add_box("CrossV", (0.36, 0.34, 0.98), (-0.95, -0.04, 0.82), mat=m_green, bevel=0.04)
    add_box("CrossH", (0.98, 0.34, 0.36), (-0.95, -0.04, 0.82), mat=m_green, bevel=0.04)

    # Giant Tilted 3D Red-and-White Medicine Capsule Sculpture (Right, zero clipping!)
    rot_cap = (0.0, -0.52, 0.0)
    add_cyl("CapRedCyl", 0.30, 0.42, (1.16, 0, 1.00), rot=rot_cap, verts=22, mat=m_red)
    add_sphere("CapRedTop", 0.30, (1.26, 0, 1.18), segs=22, rings=14, mat=m_red)
    add_cyl("CapWhiteCyl", 0.295, 0.42, (0.96, 0, 0.64), rot=rot_cap, verts=22, mat=m_white)
    add_sphere("CapWhiteBot", 0.295, (0.86, 0, 0.46), segs=22, rings=14, mat=m_white)
    # Crisp emerald plinth bar connecting both cleanly
    add_box("BaseBar", (3.25, 0.48, 0.16), (0.05, 0, 0.08), mat=m_mint, bevel=0.03)

    export_glb("prop_pharmacy_cross.glb")


# =====================================================================
# 6. PHARMACY APOTHECARY MEDICINE SHELF (INTERIOR)
# =====================================================================
def build_pharmacy_shelf():
    clear_scene()
    m_white = make_mat("ShelfWhite", 0xf8fafc, roughness=0.35)
    m_mint = make_mat("ShelfMint", 0x34d399, roughness=0.35)
    m_cols = [
        make_mat("MedAmber", 0xf59e0b, roughness=0.25),
        make_mat("MedBlue", 0x38bdf8, roughness=0.25),
        make_mat("MedPink", 0xf472b6, roughness=0.25),
        make_mat("MedGreen", 0x22c55e, roughness=0.25)
    ]
    m_cap = make_mat("MedCap", 0xffffff, roughness=0.3)

    add_box("Back", (2.4, 0.1, 2.3), (0, 0.25, 1.15), mat=m_white, bevel=0.02)
    add_box("SideL", (0.12, 0.52, 2.3), (-1.16, 0, 1.15), mat=m_white, bevel=0.02)
    add_box("SideR", (0.12, 0.52, 2.3), (1.16, 0, 1.15), mat=m_white, bevel=0.02)
    add_box("TopSign", (2.44, 0.56, 0.22), (0, 0, 2.32), mat=m_mint, bevel=0.03)
    for sy in [0.1, 0.72, 1.32, 1.92]:
        add_box(f"Plank_{sy}", (2.32, 0.48, 0.08), (0, 0, sy), mat=m_white, bevel=0.015)

    for row_i, sy in enumerate([0.76, 1.36, 1.96]):
        for col_i in range(6):
            bx = -0.88 + col_i * 0.35
            mat_b = m_cols[(row_i + col_i) % len(m_cols)]
            if (row_i + col_i) % 2 == 0:
                add_cyl(f"Bot_{row_i}_{col_i}", 0.085, 0.28, (bx, -0.05, sy + 0.14), verts=12, mat=mat_b)
                add_cyl(f"Cap_{row_i}_{col_i}", 0.06, 0.07, (bx, -0.05, sy + 0.31), verts=12, mat=m_cap)
            else:
                add_box(f"Box_{row_i}_{col_i}", (0.22, 0.16, 0.26), (bx, -0.05, sy + 0.13), mat=mat_b, bevel=0.015)

    export_glb("prop_pharmacy_shelf.glb")


# =====================================================================
# 7. AUTHENTIC 3D ROTATING BARBER POLE (サインポール) + SCISSORS EMBLEM
# =====================================================================
def build_salon_barberpole():
    clear_scene()
    m_chrome = make_mat("Chrome", 0xe2e8f0, roughness=0.15, metallic=0.88)
    m_white = make_mat("PoleWhite", 0xffffff, roughness=0.2, emission=0xfffbeb, emission_strength=0.4)
    m_red = make_mat("PoleRed", 0xe63946, roughness=0.22, emission=0xe63946, emission_strength=0.35)
    m_blue = make_mat("PoleBlue", 0x2563eb, roughness=0.22, emission=0x2563eb, emission_strength=0.35)

    # Pedestal & Chrome Endcaps
    add_cyl("Stand", 0.22, 0.1, (0, 0, 0.05), verts=20, mat=m_chrome)
    add_cyl("Pillar", 0.09, 0.55, (0, 0, 0.35), verts=16, mat=m_chrome)
    add_sphere("BotCap", 0.20, (0, 0, 0.72), scale=(1, 1, 0.7), mat=m_chrome)
    add_cyl("CoreWhite", 0.165, 1.32, (0, 0, 1.42), verts=22, mat=m_white)
    add_sphere("TopCap", 0.20, (0, 0, 2.12), scale=(1, 1, 0.75), mat=m_chrome)
    add_sphere("Finial", 0.08, (0, 0, 2.31), mat=m_chrome)

    # True 3D helical spiral red & blue bands wrapped around the white core (optimized low-poly!)
    steps = 22
    for i in range(steps):
        t = i / steps
        z = 0.80 + t * 1.24
        ang_r = t * math.pi * 4.0
        ang_b = ang_r + math.pi
        for name_p, ang, mat in [("Red", ang_r, m_red), ("Blue", ang_b, m_blue)]:
            x = math.cos(ang) * 0.162
            y = math.sin(ang) * 0.162
            add_box(f"{name_p}_{i}", (0.042, 0.14, 0.12), (x, y, z), rot=(0.45, 0, ang), mat=mat, bevel=0.0)

    export_glb("prop_salon_barberpole.glb")


# =====================================================================
# 7B. GIANT GOLDEN HAIR SALON SCISSORS & COMB ROOF EMBLEM
# =====================================================================
def build_salon_scissors():
    clear_scene()
    m_gold = make_mat("ScissorGold", 0xfbbf24, roughness=0.22, metallic=0.75, emission=0xf59e0b, emission_strength=0.18)
    m_pink = make_mat("ScissorPink", 0xec4899, roughness=0.3, emission=0xf472b6, emission_strength=0.22)
    m_chrome = make_mat("BladeSilver", 0xf8fafc, roughness=0.18, metallic=0.82, emission=0xe2e8f0, emission_strength=0.15)

    # Pedestal bar
    add_box("Base", (2.2, 0.36, 0.16), (0, 0, 0.08), mat=m_pink, bevel=0.03)
    # Twin crossed polished steel scissor blades
    add_box("Blade1", (1.65, 0.08, 0.18), (0.15, -0.02, 0.88), rot=(0, 0.42, 0), mat=m_chrome, bevel=0.02)
    add_box("Blade2", (1.65, 0.08, 0.18), (0.15, 0.05, 0.88), rot=(0, -0.42, 0), mat=m_chrome, bevel=0.02)
    # Center golden pivot screw
    add_cyl("Pivot", 0.11, 0.18, (0.05, 0.02, 0.88), rot=(math.pi / 2, 0, 0), verts=16, mat=m_gold)
    # Twin golden finger loops on left
    add_torus("Loop1", 0.24, 0.055, (-0.72, -0.02, 1.24), rot=(math.pi / 2, 0, 0), major_seg=20, mat=m_gold)
    add_torus("Loop2", 0.24, 0.055, (-0.72, 0.05, 0.52), rot=(math.pi / 2, 0, 0), major_seg=20, mat=m_gold)

    export_glb("prop_salon_scissors.glb")


# =====================================================================
# 8. SALON STYLING CHAIR + HOLLYWOOD LIGHTED VANITY MIRROR (INTERIOR)
# =====================================================================
def build_salon_chair():
    clear_scene()
    m_chrome = make_mat("Chrome", 0xe2e8f0, roughness=0.18, metallic=0.85)
    m_pink = make_mat("SalonPink", 0xf472b6, roughness=0.4)
    m_cream = make_mat("VanityWhite", 0xfff8eb, roughness=0.35)
    m_mirror = make_mat("Mirror", 0xbae6fd, roughness=0.08, metallic=0.65)
    m_bulb = make_mat("BulbWarm", 0xfff3b0, roughness=0.1, emission=0xffd166, emission_strength=1.4)

    # Hydraulic styling chair (front)
    add_cyl("ChairBase", 0.38, 0.07, (0, -0.55, 0.035), verts=20, mat=m_chrome)
    add_cyl("ChairPost", 0.07, 0.44, (0, -0.55, 0.28), verts=14, mat=m_chrome)
    add_box("Seat", (0.68, 0.62, 0.16), (0, -0.55, 0.56), mat=m_pink, bevel=0.05)
    add_box("Backrest", (0.68, 0.16, 0.68), (0, -0.82, 0.92), rot=(-0.12, 0, 0), mat=m_pink, bevel=0.05)
    add_box("ArmL", (0.09, 0.54, 0.12), (-0.36, -0.56, 0.74), mat=m_chrome, bevel=0.025)
    add_box("ArmR", (0.09, 0.54, 0.12), (0.36, -0.56, 0.74), mat=m_chrome, bevel=0.025)

    # Vanity counter & Hollywood lighted mirror (behind)
    add_box("Counter", (1.35, 0.55, 0.85), (0, 0.45, 0.425), mat=m_cream, bevel=0.03)
    add_box("MirrorFrame", (1.16, 0.12, 1.38), (0, 0.66, 1.56), mat=m_cream, bevel=0.04)
    add_box("MirrorGlass", (0.94, 0.06, 1.16), (0, 0.60, 1.56), mat=m_mirror, bevel=0.01)
    for bx in [-0.52, 0.52]:
        for bz in [1.08, 1.32, 1.56, 1.80, 2.04]:
            add_sphere(f"Bulb_{bx}_{bz}", 0.045, (bx, 0.58, bz), segs=10, rings=8, mat=m_bulb)

    export_glb("prop_salon_chair.glb")


# =====================================================================
# 9. CINEMA HERO MARQUEE SCULPTURE (3D CLAPPERBOARD + GOLDEN FILM REEL)
# =====================================================================
def build_cinema_marquee():
    clear_scene()
    m_black = make_mat("SlateBlack", 0x18181b, roughness=0.45)
    m_white = make_mat("SlateWhite", 0xffffff, roughness=0.35)
    m_gold = make_mat("CinemaGold", 0xf59e0b, roughness=0.25, metallic=0.75)
    m_red = make_mat("CinemaRed", 0xe11d48, roughness=0.3)
    m_bulb = make_mat("MarqueeBulb", 0xfff3b0, roughness=0.1, emission=0xffd166, emission_strength=1.5)

    # Red Marquee Base Plinth with Chasing Bulbs
    add_box("MarqueeBar", (2.8, 0.48, 0.34), (0, 0, 0.17), mat=m_red, bevel=0.04)
    for i in range(9):
        add_sphere(f"MBulb_{i}", 0.055, (-1.2 + i * 0.3, -0.25, 0.17), segs=10, rings=8, mat=m_bulb)

    # Giant Tilted 3D Movie Clapperboard (Left)
    add_box("SlateBody", (1.28, 0.14, 0.96), (-0.52, 0, 0.84), rot=(0, -0.1, 0.08), mat=m_black, bevel=0.03)
    add_box("SlateStripe1", (1.16, 0.16, 0.08), (-0.52, -0.01, 0.94), rot=(0, -0.1, 0.08), mat=m_white, bevel=0.01)
    add_box("SlateStripe2", (1.16, 0.16, 0.08), (-0.52, -0.01, 0.72), rot=(0, -0.1, 0.08), mat=m_white, bevel=0.01)
    # Hinged Clapper Stick Open at Angle!
    add_box("ClapperTop", (1.30, 0.16, 0.22), (-0.42, 0, 1.54), rot=(0, 0.24, 0.08), mat=m_black, bevel=0.02)
    for s in range(4):
        add_box(f"CS_{s}", (0.14, 0.18, 0.22), (-0.86 + s * 0.32, -0.01, 1.44 + s * 0.075), rot=(0, 0.24, 0.08), mat=m_white, bevel=0.01)

    # Giant 3D Golden Film Reel (Right)
    add_cyl("ReelBack", 0.62, 0.06, (0.78, 0.12, 0.96), rot=(math.pi / 2, 0, 0), verts=26, mat=m_gold)
    add_cyl("ReelFilm", 0.50, 0.22, (0.78, 0.0, 0.96), rot=(math.pi / 2, 0, 0), verts=24, mat=m_black)
    add_torus("ReelFrontRim", 0.58, 0.055, (0.78, -0.12, 0.96), rot=(math.pi / 2, 0, 0), major_seg=26, mat=m_gold)
    add_cyl("ReelHub", 0.16, 0.28, (0.78, 0.0, 0.96), rot=(math.pi / 2, 0, 0), verts=16, mat=m_gold)
    for i in range(5):
        a = i * (2 * math.pi / 5)
        add_box(f"RSpoke_{i}", (0.12, 0.05, 0.52), (0.78 + math.cos(a) * 0.28, -0.12, 0.96 + math.sin(a) * 0.28),
                rot=(0, math.pi / 2 - a, 0), mat=m_gold, bevel=0.01)

    export_glb("prop_cinema_marquee.glb")


# =====================================================================
# 10. VINTAGE CINEMA POPCORN CART (INTERIOR)
# =====================================================================
def build_popcorn_cart():
    clear_scene()
    m_red = make_mat("PopRed", 0xdc2626, roughness=0.3)
    m_gold = make_mat("PopGold", 0xf59e0b, roughness=0.25, metallic=0.65)
    m_glass = make_mat("PopGlass", 0xfff8dc, roughness=0.1)
    m_corn = make_mat("PopCorn", 0xfde047, roughness=0.6)
    m_dark = make_mat("PopWheel", 0x1e293b, roughness=0.45)

    # Lower Red Cart Cabinet + Wheels
    add_box("CartBody", (1.05, 0.72, 0.88), (0, 0, 0.62), mat=m_red, bevel=0.04)
    add_torus("WheelL", 0.24, 0.045, (-0.58, 0, 0.24), rot=(0, math.pi / 2, 0), major_seg=20, mat=m_gold)
    add_torus("WheelR", 0.24, 0.045, (0.58, 0, 0.24), rot=(0, math.pi / 2, 0), major_seg=20, mat=m_gold)
    # Upper Glass Popping Chamber (4 corner gold posts + popcorn pile!)
    for cx in [-0.46, 0.46]:
        for cy in [-0.30, 0.30]:
            add_cyl(f"Post_{cx}_{cy}", 0.035, 0.92, (cx, cy, 1.52), verts=10, mat=m_gold)
    add_box("PopRoof", (1.16, 0.82, 0.26), (0, 0, 2.08), mat=m_red, bevel=0.06)
    add_box("GoldTrim", (1.20, 0.86, 0.08), (0, 0, 1.96), mat=m_gold, bevel=0.02)
    # Hanging silver kettle
    add_cyl("Kettle", 0.18, 0.22, (0, 0, 1.66), verts=16, mat=m_dark)
    # Overflowing golden popcorn mound!
    for i in range(16):
        ang = i * 0.75
        r = 0.08 + (i % 4) * 0.08
        add_sphere(f"Corn_{i}", 0.11 + (i % 2) * 0.03,
                   (math.cos(ang) * r, math.sin(ang) * r * 0.7, 1.15 + (i % 3) * 0.08),
                   segs=10, rings=8, mat=m_corn)

    export_glb("prop_popcorn_cart.glb")


# =====================================================================
# 11. GIANT STEAMING SPECIALTY COFFEE CUP SCULPTURE
# =====================================================================
def build_cafe_cup():
    clear_scene()
    m_cup = make_mat("Porcelain", 0xfffbeb, roughness=0.22, emission=0xfffbeb, emission_strength=0.25)
    m_saucer = make_mat("Terracotta", 0xd97706, roughness=0.3)
    m_trim = make_mat("CupGold", 0xf59e0b, roughness=0.25, metallic=0.55)
    m_coffee = make_mat("Espresso", 0x5c3a21, roughness=0.25)
    m_foam = make_mat("LatteFoam", 0xffffff, roughness=0.4, emission=0xfffbeb, emission_strength=0.3)
    m_steam = make_mat("Steam", 0xffffff, roughness=0.9, emission=0xffffff, emission_strength=0.95)

    # Warm Terracotta Saucer + Gold Rim (pops against white signage!)
    add_cone("Saucer", 0.58, 0.94, 0.16, (0, 0, 0.08), verts=28, mat=m_saucer)
    add_torus("SaucerRim", 0.92, 0.036, (0, 0, 0.16), major_seg=28, mat=m_trim)
    # Bright Ivory Porcelain Cup Body + Gold Band
    add_cone("CupBody", 0.46, 0.66, 0.86, (0, 0, 0.56), verts=28, mat=m_cup)
    add_torus("CupRim", 0.65, 0.045, (0, 0, 0.99), major_seg=28, mat=m_trim)
    add_torus("CupMidBand", 0.56, 0.028, (0, 0, 0.56), major_seg=28, mat=m_saucer)
    # Prominent Sculpted D-Handle on right
    add_torus("Handle", 0.27, 0.068, (0.68, 0, 0.58), rot=(math.pi / 2, 0, 0), major_seg=20, minor_seg=10, mat=m_saucer)
    # Rich Espresso & Cream Latte-Art Heart
    add_cyl("Coffee", 0.60, 0.05, (0, 0, 0.94), verts=24, mat=m_coffee)
    add_sphere("HeartL", 0.16, (-0.10, -0.05, 0.97), scale=(1, 1, 0.25), mat=m_foam)
    add_sphere("HeartR", 0.16, (0.10, -0.05, 0.97), scale=(1, 1, 0.25), mat=m_foam)
    add_sphere("HeartTip", 0.17, (0, 0.09, 0.97), scale=(0.8, 1.15, 0.25), mat=m_foam)
    # Big Luminous Rising Steam Curls!
    for sx, sy, sz, sr in [(-0.22, -0.04, 1.30, 0.13), (-0.10, 0.04, 1.58, 0.16), (0.20, -0.04, 1.46, 0.14), (0.08, 0.02, 1.88, 0.18)]:
        add_sphere(f"CSteam_{sz}", sr, (sx, sy, sz), scale=(0.95, 0.9, 1.2), segs=12, rings=8, mat=m_steam)

    # Slight 16° tilt forward toward street while keeping saucer base flush at z=0!
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(0, 0, 0.30))
    pivot = bpy.context.active_object
    for obj in list(bpy.context.scene.objects):
        if obj != pivot:
            obj.parent = pivot
    pivot.rotation_euler = (math.radians(-16), 0, 0)
    pivot.location = (0, 0, 0.16)
    bpy.context.view_layer.update()

    export_glb("prop_cafe_cup.glb")


# =====================================================================
# 12. CHROME & COPPER CAFE ESPRESSO MACHINE (INTERIOR)
# =====================================================================
def build_espresso_machine():
    clear_scene()
    m_chrome = make_mat("EspChrome", 0xe2e8f0, roughness=0.16, metallic=0.88)
    m_copper = make_mat("EspCopper", 0xb45309, roughness=0.25, metallic=0.78)
    m_dark = make_mat("EspDark", 0x1e293b, roughness=0.45)
    m_cup = make_mat("EspCup", 0xfffdf7, roughness=0.22)

    add_box("DripTray", (1.28, 0.72, 0.14), (0, 0, 0.07), mat=m_dark, bevel=0.02)
    add_box("MainBody", (1.24, 0.56, 0.72), (0, 0.08, 0.48), mat=m_copper, bevel=0.04)
    add_box("FrontFace", (1.16, 0.08, 0.42), (0, -0.21, 0.62), mat=m_chrome, bevel=0.02)
    # Twin Portafilter Group Heads
    for gx in [-0.32, 0.32]:
        add_cyl(f"Group_{gx}", 0.11, 0.14, (gx, -0.28, 0.54), verts=16, mat=m_chrome)
        add_cyl(f"Handle_{gx}", 0.032, 0.28, (gx, -0.44, 0.50), rot=(math.pi / 2, 0, 0), verts=10, mat=m_dark)
        add_cyl(f"Cup_{gx}", 0.075, 0.14, (gx, -0.26, 0.21), verts=14, mat=m_cup)
    # Stacked porcelain cups on top warmer
    for i, cx in enumerate([-0.36, -0.12, 0.12, 0.36]):
        add_cyl(f"TopCup_{i}", 0.085, 0.14, (cx, 0.08, 0.91), verts=14, mat=m_cup)

    export_glb("prop_espresso_machine.glb")


# =====================================================================
# 13. TRADITIONAL JAPANESE CURVED TILED ROOF EAVE (瓦屋根)
# =====================================================================
def build_ryokan_roof():
    clear_scene()
    m_tile = make_mat("KawaraTile", 0x334155, roughness=0.48)
    m_tile_hi = make_mat("KawaraRidge", 0x1e293b, roughness=0.42)
    m_wood = make_mat("CedarWood", 0x7f5539, roughness=0.65)
    m_plaster = make_mat("WhitePlaster", 0xfffdf7, roughness=0.6)

    # Sloped eave deck (width 7.6m, depth 2.2m, gently angled toward -Y street)
    add_box("RoofDeck", (7.6, 2.1, 0.18), (0, -0.35, 0.52), rot=(0.34, 0, 0), mat=m_tile, bevel=0.03)
    # Warm cedar rafters underneath
    for i in range(9):
        rx = -3.4 + i * 0.85
        add_box(f"Rafter_{i}", (0.14, 2.0, 0.16), (rx, -0.32, 0.34), rot=(0.34, 0, 0), mat=m_wood, bevel=0.02)
    # Ribbed semicircular Kawara roof tiles across the whole width!
    for i in range(19):
        tx = -3.6 + i * 0.4
        add_cyl(f"TileRib_{i}", 0.065, 2.14, (tx, -0.36, 0.64), rot=(math.pi / 2 + 0.34, 0, 0), verts=10, mat=m_tile_hi)
        add_cyl(f"TileCap_{i}", 0.075, 0.08, (tx, -1.38, 0.28), rot=(math.pi / 2 + 0.34, 0, 0), verts=10, mat=m_plaster)
    # Heavy top ridge beam (O-mune) with decorative end tiles (Onigawara)
    add_box("RidgeBeam", (7.9, 0.34, 0.32), (0, 0.62, 1.02), mat=m_tile_hi, bevel=0.04)
    add_box("OniL", (0.24, 0.42, 0.48), (-3.95, 0.62, 1.12), mat=m_plaster, bevel=0.04)
    add_box("OniR", (0.24, 0.42, 0.48), (3.95, 0.62, 1.12), mat=m_plaster, bevel=0.04)

    export_glb("prop_ryokan_roof.glb")


# =====================================================================
# 14. TRADITIONAL JAPANESE STONE TORO LANTERN (石灯籠)
# =====================================================================
def build_stone_lantern():
    clear_scene()
    m_stone = make_mat("ToroStone", 0xd6d3d1, roughness=0.78)
    m_moss = make_mat("ToroDark", 0xa8a29e, roughness=0.82)
    m_glow = make_mat("ToroGlow", 0xffd166, roughness=0.2, emission=0xffb703, emission_strength=1.5)

    add_cyl("BaseHex", 0.44, 0.22, (0, 0, 0.11), verts=6, mat=m_moss, smooth=False)
    add_cyl("Pillar", 0.16, 0.92, (0, 0, 0.66), verts=12, mat=m_stone)
    add_cone("Platform", 0.22, 0.42, 0.20, (0, 0, 1.20), verts=6, mat=m_moss, smooth=False)
    # Glowing lantern firebox + 6 corner stone struts
    add_cyl("FireboxGlow", 0.22, 0.38, (0, 0, 1.48), verts=6, mat=m_glow, smooth=False)
    for i in range(6):
        a = i * (math.pi / 3)
        add_box(f"Strut_{i}", (0.06, 0.06, 0.42), (math.cos(a) * 0.25, math.sin(a) * 0.25, 1.48), mat=m_stone, bevel=0.01)
    # Curved Hexagonal Pagoda Roof + Lotus Bud Finial
    add_cone("Roof", 0.58, 0.14, 0.36, (0, 0, 1.86), verts=6, mat=m_stone, smooth=False)
    add_sphere("Finial", 0.12, (0, 0, 2.12), scale=(1, 1, 1.35), mat=m_moss)

    export_glb("prop_stone_lantern.glb")


# =====================================================================
# 15. GOLDEN BRASS HOTEL BELLBOY LUGGAGE TROLLEY
# =====================================================================
def build_hotel_trolley():
    clear_scene()
    m_brass = make_mat("HotelBrass", 0xf59e0b, roughness=0.2, metallic=0.88)
    m_carpet = make_mat("HotelCarpet", 0x9f1239, roughness=0.75)
    m_case1 = make_mat("SuitcaseBrown", 0x78350f, roughness=0.45)
    m_case2 = make_mat("SuitcaseCream", 0xfde68a, roughness=0.4)
    m_case3 = make_mat("SuitcaseNavy", 0x1e3a8a, roughness=0.42)
    m_dark = make_mat("WheelDark", 0x1e293b, roughness=0.5)

    # Red-carpeted base + 4 caster wheels
    add_box("BaseFrame", (1.36, 0.86, 0.12), (0, 0, 0.18), mat=m_brass, bevel=0.03)
    add_box("RedDeck", (1.28, 0.78, 0.06), (0, 0, 0.25), mat=m_carpet, bevel=0.01)
    for wx in [-0.52, 0.52]:
        for wy in [-0.30, 0.30]:
            add_cyl(f"W_{wx}_{wy}", 0.09, 0.05, (wx, wy, 0.09), rot=(math.pi / 2, 0, 0), verts=14, mat=m_dark)
    # Tall Brass Tubular Birdcage Arch + Top Finial
    for sx in [-0.60, 0.60]:
        add_cyl(f"Tube_{sx}", 0.036, 1.65, (sx, 0, 1.05), verts=12, mat=m_brass)
    add_torus("TopArch", 0.60, 0.038, (0, 0, 1.85), rot=(math.pi / 2, 0, 0), major_seg=24, mat=m_brass)
    add_sphere("TopFinial", 0.09, (0, 0, 2.50), mat=m_brass)

    # 3 Stacked Vintage Suitcases with Brass Clasps!
    add_box("Case1", (0.86, 0.56, 0.36), (-0.06, 0, 0.46), rot=(0, 0, 0.06), mat=m_case1, bevel=0.04)
    add_box("Case2", (0.68, 0.46, 0.30), (0.04, 0.02, 0.79), rot=(0, 0, -0.14), mat=m_case2, bevel=0.04)
    add_box("Case3", (0.52, 0.38, 0.24), (-0.02, -0.02, 1.06), rot=(0, 0, 0.18), mat=m_case3, bevel=0.03)
    add_box("Clasp1", (0.14, 0.60, 0.08), (-0.06, 0, 0.54), rot=(0, 0, 0.06), mat=m_brass, bevel=0.01)

    export_glb("prop_hotel_trolley.glb")


# =====================================================================
# 16. GIANT 3D DSLR CAMERA SCULPTURE (BIC CAMERA ELECTRONICS)
# =====================================================================
def build_bic_camera():
    clear_scene()
    m_body = make_mat("CamCobalt", 0x334155, roughness=0.35)
    m_silver = make_mat("CamSilver", 0xf1f5f9, roughness=0.22, metallic=0.65, emission=0xe2e8f0, emission_strength=0.22)
    m_red = make_mat("CanonRed", 0xef4444, roughness=0.22, emission=0xef4444, emission_strength=0.25)
    m_glass = make_mat("LensGlass", 0x0ea5e9, roughness=0.08, metallic=0.3, emission=0x38bdf8, emission_strength=0.95)
    m_gold = make_mat("CamFlash", 0xfef08a, roughness=0.15, emission=0xfde047, emission_strength=1.2)

    # High-contrast Two-Tone Retro-Pro Silver & Slate DSLR Body!
    add_box("Body", (1.92, 0.78, 0.96), (0, 0.1, 0.48), mat=m_body, bevel=0.08)
    add_box("TopSilver", (1.94, 0.80, 0.34), (0, 0.1, 1.10), mat=m_silver, bevel=0.06)
    add_box("Prism", (0.78, 0.68, 0.42), (0, 0.06, 1.44), mat=m_silver, bevel=0.06)
    add_box("Flash", (0.42, 0.08, 0.22), (0, -0.28, 1.46), mat=m_gold, bevel=0.02)
    add_cyl("Dial", 0.15, 0.14, (0.62, 0.08, 1.32), verts=16, mat=m_body)
    add_cyl("Shutter", 0.11, 0.10, (-0.60, -0.1, 1.30), verts=14, mat=m_red)

    # Multi-tiered Telescoping Chrome & Red-Ring Zoom Lens (facing -Y -> +Z!)
    add_cyl("LensRing1", 0.54, 0.34, (0, -0.36, 0.62), rot=(math.pi / 2, 0, 0), verts=28, mat=m_silver, bevel=0.03)
    add_torus("LensRedRing", 0.53, 0.045, (0, -0.52, 0.62), rot=(math.pi / 2, 0, 0), major_seg=28, mat=m_red)
    add_cyl("LensRing2", 0.46, 0.34, (0, -0.68, 0.62), rot=(math.pi / 2, 0, 0), verts=28, mat=m_body, bevel=0.02)
    add_torus("LensFrontChrome", 0.46, 0.035, (0, -0.84, 0.62), rot=(math.pi / 2, 0, 0), major_seg=28, mat=m_silver)
    add_sphere("LensOptic", 0.39, (0, -0.82, 0.62), scale=(1, 0.35, 1), segs=24, rings=12, mat=m_glass)

    export_glb("prop_bic_camera.glb")


# =====================================================================
# 17. BOUTIQUE FASHION MANNEQUIN + LUXURY SHOPPING BAGS (109 / SEIBU)
# =====================================================================
def build_fashion_mannequin():
    clear_scene()
    m_wood = make_mat("ManWood", 0x9c6644, roughness=0.5)
    m_cream = make_mat("ManLinen", 0xfef3c7, roughness=0.6)
    m_dress = make_mat("DressPink", 0xff5c8a, roughness=0.45)
    m_gold = make_mat("BeltGold", 0xffd166, roughness=0.25, metallic=0.65)
    m_bag1 = make_mat("BagCyan", 0x38bdf8, roughness=0.4)
    m_bag2 = make_mat("BagGold", 0xf59e0b, roughness=0.4)

    # Turned wooden stand
    add_cyl("Base", 0.28, 0.06, (0, 0, 0.03), verts=20, mat=m_wood)
    add_cyl("Pole", 0.04, 0.92, (0, 0, 0.50), verts=14, mat=m_wood)
    # Flared Stylish Boutique Dress Skirt + Sculpted Bodice + Gold Belt
    add_cone("Skirt", 0.42, 0.17, 0.62, (0, 0, 0.96), verts=22, mat=m_dress)
    add_torus("Belt", 0.18, 0.035, (0, 0, 1.26), major_seg=20, mat=m_gold)
    add_cone("Bodice", 0.17, 0.25, 0.36, (0, 0, 1.44), verts=20, mat=m_dress)
    add_sphere("Shoulders", 0.24, (0, 0, 1.60), scale=(1.1, 0.68, 0.52), mat=m_cream)
    add_cyl("Neck", 0.075, 0.16, (0, 0, 1.74), verts=14, mat=m_wood)
    add_sphere("NeckKnob", 0.09, (0, 0, 1.84), mat=m_gold)

    # 2 Luxury Shopping Bags beside the mannequin
    add_box("Bag1", (0.34, 0.18, 0.38), (-0.54, -0.08, 0.19), rot=(0, 0, 0.22), mat=m_bag1, bevel=0.02)
    add_torus("Bag1H", 0.09, 0.018, (-0.54, -0.08, 0.41), rot=(math.pi / 2, 0, 0.22), major_seg=14, mat=m_cream)
    add_box("Bag2", (0.28, 0.16, 0.32), (0.50, -0.10, 0.16), rot=(0, 0, -0.28), mat=m_bag2, bevel=0.02)
    add_torus("Bag2H", 0.08, 0.018, (0.50, -0.10, 0.35), rot=(math.pi / 2, 0, -0.28), major_seg=14, mat=m_cream)

    export_glb("prop_fashion_mannequin.glb")


# =====================================================================
# 18. AUTHENTIC JR SHIBUYA AUTOMATIC IC TICKET GATE (自動改札機)
# =====================================================================
def build_station_gate():
    clear_scene()
    m_silver = make_mat("JrSilver", 0xdbeafe, roughness=0.25, metallic=0.65)
    m_jr_green = make_mat("JrGreen", 0x65a30d, roughness=0.3)
    m_ic_blue = make_mat("SuicaBlue", 0x0ea5e9, roughness=0.2, emission=0x38bdf8, emission_strength=0.95)
    m_flap = make_mat("FlapRed", 0xef4444, roughness=0.35)
    m_led = make_mat("ArrowGreen", 0x22c55e, roughness=0.2, emission=0x4ade80, emission_strength=1.2)
    m_dark = make_mat("JrDark", 0x1e293b, roughness=0.45)

    for side, gx in [("L", -0.58), ("R", 0.58)]:
        add_box(f"Body_{side}", (0.28, 1.52, 0.94), (gx, 0, 0.47), mat=m_silver, bevel=0.03)
        add_box(f"TopStripe_{side}", (0.30, 1.48, 0.12), (gx, 0, 0.88), mat=m_jr_green, bevel=0.015)
        add_box(f"FrontLED_{side}", (0.20, 0.04, 0.24), (gx, -0.77, 0.72), mat=m_led, bevel=0.01)
        # Angled glowing Suica IC touch pad
        add_box(f"IcPad_{side}", (0.18, 0.24, 0.04), (gx, -0.42, 0.96), rot=(0.24, 0, 0), mat=m_ic_blue, bevel=0.01)
    # Crimson automatic barrier flaps inside aisle
    add_box("FlapL", (0.36, 0.06, 0.48), (-0.24, 0.08, 0.56), rot=(0, 0, 0.18), mat=m_flap, bevel=0.015)
    add_box("FlapR", (0.36, 0.06, 0.48), (0.24, 0.08, 0.56), rot=(0, 0, -0.18), mat=m_flap, bevel=0.015)
    # Dark aisle floor plate
    add_box("FloorMat", (1.44, 1.56, 0.04), (0, 0, 0.02), mat=m_dark, bevel=0.01)

    export_glb("prop_station_gate.glb")


# =====================================================================
# 19. MODERN CLINIC MEDICAL HEART-CROSS EMBLEM
# =====================================================================
def build_clinic_emblem():
    clear_scene()
    m_sky = make_mat("ClinicSky", 0x0284c7, roughness=0.25, emission=0x0ea5e9, emission_strength=0.25)
    m_white = make_mat("ClinicWhite", 0xffffff, roughness=0.22, emission=0xffffff, emission_strength=0.3)
    m_red = make_mat("ClinicHeart", 0xf43f5e, roughness=0.2, emission=0xf43f5e, emission_strength=0.8)

    # Crisp Sky-Blue Rimmed White Medical Medallion (distinct from Pharmacy Green!)
    add_cyl("Shield", 0.82, 0.24, (0, 0, 0.88), rot=(math.pi / 2, 0, 0), verts=28, mat=m_white, bevel=0.04)
    add_torus("ShieldRim", 0.82, 0.09, (0, 0, 0.88), rot=(math.pi / 2, 0, 0), major_seg=28, mat=m_sky)
    # Sculpted Luminous Coral-Red Heart on front (-Y)
    add_sphere("HL", 0.30, (-0.19, -0.14, 1.00), scale=(1, 0.55, 1), mat=m_red)
    add_sphere("HR", 0.30, (0.19, -0.14, 1.00), scale=(1, 0.55, 1), mat=m_red)
    add_cone("HBot", 0.44, 0.04, 0.52, (0, -0.14, 0.72), rot=(math.pi, 0, 0), verts=20, mat=m_red)
    # Crisp White Medical Cross inside heart
    add_box("CV", (0.15, 0.18, 0.44), (0, -0.24, 0.88), mat=m_white, bevel=0.02)
    add_box("CH", (0.44, 0.18, 0.15), (0, -0.24, 0.88), mat=m_white, bevel=0.02)
    add_box("Stand", (1.15, 0.36, 0.14), (0, 0, 0.07), mat=m_sky, bevel=0.02)

    export_glb("prop_clinic_emblem.glb")


# =====================================================================
# 20. MANGA CAFE & DOJO STACKED COMICS + KATANA DISPLAY
# =====================================================================
def build_dojo_books():
    clear_scene()
    m_pages = make_mat("BookPages", 0xfffdf7, roughness=0.5, emission=0xfffbeb, emission_strength=0.18)
    m_wood = make_mat("DojoWood", 0x78350f, roughness=0.5)
    m_gold = make_mat("TsubaGold", 0xfbbf24, roughness=0.22, metallic=0.75, emission=0xf59e0b, emission_strength=0.25)
    m_blade = make_mat("Saya", 0x4c1d95, roughness=0.22, emission=0x6d28d9, emission_strength=0.25)
    covers = [
        make_mat("Cover1", 0xff2a7a, roughness=0.3, emission=0xff5c8a, emission_strength=0.15),
        make_mat("Cover2", 0x0ea5e9, roughness=0.3, emission=0x38bdf8, emission_strength=0.15),
        make_mat("Cover3", 0xf59e0b, roughness=0.3, emission=0xfbbf24, emission_strength=0.15),
        make_mat("Cover4", 0x8b5cf6, roughness=0.3, emission=0xa78bfa, emission_strength=0.15)
    ]

    # 4 Bold Oversized Stacked Fanned Manga Volumes!
    for i in range(4):
        z = 0.14 + i * 0.26
        yaw = (i - 1.5) * 0.18
        add_box(f"BookCover_{i}", (1.42, 0.98, 0.24), (0, 0, z), rot=(0, 0, yaw), mat=covers[i], bevel=0.03)
        add_box(f"BookPages_{i}", (1.34, 0.92, 0.18), (0.05, 0, z), rot=(0, 0, yaw), mat=m_pages, bevel=0.01)

    # Traditional Wooden Katana Stand + Glowing Purple-and-Gold Katana on top!
    top_z = 1.06
    add_box("StandBase", (1.24, 0.30, 0.10), (0, 0, top_z + 0.05), mat=m_wood, bevel=0.02)
    add_box("StandL", (0.10, 0.20, 0.44), (-0.42, 0, top_z + 0.28), mat=m_wood, bevel=0.02)
    add_box("StandR", (0.10, 0.20, 0.44), (0.42, 0, top_z + 0.28), mat=m_wood, bevel=0.02)
    add_cyl("Katana", 0.058, 1.92, (0, 0, top_z + 0.52), rot=(0, math.pi / 2, 0), verts=14, mat=m_blade)
    add_cyl("Tsuba", 0.15, 0.06, (-0.48, 0, top_z + 0.52), rot=(0, math.pi / 2, 0), verts=16, mat=m_gold)

    export_glb("prop_dojo_books.glb")


# =====================================================================
# 21. TOKYO ROOFTOP WATER TANK (高架水槽)
# =====================================================================
def build_water_tank():
    clear_scene()
    m_tank = make_mat("TankCream", 0xe2e8f0, roughness=0.4)
    m_band = make_mat("TankBlue", 0x38bdf8, roughness=0.35)
    m_steel = make_mat("SteelDark", 0x475569, roughness=0.5, metallic=0.6)

    # 4 steel stilt legs + cross-bracing
    for lx in [-0.75, 0.75]:
        for ly in [-0.75, 0.75]:
            add_cyl(f"Leg_{lx}_{ly}", 0.07, 1.35, (lx, ly, 0.675), verts=10, mat=m_steel)
    add_box("Platform", (1.9, 1.9, 0.12), (0, 0, 1.35), mat=m_steel, bevel=0.02)
    # Ribbed Japanese elevated fiberglass tank + dome lid
    add_cyl("TankBody", 0.88, 1.55, (0, 0, 2.18), verts=22, mat=m_tank, bevel=0.04)
    add_torus("Band1", 0.89, 0.04, (0, 0, 1.85), major_seg=22, mat=m_band)
    add_torus("Band2", 0.89, 0.04, (0, 0, 2.48), major_seg=22, mat=m_band)
    add_cone("TankLid", 0.92, 0.26, 0.34, (0, 0, 3.12), verts=22, mat=m_tank)

    export_glb("prop_water_tank.glb")


# =====================================================================
# 22. TOKYO ROOFTOP INDUSTRIAL AC CONDENSER PACK
# =====================================================================
def build_ac_unit():
    clear_scene()
    m_case = make_mat("AcCream", 0xf1f5f9, roughness=0.45)
    m_dark = make_mat("AcGrille", 0x334155, roughness=0.55)
    m_pipe = make_mat("AcPipe", 0x94a3b8, roughness=0.35, metallic=0.6)

    add_box("AcBox1", (1.8, 0.95, 1.15), (-0.55, 0, 0.575), mat=m_case, bevel=0.04)
    add_cyl("Fan1", 0.38, 0.08, (-0.95, -0.46, 0.62), rot=(math.pi / 2, 0, 0), verts=18, mat=m_dark)
    add_cyl("Fan2", 0.38, 0.08, (-0.15, -0.46, 0.62), rot=(math.pi / 2, 0, 0), verts=18, mat=m_dark)
    add_box("AcBox2", (0.95, 0.85, 0.92), (0.95, 0.05, 0.46), mat=m_case, bevel=0.04)
    add_cyl("Fan3", 0.34, 0.08, (0.95, -0.37, 0.50), rot=(math.pi / 2, 0, 0), verts=18, mat=m_dark)
    add_cyl("Pipe", 0.07, 1.4, (0.45, 0.35, 0.45), rot=(0, math.pi / 2, 0), verts=10, mat=m_pipe)

    export_glb("prop_ac_unit.glb")


# =====================================================================
# 23. SHIBUYA HIKARIE STACKED ARCHITECTURAL SKYSCRAPER EMBLEM
# =====================================================================
def build_hikarie_emblem():
    clear_scene()
    m_base = make_mat("HikBase", 0x1e3a8a, roughness=0.3)
    m_glass = make_mat("HikGlass", 0x38bdf8, roughness=0.18, emission=0x38bdf8, emission_strength=0.45)
    m_silver = make_mat("HikSilver", 0xf1f5f9, roughness=0.22, metallic=0.65, emission=0xe2e8f0, emission_strength=0.18)
    m_gold = make_mat("HikGold", 0xfbbf24, roughness=0.25, metallic=0.6, emission=0xf59e0b, emission_strength=0.35)

    # Architectural plinth bar
    add_box("Base", (2.3, 0.45, 0.16), (0, 0, 0.08), mat=m_base, bevel=0.03)
    # 4 Offset Iconic Hikarie Stacked Architectural Volumes!
    add_box("Tier1", (1.25, 0.42, 0.36), (-0.12, 0, 0.34), mat=m_silver, bevel=0.03)
    add_box("Tier1Band", (1.28, 0.45, 0.09), (-0.12, 0, 0.48), mat=m_glass, bevel=0.01)
    add_box("Tier2", (1.10, 0.38, 0.34), (0.18, 0, 0.68), mat=m_glass, bevel=0.03)
    add_box("Tier3", (0.98, 0.36, 0.34), (-0.16, 0, 1.02), mat=m_gold, bevel=0.03)
    add_box("Tier4", (0.76, 0.34, 0.32), (0.08, 0, 1.34), mat=m_silver, bevel=0.03)
    add_box("Tier4Cap", (0.80, 0.38, 0.08), (0.08, 0, 1.52), mat=m_glass, bevel=0.01)
    # Sleek metallic architectural halo ring behind tower
    add_torus("Halo", 0.72, 0.055, (0, 0.12, 0.88), rot=(math.pi / 2, 0, 0), major_seg=28, mat=m_gold)

    export_glb("prop_hikarie_emblem.glb")


# =====================================================================
# 24. SEIBU LUXURY DEPARTMENT STORE GIFT BOX & CROWN CREST
# =====================================================================
def build_seibu_crown():
    clear_scene()
    m_cream = make_mat("SeibuCream", 0xfffbeb, roughness=0.25, emission=0xfffdf7, emission_strength=0.18)
    m_gold = make_mat("SeibuGold", 0xf59e0b, roughness=0.22, metallic=0.65, emission=0xfbbf24, emission_strength=0.25)
    m_crimson = make_mat("SeibuCrimson", 0xe11d48, roughness=0.28, emission=0xf43f5e, emission_strength=0.2)

    add_box("Base", (2.4, 0.44, 0.14), (0, 0, 0.07), mat=m_gold, bevel=0.03)
    # Giant Luxury Gift Box with Satin Crimson Ribbon + Bow (Center-Left)
    add_box("GiftBox", (0.96, 0.76, 0.82), (-0.42, 0, 0.54), rot=(0, 0, 0.08), mat=m_cream, bevel=0.04)
    add_box("GiftLid", (1.04, 0.84, 0.18), (-0.42, 0, 0.98), rot=(0, 0, 0.08), mat=m_gold, bevel=0.03)
    add_box("RibX", (1.06, 0.18, 0.92), (-0.42, 0, 0.58), rot=(0, 0, 0.08), mat=m_crimson, bevel=0.02)
    add_box("RibY", (0.18, 0.86, 0.92), (-0.42, 0, 0.58), rot=(0, 0, 0.08), mat=m_crimson, bevel=0.02)
    add_torus("BowL", 0.22, 0.065, (-0.58, 0, 1.22), rot=(math.pi / 2, 0.35, 0.08), major_seg=18, mat=m_crimson)
    add_torus("BowR", 0.22, 0.065, (-0.26, 0, 1.22), rot=(math.pi / 2, -0.35, 0.08), major_seg=18, mat=m_crimson)
    # Luxury Boutique Shopping Bag (Right)
    add_box("ShopBag", (0.78, 0.42, 0.96), (0.64, 0, 0.62), rot=(0, 0, -0.14), mat=m_gold, bevel=0.04)
    add_box("BagStripe", (0.80, 0.44, 0.18), (0.64, 0, 0.58), rot=(0, 0, -0.14), mat=m_crimson, bevel=0.01)
    add_torus("BagHandle", 0.20, 0.045, (0.64, 0, 1.18), rot=(math.pi / 2, 0, -0.14), major_seg=18, mat=m_cream)

    export_glb("prop_seibu_crown.glb")


if __name__ == "__main__":
    builders = [
        build_ramen_bowl,
        build_bank_columns,
        build_bank_atm,
        build_bank_vault,
        build_pharmacy_cross,
        build_pharmacy_shelf,
        build_salon_barberpole,
        build_salon_scissors,
        build_salon_chair,
        build_cinema_marquee,
        build_popcorn_cart,
        build_cafe_cup,
        build_espresso_machine,
        build_ryokan_roof,
        build_stone_lantern,
        build_hotel_trolley,
        build_bic_camera,
        build_fashion_mannequin,
        build_station_gate,
        build_clinic_emblem,
        build_dojo_books,
        build_water_tank,
        build_ac_unit,
        build_hikarie_emblem,
        build_seibu_crown,
    ]
    for fn in builders:
        fn()
    print(f"ALL {len(builders)} BLENDER GLB ASSETS EXPORTED SUCCESSFULLY!")

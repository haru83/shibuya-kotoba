import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Euler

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


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    empty.location = loc
    empty.rotation_euler = rot
    if parent is not None:
        empty.parent = parent
    return empty


def attach(obj, parent):
    if parent is not None:
        obj.parent = parent
    return obj


def add_sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), segs=18, rings=12, mat=None, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_capsule(name, radius, length, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), segs=16, rings=6, mat=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    half = length * 0.5
    # Create vertical rings from -half-radius to +half+radius
    ring_verts = []
    # Bottom hemisphere (exclude pole)
    for i in range(1, rings):
        theta = -math.pi * 0.5 + (math.pi * 0.5) * (i / rings)
        z = -half + math.sin(theta) * radius
        r = math.cos(theta) * radius
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        ring_verts.append(ring)
    # Cylinder equator bottom & top
    for z in (-half, half):
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            ring.append(bm.verts.new((math.cos(a) * r_eq, math.sin(a) * r_eq, z)) if False else bm.verts.new((math.cos(a) * radius, math.sin(a) * radius, z)))
        ring_verts.append(ring)
    # Top hemisphere (exclude pole)
    for i in range(1, rings):
        theta = (math.pi * 0.5) * (i / rings)
        z = half + math.sin(theta) * radius
        r = math.cos(theta) * radius
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        ring_verts.append(ring)

    v_bot = bm.verts.new((0, 0, -half - radius))
    v_top = bm.verts.new((0, 0, half + radius))

    for s in range(segs):
        ns = (s + 1) % segs
        bm.faces.new((v_bot, ring_verts[0][ns], ring_verts[0][s]))
    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))
    last = ring_verts[-1]
    for s in range(segs):
        ns = (s + 1) % segs
        bm.faces.new((last[s], last[ns], v_top))

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.select_set(False)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_cone(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), verts=16, mat=None, parent=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), verts=18, mat=None, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.012, mat=None, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = min(bevel, min(size) * 0.3)
        mod.segments = 2
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_torus(name, major_r, minor_r, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), major_seg=24, minor_seg=10, mat=None, parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r, minor_radius=minor_r,
        major_segments=major_seg, minor_segments=minor_seg,
        location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_tube(name, points, radii, segs=12, mat=None, parent=None, cap=True):
    """Build a smooth swept tube along a 3D polyline with per-point radius."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()

    rings = []
    pts = [Vector(p) for p in points]
    n = len(pts)
    prev_up = Vector((0, 0, 1))
    for i in range(n):
        if i == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tangent = (pts[i] - pts[i - 1]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()
        if abs(tangent.dot(prev_up)) > 0.94:
            ref = Vector((1, 0, 0))
        else:
            ref = prev_up
        side = tangent.cross(ref).normalized()
        up = side.cross(tangent).normalized()
        prev_up = up

        rad = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            offset = (side * math.cos(a) + up * math.sin(a)) * rad
            ring.append(bm.verts.new(pts[i] + offset))
        rings.append(ring)

    for i in range(n - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    if cap:
        v0 = bm.verts.new(pts[0])
        v1 = bm.verts.new(pts[-1])
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((v0, rings[0][ns], rings[0][s]))
            bm.faces.new((rings[-1][s], rings[-1][ns], v1))

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    shade_smooth(obj)
    set_mat(obj, mat)
    return attach(obj, parent)


def add_common_face(head_node, eye_x=0.105, eye_y=-0.225, eye_z=0.05,
                    nose_y=-0.335, nose_z=-0.025,
                    blush_x=0.175, blush_y=-0.185, blush_z=-0.035,
                    brow_color=0xfff2d6, brow_z=0.125, brow_x=0.095, brow_y=-0.22,
                    eyelashes=False, smile_y=-0.305, smile_z=-0.095):
    m_dark = make_mat("FaceDark", 0x261815, roughness=0.22)
    m_white = make_mat("EyeShine", 0xffffff, roughness=0.1, emission=0xffffff, emission_strength=0.9)
    m_blush = make_mat("CheekBlush", 0xf77f8e, roughness=0.65)
    m_tongue = make_mat("TonguePink", 0xff758f, roughness=0.45)
    m_brow = make_mat(f"Brow_{brow_color:x}", brow_color, roughness=0.55)

    # Glossy dark eyes + cute white sparkle catchlights
    for sx in (-1, 1):
        add_sphere(f"Eye_{sx}", 0.044, loc=(sx * eye_x, eye_y, eye_z),
                   scale=(1.0, 0.72, 1.08), segs=14, rings=10, mat=m_dark, parent=head_node)
        add_sphere(f"EyeHighlight_{sx}", 0.016,
                   loc=(sx * eye_x + sx * 0.012, eye_y - 0.028, eye_z + 0.018),
                   segs=10, rings=8, mat=m_white, parent=head_node)
        add_sphere(f"EyeHighlightSm_{sx}", 0.008,
                   loc=(sx * eye_x - sx * 0.012, eye_y - 0.029, eye_z - 0.012),
                   segs=8, rings=6, mat=m_white, parent=head_node)
        # Cute eyebrow dots
        add_sphere(f"Brow_{sx}", 0.026,
                   loc=(sx * brow_x, brow_y, brow_z),
                   scale=(1.35, 0.55, 0.72), rot=(0, sx * 0.18, 0),
                   segs=10, rings=8, mat=m_brow, parent=head_node)
        # Rosy blush ovals
        add_sphere(f"Blush_{sx}", 0.045,
                   loc=(sx * blush_x, blush_y, blush_z),
                   scale=(1.25, 0.45, 0.78), rot=(0, 0, sx * 0.38),
                   segs=10, rings=8, mat=m_blush, parent=head_node)
        if eyelashes:
            add_capsule(f"Lash_{sx}", 0.009, 0.028,
                        loc=(sx * (eye_x + 0.036), eye_y - 0.005, eye_z + 0.022),
                        rot=(0, sx * 0.95, sx * 0.35), segs=8, rings=4, mat=m_dark, parent=head_node)

    # Glossy button nose
    add_sphere("Nose", 0.048, loc=(0, nose_y, nose_z),
               scale=(1.18, 0.82, 0.85), segs=14, rings=10, mat=m_dark, parent=head_node)
    add_sphere("NoseShine", 0.012, loc=(0.014, nose_y - 0.032, nose_z + 0.016),
               segs=8, rings=6, mat=m_white, parent=head_node)

    # Happy open smile + pink tongue
    add_sphere("MouthBack", 0.056, loc=(0, smile_y, smile_z),
               scale=(1.15, 0.55, 0.85), segs=12, rings=8, mat=m_dark, parent=head_node)
    add_sphere("Tongue", 0.038, loc=(0, smile_y - 0.016, smile_z - 0.018),
               scale=(1.1, 0.65, 0.65), segs=10, rings=8, mat=m_tongue, parent=head_node)


def export_acc_glb(filename):
    """Wrap all unparented meshes under a single AccRoot Empty before exporting."""
    root = make_empty("AccRoot", loc=(0, 0, 0))
    for obj in list(bpy.context.scene.objects):
        if obj != root and obj.parent is None:
            obj.parent = root
    export_glb(filename)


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
# BREED 1: SHIBA INU (시바견 — Pointy Fox Ears, Chubby Cream Cheeks, Cinnamon-Roll Curled Tail)
# =====================================================================
def build_dog_shiba(export=True):
    clear_scene()
    m_orange = make_mat("ShibaOrange", 0xf59f45, roughness=0.52)
    m_cream = make_mat("ShibaCream", 0xfff2d6, roughness=0.55)
    m_ear_in = make_mat("ShibaEarIn", 0xffe4be, roughness=0.6)

    # Coordinate convention: Blender -Y = Forward (+Z in Three.js), +Z = Up (+Y in Three.js)
    body = make_empty("DogBody", loc=(0, 0, 0.40))
    head = make_empty("DogHead", loc=(0, -0.25, 0.25), parent=body)
    tail = make_empty("DogTail", loc=(0, 0.28, 0.14), parent=body)

    # Chubby compact Shiba torso + fluffy cream chest & belly
    add_capsule("Torso", 0.23, 0.30, loc=(0, 0.02, 0.0), rot=(math.pi * 0.5, 0, 0),
                scale=(1.04, 1.0, 0.96), mat=m_orange, parent=body)
    add_sphere("ChestFluff", 0.215, loc=(0, -0.14, -0.02),
               scale=(1.02, 0.92, 0.95), mat=m_cream, parent=body)
    add_sphere("BellyCream", 0.18, loc=(0, 0.04, -0.095),
               scale=(0.95, 1.32, 0.68), mat=m_cream, parent=body)

    # Wide chubby Shiba head + signature puffed cream cheeks
    add_sphere("Skull", 0.275, loc=(0, 0, 0.02), scale=(1.12, 0.96, 0.96), mat=m_orange, parent=head)
    add_sphere("CheekL", 0.16, loc=(-0.155, -0.11, -0.06), scale=(1.12, 0.95, 0.85), mat=m_cream, parent=head)
    add_sphere("CheekR", 0.16, loc=(0.155, -0.11, -0.06), scale=(1.12, 0.95, 0.85), mat=m_cream, parent=head)
    add_sphere("Muzzle", 0.145, loc=(0, -0.21, -0.065), scale=(1.18, 0.92, 0.82), mat=m_cream, parent=head)

    add_common_face(head, eye_x=0.11, eye_y=-0.235, eye_z=0.045,
                    nose_y=-0.34, nose_z=-0.025,
                    blush_x=0.205, blush_y=-0.215, blush_z=-0.048,
                    brow_color=0xfff2d6, brow_z=0.125, brow_x=0.095, brow_y=-0.225,
                    smile_y=-0.305, smile_z=-0.095)

    # Pointy upright triangular Shiba ears with cream inner triangle
    for sx, tag in ((-1, "L"), (1, "R")):
        add_cone(f"EarOut_{tag}", 0.105, 0.018, 0.23,
                 loc=(sx * 0.185, 0.02, 0.265),
                 rot=(0.12, sx * 0.34, sx * 0.12),
                 scale=(1.0, 0.62, 1.0), verts=14, mat=m_orange, parent=head)
        add_cone(f"EarIn_{tag}", 0.068, 0.01, 0.16,
                 loc=(sx * 0.18, -0.024, 0.255),
                 rot=(0.12, sx * 0.34, sx * 0.12),
                 scale=(1.0, 0.45, 1.0), verts=12, mat=m_ear_in, parent=head)

    # Signature tightly curled Shiba cinnamon-roll tail!
    tail_pts = []
    tail_rads = []
    for i in range(15):
        t = i / 14.0
        ang = -0.35 + t * math.pi * 1.62
        r_loop = 0.145 * (1.0 - t * 0.34)
        y = 0.04 + math.sin(ang) * r_loop
        z = 0.11 - math.cos(ang) * r_loop + t * 0.05
        tail_pts.append((0, y, z))
        tail_rads.append(0.068 * (1.0 - t * 0.36))
    add_tube("CurledTail", tail_pts, tail_rads, segs=12, mat=m_orange, parent=tail)
    # Cream underside highlight curl
    tail_in_pts = [(0, p[1] + 0.022, p[2] - 0.016) for p in tail_pts[:10]]
    tail_in_rads = [r * 0.68 for r in tail_rads[:10]]
    add_tube("CurledTailCream", tail_in_pts, tail_in_rads, segs=10, mat=m_cream, parent=tail)

    # 4 chubby trotting Shiba legs (pivoted at hip/shoulder)
    leg_specs = [
        ("DogLegFL", (-0.13, -0.16, -0.14)),
        ("DogLegFR", (0.13, -0.16, -0.14)),
        ("DogLegBL", (-0.13, 0.18, -0.14)),
        ("DogLegBR", (0.13, 0.18, -0.14)),
    ]
    for lname, pos in leg_specs:
        leg = make_empty(lname, loc=pos, parent=body)
        add_capsule(f"{lname}_Upper", 0.068, 0.13, loc=(0, 0, -0.09), mat=m_orange, parent=leg)
        add_sphere(f"{lname}_Paw", 0.066, loc=(0, -0.025, -0.20), scale=(1.0, 1.25, 0.78), mat=m_cream, parent=leg)

    # Per-breed Accessory Sockets!
    make_empty("SocketHead", loc=(0, 0.0, 0.25), parent=head)
    make_empty("SocketFace", loc=(0, -0.255, 0.03), parent=head)
    make_empty("SocketNeck", loc=(0, -0.19, 0.07), parent=body)
    make_empty("SocketEarL", loc=(-0.23, -0.01, 0.19), parent=head)
    make_empty("SocketEarR", loc=(0.23, -0.01, 0.19), parent=head)
    make_empty("SocketBody", loc=(0, 0.02, 0.0), parent=body)

    if export:
        export_glb("dog_shiba.glb")


# =====================================================================
# BREED 2: TOY POODLE (몽실이 푸들 — Curly Afro Crown, Fluffy Cascading Ears, Cloud-Puff Body, Pom-Pom Tail)
# =====================================================================
def build_dog_poodle(export=True):
    clear_scene()
    m_apricot = make_mat("PoodleApricot", 0xeb9c5c, roughness=0.68)
    m_light = make_mat("PoodleLight", 0xf5b87e, roughness=0.65)
    m_cream = make_mat("PoodleCream", 0xfff4e0, roughness=0.6)
    m_ear_in = make_mat("PoodleEarPink", 0xf29ca8, roughness=0.6)

    body = make_empty("DogBody", loc=(0, 0, 0.43))
    head = make_empty("DogHead", loc=(0, -0.22, 0.27), parent=body)
    tail = make_empty("DogTail", loc=(0, 0.27, 0.14), parent=body)

    # Fluffy curly cloud-puff Poodle torso
    add_capsule("TorsoCore", 0.22, 0.26, loc=(0, 0.02, 0.0), rot=(math.pi * 0.5, 0, 0), mat=m_apricot, parent=body)
    puff_coords = [
        (0, -0.16, 0.04, 0.15), (-0.13, -0.12, 0.02, 0.125), (0.13, -0.12, 0.02, 0.125),
        (-0.16, 0.02, 0.03, 0.13), (0.16, 0.02, 0.03, 0.13),
        (0, 0.02, 0.14, 0.14), (0, 0.15, 0.10, 0.135),
        (-0.14, 0.16, 0.02, 0.125), (0.14, 0.16, 0.02, 0.125),
        (0, -0.12, -0.09, 0.13), (0, 0.05, -0.10, 0.135)
    ]
    for idx, (px, py, pz, pr) in enumerate(puff_coords):
        add_sphere(f"BodyPuff_{idx}", pr, loc=(px, py, pz), segs=12, rings=8,
                   mat=m_light if idx % 3 == 0 else m_apricot, parent=body)

    # Poodle Head + signature tall curly afro dome!
    add_sphere("Skull", 0.245, loc=(0, 0, 0.02), scale=(1.04, 0.96, 1.02), mat=m_apricot, parent=head)
    crown_puffs = [
        (0, -0.02, 0.245, 0.135),
        (-0.105, -0.04, 0.215, 0.115), (0.105, -0.04, 0.215, 0.115),
        (-0.145, 0.04, 0.16, 0.105), (0.145, 0.04, 0.16, 0.105),
        (0, 0.10, 0.21, 0.125), (-0.08, 0.13, 0.15, 0.105), (0.08, 0.13, 0.15, 0.105),
        (0, -0.11, 0.20, 0.105)
    ]
    for idx, (cx, cy, cz, cr) in enumerate(crown_puffs):
        add_sphere(f"AfroPuff_{idx}", cr, loc=(cx, cy, cz), segs=12, rings=8,
                   mat=m_light if idx % 2 == 0 else m_apricot, parent=head)

    # Fluffy curly cheek puffs + round cream snout
    for sx in (-1, 1):
        add_sphere(f"PoodleCheek_{sx}", 0.125, loc=(sx * 0.145, -0.11, -0.065), segs=12, rings=8, mat=m_light, parent=head)
    add_sphere("Muzzle", 0.135, loc=(0, -0.215, -0.06), scale=(1.12, 0.92, 0.88), mat=m_cream, parent=head)

    add_common_face(head, eye_x=0.10, eye_y=-0.225, eye_z=0.045,
                    nose_y=-0.335, nose_z=-0.02,
                    blush_x=0.175, blush_y=-0.175, blush_z=-0.035,
                    brow_color=0xd9803f, brow_z=0.115, brow_x=0.09, brow_y=-0.215,
                    eyelashes=True, smile_y=-0.30, smile_z=-0.088)

    # Signature wide cascading curly Poodle ears!
    for sx, tag in ((-1, "L"), (1, "R")):
        ear_puffs = [
            (sx * 0.24, 0.0, 0.11, 0.105),
            (sx * 0.295, -0.015, 0.03, 0.115),
            (sx * 0.30, 0.01, -0.06, 0.115),
            (sx * 0.265, -0.02, -0.135, 0.10),
            (sx * 0.21, 0.04, -0.09, 0.095),
        ]
        for idx, (ex, ey, ez, er) in enumerate(ear_puffs):
            add_sphere(f"EarPuff_{tag}_{idx}", er, loc=(ex, ey, ez), segs=11, rings=8,
                       mat=m_light if idx == 1 else m_apricot, parent=head)
        # Subtle pink inner ear peek
        add_sphere(f"EarInner_{tag}", 0.055, loc=(sx * 0.225, -0.045, -0.01),
                   scale=(0.5, 0.7, 1.3), segs=10, rings=8, mat=m_ear_in, parent=head)

    # Signature fluffy pom-pom puff tail!
    add_sphere("PomTailCore", 0.125, loc=(0, 0.08, 0.09), segs=14, rings=10, mat=m_apricot, parent=tail)
    for idx, (tx, ty, tz) in enumerate([(0, 0.14, 0.14), (-0.06, 0.09, 0.13), (0.06, 0.09, 0.13), (0, 0.13, 0.05)]):
        add_sphere(f"PomTailPuff_{idx}", 0.078, loc=(tx, ty, tz), segs=10, rings=8, mat=m_light, parent=tail)

    # 4 fluffy curly-cuffed Poodle legs with cream paws
    leg_specs = [
        ("DogLegFL", (-0.135, -0.14, -0.14)),
        ("DogLegFR", (0.135, -0.14, -0.14)),
        ("DogLegBL", (-0.135, 0.17, -0.14)),
        ("DogLegBR", (0.135, 0.17, -0.14)),
    ]
    for lname, pos in leg_specs:
        leg = make_empty(lname, loc=pos, parent=body)
        add_sphere(f"{lname}_Cuff1", 0.082, loc=(0, 0, -0.055), segs=10, rings=8, mat=m_apricot, parent=leg)
        add_sphere(f"{lname}_Cuff2", 0.078, loc=(0, 0, -0.14), segs=10, rings=8, mat=m_light, parent=leg)
        add_sphere(f"{lname}_Paw", 0.066, loc=(0, -0.022, -0.225), scale=(1.0, 1.2, 0.8), mat=m_cream, parent=leg)

    # Per-breed Sockets (higher head socket for afro crown, wider ear sockets!)
    make_empty("SocketHead", loc=(0, 0.0, 0.305), parent=head)
    make_empty("SocketFace", loc=(0, -0.25, 0.035), parent=head)
    make_empty("SocketNeck", loc=(0, -0.21, 0.075), parent=body)
    make_empty("SocketEarL", loc=(-0.34, -0.03, -0.09), parent=head)
    make_empty("SocketEarR", loc=(0.34, -0.03, -0.09), parent=head)
    make_empty("SocketBody", loc=(0, 0.02, 0.02), parent=body)

    if export:
        export_glb("dog_poodle.glb")


# =====================================================================
# BREED 3: BEAGLE (장난꾸러기 비글 — Tri-Color Coat, White Forehead Blaze, Long Floppy Ears, White-Tipped Upright Tail)
# =====================================================================
def build_dog_beagle(export=True):
    clear_scene()
    m_white = make_mat("BeagleWhite", 0xfdfcf9, roughness=0.48)
    m_brown = make_mat("BeagleBrown", 0xb86f34, roughness=0.5)
    m_black = make_mat("BeagleBlack", 0x2c2927, roughness=0.52)

    body = make_empty("DogBody", loc=(0, 0, 0.40))
    head = make_empty("DogHead", loc=(0, -0.28, 0.24), parent=body)
    tail = make_empty("DogTail", loc=(0, 0.32, 0.14), parent=body)

    # Longer athletic white hound torso + iconic dark charcoal-black saddle + brown hip spots!
    add_capsule("TorsoWhite", 0.215, 0.38, loc=(0, 0.02, 0.0), rot=(math.pi * 0.5, 0, 0),
                scale=(0.98, 1.0, 0.96), mat=m_white, parent=body)
    # Dark saddle across the upper back & flanks
    add_sphere("BlackSaddle", 0.228, loc=(0, 0.06, 0.055),
               scale=(1.02, 1.24, 0.84), segs=18, rings=12, mat=m_black, parent=body)
    # Warm chestnut brown shoulder & hip blending patches
    for sx in (-1, 1):
        add_sphere(f"BrownHip_{sx}", 0.13, loc=(sx * 0.115, 0.22, -0.01),
                   scale=(0.9, 1.05, 0.95), segs=12, rings=8, mat=m_brown, parent=body)

    # Rounded chestnut-brown hound skull + iconic crisp white forehead blaze + longer white muzzle!
    add_sphere("SkullBrown", 0.25, loc=(0, 0.01, 0.025), scale=(1.04, 1.04, 0.98), mat=m_brown, parent=head)
    # White forehead blaze stripe (flush against rounded skull)
    add_sphere("WhiteBlaze", 0.068, loc=(0, -0.212, 0.065),
               scale=(0.68, 0.36, 1.48), rot=(0.32, 0, 0), segs=12, rings=8, mat=m_white, parent=head)
    # Longer square-soft white hound muzzle
    add_sphere("MuzzleWhite", 0.155, loc=(0, -0.225, -0.06),
               scale=(1.12, 1.15, 0.86), mat=m_white, parent=head)
    add_sphere("ChinWhite", 0.135, loc=(0, -0.13, -0.145),
               scale=(1.1, 1.05, 0.65), mat=m_white, parent=head)

    add_common_face(head, eye_x=0.105, eye_y=-0.225, eye_z=0.04,
                    nose_y=-0.385, nose_z=-0.025,
                    blush_x=0.17, blush_y=-0.195, blush_z=-0.035,
                    brow_color=0x8c4e1f, brow_z=0.118, brow_x=0.095, brow_y=-0.218,
                    smile_y=-0.34, smile_z=-0.095)

    # Signature Beagle long wide velvety floppy ears (dark outer flap + chestnut trim!)
    for sx, tag in ((-1, "L"), (1, "R")):
        # Upper ear fold
        add_sphere(f"EarTop_{tag}", 0.09, loc=(sx * 0.215, -0.01, 0.12),
                   scale=(0.75, 1.1, 0.95), mat=m_brown, parent=head)
        # Wide drooping ear flap hanging low past cheeks
        add_capsule(f"EarFlapRim_{tag}", 0.095, 0.20,
                    loc=(sx * 0.275, -0.02, -0.055),
                    rot=(0.06, -sx * 0.24, sx * 0.12),
                    scale=(0.48, 1.28, 1.0), segs=14, rings=6, mat=m_brown, parent=head)
        add_capsule(f"EarFlapBlack_{tag}", 0.082, 0.175,
                    loc=(sx * 0.292, -0.015, -0.052),
                    rot=(0.06, -sx * 0.24, sx * 0.12),
                    scale=(0.36, 1.12, 0.94), segs=14, rings=6, mat=m_black, parent=head)

    # Signature Beagle upright curved hound tail with black base and crisp white flag tip!
    base_pts = [(0, 0.0, 0.0), (0, 0.075, 0.06), (0, 0.125, 0.15), (0, 0.145, 0.23)]
    base_rads = [0.052, 0.048, 0.042, 0.036]
    add_tube("TailBlack", base_pts, base_rads, segs=10, mat=m_black, parent=tail)
    tip_pts = [(0, 0.145, 0.22), (0, 0.14, 0.30), (0, 0.115, 0.365)]
    tip_rads = [0.038, 0.032, 0.016]
    add_tube("TailWhiteTip", tip_pts, tip_rads, segs=10, mat=m_white, parent=tail)

    # 4 clean white Beagle hound legs
    leg_specs = [
        ("DogLegFL", (-0.125, -0.18, -0.14)),
        ("DogLegFR", (0.125, -0.18, -0.14)),
        ("DogLegBL", (-0.125, 0.21, -0.14)),
        ("DogLegBR", (0.125, 0.21, -0.14)),
    ]
    for lname, pos in leg_specs:
        leg = make_empty(lname, loc=pos, parent=body)
        add_capsule(f"{lname}_Shaft", 0.062, 0.14, loc=(0, 0, -0.09), mat=m_white, parent=leg)
        add_sphere(f"{lname}_Paw", 0.064, loc=(0, -0.028, -0.20), scale=(1.0, 1.28, 0.78), mat=m_white, parent=leg)

    # Per-breed Sockets (longer muzzle Face socket, low floppy Ear sockets)
    make_empty("SocketHead", loc=(0, 0.0, 0.265), parent=head)
    make_empty("SocketFace", loc=(0, -0.275, 0.03), parent=head)
    make_empty("SocketNeck", loc=(0, -0.22, 0.075), parent=body)
    make_empty("SocketEarL", loc=(-0.315, -0.04, -0.155), parent=head)
    make_empty("SocketEarR", loc=(0.315, -0.04, -0.155), parent=head)
    make_empty("SocketBody", loc=(0, 0.03, 0.01), parent=body)

    if export:
        export_glb("dog_beagle.glb")


# =====================================================================
# BREED 4: POMERANIAN (솜사탕 포메 — Giant Cotton-Ball Lion Mane, Tiny Bear Ears, Plumed Fan Tail)
# =====================================================================
def build_dog_pomeranian(export=True):
    clear_scene()
    m_snow = make_mat("PomSnow", 0xfffdf8, roughness=0.62)
    m_cream = make_mat("PomCream", 0xf2f4f8, roughness=0.66)
    m_ear_in = make_mat("PomEarPink", 0xf7b2be, roughness=0.6)

    body = make_empty("DogBody", loc=(0, 0, 0.36))
    head = make_empty("DogHead", loc=(0, -0.17, 0.22), parent=body)
    tail = make_empty("DogTail", loc=(0, 0.23, 0.14), parent=body)

    # Compact round cotton-cloud body + lush layered Pomeranian lion-mane ruff!
    add_sphere("TorsoFluff", 0.26, loc=(0, 0.03, 0.0), scale=(1.08, 1.14, 0.96), mat=m_snow, parent=body)
    # Smooth plush chest-cloud cushion + organic staggered radial mane puffs
    add_sphere("ChestCloud", 0.245, loc=(0, -0.14, -0.01), scale=(1.15, 0.85, 0.95), mat=m_snow, parent=body)
    for i in range(10):
        ang = (2 * math.pi * i) / 10.0 + 0.15
        rx = math.sin(ang) * 0.21
        rz = -0.02 + math.cos(ang) * 0.14
        ry = -0.11 + abs(math.sin(ang)) * 0.06
        rad = 0.125 + (i % 2) * 0.018
        add_sphere(f"ManeTuft_{i}", rad, loc=(rx, ry, rz),
                   scale=(1.12, 0.95, 1.05), segs=12, rings=8,
                   mat=m_snow if i % 2 == 0 else m_cream, parent=body)
    # Fluffy lower cloud skirt tufts
    for sx in (-1, 1):
        add_sphere(f"SkirtFluff_{sx}", 0.155, loc=(sx * 0.16, 0.10, -0.055), segs=12, rings=8, mat=m_cream, parent=body)

    # Big round snowball head with spiky-soft cheek fluff tufts
    add_sphere("SkullFluff", 0.255, loc=(0, 0, 0.02), scale=(1.14, 0.98, 1.02), mat=m_snow, parent=head)
    for sx in (-1, 1):
        add_sphere(f"CheekTuftTop_{sx}", 0.115, loc=(sx * 0.21, -0.04, 0.02), scale=(1.15, 0.85, 0.9), segs=10, rings=8, mat=m_snow, parent=head)
        add_sphere(f"CheekTuftLow_{sx}", 0.12, loc=(sx * 0.195, -0.06, -0.08), scale=(1.15, 0.85, 0.85), segs=10, rings=8, mat=m_cream, parent=head)
    # Top head cowlick tuft
    add_cone("HeadTuft", 0.065, 0.012, 0.10, loc=(0.01, -0.03, 0.295), rot=(0.2, 0.25, 0), verts=10, mat=m_snow, parent=head)

    # Petite delicate Pom snout
    add_sphere("Muzzle", 0.115, loc=(0, -0.22, -0.05), scale=(1.1, 0.95, 0.84), mat=m_snow, parent=head)

    add_common_face(head, eye_x=0.095, eye_y=-0.225, eye_z=0.035,
                    nose_y=-0.315, nose_z=-0.025,
                    blush_x=0.165, blush_y=-0.19, blush_z=-0.035,
                    brow_color=0xc2c8d2, brow_z=0.105, brow_x=0.08, brow_y=-0.218,
                    smile_y=-0.285, smile_z=-0.082)

    # Signature tiny rounded bear-like Pom ears peeking out of the snowball head!
    for sx, tag in ((-1, "L"), (1, "R")):
        add_sphere(f"EarOut_{tag}", 0.082, loc=(sx * 0.17, 0.02, 0.235),
                   scale=(0.92, 0.56, 1.15), rot=(0.08, sx * 0.22, 0), segs=12, rings=8, mat=m_snow, parent=head)
        add_sphere(f"EarIn_{tag}", 0.052, loc=(sx * 0.168, -0.012, 0.23),
                   scale=(0.85, 0.45, 1.05), rot=(0.08, sx * 0.22, 0), segs=10, rings=8, mat=m_ear_in, parent=head)

    # Signature grand feathery plumed fan tail sweeping over the back!
    plume_specs = [
        (0.0, 0.08, 0.14, 0.145),
        (-0.075, 0.11, 0.18, 0.115),
        (0.075, 0.11, 0.18, 0.115),
        (0.0, 0.04, 0.24, 0.125),
        (0.0, -0.02, 0.22, 0.095),
    ]
    for idx, (px, py, pz, pr) in enumerate(plume_specs):
        add_sphere(f"FanTail_{idx}", pr, loc=(px, py, pz),
                   scale=(1.05, 1.25, 1.05), segs=12, rings=8,
                   mat=m_snow if idx % 2 == 0 else m_cream, parent=tail)

    # 4 tiny stubby snow paws peeking beneath the cloud!
    leg_specs = [
        ("DogLegFL", (-0.115, -0.12, -0.14)),
        ("DogLegFR", (0.115, -0.12, -0.14)),
        ("DogLegBL", (-0.115, 0.13, -0.14)),
        ("DogLegBR", (0.115, 0.13, -0.14)),
    ]
    for lname, pos in leg_specs:
        leg = make_empty(lname, loc=pos, parent=body)
        add_capsule(f"{lname}_Stub", 0.056, 0.085, loc=(0, 0, -0.07), mat=m_cream, parent=leg)
        add_sphere(f"{lname}_Paw", 0.058, loc=(0, -0.02, -0.16), scale=(1.0, 1.25, 0.78), mat=m_snow, parent=leg)

    # Per-breed Sockets (forward neck socket so collars peek out of the lion mane!)
    make_empty("SocketHead", loc=(0, 0.0, 0.275), parent=head)
    make_empty("SocketFace", loc=(0, -0.245, 0.025), parent=head)
    make_empty("SocketNeck", loc=(0, -0.25, 0.045), parent=body)
    make_empty("SocketEarL", loc=(-0.225, -0.01, 0.205), parent=head)
    make_empty("SocketEarR", loc=(0.225, -0.01, 0.205), parent=head)
    make_empty("SocketBody", loc=(0, 0.03, 0.0), parent=body)

    if export:
        export_glb("dog_pomeranian.glb")


# =====================================================================
# 20 BESPOKE 3D WARDROBE ACCESSORIES (All mounted to per-breed Sockets!)
# =====================================================================

def build_acc_bandana():
    clear_scene()
    m_red = make_mat("BandanaRed", 0xe63946, roughness=0.55)
    m_dot = make_mat("BandanaWhite", 0xfff8f0, roughness=0.5)
    # Headband ring + cute knotted bow + fluttering tails
    add_torus("Band", 0.225, 0.042, loc=(0, 0.0, -0.04), rot=(0.15, 0, 0), scale=(1.04, 1.0, 1.0), mat=m_red)
    add_sphere("Knot", 0.055, loc=(0, -0.23, 0.0), mat=m_red)
    add_cone("TailL", 0.045, 0.01, 0.16, loc=(-0.075, -0.22, 0.06), rot=(-0.4, -0.65, 0), scale=(1.0, 0.45, 1.0), mat=m_red)
    add_cone("TailR", 0.045, 0.01, 0.16, loc=(0.075, -0.22, 0.06), rot=(-0.4, 0.65, 0), scale=(1.0, 0.45, 1.0), mat=m_red)
    for ang in (-0.6, 0.0, 0.6):
        add_sphere(f"Dot_{ang}", 0.016, loc=(math.sin(ang) * 0.24, -math.cos(ang) * 0.24, -0.025), mat=m_dot)
    export_acc_glb("acc_bandana.glb")


def build_acc_hat_cap():
    clear_scene()
    m_blue = make_mat("CapBlue", 0x2563eb, roughness=0.45)
    m_white = make_mat("CapWhite", 0xffffff, roughness=0.45)
    m_gold = make_mat("CapGold", 0xffd166, roughness=0.3, metallic=0.3)
    # Domed crown
    add_sphere("Crown", 0.21, loc=(0, 0.01, 0.03), scale=(1.04, 1.08, 0.72), mat=m_blue)
    add_sphere("FrontPanel", 0.145, loc=(0, -0.105, 0.065), scale=(1.1, 0.7, 0.78), mat=m_white)
    add_sphere("Emblem", 0.042, loc=(0, -0.20, 0.075), scale=(1.1, 0.35, 1.1), mat=m_gold)
    add_sphere("TopButton", 0.032, loc=(0, 0.01, 0.18), mat=m_white)
    # Forward curved visor brim (-Y = forward!)
    add_cyl("Brim", 0.19, 0.024, loc=(0, -0.18, -0.02), rot=(0.14, 0, 0), scale=(1.02, 0.95, 1.0), mat=m_blue)
    export_acc_glb("acc_hat-cap.glb")


def build_acc_hachimaki():
    clear_scene()
    m_white = make_mat("HachiWhite", 0xfffdf9, roughness=0.55)
    m_red = make_mat("HachiRed", 0xdc2626, roughness=0.45)
    add_torus("Band", 0.23, 0.04, loc=(0, 0.0, -0.055), rot=(0.12, 0, 0), scale=(1.05, 1.0, 1.15), mat=m_white)
    # Rising-sun Hinomaru medallion in front (-Y)
    add_cyl("SunDisc", 0.052, 0.025, loc=(0, -0.255, -0.03), rot=(math.pi * 0.5, 0, 0), mat=m_red)
    # Back knot & fluttering twin tails (+Y = back!)
    add_sphere("BackKnot", 0.05, loc=(0, 0.245, -0.07), mat=m_white)
    add_box("TailL", (0.042, 0.20, 0.016), loc=(-0.055, 0.34, -0.09), rot=(-0.22, 0, -0.35), bevel=0.005, mat=m_white)
    add_box("TailR", (0.042, 0.20, 0.016), loc=(0.055, 0.34, -0.09), rot=(-0.22, 0, 0.35), bevel=0.005, mat=m_white)
    export_acc_glb("acc_hachimaki.glb")


def build_acc_hat_santa():
    clear_scene()
    m_red = make_mat("SantaRed", 0xdc2626, roughness=0.55)
    m_fur = make_mat("SantaFur", 0xfffdf9, roughness=0.75)
    # Fluffy fur brim ring
    for i in range(12):
        a = 2 * math.pi * i / 12
        add_sphere(f"Fur_{i}", 0.062, loc=(math.cos(a) * 0.185, math.sin(a) * 0.185, 0.0), segs=10, rings=8, mat=m_fur)
    # Curved drooping Santa cone
    pts = [(0, 0, 0.02), (0, 0.01, 0.14), (0.05, 0.03, 0.26), (0.14, 0.06, 0.32), (0.21, 0.08, 0.25)]
    rads = [0.175, 0.135, 0.088, 0.048, 0.022]
    add_tube("SantaCone", pts, rads, segs=14, mat=m_red)
    # Fluffy pom-pom tip
    add_sphere("PomPom", 0.072, loc=(0.22, 0.085, 0.22), mat=m_fur)
    export_acc_glb("acc_hat-santa.glb")


def build_acc_horns():
    clear_scene()
    m_horn = make_mat("DevilHorn", 0xb91c1c, roughness=0.28, metallic=0.15)
    m_tip = make_mat("HornTip", 0x1e1b18, roughness=0.25)
    for sx, tag in ((-1, "L"), (1, "R")):
        pts = [
            (sx * 0.105, -0.02, -0.01),
            (sx * 0.145, -0.01, 0.08),
            (sx * 0.165, 0.02, 0.175),
            (sx * 0.135, 0.04, 0.245)
        ]
        rads = [0.052, 0.04, 0.026, 0.01]
        add_tube(f"Horn_{tag}", pts, rads, segs=12, mat=m_horn)
        add_cone(f"Tip_{tag}", 0.022, 0.005, 0.07, loc=(sx * 0.135, 0.042, 0.255),
                 rot=(-0.25, -sx * 0.35, 0), verts=10, mat=m_tip)
    export_acc_glb("acc_horns.glb")


def build_acc_flower_crown():
    clear_scene()
    m_leaf = make_mat("LeafGreen", 0x40c057, roughness=0.5)
    m_pink = make_mat("SakuraPink", 0xff8fab, roughness=0.45)
    m_cream = make_mat("FlowerCream", 0xfff3d6, roughness=0.45)
    m_gold = make_mat("FlowerGold", 0xffd166, roughness=0.4)
    m_center = make_mat("FlowerCore", 0xf59e0b, roughness=0.4)

    add_torus("Vine", 0.205, 0.022, loc=(0, 0, 0.01), mat=m_leaf)
    petal_mats = [m_pink, m_cream, m_gold, m_pink, m_cream, m_pink, m_gold]
    for i in range(7):
        a = -math.pi * 0.5 + (2 * math.pi * i) / 7.0
        fx = math.cos(a) * 0.21
        fy = math.sin(a) * 0.21
        fz = 0.032
        pm = petal_mats[i % len(petal_mats)]
        add_sphere(f"Core_{i}", 0.025, loc=(fx, fy, fz + 0.01), segs=10, rings=8, mat=m_center)
        for p in range(5):
            pa = (2 * math.pi * p) / 5.0
            add_sphere(f"Petal_{i}_{p}", 0.028,
                       loc=(fx + math.cos(pa) * 0.034, fy + math.sin(pa) * 0.034, fz),
                       scale=(1.0, 1.0, 0.55), segs=8, rings=6, mat=pm)
        # Small flanking green leaf
        la = a + 0.42
        add_sphere(f"Leaf_{i}", 0.036, loc=(math.cos(la) * 0.21, math.sin(la) * 0.21, 0.015),
                   scale=(1.4, 0.6, 0.35), rot=(0, 0, la), segs=8, rings=6, mat=m_leaf)
    export_acc_glb("acc_flower-crown.glb")


def build_acc_halo():
    clear_scene()
    m_halo = make_mat("HaloGold", 0xffe066, roughness=0.18, metallic=0.35, emission=0xffd43b, emission_strength=0.95)
    add_torus("HaloRing", 0.19, 0.028, loc=(0, 0, 0.20), major_seg=28, minor_seg=12, mat=m_halo)
    export_acc_glb("acc_halo.glb")


def build_acc_crown():
    clear_scene()
    m_gold = make_mat("CrownGold", 0xffca28, roughness=0.22, metallic=0.65)
    m_velvet = make_mat("CrownVelvet", 0xc81e3a, roughness=0.65)
    m_ruby = make_mat("GemRuby", 0xff2a7a, roughness=0.15, emission=0xff2a7a, emission_strength=0.4)
    m_sapphire = make_mat("GemSapphire", 0x00d2ff, roughness=0.15, emission=0x00d2ff, emission_strength=0.4)

    add_cyl("BaseBand", 0.155, 0.095, loc=(0, 0, 0.055), verts=20, mat=m_gold)
    add_sphere("VelvetCap", 0.135, loc=(0, 0, 0.085), scale=(1.0, 1.0, 0.62), mat=m_velvet)
    for i in range(6):
        a = -math.pi * 0.5 + (2 * math.pi * i) / 6.0
        px = math.cos(a) * 0.145
        py = math.sin(a) * 0.145
        add_cone(f"Spire_{i}", 0.045, 0.01, 0.13, loc=(px, py, 0.145), verts=10, mat=m_gold)
        add_sphere(f"Pearl_{i}", 0.024, loc=(px, py, 0.215), segs=10, rings=8, mat=m_gold)
        add_sphere(f"Gem_{i}", 0.024, loc=(math.cos(a) * 0.16, math.sin(a) * 0.16, 0.055),
                   segs=10, rings=8, mat=m_ruby if i % 2 == 0 else m_sapphire)
    export_acc_glb("acc_crown.glb")


def build_acc_bow_tie():
    clear_scene()
    m_red = make_mat("BowRed", 0xe63946, roughness=0.42)
    m_band = make_mat("BowBand", 0x9b1c2c, roughness=0.5)
    add_torus("NeckBand", 0.195, 0.024, loc=(0, 0.06, 0.0), rot=(0.25, 0, 0), mat=m_band)
    # Crisp pleated bow sitting right under chin (-Y = front!)
    add_sphere("CenterKnot", 0.042, loc=(0, -0.145, -0.02), scale=(0.85, 0.85, 0.95), mat=m_red)
    for sx, tag in ((-1, "L"), (1, "R")):
        add_cone(f"Wing_{tag}", 0.068, 0.024, 0.135,
                 loc=(sx * 0.082, -0.145, -0.02),
                 rot=(0, sx * math.pi * 0.5, 0),
                 scale=(1.0, 0.55, 1.0), verts=12, mat=m_red)
    export_acc_glb("acc_bow-tie.glb")


def build_acc_scarf():
    clear_scene()
    m_red = make_mat("ScarfRed", 0xd62828, roughness=0.72)
    m_cream = make_mat("ScarfCream", 0xfff3d6, roughness=0.72)
    add_torus("ScarfWrap", 0.215, 0.062, loc=(0, 0.055, 0.01), rot=(0.22, 0, 0), mat=m_red)
    add_torus("ScarfTrim", 0.225, 0.02, loc=(0, 0.055, 0.035), rot=(0.22, 0, 0), mat=m_cream)
    # Draped front scarf tail hanging down over chest (-Y)
    add_box("ScarfTail", (0.105, 0.042, 0.22), loc=(0.065, -0.17, -0.11), rot=(-0.22, 0.12, 0), bevel=0.014, mat=m_red)
    add_box("ScarfStripe", (0.11, 0.046, 0.032), loc=(0.065, -0.18, -0.175), rot=(-0.22, 0.12, 0), bevel=0.008, mat=m_cream)
    export_acc_glb("acc_scarf.glb")


def build_acc_muffler():
    clear_scene()
    m_dark = make_mat("ChessDark", 0x1e293b, roughness=0.68)
    m_cream = make_mat("ChessCream", 0xf8fafc, roughness=0.68)
    m_gold = make_mat("ChessGold", 0xf59e0b, roughness=0.6)
    # Alternating checkered bead blocks around the neck
    for i in range(14):
        a = (2 * math.pi * i) / 14.0
        add_box(f"Check_{i}", (0.088, 0.088, 0.092),
                loc=(math.sin(a) * 0.215, 0.055 - math.cos(a) * 0.215, 0.01 + math.cos(a) * 0.02),
                rot=(0.18, 0, a), bevel=0.018,
                mat=m_dark if i % 2 == 0 else m_cream)
    # Hanging checkered end
    for k in range(3):
        add_box(f"TailCheckL_{k}", (0.052, 0.04, 0.058), loc=(-0.055, -0.175, -0.07 - k * 0.058), bevel=0.008,
                mat=m_dark if k % 2 == 0 else m_cream)
        add_box(f"TailCheckR_{k}", (0.052, 0.04, 0.058), loc=(-0.003, -0.175, -0.07 - k * 0.058), bevel=0.008,
                mat=m_cream if k % 2 == 0 else m_dark)
    add_box("Fringe", (0.105, 0.036, 0.022), loc=(-0.03, -0.175, -0.225), bevel=0.005, mat=m_gold)
    export_acc_glb("acc_muffler.glb")


def build_acc_necklace_pearl():
    clear_scene()
    m_pearl = make_mat("PearlWhite", 0xfffdf9, roughness=0.14, metallic=0.18, emission=0xffffff, emission_strength=0.12)
    m_gold = make_mat("CharmGold", 0xffd166, roughness=0.22, metallic=0.6)
    for i in range(16):
        a = (2 * math.pi * i) / 16.0
        add_sphere(f"Pearl_{i}", 0.034,
                   loc=(math.sin(a) * 0.215, 0.055 - math.cos(a) * 0.215, -0.01 + math.cos(a) * -0.03),
                   segs=12, rings=8, mat=m_pearl)
    # Cute golden center charm
    add_sphere("Pendant", 0.042, loc=(0, -0.17, -0.08), scale=(1.0, 0.55, 1.1), mat=m_gold)
    export_acc_glb("acc_necklace-pearl.glb")


def build_acc_glasses():
    clear_scene()
    m_frame = make_mat("FrameBlack", 0x1a1a22, roughness=0.25, metallic=0.35)
    m_lens = make_mat("LensTint", 0x0f172a, roughness=0.08, metallic=0.55)
    m_shine = make_mat("LensShine", 0x38bdf8, roughness=0.1, emission=0x7dd3fc, emission_strength=0.75)
    m_gold = make_mat("FrameGold", 0xffd166, roughness=0.25, metallic=0.6)

    for sx, tag in ((-1, "L"), (1, "R")):
        add_box(f"Rim_{tag}", (0.145, 0.034, 0.095), loc=(sx * 0.105, -0.015, 0.015), bevel=0.014, mat=m_frame)
        add_box(f"Lens_{tag}", (0.12, 0.038, 0.072), loc=(sx * 0.105, -0.018, 0.015), bevel=0.01, mat=m_lens)
        add_box(f"Glint_{tag}", (0.045, 0.042, 0.014), loc=(sx * 0.105 - 0.02, -0.022, 0.03), rot=(0, 0.45, 0), bevel=0.003, mat=m_shine)
        # Side temple arms extending back (+Y)
        add_box(f"Arm_{tag}", (0.018, 0.20, 0.02), loc=(sx * 0.185, 0.085, 0.025), bevel=0.004, mat=m_frame)
    # Gold nose bridge
    add_box("Bridge", (0.075, 0.025, 0.022), loc=(0, -0.02, 0.028), bevel=0.005, mat=m_gold)
    export_acc_glb("acc_glasses.glb")


def build_acc_mask_fox():
    clear_scene()
    m_white = make_mat("FoxWhite", 0xfffaf0, roughness=0.32)
    m_red = make_mat("FoxRed", 0xd62828, roughness=0.38)
    m_dark = make_mat("FoxEye", 0x1b1514, roughness=0.25)
    m_gold = make_mat("FoxGold", 0xffca28, roughness=0.28, metallic=0.5)

    # Worn stylishly angled slightly up on the face/forehead like Kitsune festival mask!
    add_sphere("MaskBase", 0.215, loc=(0, -0.02, 0.045), scale=(1.08, 0.42, 0.92), mat=m_white)
    # Pointed fox mask ears
    for sx, tag in ((-1, "L"), (1, "R")):
        add_cone(f"FoxEar_{tag}", 0.078, 0.012, 0.16,
                 loc=(sx * 0.135, -0.01, 0.235), rot=(0.15, sx * 0.22, 0),
                 scale=(1.0, 0.42, 1.0), verts=12, mat=m_white)
        add_cone(f"FoxEarIn_{tag}", 0.048, 0.008, 0.105,
                 loc=(sx * 0.135, -0.036, 0.23), rot=(0.15, sx * 0.22, 0),
                 scale=(1.0, 0.3, 1.0), verts=10, mat=m_red)
        # Slanted kitsune eyes + crimson markings
        add_box(f"EyeSlit_{tag}", (0.085, 0.028, 0.028), loc=(sx * 0.09, -0.10, 0.055),
                rot=(0, sx * 0.28, -sx * 0.22), bevel=0.008, mat=m_dark)
        add_box(f"RedStroke_{tag}", (0.095, 0.024, 0.018), loc=(sx * 0.10, -0.096, 0.025),
                rot=(0, sx * 0.32, -sx * 0.22), bevel=0.005, mat=m_red)
        # Side gold-bead crimson tassels (matching shiba-mask-fox.webp!)
        add_sphere(f"Bead1_{tag}", 0.02, loc=(sx * 0.235, 0.0, 0.03), mat=m_gold)
        add_sphere(f"Bead2_{tag}", 0.02, loc=(sx * 0.245, 0.0, -0.01), mat=m_gold)
        add_cone(f"Tassel_{tag}", 0.032, 0.012, 0.085, loc=(sx * 0.25, 0.0, -0.068), verts=10, mat=m_red)
    # Crimson forehead flame mark & tiny black fox nose
    add_cone("ForeheadFlame", 0.038, 0.008, 0.095, loc=(0, -0.095, 0.145), scale=(1.0, 0.35, 1.0), verts=10, mat=m_red)
    add_sphere("FoxNose", 0.026, loc=(0, -0.105, -0.03), scale=(1.2, 0.6, 0.8), mat=m_dark)
    export_acc_glb("acc_mask-fox.glb")


def build_acc_mask_oni():
    clear_scene()
    m_red = make_mat("OniRed", 0xdc2626, roughness=0.35)
    m_gold = make_mat("OniGold", 0xffca28, roughness=0.25, metallic=0.45)
    m_dark = make_mat("OniDark", 0x1e1818, roughness=0.35)
    m_ivory = make_mat("OniIvory", 0xfff8e7, roughness=0.3)

    add_sphere("OniFace", 0.21, loc=(0, -0.02, 0.045), scale=(1.08, 0.45, 0.92), mat=m_red)
    for sx, tag in ((-1, "L"), (1, "R")):
        # Golden oni horns
        add_cone(f"OniHorn_{tag}", 0.044, 0.008, 0.14,
                 loc=(sx * 0.095, -0.03, 0.235), rot=(-0.22, sx * 0.22, 0), verts=10, mat=m_gold)
        # Bushy dark angled eyebrows & fierce gold eyes
        add_box(f"OniBrow_{tag}", (0.095, 0.032, 0.028), loc=(sx * 0.085, -0.102, 0.11),
                rot=(0, -sx * 0.32, -sx * 0.15), bevel=0.008, mat=m_dark)
        add_sphere(f"OniEye_{tag}", 0.034, loc=(sx * 0.085, -0.098, 0.065), scale=(1.1, 0.55, 0.85), mat=m_gold)
        add_sphere(f"OniPupil_{tag}", 0.016, loc=(sx * 0.085, -0.114, 0.065), mat=m_dark)
        # Ivory fangs
        add_cone(f"Fang_{tag}", 0.022, 0.005, 0.065, loc=(sx * 0.062, -0.102, -0.04),
                 rot=(0, 0, 0), verts=10, mat=m_ivory)
    add_box("OniMouth", (0.16, 0.03, 0.045), loc=(0, -0.095, -0.055), bevel=0.012, mat=m_dark)
    export_acc_glb("acc_mask-oni.glb")


def build_acc_earring_gold():
    # Single gleaming gold hoop+drop earring — mounted on BOTH SocketEarL & SocketEarR!
    clear_scene()
    m_gold = make_mat("EarringGold", 0xffca28, roughness=0.18, metallic=0.75, emission=0xffb703, emission_strength=0.22)
    add_torus("Hoop", 0.048, 0.012, loc=(0, 0, -0.04), rot=(0, math.pi * 0.5, 0), major_seg=18, minor_seg=8, mat=m_gold)
    add_sphere("DropGem", 0.026, loc=(0, 0, -0.102), scale=(0.9, 0.9, 1.35), segs=10, rings=8, mat=m_gold)
    export_acc_glb("acc_earring-gold.glb")


def build_acc_stud_ear():
    # Sparkling faceted diamond stud — mounted on BOTH SocketEarL & SocketEarR!
    clear_scene()
    m_diamond = make_mat("DiamondCyan", 0xa5f3fc, roughness=0.06, metallic=0.25, emission=0x67e8f9, emission_strength=0.85)
    m_gold = make_mat("StudGold", 0xffd166, roughness=0.22, metallic=0.7)
    add_cyl("Bezel", 0.042, 0.018, loc=(0, 0, 0), rot=(0, math.pi * 0.5, 0), verts=8, mat=m_gold)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.046, location=(0, 0, 0))
    gem = bpy.context.active_object
    gem.name = "Diamond"
    set_mat(gem, m_diamond)
    export_acc_glb("acc_stud-ear.glb")


def build_acc_cape():
    clear_scene()
    m_red = make_mat("CapeRed", 0xdc2626, roughness=0.45)
    m_red_in = make_mat("CapeRedDark", 0x991b1b, roughness=0.55)
    m_gold = make_mat("CapeGold", 0xffca28, roughness=0.22, metallic=0.6)

    # Collar strap around neck + golden hero star medallion clasp in front (-Y)
    add_torus("Collar", 0.215, 0.032, loc=(0, -0.16, 0.10), rot=(0.35, 0, 0), mat=m_red)
    add_cyl("Clasp", 0.062, 0.028, loc=(0, -0.35, 0.02), rot=(math.pi * 0.5, 0, 0), verts=16, mat=m_gold)
    add_sphere("ClaspStar", 0.032, loc=(0, -0.365, 0.02), scale=(1.2, 0.5, 1.2), mat=m_red)

    # Billowing superhero cape draping smoothly over back (+Y) and flaring behind tail
    mesh = bpy.data.meshes.new("HeroCape")
    obj = bpy.data.objects.new("HeroCape", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()

    rows = []
    # Build 6 curved cross-section arcs from shoulders (-0.12) to billowing back (+0.48)
    sections = [
        # (y, z_top, half_width, arch_drop, wave)
        (-0.14, 0.225, 0.19, 0.09, 0.0),
        (-0.02, 0.255, 0.24, 0.14, 0.01),
        (0.10,  0.265, 0.28, 0.17, 0.015),
        (0.24,  0.255, 0.32, 0.18, 0.02),
        (0.38,  0.225, 0.36, 0.17, 0.028),
        (0.50,  0.165, 0.40, 0.14, 0.035),
    ]
    cols = 11
    for y, zt, hw, drop, wave in sections:
        row = []
        for c in range(cols):
            u = (c / (cols - 1)) * 2.0 - 1.0  # -1..+1
            x = u * hw
            z = zt - (u * u) * drop + math.cos(u * math.pi * 2.0) * wave
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)

    for r in range(len(rows) - 1):
        for c in range(cols - 1):
            bm.faces.new((rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]))

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    # Give cape crisp real 3D thickness via Solidify modifier!
    mod = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    mod.thickness = 0.028
    mod.offset = 0.0
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(obj)
    set_mat(obj, m_red)
    export_acc_glb("acc_cape.glb")


def build_acc_hakama():
    clear_scene()
    m_navy = make_mat("HakamaNavy", 0x1e2942, roughness=0.6)
    m_stripe = make_mat("HakamaStripe", 0xe2e8f0, roughness=0.55)
    m_obi = make_mat("HakamaObi", 0x334155, roughness=0.55)

    # Traditional indigo kimono jacket & pleated hakama wrap around torso
    add_capsule("KimonoWrap", 0.255, 0.33, loc=(0, 0.02, -0.01), rot=(math.pi * 0.5, 0, 0),
                scale=(1.04, 1.0, 0.96), mat=m_navy)
    # Crisp white vertical pinstripe ribs (iconic look from shiba-hakama.webp!)
    for i in range(10):
        a = (2 * math.pi * i) / 10.0
        add_box(f"Stripe_{i}", (0.014, 0.34, 0.02),
                loc=(math.sin(a) * 0.255, 0.02, -0.01 + math.cos(a) * 0.245),
                rot=(0, a, 0), bevel=0.003, mat=m_stripe)
    # Crossed white/indigo kimono V-collar in front
    add_box("CollarL", (0.042, 0.16, 0.022), loc=(-0.07, -0.175, 0.08), rot=(0.45, 0.35, -0.55), bevel=0.006, mat=m_stripe)
    add_box("CollarR", (0.042, 0.16, 0.022), loc=(0.07, -0.175, 0.08), rot=(0.45, -0.35, 0.55), bevel=0.006, mat=m_stripe)
    # Obi belt around waist + front knot
    add_torus("ObiBelt", 0.255, 0.036, loc=(0, 0.0, -0.005), rot=(0, math.pi * 0.5, 0), scale=(1.0, 1.05, 1.0), mat=m_obi)
    add_box("ObiKnot", (0.085, 0.045, 0.055), loc=(0, -0.255, -0.05), bevel=0.012, mat=m_stripe)
    # Pleated lower hakama skirt flaps along flanks
    for sx, tag in ((-1, "L"), (1, "R")):
        add_box(f"Skirt_{tag}", (0.065, 0.34, 0.17), loc=(sx * 0.225, 0.04, -0.115),
                rot=(0, -sx * 0.22, 0), bevel=0.015, mat=m_navy)
    export_acc_glb("acc_hakama.glb")


def build_acc_armor_samurai():
    clear_scene()
    m_crimson = make_mat("SamuraiRed", 0xa81822, roughness=0.32, metallic=0.2)
    m_gold = make_mat("SamuraiGold", 0xfbbf24, roughness=0.22, metallic=0.65)
    m_dark = make_mat("SamuraiCord", 0x1e1b18, roughness=0.55)

    # Layered O-Yoroi torso cuirass (Do)
    add_capsule("DoPlate", 0.258, 0.30, loc=(0, 0.01, 0.01), rot=(math.pi * 0.5, 0, 0),
                scale=(1.04, 1.0, 0.96), mat=m_crimson)
    # Gold armored rib bands across the back/chest
    for y_off in (-0.11, -0.02, 0.07, 0.15):
        add_torus(f"GoldRib_{y_off}", 0.256, 0.016, loc=(0, y_off, 0.01), rot=(0, math.pi * 0.5, 0), mat=m_gold)
    # Front golden chest crest plate
    add_box("ChestCrest", (0.16, 0.045, 0.11), loc=(0, -0.245, 0.02), rot=(0.25, 0, 0), bevel=0.012, mat=m_gold)
    add_sphere("CrestGem", 0.032, loc=(0, -0.268, 0.02), mat=m_crimson)
    # Layered Sode shoulder pauldrons (matching shiba-armor-samurai.webp!)
    for sx, tag in ((-1, "L"), (1, "R")):
        for tier in range(3):
            add_box(f"Sode_{tag}_{tier}", (0.055, 0.175, 0.052),
                    loc=(sx * (0.255 + tier * 0.016), -0.07, 0.075 - tier * 0.052),
                    rot=(0, -sx * 0.25, 0), bevel=0.01,
                    mat=m_crimson if tier % 2 == 0 else m_gold)
        # Kusazuri hip tasset plates
        add_box(f"Kusazuri_{tag}", (0.045, 0.18, 0.11),
                loc=(sx * 0.25, 0.12, -0.07), rot=(0, -sx * 0.22, 0), bevel=0.01, mat=m_crimson)
        add_box(f"KusazuriTrim_{tag}", (0.05, 0.185, 0.022),
                loc=(sx * 0.256, 0.12, -0.12), rot=(0, -sx * 0.22, 0), bevel=0.005, mat=m_gold)
    # Waist rope cord
    add_torus("WaistCord", 0.262, 0.018, loc=(0, 0.02, -0.03), rot=(0, math.pi * 0.5, 0), mat=m_dark)
    export_acc_glb("acc_armor-samurai.glb")


# =====================================================================
# PREVIEW RENDERER (Verifies all 4 breeds + sample equipped costumes visually!)
# =====================================================================
def render_preview():
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.film_transparent = False
    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.color = (0.88, 0.94, 0.99)

    breeds = [
        ("dog_shiba.glb", -1.65, "acc_armor-samurai.glb", "SocketBody"),
        ("dog_poodle.glb", -0.55, "acc_flower-crown.glb", "SocketHead"),
        ("dog_beagle.glb", 0.55, "acc_cape.glb", "SocketBody"),
        ("dog_pomeranian.glb", 1.65, "acc_crown.glb", "SocketHead"),
    ]
    row3 = [
        ("dog_shiba.glb", -1.65, "acc_mask-fox.glb", "SocketFace"),
        ("dog_poodle.glb", -0.55, "acc_glasses.glb", "SocketFace"),
        ("dog_beagle.glb", 0.55, "acc_hakama.glb", "SocketBody"),
        ("dog_pomeranian.glb", 1.65, "acc_hat-santa.glb", "SocketHead"),
    ]

    def spawn_dog(dog_file, loc, yaw, acc_file=None, sock_name=None):
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, dog_file))
        all_imported = list(bpy.context.selected_objects)
        roots = [o for o in all_imported if o.parent is None]
        for r in roots:
            r.location = loc
            r.rotation_euler = (0, 0, yaw)
        bpy.context.view_layer.update()
        if acc_file and sock_name:
            sock = next((o for o in all_imported if o.name.startswith(sock_name)), None)
            if sock:
                bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, acc_file))
                acc_roots = [o for o in bpy.context.selected_objects if o.parent is None]
                for ar in acc_roots:
                    ar.parent = sock
                    ar.location = (0, 0, 0)
                    ar.rotation_euler = (0, 0, 0)

    # Row 1 (front): Bare 4 breeds at 3/4 view showing faces, ears, coats, tails
    for dog_file, xpos, _, _ in breeds:
        spawn_dog(dog_file, (xpos, -0.95, 0.0), 0.55)
    # Row 2 (middle): Equipped 4 breeds (Samurai Armor, Flower Crown, Hero Cape, Royal Crown)
    for dog_file, xpos, acc_file, sock_name in breeds:
        spawn_dog(dog_file, (xpos, 0.35, 0.0), 0.45, acc_file, sock_name)
    # Row 3 (back): Equipped 4 breeds (Fox Mask, Sunglasses, Hakama, Santa Hat)
    for dog_file, xpos, acc_file, sock_name in row3:
        spawn_dog(dog_file, (xpos, 1.65, 0.0), 0.35, acc_file, sock_name)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 42
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (0.0, -4.6, 3.05)
    direction = Vector((0.0, 0.35, 0.45)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    out_png = os.path.join(PREVIEW_DIR, "dogs_and_accessories_preview.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print("RENDERED PREVIEW:", out_png)


def main():
    build_dog_shiba()
    build_dog_poodle()
    build_dog_beagle()
    build_dog_pomeranian()

    build_acc_bandana()
    build_acc_hat_cap()
    build_acc_hachimaki()
    build_acc_hat_santa()
    build_acc_horns()
    build_acc_flower_crown()
    build_acc_halo()
    build_acc_crown()
    build_acc_bow_tie()
    build_acc_scarf()
    build_acc_muffler()
    build_acc_necklace_pearl()
    build_acc_glasses()
    build_acc_mask_fox()
    build_acc_mask_oni()
    build_acc_earring_gold()
    build_acc_stud_ear()
    build_acc_cape()
    build_acc_hakama()
    build_acc_armor_samurai()

    if "--preview" in sys.argv:
        render_preview()


if __name__ == "__main__":
    main()

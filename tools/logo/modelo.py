# Render del icono: el repartidor aguantando la torre. python tools/logo/modelo.py salida.png tamaño muestras
import bpy, bmesh, sys, math
from math import sin, cos, pi, radians as rad
from mathutils import Vector, Matrix
out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles')
sc = bpy.context.scene; col = sc.collection
lin = lambda h: tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
def mat(name, c, rough=0.4, metal=0.0, coat=0.35, sss=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; I = m.node_tree.nodes['Principled BSDF'].inputs; I['Base Color'].default_value = lin(c); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = 0.12
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Scale'].default_value = 0.12
    if emit: I['Emission Color'].default_value = lin(c); I['Emission Strength'].default_value = emit
    return m
M = dict(skin=mat('skin', '#e59a66', 0.42, sss=0.15), skin2=mat('skin2', '#c9744a', 0.42, sss=0.1), cheek=mat('cheek', '#ff6b4f', 0.6, coat=0), white=mat('white', '#ffffff', 0.28, emit=0.03), red=mat('red', '#ff2f24', 0.32), orange=mat('orange', '#ff6a00', 0.45, sss=0.05), blue=mat('blue', '#2f5da8', 0.45), band=mat('band', '#fff27a', 0.35, emit=0.35),
         ink=mat('ink', '#24141a', 0.45, coat=0.15), pupil=mat('pupil', '#160b10', 0.12, coat=1), shine=mat('shine', '#ffffff', 0.3, emit=2), mouth=mat('mouth', '#6d1420', 0.6), gold=mat('gold', '#ffb905', 0.24, 0.6, 0.7), cream=mat('cream', '#ffe6bf', 0.45), yellow=mat('yellow', '#ffc814', 0.4), pink=mat('pink', '#e5157c', 0.35), glow=mat('glow', '#ffd84a', 0.3, emit=0.75), glass=mat('glass', '#4fd8ff', 0.1, coat=1, emit=0.25), steel=mat('steel', '#dfe6ee', 0.25, 0.5), bulb=mat('bulb', '#ffe04a', 0.3, emit=0.6), bill=mat('bill', '#22b455', 0.5), bill2=mat('bill2', '#c8f7c4', 0.5), gris=mat('gris', '#4a3a44', 0.45, coat=0.2), neon=mat('neon', '#27f0e6', 0.3, emit=0.9), wood=mat('wood', '#c4622d', 0.45), drop=mat('drop', '#6fdcff', 0.08, coat=1, emit=0.25))
# Contorno de tinta como el del juego: una copia inflada que solo ve la cámara
inkm = bpy.data.materials.new('hull'); inkm.use_nodes = True; nt = inkm.node_tree; nt.nodes.clear(); o_ = nt.nodes.new('ShaderNodeOutputMaterial'); mx = nt.nodes.new('ShaderNodeMixShader'); ge = nt.nodes.new('ShaderNodeNewGeometry'); em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); em.inputs[0].default_value = lin('#2a141c')
nt.links.new(ge.outputs['Backfacing'], mx.inputs[0]); nt.links.new(em.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs[0])
HULL = []
def smooth(me):
    for p in me.polygons: p.use_smooth = True
def obj(me, m, par=None, h=0.05):
    o = bpy.data.objects.new('o', me); col.objects.link(o)
    if m: me.materials.append(m)
    if par: o.parent = par
    if h: HULL.append((o, h))
    return o
def empty(par=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new('e', None); col.objects.link(e); e.location = loc; e.rotation_euler = rot
    if par: e.parent = par
    return e
def ball(r, loc, m, par=None, s=(1, 1, 1), rot=(0, 0, 0), h=0.05, cut=None, thick=0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=48, radius=r)
    if cut: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=cut[0], plane_no=cut[1], clear_inner=True); bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=0)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, m, par, h); o.location = loc; o.scale = s; o.rotation_euler = rot
    if thick: q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = thick; q.offset = -1
    return o
def box(sx, sy, sz, b, loc, m, par=None, rot=(0, 0, 0), h=0.05):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=8, profile=0.5, affect='EDGES'); me = bpy.data.meshes.new('x'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, m, par, h); o.location = loc; o.rotation_euler = rot; return o
def tube(pts, r, m, par=None, h=0.05, res=24):   # tubo por puntos, con radio por punto y puntas redondas
    pts = [Vector(p) for p in pts]; r = r if isinstance(r, (list, tuple)) else [r] * len(pts); P, R = [], []
    ext = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    for i in range(1, len(ext) - 2):
        for k in range(res): t = k / res; a, b, c, d = ext[i - 1:i + 3]; P.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); R.append(r[i - 1] * (1 - t) + r[i] * t)
    P.append(pts[-1]); R.append(r[-1]); bm = bmesh.new(); rings = []; T0 = (P[1] - P[0]).normalized(); T1 = (P[-1] - P[-2]).normalized()
    cap = lambda c, T, rr, s: [(c + T * s * rr * sin(a), rr * cos(a)) for a in [pi / 2 * q / 8 for q in range(8, 0, -1)]]
    seq = [(c, q, T0) for c, q in cap(P[0], T0, R[0], -1)] + [(P[i], R[i], (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()) for i in range(len(P))] + [(c, q, T1) for c, q in reversed(cap(P[-1], T1, R[-1], 1))]
    up = Vector((0, -1, 0.01)).normalized()
    for c, q, T in seq:
        u = up.cross(T).normalized(); v = T.cross(u); rings.append([bm.verts.new(c + (u * cos(a) + v * sin(a)) * max(q, 1e-3)) for a in [2 * pi * j / 32 for j in range(32)]])
    for a, b in zip(rings, rings[1:]):
        for j in range(32): bm.faces.new((a[j], a[(j + 1) % 32], b[(j + 1) % 32], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); smooth(me); return obj(me, m, par, h)
def slab(pts, depth, b, loc, m, par=None, rot=(rad(90), 0, 0), h=0):
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth; cu.bevel_depth = b; cu.bevel_resolution = 4; cu.offset = -b; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
    for p, (x, y) in zip(sp.points, pts): p.co = (x, y, 0, 1)
    o = bpy.data.objects.new('s', cu); col.objects.link(o); cu.materials.append(m); o.location = loc; o.rotation_euler = rot
    if par: o.parent = par
    return o

root = empty(rot=(0, 0, rad(-8)))
# ---------- Repartidor ----------
who = empty(root, (0, 0, 0), (0, rad(-4), 0)); head = empty(who, (0, -0.2, 0.05), (rad(-7), rad(-7), rad(5))); head.scale = (1.36,) * 3
ball(1.0, (0, 0, 0), M['skin'], head, (1.03, 0.97, 0.97))
for s in (-1, 1): ball(0.24, (s * 1.0, 0.05, -0.1), M['skin'], head, (0.7, 0.8, 1)); ball(0.13, (s * 1.08, -0.06, -0.1), M['skin2'], head, (0.6, 0.6, 1), h=0)
# casco blanco con banda roja
ball(1.1, (0, 0.04, 0.27), M['white'], head, (1.02, 1.02, 0.98), cut=((0, 0, 0.27), (0, 0, 1)))
bpy.ops.mesh.primitive_torus_add(major_radius=1.09, minor_radius=0.085, major_segments=96, minor_segments=20); o = bpy.context.object; o.parent = head; o.location = (0, 0.04, 0.56); o.scale = (1.02, 1.02, 1.25); smooth(o.data); o.data.materials.append(M['red']); HULL.append((o, 0.035))
for x, r in ((0, 0.085), (-0.42, 0.06), (0.42, 0.06)):
    R = math.sqrt(1.13 ** 2 - x * x); tube([(x * 1.02, -R * cos(a) * 1.02, 0.27 + R * sin(a) * 0.98) for a in [rad(q) for q in (22, 45, 70, 95, 120, 150)]], r, M['red'], head, h=0.02, res=8)
slab([(-0.62, 0), (-0.55, 0.16), (0.55, 0.16), (0.62, 0), (0.4, -0.12), (-0.4, -0.12)], 0.05, 0.04, (0, -1.14, 0.6), M['white'], head, (rad(16), 0, 0))
# ojos enormes con borde de tinta, mirando a la torre; cejas de apuro
for s in (-1, 1):
    x = 0.39 * s; R = (rad(-4), 0, rad(20 * s)); ball(0.385, (x, -0.775, -0.02), M['ink'], head, (0.96, 0.4, 1.08), R, h=0); ball(0.355, (x, -0.80, -0.02), M['white'], head, (0.95, 0.5, 1.08), R, h=0); tube([(s * 0.12, -1.04, 0.47), (s * 0.4, -1.0, 0.455), (s * 0.68, -0.84, 0.34)], [0.05, 0.08, 0.05], M['ink'], head, h=0)
    ball(0.2, (x + 0.08, -0.945, 0.09), M['pupil'], head, (0.95, 0.38, 1.05), (rad(-10), 0, rad(16 * s)), h=0); ball(0.07, (x + 0.03, -1.014, 0.17), M['shine'], head, (1, 0.5, 1), h=0); ball(0.036, (x + 0.145, -1.002, 0.02), M['shine'], head, (1, 0.5, 1), h=0)
    ball(0.17, (s * 0.72, -0.66, -0.4), M['cheek'], head, (1, 0.35, 0.8), (0, 0, rad(44 * s)), h=0)
ball(0.135, (0.0, -1.0, -0.23), M['skin2'], head, (1.1, 0.9, 0.9), h=0.025)
# dientes apretados: la torre pesa
def on(x, z): return -math.sqrt(max(0, 0.985 ** 2 - x * x * 0.94 - z * z))
def strip(x0, x1, t, b, m, dy, n=24, rz=6):
    bm = bmesh.new(); g = []
    for j in range(rz + 1):
        r = []
        for i in range(n + 1): x = x0 + (x1 - x0) * i / n; z = b(x) + (t(x) - b(x)) * j / rz; r.append(bm.verts.new((x, on(x, z) * 0.97 - dy, z)))
        g.append(r)
    for a, c in zip(g, g[1:]):
        for i in range(n): bm.faces.new((a[i], a[i + 1], c[i + 1], c[i]))
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, m, head, 0); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = 0.05; q.offset = 0; e = o.modifiers.new('b', 'BEVEL'); e.width = 0.018; e.segments = 3; e.limit_method = 'ANGLE'; e.angle_limit = rad(50); return o
prof = lambda x: max(0, 1 - abs((x - 0.02) / 0.42) ** 3.4) ** 0.6; mt = lambda g: (lambda x: -0.50 + 0.03 * (x / 0.42) ** 2 + 0.05 * x + g * prof(x)); mb = lambda g: (lambda x: -0.51 + 0.03 * (x / 0.42) ** 2 + 0.05 * x - (0.2 + g) * prof(x))
strip(-0.40, 0.44, mt(0.05), mb(0.05), M['ink'], 0.0, 40)
E = [-0.355, -0.18, 0.02, 0.22, 0.395]
for i in range(4):
    a, b = E[i] + 0.008, E[i + 1] - 0.008; mid = lambda x: (mt(0)(x) + mb(0)(x)) / 2 + 0.01
    strip(a, b, mt(-0.005), lambda x: mid(x) + 0.007, M['white'], 0.03, 8, 4); strip(a, b, lambda x: mid(x) - 0.007, mb(-0.005), M['white'], 0.03, 8, 4)
# cuerpo con chaleco
box(1.55, 1.05, 1.9, 0.42, (0, 0.2, -2.0), M['orange'], who)
for s in (-1, 1): box(0.2, 0.1, 1.5, 0.04, (s * 0.4, -0.36, -1.9), M['band'], who, h=0.02)
# brazos arriba
TZ = 2.12
for s in (-1, 1):
    tube([(s * 0.7, 0.15, -1.25), (s * 1.7, 0.05, -0.95), (s * 2.2, -0.1, -0.1)], [0.36, 0.35, 0.31], M['orange'], who)
    tube([(s * 2.2, -0.1, -0.08), (s * 2.25, -0.2, 0.62), (s * 2.03, -0.24, 1.35)], [0.25, 0.23, 0.22], M['skin'], who); tube([(s * 2.08, -0.24, 1.22), (s * 2.03, -0.24, 1.38)], 0.27, M['blue'], who)
    ball(0.42, (s * 1.93, -0.28, 1.7), M['white'], who, (1, 0.9, 0.95))
    for k in range(3): tube([(s * (1.67 + 0.26 * k), -0.58, 1.7), (s * (1.66 + 0.27 * k), -0.72, 1.92), (s * (1.66 + 0.27 * k), -0.7, 2.14)], 0.13, M['white'], who, h=0.025, res=8)

# ---------- Torre ----------
WF, HF = 3.45, 1.42; tow = empty(root, (0, 0.1, TZ), (0, rad(2), 0)); yaw = rad(-24)
def faces(par, fn):   # misma fachada en las cuatro caras
    for k in range(4): fn(empty(par, rot=(0, 0, k * pi / 2)))
def plate(e): box(WF + 0.36, WF + 0.36, 0.17, 0.07, (0, 0, 0.085), M['ink'], e)
def awning(half, y0, z0, n, par):
    P = [(0.0, 0.0), (0.14, -0.03), (0.28, -0.09), (0.4, -0.17), (0.48, -0.26), (0.5, -0.32)]; U = 14
    for i in range(n):
        bm = bmesh.new(); g = []
        for v in range(len(P) + 5):
            q_ = []
            for k in range(U + 1):
                u = (i + k / U) / n * 2 - 1; q = k / U * 2 - 1
                if v < len(P): py, pz = P[v]
                else: t = (v - len(P) + 1) / 5; py = 0.5 + 0.01 * t; pz = -0.32 - t * (0.05 + 0.2 * math.sqrt(max(0, 1 - (q * 0.97) ** 2)))
                bu = 0.035 * (1 - q * q); q_.append(bm.verts.new((u * (half + py), -(y0 + py) - bu, z0 + pz + bu)))
            g.append(q_)
        for a, b in zip(g, g[1:]):
            for k in range(U): bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
        me = bpy.data.meshes.new('aw'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, M['red' if i % 2 == 0 else 'white'], par, 0); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = 0.07; q.offset = -1
def cafe(e):
    plate(e); box(WF, WF, HF, 0.16, (0, 0, 0.12 + HF / 2), M['cream'], e)
    def f(k):
        y = -WF / 2; box(2.4, 0.12, 0.72, 0.08, (0, y, 0.68), M['ink'], k, h=0); box(2.2, 0.12, 0.54, 0.06, (0, y - 0.04, 0.68), M['glow'], k, h=0); box(2.8, 0.42, 0.13, 0.05, (0, y - 0.18, 0.36), M['wood'], k, h=0.03); awning(WF / 2 + 0.02, WF / 2 + 0.02, HF + 0.14, 5, k)
    faces(e, f)
def gym(e):
    plate(e); box(WF, WF, HF, 0.16, (0, 0, 0.12 + HF / 2), M['yellow'], e)
    def f(k):
        y = -WF / 2; box(2.7, 0.12, 0.86, 0.08, (0, y, 0.84), M['ink'], k, h=0); box(2.5, 0.12, 0.68, 0.06, (0, y - 0.04, 0.84), M['glass'], k, h=0); c = empty(k, (0, y - 0.24, 0.8)); tube([(-0.98, 0, 0), (0, 0, 0), (0.98, 0, 0)], 0.07, M['steel'], c, h=0.03, res=4)
        for s in (-1, 1):
            for dx, R, m in ((0.62, 0.4, 'gris'), (0.82, 0.3, 'red')):
                bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=R, radius2=R, depth=0.18); bmesh.ops.bevel(bm, geom=[x for x in bm.edges if x.calc_face_angle(0) > 1], offset=0.06, segments=6, profile=0.5, affect='EDGES'); me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, M[m], c, 0.03); o.location = (s * dx, 0, 0); o.rotation_euler = (0, pi / 2, 0)
    faces(e, f)
def casino(e):
    plate(e); box(WF, WF, HF, 0.16, (0, 0, 0.12 + HF / 2), M['pink'], e)
    def f(k):
        y = -WF / 2; box(2.6, 0.16, 0.98, 0.12, (0, y - 0.02, 0.78), M['bulb'], k, h=0.03); box(2.32, 0.16, 0.7, 0.08, (0, y - 0.07, 0.78), M['ink'], k, h=0)
        for i in range(6): ball(0.12, (-1.6 + 0.64 * i, y - 0.02, HF + 0.12), M['bulb'], k, h=0.025)
        for q in (-0.2, 0.28): ball(0.15, (q - 0.06, y - 0.19, 0.6 + (q > 0) * 0.05), M['neon'], k, (1.15, 0.5, 0.85), h=0); tube([(q + 0.06, y - 0.19, 0.62), (q + 0.06, y - 0.19, 1.0)], 0.038, M['neon'], k, h=0, res=4)
        tube([(-0.14, y - 0.19, 0.98), (0.34, y - 0.19, 1.03)], 0.07, M['neon'], k, h=0, res=4)
    faces(e, f)
def die(z, loc, rot, m, pm, par):
    e = empty(par, loc, rot); box(z, z, z, z * 0.17, (0, 0, 0), M[m], e, h=0.05); q = z * 0.25; f = z / 2 - 0.005
    P = {1: [(0, 0)], 2: [(-q, -q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)], 5: [(-q, -q), (q, -q), (0, 0), (-q, q), (q, q)]}
    for n, fn, sc_ in ((5, lambda a, b: (a, -f, b), (1, 0.25, 1)), (3, lambda a, b: (f, a, b), (0.25, 1, 1)), (2, lambda a, b: (a, b, f), (1, 1, 0.25))):
        for a, b in P[n]: ball(z * 0.115, fn(a, b), M[pm], e, sc_, h=0)
LEAN, SHIFT, TW = (6, 12, 14), (0.05, 0.2, 0.3), (0, -7, 6)
box(WF + 0.5, WF + 0.5, 0.26, 0.12, (0, 0, 0), M['red'], tow, (0, 0, yaw)); cur = Matrix.Translation((0, 0, 0.12))
for i, fl in enumerate((cafe, gym, casino)):
    cur = cur @ Matrix.Translation((SHIFT[i], 0, 0)) @ Matrix.Rotation(rad(LEAN[i]), 4, 'Y'); e = empty(tow); e.matrix_local = cur @ Matrix.Rotation(yaw + rad(TW[i]), 4, 'Z'); fl(e); cur = cur @ Matrix.Translation((0, 0, HF + 0.12))
e = empty(tow); e.matrix_local = cur @ Matrix.Rotation(yaw, 4, 'Z'); die(1.45, (-0.55, -0.35, 0.74), (0, 0, rad(-14)), 'white', 'ink', e); die(1.08, (0.95, -0.6, 0.6), (0, rad(12), rad(20)), 'red', 'white', e)

# Gotas de sudor
def drop(loc, a, s):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=32, radius=0.15)
    for v in bm.verts:
        if v.co.z > 0: k = v.co.z / 0.15; v.co.x *= (1 - k * k) ** 0.35 if k < 1 else 0; v.co.y *= (1 - k * k) ** 0.35 if k < 1 else 0; v.co.z *= 1.9
    me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, M['drop'], root, 0.03); o.location = loc; o.rotation_euler = (0, a, 0); o.scale = (s, s, s)
drop((-2.86, -0.6, 0.95), rad(-52), 1.5); drop((-2.95, -0.6, 0.2), rad(-78), 1.15)
# Billetes volando
def bill(loc, rot, z):
    e = empty(root, loc, rot); e.scale = (z, z, z)
    def sheet(w, d, t, m, h):
        bm = bmesh.new(); g = [[bm.verts.new((w * (i / 24 - 0.5), d * (j / 4 - 0.5), 0.11 * cos(w * (i / 24 - 0.5) * 4.2) - 0.11)) for i in range(25)] for j in range(5)]
        for a, b in zip(g, g[1:]):
            for i in range(24): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        me = bpy.data.meshes.new('bi'); bm.to_mesh(me); bm.free(); smooth(me); o = obj(me, m, e, 0); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = t; q.offset = 0; return o
    sheet(1.7, 0.95, 0.07, M['bill'], 0.04); sheet(1.5, 0.75, 0.085, M['bill2'], 0); sheet(1.36, 0.61, 0.1, M['bill'], 0)
    for sg in (1, -1):
        ball(0.27, (0, 0, 0.05 * sg), M['bill2'], e, (1, 1, 0.12), h=0); t = bpy.data.curves.new('d', 'FONT'); t.body = '$'; t.size = 0.46; t.extrude = 0.02; t.offset = 0.014; t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.materials.append(M['bill']); o = bpy.data.objects.new('d', t); col.objects.link(o); o.parent = e; o.location = (0, 0, 0.085 * sg); o.rotation_euler = (0 if sg > 0 else pi, 0, 0)
bill((-2.7, -0.4, 5.6), (rad(62), rad(18), rad(14)), 1.05); bill((3.75, -0.6, 1.0), (rad(70), rad(-24), rad(-16)), 1.05); bill((-3.3, 0.6, 3.6), (rad(58), rad(-28), rad(20)), 0.7)

for o, t in HULL:   # contornos
    d = o.copy(); d.data = o.data.copy(); col.objects.link(d); d.data.materials.clear(); d.data.materials.append(inkm); 
    m = d.modifiers.new('hull', 'DISPLACE'); m.mid_level = 0; m.strength = t; d.visible_shadow = d.visible_diffuse = d.visible_glossy = d.visible_transmission = False
    d.data.flip_normals(); m.strength = -t

def area(loc, tgt, size_, power, c):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size_; l.energy = power; l.color = lin(c)[:3]; o = bpy.data.objects.new('a', l); col.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((-5.5, -8.5, 7), (0, 0, 1.4), 3.5, 1250, '#fffaf0'); area((7.5, -6, 1.5), (0, 0, 1), 5, 420, '#ffe9d2'); area((-6.5, 5, 5), (0, 0, 2), 3, 700, '#fff0c8'); area((6.5, 5.5, 5), (0, 0, 2), 3, 700, '#ffe6b8'); area((0, -8, -4), (0, 0, 0.6), 4, 260, '#ffc9a0')
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#fff1e0'); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
cam = bpy.data.cameras.new('c'); cam.lens = 38; co = bpy.data.objects.new('c', cam); col.objects.link(co); sc.camera = co; co.location = (0.5, -11, 0.6); co.rotation_euler = (Vector((0.72, 0, 2.98)) - co.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 24; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = size; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = out
bpy.ops.render.render(write_still=True)

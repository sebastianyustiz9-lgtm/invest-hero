# Objetos del juego en 3D. python arte/objetos.py [id ...]   (módulo bpy de Blender 5)
# Crea public/img/objetos/<id>.webp (tienda) y public/modelos/<id>.glb (para importar en Godot 4).
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PI = math.pi; V = Vector
for d in ('public/img/objetos', 'public/modelos'): os.makedirs(os.path.join(H, d), exist_ok=True)
rgb = lambda c: tuple((int(c[i:i+2], 16)/255)**2.2 for i in (1, 3, 5))+(1,)
def mat(n, c, metal=0, rug=.5, emi=0, c2=None, esc=8, rel=0, tipo='ruido', capa=0):
    if n in bpy.data.materials: return bpy.data.materials[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); I = b.inputs; I['Base Color'].default_value = tuple((a+b)/2 for a, b in zip(rgb(c), rgb(c2 or c))); I['Metallic'].default_value = metal; I['Roughness'].default_value = rug; I['Coat Weight'].default_value = capa
    if emi: I['Emission Color'].default_value = rgb(c); I['Emission Strength'].default_value = emi
    if c2 or rel:
        tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); a = t.nodes.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = esc; a.inputs['Detail'].default_value = 7; mp.inputs['Scale'].default_value = (7, 7, .6) if tipo == 'veta' else (1, 1, 1); t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], a.inputs['Vector'])
        if c2: r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .35, .68; e[0].color, e[1].color = rgb(c), rgb(c2); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
        if rel: u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = rel; u.inputs['Distance'].default_value = .02; t.links.new(a.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
ACERO = lambda: mat('acero', '#aeb9cc', 1, .26, c2='#d3dbea', esc=5, rel=.10); OSC = lambda: mat('acero_oscuro', '#39414f', 1, .36, c2='#5a6475', esc=7, rel=.2); ORO = lambda: mat('oro', '#e8a838', 1, .22, c2='#ffd070', esc=5, rel=.06)
MADERA = lambda: mat('madera', '#4a2812', 0, .5, c2='#8a5226', esc=3, rel=.5, tipo='veta', capa=.25); CUERO = lambda: mat('cuero', '#3b1d10', 0, .62, c2='#5b2f1a', esc=16, rel=.6)
GEMA = lambda n, c, e=.9: mat('gema_'+n, c, 0, .08, e*.16, capa=1); ROJA = lambda: GEMA('roja', '#e0202c'); AZUL = lambda: GEMA('azul', '#2f8cff', 1.6)
def obj(v, f, m, sub=0, bis=0, liso=True, gro=0, seg=2):
    me = bpy.data.meshes.new('o'); me.from_pydata([tuple(p) for p in v], [], f); me.validate(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    if gro: q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = gro; q.offset = 0
    if bis: q = o.modifiers.new('b', 'BEVEL'); q.width = bis; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = .5; q.harden_normals = False
    if sub: q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub
    me.polygons.foreach_set('use_smooth', [liso]*len(me.polygons)); return o
def placa(p, g, m, bis=.012, y=0, liso=False): n = len(p); return obj([(x, y-g/2, z) for x, z in p]+[(x, y+g/2, z) for x, z in p], [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], m, bis=bis, liso=liso, seg=3)
def torno(p, m, n=48, c=(0, 0, 0), eje='Z', sub=0, arco=1):
    k = n if arco == 1 else n+1; v = [(r*math.cos(2*PI*arco*i/n), r*math.sin(2*PI*arco*i/n), z) for r, z in p for i in range(k)]; o = obj(v, [(j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i) for j in range(len(p)-1) for i in range(n)], m, sub=sub); o.location = c; o.rotation_euler = {'Z': (0, 0, 0), 'X': (0, PI/2, 0), 'Y': (PI/2, 0, 0)}[eje]; return o
def bola(c, r, m, e=(1, 1, 1), rot=(0, 0, 0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r, location=c, rotation=rot); o = bpy.context.object; o.scale = e; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def aro(c, R, r, m, rot=(0, 0, 0), e=(1, 1, 1)): bpy.ops.mesh.primitive_torus_add(major_segments=64, minor_segments=14, major_radius=R, minor_radius=r, location=c, rotation=rot); o = bpy.context.object; o.scale = e; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def gema(c, a, h, m, n=6, e=(1, 1, 1), rot=(0, 0, 0)): o = obj([(a*math.cos(2*PI*i/n), a*math.sin(2*PI*i/n), z) for z in (h*.12, -h*.12) for i in range(n)]+[(0, 0, h/2), (0, 0, -h/2)], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]+[(i, (i+1) % n, 2*n) for i in range(n)]+[(n+i, n+(i+1) % n, 2*n+1) for i in range(n)], m, bis=a*.04, liso=False); o.location = c; o.scale = e; o.rotation_euler = rot; return o
def tubo(p, r, m, cerrar=False, res=10, pla=1.):
    n = len(p); r = r if hasattr(r, '__len__') else [r]*n; P = [V(q) for q in p]; v = []; up = None; k = 2*res
    for i in range(n):
        d = (P[(i+1) % n]-P[i-1] if cerrar else P[min(i+1, n-1)]-P[max(i-1, 0)]).normalized(); up = up or (V((0, 1, 0)) if abs(d.y) < .9 else V((1, 0, 0))); up = (up-d*up.dot(d)).normalized(); la = d.cross(up); v += [P[i]+up*r[i]*pla*math.sin(2*PI*j/k)+la*r[i]*math.cos(2*PI*j/k) for j in range(k)]
    q = n if cerrar else n-1; f = [(i*k+j, i*k+(j+1) % k, (i+1) % n*k+(j+1) % k, (i+1) % n*k+j) for i in range(q) for j in range(k)]
    if not cerrar: f += [tuple(range(k)), tuple(range((n-1)*k, n*k))]
    return obj(v, f, m, bis=.0001)
def suav(p, n=40):   # curva Catmull-Rom
    P = [V(q) for q in p]; P = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; o = []
    for i in range(1, len(P)-2):
        for j in range(n): t = j/n; a, b, c, d = P[i-1:i+3]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[P[-2]]
def hoja(pf, m, canal=None):   # pf: (z, ancho, grueso); sección con filo y canal central
    v, f = [], []
    for z, w, g, *dx in pf: x0 = dx[0] if dx else 0; v += [(x0+x*w, y*g, z) for x, y in ((-1, 0), (-.80, .42), (-.24, 1), (-.16, .55), (.16, .55), (.24, 1), (.80, .42), (1, 0), (.80, -.42), (.24, -1), (.16, -.55), (-.16, -.55), (-.24, -1), (-.80, -.42))]
    n = 14
    for j in range(len(pf)-1): f += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
    o = obj(v, f+[tuple(range(n)), tuple(range((len(pf)-1)*n, len(pf)*n))], m, liso=False, bis=.003); return o
def empu(z0, z1, r, m=None):
    torno([(r*.9, z0), (r*1.08, (z0+z1)/2), (r*.9, z1)], m or CUERO(), 24); n = int((z1-z0)/.055); p = [(r*1.12*math.cos(i*.55), r*1.12*math.sin(i*.55), z0+(z1-z0)*i/(n*11)) for i in range(n*11)]; tubo(p, r*.10, ORO(), res=4)
# ---------------- objetos ----------------
def espada_guardia():
    a = ACERO(); o = ORO(); hoja([(0, .115, .030), (.12, .118, .030), (.6, .108, .028), (1.15, .098, .025), (1.42, .085, .022), (1.60, .046, .014), (1.70, .002, .001)], a); empu(-.46, -.04, .046)
    tubo(suav([(-.42, 0, .10), (-.33, 0, .02), (-.16, 0, -.015), (0, 0, -.02), (.16, 0, -.015), (.33, 0, .02), (.42, 0, .10)], 10), [.030+.026*math.sin(PI*i/60) for i in range(61)], o, pla=1.15)
    for s in (-1, 1): bola((s*.42, 0, .11), .048, o)
    placa([(-.10, -.07), (.10, -.07), (.13, 0), (.05, .16), (0, .24), (-.05, .16), (-.13, 0)], .11, o, .02); gema((0, -.07, .02), .05, .11, AZUL(), 6, (1, .7, 1)); gema((0, .07, .02), .05, .11, AZUL(), 6, (1, .7, 1)); bola((0, 0, -.53), .078, o, (1, .8, 1)); aro((0, 0, -.45), .05, .018, o); gema((0, -.062, -.53), .035, .07, AZUL(), 6, (1, .6, 1)); return (0, 38, 12)
def filo_dragon():
    d = OSC(); fu = mat('fuego', '#ff5a10', 0, .4, 7); o = ORO(); n = 26; L = lambda z: .15+.03*math.sin(z*11)-.05*max(0, z-1.0)**1.5; hoja([(z, max(.002, L(z)*min(1, (1.86-z)/.4)), .034*min(1, (1.88-z)/.5), .05*math.sin(z*3.1)) for z in np.linspace(0, 1.85, n)], d)
    for y in (-1, 1): tubo([(.05*math.sin(z*3.1)+.018*math.sin(z*26), y*.030*min(1, (1.88-z)/.5), z) for z in np.linspace(.1, 1.55, 60)], [.016*(1-i/64) for i in range(60)], fu, res=5)
    for s in (-1, 1):
        for i, z in enumerate((.30, .62, .94)): x = s*(L(z)-.03)+.05*math.sin(z*3.1); placa([(x, z-.09), (x+s*.13, z+.12-.02*i), (x, z+.05)], .03, d, .006)
        tubo(suav([(0, 0, -.02), (s*.20, 0, -.05), (s*.40, 0, .06), (s*.46, 0, .26)], 12), [.07-.066*(i/36)**1.2 for i in range(37)], o); tubo(suav([(s*.12, 0, -.05), (s*.26, 0, -.16), (s*.36, 0, -.14)], 10), [.045-.043*i/20 for i in range(21)], o)
    bola((0, 0, 0), .115, o, (1.1, .75, .9)); gema((0, -.085, 0), .062, .13, ROJA(), 8, (1, .6, 1)); gema((0, .085, 0), .062, .13, ROJA(), 8, (1, .6, 1)); empu(-.50, -.08, .048); tubo(suav([(0, 0, -.48), (.02, 0, -.58), (.12, 0, -.63), (.17, 0, -.54)], 10), [.075-.07*i/30 for i in range(31)], o); return (0, 38, 12)
def arco_elfo():
    ma = mat('madera_elfica', '#24492c', 0, .38, c2='#5d8a3c', esc=3, rel=.4, tipo='veta', capa=.4); o = ORO(); p = suav([(.40, 0, 1.12), (.22, 0, 1.08), (.05, 0, .90), (-.16, 0, .55), (-.24, 0, .22), (-.17, 0, 0), (-.24, 0, -.22), (-.16, 0, -.55), (.05, 0, -.90), (.22, 0, -1.08), (.40, 0, -1.12)], 14); n = len(p)
    tubo(p, [.014+.046*math.sin(PI*i/(n-1))**.8 for i in range(n)], ma, pla=1.25); tubo([p[8], (.225, 0, 0), p[-9]], .006, mat('cuerda', '#f1ead2', 0, .6))
    for i in (22, 44, n-45, n-23): d = (p[i+1]-p[i-1]).normalized(); q = aro(p[i], .058, .014, o); q.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    for s in (-1, 1):
        for k, (i, l) in enumerate(((30, .22), (38, .17), (52, .15))): c = p[i if s > 0 else n-1-i]; g = placa([(0, 0), (-.05, l*.4), (0, l), (.03, l*.4)], .018, o, .005); g.location = c+V((-.045, 0, 0)); g.rotation_euler = (0, (-.75 if s > 0 else -2.4)+.12*k*s, 0)
    torno([(.058, -.13), (.066, 0), (.058, .13)], CUERO(), 24, (-.172, 0, 0)); gema((-.23, 0, .19), .04, .12, GEMA('verde', '#2fe07a', 1.6))
    tubo([(-.62, -.07, 0), (.42, -.07, 0)], .012, MADERA()); placa([(-.60, -.055), (-.60, .055), (-.84, 0)], .035, ACERO(), .008, -.07)
    for a in (0, 2.1, 4.2): q = placa([(0, .01), (.05, .075), (.24, .075), (.20, .01)], .006, mat('pluma', '#e9f2ea', 0, .8), .001); q.location = (.18, -.07, 0); q.rotation_euler = (a, 0, 0)
    return (0, 14, 14)
def baston_astral():
    ma = MADERA(); o = ORO(); c = GEMA('astral', '#39a0ff', 3.2); tubo(suav([(0, 0, -1.15), (.02, 0, -.6), (-.02, .01, -.1), (.015, 0, .35), (0, 0, .55)], 16), [.038+.014*math.sin(i*.5) for i in range(65)], ma)
    tubo([(.055*math.cos(i*.22), .055*math.sin(i*.22), -1.05+i*.0125) for i in range(125)], .016, ma, res=5)
    for z in (-.95, -.2, .42): aro((0, 0, z), .062, .02, o)
    for k in range(4): a = k*PI/2+PI/4; R = lambda r, z: (r*math.cos(a), r*math.sin(a), z); tubo(suav([R(.03, .45), R(.15, .56), R(.26, .76), R(.22, 1.0), R(.10, 1.13)], 10), [.036-.032*(i/40)**1.5 for i in range(41)], o)
    gema((0, 0, .85), .125, .52, c, 6); aro((0, 0, .85), .34, .010, o, (.5, .25, 0)); aro((0, 0, .85), .40, .007, o, (-.6, .5, 0))
    for i in range(5): a = i*1.257; gema((.40*math.cos(a), .40*math.sin(a), .85+.22*math.sin(a*2)), .026, .09, c, 5)
    torno([(.055, -1.12), (.05, -1.2), (.002, -1.32)], o, 24); return (0, 22, 10)
def pecho(M, B, lujo):
    zs = [(-.78, .47, .31), (-.62, .43, .285), (-.40, .445, .30), (-.10, .53, .37), (.18, .585, .405), (.40, .575, .37), (.58, .50, .29), (.72, .36, .22), (.80, .25, .19)]; Z = [q[0] for q in zs]
    def P(t, z, k=1.):   # t: ángulo, 0 = frente
        w, d = np.interp(z, Z, [q[1] for q in zs]), np.interp(z, Z, [q[2] for q in zs]); s, c = math.sin(t), math.cos(t); f = max(c, 0); pe = .045*math.exp(-((abs(t)-.50)/.33)**2-((z-.20)/.24)**2)-.030*math.exp(-(t/.12)**2)*(z > -.1)*math.exp(-((z-.22)/.25)**2)+.022*math.exp(-(t/.07)**2)*(z < .05); ab = .012*math.cos(z*24)*(f**3)*(-.62 < z < -.12); q = 1+pe/d+ab
        return V((w*k*math.copysign(abs(s)**.88, s)*q, -d*k*math.copysign(abs(c)**.88, c)*q, z))
    n, r = 200, 120; v = [P(2*PI*i/n, -.78+1.58*j/r) for j in range(r+1) for i in range(n)]; f = []
    sisa = lambda t, z: ((abs(t)-PI/2)/.62)**2+((z-.47)/.31)**2; cue = lambda t, z: (z-(.80-.30*math.exp(-(t/.75)**2)-.12*math.exp(-((abs(t)-PI)/.7)**2)))
    for j in range(r):
        for i in range(n):
            t = (2*PI*(i+.5)/n+PI) % (2*PI)-PI; z = -.78+1.58*(j+.5)/r
            if sisa(t, z) > 1 and cue(t, z) < 0: f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    s_ = obj(v, f, M, gro=.022); bpy.context.view_layer.objects.active = s_
    for s in (-1, 1): tubo([P(s*(PI/2+.62*math.cos(a)), .47+.31*math.sin(a), 1.01) for a in np.linspace(0, 2*PI, 80, endpoint=False)], .024, B, True)
    tubo([P(t, min(.79, .80-.30*math.exp(-(t/.75)**2)-.12*math.exp(-((abs(t)-PI)/.7)**2)), 1.0) for t in np.linspace(-PI, PI, 140, endpoint=False)], .026, B, True); tubo([P(t, -.78, 1.02) for t in np.linspace(0, 2*PI, 120, endpoint=False)], .024, B, True)
    for z in (-.60, -.52): tubo([P(t, z, 1.025) for t in np.linspace(0, 2*PI, 120, endpoint=False)], .012, B, True)
    tubo([P(t, -.56, 1.03) for t in np.linspace(0, 2*PI, 120, endpoint=False)], .045, CUERO(), True, pla=.5)
    for s in (-1, 1):   # filigrana del frente
        tubo([P(s*(.10+.75*q), .02+.42*q**1.6-.16*math.sin(PI*q), 1.012) for q in np.linspace(0, 1, 40)], [.017*(1-.6*i/39) for i in range(40)], B); tubo([P(s*(.06+.55*q), -.05-.20*q, 1.012) for q in np.linspace(0, 1, 30)], [.013*(1-.7*i/29) for i in range(30)], B)
    for k in range(7):   # escarcela de láminas
        t = (k-3)*.36; q = []
        for j in range(9): z = -.76-.34*j/8; q += [P(t+u*.21, -.78, 1.04+.16*j/8)+V((0, 0, z+.78-.05*(1-abs(u))*(j == 8))) for u in np.linspace(-1, 1, 7)]
        obj(q, [(j*7+i, j*7+i+1, (j+1)*7+i+1, (j+1)*7+i) for j in range(8) for i in range(6)], M, gro=.02, bis=.004); tubo(q[-7:], .013, B)
    c = P(0, .09, 1.05); gema(c, .075 if lujo else .052, .19 if lujo else .13, ROJA() if lujo else AZUL(), 6, (1, .55, 1)); aro(c+V((0, .012, 0)), .085 if lujo else .062, .014, B, (PI/2, 0, 0), (1, 1.25, 1))
    for s in (-1, 1):
        for j in range(4 if lujo else 3):   # hombreras por capas
            R = .235-.018*j; o = torno([(R*math.sin(a), R*.80*math.cos(a)) for a in np.linspace(.02, 1.45, 14)], M, 40, (s*(.60+.05*j), 0, .60-.085*j)); o.rotation_euler = (0, s*(.55+.16*j), 0); q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = .016; g = aro(o.location, R*.995, .014, B, o.rotation_euler); g.location = o.location+Matrix.Rotation(s*(.55+.16*j), 3, 'Y') @ V((0, 0, R*.80*math.cos(1.45)))
        if lujo:
            for k in range(3): a = .25+k*.38; tubo(suav([(s*(.58+.14*math.sin(a)), -.05+.05*k, .74), (s*(.78+.10*k), 0, .92-.05*k), (s*(.90+.13*k), .04, 1.10-.17*k)], 8), [.05-.048*i/16 for i in range(17)], B)
    return (0, 0, -24)
def peto_acero(): return pecho(ACERO(), ORO(), False)
def coraza_aurea(): return pecho(ORO(), mat('oro_viejo', '#8a4a16', 1, .3, c2='#b5702a'), True)
def escudo_real():
    esm = mat('esmalte', '#8e0f1c', .35, .30, c2='#c2202e', esc=4, capa=.8); W = lambda z: .72*(1 if z > .1 else math.sqrt(max(0, 1-((.1-z)/1.0)**2.15))); T = lambda u: .74+.10*math.cos(u*PI)*1-.0
    F = lambda u, z, y=0: V((u*W(z), .30*(u*W(z))**2+.05*z*z-y, z+(.05*math.cos(u*2*PI) if z > .69 else 0))); n, r = 40, 50; zs = np.concatenate([np.linspace(-.899, -.86, 8), np.linspace(-.84, .72, r-7)]); v = [F(-1+2*i/n, z) for z in zs for i in range(n+1)]; q = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(r) for i in range(n)]
    obj(v, q, esm, gro=.05); obj([p+V((0, .035, 0)) for p in v], q, OSC(), gro=.03); bo = [F(-1, z) for z in zs[::-1]]+[F(1, z) for z in zs[1:]]+[F(1-2*i/n, .72) for i in range(1, n)]; tubo(bo, .048, ORO(), True); tubo([V((p.x*.86, .30*(p.x*.86)**2+.05*p.z**2-.03, p.z*.86-.005)) for p in bo], .013, ORO(), True)
    for i in range(0, len(bo), 11): p = bo[i]; bola((p.x*.93, .30*(p.x*.93)**2+.05*p.z**2-.035, p.z*.93), .021, ORO())
    g = lambda pts: [setattr(o, 'location', (0, -.055, 0)) for o in [placa(pts, .06, ORO(), .012)]]; g([(-.30, .24), (-.36, .52), (-.19, .39), (0, .60), (.19, .39), (.36, .52), (.30, .24)]); g([(-.30, .20), (.30, .20), (.30, .15), (-.30, .15)])
    H_ = [(-.28, .10), (-.08, .10), (-.08, .04), (-.12, .04), (-.12, -.12), (.12, -.12), (.12, .04), (.08, .04), (.08, .10), (.28, .10), (.28, .04), (.23, .04), (.23, -.42), (.28, -.42), (.28, -.48), (.08, -.48), (.08, -.42), (.12, -.42), (.12, -.21), (-.12, -.21), (-.12, -.42), (-.08, -.42), (-.08, -.48), (-.28, -.48), (-.28, -.42), (-.23, -.42), (-.23, .04), (-.28, .04)]; g(H_); gema((0, -.10, .33), .04, .10, AZUL(), 6, (1, .6, 1)); return (0, 0, -26)
def mango(L=1.0, m=None, r=.05): tubo(suav([(0, 0, -L), (.03, 0, -L*.4), (-.015, 0, L*.2), (0, 0, L*.75)], 16), [r*(1.18-.25*math.sin(PI*i/48)) for i in range(49)], m or MADERA(), pla=1.2)
def pico(m, o, runa=None):
    mango(1.0, MADERA() if not runa else mat('madera_oscura', '#1d1622', 0, .45, c2='#43324a', esc=3, rel=.5, tipo='veta')); p = suav([(-.92, 0, .30), (-.62, 0, .58), (-.25, 0, .73), (0, 0, .76), (.25, 0, .73), (.62, 0, .58), (.92, 0, .30)], 10); n = len(p); w = [.006+.085*math.sin(PI*i/(n-1))**.6 for i in range(n)]; v = []
    for i in range(n): d = (p[min(i+1, n-1)]-p[max(i-1, 0)]).normalized(); u = V((-d.z, 0, d.x)); v += [p[i]+u*w[i], p[i]+V((0, w[i]*.62, 0)), p[i]-u*w[i], p[i]-V((0, w[i]*.62, 0))]
    obj(v, [(i*4+j, i*4+(j+1) % 4, (i+1)*4+(j+1) % 4, (i+1)*4+j) for i in range(n-1) for j in range(4)]+[(0, 1, 2, 3), tuple(range((n-1)*4, n*4))], m, liso=False, bis=.006); torno([(.075, .56), (.10, .60), (.10, .90), (.075, .94)], o, 8); 
    for z in (.62, .88): aro((0, 0, z), .102, .016, o)
    for z in (-.90, -.55, -.48, -.41): aro((.02 if z < -.8 else .03, 0, z), .062, .013 if z < -.8 else .016, o if z < -.8 else CUERO())
    if runa:
        gema((0, -.11, .75), .06, .16, runa, 6, (1, .6, 1))
        for s in (-1, 1):
            gema((s*.86, 0, .36), .075, .46, runa, 5, rot=(0, s*2.35, 0)); tubo([(s*(.20+.42*q), -.062, .735-.17*q**1.7+.02*math.sin(q*22)) for q in np.linspace(0, 1, 30)], .009, runa, res=4)
def pico_hierro(): pico(OSC(), ACERO()); return (0, 32, 14)
def pico_runico(): pico(OSC(), ORO(), GEMA('runa', '#3fb0ff', 3.5)); return (0, 32, 14)
def hacha_roble():
    mango(1.05); a = ACERO(); q = [(.04, .84), (.20, .86), (.44, .98), (.62, 1.06), (.70, .82), (.71, .62), (.68, .40), (.58, .18), (.42, .36), (.20, .50), (.04, .52)]; g = lambda x: .075*(1-min(1, max(0, x-.05)/.62))**.8+.004; n = len(q); obj([(x, -g(x), z) for x, z in q]+[(x, g(x), z) for x, z in q]+[(.30, -.052, .68), (.30, .052, .68)], [(i, (i+1) % n, 2*n) for i in range(n)]+[(n+(i+1) % n, n+i, 2*n+1) for i in range(n)]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], a, liso=False, bis=.006)
    placa([(-.05, .86), (-.18, .80), (-.22, .68), (-.18, .56), (-.05, .50)], .13, a, .02); torno([(.085, .46), (.098, .50), (.098, .86), (.085, .90)], OSC(), 24)
    for z in (.50, .86): aro((0, 0, z), .10, .014, ORO())
    for i in range(6): aro((.028, 0, -.62+i*.05), .062, .022, CUERO())
    bola((0, 0, -1.06), .07, OSC(), (1, 1, .7)); return (0, 30, 14)
def cana_plata():
    p = suav([(-.55, 0, -1.05), (-.25, 0, -.35), (.10, 0, .40), (.62, 0, 1.12)], 20); n = len(p); tubo(p, [.042-.034*i/(n-1) for i in range(n)], mat('plata', '#9fc0e8', .9, .25, c2='#d5e5fa')); tubo(p[:16], .058, CUERO())
    for i in (0, 16): aro(p[i], .058, .018, ORO()).rotation_euler = (0, .4, 0)
    c = p[19]+V((.13, 0, -.05)); torno([(.002, -.09), (.13, -.09), (.13, -.07), (.07, -.06), (.07, .06), (.13, .07), (.13, .09), (.002, .09)], ORO(), 40, c, 'Y'); tubo([c+V((0, -.10, 0)), c+V((.06, -.12, .06)), c+V((.06, -.17, .06))], .014, ACERO()); bola(c+V((.06, -.18, .06)), .028, MADERA())
    for i in (28, 40, 52): aro(p[i]+V((.03, 0, -.02)), .032, .007, ORO(), (PI/2, 0, 0))
    l = mat('hilo', '#eaf4ff', 0, .4, .3); tubo(suav([p[-1], (.80, 0, .80), (.78, 0, .30), (.74, 0, -.12)], 12), .005, l, res=4); bola((.74, 0, -.20), .075, mat('rojo', '#d3202c', 0, .25, capa=1), (1, 1, 1.15)); torno([(.062, 0), (.077, .02), (.06, .055)], mat('blanco', '#f4f4f0', 0, .3, capa=1), 32, (.74, 0, -.20)); tubo([(.74, 0, -.27), (.74, 0, -.52)], .005, l, res=4); tubo(suav([(.74, 0, -.50), (.75, 0, -.66), (.66, 0, -.74), (.58, 0, -.66), (.61, 0, -.60)], 8), .012, ACERO(), res=6); return (0, 6, 8)
def capa_carmesi():
    te = mat('terciopelo', '#7d0c18', 0, .8, c2='#a81624', esc=3, rel=.08); te.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .5; n, r = 110, 44; v = []
    for j in range(r+1):
        t = j/r
        for i in range(n+1): u = -1+2*i/n; a = u*(2.35-.25*t); w = .30+.42*t**.75; f = (math.sin(u*21)*.55+math.sin(u*34+1)*.25+math.sin(u*11+t*2)*.4)*.075*t**.8; v.append(V(((w+f)*math.sin(a)*1.12, (w*.72+f)*math.cos(a)+.05*t, .85-1.75*t-.05*math.cos(u*9)*t)))
    obj(v, [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(r) for i in range(n)], te, gro=.018); k = n+1; tubo([v[j*k] for j in range(r+1)], .02, ORO()); tubo([v[j*k+n] for j in range(r+1)], .02, ORO()); tubo([v[r*k+i] for i in range(n+1)], .024, ORO()); tubo([v[(r-5)*k+i]*1.012 for i in range(n+1)], .009, ORO())
    pi = mat('piel_blanca', '#d9d2c4', 0, .95, c2='#fffaf0', esc=22, rel=1); 
    for i in range(46): a = -2.35+4.7*i/45; bola((.335*math.sin(a)*1.12, .335*.74*math.cos(a), .86+.02*math.sin(i*5)), .085, pi, (1, 1, .85+.1*math.sin(i*3)))
    for s in (-1, 1): bola((s*.21, -.215, .80), .062, ORO(), (1, .6, 1)); gema((s*.21, -.255, .80), .032, .07, ROJA(), 6, (1, .6, 1))
    for z in (.77, .72): tubo([(-.2+.4*q, -.25-.03*math.sin(PI*q), z-.07*math.sin(PI*q)) for q in np.linspace(0, 1, 20)], .012, ORO())
    return (0, 0, -22)
def corona_invierno():
    p = mat('plata_fria', '#a9c4e6', 1, .2, c2='#e2eefc'); h = GEMA('hielo', '#7fd2ff', .75); torno([(.70, -.16), (.735, -.14), (.74, .10), (.72, .13), (.69, .12), (.685, -.14), (.70, -.16)], p, 96)
    for z in (-.13, .10): aro((0, 0, z), .73, .026, ORO())
    for i in range(12):
        a = 2*PI*i/12+PI/2; g = i % 2 == 0; q = gema((.73*math.cos(a), .73*math.sin(a), .42 if g else .30), .095 if g else .065, .86 if g else .52, h, 5); q.rotation_euler = (0, .16, a); q = placa([(-.10, .05), (0, .34 if g else .22), (.10, .05)], .035, p, .008); q.location = (.735*math.cos(a), .735*math.sin(a), 0); q.rotation_euler = (0, 0, a+PI/2); gema((.755*math.cos(a), .755*math.sin(a), -.015), .05, .11, AZUL() if g else h, 6, (1, 1, 1))
    return (18, 0, 8)
def dragoncito():
    e = mat('escamas', '#a81a1e', .1, .42, c2='#e0432c', esc=11, rel=.7, capa=.4); b = mat('vientre', '#e6a552', 0, .5, c2='#f7cd82', esc=9, rel=.3); o = ORO(); ne = mat('negro', '#0a0608', 0, .1, capa=1); al = mat('membrana', '#7a1024', 0, .5, c2='#c23a2a', esc=4)
    bpy.ops.object.metaball_add(type='BALL', location=(0, 0, 0)); m = bpy.context.object; m.data.resolution = m.data.render_resolution = .035; m.data.threshold = .35; m.data.elements.remove(m.data.elements[0])
    for x, y, z, r in [(0, 0, -.28, .62), (0, .03, -.02, .50), (0, -.02, .24, .36), (0, -.05, .60, .60), (0, -.30, .50, .36), (0, -.42, .46, .27)]+[(s*.30, -.10, -.62, .36) for s in (-1, 1)]+[(s*.33, -.30, -.76, .24) for s in (-1, 1)]+[(s*.34, -.22, -.12, .20) for s in (-1, 1)]+[(s*.36, -.36, -.18, .17) for s in (-1, 1)]+[(.10+.13*i, .34+.03*i-.012*i*i, -.60+.012*i*i, .34-.032*i) for i in range(8)]: q = m.data.elements.new(); q.co = (x, y, z); q.radius = r*1.12
    m.data.materials.append(e); bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); bpy.context.view_layer.objects.active = m; bpy.ops.object.convert(target='MESH'); bpy.ops.object.shade_smooth()
    m = bpy.context.object; cu = m.data; bpy.context.view_layer.update()
    def sup(x, z, k=0.): h, c, *_ = m.ray_cast(m.matrix_world.inverted() @ V((x, -3, z)), V((0, 1, 0))); return (m.matrix_world @ c).y+k if h else -.4
    for i in range(6): z = -.50+i*.10; w = .27-.10*abs(i-2)/3; bola((0, sup(0, z, .035), z), w*.85, b, (1, .36, .30))
    for s in (-1, 1):
        x, z = s*.19, .70; y = sup(x, z)
        bola((x, y+.02, z), .125, mat('ojo', '#fff6e0', 0, .1, capa=1), (.85, .5, 1.1)); bola((x*.98, y-.025, z), .085, GEMA('iris', '#ffa010', 1), (.8, .35, 1.1)); bola((x*.97, y-.045, z), .058, ne, (.55, .3, 1.2)); bola((x+.02, y-.062, z+.045), .018, mat('brillo', '#ffffff', 0, .1, 3)); tubo(suav([(x-s*.10, sup(x-s*.10, z+.11, -.01), z+.11), (x, sup(x, z+.16, -.02), z+.16), (x+s*.11, sup(x+s*.11, z+.13, -.01), z+.13)], 8), .026, e); bola((s*.07, sup(s*.07, .53, .004), .53), .024, ne)
        tubo(suav([(s*.18, .02, .93), (s*.27, .12, 1.10), (s*.24, .26, 1.24)], 10), [.075-.073*i/20 for i in range(21)], o); tubo(suav([(s*.40, 0, .68), (s*.55, .06, .76), (s*.64, .12, .74)], 8), [.05-.047*i/16 for i in range(17)], e)
        B = [V((s*.20, .28, .12)), V((s*.62, .42, .72)), V((s*1.18, .46, .62)), V((s*1.10, .44, .16)), V((s*.80, .40, -.10)), V((s*.48, .34, -.18))]
        for t in B[2:5]: tubo(suav([B[1], (B[1]+t)/2+V((0, .05, .06)), t], 8), [.035-.028*i/16 for i in range(17)], e)
        tubo(suav([B[0], (B[0]+B[1])/2+V((s*.06, 0, -.03)), B[1]], 8), .05, e); gema(B[1]+V((0, 0, .06)), .04, .16, o, 6); q = [B[1]]
        for a, c in zip(B[2:5], B[3:]): q += [a, (a+c)/2*.86+B[1]*.14]
        q += [B[5], B[0]]; n = len(q); obj(q, [(0, i, i+1) for i in range(1, n-1)], al, gro=.014)
        for k in (-1, 0, 1): tubo([(s*.36+k*.075, -.50, -.86), (s*.36+k*.085, -.60, -.90)], [.035, .006], o, res=6)
    for i in range(7): t = i/6; gema((0, .34+.10*math.sin(PI*t)-.28*t*t+.02, -.45+1.42*t), .06, .22, o, 4, (.5, 1, 1), (-.9+.9*t, 0, 0))
    gema((.98, .16, -.10), .10, .26, o, 4, (1, .4, 1), (0, .5, 0)); return (4, 0, -24)
def cofre(ma, me, extra):
    W, D, h = .78, .50, .46
    for i in range(5):
        for y in (-D, D): placa([(-W, -.5+i*.105), (W, -.5+i*.105), (W, -.4+i*.105), (-W, -.4+i*.105)], .07, ma, .012, y)
    for s in (-1, 1): o = placa([(-D, -.5), (D, -.5), (D, .02), (-D, .02)], .07, ma, .012); o.rotation_euler = (0, 0, PI/2); o.location = (s*W, 0, 0)
    placa([(-W, -.52), (W, -.52), (W, -.46), (-W, -.46)], 2*D, ma)
    for x in (-W, -.30, .30, W):
        for y in (-D-.045, D+.045): placa([(x-.055, -.53), (x+.055, -.53), (x+.055, .05), (x-.055, .05)], .03, me, .008, y)
        for z in (-.42, -.20, -.02): bola((x, -D-.065, z), .022, ORO())
    for y in (-D-.045, D+.045): placa([(-W-.04, -.0), (W+.04, -.0), (W+.04, .07), (-W-.04, .07)], .05, me, .01, y)
    pv = V((0, D, .06)); R = Matrix.Rotation(math.radians(-68), 4, 'X'); ta = []   # tapa abierta
    for i in range(9): a0, a1 = PI*i/9, PI*(i+1)/9; ta.append(obj([(x, -D+D*math.cos(a)*1.0*k-0*D, .40*math.sin(a)*k) for x in (-W, W) for a, k in ((a0+.01, 1), (a1-.01, 1), (a1-.01, .87), (a0+.01, .87))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], ma, bis=.01, liso=False))
    for x in (-W, -.30, .30, W): ta.append(obj([(x+dx, -D+D*math.cos(a)*k, .40*math.sin(a)*k) for a in np.linspace(0, PI, 19) for dx, k in ((-.055, 1.05), (.055, 1.05), (.055, .85), (-.055, .85))], [(j*4+i, j*4+(i+1) % 4, (j+1)*4+(i+1) % 4, (j+1)*4+i) for j in range(18) for i in range(4)]+[(0, 1, 2, 3), (72, 73, 74, 75)], me, bis=.008, liso=False))
    for o in ta: o.matrix_world = Matrix.Translation(pv) @ R
    placa([(-.13, -.22), (.13, -.22), (.13, .06), (-.13, .06)], .06, ORO(), .02, -D-.085); bola((0, -D-.12, -.05), .034, mat('negro', '#0a0608', 0, .1, capa=1)); placa([(-.014, -.14), (.014, -.14), (.014, -.05), (-.014, -.05)], .02, mat('negro', '#0a0608'), .002, -D-.12); r = random.Random(3)
    for i in range(190): a, b = r.uniform(-W+.12, W-.12), r.uniform(-D+.12, D-.12); torno([(.001, -.012), (.062, -.012), (.068, 0), (.062, .012), (.001, .012)], ORO(), 20, (a, b, .02+.20*(1-(a/W)**2)*(1-(b/D)**2)+r.uniform(-.04, .03))).rotation_euler = (r.uniform(-.6, .6), r.uniform(-.6, .6), 0)
    extra(r); return (12, 0, -28)
def paquete_inicio():
    def x(r):
        for k, (a, b) in enumerate(((-.40, .15), (-.30, -.08), (-.20, .12))): o = placa([(-.17, -.05), (.17, -.05), (.13, .06), (-.13, .06)], .15, ACERO(), .012); o.location = (a, b, .27+.09*(k == 1)); o.rotation_euler = (.2, .15*k, .5+k*.3)
        for a, c in ((.26, '#e0303c'), (.46, '#2f8cff')): torno([(.001, -.13), (.09, -.12), (.115, -.03), (.09, .05), (.035, .09), (.035, .17), (.045, .18), (.001, .18)], GEMA('p'+c, c, .5), 32, (a, -.02, .36)); torno([(.032, .16), (.036, .24), (.001, .245)], MADERA(), 20, (a, -.02, .36))
    return cofre(MADERA(), OSC(), x)
def paquete_forja():
    def x(r):
        for i in range(9): gema((-.5+i*.125, r.uniform(-.15, .2), .34+.08*math.sin(i*2.2)), .06+.02*(i % 3), .42+.12*(i % 2), GEMA('cristal', '#3fa8ff', 1.5), 6, rot=(r.uniform(-.4, .3), r.uniform(-.5, .5), 0))
    return cofre(mat('madera_azul', '#14264a', 0, .45, c2='#2b4a86', esc=3, rel=.4, tipo='veta', capa=.3), ACERO(), x)
TODOS = {k.replace('_', '-'): f for k, f in list(globals().items()) if k in ('espada_guardia', 'filo_dragon', 'arco_elfo', 'baston_astral', 'peto_acero', 'coraza_aurea', 'escudo_real', 'pico_hierro', 'pico_runico', 'hacha_roble', 'cana_plata', 'capa_carmesi', 'corona_invierno', 'dragoncito', 'paquete_inicio', 'paquete_forja')}
def hacer(k):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(2); S = bpy.context.scene; g = TODOS[k](); bpy.context.view_layer.update(); O = [o for o in S.objects if o.type == 'MESH']
    if os.environ.get('GLB', '1') == '1':
        # glTF no admite texturas procedurales: se exporta el color medio de cada material
        L = [(m.node_tree, l.from_socket, l.to_socket) for m in bpy.data.materials if m.node_tree for l in m.node_tree.links if l.to_socket.name == 'Base Color']
        for t, a, b in L: t.links.remove(b.links[0])
        bpy.ops.export_scene.gltf(filepath=os.path.join(H, 'public/modelos', k+'.glb'), export_apply=True, export_yup=True)
        for t, a, b in L: t.links.new(a, b)
        if os.environ.get('SOLO_GLB'): print('HECHO', k, flush=True); return
    R = Matrix.Rotation(math.radians(g[1]), 4, 'Y') @ Matrix.Rotation(math.radians(g[0]), 4, 'X') @ Matrix.Rotation(math.radians(g[2]), 4, 'Z')
    for o in O: o.matrix_world = R @ o.matrix_world
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; D = V((0, -1, .16)).normalized(); cam.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler(); M = cam.rotation_euler.to_matrix().transposed(); P = np.array([(M @ (o.matrix_world @ V(c)))[:] for o in O for c in (o.evaluated_get(dg).bound_box)])
    a, b = P.min(0), P.max(0); ce = M.transposed() @ V((a+b)/2); L = max(b[0]-a[0], b[1]-a[1])*1.03; cam.data.lens = 85; dist = L/2/math.tan(math.atan(18/85))+(b[2]-a[2])*.32; cam.location = ce+D*dist
    wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = next(x for x in wd.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.10, .16, .34, 1); bg.inputs[1].default_value = .7
    def luz(p, e, s, c): l = bpy.data.lights.new('l', 'AREA'); l.energy = e*L*L; l.size = s*L; l.color = c; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = ce+V(p)*L; o.rotation_euler = (ce-o.location).to_track_quat('-Z', 'Y').to_euler()
    luz((-1.0, -1.5, 1.2), 62, .9, (1, .90, .76)); luz((1.6, -.8, .3), 34, .7, (.55, .72, 1)); luz((.7, 1.4, 1.2), 90, .6, (1, .80, .50)); luz((-1.5, .9, .1), 50, .5, (.45, .65, 1)); luz((0, -1.2, -1.4), 12, 1, (.6, .7, 1))
    S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('CALIDAD', 56)); S.cycles.use_denoising = True; S.render.film_transparent = True; q = int(os.environ.get('LADO', 640)); S.render.resolution_x = S.render.resolution_y = q; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; t = os.path.join('/tmp', f'ih_{k}_{os.getpid()}.png'); S.render.filepath = t; bpy.ops.render.render(write_still=True)
    Image.open(t).save(os.path.join(H, 'public/img/objetos', k+'.webp'), quality=88); os.remove(t); print('HECHO', k, flush=True)
if __name__ == '__main__':
    import traceback
    for k in (sys.argv[1:] or TODOS):
        try: hacer(k)
        except Exception: print('FALLA', k); traceback.print_exc()

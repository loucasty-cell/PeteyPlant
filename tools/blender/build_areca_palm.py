"""Build the Areca Palm companion from paired leaflets and clustered canes."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_monstera import empty, material, mesh, pose_track, sphere, stem
from build_aloe import deliver, planter
from expansion_foliage import finish, linear, tube

TAU = math.tau


def leaflet(center, direction, length, width, droop, green, vein, phase):
    across = Vector((-direction.y, direction.x, 0)).normalized()
    normal = direction.cross(across).normalized()
    verts, pigment = [], []
    stations = (0, .12, .29, .45, .63, .79, .92)
    for t in stations:
        arch = math.sin(math.pi * t)
        p = center + direction * (length * t) + Vector((0, 0, .024 * arch - droop * t * t))
        spread = width * (.09 + .91 * arch ** .74) * (1 - .27 * t)
        camber = .002 + .007 * arch
        twist = normal * (.0035 * math.sin(phase) * arch)
        verts.extend((p - across * spread + twist, p + normal * camber,
                      p + across * spread - twist, p - normal * camber * .40))
        blade = green * (.94 + .11 * arch + .027 * math.sin(t * 13 + phase))
        pigment.extend((blade * .90, blade.lerp(vein, .23 - .12 * t),
                        blade * .93, blade.lerp(vein, .12) * .76))
    faces = [(i*4+j, i*4+(j+1)%4, (i+1)*4+(j+1)%4, (i+1)*4+j)
             for i in range(len(stations) - 1) for j in range(4)]
    faces.append((3, 2, 1, 0))
    tip = len(verts)
    verts.append(center + direction * length - Vector((0, 0, droop)))
    pigment.append(green * .92)
    faces.extend((tip - 4 + j, tip - 4 + (j+1)%4, tip) for j in range(4))
    return verts, faces, pigment


def frond(pivot, name, length, rise, fall, index, blade_mat, rachis):
    def spline(t):
        return Vector((length*t, .12*t*t*math.sin(index), rise*t-fall*t*t))

    count = round(10 + 5.2 * length)
    pairs = [.19 + .75 * (i / (count - 1)) ** .92 for i in range(count)]
    joins = sorted((t + (.007 + .004 * math.sin(i * 1.8 + index) if side > 0 else 0), side)
                   for i, t in enumerate(pairs) for side in (-1, 1))
    stations = (0, .07, .13, *(t for t, _ in joins), 1)
    tube(pivot, f"{name} tapered rachis", [spline(t) for t in stations], .018, rachis, 7,
         taper=[1 - .89 * t for t in stations])
    verts, faces, pigment = [], [], []
    mature, young, vein = (linear(code) for code in ("386a3d", "78a346", "a8b961"))
    for pair, (t, side) in enumerate(joins):
        phase = pair * 1.27 + index * 2.1
        envelope = math.sin(math.pi * t) ** .65
        span = length * (.10 + .33 * envelope) * (1 - .29 * t) * (1 + .045 * math.sin(phase))
        direction = Vector((.48 + .32*t, side*(.88-.34*t), .23 + .11*math.sin(phase))).normalized()
        green = mature.lerp(young, .31 + .31 * math.sin(index * 1.6) ** 2 + .13 * math.cos(phase))
        lv, lf, lp = leaflet(spline(t), direction, span,
                              (.012 + .026 * envelope) * (1 - .34 * t),
                              span * (.18 + .12 * t), green, vein, phase)
        start = len(verts)
        verts.extend(lv)
        faces.extend(tuple(start+j for j in face) for face in lf)
        pigment.extend(lp)
    finish(f"{name} · paired feather leaflets", verts, faces, blade_mat, pivot, pigment)


def wicker(root, light, medium, dark):
    count, courses, steps = 40, 7, 4
    verts, faces, tones = [], [], []
    for z_index in range(courses):
        for i in range(count):
            a = TAU*(i+.5*(z_index%2))/count
            z = .26+.067*z_index
            base = .675+.072*math.sin((z_index+.6)/courses*math.pi/2)
            start = len(verts)
            for u in range(steps + 1):
                t = u/steps
                angle = a + (.5-t)*TAU/count*1.17
                r = base + .025*math.sin(math.pi*t)
                for v in (0,1,2,3):
                    z_local = (v%2-.5)*.056
                    radius = r - (.018 if v>1 else 0)
                    verts.append((radius*math.cos(angle),radius*.91*math.sin(angle),z+z_local))
            for j in range(steps):
                for a0,b0 in ((0,1),(1,3),(3,2),(2,0)):
                    faces.append((start+j*4+a0,start+(j+1)*4+a0,start+(j+1)*4+b0,start+j*4+b0))
            end = start + steps*4
            faces.extend([(start,start+1,start+3,start+2),(end+2,end+3,end+1,end)])
            tones.extend([(i*3+z_index+i//5)%3]*(steps*4+2))
    obj = mesh("Woven rattan sleeve", verts, [tuple(reversed(face)) for face in faces], light, root)
    obj.data.materials.append(medium)
    obj.data.materials.append(dark)
    for face, tone in zip(obj.data.polygons, tones):
        face.material_index = tone
    # Rolled handles and top and bottom binding conceal the woven edge.
    for z, r in ((.238,.682),(.713,.75)):
        stem("Rolled basket binding", [(r*math.cos(a),r*.91*math.sin(a),z)
              for a in (TAU*j/36 for j in range(37))],.024, medium,root)


def make():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    scene=bpy.context.scene
    scene.render.fps=24
    scene.frame_start,scene.frame_end=1,73
    root=empty("Areca garden host")
    crown=empty("Palm cane performance",root)
    crown.location.z=1.03
    clay=material("Warm buff ceramic", "d5a679", .42, .16)
    band=material("Sienna planter band", "905638", .60)
    rim=material("Honey glaze", "bb8755", .33, .20)
    soil=material("Potting mix", "443529", .96)
    olive=material("Golden split cane", "a0a25b", .57)
    nodes=material("Ochre growth nodes", "777044", .62)
    petiole=material("Chartreuse rachis", "92ad64", .48)
    blade = material("Satin areca cuticle", "ffffff", .51, .10)
    pigment = blade.node_tree.nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = "Leaf pigments"
    shader = next(node for node in blade.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    blade.node_tree.links.new(pigment.outputs["Color"], shader.inputs["Base Color"])
    rattan=[material(f"Basket reed {i}", tone, .63)
            for i,tone in enumerate(("c89553","a9733c","b88146"))]
    planter(root,band,clay,rim)
    wicker(root,*rattan)
    sphere("Soil surface",(0,0,1.013),(.68,.62,.044),soil,root)
    cane_tops = []
    for k,(x,y,h) in enumerate(((-.18,.08,1.22),(.14,.10,1.36),(-.02,-.12,1.06),(.21,-.08,.88),(-.24,.18,.93))):
        stations = (0, .16, .33, .5, .68, .84, 1)
        axis = [Vector((x * (.58 + .78*t**1.55), y * (.60 + .70*t**1.55), -.05 + (h + .05)*t))
                for t in stations]
        radius = .063 - .005*k
        taper = [1 - .48*t for t in stations]
        tube(crown, f"Cluster cane {k}", axis, radius, olive, 11, taper=taper)
        for i in (2, 4):
            center = axis[i]
            tangent = (axis[i+1] - axis[i-1]).normalized()
            tube(crown, f"Cane growth ring {k}-{i}", [center - tangent*.011, center, center + tangent*.011],
                 radius * taper[i], nodes, 11, taper=(.96, 1.095, .95))
        top = axis[-1]
        tangent = (top - axis[-2]).normalized()
        tube(crown, f"Crownshaft {k}", [axis[-2], axis[-2].lerp(top, .40), top, top + tangent*.025],
             radius * taper[-2], petiole, 11, taper=(.96, 1.08, .84, .49))
        cane_tops.append(top)
    layouts=[
        ("Broad left split", 0, 2.95, 1.18, .76, .96),
        ("Forward left spray", 2, 3.76, 1.04, .64, 1.07),
        ("Tall center sweep", 1, 1.28, 1.11, 1.01, 1.17),
        ("Broad right split", 1, .22, 1.25, .58, 1.05),
        ("Right foreground fan", 3, -.53, 1.15, .65, .97),
        ("Back left silhouette", 4, 2.00, 1.06, .71, 1.09),
        ("Soft near curtain", 2, 4.92, .84, .52, .90),
        ("Young center sweep", 2, 4.10, .64, 1.19, .59),
        ("Rear arch", 3, .90, .92, .86, 1.04),
    ]
    for idx,(name,cane,rotation,length,rise,fall) in enumerate(layouts):
        pivot=empty(name,crown)
        pivot.location=cane_tops[cane]
        pivot.rotation_euler.z=rotation
        frond(pivot,name,length,rise,fall,idx,blade,petiole)
    ink=material("Coffee face pigment","352821",.36)
    ivory=material("Cream porcelain highlights","fff2d8",.33)
    petal=material("Cotton flower petals","f2dbb5",.67)
    pollen=material("Marigold flower center","c0822e",.52)
    eyes=[]
    for i,x in enumerate((-.214,.217)):
        eye=empty(f"Eye pivot {i}",root)
        eye.location=(x,-.663,.863)
        eyes.append(eye)
        sphere(f"Dark portrait eye {i}",(0,-.017,0),(.087,.036,.099),ink,eye)
        sphere(f"Porcelain shine {i}",(-.021,-.048,.029),(.019,.011,.020),ivory,eye)
    stem("Open smile in ceramic", [(-.137,-.683,.773),(-.063,-.691,.738),(.042,-.692,.741),(.126,-.683,.777)],
          .019,ink,root)
    x,y,z=.446,-.552,.917
    for j in range(5):
        a=TAU*j/5
        ob=sphere(f"Glaze flower petal {j}",(x+.061*math.cos(a),y,z+.061*math.sin(a)),(.048,.024,.028),petal,root)
        ob.rotation_euler.y=-a
    sphere("Flower pin center",(x,y-.018,z),(.039,.029,.038),pollen,root)
    motions={
        "Idle":(73,[(1,0,0),(23,.018,-.027),(51,-.022,.024),(73,0,0)]),
        "Notice":(30,[(1,0,0),(11,-.061,.091),(20,.036,-.043),(30,0,0)]),
        "Curious":(38,[(1,0,0),(15,-.065,.112),(38,-.061,.104)]),
        "Concerned":(41,[(1,0,0),(18,.16,-.046),(41,.148,-.049)]),
        "Relieved":(35,[(1,0,0),(15,-.047,.024),(35,-.039,.017)]),
        "Celebrate":(54,[(1,0,0),(10,-.05,.151),(22,.043,-.113),(34,-.058,.116),(54,0,0)]),
    }
    for name,(end,keys) in motions.items():
        pose_track(crown,name,"rotation_euler",[(frame,(rx,.20*rz,rz)) for frame,rx,rz in keys])
        s={"Concerned":.62,"Relieved":.73,"Celebrate":1.12}.get(name,1)
        blink=[(1,1),(30,1),(33,.09),(38,1),(73,1)] if name=="Idle" else [(1,1),(12,s),(end,s)]
        for eye in eyes:
            pose_track(eye,name,"scale",[(frame,(1,1,v)) for frame,v in blink])
    scene.frame_set(1)
    return scene,root


if __name__ == "__main__":
    deliver(make,"areca-palm",target_z=1.59,ortho_scale=4.11)

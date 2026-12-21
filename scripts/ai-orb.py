# Джерело 3D-кулі помічника (public/ai). Запуск: blender -b --factory-startup -P scripts/ai-orb.py -- full <папка для кадрів>
import bpy, sys, math, addon_utils
from mathutils import Vector
a=sys.argv[sys.argv.index("--")+1:]; mode=a[0]; out=a[1]; N=144
addon_utils.enable("cycles")
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("cycles")
sc=bpy.context.scene; sc.render.engine="CYCLES"
gpu=False
try:
    pr=bpy.context.preferences.addons["cycles"].preferences
    for t in("OPTIX","CUDA"):
        try:
            pr.compute_device_type=t; pr.get_devices()
            if any(d.type==t for d in pr.devices):
                for d in pr.devices: d.use=d.type==t
                gpu=True;break
        except Exception as e: print(e)
except Exception as e: print("pref",e)
sc.cycles.device="GPU" if gpu else "CPU"; print("GPU",gpu)
sc.cycles.samples=96; sc.cycles.use_denoising=True; sc.cycles.max_bounces=10; sc.cycles.transparent_max_bounces=8
sc.render.film_transparent=True; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
sc.render.use_persistent_data=True
sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"
rig=bpy.data.objects.new("Rig",None); sc.collection.objects.link(rig)
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    for q,v in k.items(): b.inputs[q.replace("_"," ")].default_value=v
    return m
white=mat("white",Base_Color=(.93,.95,.97,1),Roughness=.22,Coat_Weight=1.,Coat_Roughness=.03)
black=mat("black",Base_Color=(.008,.011,.016,1),Roughness=.18,Coat_Weight=1.)
metal=mat("metal",Base_Color=(.05,.065,.08,1),Metallic=1.,Roughness=.28)
glass=mat("glass",Base_Color=(1,1,1,1),Roughness=0.,Transmission_Weight=1.,IOR=1.18,Coat_Weight=1.)
def glow(name,s):
    m=mat(name,Base_Color=(0,0,0,1)); b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Strength"].default_value=s; return m
core=glow("core",4.2); ring=glow("ring",2.1); dim=glow("dim",1.1); bowlm=mat("bowl",Base_Color=(.006,.018,.024,1),Roughness=.75,Specular_IOR_Level=.06)
def add(o,m,smooth=True):
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
    o.parent=rig; o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type=="MESH":
        for p in o.data.polygons:p.use_smooth=True
    return o
# оболонка обертання навколо осі -Y (вісь ока): профіль (кут, радіус)
def lathe(name,prof,seg=160):
    v=[];f=[]
    for ang,r in prof:
        for i in range(seg):
            t=2*math.pi*i/seg; s=r*math.sin(ang)
            v.append((s*math.cos(t),-r*math.cos(ang),s*math.sin(t)))
    for j in range(len(prof)-1):
        for i in range(seg): k=(i+1)%seg; f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); return bpy.data.objects.new(name,me)
A=math.radians(37)
add(lathe("shell",[(A,.9),(A,.985),(A+.012,.997)]+[(A+.02+(math.pi-A-.02)*i/100,1.) for i in range(101)]),white)
add(lathe("glass",[(.0001+A*.985*i/40,.985) for i in range(41)]+[(A*.985*(1-i/40)+.0001,.955) for i in range(41)]),glass)
add(lathe("bowl",[(.0001,.35)]+[(A*1.15*i/30,.35+.5*(i/30)**1.6) for i in range(1,31)]+[(A*1.08,.93),(A*1.0,.975)]),bowlm)
def torus(R,r,y,m,arc=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=128,minor_segments=20,location=(0,y,0),rotation=(math.pi/2,0,0))
    o=bpy.context.object; return add(o,m)
torus(math.sin(A)*.995,.034,-math.cos(A)*.995,black)
torus(math.sin(A)*.90,.016,-math.cos(A)*.985,metal)
def curve(pts,r,m,cyc=False):
    c=bpy.data.curves.new("c","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True
    s=c.splines.new("POLY"); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,q in zip(s.points,pts): p.co=(*q,1)
    return add(bpy.data.objects.new("c",c),m)
def arc(R,y,a0,a1,r,m): return curve([(R*math.cos(a0+(a1-a0)*i/60),y,R*math.sin(a0+(a1-a0)*i/60)) for i in range(61)],r,m)
# зіниця, кільця, «схема»
bpy.ops.mesh.primitive_uv_sphere_add(radius=.115,segments=64,ring_count=32,location=(0,-.60,0)); add(bpy.context.object,core)
torus(.215,.014,-.64,ring); 
for a0,a1 in((.3,1.9),(2.4,3.9),(4.4,5.9)): arc(.31,-.68,a0,a1,.017,ring)
for a0,a1 in((-.5,.7),(1.2,2.0),(2.9,4.3)): arc(.405,-.72,a0,a1,.008,dim)
for i in range(40):
    t=2*math.pi*i/40; r0=.45; r1=.485 if i%5 else .515
    curve([(r0*math.cos(t),-.76,r0*math.sin(t)),(r1*math.cos(t),-.775,r1*math.sin(t))],.0055,dim)
# екватор-шов
E=[(.988*math.sin(t),-.988*math.cos(t),0) for t in [A+.03+(2*math.pi-2*A-.06)*i/200 for i in range(201)]]
curve(E,.022,black)
for t0 in(.95,1.5,-.95,-1.5,2.4,-2.4): curve([(1.0*math.sin(t0+d*.012),-1.0*math.cos(t0+d*.012),0) for d in range(13)],.013,ring)
# темна хвиля знизу та тонкі стики панелей
def sph(lon,lat,R=1.): return (R*math.sin(lon)*math.cos(lat),-R*math.cos(lon)*math.cos(lat),R*math.sin(lat))
for s in(1,-1):
    P=[]
    for i in range(121):
        u=i/120; P.append(sph(s*(2.6-2.6*u),-.22-.66*u*u*(3-2*u)-.12*math.sin(u*math.pi*2)*(1-u),.983))
    curve(P,.032,black)
    curve([sph(s*1.25,.03+1.2*i/60,1.) for i in range(61)],.0035,metal)
    curve([sph(s*(.25+2.4*i/80),.98+.10*math.sin(i/80*3.1),1.) for i in range(81)],.0035,metal)
# напис
c=bpy.data.curves.new("t","FONT"); c.body="TM · 320"; c.size=.105; c.align_x="CENTER"; to=bpy.data.objects.new("t",c); sc.collection.objects.link(to)
bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(to.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(to)
for s in(-1,1):
    m2=me.copy()
    for v in m2.vertices: v.co=sph(s*1.02+v.co.x,.10+v.co.y,1.003)
    add(bpy.data.objects.new("txt",m2),black,False)
# світло: м’які студійні панелі
def area(loc,size,e,col=(1,1,1),sy=None):
    l=bpy.data.lights.new("a","AREA"); l.energy=e; l.size=size; l.color=col
    if sy: l.shape="RECTANGLE"; l.size_y=sy
    o=bpy.data.objects.new("a",l); o.location=loc; o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
area((-2.6,-3.4,4.2),2.6,330,(1,.97,.93)); area((4.2,-1.2,1.6),1.2,120,(.86,.94,1),3.2); area((-4.5,1.5,.6),1.2,130,(.9,.95,1),3); area((0,3.,3.5),3,160); area((.5,-3.5,-3.6),3.2,95,(.92,.96,1))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes["Background"]
g=nt.nodes.new("ShaderNodeTexCoord"); sx=nt.nodes.new("ShaderNodeSeparateXYZ"); r=nt.nodes.new("ShaderNodeValToRGB"); mp=nt.nodes.new("ShaderNodeMapRange")
mp.inputs[1].default_value=-1; nt.links.new(g.outputs["Generated"],sx.inputs[0]); nt.links.new(sx.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
r.color_ramp.elements[0].color=(.10,.12,.15,1); r.color_ramp.elements[1].color=(.85,.88,.92,1); e=r.color_ramp.elements.new(.47); e.color=(.16,.18,.22,1); e=r.color_ramp.elements.new(.56); e.color=(.6,.63,.68,1); bg.inputs[1].default_value=1.0
cam=bpy.data.cameras.new("c"); cam.lens=85; co=bpy.data.objects.new("c",cam); co.location=(0,-7.6,.75); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(co); sc.camera=co
cam.lens=36/(2*math.tan(math.asin(1.045/7.637)))
# рух: (частка циклу, поворот вправо/вліво, вгору/вниз, тепло 0..1)
K=[(0,24,4,0),(.05,24,4,0),(.19,46,2,0),(.25,46,2,.15),(.42,-46,2,1),(.49,-46,2,1),(.62,-8,30,1),(.69,-8,30,.85),(.82,8,-26,.1),(.88,8,-26,0),(1,24,4,0)]
def pose(u):
    for p,q in zip(K,K[1:]):
        if u<=q[0]:
            t=(u-p[0])/(q[0]-p[0]); t=t*t*t*(t*(6*t-15)+10); return [p[i]+(q[i]-p[i])*t for i in(1,2,3)]
CY=[(.02,.80,.95),(.0,.62,.82)]; AM=[(1.,.60,.04),(1.,.46,.01)]
mix=lambda a,b,t:tuple(x+(y-x)*t for x,y in zip(a,b))
def setf(i):
    y,p,h=pose((i%N)/N); rig.rotation_mode="ZXY"
    from mathutils import Matrix
    rig.rotation_mode="QUATERNION"; rig.rotation_quaternion=(Matrix.Rotation(math.radians(y),3,"Z")@Matrix.Rotation(math.radians(-p),3,"X")).to_quaternion()
    for m,k in((core,0),(ring,1),(dim,1)): m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value=(*mix(CY[k],AM[k],h),1)
    glass.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*mix((.80,.97,1.),(1.,.82,.40),h),1)
    bowlm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*mix((.006,.022,.03),(.075,.035,.006),h),1)
R=480 if mode=="preview" else 288
sc.render.resolution_x=sc.render.resolution_y=R
fr=[0,32,64,94,124,50] if mode=="preview" else range(N)
for i in fr:
    setf(i); sc.render.filepath=f"{out}/{'p' if mode=='preview' else 'o'}{i:04d}.png"; bpy.ops.render.render(write_still=True)

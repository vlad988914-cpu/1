# Джерело 3D-робота помічника (public/ai/robot*.webp). Запуск: blender -b --factory-startup -P scripts/ai-robot.py -- full <папка для кадрів>
# Жовтий робот-помічник для кнопки ШІ. blender -b --factory-startup -P ai-robot.py -- preview|full <папка>
import bpy, sys, math, addon_utils
from mathutils import Vector, Matrix
a=sys.argv[sys.argv.index("--")+1:]; mode=a[0]; out=a[1]; N=200
bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable("cycles")
sc=bpy.context.scene; sc.render.engine="CYCLES"; gpu=False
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
sc.cycles.samples=80; sc.cycles.use_denoising=True
sc.render.film_transparent=True; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
sc.render.use_persistent_data=True; sc.view_settings.view_transform="Standard"; sc.view_settings.look="Medium High Contrast"; sc.view_settings.exposure=-.35
def obj(name):
    e=bpy.data.objects.new(name,None); sc.collection.objects.link(e); return e
rig=obj("Rig"); head=obj("Head"); head.parent=rig; head.location=(0,0,.06)
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    for q,v in k.items(): b.inputs[q.replace("_"," ")].default_value=v
    return m
yel=mat("yellow",Base_Color=(1.,.56,.0,1),Roughness=.2,Coat_Weight=1.,Coat_Roughness=.04)
dark=mat("dark",Base_Color=(.035,.036,.042,1),Roughness=.32,Coat_Weight=.6)
scr=mat("screen",Base_Color=(.004,.004,.006,1),Roughness=.08,Coat_Weight=1.,Coat_Roughness=0.)
glowm=mat("glow",Base_Color=(0,0,0,1)); g=glowm.node_tree.nodes["Principled BSDF"]
g.inputs["Emission Color"].default_value=(1.,.80,.45,1); g.inputs["Emission Strength"].default_value=3.2
emb=mat("emboss",Base_Color=(.55,.22,.004,1),Roughness=.35,Coat_Weight=1.)
def fin(o,m,parent,bevel=0,sub=1):
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    if bevel:
        b=o.modifiers.new("b","BEVEL"); b.width=bevel; b.segments=5; b.limit_method="NONE"
    if sub: s=o.modifiers.new("s","SUBSURF"); s.levels=sub; s.render_levels=sub
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    wm=o.matrix_world.copy(); o.parent=parent; o.matrix_world=wm; return o
def box(loc,dim,m,parent,bevel):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=(dim[0]/2,dim[1]/2,dim[2]/2); return fin(o,m,parent,bevel)
def ball(loc,r,m,parent,sc_=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=48,ring_count=24,location=loc); o=bpy.context.object; o.scale=sc_; return fin(o,m,parent,0,0)
def cyl(loc,r,h,m,parent,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=48,location=loc,rotation=rot); o=bpy.context.object; return fin(o,m,parent,.02,1)
H=.62  # центр голови
box((0,0,H),(1.16,.92,.94),yel,head,.24)
box((0,-.41,H-.01),(.92,.14,.70),scr,head,.17)
eyes=[ball((s*.2,-.485,H+.08),.058,glowm,head,(1,.35,1.35)) for s in(-1,1)]
c=bpy.data.curves.new("smile","CURVE"); c.dimensions="3D"; c.bevel_depth=.017; c.bevel_resolution=4; c.use_fill_caps=True
sp=c.splines.new("POLY"); P=[(.095*math.cos(t),-.49,H-.06+.06*math.sin(t)) for t in[math.radians(205+130*i/30) for i in range(31)]]
sp.points.add(len(P)-1)
for p,q in zip(sp.points,P): p.co=(*q,1)
sm=bpy.data.objects.new("smile",c); sc.collection.objects.link(sm); sm.data.materials.append(glowm); sm.parent=head
for s in(-1,1):
    cyl((s*.6,0,H),.17,.12,dark,head,(0,math.pi/2,0)); cyl((s*.665,0,H),.11,.06,yel,head,(0,math.pi/2,0))
cyl((0,0,.1),.16,.14,dark,rig)
box((0,0,-.2),(.74,.58,.56),yel,rig,.2)
for i,(x,h) in enumerate(((-.07,.05),(0,.085),(.07,.12))): box((x,-.29,-.24+h/2),(.045,.03,h),emb,rig,.012)
arms={}
for s in(-1,1):
    piv=obj(f"sh{s}"); piv.parent=rig; piv.location=(s*.42,0,-.05)
    ball((s*.42,0,-.05),.1,dark,piv)
    cyl((s*.42,0,-.22),.085,.26,yel,piv); ball((s*.42,0,-.40),.115,yel,piv,(1,.9,1))
    arms[s]=piv
def area(loc,size,e,col=(1,1,1)):
    l=bpy.data.lights.new("a","AREA"); l.energy=e; l.size=size; l.color=col
    o=bpy.data.objects.new("a",l); o.location=loc; o.rotation_euler=(Vector((0,0,.3))-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
area((-2.6,-3.6,4.),2.6,300,(1,.97,.92)); area((4.,-1.,1.8),1.4,140,(.85,.93,1)); area((-4.2,1.5,.8),1.4,120,(.9,.95,1)); area((0,3,3.5),3,150); area((.4,-3.4,-3.),3,70,(1,.95,.9))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.55,.57,.6,1); w.node_tree.nodes["Background"].inputs[1].default_value=.55
cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co
tgt=Vector((0,0,.22)); co.location=(0,-8,1.1); co.rotation_euler=(tgt-co.location).to_track_quat("-Z","Y").to_euler(); cam.lens=36*8.05/2.15
ss=lambda t:t*t*t*(t*(6*t-15)+10)
def seg(u,K,i):
    for p,q in zip(K,K[1:]):
        if u<=q[0]: t=(u-p[0])/(q[0]-p[0]); return p[i]+(q[i]-p[i])*ss(t)
    return K[-1][i]
# (кадр, поворот тулуба, нахил голови, рука+: підйом, коливання)
K=[(0,-14,0,0),(40,-14,0,0),(70,12,0,0),(84,12,4,0),(96,10,6,1),(132,10,6,1),(146,10,0,0),(176,-14,0,0),(200,-14,0,0)]
def blink(i):
    for b in(32,160,169):
        d=abs(i-b)
        if d<=3: return .12+.88*(d/3)**1.5
    return 1.
def setf(i):
    yaw=seg(i,K,1); tilt=seg(i,K,2); up=seg(i,K,3)
    rig.rotation_euler=(0,0,math.radians(yaw)); rig.location=(0,0,.018*math.sin(2*math.pi*i/100))
    head.rotation_euler=(0,math.radians(tilt),math.radians(3*math.sin(2*math.pi*i/N)))
    wave=up*math.sin(2*math.pi*(i-96)/12)*18 if up>.99 else 0
    arms[1].rotation_euler=(math.radians(-55*up),math.radians(-12-(108*up)-wave),0)
    arms[-1].rotation_euler=(0,math.radians(12+2*math.sin(2*math.pi*i/100)),0)
    for e in eyes: e.scale=(1,.35,1.35*blink(i))
R=480 if mode=="preview" else 288
sc.render.resolution_x=sc.render.resolution_y=R
fr=[0,32,70,90,110,160] if mode=="preview" else range(N)
for i in fr:
    setf(i); sc.render.filepath=f"{out}/{'p' if mode=='preview' else 'o'}{i:04d}.png"; bpy.ops.render.render(write_still=True)

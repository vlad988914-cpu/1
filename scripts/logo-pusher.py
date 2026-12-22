# Джерело робота, що штовхає логотип (public/ai/pusher.webp, src/logoPusher.json). Запуск: blender -b --factory-startup -P scripts/logo-pusher.py -- full <папка>
# Білий робот-андроїд, що штовхає/тягне плитку логотипа. blender -b --factory-startup -P logo-pusher.py -- preview|full <папка>
import bpy, sys, math, json, addon_utils
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index("--")+1:]; mode=a[0]; out=a[1]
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
sc.cycles.samples=48; sc.cycles.use_denoising=True
sc.render.film_transparent=True; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
sc.render.use_persistent_data=True; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    for q,v in k.items(): b.inputs[q.replace("_"," ")].default_value=v
    return m
WH=mat("white",Base_Color=(.86,.87,.89,1),Roughness=.3,Coat_Weight=.8,Coat_Roughness=.08)
GR=mat("grey",Base_Color=(.42,.44,.47,1),Roughness=.35,Coat_Weight=.5)
DK=mat("dark",Base_Color=(.03,.033,.04,1),Roughness=.35)
VI=mat("visor",Base_Color=(.004,.005,.008,1),Roughness=.06,Coat_Weight=1.,Coat_Roughness=0.)
EY=mat("eye",Base_Color=(0,0,0,1)); EY.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value=(.25,.75,1,1); EY.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value=2.
def done(o,m,bev=0):
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    if bev:
        b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=4; b.limit_method="NONE"
        s=o.modifiers.new("s","SUBSURF"); s.levels=s.render_levels=1
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    return o
def rbox(d,m,bev,loc=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=(d[0]/2,d[1]/2,d[2]/2); return done(o,m,bev)
def ball(r,m,loc=(0,0,0),s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=40,ring_count=20,location=loc); o=bpy.context.object; o.scale=s; return done(o,m)
def emp(n,parent=None,loc=(0,0,0)):
    e=bpy.data.objects.new(n,None); sc.collection.objects.link(e); e.parent=parent; e.location=loc; return e
def par(o,p):
    o.parent=p; return o
L1,L2,A1,A2,SP=.32,.32,.24,.24,.40
pelvis=emp("pelvis"); torso=emp("torso",pelvis); head=emp("head",torso,(0,0,SP+.17))
par(rbox((.22,.3,.14),WH,.05,(0,0,-.02)),pelvis)
par(rbox((.19,.25,.1),DK,.035,(0,0,.07)),torso)
par(rbox((.25,.36,.29),WH,.08,(.01,0,.27)),torso)
par(rbox((.16,.3,.3),WH,.06,(-.16,0,.27)),torso)
par(rbox((.03,.2,.12),GR,.012,(.13,0,.3)),torso)
c=bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=.08,location=(0,0,SP+.03)); par(done(bpy.context.object,DK),torso)
par(ball(.15,WH,(0,0,0),(1,.95,.93)),head)
par(ball(.135,VI,(.055,0,-.012),(.78,.86,.66)),head)
for y in(-.045,.045): par(ball(.022,EY,(.155,y,-.01),(.4,1,1)),head)
for y in(-.15,.15): par(ball(.045,GR,(0,y,0),(1,.5,1)),head)
def seg(d,m,bev): return rbox(d,m,bev)
parts={}
for s,y in(("L",.2),("R",-.2)):
    parts["sh"+s]=ball(.075,WH); parts["ua"+s]=seg((.085,.085,A1*.8),WH,.03); parts["el"+s]=ball(.045,DK)
    parts["fa"+s]=seg((.08,.08,A2*.62),WH,.03); parts["ha"+s]=ball(.05,WH,s=(1.2,.8,1))
for s in("L","R"):
    parts["hp"+s]=ball(.06,DK); parts["th"+s]=seg((.13,.12,L1*.8),WH,.045); parts["kn"+s]=ball(.058,DK)
    parts["sn"+s]=seg((.14,.125,L2*.78),WH,.045); parts["ft"+s]=seg((.24,.12,.07),WH,.03)
def place_seg(o,A,B):
    o.location=(A+B)/2; o.rotation_mode="QUATERNION"; o.rotation_quaternion=(B-A).to_track_quat("Z","Y")
def ik(A,T,l1,l2,sign):
    d=T-A; n=max(min(d.length,(l1+l2)*.999),1e-4); ang=math.atan2(d.z,d.x)
    al=math.acos(max(-1,min(1,(l1*l1+n*n-l2*l2)/(2*l1*n))))
    a2=ang+sign*al; return Vector((A.x+l1*math.cos(a2),A.y,A.z+l1*math.sin(a2)))
ss=lambda t:t*t*t*(t*(6*t-15)+10)
Zc=.80
IDLE=dict(px=-.40,pz=.755,phi=.03,hx=None,fl=(-.36,.07,0),fr=(-.45,.07,0),hp=0)
PUSH=dict(px=-.58,pz=.63,phi=.45,hx=(-.005,Zc),fl=(-.45,.07,0),fr=(-.88,.10,.45),hp=-.2)
PULL=dict(px=-.24,pz=.60,phi=-.33,hx=(-.005,Zc),fl=(-.13,.075,-.25),fr=(-.5,.07,0),hp=.12)
def hang(p):
    sx=p["px"]+SP*math.sin(p["phi"]); sz=p["pz"]+SP*math.cos(p["phi"]); return (sx+.05,sz-.44)
def lerp(p,q,t):
    r={}
    for k in p:
        a_,b_=p[k],q[k]
        if k=="hx":
            a_=a_ or hang(p); b_=b_ or hang(q)
        if isinstance(a_,tuple): r[k]=tuple(x+(y-x)*t for x,y in zip(a_,b_))
        else: r[k]=a_+(b_-a_)*t
    return r
def step_lift(p,q,t,k):
    dx=abs(p[k][0]-q[k][0]); return .07*math.sin(math.pi*t) if dx>.08 else 0
def trans(p,q,t):
    u=ss(t); r=lerp(p,q,u)
    # ноги переступають по черзі: спершу задня, потім передня
    for k,(t0,t1) in(("fr",(0,.6)),("fl",(.4,1))):
        tt=min(1,max(0,(t-t0)/(t1-t0))); v=ss(tt); f=tuple(x+(y-x)*v for x,y in zip(p[k],q[k]))
        r[k]=(f[0],f[1]+step_lift(p,q,tt,k),f[2])
    return r
def walk(base,t,P,s,back=False):
    r=dict(base); 
    for k,ph in(("fl",0),("fr",.5)):
        u=(t/P+ph)%1; cx=(base["fl"][0]+base["fr"][0])/2
        if u<.6: x=s-2*s*u/.6; z=0
        else: w=(u-.6)/.4; x=-s+2*s*ss(w); z=.07*math.sin(math.pi*w)
        if back: x=-x
        r[k]=(cx+x,.07+z,.0)
    r["pz"]=base["pz"]+.012*math.cos(4*math.pi*t/P)
    return r
WALKP=12; S_=.2; V=2*S_/(.6*WALKP)
PUSHW=dict(PUSH,fl=(-.47,.07,0),fr=(-.87,.07,0)); PULLW=dict(PULL,fl=(-.2,.07,0),fr=(-.5,.07,0))
def strain(base,t,n=24,back=False):
    r=dict(base); w=math.sin(2*math.pi*t/n)
    r["px"]+= .012*math.sin(2*math.pi*t*3/n) ; r["phi"]+=.025*w*(-1 if back else 1)
    r["hp"]+=.06*math.sin(2*math.pi*t*2/n)
    k="fr" if not back else "fl"; f=r[k]; ph=(t%12)/12
    r[k]=(f[0]+(.035*math.sin(2*math.pi*ph) if not back else -.02*math.sin(2*math.pi*ph)),f[1]+.025*max(0,math.sin(2*math.pi*ph)),f[2])
    return r
clips=[("idle",16),("toPush",8),("strain",24),("walk",WALKP),("fromPush",8),("toPull",8),("pullStrain",24),("pullWalk",WALKP),("fromPull",8)]
def pose(name,t,n):
    u=t/n
    if name=="idle":
        r=dict(IDLE); r["pz"]+=.006*math.sin(2*math.pi*u); r["hp"]=.08*math.sin(2*math.pi*u); return r
    if name=="toPush": return trans(IDLE,PUSHW,(t+1)/n)
    if name=="strain": return strain(PUSHW,t)
    if name=="walk": return walk(PUSHW,t,WALKP,S_)
    if name=="fromPush": return trans(PUSHW,IDLE,(t+1)/n)
    if name=="toPull": return trans(IDLE,PULLW,(t+1)/n)
    if name=="pullStrain": return strain(PULLW,t,back=True)
    if name=="pullWalk": return walk(PULLW,t,WALKP,S_,back=True)
    if name=="fromPull": return trans(PULLW,IDLE,(t+1)/n)
def apply(p):
    P=Vector((p["px"],0,p["pz"])); pelvis.location=P; torso.rotation_euler=(0,p["phi"],0); head.rotation_euler=(0,p["hp"]-p["phi"]*.4,0)
    shoulder=lambda y: Vector((P.x+SP*math.sin(p["phi"]),y,P.z+SP*math.cos(p["phi"])))
    hx=p["hx"] or hang(p)
    for s,y,hy in(("L",.2,.13),("R",-.2,-.13)):
        A=shoulder(y); T=Vector((hx[0]-.05,hy,hx[1])); E=ik(Vector((A.x,y,A.z)),T,A1,A2,-1); E.y=(y+hy)/2
        parts["sh"+s].location=A; parts["el"+s].location=E
        place_seg(parts["ua"+s],A,E); place_seg(parts["fa"+s],E,T); parts["ha"+s].location=T+(T-E).normalized()*.03
    for s,y in(("L",.09),("R",-.09)):
        f=p["f"+s.lower()]; H=Vector((P.x,y,P.z-.06)); F=Vector((f[0],y,f[1])); K=ik(H,F,L1,L2,1); K.y=y
        parts["hp"+s].location=H; parts["kn"+s].location=K; place_seg(parts["th"+s],H,K); place_seg(parts["sn"+s],K,F)
        ft=parts["ft"+s]; ft.rotation_mode="XYZ"; ft.rotation_euler=(0,f[2],0)
        off=Vector((.045,0,-.035)); off.rotate(ft.rotation_euler); ft.location=F+off
def area(loc,size,e,col=(1,1,1)):
    l=bpy.data.lights.new("a","AREA"); l.energy=e; l.size=size; l.color=col
    o=bpy.data.objects.new("a",l); o.location=loc; o.rotation_euler=(Vector((-.4,0,.7))-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
area((1.5,-3.5,3.5),2.5,260,(1,.97,.93)); area((-3.5,1.,2.),1.5,160,(.85,.92,1)); area((-1,3.5,2.5),2.5,120); area((2.5,-1,.3),1.5,60,(1,.9,.8))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.6,.62,.66,1); w.node_tree.nodes["Background"].inputs[1].default_value=.5
cam=bpy.data.cameras.new("c"); cam.type="ORTHO"; cam.ortho_scale=1.62
co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co
TG=Vector((-.46,0,.73)); th=math.radians(24); el=math.radians(7)
co.location=TG+Vector((math.sin(th)*math.cos(el),-math.cos(th)*math.cos(el),math.sin(el)))*10
co.rotation_euler=(TG-co.location).to_track_quat("-Z","Y").to_euler()
W,H=224,256; sc.render.resolution_x=W; sc.render.resolution_y=H
bpy.context.view_layer.update()
def px(pt):
    u=world_to_camera_view(sc,co,Vector(pt)); return (u.x*W,(1-u.y)*H)
meta=dict(fw=W,fh=H,contact=px((0,-.13,Zc)),floor=px((-.45,0,0))[1],ppx=px((1,0,0))[0]-px((0,0,0))[0],top=px((-.40,0,1.465))[1],v=V,clips=clips)
seq=[(n,t,k) for n,k in clips for t in range(k)]
if mode=="preview":
    pick={("idle",0),("toPush",7),("strain",6),("walk",3),("walk",9),("pullStrain",6),("pullWalk",3),("fromPull",4)}
    seq=[x for x in seq if (x[0],x[1]) in pick]
else:
    json.dump(meta,open(out+"/meta.json","w"))
print("META",meta)
for idx,(n,t,k) in enumerate(seq):
    apply(pose(n,t,k)); sc.render.filepath=f"{out}/{n}_{t:02d}.png"; bpy.ops.render.render(write_still=True)

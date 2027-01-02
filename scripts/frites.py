"""Blender 4.5 -b -P scripts/frites.py -- directory-containing-1000101599.jpg
Dimensions in mm prior to conversion. Front panel UVs from the customer's box."""
import bpy, sys, random, numpy as np, bmesh
from math import *
from mathutils import Vector
from pathlib import Path
src=Path(sys.argv[sys.argv.index('--')+1])
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=np.random.default_rng(42)
random.seed(64)
R=random.uniform
def mat(name,c,r=.52,img=None):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Roughness'].default_value=r
 p.inputs['Base Color'].default_value=(*c,1)
 if img is not None:
  h,w,_=img.shape
  im=bpy.data.images.new(name,w,h,alpha=False)
  im.pixels.foreach_set(np.dstack((np.clip(img,0,1),np.ones((h,w)))).astype('f').ravel())
  im.pack()
  t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im;t.location=(-640,320)
  m.node_tree.links.new(t.outputs[0],p.inputs['Base Color'])
 return m
black=mat('Carton noir',(.008,.007,.008))
paper=mat('Ivoire',(.87,.75,.606),.8)
crease=mat('Rainure',(.58,.47,.36))
# Sample only the printed faces. Neutralise the restaurant lighting.
def read(file):
 a=bpy.data.images.load(str(next(src.rglob(file+'.jpg'))))
 w,h=a.size;pixels=np.array(a.pixels[:]).reshape(h,w,4)[::-1,:,:3]
 bpy.data.images.remove(a)
 return pixels
def printmat(name,a,corners):
 v,u=np.mgrid[0:1:384j,0:1:640j]
 bl,br,tr,tl=map(np.array,corners)
 pos=(bl+(br-bl)*u[...,None])*(1-v[...,None])+(tl+(tr-tl)*u[...,None])*v[...,None]
 x,y=pos.transpose(2,0,1);i=x.astype(int);j=y.astype(int)
 def sample(j):
  return (a[j,i,0]*(1-x+i)+a[j,i+1,0]*(x-i))
 lum=sample(j)*(1-y+j)+sample(j+1)*(y-j)
 ink=np.clip((lum-.16)/.65,0,1)
 return mat(name,(1,1,1),.47,(.079+.91*ink[...,None])*np.array([1,.98,.95]))
front=printmat('Sérigraphie',read('1000101599'),[(132,873),(420,862),(421,695),(110,706)])
photo=read('1000101601')
lid=printmat('Couvercle',photo,[(477,398),(94,401),(106,659),(475,654)])
back=printmat('Dos',photo,[(475,658),(106,665),(116,881),(475,879)])
# potato microstructure, toasted cut surfaces and blisters
h,w=768,512
def noise(n):
 y,x=np.mgrid[0:h,0:w]/n
 i=x.astype(int);j=y.astype(int);x-=i;y-=j
 a=rng.standard_normal((j.max()+2,i.max()+2))
 return ((1-x)*a[j,i]+x*a[j,i+1])*(1-y)+((1-x)*a[j+1,i]+x*a[j+1,i+1])*y
v,u=np.mgrid[0:1:768j,0:1:512j]
# Project narrow strips of the photographed fry faces onto the four sides.
# Sample inside each contour to avoid the tray and surrounding food.
photo_food=read("1000101597")
def potato_sample(a,b,half,s,t):
 a,b=np.array(a),np.array(b)
 d=b-a; perp=np.array([-d[1],d[0]]) / np.linalg.norm(d)
 x,y=(a+t[...,None]*d+perp*half*s[...,None]).transpose(2,0,1)
 i=x.astype(int);j=y.astype(int)
 def row(j):
  return photo_food[j,i]*(1-x+i)[...,None]+photo_food[j,i+1]*(x-i)[...,None]
 return row(j)*(1-y+j)[...,None]+row(j+1)*(y-j)[...,None]
samples=[((169,605),(239,523),9),((185,634),(282,605),7),
         ((332,693),(376,599),7),((464,565),(552,501),7)]
skin=np.zeros((h,w,3))
for i,(a,b,half) in enumerate(samples):
 s=u*4-i
 amp=np.clip((.65-np.abs(s-.5))/.3,0,1)
 patch=potato_sample(a,b,half,np.sin((s-.5)*pi),v if i%2 else 1-v)
 skin+=amp[...,None]*patch
# Periodic noise across UV seam, toasted edges and small blistered areas.
n=noise(1)*.39+noise(3)*.52+noise(7)*.29+noise(17)*.18
blister=np.clip((noise(7)+.42*noise(3)-.82)*1.5,0,1)
tone=.086*n+.035*noise(42)-.16*np.exp(-np.minimum(v,1-v)*29)-.12*blister-.21*(n< -1.70)
rgb=.65*skin+.35*np.array([.99,.70,.19])+tone[...,None]*np.array([.81,1,.69])
rgb[:,-16:]=rgb[:,-16:]*(1-np.linspace(0,1,16)[None,:,None])+rgb[:,0:1]*np.linspace(0,1,16)[None,:,None]
frite=mat('Friture dorée',(1,1,1),.36,rgb)
# Tangent-space detail remains visible in the GLB and in Blender.
def normal_texture(m):
 ht=noise(3)*.55+noise(8)*1.2+noise(23)*1.7+.56*n+blister*.75
 dy,dx=np.gradient(ht)
 norm=np.stack([-dx*.32,-dy*.32,np.ones_like(dx)],2)
 norm=.5+.5*norm/np.linalg.norm(norm,axis=2,keepdims=True)
 im=bpy.data.images.new("Croûte",w,h,alpha=False)
 im.colorspace_settings.name="Non-Color"
 im.pixels.foreach_set(np.dstack((norm,np.ones((h,w)))).astype('f').ravel())
 im.pack()
 nodes=m.node_tree.nodes; links=m.node_tree.links
 t=nodes.new("ShaderNodeTexImage");t.image=im;t.location=(-870,-130)
 bump=nodes.new("ShaderNodeNormalMap");bump.location=(-480,-130)
 links.new(t.outputs[0],bump.inputs["Color"])
 links.new(bump.outputs["Normal"],nodes["Principled BSDF"].inputs["Normal"])
normal_texture(frite)
# Warm reflected colour at the fold where the fries meet the card.
warm=np.exp(-v*5.2)*(.95-.32*np.cos(2*pi*u))
for sx,sy in [(.15,.55),(.39,.39),(.5,.32),(.78,.5),(.92,.22)]:
 t=np.clip((v+.04)/sy,0,1)
 warm+=.3*np.exp(-((u-sx+.21*(1-t))**2+(v-sy*t)**2)/.013)
liner=mat("Intérieur du couvercle",(1,1,1),.86,
          np.array([.952,.918,.856])-warm[...,None]*np.array([.19,.33,.51]))
assembly=bpy.data.objects.new('Frites M',None);bpy.context.collection.objects.link(assembly)
def mesh(name,verts,faces,mats,indices=None,uv=None,smooth=False):
 me=bpy.data.meshes.new(name);me.from_pydata([tuple(i*.001 for i in v) for v in verts],[],faces)
 for m in mats:me.materials.append(m)
 tex=me.uv_layers.new() if uv else None
 for k,f in enumerate(me.polygons):
  f.material_index=indices[k] if indices else 0;f.use_smooth=smooth
  if tex:
   for l,p in zip(f.loop_indices,uv[k]):tex.data[l].uv=p
 me.update();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=assembly
 return ob
def panel(name,o,X,Y,N,material,outline=None,inside=paper):
 o,X,Y,N=map(Vector,(o,X,Y,N))
 poly=outline or [(0,0),(1,0),(1,1),(0,1)]
 count=len(poly);ids=list(range(count));rev=list(reversed(ids))
 verts=[o+x*X+y*Y-d*N for d in [0,.49] for x,y in poly]
 sides=[(i,i+count,(i+1)%count+count,(i+1)%count) for i in ids]
 mesh(name,verts,[ids,[i+count for i in rev]]+sides,[material,inside,paper],[0,1]+[2]*count,[poly,poly[::-1]]+[[(0,0)]*4]*count)
panel('Face',(-52,-36,0),(104,0,0),(0,0,60),(0,-1,0),front)
panel('Dos',(52,36,0),(-104,0,0),(0,0,60),(0,1,0),back)
panel('Fond',(-52,36,0),(104,0,0),(0,-72,0),(0,0,-1),black)
panel('Couvercle',(52,36,60),(-104,0,0),(0,12,71),(0,.986,-.167),lid,inside=liner)
outline=[(0,0),(1,0)]+[(cx+.06*cos(i*pi/16),.69+.31*sin(i*pi/16)) for cx,start in [(.94,0),(.06,8)] for i in range(start,start+9)]
panel('Languette',(52,48,131),(-104,0,0),(0,3.8,20),(0,.986,-.167),black,outline)
panel('Pli',(-52,47.41,130.75),(104,0,0),(0,.092,.55),(0,-.986,.167),crease,inside=black)
for side in [-1,1]:
 # punched ventilation holes in diagonal, real through walls
 verts=[];faces=[];inds=[]
 for j in range(3):
  b=len(verts)
  for d in [52,51.51]:
   for hole in [False,True]:
    for k in range(32):
     a=k*pi/16;c=cos(a);s=sin(a);r=max(abs(c),abs(s))
     verts.append((side*d,side*(24*j-24+(3.55*c if hole else 12*c/r)),10+j*20+(3.55*s if hole else 10*s/r)))
  for k in range(32):
   i=b+k;l=b+(k+1)%32
   faces.extend([(i,l,l+32,i+32),(i+64,i+96,l+96,l+64),(l+32,l+96,i+96,i+32)])
   inds.extend([0,1,1])
  for other in range(3):
   if other==j:continue
   b=len(verts)
   for d in [52,51.51]:
    for k in range(32):
     c=cos(k*pi/16);s=sin(k*pi/16);r=max(abs(c),abs(s))
     verts.append((side*d,side*(24*other-24+12*c/r),10+j*20+10*s/r))
   faces.extend([list(range(b,b+32)),list(reversed(range(b+32,b+64)))])
   inds.extend([0,1])
 for z in [0,60]:
  b=len(verts)
  verts.extend([(side*x,y,z) for x,y in [(52,-36),(52,36),(51.51,36),(51.51,-36)]])
  faces.append(list(range(b,b+4)));inds.append(1)
 ob=mesh('Aérations',verts,faces,[black,paper],inds)
 panel('Rabat',(side*51.95,side*-35.7,60),(0,side*71.4,0),(-side*1,0,13),(side,0,.077),black,[(0,0),(1,0),(.96,.35),(.95,.9),(.93,1),(.07,1),(.05,.9),(.04,.35)])
def fry(A,B,width,hidden=False):
 A=Vector(A);B=Vector(B);D=(B-A).normalized();X=D.orthogonal().normalized()
 Y=D.cross(X);angle=R(0,pi);twist=R(-.68,.73)
 bend=X*R(-3.8,3.8)+Y*R(-3.7,3.7)
 if hidden: bend*=.44
 verts=[];faces=[];uv=[];colors=[]
 steps=10 if hidden else 24
 ts=[0,.012,.03]+[i/steps for i in range(1,steps)]+[.97,.988,1]
 start=R(0,1);shade=R(.65,1.08);phase=R(0,6);tip=R(.12,.67)
 slant=R(-2.3,2.4);edge=R(.72,1.2);radius=R(.31,.52)
 for j,t in enumerate(ts):
  a=angle+t*twist;U=X*cos(a)+Y*sin(a);V=Y*cos(a)-X*sin(a)
  mid=A.lerp(B,t)+bend*sin(t*pi)+U*(sin(t*12+phase)*.55)
  r=width*.5*(1+.07*sin(t*9+phase)+.031*sin(t*24)+R(-.04,.04))
  r*=1-tip*exp(-min(t,1-t)*23)
  for k in range(12):
   c=cos(k*pi/6);s=sin(k*pi/6)
   def sq(x):return copysign(abs(x)**radius,x)
   pt=mid+(U*sq(c)+V*sq(s)*.86)*(r+R(-.31,.31))+D*(c*slant+R(-.28,.28))
   # Keep every vertex above the floor, behind the front panel and inside
   # the side flaps. Only the portion above the rim can lean outward.
   pt.z=max(.58,pt.z)
   pt.y=min(35.32+max(0,pt.z-60)*.165,max(-35.33-max(0,pt.z-61)*.80,pt.y))
   if pt.z<73.6: pt.x=max(-50.25,min(50.25,pt.x))
   verts.append(pt)
   oc=.23+.77*max(0,min(1,(pt.z-36)/42))
   gold=shade*(1-.18*abs(s*c)*edge)*R(.95,1.04)
   colors.append((oc*min(1,.87+gold*.17),gold*oc,gold**1.7*oc,1))
   if j:
    l=(k+1)%12;i=j*12
    faces.append((i-12+k,i-12+l,i+l,i+k))
    u=start+k/12;v=ts[j-1]*.994+.003;z=t*.994+.003
    uv.append([(u,v),(u+1/12,v),(u+1/12,z),(u,z)])
 for j in [0,len(ts)-1]:
  ids=list(range(12)) if j else list(reversed(range(12)))
  faces.append([j*12+k for k in ids]);uv.append([(start+.08*cos(k*pi/6),.055+.045*sin(k*pi/6)) for k in ids])
 ob=mesh('Frite',verts,faces,[frite],uv=uv,smooth=True)
 col=ob.data.color_attributes.new(name='Cuisson',type='BYTE_COLOR',domain='POINT')
 for p,c in zip(col.data,colors):p.color=c
for j in range(4):
 for k in range(5):
  x=R(-5,5);y=(k-2)*12;z=6.9+j*10.1
  def pt(a,b):return (a,b,z+R(-.55,.55)) if j%2==0 else (b*1.72,a*.686,z+R(-.55,.55))
  fry(pt(x-37,y-2),pt(x+39,y+2),10.2,True)
# Loosely staggered pile, with longer pieces visible behind a lower front row.
for a,b in [
 ((-41,25,48),(12,26,57)),((19,29,46),(46,25,77)),((-33,23,59),(-11,23,99)),
 ((-37,10,49),(-47,12,83)),((11,12,48),(-5,17,80)),((17,12,48),(42,12,105)),
 ((-39,0,49),(-8,2,91)),((-19,1,48),(30,1,61)),((26,1,49),(39,0,86)),
 ((-25,-13,46),(-43,-14,83)),((-40,-10,49),(-5,-11,78)),((6,-11,49),(40,-14,83)),
 ((-7,-2,61),(13,-7,84)),((6,-25,48),(62,-26,86)),((-36,-25,47),(-12,-25,83)),
 ((-20,-24,49),(11,-21,76)),((-33,15,66),(-19,-20,74)),((-39,-26,57),(5,-28,62)),
 ((32,7,82),(8,-12,87)), ((-4,9,65),(-12,-19,80))]:
 fry(a,b,R(8.5,11.2))
# Short range ambient occlusion stored in vertex colours, including inside the box.
from mathutils.bvhtree import BVHTree
vs=[];fs=[]
for ob in assembly.children:
 off=len(vs); vs.extend([v.co.copy() for v in ob.data.vertices])
 fs.extend([tuple(off+i for i in p.vertices) for p in ob.data.polygons])
tree=BVHTree.FromPolygons(vs,fs)
dirs=[Vector((cos(i*2.4)*sqrt(1-(i/19)**2),sin(i*2.4)*sqrt(1-(i/19)**2),i/19)) for i in range(-18,19)]
for ob in assembly.children:
 if not ob.name.startswith('Frite'): continue
 colors=ob.data.color_attributes[0].data
 for v in ob.data.vertices:
  p=v.co+.00045*v.normal
  total=0
  for d in dirs:
   k=d.dot(v.normal)
   if k<0:continue
   hit=tree.ray_cast(p,d,.024)[3]
   if hit is not None:total+=k*(1-hit/.024)
  f=max(.24,1-.107*total)
  r,g,b,_=colors[v.index].color;colors[v.index].color=(r*f,g*f**1.18,b*f**1.28,1)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active;view.clip_start=.001;view.region_3d.view_distance=.32;view.region_3d.view_location=(0,0,.07);view.shading.color_type='TEXTURE'
# Compact equirectangular studio light for the web viewer. GLB keeps standard PBR for AR.
def studio():
 h,w=128,256
 v,u=np.mgrid[0:1:128j,0:1:256j]
 lon=(u-.5)*2*pi; lat=(v-.5)*pi
 x=np.cos(lat)*np.cos(lon);y=np.sin(lat);z=np.cos(lat)*np.sin(lon)
 def lamp(dir,spread,peak):
  a,b,c=np.array(dir)/np.linalg.norm(dir)
  return peak*np.exp((a*x+b*y+c*z-1)*spread)
 ambient=.24+.1*y
 radiant=ambient+lamp((-.75,1,1),20,22)+lamp((.88,.5,-.4),42,11)+lamp((.9,.9,.51),12,2.1)
 im=bpy.data.images.new("Studio",w,h,alpha=False,float_buffer=True)
 im.pixels.foreach_set(np.stack((radiant,radiant*.991,radiant*.981,np.ones_like(radiant)),axis=2).astype("f").ravel())
 im.filepath_raw=str(root/"apps/web/public/media/frites-studio.hdr")
 im.file_format='HDR'
 im.save()
 bpy.data.images.remove(im)
studio()
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(src.parent.parent/'Frites-M-v2.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/models/frites-m.glb'),export_vertex_color='ACTIVE',export_image_format='JPEG',export_jpeg_quality=92)


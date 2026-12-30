"""Editable food asset. Run inside Blender after build.mjs, passing -- <folder>."""
import bpy, sys, os, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
folder=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(folder,"west-coast-burger.glb"),merge_vertices=True)
scene=bpy.context.scene
objects=sorted([obj for obj in scene.objects if obj.type=='MESH'], key=lambda obj:obj.name)
assert len(objects)==12
bpy.ops.object.select_all(action='DESELECT')
for ob in objects: ob.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
trees=[]
for obj in objects:
    data=obj.data
    trees.append(BVHTree.FromPolygons([v.co for v in data.vertices],[p.vertices[:] for p in data.polygons]))
for i,obj in enumerate(objects):
    data=obj.data
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000004)
    components=[]
    for v in bm.verts:
        if v.tag: continue
        v.tag=True
        stack=[v]
        group=[]
        while stack:
            a=stack.pop()
            group.append(a)
            for e in a.link_edges:
                b=e.other_vert(a)
                if not b.tag:
                    stack.append(b)
                    b.tag=True
        components.append(group)
    gap=[]
    if len(components)>1:
        for group in components:
            near=min(tree.find_nearest(v.co)[3] for j,tree in enumerate(trees) if i!=j for v in group)
            if near>.001:gap.append([round(near*1000,1),[round(x*1000,1) for x in group[0].co]])
    print('part',i+1,len(data.polygons),len(components),'check',len(gap),sorted(gap,reverse=True)[:3])
    bm.free()
    obj['order']=i+1
    obj['part']=obj.name.split('·')[-1].strip()
    obj['assembly']='West Coast'
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
for child,par in [(11,10)]:
    mat=objects[child].matrix_world.copy()
    objects[child].parent=objects[par]
    objects[child].matrix_world=mat
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.object.select_all(action='DESELECT')
from mathutils import Euler
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_start=.0005
            space.clip_end=30
            space.region_3d.view_distance=.248
            space.region_3d.view_location=(0,0,.045)
            space.region_3d.view_rotation=Euler((1.45,0,.08)).to_quaternion()
            space.shading.type='MATERIAL'
            space.overlay.show_overlays=False
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
path=os.path.join(folder,'west-coast-burger.blend')
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
bpy.ops.wm.open_mainfile(filepath=path)
images=[image for image in bpy.data.images if image.source=='FILE']
print("Reopened:",len(bpy.data.materials),"materials,",len(images),"textures, packed:",sum(bool(im.packed_file) for im in images))
assert all(im.packed_file for im in images)

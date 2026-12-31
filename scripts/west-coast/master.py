"""Editable food asset. Run inside Blender after build.mjs, passing -- <folder>."""
import bpy, sys, os, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
folder=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=os.path.join(folder,"west-coast-web.glb"),merge_vertices=True)
scene=bpy.context.scene
objects=sorted([obj for obj in scene.objects if obj.type=='MESH'], key=lambda obj:obj.name)
assert len(objects)==14
# Record the decoded web animation before centring the editable mesh pivots.
poses=[]
shapes=[o.data.shape_keys for o in objects if o.data.shape_keys]
assert len(shapes)==4
weights=[]
for frame in range(35):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    weights.append([k.key_blocks[1].value for k in shapes])
    poses.append([o.matrix_world.copy() for o in objects])
scene.frame_set(0)
for obj in objects: obj.animation_data_clear()
for k in shapes: k.animation_data_clear()
bpy.context.view_layer.update()
for obj in objects:
    if obj.name.startswith(('13','14')): obj['web_only']=True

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
    if i in (6,8):
        # A flake may rest on another flake instead of the bread.
        bm.verts.index_update()
        bm.faces.index_update()
        surface=BVHTree.FromBMesh(bm)
    if len(components)>1:
        for group in components:
            near=min(tree.find_nearest(v.co)[3] for j,tree in enumerate(trees) if i!=j for v in group)
            if i in (6,8) and near>.001:
                own={f.index for v in group for f in v.link_faces}
                if any(hit[2] not in own for v in group for hit in surface.find_nearest_range(v.co,.001)):
                    continue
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
# Re-key around each new pivot. Keep all meshes directly below West Coast.
scene.frame_start=1
scene.frame_end=35
for i,k in enumerate(shapes):
    key=k.key_blocks[1]
    assert weights[0][i]<.001 and weights[-1][i]>.999,weights
    for f,values in enumerate(weights):
        key.value=values[i]
        key.keyframe_insert('value',frame=f+1)
    for curve in k.animation_data.action.fcurves:
        for point in curve.keyframe_points: point.interpolation='LINEAR'
for i,ob in enumerate(objects):
    base=ob.matrix_world.copy()
    inv=poses[0][i].inverted()
    ob.rotation_mode='QUATERNION'
    for f,pose in enumerate(poses):
        mat=pose[i] @ inv @ base
        ob.matrix_world=mat
        ob.keyframe_insert('location',frame=f+1)
        ob.keyframe_insert('scale',frame=f+1)
        ob.keyframe_insert('rotation_quaternion',frame=f+1)
    for curve in ob.animation_data.action.fcurves:
        for key in curve.keyframe_points: key.interpolation='LINEAR'
scene.frame_set(1)
bpy.context.view_layer.update()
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
            space.region_3d.view_distance=.31
            space.region_3d.view_location=(0,0,.065)
            space.region_3d.view_rotation=Euler((1.45,0,.08)).to_quaternion()
            space.shading.type='MATERIAL'
            space.overlay.show_overlays=False
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
path=os.path.join(folder,'west-coast.blend')
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
bpy.ops.wm.open_mainfile(filepath=path)
images=[image for image in bpy.data.images if image.source=='FILE']
print("Reopened:",len(bpy.data.materials),"materials,",len(images),"textures, packed:",sum(bool(im.packed_file) for im in images))
assert all(im.packed_file for im in images)
for frame in (1,7,35,1):
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    zs=[(o.matrix_world @ Vector(v)).z for o in bpy.context.scene.objects if o.type=='MESH' for v in o.bound_box]
    print('Pose',frame,min(zs),max(zs))
    assert abs(min(zs))<.0002
    assert abs(max(zs)-{1:.134,7:.158,35:.391}[frame])<.006

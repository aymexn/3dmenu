"""Run in Blender with -- <delivery path> after build.mjs --apple."""
import json, sys, os, zipfile, struct
import numpy as np
from pxr import Usd, UsdGeom, UsdShade, Sdf, UsdUtils, Vt, Gf
folder=sys.argv[sys.argv.index('--')+1]
os.chdir(os.path.join(folder,"apple-source"))
with open('geometry.json',encoding='utf-8') as f:
    parts=json.load(f)
assert len(parts)==12
stage=Usd.Stage.CreateNew('WestCoast.usdc')
UsdGeom.SetStageUpAxis(stage,UsdGeom.Tokens.y)
UsdGeom.SetStageMetersPerUnit(stage,1.0)
root=UsdGeom.Xform.Define(stage,'/WestCoast')
stage.SetDefaultPrim(root.GetPrim())
T=Sdf.ValueTypeNames
for i,p in enumerate(parts):
    name=f"/WestCoast/Layer_{i+1:02d}"
    mesh=UsdGeom.Mesh.Define(stage,name)
    mesh.GetPrim().SetDisplayName(p['name'])
    points=np.array(p['points'],dtype=np.float32).reshape(-1,3)
    mesh.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(points))
    mesh.CreateExtentAttr([Gf.Vec3f(*points.min(axis=0).tolist()),Gf.Vec3f(*points.max(axis=0).tolist())])
    mesh.CreateFaceVertexCountsAttr([3]*(len(p['indices'])//3))
    mesh.CreateFaceVertexIndicesAttr(p['indices'])
    mesh.CreateSubdivisionSchemeAttr('none')
    mesh.CreateDoubleSidedAttr(True)
    mesh.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(np.array(p['normals'],dtype=np.float32).reshape(-1,3)))
    mesh.SetNormalsInterpolation('vertex')
    uv=UsdGeom.PrimvarsAPI(mesh).CreatePrimvar("st",T.TexCoord2fArray,UsdGeom.Tokens.vertex)
    uv.Set(Vt.Vec2fArray.FromNumpy(np.array(p['uv'],dtype=np.float32).reshape(-1,2)))
    mp=f"/WestCoast/Materials/M{i:02d}"
    mat=UsdShade.Material.Define(stage,mp)
    shader=UsdShade.Shader.Define(stage,mp+"/Shader")
    shader.CreateIdAttr("UsdPreviewSurface")
    mat.CreateSurfaceOutput().ConnectToSource(shader.CreateOutput("surface",T.Token))
    shader.CreateInput("roughness",T.Float).Set(p["rough"])
    shader.CreateInput("metallic",T.Float).Set(0)
    reader=UsdShade.Shader.Define(stage,mp+"/UV")
    reader.CreateIdAttr("UsdPrimvarReader_float2")
    reader.CreateInput("varname",T.String).Set("st")
    tex=UsdShade.Shader.Define(stage,mp+"/Albedo")
    tex.CreateIdAttr('UsdUVTexture')
    tex.CreateInput("file",T.Asset).Set(Sdf.AssetPath(f"layer{i}.jpg"))
    tex.CreateInput("sourceColorSpace",T.Token).Set('sRGB')
    tex.CreateInput("st",T.Float2).ConnectToSource(reader.CreateOutput("result",T.Float2))
    shader.CreateInput("diffuseColor",T.Color3f).ConnectToSource(tex.CreateOutput("rgb",T.Float3))
    UsdShade.MaterialBindingAPI.Apply(mesh.GetPrim()).Bind(mat)
stage.GetRootLayer().Save()
path=os.path.join(folder,"west-coast-ar.usdz")
# USDZ is an uncompressed ZIP with its root layer first and every payload aligned to 64 bytes.
with zipfile.ZipFile(path,'w',compression=zipfile.ZIP_STORED) as package:
    for name in ['WestCoast.usdc']+[f"layer{i}.jpg" for i in range(len(parts))]:
        info=zipfile.ZipInfo(name)
        n=(-(package.fp.tell()+30+len(name)+4))%64
        info.extra=struct.pack('<HH',0x1986,n)+bytes(n)
        with open(name,'rb') as asset:package.writestr(info,asset.read())
        assert (info.header_offset+30+len(name)+len(info.extra))%64==0
check=Usd.Stage.Open(path)
meshes=[UsdGeom.Mesh(o) for o in check.Traverse() if o.IsA(UsdGeom.Mesh)]
pts=np.concatenate([np.array(m.GetPointsAttr().Get()) for m in meshes])
assert len(meshes)==12 and abs(pts[:,1].min())<.0001 and .093<pts[:,1].max()<.099
assert not any(a.GetNumTimeSamples() for o in check.Traverse() for a in o.GetAttributes())
for o in check.Traverse():
    if o.HasAttribute("inputs:file"):assert o.GetAttribute("inputs:file").Get().resolvedPath
with zipfile.ZipFile(path) as archive:assert len(archive.namelist())==13 and archive.testzip() is None
print('Triangles',sum(len(m.GetFaceVertexCountsAttr().Get()) for m in meshes))
print("Verified",len(meshes),"static meshes. Bounds",pts.min(0),pts.max(0))

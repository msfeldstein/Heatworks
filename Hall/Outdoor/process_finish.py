"""Rebuild the steam and feedwater flow material using the UE Python commandlet."""
import unreal as ue
from pathlib import Path
ed=ue.MaterialEditingLibrary
assets=ue.EditorAssetLibrary
folder='/Game/Heatworks'
root=Path(__file__).parent
def node(t,x,y,**props):
    n=ed.create_material_expression(m,getattr(ue,'MaterialExpression'+t),x,y)
    for k,v in props.items(): n.set_editor_property(k,v)
    return n
def code(src,**inputs):
    pins=[]
    for key in inputs:
        q=ue.CustomInput()
        q.set_editor_property('input_name',key)
        pins.append(q)
    n=node('Custom',-650,0,code=src,output_type=ue.CustomMaterialOutputType.CMOT_FLOAT4,inputs=pins)
    for key,v in inputs.items():
        assert ed.connect_material_expressions(v,'',n,key)
    return n
def put(n,k):
    assert ed.connect_material_property(n,'',getattr(ue.MaterialProperty,'MP_'+k)),k
def channel(n,rgb,k):
    q=node('ComponentMask',-295,0 if rgb else 170,r=rgb,g=rgb,b=rgb,a=not rgb)
    assert ed.connect_material_expressions(n,'',q,'')
    put(q,k)
def constant(k,val,y):
    put(node('Constant',-300,y,r=val),k)
def read(name):
    return (root/(name+'.usf')).read_text(encoding='utf8')


asset='M_ProcessFlow'
path=folder+'/'+asset
if assets.does_asset_exist(path):
    m=assets.load_asset(path)
    ed.delete_all_material_expressions(m)
else:
    m=ue.AssetToolsHelpers.get_asset_tools().create_asset(asset,folder,ue.Material,ue.MaterialFactoryNew())
m.set_editor_property('blend_mode',ue.BlendMode.BLEND_TRANSLUCENT)
m.set_editor_property('shading_model',ue.MaterialShadingModel.MSM_UNLIT)
m.set_editor_property('two_sided',False)
out=code(read('valleyNoise')+'\n'+read('ProcessFlow'),Pos=node('WorldPosition',-1350,0),
        Tex=node('TextureCoordinate',-1350,210),Along=node('TextureCoordinate',-1350,420,coordinate_index=1),
        Pigment=node('VertexColor',-1350,650),Clock=node('Time',-1350,890))
channel(out,True,'EMISSIVE_COLOR')
channel(out,False,'OPACITY')
ed.layout_material_expressions(m)
ed.recompile_material(m)
assert assets.save_loaded_asset(m,False)
ue.log("Heatworks process flow material built")

"""Rebuild the outdoor landscape materials using the UE Python commandlet."""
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

def vector(key,y,default):
    return node('VectorParameter',-1450,y,parameter_name=key,default_value=ue.LinearColor(*default,1))
for name in ('CoolingWater','CoolingMist'):
    asset='M_'+name
    path=folder+'/'+asset
    if assets.does_asset_exist(path):
        m=assets.load_asset(path)
        ed.delete_all_material_expressions(m)
    else:
        m=ue.AssetToolsHelpers.get_asset_tools().create_asset(asset,folder,ue.Material,ue.MaterialFactoryNew())
    args={'Pos':node('WorldPosition',-1450,0),'Tex':node('TextureCoordinate',-1450,180)}
    mist=name=='CoolingMist'
    if mist:
        m.set_editor_property('two_sided',True)
        m.set_editor_property('blend_mode',ue.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property('shading_model',ue.MaterialShadingModel.MSM_UNLIT)
        args.update(Pigment=node('VertexColor',-1450,420),Clock=node('Time',-1450,610))
    else:
        m.set_editor_property('used_with_instanced_static_meshes',True)
        args.update(Eye=node('CameraVectorWS',-1450,360),Tint=vector('Color',560,[.16,.26,.3]),
                    Origin=vector('Origin',760,[0,0,0]),Axis=vector('Axis',960,[1,0,1]))
        for i,key in enumerate(['Active','Phase','Pipe']):
            args[key]=node('ScalarParameter',-1450,1200+i*185,parameter_name=key,default_value=0.)
    out=code(read('valleyNoise')+'\n'+read(name),**args)
    if mist:
        channel(out,True,'EMISSIVE_COLOR')
        alpha=node('ComponentMask',-300,250,r=False,g=False,b=False,a=True)
        assert ed.connect_material_expressions(out,'',alpha,'')
        fade=node('DepthFade',-120,300,fade_distance_default=48.)
        assert ed.connect_material_expressions(alpha,'',fade,'Opacity')
        put(fade,'OPACITY')
    else:
        channel(out,True,'BASE_COLOR')
        channel(out,False,'ROUGHNESS')
    ed.layout_material_expressions(m)
    ed.recompile_material(m)
    assert assets.save_loaded_asset(m,False)
    ue.log("Heatworks cooling material built "+asset)

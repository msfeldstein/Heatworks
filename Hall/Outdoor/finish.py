"""Run via the Unreal Python commandlet. Only the outdoor equipment material is authored here."""
import unreal as ue
from pathlib import Path
ed=ue.MaterialEditingLibrary
assets=ue.EditorAssetLibrary
name="M_EquipmentFinish"
folder="/Game/Heatworks"
path=folder+"/"+name
if assets.does_asset_exist(path):
    m=assets.load_asset(path)
    ed.delete_all_material_expressions(m)
else:
    m=ue.AssetToolsHelpers.get_asset_tools().create_asset(name,folder,ue.Material,ue.MaterialFactoryNew())
m.set_editor_property('used_with_instanced_static_meshes', True)
def node(t,x,y,**params):
    n=ed.create_material_expression(m,getattr(ue,'MaterialExpression'+t),x,y)
    for k,v in params.items():
        n.set_editor_property(k,v)
    return n
def custom(x,y,code,out,**inputs):
    pins=[]
    for label in inputs:
        pin=ue.CustomInput()
        pin.set_editor_property('input_name',label)
        pins.append(pin)
    n=node('Custom',x,y,code=code,output_type=getattr(ue.CustomMaterialOutputType,'CMOT_FLOAT'+str(out)),inputs=pins)
    for label,src in inputs.items():
        assert ed.connect_material_expressions(src,"",n,label),label
    return n
def plug(n,target):
    assert ed.connect_material_property(n,'',getattr(ue.MaterialProperty,'MP_'+target)),target
def scalar(key,val,y):
    return node('ScalarParameter',-1150,y,parameter_name=key,default_value=val)
color=node("VectorParameter",-1150,0,parameter_name="Color",default_value=ue.LinearColor(.11,.26,.32,1))
rough=scalar('Roughness',.44,190)
metal=scalar('Metallic',.05,400)
wear=scalar('Variation',.18,-280)
world=node('WorldPosition',-1150,-470)
normal=node('PixelNormalWS',-1150,-120)
out=custom(-740,-170,Path(__file__).with_name("metal.usf").read_text(),4,Pos=world,Coat=color,Matte=rough,Age=wear,Face=normal)
for rgb,target in [(True,'BASE_COLOR'),(False,'ROUGHNESS')]:
    mask=node('ComponentMask',-350,0 if rgb else 190,r=rgb,g=rgb,b=rgb,a=not rgb)
    assert ed.connect_material_expressions(out,'',mask,'')
    plug(mask,target)
plug(metal,'METALLIC')
# The outdoor viewport has no reflection captures. Approximate broad specular
# environment fill on metal using the reflected direction and horizon.
light=custom(-450,470,"""float z=Rays.z;
float3 sky=lerp(float3(.055,.060,.052),float3(.32,.42,.53),smoothstep(-.15,.23,z));
float rim=pow(saturate(1-abs(z-.12)),5);
return Finish * Tint.rgb * (sky+.21*rim) * (1.0-.45*Blur);""",3,
             Rays=node('ReflectionVectorWS',-840,680),Finish=metal,Tint=color,Blur=rough)
plug(light,'EMISSIVE_COLOR')
ed.layout_material_expressions(m)
ed.recompile_material(m)
assert assets.save_loaded_asset(m,False)
ue.log("Heatworks material built")

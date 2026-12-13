"""Regenerate the native cladding, yard sky, industrial luminaires and concrete shaders."""
import unreal as ue
from pathlib import Path
here=Path(__file__).parent
ed=ue.MaterialEditingLibrary
assets=ue.EditorAssetLibrary
folder='/Game/Heatworks'
def create(name,unlit=False,trans=False):
    global m
    path=folder+'/'+name
    if assets.does_asset_exist(path):
        m=assets.load_asset(path)
        ed.delete_all_material_expressions(m)
    else:
        m=ue.AssetToolsHelpers.get_asset_tools().create_asset(name,folder,ue.Material,ue.MaterialFactoryNew())
    if not trans:
        m.set_editor_property('used_with_instanced_static_meshes',True)
    if unlit:
        m.set_editor_property('shading_model',ue.MaterialShadingModel.MSM_UNLIT)
    if trans:
        m.set_editor_property('two_sided',True)
        m.set_editor_property('blend_mode',ue.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property('use_translucency_vertex_fog',False)
def finish():
    ed.layout_material_expressions(m)
    ed.recompile_material(m)
    assert assets.save_loaded_asset(m,False)
    ue.log("Studio authored "+m.get_name())
def node(t,**values):
    n=ed.create_material_expression(m,getattr(ue,'MaterialExpression'+t),0,0)
    for k,v in values.items():n.set_editor_property(k,v)
    return n
def wire(a,b,pin=''):
    assert ed.connect_material_expressions(a,'',b,pin),pin
def inline(src,count=3,**kwargs):
    pins=[]
    for key in kwargs:
        pin=ue.CustomInput()
        pin.set_editor_property('input_name',key)
        pins.append(pin)
    h=node('Custom',code=src,output_type=getattr(ue.CustomMaterialOutputType,'CMOT_FLOAT'+str(count)),inputs=pins)
    for key,val in kwargs.items():wire(val,h,key)
    return h
def plug(h,output):
    assert ed.connect_material_property(h,'',getattr(ue.MaterialProperty,'MP_'+output)),output
def split(h,a,b):
    for c,p in [(True,a),(False,b)]:
        mask=node('ComponentMask',r=c,g=c,b=c,a=not c)
        wire(h,mask)
        plug(mask,p)
def value(k,v):
    return node('ScalarParameter',parameter_name=k,default_value=v)
def color(k='Color'):
    return node('VectorParameter',parameter_name=k,default_value=ue.LinearColor(.47,.49,.54,1))
def code(k):
    return (here/(k+'.usf')).read_text(encoding='utf8')
noise=(here.parent/'metal.usf').read_text().split('float3 xyz=')[0]
create('M_YardSpool')
args=dict(Tint=color(),Tex=node('TextureCoordinate'),DataUV=node('TextureCoordinate',coordinate_index=1),Pos=node('WorldPosition'),
          Active=value('Active',0),Phase=value('Phase',0),CW=value('Water',0),Hi=value('Selected',0))
surface=inline(noise+code('spool'),4,**args)
split(surface,'BASE_COLOR','ROUGHNESS')
plug(inline('return (DataUV.y>3.5?.47:.182)*(1.-Hi*.75);',1,DataUV=args['DataUV'],Hi=args['Hi']),'METALLIC')
plug(inline('''float z=Rays.z;
float3 sky=lerp(float3(.061,.069,.057),float3(.45,.56,.72),smoothstep(-.25,.16,z));
float rim=pow(saturate(1-abs(z-.08)),9);
float wrap=DataUV.y>3.5?.39:.21;
return Env.rgb*(sky+.45*rim)*wrap*Skin.rgb+Hi*Tint.rgb*.26;''',Rays=node('ReflectionVectorWS'),Env=color('Ambient'),Skin=surface,Tint=args['Tint'],Hi=args['Hi'],DataUV=args['DataUV']),'EMISSIVE_COLOR')
finish()
create('M_YardSky',True,True)
photo=assets.load_asset(folder+'/Landscape/kloofendal_48d_partly_cloudy')
assert photo
sky=inline(code('skydome'),4,Eye=node('CameraVectorWS'),Clock=node('Time'),SkyPhoto=node('TextureObject',texture=photo),
           SkyTint=color('Zenith'),Edge=color('Horizon'),Sun=color('SunDirection'),Mood=value('Scene',0))
split(sky,'EMISSIVE_COLOR','OPACITY')
finish()
create('M_YardFixture',True)
plug(inline('return Tint.rgb*Level;',Tint=color(),Level=value('Power',1)),'EMISSIVE_COLOR')
finish()
create('M_YardPrecast')
split(inline(noise+code('precast'),4,Pos=node('WorldPosition'),Pigment=color(),Face=node('PixelNormalWS')),'BASE_COLOR','ROUGHNESS')
finish()

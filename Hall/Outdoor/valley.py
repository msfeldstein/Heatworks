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
files={
    'Sod':'grass_ground_diff_2k','SodN':'grass_ground_nor_dx_2k',
    'Meadow':'aerial_grass_rock_diff_2k','Crag':'rock_face_03_diff_2k',
    'SkyPhoto':'kloofendal_48d_partly_cloudy','Tar':'asphalt_02_diff_2k',
    'Leaf':'jacaranda_tree_leaves_diff_1k','LeafA':'jacaranda_tree_leaves_alpha_1k',
    'Needle':'fir_tree_01_twig_diff_1k','NeedleA':'fir_tree_01_twig_alpha_1k',
    'Bark':'fir_tree_01_bark_diff_1k'
}
textures={}
for key,stem in files.items():
    dest=folder+'/Landscape'
    if not assets.does_asset_exist(dest+'/'+stem):
        task=ue.AssetImportTask()
        for k,v in dict(filename=str(root/'ValleyAssets'/(stem+'.jpg')),automated=True,save=True,destination_path=dest).items():
            task.set_editor_property(k,v)
        ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    tex=assets.load_asset(dest+'/'+stem)
    assert tex,stem
    if key in ('NeedleA','LeafA'):
        tex.set_editor_property('srgb',False)
        tex.set_editor_property('compression_settings',ue.TextureCompressionSettings.TC_MASKS)
    if key=='SodN':
        tex.set_editor_property('srgb',False)
        tex.set_editor_property('compression_settings',ue.TextureCompressionSettings.TC_NORMALMAP)
    assets.save_loaded_asset(tex,True)
    textures[key]=tex
    ue.log('Valley imported '+stem)
def texture(key,i):
    t='NORMAL' if key=='SodN' else 'MASKS' if key in ('NeedleA','LeafA') else 'COLOR'
    return node('TextureObject',-1200,810+i*310,texture=textures[key],sampler_type=getattr(ue.MaterialSamplerType,'SAMPLERTYPE_'+t))
for name in ['Valley','Canopy','Forest','Current','Cirrus','Paving']:
    asset='M_'+name
    path=folder+'/'+asset
    if assets.does_asset_exist(path):
        m=assets.load_asset(path)
        ed.delete_all_material_expressions(m)
    else:
        m=ue.AssetToolsHelpers.get_asset_tools().create_asset(asset,folder,ue.Material,ue.MaterialFactoryNew())
    if name in ('Canopy','Forest','Paving'):
        m.set_editor_property('used_with_instanced_static_meshes',True)
    if name in ('Canopy','Forest','Cirrus'):
        m.set_editor_property('two_sided',True)
    if name=='Canopy':
        m.set_editor_property('blend_mode',ue.BlendMode.BLEND_MASKED)
        m.set_editor_property('opacity_mask_clip_value',.30)
    unlit=name in ('Current','Cirrus')
    if unlit:m.set_editor_property('shading_model',ue.MaterialShadingModel.MSM_UNLIT)
    if name=='Cirrus':m.set_editor_property('blend_mode',ue.BlendMode.BLEND_TRANSLUCENT)
    args={'Pos':node('WorldPosition',-1140,0)}
    if name in ('Valley','Canopy','Forest','Current'):args['Pigment']=node('VertexColor',-1140,195)
    if name=='Valley':args['Face']=node('PixelNormalWS',-1140,390)
    if name in ('Canopy','Forest'):
        args['Tex']=node('TextureCoordinate',-1140,390)
        args['Seed']=node('PerInstanceRandom',-1140,565)
    if unlit:
        args['Eye']=node('CameraVectorWS',-1140,420)
        args['Clock']=node('Time',-1140,570)
    if name=='Paving':args['Tint']=node('VectorParameter',-1140,245,parameter_name='Color',default_value=ue.LinearColor(.16,.16,.16,1))
    sets={'Valley':['Sod','Meadow','Crag'],'Paving':['Tar'],'Cirrus':['SkyPhoto'],'Canopy':['Leaf','LeafA','Needle','NeedleA','Bark']}
    for i,key in enumerate(sets.get(name,[])):
        args[key]=texture(key,i)
    if name=='Cirrus':m.set_editor_property('use_translucency_vertex_fog',False)
    if name=='Valley':
        n=code('float2 p=float2(Pos.y,-Pos.x)*.0027; float2 a=Texture2DSample(SodN,SodNSampler,p).rg*2.-1.;return float4(normalize(float3(a*.49,1.)),1.);',Pos=args['Pos'],SodN=texture('SodN',3))
        channel(n,True,'NORMAL')
    n=code(read('valleyNoise')+'\n'+read(name),**args)
    channel(n,True,'EMISSIVE_COLOR' if unlit else 'BASE_COLOR')
    if name=='Cirrus':channel(n,False,'OPACITY')
    if name=='Canopy':channel(n,False,'OPACITY_MASK')
    if not unlit:
        constant('ROUGHNESS',.87 if name!='Forest' else .99,290)
        constant('SPECULAR',.11 if name=='Paving' else .032,400)
    ed.layout_material_expressions(m)
    ed.recompile_material(m)
    assert assets.save_loaded_asset(m,False)
    ue.log("Heatworks landscape material built "+asset)

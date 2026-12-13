"""Outdoor Works • separate terrain, vegetation, water and road materials."""
from pathlib import Path
kit=Path(__file__).parents[1]/'Studio'/'studio_materials.py'
exec(compile(kit.read_text(encoding='utf8').split('noise=(here.parent')[0],str(kit),'exec'))
noise=(here.parent/'valleyNoise.usf').read_text()+'\n'
def tex(key):
    a=assets.load_asset(folder+'/Landscape/'+key)
    assert a,key
    return node('TextureObject',texture=a)
def basic(tag,unlit=False,double=False):
    create('M_'+tag,unlit)
    if double:m.set_editor_property('two_sided',True)
    return dict(Pos=node('WorldPosition'),Pigment=node('VertexColor'))
def scalar(key,num):
    plug(node('Constant',r=num),key)
def opaque(rough=.82,spec=.09):
    scalar('ROUGHNESS',rough)
    scalar('SPECULAR',spec)
def canopy(surface):
    split(surface,'BASE_COLOR','OPACITY_MASK')
    # Use a shared light-transport model to stop the undersides of leaves
    # darkening to black. Vary the transmittance on each crown.
    m.set_editor_property('shading_model',ue.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
    plug(inline("return Tone.rgb*.634;",Tone=surface),'SUBSURFACE_COLOR')
    plug(inline("return Tone.rgb*float3(.046,.061,.069);",Tone=surface),'EMISSIVE_COLOR')
    plug(inline("return float3(0.,0.,Facing);",Facing=node('TwoSidedSign')),'NORMAL')
def wind(amount):
    # Directional low-frequency gusts. Vertex displacement stays small even
    # on large distant instances. Bound the movement to the surface tips.
    w=inline('''float2 ws=Pos.xy*.01;
float wave=sin(dot(ws,float2(.162,.247))-Phase*1.87+Seed*1.1);
float flicker=sin(ws.y*.94+ws.x*.39-Phase*3.28);
float gain=clamp(Mark.r+Mark.g,0.,.65);
return float3(1,.51,.13)*(wave+.31*flicker)*gain*Amount;''',Pos=node('WorldPosition'),
        Phase=node('Time'),Seed=node('PerInstanceRandom'),Mark=node('VertexColor'),Amount=value('Sway',amount))
    plug(w,'WORLD_POSITION_OFFSET')
args=basic('Terrace')
albedo=inline(noise+code('terrain'),**args,
            Sod=tex('grass_ground_diff_2k'),Meadow=tex('aerial_grass_rock_diff_2k'),
            Crag=tex('rock_face_03_diff_2k'),Face=node('PixelNormalWS'))
plug(albedo,'BASE_COLOR')
plug(inline('''float2 u=float2(Pos.y,-Pos.x)*.0025;
float2 tangent=Texture2DSample(Norm,NormSampler,u).rg*2-1;
return normalize(float3(.42*tangent,1.));''',Pos=args['Pos'],Norm=tex('grass_ground_nor_dx_2k')),'NORMAL')
opaque(.94,.077)
finish()
args=basic('Wildwood',False,True)
m.set_editor_property('blend_mode',ue.BlendMode.BLEND_MASKED)
m.set_editor_property('opacity_mask_clip_value',.295)
args.update(Tex=node('TextureCoordinate'),Seed=node('PerInstanceRandom'),Leaf=tex('jacaranda_tree_leaves_diff_1k'),
            LeafA=tex('jacaranda_tree_leaves_alpha_1k'),Needle=tex('fir_tree_01_twig_diff_1k'),
            NeedleA=tex('fir_tree_01_twig_alpha_1k'),Bark=tex('fir_tree_01_bark_diff_1k'))
surface=inline(noise+code('leaf'),4,**args)
canopy(surface)
opaque(.86,.155)
wind(13.5)
finish()
args=basic('RidgeTree',False,True)
m.set_editor_property('blend_mode',ue.BlendMode.BLEND_MASKED)
m.set_editor_property('opacity_mask_clip_value',.32)
tree=inline(noise+code('ridge'),4,**args,Seed=node('PerInstanceRandom'),Tex=node('TextureCoordinate'))
canopy(tree)
opaque(.95,.045)
finish()
args=basic('BankGrass',False,True)
plug(inline(noise+code('blade'),**args,Seed=node('PerInstanceRandom')),'BASE_COLOR')
opaque(.92,.112)
wind(7.5)
finish()
args=basic('Outcrop',False,True)
plug(inline(noise+code('outcrop'),**args,Rock=tex('rock_face_03_diff_2k'),Face=node('PixelNormalWS'),Seed=node('PerInstanceRandom')),'BASE_COLOR')
opaque(.83,.127)
finish()
args=basic('Riffle',True,True)
plug(inline(noise+code('stream'),**args,Eye=node('CameraVectorWS'),Clock=node('Time'),SkyPhoto=tex('kloofendal_48d_partly_cloudy'),
           Sun=color('SunDirection'),Mood=value('Scene',0)),'EMISSIVE_COLOR')
finish()

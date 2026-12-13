"""Build the directional plume material for the individual tower banks."""
from pathlib import Path
kit=Path(__file__).parents[1]/'Studio'/'studio_materials.py'
exec(compile(kit.read_text(encoding='utf8').split('noise=(here.parent')[0],str(kit),'exec'))
source=(here.parent/'CoolingMist.usf').read_text().split('float2 q=')[0]
source=source.replace("return float4(water,","return float4(water*dayColor,")
noise=(here.parent/'valleyNoise.usf').read_text()+'\n'
light='''float3 dayColor=Mood==2?float3(.083,.139,.253):Mood==1?float3(1.1,.738,.494):Mood==3?float3(.86,.89,.92):float3(1.,1.,1.);
'''
create('M_Drift',True,True)
m.set_editor_property('use_translucency_vertex_fog',True)
result=inline(noise+light+source+code('drift'),4,Tex=node('TextureCoordinate'),Pos=node('WorldPosition'),
              Pigment=node('VertexColor'),Clock=node('Time'),Eye=node('CameraVectorWS'),Sun=color('SunDirection'),Mood=value('Scene',0))
for rgb in [True,False]:
    mask=node('ComponentMask',r=rgb,g=rgb,b=rgb,a=not rgb)
    wire(result,mask)
    if rgb:
        plug(mask,'EMISSIVE_COLOR')
    else:
        fade=node('DepthFade',fade_distance_default=74.)
        wire(mask,fade,'Opacity')
        plug(fade,'OPACITY')
finish()

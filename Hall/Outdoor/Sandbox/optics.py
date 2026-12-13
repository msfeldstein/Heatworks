"""Author reflection materials for the outdoor yard using the local sky."""
from pathlib import Path
kit=Path(__file__).parents[1]/'Studio'/'studio_materials.py'
exec(compile(kit.read_text(encoding='utf8').split('noise=(here.parent')[0],str(kit),'exec'))
create('M_FieldMirror',True)
photo=assets.load_asset(folder+'/Landscape/kloofendal_48d_partly_cloudy')
assert photo
light=inline(code('reflect'),Clouds=node('TextureObject',texture=photo),Tex=node('TextureCoordinate'),
    Ray=node('ReflectionVectorWS'),Mood=value('Scene',0),Time=node('Time'))
plug(light,'EMISSIVE_COLOR')
finish()
create('M_ReceiverPanel',True)
plug(inline('''float2 v=frac(Tex*float2(87,3));
float shade=1-.29*smoothstep(.35,.5,abs(v.x-.5));
float level=.61+.39*sin(3.141593*saturate(Tex.y));
float3 hot=float3(9.7,7.7,4.9)*level*shade;
return hot*(Mood==2?.021:Mood==3?.41:Mood==1?.31:1);''',Tex=node('TextureCoordinate'),Mood=value('Scene',0)),'EMISSIVE_COLOR')
finish()

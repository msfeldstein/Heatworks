"""Native steel grille and tread plate, sized in world metres."""
from pathlib import Path
kit=Path(__file__).parents[1]/'Studio'/'studio_materials.py'
exec(compile(kit.read_text(encoding='utf8').split('noise=(here.parent')[0],str(kit),'exec'))
noise=(here.parent/'valleyNoise.usf').read_text()+'\n'
create('M_Passage')
m.set_editor_property('two_sided',True)
m.set_editor_property('blend_mode',ue.BlendMode.BLEND_MASKED)
m.set_editor_property('opacity_mask_clip_value',.36)
result=inline(noise+code('grating'),4,Pos=node('WorldPosition'),Face=node('PixelNormalWS'),Paint=color('Color'),Plate=value('Plate',0))
split(result,'BASE_COLOR','OPACITY_MASK')
plug(node('Constant',r=.67),'METALLIC')
plug(node('Constant',r=.49),'ROUGHNESS')
finish()

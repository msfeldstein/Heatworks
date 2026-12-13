"""Build the two sandbox inspection overrides in an Unreal 5.9 Python commandlet."""
from pathlib import Path
kit=Path(__file__).resolve().parents[2]/'Studio/studio_materials.py'
exec(compile(kit.read_text(encoding='utf8').split('noise=(here.parent')[0],str(kit),'exec'))

for translucent in [False,True]:
    create('M_CadGhost' if translucent else 'M_CadSection',translucent,translucent)
    m.set_editor_property('used_with_instanced_static_meshes',True)
    m.set_editor_property('two_sided',True)
    m.set_editor_property('blend_mode',ue.BlendMode.BLEND_TRANSLUCENT if translucent else ue.BlendMode.BLEND_MASKED)
    args=dict(Pos=node('WorldPosition'),Origin=value('Origin',100000.),Axis=color('Axis'))
    source='float height=Origin-dot(Pos*.01,Axis.rgb);\n'
    tint=color()
    if translucent:
        glow=inline(source+'''float edge=1.-smoothstep(0.,.055,abs(height));
return lerp(0.17*float3(.23,.64,.84)+.52*Tint.rgb,float3(.98,.57,.1),edge);''',Tint=tint,**args)
        plug(glow,'EMISSIVE_COLOR')
        alpha=inline(source+'''float rim=pow(1.-abs(dot(View,Normal)),3.);
return step(0.,height)*saturate(Fade*(.6+1.8*rim)+.38*(1.-smoothstep(.025,.08,height)));''',
                     1,View=node('CameraVectorWS'),Normal=node('PixelNormalWS'),Fade=value('Fade',.15),**args)
        plug(alpha,'OPACITY')
    else:
        mask=inline(source+'return step(0.,height);',1,**args)
        plug(mask,'OPACITY_MASK')
        plug(inline('return lerp(float3(.52,.27,.084),Tint.rgb,step(0.,Facing));',Facing=node('TwoSidedSign'),Tint=tint),'BASE_COLOR')
        plug(inline(source+'return float3(.99,.49,.07)*(1.-smoothstep(.005,.045,height))*.44;',**args),'EMISSIVE_COLOR')
        plug(value('Roughness',.46),'ROUGHNESS')
        plug(value('Metallic',.18),'METALLIC')
    finish()

#pragma once
#include <cmath>
#include <cstdint>

// Metered procedural beds for the editor. Linear gains and frequency are
// smoothed per sample so edits and camera changes never click. No recordings,
// device access or system mixer changes. Frames are signed stereo PCM.
struct FYardMixer {
    static constexpr int Rate=24000,Count=5;
    struct FDistance {
        float Left=0,Right=0,RateRatio=1;
    };
    struct FVoice {
        float Phase=.12f,Low=0,High=0,Slow=0,Metal=0,Sway=.072f;
        FDistance Current;
    };
    FVoice Voices[Count]{};
    FDistance Targets[Count]{};
    uint32_t Seed=1584704119;
    float LeftState=0,RightState=0;
    float Noise(){
        Seed^=Seed<<13;Seed^=Seed>>17;Seed^=Seed<<5;
        return float(Seed>>8)*(1.f/8388608.f)-1.f;
    }
    static float Tone(float A){
        // A is cycles. Smooth odd sinusoidal approximation.
        const float X=A-std::floor(A)-.5f;
        const float Y=8.f*X*(1.f-2.f*std::abs(X));
        return Y*(.775f+.225f*std::abs(Y));
    }
    float Source(int I,FVoice& V){
        const float White=Noise();
        const float Pitch[Count]={.094f,59.94f,29.75f,17.55f,43.1f};
        auto& Now=V.Current;
        const auto& End=Targets[I];
        Now.RateRatio+=(End.RateRatio-Now.RateRatio)*.00022f;
        Now.Left+=(End.Left-Now.Left)*.00049f;
        Now.Right+=(End.Right-Now.Right)*.00049f;
        V.Phase+=Pitch[I]*Now.RateRatio/Rate;
        if(V.Phase>=1.f)V.Phase-=1.f;
        V.Sway+=(.135f+.0833f*I)/Rate;
        if(V.Sway>=1.f)V.Sway-=1.f;
        V.Low+=(White-V.Low)*.064f;
        V.High+=(White-V.High)*.286f;
        V.Slow+=(White-V.Slow)*.0074f;
        V.Metal+=(White-V.Metal)*.68f;
        const float P=V.Phase,T=Tone(V.Sway),Bass=V.Slow*2.4f;
        const float Wash=V.High-V.Low,Fine=V.Metal-V.High;
        if(I==0)return (V.Low*.49f+Bass*.77f+Wash*.15f)*(.72f+.21f*Tone(P)+.15f*T);
        if(I==1)return (.153f*Tone(P)+.095f*Tone(P*2+.07f*T)+.041f*Tone(P*6)+.021f*Tone(P*17))+
                      .44f*Wash+.18f*Fine+Bass*.36f;
        if(I==2)return .129f*Tone(P)+.103f*Tone(P*5)+(.85f+.135f*Tone(P))*V.Low+.26f*Wash;
        if(I==3)return (.7f+.17f*Tone(P)+.08f*T)*(.69f*Wash+.54f*V.Low+.46f*Fine)+.041f*Tone(4*P);
        return (.56f+.057f*T)*(Bass+V.Low*1.48f+Wash*.38f)+.051f*Tone(P);
    }
    static int16_t Sample(float V){
        return int16_t(24000.f*V/(1.f+std::abs(V)));
    }
    void Render(int16_t* Out,int Frames){
        for(int N=0;N<Frames;++N){
            float L=0,R=0;
            for(int I=0;I<Count;++I){
                FVoice& V=Voices[I];
                const float Wave=Source(I,V);
                L+=Wave*V.Current.Left;R+=Wave*V.Current.Right;
            }
            LeftState+=(L-LeftState)*.002f;
            RightState+=(R-RightState)*.002f;
            *Out++=Sample(L-LeftState);*Out++=Sample(R-RightState);
        }
    }
};

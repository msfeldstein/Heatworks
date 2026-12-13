// Standalone PCM regression for the native yard mixer. Silent on the host.
#include "../../Source/HeatworksHall/YardAudio.h"
#include <cstdio>
#include <cassert>
#include <algorithm>
int main(){
 FYardMixer Mixer;
 constexpr int Samples=FYardMixer::Rate;
 int16_t Audio[2*Samples];
 Mixer.Render(Audio,Samples);
 for(auto V:Audio)assert(V==0);
 Mixer.Targets[1]={.47f,.15f,1.f};
 Mixer.Render(Audio,Samples);
 auto Avg=[&](int I){
  double E=0;
  for(int j=Samples/2;j<Samples;j++)E+=Audio[j*2+I]*Audio[j*2+I];
  return std::sqrt(E*2./Samples);
 };
 assert(Avg(0)>Avg(1)*2.6);
 std::printf("Turbine L %.1f R %.1f\n",Avg(0),Avg(1));
 Mixer.Targets[1]={.11f,.44f,.8f};
 Mixer.Render(Audio,Samples);
 assert(Avg(1)>Avg(0)*3.25);
 int Peak=0;
 for(int K=0;K<FYardMixer::Count;++K)Mixer.Targets[K]={.48f,.48f,1.f};
 for(int i=0;i<10;i++){
  Mixer.Render(Audio,Samples);
  for(auto V:Audio)Peak=std::max(Peak,std::abs(int(V)));
 }
 std::printf("Plant RMS %.1f peak %d\n",Avg(0),Peak);
 assert(Avg(0)>1200&&Peak<22000);
 for(auto& M:Mixer.Targets)M={};
 Mixer.Render(Audio,Samples);
 const double HalfSecond=Avg(0);
 Mixer.Render(Audio,Samples);
 std::printf("Tail %.2f, settled %.2f\n",HalfSecond,Avg(0));
 if(HalfSecond>15||Avg(0)>1||Avg(1)>1)return 1;
 return 0;
}

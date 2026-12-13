// Native Outdoor Works has a separate bundled solver from the web preview.
#include "../../Game/Preview/bridge.cpp"
API(reheatVessel) int reheatVessel(int b,int i,int perMille,double drop){
    if(run.OutdoorPipeCost<0||b<0||b>=run.Branches()||i<0||i>=run.Spec(b).Data[0]||
       !run.Spec(b).Section(i)[2]||perMille<0||perMille>1000||!(drop>=0&&drop<300))return 0;
    run.Legs[b].Vessel[i]=1+perMille;
    run.Legs[b].VesselDrop[i]=drop;
    return 1;
}
API(reheatSolve) void reheatSolve(){if(run.OutdoorPipeCost>=0)run.Solve();}
API(reheatReading) double reheatReading(int b,int i,int key){
    if(b<0||b>=run.Branches()||i<0||i>=MaxSections||key<0||key>=7)return 0;
    return run.Branch(b).ReheatDuty[i][key];
}

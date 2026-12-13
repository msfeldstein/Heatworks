#pragma once
// Included inside Heatworks after DiagramState. All pressures in bar absolute.
constexpr int MaxSections=16,MaxHeaters=12, HeaterOffset=2+4*MaxSections, BlueprintSize=HeaterOffset+4*MaxHeaters;
constexpr int MaxPairs=8,RowStart=BlueprintSize,RowStride=1+4*MaxPairs,TrainSize=RowStart+MaxSections*RowStride;
// Optional Outdoor Works exhaust header. It supplements, but never
// consumes, a source train. Row data uses the same encoding as Rows(i).
constexpr int MaxOutlets=16;
struct ExhaustBank {
    int Count=0;
    struct Casing {double Share=0; int Efficiency=0,Blades[RowStride]={};};
    Casing Units[MaxOutlets]={};
};
struct TrainSpec {
    ExhaustBank LP;
    // Counts then {outlet mbar, efficiency per mille, reheat C or 0, casing}
    // followed by {1-based tap, open, approach tenths K, 1-based drain or 0}.
    int Data[TrainSize]={};
    const int* Section(int i) const {return Data+2+4*i;}
    const int* Heater(int i) const {return Data+HeaterOffset+4*i;}
    const int* Rows(int i) const {return Data+RowStart+i*RowStride;}
    bool Valid() const;
    int Route() const;
};
// Outdoor-only corrections at real component ports, rebuilt for each solve.
// The same row indexing is used by the state probe in the WASM bridge.
enum LineLeg { AdmissionLine,ColdReheatLine,ExhaustLine,BleedLine,HeaterFeedLine,
               DrainLine,PumpSuctionLine,BoilerFeedLine,CrossoverLine,HoodLine,LineLegCount };
struct RunLoss {double dp=0,dh=0;}; // bar, kJ/kg. Positive means loss.
struct RouteDuty {
    // Zero preserves the original separation model. Values 1..1001
    // encode the fraction of entrained liquid captured at a reheat vessel.
    int Vessel[MaxSections]={};
    double VesselDrop[MaxSections]={}; // internal steam loss, bar
    int FinalFeedStart=-1; // Heater index immediately downstream of the explicit feed pump.
    RunLoss lines[LineLegCount][MaxSections]={};
    const RunLoss& at(int leg,int index=0)const{return lines[leg][index];}
};
struct RunPoint {
    double p,t,h,s,v,mu,x; // abs bar, C, kJ/kg, kJ/kg/K, m3/kg, Pa s, quality
};
struct TrainTrace {
    double WallHeat=0,HeadLoss=0; // kJ/kg main, bar on lift to boiler
    RunPoint Port[LineLegCount][MaxSections]={};
    struct Sample {DiagramState State; int Leg,Label;};
    Sample Path[320]={};
    int Count=0,Error=0,At=0;
    double Sections[MaxSections][6]={},Heaters[MaxHeaters][5]={};
    double Shaft[3]={},Exits[3]={},Separator=0,MaxRH=0;
    // Liquid drain fraction, inlet p/h, bundle inlet h, outlet p/h, heat per kg main.
    double ReheatDuty[MaxSections][7]={};
    int OpenCount=0,PairError=0;
    double Rows[MaxSections][MaxPairs][6]={}; // p, jet m/s, work, stator & rotor losses, h
    double Feed[4]={}; // Final lift: saturated suction bar, deg C, density, head m.
    int BadOutlet=0;
    double EquivalentLP=0;
    // Share, specific work, outlet T and x, hood p, admission p / h, exhaust h.
    double LP[MaxOutlets][8]={};
    double OutletH=0,AvailableMass=0,FinalDrop=0;
    bool Fail(int code,int index){Error=code;At=index+1;return false;}
};

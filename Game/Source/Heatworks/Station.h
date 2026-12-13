#pragma once
// No Unreal or standard-library dependency. Both clients use this same solver.
namespace Heatworks
{
struct SteamPoint { double Q,HP,IP,LP,Pump,Reject,Reheat,Bleed,Quality,LPBleed; };
enum Setting { Reheat, Heaters, HPExit, IPExit, Weather, HPEff, IPEff, LPEff, Cooling, Duty, Tariff, Coal, SettingCount };
enum Device { Boiler, High, Intermediate, Low, Condenser, FeedPump, Tower, DeviceCount };
enum Result { ExportMW, Efficiency, CycleEff, Gross, MassFlow, RejectMW, Quality, BleedPct,
    RatedCapital, AnnualProfit, AnnualFuel, AnnualOM, AnnualSales, HeatRate, Aux, Sink, NextValue,
    Benefit, BestTrain, RouteLength, Water, OutputScore, NetPresentValue, HPWork, IPWork, LPWork,
    Available, IntakeC, ReturnC, IntakeFlow, IntakeLimit, PumpMW, RiverCapex, RiverOK, RiverPipeMetres,
    CoolingCapital, CapitalLow, CapitalHigh, CoolingService, MakeupCost, CoolingPump, CoolingFan,
    CyclePumps, FuelHandling, DraftFans, EmissionControls, SiteServices, Transformer, PipeLoad,
    AnnualHours, SalePrice, MakeupFlow, TargetMW, BudgetM, CoolingRecovery, HeaterService, BaseOM,
    InputHeat, SteamHeat, CombustionMW, SteamBar, SteamC, ReheatC, FullCapital, FullProfit, LevelCost, FuelRate, WaterLimit, ReferenceMW, BankFlow, HeaterCapital, BrineRate, HPBar, IPBar,
    FaultBits, PhysicalOK, PermitOK, ContractOK, ProcessMW, UsefulPct, RequiredMask, MinPressure,
    PumpNeeded, PumpRating, SinkRating, ExhaustPct, BalanceMW, MaxTapPct, DemandPct, WetWarning,
    TurbineDelta,ReheatDelta,TrainService,BranchCount,TurbineBase,ReheatBase,TrainDelta,RetrofitDelta,NewDelta,PairCount,
    PipeHeatMW,PipeService,ResultCount };
// Keep the original twenty save slots at the same offsets.
enum SourceKind { CoalSteam, NuclearPWR, GasCombined, GeoFlash, SourceCount };
constexpr int Connections=19, SourceSlot=20, BuildSlot=21, SteamSlot=22;
constexpr int TrainSlot=23, HeatSlot=24, PumpSlot=25, PressureSlot=26, SandboxSlot=27, CapacitySlot=28;
enum Fault { OpenRoute=1, ExtraRoute=2, NoReheater=4, NoBleed=8, HeatRoute=16, Overdraw=32,
             NoLift=64, Vacuum=128, HeatLimit=256, InvalidBalance=512, NoOutput=1024, WrongSink=2048 };
struct DiagramState {float Bar, Celsius, Enthalpy, Entropy, Dryness;};
enum DiagramLeg { CondensateLift, Regeneration, FeedLift, HeatSupply, HighExpansion, Separation,
    ReheatSupply, IntermediateExpansion, LowExpansion, Condensation, ExtractionPoints, SaturationDome, LegCount };
enum Cooler { Wet, Hybrid, Dry, River8, River6, River10, CoolerCount };
constexpr double MaxReturnC=34.0, MaxRiseC=10.0;
constexpr int Width=16,Height=11,LinkCount=21,StateSize=29;
// All unordered pairs can be drawn. Pipe service and normal flow are inferred.
constexpr int Ends[LinkCount][2]={{0,1},{1,2},{2,3},{3,4},{4,5},{5,0},{4,6},
 {0,2},{0,3},{1,3},{1,4},{2,4},{0,4},{0,6},{1,5},{1,6},{2,5},{2,6},{3,5},{3,6},{5,6}};
constexpr int SteamRoutes[]={15,521,2051,140,1025,2176,264};
constexpr int ExtraCounts[]={7,8,6,5,2,5};
constexpr int Counts[SettingCount]={2,6,4,3,3,2,2,2,CoolerCount,3,7,3};
#include "Train.h"
struct Station
{
    TrainSpec Blueprint;
    TrainTrace Trace;
    RouteDuty Legs[3];
    TrainSpec Extra[2];
    TrainTrace ExtraTrace[2];
    bool NaturalDraft=false;
    double OutdoorFanFactor=1;
    double CellDutyMW=0, CellDriveMW=0, CellInstalled=0;
    // Optional explicit export network, recomputed at each operating point.
    double GridLossMW=-1,GridCapital=0,GridService=0,SiteExtensionMW=0;
    double FieldHeatMW=0, FieldSteamMW=0, FieldFuel=0, FieldCapital=0, FieldHours=8760, FieldAux=0;
    int OutdoorSupply=0; // Nonzero only in the open construction yard.
    // A positive minimum is supplied by the outdoor heat-exchanger iteration.
    double CondenserLimit=0,CondenserDelta=0,Concentration=4;
    // Optional per-block sandbox assumptions. A negative value selects
    // the weather-dependent reference or standard cooling charge.
    double BasinUse=-1,BasinDraw=-1,BasinRise=-1,BasinOut=-1,BasinIn=-1,BasinRate=-1;
    double DispatchFixedOM=0; // Annual fixed operating cost at the selected equipment count, USD.
    double DispatchFraction=1; // Temporary heat input setting in the outdoor operator shift.
    double RiverCrossing=0;
    double OutdoorPipeCost=-1; // Negative selects the tile or indoor allowance.
    int Split[2]={},FailedTrain=0,ExistingPlant=0,AssemblyMetres=-1;
    double AssemblyEfficiency=.985, CirculatorEfficiency=0, CirculatorRating=0;
    double FeedEfficiency[3]={.82,.82,.82}, CirculationMW=-1;
    bool PumpTrip=false,AssemblyOverload=false;
    int Branches()const{return Extra[1].Data[0]?3:Extra[0].Data[0]?2:1;}
    double Share(int b)const{return .01*(b?Split[b-1]:100-Split[0]-Split[1]);}
    const TrainSpec& Spec(int b)const{return b?Extra[b-1]:Blueprint;}
    TrainTrace& Branch(int b){return b?ExtraTrace[b-1]:Trace;}
    int Layout()const;
    int Values[StateSize]={};
    double Stats[ResultCount]={};
    int DiagramRow=0;
    int Samples(int leg) const;
    const DiagramState& Sample(int leg,int i) const;
    void Reset(int preset);
    void SelectSource(int kind);
    void Wire(int train);
    void Cycle(int setting,int direction);
    int At(int cell) const;
    int Cell(int index) const { return Values[SettingCount+index]; }
    bool Place(int device,int cell);
    bool Connect(int a,int b);
    bool Linked(int edge) const {return (Values[Connections]&(1<<edge))!=0;}
    bool Valid() const;
    void Solve();
};
}


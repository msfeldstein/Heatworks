#include "Station.h"
namespace Heatworks
{
static const SteamPoint Table[]={
#include "Data/SteamTable.inl"
};
static_assert(sizeof(Table)/sizeof(Table[0])==4608,"Missing steam points");
static const SteamPoint PwrTable[]={
#include "Data/Pwr.inl"
};
static const SteamPoint GasTable[]={
#include "Data/Combined.inl"
};
static const SteamPoint FlashTable[]={
#include "Data/Flash.inl"
};
static_assert(sizeof(PwrTable)==sizeof(Table)&&sizeof(GasTable)==sizeof(Table)&&sizeof(FlashTable)*12==sizeof(Table));
static const SteamPoint SuperTable[]={
#include "Data/Super.inl"
};
static const SteamPoint UltraTable[]={
#include "Data/Ultra.inl"
};
static_assert(sizeof(SuperTable)==sizeof(Table)&&sizeof(UltraTable)==sizeof(Table));
static const SteamPoint ReducedTable[]={
#include "Data/Reduced.inl"
};
struct Takeoff {double Foregone,Heat,Passed;};
static const Takeoff Takeoffs[]={
#include "Data/Taps.inl"
};
constexpr int PathCount=34412;
static_assert(sizeof(ReducedTable)/sizeof(SteamPoint)==PathCount-23424&&sizeof(Takeoffs)/sizeof(Takeoff)==PathCount);
namespace DiagramData {
static const DiagramState States[]={
#include "Data/States.inl"
};
static const unsigned int SamplesByCurve[]={
#include "Data/Samples.inl"
};
struct Span {int Start,Count;};
static const Span Spans[]={
#include "Data/Spans.inl"
};
static const unsigned short Rows[][SaturationDome]={
#include "Data/Traces.inl"
};
static_assert(sizeof(Rows)/sizeof(Rows[0])==PathCount);
static Span Lookup(int row,int leg){
    if(leg<0||leg>=LegCount||row<0||row>=PathCount)return Spans[0];
    return Spans[leg==SaturationDome?1:Rows[row][leg]];
}
}
int Station::Samples(int leg) const{return DiagramData::Lookup(DiagramRow,leg).Count;}
const DiagramState& Station::Sample(int leg,int i) const{
    static const DiagramState empty={};
    const auto span=DiagramData::Lookup(DiagramRow,leg);
    if(i<0||i>=span.Count)return empty;
    return DiagramData::States[DiagramData::SamplesByCurve[span.Start+i]];
}
struct SourceData {
    double thermal,steam,gt,bar,temp,rh,rated,kw,annual,variable,design,bank,normal,hot;
    bool superheatedNuclear=false;
};
// See Sources.md. Design heat rejection and reference net output stay fixed across upgrades.
static constexpr SourceData Sources[]={
    {500,450,0,140,540,540,180,4103,61.60,6.40,275,8,180,175},
    {3400,3400,0,57.6,272.94,258,1078,7861,156.20,2.52,2300,68,1030,985},
    {1153.739,535,442,172.4,585,585,649,920.9,15.51,3.33,315,9,630,620},
    {0,0,0,6,158.83,0,50,4350*304.7/292.655,137*304.7/255.657,0,190,6,47,44}
};
#include "YardSources.inl"
#include "Train.inl"
#include "Network.inl"
static int Dist(int a,int b){return a>b?a-b:b-a;}
void Station::Reset(int preset){
    OutdoorSupply=0;SiteExtensionMW=0;GridLossMW=-1;GridCapital=GridService=0;CellDutyMW=CellDriveMW=CellInstalled=0;
    CondenserLimit=CondenserDelta=0;Concentration=4;
    for(auto& route:Legs)route=RouteDuty{};
    Blueprint=TrainSpec{};Trace=TrainTrace{};FailedTrain=0;ExistingPlant=0;AssemblyMetres=-1;OutdoorPipeCost=-1;RiverCrossing=0;NaturalDraft=false;OutdoorFanFactor=1;DispatchFraction=1;AssemblyEfficiency=.985;CirculatorEfficiency=CirculatorRating=0;AssemblyOverload=false;
    for(double& e:FeedEfficiency)e=.82;
    CirculationMW=-1;PumpTrip=false;
    for(int i=0;i<2;i++){Split[i]=0;Extra[i]=TrainSpec{};}
    const int initial[]={1,0,1,1,0,1,1,1,0,1,3,1};
    const int cells[]={51,54,56,58,106,100,109};
    for(int i=0;i<SettingCount;i++)Values[i]=initial[i];
    for(int i=0;i<DeviceCount;i++)Values[SettingCount+i]=preset==2?-1:cells[i];
    Values[SourceSlot]=CoalSteam;Values[BuildSlot]=0;Values[SteamSlot]=0;
    for(int i=TrainSlot;i<StateSize;i++)Values[i]=0;
    Values[Connections]=preset==2?0:(preset==1?127:95);
    Solve();
}
bool Station::Valid() const{
    if(!Blueprint.Valid()||ExistingPlant<0||ExistingPlant>2)return false;
    for(int j=0;j<2;j++){
        if(!Extra[j].Valid()||Split[j]<0||Split[j]>99)return false;
        if((Split[j]>0)!=(Extra[j].Data[0]>0))return false;
        if(Split[j]&&(!Blueprint.Data[0]||(j==1&&!Split[0])))return false;
    }
    if(Values[SteamSlot]<0||Values[SteamSlot]>(Values[SourceSlot]==CoalSteam?2:0))return false;
    if(Values[SourceSlot]<0||Values[SourceSlot]>=SourceCount||Values[BuildSlot]<0||Values[BuildSlot]>1)return false;
    if(Values[SourceSlot]==GeoFlash&&(Values[Heaters]||Values[Reheat]))return false;
    for(int i=0;i<SettingCount;i++)if(Values[i]<0||Values[i]>=Counts[i])return false;
    for(int i=0;i<DeviceCount;i++)if(Cell(i)<-1||Cell(i)>=Width*Height||(Cell(i)>=0&&At(Cell(i))!=i))return false;
    if(Values[Connections]<0||Values[Connections]>=(1<<LinkCount))return false;
    for(int i=TrainSlot;i<StateSize;i++)if(Values[i]<0||Values[i]>=ExtraCounts[i-TrainSlot])return false;
    for(int i=0;i<LinkCount;i++)if(Linked(i)&&(Cell(Ends[i][0])<0||Cell(Ends[i][1])<0))return false;
    return true;
}
int Station::At(int cell) const{
    for(int d=0;d<DeviceCount;d++)if(cell>=0&&Cell(d)==cell)return d;
    return -1;
}
bool Station::Place(int device,int cell){
    if(device<0||device>=DeviceCount||cell< -1||cell>=Width*Height||At(cell)>=0||Cell(device)==cell)return false;
    Values[SettingCount+device]=cell;
    if(cell<0)for(int i=0;i<LinkCount;i++)if(Ends[i][0]==device||Ends[i][1]==device)Values[Connections]&=~(1<<i);
    Solve();return true;
}
bool Station::Connect(int a,int b){
    if(a<0||b<0||a>=DeviceCount||b>=DeviceCount||Cell(a)<0||Cell(b)<0)return false;
    for(int i=0;i<LinkCount;i++){
        const int *e=Ends[i];
        if((a==e[0]&&b==e[1])||(a==e[1]&&b==e[0])){
            Values[Connections]^=1<<i;
            for(int k=0;k<7;k++)if((Values[Connections]&~112)==SteamRoutes[k])Values[TrainSlot]=k;
            Solve();return true;
        }
    }
    return false;
}
void Station::Wire(int train){
    if(train<0||train>=7)return;
    Values[TrainSlot]=train;
    Values[Connections]=SteamRoutes[train]|(Values[HeatSlot]>=5?48:112);
    for(int i=0;i<LinkCount;i++)if(Cell(Ends[i][0])<0||Cell(Ends[i][1])<0)Values[Connections]&=~(1<<i);
    Solve();
}
void Station::SelectSource(int kind){
    if(kind<0||kind>=SourceCount)return;
    if(kind!=CoalSteam)Values[SteamSlot]=0;
    if(kind==GeoFlash){ Values[Reheat]=0;Values[Heaters]=0; }
    else if(Values[SourceSlot]==GeoFlash)Values[Reheat]=1;
    Values[SourceSlot]=kind;
    Solve();
}
void Station::Cycle(int setting,int direction){
    if(setting>=TrainSlot&&setting<StateSize){
        const int count=ExtraCounts[setting-TrainSlot];
        const int next=(Values[setting]+count+(direction>0?1:-1))%count;
        if(setting==TrainSlot){Wire(next);return;}
        Values[setting]=next;Solve();return;
    }
    if(setting==SteamSlot){
        if(Values[SourceSlot]==CoalSteam){Values[SteamSlot]=(Values[SteamSlot]+(direction>0?1:2))%3;Solve();}
        return;
    }
    if(setting==SourceSlot){SelectSource((Values[SourceSlot]+(direction>0?1:SourceCount-1))%SourceCount);return;}
    if(setting==BuildSlot){ Values[BuildSlot]^=1;Solve();return; }
    if(Values[SourceSlot]==GeoFlash&&(setting==Heaters||setting==Reheat||setting==Coal))return;
    if(setting>=0&&setting<SettingCount){
        int count=Counts[setting];Values[setting]=(Values[setting]+count+(direction>0?1:-1))%count;Solve();
    }
}
void Station::Solve(){
    DispatchFixedOM=0;
    const int* v=Values;
    double* out=Stats;
    for(int j=0;j<ResultCount;j++)out[j]=0;
    int metres=0;
    for(int j=0;j<LinkCount;j++)if(Linked(j)){
        int a=Cell(Ends[j][0]),b=Cell(Ends[j][1]);
        metres+=10*(Dist(a%Width,b%Width)+Dist(a/Width,b/Width));
    }
    // A traced 3D assembly supplies its own routed pipe length.
    if(AssemblyMetres>=0)metres=AssemblyMetres;
    out[RouteLength]=metres;
    // See Cooling.md for cost boundaries, original dollar years and scaling.
    // Hybrid assist trades water for performance in a heatwave.
    const int pressureBin[3][3]={{1,0,2},{2,1,2},{3,1,3}};
    const int pressure[]={5,8,12,18,100,300,500};
    const double utilisation[]={.20,.424,.85},prices[]={40,55,80,65,120,180,250};
    const double fuels[][3]={{1.5,2.51,5},{4,6.40,10},{2,2.80,6},{0,0,0}};
    const int kind=v[SourceSlot];
    const bool variant=AssemblyMetres>=0&&OutdoorPipeCost>=0&&Blueprint.Data[0]>0&&OutdoorSupply>0&&
        OutdoorSupply<YardSupplyCount&&YardCatalog[OutdoorSupply].family==kind;
    const auto& yard=YardCatalog[variant?OutdoorSupply:0];
    SourceData src=variant?yard.source:Sources[kind];
    const int steam=v[SteamSlot];
    // Table order must match Tools/diagrams.py. The thermal input and boiler
    // efficiency stay fixed so that comparisons isolate the steam cycle.
    const int dataset=kind==GeoFlash?5:steam?2+steam:kind;
    const SteamPoint* tables[]={Table,PwrTable,GasTable,SuperTable,UltraTable,FlashTable};
    const bool alternative=variant&&kind==CoalSteam;
    const bool tower=alternative&&OutdoorSupply==6;
    if(alternative){
        if(FieldHeatMW>0&&FieldSteamMW>0){src.thermal=FieldHeatMW;src.steam=FieldSteamMW;}
    }else if(kind==CoalSteam){
        if(steam){src.bar=steam==1?241:276;src.temp=src.rh=steam==1?593:649;}
        // EIA case 1 is a USC benchmark. Scale earlier classes relative to it.
        src.kw*=steam==2?1.:steam==1?1./1.05:.85/1.05;
    }
    const bool atom=kind==NuclearPWR,gas=kind==GasCombined,geo=kind==GeoFlash;
    const double hpBars[][4]={{20,30,40,50},{8,11,14,17},{20,30,40,50},{2,2.5,3,4}};
    const double ipBars[][3]={{4,7,10},{2,3,5},{4,7,10},{.6,.9,1.2}};
    out[HPBar]=hpBars[kind][v[HPExit]];out[IPBar]=ipBars[kind][v[IPExit]];
    out[SteamBar]=src.bar;out[SteamC]=src.temp;out[ReheatC]=v[Reheat]?src.rh:0;
    // Part-load screening model at fixed throttle conditions. Scale the
    // available heat stream (and topping cycle), preserving installed ratings
    // for costing and capacity checks. Hydraulic and balance checks run below.
    const double load=AssemblyMetres>=0&&OutdoorPipeCost>=0?DispatchFraction:1.;
    out[CombustionMW]=load*src.gt;out[ReferenceMW]=src.rated;out[BankFlow]=src.bank;
    out[FuelRate]=alternative?FieldFuel:fuels[kind][v[Coal]];out[BrineRate]=geo?load*520:0;
    const double rating=src.design/275;
    auto steamFlow=[&](const SteamPoint& pt){
        if(geo)return load*520*.17597569800776275;
        const double demand=src.steam*1000/pt.Q;
        // Limit steam production in the equivalent single-pressure HRSG.
        return load*(gas&&demand>145?145.:demand);
    };
    const int train=v[TrainSlot],heat=v[HeatSlot];
    const bool custom=Blueprint.Data[0]>0;
    FailedTrain=0;
    if(!custom&&Trace.Count)Trace=TrainTrace{};
    if(!custom)Trace.Error=0;
    bool single=custom?Blueprint.Data[0]==1:train>=4;
    int banks=Blueprint.Data[1];
    for(int b=1;b<Branches();b++){
        single=single||Spec(b).Data[0]==1;
        banks+=Spec(b).Data[1];
    }
    const bool bp=(single||custom)&&heat>=5;
    const int required=SteamRoutes[train]|(heat>=5?48:112);
    out[RequiredMask]=required;
    int faults=0;
    if(required&~v[Connections])faults|=OpenRoute;
    if(v[Connections]&~required)faults|=ExtraRoute;
    if(!custom&&single&&v[Reheat])faults|=NoReheater;
    if(!custom&&single&&v[Heaters])faults|=NoBleed;
    if((single&&heat>0&&heat<5)||(!custom&&!single&&heat>=5))faults|=HeatRoute;
    if(bp&&v[PressureSlot])faults|=WrongSink;
    if(custom&&train!=Layout())faults|=8192;
    const int heaterCount=custom?banks:single?0:v[Heaters];
    if(single)out[ReheatC]=0;
    const double demands[]={0,.10,.25,.50,.80,0,0,0};
    const double requested=single?0:demands[heat];
    const double pumpSizes[]={0,5,60,160,250,310};
    const double capacity[]={1.15,.5,.75,1,1.25};
    out[SinkRating]=bp?0:src.design*capacity[v[CapacitySlot]];
    const int mode=bp?int(Wet):v[Cooling],weather=v[Weather];
    const bool cells=AssemblyMetres>=0&&OutdoorPipeCost>=0&&mode==Wet&&CellDutyMW>0&&!bp;
    if(cells)out[SinkRating]=CellDutyMW;
    const bool river=mode>=River8;
    // Site assumptions for this fictional contract. Fresh water has a volumetric
    // heat capacity of approximately 4.18 MJ/(m³ K). No modeled loss on site.
    const bool basin=AssemblyMetres>=0&&OutdoorPipeCost>=0&&custom;
    const double riverIn[]={18,8,27};
    const double intakeC=basin&&BasinIn>=0?BasinIn:riverIn[weather];
    const double outLimit=basin&&BasinOut>=0?BasinOut:MaxReturnC;
    const double riseLimit=basin&&BasinRise>=0?BasinRise:MaxRiseC;
    const double flowLimit[]={9,11,7},flowChoices[]={1,.75,1.25};
    const double saturationC[]={32.88,41.51,49.42,57.80};
    const double q=river?src.bank*flowChoices[mode-River8]:0;
    const int station=Cell(Tower)<0?109:Cell(Tower);
    // Site view has a fixed bank. The outdoor editor supplies the paired
    // off-parcel conduit run to the river, distinct from in-plant piping.
    const bool drawn=AssemblyMetres>=0&&OutdoorPipeCost>=0&&RiverCrossing>0;
    const double pipe=river?(drawn?RiverCrossing:2*(99-(station%Width*10-75)+6)):0;
    // EPA reference head at 100 m of bank lines, with a friction adjustment.
    const double head=15.24+.0061*(pipe-100)*(q/src.bank)*(q/src.bank);
    const double pump=9.81*q*head/(1000*.70);
    // EPRI system-cost bands in millions, scaled to a fixed design heat load.
    // Weather changes performance and purchases, never the original build.
    const double designDuty=src.design, scale=designDuty*3.41214163/2500*304.7/232.957;
    constexpr double low[]={20,40,60,10}, high[]={25,75,100,15};
    const int type=river?3:mode;
    const double adjusted=bp?0:scale*(river?1+(pipe/100-1)*1.906/33.226:1);
    out[CapitalLow]=low[type]*adjusted;
    out[CapitalHigh]=high[type]*adjusted;
    if(cells){
        // Installed field tower, linked civil work and the non-tower
        // share of the site's design-duty budget. Replace the wet quote.
        const double estimate=CellInstalled*1e-6+.26*22.5*scale;
        out[CapitalLow]=estimate*.82;out[CapitalHigh]=estimate*1.18;
    }
    out[CoolingCapital]=(out[CapitalLow]+out[CapitalHigh])/2;
    const double installed=out[CoolingCapital]*1e6;
    out[RiverOK]=1;
    if(river){
        out[IntakeC]=intakeC;out[IntakeLimit]=basin&&BasinDraw>=0?BasinDraw:flowLimit[weather]*src.bank/8;
        out[IntakeFlow]=q;out[PumpMW]=pump;out[RiverCapex]=out[CoolingCapital];
        out[RiverPipeMetres]=pipe;
    }
    const double dutyHours=8760*utilisation[v[Duty]];
    const double hours=tower&&FieldHours<dutyHours?FieldHours:dutyHours, annualizer=.0943929257432557;
    out[AnnualHours]=hours;out[SalePrice]=prices[v[Tariff]];
    out[TargetMW]=weather==2?src.hot:src.normal;
    out[WaterLimit]=basin&&BasinUse>=0?BasinUse:weather==2?210*rating:500*rating;
    const double core=src.kw*src.rated*1000-22.5e6*scale+(alternative?FieldCapital:0);
    out[BudgetM]=50*rating+(v[BuildSlot]?core/1e6:0);
    out[CoolingRecovery]=out[CoolingCapital]*annualizer;
    // EPA freshwater screen service and turbine-independent cooling O&M.
    const double screens=1.60*304.7/214.537*q*15850.32314*(.4+.6*utilisation[v[Duty]]);
    const double upkeep=river?screens:installed*(mode==Wet?.02:.015);
    constexpr double waterRate=.30*304.7/229.594;
    // Replace the benchmark wet allowance, including water. Flash O&M is all fixed.
    const double refWater=designDuty*1.65*4/3*waterRate;
    const double fixedOM=src.rated*1000*src.annual-22.5e6*scale*.02-(geo?refWater*.85*8760:0);
    const double variableOM=geo?0:src.variable-refWater/src.rated;
    const bool outdoor=AssemblyMetres>=0&&OutdoorPipeCost>=0;
    const bool condenser=outdoor&&custom&&!bp&&CondenserLimit>0;
    const double shell=condenser?CondenserDelta:0.;
    auto actualPressure=[&](int bin)->double{
        return condenser&&!v[PressureSlot]?CondenserLimit:pressure[bin];
    };
    const double pipeLoad=!outdoor&&metres>260?(metres-260)*.002:0;
    PriceHardware(*this,src,geo);
    double baseline=0,best=0,selected=0,next=0;
    int bestHeaters=0;
    for(int n=custom?heaterCount:0;n<=(custom?heaterCount:(geo||single)?0:5);n++){
        SteamPoint built={};
        Takeoff take={};
        auto prepare=[&](int b){
            return !custom||SolveBranches(*this,src,kind,actualPressure(b)/100.,built,take);
        };
        auto rowFor=[&](int b){
            if(custom)return 0;
            if(single)return 34160+dataset*42+((train-4)*7+b)*2+v[HPEff+train-4];
            const int mix=v[Reheat]*6+n;
            if(train){
                // Reduced.inl uses HP-LP, HP-IP and IP-LP in that order.
                const int offset=(train-1)*4*(geo?1:12)*16;
                const int splits=train==3?3:4;
                const int split=train==3?v[IPExit]:v[HPExit];
                return 23424+dataset*2112+offset+(((mix*splits+split)*4+b)*2+v[train==3?IPEff:HPEff])*2+v[train==2?IPEff:LPEff];
            }
            return dataset*4608+(((((mix*4+v[HPExit])*3+v[IPExit])*4+b)*2+v[HPEff])*2+v[IPEff])*2+v[LPEff];
        };
        auto point=[&](int row)->const SteamPoint&{
            if(custom)return built;
            return train?ReducedTable[row-23424]:tables[dataset][row-dataset*4608];
        };
        // At the process takeoff saturated drains return to the hotwell.
        // The original extraction train is unchanged. A failed demand is
        // capped at available flow for the diagnostic calculation only.
        auto tapFlow=[&](int row){
            const auto& pt=point(row);
            const double left=(custom?take:Takeoffs[row]).Passed-pt.Bleed-pt.LPBleed;
            return requested<left?requested:left;
        };
        auto rejection=[&](int row){
            return point(row).Reject+tapFlow(row)*((custom?take:Takeoffs[row]).Foregone-(custom?take:Takeoffs[row]).Heat);
        };
        auto riverRise=[&](int b){
            const int row=rowFor(b);
            return steamFlow(point(row))*rejection(row)/1000/(4.18*q);
        };
        int minimum=river?0:pressureBin[mode][weather];
        if(river&&!condenser)while(minimum<4&&prepare(minimum)&&saturationC[minimum]<intakeC+riverRise(minimum)+6)++minimum;
        const int bin=bp?heat-1:v[PressureSlot]?v[PressureSlot]-1:(minimum<4?minimum:3);
        if(!prepare(bin)){
            out[FaultBits]=faults|4096;
            out[Sink]=actualPressure(bin);out[Available]=!(faults&(OpenRoute|ExtraRoute));
            out[PermitOK]=0;
            return;
        }
        if(custom){
            out[ReheatC]=0;
            for(int b=0;b<Branches();b++)if(Branch(b).MaxRH>out[ReheatC])out[ReheatC]=Branch(b).MaxRH;
        }
        if(n==heaterCount){
            out[MinPressure]=condenser?CondenserLimit:bp?pressure[bin]:minimum<4?pressure[minimum]:0;
            if(!bp&&(condenser?actualPressure(bin)+.0001<CondenserLimit:bin<minimum))faults|=Vacuum;
            if(river){
                const double rise=riverRise(bin);
                out[ReturnC]=intakeC+rise;
                out[RiverOK]=q<=out[IntakeLimit]&&rise<=riseLimit&&out[ReturnC]<=outLimit;
            }
        }
        const int row=rowFor(bin);
        const SteamPoint& p=point(row);
        const double flow=steamFlow(p), t=flow/1000.0;
        const double removed=tapFlow(row),available=(custom?take:Takeoffs[row]).Passed-p.Bleed-p.LPBleed;
        const double endWork=p.LP-removed*(custom?take:Takeoffs[row]).Foregone;
        // The hall provides the shaft-power weighted electrical efficiency.
        const double gross=load*src.gt+(p.HP+p.IP+endWork)*t*AssemblyEfficiency;
        if(AssemblyOverload)faults|=16384;
        const double heatMW=bp?p.Reject*t:removed*(custom?take:Takeoffs[row]).Heat*t;
        const double rejected=bp?0:rejection(row)*t;
        const double input=geo?p.Q*t:load*src.thermal;
        // NETL B12A, in MW per reference plant. Replace condensate and
        // turbine-driven feed pumps with our own solved electric train.
        const double fraction=gross/686, cycle=p.Pump*t/.96;
        double handling=4.39*fraction,draft=12.64*fraction,cleanup=4.77*fraction;
        double site=3.25*fraction,losses=2.15*fraction,wetPump=5.30*fraction,wetFan=2.74*fraction;
        const double dutyRatio=rejected/designDuty;
        if(alternative){
            handling=yard.process*load+FieldAux;draft=yard.ventilation*load;
            cleanup=yard.treatment*load;site=yard.services;losses=.003*gross;
            wetPump=yard.wetPump*dutyRatio;wetFan=yard.wetFans*dutyRatio;
        }else if(atom){
            handling=yard.process;draft=yard.ventilation;cleanup=yard.treatment;site=yard.services;losses=.003*gross;
            wetPump=yard.wetPump*dutyRatio;wetFan=yard.wetFans*dutyRatio;
        }else if(gas){
            handling=.82;draft=0;cleanup=.005;site=.88;losses=2*gross/660;
            wetPump=2.26*dutyRatio;wetFan=1.17*dutyRatio;
        }else if(geo){
            handling=.46;draft=0;cleanup=.48;site=.26;losses=.003*gross;
            wetPump=.94*dutyRatio;wetFan=.47*dutyRatio;
        }
        // A hall pump replaces the reference electrical load at the same
        // hydraulic duty. The hybrid fan retains its original allocation.
        const double referencePump=bp?0:river?pump:wetPump*(mode==Wet?1:mode==Hybrid?.30:0);
        const double circulation=CirculationMW>=0?CirculationMW:CirculatorEfficiency>0?
            referencePump*(river?.70:.80)/CirculatorEfficiency:referencePump;
        if(PumpTrip||(CirculatorRating>0&&circulation>CirculatorRating+1e-8))faults|=32768;
        if(river)out[PumpMW]=circulation;
        const double hybridMW=kind==CoalSteam&&!alternative?gross*.02:(wetPump+wetFan)*1.48;
        const double referenceFans=cells?CellDriveMW:(bp||river||(outdoor&&NaturalDraft&&mode==Wet))?0:mode==Wet?wetFan:mode==Dry?rejected*.1575/16:hybridMW-referencePump;
        const double fans=referenceFans*(outdoor?OutdoorFanFactor:1.);
        if(outdoor&&GridLossMW>=0)losses=GridLossMW;
        if(outdoor)site+=SiteExtensionMW; // Player-installed hall ventilation beyond baseline services.
        const double aux=handling+draft+cleanup+site+losses+cycle+circulation+fans+pipeLoad;
        const double net=gross-aux;
        const double consumed=rejected*(mode==Wet?1.65:mode==Hybrid?.63:0);
        const double makeup=consumed*(outdoor?Concentration/(Concentration-1):4./3.), waterBill=makeup*hours*(basin&&BasinRate>=0?BasinRate:waterRate);
        int mixers=custom?0:(n?1:0);
        if(custom)for(int b=0;b<Branches();b++)mixers+=Branch(b).OpenCount;
        const double heaterCost=(mixers*5290000.+(n-mixers)*595125.)*304.7/258.811*1.25*(gas?1.15:atom?5.:1.);
        const double upgrades=(outdoor?GridCapital:0)+heaterCost+installed+shell+(outdoor?OutdoorPipeCost:metres>260?(metres-260)*5000.0:0);
        const double cap=upgrades+out[TrainDelta]*1e6+(v[BuildSlot]?core:0);
        const double sales=net*hours*prices[v[Tariff]];
        const double fuel=load*(atom?src.rated:src.thermal*3.41214163)*hours*out[FuelRate];
        const double baseOM=fixedOM+net*hours*variableOM;
        // Incremental inspection, supports and insulation upkeep.
        const double pipeOpex=outdoor?OutdoorPipeCost*.008:0;
        const double operating=(outdoor?GridService:0)+baseOM+heaterCost*.015+upkeep+waterBill+pipeOpex+shell*.012;
        const double om=operating+out[TrainService]*1e6;
        const double profit=sales-fuel-om-cap*annualizer;
        if(n==0)best=baseline=profit;
        if(profit>best){best=profit;bestHeaters=n;}
        if(n==heaterCount+1)next=profit;
        if(n!=heaterCount)continue;
        selected=profit;
        DiagramRow=row;
        out[ProcessMW]=heatMW;out[UsefulPct]=(net+heatMW)/input*100;
        out[MaxTapPct]=single?0:100*available;
        out[DemandPct]=100*demands[heat];out[ExhaustPct]=100*(available-removed);
        if(requested>=available)faults|=Overdraw;
        double extraHead=0;
        if(custom)for(int b=0;b<Branches();++b){
            const auto& tr=Branch(b);
            out[PipeHeatMW]+=Share(b)*t*tr.WallHeat;
            if(tr.HeadLoss>extraHead)extraHead=tr.HeadLoss;
        }
        const double needed=geo?0:src.bar-actualPressure(bin)/100.+extraHead;
        out[PumpNeeded]=needed;
        out[PumpRating]=v[PumpSlot]?pumpSizes[v[PumpSlot]]:needed*1.1;
        if(out[PumpRating]+1e-8<needed)faults|=NoLift;
        if(rejected>out[SinkRating]+1e-8)faults|=HeatLimit;
        out[BalanceMW]=(p.Q+p.Pump-p.HP-p.IP-endWork)*t-heatMW-rejected-out[PipeHeatMW];
        if(!(out[BalanceMW]>-.00001&&out[BalanceMW]<.00001&&available>0&&heatMW>=0&&rejected>=0&&net+heatMW<=input+.00001))faults|=InvalidBalance;
        if(!(net>0))faults|=NoOutput;
        out[WetWarning]=p.Quality>=0&&p.Quality<.88;
        out[ExportMW]=net;out[Efficiency]=100*net/input;out[Gross]=gross;out[MassFlow]=flow;
        out[CycleEff]=(p.HP+p.IP+endWork-p.Pump)/p.Q*100;out[RejectMW]=rejected;
        out[Quality]=p.Quality*100;out[BleedPct]=(p.Bleed+p.LPBleed)*100;
        out[RatedCapital]=cap/1e6;out[AnnualProfit]=profit/1e6;out[AnnualFuel]=fuel/1e6;
        out[PipeService]=pipeOpex/1e6;
        DispatchFixedOM=(outdoor?GridService:0)+fixedOM+pipeOpex+shell*.012+heaterCost*.015+upkeep+out[TrainService]*1e6;
        out[AnnualOM]=om/1e6;out[AnnualSales]=sales/1e6;out[HeatRate]=3600*input/net;
        out[InputHeat]=input;out[SteamHeat]=p.Q*t;out[HeaterCapital]=heaterCost/1e6;
        out[FullCapital]=(core+upgrades)/1e6+out[NewDelta];
        const double fullCost=fuel+operating+out[NewDelta]*15000+out[FullCapital]*1e6*annualizer;
        out[FullProfit]=(sales-fullCost)/1e6;out[LevelCost]=fullCost/(net*hours);
        out[Aux]=aux;out[Sink]=actualPressure(bin);out[HPWork]=p.HP*t;out[IPWork]=p.IP*t;out[LPWork]=endWork*t;
        if(train==2){out[IPWork]=out[LPWork];out[LPWork]=0;}
        if(train==3){out[IPWork]=out[HPWork];out[HPWork]=0;}
        if(single&&!custom){out[HPWork]=0;out[HPWork+train-4]=p.HP*t;}
        if(train) {
            const double firstOutlet=single?pressure[bin]/100.:train==3?out[IPBar]:out[HPBar];
            out[HPBar]=train==3||train>=5?0:firstOutlet;
            out[IPBar]=train==3?firstOutlet:train==2||train==5?pressure[bin]/100.:0;
        }
        if(custom){
            for(int j=0;j<3;j++)out[HPWork+j]=0;
            for(int b=0;b<Branches();b++){
                auto& tr=Branch(b);
                const auto& design=Spec(b);
                const int last=design.Data[0]-1;
                const double draw=removed*tr.AvailableMass/available;
                tr.Sections[last][0]-=draw;
                tr.Sections[last][1]-=draw*tr.FinalDrop;
                tr.Shaft[design.Section(last)[3]-1]-=draw*tr.FinalDrop;
                for(int j=0;j<3;j++)out[HPWork+j]+=tr.Shaft[j]*t*Share(b);
                if(tr.Sections[last][4]>=0&&tr.Sections[last][4]<.88)out[WetWarning]=1;
            }
            out[HPBar]=Trace.Exits[0];out[IPBar]=Trace.Exits[1];
        }
        out[Water]=consumed;out[MakeupFlow]=makeup;
        out[CoolingService]=upkeep/1e6;out[MakeupCost]=waterBill/1e6;
        out[CoolingPump]=circulation;out[CoolingFan]=fans;out[CyclePumps]=cycle;
        out[FuelHandling]=handling;out[DraftFans]=draft;out[EmissionControls]=cleanup;
        out[SiteServices]=site;out[Transformer]=losses;out[PipeLoad]=pipeLoad;
        out[HeaterService]=heaterCost*.015/1e6;out[BaseOM]=baseOM/1e6;
    }
    out[NextValue]=!custom&&!single&&!geo&&v[Heaters]<5?(next-selected)/1000:0;
    out[Benefit]=custom?0:(selected-baseline)/1e6;out[BestTrain]=bestHeaters;
    out[NetPresentValue]=out[Benefit]/annualizer;
    out[Available]=!(faults&(OpenRoute|ExtraRoute));
    out[FaultBits]=faults;
    out[PhysicalOK]=faults==0;
    out[PermitOK]=out[RiverOK]&&out[Water]<=out[WaterLimit];
    out[ContractOK]=out[PhysicalOK]&&out[PermitOK]&&out[ExportMW]>=out[TargetMW]&&out[RatedCapital]<=out[BudgetM]&&out[AnnualProfit]>0;
    out[OutputScore]=v[SandboxSlot]?out[PhysicalOK]&&out[PermitOK]:out[ContractOK];
}
}


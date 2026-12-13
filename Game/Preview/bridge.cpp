#include "../Source/Heatworks/Station.cpp"
using namespace Heatworks;
static Station run;
#define API(name) extern "C" __attribute__((export_name(#name)))
API(reset) void reset(int p){run.Reset(p);}
API(edit) void edit(int k,int dir){run.Cycle(k,dir);}
API(place) int place(int d,int cell){return run.Place(d,cell);}
API(link) int link(int a,int b){return run.Connect(a,b);}
API(get) int get(int k){return k>=0&&k<StateSize?run.Values[k]:-1;}
API(stat) double stat(int k){return k>=0&&k<ResultCount?run.Stats[k]:0;}
API(samples) int samples(int leg){return run.Samples(leg);}
API(sample) double sample(int leg,int i,int k){
    const auto& st=run.Sample(leg,i);
    switch(k){
        case 0:return st.Bar;case 1:return st.Celsius;case 2:return st.Enthalpy;
        case 3:return st.Entropy;case 4:return st.Dryness;default:return 0;
    }
}
static Station alternative;
API(switchSource) void switchSource(int mode){run.SelectSource(mode);}
API(wire) void wire(int train){run.Wire(train);}
API(sourceQuote) void sourceQuote(int mode){alternative=run;alternative.SelectSource(mode);}
API(quote) void quote(int mode){
    if(mode<0||mode>=CoolerCount)return;
    alternative=run;alternative.Values[Cooling]=mode;alternative.Solve();
}
API(quoted) double quoted(int k){return k>=0&&k<ResultCount?alternative.Stats[k]:0;}
static Station pending;
API(put) void put(int k,int val){if(k>=0&&k<StateSize)pending.Values[k]=val;}
API(commit) int commit(){if(!pending.Valid())return 0;run=pending;run.Solve();return 1;}
API(planPut) void planPut(int k,int v){if(k>=0&&k<TrainSize)pending.Blueprint.Data[k]=v;}
API(planGet) int planGet(int k){return k>=0&&k<TrainSize?run.Blueprint.Data[k]:0;}
API(splitPut) void splitPut(int b,int x){if(b>=1&&b<=2)pending.Split[b-1]=x;}
API(branchPut) void branchPut(int b,int k,int x){
    if(b>=1&&b<=2&&k>=0&&k<TrainSize)pending.Extra[b-1].Data[k]=x;
}
API(branchGet) int branchGet(int b,int k){
    return b>=0&&b<run.Branches()&&k>=0&&k<TrainSize?run.Spec(b).Data[k]:0;
}
API(branchMetric) double branchMetric(int b,int kind,int row,int col){
    if(b<0||b>=run.Branches())return 0;
    const auto& tr=run.Branch(b);
    if(kind==7){
        if(row==-2)return tr.EquivalentLP;
        if(row<0)return tr.BadOutlet;
        if(row>=MaxOutlets||col<0||col>=9)return 0;
        const int last=run.Spec(b).Data[0]-1;
        if(last<0)return 0;
        const double* unit=tr.LP[row];
        const double flow=tr.Sections[last][0]*unit[0];
        if(col==0)return flow;
        if(col==1)return flow*unit[1];
        if(col==2)return 0;
        if(col==3)return unit[2];
        if(col==4)return unit[3];
        return unit[col-1];
    }
    if(kind==6&&col>=0&&col<4)return tr.Feed[col];
    if(kind==4)return row==0?run.Share(b):row==1?tr.Shaft[0]+tr.Shaft[1]+tr.Shaft[2]:row==2?tr.PairError:row==3?run.FailedTrain:row==4?run.Branches():tr.AvailableMass;
    if(kind==5&&row>=0&&row<MaxSections*MaxPairs&&col>=0&&col<6)return tr.Rows[row/MaxPairs][row%MaxPairs][col];
    if(kind==0)return row==0?tr.Error:row==1?tr.At:row==2?tr.Count:row==3?tr.Separator:run.Layout();
    if(row<0||col<0)return 0;
    if(kind==1&&row<MaxSections&&col<6)return tr.Sections[row][col];
    if(kind==2&&row<MaxHeaters&&col<5)return tr.Heaters[row][col];
    if(kind==3&&row<tr.Count){
        const auto& a=tr.Path[row];const auto& st=a.State;
        switch(col){
            case 0:return st.Bar;case 1:return st.Celsius;case 2:return st.Enthalpy;
            case 3:return st.Entropy;case 4:return st.Dryness;case 5:return a.Leg;case 6:return a.Label;
        }
    }
    return 0;
}
API(planMetric) double planMetric(int kind,int row,int col){
    return branchMetric(kind==0&&(row==0||row==1)?run.FailedTrain:0,kind,row,col);
}
API(existingPut) void existingPut(int k){pending.ExistingPlant=k;}
API(existingGet) int existingGet(){return run.ExistingPlant;}
// Rebuilt from saved socket connections after each assembly restore.
// The shared site snapshot remains free of assembly-specific overrides.
API(exhaustLP) int exhaustLP(int b,int slot,double share,int efficiency){
    if(b<0||b>=run.Branches()||slot<0||slot>=MaxOutlets||!(share>0&&share<=1)||efficiency<1||efficiency>1000)return 0;
    auto& bank=(b?run.Extra[b-1]:run.Blueprint).LP;
    if(slot!=bank.Count)return 0;
    auto& u=bank.Units[bank.Count++];
    u.Share=share;u.Efficiency=efficiency;
    return 1;
}
API(exhaustRow) int exhaustRow(int b,int slot,int pressure,int nozzle,int rotor,int reaction){
    if(b<0||b>=run.Branches()||slot<0||slot>=MaxOutlets||pressure<0||pressure>160000||
       nozzle<1||nozzle>1000||rotor<1||rotor>1000||reaction<0||reaction>1000)return 0;
    auto& bank=(b?run.Extra[b-1]:run.Blueprint).LP;
    if(slot>=bank.Count)return 0;
    int* data=bank.Units[slot].Blades;
    if(data[0]>=MaxPairs)return 0;
    int* row=data+1+4*data[0]++;
    row[0]=pressure;row[1]=nozzle;row[2]=rotor;row[3]=reaction;return 1;
}
API(dispatchFixedOM) double dispatchFixedOM(){return run.DispatchFixedOM;}
API(dispatchLoad) void dispatchLoad(double fraction){
    if(run.OutdoorPipeCost<0||!(fraction>=.55&&fraction<=1))return;
    run.DispatchFraction=fraction;
    run.Solve();
}
API(yardSource) double yardSource(int index,int field){
    if(index<0||index>=YardSupplyCount)return 0;
    const auto& item=YardCatalog[index];
    const auto& f=item.source;
    const double values[]={f.thermal,f.steam,f.bar,f.temp,f.rh,f.rated,f.kw,f.annual,f.variable,
        f.design,f.bank,item.process,item.ventilation,item.treatment,item.services,item.designFlow,item.cwBore};
    return field>=0&&field<int(sizeof(values)/sizeof(*values))?values[field]:0;
}
API(yardGrid) int yardGrid(double losses,double capital,double service){
    if(run.OutdoorPipeCost<0||!(losses>=0&&losses<1e7&&capital>=0&&capital<1e12&&service>=0&&service<1e11))return 0;
    run.GridLossMW=losses;
    run.GridCapital=capital;
    run.GridService=service;
    run.Solve();
    return 1;
}
API(yardPiping) void yardPiping(int metres,double cost,int natural,double crossing,int supply,
    double heat,double steam,double fuel,double cap,double hours,double aux,double cells,double drive,double costCells,double siteMW){
    run.SiteExtensionMW=siteMW>=0&&siteMW<=100?siteMW:0;
    run.BasinUse=run.BasinDraw=run.BasinRise=run.BasinOut=run.BasinIn=run.BasinRate=-1;
    run.CellDutyMW=cells>0&&cells<5000?cells:0;
    run.CellDriveMW=drive>=0&&drive<100?drive:0;
    run.CellInstalled=costCells>=0&&costCells<1e10?costCells:0;
    run.FieldHeatMW=heat>0&&heat<1000?heat:0;
    run.FieldSteamMW=steam>0&&steam<=heat?steam:0;
    run.FieldFuel=fuel>=0&&fuel<=500?fuel:0;
    run.FieldCapital=cap>=-1e8&&cap<=1e10?cap:0;
    run.FieldHours=hours>0&&hours<=8760?hours:8760;
    run.FieldAux=aux>=0&&aux<100?aux:0;
    run.GridLossMW=-1;run.GridCapital=run.GridService=0;
    run.OutdoorSupply=supply>=1&&supply<YardSupplyCount?supply:0;
    run.RiverCrossing=crossing>=0&&crossing<6000?crossing:0;
    run.CondenserLimit=run.CondenserDelta=0;run.Concentration=4;
    for(auto& route:run.Legs)route=RouteDuty{};
    run.DispatchFraction=1;
    run.NaturalDraft=natural!=0;
    run.OutdoorFanFactor=1;
    run.AssemblyMetres=metres>=0&&metres<1000000?metres:-1;
    run.OutdoorPipeCost=cost>=0&&cost<1e12?cost:-1;
    run.Solve();
}
API(yardBasin) int yardBasin(double use,double draw,double rise,double out,double in,double rate){
    auto within=[](double v,double cap){return v==-1||(v>=0&&v<=cap);};
    if(run.OutdoorPipeCost<0||!within(use,50000)||!within(draw,500)||
       !within(rise,40)||!within(out,65)||!within(in,40)||!within(rate,100))return 0;
    run.BasinUse=use;run.BasinDraw=draw;run.BasinRise=rise;
    run.BasinOut=out;run.BasinIn=in;run.BasinRate=rate;
    run.Solve();
    return 1;
}
API(yardFans) void yardFans(double factor){
    if(run.OutdoorPipeCost<0||!(factor>=0&&factor<=225))return;
    run.OutdoorFanFactor=factor;
    run.Solve();
}
API(assemblyLength) void assemblyLength(int metres){
    run.OutdoorSupply=0;run.OutdoorPipeCost=-1;
    // One-shot on the live model. Save restoration uses the site layout.
    run.AssemblyMetres=metres>=0&&metres<1000000?metres:-1;
    run.Solve();
}
API(feedBanks) void feedBanks(double a,double b,double c){
    if(run.AssemblyMetres<0)return;
    double e[]={a,b,c};
    for(int i=0;i<3;i++)if(!(e[i]>=.05&&e[i]<=1))return;
    for(int i=0;i<3;i++)run.FeedEfficiency[i]=e[i];
    run.Solve();
}
API(pumpLoad) void pumpLoad(double mw,int trip){
    if(run.AssemblyMetres<0||!(mw>=0&&mw<1e9))return;
    run.CirculationMW=mw;run.PumpTrip=trip!=0;
    run.Solve();
}
API(assemblyPump) void assemblyPump(double efficiency,double rating){
    if(run.AssemblyMetres<0||!(efficiency>=.01&&efficiency<=1&&rating>=.1&&rating<=200))return;
    run.CirculatorEfficiency=efficiency;
    run.CirculatorRating=rating;
    run.Solve();
}
API(generation) void generation(double efficiency,int overload){
    if(run.AssemblyMetres<0||!(efficiency>0&&efficiency<=1))return;
    run.AssemblyEfficiency=efficiency;
    run.AssemblyOverload=overload!=0;
    run.Solve();
}


// Persistent tags are resolved in the yard. The solver only receives typed
// train indices for the present topology, never pointers into caller memory.
API(finalFeedStart) int finalFeedStart(int b,int i){
    if(run.OutdoorPipeCost<0||b<0||b>=run.Branches()||i<0||i>=MaxHeaters)return 0;
    run.Legs[b].FinalFeedStart=i;return 1;
}
API(lineCorrection) int lineCorrection(int b,int leg,int i,double dp,double dh){
    if(run.OutdoorPipeCost<0||b<0||b>=run.Branches()||leg<0||leg>=LineLegCount||
       i<0||i>=MaxSections||!(dp>=0&&dp<=300)||!(dh>=0&&dh<=1000))return 0;
    run.Legs[b].lines[leg][i]={dp,dh};
    return 1;
}
static double ReadPort(const RunPoint& a,int col){
    switch(col){
        case 0:return a.p;case 1:return a.t;case 2:return a.h;case 3:return a.s;
        case 4:return a.v;case 5:return a.mu;case 6:return a.x;default:return 0;
    }
}
API(linePort) double linePort(int b,int leg,int i,int col){
    if(b<0||b>=run.Branches()||leg<0||leg>=LineLegCount||i<0||i>=MaxSections)return 0;
    return ReadPort(run.Branch(b).Port[leg][i],col);
}
API(lineWater) double lineWater(double p,double v,int field,int col){
    if(!(p>=.05&&p<=300&&v>=-10&&v<=6000))return 0;
    TrainModel::Water w(p);
    auto a=field==0?w.H(v):field==1?w.T(v):field==2?w.L():w.V();
    return ReadPort({p,a.t,a.h,a.s,a.v,a.mu,w.Dry(a)},col);
}
API(lineBalance) double lineBalance(int col){
    return run.Stats[col==1?PipeService:PipeHeatMW];
}

API(heatSinkDuty) int heatSinkDuty(double absKPa,double dollars,double concentration){
    if(run.OutdoorPipeCost<0||!(absKPa>=5&&absKPa<=50)||
       !(dollars>=0&&dollars<=1e10)||!(concentration>=2&&concentration<=10))return 0;
    run.CondenserLimit=absKPa;run.CondenserDelta=dollars;
    run.Concentration=concentration;
    return 1;
}

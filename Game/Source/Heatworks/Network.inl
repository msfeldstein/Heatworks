// Parallel loops share live steam and a common exhaust pressure. Each loop
// has its own heater bank. Main flow is set once from the total heat supply.
static bool SolveBranches(Station& plant,const SourceData& src,int kind,double pressure,SteamPoint& out,Takeoff& tap){
    plant.FailedTrain=0;
    if(plant.Branches()==1)return TrainModel::Evaluate(plant.Blueprint,plant.Trace,src,kind,pressure,out,tap,plant.FeedEfficiency[0],plant.Legs[0]);
    out=SteamPoint{};tap=Takeoff{};
    if(plant.Share(0)<=0){plant.Trace=TrainTrace{};return plant.Trace.Fail(15,0);}
    double exhaustH=0,total=0;
    for(int b=0;b<plant.Branches();b++){
        auto& trace=plant.Branch(b);
        SteamPoint pt={};Takeoff draw={};
        if(!TrainModel::Evaluate(plant.Spec(b),trace,src,kind,pressure,pt,draw,plant.FeedEfficiency[b],plant.Legs[b])){
            plant.FailedTrain=b;return false;
        }
        const double f=plant.Share(b);
        out.Q+=f*pt.Q;out.HP+=f*pt.HP;out.LP+=f*pt.LP;
        out.Pump+=f*pt.Pump;out.Reject+=f*pt.Reject;out.Reheat+=f*pt.Reheat;
        out.Bleed+=f*pt.Bleed;
        // Process extraction is pro rata to steam left at each final inlet.
        const double mass=f*trace.AvailableMass;
        total+=mass;exhaustH+=mass*trace.OutletH;
        tap.Passed+=f*draw.Passed;tap.Foregone+=mass*draw.Foregone;tap.Heat+=mass*draw.Heat;
    }
    if(!(total>0))return plant.Trace.Fail(13,0);
    tap.Foregone/=total;tap.Heat/=total;
    TrainModel::Water sink(pressure);
    const auto mixture=sink.H(exhaustH/total);
    out.Quality=sink.Dry(mixture);
    if(out.Quality<0)out.Quality=sink.L().t-mixture.t;
    return true;
}
// NETL AUSC, account 8.1 and ES-4. Cost allocations are simulation
// assumptions, detailed in Parallel.md. Design pricing is weather independent.
static void PriceHardware(Station& plant,const SourceData& src,bool geo){
    double* o=plant.Stats;
    const bool custom=plant.Blueprint.Data[0]!=0;
    const double kw=(src.rated-src.gt)*1000, inflation=304.7/251.107;
    const double turbine=kw*244*inflation,loop=kw*(2231-2019)*.25*inflation;
    double built=0,reheat=0;
    int rows=0;
    for(int b=0;b<plant.Branches();b++){
        const auto& spec=plant.Spec(b);
        int n=custom?spec.Data[0]:plant.Values[TrainSlot]>=4?1:plant.Values[TrainSlot]?2:3;
        int rh=0,pairs=0;
        if(custom){
            for(int i=0;i<n;i++){
                rh+=spec.Section(i)[2]>0?1:0;
                pairs+=spec.Rows(i)[0];
            }
            if(spec.LP.Count){
                n+=spec.LP.Count-1;
                for(int j=0;j<spec.LP.Count;j++)pairs+=spec.LP.Units[j].Blades[0];
            }
        }else rh=n>1?plant.Values[Reheat]:0;
        const double share=plant.Share(b);
        // 20% fixed per turbine island. Section and detailed blade packages
        // are incremental. Unspecified rows use the standard section allowance.
        built+=turbine*(.2+.8*share)*(1.+.035*(n-3)+.003*pairs);
        reheat+=loop*(.2+.8*share)*rh;
        rows+=pairs;
    }
    const double baseRH=geo?0:loop;
    const double dt=built-turbine,dr=reheat-baseRH;
    const bool full=plant.Values[BuildSlot]!=0;
    const double addT=plant.ExistingPlant==2?built:dt>0?dt:0;
    const double addRH=plant.ExistingPlant?reheat:dr>0?dr:0;
    o[TurbineBase]=turbine/1e6;o[ReheatBase]=baseRH/1e6;
    o[BranchCount]=plant.Branches();o[PairCount]=rows;
    o[TurbineDelta]=(full?dt:addT)/1e6;
    o[ReheatDelta]=(full?dr:addRH)/1e6;
    o[TrainDelta]=o[TurbineDelta]+o[ReheatDelta];
    o[RetrofitDelta]=(addT+addRH)/1e6;
    o[NewDelta]=(dt+dr)/1e6;
    o[TrainService]=.015*o[TrainDelta];
}

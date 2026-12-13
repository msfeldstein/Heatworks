// On-demand train calculations. No cycle row or heater template lookup.
bool TrainSpec::Valid() const{
    if(Data[0]<0||Data[0]>MaxSections||Data[1]<0||Data[1]>MaxHeaters||(!Data[0]&&Data[1]))return false;
    for(int i=0;i<Data[0];i++){
        const int* rows=Rows(i);
        if(rows[0]<0||rows[0]>MaxPairs)return false;
        for(int j=0;j<rows[0];j++){
            const int* r=rows+1+j*4;
            if(r[0]<0||r[0]>160000||r[1]<1||r[1]>1000||r[2]<1||r[2]>1000||r[3]<0||r[3]>1000)return false;
        }
        const int* a=Section(i);
        if(a[0]<0||a[0]>160000||a[1]<1||a[1]>1000||a[2]<0||a[2]>750||a[3]<1||a[3]>3)return false;
    }
    for(int i=0;i<Data[1];i++){
        const int* a=Heater(i);
        if(a[0]<0||a[0]>MaxSections||a[1]<0||a[1]>1||a[2]<0||a[2]>800||a[3]<0||a[3]>MaxHeaters)return false;
    }
    return true;
}
int TrainSpec::Route() const{
    int mask=0;
    for(int i=0;i<Data[0];i++)mask|=1<<(Section(i)[3]-1);
    const int routes[]={-1,4,5,2,6,1,3,0};
    return routes[mask];
}
int Station::Layout()const{
    int mask=0;
    for(int b=0;b<Branches();b++)for(int i=0;i<Spec(b).Data[0];i++)mask|=1<<(Spec(b).Section(i)[3]-1);
    const int routes[]={-1,4,5,2,6,1,3,0};
    return routes[mask];
}
namespace TrainModel {
static double JetSpeed(double x){
    if(x<=0)return 0;
    double y=1000;
    for(int j=0;j<26;j++)y=.5*(y+x/y);
    return y;
}
struct Point {double t,h,s,v,mu;};
struct Row {double p,rho;Point a[226];};
static const Row Grid[]={
#include "Data/Water.inl"
};
static Point Mix(Point a,Point b,double w){
    return {a.t+w*(b.t-a.t),a.h+w*(b.h-a.h),a.s+w*(b.s-a.s),a.v+w*(b.v-a.v),a.mu+w*(b.mu-a.mu)};
}
struct Water {
    int lo=0,hi=int(sizeof(Grid)/sizeof(Row))-1;
    double p,w;
    explicit Water(double bar):p(bar){
        while(hi-lo>1){
            int k=(hi+lo)/2;
            if(Grid[k].p<p)lo=k;else hi=k;
        }
        w=(p-Grid[lo].p)/(Grid[hi].p-Grid[lo].p);
    }
    Point Pt(int i)const{return Mix(Grid[lo].a[i],Grid[hi].a[i],w);}
    Point L()const{return Pt(80);}
    Point V()const{return Pt(81);}
    double Lift(double target)const{
        const double density=Grid[lo].rho+w*(Grid[hi].rho-Grid[lo].rho);
        return 100*(target-p)/(.82*density);
    }
    Point Find(double y,double Point::*key)const{
        int l=0,r=225;
        while(r-l>1){
            int m=(l+r)/2;
            if(Pt(m).*key<y)l=m;else r=m;
        }
        const Point a=Pt(l),b=Pt(r);
        const double delta=b.*key-a.*key;
        return Mix(a,b,delta>0?(y-a.*key)/delta:0);
    }
    Point H(double h)const{return Find(h,&Point::h);}
    Point T(double t)const{return Find(t,&Point::t);}
    Point Expand(Point in,double eta)const{return H(in.h-eta*(in.h-Find(in.s,&Point::s).h));}
    double Dry(Point a)const{
        if(p>=220.64||a.h<L().h-1e-6||a.h>V().h+1e-6)return -1;
        const double x=(a.h-L().h)/(V().h-L().h);
        return x<0?0:x>1?1:x;
    }
};
static bool Evaluate(const TrainSpec& spec,TrainTrace& tr,const SourceData& src,int kind,double exhaust,SteamPoint& pt,Takeoff& tap,double feedEfficiency,const RouteDuty& lines){
    tr=TrainTrace{};pt=SteamPoint{};tap=Takeoff{};
    const bool atom=kind==NuclearPWR&&!src.superheatedNuclear,geo=kind==GeoFlash;
    const int n=spec.Data[0],m=spec.Data[1];
    Water sink(exhaust),supply(src.bar);
    const Point liquid=sink.L(),main=atom||geo?supply.V():supply.T(src.temp);
    auto draw=[&](Water water,Point a,int leg,int label=0){
        if(tr.Count<320)tr.Path[tr.Count++]={{float(water.p),float(a.t),float(a.h),float(a.s),float(water.Dry(a))},leg,label};
    };
    // Non-adiabatic piping is a throttling element followed by enthalpy
    // loss to ambient. Pressure work is not subtracted from h a second time.
    auto port=[&](int leg,int i,const Water& w,Point a){
        tr.Port[leg][i]={w.p,a.t,a.h,a.s,a.v,a.mu,w.Dry(a)};
    };
    auto throttle=[&](int leg,int i,double& p,Point& a){
        port(leg,i,Water(p),a);
        const auto& loss=lines.at(leg,i);
        if(!loss.dp&&!loss.dh)return true;
        p-=loss.dp;
        if(p<.05||p>300)return false;
        const Water after(p);
        if(a.h-loss.dh<=after.L().h&&p<220.64)return false;
        a=after.H(a.h-loss.dh);
        return true;
    };
    struct Expansion {double p,ratio,rh,drop,pin,hotP,branchHeat;Point inlet,out;};
    Expansion cuts[MaxSections]={};
    double pin=src.bar;
    Point steam=main;
    // Determine all intensive states first. Bleed is taken before reheat or separation.
    for(int i=0;i<n;i++){
        const int* a=spec.Section(i);
        if(!throttle(AdmissionLine,i,pin,steam))return tr.Fail(16,i);
        const double p=i==n-1?exhaust+lines.at(ExhaustLine).dp:a[0]*.001;
        if(i&&a[3]<spec.Section(i-1)[3])return tr.Fail(1,i);
        if(p<.05||p>=pin||p<exhaust||(i<n-1&&p==exhaust))return tr.Fail(2,i);
        if(a[2]&&(i==n-1||geo||a[2]>src.rh))return tr.Fail(3,i);
        if(i==n-1&&n>1)tap.Heat=steam.h-Water(pin).L().h;
        const double eta=a[1]*.001;
        Water w(p);
        Expansion& c=cuts[i];
        c.p=p;c.pin=pin;c.inlet=steam;
        // All terminal branches begin at the same header. Each has its
        // own crossover losses and pressure above the common condenser.
        auto expand=[&](const int* rows,double efficiency,Point& result,bool details,
                        const Point& admitted,double enterP,double endP){
            result=Water(endP).Expand(admitted,efficiency);
            if(rows[0]){
                Point inlet=admitted;
                double lastP=enterP;
                for(int j=0;j<rows[0];j++){
                    const int* r=rows+1+4*j;
                    const double dest=j==rows[0]-1?endP:r[0]*.001;
                    if(dest>=lastP||dest<endP||(j<rows[0]-1&&dest==endP)){tr.PairError=j+1;return tr.Fail(14,i);}
                    Water outlet(dest);
                    // Lumped stage energy model. Stationary blades convert a share
                    // of ideal drop to kinetic energy. Only the wheel does work.
                    const double ideal=inlet.h-outlet.Find(inlet.s,&Point::s).h;
                    if(!(ideal>0)){tr.PairError=j+1;return tr.Fail(14,i);}
                    const double react=.001*r[3],nozzle=(1-react)*ideal,jet=nozzle*.001*r[1];
                    const double wheel=jet+react*ideal,work=wheel*.001*r[2];
                    inlet=outlet.H(inlet.h-work);
                    if(!details) {lastP=dest;continue;}
                    double* data=tr.Rows[i][j];
                    data[0]=dest;data[1]=JetSpeed(2000.*jet);data[2]=work;
                    data[3]=nozzle-jet;data[4]=wheel-work;data[5]=inlet.h;
                    lastP=dest;
                }
                result=inlet;
            }
            return true;
        };
        if(i==n-1&&spec.LP.Count){
            double total=0,h=0,ideal=0,work=0;
            if(a[3]!=3||spec.LP.Count<2||spec.LP.Count>MaxOutlets)return tr.Fail(2,i);
            for(int k=0;k<spec.LP.Count;++k){
                const auto& unit=spec.LP.Units[k];
                tr.BadOutlet=k+1;
                if(!(unit.Share>0&&unit.Share<=1)||unit.Efficiency<1||unit.Efficiency>1000||
                   unit.Blades[0]<0||unit.Blades[0]>MaxPairs)return tr.Fail(2,i);
                double enterP=pin;
                Point admitted=steam;
                if(!throttle(CrossoverLine,k,enterP,admitted))return tr.Fail(16,i);
                const double hoodP=exhaust+lines.at(HoodLine,k).dp;
                if(!(enterP>hoodP&&hoodP>=exhaust))return tr.Fail(2,i);
                Water hood(hoodP);
                Point outlet={};
                if(!expand(unit.Blades,.001*unit.Efficiency,outlet,false,admitted,enterP,hoodP))return false;
                if(!(admitted.h>outlet.h&&outlet.h>hood.L().h))return tr.Fail(2,i);
                port(HoodLine,k,hood,outlet);
                const double loss=lines.at(HoodLine,k).dh;
                total+=unit.Share;
                h+=unit.Share*(outlet.h-loss);
                c.branchHeat+=unit.Share*(steam.h-admitted.h+loss);
                const double drop=admitted.h-outlet.h;
                work+=unit.Share*drop;
                ideal+=unit.Share*(admitted.h-hood.Find(admitted.s,&Point::s).h);
                double* data=tr.LP[k];
                data[0]=unit.Share;data[1]=drop;data[2]=outlet.t;data[3]=hood.Dry(outlet);
                data[4]=hoodP;data[5]=enterP;data[6]=admitted.h;data[7]=outlet.h;
            }
            tr.BadOutlet=0;
            if(!(total>.99999999&&total<1.00000001))return tr.Fail(13,i);
            // Isenthalpic exhaust ducts and adiabatic mixing at the sink.
            // Count the heat rejected along each crossover only once.
            c.out=w.H(h/total);c.drop=work/total;c.branchHeat/=total;
            if(!(ideal>0))return tr.Fail(2,i);
            tr.EquivalentLP=work/ideal;
        }else{
            if(!expand(spec.Rows(i),eta,c.out,true,steam,pin,p))return false;
            c.drop=steam.h-c.out.h;
        }
        if(!(c.drop>0&&c.out.h>w.L().h))return tr.Fail(2,i);
        steam=c.out;
        if(atom&&i==0&&n>1&&!lines.Vessel[i]){
            const double x=w.Dry(steam);
            if(x>=0){c.ratio=1-x;steam=w.V();}
        }
        pin=p;
        if(a[2]){
            if(!throttle(ColdReheatLine,i,pin,steam))return tr.Fail(16,i);
            double* duty=tr.ReheatDuty[i];
            duty[1]=pin;duty[2]=steam.h;
            if(lines.Vessel[i]){
                const Water coldSide(pin);
                const double quality=coldSide.Dry(steam);
                if(quality>=0){
                    c.ratio=(1-quality)*.001*(lines.Vessel[i]-1);
                    if(c.ratio>=1)return tr.Fail(4,i);
                    steam=coldSide.H((steam.h-c.ratio*coldSide.L().h)/(1-c.ratio));
                }
                pin-=lines.VesselDrop[i];
                if(pin<.05||pin>300)return tr.Fail(16,i);
                steam=Water(pin).H(steam.h);
            }
            Water inlet(pin);
            if(a[2]<=steam.t||a[2]<=inlet.L().t)return tr.Fail(4,i);
            Point hot=inlet.T(a[2]);
            duty[3]=steam.h;duty[4]=pin;duty[5]=hot.h;
            c.rh=hot.h-steam.h;steam=hot;
            if(a[2]>tr.MaxRH)tr.MaxRH=a[2];
        }
        tr.Exits[a[3]-1]=p;c.hotP=pin;
    }
    if(geo&&m)return tr.Fail(5,0);
    struct Heater {
        double p,inlet,outlet,drain,received,energy,bleed,pump,extracted;
        int stage;
    };
    Heater hx[MaxHeaters]={};
    // Each open mixer fixes the tube-side pressure of its upstream bank.
    double waterP=src.bar,levels[MaxHeaters+1]={};
    levels[m]=src.bar;
    for(int i=m-1;i>=0;i--){
        const int* a=spec.Heater(i);
        if(a[0]<1||a[0]>=n)return tr.Fail(6,i);
        Heater& h=hx[i];h.stage=a[0]-1;h.p=cuts[h.stage].p;
        Point bleed=cuts[h.stage].out;
        if(!throttle(BleedLine,i,h.p,bleed))return tr.Fail(17,i);
        h.extracted=bleed.h;
        if(a[1]){
            if(h.p>=waterP)return tr.Fail(7,i);
            waterP=h.p;tr.OpenCount++;
        }
        levels[i]=waterP;
    }
    // Only the last pressure lift belongs to the user-configured bank.
    // Condensate and intermediate lifts stay at the reference efficiency.
    auto lift=[&](const Water& from,double target,int begin){
        // Hold heater pressures at their setpoints. Each pressure lift
        // supplies the resistance up to the next open mixer.
        double delta=0;
        for(int j=begin;j<m;++j){
            delta+=lines.at(HeaterFeedLine,j).dp;
            if(spec.Heater(j)[1])break;
        }
        if(target!=src.bar)return from.Lift(target+delta);
        delta+=lines.at(PumpSuctionLine).dp+lines.at(BoilerFeedLine).dp;
        tr.HeadLoss=delta;
        const double rho=Grid[from.lo].rho+from.w*(Grid[from.hi].rho-Grid[from.lo].rho);
        tr.Feed[0]=from.p;tr.Feed[1]=from.L().t;tr.Feed[2]=rho;
        tr.Feed[3]=(target+delta-from.p)*100000/(rho*9.81);
        return 100*(target+delta-from.p)/(feedEfficiency*rho);
    };
    double waterH=liquid.h,boost=geo?0:lift(sink,levels[0],0);
    if(!geo){
        draw(sink,liquid,0);
        waterH+=boost;draw(Water(levels[0]),Water(levels[0]).H(waterH),0,1);
    }
    for(int i=0;i<m;i++){
        Heater& h=hx[i];
        const int* a=spec.Heater(i);
        Water shell(h.p),tube(levels[i]);
        // A routed pump feeding a high-pressure heater bank loses heat
        // on its suction side before that heater takes up extraction duty.
        if(lines.FinalFeedStart==i)waterH-=lines.at(PumpSuctionLine).dh;
        port(HeaterFeedLine,i,tube,tube.H(waterH));
        waterH-=lines.at(HeaterFeedLine,i).dh;
        if(waterH<tube.Pt(0).h)return tr.Fail(17,i);
        h.drain=shell.L().h;h.inlet=waterH;
        port(DrainLine,i,shell,shell.L());
        const double goal=shell.L().t-(a[1]?0:a[2]*.1);
        if(!a[1]&&levels[i]<220.64&&goal>=tube.L().t)return tr.Fail(8,i);
        if(goal<=tube.H(waterH).t+.001)return tr.Fail(9,i);
        if(!a[1]&&a[3]&&(a[3]>i||hx[a[3]-1].p>=h.p))return tr.Fail(10,i);
        Point hot=a[1]?shell.L():tube.T(goal);
        h.outlet=hot.h;
        draw(tube,hot,1,100+i);
        if(a[1])h.pump=lift(shell,levels[i+1],i+1);
        waterH=h.outlet+h.pump;
        if(a[1])draw(Water(levels[i+1]),Water(levels[i+1]).H(waterH),2,200+i);
    }
    // Work backwards from one kg at the boiler. A trapped drain carries its
    // upstream enthalpy into the next heater. Open heaters add this mass.
    if(!geo){
        // A closed bank after the last mixer uses the final pressure
        // lift upstream of those heaters. Do not add a duplicate lift.
        const Water suction(tr.Feed[0]);
        port(PumpSuctionLine,0,suction,suction.L());
        const auto& suctionLoss=lines.at(PumpSuctionLine);
        const auto& delivery=lines.at(BoilerFeedLine);
        if(lines.FinalFeedStart<0)waterH-=suctionLoss.dh;
        const Water discharge(src.bar+delivery.dp);
        port(BoilerFeedLine,0,discharge,discharge.H(waterH));
        waterH-=delivery.dh;
        if(waterH<supply.Pt(0).h)return tr.Fail(17,m);
        tr.WallHeat+=suctionLoss.dh+delivery.dh;
    }
    double fw=1,bleeds[MaxSections]={},returns=0,returnedHeat=0;
    for(int i=m-1;i>=0;i--){
        Heater& h=hx[i];
        const int* a=spec.Heater(i);
        const double base=a[1]?h.inlet:h.drain;
        const double duty=fw*(h.outlet-h.inlet);
        h.bleed=(duty-h.energy+h.received*base)/(h.extracted-base);
        if(!(h.bleed>0&&h.bleed<1))return tr.Fail(11,i);
        tr.Heaters[i][0]=h.bleed;tr.Heaters[i][1]=h.p;tr.Heaters[i][2]=Water(levels[i]).H(h.outlet).t;
        tr.Heaters[i][3]=duty;tr.Heaters[i][4]=fw;
        bleeds[h.stage]+=h.bleed;pt.Bleed+=h.bleed;
        tr.WallHeat+=h.bleed*lines.at(BleedLine,i).dh;
        const double drain=h.bleed+h.received;
        const double drainLoss=a[1]?0:lines.at(DrainLine,i).dh;
        tr.WallHeat+=drain*drainLoss;
        if(a[1]){
            pt.Pump+=fw*h.pump;fw-=drain;
            if(fw<=0)return tr.Fail(11,i);
        }else if(a[3]){
            auto& dest=hx[a[3]-1];dest.received+=drain;dest.energy+=drain*(h.drain-drainLoss);
        }else {returns+=drain;returnedHeat+=drain*(h.drain-drainLoss-liquid.h);}
        tr.WallHeat+=fw*lines.at(HeaterFeedLine,i).dh;
    }
    pt.Pump+=fw*boost;
    if(!geo){
        for(int j=1;j<=48;j++)draw(supply,supply.H(waterH+(main.h-waterH)*j/48),3,j==48?2:0);
    }else draw(supply,main,4,2);
    double mass=1;
    steam=main;pin=src.bar;
    for(int i=0;i<n;i++){
        const auto& c=cuts[i];const int* a=spec.Section(i);Water w(c.p);
        pin=c.pin;steam=c.inlet;
        tr.WallHeat+=mass*(lines.at(AdmissionLine,i).dh+c.branchHeat);
        const int leg=a[3]==1?4:a[3]==2?7:8;
        if(lines.at(AdmissionLine,i).dp||lines.at(AdmissionLine,i).dh)
            draw(Water(pin),steam,leg,800+i);
        const int count=spec.Rows(i)[0];
        for(int j=0;j<count-1;j++){
            const double* data=tr.Rows[i][j];Water outlet(data[0]);
            draw(outlet,outlet.H(data[5]),leg,500+i*MaxPairs+j);
        }
        if(!count)for(int j=1;j<=7;j++){
            const double f=j/8.;
            Water step(1/((1-f)/pin+f/c.p));
            // The first expansion can cross the critical region. Avoid
            // interpolating nonuniform phase grids between those main rows.
            if(step.p<=160){
                const double effective=(i==n-1&&spec.LP.Count)?tr.EquivalentLP:a[1]*.001;
                draw(step,step.Expand(steam,effective),leg);
            }
        }
        draw(w,c.out,leg,300+i);
        const double work=mass*c.drop;
        tr.Sections[i][0]=mass;tr.Sections[i][1]=work;tr.Sections[i][2]=bleeds[i];
        tr.Sections[i][3]=c.out.t;tr.Sections[i][4]=w.Dry(c.out);tr.Sections[i][5]=c.p;
        tr.Shaft[a[3]-1]+=work;
        if(i==n-1){pt.LP=work;tap.Foregone=c.drop;}else pt.HP+=work;
        mass-=bleeds[i];
        if(mass<=0)return tr.Fail(12,i);
        steam=c.out;
        if(c.ratio>0&&!lines.Vessel[i]){
            const double drain=mass*c.ratio;
            tr.Separator+=drain;mass-=drain;
            returnedHeat+=drain*(w.L().h-liquid.h);steam=w.V();draw(w,steam,5,3);
        }
        if(c.rh>0){
            const auto& cold=lines.at(ColdReheatLine,i);
            tr.WallHeat+=mass*cold.dh;
            const double initial=steam.h-cold.dh;
            double* duty=tr.ReheatDuty[i];
            if(lines.Vessel[i]){
                Water inlet(duty[1]);
                draw(inlet,inlet.H(initial),6,850+i);
                const double drain=mass*c.ratio;
                duty[0]=drain;tr.Separator+=drain;mass-=drain;
                returnedHeat+=drain*(inlet.L().h-liquid.h);
                if(drain>0)draw(inlet,inlet.H(duty[3]),5,3);
            }
            const double before=lines.Vessel[i]?duty[3]:initial;
            duty[6]=mass*c.rh;
            pt.Reheat+=duty[6];
            Water coil(c.hotP);
            if(lines.Vessel[i]?lines.VesselDrop[i]>0:(cold.dp||cold.dh))draw(coil,coil.H(before),6,850+i);
            for(int j=1;j<=6;j++)draw(coil,coil.H(before+c.rh*j/6),6,j==6?400+i:0);
            steam=coil.H(before+c.rh);
        }
        pin=c.p;
    }
    port(ExhaustLine,0,Water(pin),steam);
    if(lines.at(ExhaustLine).dp){
        steam=sink.H(steam.h);draw(sink,steam,9,880);
    }
    draw(sink,liquid,9,4);
    const double error=fw-returns-tr.Separator-mass;
    if(error< -1e-8||error>1e-8)return tr.Fail(13,0);
    pt.Quality=sink.Dry(steam);if(pt.Quality<0)pt.Quality=-(steam.t-liquid.t);
    pt.Q=main.h-waterH+pt.Reheat;
    pt.Reject=mass*(steam.h-liquid.h)+returnedHeat;
    tap.Passed=1-tr.Separator;
    tr.OutletH=steam.h;tr.AvailableMass=mass;tr.FinalDrop=tap.Foregone;
    if(!(pt.Q>0&&mass>0))return tr.Fail(13,0);
    return true;
}
}


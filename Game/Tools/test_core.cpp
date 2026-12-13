#include "../Source/Heatworks/Station.h"
#include <stdio.h>
#include <math.h>
using namespace Heatworks;
#define CHECK(expr) do { if(!(expr)){printf("Check failed at line %d\n",__LINE__);return 1;} } while(0)
int main(){
    Station u;
    u.Reset(0);
    CHECK(!u.Stats[Available]&&u.Valid());
    CHECK(u.Connect(5,0)&&u.Stats[Available]);
    CHECK(u.Connect(1,6)&&!u.Stats[PhysicalOK]&&!u.Place(1,u.Cell(2)));
    CHECK(u.Connect(6,1)&&u.Stats[PhysicalOK]);
    CHECK(fabs(u.Stats[ExportMW]-169.29914971)<1e-5);
    u.Cycle(Heaters,1);
    CHECK(u.Stats[OutputScore]&&u.Stats[BestTrain]==4);
    CHECK(fabs(u.Stats[NetPresentValue]-17.0953195)<1e-5);
    CHECK(fabs(u.Stats[CoolingCapital]-11.04584493)<1e-5);
    for(int level=0;level<3;level++){
        CHECK(fabs(u.Sample(HighExpansion,0).Bar-u.Stats[SteamBar])<.001);
        CHECK(u.Samples(HeatSupply)>90&&u.Samples(SaturationDome)>100);
        u.Cycle(SteamSlot,1);
    }
    for(int kind=0;kind<SourceCount;kind++){
        Station quote=u;
        quote.SelectSource(kind);
        quote.Cycle(BuildSlot,1);
        CHECK(quote.Valid()&&fabs(quote.Stats[RatedCapital]-quote.Stats[FullCapital])<1e-6);
        CHECK(fabs(quote.Stats[AnnualProfit]-quote.Stats[FullProfit])<1e-6);
        if(kind==NuclearPWR)CHECK(quote.Stats[SteamBar]==57.6&&quote.Stats[ReheatC]==258);
        if(kind==GasCombined)CHECK(quote.Stats[CombustionMW]==442);
        if(kind==GeoFlash)CHECK(!quote.Values[Heaters]&&!quote.Stats[AnnualFuel]);
    }
    u.Cycle(Weather,-1);u.Cycle(Duty,1);
    CHECK(!u.Stats[OutputScore]);
    u.Cycle(Cooling,1);u.Cycle(Heaters,1);
    CHECK(u.Stats[OutputScore]);
    int count=0;
    int total=1;
    for(int q:Counts)total*=q;
    for(int i=0;i<total;i++){
        int j=i;
        for(int k=0;k<SettingCount;k++){u.Values[k]=j%Counts[k];j/=Counts[k];}
        u.Solve();
        CHECK(u.Valid()&&u.Stats[Gross]>u.Stats[ExportMW]&&u.Stats[Efficiency]>0&&u.Stats[CycleEff]>u.Stats[Efficiency]);
        double totalMW=0;
        for(int k=CoolingPump;k<=PipeLoad;k++)totalMW+=u.Stats[k];
        CHECK(fabs(totalMW-u.Stats[Aux])<1e-6);
        CHECK(fabs(u.Stats[Gross]-totalMW-u.Stats[ExportMW])<1e-6);
        CHECK(fabs(100.0*(450-u.Stats[RejectMW])/450-u.Stats[CycleEff])<.0001);
        CHECK(fabs(u.Stats[AnnualSales]-u.Stats[AnnualOM]-u.Stats[AnnualFuel]-u.Stats[RatedCapital]*.0943929257432557-u.Stats[AnnualProfit])<.0001);
        if(u.Stats[OutputScore])count++;
    }
    printf("Validated %d station cases. %d passed the contract.\n",total,count);
    return 0;
}


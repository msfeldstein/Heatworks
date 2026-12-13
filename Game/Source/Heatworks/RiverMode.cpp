#include "RiverMode.h"
#include "Modules/ModuleManager.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
#include "Engine/Canvas.h"
#include "Engine/StaticMesh.h"
#include "Engine/DirectionalLight.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/LightComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "InputCoreTypes.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Heatworks, "Heatworks");
using namespace Heatworks;

namespace
{
const TCHAR* Devices[]={TEXT("Boiler"),TEXT("HP turbine"),TEXT("IP turbine"),TEXT("LP turbine"),TEXT("Condenser"),TEXT("Feed pump"),TEXT("Cooling"),TEXT("Connect"),TEXT("Remove")};
const TCHAR* Knobs[]={TEXT("Reheat"),TEXT("Heaters"),TEXT("HP exit (bar)"),TEXT("IP exit (bar)"),TEXT("Weather"),TEXT("HP efficiency"),TEXT("IP efficiency"),TEXT("LP efficiency"),TEXT("Cooling"),TEXT("Run time"),TEXT("Power / MWh"),TEXT("Coal / MMBtu")};
const TCHAR* Labels[][7]={
 {TEXT("Off"),TEXT("540 C")},{TEXT("None"),TEXT("Open"),TEXT("+1 LP"),TEXT("+2 LP"),TEXT("+3 LP"),TEXT("+4 LP")},
 {TEXT("20"),TEXT("30"),TEXT("40"),TEXT("50")},{TEXT("4"),TEXT("7"),TEXT("10")},
 {TEXT("Mild"),TEXT("Cold"),TEXT("Hot")},{TEXT("86%"),TEXT("90%")},{TEXT("88%"),TEXT("92%")},{TEXT("84%"),TEXT("88%")},
 {TEXT("Wet"),TEXT("Hybrid"),TEXT("Dry"),TEXT("River 8"),TEXT("River 6"),TEXT("River 10")},{TEXT("20%"),TEXT("42.4%"),TEXT("85%")},
 {TEXT("$40"),TEXT("$55"),TEXT("$80"),TEXT("$65"),TEXT("$120"),TEXT("$180"),TEXT("$250")},{TEXT("$1.50"),TEXT("$2.51"),TEXT("$5.00")}};
const TCHAR* SourceNames[]={TEXT("Coal"),TEXT("Nuclear"),TEXT("Natural gas"),TEXT("Geothermal")};
const TCHAR* HeatTiles[]={TEXT("Boiler"),TEXT("Reactor"),TEXT("Gas + HRSG"),TEXT("Wellfield")};
const TCHAR* TileLabel(const Station& p,int d){
    if(d==Condenser&&p.Values[HeatSlot]>=5&&p.Values[TrainSlot]>=4)return TEXT("Process HX");
    if(d==Boiler)return HeatTiles[p.Values[SourceSlot]];
    if(d==FeedPump&&p.Values[SourceSlot]==GeoFlash)return TEXT("Reinjection");
    return Devices[d];
}
FVector Position(int c){return FVector((c/Width-5)*-1000.,(c%Width-7.5)*1000.,0);}
}
ARiverMode::ARiverMode(){HUDClass=ARiverHUD::StaticClass();DefaultPawnClass=nullptr;}
void ARiverHUD::BeginPlay(){
    Super::BeginPlay();
    auto* pc=GetOwningPlayerController();
    pc->bShowMouseCursor=true;
    pc->SetInputMode(FInputModeGameAndUI().SetHideCursorDuringCapture(false).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
    Rig=GetWorld()->SpawnActor<ACameraActor>();
    Rig->GetCameraComponent()->bConstrainAspectRatio=false;
    Rig->GetCameraComponent()->SetFieldOfView(60.f);
    CameraMove();pc->bAutoManageActiveCameraTarget=false;pc->SetViewTarget(Rig);
    auto* sun=GetWorld()->SpawnActor<ADirectionalLight>();
    sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);
    CastChecked<UDirectionalLightComponent>(sun->GetLightComponent())->SetForwardShadingPriority(1);
    sun->SetActorRotation(FRotator(-52,-32,0));sun->GetLightComponent()->SetIntensity(5.f);
    auto* fill=GetWorld()->SpawnActor<ADirectionalLight>();
    fill->GetLightComponent()->SetMobility(EComponentMobility::Movable);
    fill->SetActorRotation(FRotator(-36,146,0));fill->GetLightComponent()->SetIntensity(2.f);
    fill->GetLightComponent()->SetCastShadows(false);
    Site=GetWorld()->SpawnActor<AActor>();
    Plant.Reset(0);BuildScene();Hint=TEXT("Connect Feed pump to Boiler, then add a heater.");
}
void ARiverHUD::CameraMove(){
    FRotator look(-Tilt,Heading-65,0);
    Rig->SetActorLocationAndRotation(FVector(0,900,0)-look.Vector()*Distance,look);
}
void ARiverHUD::Part(int shape,int tint,FVector pos,FVector scale,FRotator rot){
    const int32 key=shape*20+tint;
    auto& group=Groups.FindOrAdd(key);
    if(!group){
        const TCHAR* assets[]={TEXT("/Engine/BasicShapes/Cube.Cube"),TEXT("/Engine/BasicShapes/Cylinder.Cylinder"),TEXT("/Engine/BasicShapes/Sphere.Sphere")};
        const FColor colors[]={{51,84,80},{84,108,110},{212,220,213},{17,55,66},{244,144,59},{48,180,160},{53,138,182},{170,62,43},{55,116,73},{203,185,133}};
        group=NewObject<UInstancedStaticMeshComponent>(Site.Get());
        Site->AddInstanceComponent(group.Get());
        group->SetMobility(EComponentMobility::Movable);
        group->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        group->SetStaticMesh(LoadObject<UStaticMesh>(nullptr,assets[shape]));
        auto* mat=UMaterialInstanceDynamic::Create(LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial")),this);
        if(mat){mat->SetVectorParameterValue(TEXT("Color"),FLinearColor::FromSRGBColor(colors[tint]));group->SetMaterial(0,mat);}
        group->RegisterComponent();
    }
    group->AddInstance(FTransform(rot,pos,scale/100.),true);
}
void ARiverHUD::BuildScene(){
    for(auto& kv:Groups)kv.Value->ClearInstances();
    Part(0,0,{0,0,-250},{160000,160000,400});
    Part(0,6,{0,11800,-32},{90000,5400,30});
    for(int j=0;j<Width*Height;j++)Part(0,1,Position(j)-FVector(0,0,24),{987,987,48});
    for(int j=0;j<80;j++){
        FVector p(6600+(j%3)*400,(j-40)*300,280);
        Part(1,9,p,{42,42,590});Part(2,8,p+FVector(0,0,170),{395,395,580});
    }
    for(int d=0;d<DeviceCount;d++){
        if(Plant.Cell(d)<0)continue;
        const FVector p=Position(Plant.Cell(d));
        auto box=[&](int col,double x,double y,double z,double w,double l,double h){Part(0,col,p+FVector(x,y,z),FVector(w,l,h));};
        auto tank=[&](int col,double x,double y,double z,double dia,double h){Part(1,col,p+FVector(x,y,z),FVector(dia,dia,h));};
        box(3,0,0,30,940,940,60);
        if(d==Boiler&&Plant.Values[SourceSlot]==NuclearPWR){
            tank(2,0,0,530,710,980);
            for(int j=0;j<8;j++)tank(2,0,0,1035+j*38,710-j*j*9,40);
            tank(5,0,0,905,722,45);
            box(1,-330,0,212,225,810,330);
        }else if(d==Boiler&&Plant.Values[SourceSlot]==GasCombined){
            box(1,168,85,440,438,635,785);
            for(int j=1;j<6;j++)box(2,168,85,j*138,461,660,22);
            tank(3,178,-323,623,157,1200);
            tank(4,178,-323,1125,162,54);
            for(int j=0;j<9;j++)Part(1,j%3?5:3,p+FVector(-226,j*82-330,258),{275,275,83},FRotator(0,0,90));
        }else if(d==Boiler&&Plant.Values[SourceSlot]==GeoFlash){
            for(int side:{-1,1}){
                tank(1,160,side*230,360,310,618);
                for(int j=1;j<4;j++)tank(5,160,side*230,175*j,319,23);
                box(4,-80,side*230,169,491,62,62);
                tank(3,-310,side*230,166,145,266);
                tank(7,-310,side*230,308,163,30);
            }
        }else if(d==Boiler){
            box(2,0,90,600,760,590,1080);
            for(int z=240;z<=1150;z+=220)box(4,0,90,z,810,640,35);
            tank(7,230,-337,820,158,1640);
            for(int k=0;k<3;k++)tank(2,230,-337,1530-k*180,160,90);
            if(Plant.Values[Reheat])box(4,0,0,1190,400,400,105);
        }else if(d<=Low){
            box(1,0,0,218,710,822,315);
            for(int k=0;k<8;k++){
                const double diameter=260+72*d+24*k;
                Part(1,k%2?5:3,p+FVector(0,k*100-350,505),{diameter,diameter,99},FRotator(0,0,90));
            }
        }else if(d==Condenser){
            box(6,0,0,255,683,865,391);
            for(int k=-3;k<=3;k++)box(2,0,k*110,475,675,51,38);
        }else if(d==FeedPump){
            tank(5,0,0,260,471,385);tank(3,0,0,480,395,80);
            for(int k=0;k<Plant.Values[Heaters];k++)tank(4,340,k*175-350,300,138,485);
        }else if(Plant.Values[Cooling]>=River8&&Plant.Stats[IntakeFlow]>0){
            const double reach=9900-p.Y;
            box(2,0,0,252,840,790,380);box(3,0,0,466,880,850,40);
            for(int side:{-1,1}){
                const int color=side>0?6:4;
                const double offset=side*180.,edge=side*780.;
                tank(color,offset,0,550,265,140);
                box(color,offset,reach*.5,135,122,reach,122);
                box(color,offset+side*300.,reach,135,725,122,122);
                box(1,edge,reach,14,560,560,65);
                tank(color,edge,reach,65,135,230);
                if(side>0)for(int k=-2;k<=2;k++)box(3,edge+k*100,reach+190,75,45,155,85);
                else box(4,edge,reach+260,70,138,520,138);
            }
        }else if(Plant.Values[Cooling]==2){
            box(6,0,0,340,860,860,430);
            for(int a:{-1,1})for(int b:{-1,1})tank(3,218*a,218*b,575,369,43);
        }else{
            for(int j=0;j<18;j++){
                const double r=563+2.0*(j-12)*(j-12);
                tank(j==16?5:2,0,0,104+j*66,r,67);
            }
            tank(3,0,0,1262,550,12);
        }
    }
    auto pipe=[&](int tint,double diameter,FVector from,FVector to){
        const FVector delta=to-from;
        if(delta.IsNearlyZero())return;
        const FRotator axis=FRotationMatrix::MakeFromZ(delta).Rotator();
        Part(1,tint,(from+to)*.5,{diameter,diameter,delta.Size()},axis);
        Part(2,tint,to,FVector(diameter));
    };
    for(int j=0;j<LinkCount;j++)if(Plant.Linked(j)){
        FVector a=Position(Plant.Cell(Ends[j][0])),b=Position(Plant.Cell(Ends[j][1]));
        const bool required=(int(Plant.Stats[RequiredMask])&(1<<j))!=0;
        const int source=Ends[j][0],sink=Ends[j][1];
        if(required&&sink>=High&&sink<=Low){
            // A casing's axial ends belong to the shaft. Route steam to its top chest.
            const FVector port=b+FVector(0,-230,505),chest=b+FVector(0,-230,960);
            const FVector outlet=source==Boiler?a+FVector(0,0,745):a+FVector(0,225,505);
            const FVector side=source==Boiler?outlet:outlet-FVector(425,0,0);
            const FVector riser(side.X,side.Y,chest.Z),elbow(riser.X,chest.Y,chest.Z);
            pipe(4,76,outlet,side);pipe(4,76,side,riser);
            pipe(4,76,riser,elbow);pipe(4,76,elbow,chest);pipe(4,76,chest,port);
            Part(1,3,b+FVector(0,-230,865),{150,150,49});
            continue;
        }
        if(required&&sink==Condenser&&source>=High&&source<=Low){
            const FVector outlet=a+FVector(0,230,375),hood=a+FVector(-460,230,375);
            const FVector bend(hood.X,b.Y,375);
            pipe(4,155,outlet,hood);pipe(4,155,hood,bend);pipe(4,155,bend,b+FVector(0,0,375));
            continue;
        }
        if(j==5&&required){
            const FVector discharge=a+FVector(0,0,665),turn(b.X,a.Y,665);
            pipe(5,60,a+FVector(0,0,480),discharge);
            pipe(5,60,discharge,turn);pipe(5,60,turn,b+FVector(0,0,665));
            Part(1,3,a+FVector(0,0,585),{114,114,36});
            continue;
        }
        if(j==6&&Plant.Values[Cooling]!=Dry){
            for(int side:{-1,1}){
                const int color=side>0?6:4;
                const double offset=side*180.;
                const double z=side>0?145.:225.;
                if(a.X!=b.X)Part(1,color,{(a.X+b.X)*.5+offset,a.Y-offset,z},{106,106,FMath::Abs(a.X-b.X)+106},FRotator(90,0,0));
                if(a.Y!=b.Y)Part(1,color,{b.X+offset,(a.Y-offset+b.Y)*.5,z},{106,106,FMath::Abs(a.Y-offset-b.Y)+106},FRotator(0,0,90));
            }
            continue;
        }
        a.Z=b.Z=120+j*18;
        const int col=!required?7:(j<=3||j>=7)?4:(j==6?6:5);
        const FVector turn(b.X,a.Y,a.Z);
        pipe(col,72,a,turn);pipe(col,72,turn,b);
    }
}
void ARiverHUD::Store(){
    if(History.Num()>=50)History.RemoveAt(0);
    History.Add(Plant);Running=false;
}
void ARiverHUD::Restore(bool bSave){
    FString path=FPaths::ProjectSavedDir()/TEXT("RiverBend.txt"),file;
    if(bSave){
        for(int n:Plant.Values)file+=FString::FromInt(n)+TEXT(" ");
        Hint=FFileHelper::SaveStringToFile(file,*path)?TEXT("Design saved."):TEXT("Save failed.");return;
    }
    TArray<FString> data;
    if(FFileHelper::LoadFileToString(file,*path))file.ParseIntoArrayWS(data);
    Station candidate;
    if(data.Num()==StateSize||data.Num()==23||data.Num()==22||data.Num()==20){
        for(int i=0;i<data.Num();i++)candidate.Values[i]=FCString::Atoi(*data[i]);
        if(candidate.Valid()){Store();candidate.Solve();Plant=candidate;BuildScene();First=-1;Hint=TEXT("Design loaded.");return;}
    }
    Hint=TEXT("No valid saved design.");
}
void ARiverHUD::Interact(int cell){
    int d=Plant.At(cell);
    if(Tool==7&&First<0&&d>=0){First=d;Hint=FString::Printf(TEXT("From %s: choose its neighbor."),TileLabel(Plant,d));return;}
    Station next=Plant;
    bool ok=Tool==7?next.Connect(First,d):Tool==8?next.Place(d,-1):next.Place(Tool,cell);
    First=-1;
    if(ok){Store();Plant=next;BuildScene();Hint=TEXT("Design updated.");}
    else Hint=TEXT("Choose a vacant tile or a matching pair of ports.");
}
void ARiverHUD::DrawHUD(){
    Super::DrawHUD();
    APlayerController* pc=GetOwningPlayerController();
    if(!Rig||!pc||!Canvas)return;
    const float w=Canvas->SizeX,h=Canvas->SizeY,s=FMath::Clamp(FMath::Min(w/1350.f,h/800.f),.55f,1.8f);
    float mx=-1,my=-1;pc->GetMousePosition(mx,my);mx/=s;my/=s;
    const bool click=pc->WasInputKeyJustPressed(EKeys::LeftMouseButton);
    const bool right=pc->WasInputKeyJustPressed(EKeys::RightMouseButton);
    const FLinearColor panel(.009f,.031f,.048f,.965f),tile(.035f,.085f,.11f),bright(.23f,.91f,.70f),gold(1.f,.56f,.21f),white(.87f,.94f,.97f);
    const float ww=w/s,hh=h/s,r=ww-270;
    auto rect=[&](float x,float y,float dx,float dy,FLinearColor col){DrawRect(col,x*s,y*s,dx*s,dy*s);};
    auto text=[&](float x,float y,const FString& label,FLinearColor col,float size=1.f){
        DrawText(label,col,x*s,y*s,GEngine->GetMediumFont(),s*size,false);
    };
    auto button=[&](float x,float y,float dx,const FString& label,bool active=false){
        bool over=mx>=x&&mx<x+dx&&my>=y&&my<y+30;
        rect(x,y,dx,30,active?bright:over?gold:tile);text(x+8,y+6,label,active||over?panel:white);
        return over&&(click||right);
    };
    const double* a=Plant.Stats;
    const int sourceKind=Plant.Values[SourceSlot];
    const bool flash=sourceKind==GeoFlash;
    const bool process=Plant.Values[TrainSlot]>=4&&Plant.Values[HeatSlot]>=5;
    if(pc->WasInputKeyJustPressed(EKeys::F))TestMenu=!TestMenu;
    if(TestMenu){
        const float x=(ww-1080)/2;
        rect(x,94,1080,592,panel);
        text(x+24,116,TEXT("TEST   /   F to close      Left +    Right -     Changing train replaces pipes"),bright,1.13f);
        const TCHAR* controls[][9]={
            {TEXT("Wire preset"),TEXT("HP-IP-LP"),TEXT("HP-LP"),TEXT("HP-IP"),TEXT("IP-LP"),TEXT("HP only"),TEXT("IP only"),TEXT("LP only")},
            {TEXT("Heat delivery"),TEXT("Power only"),TEXT("Extract 10%"),TEXT("Extract 25%"),TEXT("Extract 50%"),TEXT("Extract 80%"),TEXT("Process 1 bar"),TEXT("Process 3 bar"),TEXT("Process 5 bar")},
            {TEXT("Pump train"),TEXT("Auto"),TEXT("5 bar"),TEXT("60 bar"),TEXT("160 bar"),TEXT("250 bar"),TEXT("310 bar")},
            {TEXT("Exhaust"),TEXT("Auto"),TEXT("5 kPa"),TEXT("8 kPa"),TEXT("12 kPa"),TEXT("18 kPa")},
            {TEXT("Start rules"),TEXT("Contract"),TEXT("Sandbox")},
            {TEXT("Sink rating"),TEXT("115%"),TEXT("50%"),TEXT("75%"),TEXT("100%"),TEXT("125%")}
        };
        for(int k=TrainSlot;k<StateSize;k++){
            const int j=k-TrainSlot;
            text(x+24,178+48*j,controls[j][0],white);
            if(button(x+196,172+48*j,196,controls[j][1+Plant.Values[k]])){
                Store();First=-1;Plant.Cycle(k,right?-1:1);BuildScene();return;
            }
        }
        if(button(x+24,470,368,TEXT("Rewire placed equipment"))){
            Store();First=-1;Plant.Wire(Plant.Values[TrainSlot]);BuildScene();return;
        }
        text(x+24,530,TEXT("Sandbox waives money and output goals."),white);
        text(x+24,565,TEXT("Equipment and water limits still apply."),white);
        const TCHAR* messages[]={
            TEXT("Missing pipes. Check placement and return lines."),
            TEXT("Extra pipe. Remove red routes or rewire."),
            TEXT("No crossover. Turn off reheat."),
            TEXT("No extraction ports. Remove heaters."),
            TEXT("Use one casing for process or multiple for extraction."),
            TEXT("Extraction exceeds available steam. Lower heat demand."),
            TEXT("Pump lift is too low. Increase rating."),
            TEXT("Sink too warm. Raise the exhaust pressure."),
            TEXT("Rejected heat exceeds sink rating."),
            TEXT("Steam balance failed."),TEXT("No net electricity."),
            TEXT("Return exhaust pressure to Auto.")
        };
        text(x+435,170,a[OutputScore]?TEXT("READY"):TEXT("OFFLINE  /  reference calculation"),a[OutputScore]?bright:gold);
        int y=210;
        for(int j=0;j<12;j++)if(int(a[FaultBits])&(1<<j)){text(x+435,y,messages[j],gold);y+=28;}
        if(!a[PermitOK]){text(x+435,y,TEXT("Water limits exceeded. Change cooling."),gold);y+=28;}
        if(!a[ContractOK]&&a[PhysicalOK]&&a[PermitOK]){text(x+435,y,TEXT("Outside commercial targets. Try Sandbox."),gold);y+=28;}
        if(a[WetWarning])text(x+435,y,TEXT("Review exhaust moisture and blade wear."),gold);
        text(x+435,469,FString::Printf(TEXT("Heat delivered %.1f MWth    |    Total useful %.2f%%"),a[ProcessMW],a[UsefulPct]),bright);
        text(x+435,503,FString::Printf(TEXT("Condenser %.1f MW    |    Capacity %.1f MW"),a[RejectMW],a[SinkRating]),white);
        text(x+435,539,FString::Printf(TEXT("Pump lift needed %.1f bar    |    Exhaust %.1f kPa"),a[PumpNeeded],a[Sink]),white);
        text(x+435,574,TEXT("Power ledger excludes process heat revenue."),white);
        if(button(x+435,621,214,TEXT("Attempt start"))){
            Running=a[OutputScore]>0;
            if(Running){TestMenu=false;Hint=TEXT("Station online.");}
        }
        if(button(x+685,621,172,TEXT("Back to site")))TestMenu=false;
        return;
    }
    rect(0,0,ww,68,panel);text(18,12,TEXT("HEATWORKS    /    RIVER BEND"),bright,1.12f);
    if(button(16,32,137,SourceNames[sourceKind])){
        Store();Plant.Cycle(SourceSlot,right?-1:1);BuildScene();Hint=TEXT("Source changed. Hold V to compare plants.");return;
    }
    if(button(162,32,141,Plant.Values[BuildSlot]?TEXT("New build"):TEXT("Retrofit"))){
        Store();Plant.Cycle(BuildSlot,1);Hint=TEXT("Investment scope changed.");return;
    }
    if(Running)text(ww-132,18,TEXT("ONLINE"),bright);
    if(!a[PhysicalOK])text(342,19,TEXT("OFFLINE    /    No dispatch    |    F   Check faults and reference balance"),gold,1.15f);
    else text(342,19,FString::Printf(TEXT("%.2f MW     %.2f%% net     %.2f%% cycle     $%.2fM build     $%.2fM / yr"),a[ExportMW],a[Efficiency],a[CycleEff],a[RatedCapital],a[AnnualProfit]),white,1.17f);
    text(342,43,FString::Printf(TEXT("%.2f gross - %.2f house MW   |   Cooling $%.2fM build + $%.2fM/yr O&M   |   Hold C cooling / V plants"),a[Gross],a[Aux],a[CoolingCapital],a[CoolingService]+a[MakeupCost]),bright);
    const bool plotH=pc->IsInputKeyDown(EKeys::H),plotP=pc->IsInputKeyDown(EKeys::P);
    if(pc->IsInputKeyDown(EKeys::T)||plotH||plotP){
        const float x0=ww*.12f,x1=ww*.78f,y0=hh-125,y1=164;
        const FLinearColor blue(.28f,.69f,1.f),muted(.32f,.55f,.64f);
        rect(26,86,ww-52,hh-110,panel);
        text(55,101,plotP?TEXT("p-h    /    bar absolute, logarithmic"):plotH?TEXT("h-s    /    kJ/kg"):TEXT("T-s    /    degrees C"),bright,1.15f);
        text(495,103,FString::Printf(TEXT("Main steam %.1f bar   /   %.1f C     |     Condenser %.1f kPa"),a[SteamBar],a[SteamC],a[Sink]),white);
        auto line=[&](float u,float v,float x,float y,FLinearColor tint,float thickness){
            DrawLine(u*s,v*s,x*s,y*s,tint,thickness*s);
        };
        const float lo=plotP?-2.30103f:0.f,hi=plotP?2.69897f:plotH?4000.f:700.f;
        auto vertical=[&](float val){return y0-(val-lo)*(y0-y1)/(hi-lo);};
        for(int i=0;i<=(plotP?8:9);i++){
            float u=x0+(x1-x0)*i/(plotP?8.f:9.f);
            line(u,y0,u,y1,tile,1);
            text(u-8,y0+8,FString::FromInt(i*(plotP?500:1)),white);
        }
        for(int i=0;i<=(plotP?4:plotH?8:7);i++){
            const float val=plotP?float(i-2):float(i*(plotH?500:100));
            float y=vertical(val);
            line(x0,y,x1,y,tile,1);
            text(x0-53,y-9,plotP?FString::Printf(TEXT("%g"),FMath::Pow(10.f,val)):FString::FromInt(int(val)),white);
        }
        text(x0+170,y0+33,plotP?TEXT("Specific enthalpy (kJ/kg)"):TEXT("Specific entropy (kJ/kg K)"),white);
        const DiagramState* probe=&Plant.Sample(HighExpansion,0);
        float nearest=900;
        for(int pass=0;pass<LegCount;pass++){
            const int leg=pass?pass-1:SaturationDome;
            const FLinearColor tint=leg==SaturationDome?muted:(leg==HeatSupply||leg==ReheatSupply||leg==Regeneration||leg==ExtractionPoints)?gold:(leg==Condensation||leg==FeedLift||leg==CondensateLift)?blue:bright;
            float lastX=0,lastY=0;
            for(int i=0;i<Plant.Samples(leg);i++){
                const auto& pt=Plant.Sample(leg,i);
                const float x=x0+(x1-x0)*(plotP?pt.Enthalpy/4000.f:pt.Entropy/9.f);
                const float y=vertical(plotP?FMath::LogX(10.f,pt.Bar):plotH?pt.Enthalpy:pt.Celsius);
                if(i&&leg!=ExtractionPoints)line(lastX,lastY,x,y,tint,leg==SaturationDome?1.f:2.5f);
                if(leg!=SaturationDome){
                    if(!i||i==Plant.Samples(leg)-1||leg==Regeneration||leg==ExtractionPoints)rect(x-3,y-3,6,6,tint);
                    const float dist=(mx-x)*(mx-x)+(my-y)*(my-y);
                    if(dist<nearest){nearest=dist;probe=&pt;}
                }else if(i==Plant.Samples(leg)/2)rect(x-4,y-4,8,8,white);
                lastX=x;lastY=y;
            }
        }
        const float side=x1+24;
        text(side,192,TEXT("STEAM STATE"),bright);
        text(side,227,FString::Printf(TEXT("%.4f bar"),probe->Bar),white);
        text(side,256,FString::Printf(TEXT("%.2f C"),probe->Celsius),white);
        text(side,285,FString::Printf(TEXT("%.2f kJ/kg"),probe->Enthalpy),white);
        text(side,314,FString::Printf(TEXT("%.4f kJ/kg K"),probe->Entropy),white);
        if(probe->Dryness>=0)text(side,343,FString::Printf(TEXT("%.1f%% quality"),100.*probe->Dryness),white);
        text(side,415,TEXT("Heating / bleeds"),gold);
        text(side,447,TEXT("Expansion / separation"),bright);
        text(side,479,TEXT("Cooling / pumps"),blue);
        text(side,511,TEXT("Saturation dome"),muted);
        text(x0,hh-64,TEXT("Move over a curve to inspect it.   T   Temperature     H   Enthalpy     P   Pressure     B   Change coal steam class"),white);
        return;
    }
    if(sourceKind==CoalSteam&&pc->WasInputKeyJustPressed(EKeys::B)){
        Store();Plant.Cycle(SteamSlot,1);BuildScene();Hint=TEXT("Steam class updated. Hold T to inspect.");return;
    }
    if(pc->IsInputKeyDown(EKeys::V)){
        const float left=(ww-1120)/2;
        rect(left,120,1120,422,panel);
        text(left+22,145,TEXT("NEW PLANTS   /   2023 USD millions    |    Price per MWh includes 20 years of capital recovery at 7% real"),bright);
        const TCHAR* headers[]={TEXT("Source"),TEXT("bar"),TEXT("C"),TEXT("Build"),TEXT("Fuel/yr"),TEXT("O&M/yr"),TEXT("House MW"),TEXT("Grid MW"),TEXT("USD/MWh"),TEXT("Result/yr")};
        for(int j=0;j<10;j++)text(left+22+109*j,200,headers[j],bright);
        for(int j=0;j<SourceCount;j++){
            Station other=Plant;other.SelectSource(j);
            const double* row=other.Stats;
            const float y=250+48*j;
            if(j==sourceKind)rect(left+10,y-6,1096,32,tile);
            text(left+22,y,SourceNames[j],white);
            const double nums[]={row[SteamBar],row[SteamC],row[FullCapital],row[AnnualFuel],row[AnnualOM],row[Aux],row[ExportMW],row[LevelCost],row[FullProfit]};
            for(int k=0;k<9;k++)text(left+131+109*k,y,FString::Printf(TEXT("%.2f"),nums[k]),white);
        }
        text(left+22,453,TEXT("Forecasts before site limits. Flash skips heaters and reheat. Fuel prices use the same low, base or high tier."),bright);
        text(left+22,488,TEXT("Use the two buttons at top left to change source or investment. Only New build charges the full installation."),white);
        return;
    }
    if(!process&&pc->IsInputKeyDown(EKeys::C)){
        const float left=(ww-1050)/2;
        rect(left,110,1050,505,panel);
        text(left+23,134,TEXT("COOLING   /   SELECTED SCOPE      2023 USD millions     |     Annual result includes capital recovery"),bright,1.13f);
        const TCHAR* columns[]={TEXT("System"),TEXT("Install"),TEXT("O&M/yr"),TEXT("Cool MW"),TEXT("House MW"),TEXT("Grid MW"),TEXT("Result/yr"),TEXT("vs wet/yr"),TEXT("Targets")};
        for(int j=0;j<9;j++)text(left+23+112*j,182,columns[j],bright);
        Station preview=Plant;
        double baseline=0;
        for(int j=0;j<CoolerCount;j++){
            preview.Values[Cooling]=j;
            preview.Solve();
            const double* data=preview.Stats;
            if(j==Wet)baseline=data[AnnualProfit];
            const float y=222+43*j;
            if(j==Plant.Values[Cooling])rect(left+12,y-6,1026,32,tile);
            const FString coolerLabel=j>=River8?FString::Printf(TEXT("River %.2f"),data[IntakeFlow]):FString(Labels[Cooling][j]);
            text(left+23,y,coolerLabel,white);
            const double amounts[]={data[CoolingCapital],data[CoolingService]+data[MakeupCost],data[CoolingPump]+data[CoolingFan],data[Aux],data[ExportMW],data[AnnualProfit],data[AnnualProfit]-baseline};
            for(int k=0;k<7;k++)text(left+135+112*k,y,FString::Printf(TEXT("%.2f"),amounts[k]),white);
            text(left+919,y,data[OutputScore]?TEXT("Pass"):!data[RiverOK]?TEXT("River limit"):TEXT("Unmet"),data[OutputScore]?bright:gold);
        }
        text(left+23,499,FString::Printf(TEXT("HOUSE MW   |   Cycle pumps %.2f    Cooling pumps %.2f    Cooling fans %.2f    Source %.2f    Auxiliary %.2f"),a[CyclePumps],a[CoolingPump],a[CoolingFan],a[FuelHandling],a[DraftFans]),white);
        text(left+23,530,FString::Printf(TEXT("Cleanup %.2f    Site %.2f    Transformer %.2f    Pipe %.2f    Total %.2f MW    /    %.0f MWh per year"),a[EmissionControls],a[SiteServices],a[Transformer],a[PipeLoad],a[Aux],a[Aux]*a[AnnualHours]),white);
        text(left+23,568,TEXT("Cooling MW is part of house demand. Only grid output earns revenue. Release C to change the design."),bright);
        return;
    }
    rect(12,83,166,357,panel);text(25,95,TEXT("CONSTRUCTION"),bright);
    for(int j=0;j<9;j++)if(button(21,125+34*j,148,TileLabel(Plant,j),j==Tool)){First=-1;Tool=j;Hint=Tool==7?TEXT("Click two machines to toggle a pipe."):TEXT("Choose a site tile.");}
    rect(r,83,258,sourceKind==CoalSteam?634:590,panel);text(r+12,94,TEXT("CYCLE   /   LEFT +   RIGHT -"),bright);
    for(int j=0;j<SettingCount;j++){
        const TCHAR* fuelLabel[]={TEXT("Coal / MMBtu"),TEXT("Fuel / ref MWh"),TEXT("Gas / MMBtu"),TEXT("Fuel")};
        text(r+12,130+j*34,j==Coal?fuelLabel[sourceKind]:Knobs[j],white);
        FString value=Labels[j][Plant.Values[j]];
        if(j==Coal)value=FString::Printf(TEXT("$%.2f"),a[FuelRate]);
        if(j==HPExit||j==IPExit)value=FString::Printf(TEXT("%.1f"),a[j==HPExit?HPBar:IPBar]);
        if(j==Reheat&&Plant.Values[j])value=FString::Printf(TEXT("%.0f C"),a[ReheatC]);
        if(j==Cooling&&Plant.Values[j]>=River8)value=FString::Printf(TEXT("River %.2f"),a[IntakeFlow]);
        if(flash&&(j==Coal||j==Reheat||j==Heaters)){ text(r+150,130+j*34,TEXT("N/A"),gold);continue; }
        if(button(r+143,124+j*34,104,value)){
            Store();Plant.Cycle(j,right?-1:1);BuildScene();Hint=TEXT("Forecast updated.");
        }
    }
    text(r+12,544,FString::Printf(TEXT("%.1f kPa   |   %.0f m3/h water"),a[Sink],a[Water]),white);
    text(r+12,573,FString::Printf(TEXT("Fuel $%.2fM   O&M $%.2fM"),a[AnnualFuel],a[AnnualOM]),white);
    text(r+12,602,FString::Printf(TEXT("%.1f bar   |   %.1f C steam"),a[SteamBar],a[SteamC]),bright);
    text(r+12,626,FString::Printf(TEXT("New build $%.2f/MWh"),a[LevelCost]),bright);
    text(r+12,650,TEXT("T / H / P   Cycle charts"),white);
    if(sourceKind==CoalSteam){
        const TCHAR* classes[]={TEXT("B   Subcritical"),TEXT("B   Supercritical"),TEXT("B   Ultra-supercritical")};
        if(button(r+10,675,238,classes[Plant.Values[SteamSlot]])){
            Store();Plant.Cycle(SteamSlot,right?-1:1);BuildScene();Hint=TEXT("Steam class updated.");return;
        }
    }
    rect(798,hh-47,ww-810,30,panel);
    if(!flash&&Plant.Values[TrainSlot]<4)text(956,hh-42,FString::Printf(TEXT("Best: %.0f heaters   |   NPV $%.2fM"),a[BestTrain],a[NetPresentValue]),bright);
    if(!process&&Plant.Values[Cooling]>=River8){
        rect(12,448,211,157,panel);
        text(24,457,TEXT("ONCE-THROUGH RIVER"),bright);
        text(24,481,FString::Printf(TEXT("%.2f / %.2f m3/s intake"),a[IntakeFlow],a[IntakeLimit]),a[IntakeFlow]>a[IntakeLimit]?gold:white);
        text(24,505,FString::Printf(TEXT("%.0f to %.1f C (max 34)"),a[IntakeC],a[ReturnC]),a[ReturnC]>MaxReturnC?gold:white);
        text(24,529,FString::Printf(TEXT("Rise %.2f C (max 10)"),a[ReturnC]-a[IntakeC]),a[ReturnC]-a[IntakeC]>MaxRiseC?gold:white);
        text(24,553,FString::Printf(TEXT("Pumps %.2f MW"),a[PumpMW]),white);
        text(24,577,a[RiverOK]?TEXT("River limits met"):TEXT("River limits exceeded"),a[RiverOK]?bright:gold);
    }
    if(button(16,hh-47,80,TEXT("Undo"))&&History.Num()){Plant=History.Pop();First=-1;Running=false;BuildScene();Hint=TEXT("Undone.");}
    if(button(104,hh-47,82,TEXT("Save")))Restore(true);
    if(button(194,hh-47,82,TEXT("Load")))Restore(false);
    if(button(284,hh-47,90,TEXT("Clear"))){Store();First=-1;Plant.Reset(2);BuildScene();Hint=TEXT("Place one of each machine.");}
    if(button(382,hh-47,116,TEXT("Example"))){Store();First=-1;Plant.Reset(1);BuildScene();Hint=TEXT("Add a heater to reach 180 MW.");}
    if(button(506,hh-47,151,TEXT("Commission"),a[OutputScore]>0)){
        Running=a[OutputScore]>0;
        TestMenu=!Running;
        Hint=Running?TEXT("Station online."):TEXT("Start blocked. Press F for diagnostics.");
    }
    rect(12,hh-119,r-26,63,panel);
    text(24,hh-112,FString::Printf(TEXT("Target %.0f MW    |    Budget $%.0fM    |    Water %.1f m3/h    |    Positive profit"),a[TargetMW],a[BudgetM],a[WaterLimit]),bright);
    text(24,hh-85,Hint,gold);
    if(button(680,hh-47,110,TEXT("F   Test"))){TestMenu=true;return;}
    text(800,hh-42,TEXT("Q/E   W/S   Wheel"),white);
    for(int j=0;j<DeviceCount;j++)if(Plant.Cell(j)>=0){
        FVector2D pt;
        const double top=j==Boiler?1750.:j==Tower?1320.:j>=High&&j<=Low?940.:630.;
        if(pc->ProjectWorldLocationToScreen(Position(Plant.Cell(j))+FVector(0,0,top),pt,true)){
            float x=pt.X/s-51,y=pt.Y/s-33;
            if(x>180&&x<r-102&&y>70&&y<hh-150){
                rect(x,y,102,24,panel);text(x+6,y+3,TileLabel(Plant,j),First==j?gold:white,.9f);
                if(click&&mx>=x&&mx<x+102&&my>=y&&my<y+24){Interact(Plant.Cell(j));return;}
            }
        }
    }
    if(click&&mx>180&&mx<r&&my>69&&my<hh-120){
        FVector origin,dir;
        if(pc->DeprojectMousePositionToWorld(origin,dir)&&dir.Z<-.01){
            const FVector p=origin-dir*(origin.Z/dir.Z);
            const int x=FMath::FloorToInt(p.Y/1000+8),y=FMath::FloorToInt(5.5-p.X/1000);
            if(x>=0&&x<Heatworks::Width&&y>=0&&y<Heatworks::Height)Interact(y*Heatworks::Width+x);
        }
    }
    const float dt=GetWorld()->GetDeltaSeconds();
    Heading+= (int(pc->IsInputKeyDown(EKeys::E))-int(pc->IsInputKeyDown(EKeys::Q)))*dt*55;
    Tilt=FMath::Clamp(Tilt+(int(pc->IsInputKeyDown(EKeys::W))-int(pc->IsInputKeyDown(EKeys::S)))*dt*35,25.f,79.f);
    Distance=FMath::Clamp(Distance+(int(pc->WasInputKeyJustPressed(EKeys::MouseScrollDown))-int(pc->WasInputKeyJustPressed(EKeys::MouseScrollUp)))*1200.f,6000.f,32000.f);
    CameraMove();
}


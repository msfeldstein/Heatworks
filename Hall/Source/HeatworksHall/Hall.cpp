#include "Hall.h"
#include "Valley.h"
#include "Modules/ModuleManager.h"
#include "Engine/World.h"
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/DirectionalLight.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"
#include "MeshDescription.h"
#include "MeshDescriptionBuilder.h"
#include "StaticMeshAttributes.h"
#include "Misc/Base64.h"
#include "Misc/Paths.h"
#include "SWebBrowser.h"
#include "WebBrowserModule.h"
#include "Misc/FileHelper.h"
#include "HAL/FileManager.h"
#include "UnrealClient.h"
#include "TimerManager.h"
#include "ProceduralMeshComponent.h"

static bool IsPlantYard(){
#if WITH_EDITOR
    return FParse::Param(FCommandLine::Get(),TEXT("Outdoor"));
#else
    // Standalone builds open the current game without developer launcher flags.
    return true;
#endif
}
static bool IsHallQA(){
#if WITH_EDITOR
    return FParse::Param(FCommandLine::Get(),TEXT("HallQA"));
#else
    return false;
#endif
}
IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl,HeatworksHall,"HeatworksHall");
AHallMode::AHallMode(){HUDClass=AHallHUD::StaticClass();DefaultPawnClass=nullptr;}
AHallCamera::AHallCamera(){
    Lens=CreateDefaultSubobject<UCameraComponent>(TEXT("AssemblyLens"));
    SetRootComponent(Lens);
}
void AHallCamera::CalcCamera(float DT,FMinimalViewInfo& Out){
    Lens->GetCameraView(DT,Out);
    Out.AspectRatioAxisConstraint=EAspectRatioAxisConstraint::AspectRatio_MaintainXFOV;
    Out.OffCenterProjectionOffset=Shift;
    if(Out.ProjectionMode==ECameraProjectionMode::Orthographic){
        Out.bAutoCalculateOrthoPlanes=false;
        Out.OrthoNearClipPlane=5;
        Out.OrthoFarClipPlane=IsPlantYard()?1860000:110000;
    }
}
// Radial profiles in metres. Smooth the circumference, preserve the machined edges.
UStaticMesh* AHallHUD::Turn(const TArray<FVector2D>& P,int Sides,bool TowerUV,double SweepFraction){
    FMeshDescription Desc;
    FStaticMeshAttributes Attr(Desc);Attr.Register();
    FMeshDescriptionBuilder B;B.SetMeshDescription(&Desc);B.SetNumUVLayers(1);
    auto Group=B.AppendPolygonGroup(TEXT("Paint"));

    for(int j=1;j<P.Num();++j){
        const FVector2D D=(P[j]-P[j-1]).GetSafeNormal();
        FVertexInstanceID Prev[2];
        for(int i=0;i<=Sides;++i){
            const double t=SweepFraction==1.?i*2.0*UE_DOUBLE_PI/Sides:(double(i)/Sides-.5)*SweepFraction*2.*UE_DOUBLE_PI;
            FVector Radial(FMath::Cos(t),FMath::Sin(t),0);
            FVertexInstanceID Cur[2];
            for(int k=0;k<2;k++){
                const int32 Index=j-1+k;
                const auto V=P[Index];
                // Blend rolled shoulders while keeping joints, machined steps
                // and split flanges crisp. Leave legacy shapes untouched.
                FVector2D Tangent=D;
                if(Sides>=56&&Index>0&&Index+1<P.Num()){
                    const FVector2D A=(V-P[Index-1]).GetSafeNormal();
                    const FVector2D Bdir=(P[Index+1]-V).GetSafeNormal();
                    if(FVector2D::DotProduct(A,Bdir)>.82)Tangent=(A+Bdir).GetSafeNormal();
                }
                const FVector N=Radial*Tangent.Y-FVector::UpVector*Tangent.X;
                Cur[k]=B.AppendInstance(B.AppendVertex((Radial*V.X+FVector::UpVector*V.Y)*100.0));
                B.SetInstanceTangentSpace(Cur[k],N,FVector(-Radial.Y,Radial.X,0),1);
                B.SetInstanceUV(Cur[k],FVector2D(double(i)/Sides,TowerUV?V.Y/116.:double(j-1+k)/(P.Num()-1)));
            }
            if(i){
                if(P[j-1].X>0)B.AppendTriangle(Prev[0],Prev[1],Cur[0],Group);
                if(P[j].X>0)B.AppendTriangle(Cur[0],Prev[1],Cur[1],Group);
            }
            Prev[0]=Cur[0];Prev[1]=Cur[1];
        }
    }
    auto* M=NewObject<UStaticMesh>(this);
    M->GetStaticMaterials().Add(FStaticMaterial(Paint,TEXT("Paint")));
    UStaticMesh::FBuildMeshDescriptionsParams Params;
    Params.bFastBuild=true;Params.bBuildSimpleCollision=false;
    return M->BuildFromMeshDescriptions({&Desc},Params)?M:Shapes[1].Get();
}
#include "Components/AudioComponent.h"
#include "Sound/SoundWaveProcedural.h"
#include "YardAudio.inl"
#include "YardLight.inl"
#include "BladeGeometry.inl"
void AHallHUD::BeginPlay(){
    Super::BeginPlay();
    auto* PC=GetOwningPlayerController();
    Floor=GetWorld()->SpawnActor<AActor>();
    Pipework=NewObject<UProceduralMeshComponent>(Floor.Get());
    Floor->AddInstanceComponent(Pipework.Get());
    Pipework->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Pipework->SetCanEverAffectNavigation(false);
    Pipework->RegisterComponent();
    Camera=GetWorld()->SpawnActor<AHallCamera>();
    Camera->GetCameraComponent()->bConstrainAspectRatio=false;
    PC->bAutoManageActiveCameraTarget=false; PC->SetViewTarget(Camera);
    auto daylight=[&](FRotator R,float Strength,FColor Color,bool Key){
        auto* Sun=GetWorld()->SpawnActor<ADirectionalLight>();
        auto* Light=CastChecked<UDirectionalLightComponent>(Sun->GetLightComponent());
        Light->SetMobility(EComponentMobility::Movable);
        Light->SetForwardShadingPriority(Key?1:0);
        Light->SetCastShadows(Key);
        if(IsPlantYard()){
            KeyLights.Add(Light);Light->SetAtmosphereSunLight(Key);
            if(Key)Light->SetDynamicShadowDistanceMovableLight(62000.f);
        }
        Light->SetLightColor(FLinearColor::FromSRGBColor(Color));
        Light->SetIntensity(Strength);Sun->SetActorRotation(R);
    };
    daylight(FRotator(-52,32,0),3.25f,FColor(255,242,220),true);
    daylight(FRotator(-34,-147,0),1.82f,FColor(194,224,255),false);
    daylight(FRotator(29,-56,0),.72f,FColor(184,204,218),false);
    if(IsPlantYard()){
        auto* Sky=GetWorld()->SpawnActor<ASkyAtmosphere>();
        Atmosphere=Sky->GetComponent();Sky->GetComponent()->SetSkyLuminanceFactor(FLinearColor(2.9f,3.2f,3.6f));
        Sky->GetComponent()->SetAerialPespectiveViewDistanceScale(2.2f);
    }
    Paint=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    for(const TCHAR* N:{TEXT("Cube"),TEXT("Cylinder"),TEXT("Sphere"),TEXT("Cone")}){
        Shapes.Add(LoadObject<UStaticMesh>(nullptr,*FString::Printf(TEXT("/Engine/BasicShapes/%s.%s"),N,N)));
    }
    Shapes.Add(Turn({{4.34,1.85},{4.34,2.1},{4.2,2.2},{3.50,5},{3.15,7},{2.95,9},{2.84,11},{2.82,12},{2.85,13},{3.02,15},{3.1,15.5},{2.99,15.5},{2.9,15},{2.71,12},{2.84,9},{3.4,5},{4.16,1.85}}));
    Shapes.Add(Turn({{0,-.5},{.44,-.5},{.485,-.47},{.5,-.41},{.5,.41},{.485,.47},{.44,.5},{0,.5}}));
    for(double taper:{.35,.32,.245}){
        Shapes.Add(Turn({{0,-.5},{taper-.04,-.5},{taper,-.46},{taper,-.2},{taper+.025,0},{.43,.24},{.49,.34},{.5,.42},{.48,.48},{.43,.5},{0,.5}}));
    }
    if(IsPlantYard()){
        // Natural draft shell with an open inlet and a returned top edge. Coordinates in metres.
        Shapes.Add(Turn({{40,7},{40,7.7},{39.4,8},{36.7,17},{33.1,30},{30.3,42},{28,54},{26.45,67},{25.8,78},{25.65,85},{25.85,94},{26.55,103},{28.15,115},{28.5,115.3},{28.5,116},{27.7,116},{26.18,103},{25.5,94},{25.3,85},{25.45,78},{26.1,67},{27.65,54},{29.95,42},{32.75,30},{36.35,17},{39,7}}));
#include "EquipmentSections.inl"
        // Indices 64 through 74 are ten-degree twist bins on the yard bridge.
        check(Shapes.Num()<=64);
        UStaticMesh* FallbackFoil=Shapes[0].Get();
        while(Shapes.Num()<64)Shapes.Add(FallbackFoil);
        int32 FoilCount=0;
        for(int32 Twist=-50;Twist<=50;Twist+=10){
            UStaticMesh* Foil=YardFoil(this,Paint.Get(),Twist);
            if(Foil)++FoilCount;
            Shapes.Add(Foil?Foil:FallbackFoil);
        }
        UE_LOG(LogTemp,Display,TEXT("Yard airfoil library %d of 11"),FoilCount);
        ReactorFinish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_PrairiePWR.M_PrairiePWR"));
        Paving=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_Paving.M_Paving"));
        StreamFinish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_ProcessFlow.M_ProcessFlow"));
        if(StreamFinish){
            Streams=NewObject<UProceduralMeshComponent>(Floor.Get());
            Floor->AddInstanceComponent(Streams.Get());
            Streams->SetCastShadow(false);
            Streams->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Streams->SetCanEverAffectNavigation(false);
            Streams->RegisterComponent();
            UE_LOG(LogTemp,Display,TEXT("Process flow renderer online"));
        }else UE_LOG(LogTemp,Error,TEXT("Missing process flow material"));
        InitCooling();
        Valley=BuildHeatworksValley(GetWorld(),Paint.Get());
        SpoolFinish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_YardSpool.M_YardSpool"));
        Passage=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_Passage.M_Passage"));
        Precast=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_YardPrecast.M_YardPrecast"));
        FieldMirror=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_FieldMirror.M_FieldMirror"));
        ReceiverPanel=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_ReceiverPanel.M_ReceiverPanel"));
        UE_LOG(LogTemp,Display,TEXT("Field optics mirror %d panel %d"),int(!!FieldMirror),int(!!ReceiverPanel));
        Fixture=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_YardFixture.M_YardFixture"));
        auto* SkyMaterial=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_YardSky.M_YardSky"));
        TInlineComponentArray<UProceduralMeshComponent*> Surfaces(Valley.Get());
        for(auto* Surface:Surfaces){
            auto* Plane=Surface;
            if(Plane&&Plane->GetMaterial(0)&&Plane->GetMaterial(0)->GetName()==TEXT("M_Riffle")){
                if(auto* Flow=Plane->CreateDynamicMaterialInstance(0))Optics.Add(Flow);
            }
            if(SkyMaterial&&Plane&&Plane->GetMaterial(0)&&Plane->GetMaterial(0)->GetName()==TEXT("M_Cirrus"))
                SkyDome=Plane->CreateDynamicMaterialInstance(0,SkyMaterial);
        }
        UE_LOG(LogTemp,Display,TEXT("Yard finishes spool %d precast %d lamp %d sky %d"),int(!!SpoolFinish),int(!!Precast),int(!!Fixture),int(!!SkyDome));
        SetYardLight(0);
        DesignSection=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_CadSection.M_CadSection"));
        DesignGhost=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_CadGhost.M_CadGhost"));
        EquipmentFinish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_EquipmentFinish.M_EquipmentFinish"));
        UE_LOG(LogTemp,Display,TEXT("Equipment finish loaded: %s"),EquipmentFinish?TEXT("yes"):TEXT("fallback"));
    }
    Link=NewObject<UHallLink>(this);
    const bool QA=IsHallQA();
    FString Path=FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir()/(IsPlantYard()?(QA?TEXT("Controls/yard-test.html"):TEXT("Controls/yard.html")):QA?TEXT("Controls/test.html"):TEXT("Controls/index.html")));
    Path.ReplaceInline(TEXT("\\"),TEXT("/"));Path.ReplaceInline(TEXT(" "),TEXT("%20"));
    const FString URL=TEXT("file:///")+Path;
    IWebBrowserModule::Get().GetSingleton();
    Controls=SNew(SWebBrowser).InitialURL(TEXT("about:blank")).ShowControls(false)
        .ShowAddressBar(false).BrowserFrameRate(60).SupportsTransparency(true)
        .BackgroundColor(FColor::Transparent).JSBindingsInMainFrameOnly(true)
        .OnBeforeNavigation_Lambda([URL](const FString& U,const FWebNavigationRequest&){
            return U!=TEXT("about:blank")&&!U.Equals(URL,ESearchCase::IgnoreCase);
        })
        .OnBeforePopup_Lambda([](const FString&,const FString&){return true;})
        .OnConsoleMessage_Lambda([](const FString& Msg,const FString&,int32 Line,EWebBrowserConsoleLogSeverity){
            UE_LOG(LogTemp,Display,TEXT("Hall UI %d - %s"),Line,*Msg.Left(600));
        })
        .OnLoadError_Lambda([](){UE_LOG(LogTemp,Error,TEXT("Cannot load Hall controls"));});
    Controls->BindUObject(TEXT("hall"),Link,true);
    GetWorld()->GetGameViewport()->AddViewportWidgetContent(Controls.ToSharedRef(),10);
    PC->bShowMouseCursor=true;
    PC->SetInputMode(FInputModeUIOnly().SetWidgetToFocus(Controls).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
    Controls->LoadURL(URL);
    UE_LOG(LogTemp,Display,TEXT("Assembly loaded from %s"),*URL);
}
void AHallHUD::EndPlay(const EEndPlayReason::Type Reason){
    if(IsHallQA())FrameStatistics(true);
    EnableAmbience(0.f);
    if(Valley)Valley->Destroy();
    if(IsValid(Floor))Floor->Destroy();
    if(Controls){
        Controls->UnbindUObject(TEXT("hall"),Link,true);
        if(auto* View=GetWorld()->GetGameViewport())View->RemoveViewportWidgetContent(Controls.ToSharedRef());
        Controls.Reset();
    }
    Super::EndPlay(Reason);
}
void UHallLink::Push(const FString& Layer,const FString& Packet){
    if(auto* HUD=Cast<AHallHUD>(GetOuter());IsValid(HUD)&&!HUD->IsActorBeingDestroyed())HUD->Receive(Layer,Packet);
}
// The control layer sends packed transforms, never paths or commands.
// Browser (x,y,z) metres -> Unreal (-z,x,y) centimetres.
void AHallHUD::Receive(const FString& Layer,const FString& Packet){
    // Sixteen MiB has room for 160 detailed machines. Small transform
    // and camera messages never need a large staging buffer.
    if(!Camera||Packet.Len()>(Layer==TEXT("hall")||Layer==TEXT("equipment")||Layer==TEXT("dragset")||Layer==TEXT("station")||Layer==TEXT("rotors")?16777216:4000000))return;
    TArray<uint8> Bytes;
    if((!Packet.IsEmpty()&&!FBase64::Decode(Packet,Bytes))||Bytes.Num()%4)return;
    const float* F=reinterpret_cast<const float*>(Bytes.GetData());
    int32 Num=Bytes.Num()/4;
    for(int i=0;i<Num;i++)if(!FMath::IsFinite(F[i])||FMath::Abs(F[i])>17000000)return;
#if WITH_EDITOR
    // Offscreen sandbox test sessions have a generous watchdog. On normal
    // completion or a test assertion, allow the last capture to flush.
    if(Layer==TEXT("sandboxVerified")&&IsPlantYard()&&IsHallQA()&&
       FParse::Param(FCommandLine::Get(),TEXT("BENCHMARK"))&&FParse::Param(FCommandLine::Get(),TEXT("RenderOffscreen"))){
        FTimerHandle Done;
        GetWorld()->GetTimerManager().SetTimer(Done,FTimerDelegate::CreateLambda([](){
            FPlatformMisc::RequestExit(false);
        }),6.f,false);
        return;
    }
#endif
    if(Layer==TEXT("earth")&&IsPlantYard()){EditYardTerrain(Valley.Get(),F,Num);return;}
    if(Layer==TEXT("designer")&&IsPlantYard()&&Num==6){DesignView(F);return;}
    if(Layer==TEXT("capture")&&IsPlantYard()&&IsHallQA()&&Num==1){
        const int32 Pose=FMath::Clamp(int32(F[0]),1,990);
        FScreenshotRequest::RequestScreenshot(FString::Printf(TEXT("Outdoor%d.png"),Pose),Pose>=41,false);
        return;
    }
    if(Layer==TEXT("ambience")&&Num==1&&IsPlantYard()){EnableAmbience(F[0]);return;}
    if(Layer==TEXT("emitters")&&IsPlantYard()&&Num%7==0&&Num<=7*1500){
        Voices.Reset();if(Num)Voices.Append(F,Num);
        return;
    }
    if(Layer==TEXT("light")&&Num==1&&IsPlantYard()){SetYardLight(FMath::Clamp(int32(F[0]),0,3));return;}
    if(Layer==TEXT("cooling")&&(Num==16||Num==26)&&IsPlantYard()){
        // Layout, origin in yard metres, quarter turns, flow, velocity,
        // duty, weather, six cell speeds, and inspection visibility.
        if(F[0]<0||F[0]>4||F[4]<0||F[4]>3||F[5]<0||F[5]>1000)return;
        SetCoolingInput(0,F,Num);
        if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Cooling FX kind %d flow %.3f velocity %.3f duty %.3f visible %d"),int(F[0]),F[5],F[6],F[7],int(F[15]));
        return;
    }
    if(IsPlantYard()){
        if(Layer==TEXT("breeze")&&Num==2){
            Breeze=FVector(F[0],0,F[1]).GetClampedToMaxSize(25.);
            if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Wind vector %.2f E %.2f S"),Breeze.X,Breeze.Z);
            return;
        }
        if(Layer==TEXT("peerCooling")&&(Num==0||Num==8*26)){
            static const float Empty[26]={};
            for(int j=0;j<8;j++)SetCoolingInput(j+1,Num?F+j*26:Empty,26);
            return;
        }
        if(Layer==TEXT("district")&&Num%12==0){
            Scene(6,F,Num);
            if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("District scenery %d instances, %d batches total"),Num/12,Groups.Num());
            return;
        }
        if(Layer==TEXT("freight")&&Num%12==0){
            for(auto& E:Freight)if(E.IsValid())E->SetWorldLocation(FVector::ZeroVector);
            Freight.Reset();Scene(7,F,Num);
            for(auto& E:Groups)if((E.Key>>32)==7&&E.Value->GetInstanceCount())Freight.Add(E.Value.Get());
            return;
        }
        if(Layer==TEXT("traffic")){StartTraffic(F,Num);return;}
        if(Layer==TEXT("explore")&&Num==1){
            Explore=F[0]>.5f;
            for(auto& E:Groups)if((E.Key>>32)>=6)E.Value->SetVisibility(Explore);
            return;
        }
    }
    if(Layer==TEXT("streams")&&IsPlantYard()){
        Sweep(F,Num,true);
        return;
    }
    if(Layer==TEXT("routes")){
        Sweep(F,Num);
        return;
    }
    if(Layer==TEXT("camera")&&Num==11){
        auto* Lens=Camera->GetCameraComponent();
        if(Valley && Valley->IsHidden()!=(F[10]<.5f))Valley->SetActorHiddenInGame(F[10]<.5f);
        Lens->SetProjectionMode(F[6]>0?ECameraProjectionMode::Perspective:ECameraProjectionMode::Orthographic);
        if(F[6]>0)Lens->SetFieldOfView(FMath::Clamp(F[6],3.f,155.f));else Lens->SetOrthoWidth(-F[6]*100.f);
        Camera->Shift=FVector2D(F[7],F[8]);
        Lens->AspectRatio=F[9];Lens->PostProcessSettings.bOverride_AmbientOcclusionIntensity=true;
        Lens->PostProcessSettings.AmbientOcclusionIntensity=.85f;
        Camera->SetActorLocationAndRotation(FVector(-F[2],F[0],F[1])*100.,FVector(-F[5],F[3],F[4]).Rotation());
        return;
    }
    if(Layer==TEXT("drives") && Num%6==0){
        TSet<int64> Active;
        for(int i=0;i<Num;i+=6){
            const int64 Id=int64(F[i])*16+int64(F[i+1]);
            Active.Add(Id);
            auto& D=Drives.FindOrAdd(Id);
            const double Target=F[i+2]*UE_DOUBLE_PI/30.;
            if(D.Target!=Target){
                D.Reported=false;
                if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Motion target %lld %.2f rpm"),Id,F[i+2]);
            }
            D.Target=Target;
            const double MaxSpeed=FMath::Max(.01,double(F[i+5]))*UE_DOUBLE_PI/30.;
            D.Accel=MaxSpeed/FMath::Max(.05,double(F[i+3]));
            D.Brake=MaxSpeed/FMath::Max(.05,double(F[i+4]));
        }
        for(auto It=Drives.CreateIterator();It;++It)if(!Active.Contains(It.Key()))It.RemoveCurrent();
        return;
    }
    if(Layer==TEXT("rotors") && Num%18==0){
        Moving.Reset();RotorScene.Reset();
        for(int i=0;i<Num;i+=18){
            const float* P=F+i;
            const int Axis=int(P[14]);
            if(!Axis||FMath::Abs(Axis)>3)continue;
            const FVector Direction=(FMath::Abs(Axis)==1?FVector(0,-1,0):FMath::Abs(Axis)==2?FVector(0,0,-1):FVector(1,0,0))*(Axis<0?-1.:1.);
            FQuat Q(P[7],-P[5],-P[6],P[8]);Q.Normalize();
            Moving.Add(FMovingPart{int64(P[12])*16+int64(P[13]),FVector(-P[17],P[15],P[16]),Direction,FTransform(Q,FVector(-P[4],P[2],P[3]))});
            RotorScene.Append(P,12);
        }
        RefreshRotors=true;
        return;
    }
    if(Layer==TEXT("drag")&&Num==3&&IsPlantYard()){
        const FVector Offset(-F[2],F[0],F[1]);
        if(Offset.GetAbsMax()>3600)return;
        for(auto& Pair:Groups)if((Pair.Key>>32)==4&&Pair.Value->GetInstanceCount())
            Pair.Value->SetWorldLocation(Offset*100.);
        return;
    }
    const int32 L=Layer==TEXT("hall")?0:Layer==TEXT("equipment")?1:Layer==TEXT("flow")?2:
        Layer==TEXT("dragset")&&IsPlantYard()?4:Layer==TEXT("station")&&IsPlantYard()?5:-1;
    if(L<0||Num%12)return;
    Scene(L,F,Num);
}
#include "CoolingFX.inl"
#include "Vehicles.inl"

void AHallHUD::Tick(float DeltaSeconds){
    Super::Tick(DeltaSeconds);
    if(Started&&IsHallQA())FrameStatistics();
    const double Dt=FMath::Clamp(double(DeltaSeconds),0.,.15);
    if(CoolingWater)CoolingTick(Dt);
    if(Explore)RoadTick(Dt);
    if(Volume>0.f)FillAudio();
    bool Changed=RefreshRotors;
    for(auto& Pair:Drives){
        auto& D=Pair.Value;
        if(D.Speed==0 && D.Target==0)continue;
        const double Old=D.Speed;
        D.Speed+=FMath::Clamp(D.Target-Old,-D.Brake*Dt,D.Accel*Dt);
        if(FMath::Abs(D.Speed-D.Target)<1.e-8)D.Speed=D.Target;
        D.Angle=FMath::Fmod(D.Angle+.5*(D.Speed+Old)*Dt,2.*UE_DOUBLE_PI);
        Changed=true;
        if(!D.Reported && D.Speed==D.Target){
            D.Reported=true;
            if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Motion settled %lld %.2f rpm angle %.3f"),Pair.Key,D.Speed*30./UE_DOUBLE_PI,D.Angle);
        }
    }
    if(!Changed || !Floor)return;
    RefreshRotors=false;
    for(int32 i=0;i<Moving.Num();++i){
        const auto& M=Moving[i];
        const auto* D=Drives.Find(M.Drive);
        const FQuat Spin(M.Axis,D?D->Angle:0.);
        const FVector V=M.Pivot+Spin.RotateVector(M.Rest.GetLocation()-M.Pivot);
        const FQuat Q=Spin*M.Rest.GetRotation();
        float* Out=RotorScene.GetData()+12*i;
        Out[2]=V.Y;Out[3]=V.Z;Out[4]=-V.X;
        Out[5]=-Q.Y;Out[6]=-Q.Z;Out[7]=Q.X;Out[8]=Q.W;
    }
    Scene(3,RotorScene.GetData(),RotorScene.Num());
}

#include "DesignView.inl"

void AHallHUD::Scene(int32 Layer,const float* F,int32 N){
    const double StartedAt=FPlatformTime::Seconds();
    TArray<FVector> Lamps;
    TMap<int64,TArray<FTransform>> Batches;
    for(int i=0;i<N;i+=12){
        const float* P=F+i;
        int32 Shape=int32(P[0]);
        if(!Shapes.IsValidIndex(Shape)||P[1]<0||P[1]>16777215)continue;
        const int64 Key=(int64(Layer)<<32)|(int64(Shape)<<24)|int64(P[1]);
        FQuat Q(P[7],-P[5],-P[6],P[8]); Q.Normalize();
        FVector Pos(-P[4],P[2],P[3]),Scale(P[11],P[9],P[10]);
        if(Pos.GetAbsMax()>(Layer==6?2450.:2000.)||Scale.GetAbsMax()>(Layer==6?3600.:2000.)||Scale.GetAbsMin()<.00001)continue;
        if(Layer==1&&int32(P[1])==0xfaf2d9&&Lamps.Num()<28)Lamps.Add(Pos*100.);
        Batches.FindOrAdd(Key).Emplace(Q,Pos*100.,Scale);
    }
    for(auto& Pair:Groups)if((Pair.Key>>32)==Layer&&!Batches.Contains(Pair.Key)&&Pair.Value->GetInstanceCount())Pair.Value->ClearInstances();
    for(auto& Pair:Batches){
        const int64 Key=Pair.Key;
        auto& Ptr=Groups.FindOrAdd(Key);
        if(!Ptr){
            if(Groups.Num()>1920){Groups.Remove(Key);continue;}
            Ptr=NewObject<UInstancedStaticMeshComponent>(Floor.Get());
            Floor->AddInstanceComponent(Ptr.Get());Ptr->SetMobility(EComponentMobility::Movable);
            Ptr->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Ptr->SetCanEverAffectNavigation(false);
            Ptr->SetCastShadow(Layer!=2);
            Ptr->SetStaticMesh(Shapes[(Key>>24)&255]);
            // Only the authored swatches on installed machines use the equipment shader.
            bool Building=false;
            float R=.43f, Metal=0.f, Age=0.f;
            if((Layer==0||Layer==1||Layer==3||Layer==4||Layer==5||Layer>=6)&&EquipmentFinish){
                switch(uint32(Key&0xffffff)){
#include "EquipmentFinishes.inl"
#include "ReactorFinishes.inl"
                    default: break;
                }
            }
            const uint32 Tint=uint32(Key&0xffffff);
            UStaticMesh* Foliage=nullptr;
            if(Tint>=0x71bd42&&Tint<=0x71bd44)Foliage=SitePlantMesh(Valley.Get(),int(Tint-0x71bd42));
            if(Foliage)Ptr->SetStaticMesh(Foliage);
            const bool Pavement=(Layer==0||Layer==5||Layer==6)&&Paving&&(Tint==0x515961||Tint==0xb0b4ae||Tint==0x9ca4a4);
            const bool Concrete=Precast&&(Layer==1||Layer==5||Layer>=6)&&(Tint==0x989f9f||Tint==0xa6a9a5||Tint==0xa4a8a8||Tint==0x8c918f);
            const bool Lamp=Fixture&&(Layer==1||Layer==0||Layer==5||Layer>=6)&&(Tint==0xfaf2d9||Tint==0xffefc4||Tint==0xff5222);
            const bool Mirror=FieldMirror&&Tint==0x99c2de;
            const bool Solar=ReceiverPanel&&Tint==0xffeac3;
            auto* M=UMaterialInstanceDynamic::Create(Mirror?FieldMirror.Get():Solar?ReceiverPanel.Get():Lamp?Fixture.Get():Concrete?Precast.Get():Building&&ReactorFinish?ReactorFinish.Get():Pavement?Paving.Get():Age>0.f?EquipmentFinish.Get():Paint.Get(),this);
            M->SetVectorParameterValue(TEXT("Color"),FLinearColor::FromSRGBColor(FColor((Key>>16)&255,(Key>>8)&255,Key&255)));
            M->SetScalarParameterValue(TEXT("Roughness"),R);
            if(Mirror||Solar){
                Optics.Add(M);
                M->SetScalarParameterValue(TEXT("Scene"),float(Mood));
            }
            if(Lamp){
                Lenses.Add(M);
                M->SetScalarParameterValue(TEXT("Power"),Mood==2?5.2f:Mood==1?2.4f:1.1f);
            }
            if(Age>0.f){
                M->SetScalarParameterValue(TEXT("Metallic"),Metal);
                M->SetScalarParameterValue(TEXT("Variation"),Age);
            }
            const bool PeerBasin=Layer==5&&Tint>=0x37c100&&Tint<0x37c108;
            if(((Layer==1&&Tint==0x2d797e)||PeerBasin)&&CoolingWater){
                const int Loop=PeerBasin?1+int(Tint-0x37c100):0;
                M=UMaterialInstanceDynamic::Create(CoolingWater,this);
                WetMaterials.Add(M);
                WaterLoop[Loop].Surfaces.Add(M);WaterLoop[Loop].Changed=true;
            }
            if(Passage&&(Tint==0x70adba||Tint==0x70adbb)){
                M=UMaterialInstanceDynamic::Create(Passage,this);
                M->SetVectorParameterValue(TEXT("Color"),FLinearColor(.32f,.361f,.366f,1.f));
                M->SetScalarParameterValue(TEXT("Plate"),Tint==0x70adbb?1.f:0.f);
            }
            if(!Foliage){
                const bool Target=IsPlantYard()&&(Layer==1||Layer==3||Layer==4||Layer==5);
                if(Target)OriginalMaterials.Add(Key,M);
                Ptr->SetMaterial(0,Target?DesignFinish(Tint,M):M);
            }
            if(Layer>=6)Ptr->SetVisibility(Explore);
            Ptr->RegisterComponent();
        }
        if(Layer==4)Ptr->SetWorldLocation(FVector::ZeroVector);
        if(Ptr->GetInstanceCount()==Pair.Value.Num()){
            Ptr->BatchUpdateInstancesTransforms(0,Pair.Value,true,true,true);
        }else{
            Ptr->ClearInstances();Ptr->AddInstances(Pair.Value,false,true,false);
        }
    }
    if(Layer==1&&SpoolFinish){
        UpdateLamps(Lamps);
        EquipmentMillis+=(FPlatformTime::Seconds()-StartedAt)*1000.;
        ++SceneCalls;
    }
    if(!Started&&Layer==1&&N>0){
        Started=true;
        UE_LOG(LogTemp,Display,TEXT("Hall equipment online: %d instances, %d batches"),N/12,Batches.Num());
        if(IsHallQA()){
            FTimerHandle Timer;
            GetWorld()->GetTimerManager().SetTimer(Timer,FTimerDelegate::CreateLambda([](){
                FScreenshotRequest::RequestScreenshot(IsPlantYard()?TEXT("OutdoorGeometry.png"):TEXT("HallGeometry.png"),false,false);
            }),3.f,false);

        }
    }
}

// Each route uses the exact centerline used by the length and flow calculations.
// Transport the normal frame across bends to avoid twisting at vertical risers.
void AHallHUD::Sweep(const float* Data,int32 Count,bool Trace){
    auto* Mesh=Trace?Streams.Get():Pipework.Get();
    if(!IsValid(Mesh))return;
    if(Trace)Mesh->ClearAllMeshSections();
    struct FTubeBatch {
        TArray<FVector> Points,Normals;
        TArray<int32> Faces;
        TArray<FVector2D> UV,Progress;
        TArray<FColor> Dye;
        TArray<FProcMeshTangent> Tangents;
    };
    TMap<int32,FTubeBatch> Tubes;
    const bool Jacket=!Trace&&IsPlantYard();
    const int32 Header=Trace?6:Jacket?4:3;
    int32 FlowPaths=0;
    if(Count>(Trace?236000:196000))return;
    for(int32 at=0;at+Header<=Count;){
        const int32 Color=int32(Data[at++]),N=int32(Data[at++]);
        const double Radius=Data[at++]*50.;
        const float Skin=Jacket?Data[at++]:0.f;
        if(N<2||N>1024||at+N*3>Count||Radius<=0||Radius>3200||Tubes.Num()>44)return;
        // A trace shares the pipe frame. Additional fields encode its
        // display style, transmitted mass fraction and phase offset.
        const int32 Style=Trace?int32(Data[at++]):0;
        const float Flux=Trace?Data[at++]:0.f;
        const float Seed=Trace?Data[at++]:0.f;
        if(Trace&&(Style<0||Style>4||Color<0||Color>3||Flux<0||Flux>1||Seed<0||Seed>1))return;
        const int32 Sides=Trace&&Style!=0?10:Jacket?(Radius>68?40:24):20;
        const int32 Ring=Sides+1;
        TArray<FVector> Path;
        for(int j=0;j<N;++j,at+=3){
            FVector P(-Data[at+2],Data[at],Data[at+1]);P*=100.;
            if(Path.IsEmpty()||FVector::DistSquared(P,Path.Last())>.01)Path.Add(P);
        }
        if(Path.Num()<2)continue;
        // Draw the diffuse envelope before the brighter tracer cores.
        auto& Batch=Tubes.FindOrAdd(Trace?(Style==4?0:1):Color);
        double Total=0.;
        if(Trace){
            ++FlowPaths;
            for(int J=1;J<Path.Num();++J)Total+=FVector::Dist(Path[J],Path[J-1]);
        }
        FVector U=FVector::RightVector,V=FVector::UpVector,Prior=FVector::ForwardVector;
        double Length=0;
        for(int j=0;j<Path.Num();++j){
            const FVector A=j?(Path[j]-Path[j-1]).GetSafeNormal():FVector::ZeroVector;
            const FVector B=j+1<Path.Num()?(Path[j+1]-Path[j]).GetSafeNormal():FVector::ZeroVector;
            FVector Axis=(A+B).GetSafeNormal();
            if(Axis.IsNearlyZero())Axis=A;
            if(!j)Axis.FindBestAxisVectors(U,V);
            else{
                Length+=FVector::Dist(Path[j],Path[j-1]);
                U=FQuat::FindBetweenNormals(Prior,Axis).RotateVector(U).GetSafeNormal();
            }
            V=FVector::CrossProduct(Axis,U).GetSafeNormal();Prior=Axis;
            const int Base=Batch.Points.Num();
            for(int k=0;k<Ring;k++){
                const double Angle=k*2.0*UE_DOUBLE_PI/Sides;
                const FVector Normal=U*FMath::Cos(Angle)+V*FMath::Sin(Angle);
                Batch.Points.Add(Path[j]+Normal*Radius);
                Batch.Normals.Add(Normal);Batch.Tangents.Emplace(Axis,false);
                Batch.UV.Emplace(Length/100.,double(k)/Sides);
                if(Trace){
                    Batch.Progress.Emplace(Length/Total,Seed);
                    Batch.Dye.Emplace(uint8(Color*25.5+.5),uint8(Style*25.5+.5),uint8(Flux*255.f),255);
                }
                if(Jacket)Batch.Progress.Emplace(Radius*.02,Skin);
                if(j&&k<Sides){
                    int a=Base+k,b=a+1;
                    Batch.Faces.Append({a-Ring,a,b-Ring,b-Ring,a,b});
                }
            }
        }
    }
    if(Trace){
        int32 Index=0;
        for(int32 K=0;K<2;++K)if(auto* B=Tubes.Find(K)){
            Mesh->CreateMeshSection(Index,B->Points,B->Faces,B->Normals,B->UV,B->Progress,{},{},B->Dye,B->Tangents,false);
            Mesh->SetMaterial(Index++,StreamFinish.Get());
        }
        if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Process paths %d"),FlowPaths);
        return;
    }
    Pipework->ClearAllMeshSections();
    DesignPipes.Reset();
    int Section=0;
    for(auto& Pair:Tubes){
        auto& B=Pair.Value;
        const bool Peer=(Pair.Key>=0x37c110&&Pair.Key<0x37c118)||(Pair.Key>=0x37c120&&Pair.Key<0x37c128);
        const int Loop=Peer?1+(Pair.Key&7):0;
        const int C=Peer?(Pair.Key<0x37c120?0x00b59c:0xfa573c):Pair.Key;
        if(B.Points.IsEmpty())continue;
        Pipework->CreateMeshSection(Section,B.Points,B.Faces,B.Normals,B.UV,B.Progress,{},{},{},B.Tangents,false);
        auto& Finish=Finishes.FindOrAdd(Pair.Key);
        if(!Finish){
            const bool Water=CoolingWater&&(C==0x00b59c||C==0xfa573c||C==0xffef94);
            auto* M=UMaterialInstanceDynamic::Create(SpoolFinish?SpoolFinish.Get():Water?CoolingWater.Get():Paint.Get(),this);
            if(SpoolFinish){
                M->SetScalarParameterValue(TEXT("Water"),Water?1.f:0.f);
                M->SetScalarParameterValue(TEXT("Selected"),(C==0xffef94||C==0xffef95)?1.f:0.f);
                M->SetVectorParameterValue(TEXT("Ambient"),YardAmbient(Mood));
            }
            if(Water){
                M->SetScalarParameterValue(TEXT("Pipe"),1.f);
                WetMaterials.Add(M);
                WaterLoop[Loop].Surfaces.Add(M);WaterLoop[Loop].Changed=true;
            }
            M->SetVectorParameterValue(TEXT("Color"),FLinearColor::FromSRGBColor(FColor((C>>16)&255,(C>>8)&255,C&255)));
            Finish=M;
        }
        DesignPipes.Add(Pair.Key);
        Pipework->SetMaterial(Section++,DesignFinish(C,Finish.Get()));
    }
}

namespace {
FString SlotPath(int32 Slot){
    static const TCHAR* Names[]={TEXT("Draft.json"),TEXT("Assemblies.json"),TEXT("Site.json"),TEXT("Trains.json")};
    // The two career generations are independent of sandbox and library files.
    // Index 4 remains the read-only import from the indoor hall.
    if(IsPlantYard()&&(Slot==9||Slot==10)){
        return FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("OutdoorQA"):TEXT("OutdoorDesigns"))/
            (Slot==9?TEXT("Blueprints-A.json"):TEXT("Blueprints-B.json"));
    }
    if(IsPlantYard()&&(Slot==7||Slot==8)){
        return FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("OutdoorQA"):TEXT("OutdoorDesigns"))/
            (Slot==7?TEXT("Commission-A.json"):TEXT("Commission-B.json"));
    }
    if(IsPlantYard()&&(Slot==5||Slot==6)){
        return FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("OutdoorQA"):TEXT("OutdoorDesigns"))/
            (Slot==5?TEXT("Utility-A.json"):TEXT("Utility-B.json"));
    }
    if(Slot<0||Slot>=4)return {};
    if(IsPlantYard())return FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("OutdoorQA"):TEXT("OutdoorDesigns"))/Names[Slot];
    return FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("HallQA"):TEXT("Designs"))/Names[Slot];
}
}
FString UHallLink::ReadSlot(int32 Slot){
    FString S;
    if(Slot==4&&IsPlantYard()){
        const auto Old=FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("HallQA"):TEXT("Designs"))/TEXT("Draft.json");
        FFileHelper::LoadFileToString(S,*Old);
        return S;
    }
    const auto File=SlotPath(Slot);
    if(!File.IsEmpty())FFileHelper::LoadFileToString(S,*File);
    return S;
}
bool UHallLink::WriteSlot(int32 Slot,const FString& Contents){
    const auto File=SlotPath(Slot);
    if(File.IsEmpty()||Contents.Len()>8000000||!(Contents.StartsWith(TEXT("{"))||Contents.StartsWith(TEXT("["))))return false;
    IFileManager& Files=IFileManager::Get();
    Files.MakeDirectory(*FPaths::GetPath(File),true);
    const auto Temp=File+TEXT(".tmp");
    return FFileHelper::SaveStringToFile(Contents,*Temp,FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)&&Files.Move(*File,*Temp,true);
}
FString UHallLink::ExportStates(const FString& Data){
    if(Data.Len()>1000000||!Data.StartsWith(TEXT("State,Location,Pressure_bar_abs,")))return {};
    const auto Dir=FPaths::ProjectSavedDir()/(IsHallQA()?TEXT("HallQA"):TEXT("Exports"));
    IFileManager::Get().MakeDirectory(*Dir,true);
    const FString Name=TEXT("Cycle-")+FDateTime::Now().ToString(TEXT("%Y%m%d-%H%M%S-%s"))+TEXT(".csv");
    return FFileHelper::SaveStringToFile(Data,*(Dir/Name),FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)?Name:FString();
}

FString UHallLink::Survey(){return IsPlantYard()?YardSurvey():FString();}

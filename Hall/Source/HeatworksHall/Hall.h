#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Camera/CameraComponent.h"
#include "YardAudio.h"
#include "Hall.generated.h"

class SWebBrowser;
class UInstancedStaticMeshComponent;
class UMaterialInterface;
class UMaterialInstanceDynamic;
class UProceduralMeshComponent;

UCLASS()
class AHallMode : public AGameModeBase {
    GENERATED_BODY()
public:
    AHallMode();
};

UCLASS()
// PlayerCameraManager bypasses CalcCamera on ACameraActor. Use an actor
// with a camera component so the asymmetric editor viewport is respected.
class AHallCamera : public AActor {
    GENERATED_BODY()
public:
    AHallCamera();
    UCameraComponent* GetCameraComponent() const {return Lens.Get();}
    UPROPERTY() TObjectPtr<UCameraComponent> Lens;
    FVector2D Shift{0,0};
    virtual void CalcCamera(float DT,FMinimalViewInfo& Out) override;
};

UCLASS()
class UHallLink : public UObject {
    GENERATED_BODY()
public:
    UFUNCTION() void Push(const FString& Layer,const FString& Packet);
    UFUNCTION() FString Survey();
    UFUNCTION() FString ReadSlot(int32 Slot);
    UFUNCTION() bool WriteSlot(int32 Slot,const FString& Contents);
    UFUNCTION() FString ExportStates(const FString& Data);
};

UCLASS()
class AHallHUD : public AHUD {
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
    void Receive(const FString& Layer,const FString& Packet);
private:
    UPROPERTY() TObjectPtr<AHallCamera> Camera;
    UPROPERTY() TObjectPtr<AActor> Floor;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Pipework;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Streams;
    UPROPERTY() TObjectPtr<UMaterialInterface> StreamFinish;
    UPROPERTY() TMap<int32,TObjectPtr<UMaterialInterface>> Finishes;
    UPROPERTY() TObjectPtr<UHallLink> Link;
    UPROPERTY() TObjectPtr<UMaterialInterface> Paint;
    UPROPERTY() TObjectPtr<AActor> Valley;
    UPROPERTY() TObjectPtr<UMaterialInterface> ReactorFinish;
    UPROPERTY() TObjectPtr<UMaterialInterface> Paving;
    UPROPERTY() TObjectPtr<UMaterialInterface> EquipmentFinish;
    UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Shapes;
    UPROPERTY() TMap<int64,TObjectPtr<UInstancedStaticMeshComponent>> Groups;
    TSharedPtr<SWebBrowser> Controls;
    UStaticMesh* Turn(const TArray<FVector2D>& Profile,int Sides=48,bool TowerUV=false,double SweepFraction=1.);
    UPROPERTY() TObjectPtr<UMaterialInterface> DesignSection;
    UPROPERTY() TObjectPtr<UMaterialInterface> DesignGhost;
    UPROPERTY() TMap<int64,TObjectPtr<UMaterialInterface>> OriginalMaterials;
    UPROPERTY() TMap<int32,TObjectPtr<UMaterialInstanceDynamic>> DesignMaterials;
    TMap<int32,uint32> DesignStamps;
    TArray<int32> DesignPipes;
    int32 DesignMode=0;
    uint32 DesignRevision=1;
    FLinearColor DesignAxis=FLinearColor(0,0,1,1);
    float DesignOffset=0.f,DesignFade=.15f;
    void DesignView(const float* Data);
    UMaterialInterface* DesignFinish(uint32 Tint,UMaterialInterface* Original);
    void Scene(int32 Layer,const float* Input,int32 N);
    void Sweep(const float* Data,int32 Count,bool Trace=false);
    // A drive can span several machines on a shared shaft. The meshes
    // change with inspection visibility, the speed and phase do not.
    struct FDrive {
        double Angle=0, Speed=0, Target=0, Accel=1, Brake=1;
        bool Reported=false;
    };
    struct FMovingPart {
        int64 Drive;
        FVector Pivot, Axis;
        FTransform Rest;
    };
    TMap<int64,FDrive> Drives;
    TArray<FMovingPart> Moving;
    TArray<float> RotorScene;
    struct FLocalVehicle { int32 Index; FTransform Part; };
    TArray<FLocalVehicle> Fleet;
    TArray<float> TrafficScene;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Freight;
    FVector Breeze=FVector(4.7,0,-1.74);
    double RoadTime=0.;
    bool Explore=false;
    void StartTraffic(const float* Data,int32 Num);
    void RoadTick(double Dt);
    UPROPERTY() TArray<TObjectPtr<UProceduralMeshComponent>> MistLayers;
    UPROPERTY() TObjectPtr<UMaterialInterface> CoolingWater;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> WetMaterials;
    struct FVapor {
        FVector Origin,Velocity,Wind;
        double Age,Life,Size;
        float Density,Seed;
    };
    // The main assembly uses loop zero. Station trials reserve one loop
    // per sibling, never mixing basin, fan or particle state across units.
    struct FWaterLoop {
        TArray<FVapor> Vapor;
        TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Surfaces;
        float Signal[26]={};
        double Emission[112]={};
        double RunFraction=0,Travel=0,LastVelocity=0;
        int32 MistVertices=0;
        bool Changed=false;
    };
    FWaterLoop WaterLoop[9];
    FRandomStream SprayRandom{24681};
    void SetCoolingInput(int32 Slot,const float* Data,int32 Size);
    void LoopTick(int32 Slot,double Dt);
    void CoolingTick(double Dt);
    void InitCooling();
    bool RefreshRotors=false;
    bool Started=false;

    // Yard lighting and native scene profiling.
    UPROPERTY() TObjectPtr<UMaterialInterface> SpoolFinish;
    UPROPERTY() TObjectPtr<UMaterialInterface> Precast;
    UPROPERTY() TObjectPtr<UMaterialInterface> Passage;
    UPROPERTY() TObjectPtr<UMaterialInterface> Fixture;
    UPROPERTY() TObjectPtr<UMaterialInterface> FieldMirror;
    UPROPERTY() TObjectPtr<UMaterialInterface> ReceiverPanel;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Optics;
    UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> SkyDome;
    UPROPERTY() TObjectPtr<class USkyAtmosphereComponent> Atmosphere;
    UPROPERTY() TArray<TObjectPtr<class UDirectionalLightComponent>> KeyLights;
    UPROPERTY() TArray<TObjectPtr<class UPointLightComponent>> LocalLights;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Lenses;
    void SetYardLight(int32 Preset);
    void UpdateLamps(const TArray<FVector>& LampLocations);
    int32 Mood=-1;
    TArray<double> FrameSamples;
    double FrameStamp=0,EquipmentMillis=0;
    int32 SceneCalls=0;
    void FrameStatistics(bool Final=false);
    UPROPERTY() TObjectPtr<class UAudioComponent> PlayerAudio;
    UPROPERTY() TObjectPtr<class USoundWaveProcedural> AudioStream;
    FYardMixer Soundscape;
    TArray<float> Voices;
    float Volume=0;
    void EnableAmbience(float Level);
    void FillAudio();
};

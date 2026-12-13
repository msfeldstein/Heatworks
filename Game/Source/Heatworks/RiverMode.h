#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Station.h"
#include "RiverMode.generated.h"

class ACameraActor;
class UInstancedStaticMeshComponent;

UCLASS()
class ARiverMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ARiverMode();
};

UCLASS()
class ARiverHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
private:
    Heatworks::Station Plant;
    TArray<Heatworks::Station> History;
    UPROPERTY() TObjectPtr<ACameraActor> Rig;
    UPROPERTY() TObjectPtr<AActor> Site;
    UPROPERTY() TMap<int32,TObjectPtr<UInstancedStaticMeshComponent>> Groups;
    float Heading=65, Tilt=41, Distance=19400;
    int Tool=7, First=-1;
    bool Running=false;
    bool TestMenu=false;
    FString Hint;
    void BuildScene();
    void Restore(bool bSave);
    void Store();
    void CameraMove();
    void Interact(int cell);
    void Part(int shape,int tint,FVector pos,FVector scale,FRotator rot=FRotator::ZeroRotator);
};


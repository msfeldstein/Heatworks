#pragma once
class AActor;
class UWorld;
class UMaterialInterface;
AActor* BuildHeatworksValley(UWorld* World, UMaterialInterface* Fallback);

class UStaticMesh;
UStaticMesh* SitePlantMesh(AActor* Owner, int Key);

FString YardSurvey();
void EditYardTerrain(AActor* Owner,const float* Cuts,int Count);

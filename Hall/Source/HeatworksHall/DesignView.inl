// Section and ghost rendering are view overrides. Preserve the original
// instances (including active water, lamps, metal and concrete materials).
UMaterialInterface* AHallHUD::DesignFinish(uint32 Tint,UMaterialInterface* Original){
    if(!DesignMode||!DesignSection||!DesignGhost)return Original;
    const int32 Key=int32(Tint&0xffffff)|(DesignMode<<24);
    auto& Slot=DesignMaterials.FindOrAdd(Key);
    if(!Slot){
        Slot=UMaterialInstanceDynamic::Create(DesignMode==1?DesignSection.Get():DesignGhost.Get(),this);
        if(!Slot)return Original;
        const FLinearColor C=FLinearColor::FromSRGBColor(FColor((Tint>>16)&255,(Tint>>8)&255,Tint&255));
        Slot->SetVectorParameterValue(TEXT("Color"),C);
    }
    if(DesignStamps.FindRef(Key)!=DesignRevision){
        Slot->SetVectorParameterValue(TEXT("Axis"),DesignAxis);
        Slot->SetScalarParameterValue(TEXT("Origin"),DesignOffset);
        Slot->SetScalarParameterValue(TEXT("Fade"),DesignFade);
        DesignStamps.Add(Key,DesignRevision);
    }
    return Slot.Get();
}
void AHallHUD::DesignView(const float* F){
    int32 Mode=FMath::Clamp(int32(F[0]),0,2);
    const FVector N(-F[3],F[1],F[2]);
    if(Mode&&(!DesignSection||!DesignGhost||!FMath::IsNearlyEqual(N.SizeSquared(),1.,.001)))return;
    DesignMode=Mode;
    DesignAxis=FLinearColor(N.X,N.Y,N.Z,1.f);
    DesignOffset=FMath::Clamp(F[4],-5000.f,5000.f);
    DesignFade=FMath::Clamp(F[5],.01f,.8f);
    ++DesignRevision;
    for(const auto& Pair:OriginalMaterials){
        auto* Entry=Groups.Find(Pair.Key);
        if(!Entry||!Entry->Get())continue;
        UMaterialInterface* Mat=DesignFinish(uint32(Pair.Key),Pair.Value.Get());
        if((*Entry)->GetMaterial(0)!=Mat)(*Entry)->SetMaterial(0,Mat);
    }
    for(int32 i=0;Pipework&&i<DesignPipes.Num();++i){
        auto* Entry=Finishes.Find(DesignPipes[i]);
        if(Entry)Pipework->SetMaterial(i,DesignFinish(DesignPipes[i],Entry->Get()));
    }
    if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Designer view %d groups %d pipes %d origin %.3f"),Mode,OriginalMaterials.Num(),DesignPipes.Num(),DesignOffset);
}

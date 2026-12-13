// Outdoor Works. Lighting is a presentation control; the thermal model's
// design weather is deliberately independent of the direction of the sun.
static FLinearColor YardAmbient(int32 Mood){
    switch(Mood){
        case 1:return FLinearColor(1.08f,.70f,.53f);
        case 2:return FLinearColor(.13f,.18f,.30f);
        case 3:return FLinearColor(.83f,.94f,1.f);
        default:return FLinearColor::White;
    }
}
void AHallHUD::SetYardLight(int32 Preset){
    if(Mood==Preset||KeyLights.Num()!=3)return;
    Mood=Preset;
    const bool Eve=Mood==1,Night=Mood==2,Cloud=Mood==3;
    const FRotator Key(Eve?-14:Night?-39:Cloud?-66:-48,Eve?135:Night?52:Cloud?-21:36,0);
    auto Aim=[&](int I,const FRotator& Rot,float Lux,const FColor& Color){
        auto* L=KeyLights[I].Get();
        L->SetLightColor(FLinearColor::FromSRGBColor(Color));
        L->SetIntensity(Lux);
        L->GetOwner()->SetActorRotation(Rot);
    };
    Aim(0,Key,Eve?4.55f:Night?.78f:Cloud?1.72f:3.47f,
        Eve?FColor(255,186,117):Night?FColor(151,184,249):Cloud?FColor(226,236,255):FColor(255,240,215));
    Aim(1,FRotator(-34,Key.Yaw-171.,0),Night?.35f:Eve?1.3f:Cloud?2.33f:1.69f,
        Night?FColor(131,169,222):FColor(193,222,255));
    Aim(2,FRotator(33,Key.Yaw-80.,0),Night?.12f:Eve?.47f:Cloud?1.13f:.70f,
        Eve?FColor(253,214,171):FColor(184,206,223));
    if(SkyDome){
        const FVector Sun=-Key.Vector();
        SkyDome->SetVectorParameterValue(TEXT("SunDirection"),FLinearColor(Sun.X,Sun.Y,Sun.Z,1));
        SkyDome->SetVectorParameterValue(TEXT("Zenith"),Night?FLinearColor(.045f,.066f,.16f):
             Eve?FLinearColor(.81f,.55f,.55f):Cloud?FLinearColor(.82f,.90f,.97f):FLinearColor(.84f,.91f,1.02f));
        SkyDome->SetVectorParameterValue(TEXT("Horizon"),Night?FLinearColor(.045f,.064f,.11f):
             Eve?FLinearColor(1.17f,.55f,.18f):Cloud?FLinearColor(.68f,.72f,.77f):FLinearColor(.19f,.24f,.32f));
        SkyDome->SetScalarParameterValue(TEXT("Scene"),float(Mood));
    }
    if(Atmosphere)Atmosphere->SetSkyLuminanceFactor(YardAmbient(Mood)*(Night?.68f:Eve?1.82f:3.08f));
    if(Valley)if(auto* Fog=Valley->FindComponentByClass<UExponentialHeightFogComponent>()){
        Fog->SetFogDensity(Cloud?.00346f:Eve?.00244f:.00158f);
        Fog->SetStartDistance(Cloud?37900.f:Eve?70200.f:93600.f);
        Fog->SetFogInscatteringColor(Night?FLinearColor(.012f,.026f,.057f):Eve?FLinearColor(.32f,.208f,.156f):
            Cloud?FLinearColor(.37f,.46f,.58f):FLinearColor(.24f,.37f,.52f));
        Fog->SetDirectionalInscatteringColor(Eve?FLinearColor(.5f,.20f,.068f):FLinearColor(.07f,.065f,.048f));
    }
    for(auto& M:Optics){
        const FVector Sun=-Key.Vector();
        M->SetScalarParameterValue(TEXT("Scene"),float(Mood));
        M->SetVectorParameterValue(TEXT("SunDirection"),FLinearColor(Sun.X,Sun.Y,Sun.Z,1));
    }
    for(auto& M:Lenses)M->SetScalarParameterValue(TEXT("Power"),Night?5.2f:Eve?2.4f:1.1f);
    for(auto& Pair:Finishes)if(auto* M=Cast<UMaterialInstanceDynamic>(Pair.Value.Get()))
        M->SetVectorParameterValue(TEXT("Ambient"),YardAmbient(Mood));
    for(auto& Lamp:LocalLights)Lamp->SetIntensity(Night?2.7f:Eve?.86f:0.f);
    if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Yard light %d (%d local lights)"),Mood,LocalLights.Num());
}
void AHallHUD::UpdateLamps(const TArray<FVector>& Points){
    while(LocalLights.Num()<Points.Num()){
        auto* Lamp=NewObject<UPointLightComponent>(Floor.Get());
        Floor->AddInstanceComponent(Lamp);
        Lamp->SetMobility(EComponentMobility::Movable);
        Lamp->SetCastShadows(false);
        // Soft, bounded work-area fill under the deck and along the gangway.
        Lamp->SetUseInverseSquaredFalloff(false);
        Lamp->SetLightFalloffExponent(3.2f);
        Lamp->SetAttenuationRadius(1660);
        Lamp->SetLightColor(FLinearColor(1,.728f,.46f));
        Lamp->SetSourceRadius(37);
        Lamp->SetSourceLength(80);
        Lamp->SetIntensity(Mood==2?2.7f:Mood==1?.86f:0.f);
        Lamp->RegisterComponent();
        LocalLights.Add(Lamp);
    }
    for(int32 I=0;I<LocalLights.Num();++I){
        auto* Lamp=LocalLights[I].Get();
        if(Points.IsValidIndex(I))Lamp->SetWorldLocation(Points[I]+FVector(0,0,-66.));
        Lamp->SetVisibility(Points.IsValidIndex(I));
    }
}
void AHallHUD::FrameStatistics(bool Final){
    // -BENCHMARK fixes the engine's delta time. Use the platform clock so
    // telemetry captures real frame delivery, stalls and scene upload cost.
    const double Now=FPlatformTime::Seconds();
    if(FrameStamp>0&&!Final)FrameSamples.Add((Now-FrameStamp)*1000.);
    FrameStamp=Now;
    if(FrameSamples.Num()<480&&(!Final||FrameSamples.Num()<30))return;
    FrameSamples.Sort();
    double Total=0.;
    for(double D:FrameSamples)Total+=D;
    const int32 N=FrameSamples.Num();
    UE_LOG(LogTemp,Display,TEXT("Yard frames %d wall fps %.1f median %.2f p95 %.2f max %.2f ms, %d uploads %.2f ms mean, light %d"),
        N,1000.*N/FMath::Max(1.,Total),FrameSamples[N/2],FrameSamples[(N*95)/100],FrameSamples.Last(),
        SceneCalls,EquipmentMillis/FMath::Max(1,SceneCalls),Mood);
    FrameSamples.Reset();SceneCalls=0;EquipmentMillis=0;
}

// Stereo field, aligned to camera right in native coordinates. The visual
// rotors use demonstration RPM; the sound bed follows their speed fraction.
void AHallHUD::EnableAmbience(float Level){
    Volume=FMath::Clamp(Level,0.f,1.f);
    if(Volume<=0){
        if(PlayerAudio)PlayerAudio->Stop();
        if(AudioStream)AudioStream->ResetAudio();
        Soundscape=FYardMixer{};
        return;
    }
    if(!AudioStream){
        AudioStream=NewObject<USoundWaveProcedural>(this);
        AudioStream->SetSampleRate(FYardMixer::Rate);
        AudioStream->NumChannels=2;
        AudioStream->Duration=INDEFINITELY_LOOPING_DURATION;
        PlayerAudio=NewObject<UAudioComponent>(Floor.Get());
        Floor->AddInstanceComponent(PlayerAudio);
        PlayerAudio->bAutoActivate=false;
        PlayerAudio->bAutoDestroy=false;
        PlayerAudio->bAllowSpatialization=false;
        PlayerAudio->bIsUISound=true;
        PlayerAudio->SetSound(AudioStream);
        PlayerAudio->RegisterComponent();
    }
    FillAudio();
    if(!PlayerAudio->IsPlaying())PlayerAudio->Play();
    if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Yard mixer initiated %.2f, %d emitters"),Volume,Voices.Num()/7);
}
void AHallHUD::FillAudio(){
    if(!AudioStream||Volume<=0||!Camera)return;
    const int32 Needed=(FYardMixer::Rate*13/100)-AudioStream->GetAvailableAudioByteCount()/4;
    if(Needed<256)return;
    const FVector Eye=Camera->GetActorLocation()*.01;
    const FVector Right=Camera->GetActorRightVector();
    auto& T=Soundscape.Targets;
    const float Base=Volume*.64f;
    T[0]={Base*.25f,Base*.26f,1.f};
    for(int K=1;K<FYardMixer::Count;++K)T[K]={0,0,.04f};
    for(int I=0;I+7<=Voices.Num();I+=7){
        const float* F=&Voices[I];
        const int K=int(F[0]);
        if(K<1||K>=FYardMixer::Count)continue;
        const FVector P(-F[3],F[1],F[2]);
        const auto Dir=P-Eye;
        const float Distance=float(Dir.Size());
        const float Radius=K==1?17.f:K==2?8.f:K==3?22.f:12.f;
        const float Pan=.86f*float(FVector::DotProduct(Dir.GetSafeNormal(),Right));
        const int64 Key=int64(F[4])*16LL+int64(F[5]);
        const auto* Drive=Drives.Find(Key);
        const float Speed=Drive?float(Drive->Speed/(Drive->Accel*(K==1?5.8:K==2?1.65:3.4)+.0001)):F[6];
        const float Strength=Base*FMath::Min(1.15f,FMath::Abs(Speed))/(1.f+FMath::Square(Distance/Radius));
        T[K].Left+=Strength*FMath::Sqrt(1.f-Pan);
        T[K].Right+=Strength*FMath::Sqrt(1.f+Pan);
        T[K].RateRatio=FMath::Max(T[K].RateRatio,FMath::Min(1.42f,FMath::Abs(Speed)));
    }
    for(int K=1;K<FYardMixer::Count;++K){
        auto& Mix=T[K];
        const float Limit=FMath::Max(1.f,FMath::Max(Mix.Left,Mix.Right)/Base);
        Mix.Left/=Limit;Mix.Right/=Limit;
    }
    TArray<int16> Block;
    Block.SetNumUninitialized(Needed*2);
    Soundscape.Render(Block.GetData(),Needed);
    AudioStream->QueueAudio(reinterpret_cast<const uint8*>(Block.GetData()),Needed*4);
}

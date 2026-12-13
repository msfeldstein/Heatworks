// Local sandbox atmosphere. Traffic is cosmetic. Never draw power, spend
// player money, advance a scenario clock or mark a design as modified.
static double MainRoadGrade(double X){
    auto Rise=[](double t){t=FMath::Clamp(t,0.,1.);return t*t*(3.-2.*t);};
    return 12.*Rise((X+148.)/396.)+23.*Rise((X-986.)/474.);
}
void AHallHUD::StartTraffic(const float* F,int32 Num){
    Fleet.Reset();TrafficScene.Reset();
    if(Num%13||Num>13*4600)return;
    for(int i=0;i<Num;i+=13){
        const float* P=F+i;
        const int32 Lane=int32(P[12]);
        if(FMath::Abs(Lane)>32||!Lane)continue;
        FQuat Q(P[7],-P[5],-P[6],P[8]);Q.Normalize();
        Fleet.Add(FLocalVehicle{Lane,FTransform(Q,FVector(-P[4],P[2],P[3]))});
        TrafficScene.Append(P,12);
    }
    if(IsHallQA())UE_LOG(LogTemp,Display,TEXT("Set local traffic %d components"),Fleet.Num());
}
void AHallHUD::RoadTick(double Dt){
    if(!Explore||!Valley||Valley->IsHidden())return;
    // A yard transfer makes a slow out-and-back run with a dwell at each
    // terminal. All cars share the same offset, preserving their couplings.
    RoadTime+=Dt;
    const double Half=225.;
    auto Rail=[](double T){
        const double t=FMath::Clamp(T-12.,0.,200.);
        if(t<20.)return t*t/40.;
        if(t<180.)return t-10.;
        return 180.-FMath::Square(200.-t)/40.;
    };
    const double Stage=FMath::Fmod(RoadTime+114.,2.*Half);
    const double Distance=Rail(FMath::Min(Stage,2.*Half-Stage));
    const double TrainX=-1805.+Distance*(1828./180.);
    const FVector Offset(-66800.,100.*TrainX,0.);
    for(auto& Car:Freight)if(Car.IsValid())Car->SetWorldLocation(Offset);
    if(Fleet.IsEmpty())return;
    // Constant headway within each lane. Keep out-of-view vehicles cheap.
    const FVector Eye=Camera->GetActorLocation()*.01;
    FTransform Base[65];
    bool Calculated[65]={};
    for(int32 i=0;i<Fleet.Num();i++){
        const auto& V=Fleet[i];
        const int Slot=V.Index+32;
        if(!Calculated[Slot]){
            Calculated[Slot]=true;
            const double Direction=V.Index<0?-1.:1.;
            const int Ordinal=FMath::Abs(V.Index)-1;
            const double D=FMath::Fmod(17.4*RoadTime+Ordinal*288.+(Direction<0?1626.:2294.)+43.*FMath::Sin(Ordinal*19.26),3456.);
            const double X=-157.+Direction*(D-1728.);
            const double Road=MainRoadGrade(X)+.018;
            const double Pitch=FMath::Atan(.25*(MainRoadGrade(X+2.)-MainRoadGrade(X-2.)));
            const FQuat Slope(FVector::XAxisVector,Pitch);
            Base[Slot]=FTransform(Slope,FVector(-777.-Direction*2.063,X,Road));
        }
        const auto& Parent=Base[Slot];
        const auto P=Parent.TransformPosition(V.Part.GetLocation());
        const auto Q=Parent.GetRotation()*V.Part.GetRotation();
        float* Out=TrafficScene.GetData()+12*i;
        Out[2]=P.Y;Out[3]=P.Z;Out[4]=-P.X;
        Out[5]=-Q.Y;Out[6]=-Q.Z;Out[7]=Q.X;Out[8]=Q.W;
    }
    if(Eye.X>-2420.&&Eye.X<702.)Scene(8,TrafficScene.GetData(),TrafficScene.Num());
}

// Outdoor cooling runs on the game clock. All simulation positions below are
// in yard metres until the final conversion to Unreal centimetres.
void AHallHUD::InitCooling(){
    CoolingWater=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_CoolingWater.M_CoolingWater"));
    auto* Mist=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_Drift.M_Drift"));
    if(!Mist)Mist=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Heatworks/M_CoolingMist.M_CoolingMist"));
    if(!Mist||!CoolingWater){
        UE_LOG(LogTemp,Error,TEXT("Missing cooling materials"));return;
    }
    MistLayers.SetNum(9);
    auto& MistMesh=MistLayers[0];
    MistMesh=NewObject<UProceduralMeshComponent>(Floor.Get());
    Floor->AddInstanceComponent(MistMesh.Get());
    MistMesh->SetCastShadow(false);
    MistMesh->SetCanEverAffectNavigation(false);
    MistMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    auto* Lighted=UMaterialInstanceDynamic::Create(Mist,this);
    Optics.Add(Lighted);
    MistMesh->SetMaterial(0,Lighted);
    MistMesh->RegisterComponent();
    UE_LOG(LogTemp,Display,TEXT("Cooling water and mist online"));
}

void AHallHUD::SetCoolingInput(int32 Slot,const float* F,int32 Num){
    if(Slot<0||Slot>=9||(Num!=16&&Num!=26))return;
    auto& L=WaterLoop[Slot];
    bool Geometry=L.Signal[16]!=(Num==26?F[16]:0.f)||L.Signal[17]!=(Num==26?F[17]:0.f);
    for(int j=0;j<=4;++j)Geometry|=(L.Signal[j]!=F[j]);
    if(Geometry){
        L.Vapor.Reset();FMemory::Memzero(L.Emission);
        L.RunFraction=L.Travel=L.LastVelocity=0.;
    }
    FMemory::Memzero(L.Signal);FMemory::Memcpy(L.Signal,F,sizeof(float)*Num);L.Changed=true;
    if(IsHallQA()&&Slot&&F[0]>0)UE_LOG(LogTemp,Display,TEXT("Station cooling %d kind %d flow %.3f duty %.3f"),Slot,int(F[0]),F[5],F[7]);
}
void AHallHUD::CoolingTick(double Dt){
    if(!MistLayers.Num()||!MistLayers[0])return;
    for(int Slot=0;Slot<=8;Slot++)LoopTick(Slot,Dt);
}
void AHallHUD::LoopTick(int32 Slot,double Dt){
    auto& L=WaterLoop[Slot];
    auto& MistMesh=MistLayers[Slot];
    auto& Cooling=L.Signal;
    auto& Vapor=L.Vapor;auto& Emission=L.Emission;
    auto& RunFraction=L.RunFraction;auto& Travel=L.Travel;
    auto& LastVelocity=L.LastVelocity;
    auto& WaterChanged=L.Changed;auto& MistVertices=L.MistVertices;
    const int32 Kind=int32(Cooling[0]);
    const bool Flow=Kind>0&&Cooling[5]>.0001f;
    if(!Flow&&!WaterChanged&&RunFraction<=0&&Vapor.IsEmpty()&&!MistVertices)return;
    if(!MistMesh&&Flow){
        MistMesh=NewObject<UProceduralMeshComponent>(Floor.Get());
        Floor->AddInstanceComponent(MistMesh.Get());
        MistMesh->SetMobility(EComponentMobility::Movable);
        MistMesh->SetCastShadow(false);
        MistMesh->SetCanEverAffectNavigation(false);
        MistMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        MistMesh->SetMaterial(0,MistLayers[0]->GetMaterial(0));
        MistMesh->RegisterComponent();
    }
    const bool Natural=Kind==1, Hybrid=Kind==3, Visible=Cooling[15]>.5f;
    const bool Field=Kind==2&&Cooling[16]>=1;
    const int32 Width=Field?FMath::Clamp(int32(Cooling[16]),1,14):6;
    const int32 Rows=Field?FMath::Clamp(int32(Cooling[17]),1,8):1;
    const auto Fan=[&](int32 I){const int32 Col=I%Width;return Cooling[(Col>=6?12:9)+Col];};
    const auto CellX=[&](int32 I){return ((I%Width)-.5*(Width-1))*16.12+(Field?3.5:0.);};
    const auto CellZ=[&](int32 I){return ((I/Width)-.5*(Rows-1))*24.5;};
    const double Prev=RunFraction;
    RunFraction=FMath::Clamp(Prev+(Flow?Dt/1.65:-Dt/2.8),0.,1.);
    if(Flow)LastVelocity=FMath::Clamp(double(Cooling[6]),.04,18.);
    Travel+=LastVelocity*RunFraction*Dt;
    const double Theta=Cooling[4]*UE_DOUBLE_PI*.5;
    const double C=FMath::Cos(Theta),S=FMath::Sin(Theta);
    const FVector Origin(Cooling[1],Cooling[2],Cooling[3]);
    const auto Position=[&](double X,double Y,double Z){return Origin+FVector(C*X-S*Z,Y,S*X+C*Z);};
    const auto World=[](const FVector& P){return FVector(-P.Z,P.X,P.Y)*100.;};
    if(WaterChanged||Prev>0||Flow){
        for(const auto& Weak:L.Surfaces){
            auto* M=Weak.Get();if(!M)continue;
            if(WaterChanged){
                M->SetVectorParameterValue(TEXT("Origin"),FLinearColor(Origin.X,Origin.Z,0,1));
                M->SetVectorParameterValue(TEXT("Axis"),FLinearColor(C,S,Kind,1));
            }
            M->SetScalarParameterValue(TEXT("Active"),RunFraction);
            M->SetScalarParameterValue(TEXT("Phase"),Travel);
        }
    }
    WaterChanged=false;
    if(!MistMesh)return;
    const FVector Eye=Camera->GetActorLocation();
    const double Duty=FMath::Clamp(double(Cooling[7]),0.,1.);
    const double Weather=Cooling[8]==1?1.34:Cooling[8]==2?.62:1.;
    const double Airmass=FMath::Clamp(Breeze.Size()/5.,.04,3.);
    // Emit at the physical throat of each operating cell. Existing parcels
    // continue drifting after a fan is isolated or the loop shuts down.
    if(Flow&&Kind<=3&&Duty>0){
        for(int32 I=0;I<(Natural?1:Width*Rows);++I){
            const double Speed=Natural?FMath::Sqrt(Duty):FMath::Clamp(double(Fan(I)),0.,1.);
            if(Speed<=0)continue;
            Emission[I]+=Dt*(Natural?6.8:3.2)*(.55+.45*Speed);
            while(Emission[I]>=1.){
                Emission[I]-=1.;
                const double A=SprayRandom.FRand()*2.*UE_DOUBLE_PI;
                const double R=FMath::Sqrt(double(SprayRandom.FRand()))*(Natural?19.:3.4);
                const double X=(Natural?0.:CellX(I))+R*FMath::Cos(A);
                const double Z=CellZ(I)+R*FMath::Sin(A);
                const double H=Natural?115.1:Hybrid?16.7:Field?12.05:15.25;
                const double Rise=(Natural?7.7:Hybrid?3.1:4.65)*(.64+.36*Speed)*SprayRandom.FRandRange(.85f,1.13f);
                const double Gust=SprayRandom.FRandRange(.87f,1.13f);
                FVapor V;
                V.Origin=Position(X,H,Z);
                V.Velocity=FVector(SprayRandom.FRandRange(-.64f,.64f),Rise,SprayRandom.FRandRange(-.72f,.72f));
                V.Wind=Breeze*Gust;
                V.Wind.X+=.39*FMath::Sin(RoadTime*.544+Origin.X*.1);
                V.Wind.Z+=.52*FMath::Sin(RoadTime*.271+Origin.Z*.1);
                V.Age=0.;
                V.Life=(Natural?18.5:Hybrid?5.3:7.4)*Weather*SprayRandom.FRandRange(.81f,1.14f)/(.88+.113*Airmass);
                V.Size=(Natural?12.3:3.25)*SprayRandom.FRandRange(.82f,1.26f);
                V.Density=FMath::Min(.83,Weather*(Hybrid?.29:.57)*(.37+.58*Duty)*(.36+.64*RunFraction));
                V.Seed=SprayRandom.FRand();
                Vapor.Add(V);
            }
        }
    }
    struct FBillow {FVector P;double Depth,Radius;float Alpha,Seed;};
    TArray<FBillow> Clouds;
    const FVector Forward=Camera->GetActorForwardVector();
    for(int32 I=Vapor.Num()-1;I>=0;--I){
        auto& V=Vapor[I];
        V.Age+=Dt;
        if(V.Age>=V.Life){Vapor.RemoveAtSwap(I);continue;}
        if(!Visible)continue;
        const double T=V.Age/V.Life;
        const double Eddy=V.Size*T*.664;
        const FVector Swirl(FMath::Sin(V.Age*.72+V.Seed*8.),0,FMath::Cos(V.Age*.59+V.Seed*6.));
        const FVector P=World(V.Origin+V.Velocity*(V.Age*(1.-.31*T))+V.Wind*(V.Age*(.39+.71*T))+Swirl*Eddy);
        const double Radius=V.Size*100.*(.84+2.12*T);
        const double Depth=FVector::DotProduct(P-Eye,Forward);
        if(Depth<=0)continue;
        const float Alpha=V.Density*FMath::Min(1.,V.Age*3.7)*FMath::Square(1.-T*T*.96)*FMath::Min(1.,Depth/(.95*Radius));
        if(Alpha>.004f)Clouds.Add(FBillow{P,Depth,Radius,Alpha,V.Seed});
    }
    Clouds.Sort([](const FBillow& A,const FBillow& B){return A.Depth>B.Depth;});
    TArray<FVector> Points;
    TArray<FColor> Colors;
    TArray<FVector2D> UV;
    const auto Quad=[&](const FVector& A,const FVector& B,const FVector& D,const FVector& E,
                         double Width,float Alpha,float Seed,bool Rain){
        Points.Append({A,B,D,E});
        UV.Append({{0,0},{Width,0},{Width,1},{0,1}});
        const FColor Col(uint8(255*Alpha),uint8(255*Seed),Rain?255:0,255);
        for(int J=0;J<4;++J)Colors.Add(Col);
    };
    if(Visible&&Kind>=1&&Kind<=3&&RunFraction>0){
        // A curtain beneath the packing. Use continuous metre coordinates
        // around the circular basin and individual bays along the louvers.
        const float Opacity=RunFraction*(.42+.55*FMath::Sqrt(Duty));
        if(Natural){
            const auto Rim=[&](int J,double Height,double R){
                const double A=J*UE_DOUBLE_PI/48.;
                return World(Position(R*FMath::Cos(A),Height,R*FMath::Sin(A)));
            };
            for(int J=0;J<96;++J)
                Quad(Rim(J,1.23,33.27),Rim(J+1,1.23,33.27),Rim(J+1,4.32,33.18),Rim(J,4.32,33.18),2.18,Opacity,J/96.f,true);
        }else{
            for(int I=0;I<Width*Rows;++I){
                const double X=CellX(I);
                if(Fan(I)<=0)continue;
                for(int Side:{-1,1}){
                    const double Z=CellZ(I)+Side*6.25;
                    Quad(World(Position(X-7.92,1.79,Z)),World(Position(X+7.92,1.79,Z)),
                         World(Position(X+7.92,4.28,Z)),World(Position(X-7.92,4.28,Z)),15.84,Opacity,float(I%Width)/Width,true);
                }
            }
        }
    }
    for(const auto& B:Clouds){
        const FVector Right=Camera->GetActorRightVector()*B.Radius,Up=Camera->GetActorUpVector()*B.Radius;
        Quad(B.P-Right+Up,B.P+Right+Up,B.P+Right-Up,B.P-Right-Up,1.,B.Alpha,B.Seed,false);
    }
    if(Points.IsEmpty()){
        if(MistVertices)MistMesh->ClearAllMeshSections();
    }else if(MistVertices==Points.Num()){
        MistMesh->UpdateMeshSection(0,Points,{},UV,{},{},{},Colors,{});
    }else{
        TArray<int32> Faces;
        for(int J=0;J<Points.Num();J+=4)Faces.Append({J,J+1,J+2,J,J+2,J+3});
        MistMesh->CreateMeshSection(0,Points,Faces,{},UV,{},{},{},Colors,{},false);
    }
    MistVertices=Points.Num();
}

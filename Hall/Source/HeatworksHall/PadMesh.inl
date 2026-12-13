// Remesh only the buildable pad. All boundaries are in yard metres.
// Site quads end exactly on excavation edges, including narrow trenches.
// The static survey still provides the undisturbed soil datum.
static void PadMesh(UProceduralMeshComponent* Mesh,const float* Cuts,int Count){
    struct FHollow {double West,North,East,South;};
    TArray<FHollow> Bounds;
    TArray<double> Xs,Zs;
    for(int X=-1500;X<=300;X+=12)Xs.Add(X);
    for(int Z=-600;Z<=600;Z+=12)Zs.Add(Z);
    for(int I=0;I+3<Count;I+=4){
        const double W=Cuts[I],N=Cuts[I+1],E=Cuts[I+2],S=Cuts[I+3];
        if(W< -1500.||N< -600.||E>300.||S>600.||E-W<.05||S-N<.05)continue;
        Bounds.Add(FHollow{W,N,E,S});
        Xs.AddUnique(W);Xs.AddUnique(E);Zs.AddUnique(N);Zs.AddUnique(S);
    }
    Xs.Sort();Zs.Sort();
    TArray<FVector> V,N;
    TArray<FColor> Colors;
    TArray<int32> Indices;
    const int Width=Xs.Num(),Size=Width*Zs.Num();
    V.Reserve(Size);N.Init(FVector::UpVector,Size);Colors.Reserve(Size);Indices.Reserve(6*Size);
    for(int j=0;j<Zs.Num();++j){
        const double Z=Zs[j];
        TArray<FHollow> Row;
        if(j>0){
            const double MidZ=.5*(Z+Zs[j-1]);
            for(const FHollow& B:Bounds)if(MidZ>B.North&&MidZ<B.South)Row.Add(B);
        }
        for(int i=0;i<Width;++i){
            const double X=Xs[i];
            const int K=V.Add(Site(X,Z,-.073));
            Colors.Add(Vegetation(X,Z,-.073).ToFColor(false));
            if(!i||!j)continue;
            const double MidX=(X+Xs[i-1])*.5;
            if(Row.ContainsByPredicate([MidX](const FHollow& B){return MidX>B.West&&MidX<B.East;}))continue;
            Indices.Append({K-Width-1,K-1,K-Width,K-Width,K-1,K});
        }
    }
    Mesh->CreateMeshSection(0,V,Indices,N,{},{},{},{},Colors,{},false);
    UE_LOG(LogTemp,Display,TEXT("Civil terrain %d openings, %d faces"),Bounds.Num(),Indices.Num()/3);
}

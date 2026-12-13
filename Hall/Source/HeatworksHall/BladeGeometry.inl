// Blade sections generated in the local radial frame. X is circumferential,
// Y is axial and Z follows the span. Every instance scales a shared mesh.
static UStaticMesh* YardFoil(UObject* Owner,UMaterialInterface* Surface,double Twist){
    constexpr int32 Slices=7,Contour=24;
    FMeshDescription Desc;
    FStaticMeshAttributes Attr(Desc);Attr.Register();
    FMeshDescriptionBuilder B;B.SetMeshDescription(&Desc);B.SetNumUVLayers(1);
    const FPolygonGroupID Group=B.AppendPolygonGroup(TEXT("Paint"));
    auto Profile=[Twist](double a,double s){
        const double u=.5*(1.-FMath::Cos(a));
        const double chord=(1.-.31*s);
        const double side=.135*FMath::Sin(UE_DOUBLE_PI*u)+.088*FMath::Sin(a)*(1.-.70*u);
        const double y=(u-.48)*chord;
        const double x=side*chord;
        const double t=Twist*(s-.38)*UE_DOUBLE_PI/180.;
        return FVector(x*FMath::Cos(t)-y*FMath::Sin(t)+.055*s*s,
            x*FMath::Sin(t)+y*FMath::Cos(t)+.048*s*s,s-.5);
    };
    auto Vertex=[&](FVector P,FVector N,FVector T,double u,double v){
        FVertexInstanceID Index=B.AppendInstance(B.AppendVertex(P*100.));
        B.SetInstanceTangentSpace(Index,N,T,1.);
        B.SetInstanceUV(Index,FVector2D(u,v));
        return Index;
    };
    FVertexInstanceID Ring[Slices+1][Contour+1];
    for(int j=0;j<=Slices;++j)for(int i=0;i<=Contour;++i){
        const double u=double(i)/Contour,s=double(j)/Slices,a=2.*UE_DOUBLE_PI*u;
        const FVector T=(Profile(a+.0001,s)-Profile(a-.0001,s)).GetSafeNormal();
        const FVector R=Profile(a,s+.0001)-Profile(a,s-.0001);
        const FVector N=FVector::CrossProduct(T,R).GetSafeNormal();
        Ring[j][i]=Vertex(Profile(a,s),N,T,u,s);
        if(i&&j){
            B.AppendTriangle(Ring[j-1][i-1],Ring[j][i-1],Ring[j-1][i],Group);
            B.AppendTriangle(Ring[j-1][i],Ring[j][i-1],Ring[j][i],Group);
        }
    }
    for(int end=0;end<=1;end++){
        const FVector N(0,0,end?1.:-1.);
        FVertexInstanceID Rim[Contour];
        for(int i=0;i<Contour;i++){
            const FVector P=Profile(2.*UE_DOUBLE_PI*i/Contour,end);
            Rim[i]=Vertex(P,N,FVector(0,1,0),P.Y+.5,P.X+.5);
        }
        // Follow the camber line between paired suction and pressure sides.
        for(int i=0;i<Contour/2;i++){
            const int a=i,b=i+1,c=Contour-1-i,d=(Contour-i)%Contour;
            if(b!=c)B.AppendTriangle(Rim[a],Rim[end?c:b],Rim[end?b:c],Group);
            if(a!=d)B.AppendTriangle(Rim[a],Rim[end?d:c],Rim[end?c:d],Group);
        }
    }
    auto* M=NewObject<UStaticMesh>(Owner);
    M->GetStaticMaterials().Add(FStaticMaterial(Surface,TEXT("Paint")));
    UStaticMesh::FBuildMeshDescriptionsParams Params;
    Params.bFastBuild=true;Params.bBuildSimpleCollision=false;
    return M->BuildFromMeshDescriptions({&Desc},Params)?M:nullptr;
}

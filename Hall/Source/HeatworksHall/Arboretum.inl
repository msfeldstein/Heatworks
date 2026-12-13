// Real-world crown point clouds and clustered woody stems from the
// CC0 models credited in Outdoor/ValleyAssets/CREDITS.md. Coordinates are
// normalized by height. Use a dedicated, compact topology at each distance.
struct FForestGeometry {
    TArray<FVector3f> Points, Sprays;
    TArray<uint32> Indices;
    float Grain=0;
    bool Read(FMemoryReader& Input,bool Crown){
        uint32 P=0,I=0;
        Input<<P<<I;
        if(!P||P>60000||!I||I>90000)return false;
        Points.SetNumUninitialized(P);
        Input.Serialize(Points.GetData(),sizeof(FVector3f)*P);
        Indices.SetNumUninitialized(I*3);
        Input.Serialize(Indices.GetData(),sizeof(uint32)*I*3);
        if(Input.IsError())return false;
        for(const auto K:Indices)if(K>=P)return false;
        if(Crown){
            uint32 N=0;
            Input<<N<<Grain;
            if(!N||N>15000||Grain<=0||Grain>.4)return false;
            Sprays.SetNumUninitialized(N);
            Input.Serialize(Sprays.GetData(),N*sizeof(FVector3f));
        }
        return !Input.IsError();
    }
    void Stem(FTreeShape& Tree,bool Grass=false) const{
        TArray<FVector> NS;
        NS.Init(FVector::ZeroVector,Points.Num());
        for(int k=0;k<Indices.Num();k+=3){
            const uint32 A=Indices[k],B=Indices[k+1],C=Indices[k+2];
            const FVector Cross=FVector((Points[B]-Points[A])^(Points[C]-Points[A]));
            for(uint32 I:{A,B,C})NS[I]+=Cross;
        }
        TArray<FVertexInstanceID> IDs;
        IDs.Reserve(Points.Num());
        const FLinearColor Dark=Grass?RGB(0x3f501f):RGB(0x524737);
        const FLinearColor Light=Grass?RGB(0x98a553):RGB(0x827465);
        const FVector Top=FVector::UpVector;
        for(int i=0;i<Points.Num();i++){
            const FVector Position(Points[i]);
            auto N=NS[i].GetSafeNormal();
            if(N.IsNearlyZero())N=Top;
            const double T=FMath::Clamp(Position.Z,0.,1.);
            FLinearColor Tint=Mix(Dark,Light,T);
            if(Grass){
                Tint*=float(.43+.8*T);
                N=(N*.27+Top).GetSafeNormal();
            }
            IDs.Add(Tree.Pt(Position,N,Tint));
        }
        for(int k=0;k<Indices.Num();k+=3)
            Tree.Tri(IDs[Indices[k]],IDs[Indices[k+2]],IDs[Indices[k+1]]);
    }
    void Crown(FTreeShape& T,bool Fir,bool Close) const{
        const FVector Z=FVector::UpVector;
        const auto Low=RGB(Fir?0x2c4935:0x45562e),High=RGB(Fir?0x748659:0x809356);
        const int Layers=Close?4:2;
        for(const FVector3f& Sample:Sprays){
            const FVector P(Sample);
            const FVector Rad=FVector(P.X,P.Y,0.).GetSafeNormal();
            const double Q=P.Z;
            const auto Base=Mix(Low,High,.12+Q*.57+T.R(-.22,.20));
            const double Outer=FMath::Clamp(P.Size2D()*(Fir?3.84:1.69),.0,1.);
            for(int j=0;j<Layers;j++){
                const double A=T.R(0.,Tau);
                const FVector Out=(T.Dir(A)*(Fir?.54:1.)+Rad*(Fir?1.:.33)).GetSafeNormal();
                const double Twist=T.R(-1.44,1.44);
                const double S=Grain*T.R(.66,1.31)*(Fir?.996:(Close?.524:.712));
                const FVector Normal=(Z^Out)*FMath::Cos(Twist)+Z*FMath::Sin(Twist);
                const FVector Tip=Out*S+Z*S*(Fir?T.R(-.78,.24):T.R(-.86,.99));
                const FVector Jitter=T.Dir(A+1.24)*Grain*T.R(-.32,.36)+Z*Grain*T.R(-.16,.23);
                T.Spray(P+Jitter-Tip*.63,P+Jitter+Tip*1.17,Normal*S*(Fir?.77:.784),Base*float(.73+Outer*.42+T.R(-.063,.177)),Fir);
            }
        }
    }
};
struct FBotanicalSet {
    FForestGeometry Plants[10];
    bool Load(){
        TArray<uint8> Data;
        if(!FFileHelper::LoadFileToArray(Data,*(FPaths::ProjectContentDir()/TEXT("Scenery/ValleyStand.bin")))||Data.Num()<64||Data.Num()>16777216)return false;
        if(FMemory::Memcmp(Data.GetData(),"TREE0400",8)!=0)return false;
        FMemoryReader Input(Data);Input.Seek(8);
        for(int i=0;i<10;i++)if(!Plants[i].Read(Input,i<4))return false;
        return !Input.IsError()&&Input.AtEnd();
    }
};
static UStaticMesh* LodPlant(UMaterialInterface* M, const TArray<FTreeShape*>& Levels,
                            double Near=.224,double Middle=.082,double Far=.026){
    TArray<const FMeshDescription*> Descriptions;
    for(const auto* L:Levels)Descriptions.Add(&L->Description);
    UStaticMesh* Mesh=NewObject<UStaticMesh>();
    Mesh->GetStaticMaterials().Add(FStaticMaterial(M,TEXT("Colour")));
    UStaticMesh::FBuildMeshDescriptionsParams Options;
    Options.bFastBuild=true;Options.bCommitMeshDescription=false;Options.bBuildSimpleCollision=false;
    if(!Mesh->BuildFromMeshDescriptions(Descriptions,Options))return nullptr;
    // FastBuild's hard-coded 0.75^i values drop to the coarsest model
    // immediately. The screen size gates here keep mid-range detail.
    const double Gate[]={1.,Near,Middle,Far};
    auto* Data=Mesh->GetRenderData();
    for(int32 i=0;i<Levels.Num();i++)Data->ScreenSize[i].Default=float(Gate[i]);
    return Mesh;
}


static void CrownLOD(FTreeShape& T,bool Fir,bool Low){
    const FVector Z=FVector::UpVector;
    const bool Pine=Fir;
    const auto A=RGB(Pine?0x234431:0x45552b),B=RGB(Pine?0x577248:0x94a454);
    T.Stem(-Z*.05,Z*.922,Pine?.019:.028,.005,Low?3:6);
    if(Pine){
        const int Ring=Low?6:13,Sides=Low?6:9;
        double Shift=T.R(0,Tau);
        for(int j=0;j<Ring;j++){
            const double u=double(j)/Ring,H=.465+.515*u,Angle=Shift+2.35*j;
            const double Wide=(.217-.181*u)*T.R(.77,1.25);
            const auto Col=Mix(A,B,u*.86+.06);
            const FVector P=Z*FMath::Min(1.,H+.104);
            FVertexInstanceID Top=T.Pt(P,Z,Col*1.28f,.54,.82);
            for(int i=0;i<Sides;i++){
                const double a=Angle+i*Tau/Sides;
                const FVector D=T.Dir(a),V=T.Dir(a+Tau*1.231/Sides);
                const FVector U0=Z*H+D*Wide*T.R(.84,1.2),V0=Z*(H-.038)+V*Wide;
                const auto Left=T.Pt(U0,D*.71+Z,Col*.88f,.19,.23);
                const auto Right=T.Pt(V0,V*.71+Z,Col*.71f,.87,.13);
                T.Tri(Top,Right,Left);
                if(!Low)T.Spray(P-Z*.061,U0-Z*.037,(Z^D)*.062,Col*1.11f,true);
            }
        }
    }else{
        const int n=Low?6:13;
        for(int j=0;j<n;j++){
            double t=double(j)/n;
            auto D=T.Dir(j*2.396);
            double radius=.203*(1.-t*.28);
            auto P=Z*(.525+.336*t)+D*((1.-t)*.306);
            if(!Low)T.Stem(Z*.36,P,.014,.004,3);
            auto col=Mix(A,B,.23+t*.48);
            T.Clump(P,FVector(radius,radius*.877,radius*1.037),col);
            if(!Low)for(int q=0;q<9;q++){
                const auto V=T.Dir(q*2.399);
                T.Spray(P,P+V*.207+Z*T.R(-.177,.254),((Z^V)+Z*T.R(-1.1,1.1))*.11,col,false);
            }
        }
    }
}
static UStaticMesh* BroadleafMesh(const FBotanicalSet& G,UMaterialInterface* M,bool Pine){
    FTreeShape A(7611),B(4357),C(7893),D(4488);
    for(int i=0;i<2;i++){
        FTreeShape& T=i?B:A;
        auto& Data=G.Plants[(Pine?0:2)+i];
        Data.Stem(T);
        Data.Crown(T,Pine,!i);
    }
    CrownLOD(C,Pine,false);CrownLOD(D,Pine,true);
    return LodPlant(M,{&A,&B,&C,&D},Pine?.36:.482,Pine?.136:.169,.046);
}
static void GroveBatch(AActor* Owner,UStaticMesh* Mesh,const TArray<FTransform>& Positions,
                       bool Shadow,int Near=0,int Far=0,int Tag=-1){
    if(!Mesh)return;
    auto* G=Make<UInstancedStaticMeshComponent>(Owner);
    G->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    G->SetCastShadow(Shadow);
    G->SetEvaluateWorldPositionOffset(Shadow||Far>0);
    G->SetWorldPositionOffsetDisableDistance(17600);
    G->SetStaticMesh(Mesh);
    if(Tag>=0)G->ComponentTags.Add(FName(*FString::Printf(TEXT("SitePlant%d"),Tag)));
    if(Far)G->SetCullDistances(Near,Far);
    G->RegisterComponent();
    G->AddInstances(Positions,false,true,false);
}


// Multiple bands around the full plot. A dense riparian canopy, windbreaks
// along open meadow and mostly conifers at higher elevations. The distant
// layer is a separate, inexpensive opaque mesh with tree-sized silhouettes.
static void PlantedContours(AActor* Owner,const FBotanicalSet& G,UMaterialInterface* Leaves,
                            TArray<FTransform> (&Groups)[14]){
    FRandomStream Seed(553111);
    auto R=[&](double a,double b){return a+(b-a)*Seed.FRand();};
    TArray<FTransform> Pines,Spreading;
    auto Add=[&](TArray<FTransform>& To,double X,double Y,double H,double W,double V){
        To.Emplace(FRotator(0,R(-180.,180.),0),Site(X,Y,H),FVector(W,W*R(.78,1.22),V));
    };
    for(int32 Pass=0;Pass<2;Pass++){
        const double Step=Pass?12.3:7.4;
        const double Limit=Pass?3240:2180;
        for(double i=-Limit;i<=Limit;i+=Step)for(double j=-Limit;j<=Limit;j+=Step){
            const double X=i+Step*R(.04,.95),Z=j+Step*R(.04,.95);
            const double Radius=FMath::Sqrt(X*X+Z*Z);
            const double D=Boundary(X,Z);
            if(D<5.9||Radius>Limit||Reserved(X,Z))continue;
            const double Shore=Bank(X,Z);
            const bool Shoreline=Shore<37.&&Shore>=4.;
            const bool Near=D<=308.||(Shoreline&&FMath::Abs(Z)<1420.);
            if(Shore<4.||Near==(Pass!=0))continue;
            const double H=StandGrade(X,Z);
            if(H>R(280.,488.)||FMath::Abs(StandGrade(X+3.,Z)-H)>4.78||FMath::Abs(StandGrade(X,Z+3.)-H)>4.78)continue;
            const double Grove=.495+.72*Noise(Z,X,84)+.53*Noise(X,Z,23)+.45*Noise(X,Z,267);
            const double Density=Grove+(Shoreline?.226:.0)+(D<47?.112:.0)-.19*Blend(110.,730.,H);
            if(R(0,1)>Density)continue;
            const double Size=R(8.6,21.5)*(Shoreline?.88:1.);
            const bool Pine=R(0,1)<.47+.28*Noise(Z,X,118)+H*.0042-(Shoreline?.355:.12);
            if(Near){
                const double Shift=FMath::Max(.0,H-FMath::Min(StandGrade(X+2,Z),StandGrade(X,Z+2)));
                const double Base=H-.36-FMath::Min(2.4,Shift*.74);
                if(Pine&&R(0,1)<.41)Add(Groups[1],X,Z,Base,Size*R(1.,1.56),Size*1.24);
                else if(Pine)Add(Pines,X,Z,Base,Size*R(.95,1.72),Size*1.12);
                else if(R(0,1)<.31)Add(Groups[6],X,Z,Base,Size*R(.84,1.13),Size);
                else Add(Spreading,X,Z,Base,Size*R(.61,1.06),Size*.91);
                if(R(0.,1.)<.42){
                    const double Q=X+R(-4.2,4.2),S=Z+R(-4.1,4.1);
                    if(Boundary(Q,S)>3&&Bank(Q,S)>1)Add(Groups[7],Q,S,StandGrade(Q,S)-.17,R(2.,5.5),R(1.53,4.89));
                }
            }else{
                Add(Groups[Pine?10:9],X,Z,H-1.1,Size*R(.92,1.51),Size*R(.9,1.33));
            }
        }
    }
    GroveBatch(Owner,BroadleafMesh(G,Leaves,false),Spreading,true,0,0,0);
    GroveBatch(Owner,BroadleafMesh(G,Leaves,true),Pines,true,0,0,1);
    UE_LOG(LogTemp,Display,TEXT("Botanical stands %d spread, %d fir, %d ridge"),Spreading.Num(),Pines.Num(),Groups[9].Num()+Groups[10].Num());
}

// Coarse and fine clumps use the same roots. Reduce to small blades in the
// middle distance and finally to the ground pigment before they cost pixels.
static void GroundCover(AActor* Owner,const FBotanicalSet& G,UMaterialInterface* Grass,UMaterialInterface* Stone){
    FRandomStream Stream(81227);
    auto R=[&](double a,double b){return a+Stream.FRand()*(b-a);};
    TArray<FTransform> Tufts[4],Boulders[4],Blooms;
    auto Patch=[&](double X,double Z,double Size,int Count){
        for(int q=0;q<Count;q++){
            const double Rad=R(0.,1.)*R(.3,4.2);
            const double U=X+Rad*R(-1.,1.),V=Z+Rad*R(-1.,1.);
            const double W=Size*R(.51,1.47);
            const double H=StandGrade(U,V);
            if(H<Water+.023||Boundary(U,V)<-1.||Reserved(U,V))continue;
            int Kind=Stream.RandRange(0,3);
            FVector Position=Site(U,V,H-.038);
            FRotator Face(R(-5.,5.),R(-180,180),R(-4.,4.));
            Tufts[Kind].Emplace(Face,Position,FVector(W*R(1.,1.41),W*R(.8,1.5),W));
            if(q==1&&R(0.,1.)<.148)Blooms.Emplace(Face,Position,FVector(W,W,W*1.22));
        }
    };
    // River margins and meadow skirts frame paths, leaving the build area clear.
    for(double Z=-1270.;Z<1270.;Z+=1.23){
        double Center=Channel(Z),Edge=-Bank(Center,Z);
        for(int Side:{-1,1}){
            for(int i=0;i<3;i++){
                double X=Center+Side*(Edge+R(.7,14.)),P=Z+R(-.74,.74);
                if(Noise(X,P,23.)>R(-.63,.13))Patch(X,P,R(.27,.86),Stream.RandRange(3,8));
            }
        }
    }
    for(int i=0;i<6650;i++){
        double X=R(-1568.,319.),Z=R(-764.,753.);
        if(i%2)X=-600.+(i%4==1?1.:-1.)*R(913.,977.);
        else Z=(i%4==0?1.:-1.)*R(613.,659.);
        if(Noise(X,Z,41.)>.08||Noise(X,Z,16.)>.0)Patch(X,Z,R(.33,.74),8);
    }
    // A discontinuous band of tilted rock spurs. Crease direction repeats
    // within a formation. Isolated lower outliers break the silhouette.
    for(int i=0;i<4800;i++){
        double X=R(-2840.,2680.),Z=R(-2250.,2250.);
        if(Boundary(X,Z)<54.||Bank(X,Z)<18.||Reserved(X,Z))continue;
        double H=StandGrade(X,Z);
        const double Grade=FVector2D(StandGrade(X+21.,Z)-H,StandGrade(X,Z+21.)-H).Size()/21.;
        if(Grade<.28||Noise(X,Z,137.)<-.14)continue;
        const double Tilt=R(-27.,18.),Yaw=R(-180,180);
        const double Size=R(4.2,16.)*FMath::Min(1.8,Grade*1.57);
        for(int k=0;k<9;k++){
            double U=X+R(-1.6,1.6)*Size,V=Z+R(-1.,1.)*Size;
            if(Reserved(U,V)||Bank(U,V)<8.||Boundary(U,V)<21.)continue;
            double Scale=Size*R(.23,1.2);
            Boulders[Stream.RandRange(0,3)].Emplace(FRotator(Tilt+R(-9.,9.),Yaw+R(-12.,12.),R(-8.,8.)),
                Site(U,V,StandGrade(U,V)-Scale*.23),FVector(Scale,Scale*R(.57,1.29),Scale*R(.57,1.26)));
        }
    }
    for(int i=0;i<4;i++){
        FTreeShape Large(1493+i),Medium(335+i),Small(541+i),Rock(173+i*7354);
        G.Plants[4+i].Stem(Large,true);
        G.Plants[7+i%3].Stem(Medium,true);
        G.Plants[8].Stem(Small,true);
        GroveBatch(Owner,LodPlant(Grass,{&Large,&Medium,&Small},.023,.012),Tufts[i],false,4250,8100);
        Rock.Clump(FVector::ZeroVector,FVector(.79,.61,.67),RGB(0xb2a694),true);
        GroveBatch(Owner,Rock.Build(Stone),Boulders[i],true,94000,237000);
    }
    FTreeShape Blossom(8121);
    const FVector Top=FVector::UpVector;
    for(int j=0;j<8;j++){
        const FVector P=Blossom.Dir(j*2.4)*R(.15,.42),Q=P+Top*R(.58,1.29);
        const auto C=RGB(j%2?0xffde84:0xfff7e6);
        Blossom.Tri(Blossom.Pt(P-Top*.059,Top,RGB(0x655b21)),Blossom.Pt(P+FVector(.016,.018,0),Top,RGB(0x615322)),Blossom.Pt(Q,Top,RGB(0x848145)));
        for(int k=0;k<4;k++){
            Blossom.Tri(Blossom.Pt(Q,Top,RGB(0xeab64e)),Blossom.Pt(Q+Blossom.Dir(k*Tau/4.)*.068+Top*.035,Top,C),Blossom.Pt(Q+Blossom.Dir((k+1)*Tau/4.)*.068,Top,C));
        }
    }
    GroveBatch(Owner,Blossom.Build(Grass),Blooms,false,3100,5850);
    UE_LOG(LogTemp,Display,TEXT("Living verge %d tufts, %d flowers, %d outcrops"),Tufts[0].Num()+Tufts[1].Num()+Tufts[2].Num()+Tufts[3].Num(),Blooms.Num(),
        Boulders[0].Num()+Boulders[1].Num()+Boulders[2].Num()+Boulders[3].Num());
}

// Wide, folded sprays on gradual bends rather than solid geometric crowns.
// Irregular silhouettes and a second, small set of crossing planes support
// long, grazing sightlines along the valley as well as the construction map.
static void RidgeCanopy(FTreeShape& Tree,bool Pine,int Detail){
    const FVector Top=FVector::UpVector;
    const auto Base=RGB(Pine?0x274737:0x485c31);
    const auto Tip=RGB(Pine?0x668055:0x85944a);
    const FVector Shift=Tree.Dir(Tree.R(0,Tau))*.061;
    if(Detail)Tree.Stem(-Top*.129,Top*.827+Shift,.019,.009,3);
    const int N=Detail?(Pine?14:13):(Pine?5:6);
    for(int i=0;i<N;i++){
        const double Angle=i*2.39996;
        const double T=double(i)/N;
        const FVector D=Tree.Dir(Angle),Side=Top^D;
        const double Tilt=Tree.R(-.132,.127);
        const double Radius=Pine?(.087+.186*(1.-T)):(.198+.094*(1.-T));
        const FVector Point=Pine?Top*(.212+.436*T):Top*(.49+.341*T)+D*(.327-.26*T);
        const FVector P=Point+Shift*T;
        const double H=Pine?.86-P.Z:.27*Tree.R(.74,1.16);
        const double U=Pine?2.:0.;
        const FVector Lift=(Top+D*Tilt)*H;
        const FVector Up=Top+D*.71;
        const auto C=Mix(Base,Tip,.34+.42*T);
        const FVector Lower=Pine?P:P-Lift;
        const FVector Upper=Pine?P+Lift+Top*Tree.R(.10,.196):P+Lift;
        auto A=Tree.Pt(Lower-Side*Radius,Up-Side*.6,C*.42f,U+.001,.01);
        auto B=Tree.Pt(Lower+Side*Radius,Up+Side*.6,C*.54f,U+.999,.01);
        auto G=Tree.Pt(Upper-Side*Radius*(Pine?.12:.88),Up-Side*.41,C*1.18f,U+(Pine?.42:.01),.99);
        auto R=Tree.Pt(Upper+Side*Radius*(Pine?.12:.88),Up+Side*.41,C*1.25f,U+(Pine?.58:.99),.99);
        auto M=Tree.Pt((Lower+Upper)*.5+D*Radius*(Pine?.685:.462),D+Top,C,U+.5,.5);
        Tree.Tri(A,G,M);Tree.Tri(G,R,M);Tree.Tri(M,R,B);Tree.Tri(A,M,B);
        if(Detail){
            const auto V=Tree.Pt((Lower+Upper)*.5-D*Radius*.9,-D+Top,C*.94f,U+.17,.5);
            Tree.Tri(V,G,M);Tree.Tri(V,M,B);Tree.Tri(V,M,R);
        }
    }
}
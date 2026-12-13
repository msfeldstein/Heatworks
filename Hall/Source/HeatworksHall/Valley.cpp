#include "Valley.h"
#include "CoreMinimal.h"
#include "Engine/World.h"
#include "StaticMeshResources.h"
#include "Serialization/MemoryReader.h"
#include "Misc/FileHelper.h"
#include "Misc/Base64.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Actor.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Materials/MaterialInterface.h"
#include "MeshDescription.h"
#include "MeshDescriptionBuilder.h"
#include "StaticMeshAttributes.h"
#include "ProceduralMeshComponent.h"

// All terrain, vegetation and shoreline placement sample the same height field.
// The playable pad is in metres on X,Z. Only this transform converts to UE.
namespace HeatworksValley {
constexpr double Water=-2.15;
constexpr double Tau=2.*UE_DOUBLE_PI;
static FVector Site(double X,double Z,double H){return FVector(-Z,X,H)*100.;}
static double Blend(double A,double B,double V){
    double T=FMath::Clamp((V-A)/(B-A),0.,1.);
    return T*T*(3.-2.*T);
}
static double Noise(double X,double Z,double Scale){
    return FMath::PerlinNoise2D(FVector2D(X/Scale+73.187,Z/Scale-37.495));
}
static double Channel(double Z){
    const double Far=Blend(1280,2530,FMath::Abs(Z));
    return 423.+Blend(2860.,7400.,FMath::Abs(Z))*1130.*FMath::Sin(.00122*Z)+25.*FMath::Sin(Z*.0072+.72)+11.*FMath::Sin(Z*.016)+Far*(175.*FMath::Sin(Z*.0025)+120.*Noise(Z,1,420));
}
static double Bank(double X,double Z){
    const double Centre=Channel(Z);
    const double Width=69.+8.*FMath::Cos(Z*.012)+8.*Noise(Z,9,75)+3.6*Noise(Z,4,22);
    return FMath::Abs(X-Centre)-Width;
}
static double Boundary(double X,double Z){
    const double Pad=FMath::Max(FMath::Abs(X+600.)-913.,FMath::Abs(Z)-614.);
    const double Yard=FMath::Max(FMath::Abs(X)-68.,FMath::Abs(Z+644.)-36.);
    return FMath::Min(Pad,Yard);
}
#include "DistrictGrade.inl"
static double Relief(double X,double Z){
    const double D=Boundary(X,Z);
    if(D<3.)return -.073;
    const double Shore=Bank(X,Z);
    if(Shore<-19.)return Water-3.;
    const double R=FMath::Sqrt(X*X+Z*Z);
    const double Warp=X+112.*Noise(X,Z,602.),Q=Z+146.*Noise(Z,-X,710.);
    const double Long=Blend(1260.,4120.,R);
    const double Belt=Blend(367.,1610.,R);
    const double Rough=Noise(X,Z,284.)+.41*Noise(X,Z,144.)+.16*Noise(X,Z,72.)+.057*Noise(X,Z,36.);
    // Broad overlapping foothills rise in stages, with a softer distant skyline.
    const double Main=Noise(Warp,Q,1140.);
    const double Crest=.83-FMath::Sqrt(.035+Main*Main);
    const double Spine=.43-FMath::Abs(Noise(Warp+Rough*36.,Q,340.));
    const double Talus=Noise(Q+41.*Noise(X,Z,120.),Warp,113.);
    const double Ridge=Belt*(91.+32.*Rough+91.*Noise(Warp,Q,652.)+24.*Spine+6.*Talus)
        +Long*(126.+353.*Crest+65.*Rough+143.*Noise(Q,Warp,1750.)+82.*Spine+18.*Talus)
        +Blend(3400.,8140.,R)*(176.+496.*Crest+143.*Spine+78.*Rough+36.*Talus);
    const double Hills=Blend(5.,170.,D)*(9.+12.*Noise(X,Z,122.)+4.5*Noise(X,Z,48.)+1.2*Noise(X,Z,19.));
    const double Plateau=FMath::Max(.0,Ridge*Blend(3.,480.,D)+Hills);
    const double Valley=Blend(16.,278.+Long*502.+482.*Blend(2950.,7400.,R),Shore);
    double H=-.073+Plateau*Valley+Blend(2.,42.,D)*(.95*Noise(X,Z,15.)+.24*Noise(X,Z,5.));
    H-=2.08*(1.-Blend(.0,12.,Shore))+3.08*(1.-Blend(-18.,0.,Shore));
    // Preserve the low utility easement beneath the existing transmission line.
    const double Utility=FMath::Max(FMath::Abs(Z+707.)-5.,FMath::Max(-1544.-X,X-560.));
    if(Shore>15.)H=FMath::Lerp(-.073,H,Blend(0.,24.,Utility));
    return EaseGrade(X,Z,H,Shore);
}
static FLinearColor RGB(int C){
    return FLinearColor::FromSRGBColor(FColor((C>>16)&255,(C>>8)&255,C&255));
}
static FLinearColor Mix(const FLinearColor& A,const FLinearColor& B,double F){
    return A+(B-A)*float(FMath::Clamp(F,0.,1.));
}
static FLinearColor Vegetation(double X,double Z,double H){
    const double D=Boundary(X,Z),Shore=Bank(X,Z);
    const double Heat=Noise(Z,X,143.),Patch=Noise(X,Z,40.);
    FLinearColor Grass=Mix(RGB(0x506937),RGB(0x8b894e),.48+.7*Heat+.5*Patch);
    Grass=Mix(Grass,RGB(0x253e2b),Blend(8,85,H)*.89);
    Grass=Mix(Grass,RGB(0x687266),Blend(124,430,H)*.58);
    Grass=Mix(Grass,RGB(0x787976),Blend(400,775,H+Heat*190.));
    Grass=Mix(Grass,RGB(0xcaccc7),Blend(966.,1240.,H+Patch*71.));
    if(D<11.)Grass=Mix(Mix(RGB(0x506e39),RGB(0x728145),.5+Patch*.48),Grass,Blend(1.,11.,D));
    if(Shore<15.)Grass=Mix(RGB(0x998c71),Grass,Blend(2.,13.,Shore+Patch*4.));
    return Grass;
}
template<class T> static T* Make(AActor* Owner){
    T* Component=NewObject<T>(Owner);
    Owner->AddInstanceComponent(Component);
    Component->SetMobility(EComponentMobility::Movable);
    Component->SetCanEverAffectNavigation(false);
    return Component;
}
static UMaterialInterface* Material(const TCHAR* Name,UMaterialInterface* Fallback){
    const FString Path=FString::Printf(TEXT("/Game/Heatworks/M_%s.M_%s"),Name,Name);
    auto* M=LoadObject<UMaterialInterface>(nullptr,*Path);
    if(!M)UE_LOG(LogTemp,Warning,TEXT("Valley missing material %s"),Name);
    return M?M:Fallback;
}
static TArray<double> Grid(bool Along){
    TArray<double> Space;
    for(double P=-11200.;P<=11200.;){
        Space.Add(P);
        const double A=FMath::Abs(P);
        double Step=A<710.?6.:A<1830.?10.:A<3380.?21.:A<6400.?45.:92.;
        if(Along&&A<725.)Step=3.5;
        if(!Along&&P>302.&&P<542.)Step=2.;
        P+=Step;
    }
    if(Along)Space.Append({-714.,-700.,-679.,-608.,608.,653.,683.,750.,767.,777.,787.,803.});
    else Space.Append({-1590.,-1570.,-1510.,-750.,-742.,264.,270.,287.,548.,564.,570.,671.,691.});
    if(Along)Space.Append({-600.,600.});else Space.Append({-1500.,300.});
    Space.Sort();
    for(int i=Space.Num()-1;i>0;--i)if(Space[i]-Space[i-1]<.041)Space.RemoveAt(i);
    return Space;
}
// Use the same interpolated face for the root system as for walking.
// The staging grid is freed after all ground-cover matrices are built.
static TArray<double> GridX,GridZ;
static TArray<float> Heights;
static double StandGrade(double X,double Z){
    if(Heights.IsEmpty())return Relief(X,Z);
    auto Cell=[](const TArray<double>& Values,double P){
        int A=0,B=Values.Num()-1;
        while(A+1<B){
            const int K=(A+B)/2;
            if(Values[K]>P)B=K;else A=K;
        }
        return A;
    };
    const int i=Cell(GridX,X),j=Cell(GridZ,Z),N=GridX.Num();
    const double U=(X-GridX[i])/(GridX[i+1]-GridX[i]);
    const double V=(Z-GridZ[j])/(GridZ[j+1]-GridZ[j]);
    const int K=i+N*j;
    if(U+V<=1.)return (1.-U-V)*Heights[K]+U*Heights[K+1]+V*Heights[K+N];
    return (U+V-1.)*Heights[K+1+N]+(1.-U)*Heights[K+N]+(1.-V)*Heights[K+1];
}
static FString HeightMap;
static void CollectSurvey(const TArray<double>& Xs,const TArray<double>& Zs,const TArray<FVector>& V){
    GridX=Xs;GridZ=Zs;Heights.Reset(V.Num());
    for(const FVector& P:V)Heights.Add(float(P.Z*.01));
    int Ax=0,Bx=Xs.Num()-1,Az=0,Bz=Zs.Num()-1;
    while(Xs[Ax]<-2430.)Ax++;
    while(Xs[Bx]>1960.)Bx--;
    while(Zs[Az]<-1820.)Az++;
    while(Zs[Bz]>1820.)Bz--;
    TArray<float> Data;
    Data.Reserve((Bx-Ax+2)*(Bz-Az+2)+4);
    Data.Append({5603.f,float(Bx-Ax+1),float(Bz-Az+1),float(Water)});
    for(int i=Ax;i<=Bx;i++)Data.Add(float(Xs[i]));
    for(int i=Az;i<=Bz;i++)Data.Add(float(Zs[i]));
    for(int j=Az;j<=Bz;j++)for(int i=Ax;i<=Bx;i++)Data.Add(float(V[j*Xs.Num()+i].Z*.01));
    HeightMap=FBase64::Encode(reinterpret_cast<const uint8*>(Data.GetData()),Data.Num()*4);
    UE_LOG(LogTemp,Display,TEXT("Valley survey %d x %d"),Bx-Ax+1,Bz-Az+1);
}
#include "PadMesh.inl"
static void Surface(AActor* Owner,UMaterialInterface* M,const TArray<double>& Xs,const TArray<double>& Zs,int Kind){
    const int Cols=Xs.Num(),Rows=Zs.Num();
    TArray<FVector> V,N;TArray<FVector2D> UV;
    TArray<int32> Faces;TArray<FColor> Pigments;TArray<FProcMeshTangent> Tangents;
    V.Reserve(Cols*Rows);Pigments.Reserve(Cols*Rows);Faces.Reserve(6*Cols*Rows);
    for(int j=0;j<Rows;j++)for(int i=0;i<Cols;i++){
        const double X=Xs[i],Z=Zs[j];
        const double H=Kind==0?Relief(X,Z):Kind==1?Water:2750.;
        V.Add(Site(X,Z,H));
        const FLinearColor C=Kind==0?Vegetation(X,Z,H):Kind==1?FLinearColor(float(Blend(0.,32.,-Bank(X,Z))),0,0):FLinearColor::White;
        Pigments.Add(C.ToFColor(false));
        if(i>0&&j>0){
            // Remove the level plot from the immutable ground and river.
            // The editable surface replaces it. Never reveal water under the plant.
            if(Kind<2&&Xs[i-1]>=-1500.&&X<=300.&&Zs[j-1]>=-600.&&Z<=600.)continue;
            const int k=j*Cols+i;
            Faces.Append({k-Cols-1,k-1,k-Cols,k-Cols,k-1,k});
        }
    }
    for(int j=0;j<Rows;j++)for(int i=0;i<Cols;i++){
        const int k=j*Cols+i;
        const FVector U=V[k+(i+1<Cols)]-V[k-(i>0)],W=V[k+(j+1<Rows?Cols:0)]-V[k-(j?Cols:0)];
        N.Add(FVector::CrossProduct(U,W).GetSafeNormal());
    }
    if(!Kind)CollectSurvey(Xs,Zs,V);
    auto* C=Make<UProceduralMeshComponent>(Owner);
    C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    C->SetCastShadow(Kind==0);
    C->CreateMeshSection(0,V,Faces,N,UV,{},{},{},Pigments,Tangents,false);
    C->SetMaterial(0,M);C->RegisterComponent();
    UE_LOG(LogTemp,Display,TEXT("Valley surface %d, %d vertices"),Kind,V.Num());
}

// Build a small library once, then instance it in groves. Coordinates are
// fractions of mature height, with colour shading baked into the branch tips.
struct FTreeShape {
    FMeshDescription Description;
    FMeshDescriptionBuilder Builder;
    FPolygonGroupID Group;
    FRandomStream Random;
    explicit FTreeShape(int Key):Random(Key){
        FStaticMeshAttributes Attributes(Description);Attributes.Register();
        Builder.SetMeshDescription(&Description);Builder.SetNumUVLayers(1);
        Group=Builder.AppendPolygonGroup(TEXT("Colour"));
    }
    double R(double A,double B){return A+Random.FRand()*(B-A);}
    static FVector Dir(double Angle){return FVector(FMath::Cos(Angle),FMath::Sin(Angle),0.);}
    FVertexInstanceID Pt(FVector Pos,FVector Normal,FLinearColor C,double U=-1.,double V=0.){
        const FVertexInstanceID Id=Builder.AppendInstance(Builder.AppendVertex(Pos*100.));
        Normal=Normal.GetSafeNormal();
        FVector T,B;Normal.FindBestAxisVectors(T,B);
        Builder.SetInstanceTangentSpace(Id,Normal,T,1.f);
        Builder.SetInstanceUV(Id,FVector2D(U,V));
        // Static mesh descriptions encode colours to sRGB during the fast build.
        // VertexColor in the material reads those stored bytes as linear values.
        const auto Linear=FLinearColor::FromSRGBColor(C.ToFColor(false));
        Builder.SetInstanceColor(Id,FVector4f(Linear.R,Linear.G,Linear.B,1.f));
        return Id;
    }
    void Tri(FVertexInstanceID A,FVertexInstanceID B,FVertexInstanceID C){
        Builder.AppendTriangle(A,B,C,Group);
    }
    void Stem(FVector Base,FVector Top,double R1,double R2,int Sides){
        FVector U,V;(Top-Base).GetSafeNormal().FindBestAxisVectors(U,V);
        const auto Colour=RGB(0x584736);
        FVertexInstanceID A,B;
        for(int i=0;i<=Sides;i++){
            const double W=Tau*i/Sides;
            FVector Out=U*FMath::Cos(W)+V*FMath::Sin(W);
            auto C=Pt(Base+R1*Out,Out,Colour*.62f),D=Pt(Top+R2*Out,Out,Colour);
            if(i){Tri(A,B,C);Tri(C,B,D);}
            A=C;B=D;
        }
    }
    void Fan(FVector O,FVector Axis,double L,double Width,double Drop,FLinearColor Tint,bool Simple){
        const FVector Top=FVector::UpVector,Side=Top^Axis;
        const FVector Tip=O+Axis*L-Top*Drop;
        const FVector Centre=O+Axis*(L*.57)-Top*(Drop*.45);
        const FVector N=(Axis*.58+Top).GetSafeNormal();
        auto A=Pt(O,N,Tint*.43f,.5,0);
        auto B=Pt(Centre+Side*Width-Top*.024,N+Side*.43,Tint,.02,.56);
        auto C=Pt(Tip,N,Tint*1.31f,.5,1.);
        auto D=Pt(Centre-Side*Width-Top*.029,N-Side*.43,Tint,.98,.56);
        if(Simple){Tri(A,B,C);Tri(A,C,D);return;}
        auto E=Pt(Centre+Top*.013,N,Tint*1.11f,.49,.6);
        Tri(A,B,E);Tri(B,C,E);Tri(C,D,E);Tri(D,A,E);
        for(int j:{-1,1}){
            const FVector End=Centre+Axis*(L*R(.19,.37))+Side*(Width*j*1.03)-Top*R(.019,.059);
            auto F=Pt(End,N+Side*(.54*j),Tint*1.21f,.45,1.);
            if(j>0)Tri(B,F,E);else Tri(E,F,D);
        }
    }
    // Two slightly folded planes per branch. Each spray is mapped to the exact
    // stem and tip of a photograph in the respective foliage atlas.
    void Spray(FVector Root,FVector Tip,FVector Side,FLinearColor Colour,bool Fir){
        const FVector Z=FVector::UpVector;
        const FVector Out=(Tip-Root).GetSafeNormal();
        const FVector N=(Out*.48+Z).GetSafeNormal();
        FVertexInstanceID L,Rt;
        for(int j=0;j<3;j++){
            const double T=.5*j;
            const FVector P=FMath::Lerp(Root,Tip,T)+(j==1?.007:0.)*Z;
            const double U=Fir?4.315:2.151+.84*T;
            const double V=Fir?.79-.39*T:.022;
            const FLinearColor C=Colour*float(.73+.49*T);
            auto A=Pt(P-Side,N-.28*Side.GetSafeNormal(),C,U,V);
            auto B=Pt(P+Side,N+.28*Side.GetSafeNormal(),C,Fir?4.65:U,Fir?V:.456);
            if(j){Tri(L,Rt,A);Tri(A,Rt,B);}
            L=A;Rt=B;
        }
    }
    void Pine(bool Far,bool Fir){
        const FVector Z=FVector::UpVector;
        const double Start=Fir?.105:R(.16,.32),Width=Fir?.167:.224;
        const int N=Far?5:14;
        const FVector Lean=Dir(R(0,Tau))*R(.0,.04);
        Stem(-Z*.046,Z*.988+Lean,.018,.0026,Far?3:7);
        const auto Base=RGB(Fir?0x264935:0x304b34),Light=RGB(Fir?0x54755a:0x59734a);
        for(int j=0;j<N;j++){
            const double Q=double(j)/N,H=Start+(.99-Start)*Q;
            const int Count=Far?5:(j>N-4?6:9);
            const double Angle=R(0,Tau),Radius=Width*FMath::Pow(1.-Q,.74)*R(.85,1.13);
            for(int i=0;i<Count;i++){
                const FVector Rad=Dir(Angle+Tau*(i+R(-.19,.19))/Count);
                const double L=Radius*R(.79,1.21);
                auto Tint=Mix(Base,Light,Q*.8+R(-.18,.18))*float(R(.82,1.17));
                if(Far){
                    const auto O=Z*FMath::Min(1.,H+.255)+Lean*H;
                    auto a=Pt(O,Z+Rad,Tint*1.24f,.514,.980);
                    auto b=Pt(Z*H+Rad*L+Lean*H,Rad+Z*.45,Tint*.7f,.02,.01);
                    auto c=Pt(Z*(H-.034)+Dir(Angle+Tau*(i+1.17)/Count)*Radius+Lean*H,Rad+Z*.34,Tint*.82f,.972,.01);
                    Tri(a,c,b);
                }else{
                    const FVector Root=Z*(H+R(.0,.046))+Lean*H,Side=Z^Rad;
                    const FVector Tip=Root+Rad*L-Z*(L*R(.18,.49)-Q*.026);
                    Fan(Root,Rad,L*.84,L*R(.31,.47),L*.33,Tint,true);
                    Spray(Root,Tip,Side*L*.45,Tint,true);
                    Spray(Root,Tip+Z*L*.21,(Side*.47+Z*.62)*L*.53,Tint,true);
                    Spray(Root,Tip-Z*L*.13,(Side*.54-Z*.56)*L*.53,Tint,true);
                }
            }
        }
    }
    void Clump(FVector Centre,FVector Scale,FLinearColor Tint,bool Stone=false){
        constexpr int Sides=8;
        const FVector Z=FVector::UpVector;
        FVertexInstanceID Lower[Sides],Upper[Sides];
        const double Phase=R(0,Tau);
        const auto Top=Pt(Centre+Z*Scale.Z,Z,Tint*1.31f,.5,.72);
        const auto Bottom=Pt(Centre-Z*Scale.Z,-Z,Tint*.42f,.54,.0);
        for(int j=0;j<Sides;j++){
            const FVector Rad=Dir(Phase+Tau*j/Sides);
            const FVector Out=Rad*Scale*R(.77,1.19);
            const double U=Stone?-1.:(j%2?.985:.015);
            Upper[j]=Pt(Centre+Out*.85+Scale*Z*R(.18,.73),Rad+Z*.8,Tint*float(R(.92,1.36)),U,.93);
            Lower[j]=Pt(Centre+Out+Scale*Z*R(-.69,-.05),Rad-Z*.29,Tint*float(R(.46,.94)),U,.29);
        }
        for(int j=0;j<Sides;j++){
            int i=(j+1)%Sides;
            Tri(Top,Upper[i],Upper[j]);Tri(Bottom,Lower[j],Lower[i]);
            Tri(Lower[j],Upper[j],Upper[i]);Tri(Lower[j],Upper[i],Lower[i]);
        }
    }
    void Hardwood(bool Poplar,bool Bush){
        const FVector Z=FVector::UpVector;
        const double Split=Bush?.04:.247;
        const int Branches=Bush?17:Poplar?28:34;
        const auto Heart=RGB(Bush?0x545e2d:Poplar?0x465f25:0x3c572a);
        const auto Sun=RGB(Bush?0x999544:Poplar?0x90a450:0x739047);
        Stem(-Z*.075,Z*.744,Bush?.034:.021,.005,7);
        for(int j=0;j<Branches;j++){
            const double T=double(j)/Branches,A=j*2.39996+R(-.25,.25);
            const FVector Rad=Dir(A);
            const double Size=Bush?.296:Poplar?.104:.152;
            const double Height=Bush?.29+.43*T:Poplar?.31+.567*T:.471+.356*T;
            const FVector P=Z*(Split+T*.413),Elbow=P+(Height-P.Z)*Z*.484+Rad*(Size*.52);
            const FVector Crown=Rad*(Size*R(.62,1.68)*(1.-T*T))+Z*Height;
            Stem(P,Elbow,.009,.006,4);
            Stem(Elbow,Crown,.006,.002,3);
            const auto Colour=Mix(Heart,Sun,R(.0,.49)+T*.49);
            const FVector Extent(Size*R(.7,1.12),Size*R(.74,1.07),Size*(Poplar?1.58:1.01));
            Clump(Crown,Extent*.79,Colour);
            for(int i=0;i<16;i++){
                const FVector D=Dir(A+Tau*i/16.);
                const FVector Tip=Crown+Size*(D*R(.56,1.42)+Z*R(-.82,1.34));
                const FVector Start=Crown+Size*Z*R(-.44,.32);
                const double Tilt=R(-1.38,1.38);
                const FVector Side=((Z^D)*FMath::Cos(Tilt)+Z*FMath::Sin(Tilt))*Size*R(.23,.44);
                Spray(Start,Tip,Side,Colour*float(R(.8,1.28)),false);
            }
        }
    }
    void Sedge(){
        const FVector Z=FVector::UpVector;
        for(int i=0;i<28;i++){
            const FVector D=Dir(R(0,Tau)),P=Dir(R(0,Tau))*R(0.,.34),W=(Z^D)*R(.008,.044);
            const auto Col=Mix(RGB(0x637339),RGB(0xc9ae65),R(.0,1.));
            auto A=Pt(P-Z*.17-W,D,Col*.39f),B=Pt(P-Z*.17+W,D,Col*.39f),C=Pt(P+Z*R(.31,1.)+D*R(.06,.45),Z,Col);
            Tri(A,B,C);
        }
    }
    UStaticMesh* Build(UMaterialInterface* M){
        UStaticMesh* Mesh=NewObject<UStaticMesh>();
        Mesh->GetStaticMaterials().Add(FStaticMaterial(M,TEXT("Colour")));
        UStaticMesh::FBuildMeshDescriptionsParams Params;
        Params.bFastBuild=true;Params.bBuildSimpleCollision=false;
        return Mesh->BuildFromMeshDescriptions({&Description},Params)?Mesh:nullptr;
    }
};



#include "Arboretum.inl"

static void Woodland(AActor* Owner,UMaterialInterface* Fallback){
    TArray<FTransform> Groups[14];
    FRandomStream Stream(718346);
    auto R=[&](double A,double B){return A+Stream.FRand()*(B-A);};
    auto Place=[&](int Kind,double X,double Z,double H,double Width,double Height){
        Groups[Kind].Emplace(FRotator(0,R(0,360),0),Site(X,Z,H),FVector(Width,Width*R(.84,1.18),Height));
    };
    FBotanicalSet Species;
    auto* Foliage=Material(TEXT("Wildwood"),Fallback);
    const bool Ready=Species.Load();
    if(Ready)PlantedContours(Owner,Species,Foliage,Groups);
    else UE_LOG(LogTemp,Warning,TEXT("Botanical source file unavailable. Using legacy tree shapes."));
    if(!Ready)for(bool Far:{false,true}){
        const double Span=Far?2370.:645.,Step=Far?11.3:8.7;
        for(double I=-Span;I<Span;I+=Step)for(double J=-Span;J<Span;J+=Step){
            double X=I+Step*R(.04,.96),Z=J+Step*R(.04,.96);
            double Radius=FMath::Sqrt(X*X+Z*Z),D=Boundary(X,Z),Edge=Bank(X,Z);
            if(Radius>Span||Far!=(Radius>=645.)||D<7||Edge<4)continue;
            if(FMath::Abs(Z+707)<23&&X>-1570.&&X<580.)continue;
            const double Grove=.43+Noise(X,Z,96)+.49*Noise(Z,X,30)+.23*Noise(X,Z,227);
            if(R(0.,1.)>Grove+(Edge<29?.22:0.)+(D<48?.17:0.))continue;
            const double H=StandGrade(X,Z);
            if(H>R(210.,390.))continue;
            bool Conifer=Far||R(0,1)<.43+.24*Noise(Z,X,79)+H*.005-(Edge<31?.33:0.);
            int Kind=Far?Stream.RandRange(9,10):Conifer?Stream.RandRange(0,2):Stream.RandRange(3,6);
            double Size=R(9.,20.)*(Conifer?1.21:1.)*(Far?1.27:1.);
            Place(Kind,X,Z,H-(Far?1.6:.37),Size*R(.92,1.34),Size);
            if(!Far&&R(.0,1.)<.27){
                X+=R(-4,4);Z+=R(-4,4);
                Place(Stream.RandRange(7,8),X,Z,StandGrade(X,Z)-.22,R(2,5),R(1.2,4.1));
            }
        }
    }
    for(double Z=-1020.;Z<1020.;Z+=1.35){
        // Bisect from inside the channel to each bank, even at the bends.
        for(int Sign:{-1,1}){
            double A=Channel(Z),B=A+Sign*112.;
            for(int i=0;i<13;i++){
                double X=(A+B)*.5;
                if(Bank(X,Z)>0.)B=X;else A=X;
            }
            if(FMath::Abs(Bank(B,Z))>1.)continue;
            for(int j=0;j<5;j++){
                const double X=B+Sign*R(-1.,6.),Q=Z+R(-1.,1.);
                if(Boundary(X,Q)<4.)continue;
                const double H=StandGrade(X,Q);
                if(j<2){
                    const double Size=R(.37,1.87);
                    Place(Stream.RandRange(11,12),X,Q,H-.07,Size,Size*R(.45,1.04));
                }else if(H>Water-.2&&Noise(X,Q,14)>-.12){
                    Place(13,X,Q,H,R(.45,1.45),R(.45,1.36));
                }
            }
        }
    }
    // Short cut grass stays outside the build boundary. Thicker groups follow
    // the verge so walking views have foreground detail without hiding ports.
    for(int j=0;j<8600;j++){
        double X=R(-1535,335),Z=R(-634,634);
        if(j%2==0)X=-600.+(j%4==0?-1.:1.)*R(911,938);
        else Z=(j%4==1?-1.:1.)*R(612,637);
        if(Bank(X,Z)<3.||Boundary(X,Z)<-2.||Noise(X,Z,12.)<-.21)continue;
        const double Size=R(.18,.78);
        for(int k=0;k<8;k++){
            const double U=X+R(-.85,.85),V=Z+R(-.85,.85);
            Place(13,U,V,StandGrade(U,V)-.018,Size*.77,Size*R(.55,1.06));
        }
    }
    auto* Distant=Material(TEXT("RidgeTree"),Fallback);
    auto* Rock=Material(TEXT("Outcrop"),Fallback);
    auto* Blades=Material(TEXT("BankGrass"),Fallback);
    if(Ready)GroundCover(Owner,Species,Blades,Rock);
    for(int i=0;i<14;i++){
        const int Tag=Ready?(i==7?2:-1):(i==5?0:i==1?1:i==7?2:-1);
        if(Groups[i].IsEmpty()&&Tag<0)continue;
        FTreeShape Tree(8764+i*537);
        if(i>=9&&i<=10&&Ready){
            FTreeShape Far(81172+i*2151);
            RidgeCanopy(Tree,i==10,1);
            RidgeCanopy(Far,i==10,0);
            GroveBatch(Owner,LodPlant(Distant,{&Tree,&Far},.031),Groups[i],false);
            continue;
        }else if(i<3||i==9||i==10)Tree.Pine(i>=9,i==0||i==10);
        else if(i<9)Tree.Hardwood(i==6,i>=7);
        else if(i<13)Tree.Clump(FVector::ZeroVector,FVector(.74,.55,.48),RGB(i==11?0x777266:0x57574e),true);
        else Tree.Sedge();
        auto* M=i<9?Foliage:i<11?Distant:i==13?Blades:Rock;
        UStaticMesh* Mesh=nullptr;
        if(i<9){
            FTreeShape Medium(1773+i*91),Small(817+i*91);
            if(i==1){Medium.Pine(false,false);Small.Pine(true,false);}
            else{
                CrownLOD(Medium,false,false);CrownLOD(Small,false,true);
            }
            Mesh=LodPlant(M,{&Tree,&Medium,&Small},i==1?.21:.169,.065);
        }else Mesh=Tree.Build(M);
        GroveBatch(Owner,Mesh,Groups[i],i<9||i==11||i==12,i==13?5400:0,i==13?12200:0,Tag);
        UE_LOG(LogTemp,Display,TEXT("Valley grove %d, %d instances"),i,Groups[i].Num());
    }
}
}

AActor* BuildHeatworksValley(UWorld* World, UMaterialInterface* Fallback){
    using namespace HeatworksValley;
    auto* Owner=World->SpawnActor<AActor>();
    const auto Xs=Grid(false),Zs=Grid(true);
    Surface(Owner,Material(TEXT("Terrace"),Fallback),Xs,Zs,0);
    auto* Pad=Make<UProceduralMeshComponent>(Owner);
    Pad->ComponentTags.Add(TEXT("CivilPad"));
    Pad->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Pad->SetMaterial(0,Material(TEXT("Terrace"),Fallback));
    PadMesh(Pad,nullptr,0);Pad->RegisterComponent();
    TArray<double> River;
    for(double X=-1260.;X<=2180.;X+=X< -70.||X>965.?82.:4.)River.Add(X);
    River.AddUnique(300.);River.Sort();
    Surface(Owner,Material(TEXT("Riffle"),Fallback),River,Zs,1);
    const TArray<double> Sky={-64000.,64000.};
    Surface(Owner,Material(TEXT("Cirrus"),Fallback),Sky,Sky,2);
    Woodland(Owner,Fallback);
    Heights.Empty();GridX.Empty();GridZ.Empty();
    auto* Fog=Make<UExponentialHeightFogComponent>(Owner);
    Fog->SetFogDensity(.0026f);
    Fog->SetFogHeightFalloff(.018f);
    Fog->SetStartDistance(48500.f);
    Fog->SetFogInscatteringColor(FLinearColor(.24f,.37f,.52f));
    Fog->SetFogMaxOpacity(.90f);
    Fog->SetDirectionalInscatteringColor(FLinearColor(.10f,.08f,.055f));
    Fog->RegisterComponent();
    return Owner;
}

UStaticMesh* SitePlantMesh(AActor* Owner, int Key){
    if(!Owner||Key<0||Key>2)return nullptr;
    TInlineComponentArray<UInstancedStaticMeshComponent*> Found;
    Owner->GetComponents(Found);
    const FName Tag(*FString::Printf(TEXT("SitePlant%d"),Key));
    for(auto* P:Found)if(P->ComponentHasTag(Tag))return P->GetStaticMesh();
    return nullptr;
}

void EditYardTerrain(AActor* Owner,const float* Cuts,int Count){
    if(!Owner||Count<0||Count>512||Count%4!=0)return;
    TInlineComponentArray<UProceduralMeshComponent*> Meshes;
    Owner->GetComponents(Meshes);
    for(auto* Mesh:Meshes)if(Mesh&&Mesh->ComponentHasTag(TEXT("CivilPad"))){
        HeatworksValley::PadMesh(Mesh,Cuts,Count);return;
    }
}
FString YardSurvey(){return HeatworksValley::HeightMap;}

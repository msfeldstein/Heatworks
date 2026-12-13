// Control points for the river crossing, mill town and branch line.
// Positive Z faces downstream. Keep all approaches clear of the active pad.
static double RouteLevel(double X){
    return 12.*Blend(-148.,248.,X)+23.*Blend(986.,1460.,X);
}
static double EaseGrade(double X,double Z,double H,double Shore){
    if(X< -2510.||X>2260.||Z< -1830.||Z>1890.)return H;
    // West road, switchyard and loop around the freight approach.
    const double West=FMath::Max(FMath::Abs(X+1580.)-10.,FMath::Abs(Z)-869.);
    const double Rail=FMath::Max(FMath::Abs(Z-668.)-21.,FMath::Abs(X+890.)-1101.);
    const double Service=FMath::Max(FMath::Abs(X+746.)-22.,FMath::Abs(Z-688.)-96.);
    const double Landing=FMath::Max(FMath::Abs(X+540.)-155.,FMath::Abs(Z-694.)-39.);
    const double Flat=FMath::Min(FMath::Min(West,Rail),FMath::Min(Service,Landing));
    // Broad daylight cuts. Use the local height difference for the width of
    // the transition, avoiding artificial walls at the ends of the rail cut.
    const double Feather=FMath::Clamp(89.+1.53*H,98.,482.);
    double C=FMath::Lerp(-.098,H,Blend(.0,Feather,Flat));
    // Mill is raised above flood level. Road is carried across the floodplain
    // on piers. Keep the water and the benches under the steelwork unaltered.
    const double Town=FMath::Max(FMath::Abs(X-770.)-183.,FMath::Abs(Z-564.)-228.);
    const double East=FMath::Max(FMath::Abs(X-681.)-14.,FMath::Abs(Z)-1290.);
    C=FMath::Lerp(11.902,C,Blend(.0,Feather,FMath::Min(Town,East)));
    const double Road=FMath::Max(FMath::Abs(Z-777.)-11.,FMath::Abs(X+132.)-1900.);
    const double Waterway=FMath::Min(X-264.,570.-X);
    double Roadbed=RouteLevel(X)-.098;
    if(Waterway>0.)Roadbed=FMath::Lerp(Roadbed,FMath::Min(C,1.),Blend(1.,26.,Waterway));
    const double End=FMath::Max(-1792.-X,X-1477.);
    const double Lip=FMath::Abs(Z-777.);
    C=FMath::Lerp(Roadbed,C,Blend(.0,FMath::Lerp(48.,Feather,Blend(1030.,1400.,FMath::Abs(X))),Road));
    // Portal cuttings follow the same grades used by the moving vehicles.
    if(End>-29.){
        const double Cut=Blend(-24.,2.,End+FMath::Min(21.,Lip*.87));
        const double Rock=14.+Noise(X,Z,50.)*4.+.153*End;
        const double Shoulder=Blend(11.,35.,Lip);
        C=FMath::Max(C,Roadbed+Cut*Rock*Blend(214.,84.,End)*Blend(98.,34.,Lip)*Shoulder);
        if(End>69.)C=FMath::Lerp(C,H,Blend(69.,238.,End));
    }
    return FMath::Lerp(H,C,Blend(6.,29.,Shore));
}
static bool Reserved(double X,double Z){
    if(FMath::Abs(Z+707.)<24.&&X>-1581.&&X<597.)return true;
    if(FMath::Abs(Z-777.)<18.&&X>-2054.&&X<1780.)return true;
    if(FMath::Abs(X+1580.)<14.&&FMath::Abs(Z)<891.)return true;
    if(FMath::Abs(X-681.)<18.&&FMath::Abs(Z)<1300.)return true;
    if(FMath::Abs(X+746.)<24.&&Z>593.&&Z<788.)return true;
    if(FMath::Abs(X+540.)<165.&&FMath::Abs(Z-694.)<42.)return true;
    if(FMath::Abs(Z-668.)<21.&&X>-2000.&&X<205.)return true;
    if(X>587.&&X<953.&&Z>336.&&Z<798.)return true;
    return false;
}

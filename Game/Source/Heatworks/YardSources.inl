// Only selected by a custom yard design. Traditional source IDs, static
// tables, save schema and all campaign settings remain unchanged.
// SourceData order is thermal MW, steam MW, topping MW, bar(a), °C, reheat
// ceiling, reference net MW, overnight $/kW, fixed and variable O&M,
// sink MW, river m³/s and two illustrative dispatch benchmarks.
// See Hall/Outdoor/Sandbox/Supply.md for evidence and assumptions.
struct YardSupply {
    SourceData source;
    int family;
    double process, ventilation, treatment, services;
    double designFlow,cwBore,wetPump,wetFans; // kg/s, m, MW, MW
};
static constexpr YardSupply YardCatalog[]={
    {Sources[NuclearPWR], NuclearPWR, 24,6,4,13,1470,5.6,15,7.5},
    {{3926,3926,0,71.7,287.457,270,1315,7861,156.20,2.52,2650,79,1260,1210},
      NuclearPWR, 6.0,3.5,2.0,6.5,1900,6.1,17.3,8.65},
    {{870,870,0,71.7,287.457,270,300,8936,121.99,3.19,590,18,280,267},
      NuclearPWR, .8,1.7,1.1,3.9,425,2.9,3.85,1.92},
    {{2155.9,2064,0,47,260.103,245,665,7861,156.20,2.52,1450,43,620,594},
      NuclearPWR, 17,3.1,2.9,6,1033,4.5,9.46,4.73},
    {{1700,1683,0,159,538,538,595,7861,156.20,2.52,1080,32,560,535,true},
      NuclearPWR, 21,3,2,5,630,3.85,7.04,3.52},
    // 50 MWe EIA AEO2020 BFB case. No reheater in this boiler.
    {{194.89,151.03975,0,104.44,510,0,50,4097*304.7/255.657,125.72*304.7/255.657,4.83*304.7/255.657,107,3.1,50,46},
      CoalSteam, .58,1.55,.48,.85,55,1.25,.69,.36},
    // 50 MWth salt-to-water heat exchanger train, 2% thermal loss.
    {{50,49,0,116,540,540,19.9,7912*304.7/292.655,74.6*304.7/292.655,4*304.7/292.655,34,1.04,18,16},
      CoalSteam, .42,.08,.03,.33,16,.81,.221,.115}
};
static constexpr int YardSupplyCount=int(sizeof(YardCatalog)/sizeof(*YardCatalog));

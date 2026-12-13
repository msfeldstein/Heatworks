using UnrealBuildTool;
public class HeatworksHallTarget : TargetRules {
    public HeatworksHallTarget(TargetInfo target) : base(target) {
        Type=TargetType.Game;
        DefaultBuildSettings=BuildSettingsVersion.Latest;
        IncludeOrderVersion=EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HeatworksHall");
    }
}

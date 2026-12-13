using UnrealBuildTool;

public class HeatworksTarget : TargetRules
{
    public HeatworksTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Heatworks");
    }
}

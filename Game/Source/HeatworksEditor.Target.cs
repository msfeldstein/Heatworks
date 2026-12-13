using UnrealBuildTool;

public class HeatworksEditorTarget : TargetRules
{
    public HeatworksEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Heatworks");
    }
}

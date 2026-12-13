using UnrealBuildTool;
public class HeatworksHallEditorTarget : TargetRules {
    public HeatworksHallEditorTarget(TargetInfo target) : base(target) {
        Type=TargetType.Editor;
        DefaultBuildSettings=BuildSettingsVersion.Latest;
        IncludeOrderVersion=EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HeatworksHall");
    }
}

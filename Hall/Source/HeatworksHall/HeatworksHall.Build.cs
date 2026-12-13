using UnrealBuildTool;
public class HeatworksHall : ModuleRules {
    public HeatworksHall(ReadOnlyTargetRules target) : base(target) {
        PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core","CoreUObject","Engine","InputCore" });
        PrivateDependencyModuleNames.AddRange(new[] { "Slate","SlateCore","WebBrowser","MeshDescription","StaticMeshDescription","MeshConversion","ProceduralMeshComponent" });
        // CEF consumes a physical local file. Only ship the production controls.
        RuntimeDependencies.Add("$(ProjectDir)/Content/Controls/yard.html",StagedFileType.NonUFS);
        RuntimeDependencies.Add("$(ProjectDir)/Content/Controls/Studio/*.png",StagedFileType.NonUFS);
        RuntimeDependencies.Add("$(ProjectDir)/Content/Controls/Stations/*.png",StagedFileType.NonUFS);
        if (Target.bBuildEditor) {
            RuntimeDependencies.Add("$(ProjectDir)/Content/Controls/index.html",StagedFileType.NonUFS);
        }
    }
}

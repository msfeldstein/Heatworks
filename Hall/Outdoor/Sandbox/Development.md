# Outdoor Works • Sandbox development cycle

The December 12 starting point is the Studio build on Unreal Engine 5.9. The original 600 × 400 m parcel has space for a single heat source and condenser group. Saved selections keep part IDs within one assembly. Duplication creates a nearby copy but has no placement preview. Branches share one heat supply. The default nuclear island depicts a full-size four-loop American PWR. A separate [starting report](../Studio/native_results.json) records performance. The pre-work checkpoint was checked byte for byte against 283 project files. A separate read-only copy protects the player's edited draft.

## Work sequence

1. **Construction workspace.** Make the buildable site nine times larger, support repeatable assembly placement, retain connections and site geometry across edits, and make movement, alignment and unit selection easy at very different scales. Separate reusable designs from the active draft.
2. **Station engineering.** Give additional steam supplies distinct thermodynamic boundaries, building shapes and sizing. Add illustrated cutaways, equipment alternatives, new placement and connection opportunities and testable power and cost consequences.
3. **Valley and presentation.** Extend the native map beyond the enlarged plot. Improve the terrain, river, forests, distant scenery and site, with industrial architecture, readable scale, walkable and aerial views, lighting and efficient geometry delivery.
4. **Integration.** Build playable reference yards, check direct input in the actual engine, review images at different resolutions, measure runtime and numerical behavior, validate save compatibility and provide a local guide. Changes apply to the sandbox. Utility career logic, contracts and player progression stay outside the work.

## Design references

The models depict fictional civilian power stations. The goal is to recognize the scale and energy path when orbiting, inspecting equipment and stepping into a model cutaway. The interiors are teaching sections and omit operational plant layouts.

- [US NRC commercial PWR and BWR illustrations](https://www.nrc.gov/education-regulatory-research/the-student-corner/multimedia/animated-images-of-plants-pwr-and-bwr) and [boiling water system overview](https://www.nrc.gov/reading-rm/basic-ref/students/for-educators/03.pdf#page=2) establish the direct and indirect steam cycles.
- [GE Hitachi ABWR general description, Appendix A](https://nuclear.gepower.com/content/dam/gepower-nuclear/global/en_US/documents/ABWR%20General%20Description%20Book.pdf#page=129) gives 3,926 MW thermal and a 7.17 MPa operating pressure as reference points for the large BWR.
- [GE Vernova BWRX-300 general description, table 21-2](https://www.gevernova.com/content/dam/gevernova-nuclear/global/en_us/documents/carbon-free-power/005N9751-BWRX-300-General-Description.pdf#page=123) and [IAEA ARIS](https://aris.iaea.org/api/DSR/Download?DSRRequestId=60#page=6) give a smaller natural-circulation example at 870 MW thermal with about 300 MW electrical export.
- [IAEA TRS 407, table LXVI](https://www-pub.iaea.org/MTCD/publications/PDF/TRS407_scr/D407_scr3.pdf#page=121) gives CANDU 6 steam delivery near 4.7 MPa, an internal containment diameter of 41.46 m and a 46.02 m above-grade height. [IAEA TECDOC 2058, table 4](https://www-pub.iaea.org/MTCD/Publications/PDF/TE-2058web.pdf#page=21) distinguishes reactor thermal output from heat passed to the steam plant.
- [UK national report, Annex](https://www.iaea.org/sites/default/files/national_report_of_the_united_kingdom_for_the_8th_review_meeting.pdf#page=187) describes the contrast between saturated-water reactors and the superheated steam cycles of gas-cooled plants.
- [EIA AEO2025 capital cost study](https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=112) supplies a US small modular nuclear cost proxy. These are scenarios with reference years and scope, not supplier bids.


## Delivered milestones

| Area | Result | Evidence |
|---|---|---|
| Workbench | Selection plans, full-unit plans, arrays, connector placement, shaft fitting, point alignment, cable and pipe studies, interference checks and source-aware undo | [Player guide](Guide.md) |
| Process engineering | Five reactor supplies, biomass and solar thermal, configurable towers, transformers, transmission and energy storage | [Supply](Supply.md) · [Thermal](Heat.md) · [Electrical](Electrical.md) |
| Station operations | Independent blocks, aggregate economics, weather and outage trials, makeup constraints and power matching | [Dispatch](Dispatch.md) |
| Site construction | Expanded parcel, service-road planner, enclosures, elevated walkways and racks, freight and landscape elements | [Build guide](Guide.md) |
| Presentation | Native terrain, river and woods, animated vehicles and freight, valley survey, walking surfaces and saved flythroughs | [Valley guide](Valley.md) |
| Delivery | Seventeen editable designs, verified blueprint and named saves, Development and Shipping target builds | [Gallery](Gallery.md) · [Test record](Verification.md) |

The final integration pass corrected an old limit on remote river conduits, kept temporary forecast data out of station saves, reserved the mirror-field service aisle, verified full-unit placement and added a live preview of site work. Cycle checks and the larger interactive runs are recorded separately so numerical accuracy and camera performance can be assessed independently.

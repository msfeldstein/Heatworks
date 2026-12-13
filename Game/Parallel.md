# Heatworks 0.8 • Parallel turbines, blade rows and equipment costs

[Play Heatworks](<../Play Heatworks.html>) · [Workshop](<../Parallel trains.png>) · [Train B chart](<../Branch chart.png>) · [Finance](<../Train costs.png>)

## Try two different turbine trains

1. On the starting site connect **Feed pump** to **Boiler**, then choose **Heater train → Open**. Open **Design → Build turbine & heaters**.
2. Click **+ Parallel train**. This copies A to B and selects B. Change B to **40%**. A gets the rest. Select a train by clicking its name. To add C, copy either train. B and C together must leave some steam for A. The selected train can be configured even if the layout currently fails.
3. On B, choose **Rows** on T1 and click **+ Stator & rotor** twice. Change the first stationary blade efficiency to **94%**. On **T2** change reheat to **465 °C**. The starter T1 reheat remains at 540 °C. This gives train B four explicitly modeled blade rows inside its first section and two reheaters across the train.
4. Under the default mild-weather coal retrofit, expect **180.69 MW** net, **36.14%** plant efficiency and about **$7.56M/year** after capital recovery. Check the individual shaft powers on the train tabs. The annual result is lower than on the original one-train site despite slightly higher output.
5. Set the first rotor outlet to **25 bar**. This is below T1's final pressure of 30 bar. The workshop identifies train B, T1 and the offending rotor. The station can be saved but cannot run. Restore an intermediate value such as **65 bar** and apply.
6. Open **Cycle charts → Steam path** to inspect each train and export its states. Numbers at the top are whole-plant results. Pin A, then switch to B to see both trajectories. **Finance → Turbines & reheat** shows the cost changes.
7. Save copy stores all branches, row settings and shares in the train library. The main Save also records the site, source, installed equipment and operating settings. Older single-train saves open as train A. **Remove B** or **Remove C** returns its steam to A. Removing B renames C to B.

## Steam allocation

Each of up to three branches can have 1–16 sections, 0–12 feedwater heaters, different casing groups, reheats, extraction taps and drain routes. A branch has its own return train. The inlet, exhaust pressure and heat source are shared. The site uses the union of the selected HP, IP and LP casing groups as a common piping corridor. The 3D model shows the parallel casings on each tile. The workshop diagram describes the selected branch.

The solver evaluates each branch per kilogram of live steam. For mass shares f and specific heat inputs q, main steam flow is the available steam heat rate divided by the sum of f × q, with the original gas HRSG cap and geothermal flash-flow rule retained. Pump work, turbine work, bleeds, heat rejection and reheat duty are mass weighted. Exhaust enthalpy is mixed using remaining exhaust flow. The steam generator, combustion turbine, source fuel and common station loads are counted once. River cooling uses total rejection. A branch with excessive moisture triggers a warning even when another branch has drier exhaust.

Process extraction is allocated in proportion to steam available at the last inlet on each branch. It requires at least two sections on every branch. Backpressure uses a common process header. Each branch must solve before the plant can start. Cross-branch bleeds, independent condensers, separate generators and isolation of a failed branch are outside the current model.

## What a row does

Within one section, add up to eight stationary and rotating pairs. A new pair initially splits the last stage at an intermediate pressure. Set each intermediate discharge in absolute bar. The last rotor is tied to the section outlet or the plant exhaust. Use **Use section η** to clear these pairs. Each subsequent stage starts at the preceding rotor's calculated outlet state.

The [steam turbine discussion in Perry’s Chemical Engineers’ Handbook](https://schneider.cheme.cmu.edu/Files/Perry%27s%20Chemical%20Engineers%27%20Handbook%207th%20Edition/29.%20Process%20Machinery%20Drives.pdf#page=18) describes stationary nozzles, moving blades and reaction. The game uses a simplified energy split for each pair.

- Let D be the isentropic enthalpy drop to rotor outlet pressure, in kJ/kg. R is the selected reaction fraction.
- The stator converts (1 − R) × D to jet energy with the specified stator efficiency. The indicated jet speed is the square root of 2,000 times this jet energy. The stator supplies no shaft work.
- The rotor receives this jet energy plus R × D. Rotor efficiency sets shaft work. The difference between D and shaft work is the sum of the two displayed row losses. Losses reduce work and remain in the steam. Outlet enthalpy equals inlet enthalpy minus work.
- A row carries the flow entering that section. Bleed, moisture separation and reheat follow its last rotor. Shaft power is calculated before generator losses. The chart marks intermediate rotor exits. The final rotor shares the section outlet marker.

These are effective row parameters. The model does not solve blade profiles, incidence, velocity triangles, tip leakage, stresses, RPM limits or residual exit swirl. The blade sketch is schematic.

## Equipment price basis

All game amounts use approximate 2023 USD. [DOE NETL’s AUSC study](https://netl.doe.gov/projects/files/DevelopmentofAdvancedUltraSupercriticalAUSCPulverizedCoalPCPlants_111120.pdf) reports an installed steam turbine generator and accessories account of $244/kW in exhibit 3-60, account 8.1 for case 3. Its executive summary, exhibit ES-4, shows whole-plant costs of $2,019/kW for case 1 and $2,231/kW for case 5, a single versus double reheat comparison. The study uses 2018 dollars. We apply a [BLS CPI-U](https://www.bls.gov/regions/mid-atlantic/data/ConsumerPriceIndexAnnualandSemiAnnual_Table.htm) ratio of 304.7 / 251.107. This is a general inflation proxy.

**The allocations below are game assumptions.** The study does not quote individual blade rows or isolate the cost of a reheater. Component-specific offers would be needed for investment decisions.

- The turbine reference uses $244/kW. A reheater loop uses 25% of the $212/kW whole-plant difference, or $53/kW before inflation. The same coal-derived proxy is used across steam technologies. Steam-side reference capacity is rated net MW less gas turbine MW, converted to kW. It does not change with weather or dispatch.
- For each branch the size multiplier is 0.20 + 0.80 × steam share. The fixed portion prices duplicated equipment. Apply that multiplier to each reheat loop and the turbine reference. Turbine cost also scales by 1 + 0.035 × (section count − 3) + 0.003 × explicitly modeled pair count. Explicit pairs carry a customization premium. Changing a row efficiency alone has no extra price. Standard controls count casing groups, while custom controls count the individual editable sections.
- A new build replaces the embedded three-section turbine and one-loop allowance, or zero loops for flash. The game adds only the signed difference. **Retrofit → Already installed** can assume the reference turbine with reheat, the turbine alone or neither. Each category charges only spending above the applicable allowance. Removing equipment yields no resale credit. The full-plant comparison ignores existing equipment.
- Incremental O&M uses 1.5% of the signed hardware change per year. Capital recovery uses 20 years at 7% real. Each heater retains its existing type-specific cost. Small parallel heater banks receive no size discount. The costs exclude branch-specific civil work, valves, piping inside each casing group, alloy selection and detailed heat-exchanger sizing.

## Checks

Run **node Tools/test_parallel.js** from Game. It checks 1,440 three-branch combinations across the four sources, all three coal steam classes, six cooling choices, five extraction choices, two investment scopes and four flow splits. Additional cases cover duplicated trains, unequal specific heat inputs, single-section and multisection branches sharing a site, process headers, different installed allowances, rotor and stator losses, invalid pressures, excessive flow allocation, save bounds and annual cost reconciliation. **Tools/test_play.js** exercises the browser workflow on a separate local copy. The earlier regression suites still apply.

The browser includes the workshop and branch charts. The shared C++ model compiled in native and WebAssembly builds. The Unreal interface has not been updated for these workshop controls or verified in the editor.

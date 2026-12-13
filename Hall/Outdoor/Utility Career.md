# Alder Valley • Utility Career

You have one calendar year to turn Riverbend into a regional power company. Open **Utility career** in the Outdoor Works toolbar. Choose **Cooperative** for a first playthrough. Reopening the career resumes your most recent checkpoint.

## Your first three decisions

1. **Price a contract.** Compare Town and County. Each card shows the forecast after expenses, including the penalty on unmet demand. Open the block totals below the map for a breakdown of power delivered, energy curtailed and losses.
2. **Check summer.** Click the month in the top bar to see the year. Riverbend uses a wet cooling tower. It cannot operate under the July and August water limit as built. North Fork and Eastgate have hybrid cooling. Ash Springs uses air cooling.
3. **Operate or delegate.** Review the month and choose automatic dispatch or select a working station to take its eight-hour peak shift. Inspect the account before advancing. Committed months are final.

**Try a bid through December.** Open the month selector and switch contracts with the arrows. The forecast uses your current fleet, work orders, line upgrades and storage policy. It rolls wear and forced outages forward with no new projects. A failed cash balance ends the projection. Choose a bid for this month only or close the outlook without changing your plan.

The map shows the peak on a normal day. Block totals under it are monthly averages that include days off for maintenance and breakdowns. Line limits apply to sending-end MW before losses. A station can be physically healthy and still sit idle because the available line capacity cannot fit its lowest feasible setting.

## Board targets

| Target | Cooperative | Independent |
|---|---:|---:|
| Starting cash | $18M | $12M |
| Energy delivered | 2.20 TWh | 3.95 TWh |
| Share of orders delivered | 94% | 97% |
| Net earnings | $10M | $24M |
| Stations under contract | 2 | 3 |

Meet every target and finish December solvent. Negative cash at settlement ends the year immediately. Reliability is the ratio of cumulative energy delivered to cumulative energy ordered. The monthly percentages carry more weight in months with higher demand.

## Planning the fleet

**Contracts** offers six demand levels. The three eight-hour blocks call for 64%, 100% and 83% of peak power, respectively. Multiply the displayed base tariff by 0.81, 1.26 and 1.00 for the three rates. Excess generation earns nothing. Shortfalls cost $125/MWh in addition to lost sales.

**Favor margin** minimizes variable cost and shortfall charges net of revenue. Very small shortfalls may cost less than starting another station. **Favor delivery** adds a $2,000/MWh planning preference for meeting demand. This preference never appears as actual income. In either mode, the fleet planner considers off and all feasible 55%, 65%, 75%, 85%, 95% and 100% heat settings for each available automatic unit. Base load requests the highest setting that fits the line. Standby keeps a station idle. Fixed expenses continue.

**Stations** shows the lease deposit, monthly rent and fixed operating cost separately. Deposits tie up cash through December and still count as assets when computing net earnings. Open **Inspect operating points** for fuel plus variable O&M, makeup water, efficiency and output after house loads. Gas and coal prices follow monthly scenario multipliers.

**Grid** offers line reinforcement and up to four city battery modules. A 25 MW / 100 MWh module charges from spare overnight generation. Choose peak or evening discharge, or hold it out of service. Each leg is 95% efficient. Storage starts and ends each representative day empty. The planner tests eight storage levels up to the energy and power limits. It can increase overnight generation when that improves the chosen objective. Only delivered battery energy incurs the $3/MWh cycling charge.

**Ledger** shows operating results, lease deposits and capital decisions. Select a month to review the breakdown. At year end select the bars in the board report to revisit individual months.

## Design and service

Open the 3D workshop from an owned station. Use the same construction tools, diagnostics, pump curves and process schematic as the sandbox. **Use sandbox** brings in a copy of the current sandbox when the heat source matches the lease. **Review retrofit** checks the design, quotes the work and shows current and heatwave output. Try comparing different cooling arrangements before committing.

A design must still solve at full heat in mild weather. The career controls market and weather settings. Retrofit cost includes a $150,000 base expense plus positive changes in modeled installed cost and extra pump units. Removing equipment earns no resale value. Installed work is available immediately. Opening a quote does not commit it.

Service costs cash and three days of availability. It restores condition to 100% before monthly wear. Without service, condition below 58%, 40% and 20% causes two, seven and nineteen days of forced outage respectively. Water-cooled stations without a reserve circulating pump incur two additional days per forced outage. Outages run concurrently at month start. Running harder and suffering manual trips accelerate wear.

## Taking the peak shift

Your station starts near its planned setpoint. Follow the grid order with the heat controls. Assign repairs, resume for crew time, then reconnect when permitted. If fans fail, try a lower heat setting. A functioning standby pump may take over without a trip. A score above 70 earns a sliding premium up to $7/MWh of metered generation capped at the planned dispatch.

The planner repeats your actual five-minute intervals on each normal day. Other stations keep their scheduled output. Your machine still incurs costs for power that the line cannot accept. The network applies losses and the contract cap after it combines supplies. On days with scheduled or forced outages the planner handles all three blocks automatically. You may discard a shift before settlement.

## Saves and assumptions

Two alternating local files, `Utility-A.json` and `Utility-B.json`, live under `Hall/Saved/OutdoorDesigns`. Each stores a complete career. The game verifies each write and loads the latest valid generation. Your sandbox draft and library are separate. A new career replaces the active career. Uncommissioned workshop edits and unfinished shifts do not persist.

Alder Valley is fictional. The game uses Heatworks' steady-state solver and equipment cost model. The map, market, station leases, transmission and storage costs, condition rules, weather schedule, dispatch blocks and penalties are game assumptions. The network uses two radial corridors with fixed losses and transfer limits. It omits AC power flow, grid frequency, thermal startup dynamics, inter-day battery carryover and construction lead times.

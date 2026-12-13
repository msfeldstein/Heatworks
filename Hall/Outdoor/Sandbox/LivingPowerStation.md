# Living Power Station · 0.4 development contract

This is the work plan for dynamic operation. It is separate from the existing steady station dispatch trial and the five-minute shift game. Do not change campaign timing, data or accounting. Save controller configuration with the sandbox design. Runtime state, temporary trips and operating actions belong to the trial copy.

## Integration

1. Open a dynamic trial from the station controls. Preserve the original plant and camera on exit. Allow a running start referenced to the actual current operating point or a cold start with auxiliary supply. Keep instantaneous calculations available for comparison.
2. Sample load, pressure, exhaust, pump demand, thermal storage and station losses from the solved plant. Keep the same unit and equipment IDs across the yard, instrument list, process diagram, alarms and trends. Account for connected auxiliaries, steam customers and trips when evaluating the station.
3. Fixed simulation steps with explicit pause, step and speed. Keep the physics independent of frame rate. Test deterministic time advance, nonnegative inventories, motor rundown, generator acceleration, changes of load, weather, pressure and vacuum, warm and cold starts, grid synchronization and return to equilibrium after a disturbance.
4. Give each loop a measured signal, engineering units and range, sensor delay, calibration error, manual/automatic choice, setpoint, proportional gain, integral and derivative times, derivative filter, output clamps, tracking and rate limits. Include editable motor controls, logic conditions, permissives, hysteresis and delays. Distinguish controller demand from valve position or drive response.
5. Include a compact view of plant status in the yard and a larger operator display with configurable instrument positions, trends, setpoints, alarm time and acknowledgement. Exercise the operator's full workflow without restarting the game. Demonstrate excess gain causing sustained feedwater level oscillations, lower the gain and measure recovery using the trend buffer.
6. Record model assumptions, reference comparisons, limitations of reduced-order dynamics and Unreal test results. Retain the existing station, operation, P&ID, camera, save, solver, visuals and performance regression checks.

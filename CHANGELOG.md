# Changes

## 0.2.0 · 15 December 2026

Added a chronological replay that groups simultaneous expiries and carries earlier offers forward.

At minute 110 strict order gives Oak four seats. Under bounded bypass Pine already holds two seats, leaving only two available and Oak still waiting.

Added cumulative bypass counts for each waiting party through every future expiry, keeping the initial queue decision separate.

A five-seat party passed at minutes 4 and 10 receives its offer at minute 17. Its cumulative count is two while the initial decision records only one.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Compare strict queue order with bounded bypass for event waitlists where parties need seats together. Includes offline editing, example inputs, CLI, result exports and automated checks.

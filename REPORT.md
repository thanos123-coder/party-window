# Party Window

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Compare strict queue order with bounded bypass for event waitlists where parties need seats together.**

## Who would open it

At a community event you have three seats available. The first party needs four and the next needs two. Strict order leaves all three seats free. Allowing one bypass offers two seats while recording the skipped party.

## Follow offers through later expiries

At minute 90 Oak needs four seats but only three are free. The bounded rule offers two to Pine. Another seat may become available at minute 110. A fresh snapshot then allocates all four to Oak, which assumes no earlier offer went to Pine. Organizers need to see the consequence of acting now.

Added a chronological replay that groups simultaneous expiries and carries earlier offers forward.

Select `expiryTimeline` in **Results**. Read the timeline in order for each policy. Check firstOffers for when a waiting group receives its first offer. Remaining seats exclude any new commitments already made.

**Worked example** — At minute 110 strict order gives Oak four seats. Under bounded bypass Pine already holds two seats, leaving only two available and Oak still waiting.

## Research and comparison

* [Humanitix · Managing a waitlist](https://help.humanitix.com/en/articles/18320283-enable-and-manage-a-waitlist-for-your-event-new) — Tickets are reserved until an offer expires or the sale completes. A later availability check cannot reuse seats that have already been committed.

* [Tixr · Joining a waitlist](https://fansupport.tixr.com/en/articles/11085746-what-is-a-waitlist-and-how-to-join-one) — The documented process follows signup order and requires the complete ticket request to be fulfilled. This illustrates why an extra seat can change whether a large party fits.

A single snapshot answers who could be offered seats at the current minute. A chronological simulation can compare holding the queue with making a bounded bypass now, while carrying forward the offers made under each policy.

## Design and verification for version 0.2

Add an expiry timeline for each policy. Record the minute, seats released together, newly offered parties, remaining seats and first party still waiting. Make the assumed outcome of outstanding offers visible.

Begin with each policy’s current decisions. Reserve every new offer for the rest of the simulation. Group existing live offers by expiry and process groups chronologically, assuming they lapse unclaimed. At each step add those seats once and run the same whole-party rule on only the remaining queue. Track the first offer minute per party.

**Check this case** — Under strict order, Hill’s expiry at 110 increases three unused seats to four and Oak receives an offer. Under bounded bypass Pine already holds two seats and only two are available after Hill expires. Oak remains waiting. Two simultaneous expiries must be combined before choosing anyone.

The timeline is conditional. Existing holds could be accepted, new offers might expire and additional cancellations may occur. Seating adjacency cannot be inferred from seat totals.

**Implementation limits** — The timeline assumes existing live offers lapse unclaimed and every new offer remains reserved. It cannot infer seat adjacency.

## Follow-up review

Added cumulative bypass counts for each waiting party through every future expiry, keeping the initial queue decision separate.

Filter passHistory by party to see when other offers passed it. Use cumulativePasses in firstOffers to compare the total under each policy.

**Regression case** — A five-seat party passed at minutes 4 and 10 receives its offer at minute 17. Its cumulative count is two while the initial decision records only one.

A pass is counted for every later party offered seats ahead of someone. A single expiry can therefore add several passes.

## Alternate example · Hill reaches the expiry minute

At minute 110, Mill and Hill together release three seats. With one seat already free, both policies offer all four to Oak and skip nobody.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `totals` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — The bypass limit applies to each offer. Check each party’s total bypass count before approving a queue where the same large group waits repeatedly.

## Why build a separate tool

Model indivisible parties and expiring offers against released seats, showing exactly which skipped groups gained or lost a place under each policy.

Try that task with [pretix/pretix](https://github.com/pretix/pretix) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`event waiting list stars:>=1000`](https://github.com/search?type=repositories&q=event+waiting+list+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`event waiting list in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=event+waiting+list+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`settings`** — One row with freeSeats as uncommitted seats, now as whole elapsed minutes and bypass as the most earlier waiting parties a new offer may pass.

* **`parties`** — Use one unique party alias per row in queue order. Enter size as positive whole seats and expires as the expiration minute of an existing offer. Use zero for ordinary waiting parties. Existing offers already reduce freeSeats.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Release seats held by offers expiring at or before now and remove those parties. Preserve live offers. Replay the remaining queue twice. Under strict order stop at the first party that cannot fit. In the alternate run choose the first fitting party among the next bypass plus one waiting parties. Remove each offered party and repeat until no allowed party fits.

## What to do with the result

Use decisions to compare party outcomes, passes to identify every skipped group and totals for unused seats and offers. Advance now to the next expiry before rechecking.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`settings`** — `freeSeats` (number), `now` (number), `bypass` (number)

* **`parties`** — `party` (string), `size` (number), `expires` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`decisions`** · 5 → 5 rows. `party`, `size`, `expires`, `strict`, `bounded`, `bypassCount`, `changed`.

* **`passes`** · 1 → 0 rows. `policy`, `skipped`, `needed`, `offered`, `available`.

* **`totals`** · 2 → 2 rows. `policy`, `freeSeats`, `bypassPerOffer`, `released`, `held`, `newOffers`, `seatsOffered`, `unused`.

* **`expiryTimeline`** · 4 → 2 rows. `policy`, `minute`, `released`, `seatsBefore`, `offered`, `seatsOffered`, `passesAdded`, `cumulativePasses`, `remaining`, `firstWaiting`, `assumption`.

* **`firstOffers`** · 6 → 6 rows. `policy`, `party`, `size`, `firstOfferMinute`, `cumulativePasses`, `stillWaiting`.

* **`passHistory`** · 1 → 0 rows. `policy`, `minute`, `party`, `passesAdded`, `cumulativePasses`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Seats are counted together with no physical seating map. Repeated bypasses can disadvantage larger groups. The organizer approves the policy and contacts guests.

## Acceptance cases

The example leaves one free seat after bypass. An offer for two expiring exactly now releases both seats once. A later expiry releases none.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Offer the second party only after a bounded bypass
* Just before expiry neither queue can offer two seats
* Zero bypass makes policies equivalent
* Cannot split an invalid party
* Replaying an exported workspace preserves the original rows and result
* A one-party limit applies anew to each offer
* An offer to Pine now leaves only two seats when Hill expires later
* Simultaneous releases combine before bypass, including a zero-minute offer
* Each policy conserves seats and each party is offered at most once
* A large party bypassed now and at expiry retains both passes after a later offer

## Pilot before broader release

Replay a previous release window and compare groups skipped, unused seats and time to fill against the existing queue rule.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.

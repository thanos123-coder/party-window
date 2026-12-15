# Party Window

Compare strict queue order with bounded bypass for event waitlists where parties need seats together.

At a community event you have three seats available. The first party needs four and the next needs two. Strict order leaves all three seats free. Allowing one bypass offers two seats while recording the skipped party.

## Follow offers through later expiries

Added a chronological replay that groups simultaneous expiries and carries earlier offers forward. At minute 110 strict order gives Oak four seats. Under bounded bypass Pine already holds two seats, leaving only two available and Oak still waiting.

Added cumulative bypass counts for each waiting party through every future expiry, keeping the initial queue decision separate.

![Party Window offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `expiryTimeline` in Results. Read the timeline in order for each policy. Check firstOffers for when a waiting group receives its first offer. Remaining seats exclude any new commitments already made.

Filter passHistory by party to see when other offers passed it. Use cumulativePasses in firstOffers to compare the total under each policy.

The timeline assumes existing live offers lapse unclaimed and every new offer remains reserved. It cannot infer seat adjacency. A pass is counted for every later party offered seats ahead of someone. A single expiry can therefore add several passes.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Hill reaches the expiry minute** — At minute 110, Mill and Hill together release three seats. With one seat already free, both policies offer all four to Oak and skip nobody.

Choose **Compare examples** to load the second case and inspect `totals`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

The bypass limit applies to each offer. Check each party’s total bypass count before approving a queue where the same large group waits repeatedly.

## Input reference

- **`settings`** · One row with freeSeats as uncommitted seats, now as whole elapsed minutes and bypass as the most earlier waiting parties a new offer may pass.
  
  Headers — `freeSeats`, `now`, `bypass`
- **`parties`** · Use one unique party alias per row in queue order. Enter size as positive whole seats and expires as the expiration minute of an existing offer. Use zero for ordinary waiting parties. Existing offers already reduce freeSeats.
  
  Headers — `party`, `size`, `expires`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `decisions` · 5 sample rows
- `passes` · 1 sample rows
- `totals` · 2 sample rows
- `expiryTimeline` · 4 sample rows
- `firstOffers` · 6 sample rows
- `passHistory` · 1 sample rows

First row of `expiryTimeline` from the included example

```json
{
  "policy": "Strict",
  "minute": 90,
  "released": 2,
  "seatsBefore": 3,
  "offered": "",
  "seatsOffered": 0,
  "passesAdded": 0,
  "cumulativePasses": 0,
  "remaining": 3,
  "firstWaiting": "Oak",
  "assumption": "Existing holds lapse unclaimed and new offers stay reserved"
}
```

Use decisions to compare party outcomes, passes to identify every skipped group and totals for unused seats and offers. Advance now to the next expiry before rechecking.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv expiryTimeline
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace settings=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `party-window --demo`. Remove it with `npm uninstall --global party-window`.

## Method and limits

Release seats held by offers expiring at or before now and remove those parties. Preserve live offers. Replay the remaining queue twice. Under strict order stop at the first party that cannot fit. In the alternate run choose the first fitting party among the next bypass plus one waiting parties. Remove each offered party and repeat until no allowed party fits.

Seats are counted together with no physical seating map. Repeated bypasses can disadvantage larger groups. The organizer approves the policy and contacts guests.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)

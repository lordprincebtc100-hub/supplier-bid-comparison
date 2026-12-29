# Supplier Bid Comparison

[Open calculator](https://supplier-bid-comparison.humaneadage4096.chatgpt.site)

**Scenario** · Order volume rises by 10% (rounded up to units). The comparison keeps all other inputs fixed. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Pinned comparisons are temporary.

Compare supplier quotes for the same product, including delivery fees and minimum order sizes, to find the lowest total cost.

For each supplier, the calculator buys enough to meet both your needs and the minimum order. It shows the extra units and how much more each offer costs than the lowest bid.

## Minimum order crossover

For 100 units, a bid of 4 with a minimum of 150 costs 600. A bid of 5 plus 30 delivery wins at 530.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Related work: Inventory Reorder Planner](https://github.com/lordprincebtc100-hub/inventory-reorder-planner) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## How to use it

Intended users are procurement teams. Compare bids for the same product and currency. Enter unit prices, minimum purchase quantities and a flat delivery charge. Use zero for free delivery.

**Features** — Compare delivered costs including minimum quantities and flag every tied lowest bid. The result now shows the next higher whole-unit demand at which the lowest-bid set changes, including exact ties. Rates, minimums and flat delivery fees are held fixed. For the two-bid example (A at 4 with minimum 150; B at 5 plus 30 delivery), the bids tie at 114 units; at 115 units A wins. With three or more suppliers, the first crossover includes the actual lowest bids, not just every pairwise intersection. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Quality assessment, customs charges, currency conversion and procurement approval. No account, cloud sync or third-party integration.

## Worked example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. The first supplier requires 150 units at 4 each, costing 600. The second delivers 100 at 5 plus 30 freight for 530. The third totals 555.

The example passes when the headline reads **530.00**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Units needed | 1.0 to 1000000.0, up to 0 decimal places |

| Row field | Input |
|---|---|
| Unit price | 0.0 to 1000000.0, up to 2 decimal places |
| Minimum units | 0.0 to 1000000.0, up to 0 decimal places |
| Delivery fee | 0.0 to 1000000.0, up to 2 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. The current-price report is linear in the number of bids. Demand sensitivity enumerates pairwise piecewise-linear crossing candidates (quadratic worst-case space), then evaluates the complete winner set at each candidate in ascending demand order (cubic worst-case time); the input is bounded at 50 bids and the search stops at the first change. It does not scan each unit up to a million.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Minimum quantities are lower bounds, not pack multiples. Include all applicable fixed fees in delivery. A free bid is allowed. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

Confirm delivery commitments, taxes and quality independently. See the [deployment, data handling and recovery checklist](RELEASE.md).

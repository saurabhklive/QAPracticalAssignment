# QA Practical Assignment

Playwright + TypeScript UI tests for [SauceDemo](https://www.saucedemo.com) (Part 1), and a
record-comparison function with a CSV loader (Part 2). Everything runs on Playwright Test.

**Requirements:** Node.js 20 or later, and Git.

## How to run

### Part 1: UI tests

```bash
npm ci
npx playwright install chromium
npm run test:ui
```

Expected: `6 passed` (three login cases, sorting, checkout, slow user).

### Part 2: data comparison

```bash
npm ci
npm run compare
npm run test:unit
```

`npm run compare` prints the report for `data/expected.csv` against `data/actual.csv`.
`npm run test:unit` runs 34 unit tests. No browser is needed for this part.

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs both parts |
| `npm run test:headed` | Runs the UI tests in a visible browser, one at a time |
| `npm run test:slowmo` | Runs the UI tests in a visible browser with a 3-second pause after each action |
| `npm run test:firefox` / `npm run test:webkit` | Runs the UI tests in another browser (install it first with `npx playwright install firefox` or `webkit`) |
| `npm run test:slow-user:repeat` | Runs the slow-user test 10 times in a row |
| `npm run compare -- a.csv b.csv id --json` | Compares any two CSV files by any key column; `--json` prints the raw result |
| `npm run report` | Opens the HTML report from the last run |
| `npm run check` | ESLint and TypeScript type check |

### Configuration

Tests contain no URLs, browser names or passwords. They read settings from
[src/config/env.ts](src/config/env.ts), and any setting can be overridden with an environment variable:

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_URL` | `https://www.saucedemo.com` | Application under test |
| `BROWSER` | `chromium` | `chromium`, `firefox` or `webkit` |
| `HEADED` | unset | `1` opens a visible browser |
| `SLOW_MO_MS` | unset | Pause in milliseconds after each browser action, for watching a run |
| `SAUCE_PASSWORD` | `secret_sauce` | The public practice password shown on the login page |
| `SLOW_USER_TIMEOUT_MS` | `20000` | Maximum wait for `performance_glitch_user` |

Example in PowerShell: `$env:BROWSER='firefox'; npx playwright test --project=ui`.
In bash: `BROWSER=firefox npx playwright test --project=ui`.

## Folder structure

```
data/                     Part 2 sample input: expected.csv, actual.csv
test-data/                Part 1 test data: login-cases.json (drives the login test)
src/
  config/env.ts           Every setting in one place, with environment-variable overrides
  pages/                  Page objects, one class per screen
    components/Header.ts  Header shared by all logged-in pages (title, cart badge)
    BasePage.ts           "Am I on this page?" check shared by all logged-in pages
  fixtures/test.ts        Gives each test fresh page objects and a loginAs() helper
  data/users.ts           Practice user names
  utils/money.ts          Parses "$29.99" into cents
  compare/                Part 2: compareRecords, CSV loader, report formatter, CLI
tests/
  ui/                     Part 1: one spec file per scenario
  unit/                   Part 2: unit tests
playwright.config.ts      Two projects: "ui" (browser) and "unit" (no browser)
```

Why this layout:

- **Tests say what, page objects say how.** A spec reads as the scenario. Locators and page
  steps live only in `src/pages`, so a change to a screen means a change in one file.
- **Code, data and config are kept apart.** Test data lives in `test-data/` and `data/`, settings
  in `src/config/`. Adding a login case means adding a JSON entry, not code.
- **One runner for both parts.** Part 2 uses Playwright Test's `expect` without a browser,
  so there is one tool, one report and one `npm test`.

## Locator strategy

I locate elements by SauceDemo's `data-test` attributes (`getByTestId`, with `testIdAttribute: 'data-test'`
in the config). They exist for automation and do not change when styling or wording changes,
unlike CSS classes, XPath or element positions. Products are found by their visible name
(`InventoryPage.item(name)`), and the Add/Remove buttons inside a product card by their role and name.
Tests never depend on a product's position.

## Wait strategy

There are no fixed sleeps anywhere: ESLint fails the build on `waitForTimeout` (`playwright/no-wait-for-timeout`).
Every wait is tied to a condition:

- **Actions** (`click`, `fill`) wait automatically until the element can be used.
- **Assertions** use web-first `expect(locator)`, which retries until the condition holds or the timeout ends.
  For example, `InventoryPage.expectLoaded()` waits for the URL, the "Products" title and at least one product.
- **After an action, the test waits for the app to respond.** After "Add to cart" it waits for the
  button to change to "Remove". After sorting it waits for the dropdown to show the new value.
- **Reading a list that re-renders:** the sorting test uses `expect.poll`, which re-reads the prices until they
  are in the expected order or 5 s pass. It does not read once and hope the page has updated.
- **Slow user:** `performance_glitch_user` takes about 5 s to log in. The test uses the same
  condition-based check with a longer upper limit (`SLOW_USER_TIMEOUT_MS`, 20 s). It moves on as soon as
  the products appear. It passed 10 runs out of 10 with `npm run test:slow-user:repeat`.

## How Part 1 meets the requirements

| Requirement | Where |
| --- | --- |
| Data-driven login, 3 users, one test body | [tests/ui/login.spec.ts](tests/ui/login.spec.ts) runs once for each entry in [test-data/login-cases.json](test-data/login-cases.json) |
| Sorting checked in code, no hard-coded prices | [tests/ui/sorting.spec.ts](tests/ui/sorting.spec.ts): reads the prices before sorting, sorts that copy in code, and expects the page to show that order |
| Checkout totals | [tests/ui/checkout.spec.ts](tests/ui/checkout.spec.ts): prices are read from the product list, the badge must show 2, then item total = sum of the prices, and total = item total + the tax shown. Amounts are compared in whole cents, so floating-point rounding cannot cause a false result |
| Slow user without sleeps | [tests/ui/slow-user.spec.ts](tests/ui/slow-user.spec.ts) |
| Each test runs alone, in any order | Each test gets its own browser context and logs in itself. There is no shared state and no dependency between tests, and they run in parallel |
| Clear failure message and screenshot | Assertions carry messages (for example `item total should equal the sum of $29.99 + $15.99`). `screenshot: 'only-on-failure'` and `trace: 'retain-on-failure'` save a screenshot and a trace under `test-results/` |

## Part 2: expected result on the sample data

Output of `npm run compare`:

```
Missing (in expected, not in actual):    P1004
Unexpected (in actual, not in expected): P1006
Mismatched fields:
  P1003  premium: expected "980.00", actual "890.00"
  P1005  status: expected "Active", actual "Cancelled"

Result: 4 difference(s)
```

Why each row is, or is not, a difference:

| Key | Result | Reason |
| --- | --- | --- |
| P1001 | No difference | `1500.00` and `1500` are the same number; `Active` and `active` differ only in case |
| P1002 | No difference | `Ravi Kumar` and `ravi kumar` differ only in case; `2200.50` and `2200.5` are the same number. It is also in a different row position, which does not matter |
| P1003 | **Mismatch: premium** | `980.00` and `890.00` are different numbers (digits swapped) |
| P1004 | **Missing** | In expected.csv, not in actual.csv |
| P1005 | **Mismatch: status** | `Active` and `Cancelled` are different text |
| P1006 | **Unexpected** | In actual.csv, not in expected.csv |

The function returns data and never prints:

```ts
compareRecords(expected, actual, 'policy_id');
// → { missing: string[], unexpected: string[],
//     mismatched: { key, field, expected, actual }[] }
```

`formatReport()` turns that result into the text above. Mismatches keep the original values, so the
report shows exactly what was in each file.

## Assumptions

- **Language:** TypeScript for both parts, so the repository uses one language and one toolchain. The
  function is named `compareRecords`, the TypeScript form of `compare_records`.
- **Numbers:** a value counts as a number if it is plain decimal notation (`1500`, `1500.00`, `-3`, `.5`),
  after trimming spaces. Values such as `1,500`, `$1500` or `1e3` are compared as text. If only one
  side is numeric, both are compared as text.
- **Very long numbers:** numbers with more than about 15 digits can lose precision, so two long values
  that differ only in the last digits may count as equal. The sample data is not affected.
- **Keys:** keys are trimmed but case-sensitive (`P1001` and `p1001` are different keys), because they
  are identifiers rather than free text. A row with an empty key is an error.
- **Duplicate keys:** checked after trimming. The error is a `DuplicateKeyError` whose message names the
  key and the file it came from: `Duplicate key "P1001" in expected records`.
- **Columns:** a column present in one row but not the other is reported as a mismatch, with
  `(no value)` for the absent side. An empty string is a value, so it is not the same as an absent field.
- **Output order:** missing keys follow expected.csv order, unexpected keys follow actual.csv order, and
  mismatches follow expected.csv order. This keeps the output the same from run to run.
- **CSV:** UTF-8, comma-separated, with a header line. Quoted fields, CRLF line endings and a BOM are
  handled. I wrote a small parser instead of adding a library, because the task measures plain programming.
- **Checkout:** "any two products" are the Backpack and the Bolt T-Shirt, named in the spec, but their
  prices are read from the page. The tax rate is not assumed: the test checks total = item total + the
  tax shown, as the brief asks.
- **Wrong password:** the case uses `standard_user` with an incorrect password.

## What I would improve with more time

- Run the UI suite on Chromium, Firefox and WebKit in CI (today CI runs Chromium; the others work locally).
- Log in through `storageState` for tests where login is not under test, to make them faster.
- Check that tax follows the expected rate (8% on SauceDemo), as a separate test, if the rate were a
  confirmed business rule.
- Add more sort orders (high to low, name A–Z and Z–A) as a data-driven test.
- Let Part 2 accept configurable rules per column, for example case-sensitive columns or number tolerances.
- Add a pre-commit hook that runs lint and the type check.

## AI tools used

I used **Claude Code** (Anthropic) as a coding assistant, to:

- scaffold the project setup (Playwright config, ESLint, tsconfig, CI workflow),
- draft page objects and tests,
- help write the Part 2 code (`csvLoader`, `compareRecords`, `formatReport`) and its unit tests,
- add the slow-motion (`SLOW_MO_MS`) and full-screen settings for watching a run,
- check the finished project against the brief, including breaking behaviour on purpose to confirm the tests fail,
- explain the code to me step by step, so that I can walk through it and change it,
- draft and proofread this README.

I ran tests on my own machine and went through the code with the assistant's explanations.

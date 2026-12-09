# LeadFlow — Phase 2 Report

**Phase:** 2 — Leads, carry-over fixes, and display currency  
**Status:** Complete for the Phase 2 scope  
**Project:** Frontend-only LeadFlow demo

## 1. Summary of what was built

- Completed the Phase 1 carry-over fixes: responsive KPI wrapping, one desktop Add lead action, compact mobile right-panel content, clear follow-up KPI helper text, one accessible notification count, historical seed activity attributed to the assigned agent, and follow-up browser verification.
- Built the lead list with name/phone/property search, status/source/follow-up/owner-agent filters, removable filter chips, sorting, responsive cards and table, overflow actions, result count, and load more.
- Built create and edit forms with Nigerian phone and email validation, duplicate-phone warning, owner assignment, agent self-assignment, follow-up presets, Won/Lost outcome sheets, unsaved-change warning, toast feedback, and details navigation.
- Built lead details with contact actions, enquiry and date cards, dated notes, event timeline, follow-up scheduling, edit, and delete confirmation. Delete removes the lead and its associated events.
- Added NGN, USD, EUR, and GBP display currency selection, persistent settings, an exchange-rate service with a 12-hour local cache, offline fallback states, money formatters, and converted revenue/sale displays.
- Added a demo-data reset action in Settings. The app was left reset to the original 60-lead sample data and NGN display currency.

## 2. File/folder tree

```text
leadflow-demo/
├── AGENTS.md
├── README.md
├── NEXT_CODEX_PROMPT_PHASE_2.md
├── PHASE_0_REPORT.md
├── PHASE_1_REPORT.md
├── PHASE_2_REPORT.md
├── package.json, package-lock.json
├── docs/
│   ├── PRODUCT_BRIEF.md
│   └── reference.jpg
└── src/
    ├── App.tsx, main.tsx
    ├── components/
    │   ├── leads/LeadDetailsPage.tsx, LeadFormPage.tsx, LeadsPage.tsx
    │   ├── overview/OverviewPage.tsx, TrendChart.tsx
    │   ├── shell/ (navigation, profile, right panel, settings, app shell)
    │   └── ui/ (shared buttons, cards, inputs, sheets, dialogs, states)
    ├── context/DisplayCurrencyContext.tsx, UserContext.tsx
    ├── data/seed.ts, seed.test.ts
    ├── lib/ (selectors, currency, dates, phone normalization and tests)
    ├── services/ (leads, events, rates, settings, storage and tests)
    ├── styles/app.css, tokens.css
    └── types/index.ts
```

## 3. Assumptions made

- Current and previous calendar months use the browser’s local calendar. KPI delta labels describe absolute count changes, not percentage changes.
- Owner data includes all leads. Agent data includes only leads assigned to the selected agent; Overview events are then restricted to those visible leads.
- Interested, Meetings booked, and Sales closed values are current lead-status counts. Their deltas compare distinct leads with the matching status event in the current and previous month.
- There is no historical due-backlog snapshot in the demo. Due today and Overdue values therefore describe the current live backlog and have helper text rather than a monthly delta.
- The pipeline uses the distinct leads recorded at each stage (plus leads currently in that status). Stage conversion is the next stage count divided by the preceding recorded stage count. Leads can skip stages, so conversion can exceed 100%; a zero denominator displays “—”.
- Source conversion means Won leads for a source divided by all visible leads for that source. An empty source has no percentage.
- Revenue this month is the sum of sale values for Won leads whose `closedAt` is within the current month. All stored monetary values remain NGN.

## 4. Deviations from this prompt and why

- The activity created when a lead is deleted is removed along with that lead’s event history, matching the explicit delete requirement. A retained `lead_removed` audit event would conflict with that behavior.
- Reports are a later-phase surface. The currency context and formatters are ready, but this phase applies converted values to Overview and lead details/lists only.
- Browser testing verified create, note, edit, delete, persistence, role scope, currency switching, follow-up actions, and responsive behavior. Won/Lost sheets, validation messages, duplicate warning, offline failure presentation, and screen error/empty variants were verified by code inspection and unit/build checks, not by deliberately forcing each state in the browser.

## 5. Known issues / not done

- Live exchange rates require internet access for their initial fetch and refresh. When offline, a cached rate remains usable and shows its last-update time; without a cache, foreign-currency options are unavailable and NGN remains selected.
- The free provider may change availability or rate freshness over time. The UI identifies the provider and timestamp returned by the service.
- Reports currency display is outside Phase 2 and remains for its later phase.

## 6. How to run

From the `leadflow-demo` folder:

```bash
npm install
npm run dev
```

The final checks run for this report were:

```bash
npm run build
npm test
npm run lint
npm run format:check
```

All four passed in the original Phase 2 pass. After the duplicate-detection corrective pass, the final rerun passed with 7 test files and 38 tests.

## 7. Self-check against acceptance criteria

“Running” means the criterion was exercised in the browser or command line. “Reading” means it was checked in the implementation and related tests without forcing the corresponding runtime state.

| Criterion | Result | Verification |
|---|---|---|
| Step 0a: seven KPIs wrap without horizontal scrolling at wide desktop sizes | Pass | Running: 1280px and 1440px; all cards visible with the right panel open. |
| Step 0b: one prominent desktop Add lead button and mobile center “+” | Pass | Running: top-bar action and mobile button were checked; mobile button was fully visible/tappable at 390×498 and 390×844. |
| Step 0c: mobile right-panel content stays compact | Pass | Running/reading: narrow viewport checks plus responsive layout inspection; no full right-panel stack on mobile. |
| Step 0d: follow-up helper copy, with no due/overdue delta | Pass | Running: Overview showed “Needs a call today” and “Past their follow-up date”. |
| Step 0e: notification badge is a single total with a descriptive accessible label | Pass | Running: verified `6 due today, 8 overdue` and badge total `14`. |
| Step 0f: seed activity has correct agent attribution and historical spread | Pass | Running: seed test verifies event/lead agent match, newest-first order, at least eight dates, and at least three agents. |
| Step 0g: owner and agent can mark done/reschedule, with immediate refresh, persistence, event, then reset | Pass | Running: tested both actions as owner and as Amaka; checked KPI/list/bell changes after refresh and matching activity events. Reset restored 60 leads, 6 due, 8 overdue, 14 total, and NGN. |
| Overview works at 390, 820, 1280, and 1440px without horizontal page scroll | Pass | Running: checked page and `/styleguide` at each width, including scroll and open sheets/toasts; document width matched viewport width. |
| Full lead create/read/update/delete flow and persistence | Pass | Running: created a lead in under 3 seconds, opened details, added a dated note, edited it, refreshed to verify create and edit persistence, then confirmed deletion and event cleanup. |
| Role filtering is enforced in services/selectors | Pass | Running/reading: owner saw 60 leads; Amaka saw only 15; service list/get scope and selectors enforce assignment. |
| Validation, duplicate warning, Won/Lost sheets, delete confirmation, and loading/empty/error states exist | Pass | Reading: checked form/details/list branches and service behavior. Delete confirmation was also exercised in the browser. |
| Mobile lead cards do not produce horizontal page scroll | Pass | Running: checked `/leads` within the 390px page-width/overflow checks; mobile uses cards. |
| Adding a lead takes under 30 seconds with only required fields | Pass | Running: submitted a lead using only name and phone (source defaults to WhatsApp) in under 3 seconds. |
| Currency changes values, persists through refresh, and shows rate source/time | Pass | Running: fetched rates in browser, switched ₦704M to $528K with the ₦704,000,000 secondary amount, refreshed, and confirmed USD persisted. Source displayed `open.er-api.com`. |
| Offline currency fallback and conversion/cache behavior | Pass | Reading/tests: mocked-rate formatting, NGN passthrough, cache freshness/expiry, stale-cache failure fallback, and no-cache failure are covered by tests. Browser network failure was not forced. |
| Build, tests, lint, formatting, and browser console | Pass | Running: `npm run build`, `npm test` (6 files / 29 tests), `npm run lint`, `npm run format:check` passed; browser console had no warnings/errors. |

### Step 0 fixes and verification detail

- **a. Desktop KPI layout:** seven cards use a wrapping grid. Verified at 1280px and 1440px with the right panel visible and no horizontal overflow.
- **b. Add lead button:** removed the Overview heading duplicate; desktop uses the lime top-bar action. Mobile retains the raised center tab action. Checked at 390×498 and 390×844.
- **c. Mobile right panel:** full panel is hidden on narrow screens; activity can collapse and team is compact. Checked at narrow widths and by reading responsive rules.
- **d. Follow-up helper copy:** due and overdue cards have the requested helper lines with no delta. Verified in the running Overview.
- **e. Notification bell:** badge is due plus overdue and exposes a label such as “6 due today, 8 overdue”. Verified in the running Overview.
- **f. Seed activity:** events use the lead’s assigned agent, realistic historical dates, and newest-first order. Verified by the passing seed test and activity panel.
- **g. Follow-up actions:** owner and agent marked done and rescheduled. KPI, list, and bell updated; after browser refresh the changes remained and activity described the event. Finally reset the demo data and verified its original counts.

### KPI formulas implemented

- **Total leads:** number of visible leads. Delta = visible leads received this calendar month minus visible leads received last calendar month.
- **New leads:** number of distinct visible lead IDs with a `lead_created` event this month. Delta = that distinct-ID count this month minus last month.
- **Interested:** current number of visible leads with status `Interested`. Delta = distinct leads with an `interested` event this month minus last month.
- **Meetings booked:** current number of visible leads with status `Meeting Booked`. Delta = distinct leads with a `meeting_booked` event this month minus last month.
- **Sales closed:** current number of visible leads with status `Won`. Delta = distinct leads with a `won` event this month minus last month.
- **Follow-ups due today:** visible, non-closed leads with a next-follow-up date on the current local calendar date.
- **Overdue follow-ups:** visible, non-closed leads with a next-follow-up date before the current local calendar date.
- **Revenue this month:** sum of `saleValue` for visible Won leads with `closedAt` in this calendar month.

Positive monthly count deltas are green, negative deltas are red, and zero deltas are neutral. Follow-up KPIs intentionally have no monthly delta.

### Exchange-rate provider

The original Phase 2 pass used an NGN-base `open.er-api.com` request. That implementation is superseded by the corrective pass below, which uses the provider's USD-base endpoint and derives NGN display conversions from it.

## Corrective pass — A–I and K

### 1. Summary

- Owner-created leads now default to the owner as handler; agent-created leads stay with the current agent. Lead events record the current user as actor, and owner reassignment creates an `assigned` event. The 1280px Team panel and owner filters include **Owner (direct)**; agent scope continues to exclude owner-handled leads.
- Removed the duplicate page heading Add lead action from `/leads`; desktop uses the lime top-bar action, and mobile uses the raised center tab action. Fixed `Button` class merging so variant styles remain when a custom class is supplied.
- Reworked the leads filters into a compact toolbar with a count, removable chips, clear-all, and responsive filter panel. On 1024–1439px, Source and Sale value are hidden so core columns fit; phone formatting and date display now use shared helpers.
- Replaced native confirmation calls with the styled dialog, including form discard, delete, and demo reset. The lead form now reports custom inline validation for empty source and invalid email/phone.
- Changed currency fetching to the USD-base provider endpoint and updated conversions and tests. The rate selector retains the ₦ glyph button and shows the derived Naira-per-USD rate.
- Added dark autofill styling and widened the duplicate warning to span beneath the name/phone row.
- The browser test run ended with demo reset; the overview returned to 60 leads, 6 due today, 8 overdue, and NGN.

### 2. Files changed

```text
PHASE_2_REPORT.md
src/components/leads/LeadDetailsPage.tsx
src/components/leads/LeadFormPage.tsx
src/components/leads/LeadsPage.tsx
src/components/overview/OverviewPage.tsx
src/components/shell/RightPanel.tsx
src/components/shell/SettingsPage.tsx
src/components/ui/Button.tsx
src/lib/currency.ts
src/lib/currency.test.ts
src/lib/dates.ts
src/lib/phones.ts
src/lib/phones.test.ts
src/services/leadsService.ts
src/services/ratesService.ts
src/services/ratesService.test.ts
src/services/services.test.ts
src/styles/app.css
```

### 3. Assumptions

- The owner is stored as handler ID `owner`; **Me (Owner)** is the direct assignment choice. Agents remain restricted to their own handler ID.
- Compact visible dates use `20 Oct` across lists, cards, details, notes and activity; browser date inputs keep their native date control format.
- Currency quotes use the provider's USD-base rates; Naira-to-display conversion is `amountNGN / NGN-per-USD * currency-per-USD`.

### 4. Deviations

- The existing `/reports` route remains its prior placeholder. Owner-direct counts are present in the Team comparison panel and the lead handler filter; no separate Reports screen was added because this corrective pass explicitly excludes Phase 3 work.
- The supplied browser controls allowed a 1280×720 desktop viewport and a 600×500 in-app viewport. They do not expose viewport resizing, so 390px, 820px, 1440px, or the exact 390×498 and 390×844 device sizes could not be run directly.
- Offline cached-rate and no-rate behavior passed service tests. The in-app browser diagnostics expose console logs but no DevTools Network override, so offline mode was not forced in the browser.
- The browser diagnostics do not expose the DevTools Issues panel. Console logs were checked on the required routes, but Issues-tab entries could not be inspected or cleared through the available interface.

### 5. Known issues / not done

- The full Reports route is still a placeholder.
- Exact-width verification at 390, 820, and 1440px remains outstanding; 1280px was exercised at 720px height, and the short in-app view was 600×500.
- A transient Vite Fast Refresh error was captured while provider modules were being edited: **`Error: useCurrentUser must be used inside UserProvider`** (from `useCurrentUser`, followed by `AppShell`). The app recovered after a full reload; a clean browser tab then showed no console errors or warnings on `/`, `/leads`, `/leads/new`, or a lead details route. The provider nesting in `src/main.tsx` is intact, so I could not reproduce a persistent route error or attribute it to a code path at 390×498.
- Browser autofill styling was verified by reading the applied CSS selectors; actual saved-browser autofill credentials were not available to trigger Chrome's autofill paint.

### 6. How to run

```bash
npm install
npm run dev
npm run build
npm test
npm run lint
npm run format:check
```

### 7. Self-check against A–I and K

| Item | Result | Verification |
|---|---|---|
| A. Handler defaults, actor, reassignment, ownership and owner-direct comparison | Pass with report-screen deviation | Running: created an owner-handled lead and saw Tunde as creator; reassigned it and saw an `assigned` event by Tunde. Switched to Amaka and verified 15/15 visible leads and scoped activity. Unit tests cover owner/agent handler defaults, actor attribution, reassignment events, and agent visibility. Owner (direct) displayed as a Team row with count 0 after reset. |
| B. One prominent desktop Add action | Pass | Running at 1280×720: top bar showed a lime plus/Add lead button; `/leads` had no page-level duplicate. Mobile center action remains. |
| C. Table width, phone/date formats, priority columns | Pass at 1280; other requested desktop width not run | Running at 1280×720: source and sale-value columns were hidden, phone numbers stayed on one line, property truncated with ellipsis/title, and status/follow-up/handler remained visible. A screenshot check caught and corrected phone/property overlap and long status truncation. |
| D. Filters, active count, sort, chips and first row | Pass at available widths | Running: at 1280×720, search, Filters, Sort and first lead row were visible without scrolling. At 600×500, the filter panel opened; document scroll width matched client width. |
| E. Mobile header on short pages | Partial | Running at 600×500 on the Add form; header controls did not overlap or clip. Exact 390×498 and 390×844 checks were unavailable; responsive rules were read. |
| F. Console error and Issues tab | Partial | Captured exact transient message `Error: useCurrentUser must be used inside UserProvider` during Vite Fast Refresh; reload recovered. Running: a clean tab had no console errors/warnings across `/`, `/leads`, `/leads/new`, and `/leads/:id`. The available browser API cannot access DevTools Issues or emulate 390×498, so those two actions remain unverified. |
| G. Currency provider, conversions, persistence and offline states | Pass with browser-offline deviation | Running: fetched live USD-base rates, saw `1 USD = ₦1,332.82`, switched USD ($528K), EUR (€471K), GBP (£397K), back to NGN, and refreshed to verify USD persistence. Unit tests cover cache fallback and no-rate state. No browser DevTools offline override was available. |
| H. Delete/reset dialogs and native prompts | Pass | Running: delete opened the styled confirmation; confirm removed the lead and history. Reset opened the styled confirmation and restored seed data. Reading: no `window.confirm`, `window.alert`, or `window.prompt` calls remain in `src`. |
| I. Browser flow checks | Pass with offline limitation | Running: empty form showed name/phone/source errors; invalid phone/email showed inline messages; Won required a positive sale value and closing date and wrote a timeline event; Lost stored its reason and wrote an event; delete and reset were confirmed. Currency changes and refresh persistence were run. Cached/no-rate fallback is covered by service tests, not a DevTools offline browser run. |
| K. Autofill and duplicate warning placement | Pass with autofill trigger limitation | Running at 1280×720 and 600×500: duplicate warning appeared under the Name/Phone row across the form width, with amber border/icon, matching lead details and a View lead link; Save anyway created the record. Reading: autofill pseudo-classes use dark theme tokens; actual Chrome autofill credentials were unavailable to trigger. |

#### Exact currency provider response shape

The live USD-base response supplied `result`, `base_code`, `time_last_update_utc`, and a `rates` object. The app validates `result: "success"`, `base_code: "USD"`, and positive `rates.NGN`, `rates.EUR`, `rates.GBP`. The observed values during this run were approximately `NGN: 1332.82`, `EUR: 0.89`, and `GBP: 0.75`:

```json
{
  "result": "success",
  "base_code": "USD",
  "time_last_update_utc": "provider timestamp",
  "rates": { "NGN": 1332.82, "EUR": 0.89, "GBP": 0.75 }
}
```

The tests and app use `https://open.er-api.com/v6/latest/USD`; the cached snapshot stores `base: "USD"`, the provider rates, update time, and source name.

## Supplemental corrective pass — J. Duplicate detection

### Summary

- Added pure phone and name duplicate matching in `src/lib/leadDuplicates.ts`. Phone matching uses the existing Nigerian phone normalizer. Name hints compare case-insensitive, punctuation-insensitive name tokens without regard to word order.
- Add and Edit now check after typing settles, show results directly below Phone, exclude the current lead on Edit, and refresh the duplicate check again on submit.
- Phone matches receive an amber field border and stronger warning. Name-only matches are softer hints. Each result shows the lead’s name, property, status, handler, and a working “View lead” link.
- A phone match still allows saving, but opens a confirmation with “Open existing lead” and “Save anyway”.
- Added six test cases covering equivalent formats (`+234 813 876 3643`, `08138763643`, `2348138763643`, spaces/dashes), word-order-insensitive names, self-exclusion, distinct numbers, and empty input.

### Reproduction and diagnosis

I added a first lead with `08138763643`, then entered `+234 813 876 3643` on a second Add form. The old duplicate check did run and displayed the matching lead after the asynchronous list lookup completed; the reported failure was not reproducible in that run. I cannot claim a single confirmed cause for the original report. The old check had no debounce or submit-time recheck, so saving while its asynchronous lookup was pending could bypass the warning. The warning was also below the whole Contact field grid, after Email, which made it easy to miss. The updated submit-time check removes the timing gap, and the warning now sits directly under Phone.

### J acceptance self-check

| Check | Result | Verification |
|---|---|---|
| Equivalent phone formats match on Add | Pass | Running: created the first lead with `08138763643`; the second form entered `+234 813 876 3643` and showed the first lead. Unit tests also cover `2348138763643` and dashes. |
| Equivalent phone formats match on Edit and self is excluded | Pass | Running: Edit showed the other lead with the same number; the selector test confirms the edited lead itself is excluded. |
| Name hint ignores case and word order | Pass | Running: reversed the candidate name tokens and saw the softer hint. Unit test uses “Shitta Mustapha” and “mustapha shitta”. |
| No false positive for different numbers; spaces, dashes, empty input | Pass | Unit tests cover these cases. |
| Warning placement, severity, existing lead details, and link | Pass | Running: warning appeared below Phone with amber styling and lead name/property/status/handler; “View lead” opened the matching details page. |
| Save anyway keeps the duplicate lead | Pass | Running: submit opened the confirmation and “Save anyway” created the second record. Test records were removed with Reset demo data. |
| Build, tests, lint, format, browser console | Pass | Running: build, lint, format passed; 7 test files / 38 tests passed; no browser console warnings or errors. |


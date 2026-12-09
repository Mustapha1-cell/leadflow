# LeadFlow — Phase 1 Report

**Phase:** 1 — Overview dashboard  
**Status:** Complete  
**Project:** Frontend-only LeadFlow demo

## 1. Summary of what was built

- Built the mobile-first Overview with a role-aware greeting and subtitle, seven KPI cards, and owner-only monthly revenue in ₦.
- Added Needs attention tabs for due-today and overdue leads. Rows include prospect details, tap-to-call, WhatsApp, Mark done, and Reschedule with Tomorrow, In 3 days, Next week, and Custom date options.
- Follow-up actions optimistically update the page, persist through the lead service, write follow-up events, and refresh the Overview, alert counts, and wide-screen activity panel.
- Added the pipeline funnel, eight-week leads-versus-sales chart, source conversion bars, and five recent leads.
- Replaced wide-screen sample content with recent activity from events and an owner-only team summary. The notification button and panel show current due-today and overdue counts.
- Added pure metric selectors and tests. Split the Recharts view into a lazy-loaded file to keep the initial bundle below the build warning threshold.
- Completed the Phase 0 carry-over fixes listed in section 7.

## 2. File/folder tree

```text
leadflow-demo/
├── AGENTS.md
├── README.md
├── PHASE_0_REPORT.md
├── PHASE_1_REPORT.md
├── .prettierrc.json
├── eslint.config.js
├── package.json, package-lock.json
├── index.html, vite.config.ts
├── tailwind.config.js, postcss.config.cjs, tsconfig.json
├── docs/
│   ├── PRODUCT_BRIEF.md
│   └── reference.jpg
└── src/
    ├── App.tsx, main.tsx, vite-env.d.ts
    ├── components/
    │   ├── overview/
    │   │   ├── OverviewPage.tsx
    │   │   └── TrendChart.tsx
    │   ├── shell/
    │   │   ├── AppShell.tsx, BottomTabs.tsx, MobileHeader.tsx
    │   │   ├── navigation.tsx, PlaceholderPage.tsx, ProfileMenu.tsx
    │   │   ├── RightPanel.tsx, RoutesView.tsx, Sidebar.tsx
    │   └── ui/
    │       ├── Avatar.tsx, Badge.tsx, BottomSheet.tsx, Button.tsx, Card.tsx
    │       ├── ConfirmDialog.tsx, DatePicker.tsx, EmptyState.tsx, Field.tsx
    │       ├── IconButton.tsx, index.ts, Input.tsx, KpiCard.tsx, Modal.tsx
    │       ├── ProgressBar.tsx, SearchInput.tsx, Select.tsx, Skeleton.tsx
    │       ├── StyleGuide.tsx, Tabs.tsx, Textarea.tsx, Toast.tsx
    ├── context/UserContext.tsx
    ├── data/
    │   ├── seed.ts, seed.test.ts
    ├── lib/
    │   ├── selectors.ts, selectors.test.ts
    │   ├── currency.ts, currency.test.ts
    │   ├── dates.ts, phones.ts, phones.test.ts
    ├── services/
    │   ├── agentsService.ts, eventsService.ts, index.ts
    │   ├── leadsService.ts, resetDemoData.ts, services.test.ts, storage.ts
    ├── styles/
    │   ├── app.css
    │   └── tokens.css
    └── types/index.ts
```

## 3. Assumptions made

- The current local calendar month defines “this month” and the previous calendar month defines comparisons.
- Owner metrics use all leads; agent metrics use leads assigned to the selected agent. Events are filtered to those same visible leads.
- “Total leads,” “Interested,” “Meetings booked,” and “Sales closed” are current counts, including closed records in Total leads. “Sales closed” counts Won leads; Lost leads are not sales.
- Due-today and overdue card values show the live backlog. Their monthly deltas use unique scheduled leads grouped by the date in each follow-up scheduling event, because the demo does not keep historical backlog snapshots.
- The funnel counts leads recorded at each stage; leads can skip stages. Conversion is that stage’s unique lead count divided by the preceding stage’s unique lead count. A zero denominator displays “—”.
- Source conversion is Won leads from that source divided by all visible leads from that source. An empty source displays “—”.

## 4. Deviations from this prompt and why

- The follow-up KPI delta reflects follow-up scheduling volume by month, while the card value reflects the current due/overdue state. The seed data has no historical due-backlog snapshots, so the report makes the delta basis explicit in the card text.
- Add lead remains the Phase 0 Preview sheet. The working create/edit flow is in Phase 2.
- Funnel percentages can exceed 100% when leads skip a stage. The displayed note explains the skip behavior and the counts are based on recorded stage data.

## 5. Known issues / not done

- The rest of the Phase 2–5 screens remain placeholders, as expected at this phase.
- Data is stored in browser-local demo storage and is not shared between users or devices.
- Service tests verify follow-up event writes and stored values. I verified the UI wiring and sheet in the browser but did not click Mark done or save a reschedule in that browser session, to avoid leaving its demo data changed.

## 6. How to run

From the project folder:

```bash
npm install
npm run dev
```

Checks:

```bash
npm run build
npm test
npm run lint
npm run format:check
```

## 7. Self-check against each acceptance criterion

| Acceptance criterion | Result | Verification |
|---|---|---|
| Owner sees business totals; changing role scopes to the selected agent | Pass | Browser-tested: owner showed 60 leads; Amaka showed 15 and her own follow-ups. |
| Mark done/reschedule updates list and KPIs, writes events, and persists | Pass | Follow-up services and persistence tested; UI performs an optimistic update and refreshes selectors. No browser click-through of the saved action was performed. |
| Looks right at 390, 820, 1280, and 1440px; no horizontal page scroll | Pass | Browser-checked Overview and `/styleguide` at 390×498, 390×844, 820, 1280, and 1440 widths. Checked after scrolling and with toast/sheet states; no horizontal scroll. |
| Raised mobile “+” is visible and tappable at 390×498 and 390×844, with safe area respected | Pass | Checked button bounds at both heights; button remained inside the viewport. Visible controls passed a 44px touch-target audit at 390×498. |
| Dark/lime visual direction with stronger text contrast than the reference | Pass | Reviewed the rendered Overview against the reference mood and checked the dark-theme token usage. |
| KPI, funnel, delta, and source-conversion selectors cover divide-by-zero and empty data | Pass | `npm test`: 22 tests passed across 5 files, including empty and zero-denominator cases. |
| `npm run build` | Pass | Ran successfully; chart is split into a lazy-loaded chunk and no bundle-size warning was emitted. |
| `npm test` | Pass | 5 files passed; 22 tests passed. |
| `npm run lint` | Pass | Ran successfully with no lint output. |
| `npm run format:check` | Pass | All source files passed Prettier check. |
| Browser console has no warnings or errors | Pass | Checked the Overview console; no warning or error entries were returned. |

### KPI formulas implemented

- **Total leads:** count of all role-visible lead records. Delta: unique leads received this month minus unique leads received last month.
- **New leads:** unique `lead_created` lead IDs with an event timestamp in this month. Delta: current-month count minus previous-month count.
- **Interested:** count of visible leads currently in Interested. Delta: unique `interested` event lead IDs in this month minus the previous month.
- **Meetings booked:** count currently in Meeting Booked. Delta: unique `meeting_booked` event lead IDs in this month minus the previous month.
- **Sales closed:** count currently Won. Delta: unique `won` event lead IDs in this month minus the previous month.
- **Follow-ups due today:** active visible leads with a scheduled date on today’s local calendar day. Delta: unique leads with a follow-up scheduled date in this month minus the previous month.
- **Overdue follow-ups:** active visible leads with a scheduled date before today. Delta: same monthly scheduling-event comparison as the due-today KPI.
- **Revenue this month:** sum of sale values for Won leads whose `closedAt` date is in the current month; owner only.

### Phase 0 carry-over fixes and verification

- **Opaque desktop/tablet top bar:** confirmed computed background is the solid panel token, with the subtle border in place; checked while scrolled at tablet and desktop widths.
- **Horizontal overflow:** checked Overview and `/styleguide` at 390, 820, 1280, and 1440 widths, including scrolling, a toast, and an open sheet. `scrollX` remained zero and the document did not exceed the viewport.
- **Mobile raised add button:** fixed its grid placement so it stays in the bottom bar’s first row; checked it fully visible at 390×498 and 390×844.
- **Follow-up badge colors:** Upcoming and Closed use neutral muted styling; Due today remains amber, Overdue red, and Unscheduled muted. Confirmed by stylesheet inspection.

**Final check results:** Build passed · 22 tests passed · lint passed · format check passed · browser console clean.

# LeadFlow: Business Lead Management System

## Frontend Demo Brief, Version 3.0 (revised after design evaluation)

**Date:** October 2026 **Audience:** Developer (Codex) and stakeholders **Supersedes:** Product Design Brief v2.1

## 1. Purpose and Scope

LeadFlow is a **mobile-first web app** that helps real estate agents manage prospects, never miss a follow-up, and understand their performance. Business owners get business-wide visibility; agents see only their own work.

**This version is a frontend-only presentation demo.** It must look and feel like a finished product, but it has no backend.

- No account registration or login. A role switcher shows the permissions story.
- All data is simulated and stored in the browser behind a service layer, so a real backend can replace it later without a rewrite.
- Anything that needs a backend (email, automation, AI, export) appears only as a clearly labeled **Preview** or **Planned** element. Nothing may imply it works.

**Core promise:** Help businesses manage every potential customer, follow up consistently, and understand how well enquiries turn into sales.

## 2. What Changed From v2.1 and Why

| Area | v2.1 | v3.0 | Reason |
| --- | --- | --- | --- |
| Platform | Desktop three-panel layout, mobile secondary | **Mobile-first**; desktop expands the same design | The product is a mobile web app; the reference image is desktop-only |
| Statuses | New, Interested, Closed | **New**, **Interested**, **Meeting Booked**, **Won**, **Lost** (Won + Lost = Closed) | New includes leads that are new or have had initial contact; funnel and reporting distinguish later stages and outcomes |
| Scope | 12 deliverables, production level | 6 polished, connected screens plus previews, built in phases | A few finished screens present better than many half-working ones |
| Reference image | Copy closely | Keep the mood, fix legibility, drop decorative charts | The reference has low-contrast gray text and decorative gauge/donut visuals |
| Data | Not specified for demo | Seeded, realistic, **dates relative to today** | "Due today" and "Overdue" must look right on presentation day |
| Roles | Described, no mechanism | **Role switcher** (Owner or Agent) in profile menu | Demonstrates permissions without registration |
| Email and reports | Described as features | Email templates shown as **previews**; reports calculated live from seeded data | Honest about what the backend will later do |
| Build process | Not specified | Phased delivery with acceptance criteria and a standard report per phase | Controls over-building, skipped states and rework |

## 3. Users and Roles

**Owner / Manager:** sees all leads, all agents, business-wide dashboard and reports, agent comparison.

**Agent:** sees only their own leads, follow-ups and individual report. Never sees other agents' data. This is enforced in the data selectors, not only hidden in the interface.

**Role switcher:** in the profile menu, the viewer can switch between "Owner / Manager" and any agent. The choice persists across refresh. A small "Demo mode" tag is always visible.

**Initial market:** small and medium real estate businesses. The design should not hard-code real-estate wording into the layout so it can adapt to other enquiry-driven businesses later.

## 4. Product Pillars and Demo Status

| Pillar | Demo status |
| --- | --- |
| Lead management | **Working** (simulated storage) |
| Follow-up management | **Working** |
| Performance reporting | **Working**, calculated from seeded leads and events |
| Automated daily and monthly emails | **Preview only**, labeled "Preview: automation planned" |
| AI features (capture, summaries, prioritization) | **Not in demo**; may appear as a Planned note on the roadmap |

## 5. Statuses and Follow-up States

### Lead statuses

1. **New:** enquiry received, including leads with initial contact.
2. **Interested:** prospect has shown meaningful interest.
3. **Meeting Booked:** a call or meeting is scheduled.
4. **Won:** successful sale. Requires sale value and closing date.
5. **Lost:** unsuccessful. Requires a reason.

**Closed** means Won or Lost. Closed leads are excluded from follow-ups and reminders.

Leads may skip stages (for example, New straight to Won). Funnel counts must state this.

### Follow-up states

- **Due today:** scheduled for today.
- **Overdue:** date has passed and the lead is still active.
- **Upcoming:** scheduled for a future date.
- **Unscheduled:** no follow-up date.
- **Closed:** excluded.

Every status and state is shown with a **text label**. Color is never the only signal.

## 6. Data Model

**Agent:** id, name, avatar, role.

**Lead:** id, name, phone, email (optional), source, property (optional), budget (optional), status, date received, last contact date, next follow-up date, notes, assigned agent, sale value, closed date, lost reason.

**LeadEvent:** id, lead id, type, timestamp, agent id, metadata.

**Event types:** lead created, assigned, contacted, interested, meeting booked, meeting completed, follow-up scheduled, follow-up completed, won, lost. `Contacted` remains an activity event and is not a lead status.

**Lead sources:** WhatsApp, Instagram, Phone call, Referral, Website, Walk-in.

Every change to a lead automatically writes an event. A lead's current status alone cannot rebuild what happened in a month, so reports are computed from events.

### Seed data requirements

- 4 agents and 1 owner.
- About 60 leads across the last three months with realistic names, properties, budgets, sources and notes.
- All dates generated relative to the current date.
- At least: 6 due today, 8 overdue, 12 upcoming, 6 unscheduled, about 10 Won with sale values, about 8 Lost with reasons.
- The previous month must differ slightly from the current month so comparisons are meaningful.
- A reset function restores the demo data.
- Currency is a single configuration constant set to Naira ("₦"). Format amounts as ₦1,250,000 (thousands separators, no decimals) and use short forms like ₦45M for large values on charts.

## 7. Screens in Scope

### 7.1 Overview (dashboard)

- Greeting, date, role-aware subtitle.
- KPI cards: total leads, new leads, interested, meetings booked, sales closed, follow-ups due today, overdue follow-ups. Each shows value and change versus the previous month with arrow and text. Declines are shown honestly, not in green.
- "Needs attention" panel with Due today and Overdue tabs, tap-to-call, WhatsApp, Mark done and Reschedule.
- Pipeline funnel with counts and stage-to-stage percentages.
- Leads versus sales trend for the last 8 weeks.
- Lead sources with count and conversion.
- Recent leads.
- Wide screens: right panel with recent activity and team (owner only).

### 7.2 Leads

- Search by name, phone, property. Filters for status, source, agent (owner only) and follow-up state, shown as removable chips. Sorting.
- Mobile: compact lead cards. Desktop: dark table with sticky header.
- Per-lead quick actions: Call, WhatsApp, Change status, Schedule follow-up.
- Empty states for no results and for first use.

### 7.3 Add and edit lead

- One short form. Only name, phone and source are required. Adding a lead should take under 30 seconds.
- Sections: Contact, Enquiry, Status and follow-up, Notes.
- Inline validation, tolerant phone formats, non-blocking duplicate phone warning, unsaved-changes confirmation.
- Won opens a sheet for sale value and closing date. Lost opens a sheet for reason.

### 7.4 Lead details

- Header with status, assigned agent and large quick actions.
- Contact, enquiry, budget and date cards.
- Dated notes and an activity timeline built from events.
- Edit and Delete (with a confirmation that states the consequence).
- Closed leads show outcome summary and no reminders.

### 7.5 Follow-ups

The screen agents open every day.

- Counters and tabs for Due today, Overdue, Upcoming and Unscheduled. Default tab is Overdue if any exist.
- Each item shows prospect, property, status, phone, last contact and note snippet.
- Actions: Call, WhatsApp, **Log outcome**, Reschedule.
- Log outcome options: Reached, No answer, Call back later, Meeting booked, Not interested (Lost), Sale made (Won). A next follow-up date is required unless the lead closes. Saving shows a toast with a 10-second Undo.
- A "Planned automation" card previews daily email reminders, labeled "Preview: requires backend".
- Positive empty state ("All caught up").

### 7.6 Reports

- Month selector (default: last completed month; current month marked "In progress"), compare-with-previous toggle, and a Business / Individual switch (owner only).
- A visible note on every report stating the period and basis: "Based on leads received in \[Month\]."
- A Definitions sheet explaining each metric, the cohort rule and the denominator.
- Sections: performance summary, sales funnel, follow-up performance, lead-source analysis, outcomes, agent comparison (owner only), insights.
- Insights are rule-based and use recorded data only. The system never invents causes.
- Report history as cards. Export and Print shown disabled as "Coming later".
- Agents see only their own report and cannot reach business-wide or other agents' data.

### 7.7 Email report previews

Preview templates (not sent) for the owner monthly report, the agent monthly report and the daily follow-up reminder. Each is labeled "Preview: automation planned" and keeps the same visual identity, readable in common email clients.

### 7.8 Supporting screens

- **Team:** owner only. Agents with lead counts and basic performance.
- **Settings:** demo settings only (currency note, reset demo data, role switcher). No fake account settings.
- **Styleguide:** hidden route showing every component and state.

## 8. Reporting Metrics and Definitions

Metrics must be defined consistently so users can trust them. A lead received in September that is won in October counts toward **September's cohort**.

| Metric | Calculation |
| --- | --- |
| Contact rate | Unique leads contacted ÷ eligible leads received × 100 |
| Interested rate | Unique leads that became interested ÷ eligible leads received × 100 |
| Meeting booking rate | Unique leads that booked a meeting ÷ eligible leads received × 100 |
| Lead-to-sale conversion | Unique leads won ÷ eligible leads received × 100 |
| Follow-up completion rate | Follow-ups completed ÷ follow-ups due in the period × 100 |
| Source conversion | Sales from a source ÷ eligible leads from that source × 100 |
| Average time to close | Average time from lead creation to Won |
| Revenue | Sum of recorded sale values for the period |

Rules:

- Booking a meeting is not completing it. Marking interested is not closing a sale.
- Divide-by-zero or too little data shows "–" with an explanation, never NaN or 0%.
- Funnel counts, KPI values and tables must reconcile and never contradict each other.

## 9. Visual Design Direction

**Dark, premium, data-rich, green-accented.** The uploaded reference image sets the mood. The product must be purpose-built for lead management, not a copy of the reference.

### Keep from the reference

Near-black background, charcoal cards, lime accent, rounded corners, compact information-dense cards, solid lime pill for the active navigation item, avatar-based lists, small area/line charts.

### Fix from the reference

- Muted text must meet **4.5:1 contrast** on dark surfaces.
- No decorative gauges or donuts. Every chart must support a decision.
- Lime is used sparingly (primary buttons, active navigation, key metrics, positive change, chart highlight). Contrast is what makes it work.
- Every status has a text label.

### Design tokens (approximate, tune for contrast)

| Token | Value |
| --- | --- |
| Background | #0A0C0B |
| Sidebar and panels | #111413 |
| Card | #1A1E1D |
| Elevated card | #222726 |
| Border | #2A2F2E |
| Accent (lime) | #B8F23C, with dark text on top |
| Text | #F4F6F5 |
| Muted text | #9AA3A0 |
| Warning (due soon) | #F5A524 |
| Danger (overdue) | #F2564B, used selectively |
| Info | #5BB6FF, used rarely |
| Radii | card 16px, control 12px, pill 999px |
| Spacing | 4 / 8 / 12 / 16 / 24 / 32 |

**Typography:** Inter or system sans. KPI values 28 to 32 bold, page title 22 semibold, section title 16 semibold, body 14, label 12.

### Status badge treatment

New (blue-gray), Interested (lime outline), Meeting Booked (amber), Won (solid lime), Lost (muted red). Follow-up: due today amber, overdue red, upcoming neutral, unscheduled muted. Each always includes text.

### Interaction states

Hover, focus, selected, disabled, success and error states are designed consistently. Primary actions use lime. Secondary actions use dark surfaces. Destructive actions use warning styling and confirmation. Subtle transitions only.

## 10. Responsive Behavior

Design at **390px first**, then scale up.

| Breakpoint | Layout |
| --- | --- |
| Mobile, under 768px | Top bar plus bottom tab bar: Overview, Leads, center "+" (Add lead), Follow-ups, Reports. Team and Settings in the profile menu. KPI cards in a 2-column grid or horizontal scroll. Lead cards instead of tables. Bottom sheets instead of modals. |
| Tablet, 768 to 1023px | Collapsed icon sidebar |
| Desktop, 1024px and above | Full left sidebar (Overview, Leads, Follow-ups, Reports, Team, Settings) with lime active pill, multi-column dashboard |
| Wide, 1280px and above | Optional right panel with notifications, recent activity and team |

There must be no horizontal page scroll at any size. Touch targets are at least 44px. Focus states are always visible.

Every screen needs empty, loading (skeleton), error, success and validation states.

## 11. Technical Approach

- React, Vite, TypeScript, Tailwind CSS, React Router, Recharts, lucide-react.
- No backend, no auth.
- All data access through `src/services/` (repository pattern with simulated latency of about 300ms and localStorage persistence). Components never touch localStorage directly.
- Metrics and selectors are pure functions in `src/lib/` with unit tests.
- All colors, spacing and radii come from design tokens.
- Role restrictions are enforced in services and selectors, plus route guards.
- Date logic is relative to the current day.

**Backend note for later:** local storage is tied to one browser and device. Shared records, role-based access, scheduled daily reminders and monthly emails will need a server-side database and API. The service layer exists so this swap is straightforward.

## 12. Delivery Phases

Each phase is sent to the developer separately, and a standard report comes back for evaluation before the next phase begins.

| Phase | Content | Demo readiness |
| --- | --- | --- |
| 0 | Setup, AGENTS.md rules, design tokens, UI components, styleguide, app shell, role switcher, data layer, seed data | Foundation |
| 1 | Overview dashboard | Visible |
| 2 | Leads: list, add/edit, details, delete | Presentable |
| 3 | Follow-ups and Log outcome | Presentable, core workflow complete |
| 4 | Reports: business and agent views, definitions, history | Strong |
| 5 | Email previews, Team and Settings, polish, demo script, final QA | **Complete** |

**Standard report format** every phase must end with: summary, file tree, assumptions, deviations, known issues, how to run, and a pass/fail self-check against each acceptance criterion.

## 13. Out of Scope for This Demo

- Account registration, login, passwords.
- Real email sending, scheduled automation, n8n workflows.
- Multi-user shared data.
- Lead capture from WhatsApp, Instagram or other channels.
- AI summaries, extraction or prioritization.
- Export and print of reports.
- Payments or subscriptions.

These appear at most as labeled Preview or Planned elements.

## 14. Roadmap After the Demo

1. **Shared system:** server-side storage, real users and permissions, daily email reminders.
2. **Monthly reporting in production:** event tracking in the database, automated month-end emails to owners and agents.
3. **Selected AI and automation:** lead capture from enquiry channels, message extraction, summaries, follow-up prioritization. AI is added only where it solves a specific problem, and agents can always review status changes and sale outcomes.

## 15. Success Criteria

A first-time viewer should understand within a minute, without questions:

- How many leads are being managed.
- Which follow-ups need attention right now.
- How to add a lead and update its status.
- How leads move through the pipeline.
- How the business performed this month versus last month.
- Which lead sources produce sales.
- How an agent sees only their own results while the owner sees everything.

**Demo checks:**

- Switching role changes the data correctly.
- Logging a follow-up outcome updates Overview, lead details, follow-ups and reports immediately.
- Numbers reconcile across all screens.
- Looks right at 390px, 820px, 1280px and 1440px.
- No console errors, no TypeScript errors, no horizontal scroll.

**Final design principle:** Help businesses avoid forgotten opportunities, maintain consistent follow-up, and turn lead activity into measurable performance, while being honest about what is real and what is still planned.

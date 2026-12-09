# LeadFlow demo

LeadFlow is a mobile-first React, Vite and TypeScript frontend demo for managing real estate enquiries, follow-ups and performance. Seed data and changes persist in this browser through the service layer. There is no production backend, real account system, email delivery, automation, AI capture or report export.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The current role is saved in browser storage. Use the profile menu or Settings role switcher to change between Owner / Manager and the sample agents.

## Build and checks

```bash
npm run build
npm test
npm run lint
npm run format:check
```

The production build is static and is written to `dist/`. Deploy the contents of that folder to a static host configured to serve `index.html` for application routes. The app includes a web manifest and an offline cache for the app shell after it has been opened online once.

For a presenter-led walkthrough, see [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md).

## Replacing the service layer with a real backend

Components call the `src/services` boundary rather than browser storage. A backend adapter should preserve these contracts and enforce authorization server-side as well as in selectors.

### `leadsService`

- `list(viewer?)`: return leads visible to the viewer.
- `get(id, viewer?)`: return one visible lead or no result.
- `create(input, viewer?)`: create a lead and its `lead_created` event; agents are assigned to themselves.
- `update(id, patch, viewer?)`: update an authorized lead and record status, assignment, contact and follow-up changes as events.
- `remove(id, viewer?)`: remove a lead and its associated activity history.
- `completeFollowUp(id, viewer?)`: complete the current follow-up and record `followup_completed`.
- `rescheduleFollowUp(id, nextFollowUpDate, viewer?)`: change the follow-up date and record `followup_scheduled`, including any replaced date.
- `logFollowUpOutcome(id, input, viewer?)`: apply one of the six supported outcomes, validate close fields or the next follow-up date, and return the previous/current lead plus created event IDs for Undo.
- `undoFollowUpOutcome(id, previousLead, createdEventIds, viewer?)`: restore the prior lead and remove only the events created by that outcome.

### `eventsService`

- `list(leadId?)`: list activity, optionally for one lead.
- `get(id)`: retrieve an event.
- `create(event)`: create an event.
- `update(id, patch)`: update an event.
- `remove(id)`: remove an event.

### `agentsService`

- `list()`: list workspace agents and the owner role.
- `get(id)`: retrieve a person.
- `create(agent)`: create a person.
- `update(id, patch)`: update a person.
- `remove(id)`: remove a person.

### `reportsService`

- `load(viewer, requestedScope)`: return a permission-checked report dataset containing leads, events and permitted agents for Business or Individual reporting.

### `ratesService`

- `load(fetcher?, now?)`: fetch a USD-based exchange-rate snapshot, reuse a fresh cached snapshot, and return the source, update timestamp and fallback error state.

### `settingsService`

- `displayCurrency()`: read the configured display currency.
- `saveDisplayCurrency(currency)`: persist the display currency.
- `readNotificationIds()`: read event notification IDs already marked as read.
- `markNotificationsRead(ids)`: persist read notification IDs.

The current demo also has `resetDemoData()` to restore seed records, events and currency preferences. A production implementation should define equivalent reset behavior only for local/demo environments.

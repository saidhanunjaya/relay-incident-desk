# Relay · Cloud incident management dashboard

[![Relay CI](https://github.com/saidhanunjaya/relay-incident-desk/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/saidhanunjaya/relay-incident-desk/actions/workflows/ci.yml)

[Watch the 1 min 45 sec walkthrough](docs/walkthrough.mp4) · [OpenAPI specification](docs/openapi.yaml) · [CI workflow](.github/workflows/ci.yml)

The video combines screenshots of Relay running with fictional incidents and synthetic narration. Download the MP4 if GitHub does not preview it.

**Tagarety Yogesh Sai Dhanunjaya** · Frigga Cloud Software Developer Intern assessment

When several services fail together, an on-call engineer needs to know what is affected, who owns each issue and which fixes have been tried. Relay keeps a small team's service list and incident history in one place.

![Relay incident overview with six demo incidents](docs/overview.png)

Use the collapsible sidebar or mobile bottom navigation to switch views. The moon button toggles [dark mode on mobile and desktop](docs/mobile-dark.png). Relay remembers the setting when browser storage is available. Select **Severity** or **Updated** to sort the incident list, then select the same heading again to reverse the order.

## Screenshot walkthrough

Follow a fictional payments incident from triage to a conflicting update. The final example uses a resolved login incident to show how reporting works. Select any screenshot to inspect it at full size.

### 1. Find the affected service

The **Services** view flags `payments-api` as critical because checkout requests are timing out. Select its card to see the incidents behind that label.

![Service directory showing payments-api marked Critical](docs/services.png)

<details>
<summary>See the filtered queue and the new incident form</summary>

The queue now shows one of six incidents. The four summary cards still describe the whole system. Choose **Clear filters** to return to the full queue.

![Service filter set to payments-api with one matching incident](docs/service-filter.png)

Choose **New incident** to report a separate symptom. Here, the operator assigns **Payment retries rising** to Maya Lee and selects High severity.

![New incident form for rising payment retries assigned to Maya Lee](docs/create-incident.png)

</details>

### 2. Track the investigation

After creation, **Payment retries rising** appears under **Open**. The active count rises from four to five. Affected services stays at four because the payments service already had an active incident.

![Board with the new payment incident in Open alongside Investigating and Resolved columns](docs/status-board.png)

### 3. Protect a teammate’s update

Two operators opened the same incident. One saved **Retry limit reduced** first. When the second tried to save **Checking logs**, the API returned HTTP 409. The editor kept the draft visible. Copy the draft, reopen the latest record and review the saved note before retrying.

![Conflict warning beside the preserved Checking logs draft](docs/edit-conflict.png)

### Working an incident

- Press **Ctrl/⌘ + K** to search incidents, services and commands. Use the arrow keys and Enter to choose a result. **Alt + N** opens the creation drawer and **Esc** closes it.
- Combine text, status and severity with **Filters** for exact owner, service and inclusive local creation dates. **CSV** downloads the matching queue in its current sort order.
- **Services** labels a service Critical if it has an active critical incident, Degraded for other active incidents, or No active incidents otherwise. Select a service to inspect its queue.
- The bell lists critical or overdue incidents and recently updated records. **Activity** shows timestamped history across retained incidents. Open a record to see its duration, edit fields and add a note.
- Visible tabs refresh every 30 seconds and when brought back into view. Browsers supporting BroadcastChannel also request fresh data after another same-origin tab saves. Open drafts stay intact, and a revision mismatch warns the editor.

### Incident postmortems

Open a resolved incident to prepare a report. Add the root cause, resolution and prevention notes, then print or choose **Save as PDF**. The report includes the timeline and service target result. Report notes are temporary and are not saved to MongoDB. New history entries record status separately. Older entries fall back to their message text for resolution metrics.

<details>
<summary>See the postmortem form and printable report</summary>

For **Login retries above baseline**, the operator records an expired session cache as the root cause and a cache rebuild as the fix.

![Resolved login incident with root cause, resolution and prevention notes](docs/postmortem.png)

Choose **Print / Save PDF** to keep a copy. The print layout includes the timeline and the missed resolution target. Dashboard controls are hidden.

![Print preview of the login incident report with timeline and target outcome](docs/print-preview.png)

</details>

### Resolution metrics

Relay uses example targets of 1 hour for Critical, 4 hours for High, 12 hours for Medium and 24 hours for Low. The timer starts at creation and uses current severity. Reopening keeps the original start. Analytics measures creation to the latest transition into Resolved, ignoring subsequent notes while closed. The mean and percentage on time use currently resolved records with a recognizable resolution entry. The date selector affects the activity chart only. These indicators depend on reported incidents and local clock accuracy.

The severity chart counts all incidents, including resolved ones. Choose a severity in its legend to filter the queue. Select it again to remove that filter. Recent activity lists the four newest history entries across incidents. Select an entry to open the incident and review its history. Both panels reflect the latest dashboard refresh.

### Board and analytics

Switch from List to [Board](docs/board.png) to group the filtered queue by status. Drag a card to another column or open it with a tap or keyboard and select a status. The change takes effect only after adding a note and saving. Closing the editor cancels the move.

[Analytics](docs/analytics.png) counts new incidents and subsequent history entries by local calendar day over 7, 14 or 30 days. Select a day for exact counts. Deleted records and their history are excluded. Service impact and owner workload always show currently active incidents, independent of the date range. Expand any group to open an incident.

## API demonstration

![Five requests from a local Express walkthrough, using temporary storage and selected response fields](docs/demo.gif)

Run `npm run walkthrough` to reproduce the API demo. The second update uses an old revision and receives HTTP 409. The final read confirms the first resolution survived.

## Run locally

Use Node.js 22.18+ or 24 with npm. Run all commands from the directory containing package.json. On Windows, double-click **Start-Windows.cmd** or run the following commands.

```sh
npm ci
npm run build
npm run local
```

The local script downloads MongoDB 7.0.24 (about 600 MB on Windows) on first use, launches a loopback database with WiredTiger storage in .relay-data, runs the API tests against an isolated database, then starts the application. Wait for the Relay address and open http://127.0.0.1:4000. Ctrl+C stops the server. The first launch needs internet access unless a trusted MongoDB 7.0.24 executable is already available. To reuse one, set `MONGOMS_SYSTEM_BINARY` to its absolute path in the ignored .env file. The local verification used this option after a separate binary download failed. Keep the generated package-lock.json for reproducible installs.

### Docker Compose

With Docker running and port 4000 free, run `docker compose up --build` and open http://127.0.0.1:4000. MongoDB uses a named volume and stays on the Compose network. Stop with `docker compose down` to retain data. Compose configuration validation passed locally. Container startup remains unverified.

### Other ways to start

- **Existing MongoDB** — after installation and build, run `npm start`. The default is mongodb://127.0.0.1:27017/relay. To change it, copy .env.example to .env and set MONGODB_URI. Never commit credentials.
- **Quick preview** — after installation and build, run `npm run demo`. Six sample incidents use temporary memory. Restarting resets the examples.
- Stop one server before starting another. Rebuild after changing the client. Set PORT if port 4000 is occupied.

## Workflow

1. Add a service such as payments-api. Service names are trimmed, lowercased and unique.
2. Create an incident with a title, severity and owner. It starts Open.
3. Search by service, title or owner. Combine status and severity filters. **Clear filters** resets all three controls and returns focus to Search. Select a row to update it, supply a note and review activity history.
4. Resolve the incident. The affected service count drops only when its last active incident closes. Reopen by changing status or delete with confirmation.
5. Refresh other tabs before editing. If a conflict occurs, close the dialog, refresh and reapply the change.

## Architecture

React 18 and Lucide render the desk and editor in client/App.jsx and client/components. The main.jsx entry mounts App, hooks/useDesk coordinates state, services/api handles HTTP and utils holds calculations. Vite bundles the client. Express serves the build and JSON from one origin. server/app.js validates requests and selects allowed fields. server/store.js defines Mongoose schemas and provides MongoDB and temporary adapters. server/index.js selects the adapter at startup.

```mermaid
flowchart LR
  A[React dashboard] -->|JSON over HTTP| B[Express routes]
  B --> C[Store adapter]
  C --> D[Mongoose and MongoDB]
  C --> E[Demo maps]
  B -->|Vite build| A
```

### Repository layout

```text
Relay/
  client/               React dashboard, styles, HTML and icon
  e2e/                  Playwright scenarios and isolated server
  tests/                Activity and workload calculation tests
  server/
    index.js            Express startup
    demo.js             Shared fictional data for preview and browser tests

    app.js              HTTP routes, validation and error responses
    store.js            Schemas and storage adapters
    local.js            Local MongoDB launcher
    api.test.js         Shared HTTP tests
    persistence.test.js Isolated database restart check
    walkthrough.js      Reproducible API demonstration
  docs/                 Dashboard screenshot and API recording
  .env.example          Local connection example
  package*.json         Scripts, dependencies and lockfile
  Start-Windows.cmd     Install, build and launch
  Capture-Windows.ps1   Optional Edge screenshot
```

### REST API

Send JSON with `Content-Type: application/json`. The body limit is 16 KB. IDs are 24 lowercase hexadecimal characters. Use the integer revision from the latest response.

| Endpoint | Purpose |
| --- | --- |
| GET /api/health | 200 with status and demo flag, or 503 when storage is unavailable |
| GET /api/desk | 200 · Services, latest-updated incidents and demo flag |
| POST /api/services | 201 · Register a unique name (1–40 characters) |
| POST /api/incidents | 201 · Create with title (4–100), registered service, severity and owner (1–50) |
| PUT /api/incidents/:id | 200 · Send all creation fields, status, revision and note (1–300) |
| DELETE /api/incidents/:id | 204 · Send revision in a JSON body |

Example update for an existing incident on a registered service

```json
{
  "title": "Checkout timeout",
  "service": "payments-api",
  "severity": "High",
  "owner": "On-call",
  "status": "Resolved",
  "revision": 0,
  "note": "Checkout succeeded after rollback"
}
```

Severity accepts Critical, High, Medium or Low. Status accepts Open, Investigating or Resolved. Creation starts at revision zero. Errors include an `error` string. Duplicate services return 409 and oversized payloads return 413.

Updates match both ID and revision. One MongoDB operation changes fields, appends a timestamped note and increments the revision. A stale update or deletion returns 409. Validation failures return 400. The client renders error messages without exposing server internals.

## Verification

Run `npm run test:db` for both adapters and the restart check. This launches an isolated MongoDB instance, writes through the API, stops Express and MongoDB, reopens the same temporary directory and checks the service, incident ID and opening event. The temporary directory is removed afterward.

### Local results · 17 December 2026

| Check | Observed result |
| --- | --- |
| Windows, Node 22.18.0 | Clean npm ci and Vite build passed |
| npm test without a database URI | 26 passed including analytics and operations, MongoDB suite skipped |
| npm run test:db | 34 passed across both adapters (32 scenarios and two parent tests), zero skips, plus one restart test passed |
| node --test tests/analytics.test.js | 3 passed covering local midnight, empty periods and workload ranking |
| node --test tests/operations.test.js | 6 passed covering timing, reopening, service health, combined filters and CSV escaping |
| npm run test:e2e | 5 passed in Chrome from a clean local clone. The [first hosted run](https://github.com/saidhanunjaya/relay-incident-desk/actions/runs/50047246578) also passed with Chromium. |
| Playwright operations checks | Verified keyboard command selection, filtered CSV download, service navigation, notifications and a two-tab change warning that preserved the draft. |
| Playwright board and analytics | Verified cancelled and saved card moves with demo data, time range selection, service details and responsive layouts at seven widths from 320 to 1366 px |
| npm run walkthrough | 201, 201, 200, 409, 200 |
| Playwright using demo data | Checked service registration, incident creation, status changes, history, search, filters, empty state, deletion and recovery from an interrupted load. Used 360 px and desktop viewports. |
| npm audit | Three critical findings before upgrades, zero reported afterward |

The driver was present through both Mongoose and mongodb-memory-server-core. The lockfile resolves both to mongodb 7.9.1. The launcher uses an explicit override for the driver. Recheck it with `npm ls mongodb` and the restart test on upgrades. MongoDB writes wait for journal acknowledgement after a restart check exposed a missing record immediately after shutdown.

### Reproducing individual checks

After `npm ci`, run these checks from the repository root. The browser suite starts a separate in-memory server on port 4399. The database command requires a MongoDB binary or a first-run download.

```sh
npm run format:check
npm run lint
npm run build
npm test
npm run test:db
npx playwright install chromium
npm run test:e2e
```

On Windows with Chrome installed, set `$env:RELAY_BROWSER="chrome"` in PowerShell to use Chrome instead of downloading Chromium. GitHub Actions uses Node 22, a MongoDB service and Chromium on pushes and pull requests. Run the restart check locally with `npm run test:db`.

Run `npm test` for analytics, operations and Express tests using Node's test runner and the memory adapter. The MongoDB suite is skipped unless TEST_MONGODB_URI is supplied. The local launcher supplies it automatically. Use only a development instance with permission to create and drop an isolated relay_test database. The suite creates a random database and removes that database after testing.

For a manual persistence check, add a service and incident, stop the local launcher, restart it and verify the incident remains. Try the same incident in two tabs to check stale writes. Use only fictional data in screenshots. With the server running on port 4000, Windows users can run `./Capture-Windows.ps1` in PowerShell to capture docs/overview.png in Edge.

## AI development experience

ChatGPT and Codex assisted with implementation, dependency review, browser checks, API tests and documentation. The restart check caught a durability issue that ordinary CRUD tests missed. Waiting for journal acknowledgement was verified by repeating the restart check.

The first Code0 review used the Frigga VS Code extension with Codex as its provider. Code0 reported seven passing in-memory scenarios and left MongoDB unverified. A separate run checked both adapters.

| Code0 task | Suggestion and decision | Independent check | Outcome |
| --- | --- | --- | --- |
| Review concurrent incident edits and deletes | Code0 recommended retaining atomic revision checks and strengthening concurrency coverage. The existing checks were retained. | Inspected the ID and revision predicates in `server/store.js` and reran `npm run test:db`. | Both adapters rejected stale edits and deletes. Only one concurrent reopen appended history. All 16 API tests and the restart test passed. |
| Test rejected updates and deletes | Kept Code0’s eight new scenarios in `server/api.test.js`. They compare incidents before and after each rejected request. | Code0 ran the memory tests and skipped MongoDB. A separate review checked the diff and ran `npm run test:db`. | Both adapters returned HTTP 400 for malformed IDs and missing, negative or fractional revisions. Incident data stayed unchanged. |
| Clear incident filters | Code0 implemented the reset in Normal mode using existing React state and a ref for keyboard focus. Windows blocked its on-disk build, so it checked compilation in memory. | A separate `npm run build` succeeded on disk. Playwright tested each filter alone and all three together at 360 and 1366 px, using clicks and keyboard activation. | All eight checks restored the six demo incidents, preserved the metrics, hid the button and returned focus to Search without horizontal overflow. |

## Scope and limitations

Local single-team prototype without authentication. Keep it on loopback. Severity is manually reported. Service health describes reported incidents only. There is no live infrastructure polling or external paging. Summary counts use all records. Filters affect the list, board and export. Service registration is add-only. Incident deletion removes its history and changes historical metrics. Loading all incidents and embedded notes suits a small dataset.

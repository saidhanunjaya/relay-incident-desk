# Relay · Incident desk

When several services fail together, an on-call engineer needs to know what is affected, who owns each issue and which fixes have been tried. Relay keeps a small team's service list and incident history in one place.

![Five requests from a local Express walkthrough, using temporary storage and selected response fields](docs/demo.gif)

Run `npm run walkthrough` to reproduce the API demo. The second update uses an old revision and receives HTTP 409. The final read confirms the first resolution survived.

## Run locally

Use Node.js 22 or 24 with npm. Run all commands from the directory containing package.json. On Windows, double-click **Start-Windows.cmd** or run the following commands.

```sh
npm install
npm run build
npm run local
```

The local script downloads a MongoDB binary on first use, launches a loopback database with WiredTiger storage in .relay-data, runs the API tests against an isolated database, then starts the application. Wait for the Relay address and open http://127.0.0.1:4000. Ctrl+C stops the server. The first launch needs internet access. Keep the generated package-lock.json for reproducible installs.

### Other ways to start

- **Existing MongoDB** — after installation and build, run `npm start`. The default is mongodb://127.0.0.1:27017/relay. To change it, copy .env.example to .env and set MONGODB_URI. Never commit credentials.
- **Quick preview** — after installation and build, run `npm run demo`. Six sample incidents use temporary memory. Restarting resets the examples.
- Stop one server before starting another. Rebuild after changing the client. Set PORT if port 4000 is occupied.

## Workflow

1. Add a service such as payments-api. Service names are trimmed, lowercased and unique.
2. Create an incident with a title, severity and owner. It starts Open.
3. Search by service, title or owner. Combine status and severity filters. Select a row to update it, supply a note and review activity history.
4. Resolve the incident. The affected service count drops only when its last active incident closes. Reopen by changing status or delete with confirmation.
5. Refresh other tabs before editing. If a conflict occurs, close the dialog, refresh and reapply the change.

## Architecture

React 18 and Lucide render the desk and editor in client/main.jsx. Vite bundles the client. Express serves the build and JSON from one origin. server/app.js validates requests and selects allowed fields. server/store.js defines Mongoose schemas and provides MongoDB and temporary adapters. server/index.js selects the adapter at startup.

| Endpoint | Purpose |
| --- | --- |
| GET /api/desk | Services, latest-updated incidents and demo flag |
| POST /api/services | Register a name |
| POST /api/incidents | Create with title, service, severity and owner |
| PUT /api/incidents/:id | Send all editable fields, status, revision and note |
| DELETE /api/incidents/:id | Send revision in a JSON body |

Updates match both ID and revision. One MongoDB operation changes fields, appends a timestamped note and increments the revision. A stale update or deletion returns 409. Validation failures return 400. The client renders error messages without exposing server internals.

## Verification

Run `npm test` for Express tests using Node's test runner and the memory adapter. The MongoDB suite is skipped unless TEST_MONGODB_URI is supplied. The local launcher supplies it automatically. Use only a development instance with permission to create and drop an isolated relay_test database. The suite creates a random database and removes that database after testing.

For a manual persistence check, add a service and incident, stop the local launcher, restart it and verify the incident remains. Try the same incident in two tabs to check stale writes. Use only fictional data in screenshots. With the server running on port 4000, Windows users can run `./Capture-Windows.ps1` in PowerShell to capture docs/overview.png in Edge.

## AI development experience

ChatGPT assisted with the initial implementation, test design and documentation. Code0 activity log pending hands-on verification.

| Code0 task | Suggestion and decision | Independent check | Outcome |
| --- | --- | --- | --- |
| Pending | | | |

## Scope and limitations

Local single-team prototype without authentication. Keep it on loopback. Severity and service impact are manually reported. There is no live infrastructure polling. Counts use all records, filters affect only the list, and other sessions require refresh. Service registration is add-only. Incident deletion removes its history. Loading all incidents and embedded notes suits a small dataset.

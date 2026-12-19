# Kitdesk

Kitdesk helps a small studio lend cameras, microphones and computers without losing track of who has each item. A desk operator registers equipment, checks it out to a borrower and confirms its return.

![Inventory with sample equipment and loan dates](docs/inventory.png)

[Watch the 25-second demonstration](https://lokeshp22.github.io/Kitdesk/) · [Download video](https://raw.githubusercontent.com/lokeshp22/Kitdesk/main/docs/kitdesk.webm) · [Mobile screenshot](docs/mobile.png) · [Implementation walkthrough](docs/walkthrough.md)

## Run the demo

Install Node.js 22 and npm. From the repository root run

```sh
npm ci
npm run demo
```

Open [Kitdesk](http://127.0.0.1:3000). The first launch downloads a MongoDB 7.0.24 binary on supported systems (about 600 MB on Windows). Allow time for extraction. Demo mode starts an isolated MongoDB process, inserts eight fictional records and discards changes when stopped. Use Ctrl+C to stop it.

1. Choose **Overdue** to find the late laptop. Click **Return** and confirm. Both the overdue and checked-out counts decrease.
2. Choose **Add item**, enter a name and a unique tag such as KD-009, then select a category.
3. Search for the tag, choose **Check out**, enter a borrower and choose today or a later date.
4. Reload and search by borrower. The loan remains until returned or the demo stops.

## Keep data between runs

Start a local MongoDB server or set the MONGODB_URI environment variable to a MongoDB connection string including a database name. The default is mongodb://127.0.0.1:27017/kitdesk. Keep credentials out of source control. No seed data is inserted in this mode.

```sh
npm run build
npm start
```

The server listens on loopback. Set PORT to change port 3000. Rebuild after frontend changes. If startup fails, check the database address, access permissions and port availability.

## Design

| Module | Responsibility |
| --- | --- |
| src/App.jsx and src/components | Manage inventory state and render status cards, rows and forms |
| src/api.js | Send JSON requests and translate HTTP errors |
| src/inventory.js | Derive counts and filtered rows from one inventory snapshot |
| shared/inventory.js | Define categories, field limits, tag syntax and UTC date rules |
| server/app.js and server/items.js | Configure Express, handle errors and perform atomic loan updates |
| server/start.js and server/demo.js | Connect to MongoDB and supply optional sample data |


React renders the inventory and form dialogs. Vite bundles the client. Express on Node.js serves the bundle and JSON endpoints from one origin. The official MongoDB driver stores one document per asset in the items collection.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/items | List assets sorted by tag |
| POST | /api/items | Register name, tag and category |
| POST | /api/items/:tag/checkout | Assign borrower and due (YYYY-MM-DD) |
| POST | /api/items/:tag/return | Clear the loan matching the supplied id |

Creation returns 201. Reads and loan changes return 200. Errors have an error field. Invalid input returns 400, missing assets 404, duplicate tags or changed loans 409, oversized JSON 413 and unexpected server errors 500.

## Verification

GitHub Actions runs formatting, API tests, inventory tests and the Chrome workflow on pushes and pull requests. The browser command builds the application first.

A local restart check used a dedicated WiredTiger database and the regular server entry point. After checkout, both processes restarted and the original loan ID and borrower were still present. After return, a second restart confirmed the loan was cleared. The application requests journaled writes before reporting success.

- `npm test` uses Node's test runner, Supertest and a temporary real MongoDB instance. It checks malformed requests, duplicate tags, date validation, missing assets, competing checkouts and stale returns. It reads stored documents to verify writes.
- With Chrome installed, run `npm run browser`. It builds the frontend and runs Playwright against an isolated server on a free port with temporary MongoDB data. The test covers mobile layout, registration, search, checkout, reload and return. Set CAPTURE=1 to refresh screenshots.
- Run `npm run format:check` to check formatting. The inventory tests in `npm test` also verify overdue counts and search behavior.
- `npm audit` checks the locked dependency tree.

## Scope and limitations

Designed for one trusted local desk. There is no authentication, loan history, removal workflow or reminder service. Use fictional data for demonstrations. The full inventory loads into memory for filtering. Other operators' changes require a refresh. Checked out includes overdue loans. Due dates use UTC calendar days and the overdue display updates on render. Refresh after midnight UTC.

## AI development experience

Codex assisted with implementation, debugging, test execution and documentation. One early browser test searched while the add dialog was closing. Waiting for the dialog to close fixed that timing issue.

The Code0 VS Code extension (CodeZero Chat with OpenRouter) reviewed four testing questions in one session. The prompt described the design and existing coverage. The resulting suggestions were adapted to the actual routes and verified by running the tests.

| Development activity | Code0 suggestion | Verification and outcome |
| --- | --- | --- |
| Concurrent checkout | Race two borrowers for one asset | One 200 and one 409. The stored borrower and loan match the winning response. |
| UTC date validation | Exercise yesterday, today and tomorrow | A simulated leap-day clock confirmed today and tomorrow work. Yesterday and the expired date after midnight fail. |
| Request size handling | Check HTTP 413 and unchanged data | A 9,000-character field triggered 413. MongoDB documents matched the pre-request snapshot. |
| Inventory search | Verify a unique result after return | Chrome found exactly one matching row by borrower after reload and by asset tag after return. |

See the [Code0 review notes](docs/code0.md) for the adaptations, test files and reproduction steps.

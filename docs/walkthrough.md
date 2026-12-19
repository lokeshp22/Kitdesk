# How a checkout works

1. In src/App.jsx, selecting a row opens a native dialog. React keeps the selected asset, search text, status filter and current list in state. FormData turns named inputs into the request body.
2. The request helper in src/api.js sends JSON. The UI waits for a successful response before replacing the affected row. On failure it keeps the dialog open and shows the error.
3. In server/app.js, createApp accepts a collection. This lets tests supply their own database. Asset tags become uppercase MongoDB _id values. The unique _id index rejects duplicates even if two requests arrive together.
4. The routes in server/items.js use shared/inventory.js for date validation. The server rejects blank borrowers, dates before today and impossible dates. A date round trip catches values such as February 30 that JavaScript can normalize into March.
5. The transition function matches both the tag and loan state. A checkout requires loan to be null. MongoDB evaluates that condition as part of a single atomic update. Only one of two simultaneous borrowers can succeed.
6. A return must match the current loan UUID. If an old tab submits a return after the item has been borrowed again, the newer UUID prevents the stale update. The operator can refresh and inspect the current borrower.
7. Overdue is calculated from the due date. Storing a separate overdue flag would require a daily update job.

## Practice explaining the tradeoffs

Why embed the loan? The active loan belongs to exactly one item and changes together with availability. If historical reporting becomes necessary, design an event history and decide how to keep it consistent with current state.

What would change for a public service? Add authorization for staff, protect borrower data, paginate queries, and establish backups and retention rules before deployment.

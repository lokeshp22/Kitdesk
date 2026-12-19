# Code0 review notes

One CodeZero Chat review through the VS Code extension produced four test recommendations. The prompt supplied Kitdesk design details. Codex adapted the examples and ran the checks locally. The tests below distinguish suggestions from observed behavior.

## 1. Competing borrowers

Code0 proposed simultaneous requests from different borrowers. The previous test used the same name twice, which could hide a mismatch between the winner and the saved borrower. Kitdesk embeds the loan in the item, so the check reads the item directly. The test requires one success and one conflict, identifies the successful request by index and compares its full loan with MongoDB. It passed for Ray and Lee competing for A-1.

## 2. UTC due dates

Code0 suggested testing adjacent calendar days. The existing midnight test was extended with an explicit previous-day rejection and next-day acceptance. With the clock fixed just before midnight on 29 February 2032, 28 February failed and 29 February and 1 March succeeded. At midnight on 1 March, 29 February failed. The assertions use the checkout endpoint to exercise the complete validator.

## 3. Request size limit

Code0 suggested sending an oversized payload and checking for a 413 response and unchanged storage. Its example measured the baseline after submitting the request. The revised test snapshots all items first, posts a valid new tag plus a 9,000-character field to /api/items, then compares the complete collection. Both the error response and data comparison passed.

## 4. Inventory search

Code0 recommended checking the exact visible result count and tag after return. The browser test uses the actual inventory rows and accessible search label. It checks the unique tag, searches for the lowercased borrower after reload, then returns the item and searches by tag again. Each search produced one matching equipment row. The final row showed Available and offered Check out.

## Reproduce

Run npm test for the six API cases in [test/api.js](../test/api.js). Start npm run demo and run npm run browser in a second terminal for [test/browser.js](../test/browser.js). Chrome must be installed. Use the demo because the browser test adds a camera.

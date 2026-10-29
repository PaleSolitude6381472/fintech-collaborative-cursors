import assert from "node:assert/strict";
import { decidePayment } from "./decision.ts";

const normal = decidePayment({ accountId: "acct-1", amount: 2400, editorId: "analyst-7", cursor: { line: 12, column: 8 } });
assert.equal(normal.allowed, true);
assert.equal(normal.audit, "cursor_update_recorded");

const highValue = decidePayment({ accountId: "acct-1", amount: 15000, editorId: "analyst-7", cursor: { line: 12, column: 8 } });
assert.equal(highValue.allowed, false);
assert.equal(highValue.data.status, "held_for_review");
console.log("payment decision test passed");

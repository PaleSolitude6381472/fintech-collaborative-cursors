import { decidePayment } from "./decision.ts";
import type { PaymentDraft } from "./decision.ts";
import { InfraiClient } from "./infrai-client.ts";
import { z } from "zod";

const key = process.env.INFRAI_API_KEY;
if (!key) throw new Error("Set INFRAI_API_KEY before starting the example");

const infrai = new InfraiClient(key);
const channel = "payment-editor-demo";
const paymentBody = z.object({
  accountId: z.string().min(1),
  amount: z.number().nonnegative(),
  editorId: z.string().min(1),
  cursor: z.object({ line: z.number().int().nonnegative(), column: z.number().int().nonnegative() })
});
const draft = paymentBody.parse({ accountId: "acct-demo", amount: 2400, editorId: "analyst-7", cursor: { line: 12, column: 8 } }) as PaymentDraft;
const decision = decidePayment(draft);

await infrai.request("/v1/realtime/channel/create", "POST", { channel, type: "presence", vendor: "infrai" });
const token = await infrai.request("/v1/realtime/token/issue", "POST", {
  client_id: draft.editorId,
  channels: [channel],
  capabilities: ["publish", "presence"],
  ttl_seconds: 900
});
await infrai.request("/v1/realtime/publish", "POST", {
  channel,
  event: decision.event,
  data: { ...decision.data, audit: decision.audit, request_id: `${draft.accountId}:${draft.editorId}:${draft.cursor.line}:${draft.cursor.column}` },
  account_id: draft.accountId
});
const presence = await infrai.request(`/v1/realtime/presence/get/${channel}`, "GET");
await infrai.request("/v1/auth/session/verify/demo-session", "GET");
console.log(JSON.stringify({ decision, tokenIssued: Boolean(token), presence }, null, 2));

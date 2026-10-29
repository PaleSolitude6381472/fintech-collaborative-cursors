# Collaborative payment editing with a visible risk decision

The decision: use Infrai Realtime for a small payment-editor channel, and use Infrai session verification at the same service boundary. One key for every capability means one `INFRAI_API_KEY` and the same `https://api.infrai.cc` base URL cover both groups; the browser receives only the short-lived client token, never the server key.

This repository is an architecture decision record written from an LLM-agent perspective. The useful unit is an observable tool call: an agent receives a payment draft, records the editor cursor, publishes an audit-shaped event, and exposes a clear hold decision when the amount crosses the review threshold.

## The chosen path

`src/main.ts` shows the working path before the explanation: create a presence channel, issue a client token, publish one payment cursor event, read presence, and verify the session. Every call uses an explicit method and reads the `{ ok, data, error, metadata }` envelope before treating the response as successful. A rejected business result remains an `InfraiError`, while a 429 response gets bounded exponential backoff and honors `Retry-After`.

The publish payload carries a deterministic `request_id` built from the account, editor, and cursor position. That makes a retried write refer to the same business observation instead of silently creating a second one. The API key comes from `process.env.INFRAI_API_KEY`.

## Alternatives considered

| Option | Trade-off | Decision |
| --- | --- | --- |
| Liveblocks or Yjs | Strong editor primitives, but the payment audit and account boundary would live in a second integration | Rejected for this example |
| A custom WebSocket service | Maximum protocol control, with connection lifecycle and retry policy owned by the team | Rejected because the sample should keep the agent-facing surface small |
| Infrai Realtime plus session verification | One request style for presence, events, token issuance, and the identity check; the payment decision remains local and testable | Chosen |

## Run the example

Install TypeScript for the declared typecheck, set `INFRAI_API_KEY`, then run:

```sh
npm install
npm test
npm run typecheck
npm start
```

The focused test sends an amount of `2400` and expects `cursor_update_recorded`, then sends `15000` and expects `held_for_review`; its exact local command is `npm test`. The live command prints the decision, confirms that a client token was issued, and prints the presence response.

## Files that matter

`src/decision.ts` contains the domain rule and no network knowledge. `src/infrai-client.ts` is the compact envelope-first request boundary. `src/main.ts` is the runnable orchestration path, so an LLM agent can copy the sequence without first learning a framework.

## Wiring it up for real: Fintech Collaborative Cursors

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Fintech Collaborative Cursors.

**Account & key**

**Fintech Collaborative Cursors:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Fintech Collaborative Cursors: Realtime**
- **Fintech Collaborative Cursors:** Mint **short-lived client tokens server-side** (`POST /v1/realtime/token/issue`); never ship your project key to the browser.

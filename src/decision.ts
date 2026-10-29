export type PaymentDraft = {
  accountId: string;
  amount: number;
  editorId: string;
  cursor: { line: number; column: number };
};

export type PaymentDecision = {
  event: string;
  data: Record<string, unknown>;
  audit: string;
  allowed: boolean;
};

export function decidePayment(draft: PaymentDraft): PaymentDecision {
  const allowed = draft.amount <= 10_000;
  return {
    event: "payment.cursor.updated",
    data: {
      editor_id: draft.editorId,
      cursor: draft.cursor,
      amount: draft.amount,
      status: allowed ? "reviewable" : "held_for_review"
    },
    audit: allowed ? "cursor_update_recorded" : "payment_held_for_review",
    allowed
  };
}

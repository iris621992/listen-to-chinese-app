export type FeedbackOutcome = "SUBMITTED" | "INVALID_INPUT" | "RATE_LIMITED" | "SIGN_IN_REQUIRED" | "FAILED";

const PERMISSION_DENIED = "42501";

/** Reads the reply of submit_feedback_report_v1. Only an explicit SUBMITTED counts as sent. */
export function feedbackOutcome(data: unknown, error: { code?: string } | null): FeedbackOutcome {
  // The database decides whether guests may send; it refuses the call when they may not.
  if (error) return error.code === PERMISSION_DENIED ? "SIGN_IN_REQUIRED" : "FAILED";
  const code = data && typeof data === "object" ? (data as { outcome_code?: unknown }).outcome_code : null;
  return code === "SUBMITTED" || code === "INVALID_INPUT" || code === "RATE_LIMITED" ? code : "FAILED";
}

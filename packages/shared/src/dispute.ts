/** Reasons a customer can give when reporting a problem with an order. */
export const DISPUTE_REASONS = [
  { id: "not_done", label: "The job wasn't done" },
  { id: "quality", label: "The quality wasn't good enough" },
  { id: "damage", label: "Something was damaged or is missing" },
  { id: "no_show", label: "The provider didn't show up" },
  { id: "other", label: "Something else" },
] as const;

export type DisputeReasonId = (typeof DISPUTE_REASONS)[number]["id"];

export const DISPUTE_DETAILS_MIN = 10;
export const DISPUTE_DETAILS_MAX = 2000;

export const disputeReasonLabel = (id: string): string | undefined => DISPUTE_REASONS.find((r) => r.id === id)?.label;

/** Returns an error message, or null when the report is valid. */
export function validateDispute(reason: string, details: string): string | null {
  if (!disputeReasonLabel(reason)) return "Choose what went wrong.";
  const d = details.trim();
  if (d.length < DISPUTE_DETAILS_MIN) return `Tell us a little more (at least ${DISPUTE_DETAILS_MIN} characters) so we can sort it out.`;
  if (d.length > DISPUTE_DETAILS_MAX) return `Please keep it under ${DISPUTE_DETAILS_MAX} characters.`;
  return null;
}

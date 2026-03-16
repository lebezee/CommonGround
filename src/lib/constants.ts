export const ROLES = { TRUSTEE: "trustee", OWNER: "owner" } as const;

export const INVOICE_STATUSES = {
  DRAFT: "draft",
  ISSUED: "issued",
  PAID: "paid",
  PARTIALLY_PAID: "partially_paid",
  OVERDUE: "overdue",
} as const;

export const PAYMENT_METHODS = {
  EFT: "eft",
  CASH: "cash",
  DEBIT_ORDER: "debit_order",
  OTHER: "other",
} as const;

export const LEVY_TYPES = {
  FIXED: "fixed",
  PQ_BASED: "pq_based",
} as const;

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  eft: "EFT",
  cash: "Cash",
  debit_order: "Debit Order",
  other: "Other",
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  issued: "Issued",
  paid: "Paid",
  partially_paid: "Partially Paid",
  overdue: "Overdue",
};

export const LEVY_CATEGORIES = [
  "Levies",
  "Utilities",
  "Insurance",
  "Maintenance",
  "Compliance",
  "Other",
] as const;

// Linear month-end projection (spec §6.2 footnote). Reused on dashboard,
// budgets page, and category detail. All math in BigInt cents (§4.1).

export interface ProjectionInput {
  spentCents: bigint;
  budgetCents: bigint;
  daysElapsed: number;
  daysInMonth: number;
}

export interface Projection {
  projectedSpendCents: bigint;
  projectedUnderspendCents: bigint;
  overBudget: boolean;
}

export function projectMonth({
  spentCents,
  budgetCents,
  daysElapsed,
  daysInMonth,
}: ProjectionInput): Projection {
  const projectedSpendCents =
    daysElapsed > 0
      ? (spentCents * BigInt(daysInMonth)) / BigInt(daysElapsed)
      : 0n;
  const projectedUnderspendCents =
    budgetCents > projectedSpendCents ? budgetCents - projectedSpendCents : 0n;
  return {
    projectedSpendCents,
    projectedUnderspendCents,
    overBudget: projectedSpendCents > budgetCents,
  };
}

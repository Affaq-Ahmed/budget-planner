export type Money = bigint;
export type MonthKey =
  `${number}-${"01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12"}`;
export type TransactionType = "income" | "expense" | "saving" | "debt";

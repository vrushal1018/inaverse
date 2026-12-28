export const LEAVE_RULES = {
  ESIC_SALARY_LIMIT: 21_000,
  PL_ANNUAL: 15,
  CL_ANNUAL: 8,
  SL_ANNUAL: 8,
  PL_CARRY_FORWARD_CAP: 45
} as const;

export type LeaveCategory = "esic" | "non_esic";
export type PolicyLeaveType = "PL" | "CL" | "SL";

export type ComputedLeaveBalance = {
  /** UI code: PL, CL, SL */
  code: PolicyLeaveType;
  /** Storage/DB code: EL maps to PL */
  dbType: "EL" | "CL" | "SL";
  label: string;
  eligible: boolean;
  annual: number;
  monthlyRate: number;
  carryForward: number;
  carryForwardCap: number | null;
  earned: number;
  taken: number;
  available: number;
  note: string;
};

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** ESIC if monthly salary is <= ₹21,000; Non-ESIC if > ₹21,000. */
export function leaveCategoryFromSalary(monthlySalary?: number | null): LeaveCategory {
  if (typeof monthlySalary === "number" && Number.isFinite(monthlySalary) && monthlySalary <= LEAVE_RULES.ESIC_SALARY_LIMIT) {
    return "esic";
  }
  return "non_esic";
}

/** PL carry-forward cap at 45 days max. Once it hits 45, no more PL is added. */
export function capCarryForwardPL(unusedPL: number): number {
  return Math.min(LEAVE_RULES.PL_CARRY_FORWARD_CAP, Math.max(0, round2(unusedPL)));
}

/** Calendar year Jan–Dec: monthsElapsed is 1 for Jan ... 12 for Dec. */
export function monthsElapsedInYear(date = new Date()): number {
  const m = date.getMonth() + 1;
  return Math.min(12, Math.max(1, m));
}

export function computeLeavePolicyBalances(input: {
  category: LeaveCategory;
  monthsElapsed?: number;
  carryForwardPL?: number;
  taken?: Partial<Record<"PL" | "EL" | "CL" | "SL", number>>;
}): ComputedLeaveBalance[] {
  const months = Math.min(12, Math.max(1, input.monthsElapsed ?? monthsElapsedInYear()));
  const isEsic = input.category === "esic";
  const cfPL = capCarryForwardPL(input.carryForwardPL ?? 0);

  const takenPL = round2(Math.max(0, (input.taken?.PL ?? 0) + (input.taken?.EL ?? 0)));
  const takenCL = round2(Math.max(0, input.taken?.CL ?? 0));
  const takenSL = round2(Math.max(0, input.taken?.SL ?? 0));

  const plMonthly = round2(LEAVE_RULES.PL_ANNUAL / 12); // 1.25
  const clMonthly = round2(LEAVE_RULES.CL_ANNUAL / 12); // 0.67
  const slMonthly = round2(LEAVE_RULES.SL_ANNUAL / 12); // 0.67

  // PL accrues at 15/12 per month and stops growing once total hits 45.
  const plEarned = Math.min(LEAVE_RULES.PL_CARRY_FORWARD_CAP, round2(cfPL + (LEAVE_RULES.PL_ANNUAL / 12) * months));
  const clEarned = round2((LEAVE_RULES.CL_ANNUAL / 12) * months);
  const slEarned = isEsic ? 0 : round2((LEAVE_RULES.SL_ANNUAL / 12) * months);

  return [
    {
      code: "PL",
      dbType: "EL",
      label: "Privilege Leave",
      eligible: true,
      annual: LEAVE_RULES.PL_ANNUAL,
      monthlyRate: plMonthly,
      carryForward: cfPL,
      carryForwardCap: LEAVE_RULES.PL_CARRY_FORWARD_CAP,
      earned: plEarned,
      taken: takenPL,
      available: Math.max(0, round2(plEarned - takenPL)),
      note: `Carries forward · capped at ${LEAVE_RULES.PL_CARRY_FORWARD_CAP} days`
    },
    {
      code: "CL",
      dbType: "CL",
      label: "Casual Leave",
      eligible: true,
      annual: LEAVE_RULES.CL_ANNUAL,
      monthlyRate: clMonthly,
      carryForward: 0,
      carryForwardCap: null,
      earned: clEarned,
      taken: takenCL,
      available: Math.max(0, round2(clEarned - takenCL)),
      note: "Resets every Jan · ~1 full day every 2 months"
    },
    {
      code: "SL",
      dbType: "SL",
      label: "Sick Leave",
      eligible: !isEsic,
      annual: isEsic ? 0 : LEAVE_RULES.SL_ANNUAL,
      monthlyRate: isEsic ? 0 : slMonthly,
      carryForward: 0,
      carryForwardCap: null,
      earned: slEarned,
      taken: takenSL,
      available: isEsic ? 0 : Math.max(0, round2(slEarned - takenSL)),
      note: isEsic
        ? "Not eligible under ESIC (salary ≤ ₹21,000)"
        : "Resets every Jan · ~1 full day every 2 months"
    }
  ];
}

export function validateLeaveRequest(input: {
  type: "PL" | "EL" | "CL" | "SL" | "LOP";
  days: number;
  category: LeaveCategory;
  balances: ComputedLeaveBalance[];
}): string | null {
  if (input.type === "LOP") return null;
  const code: PolicyLeaveType = input.type === "EL" ? "PL" : input.type;
  const bal = input.balances.find((b) => b.code === code);
  if (!bal) return null;
  if (!bal.eligible) {
    return "ESIC employees (salary ≤ ₹21,000) are eligible for PL and CL only, not SL.";
  }
  if (input.days > bal.available) {
    return `Only ${bal.available} ${bal.code} day${bal.available === 1 ? "" : "s"} earned & available so far this year (${bal.earned} earned − ${bal.taken} taken). Apply for fewer days or choose LOP.`;
  }
  return null;
}


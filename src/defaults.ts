import { roundCents } from "./lib/money.ts";
import type {
  ExpensePeriod,
  Inputs,
  LoanTerms,
  Scenario,
  SecondLoan,
  Store,
} from "./types.ts";

const DOLLAR_KEYS = [
  "managementAmount",
  "water",
  "hydro",
  "gas",
  "hotWaterTank",
  "otherUtilities",
  "insurance",
  "propertyTaxes",
  "repairs",
] as const;

export function blankLoan(): LoanTerms {
  return {
    usePrice: false,
    purchasePrice: 0,
    ltvPercent: 80,
    amount: 0,
    ratePercent: 0,
    amortizationYears: 25,
    compounding: "semi-annual",
  };
}

export function blankSecondLoan(): SecondLoan {
  return {
    amount: 0,
    ratePercent: 0,
    amortizationYears: 25,
    compounding: "semi-annual",
  };
}

export function blankInputs(): Inputs {
  return {
    units: [{ id: crypto.randomUUID(), name: "Unit 1", monthlyRent: 0 }],
    otherMonthlyIncome: 0,
    vacancyPercent: 5,
    loan: blankLoan(),
    secondLoanEnabled: false,
    secondLoan: blankSecondLoan(),
    expensePeriod: "monthly",
    managementMode: "percent",
    managementPercent: 0,
    managementAmount: 0,
    water: 0,
    hydro: 0,
    gas: 0,
    hotWaterTank: 0,
    otherUtilities: 0,
    insurance: 0,
    propertyTaxes: 0,
    repairs: 0,
    targetDscr: 1.2,
  };
}

/** A filled-in Hamilton triplex so the first screen already has a ratio. */
export function sampleInputs(): Inputs {
  return {
    units: [
      { id: "sample-upper", name: "Upper — 2 bedroom", monthlyRent: 2400 },
      { id: "sample-main", name: "Main — 1 bedroom", monthlyRent: 1950 },
      { id: "sample-basement", name: "Basement", monthlyRent: 1650 },
    ],
    otherMonthlyIncome: 150,
    vacancyPercent: 5,
    loan: {
      usePrice: true,
      purchasePrice: 875000,
      ltvPercent: 80,
      amount: 700000,
      ratePercent: 4.89,
      amortizationYears: 30,
      compounding: "semi-annual",
    },
    secondLoanEnabled: false,
    secondLoan: blankSecondLoan(),
    expensePeriod: "monthly",
    managementMode: "percent",
    managementPercent: 8,
    managementAmount: 0,
    water: 95,
    hydro: 0,
    gas: 140,
    hotWaterTank: 45,
    otherUtilities: 0,
    insurance: 215,
    propertyTaxes: 540,
    repairs: 0,
    targetDscr: 1.2,
  };
}

export function withExpensePeriod(inputs: Inputs, period: ExpensePeriod): Inputs {
  if (period === inputs.expensePeriod) return inputs;
  const factor = period === "annual" ? 12 : 1 / 12;
  const next: Inputs = { ...inputs, expensePeriod: period };
  for (const key of DOLLAR_KEYS) {
    next[key] = roundCents(inputs[key] * factor);
  }
  return next;
}

export function createScenario(inputs: Inputs, name: string): Scenario {
  return {
    id: crypto.randomUUID(),
    name,
    inputs,
    updatedAt: new Date().toISOString(),
  };
}

export function createInitialStore(): Store {
  const scenario = createScenario(sampleInputs(), "Sample — Hamilton triplex");
  return { version: 1, activeId: scenario.id, scenarios: [scenario] };
}

export function uniqueName(existing: readonly string[], base: string): string {
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

import { blankInputs, blankLoan, blankSecondLoan, createInitialStore } from "../defaults.ts";
import type {
  Compounding,
  ExpensePeriod,
  Inputs,
  LoanTerms,
  ManagementMode,
  Scenario,
  SecondLoan,
  Store,
  Unit,
} from "../types.ts";

export const STORAGE_KEY = "ontario-dscr.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function compounding(value: unknown, fallback: Compounding): Compounding {
  return value === "monthly" || value === "semi-annual" ? value : fallback;
}

function coerceUnits(value: unknown): Unit[] {
  if (!Array.isArray(value)) return blankInputs().units;
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    return {
      id: str(record.id, `unit-${index + 1}`),
      name: str(record.name, ""),
      monthlyRent: num(record.monthlyRent, 0),
    };
  });
}

function coerceLoan(value: unknown): LoanTerms {
  const fallback = blankLoan();
  const record = isRecord(value) ? value : {};
  return {
    usePrice: typeof record.usePrice === "boolean" ? record.usePrice : fallback.usePrice,
    purchasePrice: num(record.purchasePrice, fallback.purchasePrice),
    ltvPercent: num(record.ltvPercent, fallback.ltvPercent),
    amount: num(record.amount, fallback.amount),
    ratePercent: num(record.ratePercent, fallback.ratePercent),
    amortizationYears: num(record.amortizationYears, fallback.amortizationYears),
    compounding: compounding(record.compounding, fallback.compounding),
  };
}

function coerceSecond(value: unknown): SecondLoan {
  const fallback = blankSecondLoan();
  const record = isRecord(value) ? value : {};
  return {
    amount: num(record.amount, fallback.amount),
    ratePercent: num(record.ratePercent, fallback.ratePercent),
    amortizationYears: num(record.amortizationYears, fallback.amortizationYears),
    compounding: compounding(record.compounding, fallback.compounding),
  };
}

export function coerceInputs(value: unknown): Inputs {
  const fallback = blankInputs();
  const record = isRecord(value) ? value : {};
  const period: ExpensePeriod = record.expensePeriod === "annual" ? "annual" : "monthly";
  const managementMode: ManagementMode =
    record.managementMode === "amount" ? "amount" : "percent";
  return {
    units: coerceUnits(record.units),
    otherMonthlyIncome: num(record.otherMonthlyIncome, fallback.otherMonthlyIncome),
    vacancyPercent: num(record.vacancyPercent, fallback.vacancyPercent),
    loan: coerceLoan(record.loan),
    secondLoanEnabled: record.secondLoanEnabled === true,
    secondLoan: coerceSecond(record.secondLoan),
    expensePeriod: period,
    managementMode,
    managementPercent: num(record.managementPercent, fallback.managementPercent),
    managementAmount: num(record.managementAmount, fallback.managementAmount),
    water: num(record.water, 0),
    hydro: num(record.hydro, 0),
    gas: num(record.gas, 0),
    hotWaterTank: num(record.hotWaterTank, 0),
    otherUtilities: num(record.otherUtilities, 0),
    insurance: num(record.insurance, 0),
    propertyTaxes: num(record.propertyTaxes, 0),
    repairs: num(record.repairs, 0),
    targetDscr: num(record.targetDscr, fallback.targetDscr),
  };
}

function coerceScenario(value: unknown, index: number): Scenario | null {
  if (!isRecord(value)) return null;
  const inputs = coerceInputs(value.inputs);
  return {
    id: str(value.id, `scenario-${index + 1}`),
    name: str(value.name, "Untitled property"),
    inputs,
    updatedAt: str(value.updatedAt, new Date().toISOString()),
  };
}

export function coerceStore(value: unknown): Store {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.scenarios)) {
    return createInitialStore();
  }
  const scenarios = value.scenarios
    .map((scenario, index) => coerceScenario(scenario, index))
    .filter((scenario): scenario is Scenario => scenario !== null);
  if (scenarios.length === 0) return createInitialStore();
  const requested = str(value.activeId, "");
  const activeId = scenarios.some((scenario) => scenario.id === requested)
    ? requested
    : scenarios[0].id;
  return { version: 1, activeId, scenarios };
}

export function loadStore(): Store {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return createInitialStore();
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();
    return coerceStore(JSON.parse(raw) as unknown);
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store: Store): boolean {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

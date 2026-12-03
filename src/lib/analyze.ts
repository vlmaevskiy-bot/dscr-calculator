import type { Compounding, Inputs } from "../types.ts";
import { nonNegative, roundCents } from "./money.ts";
import {
  amortizationMonths,
  loanFromPayment,
  loanPrincipal,
  mortgagePayment,
} from "./mortgage.ts";

export const SENSITIVITY_STEPS = [-1, -0.5, 0, 0.5, 1] as const;
export const SENSITIVITY_AMORTIZATIONS = [25, 30, 35, 40] as const;

export type SensitivityCell = {
  amortizationYears: number;
  dscr: number | null;
  isCurrent: boolean;
};

export type SensitivityRow = {
  ratePercent: number;
  isCurrent: boolean;
  cells: SensitivityCell[];
};

export type Analysis = {
  rentMonthly: number;
  otherMonthly: number;
  grossMonthly: number;
  grossAnnual: number;
  vacancyPercent: number;
  vacancyLossMonthly: number;
  vacancyLossAnnual: number;
  egiMonthly: number;
  egiAnnual: number;
  managementMonthly: number;
  managementAnnual: number;
  waterMonthly: number;
  hydroMonthly: number;
  gasMonthly: number;
  hotWaterTankMonthly: number;
  otherUtilitiesMonthly: number;
  insuranceMonthly: number;
  taxesMonthly: number;
  repairsMonthly: number;
  expensesMonthly: number;
  expensesAnnual: number;
  noiMonthly: number;
  noiAnnual: number;
  primaryPrincipal: number;
  primaryPayment: number;
  secondPrincipal: number;
  secondPayment: number;
  debtServiceMonthly: number;
  debtServiceAnnual: number;
  dscr: number | null;
  cashFlowMonthly: number;
  cashFlowAnnual: number;
  maxLoan: number | null;
  sensitivity: SensitivityRow[];
};

export type DscrBand = "empty" | "short" | "thin" | "covered";

export function dscrBand(dscr: number | null): DscrBand {
  if (dscr === null || !Number.isFinite(dscr)) return "empty";
  if (dscr < 1) return "short";
  if (dscr < 1.2) return "thin";
  return "covered";
}

export function coverageRatio(
  noiAnnual: number,
  debtServiceAnnual: number,
): number | null {
  if (!Number.isFinite(noiAnnual)) return null;
  if (!Number.isFinite(debtServiceAnnual) || debtServiceAnnual <= 0) return null;
  return noiAnnual / debtServiceAnnual;
}

/**
 * Largest principal whose payment, after any reserved second-loan payment,
 * keeps annual debt service at NOI / target DSCR.
 * Returns null when the target is not a positive number, and 0 when income
 * cannot support more debt.
 */
export function maxSupportableLoan(options: {
  noiAnnual: number;
  targetDscr: number;
  annualRate: number;
  years: number;
  compounding: Compounding;
  reservedMonthlyPayment?: number;
}): number | null {
  const target = options.targetDscr;
  if (!Number.isFinite(target) || target <= 0) return null;
  if (!Number.isFinite(options.noiAnnual) || options.noiAnnual <= 0) return 0;
  const reserved = nonNegative(options.reservedMonthlyPayment ?? 0);
  const room = options.noiAnnual / target / 12 - reserved;
  if (room <= 0) return 0;
  return loanFromPayment(room, options.annualRate, options.years, options.compounding);
}

function perYear(monthly: number): number {
  return roundCents(monthly * 12);
}

function monthlyDollars(amount: number, period: Inputs["expensePeriod"]): number {
  const value = nonNegative(amount);
  return period === "annual" ? value / 12 : value;
}

function roundedPayment(
  principal: number,
  ratePercent: number,
  years: number,
  compounding: Compounding,
): number {
  return roundCents(
    mortgagePayment(principal, nonNegative(ratePercent) / 100, years, compounding),
  );
}

export function analyze(inputs: Inputs): Analysis {
  const rentMonthly = roundCents(
    inputs.units.reduce((sum, unit) => sum + nonNegative(unit.monthlyRent), 0),
  );
  const otherMonthly = roundCents(nonNegative(inputs.otherMonthlyIncome));
  const grossMonthly = roundCents(rentMonthly + otherMonthly);
  const vacancyPercent = Math.min(100, nonNegative(inputs.vacancyPercent));
  const vacancyLossMonthly = roundCents((grossMonthly * vacancyPercent) / 100);
  const egiMonthly = roundCents(grossMonthly - vacancyLossMonthly);

  const managementMonthly =
    inputs.managementMode === "percent"
      ? roundCents((egiMonthly * nonNegative(inputs.managementPercent)) / 100)
      : roundCents(monthlyDollars(inputs.managementAmount, inputs.expensePeriod));

  const waterMonthly = roundCents(monthlyDollars(inputs.water, inputs.expensePeriod));
  const hydroMonthly = roundCents(monthlyDollars(inputs.hydro, inputs.expensePeriod));
  const gasMonthly = roundCents(monthlyDollars(inputs.gas, inputs.expensePeriod));
  const hotWaterTankMonthly = roundCents(
    monthlyDollars(inputs.hotWaterTank, inputs.expensePeriod),
  );
  const otherUtilitiesMonthly = roundCents(
    monthlyDollars(inputs.otherUtilities, inputs.expensePeriod),
  );
  const insuranceMonthly = roundCents(
    monthlyDollars(inputs.insurance, inputs.expensePeriod),
  );
  const taxesMonthly = roundCents(monthlyDollars(inputs.propertyTaxes, inputs.expensePeriod));
  const repairsMonthly = roundCents(monthlyDollars(inputs.repairs, inputs.expensePeriod));

  const expensesMonthly = roundCents(
    managementMonthly +
      waterMonthly +
      hydroMonthly +
      gasMonthly +
      hotWaterTankMonthly +
      otherUtilitiesMonthly +
      insuranceMonthly +
      taxesMonthly +
      repairsMonthly,
  );
  const noiMonthly = roundCents(egiMonthly - expensesMonthly);
  const noiAnnual = perYear(noiMonthly);

  const primaryPrincipal = roundCents(loanPrincipal(inputs.loan));
  const primaryPayment = roundedPayment(
    primaryPrincipal,
    inputs.loan.ratePercent,
    inputs.loan.amortizationYears,
    inputs.loan.compounding,
  );
  const secondPrincipal = inputs.secondLoanEnabled
    ? roundCents(nonNegative(inputs.secondLoan.amount))
    : 0;
  const secondPayment = inputs.secondLoanEnabled
    ? roundedPayment(
        secondPrincipal,
        inputs.secondLoan.ratePercent,
        inputs.secondLoan.amortizationYears,
        inputs.secondLoan.compounding,
      )
    : 0;

  const debtServiceMonthly = roundCents(primaryPayment + secondPayment);
  const debtServiceAnnual = perYear(debtServiceMonthly);
  const dscr = coverageRatio(noiAnnual, debtServiceAnnual);
  const cashFlowMonthly = roundCents(noiMonthly - debtServiceMonthly);
  const cashFlowAnnual = perYear(cashFlowMonthly);

  const maxLoan = maxSupportableLoan({
    noiAnnual,
    targetDscr: inputs.targetDscr,
    annualRate: nonNegative(inputs.loan.ratePercent) / 100,
    years: inputs.loan.amortizationYears,
    compounding: inputs.loan.compounding,
    reservedMonthlyPayment: secondPayment,
  });

  const enteredRate = nonNegative(inputs.loan.ratePercent);
  const currentMonths = amortizationMonths(inputs.loan.amortizationYears);
  const sensitivity: SensitivityRow[] = SENSITIVITY_STEPS.map((step) => {
    const ratePercent =
      step === 0
        ? enteredRate
        : Math.round(Math.max(0, enteredRate + step) * 1000) / 1000;
    return {
      ratePercent,
      isCurrent: step === 0,
      cells: SENSITIVITY_AMORTIZATIONS.map((years) => {
        const payment = roundedPayment(
          primaryPrincipal,
          ratePercent,
          years,
          inputs.loan.compounding,
        );
        const annualDebt = perYear(roundCents(payment + secondPayment));
        return {
          amortizationYears: years,
          dscr: coverageRatio(noiAnnual, annualDebt),
          isCurrent: step === 0 && amortizationMonths(years) === currentMonths,
        };
      }),
    };
  });

  return {
    rentMonthly,
    otherMonthly,
    grossMonthly,
    grossAnnual: perYear(grossMonthly),
    vacancyPercent,
    vacancyLossMonthly,
    vacancyLossAnnual: perYear(vacancyLossMonthly),
    egiMonthly,
    egiAnnual: perYear(egiMonthly),
    managementMonthly,
    managementAnnual: perYear(managementMonthly),
    waterMonthly,
    hydroMonthly,
    gasMonthly,
    hotWaterTankMonthly,
    otherUtilitiesMonthly,
    insuranceMonthly,
    taxesMonthly,
    repairsMonthly,
    expensesMonthly,
    expensesAnnual: perYear(expensesMonthly),
    noiMonthly,
    noiAnnual,
    primaryPrincipal,
    primaryPayment,
    secondPrincipal,
    secondPayment,
    debtServiceMonthly,
    debtServiceAnnual,
    dscr,
    cashFlowMonthly,
    cashFlowAnnual,
    maxLoan,
    sensitivity,
  };
}

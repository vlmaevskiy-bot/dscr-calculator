import type { Compounding } from "../types.ts";
import { nonNegative } from "./money.ts";

/**
 * Canadian fixed-rate payment.
 *
 * Semi-annual compounding follows the residential convention: the quoted
 * annual rate is compounded twice a year, then converted to a monthly rate
 * with `(1 + annualRate / 2) ^ (1/6) - 1`. Monthly compounding uses
 * `annualRate / 12`. `annualRate` is a decimal, so 5% is `0.05`.
 */
export function monthlyInterestRate(
  annualRate: number,
  compounding: Compounding,
): number {
  const rate = nonNegative(annualRate);
  if (compounding === "semi-annual") {
    return (1 + rate / 2) ** (1 / 6) - 1;
  }
  return rate / 12;
}

export function amortizationMonths(years: number): number {
  if (!Number.isFinite(years) || years <= 0) return 0;
  return Math.max(0, Math.round(years * 12));
}

export function mortgagePayment(
  principal: number,
  annualRate: number,
  years: number,
  compounding: Compounding,
): number {
  const balance = nonNegative(principal);
  const months = amortizationMonths(years);
  if (balance === 0 || months === 0) return 0;
  const monthly = monthlyInterestRate(annualRate, compounding);
  if (monthly === 0) return balance / months;
  const growth = (1 + monthly) ** months;
  return (balance * monthly * growth) / (growth - 1);
}

export function loanFromPayment(
  payment: number,
  annualRate: number,
  years: number,
  compounding: Compounding,
): number {
  const monthlyPayment = nonNegative(payment);
  const months = amortizationMonths(years);
  if (monthlyPayment === 0 || months === 0) return 0;
  const monthly = monthlyInterestRate(annualRate, compounding);
  if (monthly === 0) return monthlyPayment * months;
  const growth = (1 + monthly) ** months;
  return (monthlyPayment * (growth - 1)) / (monthly * growth);
}

export function loanPrincipal(loan: {
  usePrice: boolean;
  purchasePrice: number;
  ltvPercent: number;
  amount: number;
}): number {
  if (loan.usePrice) {
    return (nonNegative(loan.purchasePrice) * nonNegative(loan.ltvPercent)) / 100;
  }
  return nonNegative(loan.amount);
}

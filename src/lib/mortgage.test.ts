import { describe, expect, it } from "vitest";
import {
  loanFromPayment,
  monthlyInterestRate,
  mortgagePayment,
} from "./mortgage.ts";
import { maxSupportableLoan } from "./analyze.ts";

describe("Canadian mortgage payment", () => {
  it("converts a semi-annual rate with (1 + r/2) ^ (1/6) - 1", () => {
    const annual = 0.05;
    expect(monthlyInterestRate(annual, "semi-annual")).toBeCloseTo(
      (1 + annual / 2) ** (1 / 6) - 1,
      12,
    );
    expect(monthlyInterestRate(annual, "monthly")).toBeCloseTo(annual / 12, 12);
  });

  it("prices $1,000,000 at 5% over 25 years to the published cent", () => {
    expect(mortgagePayment(1_000_000, 0.05, 25, "semi-annual")).toBeCloseTo(5816.05, 2);
    expect(mortgagePayment(1_000_000, 0.05, 25, "monthly")).toBeCloseTo(5845.9, 2);
  });

  it("spreads a zero-interest loan in equal monthly amounts", () => {
    expect(mortgagePayment(120_000, 0, 10, "semi-annual")).toBeCloseTo(1000, 8);
    expect(mortgagePayment(120_000, 0, 10, "monthly")).toBeCloseTo(1000, 8);
  });

  it("returns zero when there is no balance or no term", () => {
    expect(mortgagePayment(0, 0.05, 25, "semi-annual")).toBe(0);
    expect(mortgagePayment(250_000, 0.05, 0, "monthly")).toBe(0);
    expect(mortgagePayment(-10, 0.05, 25, "semi-annual")).toBe(0);
  });

  it("inverts a payment back to the original principal", () => {
    const payment = mortgagePayment(1_000_000, 0.05, 25, "semi-annual");
    expect(loanFromPayment(payment, 0.05, 25, "semi-annual")).toBeCloseTo(1_000_000, 2);
  });
});

describe("maximum loan at a target DSCR", () => {
  it("supports $1,000,000 when NOI is 1.20 times that loan's debt service", () => {
    const payment = mortgagePayment(1_000_000, 0.05, 25, "semi-annual");
    const loan = maxSupportableLoan({
      noiAnnual: payment * 12 * 1.2,
      targetDscr: 1.2,
      annualRate: 0.05,
      years: 25,
      compounding: "semi-annual",
    });
    expect(loan).toBeCloseTo(1_000_000, 2);
  });

  it("reserves the second loan's payment before sizing the first", () => {
    const payment = mortgagePayment(1_000_000, 0.05, 25, "monthly");
    const reserved = 400;
    const loan = maxSupportableLoan({
      noiAnnual: (payment + reserved) * 12 * 1.25,
      targetDscr: 1.25,
      annualRate: 0.05,
      years: 25,
      compounding: "monthly",
      reservedMonthlyPayment: reserved,
    });
    expect(loan).toBeCloseTo(1_000_000, 2);
  });

  it("returns null for a non-positive target and zero when NOI cannot carry debt", () => {
    expect(
      maxSupportableLoan({
        noiAnnual: 50_000,
        targetDscr: 0,
        annualRate: 0.05,
        years: 25,
        compounding: "semi-annual",
      }),
    ).toBeNull();
    expect(
      maxSupportableLoan({
        noiAnnual: -1000,
        targetDscr: 1.2,
        annualRate: 0.05,
        years: 25,
        compounding: "semi-annual",
      }),
    ).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { sampleInputs, withExpensePeriod } from "../defaults.ts";
import type { Inputs } from "../types.ts";
import { analyze, dscrBand } from "./analyze.ts";
import { buildCsv } from "./csv.ts";
import { mortgagePayment } from "./mortgage.ts";

function fixture(overrides: Partial<Inputs> = {}): Inputs {
  const sample = sampleInputs();
  return {
    ...sample,
    ...overrides,
    units: overrides.units ?? [
      { id: "a", name: "A", monthlyRent: 1000 },
      { id: "b", name: "B", monthlyRent: 500 },
    ],
    loan: { ...sample.loan, usePrice: false, amount: 200_000, ratePercent: 5, amortizationYears: 25, ...overrides.loan },
    secondLoan: { ...sample.secondLoan, ...overrides.secondLoan },
  };
}

describe("NOI, DSCR, and cash flow", () => {
  const inputs = fixture({
    otherMonthlyIncome: 100,
    vacancyPercent: 10,
    managementMode: "percent",
    managementPercent: 10,
    expensePeriod: "monthly",
    water: 20,
    hydro: 10,
    gas: 30,
    hotWaterTank: 15,
    otherUtilities: 5,
    insurance: 100,
    propertyTaxes: 200,
    repairs: 50,
    secondLoanEnabled: false,
    targetDscr: 1.2,
  });

  it("builds effective income, expenses, and NOI from the rent roll", () => {
    const result = analyze(inputs);
    expect(result.grossMonthly).toBeCloseTo(1600, 2);
    expect(result.vacancyLossMonthly).toBeCloseTo(160, 2);
    expect(result.egiMonthly).toBeCloseTo(1440, 2);
    expect(result.managementMonthly).toBeCloseTo(144, 2);
    expect(result.expensesMonthly).toBeCloseTo(574, 2);
    expect(result.noiMonthly).toBeCloseTo(866, 2);
    expect(result.noiAnnual).toBeCloseTo(10392, 2);
  });

  it("sets DSCR to annual NOI divided by annual debt service", () => {
    const result = analyze(inputs);
    const payment = Math.round(mortgagePayment(200_000, 0.05, 25, "semi-annual") * 100) / 100;
    expect(result.primaryPayment).toBeCloseTo(payment, 2);
    expect(result.debtServiceAnnual).toBeCloseTo(payment * 12, 2);
    expect(result.dscr).toBeCloseTo(result.noiAnnual / result.debtServiceAnnual, 8);
    expect(result.cashFlowMonthly).toBeCloseTo(result.noiMonthly - result.primaryPayment, 2);
    expect(result.cashFlowAnnual).toBeCloseTo(result.cashFlowMonthly * 12, 2);
  });

  it("sizes the max loan so its payment hits the target DSCR", () => {
    const result = analyze(inputs);
    expect(result.maxLoan).not.toBeNull();
    const payment = mortgagePayment(result.maxLoan ?? 0, 0.05, 25, "semi-annual");
    expect(payment * 12).toBeCloseTo(result.noiAnnual / 1.2, 1);
  });

  it("treats an annual dollar entry as one twelfth per month", () => {
    const annual = withExpensePeriod(
      { ...inputs, managementMode: "amount", managementAmount: 144 },
      "annual",
    );
    expect(annual.expensePeriod).toBe("annual");
    expect(annual.insurance).toBeCloseTo(1200, 2);
    const result = analyze(annual);
    expect(result.managementMonthly).toBeCloseTo(144, 2);
    expect(result.insuranceMonthly).toBeCloseTo(100, 2);
    expect(result.noiMonthly).toBeCloseTo(866, 2);
  });

  it("uses a dollar management fee instead of the percent", () => {
    const result = analyze({
      ...inputs,
      managementMode: "amount",
      managementAmount: 200,
      managementPercent: 10,
    });
    expect(result.managementMonthly).toBeCloseTo(200, 2);
    expect(result.noiMonthly).toBeCloseTo(810, 2);
  });

  it("lowers DSCR and the remaining first mortgage when a second loan is on", () => {
    const alone = analyze(inputs);
    const both = analyze({
      ...inputs,
      secondLoanEnabled: true,
      secondLoan: {
        amount: 50_000,
        ratePercent: 7,
        amortizationYears: 15,
        compounding: "monthly",
      },
    });
    expect(both.secondPayment).toBeGreaterThan(0);
    expect(both.debtServiceMonthly).toBeCloseTo(both.primaryPayment + both.secondPayment, 2);
    expect(both.dscr ?? 0).toBeLessThan(alone.dscr ?? 0);
    expect(both.maxLoan ?? 0).toBeLessThan(alone.maxLoan ?? 0);
    const room = mortgagePayment(both.maxLoan ?? 0, 0.05, 25, "semi-annual");
    expect((room + both.secondPayment) * 12).toBeCloseTo(both.noiAnnual / 1.2, 1);
  });

  it("leaves DSCR blank when nothing is borrowed", () => {
    const result = analyze({
      ...inputs,
      loan: { ...inputs.loan, usePrice: false, amount: 0 },
    });
    expect(result.debtServiceAnnual).toBe(0);
    expect(result.dscr).toBeNull();
    expect(result.cashFlowMonthly).toBeCloseTo(result.noiMonthly, 2);
    expect(dscrBand(result.dscr)).toBe("empty");
  });

  it("clamps vacancy at 100% and ignores negative rent", () => {
    const result = analyze({
      ...inputs,
      vacancyPercent: 150,
      units: [{ id: "a", name: "A", monthlyRent: -500 }],
      otherMonthlyIncome: 0,
    });
    expect(result.vacancyPercent).toBe(100);
    expect(result.grossMonthly).toBe(0);
    expect(result.egiMonthly).toBe(0);
    expect(result.noiMonthly).toBeLessThan(0);
    expect(result.maxLoan).toBe(0);
    expect(dscrBand(result.dscr)).toBe("short");
  });

  it("colours the coverage bands at 1.00 and 1.20", () => {
    expect(dscrBand(0.99)).toBe("short");
    expect(dscrBand(1)).toBe("thin");
    expect(dscrBand(1.19)).toBe("thin");
    expect(dscrBand(1.2)).toBe("covered");
  });

  it("matches the headline DSCR in the sensitivity cell for the entered term", () => {
    const result = analyze(inputs);
    const current = result.sensitivity.find((row) => row.isCurrent);
    const cell = current?.cells.find((item) => item.isCurrent);
    expect(result.sensitivity).toHaveLength(5);
    expect(current?.cells).toHaveLength(4);
    expect(current?.ratePercent).toBe(5);
    expect(cell?.amortizationYears).toBe(25);
    expect(cell?.dscr).toBe(result.dscr);
  });
});

describe("sample Hamilton triplex", () => {
  it("lands between 1.00 and 1.20 on the starter numbers", () => {
    const result = analyze(sampleInputs());
    expect(result.primaryPrincipal).toBe(700_000);
    expect(result.grossMonthly).toBe(6150);
    expect(result.noiMonthly).toBeCloseTo(4340.1, 2);
    expect(result.primaryPayment).toBeCloseTo(3689.99, 2);
    expect(result.dscr).toBeCloseTo(1.176, 3);
    expect(dscrBand(result.dscr)).toBe("thin");
    expect(result.maxLoan ?? 0).toBeGreaterThan(680_000);
    expect(result.maxLoan ?? 0).toBeLessThan(690_000);
  });
});

describe("CSV summary", () => {
  it("quotes a property name that contains a comma", () => {
    const inputs = sampleInputs();
    const csv = buildCsv('Hamilton, "triplex"', inputs, analyze(inputs));
    expect(csv.startsWith('Ontario DSCR summary\r\nProperty,"Hamilton, ""triplex"""\r\n')).toBe(true);
    expect(csv).toContain("Net operating income");
    expect(csv).toContain("25 years,30 years,35 years,40 years");
  });
});

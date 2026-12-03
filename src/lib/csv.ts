import type { Analysis } from "./analyze.ts";
import { SENSITIVITY_AMORTIZATIONS } from "./analyze.ts";
import type { Inputs } from "../types.ts";

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function money(value: number): string {
  if (!Number.isFinite(value)) return "";
  return (Math.round(value * 100) / 100).toFixed(2);
}

function ratio(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  return value.toFixed(4);
}

function line(cells: readonly string[]): string {
  return cells.map(csvEscape).join(",");
}

export function buildCsv(name: string, inputs: Inputs, result: Analysis): string {
  const rows: string[][] = [
    ["Ontario DSCR summary"],
    ["Property", name],
    ["Exported", new Date().toISOString()],
    [],
    ["Line", "Monthly", "Annual"],
    ["Rent", money(result.rentMonthly), money(result.rentMonthly * 12)],
    ["Other income", money(result.otherMonthly), money(result.otherMonthly * 12)],
    ["Gross income", money(result.grossMonthly), money(result.grossAnnual)],
    [
      `Vacancy loss (${result.vacancyPercent}%)`,
      money(-result.vacancyLossMonthly),
      money(-result.vacancyLossAnnual),
    ],
    ["Effective gross income", money(result.egiMonthly), money(result.egiAnnual)],
    ["Property management", money(-result.managementMonthly), money(-result.managementAnnual)],
    ["Water", money(-result.waterMonthly), money(-result.waterMonthly * 12)],
    ["Hydro", money(-result.hydroMonthly), money(-result.hydroMonthly * 12)],
    ["Gas", money(-result.gasMonthly), money(-result.gasMonthly * 12)],
    [
      "Hot water tank rental",
      money(-result.hotWaterTankMonthly),
      money(-result.hotWaterTankMonthly * 12),
    ],
    [
      "Other utilities",
      money(-result.otherUtilitiesMonthly),
      money(-result.otherUtilitiesMonthly * 12),
    ],
    ["Insurance", money(-result.insuranceMonthly), money(-result.insuranceMonthly * 12)],
    ["Property taxes", money(-result.taxesMonthly), money(-result.taxesMonthly * 12)],
    ["Repairs and maintenance", money(-result.repairsMonthly), money(-result.repairsMonthly * 12)],
    ["Total expenses", money(-result.expensesMonthly), money(-result.expensesAnnual)],
    ["Net operating income", money(result.noiMonthly), money(result.noiAnnual)],
    ["First mortgage payment", money(result.primaryPayment), money(result.primaryPayment * 12)],
    ["Second mortgage payment", money(result.secondPayment), money(result.secondPayment * 12)],
    ["Debt service", money(result.debtServiceMonthly), money(result.debtServiceAnnual)],
    ["Cash flow after debt service", money(result.cashFlowMonthly), money(result.cashFlowAnnual)],
    [],
    ["DSCR", ratio(result.dscr)],
    ["Target DSCR", inputs.targetDscr.toFixed(2)],
    ["Max first mortgage at target", result.maxLoan === null ? "" : money(result.maxLoan)],
    [],
    ["First mortgage amount", money(result.primaryPrincipal)],
    ["First mortgage rate %", String(inputs.loan.ratePercent)],
    ["First mortgage amortization years", String(inputs.loan.amortizationYears)],
    ["First mortgage compounding", inputs.loan.compounding],
    ["Second loan enabled", inputs.secondLoanEnabled ? "yes" : "no"],
    ["Second loan amount", money(result.secondPrincipal)],
    [],
    ["Units"],
    ["Unit", "Monthly rent"],
    ...inputs.units.map((unit) => [unit.name, money(unit.monthlyRent)]),
    [],
    [
      "Sensitivity DSCR (first mortgage repriced; second loan held constant)",
      ...SENSITIVITY_AMORTIZATIONS.map((years) => `${years} years`),
    ],
    ...result.sensitivity.map((row) => [
      String(row.ratePercent),
      ...row.cells.map((cell) => ratio(cell.dscr)),
    ]),
  ];

  return `${rows.map(line).join("\r\n")}\r\n`;
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

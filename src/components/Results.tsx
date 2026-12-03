import type { Analysis } from "../lib/analyze.ts";
import { roundCents } from "../lib/money.ts";
import { formatCad, formatCadWhole, formatDscr, formatRate } from "../lib/format.ts";
import type { Inputs } from "../types.ts";
import { NumberField } from "./NumberField.tsx";

type Props = {
  name: string;
  inputs: Inputs;
  result: Analysis;
  onTarget: (value: number) => void;
};

export function Results({ name, inputs, result, onTarget }: Props) {
  const utilities = [
    ["Water", result.waterMonthly],
    ["Hydro", result.hydroMonthly],
    ["Gas", result.gasMonthly],
    ["Hot water tank rental", result.hotWaterTankMonthly],
    ["Other utilities", result.otherUtilitiesMonthly],
  ] as const;
  const managementLabel =
    inputs.managementMode === "percent"
      ? `Property management (${trimNumber(inputs.managementPercent)}% of effective rent)`
      : "Property management";

  return (
    <section className="card statement" id="results" aria-labelledby="results-heading">
      <div className="card-head">
        <h2 id="results-heading">Statement</h2>
      </div>
      <p className="statement-name">{name.trim() || "Untitled property"}</p>
      <div className="table-scroll">
        <table className="ledger">
          <thead>
            <tr>
              <th scope="col">Line</th>
              <th scope="col">Monthly</th>
              <th scope="col">Annual</th>
            </tr>
          </thead>
          <tbody>
            <MoneyRow label="Rent" monthly={result.rentMonthly} />
            <MoneyRow label="Other income" monthly={result.otherMonthly} />
            <MoneyRow label="Gross income" monthly={result.grossMonthly} emphasize />
            <MoneyRow
              label={`Vacancy loss (${trimNumber(result.vacancyPercent)}%)`}
              monthly={result.vacancyLossMonthly}
              sign="minus"
            />
            <MoneyRow label="Effective gross income" monthly={result.egiMonthly} emphasize />
            <tr className="section">
              <th colSpan={3} scope="colgroup">
                Expenses
              </th>
            </tr>
            <MoneyRow label={managementLabel} monthly={result.managementMonthly} sign="minus" />
            {utilities
              .filter(([, monthly]) => monthly !== 0)
              .map(([label, monthly]) => (
                <MoneyRow key={label} label={label} monthly={monthly} sign="minus" />
              ))}
            <MoneyRow label="Insurance" monthly={result.insuranceMonthly} sign="minus" />
            <MoneyRow label="Property taxes" monthly={result.taxesMonthly} sign="minus" />
            <MoneyRow label="Repairs and maintenance" monthly={result.repairsMonthly} sign="minus" />
            <MoneyRow label="Total expenses" monthly={result.expensesMonthly} sign="minus" emphasize />
            <MoneyRow label="Net operating income" monthly={result.noiMonthly} emphasize />
            <tr className="section">
              <th colSpan={3} scope="colgroup">
                Debt service
              </th>
            </tr>
            <MoneyRow label="First mortgage" monthly={result.primaryPayment} />
            {inputs.secondLoanEnabled ? (
              <MoneyRow label="Second loan" monthly={result.secondPayment} />
            ) : null}
            <MoneyRow label="Debt service" monthly={result.debtServiceMonthly} emphasize />
            <MoneyRow label="Cash flow after debt service" monthly={result.cashFlowMonthly} emphasize />
          </tbody>
        </table>
      </div>
      <div className="max-loan">
        <NumberField
          id="target-dscr"
          label="Target DSCR"
          value={inputs.targetDscr}
          suffix="×"
          onChange={onTarget}
        />
        <p className="max-figure">
          {result.maxLoan === null ? "—" : formatCadWhole(result.maxLoan)}
        </p>
        <p className="hint">{maxLoanCopy(inputs, result)}</p>
      </div>
    </section>
  );
}

function MoneyRow({
  label,
  monthly,
  emphasize = false,
  sign = "auto",
}: {
  label: string;
  monthly: number;
  emphasize?: boolean;
  sign?: "auto" | "minus";
}) {
  const shown = sign === "minus" ? -Math.abs(monthly) : monthly;
  const annual = roundCents(shown * 12);
  return (
    <tr className={emphasize ? "total" : undefined}>
      <th scope="row">{label}</th>
      <td className={shown < 0 ? "neg" : undefined}>{formatCad(shown)}</td>
      <td className={annual < 0 ? "neg" : undefined}>{formatCad(annual)}</td>
    </tr>
  );
}

function maxLoanCopy(inputs: Inputs, result: Analysis): string {
  if (result.maxLoan === null) return "Enter a target DSCR above zero.";
  if (result.noiAnnual <= 0) {
    return "Income does not cover the expenses, so this target supports no loan.";
  }
  if (result.maxLoan === 0 && result.secondPayment > 0) {
    return "The second loan already uses the debt service this income can support at the target.";
  }
  const years = inputs.loan.amortizationYears;
  const compounding =
    inputs.loan.compounding === "semi-annual" ? "semi-annual compounding" : "monthly compounding";
  const ceiling = `Largest first mortgage at ${formatDscr(inputs.targetDscr)} DSCR, priced at ${formatRate(inputs.loan.ratePercent)} over ${formatEditableYears(years)} years with ${compounding}.`;
  const reserved = inputs.secondLoanEnabled ? " The second loan's payment is reserved first." : "";
  const over =
    result.primaryPrincipal > result.maxLoan + 1
      ? ` The entered first mortgage of ${formatCadWhole(result.primaryPrincipal)} is above that.`
      : "";
  return `${ceiling}${reserved}${over}`;
}

function trimNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function formatEditableYears(years: number): string {
  return trimNumber(years);
}

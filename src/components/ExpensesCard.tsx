import type { ExpensePeriod, Inputs, ManagementMode } from "../types.ts";
import { formatCad } from "../lib/format.ts";
import { NumberField } from "./NumberField.tsx";
import { Segmented } from "./Segmented.tsx";

type ExpenseKey =
  | "water"
  | "hydro"
  | "gas"
  | "hotWaterTank"
  | "otherUtilities"
  | "insurance"
  | "propertyTaxes"
  | "repairs";

const LINES: readonly { key: ExpenseKey; label: string }[] = [
  { key: "water", label: "Water" },
  { key: "hydro", label: "Hydro" },
  { key: "gas", label: "Gas" },
  { key: "hotWaterTank", label: "Hot water tank rental" },
  { key: "otherUtilities", label: "Other utilities" },
  { key: "insurance", label: "Insurance" },
  { key: "propertyTaxes", label: "Property taxes" },
  { key: "repairs", label: "Repairs and maintenance" },
];

type Props = {
  inputs: Inputs;
  expensesMonthly: number;
  onPeriod: (period: ExpensePeriod) => void;
  onManagementMode: (mode: ManagementMode) => void;
  onChange: (partial: Partial<Inputs>) => void;
};

export function ExpensesCard({
  inputs,
  expensesMonthly,
  onPeriod,
  onManagementMode,
  onChange,
}: Props) {
  const suffix = inputs.expensePeriod === "annual" ? "/ year" : "/ month";
  return (
    <section className="card" aria-labelledby="expenses-heading">
      <div className="card-head">
        <h2 id="expenses-heading">Expenses</h2>
      </div>
      <Segmented
        label="Enter dollar amounts as"
        name="expense-period"
        value={inputs.expensePeriod}
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "annual", label: "Annual" },
        ]}
        onChange={onPeriod}
      />
      <p className="hint">
        Switching scale converts the dollar amounts so the yearly cost stays the same.
      </p>
      <Segmented
        label="Property management"
        name="management-mode"
        value={inputs.managementMode}
        options={[
          { value: "percent", label: "% of effective rent" },
          { value: "amount", label: "Dollar amount" },
        ]}
        onChange={onManagementMode}
      />
      <div className="fields two">
        {inputs.managementMode === "percent" ? (
          <NumberField
            id="management-percent"
            label="Management fee"
            value={inputs.managementPercent}
            suffix="%"
            hint="Percent of effective gross income, after vacancy, including other income."
            onChange={(managementPercent) => onChange({ managementPercent })}
          />
        ) : (
          <NumberField
            id="management-amount"
            label="Management fee"
            value={inputs.managementAmount}
            prefix="$"
            suffix={suffix}
            grouped
            onChange={(managementAmount) => onChange({ managementAmount })}
          />
        )}
        {LINES.map((line) => (
          <NumberField
            key={line.key}
            id={line.key}
            label={line.label}
            value={inputs[line.key]}
            prefix="$"
            suffix={suffix}
            grouped
            hint={hintFor(line.key)}
            onChange={(value) => onChange({ [line.key]: value })}
          />
        ))}
      </div>
      <p className="card-total">
        Operating expenses <strong>{formatCad(expensesMonthly)}</strong>
        <span> / month</span>
      </p>
    </section>
  );
}

function hintFor(key: ExpenseKey): string | undefined {
  if (key === "hydro") return "Often paid by the tenant in Ontario.";
  if (key === "hotWaterTank") return "Tank rental charged to the landlord.";
  if (key === "repairs") return "Leave at zero unless you want a repair reserve in the expenses.";
  return undefined;
}

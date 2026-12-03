import type { LoanTerms, SecondLoan } from "../types.ts";
import { formatCad } from "../lib/format.ts";
import { loanPrincipal, mortgagePayment } from "../lib/mortgage.ts";
import { NumberField } from "./NumberField.tsx";
import { Segmented } from "./Segmented.tsx";

const CHECK_SEMI = mortgagePayment(1_000_000, 0.05, 25, "semi-annual");
const CHECK_MONTHLY = mortgagePayment(1_000_000, 0.05, 25, "monthly");

type Props = {
  loan: LoanTerms;
  secondEnabled: boolean;
  second: SecondLoan;
  primaryPayment: number;
  secondPayment: number;
  onLoan: (partial: Partial<LoanTerms>) => void;
  onUsePrice: (usePrice: boolean) => void;
  onSecondEnabled: (enabled: boolean) => void;
  onSecond: (partial: Partial<SecondLoan>) => void;
};

export function LoanCard({
  loan,
  secondEnabled,
  second,
  primaryPayment,
  secondPayment,
  onLoan,
  onUsePrice,
  onSecondEnabled,
  onSecond,
}: Props) {
  const derived = loanPrincipal({ ...loan, usePrice: true });

  return (
    <section className="card" aria-labelledby="loan-heading">
      <div className="card-head">
        <h2 id="loan-heading">Mortgage</h2>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={loan.usePrice}
          onChange={(event) => onUsePrice(event.target.checked)}
        />
        <span>Calculate the loan from purchase price × loan-to-value</span>
      </label>
      <div className="fields two">
        {loan.usePrice ? (
          <>
            <NumberField
              id="purchase-price"
              label="Purchase price"
              value={loan.purchasePrice}
              prefix="$"
              grouped
              onChange={(purchasePrice) => onLoan({ purchasePrice })}
            />
            <NumberField
              id="ltv"
              label="Loan-to-value"
              value={loan.ltvPercent}
              suffix="%"
              onChange={(ltvPercent) => onLoan({ ltvPercent })}
            />
            <p className="derived">
              Loan amount <strong>{formatCad(derived)}</strong>
            </p>
          </>
        ) : (
          <NumberField
            id="loan-amount"
            label="Loan amount"
            value={loan.amount}
            prefix="$"
            grouped
            onChange={(amount) => onLoan({ amount })}
          />
        )}
        <NumberField
          id="rate"
          label="Interest rate"
          value={loan.ratePercent}
          suffix="%"
          hint="Contract rate for the year, such as 4.89 for 4.89%."
          onChange={(ratePercent) => onLoan({ ratePercent })}
        />
        <NumberField
          id="amortization"
          label="Amortization"
          value={loan.amortizationYears}
          suffix="years"
          onChange={(amortizationYears) => onLoan({ amortizationYears })}
        />
      </div>
      <Segmented
        label="Compounding"
        name="primary-compounding"
        value={loan.compounding}
        options={[
          { value: "semi-annual", label: "Semi-annual" },
          { value: "monthly", label: "Monthly" },
        ]}
        onChange={(compounding) => onLoan({ compounding })}
      />
      <p className="card-total">
        First mortgage <strong data-testid="primary-payment">{formatCad(primaryPayment)}</strong>
        <span> / month</span>
      </p>
      <details className="math-note">
        <summary>How the payment is calculated</summary>
        <p>
          Semi-annual compounding is the Canadian fixed-mortgage convention. The monthly
          rate is (1 + annual rate / 2) raised to 1/6, minus 1. Monthly compounding
          divides the annual rate by 12. A $1,000,000 loan at 5% over 25 years is{" "}
          {formatCad(CHECK_SEMI)} a month with semi-annual compounding, and{" "}
          {formatCad(CHECK_MONTHLY)} with monthly compounding.
        </p>
      </details>
      <label className="check second-toggle">
        <input
          type="checkbox"
          checked={secondEnabled}
          onChange={(event) => onSecondEnabled(event.target.checked)}
        />
        <span>Add a second loan</span>
      </label>
      {secondEnabled ? (
        <div className="second-loan">
          <h3>Second loan</h3>
          <p className="hint">
            Vendor take-back, HELOC, or another mortgage. It is included in debt service
            and held constant in the sensitivity table.
          </p>
          <div className="fields two">
            <NumberField
              id="second-amount"
              label="Loan amount"
              value={second.amount}
              prefix="$"
              grouped
              onChange={(amount) => onSecond({ amount })}
            />
            <NumberField
              id="second-rate"
              label="Interest rate"
              value={second.ratePercent}
              suffix="%"
              onChange={(ratePercent) => onSecond({ ratePercent })}
            />
            <NumberField
              id="second-amortization"
              label="Amortization"
              value={second.amortizationYears}
              suffix="years"
              onChange={(amortizationYears) => onSecond({ amortizationYears })}
            />
          </div>
          <Segmented
            label="Compounding"
            name="second-compounding"
            value={second.compounding}
            options={[
              { value: "semi-annual", label: "Semi-annual" },
              { value: "monthly", label: "Monthly" },
            ]}
            onChange={(compounding) => onSecond({ compounding })}
          />
          <p className="card-total">
            Second loan <strong>{formatCad(secondPayment)}</strong>
            <span> / month</span>
          </p>
        </div>
      ) : null}
    </section>
  );
}

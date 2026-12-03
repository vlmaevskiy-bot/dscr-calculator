import { NumberField } from "./NumberField.tsx";

type Props = {
  otherMonthlyIncome: number;
  vacancyPercent: number;
  onOther: (value: number) => void;
  onVacancy: (value: number) => void;
};

export function IncomeCard({ otherMonthlyIncome, vacancyPercent, onOther, onVacancy }: Props) {
  return (
    <section className="card" aria-labelledby="income-heading">
      <div className="card-head">
        <h2 id="income-heading">Other income and vacancy</h2>
      </div>
      <div className="fields two">
        <NumberField
          id="other-income"
          label="Other monthly income"
          value={otherMonthlyIncome}
          prefix="$"
          grouped
          hint="Parking, laundry, storage, or pet rent."
          onChange={onOther}
        />
        <NumberField
          id="vacancy"
          label="Vacancy"
          value={vacancyPercent}
          suffix="%"
          max={100}
          hint="Share of gross income left uncollected. 5% is a common allowance."
          onChange={onVacancy}
        />
      </div>
    </section>
  );
}

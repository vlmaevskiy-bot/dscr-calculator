import { SENSITIVITY_AMORTIZATIONS, dscrBand } from "../lib/analyze.ts";
import type { SensitivityRow } from "../lib/analyze.ts";
import { formatDscr, formatRate } from "../lib/format.ts";

export function SensitivityTable({
  rows,
  secondEnabled,
}: {
  rows: SensitivityRow[];
  secondEnabled: boolean;
}) {
  const outlined = rows.some((row) => row.cells.some((cell) => cell.isCurrent));
  return (
    <section className="card sensitivity-card" aria-labelledby="sensitivity-heading">
      <div className="card-head">
        <h2 id="sensitivity-heading">Rate and amortization</h2>
      </div>
      <p className="hint">
        DSCR if the first mortgage rate moves from one point below the entered rate to one
        point above, in half-point steps.
        {secondEnabled ? " The second loan stays at the payment you entered." : ""}{" "}
        {outlined
          ? "The outlined cell is the loan you entered."
          : "The entered amortization is not 25, 30, 35, or 40 years, so none of these cells is the current loan. The highlighted rate row still uses the rate you entered."}
      </p>
      <div className="table-scroll">
        <table className="sensitivity">
          <caption className="sr-only">DSCR by interest rate and amortization</caption>
          <thead>
            <tr>
              <th scope="col">Rate</th>
              {SENSITIVITY_AMORTIZATIONS.map((years) => (
                <th key={years} scope="col">
                  {years} yr
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.ratePercent}-${index}`} className={row.isCurrent ? "current-rate" : undefined}>
                <th scope="row">{formatRate(row.ratePercent)}</th>
                {row.cells.map((cell) => (
                  <td
                    key={cell.amortizationYears}
                    className={`band-${dscrBand(cell.dscr)}${cell.isCurrent ? " current" : ""}`}
                  >
                    {formatDscr(cell.dscr)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

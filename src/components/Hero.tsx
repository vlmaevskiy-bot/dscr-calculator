import type { Analysis, DscrBand } from "../lib/analyze.ts";
import { dscrBand } from "../lib/analyze.ts";
import { formatCad, formatCadWhole, formatDscr } from "../lib/format.ts";

const STATUS: Record<DscrBand, string> = {
  empty: "No debt service",
  short: "Under 1.00",
  thin: "1.00 to 1.20",
  covered: "1.20 or better",
};

function description(result: Analysis, band: DscrBand): string {
  if (band === "empty") return "Enter a loan to compare income with the mortgage.";
  if (result.noiAnnual < 0) return "Expenses are higher than income, so the debt is not covered.";
  if (band === "short") return "Net operating income does not cover the annual mortgage payments.";
  if (band === "thin") return "The debt is covered, but the ratio is still under 1.20.";
  return "Net operating income covers the debt at 1.20 or better.";
}

export function Hero({ result, targetDscr }: { result: Analysis; targetDscr: number }) {
  const band = dscrBand(result.dscr);
  return (
    <section className={`hero band-${band}`} aria-live="polite">
      <div className="hero-main">
        <p className="eyebrow">Debt service coverage</p>
        <p className="dscr-figure" data-testid="dscr">
          {formatDscr(result.dscr)}
        </p>
        <p className="status">{STATUS[band]}</p>
        <p className="lede">{description(result, band)}</p>
        <p className="scale-key">
          Under 1.00 is red. From 1.00 up to 1.20 is amber. 1.20 and above is green.
        </p>
        <a className="jump" href="#results">
          Full statement
        </a>
      </div>
      <dl className="hero-stats">
        <div>
          <dt>NOI / year</dt>
          <dd>{formatCad(result.noiAnnual)}</dd>
        </div>
        <div>
          <dt>Debt service / year</dt>
          <dd>{formatCad(result.debtServiceAnnual)}</dd>
        </div>
        <div>
          <dt>Cash flow / month</dt>
          <dd className={result.cashFlowMonthly < 0 ? "neg" : "pos"}>
            {formatCad(result.cashFlowMonthly)}
          </dd>
        </div>
        <div>
          <dt>Max loan at {formatDscr(targetDscr)}</dt>
          <dd>{result.maxLoan === null ? "—" : formatCadWhole(result.maxLoan)}</dd>
        </div>
      </dl>
    </section>
  );
}

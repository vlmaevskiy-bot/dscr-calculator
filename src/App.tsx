import { useState } from "react";
import { ExpensesCard } from "./components/ExpensesCard.tsx";
import { Hero } from "./components/Hero.tsx";
import { IncomeCard } from "./components/IncomeCard.tsx";
import { LoanCard } from "./components/LoanCard.tsx";
import { Results } from "./components/Results.tsx";
import { ScenarioBar } from "./components/ScenarioBar.tsx";
import { SensitivityTable } from "./components/SensitivityTable.tsx";
import { UnitsCard } from "./components/UnitsCard.tsx";
import {
  blankInputs,
  createInitialStore,
  createScenario,
  sampleInputs,
  uniqueName,
  withExpensePeriod,
} from "./defaults.ts";
import { analyze } from "./lib/analyze.ts";
import { buildCsv, downloadCsv } from "./lib/csv.ts";
import { slugify } from "./lib/format.ts";
import { roundCents } from "./lib/money.ts";
import { loanPrincipal } from "./lib/mortgage.ts";
import { loadStore, saveStore } from "./lib/storage.ts";
import type {
  ExpensePeriod,
  Inputs,
  LoanTerms,
  ManagementMode,
  Scenario,
  SecondLoan,
  Store,
} from "./types.ts";

function touch(scenario: Scenario, inputs: Inputs, name = scenario.name): Scenario {
  return {
    ...scenario,
    name,
    inputs,
    updatedAt: new Date().toISOString(),
  };
}

type AppState = {
  store: Store;
  storageOk: boolean;
};

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadStore();
    return { store: loaded, storageOk: saveStore(loaded) };
  });
  const { store, storageOk } = state;

  const active =
    store.scenarios.find((scenario) => scenario.id === store.activeId) ?? store.scenarios[0];

  function commit(recipe: (current: Store) => Store) {
    setState((current) => {
      const next = recipe(current.store);
      return { store: next, storageOk: saveStore(next) };
    });
  }

  function updateActive(recipe: (scenario: Scenario) => Scenario) {
    commit((current) => ({
      ...current,
      scenarios: current.scenarios.map((scenario) =>
        scenario.id === current.activeId ? recipe(scenario) : scenario,
      ),
    }));
  }

  if (!active) {
    return (
      <main className="page">
        <p>No property is loaded.</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const restored = createInitialStore();
            setState({ store: restored, storageOk: saveStore(restored) });
          }}
        >
          Restore the sample
        </button>
      </main>
    );
  }

  const result = analyze(active.inputs);

  function patchInputs(partial: Partial<Inputs>) {
    updateActive((scenario) => touch(scenario, { ...scenario.inputs, ...partial }));
  }

  function patchLoan(partial: Partial<LoanTerms>) {
    updateActive((scenario) =>
      touch(scenario, {
        ...scenario.inputs,
        loan: { ...scenario.inputs.loan, ...partial },
      }),
    );
  }

  function patchSecond(partial: Partial<SecondLoan>) {
    updateActive((scenario) =>
      touch(scenario, {
        ...scenario.inputs,
        secondLoan: { ...scenario.inputs.secondLoan, ...partial },
      }),
    );
  }

  function setUsePrice(usePrice: boolean) {
    updateActive((scenario) => {
      const loan = scenario.inputs.loan;
      const amount = usePrice
        ? loan.amount
        : roundCents(loanPrincipal({ ...loan, usePrice: true }));
      return touch(scenario, {
        ...scenario.inputs,
        loan: { ...loan, usePrice, amount },
      });
    });
  }

  function exportActive() {
    downloadCsv(
      `dscr-${slugify(active.name)}.csv`,
      buildCsv(active.name.trim() || "Untitled property", active.inputs, result),
    );
  }

  return (
    <>
      <a className="skip" href="#worksheet">
        Skip to the worksheet
      </a>
      <div className="page">
        <header className="top">
          <div className="brand">
            <p className="eyebrow">Ontario rental properties</p>
            <h1>
              <em>DSCR</em> calculator
            </h1>
          </div>
          <ScenarioBar
            scenarios={store.scenarios}
            activeId={active.id}
            name={active.name}
            storageOk={storageOk}
            onSelect={(id) => commit((current) => ({ ...current, activeId: id }))}
            onRename={(name) => updateActive((scenario) => touch(scenario, scenario.inputs, name))}
            onSaveCopy={() =>
              commit((current) => {
                const scenario = current.scenarios.find((item) => item.id === current.activeId);
                if (!scenario) return current;
                const copy = createScenario(
                  structuredClone(scenario.inputs),
                  uniqueName(
                    current.scenarios.map((item) => item.name),
                    `${scenario.name.trim() || "Untitled property"} copy`,
                  ),
                );
                return {
                  ...current,
                  activeId: copy.id,
                  scenarios: [...current.scenarios, copy],
                };
              })
            }
            onCreate={() =>
              commit((current) => {
                const created = createScenario(
                  blankInputs(),
                  uniqueName(
                    current.scenarios.map((item) => item.name),
                    "New property",
                  ),
                );
                return {
                  ...current,
                  activeId: created.id,
                  scenarios: [...current.scenarios, created],
                };
              })
            }
            onDelete={() =>
              commit((current) => {
                const index = current.scenarios.findIndex((item) => item.id === current.activeId);
                const remaining = current.scenarios.filter((item) => item.id !== current.activeId);
                if (remaining.length === 0) {
                  const sample = createScenario(sampleInputs(), "Sample — Hamilton triplex");
                  return { version: 1, activeId: sample.id, scenarios: [sample] };
                }
                const next = remaining[Math.max(0, index - 1)] ?? remaining[0];
                return { ...current, activeId: next.id, scenarios: remaining };
              })
            }
            onReset={() => updateActive((scenario) => touch(scenario, sampleInputs()))}
            onExport={exportActive}
          />
        </header>
        <main>
          <Hero result={result} targetDscr={active.inputs.targetDscr} />
          <div className="layout" id="worksheet" key={active.id}>
            <div className="inputs">
              <UnitsCard
                units={active.inputs.units}
                rentMonthly={result.rentMonthly}
                onChange={(units) => patchInputs({ units })}
              />
              <IncomeCard
                otherMonthlyIncome={active.inputs.otherMonthlyIncome}
                vacancyPercent={active.inputs.vacancyPercent}
                onOther={(otherMonthlyIncome) => patchInputs({ otherMonthlyIncome })}
                onVacancy={(vacancyPercent) => patchInputs({ vacancyPercent })}
              />
              <LoanCard
                loan={active.inputs.loan}
                secondEnabled={active.inputs.secondLoanEnabled}
                second={active.inputs.secondLoan}
                primaryPayment={result.primaryPayment}
                secondPayment={result.secondPayment}
                onLoan={patchLoan}
                onUsePrice={setUsePrice}
                onSecondEnabled={(secondLoanEnabled) => patchInputs({ secondLoanEnabled })}
                onSecond={patchSecond}
              />
              <ExpensesCard
                inputs={active.inputs}
                expensesMonthly={result.expensesMonthly}
                onPeriod={(period: ExpensePeriod) =>
                  updateActive((scenario) =>
                    touch(scenario, withExpensePeriod(scenario.inputs, period)),
                  )
                }
                onManagementMode={(managementMode: ManagementMode) =>
                  patchInputs({ managementMode })
                }
                onChange={patchInputs}
              />
            </div>
            <Results
              name={active.name}
              inputs={active.inputs}
              result={result}
              onTarget={(targetDscr) => patchInputs({ targetDscr })}
            />
          </div>
          <SensitivityTable rows={result.sensitivity} secondEnabled={active.inputs.secondLoanEnabled} />
        </main>
        <footer className="foot">
          <p>
            Estimates for one property. Mortgage payments use the standard Canadian fixed-rate
            formula, with semi-annual compounding unless you switch it off. This is not lending,
            tax, or investment advice. Numbers stay in this browser.
          </p>
        </footer>
      </div>
    </>
  );
}

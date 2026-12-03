import type { Unit } from "../types.ts";
import { formatCad } from "../lib/format.ts";
import { NumberField } from "./NumberField.tsx";

type Props = {
  units: Unit[];
  rentMonthly: number;
  onChange: (units: Unit[]) => void;
};

export function UnitsCard({ units, rentMonthly, onChange }: Props) {
  function update(id: string, patch: Partial<Unit>) {
    onChange(units.map((unit) => (unit.id === id ? { ...unit, ...patch } : unit)));
  }

  return (
    <section className="card" aria-labelledby="rent-heading">
      <div className="card-head">
        <h2 id="rent-heading">Rent</h2>
        <button
          type="button"
          className="btn"
          onClick={() =>
            onChange([
              ...units,
              {
                id: crypto.randomUUID(),
                name: `Unit ${units.length + 1}`,
                monthlyRent: 0,
              },
            ])
          }
        >
          Add unit
        </button>
      </div>
      {units.length === 0 ? (
        <p className="hint">No units yet. Add one, or use other income only.</p>
      ) : (
        <ul className="unit-list">
          {units.map((unit, index) => (
            <li key={unit.id} className="unit-row">
              <label className="field">
                <span className="field-label">Unit {index + 1}</span>
                <input
                  value={unit.name}
                  aria-label={`Name for unit ${index + 1}`}
                  autoComplete="off"
                  onChange={(event) => update(unit.id, { name: event.target.value })}
                />
              </label>
              <NumberField
                id={`rent-${unit.id}`}
                label="Monthly rent"
                value={unit.monthlyRent}
                prefix="$"
                grouped
                onChange={(monthlyRent) => update(unit.id, { monthlyRent })}
              />
              <button
                type="button"
                className="btn danger remove"
                onClick={() => onChange(units.filter((item) => item.id !== unit.id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="card-total">
        Potential rent <strong>{formatCad(rentMonthly)}</strong>
        <span> / month</span>
      </p>
    </section>
  );
}

import { useState } from "react";
import { formatEditable, formatGrouped, parseNumber } from "../lib/format.ts";

type Props = {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  min?: number;
  max?: number;
  grouped?: boolean;
  disabled?: boolean;
};

function clamp(value: number, min: number, max?: number): number {
  const lowered = Math.max(min, value);
  return max === undefined ? lowered : Math.min(max, lowered);
}

function show(value: number, grouped: boolean): string {
  return grouped ? formatGrouped(value) : formatEditable(value);
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  min = 0,
  max,
  grouped = false,
  disabled = false,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? show(value, grouped);

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className={`field-control${disabled ? " is-disabled" : ""}`}>
        {prefix ? <span className="affix">{prefix}</span> : null}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          disabled={disabled}
          value={text}
          onFocus={() => setDraft(formatEditable(value))}
          onBlur={() => {
            const next = clamp(parseNumber(draft ?? ""), min, max);
            setDraft(null);
            onChange(next);
          }}
          onChange={(event) => {
            const raw = event.target.value.replace(/,/g, "");
            if (!/^\d*\.?\d*$/.test(raw)) return;
            const next = clamp(raw === "" || raw === "." ? min : Number(raw), min, max);
            onChange(next);
            const overMax =
              max !== undefined &&
              raw !== "" &&
              raw !== "." &&
              !raw.endsWith(".") &&
              Number(raw) !== next;
            setDraft(overMax ? show(next, false) : event.target.value);
          }}
        />
        {suffix ? <span className="affix">{suffix}</span> : null}
      </span>
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

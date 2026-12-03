import { useState } from "react";
import type { Scenario } from "../types.ts";

type Props = {
  scenarios: Scenario[];
  activeId: string;
  name: string;
  storageOk: boolean;
  onSelect: (id: string) => void;
  onRename: (name: string) => void;
  onSaveCopy: () => void;
  onCreate: () => void;
  onDelete: () => void;
  onReset: () => void;
  onExport: () => void;
};

export function ScenarioBar({
  scenarios,
  activeId,
  name,
  storageOk,
  onSelect,
  onRename,
  onSaveCopy,
  onCreate,
  onDelete,
  onReset,
  onExport,
}: Props) {
  const [trackedId, setTrackedId] = useState(activeId);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  if (trackedId !== activeId) {
    setTrackedId(activeId);
    setConfirm(null);
  }

  return (
    <div className="scenario-bar">
      <label className="field">
        <span className="field-label">Saved property</span>
        <select
          value={activeId}
          onChange={(event) => {
            setConfirm(null);
            onSelect(event.target.value);
          }}
        >
          {scenarios.map((scenario) => (
            <option key={scenario.id} value={scenario.id}>
              {scenario.name.trim() || "Untitled property"}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">Property name</span>
        <input
          value={name}
          aria-label="Property name"
          autoComplete="off"
          onChange={(event) => onRename(event.target.value)}
        />
      </label>
      <div className="scenario-actions">
        <button type="button" className="btn" onClick={onSaveCopy}>
          Save a copy
        </button>
        <button type="button" className="btn" onClick={onCreate}>
          New property
        </button>
        <button type="button" className="btn" onClick={() => setConfirm("reset")}>
          Reset
        </button>
        <button type="button" className="btn danger" onClick={() => setConfirm("delete")}>
          Delete
        </button>
        <button type="button" className="btn primary" onClick={onExport}>
          Export CSV
        </button>
      </div>
      {confirm === "reset" ? (
        <div className="confirm" role="group" aria-label="Confirm reset">
          <p>Replace the numbers in this property with the sample Hamilton triplex?</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onReset();
              setConfirm(null);
            }}
          >
            Replace numbers
          </button>
          <button type="button" className="btn" onClick={() => setConfirm(null)}>
            Cancel
          </button>
        </div>
      ) : null}
      {confirm === "delete" ? (
        <div className="confirm" role="group" aria-label="Confirm delete">
          <p>Delete this saved property from this browser?</p>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              onDelete();
              setConfirm(null);
            }}
          >
            Delete property
          </button>
          <button type="button" className="btn" onClick={() => setConfirm(null)}>
            Cancel
          </button>
        </div>
      ) : null}
      <p className="hint storage-note">
        {storageOk
          ? "Saved in this browser. Nothing is uploaded."
          : "This browser blocked local storage, so a reload will drop these numbers."}
      </p>
    </div>
  );
}

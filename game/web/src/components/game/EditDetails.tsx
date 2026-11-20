import { useState } from "react";
import { api } from "../../api/client";
import type { CharacterView } from "../../api/types";
import ErrorText, { useAction } from "../ErrorText";
import Modal from "../Modal";

export const ALIGNMENTS = [
  "Lawful Good",
  "Neutral Good",
  "Chaotic Good",
  "Lawful Neutral",
  "True Neutral",
  "Chaotic Neutral",
  "Lawful Evil",
  "Neutral Evil",
  "Chaotic Evil",
];

/** Token colours players can't pick (kept in step with the server's reserved_color): red is for enemies, greys for
 * NPCs. Returns why, or null if the colour is fine. */
export function reservedColor(hex: string): string | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return null;
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  if (sat < 0.2 || light < 0.12 || light > 0.92) return "Greys are kept for NPCs. Pick a colour.";
  if ((hue <= 15 || hue >= 345) && sat >= 0.3) return "Red is kept for enemies. Pick another colour.";
  return null;
}

/** A player's own character: name, alignment, token colour and backstory can change any time. Rules stay as built. */
export default function EditDetails({ c, onClose, onSaved }: { c: CharacterView; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(c.name);
  const [alignment, setAlignment] = useState(c.alignment || "True Neutral");
  const [color, setColor] = useState(c.color || "#c9a227");
  const [backstory, setBackstory] = useState(c.backstory || "");
  const colorIssue = color !== c.color ? reservedColor(color) : null;
  const [save, saving, error] = useAction(async () => {
    await api.editDetails(c.id, { name: name.trim(), alignment, color, backstory });
    onSaved();
    onClose();
  });
  return (
    <Modal
      title={`Edit ${c.name}`}
      onClose={onClose}
      footer={
        <>
          <ErrorText error={error} />
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={saving || !name.trim() || !!colorIssue} onClick={() => void save()}>
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <div className="stack">
        <label className="field">
          <span className="label">Name</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Alignment</span>
          <select value={alignment} onChange={(e) => setAlignment(e.target.value)}>
            {ALIGNMENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Token colour</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          {colorIssue && <span className="small error-text">{colorIssue}</span>}
        </label>
        <label className="field">
          <span className="label">Backstory</span>
          <textarea rows={7} maxLength={4000} value={backstory} onChange={(e) => setBackstory(e.target.value)} />
        </label>
        <div className="muted small">
          Race, class, ability scores and other rules choices stay as built; they change through levelling up.
        </div>
      </div>
    </Modal>
  );
}

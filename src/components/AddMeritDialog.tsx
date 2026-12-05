import { useMemo, useState } from 'react';
import { availableMerits } from '../data/character';
import type { BaseMerit, CharacterData } from '../data/types';
import { Dialog } from './Dialog';

interface Props {
  character: CharacterData;
  isFlaw: boolean;
  onAdd: (merit: BaseMerit) => void;
  onClose: () => void;
}

function cost(m: BaseMerit): string {
  return m.min === m.max ? `${m.min}` : `${m.min}–${m.max}`;
}

export function AddMeritDialog({ character, isFlaw, onAdd, onClose }: Props) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  // Recomputed only when the power ratings change, not on every edit.
  const powers = Object.keys(character.PowerRatings).sort().join();
  const all = useMemo(() => availableMerits(character, isFlaw), [powers, isFlaw]);
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return all;
    return all.filter((m) => [m.header, m.name, m.description].some((s) => s.toLowerCase().includes(f)));
  }, [all, filter]);

  const noun = isFlaw ? 'Flaw' : 'Merit';
  return (
    <Dialog title={`Add ${noun}`} onClose={onClose} wide>
      <input
        type="search"
        className="filter"
        placeholder={`Filter ${noun.toLowerCase()}s…`}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        data-autofocus
      />
      {added && <p className="toast">Added {added}.</p>}
      {all.length === 0 && <p className="muted">No {noun.toLowerCase()}s are written for these powers yet.</p>}
      <div className="merit-list">
        {shown.map((m, i) => (
          <div key={m.id}>
            {(i === 0 || shown[i - 1].header !== m.header) && <h3 className="merit-group">{m.header}</h3>}
            <div className="addable">
              <div className="addable-text">
                <div className="addable-title">
                  {m.name} <span className="muted">({cost(m)})</span>
                </div>
                <p>{m.description}</p>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onAdd(m);
                  setAdded(m.name);
                }}
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

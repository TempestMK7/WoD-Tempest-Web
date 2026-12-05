// A section title with an arrow that folds away what follows it, up to the
// next title. Which sections are folded is kept in the browser, so it holds
// across reloads and characters.
import { type KeyboardEvent, type ReactNode, useState } from 'react';

const STORAGE_KEY = 'wod-folded-sections';

function loadFolded(): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

interface Props {
  /** Stable name for remembering the folded state, e.g. "skills". */
  id: string;
  title: ReactNode;
  /** Controls on the right of the title row; they stay when folded. */
  actions?: ReactNode;
  children?: ReactNode;
}

export function Fold({ id, title, actions, children }: Props) {
  const [folded, setFolded] = useState(() => loadFolded().has(id));

  const toggle = () => {
    const all = loadFolded();
    if (folded) all.delete(id);
    else all.add(id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...all]));
    } catch {
      // Storage may be unavailable; folding still works for this visit.
    }
    setFolded(!folded);
  };

  // A span, not a button: read-only sheets sit in a disabled fieldset, which
  // would disable a button too, and folding should still work there.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <>
      <div className="panel-head">
        <h2>
          <span
            role="button"
            tabIndex={0}
            className="fold-btn"
            aria-expanded={!folded}
            aria-label={folded ? 'Expand section' : 'Collapse section'}
            onClick={toggle}
            onKeyDown={onKey}
          >
            {folded ? '▸' : '▾'}
          </span>
          <span>{title}</span>
        </h2>
        {actions}
      </div>
      {!folded && children}
    </>
  );
}

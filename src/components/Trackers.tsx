import type { MouseEvent, ReactNode } from 'react';

/**
 * Splits dots or boxes into groups of five that never break inside a group;
 * when a row runs out of room it wraps between groups.
 */
function inFives(items: ReactNode[], className: string): ReactNode[] {
  const groups: ReactNode[] = [];
  for (let i = 0; i < items.length; i += 5) {
    groups.push(
      <span key={i} className={className}>
        {items.slice(i, i + 5)}
      </span>,
    );
  }
  return groups;
}

interface DotsProps {
  label?: string;
  value: number;
  max: number;
  min?: number;
  /** Omit to make the dots read-only. */
  onChange?: (value: number) => void;
  onLabelClick?: () => void;
  title?: string;
}

/**
 * A row of dots. Clicking a dot sets the rating to that dot; clicking the
 * highest filled dot lowers it by one. Right-click lowers by one.
 */
export function Dots({ label, value, max, min = 0, onChange, onLabelClick, title }: DotsProps) {
  const set = (v: number) => {
    if (!onChange) return;
    const clamped = Math.max(min, Math.min(max, v));
    if (clamped !== value) onChange(clamped);
  };
  const dots: ReactNode[] = [];
  for (let i = 0; i < max; i++) {
    const filled = i < value;
    dots.push(
      <button
        type="button"
        key={i}
        className={`dot${filled ? ' filled' : ''}`}
        aria-label={`${label ?? 'Rating'} ${i + 1}`}
        aria-pressed={filled}
        disabled={!onChange}
        onClick={() => set(i + 1 === value ? i : i + 1)}
        onContextMenu={(e: MouseEvent) => {
          e.preventDefault();
          set(value - 1);
        }}
      />,
    );
  }
  return (
    <div className="dots-row" title={title}>
      {label !== undefined &&
        (onLabelClick ? (
          <button type="button" className="dots-label link" onClick={onLabelClick}>
            {label}
          </button>
        ) : (
          <span className="dots-label">{label}</span>
        ))}
      <span className="dots">{inFives(dots, 'dot-group')}</span>
    </div>
  );
}

interface DamageProps {
  label: string;
  max: number;
  superficial: number;
  aggravated: number;
  onChange: (superficial: number, aggravated: number) => void;
}

/**
 * Health / Willpower boxes. Click an empty box to add superficial damage,
 * a superficial box to make it aggravated, an aggravated box to heal it.
 * Right-click heals the clicked box's kind of damage by one.
 */
export function DamageTrack({ label, max, superficial, aggravated, onChange }: DamageProps) {
  const boxes: ReactNode[] = [];
  for (let i = 0; i < max; i++) {
    const kind = i < aggravated ? 'agg' : i < aggravated + superficial ? 'sup' : 'empty';
    const click = () => {
      if (kind === 'empty') {
        if (aggravated + superficial < max) onChange(superficial + 1, aggravated);
      } else if (kind === 'sup') onChange(superficial - 1, aggravated + 1);
      else onChange(superficial, aggravated - 1);
    };
    const heal = (e: MouseEvent) => {
      e.preventDefault();
      if (kind === 'agg') onChange(superficial, aggravated - 1);
      else if (kind === 'sup') onChange(superficial - 1, aggravated);
    };
    boxes.push(
      <button
        type="button"
        key={i}
        className={`box ${kind}`}
        aria-label={`${label} box ${i + 1}: ${kind === 'agg' ? 'aggravated' : kind === 'sup' ? 'superficial' : 'empty'}`}
        onClick={click}
        onContextMenu={heal}
      >
        {kind === 'agg' ? '✕' : kind === 'sup' ? '/' : ''}
      </button>,
    );
  }
  return (
    <div className="track">
      <div className="track-head">
        <span className="track-label">{label}</span>
      </div>
      <div className="boxes">{inFives(boxes, 'box-group')}</div>
    </div>
  );
}

interface PoolProps {
  label: string;
  max: number;
  value: number;
  onChange: (value: number) => void;
  /** Leave out the "2/5" count beside the label. */
  hideCount?: boolean;
}

/** A pool of filled boxes (Blood, Humanity, Rage...). Click to set, right-click to spend one. */
export function PoolTrack({ label, max, value, onChange, hideCount }: PoolProps) {
  const boxes: ReactNode[] = [];
  for (let i = 0; i < max; i++) {
    const full = i < value;
    boxes.push(
      <button
        type="button"
        key={i}
        className={`box pool${full ? ' full' : ''}`}
        aria-label={`${label} ${i + 1}`}
        aria-pressed={full}
        onClick={() => onChange(i + 1 === value ? i : i + 1)}
        onContextMenu={(e: MouseEvent) => {
          e.preventDefault();
          if (value > 0) onChange(value - 1);
        }}
      />,
    );
  }
  return (
    <div className="track">
      <div className="track-head">
        <span className="track-label">{label}</span>
        {!hideCount && (
          <span className="track-sub">
            {value}/{max}
          </span>
        )}
      </div>
      <div className="boxes">{inFives(boxes, 'box-group')}</div>
    </div>
  );
}

// Purchasable Abilities: Blood Sorcery Rituals and Oblivion / Necromancy
// Ceremonies the character has bought, and a dialog to buy more. Shown for a
// character with Blood Potency and any dot in one of those disciplines.
import { useState } from 'react';
import { generalAbility, xpRituals } from '../data/character';
import { RITUALS, RITUAL_DISCIPLINES, RITUAL_XP_PER_LEVEL, type Ritual, type RitualDiscipline, getRitual, ritualCostText, ritualKind } from '../data/rituals';
import { GENERAL_ABILITY_LABELS } from '../data/rules';
import type { BaseSpecificAbility, CharacterData, CharacterLearned } from '../data/types';
import { Dialog } from './Dialog';
import { Fold } from './Fold';
import { RollButtons, matches } from './PoolRoll';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
  onRoll: (ability: BaseSpecificAbility) => void;
}

const label = (d: RitualDiscipline) => GENERAL_ABILITY_LABELS[d];

function RitualMeta({ r }: { r: Ritual }) {
  return (
    <dl className="ability-meta">
      <dt>{ritualKind(r)}</dt>
      <dd>
        {label(r.discipline)} {r.level}
      </dd>
      <dt>Cost</dt>
      <dd>{ritualCostText(r)}</dd>
      {r.pool && (
        <>
          <dt>Roll</dt>
          <dd>{r.pool.split('|').join(' or ')}</dd>
        </>
      )}
      {r.requires && (
        <>
          <dt>{ritualKind(r) === 'Ceremony' ? 'Prerequisite' : 'Requires'}</dt>
          <dd>{r.requires}</dd>
        </>
      )}
    </dl>
  );
}

export function RitualsPanel({ character: c, update, onRoll }: Props) {
  const [adding, setAdding] = useState(false);

  const set = (key: string, patch: Partial<CharacterLearned> | null) =>
    update({ Rituals: patch === null ? c.Rituals.filter((x) => x.Key !== key) : c.Rituals.map((x) => (x.Key === key ? { ...x, ...patch } : x)) });

  // Bought ones, grouped by discipline then level.
  const owned = c.Rituals.map((l) => ({ l, r: getRitual(l.Key) }))
    .filter((x): x is { l: CharacterLearned; r: Ritual } => x.r !== undefined)
    .sort((a, b) => RITUAL_DISCIPLINES.indexOf(a.r.discipline) - RITUAL_DISCIPLINES.indexOf(b.r.discipline) || a.r.level - b.r.level || a.r.name.localeCompare(b.r.name));

  return (
    <section className="panel rituals">
      <Fold
        id="purchasable-abilities"
        title={
          <>
            Purchasable Abilities <span className="xp-tag">({xpRituals(c)} xp)</span>
          </>
        }
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            + Ability
          </button>
        }
      >
      {owned.length === 0 && (
        <p className="muted small">
          No Rituals or Ceremonies yet. Each costs its level × {RITUAL_XP_PER_LEVEL} xp.
        </p>
      )}
      {owned.map(({ l, r }) => {
        const short = generalAbility(c, r.discipline) < r.level;
        return (
          <article key={l.Key} className="ability learned">
            <div className="line-top">
              <strong className="ability-name">
                {r.name}
                <span className="tag">
                  {label(r.discipline)} {r.level}
                </span>
              </strong>
              <span className="line-actions">
                {r.pool && <RollButtons c={c} name={r.name} header={ritualKind(r)} pool={r.pool} onRoll={onRoll} />}
                <label className="check small">
                  <input type="checkbox" checked={l.IsFree} onChange={(e) => set(l.Key, { IsFree: e.target.checked })} /> Free
                </label>
                <button type="button" className="icon-btn danger" aria-label={`Remove ${r.name}`} onClick={() => set(l.Key, null)}>
                  ✕
                </button>
              </span>
            </div>
            <p>{r.description}</p>
            {short && (
              <p className="muted small">
                Needs {label(r.discipline)} {r.level} to perform.
              </p>
            )}
            <RitualMeta r={r} />
          </article>
        );
      })}
      </Fold>
      {adding && (
        <AddRitualDialog character={c} onAdd={(key) => update({ Rituals: [...c.Rituals, { Key: key, IsFree: false }] })} onClose={() => setAdding(false)} />
      )}
    </section>
  );
}

function AddRitualDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const have = new Set(c.Rituals.map((x) => x.Key));
  // Only the disciplines the character has; ones already bought drop out.
  const disciplines = RITUAL_DISCIPLINES.filter((d) => generalAbility(c, d) > 0);
  const shown = RITUALS.filter(
    (r) => disciplines.includes(r.discipline) && !have.has(r.key) && matches([r.name, r.description, r.pool, r.requires, label(r.discipline)], filter),
  ).sort((a, b) => disciplines.indexOf(a.discipline) - disciplines.indexOf(b.discipline) || a.level - b.level || a.name.localeCompare(b.name));

  return (
    <Dialog title="Add a Ritual or Ceremony" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Rituals and Ceremonies…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      {added && <p className="toast">Added {added}.</p>}
      <div className="merit-list">
        {shown.map((r, i) => {
          const rating = generalAbility(c, r.discipline);
          const locked = r.level > rating;
          const prev = shown[i - 1];
          return (
            <div key={r.key}>
              {(!prev || prev.discipline !== r.discipline || prev.level !== r.level) && (
                <h3 className="merit-group">
                  {label(r.discipline)} {r.level} · {ritualKind(r) === 'Ritual' ? 'Rituals' : 'Ceremonies'}
                </h3>
              )}
              <div className={`addable${locked ? ' locked' : ''}`}>
                <div className="addable-text">
                  <div className="addable-title">
                    {r.name} <span className="muted">({r.requires ? `${r.requires} · ` : ''}{ritualCostText(r)})</span>
                  </div>
                  <p>{r.description}</p>
                  {r.pool && <p className="muted small">{r.pool.split('|').join(' or ')}</p>}
                </div>
                <button
                  type="button"
                  className="btn"
                  title={locked ? `Needs ${label(r.discipline)} ${r.level} (you have ${rating})` : undefined}
                  onClick={() => {
                    onAdd(r.key);
                    setAdded(r.name);
                  }}
                >
                  {locked ? `Add (needs ${r.level})` : 'Add'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}

// A Beast's Atavisms: the ones the character has, with the effect for the
// current Satiety picked out, and a dialog to add more. Shown for any
// character with a Lair rating.
import { useState } from 'react';
import { atavismXp, familyOf, resourceCount, xpAtavisms } from '../data/character';
import { ATAVISMS, ATAVISM_XP_IN_FAMILY, ATAVISM_XP_OUT_OF_FAMILY, type Atavism, FAMILIES, LOW_SATIETY, getAtavism } from '../data/beast';
import type { BaseSpecificAbility, CharacterData, CharacterLearned } from '../data/types';
import { Dialog } from './Dialog';
import { Fold } from './Fold';
import { RollButtons, matches } from './PoolRoll';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
  onRoll: (ability: BaseSpecificAbility) => void;
}

function AtavismEffects({ a, satiety }: { a: Atavism; satiety: number }) {
  const low = satiety <= LOW_SATIETY;
  return (
    <dl className="ability-meta atavism-effects">
      <dt className={low ? 'dim' : 'active'}>Normal</dt>
      <dd className={low ? 'dim' : undefined}>{a.normal}</dd>
      <dt className={low ? 'active' : 'dim'}>Low Satiety</dt>
      <dd className={low ? undefined : 'dim'}>{a.low}</dd>
      <dt>Spend 1 Satiety</dt>
      <dd>{a.spend}</dd>
      <dt>Action</dt>
      <dd>{a.action}</dd>
      {a.pool && (
        <>
          <dt>Roll</dt>
          <dd>{a.pool.split('|').join(' or ')}</dd>
        </>
      )}
    </dl>
  );
}

export function AtavismsPanel({ character: c, update, onRoll }: Props) {
  const [adding, setAdding] = useState(false);
  const satiety = resourceCount(c, 'SATIETY');

  const set = (key: string, patch: Partial<CharacterLearned> | null) =>
    update({ Atavisms: patch === null ? c.Atavisms.filter((x) => x.Key !== key) : c.Atavisms.map((x) => (x.Key === key ? { ...x, ...patch } : x)) });

  return (
    <section className="panel atavisms">
      <Fold
        id="atavisms"
        title={
          <>
            Atavisms <span className="xp-tag">({xpAtavisms(c)} xp)</span>
          </>
        }
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            + Atavism
          </button>
        }
      >
        <p className="muted small">
          Satiety {satiety}: {satiety <= LOW_SATIETY ? 'low Satiety effects apply' : 'normal effects apply'}. In a place that resonates with the Lair, spend
          1 Willpower instead of Satiety (once per scene per Lair dot).
        </p>
        {c.Atavisms.length === 0 && (
          <p className="muted small">
            No Atavisms yet. Each costs {ATAVISM_XP_IN_FAMILY} xp from your Family, {ATAVISM_XP_OUT_OF_FAMILY} xp from another.
          </p>
        )}
        {c.Atavisms.map((l) => {
          const a = getAtavism(l.Key);
          if (!a) return null;
          return (
            <article key={l.Key} className="ability learned">
              <div className="line-top">
                <strong className="ability-name">
                  {a.name}
                  <span className="tag">{FAMILIES[a.family]}</span>
                </strong>
                <span className="line-actions">
                  {a.pool && <RollButtons c={c} name={a.name} header="Atavism" pool={a.pool} onRoll={onRoll} />}
                  <label className="check small">
                    <input type="checkbox" checked={l.IsFree} onChange={(e) => set(l.Key, { IsFree: e.target.checked })} /> Free
                  </label>
                  <button type="button" className="icon-btn danger" aria-label={`Remove ${a.name}`} onClick={() => set(l.Key, null)}>
                    ✕
                  </button>
                </span>
              </div>
              <AtavismEffects a={a} satiety={satiety} />
            </article>
          );
        })}
      </Fold>
      {adding && (
        <AddAtavismDialog character={c} onAdd={(key) => update({ Atavisms: [...c.Atavisms, { Key: key, IsFree: false }] })} onClose={() => setAdding(false)} />
      )}
    </section>
  );
}

function AddAtavismDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const have = new Set(c.Atavisms.map((x) => x.Key));
  const family = familyOf(c);
  // The character's own Family first, then the rest; ones already taken drop out.
  const shown = ATAVISMS.filter((a) => !have.has(a.key) && matches([a.name, a.normal, a.low, a.spend, a.pool, FAMILIES[a.family]], filter)).sort(
    (x, y) => Number(y.family === family) - Number(x.family === family) || FAMILIES[x.family].localeCompare(FAMILIES[y.family]) || x.name.localeCompare(y.name),
  );

  return (
    <Dialog title="Add an Atavism" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Atavisms…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      {!family && <p className="muted small">Pick a Family on the sheet to see which Atavisms are cheaper for you.</p>}
      {added && <p className="toast">Added {added}.</p>}
      <div className="merit-list">
        {shown.map((a, i) => (
          <div key={a.key}>
            {(i === 0 || shown[i - 1].family !== a.family) && (
              <h3 className="merit-group">
                {FAMILIES[a.family]}
                {a.family === family ? ' · your Family' : ''}
              </h3>
            )}
            <div className="addable">
              <div className="addable-text">
                <div className="addable-title">
                  {a.name} <span className="muted">({atavismXp(c, a.key)} xp · {a.action})</span>
                </div>
                <p>{a.normal}</p>
                {a.pool && <p className="muted small">{a.pool.split('|').join(' or ')}</p>}
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onAdd(a.key);
                  setAdded(a.name);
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

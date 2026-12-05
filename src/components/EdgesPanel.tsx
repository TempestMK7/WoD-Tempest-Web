// Hunter Edges and Perks on the sheet. Shown for any character with Conviction.
import { useState } from 'react';
import { xpEdges } from '../data/character';
import { EDGES, EDGE_XP, type Edge, type EdgeCategory, PERK_XP, type Perk, getEdge } from '../data/hunter';
import type { BaseSpecificAbility, CharacterData, CharacterEdge, CharacterPerk } from '../data/types';
import { Dialog } from './Dialog';
import { Fold } from './Fold';
import { RollButtons, matches } from './PoolRoll';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
  onRoll: (ability: BaseSpecificAbility) => void;
}

const CATEGORY_LABELS: Record<EdgeCategory, string> = { Asset: 'Assets', Aptitude: 'Aptitudes', Endowment: 'Endowments' };

export function EdgesPanel({ character: c, update, onRoll }: Props) {
  const [adding, setAdding] = useState(false);

  const setEdge = (key: string, next: CharacterEdge | null) =>
    update({ Edges: next === null ? c.Edges.filter((e) => e.Key !== key) : c.Edges.map((e) => (e.Key === key ? next : e)) });

  const edgeRow = (owned: CharacterEdge) => {
    const edge = getEdge(owned.Key);
    if (!edge) return null;
    const setPerks = (perks: CharacterPerk[]) => setEdge(owned.Key, { ...owned, Perks: perks });
    return (
      <article key={edge.key} className="ability learned">
        <div className="line-top">
          <strong className="ability-name">
            {edge.name}
            <span className="tag">{edge.category}</span>
          </strong>
          <span className="line-actions">
            <RollButtons c={c} name={edge.name} header="Edge" pool={edge.pool} onRoll={onRoll} />
            <label className="check small">
              <input type="checkbox" checked={owned.IsFree} onChange={(e) => setEdge(owned.Key, { ...owned, IsFree: e.target.checked })} /> Free
            </label>
            <button type="button" className="icon-btn danger" aria-label={`Remove ${edge.name}`} onClick={() => setEdge(owned.Key, null)}>
              ✕
            </button>
          </span>
        </div>
        <p>{edge.description}</p>
        <dl className="ability-meta">
          <dt>Pool</dt>
          <dd>{edge.pool.split('|').join(' or ')}</dd>
        </dl>
        <div className="perks">
          {edge.perks.map((perk) => (
            <PerkRows key={perk.key} perk={perk} owned={owned.Perks} onChange={setPerks} />
          ))}
        </div>
      </article>
    );
  };

  return (
    <section className="panel edges">
      <Fold
        id="edges"
        title={
          <>
            Edges <span className="xp-tag">({xpEdges(c)} xp)</span>
          </>
        }
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            + Edge
          </button>
        }
      >
      {c.Edges.length === 0 && <p className="muted small">No Edges yet. A new Hunter starts with two Edges, or one Edge and two Perks.</p>}
      {c.Edges.map(edgeRow)}
      <p className="muted small">
        Each Edge costs {EDGE_XP} xp and each Perk {PERK_XP} xp. Tick Free for starting ones.
      </p>
      </Fold>
      {adding && (
        <AddEdgeDialog
          character={c}
          onAdd={(key) => update({ Edges: [...c.Edges, { Key: key, IsFree: false, Perks: [] }] })}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  );
}

/** One Perk of an Edge: a button to take it, or the taken copies (repeatable ones may have several). */
function PerkRows({ perk, owned, onChange }: { perk: Perk; owned: CharacterPerk[]; onChange: (perks: CharacterPerk[]) => void }) {
  const mine = owned.filter((p) => p.Key === perk.key);
  const set = (target: CharacterPerk, next: CharacterPerk | null) =>
    onChange(next === null ? owned.filter((p) => p !== target) : owned.map((p) => (p === target ? next : p)));
  const add = () => onChange([...owned, { Key: perk.key, IsFree: false, Note: perk.repeatable ? '' : null }]);
  return (
    <div className={`perk${mine.length > 0 ? ' taken' : ''}`}>
      <div className="perk-head">
        <span className="perk-name">
          {perk.name}
          {perk.repeatable && <span className="muted small"> (repeatable)</span>}
        </span>
        {(mine.length === 0 || perk.repeatable) && (
          <button type="button" className="btn small" onClick={add}>
            + Perk
          </button>
        )}
      </div>
      <p className="small">{perk.description}</p>
      {mine.map((p, i) => (
        <div className="perk-owned" key={i}>
          {perk.repeatable ? (
            <input aria-label={`${perk.name} choice`} placeholder="Which one?" value={p.Note ?? ''} onChange={(e) => set(p, { ...p, Note: e.target.value })} />
          ) : (
            <span className="muted small">Taken</span>
          )}
          <label className="check small">
            <input type="checkbox" checked={p.IsFree} onChange={(e) => set(p, { ...p, IsFree: e.target.checked })} /> Free
          </label>
          <button type="button" className="icon-btn danger" aria-label={`Remove ${perk.name}`} onClick={() => set(p, null)}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function AddEdgeDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const have = new Set(c.Edges.map((e) => e.Key));
  const shown = EDGES.filter((e: Edge) => matches([e.name, e.category, e.description, e.pool, ...e.perks.map((p) => p.name)], filter));
  return (
    <Dialog title="Take an Edge" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Edges…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      {added && <p className="toast">Took {added}.</p>}
      <div className="merit-list">
        {shown.map((e, i) => (
          <div key={e.key}>
            {(i === 0 || shown[i - 1].category !== e.category) && <h3 className="merit-group">{CATEGORY_LABELS[e.category]}</h3>}
            <div className="addable">
              <div className="addable-text">
                <div className="addable-title">
                  {e.name} <span className="muted">({e.pool.split('|').join(' or ')})</span>
                </div>
                <p>{e.description}</p>
                <p className="muted small">Perks: {e.perks.map((p) => p.name).join(', ')}</p>
              </div>
              <button
                type="button"
                className="btn"
                disabled={have.has(e.key)}
                onClick={() => {
                  onAdd(e.key);
                  setAdded(e.name);
                }}
              >
                {have.has(e.key) ? 'Taken' : 'Take'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

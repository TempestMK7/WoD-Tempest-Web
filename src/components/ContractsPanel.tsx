// A changeling's Contracts: the ones the character has, with its own seeming's
// benefit picked out, and a dialog to add more. Shown for any character with
// a Wyrd rating.
import { Fragment, useState } from 'react';
import { contractXpFor, courtOf, favoredRegalia, seemingOf, xpContracts } from '../data/character';
import {
  CONTRACTS,
  CONTRACT_GROUP_LABELS,
  CONTRACT_XP,
  type Contract,
  type ContractGroup,
  GOBLIN_DEBT,
  SEEMINGS,
  type SeemingKey,
  getContract,
  isRegalia,
} from '../data/changeling';
import type { BaseSpecificAbility, CharacterData, CharacterLearned } from '../data/types';
import { Dialog } from './Dialog';
import { Fold } from './Fold';
import { RollButtons, matches } from './PoolRoll';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
  onRoll: (ability: BaseSpecificAbility) => void;
}

const GROUPS = Object.keys(CONTRACT_GROUP_LABELS) as ContractGroup[];
const tier = (x: Contract) => (x.group === 'GOBLIN' ? 'Goblin' : x.royal ? 'Royal' : 'Common');

/** The character's favored Regalia first, then its Court, then the rest in book order. */
function groupOrder(c: CharacterData): ContractGroup[] {
  const favored = favoredRegalia(c);
  const court = courtOf(c);
  const rank = (g: ContractGroup) => (isRegalia(g) && favored.includes(g) ? 0 : g === court ? 1 : 2);
  return [...GROUPS].sort((a, b) => rank(a) - rank(b) || GROUPS.indexOf(a) - GROUPS.indexOf(b));
}

function ContractDetails({ x, seeming }: { x: Contract; seeming: SeemingKey | null }) {
  const benefits = Object.entries(x.seemings) as [SeemingKey, string][];
  return (
    <dl className="ability-meta atavism-effects">
      <dt>Cost</dt>
      <dd>{x.cost}</dd>
      {x.pool && (
        <>
          <dt>Roll</dt>
          <dd>{x.pool.split('|').join(' or ')}</dd>
        </>
      )}
      {x.critical && (
        <>
          <dt>Critical</dt>
          <dd>{x.critical}</dd>
        </>
      )}
      {x.failure && (
        <>
          <dt>Total failure</dt>
          <dd>{x.failure}</dd>
        </>
      )}
      {benefits.map(([s, text]) => (
        <Fragment key={s}>
          <dt className={s === seeming ? 'active' : seeming ? 'dim' : undefined}>{SEEMINGS[s]}</dt>
          <dd className={seeming && s !== seeming ? 'dim' : undefined}>{text}</dd>
        </Fragment>
      ))}
      {x.loophole && (
        <>
          <dt>Loophole</dt>
          <dd>{x.loophole}</dd>
        </>
      )}
    </dl>
  );
}

export function ContractsPanel({ character: c, update, onRoll }: Props) {
  const [adding, setAdding] = useState(false);
  const seeming = seemingOf(c);
  const order = groupOrder(c);

  const set = (key: string, patch: Partial<CharacterLearned> | null) =>
    update({ Contracts: patch === null ? c.Contracts.filter((x) => x.Key !== key) : c.Contracts.map((x) => (x.Key === key ? { ...x, ...patch } : x)) });

  const owned = c.Contracts.map((l) => ({ l, x: getContract(l.Key) }))
    .filter((o): o is { l: CharacterLearned; x: Contract } => o.x !== undefined)
    .sort((a, b) => order.indexOf(a.x.group) - order.indexOf(b.x.group) || Number(a.x.royal) - Number(b.x.royal) || a.x.name.localeCompare(b.x.name));

  return (
    <section className="panel contracts">
      <Fold
        id="contracts"
        title={
          <>
            Contracts <span className="xp-tag">({xpContracts(c)} xp)</span>
          </>
        }
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            + Contract
          </button>
        }
      >
        <p className="muted small">
          Contracts last one scene unless they say otherwise. Fulfil a Contract&rsquo;s Loophole to invoke its basic effect without spending Glamour (Willpower costs
          still apply). Your seeming&rsquo;s benefit is highlighted.
        </p>
        {owned.length === 0 && (
          <p className="muted small">
            No Contracts yet. Common Contracts cost {CONTRACT_XP.common} xp and Royal ones {CONTRACT_XP.royal} xp ({CONTRACT_XP.favoredDiscount} less in a favored
            Regalia); Goblin Contracts cost {CONTRACT_XP.goblin} xp.
          </p>
        )}
        {owned.map(({ l, x }) => (
          <article key={l.Key} className="ability learned">
            <div className="line-top">
              <strong className="ability-name">
                {x.name}
                <span className="tag">
                  {CONTRACT_GROUP_LABELS[x.group]} · {tier(x)}
                </span>
              </strong>
              <span className="line-actions">
                {x.pool && <RollButtons c={c} name={x.name} header="Contract" pool={x.pool} onRoll={onRoll} />}
                <label className="check small">
                  <input type="checkbox" checked={l.IsFree} onChange={(e) => set(l.Key, { IsFree: e.target.checked })} /> Free
                </label>
                <button type="button" className="icon-btn danger" aria-label={`Remove ${x.name}`} onClick={() => set(l.Key, null)}>
                  ✕
                </button>
              </span>
            </div>
            <p>{x.effect}</p>
            <ContractDetails x={x} seeming={seeming} />
          </article>
        ))}
        {owned.some((o) => o.x.group === 'GOBLIN') && <p className="muted small">{GOBLIN_DEBT}</p>}
      </Fold>
      {adding && (
        <AddContractDialog character={c} onAdd={(key) => update({ Contracts: [...c.Contracts, { Key: key, IsFree: false }] })} onClose={() => setAdding(false)} />
      )}
    </section>
  );
}

function AddContractDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const have = new Set(c.Contracts.map((x) => x.Key));
  const favored = favoredRegalia(c);
  const court = courtOf(c);
  const order = groupOrder(c);
  const shown = CONTRACTS.filter(
    (x) => !have.has(x.key) && matches([x.name, x.effect, x.pool, x.loophole, CONTRACT_GROUP_LABELS[x.group], ...Object.values(x.seemings)], filter),
  ).sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || Number(a.royal) - Number(b.royal) || a.name.localeCompare(b.name));

  const note = (g: ContractGroup) => (isRegalia(g) && favored.includes(g) ? ' · favored' : g === court ? ' · your Court' : '');

  return (
    <Dialog title="Add a Contract" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Contracts…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      {favored.length < 2 && (
        <p className="muted small">
          Pick a seeming in the header and a second favored Regalia in the Wyrd panel to see which Regalia are cheaper for you.
        </p>
      )}
      {added && <p className="toast">Added {added}.</p>}
      <div className="merit-list">
        {shown.map((x, i) => {
          const prev = shown[i - 1];
          return (
            <div key={x.key}>
              {(!prev || prev.group !== x.group || prev.royal !== x.royal) && (
                <h3 className="merit-group">
                  {CONTRACT_GROUP_LABELS[x.group]}
                  {x.group === 'GOBLIN' ? '' : ` · ${tier(x)}`}
                  {note(x.group)}
                </h3>
              )}
              <div className="addable">
                <div className="addable-text">
                  <div className="addable-title">
                    {x.name} <span className="muted">({contractXpFor(c, x.key)} xp · {x.cost})</span>
                  </div>
                  <p>{x.effect}</p>
                  {x.pool && <p className="muted small">{x.pool.split('|').join(' or ')}</p>}
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    onAdd(x.key);
                    setAdded(x.name);
                  }}
                >
                  Add
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}

// Werewolf Gifts and Rites on the sheet: tribe and auspice, what the character has
// learned, and dialogs to learn more. Shown for any character with Renown.
import { useMemo, useState } from 'react';
import { totalRenown, xpGifts, xpRites } from '../data/character';
import { parsePools, poolAbility } from '../data/pools';
import { POWER_LABELS } from '../data/rules';
import type { BaseSpecificAbility, CharacterData, CharacterLearned } from '../data/types';
import {
  AUSPICES,
  type AuspiceKey,
  type Gift,
  type GiftGroup,
  RITES,
  type Rite,
  TRIBES,
  type TribeKey,
  getGift,
  getRite,
  giftGroupLabel,
  giftOptions,
  giftSources,
} from '../data/werewolf';
import { Dialog } from './Dialog';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
  onRoll: (ability: BaseSpecificAbility) => void;
}

const tribeOf = (c: CharacterData) => (c.Tribe && c.Tribe in TRIBES ? (c.Tribe as TribeKey) : null);
const auspiceOf = (c: CharacterData) => (c.Auspice && c.Auspice in AUSPICES ? (c.Auspice as AuspiceKey) : null);

function sourcesText(key: string): string {
  return giftSources(key)
    .map((s) => `${s.totalRenown} (${giftGroupLabel(s.group)})`)
    .join(', ');
}

function matches(texts: string[], filter: string): boolean {
  const f = filter.trim().toLowerCase();
  return !f || texts.some((t) => t.toLowerCase().includes(f));
}

function RollButtons({ c, name, header, pool, onRoll }: { c: CharacterData; name: string; header: string; pool: string; onRoll: Props['onRoll'] }) {
  const pools = parsePools(pool);
  return (
    <>
      {pools.map((p) => (
        <button key={p.text} type="button" className="btn small" title={`Roll ${p.text}`} onClick={() => onRoll(poolAbility(c, name, header, p))}>
          Roll{pools.length > 1 ? `: ${p.text.split(/\s+vs\s+/i)[0]}` : ''}
        </button>
      ))}
    </>
  );
}

function GiftMeta({ gift }: { gift: Gift }) {
  return (
    <dl className="ability-meta">
      <dt>Renown</dt>
      <dd>{POWER_LABELS[gift.renown]}</dd>
      <dt>Cost</dt>
      <dd>{gift.cost}</dd>
      <dt>Action</dt>
      <dd>{gift.action}</dd>
      {gift.pool && (
        <>
          <dt>Pool</dt>
          <dd>{gift.pool.split('|').join(' or ')}</dd>
        </>
      )}
      <dt>Duration</dt>
      <dd>{gift.duration}</dd>
      <dt>Total Renown</dt>
      <dd>{sourcesText(gift.key)}</dd>
    </dl>
  );
}

export function GiftsPanel({ character: c, update, onRoll }: Props) {
  const [adding, setAdding] = useState<'gift' | 'rite' | null>(null);
  const renown = totalRenown(c);

  const setLearned = (field: 'Gifts' | 'Rites', key: string, patch: Partial<CharacterLearned> | null) =>
    update({
      [field]: patch === null ? c[field].filter((x) => x.Key !== key) : c[field].map((x) => (x.Key === key ? { ...x, ...patch } : x)),
    });

  const learnedRow = (field: 'Gifts' | 'Rites', l: CharacterLearned) => {
    const gift = field === 'Gifts' ? getGift(l.Key) : undefined;
    const rite = field === 'Rites' ? getRite(l.Key) : undefined;
    const item = gift ?? rite;
    if (!item) return null;
    return (
      <article key={l.Key} className="ability learned">
        <div className="line-top">
          <strong className="ability-name">
            {item.name}
            {gift?.tag === 'song' && <span className="tag">Song</span>}
            {gift?.tag === 'claw' && <span className="tag">Claw</span>}
          </strong>
          <span className="line-actions">
            {item.pool && <RollButtons c={c} name={item.name} header={gift ? 'Gift' : 'Rite'} pool={item.pool} onRoll={onRoll} />}
            <label className="check small">
              <input type="checkbox" checked={l.IsFree} onChange={(e) => setLearned(field, l.Key, { IsFree: e.target.checked })} /> Free
            </label>
            <button type="button" className="icon-btn danger" aria-label={`Remove ${item.name}`} onClick={() => setLearned(field, l.Key, null)}>
              ✕
            </button>
          </span>
        </div>
        <p>{item.description}</p>
        {gift && <GiftMeta gift={gift} />}
        {rite && rite.pool && (
          <dl className="ability-meta">
            <dt>Pool</dt>
            <dd>{rite.pool}</dd>
          </dl>
        )}
      </article>
    );
  };

  return (
    <section className="panel gifts">
      <div className="panel-head">
        <h2>
          Gifts <span className="xp-tag">{xpGifts(c)} xp</span>
        </h2>
        <button type="button" className="btn" onClick={() => setAdding('gift')}>
          + Gift
        </button>
      </div>
      <div className="gift-picks">
        <label className="field">
          <span>Tribe</span>
          <select value={c.Tribe ?? ''} onChange={(e) => update({ Tribe: e.target.value || null })}>
            <option value="">Unselected</option>
            {Object.entries(TRIBES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Auspice</span>
          <select value={c.Auspice ?? ''} onChange={(e) => update({ Auspice: e.target.value || null })}>
            <option value="">Unselected</option>
            {Object.entries(AUSPICES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="total-renown">
          <span className="track-label">Total Renown</span>
          <strong>{renown}</strong>
        </div>
      </div>
      {c.Gifts.length === 0 && <p className="muted small">No Gifts yet. A new Garou starts with three: one Native, one from their auspice, one from their tribe.</p>}
      {c.Gifts.map((l) => learnedRow('Gifts', l))}
      {c.Gifts.length > 0 && <p className="muted small">Each new Gift costs (number of Gifts) × 2 xp. Tick Free for starting Gifts.</p>}

      <div className="panel-head">
        <h2>
          Rites <span className="xp-tag">{xpRites(c)} xp</span>
        </h2>
        <button type="button" className="btn" onClick={() => setAdding('rite')}>
          + Rite
        </button>
      </div>
      {c.Rites.length === 0 && <p className="muted small">No Rites yet. Each Rite costs 5 xp.</p>}
      {c.Rites.map((l) => learnedRow('Rites', l))}

      {adding === 'gift' && (
        <AddGiftDialog character={c} onAdd={(key) => update({ Gifts: [...c.Gifts, { Key: key, IsFree: false }] })} onClose={() => setAdding(null)} />
      )}
      {adding === 'rite' && (
        <AddRiteDialog character={c} onAdd={(key) => update({ Rites: [...c.Rites, { Key: key, IsFree: false }] })} onClose={() => setAdding(null)} />
      )}
    </section>
  );
}

function AddGiftDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [everything, setEverything] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const tribe = tribeOf(c);
  const auspice = auspiceOf(c);
  const renown = totalRenown(c);
  const have = new Set(c.Gifts.map((x) => x.Key));

  const options = useMemo(() => {
    if (!everything) return giftOptions(tribe, auspice);
    // Every Gift, at the lowest Total Renown of any list (house rules: the Storyteller allows it).
    const all = new Map<string, { gift: Gift; totalRenown: number; groups: GiftGroup[] }>();
    for (const key of Object.keys(TRIBES) as TribeKey[]) {
      for (const o of giftOptions(key, null)) all.set(o.gift.key, mergeOption(all.get(o.gift.key), o));
    }
    for (const key of Object.keys(AUSPICES) as AuspiceKey[]) {
      for (const o of giftOptions(null, key)) all.set(o.gift.key, mergeOption(all.get(o.gift.key), o));
    }
    return [...all.values()].sort((a, b) => a.totalRenown - b.totalRenown || a.gift.name.localeCompare(b.gift.name));
  }, [everything, tribe, auspice]);

  const shown = options.filter((o) => matches([o.gift.name, o.gift.description, o.gift.pool, ...o.groups.map(giftGroupLabel)], filter));

  return (
    <Dialog title="Learn a Gift" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Gifts…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      <label className="check small">
        <input type="checkbox" checked={everything} onChange={(e) => setEverything(e.target.checked)} /> Show Gifts of every tribe and auspice
      </label>
      {!everything && (!tribe || !auspice) && <p className="muted small">Pick a tribe and auspice on the sheet to see their Gifts. Native Gifts are always listed.</p>}
      {added && <p className="toast">Learned {added}.</p>}
      <div className="merit-list">
        {shown.map((o, i) => {
          const locked = o.totalRenown > renown;
          const owned = have.has(o.gift.key);
          return (
            <div key={o.gift.key}>
              {(i === 0 || shown[i - 1].totalRenown !== o.totalRenown) && <h3 className="merit-group">Total Renown {o.totalRenown}</h3>}
              <div className={`addable${locked ? ' locked' : ''}`}>
                <div className="addable-text">
                  <div className="addable-title">
                    {o.gift.name} <span className="muted">({o.groups.map(giftGroupLabel).join(', ')} · {POWER_LABELS[o.gift.renown]})</span>
                  </div>
                  <p>{o.gift.description}</p>
                  <p className="muted small">
                    {o.gift.cost} · {o.gift.action}
                    {o.gift.pool ? ` · ${o.gift.pool.split('|').join(' or ')}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={owned}
                  title={locked ? `Needs Total Renown ${o.totalRenown} (you have ${renown})` : undefined}
                  onClick={() => {
                    onAdd(o.gift.key);
                    setAdded(o.gift.name);
                  }}
                >
                  {owned ? 'Known' : locked ? `Learn (needs ${o.totalRenown})` : 'Learn'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}

function mergeOption(
  prev: { gift: Gift; totalRenown: number; groups: GiftGroup[] } | undefined,
  next: { gift: Gift; totalRenown: number; groups: GiftGroup[] },
) {
  if (!prev) return { ...next, groups: [...next.groups] };
  const groups = [...new Set([...prev.groups, ...next.groups])];
  return { gift: prev.gift, totalRenown: Math.min(prev.totalRenown, next.totalRenown), groups };
}

function AddRiteDialog({ character: c, onAdd, onClose }: { character: CharacterData; onAdd: (key: string) => void; onClose: () => void }) {
  const [filter, setFilter] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const have = new Set(c.Rites.map((x) => x.Key));
  const shown = RITES.filter((r: Rite) => matches([r.name, r.description, r.pool], filter));
  return (
    <Dialog title="Learn a Rite" onClose={onClose} wide>
      <input type="search" className="filter" placeholder="Filter Rites…" value={filter} onChange={(e) => setFilter(e.target.value)} data-autofocus />
      {added && <p className="toast">Learned {added}.</p>}
      <div className="merit-list">
        {shown.map((r, i) => (
          <div key={r.key}>
            {(i === 0 || shown[i - 1].social !== r.social) && <h3 className="merit-group">{r.social ? 'Social Rites' : 'Rites'}</h3>}
            <div className="addable">
              <div className="addable-text">
                <div className="addable-title">
                  {r.name} {r.pool && <span className="muted">({r.pool})</span>}
                </div>
                <p>{r.description}</p>
              </div>
              <button
                type="button"
                className="btn"
                disabled={have.has(r.key)}
                onClick={() => {
                  onAdd(r.key);
                  setAdded(r.name);
                }}
              >
                {have.has(r.key) ? 'Known' : 'Learn'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

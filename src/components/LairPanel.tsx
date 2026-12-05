// A Beast's Lair: the Lair rating, Satiety, what the rating allows, and the
// Chambers folded into the Lair (capped by the rating). Shown for any
// character with a Lair rating.
import { maxChambers, maxResource, powerRating, resourceCount, xpPowerList } from '../data/character';
import { LOW_SATIETY, lairLevel, satietyCondition, satietyInterval } from '../data/beast';
import type { CharacterChamber, CharacterData } from '../data/types';
import { Fold } from './Fold';
import { Dots, PoolTrack } from './Trackers';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
}

export function LairPanel({ character: c, update }: Props) {
  const lair = powerRating(c, 'LAIR');
  const level = lairLevel(lair);
  const satiety = resourceCount(c, 'SATIETY');
  const cap = maxChambers(c);
  const over = c.Chambers.length > cap;

  const setChamber = (i: number, patch: Partial<CharacterChamber>) =>
    update({ Chambers: c.Chambers.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  return (
    <section className="panel lair">
      <Fold
        id="lair"
        title={
          <>
            Lair <span className="xp-tag">({xpPowerList(c, ['LAIR'])} xp)</span>
          </>
        }
      >
        <div className="renown-grid">
          <div>
            <Dots label="Lair" value={lair} max={10} min={1} onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, LAIR: v } })} />
            <PoolTrack
              label="Satiety"
              max={maxResource(c, 'SATIETY')}
              value={Math.min(satiety, maxResource(c, 'SATIETY'))}
              onChange={(v) => update({ Resources: { ...c.Resources, SATIETY: v } })}
            />
            <p className="muted small">
              {satietyCondition(satiety)}
              {satiety <= LOW_SATIETY ? ': Atavisms use their low Satiety effects.' : '.'} Satiety drops {satietyInterval(lair).toLowerCase()}.
            </p>
          </div>
          {level && (
            <div className="stat-cards single">
              <div className="stat-card">
                <strong>Chambers</strong> up to {level.chambers}
                <br />
                <strong>Lair Traits</strong> {level.traits} ({level.traitsPerScene} per scene)
              </div>
              <div className="stat-card">
                <strong>Attribute / Skill limit</strong> {level.traitLimit}
                <br />
                <strong>Supernatural Tolerance</strong> {lair}
              </div>
            </div>
          )}
        </div>
      </Fold>

      <Fold
        id="chambers"
        title={
          <>
            Chambers{' '}
            <span className="xp-tag">
              ({c.Chambers.length} / {cap})
            </span>
          </>
        }
        actions={
          <button
            type="button"
            className="btn"
            disabled={c.Chambers.length >= cap}
            title={c.Chambers.length >= cap ? `Lair ${lair} holds ${cap} Chambers` : undefined}
            onClick={() => update({ Chambers: [...c.Chambers, { Name: c.Chambers.length === 0 ? 'Heart' : '', Motif: '', Pathway: '' }] })}
          >
            + Chamber
          </button>
        }
      >
        {c.Chambers.length === 0 && <p className="muted small">No Chambers yet. The first Chamber is the Heart, where the Horror nests.</p>}
        {over && (
          <p className="warning small">
            Lair {lair} holds only {cap} Chambers; remove {c.Chambers.length - cap} or raise the Lair.
          </p>
        )}
        {c.Chambers.map((ch, i) => (
          <div key={i} className={`chamber${i >= cap ? ' over' : ''}`}>
            <div className="chamber-head">
              <input
                aria-label={`Chamber ${i + 1} name`}
                className="chamber-name"
                placeholder={i === 0 ? 'Heart' : `Chamber ${i + 1}`}
                value={ch.Name}
                onChange={(e) => setChamber(i, { Name: e.target.value })}
              />
              {i === 0 && <span className="tag">Heart</span>}
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Remove ${ch.Name || `Chamber ${i + 1}`}`}
                onClick={() => update({ Chambers: c.Chambers.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </div>
            <label className="field">
              <span>Motif</span>
              <input value={ch.Motif} placeholder="What the Chamber looks and feels like" onChange={(e) => setChamber(i, { Motif: e.target.value })} />
            </label>
            <label className="field">
              <span>Pathway</span>
              <input value={ch.Pathway} placeholder="The place a Primordial Pathway opens from" onChange={(e) => setChamber(i, { Pathway: e.target.value })} />
            </label>
          </div>
        ))}
      </Fold>
    </section>
  );
}

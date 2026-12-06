// A changeling's Wyrd: the Wyrd rating, Glamour, Clarity, what the rating
// allows, and the seeming's blessing and curse. Shown for any character with
// a Wyrd rating.
import { clarityMax, courtOf, maxResource, powerRating, resourceCount, seemingOf, soulCount, xpPowerList } from '../data/character';
import { COURTS, COURT_INFO, REGALIA, SEEMINGS, SEEMING_INFO, type RegaliaKey, wyrdLevel } from '../data/changeling';
import type { CharacterData } from '../data/types';
import { Fold } from './Fold';
import { Dots, PoolTrack } from './Trackers';

interface Props {
  character: CharacterData;
  update: (patch: Partial<CharacterData>) => void;
}

export function WyrdPanel({ character: c, update }: Props) {
  const wyrd = powerRating(c, 'WYRD');
  const level = wyrdLevel(wyrd);
  const glamourMax = maxResource(c, 'GLAMOUR');
  const clarity = clarityMax(c);
  const seeming = seemingOf(c);
  const court = courtOf(c);
  const seemingRegalia = seeming ? SEEMING_INFO[seeming].regalia : null;

  return (
    <section className="panel wyrd">
      <Fold
        id="wyrd"
        title={
          <>
            Wyrd <span className="xp-tag">({xpPowerList(c, ['WYRD'])} xp)</span>
          </>
        }
      >
        <div className="renown-grid">
          <div>
            <Dots label="Wyrd" value={wyrd} max={10} min={1} onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, WYRD: v } })} />
            <PoolTrack
              label="Glamour"
              max={glamourMax}
              value={Math.min(resourceCount(c, 'GLAMOUR'), glamourMax)}
              onChange={(v) => update({ Resources: { ...c.Resources, GLAMOUR: v } })}
            />
            <PoolTrack
              label="Clarity"
              max={clarity}
              value={Math.min(soulCount(c, 'CLARITY'), clarity)}
              onChange={(v) => update({ Souls: { ...c.Souls, CLARITY: v } })}
            />
            <p className="muted small">Clarity has Wits + Composure boxes.</p>
          </div>
          {level && (
            <div className="stat-cards single">
              <div className="stat-card">
                <strong>Glamour</strong> up to {level.glamour} ({level.perTurn} per turn)
                <br />
                <strong>Attribute / Skill limit</strong> {level.traitLimit}
              </div>
              <div className="stat-card">
                <strong>Clash of Wills</strong> Wyrd + Wits, Dexterity or Manipulation
                <br />
                <label className="inline-field">
                  <strong>Favored Regalia</strong> {seemingRegalia ? `${REGALIA[seemingRegalia]} and ` : ''}
                  <select
                    aria-label="Second favored Regalia"
                    value={c.FavoredRegalia ?? ''}
                    onChange={(e) => update({ FavoredRegalia: e.target.value || null })}
                  >
                    <option value="">Pick one</option>
                    {(Object.keys(REGALIA) as RegaliaKey[])
                      .filter((r) => r !== seemingRegalia)
                      .map((r) => (
                        <option key={r} value={r}>
                          {REGALIA[r]}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>
        {!seeming && <p className="muted small">Pick a seeming in the header to see its favored Regalia, blessing and curse.</p>}
        {(seeming || court) && (
          <dl className="ability-meta">
            {seeming && (
              <>
                <dt>{SEEMINGS[seeming]}</dt>
                <dd>{SEEMING_INFO[seeming].summary}</dd>
                <dt>Blessing</dt>
                <dd>{SEEMING_INFO[seeming].blessing}</dd>
                <dt>Curse</dt>
                <dd>{SEEMING_INFO[seeming].curse}</dd>
              </>
            )}
            {court && (
              <>
                <dt>{COURTS[court]} Court</dt>
                <dd>{COURT_INFO[court]}</dd>
              </>
            )}
          </dl>
        )}
      </Fold>
    </section>
  );
}

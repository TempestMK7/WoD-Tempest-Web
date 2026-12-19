import { type ReactNode, useMemo, useState } from 'react';
import {
  clampToLimits,
  creedOf,
  driveOf,
  flawsOf,
  generalAbility,
  getBaseMerit,
  hasConviction,
  hasLair,
  hasWyrd,
  hasRitualDisciplines,
  hasRenown,
  maxBloodPotency,
  maxDisciplineRating,
  maxTraitRating,
  includedAbilities,
  maxResource,
  meritsOf,
  newMerit,
  powerRating,
  recalculateHealth,
  resourceCount,
  soulCount,
  xpAttributes,
  xpBloodPotency,
  xpDisciplines,
  xpMerits,
  xpPowerList,
  xpRenown,
  totalRenown,
  xpSkills,
  xpSpent,
} from '../data/character';
import {
  ATTRIBUTE_COLUMNS,
  ATTRIBUTE_LABELS,
  CHARACTER_GAME_LABELS,
  DISCIPLINE_ORDER,
  GENERAL_ABILITY_LABELS,
  POWER_LABELS,
  RESOURCE_LABELS,
  SKILL_COLUMNS,
  SKILL_LABELS,
  SOUL_LABELS,
  associatedSouls,
  characterTypeKey,
  defaultResource,
  isClanDiscipline,
  mainClassField,
  powerBonus,
  soulMax,
  subClassField,
  surgeBonus,
} from '../data/rules';
import type { RollType } from '../data/roll';
import {
  type AttributeKey,
  type BaseSpecificAbility,
  type CharacterData,
  type CharacterMerit,
  type GeneralAbilityKey,
  type MainClassId,
  type PowerKey,
  type ResourceKey,
  Skill,
  type SkillId,
  type SkillKey,
  type SoulKey,
  type SubClassId,
  keysOf,
} from '../data/types';
import { CREEDS, CREED_FIELDS, DRIVES, DRIVE_REDEMPTIONS } from '../data/hunter';
import { RENOWN } from '../data/werewolf';
import { AddMeritDialog } from './AddMeritDialog';
import { AtavismsPanel } from './AtavismsPanel';
import { ContractsPanel } from './ContractsPanel';
import { WyrdPanel } from './WyrdPanel';
import { EdgesPanel } from './EdgesPanel';
import { LairPanel } from './LairPanel';
import { Fold } from './Fold';
import { GiftsPanel } from './GiftsPanel';
import { RitualsPanel } from './RitualsPanel';
import { abilityMatches, costText, requirementText, rollText } from './labels';
import { RollDialog } from './RollDialog';
import type { RollRequest as DiceRollRequest } from '../../shared/dice';
import { DamageTrack, Dots, PoolTrack } from './Trackers';

interface Props {
  character: CharacterData;
  onChange: (c: CharacterData) => void;
  onBack: () => void;
  /** Save state shown in the header ("Saved", "Saving…"). */
  status?: ReactNode;
  /** In a game room: rolls go to the chat. */
  onRollToChat?: (request: DiceRollRequest) => void;
  /** Show the sheet without letting anything change (the host viewing a player's sheet). */
  readOnly?: boolean;
  /** In a game room: the host's experience total, shown instead of the character's own (which is left as saved). */
  roomExperience?: number | null;
  /** Hide the page header (inside a game room). */
  embedded?: boolean;
}

interface RollRequest {
  type: RollType;
  ability?: BaseSpecificAbility;
  attribute?: AttributeKey;
  second?: AttributeKey | SkillKey | GeneralAbilityKey;
}

export function Sheet({ character: c, onChange, onBack, status, onRollToChat, roomExperience, readOnly, embedded }: Props) {
  const [roll, setRoll] = useState<RollRequest | null>(null);
  const [addMerit, setAddMerit] = useState<'merit' | 'flaw' | null>(null);
  const [abilityFilter, setAbilityFilter] = useState('');
  const [expanded, setExpanded] = useState<string[]>([]);

  // Anything a lowered rating no longer allows (Generation → Blood Potency → Attributes…) drops with it.
  const update = (patch: Partial<CharacterData>) => onChange(recalculateHealth(clampToLimits({ ...c, ...patch })));

  const bp = powerRating(c, 'BLOOD_POTENCY');
  const maxAttribute = maxTraitRating(c);
  const creed = creedOf(c);
  const drive = driveOf(c);
  const spent = xpSpent(c);
  const totalXp = roomExperience || c.MaxExperience;
  const powers = Object.keys(c.PowerRatings) as PowerKey[];
  const otherPowers = powers.filter((p) => p !== 'BLOOD_POTENCY' && p !== 'CONVICTION' && p !== 'LAIR' && p !== 'WYRD' && !(RENOWN as readonly string[]).includes(p));
  const conviction = powerRating(c, 'CONVICTION');
  const renownPowers = RENOWN.filter((r) => r in c.PowerRatings);

  const clans = mainClassField(c);
  const predators = subClassField(c);

  const included = useMemo(() => includedAbilities(c), [c]);
  const shownAbilities = useMemo(() => included.filter((a) => abilityMatches(a, abilityFilter)), [included, abilityFilter]);
  const abilityGroups = useMemo(() => {
    const groups: { header: string; items: BaseSpecificAbility[] }[] = [];
    for (const a of shownAbilities) {
      const last = groups[groups.length - 1];
      if (last && last.header === a.header) last.items.push(a);
      else groups.push({ header: a.header, items: [a] });
    }
    return groups;
  }, [shownAbilities]);
  const filtering = abilityFilter.trim().length > 0;

  const setMerit = (m: CharacterMerit, patch: Partial<CharacterMerit>) =>
    update({ Merits: c.Merits.map((x) => (x === m ? { ...x, ...patch } : x)) });

  const meritRow = (m: CharacterMerit) => {
    const base = getBaseMerit(m.SelectedMerit);
    if (!base) return null;
    return (
      <div className="line-item merit-item" key={c.Merits.indexOf(m)}>
        <div className="line-top">
          <Dots
            label={base.name}
            value={m.MeritValue}
            max={base.max}
            min={base.min}
            onChange={(v) => setMerit(m, { MeritValue: v })}
            title={base.description}
          />
          {!base.isFlaw && (
            <label className="check small">
              <input type="checkbox" checked={m.IsFree} onChange={(e) => setMerit(m, { IsFree: e.target.checked })} /> Free
            </label>
          )}
          <button type="button" className="icon-btn danger" aria-label={`Remove ${base.name}`} onClick={() => update({ Merits: c.Merits.filter((x) => x !== m) })}>
            ✕
          </button>
        </div>
        <details className="desc">
          <summary>Description</summary>
          <p>{base.description}</p>
        </details>
        <textarea
          className="note"
          placeholder="Notes (who, what, where…)"
          value={m.NoteContents ?? ''}
          rows={1}
          onChange={(e) => setMerit(m, { NoteContents: e.target.value })}
        />
      </div>
    );
  };

  const typeKey = characterTypeKey(c.CharacterType);

  return (
    <fieldset className="sheet" disabled={readOnly}>
      {!embedded && (
      <header className="sheet-head">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Characters
        </button>
        <h1 className="game-title">{CHARACTER_GAME_LABELS[typeKey]}</h1>
        <div className="save-status">{status}</div>
      </header>
      )}
      {embedded && (
        <div className="sheet-embedded-head">
          <span className="game-label">{CHARACTER_GAME_LABELS[typeKey]}</span>
          <span className="save-status">{readOnly ? 'Read only' : status}</span>
        </div>
      )}

      <section className="panel identity">
        <label className="field grow">
          <span>Name</span>
          <input value={c.Name} placeholder="Character name" onChange={(e) => update({ Name: e.target.value })} />
        </label>
        {clans.options.length > 0 && (
          <label className="field">
            <span>{clans.label}</span>
            <select
              value={c.MainClass ?? ''}
              onChange={(e) => update({ MainClass: e.target.value === '' ? null : (Number(e.target.value) as MainClassId) })}
            >
              <option value="">Unselected</option>
              {clans.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {predators.options.length > 0 && (
          <label className="field">
            <span>{predators.label}</span>
            <select
              value={c.SubClass ?? ''}
              onChange={(e) => update({ SubClass: e.target.value === '' ? null : (Number(e.target.value) as SubClassId) })}
            >
              <option value="">Unselected</option>
              {predators.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>

      <section className="panel trackers">
        <DamageTrack
          label="Health"
          max={c.MaxHealth}
          superficial={c.SuperficialHealthDamage}
          aggravated={c.AggravatedHealthDamage}
          onChange={(s, a) => update({ SuperficialHealthDamage: s, AggravatedHealthDamage: a })}
        />
        <DamageTrack
          label="Willpower"
          max={c.MaxWill}
          superficial={c.SuperficialWillDamage}
          aggravated={c.AggravatedWillDamage}
          onChange={(s, a) => update({ SuperficialWillDamage: s, AggravatedWillDamage: a })}
        />
        <div className="xp">
          <span className="track-label">Experience</span>
          <div className={`xp-line${totalXp > 0 && spent > totalXp ? ' over' : ''}`}>
            <span className="xp-spent">{spent}</span> /
            {roomExperience ? (
              <span aria-label="Total experience, set by the host">{roomExperience}</span>
            ) : (
              <input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label="Total experience earned"
                placeholder="total"
                value={c.MaxExperience === 0 ? '' : c.MaxExperience}
                onChange={(e) => update({ MaxExperience: Math.max(0, Number.parseInt(e.target.value, 10) || 0) })}
              />
            )}
          </div>
          {totalXp > 0 && (
            <span className="muted small">
              {totalXp - spent} left{roomExperience ? ' · total set by the host' : ''}
            </span>
          )}
        </div>
      </section>

      <section className="panel">
        <Fold
          id="attributes"
          title={
            <>
              Attributes <span className="xp-tag">({xpAttributes(c)} xp)</span>
            </>
          }
          actions={
            <button type="button" className="btn" onClick={() => setRoll({ type: 'attribute' })}>
              Roll
            </button>
          }
        >
        <div className="columns">
          {ATTRIBUTE_COLUMNS.map((col) => (
            <div key={col.title} className="column">
              <h3>{col.title}</h3>
              {col.keys.map((k) => (
                <Dots
                  key={k}
                  label={ATTRIBUTE_LABELS[k]}
                  value={c.Attributes[k]}
                  max={maxAttribute}
                  min={1}
                  onChange={(v) => update({ Attributes: { ...c.Attributes, [k]: v } })}
                  onLabelClick={() => setRoll({ type: 'attribute', attribute: k })}
                />
              ))}
            </div>
          ))}
        </div>
        </Fold>
      </section>

      <section className="panel">
        <Fold
          id="skills"
          title={
            <>
              Skills <span className="xp-tag">({xpSkills(c)} xp)</span>
            </>
          }
          actions={
            <button type="button" className="btn" onClick={() => setRoll({ type: 'skill' })}>
              Roll
            </button>
          }
        >
        <div className="columns">
          {SKILL_COLUMNS.map((col) => (
            <div key={col.title} className="column">
              <h3>{col.title}</h3>
              {col.keys.map((k) => (
                <Dots
                  key={k}
                  label={SKILL_LABELS[k]}
                  value={c.Skills[k]}
                  max={maxAttribute}
                  onChange={(v) => update({ Skills: { ...c.Skills, [k]: v } })}
                  onLabelClick={() => setRoll({ type: 'skill', second: k })}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="sub-head">
          <h3>Specializations</h3>
          <button
            type="button"
            className="btn small"
            onClick={() => update({ Specializations: [...c.Specializations, { AssociatedSkill: Skill.ATHLETICS, Name: '', IsFree: false }] })}
          >
            + Add
          </button>
        </div>
        {c.Specializations.map((s, i) => (
          <div className="spec-row" key={i}>
            <select
              aria-label="Skill"
              value={s.AssociatedSkill}
              onChange={(e) =>
                update({
                  Specializations: c.Specializations.map((x, j) => (j === i ? { ...x, AssociatedSkill: Number(e.target.value) as SkillId } : x)),
                })
              }
            >
              {keysOf(Skill).map((k) => (
                <option key={k} value={Skill[k]}>
                  {SKILL_LABELS[k]}
                </option>
              ))}
            </select>
            <input
              aria-label="Specialization"
              placeholder="Specialization"
              value={s.Name ?? ''}
              onChange={(e) => update({ Specializations: c.Specializations.map((x, j) => (j === i ? { ...x, Name: e.target.value } : x)) })}
            />
            <label className="check small">
              <input
                type="checkbox"
                checked={s.IsFree}
                onChange={(e) => update({ Specializations: c.Specializations.map((x, j) => (j === i ? { ...x, IsFree: e.target.checked } : x)) })}
              />{' '}
              Free
            </label>
            <button
              type="button"
              className="icon-btn danger"
              aria-label="Remove specialization"
              onClick={() => update({ Specializations: c.Specializations.filter((_, j) => j !== i) })}
            >
              ✕
            </button>
          </div>
        ))}
        </Fold>
      </section>

      {bp > 0 && (
        <section className="panel blood">
          <Fold
            id="blood-potency"
            title={
              <>
                Blood Potency <span className="xp-tag">({xpBloodPotency(c)} xp)</span>
              </>
            }
            actions={
              <label className="field inline">
                <span>Generation</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={c.Generation === 0 ? '' : c.Generation}
                  onChange={(e) => update({ Generation: Number.parseInt(e.target.value, 10) || 13 })}
                />
              </label>
            }
          >
          <div className="blood-grid">
            <div>
              <Dots
                label="Blood Potency"
                value={bp}
                max={maxBloodPotency(c)}
                min={1}
                onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, BLOOD_POTENCY: v } })}
              />
              <PoolTrack
                label="Blood"
                max={maxResource(c, 'BLOOD')}
                value={Math.min(resourceCount(c, 'BLOOD'), maxResource(c, 'BLOOD'))}
                onChange={(v) => update({ Resources: { ...c.Resources, BLOOD: v } })}
              />
              <PoolTrack
                label="Humanity"
                max={soulMax('HUMANITY')}
                value={soulCount(c, 'HUMANITY')}
                onChange={(v) => update({ Souls: { ...c.Souls, HUMANITY: v } })}
              />
            </div>
            <div className="stat-cards">
              <div className="stat-card">
                <strong>Blood Surge</strong> +{surgeBonus(bp)}
                <br />
                <strong>Power Bonus</strong> +{powerBonus(bp)}
              </div>
              <div className="stat-card">
                <strong>Superficial Healing</strong>
                <br />
                Max {Math.floor(2 + bp / 2)} / turn
                <br />1 blood / healing
              </div>
              <div className="stat-card">
                <strong>Aggravated Healing</strong>
                <br />
                Max {Math.floor(bp / 4)} / turn
                <br />5 blood / healing
              </div>
            </div>
          </div>
          </Fold>

          <Fold
            id="disciplines"
            title={
              <>
                Disciplines <span className="xp-tag">({xpDisciplines(c)} xp)</span>
              </>
            }
            actions={
              <button type="button" className="btn" onClick={() => setRoll({ type: 'discipline' })}>
                Roll
              </button>
            }
          >
          <div className="discipline-grid">
            {DISCIPLINE_ORDER.map((k) => (
              <Dots
                key={k}
                label={`${GENERAL_ABILITY_LABELS[k]}${isClanDiscipline(k, c.MainClass) ? ' ◆' : ''}`}
                value={generalAbility(c, k)}
                max={maxDisciplineRating(c)}
                onChange={(v) => update({ GeneralAbilities: { ...c.GeneralAbilities, [k]: v } })}
                onLabelClick={() => setRoll({ type: 'discipline', second: k })}
                title={isClanDiscipline(k, c.MainClass) ? 'Clan discipline (cheaper)' : undefined}
              />
            ))}
          </div>
          {c.MainClass != null && <p className="muted small">◆ Clan discipline: 5 xp per dot level instead of 7.</p>}
          </Fold>
        </section>
      )}

      {otherPowers.length > 0 && (
        <section className="panel">
          <Fold
            id="powers"
            title={
              <>
                Powers <span className="xp-tag">({xpPowerList(c, otherPowers)} xp)</span>
              </>
            }
          >
          <p className="muted small">Only the core ratings exist for this character type so far; abilities and merits are still to be written.</p>
          <div className="columns">
            <div className="column">
              {otherPowers.map((p) => (
                <Dots
                  key={p}
                  label={POWER_LABELS[p]}
                  value={powerRating(c, p)}
                  max={Math.max(powerRating(c, p), 5)}
                  min={1}
                  onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, [p]: v } })}
                />
              ))}
            </div>
            <div className="column">
              {[...new Set(otherPowers.map((p) => defaultResource(p)))].map((r: ResourceKey) =>
                maxResource(c, r) > 0 ? (
                  <PoolTrack
                    key={r}
                    label={RESOURCE_LABELS[r]}
                    max={maxResource(c, r)}
                    value={Math.min(resourceCount(c, r), maxResource(c, r))}
                    onChange={(v) => update({ Resources: { ...c.Resources, [r]: v } })}
                  />
                ) : null,
              )}
              {[...new Set(otherPowers.flatMap((p) => associatedSouls(p)))].map((s: SoulKey) => (
                <PoolTrack key={s} label={SOUL_LABELS[s]} max={soulMax(s)} value={soulCount(c, s)} onChange={(v) => update({ Souls: { ...c.Souls, [s]: v } })} />
              ))}
            </div>
          </div>
          </Fold>
        </section>
      )}

      {hasConviction(c) && (
        <section className="panel conviction">
          <Fold
            id="conviction"
            title={
              <>
                Conviction <span className="xp-tag">({xpPowerList(c, ['CONVICTION'])} xp)</span>
              </>
            }
          >
          <div className="renown-grid">
            <div>
              <Dots
                label="Conviction"
                value={conviction}
                max={Math.max(conviction, 10)}
                min={1}
                onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, CONVICTION: v } })}
              />
              <PoolTrack
                label={RESOURCE_LABELS.DESPERATION}
                max={maxResource(c, 'DESPERATION')}
                value={Math.min(resourceCount(c, 'DESPERATION'), maxResource(c, 'DESPERATION'))}
                onChange={(v) => update({ Resources: { ...c.Resources, DESPERATION: v } })}
                hideCount
              />
            </div>
            <div className="stat-cards single">
              <div className="stat-card">
                <strong>Creed{creed ? `: ${CREEDS[creed]}` : ''}</strong>
                <br />
                {creed ? <>Desperation dice for: {CREED_FIELDS[creed]}</> : <span className="muted">Pick a creed in the header.</span>}
              </div>
              <div className="stat-card">
                <strong>Drive{drive ? `: ${DRIVES[drive]}` : ''}</strong>
                <br />
                {drive ? <>Redemption from Despair: {DRIVE_REDEMPTIONS[drive]}</> : <span className="muted">Pick a drive in the header.</span>}
              </div>
            </div>
          </div>
          </Fold>
        </section>
      )}
      {hasConviction(c) && <EdgesPanel character={c} update={update} onRoll={(ability) => setRoll({ type: 'ability', ability })} />}

      {renownPowers.length > 0 && (
        <section className="panel renown">
          <Fold
            id="renown"
            title={
              <>
                Renown <span className="xp-tag">({xpRenown(c)} xp)</span>
              </>
            }
            actions={
              <div className="total-renown">
                <span className="track-label">Total Renown</span> <strong>{totalRenown(c)}</strong>
              </div>
            }
          >
          <div className="renown-grid">
            <div>
              {renownPowers.map((p) => (
                <Dots
                  key={p}
                  label={POWER_LABELS[p]}
                  value={powerRating(c, p)}
                  max={Math.max(powerRating(c, p), 5)}
                  onChange={(v) => update({ PowerRatings: { ...c.PowerRatings, [p]: v } })}
                />
              ))}
              <PoolTrack
                label={RESOURCE_LABELS.RAGE}
                max={maxResource(c, 'RAGE')}
                value={Math.min(resourceCount(c, 'RAGE'), maxResource(c, 'RAGE'))}
                onChange={(v) => update({ Resources: { ...c.Resources, RAGE: v } })}
              />
            </div>
            <div className="renown-souls">
              {(['HARANO', 'HAUGLOSK'] as const).map((s) => (
                <PoolTrack key={s} label={SOUL_LABELS[s]} max={soulMax(s)} value={soulCount(c, s)} onChange={(v) => update({ Souls: { ...c.Souls, [s]: v } })} />
              ))}
            </div>
          </div>
          </Fold>
        </section>
      )}

      {hasRenown(c) && <GiftsPanel character={c} update={update} onRoll={(ability) => setRoll({ type: 'ability', ability })} />}

      {hasLair(c) && <LairPanel character={c} update={update} />}
      {hasLair(c) && <AtavismsPanel character={c} update={update} onRoll={(ability) => setRoll({ type: 'ability', ability })} />}
      {hasWyrd(c) && <WyrdPanel character={c} update={update} />}
      {hasWyrd(c) && <ContractsPanel character={c} update={update} onRoll={(ability) => setRoll({ type: 'ability', ability })} />}

      {powers.length === 0 && maxResource(c, 'DESPERATION') > 0 && (
        <section className="panel">
          <PoolTrack
            label="Desperation"
            max={maxResource(c, 'DESPERATION')}
            value={Math.min(resourceCount(c, 'DESPERATION'), maxResource(c, 'DESPERATION'))}
            onChange={(v) => update({ Resources: { ...c.Resources, DESPERATION: v } })}
          />
        </section>
      )}

      {included.length > 0 && (
        <section className="panel">
          <Fold
            id="included-abilities"
            title={<>Included Abilities ({shownAbilities.length})</>}
            actions={
              <button
                type="button"
                className="btn small"
                onClick={() => setExpanded(expanded.length > 0 ? [] : [...new Set(included.map((a) => a.header))])}
              >
                {expanded.length > 0 ? 'Collapse all' : 'Expand all'}
              </button>
            }
          >
          <input
            type="search"
            className="filter"
            placeholder="Filter by name, discipline, description or roll…"
            value={abilityFilter}
            onChange={(e) => setAbilityFilter(e.target.value)}
          />
          {abilityGroups.map((g) => {
            const open = filtering || expanded.includes(g.header);
            return (
              <div key={g.header} className="ability-group">
                <button
                  type="button"
                  className="group-head"
                  aria-expanded={open}
                  onClick={() => setExpanded(expanded.includes(g.header) ? expanded.filter((h) => h !== g.header) : [...expanded, g.header])}
                >
                  <span className="chev">{open ? '▾' : '▸'}</span> {g.header} <span className="muted">({g.items.length})</span>
                </button>
                {open &&
                  g.items.map((a) => (
                    <article key={a.id} className="ability">
                      <div className="line-top">
                        <Dots label={a.name} value={a.min} max={a.max} />
                        {a.rollable && (
                          <button type="button" className="btn small" onClick={() => setRoll({ type: 'ability', ability: a })}>
                            Roll
                          </button>
                        )}
                      </div>
                      <p>{a.description}</p>
                      <dl className="ability-meta">
                        <dt>Requires</dt>
                        <dd>{requirementText(a)}</dd>
                        {a.activatable && (
                          <>
                            <dt>Cost</dt>
                            <dd>{costText(a) || 'Free'}</dd>
                          </>
                        )}
                        {a.rollable && (
                          <>
                            <dt>Roll</dt>
                            <dd>{rollText(a)}</dd>
                          </>
                        )}
                      </dl>
                    </article>
                  ))}
              </div>
            );
          })}
          </Fold>
        </section>
      )}

      {hasRitualDisciplines(c) && <RitualsPanel character={c} update={update} onRoll={(ability) => setRoll({ type: 'ability', ability })} />}

      <section className="panel">
        <Fold
          id="merits"
          title={
            <>
              Merits <span className="xp-tag">({xpMerits(c)} xp)</span>
            </>
          }
          actions={
            <button type="button" className="btn" onClick={() => setAddMerit('merit')}>
              + Merit
            </button>
          }
        >
        {meritsOf(c).map(meritRow)}
        </Fold>
        <Fold
          id="flaws"
          title="Flaws"
          actions={
            <button type="button" className="btn" onClick={() => setAddMerit('flaw')}>
              + Flaw
            </button>
          }
        >
        {flawsOf(c).map(meritRow)}
        </Fold>
      </section>

      <section className="panel">
        <Fold
          id="notes"
          title="Notes"
          actions={
            <button type="button" className="btn" onClick={() => update({ Notes: [...c.Notes, { Contents: '' }] })}>
              + Note
            </button>
          }
        >
        {c.Notes.map((n, i) => (
          <div className="note-row" key={i}>
            <textarea
              className="note"
              rows={3}
              value={n.Contents ?? ''}
              placeholder="Notes"
              onChange={(e) => update({ Notes: c.Notes.map((x, j) => (j === i ? { Contents: e.target.value } : x)) })}
            />
            <button type="button" className="icon-btn danger" aria-label="Remove note" onClick={() => update({ Notes: c.Notes.filter((_, j) => j !== i) })}>
              ✕
            </button>
          </div>
        ))}
        </Fold>
      </section>

      {roll && (
        <RollDialog
          character={c}
          type={roll.type}
          ability={roll.ability}
          initialAttribute={roll.attribute}
          initialSecond={roll.second}
          onClose={() => setRoll(null)}
          onRollToChat={onRollToChat}
        />
      )}
      {addMerit && (
        <AddMeritDialog
          character={c}
          isFlaw={addMerit === 'flaw'}
          onAdd={(m) => update({ Merits: [...c.Merits, newMerit(m)] })}
          onClose={() => setAddMerit(null)}
        />
      )}
    </fieldset>
  );
}

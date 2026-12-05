import { useMemo, useState } from 'react';
import { generalAbility, powerRating, resourceCount } from '../data/character';
import { ATTRIBUTE_LABELS, GENERAL_ABILITY_LABELS, SKILL_LABELS, powerBonus, surgeBonus } from '../data/rules';
import { type RollOptions, type RollType, availableModifiers, rollCommand, rollTerms, satietyDice, totalDice } from '../data/roll';
import { DICE_SYSTEMS, type DiceSystem, type RollRequest } from '../../shared/dice';
import {
  Attribute,
  type AttributeKey,
  type BaseSpecificAbility,
  type CharacterData,
  GeneralAbility,
  type GeneralAbilityKey,
  Skill,
  type SkillKey,
  keysOf,
} from '../data/types';
import { Dialog } from './Dialog';
import { rollParts } from './labels';

const BEAST_DICE_KEY = 'wod-beast-dice';
const BEAST_DICE: { system: DiceSystem; label: string }[] = [
  { system: 'v5', label: 'Vampire (Hunger dice)' },
  { system: 'w5', label: 'Werewolf (Rage dice)' },
  { system: 'h5', label: 'Hunter' },
];

/** A Beast's last dice pick, kept in the browser. */
function loadBeastDice(): DiceSystem {
  try {
    const saved = localStorage.getItem(BEAST_DICE_KEY);
    return BEAST_DICE.some((d) => d.system === saved) ? (saved as DiceSystem) : 'v5';
  } catch {
    return 'v5';
  }
}

interface Props {
  character: CharacterData;
  type: RollType;
  ability?: BaseSpecificAbility;
  initialAttribute?: AttributeKey;
  initialSecond?: AttributeKey | SkillKey | GeneralAbilityKey;
  onClose: () => void;
  /** In a game room: send the roll to the chat (rolled by the server with V5 dice). */
  onRollToChat?: (request: RollRequest) => void;
}

export function RollDialog({ character: c, type, ability, initialAttribute, initialSecond, onClose, onRollToChat }: Props) {
  const attributes = keysOf(Attribute);
  const secondOptions = useMemo((): { key: string; label: string }[] => {
    if (type === 'attribute') return attributes.map((k) => ({ key: k, label: `${ATTRIBUTE_LABELS[k]} (${c.Attributes[k]})` }));
    if (type === 'skill') return keysOf(Skill).map((k) => ({ key: k, label: `${SKILL_LABELS[k]} (${c.Skills[k]})` }));
    if (type === 'discipline')
      return keysOf(GeneralAbility)
        .filter((k) => generalAbility(c, k) > 0 || k === initialSecond)
        .map((k) => ({ key: k, label: `${GENERAL_ABILITY_LABELS[k]} (${generalAbility(c, k)})` }));
    return [];
  }, [type, c, attributes, initialSecond]);

  const mods = availableModifiers(c, type);
  const [attribute, setAttribute] = useState<AttributeKey>(initialAttribute ?? 'STRENGTH');
  const [second, setSecond] = useState<string>(initialSecond ?? secondOptions[0]?.key ?? '');
  const [spec, setSpec] = useState(false);
  const [surge, setSurge] = useState(false);
  const [power, setPower] = useState(mods.powerBonus);
  const [desperation, setDesperation] = useState(false);
  const [form, setForm] = useState<'none' | 'glabro' | 'crinos'>('none');
  const [other, setOther] = useState('');
  const [copied, setCopied] = useState(false);
  const [difficulty, setDifficulty] = useState('');
  const [beastDice, setBeastDice] = useState<DiceSystem>(loadBeastDice);
  const pickBeastDice = (s: DiceSystem) => {
    setBeastDice(s);
    try {
      localStorage.setItem(BEAST_DICE_KEY, s);
    } catch {
      // Not saved; the pick still holds for this roll.
    }
  };

  const options: RollOptions = {
    type,
    attribute,
    second: second as RollOptions['second'],
    ability,
    specialization: spec,
    bloodSurge: surge,
    powerBonus: power && mods.powerBonus,
    desperation,
    glabro: form === 'glabro',
    crinos: form === 'crinos',
    otherModifier: Number.parseInt(other, 10) || 0,
    beastDice: mods.beastDice ? beastDice : undefined,
  };
  const dice = totalDice(c, options);
  const command = rollCommand(c, options);
  const bp = powerRating(c, 'BLOOD_POTENCY');
  const terms = rollTerms(c, options);
  const label =
    type === 'ability' && ability
      ? ability.name
      : [
          ATTRIBUTE_LABELS[attribute],
          type === 'attribute'
            ? ATTRIBUTE_LABELS[second as AttributeKey]
            : type === 'skill'
              ? SKILL_LABELS[second as SkillKey]
              : GENERAL_ABILITY_LABELS[second as GeneralAbilityKey],
        ]
          .filter(Boolean)
          .join(' + ');
  const toChat = () => {
    onRollToChat?.({ ...terms, difficulty: Number.parseInt(difficulty, 10) || 0, label });
    onClose();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const title =
    type === 'ability' && ability ? `Roll: ${ability.name}` : `Roll ${type === 'discipline' ? 'Discipline' : type === 'skill' ? 'Skill' : 'Attributes'}`;

  return (
    <Dialog title={title} onClose={onClose}>
      {type === 'ability' && ability ? (
        <p className="roll-formula">{rollParts(ability).join(' + ') || 'No dice pool'}</p>
      ) : (
        <div className="roll-picks">
          <label>
            <span>Attribute</span>
            <select value={attribute} onChange={(e) => setAttribute(e.target.value as AttributeKey)}>
              {attributes.map((k) => (
                <option key={k} value={k}>
                  {ATTRIBUTE_LABELS[k]} ({c.Attributes[k]})
                </option>
              ))}
            </select>
          </label>
          <span className="plus">+</span>
          <label>
            <span>{type === 'attribute' ? 'Attribute' : type === 'skill' ? 'Skill' : 'Discipline'}</span>
            <select value={second} onChange={(e) => setSecond(e.target.value)} disabled={secondOptions.length === 0}>
              {secondOptions.length === 0 && <option value="">None rated</option>}
              {secondOptions.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {mods.beastDice && (
        <label className="field beast-dice">
          <span>Dice</span>
          <select value={beastDice} onChange={(e) => pickBeastDice(e.target.value as DiceSystem)}>
            {BEAST_DICE.map((d) => (
              <option key={d.system} value={d.system}>
                {d.label}
              </option>
            ))}
          </select>
          {beastDice !== 'h5' && satietyDice(c) > 0 && (
            <span className="muted small">
              Satiety {resourceCount(c, 'SATIETY')}: +{satietyDice(c)} {beastDice === 'v5' ? 'Hunger' : 'Rage'} {satietyDice(c) === 1 ? 'die' : 'dice'}
            </span>
          )}
        </label>
      )}

      <div className="roll-mods">
        {mods.specialization && (
          <label className="check">
            <input type="checkbox" checked={spec} onChange={(e) => setSpec(e.target.checked)} /> Specialization (+1)
          </label>
        )}
        {mods.bloodSurge && (
          <label className="check">
            <input type="checkbox" checked={surge} onChange={(e) => setSurge(e.target.checked)} /> Blood Surge (+{surgeBonus(bp)})
          </label>
        )}
        {mods.powerBonus && (
          <label className="check">
            <input type="checkbox" checked={power} onChange={(e) => setPower(e.target.checked)} /> Power Bonus (+{powerBonus(bp)})
          </label>
        )}
        {mods.desperation && (
          <label className="check">
            <input type="checkbox" checked={desperation} onChange={(e) => setDesperation(e.target.checked)} /> Desperation (+
            {resourceCount(c, 'DESPERATION')})
          </label>
        )}
        {mods.glabro && (
          <label className="check">
            <input type="checkbox" checked={form === 'glabro'} onChange={(e) => setForm(e.target.checked ? 'glabro' : 'none')} /> Glabro (+2)
          </label>
        )}
        {mods.crinos && (
          <label className="check">
            <input type="checkbox" checked={form === 'crinos'} onChange={(e) => setForm(e.target.checked ? 'crinos' : 'none')} /> Crinos (+4)
          </label>
        )}
        <label className="other-mod">
          <span>Other modifiers</span>
          <input type="number" inputMode="numeric" value={other} placeholder="0" onChange={(e) => setOther(e.target.value)} />
        </label>
      </div>

      {onRollToChat ? (
        <div className="roll-result">
          <label className="other-mod">
            <span>Difficulty (optional)</span>
            <input type="number" inputMode="numeric" min={0} value={difficulty} placeholder="—" onChange={(e) => setDifficulty(e.target.value)} />
          </label>
          <div className="roll-total">
            {terms.regular} {DICE_SYSTEMS[terms.system].regular} {terms.regular === 1 ? 'die' : 'dice'}
            {terms.special > 0 && ` + ${terms.special} ${DICE_SYSTEMS[terms.system].special}`}
            <code className="roll-command">{command}</code>
          </div>
          <button type="button" className="btn primary" onClick={toChat}>
            Roll in chat
          </button>
        </div>
      ) : (
        <div className="roll-result">
          <div className="roll-total">
            {dice} dice{terms.special > 0 && ` (${terms.special} ${DICE_SYSTEMS[terms.system].special})`}
          </div>
          <code className="roll-command">{command}</code>
          <button type="button" className="btn primary" onClick={copy}>
            {copied ? 'Copied!' : 'Copy to clipboard'}
          </button>
        </div>
      )}
    </Dialog>
  );
}

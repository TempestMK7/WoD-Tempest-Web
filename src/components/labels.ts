import { ATTRIBUTE_LABELS, GENERAL_ABILITY_LABELS, POWER_LABELS, RESOURCE_LABELS, SKILL_LABELS } from '../data/rules';
import type { AttributeKey, BaseSpecificAbility, GeneralAbilityKey, PowerKey, ResourceKey, SkillKey } from '../data/types';

export function rollParts(a: BaseSpecificAbility): string[] {
  return [
    ...a.rolledPowers.map((k: PowerKey) => POWER_LABELS[k]),
    ...a.rolledGeneral.map((k: GeneralAbilityKey) => GENERAL_ABILITY_LABELS[k]),
    ...a.rolledAttributes.map((k: AttributeKey) => ATTRIBUTE_LABELS[k]),
    ...a.rolledSkills.map((k: SkillKey) => SKILL_LABELS[k]),
  ];
}

export function requirementText(a: BaseSpecificAbility): string {
  return [
    ...Object.entries(a.requiredPowers).map(([k, v]) => `${POWER_LABELS[k as PowerKey]} ${v}`),
    ...Object.entries(a.requiredGeneral).map(([k, v]) => `${GENERAL_ABILITY_LABELS[k as GeneralAbilityKey]} ${v}`),
  ].join(', ');
}

export function costText(a: BaseSpecificAbility): string {
  const parts: string[] = [];
  if (a.healthCost) parts.push(`${a.healthCost} Health`);
  if (a.willCost) parts.push(`${a.willCost} Will`);
  for (const [k, v] of Object.entries(a.resourceCosts)) parts.push(`${v} ${RESOURCE_LABELS[k as ResourceKey]}`);
  return parts.join(', ');
}

export function rollText(a: BaseSpecificAbility): string {
  let t = rollParts(a).join(' + ');
  if (a.difficulty) t += `, Difficulty ${a.difficulty}`;
  else if (a.opposed) t += ` vs. ${a.opposed}`;
  return t;
}

/** Case-insensitive search across everything shown for an ability (same fields as the Unity filter). */
export function abilityMatches(a: BaseSpecificAbility, filter: string): boolean {
  const f = filter.trim().toLowerCase();
  if (!f) return true;
  const hay = [
    a.header,
    a.name,
    a.description,
    ...Object.keys(a.requiredGeneral).map((k) => GENERAL_ABILITY_LABELS[k as GeneralAbilityKey]),
    ...rollParts(a),
  ];
  return hay.some((s) => s.toLowerCase().includes(f));
}

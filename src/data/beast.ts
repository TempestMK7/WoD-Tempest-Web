// Beast: The Primordial (Chronicles of Darkness), converted to this sheet's
// house rules. Families, Hungers, the Lair table and Atavisms follow the
// owner's BtP core rulebook; descriptions are short summaries written for
// this sheet, never the book's text. Keyed by the Lair rating, so any
// character with Lair can use them.
//
// Stat conversions from CoD: Presence → Charisma, Expression → Performance,
// Socialize → Etiquette, Empathy → Insight, Weaponry → Melee, Crafts → Craft,
// Computer → Technology. Supernatural Tolerance in a contested pool becomes an
// opposing pool of Resolve + Occult.

/** Beast Families (stored in MainClass, ids 10xx). */
export const FAMILIES = {
  ANAKIM: 'Anakim',
  ESHMAKI: 'Eshmaki',
  MAKARA: 'Makara',
  NAMTARU: 'Namtaru',
  UGALLU: 'Ugallu',
} as const;
export type FamilyKey = keyof typeof FAMILIES;

/** Beast Hungers (stored in SubClass, ids 10xx). */
export const HUNGERS = {
  TYRANT: 'Tyrant',
  COLLECTOR: 'Collector',
  NEMESIS: 'Nemesis',
  PREDATOR: 'Predator',
  RAVAGER: 'Ravager',
} as const;
export type HungerKey = keyof typeof HUNGERS;

export interface LairLevel {
  /** Most Chambers the Lair holds, the Heart included. */
  chambers: number;
  /** Lair Traits the Beast has. */
  traits: number;
  /** Different Lair Traits the Beast can call on in one scene outside the Lair. */
  traitsPerScene: number;
  /** Highest Attribute / Skill rating the Lair allows. */
  traitLimit: number;
}

/** Lair 1–10. */
export const LAIR_LEVELS: readonly LairLevel[] = [
  { chambers: 3, traits: 2, traitsPerScene: 1, traitLimit: 5 },
  { chambers: 3, traits: 3, traitsPerScene: 1, traitLimit: 5 },
  { chambers: 4, traits: 3, traitsPerScene: 2, traitLimit: 5 },
  { chambers: 4, traits: 4, traitsPerScene: 3, traitLimit: 5 },
  { chambers: 5, traits: 4, traitsPerScene: 3, traitLimit: 5 },
  { chambers: 5, traits: 5, traitsPerScene: 4, traitLimit: 6 },
  { chambers: 6, traits: 5, traitsPerScene: 4, traitLimit: 7 },
  { chambers: 6, traits: 6, traitsPerScene: 5, traitLimit: 8 },
  { chambers: 7, traits: 6, traitsPerScene: 5, traitLimit: 9 },
  { chambers: 7, traits: 7, traitsPerScene: 6, traitLimit: 10 },
];

/** The row for a Lair rating (clamped to 1–10), or null with no Lair. */
export function lairLevel(lair: number): LairLevel | null {
  if (lair <= 0) return null;
  return LAIR_LEVELS[Math.min(lair, LAIR_LEVELS.length) - 1];
}

/** How often Satiety drops by one when tracked by time. */
export function satietyInterval(lair: number): string {
  if (lair >= 10) return 'Every day';
  if (lair >= 7) return 'Every 48 hours';
  if (lair >= 4) return 'Every three days';
  return 'Weekly';
}

/** The Satiety Condition a Beast has at this Satiety. */
export function satietyCondition(satiety: number): string {
  if (satiety <= 0) return 'Ravenous';
  if (satiety <= 3) return 'Starving';
  if (satiety <= 6) return 'Sated';
  if (satiety <= 9) return 'Gorged';
  return 'Slumbering';
}

/** Atavisms use their low Satiety effect at Satiety 3 or less. */
export const LOW_SATIETY = 3;

export interface Atavism {
  key: string;
  name: string;
  family: FamilyKey;
  action: string;
  /** Rollable pools, "|"-separated (see pools.ts); "" when nothing is rolled. */
  pool: string;
  /** Always on (Satiety 4+). */
  normal: string;
  /** At Satiety 3 or less. */
  low: string;
  /** Spending 1 Satiety (or 1 Willpower in a place that resonates with the Lair, once per scene per Lair dot). */
  spend: string;
}

/** XP for an Atavism of the character's Family, and of any other Family (house scale: 10 in Family, 15 otherwise). */
export const ATAVISM_XP_IN_FAMILY = 10;
export const ATAVISM_XP_OUT_OF_FAMILY = 15;

const a = (key: string, name: string, family: FamilyKey, action: string, pool: string, normal: string, low: string, spend: string): Atavism => ({
  key,
  name,
  family,
  action,
  pool,
  normal,
  low,
  spend,
});

export const ATAVISMS: readonly Atavism[] = [
  a('ALIEN_ALLURE', 'Alien Allure', 'MAKARA', 'Reflexive', '',
    'Add Lair to Social rolls where looks or charm help (stacks with Striking Looks). You always start Social maneuvering with a good impression; after hurting someone, stay away a day and all is forgiven. Heroes are immune.',
    'Looks-based Social rolls are exceptional on 3 successes, and opening every Door without Hard Leverage leaves the target Charmed. A dramatic failure makes them hostile for the chapter, with a penalty equal to Lair against them.',
    'For the scene, people treat you as having Fame or Status equal to 10 − Satiety (max 5). Ignore penalties up to Lair when forcing Doors, and a failed attempt doesn\'t end the maneuvering.'),
  a('BASILISKS_TOUCH', "Basilisk's Touch", 'NAMTARU', 'Reflexive (with a touch attack)', 'Dexterity + Brawl',
    'Your touch inflicts the Drugged Tilt or the grave Poisoned Tilt (your choice). Outside combat the poison lasts Stamina turns at Toxicity 10 − Satiety.',
    'Add Lair to the Poisoned damage or the Drugged Defense and Speed penalties; outside combat, add Lair to the duration.',
    'The touch also inflicts Insensate or Stunned (your choice).'),
  a('CYCLOPEAN_STRENGTH', 'Cyclopean Strength', 'ANAKIM', 'Reflexive', 'Strength + Stamina',
    'Lift, shove or drag anything up to your Size × (Lair + 1). Add Lair as automatic successes on Strength + Stamina feats of strength.',
    'Anything you can lift you can throw or swing; improvised weapons get a bonus equal to the lower of Size or Durability, and Size doesn\'t shorten your throws.',
    'For the scene, add Lair as automatic successes on every Strength roll, not just feats of strength.'),
  a('DRAGONFIRE', 'Dragonfire', 'ESHMAKI', 'Reflexive', 'Dexterity + Athletics',
    'Breathe fire at a target in range 5/10/15: a thrown ranged attack (Dexterity + Athletics minus the target\'s Defense), lethal, with Lair as the weapon bonus. Flammables ignite. Fire, heat and smoke never harm or hinder you.',
    'Dragonfire can autofire like a flamethrower (short, medium and long bursts).',
    'Your next Dragonfire has double range, deals aggravated damage and ignores Durability up to Lair.'),
  a('EYE_OF_HEAVEN', 'Eye of Heaven', 'UGALLU', 'Instant', '',
    'Each turn you study a target, learn one: Virtue and Vice, Aspirations, current negative Conditions or Tilts, supernatural weaknesses, wound penalties, or any supernatural destiny.',
    'After using the normal effect on a target this scene, your first attack on them counts as a surprise attack (a Clash of Wills against powers that prevent surprise).',
    'Name the target\'s foretold doom to make one attack against them a rote action.'),
  a('FROM_THE_SHADOWS', 'From the Shadows', 'ESHMAKI', 'Instant', '',
    'While still or in a crowd of 10+, rolls to notice you automatically fail, even while watched, and cameras miss you. No protection from magical senses.',
    'Rote quality on Stealth and other rolls to stalk prey, and you win initiative on the first turn (if the target can also go first, compare initiative normally).',
    'Invisible for the scene even while moving; attacking reveals you until your next turn. Supernatural senses need a Clash of Wills. +3 to Stealth against noise, though sensors that don\'t use sight still catch you.'),
  a('HEART_OF_THE_OCEAN', 'Heart of the Ocean', 'MAKARA', 'Reflexive (instant to spend)', '',
    'Amphibious: double Speed swimming, see through dark and murky water, add Lair to physical actions underwater, breathe water (an instant action to switch), immune to depth cold and pressure.',
    'Sense the distance and direction of everything nearby that could feed your Hunger, even unseen things; hiding one with a power needs a Clash of Wills.',
    'Corrosion blights a large building\'s worth of area for 2 × Lair hours: big structures take 1 Structure every 30 minutes, small items 1 per minute, ignoring Durability. Living things are unharmed.'),
  a('INFESTATION', 'Infestation', 'NAMTARU', 'Reflexive', '',
    'Loosen into a mass of insects to squirm through any gap a foot wide, without needing to breathe, at half Speed and with no Defense in tight spaces.',
    'Squirm at full Speed. Firearms and piercing weapons deal bashing to you (not other bludgeoning). Give up Defense for a turn to deal Lair lethal to anyone who strikes you.',
    'Become a swarm of radius 2 yards per Lair, shrinking with damage; condense to deal Lair lethal per turn to one target. Double Speed through any opening, in three dimensions, and use powers that need no human body.'),
  a('LIMB_FROM_LIMB', 'Limb From Limb', 'ESHMAKI', 'Reflexive', '',
    'Any single attack dealing more damage than the target\'s Stamina can add Arm or Leg Wrack; killing blows gore or behead.',
    'Unarmed attacks deal lethal damage with Lair as the weapon bonus.',
    'Your next attack deals aggravated damage.'),
  a('LOOMING_PRESENCE', 'Looming Presence', 'ANAKIM', 'Reflexive', 'Charisma + Intimidation vs Resolve + Composure',
    'Your effective Size rises by Lair (with matching Health). Rote quality on Intimidation, and Hard Leverage opens one extra Door.',
    'Smaller attackers take half Lair (round up) as a penalty to hit you. After a successful attack, roll Charisma + Intimidation (rote) vs Resolve + Composure to inflict Beaten Down.',
    'The Size bonus doubles (Lair × 2), and your Speed uses 15 instead of 5.'),
  a('MIMIRS_WISDOM', "Mimir's Wisdom", 'ANAKIM', 'Reflexive', '',
    'Free Eidetic Memory; mundane lies and tampering never fool you, and you know when powers touch your mind. Once per chapter, ask the Storyteller an impersonal question about the problem at hand.',
    'Rote quality on Mental Skill rolls that serve your Hunger, untrained Mental penalty is only −1, and touching someone reveals one damning fact (or Leveraged). The Storyteller may answer questions misleadingly.',
    'Gain Intelligence + Lair temporary Mental Skill or Library dots for 24 hours, within your Lair\'s Skill limit.'),
  a('MONSTER_FROM_THE_DEEP', 'Monster from the Deep', 'MAKARA', 'Reflexive', '',
    'Opponents\' Defense against you drops by half Lair (round up). Give up your Defense to inflict Stunned or Knocked Down.',
    'Unarmed attacks deal 2 lethal. An all-out attack hurls the target Lair yards with Knocked Down (and possible falling or impact damage).',
    'One Brawl attack hits everyone within 2 × Lair yards (allies you see are spared), lethal with Lair as the weapon bonus; Defense doesn\'t apply, armor does. Grappling them takes 1 Satiety per turn.'),
  a('NEEDS_MUST', 'Needs Must', 'UGALLU', 'Reflexive', 'Wits + Survival',
    'Add Lair to Perception (including surprise) and ignore Lair worth of distance penalties. Sense any nearby potential meal (no magic disguises pierced).',
    'Mark one visible target that could feed you: track it anywhere, auto-succeed uncontested rolls to find it, rote on contested ones, Clash of Wills against supernatural concealment. Lose the mark at Satiety 4+; regain it with Wits + Survival when hungry again.',
    'Mark anyone or anything (extra marks don\'t count against the one), and once a day borrow a marked creature\'s senses for Lair minutes.'),
  a('RELENTLESS_HUNTER', 'Relentless Hunter', 'ESHMAKI', 'Reflexive', 'Stamina + Resolve',
    'Heal 1 bashing per turn, 1 lethal per half hour, 1 aggravated per three days. Add Lair to Stamina + Resolve against poison, and stay awake 10 − Satiety days.',
    'At the end of a scene where you were hurt, downgrade 2 × Lair damage. No need to eat, drink or sleep while chasing Satiety.',
    'Heal all bashing and lethal, or Lair aggravated. For the scene you can\'t be stunned or incapacitated and ignore wound penalties; only aggravated in your last box kills you.'),
  a('SHADOWED_SOUL', 'Shadowed Soul', 'NAMTARU', 'Reflexive', '',
    'See in any darkness, immune to Blinded. Merge into a shadow your size: invisible, intangible and unharmed by physical attacks until you leave, light hits you or you take damage. Supernatural senses need a Clash of Wills.',
    'While merged, extend your senses through connected darkness to any one spot (switch reflexively).',
    'For the scene, step from one shadow into any other in sight, physical or as a shadow.'),
  a('SIRENS_TREACHEROUS_SONG', "Siren's Treacherous Song", 'MAKARA', 'Reflexive (instant to spend)', 'Manipulation + Persuasion vs Resolve + Occult|Charisma + Performance vs Stamina',
    'Mimic any voice or sound, carrying far over water and fog. Add Lair to Social rolls with speech or song (Animal Ken too), and you always count as tempting a Vice in Social maneuvering.',
    'Sing (Manipulation + Persuasion vs Resolve + Occult): listeners who fail follow the sound, and take Lair as a penalty to notice danger; resisters are immune for the chapter.',
    'For the scene, each shriek is an instant attack on everyone in earshot but your brood: Charisma + Performance minus the highest Stamina among them, 1 lethal per success with Lair as the weapon bonus, ignoring armor. Victims are Deafened; glass shatters.'),
  a('STORM_LASHED', 'Storm-Lashed', 'UGALLU', 'Instant', 'Dexterity + Athletics|Wits + Occult',
    'Weather and lightning can\'t hurt or hinder you. Blast wind out to 5 yards per Lair: clear or steer smoke and gas, knock someone down and back, blind those in front for Lair turns, or wall off thrown weapons and arrows. Targeted uses roll Dexterity + Athletics minus Defense.',
    'Storms gather around you. In a storm, call lightning: Wits + Occult minus Defense, lethal, with Lair as the weapon bonus.',
    'Summon a storm for Lair hours, an Extreme Environment up to 10 − Satiety (max 4), centered on you and moving as you direct.'),
  a('TITANIC_BLOW', 'Titanic Blow', 'ANAKIM', 'Instant', 'Strength + Brawl',
    'Your blows ignore Stamina + Lair object Durability. Hitting a moving vehicle or object takes Strength + Brawl.',
    'Ignore all object Durability, and any damage stops a moving object up to twice your Size dead (its passengers keep going).',
    'Slam the ground: structures within 10 yards per Lair take Strength + Lair Structure damage, and anyone who fails Dexterity + Athletics − Lair is Knocked Down and takes 1 bashing.'),
  a('UNBREAKABLE', 'Unbreakable', 'NAMTARU', 'Persistent (reflexive to spend)', '',
    'Armor 3/2 at all times (stacks with other armor and Iron Skin), and your bones can\'t break: immune to Arm and Leg Wrack.',
    'Armor rises to 4/3, and a lethal attack your armor reduces to nothing deals no bashing either.',
    'For the scene, firearms and weapons deal only bashing, unarmed and other bashing attacks do nothing, and your armor works against aggravated damage.'),
  a('WINGS_OF_THE_RAPTOR', 'Wings of the Raptor', 'UGALLU', 'Persistent (instant when hungry, reflexive to spend)', 'Stamina + Athletics|Dexterity + Athletics|Strength + Brawl',
    'Triple jumping distance, glide a quarter mile per Lair at double Speed, swoop upward with Dexterity + Athletics, and dive-bomb with Strength + Brawl minus Defense (+1 weapon bonus per 10 feet dropped).',
    'Run up any surface for a turn at sprinting speed, then leap and glide.',
    'Roll Stamina + Athletics and fly for Lair + successes turns at Speed × (Lair + 1); spend again to keep flying.'),
];

const atavismByKey = new Map(ATAVISMS.map((x) => [x.key, x]));

export function getAtavism(key: string): Atavism | undefined {
  return atavismByKey.get(key);
}

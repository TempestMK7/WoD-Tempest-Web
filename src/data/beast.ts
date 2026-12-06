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

const a = (key: string, name: string, family: FamilyKey, pool: string, normal: string, low: string, spend: string): Atavism => ({
  key,
  name,
  family,
  pool,
  normal,
  low,
  spend,
});

export const ATAVISMS: readonly Atavism[] = [
  a('ALIEN_ALLURE', 'Alien Allure', 'MAKARA', '',
    'You can add Lair to Social rolls where looks or charm help (stacks with Striking Looks).  You always start Social maneuvering with a good impression; after hurting someone, stay away a day and all is forgiven.',
    'You can add double your Lair to Social rolls, and all successful rolls count as messy criticals.  Anyone you make a successful social roll against gains the Charmed Condition for the rest of the chapter.  All failed social rolls leave the targets hostile towards you for the rest of the chapter.',
    'For the rest of the scene, people treat you as having the Fame or Status merits equal to 10 − Satiety (max 5).  You can ignore penalties that would increase the difficulty of any Social check, and failed Social rolls do not incur further penalties.'),
  a('BASILISKS_TOUCH', "Basilisk's Touch", 'NAMTARU', 'Dexterity + Brawl',
    'Your touch inflicts the Drugged or the Poisoned condition (your choice).  Drugged conditions inflicted in this way cause the target to take a penalty of Satiety - 10 to all Physical and Mental checks.  Poison conditions inflicted in this way cause the target to take 10 - Satiety superficial damage per turn.  Both conditions last for a number of turns equal to your Stamina.',
    'You can add Lair to the duration of the conditions inflicted.',
    'The touch also inflicts Insensate or Stunned (your choice).'),
  a('CYCLOPEAN_STRENGTH', 'Cyclopean Strength', 'ANAKIM', '',
    'You can add Lair as automatic successes on Strength or Stamina based feats of strength.',
    'Anything you can lift you can throw or swing, and Size doesn\'t shorten your throws.  Your attacks with improvised weapons gain a damage rating equal to your Lair.',
    'For the scene, you can add Lair as automatic successes on every Strength roll, not just feats of strength.'),
  a('DRAGONFIRE', 'Dragonfire', 'ESHMAKI', 'Composure + Firearms',
    'You breathe fire in a jet at a range of 5 feet.  Roll Composure + Firearms, dealing lethal damage with a damage rating of 0.  Flammables ignite.  Fire, heat and smoke never harm or hinder you.',
    'Dragonfire now fires in a cone at a range of 10 feet and can damage multiple targets that are close together.',
    'Increase the range of Dragonfire by 5 feet for one turn and add Lair as damage rating.  Dragonfire can now melt metal objects that are not fireproof.'),
  a('EYE_OF_HEAVEN', 'Eye of Heaven', 'UGALLU', '',
    'Each turn you study a target, learn one of the following: Virtue and Vice, Aspirations, current negative Conditions or Tilts, supernatural weaknesses, wound penalties, or any supernatural destiny.  The Storyteller decides what to reveal each turn.',
    'After using the normal effect on a target this scene, your first attack on them counts as a surprise attack.',
    'Name the target\'s foretold doom to add Lair to your damage rating for 1 attack.'),
  a('FROM_THE_SHADOWS', 'From the Shadows', 'ESHMAKI', '',
    'While remaining still or in a crowd of at least 10 people, rolls to notice you automatically fail, even while watched.  Cameras miss you.',
    'You can add your Lair to Stealth and other rolls to stalk prey.',
    'For the rest of the scene, you become Invisible even while moving; attacking reveals you until your next turn.  Only creatures with supernatural senses can detect you.'),
  a('HEART_OF_THE_OCEAN', 'Heart of the Ocean', 'MAKARA', 'Charisma + Occult vs. Intelligence + Craft',
    'You are amphibious.  You can move as quickly through water as you can on land, see through dark and murky water, add Lair to physical actions underwater, breathe water (an instant action to switch), and are immune to depth cold and pressure.',
    'You can sense the distance and direction of everything nearby that could feed your Hunger, even unseen things.',
    'You cause a corrosive blight, affecting a large building\'s worth of area for 2 × Lair hours.  Structures visibly decay and are weakened every 30 minutes, and small non-supernatural items become unusable after spending 10 minutes in the area.  You can roll Charisma + Occult vs. Intelligence + Craft to decay supernatural items as well.  Living things are unharmed.'),
  a('INFESTATION', 'Infestation', 'NAMTARU', 'Dexterity + Brawl',
    'You loosen into a mass of insects to squirm through any gap a foot wide, without needing to breathe, at half Speed in tight spaces.',
    'Squirm at full Speed.  While you are a mass of insects, firearms and piercing weapons deal no damage to you.  Instead of making a dodge roll, you may roll Dexterity + Brawl to counterattack your opponent as a surprise attack.',
    'You become a swarm of radius 2 yards per Lair, shrinking with damage.  You can condense to deal Lair aggravated damage per turn to one target.  You move at double Speed in three dimensions, you can fit through any opening, and you can use powers that need no human body.'),
  a('LIMB_FROM_LIMB', 'Limb From Limb', 'ESHMAKI', '',
    'Any single attack dealing more damage than the target\'s Stamina can add Arm or Leg Wrack; killing blows gore or behead.',
    'Your unarmed attacks deal aggravated damage with Lair as the weapon bonus.',
    'Your next attack deals aggravated damage.'),
  a('LOOMING_PRESENCE', 'Looming Presence', 'ANAKIM', 'Charisma + Intimidation vs Resolve + Composure',
    'You can increase your size substantially, adding your Lair to your rolls to Intimidate or avoid damage.',
    'After a successful attack, you can roll Charisma + Intimidation vs Resolve + Composure to inflict Beaten Down.',
    'For the rest of the scene, your movement speed is substantially increased while enlarged.'),
  a('MIMIRS_WISDOM', "Mimir's Wisdom", 'ANAKIM', '',
    'You have the effects of the Eidetic Memory merit.  Mundane lies and tampering never fool you, and you know when powers touch your mind.  Once per chapter, you can ask the Storyteller an impersonal question about the problem at hand.',
    'You can add your Lair to Mental Skill rolls that serve your Hunger, and touching someone reveals one damning fact (or Leveraged). The Storyteller may answer questions misleadingly.',
    'You gain Intelligence + Lair temporary Mental Skill or Library dots for 24 hours, within your normal Skill limit.'),
  a('MONSTER_FROM_THE_DEEP', 'Monster from the Deep', 'MAKARA', 'Strength + Brawl',
    'You can add your Lair to dodge rolls.  You can give up your dodge roll to inflict Stunned or Knocked Down on your attacker as a surprise attack.',
    'Your unarmed attacks deal aggravated damage with a damage rating equal to your Lair.  When you successfully attack an opponent with Brawl, you can hurl them backwards up to 5 yards per Lair.',
    'You make a Strength + Brawl attack to hit everyone within 2 × Lair yards (allies you see are spared), dealing aggravated damage with your Lair as the damage rating.  Opponents may not dodge this without supernatural speed, and all opponents affected may be Grappled, costing 1 Satiety per turn to maintain.'),
  a('NEEDS_MUST', 'Needs Must', 'UGALLU', 'Wits + Awareness + Lair vs. Dexterity + Stealth',
    'You can add your Lair to your Perception rolls.  If you would be affected by a surprise attack, you may make a Wits + Awareness + Lair vs. Dexterity + Stealth roll to treat it as a normal attack.  You can sense any nearby potential meal that is not supernaturally hidden.',
    'You mark one visible target that could feed you to track it anywhere.  If the target becomes supernaturally hidden, roll Wits + Awareness + Lair vs. Dexterity + Stealth to continue tracking them.',
    'You can mark anyone or anything (extra marks don\'t count against the one).  Once per day, you can borrow a marked creature\'s senses for Lair minutes.'),
  a('RELENTLESS_HUNTER', 'Relentless Hunter', 'ESHMAKI', 'Stamina + Resolve',
    'You always heal 1 superficial damage per turn and 1 aggravated damage per 3 days.  You can add your Lair to Stamina + Resolve rolls against poison, and you can stay awake 10 − Satiety days.',
    'At the end of a scene where you were hurt, downgrade 2 × Lair aggravated damage to superficial damage.  You do not need to eat, drink or sleep while chasing Satiety.',
    'You heal aggravated damage equal to your Lair and all superficial damage.  For the scene, you can\'t be stunned or incapacitated and ignore wound penalties.'),
  a('SHADOWED_SOUL', 'Shadowed Soul', 'NAMTARU', '',
    'You can see in any darkness and cannot be Blinded.  Merge into a shadow your size, becoming invisible, intangible, and immune to physical attacks.  This lasts until you leave, light hits you, or you take damage.',
    'While merged with darkness, you can extend your senses through connected darkness to any one spot.',
    'For the rest of the scene, you can step from one shadow into any other in sight, physical or as a shadow.'),
  a('SIRENS_TREACHEROUS_SONG', "Siren's Treacherous Song", 'MAKARA', 'Manipulation + Persuasion vs. Resolve + Occult|Charisma + Performance vs. Stamina + Occult',
    'You can mimic any voice or sound, carrying far over water and fog.  You can add your Lair to Social rolls with speech or song (Animal Ken too), and you always count as tempting a Vice in Social maneuvering.',
    'Roll Manipulation + Persuasion vs. Resolve + Occult to sing, causing listeners who fail follow the sound and take Lair as a penalty to notice danger.',
    'For the scene, you can shriek as an attack on everyone in earshot (ignoring your allies if you wish).  Roll Charisma + Performance vs. Stamina + Occult, dealing aggravated damage with your Lair as the weapon bonus.  Victims are Deafened, and glass shatters.'),
  a('STORM_LASHED', 'Storm-Lashed', 'UGALLU', 'Dexterity + Athletics vs. Dexterity + Athletics|Wits + Occult vs. Dexterity + Athletics',
    'Weather and lightning can\'t hurt or hinder you.  You can blast wind out to 5 yards per Lair, clearing or steering smoke and gas, knocking someone down and back, blinding those in front for Lair turns, or walling off thrown weapons and arrows.  Roll Dexterity + Athletics vs. Dexterity + Athletics when affecting enemies with this ability.',
    'Storms gather around you.  In a storm, you can call lightning by rolling Wits + Occult vs. Dexterity + Athletics to deal aggravated damage with your Lair as the damage rating.',
    'You summon a storm for Lair hours, creating an Extreme Environment with an intensity up to 10 − Satiety (max 4), centered on you and moving as you direct.'),
  a('TITANIC_BLOW', 'Titanic Blow', 'ANAKIM', 'Strength + Brawl vs. Dexterity + Athletics',
    'Your brawl attacks can smash most things, including cars and locked doors.',
    'Any damage you deal to a moving object causes it to stop (its passengers keep going).',
    'You slam the ground, causing structures within 10 yards per Lair to take Strength + Lair Structure damage.  Roll Strength + Brawl vs. Dexterity + Athletics to cause enemies to fall down, taking 1 superficial damage.'),
  a('UNBREAKABLE', 'Unbreakable', 'NAMTARU', '',
    'You can add 2 to all rolls to avoid damage.  Your bones can\'t break.',
    'Also add your Lair to all rolls to avoid damage.',
    'For the rest of the scene, firearms and weapons deal only superficial damage to you, and attacks that would normally deal superficial damage do not affect you.'),
  a('WINGS_OF_THE_RAPTOR', 'Wings of the Raptor', 'UGALLU', 'Stamina + Athletics|Dexterity + Athletics|Strength + Brawl vs. Dexterity + Athletics',
    'You can jump 3 yards per Lair.  You can glide a quarter mile per Lair at high Speed, swoop upward with Dexterity + Athletics, and dive-bomb with Strength + Brawl vs. Dexterity + Athletics, increasing damage rating by 1 per 10 feet you drop during the attack.',
    'You can run up any surface for a turn at sprinting speed, then leap and glide.',
    'Make a Stamina + Athletics roll and fly for Lair + successes turns at Speed × (Lair + 1).  You can spend Satiety again to keep flying.'),
];

const atavismByKey = new Map(ATAVISMS.map((x) => [x.key, x]));

export function getAtavism(key: string): Atavism | undefined {
  return atavismByKey.get(key);
}

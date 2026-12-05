// Werewolf Gifts and Rites (house rules, starting from Werewolf: The Apocalypse 5th
// edition). Names and mechanics follow the core book; descriptions are short
// summaries written for this sheet, not the book's text.
//
// Gifts are keyed by Renown (Glory, Honor, Wisdom), not by creature type, so any
// character with Renown can learn them. Native Gifts are open to everyone; the
// others need the matching auspice or tribe. Every Gift needs a Total Renown
// (Glory + Honor + Wisdom); a Gift on several lists uses the lowest.
//
// Pools are written as they read, e.g. "Charisma + Honor vs Composure + Resolve".
// "Renown" means the character's highest Renown. Several pools are separated by "|".

export const RENOWN = ['GLORY', 'HONOR', 'WISDOM'] as const;
export type RenownKey = (typeof RENOWN)[number];

export const AUSPICES = {
  RAGABASH: 'Ragabash',
  THEURGE: 'Theurge',
  PHILODOX: 'Philodox',
  GALLIARD: 'Galliard',
  AHROUN: 'Ahroun',
} as const;
export type AuspiceKey = keyof typeof AUSPICES;

export const TRIBES = {
  BLACK_FURIES: 'Black Furies',
  BONE_GNAWERS: 'Bone Gnawers',
  CHILDREN_OF_GAIA: 'Children of Gaia',
  GALESTALKERS: 'Galestalkers',
  GHOST_COUNCIL: 'Ghost Council',
  GLASS_WALKERS: 'Glass Walkers',
  HART_WARDENS: 'Hart Wardens',
  RED_TALONS: 'Red Talons',
  SHADOW_LORDS: 'Shadow Lords',
  SILENT_STRIDERS: 'Silent Striders',
  SILVER_FANGS: 'Silver Fangs',
} as const;
export type TribeKey = keyof typeof TRIBES;

export type GiftGroup = 'NATIVE' | AuspiceKey | TribeKey;

export function giftGroupLabel(g: GiftGroup): string {
  if (g === 'NATIVE') return 'Native';
  return (AUSPICES as Record<string, string>)[g] ?? (TRIBES as Record<string, string>)[g] ?? g;
}

export interface Gift {
  key: string;
  name: string;
  renown: RenownKey;
  cost: string;
  action: string;
  /** "" when nothing is rolled. */
  pool: string;
  duration: string;
  description: string;
  /**
   * song: only one Song per pack per scene. claw: only one claw Gift active at a time.
   * wyrm: a Gift of the Wyrm (from Wyrmtide), for corrupted Garou.
   */
  tag?: 'song' | 'claw' | 'wyrm';
}

export interface Rite {
  key: string;
  name: string;
  /** "" when nothing is rolled. */
  pool: string;
  social: boolean;
  description: string;
}

const g = (
  key: string,
  name: string,
  renown: RenownKey,
  cost: string,
  action: string,
  pool: string,
  duration: string,
  description: string,
  tag?: Gift['tag'],
): Gift => ({ key, name, renown, cost, action, pool, duration, description, ...(tag ? { tag } : {}) });

export const GIFTS: Gift[] = [
  // ---- Native ----
  g('CATFEET', 'Catfeet', 'HONOR', '1 Willpower', 'Free', 'Wits + Survival', 'One scene',
    'Never lose your balance on any surface that holds your weight, and take no falling damage from up to 10 × Honor meters. If caught off guard, activate it reflexively with Wits + Survival (Difficulty 3). Any form.'),
  g('EYES_OF_THE_OWL', 'Eyes of the Owl', 'WISDOM', '1 Willpower', 'Free', '', 'One scene',
    'See in natural darkness with no penalty. Against supernatural darkness, add Wisdom to any roll to resist it.'),
  g('HARES_LEAP', "Hare's Leap", 'GLORY', '1 Rage Check', 'Full', 'Strength + Glory', '--',
    'Leap 3 meters across or 2 meters up for each success.'),
  g('PENUMBRAL_SENSES', 'Penumbral Senses', 'WISDOM', '1 Willpower', 'Free', 'Intelligence + Wisdom', 'One scene',
    'Roll against the local Gauntlet (usually 2-5) to perceive and deal with both the physical world and the Umbra at once. Some spirits notice you looking.'),
  g('RAGING_STRIKE', 'Raging Strike', 'GLORY', '1 Rage Check', 'Free', '', 'One attack',
    'Add Glory in bonus dice to one Brawl attack.'),
  g('STAREDOWN', 'Staredown', 'HONOR', '1 Rage Check', 'Full', 'Charisma + Honor vs Composure + Resolve', 'One scene',
    'Lock eyes with a human or animal within 2 meters and make them back down and get out of your way. Mundane targets always yield; supernatural or Garou-aware targets resist. Once per target per scene, not in a physical fight. Any form.'),
  g('SHARPENED_SENSES', 'Sharpened Senses', 'WISDOM', '1 Willpower', 'Free', '', 'One scene',
    'Senses sharpen to the best of wolf and human. Awareness Difficulties drop by Wisdom (minimum 2). Any form.'),
  g('SPIRIT_OF_THE_FRAY', 'Spirit of the Fray', 'GLORY', '1 Rage Check per extra opponent', 'Free', '', 'One attack',
    'One attack roll hits up to Glory extra opponents in reach, with no split penalty. Bonuses apply to every target.'),
  g('THWARTING_THE_ARROW', 'Thwarting the Arrow', 'HONOR', '1 Willpower', 'Minor', '', 'One scene',
    'Add Honor in bonus dice to avoid projectiles. Crinos only.'),
  g('BODY_SHIFT', 'Body Shift', 'GLORY', '1 Rage Check', 'Minor', 'Stamina + Glory', 'One scene',
    'At Difficulty 2, move one dot between Physical Attributes per point of margin (0-5 limits). The Storyteller may also allow squeezing through tight spaces.'),
  g('JAM_TECHNOLOGY', 'Jam Technology', 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor', 'One scene',
    'Devices within 20 meters stop working if their Difficulty is at or below your successes: computers 2, electronics 3, engines 4, firearms and explosives 5, purely mechanical 6+. It can hit more than intended.'),
  g('TONGUE_OF_THE_BEASTS', 'Tongue of the Beasts', 'WISDOM', '1 Willpower', 'Full', 'Manipulation + Wisdom | Charisma + Wisdom', 'One scene',
    'Talk with animals. Manipulation + Wisdom coaxes out information, Charisma + Wisdom asks a favor; Difficulty 2-5 by how strange the animal and how big the ask.'),
  // Native Gifts from the supplements (The Moonlit Path, Shattered Nation, Wyrmtide).
  g('AN_EXCHANGE_WITH_LUNA', 'An Exchange with Luna', 'HONOR', 'Free', 'Free', '', '--',
    'Give your Rage up to the moon to hold for you. Later, under a visible moon, roll Resolve + Honor (Difficulty 3) to take all of it back. Any form.'),
  g('THE_HOWL_CARRIES', 'The Howl Carries', 'WISDOM', '1 Willpower (+1 Rage Check to keep it in the bawn)', 'Free', '', 'Until dusk or dawn',
    "Ordinary wolves pick up your howled message and pass it on far beyond normal range. Garou and some spirits can tell the howl is unnatural; humans can't. A Rage Check keeps it inside your caern's bawn."),
  g('RESIST_TOXIN', 'Resist Toxin', 'HONOR', 'Free / 1 Rage Check', 'Free', 'Stamina + Honor', '--',
    'Shrug off poisons, diseases, drugs and similar. Roll Stamina + Honor to resist even when no test would normally be allowed. To shake off recreational drugs, make a Rage Check and roll at Difficulty 2. Any form.'),
  g('SHREDDING_SKIN', 'Shredding Skin', 'HONOR', 'Free', 'Free', '', '--',
    "Pay for a change of form with your own Health instead of Rage. The pain doesn't give you Rage.", 'wyrm'),
  g('BESTIAL_REGRESSION', 'Bestial Regression', 'WISDOM', '1 Rage Check', 'Full', 'Resolve + Wisdom vs Composure + Resolve', 'One scene',
    'Someone you touch can only grunt and growl, unable to speak, write or sign. Humans explain it away through the Delirium; supernatural beings can spend Willpower to break free but take a penalty to Social rolls for the rest of the scene. Any form.'),
  g('BITE_OF_THE_LYCAN', 'Bite of the Lycan', 'GLORY', '1 Rage Check', 'Free', 'Manipulation + Glory vs Composure + Resolve', 'One night per point of margin',
    'A human you bite grows more violent each night, giving in completely from the third night on.', 'wyrm'),
  g('GNAW', 'Gnaw', 'GLORY', '1 Rage Check', 'Full', '', 'One scene',
    'Bonus dice to chew through any physical barrier or restraint. Crinos, hispo or lupus.'),
  g('URBAN_HUNTER', 'Urban Hunter', 'WISDOM', '1 Willpower', 'Minor', '', 'One scene',
    'Bonus dice to hunt a chosen quarry through a city.', 'wyrm'),

  // ---- Ragabash ----
  g('BLISSFUL_IGNORANCE', 'Blissful Ignorance', 'WISDOM', '1 Willpower', 'Minor', '', 'One scene',
    'While still and silent you are nearly invisible to people, cameras and most spirits: spotting you is Difficulty 2 + Wisdom. Moving ends it; ambushes follow the usual rules.'),
  g('CROWS_LAUGHTER', "Crow's Laughter", 'HONOR', '1 Rage Check', 'Full', 'Manipulation + Honor vs Composure + Insight', 'One scene or until resisted',
    'Mocking laughter deals Superficial Willpower damage to someone who can see and hear you, and they must turn their attention and attacks on you unless they spend Willpower. Homid too.'),
  g('GREMLINS', 'Gremlins', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory', 'One scene or permanent',
    'Break a device you can see within 5 meters (Difficulty by complexity, as Jam Technology). A win disables it for the scene; a critical wrecks it for good. Lupus too.'),
  g('SPIDERS_SONG', "Spider's Song", 'WISDOM', '1 Willpower', 'Full', 'Resolve + Wisdom', 'One scene',
    'Eavesdrop on a phone or radio conversation you know is happening: touch the wire, or see the phone. One success gets scraps, five or a critical gets every word. Encryption raises the Difficulty. Homid too.'),
  g('BLUR_OF_THE_MILKY_EYE', 'Blur of the Milky Eye', 'WISDOM', '1 Rage Check', 'Minor', '', 'One scene',
    'Your outline blurs: add Wisdom to Stealth and to defending against physical attacks until you attack or talk to someone.'),
  g('OPEN_SEAL', 'Open Seal', 'HONOR', '1 Rage Check', 'Full', 'Manipulation + Honor', '--',
    'Mechanical locks and bars open on their own. Electronic or magical locks need a roll (2 for an ordinary keypad, up to 5 or more). Homid too.'),
  g('PULSE_OF_THE_PREY', 'Pulse of the Prey', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', 'One session',
    'Track someone whose name and face you know. Ordinary people are found without a roll; those hiding or supernatural resist with Intelligence + Streetwise or Survival. More margin finds them faster. Lupus too.'),
  g('SCENT_OF_RUNNING_WATER', 'Scent of Running Water', 'WISDOM', 'Free / 1 Willpower', 'Minor', '', 'One scene',
    'Leave no trail or trace, and add Wisdom against supernatural tracking. Spend Willpower to cover the whole pack. Lupus too.'),
  g('LUNAS_BLESSING', "Luna's Blessing", 'WISDOM', '1 Rage Check + 1 Willpower', 'Full', '', 'One night',
    'While you can see the moon, silver damage up to your Wisdom (per source) counts as Superficial.'),
  g('THIEVING_TALONS_OF_THE_MAGPIE', 'Thieving Talons of the Magpie', 'HONOR', '1 Willpower', 'Full', 'Intelligence + Honor', 'One turn per Willpower spent',
    'Steal a learned power you have seen someone use (a Gift, a Discipline...) by beating its rating. You use it as your own, with Honor for traits you lack; pay a Willpower each turn to keep it.'),
  g('THE_THOUSAND_FORMS', 'The Thousand Forms', 'GLORY', '1 or more Rage Checks', 'Minor', 'Dexterity + Glory', 'One scene',
    'Become any ordinary animal from chicken to grizzly. Odd shapes raise the Difficulty; on a failure, another Rage Check adds to the roll. You keep your Mental Attributes. Any form.'),
  g('WHELP_BODY', 'Whelp Body', 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor vs Stamina + Occult', 'One story',
    'Wither someone within 5 meters: each point of margin removes a Physical Attribute dot for the story. Using it on Garou is a grave insult.'),

  // ---- Theurge ----
  g('ENSNARE_SPIRIT', 'Ensnare Spirit', 'HONOR', '1 Willpower', 'Full', 'Wits + Honor vs Power', 'One scene',
    'Pin a non-hostile spirit in place. It takes a two-dice penalty to resist you, your bargaining or Command Spirit, and must beat you to leave. Harming it ends the Gift.'),
  g('MOTHERS_TOUCH', "Mother's Touch", 'GLORY', '1 Willpower', 'Full', 'Intelligence + Glory', '--',
    'Heal another living creature one Superficial damage per success; if successes beat their Rage, one Aggravated instead. Not yourself, spirits or the undead. Any form.'),
  g('SHADOW_SENSE', 'Shadow Sense', 'WISDOM', '1 Willpower', 'Free', 'Wits + Wisdom', 'One turn',
    'Sense whether anything supernatural is nearby (Difficulty 2, raised by concealment powers), without its location or identity.'),
  g('SIGHT_FROM_BEYOND', 'Sight from Beyond', 'WISDOM', '1 Willpower or free', 'Full or free', 'Intelligence + Wisdom', '--',
    'Dreamlike visions of the Umbra, past or future arrive when the Storyteller chooses. Once per scene, spend Willpower to seek one; successes set how clear it is.'),
  g('BANISH_SPIRIT', 'Banish Spirit', 'GLORY', '1 Rage', 'Full', 'Resolve + Glory vs Power', 'One scene',
    'Drive a possessing spirit out of a person or object and back into the Umbra; it usually cannot possess again this scene. A hostile one may deal its Power minus your margin as Aggravated damage on the way out. In the Umbra it makes the spirit flee.'),
  g('GRASP_FROM_BEYOND', 'Grasp from Beyond', 'WISDOM', '1-3 Willpower', 'Free', 'Resolve + Wisdom', '--',
    'Carry a physical object into or out of the Umbra without Dedicating it, rolling against the Gauntlet. 1 Willpower for a book, 3 for a car.'),
  g('MINDSPEAK', 'Mindspeak', 'WISDOM', '1 Willpower', 'Full', 'Resolve + Wisdom', 'One scene or until contact is broken',
    'Two-way telepathy with one willing subject. Someone you know but cannot see needs a roll (2 nearby, 5 across the world). It never reads minds. Any form.'),
  g('UMBRAL_TETHER', 'Umbral Tether', 'WISDOM', '1 Willpower', 'Free', '', 'Until exiting the Umbra',
    'A silver thread only you can see leads back to where you entered the Umbra, and you add Wisdom to navigating there. Any form.'),
  g('COMMAND_SPIRIT', 'Command Spirit', 'HONOR', '1 Willpower', 'Full', 'Charisma + Honor vs Power', 'One scene',
    'Give orders to a spirit that is present, one contest per order. It cannot be made to harm itself or leave what it is bound to, and may twist your words.'),
  g('DRAIN_SPIRIT', 'Drain Spirit', 'GLORY', '1 Rage', 'Full', 'Resolve + Glory vs Power', '--',
    'Feed on a spirit: each point of margin heals one Superficial Willpower damage and harms the spirit as much. Losing costs you one Aggravated Willpower. Once per spirit per scene; it never forgives you.'),
  g('FERAL_REGRESSION', 'Feral Regression', 'GLORY', '1 Rage', 'Full', 'Intelligence + Glory vs Resolve + Occult', 'One story',
    'Reduce someone you can see toward an animal mind: each point of margin removes a Mental Attribute dot for the story. A heinous act against Garou.'),
  g('LIVING_WARD', 'Living Ward', 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor vs Power', 'One scene unless lowered earlier',
    'While you concentrate, no spirit may come within 3 meters without beating you. If one does, drop the ward or pay Willpower equal to how much you lost by.'),

  // ---- Philodox ----
  g('ANCESTRAL_CONVICTION', 'Ancestral Conviction', 'HONOR', '1 Willpower', 'Free', '', 'One scene',
    'Add Honor to Persuasion against other Garou. Any form.'),
  g('GAIAS_CANDOR', "Gaia's Candor", 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory vs Composure + Subterfuge', 'One question',
    "Ask one menacing question and smell whether the answer is believed. Unaware humans can't resist; others contest. They may still refuse to answer."),
  g('PORCUPINES_REPRISAL', "Porcupine's Reprisal", 'GLORY', '1 Rage Check', 'Free', '', '--',
    'When a Brawl or Melee attack hurts you, deal Glory Superficial damage back to the attacker (no more than you took).'),
  g('SENSE_THE_TRUE_FORM', 'Sense the True Form', 'WISDOM', '1 Willpower', 'Free', 'Wits + Wisdom', '--',
    'Smell whether someone is not a plain human: Garou 2, Kin 3, vampires 2-4, sorcerers about 5. Unfamiliar creatures may not be recognized. Any form.'),
  g('BEASTS_FEALTY', "Beast's Fealty", 'HONOR', '1 Rage Check', 'Full', 'Charisma + Honor', 'Until lapsed',
    'At Difficulty 3, one animal you can see obeys you to the death until released. One animal at a time.'),
  g('COMMAND_THE_GATHERING', 'Command the Gathering', 'GLORY', '1 Rage Check', 'Free', '', 'One scene or until broken',
    'Everyone who can see or hear you pays attention. Add Glory to public Persuasion or Performance. Breaks if a fight starts; impossible to be discreet.'),
  g('FANGS_OF_JUDGMENT', 'Fangs of Judgment', 'HONOR', '1 Willpower', 'Full', 'Resolve + Honor', 'Until the enemy dies or the sentence is revoked',
    'At Difficulty 3, mark one visible enemy who has harmed your pack: the pack’s natural weapons deal +1 damage to them. One mark per Garou; does not stack.'),
  g('SCENT_OF_THE_PAST', 'Scent of the Past', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', 'One turn',
    'Smell a place or object to glimpse what happened around it: recent dramatic events are 2, old quiet ones 6+. More margin, more detail. Lupus too.'),
  g('GEAS', 'Geas', 'GLORY', '1 Rage Check', 'Full', 'Manipulation + Glory vs Composure + Resolve', 'Until done, the scene ends or lifted',
    'Speak an order the target must try to carry out this scene. Supernatural or Garou-aware targets resist, as does anyone ordered against their nature or loved ones. Self-harm and the impossible always fail; it cannot extract information.'),
  g('OATHBREAKERS_BANE', "Oathbreaker's Bane", 'HONOR', '1 Willpower', 'Full', '', 'Until the oath is broken',
    'Someone swears an oath to you in person. You know the moment it breaks, however far away, and add Honor to tracking the oathbreaker.'),
  g('STRENGTH_OF_PURPOSE', 'Strength of Purpose', 'HONOR', '1 Rage Check', 'Minor', 'Honor', '--',
    'Roll Honor: each success heals one Superficial Willpower damage, or two heal one Aggravated. Once per session, any form.'),
  g('TAKE_THE_TRUE_FORM', 'Take the True Form', 'HONOR', '1 Willpower', 'Full', 'Manipulation + Honor vs Stamina + Resolve', 'Margin in turns',
    'Force a shapeshifter back into its natural form; it cannot change again for turns equal to the margin. Use from homid or lupus; ends if you change form.'),

  // ---- Galliard ----
  g('ANIMAL_MAGNETISM', 'Animal Magnetism', 'GLORY', '1 Rage Check', 'Free', '', 'One scene',
    'Add Glory to Social rolls against humans. Homid too.'),
  g('HOWL_OF_ASSEMBLY', 'Howl of Assembly', 'HONOR', '1 Rage Check', 'Minor', 'Charisma + Honor', '--',
    'At Difficulty 2, a far-carrying howl: Garou who answer it and join you heal 1 Willpower. Each point of margin adds 100 meters of range. Once per session per character. Lupus too.'),
  g('SONG_OF_RAGE', 'Song of Rage', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory', '--',
    'At Difficulty 3, packmates in earshot gain 1 Rage (2 on a critical). Once per session per character.', 'song'),
  g('SONG_OF_SERENITY', 'Song of Serenity', 'HONOR', '1 Willpower', 'Full', 'Composure + Honor', '--',
    'At Difficulty 3, packmates in earshot lose 1 Rage (2 on a critical, minimum 1); those in frenzy may roll Composure + Resolve (Difficulty 3) to come out of it. Once per scene per character.', 'song'),
  g('CALL_THE_RIDDEN', 'Call the Ridden', 'HONOR', '1 Willpower', 'Minor', 'Composure + Honor vs Resolve + Insight', 'One scene',
    'Possessed creatures in earshot that fail to resist come to you, unless the way is obviously dangerous.'),
  g('EYES_OF_THE_COBRA', 'Eyes of the Cobra', 'GLORY', '1 Willpower', 'Minor', 'Charisma + Glory vs Composure + Resolve', 'One scene or until broken',
    'Hold someone’s gaze and they walk to you in a trance until within arm’s reach. Catching averted eyes is Resolve + Intimidation vs Wits + Awareness. Violence or danger breaks it.'),
  g('SONG_OF_VALOR', 'Song of Valor', 'HONOR', '1 Rage Check', 'Full', 'Charisma + Honor', 'One scene',
    'At Difficulty 3, packmates in earshot may reroll any number of dice (not just three) when they spend Willpower to reroll. Brutal results still cannot be rerolled. Once per session.', 'song'),
  g('SONG_OF_INSPIRATION', 'Song of Inspiration', 'WISDOM', '1 Willpower', 'Full', 'Manipulation + Wisdom', 'One scene',
    'Pick a Social or Mental Skill and roll at Difficulty 3 (2 if you have 2+ dots in it): packmates get +1 die with that Skill, +2 on a critical.', 'song'),
  g('AGAINST_THE_ODDS', 'Against the Odds', 'GLORY', '1 Rage Check', 'Full', 'Glory', '--',
    'Roll Glory: each success heals one Superficial Willpower for every packmate, you included. Once per story.'),
  g('BREAK_THE_SHACKLES', 'Break the Shackles', 'GLORY', '1 Rage Check', 'Full', 'Resolve + Glory', '--',
    'Roar into someone’s eyes to break supernatural mind control on them (default Difficulty 3, more against stronger controllers). A resisting subject may add their Resolve.'),
  g('DEFY_DEATH', 'Defy Death', 'HONOR', 'Free', 'Free', 'Honor', '--',
    'When Aggravated damage fills your Health, roll Honor and heal one Health per success. Once per session, any form.'),
  g('DREAMWALK', 'Dreamwalk', 'WISDOM', '1 Willpower', 'Full scene', 'Wits + Wisdom', 'One scene',
    'Enter the dreams of someone whose location you know: 2 to watch, 3 to leave a message, 4+ to reshape the dream (+1 across continents). A frightened dreamer regains no Willpower this session and loses more per margin. Any form.'),

  // ---- Ahroun ----
  g('HALT_THE_COWARDS_FLIGHT', "Halt the Coward's Flight", 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor vs Composure + Survival', 'One scene',
    'Howl at someone fleeing you or your pack within 50 meters: they slow to a walk while escaping, and fliers are pulled down. Mundane targets and vehicles are affected automatically; supernatural ones resist.'),
  g('RAPID_SHIFT', 'Rapid Shift', 'GLORY', 'Free (shift cost still applies)', 'Free', 'Dexterity + Glory', '--',
    'Shift form without the minor-action penalty: Difficulty 1 for homid/lupus, 2 glabro/hispo, 3 crinos. A failure costs Superficial damage equal to the shortfall, but the penalty is still waived. Any form.'),
  g('RAZOR_CLAWS', 'Razor Claws', 'GLORY', 'Free / 1 Rage Check', 'Free / minor', '', 'One scene',
    'Claws deal + half Glory (round up) damage; free in crinos. A form without claws grows half-Glory claws.', 'claw'),
  g('SENSE_DANGER', 'Sense Danger', 'WISDOM', '--', 'Free', '', '--',
    'Add Wisdom to noticing traps, ambushes and surprise attacks, only when failing would put you in immediate danger. Any form.'),
  g('PRIMAL_ANGER', 'Primal Anger', 'GLORY', '--', 'Minor', 'Glory', '--',
    'Take one Aggravated damage and roll Glory: gain that many Rage. Once per session.'),
  g('SNARL_OF_CHALLENGE', 'Snarl of Challenge', 'HONOR', '1 Rage Check', 'Minor', 'Charisma + Honor vs Composure + Insight', 'One scene',
    'One roll against every enemy who sees and hears you: those who fail take a two-dice penalty to attack anyone but you. If any fail, gain Honor extra Health boxes that each soak one Superficial damage.'),
  g('TRUE_FEAR', 'True Fear', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory vs Composure + Resolve', 'One scene',
    'Terrify one target within 5 meters into freezing or fleeing. Mundane targets always break; supernatural ones resist and may spend Willpower after a turn to shake it off.'),
  g('WIND_CLAWS', 'Wind Claws', 'WISDOM', 'Free / 1 Willpower', 'Free / minor', 'Wits + Wisdom', 'One scene',
    'Claws ignore Wisdom points of mundane armor; free in crinos. Supernatural armor may need one Wits + Wisdom roll for the scene.', 'claw'),
  g('CLOSING_THE_GAP', 'Closing the Gap', 'GLORY', '1 Rage Check', 'Minor', '', 'One turn',
    'Cross up to 3 × Glory meters to an enemy you can see and still attack this turn, counting as already engaged. The path must be passable.'),
  g('KISS_OF_HELIOS', 'Kiss of Helios', 'GLORY', '1 Rage Check', 'Minor', '', 'One scene',
    'No damage from ordinary fire and heat; stronger sources are reduced by Glory each turn. Anyone who hits you bare-handed takes Glory Superficial damage.'),
  g('LUNAS_ARMOR', "Luna's Armor", 'HONOR', '1 Willpower', 'Minor', '', 'One scene',
    'Fire or silver damage up to your Honor becomes Superficial (and is not halved).'),
  g('SILVER_CLAWS', 'Silver Claws', 'HONOR', 'Free / 1 Willpower', 'Free / minor', 'Resolve + Honor', 'One scene',
    'Claws turn to silver and deal Aggravated damage to Garou; free in crinos. You take one Aggravated a turn from the silver and must roll Resolve + Honor (Difficulty 3) each turn to keep it up.', 'claw'),

  // ---- Black Furies ----
  g('CURSE_OF_AEOLUS', 'Curse of Aeolus', 'GLORY', '1 Willpower', 'Full', 'Resolve + Glory', 'One scene',
    'At Difficulty 2, raise an eerie fog, a house-sized area per point of margin. Everyone inside takes a two-dice penalty to Awareness and Firearms. Any form.'),
  g('COUP_DE_GRACE', 'Coup de Grâce', 'GLORY', '1 Willpower', 'Full', '', 'Next Brawl or Melee attack, or the scene ends',
    'Spend a turn gathering yourself: your next Brawl or Melee attack adds Glory to damage, but only if that would take the target to zero Health.'),
  g('KALIS_SCAR', "Kali's Scar", 'GLORY', '1 Rage Check', 'Minor', '', 'A night and a day',
    'Wounds from your claws and fangs cannot be healed by any means while it lasts, and you add Glory to tracking anyone you wounded.'),
  g('WASP_TALONS', 'Wasp Talons', 'GLORY', '--', 'Full', 'Dexterity + Glory', '--',
    'Fire your claws as a ranged attack with their usual damage. You take one Superficial damage and cannot use claws until it heals.'),
  g('GORGONS_VISAGE', "Gorgon's Visage", 'GLORY', '1 Willpower', 'Full', 'Charisma + Glory vs Wits + Occult', 'One scene',
    'Anyone who looks at you and fails to resist is paralyzed for the scene. Supernatural victims may spend Willpower after a turn to break free, and are then immune for the scene. Onlookers get a chance to look away.'),

  // ---- Bone Gnawers ----
  g('ODIOUS_AROMA', 'Odious Aroma', 'HONOR', '1 Rage Check', 'Minor', 'Stamina + Honor', 'One scene',
    'A stench keeps anything with a nose from approaching unless it spends Willpower and beats you with Composure + Survival. Out of combat only; other Bone Gnawers are immune. Any form.'),
  g('FACE_IN_THE_CROWD', 'Face in the Crowd', 'HONOR', '1 Willpower', 'Minor', '', 'One scene',
    'Once per scene, duck into a crowd: spotting or following you gets Honor added to its Difficulty while you stay in it. Homid only (or lupus among dogs and wolves).'),
  g('STREETS_TELL_STORIES', 'Streets Tell Stories', 'HONOR', '1 Willpower', 'Full', 'Resolve + Honor', 'One scene',
    'Ear to the pavement, hear any conversation along one street as if you were there (2 for a quiet street, 5 for a skyscraper at rush hour). Only living speech. Any form.'),
  g('A_THOUSAND_EYES', 'A Thousand Eyes', 'HONOR', '1 Willpower', 'Full', 'Wits + Honor', 'One scene',
    'See through the eyes of nearby animals as small as a cockroach (2 to scout a farm, 5 to find one person in a hospital). If your animal dies, take one Aggravated Willpower.'),
  g('BETWEEN_THE_CRACKS', 'Between the Cracks', 'HONOR', '1 Rage Check', 'Full', '', 'One turn',
    'Slip into a crack at least a hand long and step out of another you can see within 10 × Honor meters a turn later.'),

  // ---- Children of Gaia ----
  g('BROTHERS_SCENT', "Brother's Scent", 'WISDOM', '1 Willpower', 'Full', '', 'One scene',
    'Strangers in a group accept you as one of their own unless they are looking for an intruder; then add Wisdom to Subterfuge or Performance to keep up the act. Odd behavior still gives you away. Homid only, unless the group is Garou.'),
  g('CALM_THE_FURIOUS_BEAST', 'Calm the Furious Beast', 'WISDOM', '1 Willpower', 'Full', 'Composure + Wisdom', '--',
    'Bring someone out of frenzy: roll against their Rage (Difficulty 3 for other creatures). Garou return to their natural form. Any form.'),
  g('REVEAL_TRAUMA', 'Reveal Trauma', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', '--',
    'Learn the worst injury or trauma afflicting a creature (2), spirit (3) or machine (4); the unwilling resist with Composure + Subterfuge. Your attempts to fix it get +2 dice. Any form.'),
  g('LIFES_PRESENCE', "Life's Presence", 'WISDOM', '1 Willpower', 'Full', 'Composure + Wisdom', 'One scene',
    'Sense every living thing in about a two-story house’s area. Hidden supernatural beings need a roll; spirits only when possessing a body; undead only if faking life (Difficulty 3).'),
  g('SHARE_THE_PAIN', 'Share the Pain', 'WISDOM', '1 Rage Check', 'Free', '', 'One scene',
    'Choose up to Wisdom packmates: physical damage they take is halved, and you take the other half as Health or Willpower damage.'),

  // ---- Galestalkers ----
  g('CAMOUFLAGE', 'Camouflage', 'HONOR', 'Free / 1 Willpower', 'Free / full', '', 'One scene',
    'Blend into the wild: seeing you adds Honor to the Difficulty. Spend Willpower and a full turn to cover packmates in reach. Moving or making noise ends it. Any form.'),
  g('LACERATING_WIND', 'Lacerating Wind', 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor vs Stamina + Survival | Resolve + Honor vs Dexterity + Athletics', 'Margin in turns',
    'A freezing wind hits a group within 20 meters: those who fail get a two-dice penalty to physical attacks. Or knock one unready target down (they resist with Dexterity + Athletics).'),
  g('CHILL_CLOAK', 'Chill Cloak', 'HONOR', 'Free / 1 Willpower', 'Free / full', '', 'One scene',
    'Add Honor to Stealth, Survival or Larceny against electronic sensors (infrared, motion, light beams). Ordinary cameras with a watcher and tripwires still work. Spend Willpower and a turn to cover packmates.'),
  g('BLOOD_OF_THE_WASTES', 'Blood of the Wastes', 'HONOR', 'Free', 'Full', '', '--',
    'Shrug off all but the most extreme weather, travel without shelter, add Honor to finding food and water, and reduce environmental penalties by Honor. Any form.'),
  g('CLAWS_OF_FROZEN_DEATH', 'Claws of Frozen Death', 'HONOR', 'Free / 1 Rage', 'Free / minor', 'Wits + Honor vs Stamina + Survival', 'One scene',
    'The first time your claws wound someone, roll to chill them: they take a two-dice penalty to defend against physical attacks. Free in crinos.', 'claw'),

  // ---- Ghost Council ----
  g('AUGUR', 'Augur', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', 'One scene',
    'Look into a reflection to see (sight only) a distant place that has a reflective surface: 2 nearby, 6 for the far side of the world. Watchers with supernatural senses may notice. Any form.'),
  g('BLACKOUT', 'Blackout', 'WISDOM', '1 Rage Check', 'Full', '', 'One scene',
    'Put out one light you can see per dot of Wisdom. Anyone without night vision or their own light takes a one to three-dice penalty on sight. Any form.'),
  g('SERPENTS_COIL', "Serpent's Coil", 'WISDOM', '1 Rage Check', 'Minor', 'Wits + Wisdom', 'One scene or until destroyed',
    'A misty serpent grapples targets up to 10 meters away using Wits + Wisdom; split the pool to hold several. It has three Health levels and only fire or attacks that hurt the incorporeal can harm it.'),
  g('HANDS_OF_THE_EARTH', 'Hands of the Earth', 'WISDOM', '1 Rage Check', 'Full', 'Resolve + Wisdom | Wits + Wisdom', 'Up to one scene',
    'Move objects you can see while concentrating: Resolve + Wisdom replaces Strength for heavy ones, Wits + Wisdom throws light ones as a ranged attack. +1 Difficulty per 10 meters past the first 10.'),
  g('SHROUDED_ASPECT', 'Shrouded Aspect', 'WISDOM', '1 Willpower', 'Full', 'Wits + Wisdom', 'Wisdom in turns',
    'Become invisible to eyes and ordinary cameras (not infrared) while moving no faster than a walk. An ambush target can catch you with Wits + Awareness against your Wits + Wisdom.'),

  // ---- Glass Walkers ----
  g('SKINBIND', 'Skinbind', 'WISDOM', '1 Willpower', 'Full / minor', '', 'Indefinitely',
    'Turn a hand-carried item into a tattoo on your skin (a full turn) and pull it back out (minor action). Hold up to Wisdom items; you still feel their weight. Any form.'),
  g('ENERGIZE', 'Energize', 'WISDOM', '1+ Rage Checks', 'Full', 'Resolve + Wisdom', 'One scene / margin in turns',
    'Power a working device as if plugged in or fueled (more Rage Checks for big machines). A damaged one needs a roll and runs for turns equal to the margin.'),
  g('CONTROL_MACHINE', 'Control Machine', 'WISDOM', '1 Rage Check', 'Full', 'Manipulation + Wisdom', 'Up to one scene',
    'Command a device with moving parts or electronics within 10 meters and sight. Difficulty at least 3, higher for complex orders or ones against its purpose; it will not harm itself.'),
  g('DOPPELGANGER', 'Doppelgänger', 'WISDOM', '1 Willpower', 'Full', 'Manipulation + Wisdom', 'One scene',
    'At Difficulty 3, take the looks of a person or wolf you know by face: each point of margin adds dice to passing as them. Manners and scent are harder; wolf-born may see through it. Any form.'),
  g('RECOVER_MEMORY', 'Recover Memory', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', '--',
    'Read what a damaged or destroyed record once held, from a wiped drive (2) to a burned old diary (5+). Understanding it may take other rolls. Any form.'),

  // ---- Hart Wardens ----
  g('SACRED_BOUNDARY', 'Sacred Boundary', 'GLORY', 'Free', 'Full', 'Wits + Glory', 'A day and a night or until broken',
    'Mark a line up to 10 × Glory meters long; you sense anyone crossing it wherever you are. Concealed trespassers need Wits + Glory to notice. One boundary at a time. Any form.'),
  g('BLESSED_BREW', 'Blessed Brew', 'GLORY', '1 Willpower', 'Full', '', 'Up to one session',
    'Bless a bottle of drink for the pack: a glass adds Glory dice to the next roll to resist fear or hostile mind powers. Once per session, any form.'),
  g('TERRITORIAL_DOMINANCE', 'Territorial Dominance', 'GLORY', '1 Rage Check', '--', '', 'Glory in nights',
    'Under a full moon, mark at least five points around a territory. Inside it you get +1 die on physical rolls, but harm done to the land deals Willpower damage to you.'),
  g('BALORS_GAZE', "Balor's Gaze", 'GLORY', '1 Willpower', 'Full', 'Charisma + Glory vs Composure + Occult', 'One scene',
    'One target caught by your glowing eye is wracked with pain: a two-dice penalty to everything for the scene. One target at a time.'),
  g('THE_LIVING_WOOD', 'The Living Wood', 'GLORY', '1 Rage Check', 'Full', 'Manipulation + Glory', 'One scene',
    'Nearby trees grapple anyone who tries to hurt you, once per turn, with your Manipulation + Glory (only Glory with bushes; nothing without plants).'),

  // ---- Red Talons ----
  g('HIDDEN_KILLER', 'Hidden Killer', 'HONOR', '1 Willpower', 'Full', '', '--',
    'Spend a scene erasing the signs of a kill: wounds close, the death looks natural, and mundane forensics fail. Investigators who know about Garou take a penalty equal to your Honor.'),
  g('RENDER_DOWN', 'Render Down', 'HONOR', '1 Rage Check', 'Full', 'Resolve + Honor', '--',
    'Over a few minutes of touch, rot an entire object up to about a car’s size: 2 for a handgun, 5 for a stone pillar. Plastics and alloys go easier than wood, stone or pure metal.'),
  g('GAIAS_EMBRACE', "Gaia's Embrace", 'HONOR', '1 Rage Check', 'Full', '', 'Up to one scene',
    'Anything flying below 50 meters within 100 meters must land or risk crashing (Difficulty 1 + Honor), and projectiles crossing the zone lose Honor dice. Lasts while you do nothing else.'),
  g('QUICKSAND', 'Quicksand', 'HONOR', '1 Rage Check', 'Full', 'Intelligence + Honor', 'One scene',
    'At Difficulty 2 (+1 per 10 meters past 10), turn a 5-meter patch of natural ground to bog: those inside take a two-dice penalty to physical defense and slow to a crawl. Not indoors or on pavement.'),
  g('SHIELD_OF_THE_WYLD', 'Shield of the Wyld', 'HONOR', '1 Willpower', 'Minor', '', 'One scene',
    'Ignore up to Honor levels of damage from mundane weapons each turn (not claws, silver or supernatural attacks). You cannot use tools or technology meanwhile.'),

  // ---- Shadow Lords ----
  g('FATAL_FLAW', 'Fatal Flaw', 'GLORY', '1 Willpower', 'Full', 'Intelligence + Glory vs Composure + Subterfuge', '--',
    'Study a target for a turn to learn one way to deal them Aggravated damage you did not know. If you know them all, gain +1 die to attack them. Any form.'),
  g('ICY_CHILL_OF_DESPAIR', 'Icy Chill of Despair', 'GLORY', '1 Rage Check', 'Minor', '', 'One scene',
    'Add Glory to Intimidation, and everyone but your pack within 10 meters cannot reroll with Willpower or regain Willpower except by magic.'),
  g('DIRE_DISTRACTION', 'Dire Distraction', 'GLORY', '1 Willpower', 'Full', 'Composure + Glory vs Wits + Occult', 'One action',
    'A target loses Glory dice on their next short action. Nobody knows it was you unless you lose Composure + Glory against their Wits + Occult (Wisdom for Garou). Once per target per scene, any form.'),
  g('THUNDERCLAP', 'Thunderclap', 'GLORY', '1 Rage Check', 'Full', 'Strength + Glory vs Stamina + Wits', 'One turn / one scene',
    'Everyone within 20 meters who fails to resist is knocked down; those who resist (without a critical) take a two-dice penalty to anything but defending next turn.'),
  g('UNDER_THE_GUN', 'Under the Gun', 'GLORY', '1 Willpower', 'Full', '', 'Glory in days',
    'Touch someone (a Brawl hit in combat) to curse them: they lose any protection from projectiles and ranged attacks against them gain +2 dice. A Rite of Abjuration lifts it. Any form.'),

  // ---- Silent Striders ----
  g('FETCH_BOUNTY', 'Fetch Bounty', 'WISDOM', '1 Willpower', 'Full', 'Wits + Wisdom', 'One scene',
    'Follow your nose to the nearest example of an ordinary thing ("a car" is 2, a specific make and year 4-5). No colors, plates or serial numbers. Any form.'),
  g('SPEECH_OF_THE_WORLD', 'Speech of the World', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', 'One scene',
    'Understand, speak and read a language you meet (common ones 2, obscure dead scripts 4-5+), with an accent; codes stay unbroken. Speech only in homid or glabro.'),
  g('WHISPERED_PASSAGE', 'Whispered Passage', 'WISDOM', '1 Willpower', 'Minor', '', 'One scene',
    'You make no natural sound, and hearing anything within 10 meters takes a penalty equal to your Wisdom. Any form.'),
  g('BURROW', 'Burrow', 'WISDOM', '1 Rage Check', 'Full', 'Strength + Wisdom', 'One scene',
    'Dig a pack-sized tunnel: 2 meters plus 2 per point of margin (soft soil 2, rocky ground 4), up to 20 meters per use, two meters a turn. Tunnels collapse after the scene.'),
  g('THE_GOLDEN_PATH', 'The Golden Path', 'WISDOM', '1 Willpower', 'Full', '', 'One scene',
    'Add Wisdom to getting through static hazards (mines, tripwires, cameras, bad ground, mazes), not guards. Packmates you can talk to get it too. Any form.'),

  // ---- Silver Fangs ----
  g('PACK_INSTINCT', 'Pack Instinct', 'HONOR', 'Free / 1 Willpower', 'Free', 'Composure + Honor', 'One scene',
    'Always sense how your packmates are doing. Spend Willpower and roll (Difficulty 2) for one member’s exact Health and location within 10 km. Any form.'),
  g('THE_SILVER_COMPACT', 'The Silver Compact', 'HONOR', '1 Rage Check', 'Minor', '', 'One scene',
    'Spirits and the possessed attack others instead of you when they can, and you ignore Honor damage from them each turn. Any form.'),
  g('BLOOD_OF_THE_PACK', 'Blood of the Pack', 'HONOR', '1 Rage Check', 'Free', '', 'One turn',
    'Packmates may make Rage Checks for each other, up to your Honor in total. Not in a scene where Unity of the Pack was used. Any form.'),
  g('UNITY_OF_THE_PACK', 'Unity of the Pack', 'HONOR', '1 Willpower', 'Free', '', 'One turn',
    'Packmates may spend Willpower for each other, up to your Honor in total. Not in a scene where Blood of the Pack was used. Any form.'),
  g('LUNAS_AVENGER', "Luna's Avenger", 'HONOR', '1 Rage Check', 'Free', '', 'One scene',
    '+1 die to physical attack and defense for each Impaired packmate, +2 for each at death’s door, up to your Honor.'),
  // ---- From the supplements (The Moonlit Path, Wyrmtide, Tribes of Gaia), via the W5 wiki ----
  g('CORRUPTED_MEMORIES', 'Corrupted Memories', 'WISDOM', '1 Willpower', 'Free', 'Intelligence + Wisdom vs Wits + Resolve', 'Permanent',
    "Put someone else in your place in a person's memory of one recent scene. Only works on humans who know nothing of the Garou.", 'wyrm'),
  g('UMBRAL_POCKET', 'Umbral Pocket', 'WISDOM', '1 Willpower', 'Minor', '', 'One scene or until taken out',
    'Tuck a small object you carry into the Umbra. Only those who can see into the Umbra can find it, and you can pull it back whenever you like.'),
  g('JUMP_SCARE', 'Jump Scare', 'GLORY', '1 Rage Check', 'Minor', 'Manipulation + Glory vs Composure + Wits', 'One action',
    'Flash a glimpse of the deep Umbra at someone to terrify them. They can spend Willpower to shrug it off, but then cannot use Willpower to reroll. Any form.'),
  g('HUNGRY_TEETH', 'Hungry Teeth', 'WISDOM', 'Free / 1 Rage Check', 'Free / Minor', '', 'One scene',
    'Your bite grows deadlier against spirits and fomori, and killing a supernatural being restores Willpower. Free and instant in crinos.', 'wyrm'),
  g('ENTREAT', 'Entreat', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory vs Power', 'One scene',
    'Bond briefly with a spirit to borrow some of its abilities. It needn’t be willing (it resists with Power) but can’t be fighting you.'),
  g('SUMMON_IMPLEMENT', 'Summon Implement', 'WISDOM', '1 Willpower', 'Minor', 'Resolve + Wisdom', '--',
    'Call a talisman or Dedicated item that belongs to you straight into your hand.'),
  g('BOLT_HOLE', 'Bolt Hole', 'WISDOM', '1 Willpower', 'Full', 'Composure + Wisdom', 'One scene',
    'Slip into a room-sized pocket of the Umbra of your own. Up to your margin in others can come along by holding on to you.'),
  g('TRAVELERS_LUCK', 'Traveler’s Luck', 'WISDOM', 'Free / 1 Rage Check', 'Free', '', 'One journey',
    'You and your companions get where you’re going as fast as is practical. Add half Wisdom (round up) to avoid obstacles, delays, interception or pursuit.'),
  g('SECOND_SKIN', 'Second Skin', 'WISDOM', '1 Rage Check', 'Full', 'Manipulation + Wisdom', 'One scene',
    'Change your human looks: sex, ethnicity, features. You can’t copy a particular person. Homid or glabro only.'),
  g('GHOST_WALK', 'Ghost Walk', 'WISDOM', '1 Willpower', 'Full', 'Stamina + Honor', 'Until you pass through',
    'Become intangible long enough to pass through a solid, non-living surface. It doesn’t help against grapples or attacks.'),
  g('WYRM_SPEECH', 'Wyrm-Speech', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory vs Composure + Resolve', 'As damage dealt',
    'A roar or chant that damages spirits and talismans (in combat, the target resists with any conflict pool). A critical can deal some Aggravated damage or destroy a talisman for good.', 'wyrm'),
  g('INDOMITABLE_SPIRIT', 'Indomitable Spirit', 'GLORY', '1 Rage Check', 'Free', '', 'One scene',
    'Ignore penalties from physical impairment.'),
  g('CALCIFY', 'Calcify', 'HONOR', '1 Rage Check', 'Full', 'Composure + Honor', 'One scene',
    'Make something within a meter (a door, a lock, a wall) much harder to open, break or get past.'),
  g('WORD_OF_HONOR', 'Word of Honor', 'HONOR', '1 Willpower', 'Free', '', 'One day',
    'Add Honor to Social tests where you speak the truth. Lying or using Subterfuge meanwhile brings Honor chagrin.'),
  g('WOUNDING_LIES', 'Wounding Lies', 'WISDOM', '1 Rage Check', 'Free', '', '--',
    'After you win a Social contest, deal half Wisdom (round up) extra Willpower damage. The target must understand you. Not in crinos.'),
  g('THE_LINE_OF_NO_APPROACH', 'The Line of No Approach', 'WISDOM', '1 Willpower', 'Full', 'Composure + Wisdom vs Strength + Resolve', 'One turn per point of margin (a scene on a critical)',
    'Draw a line between two targets: neither can approach the other unless the other backs away. A brutal outcome yanks them together instead.'),
  g('CUTTING_WORDS', 'Cutting Words', 'HONOR', '1 Rage Check', 'Free', 'Manipulation + Honor vs Composure + Intelligence', 'One turn per point of margin',
    'Your words impair someone socially and mentally in conversation, and they visibly bleed (real damage only on a brutal outcome). Without supernatural senses, onlookers see a normal chat.', 'wyrm'),
  g('HOWL_OF_DESPAIR', 'Howl of Despair', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory', '--',
    'A howl that deals Willpower damage to everyone in earshot except your pack. Lupus too.'),
  g('LULLABY', 'Lullaby', 'WISDOM', '1 Willpower', 'Full', 'Composure + Wisdom vs Wits + Resolve', 'Until woken or the scene ends',
    'Put someone to sleep. They wake as easily as from normal sleep unless you scored a critical. Supernatural targets can resist entirely with Willpower and ignore the critical.'),
  g('VISIONS_OF_MOMENTS_LOST', 'Visions of Moments Lost', 'GLORY', 'Free / 1 Willpower', 'Full', 'Composure + Glory vs Composure + Resolve', 'One scene',
    'Show a memory or thought (yours, or another’s during a calm talk) as a visible image. Unwilling targets must be held down and resist. A brutal outcome deals 1 Aggravated Willpower damage.'),
  g('MOUTH_FULL_OF_TEETH', 'Mouth Full of Teeth', 'GLORY', '1 Rage Check', 'Free', '', 'One scene, or until the bonus runs out',
    'Grow extra deadly but brittle fangs: bonus bite damage that drops by 1 with each bite. At 0 you can’t bite until you rest in breed form.', 'wyrm'),
  g('TUG_THE_LEASH', 'Tug the Leash', 'HONOR', 'Free', '--', '', '--',
    'Keep some control while in frenzy and leave it more easily. A test lets you pick whom you attack, though you must still attack someone.'),
  g('LIGHT_OF_THE_MOON', 'Light of the Moon', 'GLORY', '1 Rage Check', 'Minor', 'Charisma + Glory vs Wits + Composure', 'One scene or until ended',
    'Shine with moonlight that blinds anyone looking straight at you and burns nearby vampires. Ends if you are incapacitated or choose to stop.'),
  g('CONSUME_RAGE', 'Consume Rage', 'GLORY', '1 Willpower', 'Free', 'Glory', 'One scene',
    'Each time you impair a werewolf foe, drain their Rage into yourself. It can make them lose the wolf.'),
  g('HARROWING_SLASH', 'Harrowing Slash', 'HONOR', 'Free / 1 Rage Check', 'Free / Minor', '', 'One scene',
    'Your claws also deal half Honor (round up) Superficial Willpower damage as foes lose hope. Free and instant in crinos; otherwise a Rage Check lets you claw for +0 Health damage plus the Willpower damage.'),
  g('CURSE_OF_ISOLATION', 'Curse of Isolation', 'GLORY', '1 Rage Check', 'Full', 'Resolve + Glory', 'Glory days',
    'Weaken one of a target’s Backgrounds, cutting them off from their support. You must have tasted their blood; Difficulty is the Background’s rating.'),
  g('EYES_ON_THE_INSIDE', 'Eyes on the Inside', 'HONOR', '1 Rage Check', 'Standard', 'Resolve + Honor', 'While you keep contact',
    'Press your face to a door, wall or container to sense what’s beyond. Difficulty 2 thin, 3 a thick door or wall, 4 up to about a foot thick. Works with other enhanced senses.'),
  g('UMBRAL_ENDURANCE', 'Umbral Endurance', 'WISDOM', '1 Rage Check', 'Free', '', 'One scene, or two hours per Wisdom',
    'Pay for staying in the Umbra with a Rage Check instead of Willpower. Once per trip into the Umbra.'),
  g('MUTABLE_SCENT', 'Mutable Scent', 'WISDOM', '1 Willpower', 'Free', '', 'One scene',
    'Add Wisdom to Subterfuge and Stealth to pass as someone else, hide your tribe or Patron or that you are Garou, and against supernatural detection. Not in crinos.'),
  g('THE_ALL_SEEING_EYE', 'The All-Seeing Eye', 'WISDOM', '1 Willpower', 'Full', 'Intelligence + Wisdom', 'One scene',
    'Through your own computer or phone, ask tech spirits for a surveillance device you describe (Difficulty 3, more if vague or secure). A win gets its audio or video; each extra feed costs a point of margin.'),
  g('MOONS_CLEANSING', 'Moon’s Cleansing', 'WISDOM', '4 Rage Checks + 4 Willpower', 'Full', '', '--',
    'In the scene you gain Harano or Hauglosk, shed that point by moonlight: roll one Rage die and only a brutal outcome stops it. Share it with another Garou by embracing them (both pay). Useless once fallen.'),
  g('DEN_GUARDIANS_DESPERATION', 'Den Guardian’s Desperation', 'HONOR', '1 Willpower', 'Minor', '', 'Until the conflict ends',
    'When a Touchstone is threatened, gain extra Health equal to Honor once per conflict. It vanishes after your last turn; damage beyond it becomes Willpower damage and Honor chagrin.'),
  g('SILENCE_THE_SLAIN', 'Silence the Slain', 'GLORY', '1 Rage Check', 'Free', '', 'One conflict',
    'Someone you hurt with a physical attack can make no sound at all: no voice, footsteps, impacts or gunfire.'),
  g('PRIMAL_HOWL', 'Primal Howl', 'GLORY', '1 Rage Check', 'Full', 'Charisma + Glory vs Composure + Resolve', 'Turns equal to margin',
    'The howl of a hungry wolf (Difficulty 3). Humans and animals who fail flee in terror; supernatural beings who fail are impaired. Those who resist are immune for the scene.'),
  g('PERFECT_BAIT', 'Perfect Bait', 'WISDOM', '1 Rage Check', 'Full', 'Manipulation + Wisdom vs Resolve + Composure', 'One scene',
    'Your howl sounds like whatever each listener would go and investigate (Difficulty 3); those who fail follow it to you. If the activation fails, listeners turn On Edge and smell a trap.'),
  g('FINAL_OFFERING', 'Final Offering', 'GLORY', '1 Rage Check', 'Full', 'Stamina + Glory', 'One scene',
    'A last strike at every foe in the fight (Difficulty = number of foes). Each takes Aggravated damage equal to the margin, and so do you; you vanish until the fight ends and return unconscious at death’s door.'),
  g('SHREDDED_GAUNTLET_STRIKE', 'Shredded Gauntlet Strike', 'WISDOM', '1 Rage Check', 'Free', 'Dexterity + Stealth + Wisdom', 'Instant',
    'Open a fight with a surprise blow through the Gauntlet at a target you can see, up to 3 meters per Wisdom away. A brutal outcome or total failure costs you 1 Aggravated Health.'),
];

/** Which Gifts each auspice and tribe offers, by the Total Renown needed. */
export const GIFT_LISTS: { group: GiftGroup; totalRenown: number; gifts: string[] }[] = [
  { group: 'NATIVE', totalRenown: 1, gifts: ['CATFEET', 'EYES_OF_THE_OWL', 'HARES_LEAP', 'PENUMBRAL_SENSES', 'RAGING_STRIKE', 'STAREDOWN', 'AN_EXCHANGE_WITH_LUNA', 'THE_HOWL_CARRIES', 'RESIST_TOXIN', 'SHREDDING_SKIN'] },
  { group: 'NATIVE', totalRenown: 4, gifts: ['SHARPENED_SENSES', 'SPIRIT_OF_THE_FRAY', 'THWARTING_THE_ARROW', 'BESTIAL_REGRESSION', 'BITE_OF_THE_LYCAN', 'GNAW', 'URBAN_HUNTER'] },
  { group: 'NATIVE', totalRenown: 7, gifts: ['BODY_SHIFT', 'JAM_TECHNOLOGY', 'TONGUE_OF_THE_BEASTS'] },

  { group: 'RAGABASH', totalRenown: 2, gifts: ['BLISSFUL_IGNORANCE', 'CROWS_LAUGHTER', 'GREMLINS', 'SPIDERS_SONG', 'CORRUPTED_MEMORIES', 'UMBRAL_POCKET'] },
  { group: 'RAGABASH', totalRenown: 5, gifts: ['BLUR_OF_THE_MILKY_EYE', 'OPEN_SEAL', 'PULSE_OF_THE_PREY', 'SCENT_OF_RUNNING_WATER', 'JUMP_SCARE'] },
  { group: 'RAGABASH', totalRenown: 8, gifts: ['LUNAS_BLESSING', 'THIEVING_TALONS_OF_THE_MAGPIE', 'THE_THOUSAND_FORMS', 'WHELP_BODY'] },

  { group: 'THEURGE', totalRenown: 2, gifts: ['ENSNARE_SPIRIT', 'MOTHERS_TOUCH', 'SHADOW_SENSE', 'SIGHT_FROM_BEYOND', 'HUNGRY_TEETH', 'ENTREAT', 'SUMMON_IMPLEMENT'] },
  { group: 'THEURGE', totalRenown: 5, gifts: ['BANISH_SPIRIT', 'GRASP_FROM_BEYOND', 'MINDSPEAK', 'UMBRAL_TETHER', 'BOLT_HOLE', 'TRAVELERS_LUCK', 'SECOND_SKIN'] },
  { group: 'THEURGE', totalRenown: 8, gifts: ['COMMAND_SPIRIT', 'DRAIN_SPIRIT', 'FERAL_REGRESSION', 'LIVING_WARD', 'GHOST_WALK'] },

  { group: 'PHILODOX', totalRenown: 2, gifts: ['ANCESTRAL_CONVICTION', 'GAIAS_CANDOR', 'PORCUPINES_REPRISAL', 'SENSE_THE_TRUE_FORM', 'WYRM_SPEECH', 'INDOMITABLE_SPIRIT'] },
  { group: 'PHILODOX', totalRenown: 5, gifts: ['BEASTS_FEALTY', 'COMMAND_THE_GATHERING', 'FANGS_OF_JUDGMENT', 'SCENT_OF_THE_PAST', 'CALCIFY', 'WORD_OF_HONOR', 'WOUNDING_LIES'] },
  { group: 'PHILODOX', totalRenown: 8, gifts: ['GEAS', 'OATHBREAKERS_BANE', 'STRENGTH_OF_PURPOSE', 'TAKE_THE_TRUE_FORM', 'THE_LINE_OF_NO_APPROACH'] },

  { group: 'GALLIARD', totalRenown: 2, gifts: ['ANIMAL_MAGNETISM', 'HOWL_OF_ASSEMBLY', 'SONG_OF_RAGE', 'SONG_OF_SERENITY', 'CUTTING_WORDS', 'HOWL_OF_DESPAIR', 'LULLABY'] },
  { group: 'GALLIARD', totalRenown: 5, gifts: ['CALL_THE_RIDDEN', 'EYES_OF_THE_COBRA', 'SONG_OF_VALOR', 'SONG_OF_INSPIRATION'] },
  { group: 'GALLIARD', totalRenown: 8, gifts: ['AGAINST_THE_ODDS', 'BREAK_THE_SHACKLES', 'DEFY_DEATH', 'DREAMWALK', 'VISIONS_OF_MOMENTS_LOST'] },

  // The book prints "Renown 1" here; every other auspice starts at 2.
  { group: 'AHROUN', totalRenown: 2, gifts: ['HALT_THE_COWARDS_FLIGHT', 'RAPID_SHIFT', 'RAZOR_CLAWS', 'SENSE_DANGER', 'MOUTH_FULL_OF_TEETH', 'TUG_THE_LEASH'] },
  { group: 'AHROUN', totalRenown: 5, gifts: ['PRIMAL_ANGER', 'SNARL_OF_CHALLENGE', 'TRUE_FEAR', 'WIND_CLAWS', 'LIGHT_OF_THE_MOON'] },
  { group: 'AHROUN', totalRenown: 8, gifts: ['CLOSING_THE_GAP', 'KISS_OF_HELIOS', 'LUNAS_ARMOR', 'SILVER_CLAWS', 'CONSUME_RAGE'] },

  { group: 'BLACK_FURIES', totalRenown: 3, gifts: ['CURSE_OF_AEOLUS', 'HALT_THE_COWARDS_FLIGHT', 'PORCUPINES_REPRISAL', 'HARROWING_SLASH', 'SECOND_SKIN', 'HOWL_OF_DESPAIR'] },
  { group: 'BLACK_FURIES', totalRenown: 6, gifts: ['COUP_DE_GRACE', 'KALIS_SCAR', 'WASP_TALONS', 'CURSE_OF_ISOLATION'] },
  { group: 'BLACK_FURIES', totalRenown: 9, gifts: ['BREAK_THE_SHACKLES', 'DRAIN_SPIRIT', 'GORGONS_VISAGE', 'WHELP_BODY'] },

  { group: 'BONE_GNAWERS', totalRenown: 3, gifts: ['BLISSFUL_IGNORANCE', 'RAPID_SHIFT', 'SIGHT_FROM_BEYOND', 'ODIOUS_AROMA', 'EYES_ON_THE_INSIDE', 'UMBRAL_ENDURANCE', 'MUTABLE_SCENT', 'UMBRAL_POCKET'] },
  { group: 'BONE_GNAWERS', totalRenown: 6, gifts: ['FACE_IN_THE_CROWD', 'SCENT_OF_THE_PAST', 'STREETS_TELL_STORIES', 'THE_ALL_SEEING_EYE'] },
  { group: 'BONE_GNAWERS', totalRenown: 9, gifts: ['A_THOUSAND_EYES', 'BETWEEN_THE_CRACKS', 'DEFY_DEATH'] },

  { group: 'CHILDREN_OF_GAIA', totalRenown: 3, gifts: ['BROTHERS_SCENT', 'MOTHERS_TOUCH', 'SENSE_THE_TRUE_FORM', 'SONG_OF_SERENITY', 'HARROWING_SLASH', 'LULLABY'] },
  { group: 'CHILDREN_OF_GAIA', totalRenown: 6, gifts: ['CALM_THE_FURIOUS_BEAST', 'OPEN_SEAL', 'REVEAL_TRAUMA', 'MOONS_CLEANSING'] },
  { group: 'CHILDREN_OF_GAIA', totalRenown: 9, gifts: ['LUNAS_ARMOR', 'LIFES_PRESENCE', 'SHARE_THE_PAIN', 'DEN_GUARDIANS_DESPERATION'] },

  { group: 'GALESTALKERS', totalRenown: 3, gifts: ['CAMOUFLAGE', 'ENSNARE_SPIRIT', 'LACERATING_WIND', 'SILENCE_THE_SLAIN', 'PRIMAL_HOWL', 'INDOMITABLE_SPIRIT'] },
  { group: 'GALESTALKERS', totalRenown: 6, gifts: ['CHILL_CLOAK', 'CALL_THE_RIDDEN', 'PULSE_OF_THE_PREY', 'WIND_CLAWS', 'PERFECT_BAIT'] },
  { group: 'GALESTALKERS', totalRenown: 9, gifts: ['BLOOD_OF_THE_WASTES', 'CLAWS_OF_FROZEN_DEATH', 'OATHBREAKERS_BANE', 'FINAL_OFFERING', 'SHREDDED_GAUNTLET_STRIKE'] },

  { group: 'GHOST_COUNCIL', totalRenown: 3, gifts: ['AUGUR', 'SENSE_DANGER', 'BLACKOUT', 'ENTREAT'] },
  { group: 'GHOST_COUNCIL', totalRenown: 6, gifts: ['SERPENTS_COIL', 'HANDS_OF_THE_EARTH', 'MINDSPEAK'] },
  { group: 'GHOST_COUNCIL', totalRenown: 9, gifts: ['DREAMWALK', 'SHROUDED_ASPECT', 'TAKE_THE_TRUE_FORM', 'THIEVING_TALONS_OF_THE_MAGPIE'] },

  { group: 'GLASS_WALKERS', totalRenown: 3, gifts: ['ANIMAL_MAGNETISM', 'GAIAS_CANDOR', 'SKINBIND', 'SPIDERS_SONG'] },
  { group: 'GLASS_WALKERS', totalRenown: 6, gifts: ['GRASP_FROM_BEYOND', 'ENERGIZE', 'SNARL_OF_CHALLENGE', 'CALCIFY'] },
  { group: 'GLASS_WALKERS', totalRenown: 9, gifts: ['CONTROL_MACHINE', 'DOPPELGANGER', 'RECOVER_MEMORY'] },

  { group: 'HART_WARDENS', totalRenown: 3, gifts: ['CROWS_LAUGHTER', 'SACRED_BOUNDARY', 'BLESSED_BREW'] },
  { group: 'HART_WARDENS', totalRenown: 6, gifts: ['BEASTS_FEALTY', 'SONG_OF_INSPIRATION', 'TERRITORIAL_DOMINANCE', 'BOLT_HOLE'] },
  { group: 'HART_WARDENS', totalRenown: 9, gifts: ['BALORS_GAZE', 'THE_LIVING_WOOD', 'KISS_OF_HELIOS', 'LIVING_WARD'] },

  { group: 'RED_TALONS', totalRenown: 3, gifts: ['HIDDEN_KILLER', 'RAZOR_CLAWS', 'RENDER_DOWN', 'SONG_OF_RAGE', 'TUG_THE_LEASH'] },
  { group: 'RED_TALONS', totalRenown: 6, gifts: ['FANGS_OF_JUDGMENT', 'GAIAS_EMBRACE', 'QUICKSAND'] },
  { group: 'RED_TALONS', totalRenown: 9, gifts: ['FERAL_REGRESSION', 'SHIELD_OF_THE_WYLD', 'THE_THOUSAND_FORMS'] },

  { group: 'SHADOW_LORDS', totalRenown: 3, gifts: ['FATAL_FLAW', 'ICY_CHILL_OF_DESPAIR', 'SHADOW_SENSE'] },
  { group: 'SHADOW_LORDS', totalRenown: 6, gifts: ['BLUR_OF_THE_MILKY_EYE', 'DIRE_DISTRACTION', 'EYES_OF_THE_COBRA', 'TRUE_FEAR'] },
  { group: 'SHADOW_LORDS', totalRenown: 9, gifts: ['GEAS', 'THUNDERCLAP', 'UNDER_THE_GUN'] },

  { group: 'SILENT_STRIDERS', totalRenown: 3, gifts: ['FETCH_BOUNTY', 'SPEECH_OF_THE_WORLD', 'WHISPERED_PASSAGE', 'SUMMON_IMPLEMENT'] },
  { group: 'SILENT_STRIDERS', totalRenown: 6, gifts: ['BURROW', 'SCENT_OF_RUNNING_WATER', 'UMBRAL_TETHER'] },
  { group: 'SILENT_STRIDERS', totalRenown: 9, gifts: ['AGAINST_THE_ODDS', 'CLOSING_THE_GAP', 'THE_GOLDEN_PATH', 'STRENGTH_OF_PURPOSE'] },

  { group: 'SILVER_FANGS', totalRenown: 3, gifts: ['HOWL_OF_ASSEMBLY', 'PACK_INSTINCT', 'THE_SILVER_COMPACT'] },
  { group: 'SILVER_FANGS', totalRenown: 6, gifts: ['BLOOD_OF_THE_PACK', 'COMMAND_THE_GATHERING', 'UNITY_OF_THE_PACK', 'LIGHT_OF_THE_MOON'] },
  // The book prints "Renown 3" here; the tier follows 6, so 9.
  { group: 'SILVER_FANGS', totalRenown: 9, gifts: ['COMMAND_SPIRIT', 'LUNAS_AVENGER', 'LUNAS_BLESSING', 'SILVER_CLAWS'] },
];

const r = (key: string, name: string, pool: string, description: string, social = false): Rite => ({ key, name, pool, social, description });

export const RITES: Rite[] = [
  r('ABJURATION', 'Rite of Abjuration', 'Honor + Occult',
    'Cleanse a person, place or object of spirits and possession, stripping talismans of their power and leaving a mark. Difficulty from 3 (a fresh Bane in a tree) to 6+ (an ancient spirit in a mountain). A Brutal failure enrages the spirit. Living subjects must be willing or helpless.'),
  r('RAGE', 'Rite of Rage', 'Glory + Intimidation',
    'Whip the pack up before a fight. Difficulty is the number of participants (minimum 3): each gains 1 Rage, or 2 at +2 Difficulty. Each Brutal outcome deals one Superficial damage to everyone, but the Rite still works.'),
  r('TRANQUILITY', 'Rite of Tranquility', 'Wisdom + Performance',
    'Shed Rage before mixing with people or other Rites. Difficulty is the number of participants (minimum 3): everyone drops to 1 Rage. A Brutal outcome fails and costs everyone one Superficial Willpower.'),
  r('CONTRITION', 'Rite of Contrition', 'Honor + Etiquette',
    'Apologize to those you offended, with a gift (or a token of the offended spirit). Difficulty 2 + your chagrin penalty, or half the spirit’s Power. Retry daily; a Brutal outcome offends further.'),
  r('FORGETFUL_RECORD', 'Rite of the Forgetful Record', 'Wisdom + Investigation',
    'Wyld spirits scramble records of the participants. Difficulty is the number of participants: finding them in any database gets +3 Difficulty until they are recorded again. People still remember; a Brutal outcome stirs up an old investigator.'),
  r('LIVING_CAERN', 'Rite of the Living Caern', 'Wisdom + Craft',
    'The monthly Rite that keeps a caern alive, at Difficulty 2 + Caern Value. Failing through the whole full moon lowers the Caern Value by 1. Brutal outcomes bring complications.'),
  r('SHADOW_PASSAGE', 'Rite of Shadow Passage', 'Renown + Occult',
    'Open a way into or out of the Umbra for the participants, at the local Gauntlet (2 at a caern, up to 6 in a lab; returning is 2 easier). Only Dedicated gear comes along. Each Brutal outcome costs one Aggravated damage. Uses any Renown.'),
  r('DEDICATION', 'Rite of Dedication', '',
    'Bind one outfit (and small things in its pockets) to a Garou so it vanishes and returns as they change form or cross into the Umbra. It lasts until another outfit is Dedicated or it is washed in anything but running natural water.'),
  r('KINSEEKING', 'Rite of Kinseeking', 'Wisdom + Investigation',
    'Seek out Kin about to undergo the First Change within a town or city district (2 next door, 4 across town; +1 if other Garou are about). Success gives +2 dice to finding that Kin for a month.'),
  r('SPIRIT_SUMMONING', 'Rite of Spirit Summoning', 'Honor + Persuasion vs Power',
    'Call a spirit you can reach (at its place or object, or by name). It resists with Power, −2 at a caern, +2 behind a thick Gauntlet, and must stay one scene but need not obey. A Brutal outcome offends it.'),
  r('BINDING', 'Rite of Binding', 'Glory + Occult vs Power',
    'Bind a spirit into an object, place or person for one week plus a week per point of margin; a friendly spirit agrees automatically. A Brutal outcome lets the angry spirit possess a participant for a scene.'),
  r('SHAME', 'Rite of Shame', '',
    'Punish a Garou or pack: their chagrin penalty rises to 2 until they atone on the terms set, and they wear a visible mark. Removing it early brings a stink: a three-dice penalty to Social rolls.'),
  r('PATRONAGE', 'Rite of Patronage', 'Renown + Etiquette',
    'Take a new pack Patron Spirit with the whole pack present. Difficulty 4 minus sessions since the last change (minimum 1); members of the Patron’s tribe get double favor. A Brutal outcome angers the old Patron. Uses the Renown tied to the new Patron.'),
  r('CELEBRATION', 'Rite of Celebration', 'Honor + Performance',
    'After a victory, once per story: pick how many Willpower the pack restores; that is the Difficulty. Success restores that much Superficial Willpower to everyone (or Aggravated at two for one).'),
  r('CAERN_BUILDING', 'Rite of Caern Building', 'Wisdom + Craft',
    'A lunar month of work to wake a new caern (Difficulty 5, Caern Value 1) or strengthen one (4 + current value). Brutal outcomes summon or anger spirits who must be dealt with. Costs experience to keep.'),
  r('WOLF_REBORN', 'Rite of the Wolf Reborn', 'Renown + Leadership',
    'The pack gives up 3 Rage between them at Difficulty 3 to give a packmate who Lost the Wolf one Rage. A plain failure returns the Rage; a Brutal one loses it. Uses the target’s highest Renown.'),
  r('WHISPERING_FIELD', 'Rite of the Whispering Field', 'Wisdom + Survival',
    'At a caern, Difficulty 2 + 1 per extra participant: for a lunar month participants get two automatic successes on Awareness against intruders around the caern, and similar help tracking them. A Brutal failure spooks the land for a month.'),
  r('SHROUDED_GLEN', 'Rite of the Shrouded Glen', 'Wisdom + Craft',
    'Hide a caern from casual eyes for a lunar month, at 2 + Caern Value: +2 dice to conceal it, −2 dice to stumbling on it. A Brutal failure means rebuilding and waiting a month.'),
  r('PASSAGE', 'Rite of Passage', '', 'The trial a new Garou (or pack) must complete before being accepted.', true),
  r('SATIRE', 'Satire Rite', '', 'A song or skit mocking an offender in front of the sept, often a warning before a Rite of Shame.', true),
  r('ACCOMPLISHMENT', 'Rite of Accomplishment', '', 'A recounting of a Garou’s deeds, where others may challenge the claims without fear of reprisal.', true),
  r('GATHERING_FOR_THE_DEPARTED', 'Gathering for the Departed', '', 'Mourning and honoring a fallen Garou.', true),
  r('WINTER_WOLF', 'Rite of the Winter Wolf', '', 'The farewell of a Garou too old or hurt to fight, who goes off to end their life.', true),
];

const GIFT_BY_KEY = new Map(GIFTS.map((x) => [x.key, x]));
const RITE_BY_KEY = new Map(RITES.map((x) => [x.key, x]));

export function getGift(key: string): Gift | undefined {
  return GIFT_BY_KEY.get(key);
}

export function getRite(key: string): Rite | undefined {
  return RITE_BY_KEY.get(key);
}

/** The lists a Gift appears on, with the Total Renown each asks for. */
export function giftSources(key: string): { group: GiftGroup; totalRenown: number }[] {
  return GIFT_LISTS.filter((l) => l.gifts.includes(key)).map((l) => ({ group: l.group, totalRenown: l.totalRenown }));
}

/**
 * Gifts open to a character of this tribe and auspice, with the Total Renown
 * each needs (the lowest of the lists it is on).
 */
export function giftOptions(tribe: TribeKey | null, auspice: AuspiceKey | null): { gift: Gift; totalRenown: number; groups: GiftGroup[] }[] {
  const open = (group: GiftGroup) => group === 'NATIVE' || group === tribe || group === auspice;
  const found = new Map<string, { gift: Gift; totalRenown: number; groups: GiftGroup[] }>();
  for (const list of GIFT_LISTS) {
    if (!open(list.group)) continue;
    for (const key of list.gifts) {
      const gift = getGift(key);
      if (!gift) continue;
      const prev = found.get(key);
      if (prev) {
        prev.totalRenown = Math.min(prev.totalRenown, list.totalRenown);
        prev.groups.push(list.group);
      } else {
        found.set(key, { gift, totalRenown: list.totalRenown, groups: [list.group] });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.totalRenown - b.totalRenown || a.gift.name.localeCompare(b.gift.name));
}

// Hunter Edges, Perks, Merits and Flaws (house rules, starting from Hunter: The
// Reckoning 5th edition). Names, dots and mechanics follow the core book;
// descriptions are short summaries written for this sheet, not the book's text.
//
// Edges are keyed by the Conviction power rating, not by creature type, so any
// character with Conviction can take them. An Edge has no rating: it is bought
// once (6 xp) and improved with Perks (3 xp each). Pools are written as they read;
// several choices are separated by "|" (the player picks one when taking the Edge).
import { type BaseMerit, CharacterType } from './types';

/** Hunter creeds (stored in MainClass, ids 3xx; keys match MainClass in types.ts). */
export const CREEDS = {
  ENTREPRENEURIAL: 'Entrepreneurial',
  FAITHFUL: 'Faithful',
  INQUISITIVE: 'Inquisitive',
  MARTIAL: 'Martial',
  UNDERGROUND: 'Underground',
} as const;
export type CreedKey = keyof typeof CREEDS;

/** When a creed may add Desperation dice (its Creed Field), in short. */
export const CREED_FIELDS: Record<CreedKey, string> = {
  ENTREPRENEURIAL: 'Building, inventing, upgrading or fixing things during the Hunt.',
  FAITHFUL: 'Any direct clash with the supernatural (physical, social or mental) during the Hunt.',
  INQUISITIVE: 'Getting information during the Hunt: research, break-ins, questioning.',
  MARTIAL: 'Physical fights during the Hunt, against the quarry or anyone else.',
  UNDERGROUND: 'Stealth and deception that serve the Hunt.',
};

/** Hunter drives (stored in SubClass, ids 3xx). */
export const DRIVES = {
  CURIOSITY: 'Curiosity',
  VENGEANCE: 'Vengeance',
  OATH: 'Oath',
  GREED: 'Greed',
  PRIDE: 'Pride',
  ENVY: 'Envy',
  ATONEMENT: 'Atonement',
} as const;
export type DriveKey = keyof typeof DRIVES;

/** What the cell must do to lift Despair, by drive (in short). */
export const DRIVE_REDEMPTIONS: Record<DriveKey, string> = {
  CURIOSITY: 'Learn something new about the quarry.',
  VENGEANCE: 'Hurt the quarry (or one like it), directly or through someone else.',
  OATH: 'Keep the oath, or bring it closer to being fulfilled.',
  GREED: 'Take resources from the quarry or creatures like it.',
  PRIDE: 'Beat the quarry at some kind of contest, directly or not.',
  ENVY: "Win the quarry's favor, or get a sample of what gives it power.",
  ATONEMENT: 'Shield someone (or a cellmate) from the quarry or one like it, taking the risk yourself.',
};

export type EdgeCategory = 'Asset' | 'Aptitude' | 'Endowment';

export interface Perk {
  key: string;
  name: string;
  description: string;
  /** Can be taken more than once (a new skill, creature type or drone each time). */
  repeatable?: boolean;
}

export interface Edge {
  key: string;
  name: string;
  category: EdgeCategory;
  pool: string;
  description: string;
  perks: Perk[];
}

export const EDGE_XP = 6;
export const PERK_XP = 3;

export const EDGES: Edge[] = [
  // Assets
  {
    key: 'ARSENAL',
    name: 'Arsenal',
    category: 'Asset',
    pool: 'Intelligence + Craft|Manipulation + Streetwise',
    description:
      'At the start of a scene, roll at Difficulty 4 to come up with one firearm or melee weapon the public can\'t easily get (no explosives). It lasts for that scene only, needs access to your cache or contact, and can be tried once per scene. Craft if you keep your own gear, Streetwise if you go through contacts.',
    perks: [
      { key: 'TEAM_REQUISITION', name: 'Team Requisition', description: 'Extra copies of the same weapon, one per point of margin.' },
      { key: 'SPECIAL_FEATURES', name: 'Special Features', description: 'Add features (sights, hidden cases and so on) up to the margin.' },
      { key: 'EXOTICS', name: 'Exotics', description: 'Rare weapons and ammunition that exploit a quarry\'s weakness, like silver bullets. Rarer items raise the Difficulty.' },
      { key: 'UNTRACEABLE', name: 'Untraceable', description: 'The weapons can never be traced back to the cell.' },
    ],
  },
  {
    key: 'FLEET',
    name: 'Fleet',
    category: 'Asset',
    pool: 'Intelligence + Technology|Manipulation + Persuasion',
    description:
      'At the start of a scene, roll at Difficulty 4 to provide one civilian or commercial vehicle, from a car to a boat or aircraft (nothing military). It lasts for the scene and can be tried once per scene. It doesn\'t teach anyone to drive or fly it.',
    perks: [
      { key: 'ARMOR', name: 'Armor', description: 'Armored against small arms. Armored aircraft give passengers +2 dice to defend against ranged attacks.' },
      { key: 'PERFORMANCE', name: 'Performance', description: 'Bonus dice equal to the margin (max 3) on chase Drive tests.' },
      { key: 'SURVEILLANCE', name: 'Surveillance', description: 'Hidden surveillance gear: bonus dice equal to the margin (max 3) for stakeouts from the vehicle.' },
      { key: 'UNTRACEABLE', name: 'Untraceable', description: 'The vehicles can never be traced back to the cell.' },
    ],
  },
  {
    key: 'ORDNANCE',
    name: 'Ordnance',
    category: 'Asset',
    pool: 'Composure + Science|Composure + Streetwise',
    description:
      'At the start of a scene, roll at Difficulty 4 to provide one mine or explosive charge for that scene. Needs access to your supplies or contact, once per scene. Science if you build it, Streetwise if you source it.',
    perks: [
      { key: 'MULTIPLE_PAYLOADS', name: 'Multiple Payloads', description: 'Extra copies of the same device, one per point of margin.' },
      { key: 'NON_LETHAL', name: 'Non-Lethal Munitions', description: 'Flashbangs, tear gas and the like. Those caught take a penalty equal to the margin (max 3).' },
      { key: 'EXOTICS', name: 'Exotics', description: 'Unusual payloads that target a quarry\'s weakness, like holy water mist. Rarer ones raise the Difficulty.' },
      { key: 'DISGUISED_DELIVERY', name: 'Disguised Delivery', description: 'Devices look like everyday objects. Spotting them is harder by the margin (max 3).' },
    ],
  },
  {
    key: 'LIBRARY',
    name: 'Library',
    category: 'Asset',
    pool: 'Resolve + Academics',
    description:
      'After about a day of research, roll to learn a clue about the quarry or its kind; a bigger margin gives more and better information. One try per scene, and once it works it can\'t be used again until next session.',
    perks: [
      { key: 'WHERE_THEY_HIDE', name: 'Where They Hide', description: 'Also gain bonus dice equal to the margin (max 3) on one attempt to find the quarry\'s lair.' },
      { key: 'WHO_THEY_ARE', name: 'Who They Are', description: 'Also gain bonus dice equal to the margin (max 3) on one attempt to identify a quarry passing as mundane.' },
      { key: 'HOW_TO_HALT_THEM', name: 'How to Halt Them', description: 'Also gain bonus dice equal to the margin (max 3) on one attempt to ward or hide someone from the quarry.' },
      { key: 'HOW_TO_HARM_THEM', name: 'How to Harm Them', description: 'Also gain bonus dice equal to the margin (max 3) on one attempt to exploit the quarry\'s weakness.' },
    ],
  },
  // Aptitudes
  {
    key: 'IMPROVISED_GEAR',
    name: 'Improvised Gear',
    category: 'Aptitude',
    pool: 'Intelligence + Craft|Intelligence + Technology|Intelligence + Science',
    description:
      'Roll at Difficulty 4 to build a short-lived tool from what\'s at hand: it gives +2 dice to one Skill or makes an otherwise impossible action possible. Takes minutes to hours, not under fire. One item per scene; it stops working when the scene ends.',
    perks: [
      { key: 'FRUGAL', name: 'Frugal', description: 'Carry a kit of odds and ends and you can use the Edge anywhere.' },
      { key: 'MASS_PRODUCTION', name: 'Mass Production', description: 'Make extra identical items, one per point of margin.' },
      { key: 'SPECIALIZATION', name: 'Specialization', description: 'Items for one chosen Skill give +3 dice instead of +2. Once per Skill.', repeatable: true },
      { key: 'SPEED_CRAFTING', name: 'Speed Crafting', description: 'Build under pressure in 3 turns minus the margin (minimum 1).' },
    ],
  },
  {
    key: 'GLOBAL_ACCESS',
    name: 'Global Access',
    category: 'Aptitude',
    pool: 'Intelligence + Technology',
    description:
      'Spend a scene and roll at Difficulty 4 to get into any data on anyone in any system. Reading only, unless you have Perks; offline systems need physical access.',
    perks: [
      { key: 'WATCHING_BIG_BROTHER', name: 'Watching Big Brother', description: 'Edit surveillance footage, adding or removing people.' },
      { key: 'ALL_ACCESS_PASS', name: 'All-Access Pass', description: 'Bypass electronic locks and alarms (Difficulty usually 3 to 5).' },
      { key: 'MONEY_TAP', name: 'Money Tap', description: 'Move money around. Used against a target, lower their Resources by 1 per point of margin for a month. Using it for yourself invites Danger.' },
      { key: 'LETTER_OF_THE_LAW', name: 'The Letter of the Law', description: 'Plant or erase criminal records (Difficulty 3 local to 5+ global).' },
    ],
  },
  {
    key: 'DRONE_JOCKEY',
    name: 'Drone Jockey',
    category: 'Aptitude',
    pool: 'Wits + Technology|Intelligence + Craft',
    description:
      'You own a better-than-commercial drone with two Skills of your choice. Use Wits + Technology for its Skill tests (one die for Skills it lacks). It has 5 health levels (flyers take Aggravated, walkers Superficial). It runs for a day plus the margin of an Intelligence + Science test (Difficulty 2). Repair it with Intelligence + Craft at Difficulty 3, one level per point of margin.',
    perks: [
      { key: 'AUTONOMOUS', name: 'Autonomous', description: 'Program simple behaviors. On auto it rolls a flat 5 dice; complex orders need Resolve + Technology.' },
      { key: 'VARIANTS', name: 'Variants', description: 'Another drone model with its own two Skills. Only one runs at a time unless Autonomous.', repeatable: true },
      { key: 'SPECIALIST_SKILL', name: 'Specialist Skill', description: 'One drone model gains another Skill or tool.', repeatable: true },
      { key: 'ARMAMENTS', name: 'Armaments', description: 'Arm a drone with the equivalent of an SMG or taser (5 dice, or your pool with Specialist Skill).' },
      { key: 'PAYLOAD', name: 'Payload', description: 'Carries far more than its size suggests; big loads give +2 dice to spot it.' },
    ],
  },
  {
    key: 'BEAST_WHISPERER',
    name: 'Beast Whisperer',
    category: 'Aptitude',
    pool: 'Charisma + Animal Ken|Composure + Animal Ken',
    description:
      'Pick an animal type: it is utterly loyal and follows simple commands. Dangerous orders need Charisma + Animal Ken at Difficulty 4. If it dies, train a replacement over a scene with Composure + Animal Ken at Difficulty 4.',
    perks: [
      { key: 'INCORRUPTIBLE', name: 'Incorruptible', description: 'Your animals can\'t be turned against you by supernatural powers.' },
      { key: 'MENAGERIE', name: 'Menagerie', description: 'Add another animal type.', repeatable: true },
      { key: 'COMPLEX_COMMANDS', name: 'Complex Commands', description: 'Complex orders (Charisma + Animal Ken), and understand what they report (Intelligence + Animal Ken).' },
      { key: 'INCOGNITO', name: 'Incognito', description: 'The animal goes unnoticed unless someone is looking for it.' },
    ],
  },
  // Endowments
  {
    key: 'SENSE_THE_UNNATURAL',
    name: 'Sense the Unnatural',
    category: 'Endowment',
    pool: 'Wits + Occult|Wits + Science',
    description:
      'Holding your object of focus, roll (Difficulty 3 to 5 by the creature) to sense whether a supernatural creature is nearby, about the same room. It doesn\'t say who or what. Each extra use in a scene costs 1 Willpower.',
    perks: [
      { key: 'CREATURE_SPECIALIZATION', name: 'Creature Specialization', description: '+2 dice to sense one creature type. Once per type.', repeatable: true },
      { key: 'RANGE', name: 'Range', description: 'Range grows to about a city block.' },
      { key: 'PRECISION', name: 'Precision', description: 'Tell exactly who in the room is supernatural.' },
      { key: 'HANDSFREE', name: 'Handsfree', description: 'No object of focus needed.' },
    ],
  },
  {
    key: 'REPEL_THE_UNNATURAL',
    name: 'Repel the Unnatural',
    category: 'Endowment',
    pool: 'Resolve + Occult|Resolve + Science',
    description:
      'Brandish your object of focus and roll (Difficulty by default half the creature\'s Composure + Resolve). The creature can\'t come closer or attack you in close combat while you stand still. Each turn you move needs another win. If one fails, it can\'t be used on that creature again this scene.',
    perks: [
      { key: 'WARD', name: 'Ward', description: 'Protect everyone within 2 meters, plus 1 meter per point of margin.' },
      { key: 'DAMAGE', name: 'Damage', description: 'Strike with your focus (+0, Aggravated to the creature); then reroll to keep the power up.' },
      { key: 'CREATURE_SPECIALIZATION', name: 'Creature Specialization', description: '+2 dice to repel one creature type. Once per type.', repeatable: true },
      { key: 'HANDSFREE', name: 'Handsfree', description: 'No object of focus needed.' },
    ],
  },
  {
    key: 'THWART_THE_UNNATURAL',
    name: 'Thwart the Unnatural',
    category: 'Endowment',
    pool: 'Composure + Occult|Composure + Science',
    description:
      'Holding your focus and spending 1 Willpower, you are immune to supernatural powers that allow a resistance test, and may roll to resist ones that don\'t. Only powers aimed at you, not physical attacks.',
    perks: [
      { key: 'CREATURE_SPECIALIZATION', name: 'Creature Specialization', description: '+2 dice to resist one creature type. Once per type.', repeatable: true },
      { key: 'WARD', name: 'Ward', description: 'Cover everyone within 2 meters, plus 1 meter per point of margin. You roll and pay for all.' },
      { key: 'RECOGNITION', name: 'Recognition', description: 'When you resist, you learn hints about what the power would have done.' },
      { key: 'HANDSFREE', name: 'Handsfree', description: 'No object of focus needed.' },
    ],
  },
  {
    key: 'ARTIFACT',
    name: 'Artifact',
    category: 'Endowment',
    pool: 'Intelligence + Occult|Intelligence + Science',
    description:
      'A unique item that gives +1 die to one associated Skill (never to its own Edge tests). It can serve as an object of focus. If lost, getting it back takes a story-sized ordeal.',
    perks: [
      { key: 'EMPOWER', name: 'Empower', description: 'Once per scene, roll at Difficulty 4 to raise the bonus to +3. On a failure, take Superficial Willpower damage equal to the shortfall.' },
      { key: 'ATTRACTION', name: 'Attraction', description: 'Monsters (or the org it came from) covet it: +2 dice to ambushes using it as bait.' },
      { key: 'DETECTION', name: 'Detection', description: 'Works like Sense the Unnatural while held.' },
      { key: 'SHIELD', name: 'Shield', description: 'Physical damage from supernatural sources is halved while you carry it.' },
    ],
  },
];

const edgeByKey = new Map(EDGES.map((e) => [e.key, e]));

export function getEdge(key: string): Edge | undefined {
  return edgeByKey.get(key);
}

export function getPerk(edgeKey: string, perkKey: string): Perk | undefined {
  return getEdge(edgeKey)?.perks.find((p) => p.key === perkKey);
}

const H = CharacterType.HUNTER;
let nextId = 3000;
const merit = (header: string, key: string, name: string, min: number, max: number, description: string, isFlaw = false): BaseMerit => ({
  id: nextId++,
  key,
  characterType: H,
  header,
  isFlaw,
  min,
  max,
  name,
  description,
});
const flaw = (header: string, key: string, name: string, min: number, max: number, description: string) =>
  merit(header, key, name, min, max, description, true);

/** Hunter Merits, Backgrounds and Flaws (ids 3000+; never renumber, saves store the id). */
export const HUNTER_MERITS: BaseMerit[] = [
  merit('Linguistics', 'LINGUISTICS', 'Linguistics', 1, 5, 'Each dot is one more language you speak, read and write fluently, beyond your native tongue and the local one.'),
  flaw('Linguistics', 'ILLITERATE', 'Illiterate', 2, 2, 'You can\'t read or write. Academics and Science are capped at 1, with no modern specialties.'),
  merit('Looks', 'BEAUTIFUL', 'Beautiful', 2, 2, '+1 die to Social pools where your looks matter.'),
  merit('Looks', 'STUNNING', 'Stunning', 4, 4, '+2 dice to Social pools where your looks matter.'),
  flaw('Looks', 'UGLY', 'Ugly', 1, 1, '−1 die to Social pools where your looks matter.'),
  flaw('Looks', 'REPULSIVE', 'Repulsive', 2, 2, '−2 dice to Social pools where your looks matter.'),
  merit('Nutritionist', 'SOLO_COOKING', 'Solo Cooking', 1, 1, 'If you cooked for yourself before the session, heal one extra Superficial Health at its start.'),
  merit('Nutritionist', 'CELL_CHEF', 'Cell Chef', 2, 2, 'If you cooked for the cell before the session, everyone who ate heals one extra Superficial Health at its start.'),
  flaw('Psychological', 'LIVING_ON_THE_EDGE', 'Living on the Edge', 2, 2, 'Faced with a risky thrill you haven\'t tried, take −2 dice to everything until you give in or the scene ends.'),
  flaw('Psychological', 'WEAK_WILLED', 'Weak-Willed', 2, 2, 'You can\'t use the active resistance systems against supernatural sway (Charm, Command, Terrify), even when you notice it.'),
  flaw('Substance Abuse', 'ADDICTION', 'Addiction', 1, 1, 'Pick a substance. −1 die to all pools if you didn\'t indulge last scene, except to get your fix.'),
  flaw('Substance Abuse', 'SEVERE_ADDICTION', 'Severe Addiction', 2, 2, 'Pick a substance. −2 dice to all pools if you didn\'t indulge last scene, except to get your fix.'),
  merit('Supernatural Situations', 'UNSEEMLY_AURA', 'Unseemly Aura', 2, 2, 'Monsters sometimes take you for one of their own, or for some other kind of creature. You still count as human for Endowments.'),
  flaw('Supernatural Situations', 'STIGMATA', 'Stigmata', 1, 1, 'You bleed from hands, feet and brow when you take Health (or Willpower) damage, chosen at creation. Can be taken twice, once for each.'),
  flaw('Supernatural Situations', 'CRONES_CURSE', 'Crone\'s Curse', 2, 2, 'A curse aged you: you look at least ten years older and have one less Health box.'),
  merit('Allies', 'ALLIES', 'Allies', 1, 6, 'People who help you, usually once a story. Built from Effectiveness (1–4) plus Reliability (0–2). Not Hunters. Can be bought more than once.'),
  flaw('Allies', 'ENEMIES', 'Enemies', 1, 2, 'People working against you, rated two dots below their Effectiveness. They turn up when the Storyteller likes, at least once a story.'),
  merit('Contacts', 'CONTACTS', 'Contacts', 1, 3, 'People placed to get you information or goods: cheap things at 1, useful at 2, expensive or hard to get at 3.'),
  merit('Fame', 'FAME', 'Fame', 1, 5, 'The public knows you, from a subculture (1) to the whole world (5). Each dot lowers the Difficulty of Social tests with fans by 1, but makes you hard to miss.'),
  flaw('Fame', 'DARK_SECRET', 'Dark Secret', 1, 1, 'Something terrible you did is known only to you and a few motivated enemies.'),
  flaw('Fame', 'INFAMOUS_PARTNER', 'Infamous Partner', 1, 1, 'Someone close to you is infamous, and it rubs off on you.'),
  flaw('Fame', 'INFAMY', 'Infamy', 2, 2, 'You\'re famous for something horrible. Reaction tests get harder, and the authorities may hunt you.'),
  merit('Influence', 'INFLUENCE', 'Influence', 1, 5, 'Pull in one group or region of the city (one dot less across the city), from a respectful hearing (1) to people acting before you ask (5).'),
  flaw('Influence', 'DISLIKED', 'Disliked', 1, 1, '−1 die to Social tests with groups in the city other than your loyal supporters.'),
  flaw('Influence', 'DESPISED', 'Despised', 2, 2, 'One group or region works to thwart you. −2 dice when asking neutral parties for support.'),
  merit('Mask', 'MASK', 'Mask', 1, 2, 'A false identity with papers and history. Passes a state background check at 1, a national one at 2.'),
  merit('Mask', 'ZEROED', 'Zeroed', 1, 1, '(Requires Mask 2) Your real records have been purged. You officially don\'t exist.'),
  merit('Mask', 'COBBLER', 'Cobbler', 1, 1, '(Requires Mask 2) You can make Masks (3 days per dot) or source them (1 day per dot, for a price).'),
  flaw('Mask', 'SERIAL_ERROR', 'Serial Error', 1, 1, 'A records mistake: background checks say you\'re dead, wanted or on a watchlist.'),
  flaw('Mask', 'PERSON_OF_INTEREST', 'Person of Interest', 2, 2, 'Intelligence databases flag you as a possible terrorist, with biometrics, aliases and associates.'),
  merit('Mentor', 'MENTOR', 'Mentor', 1, 5, 'A Hunter (or cell) who advises and covers for you, from a rookie (1) to a legend (5). A group costs one dot more. They won\'t fight your battles.'),
  flaw('Mentor', 'ADVERSARY', 'Adversary', 1, 3, 'A rival Hunter or cell who wants you to fail. They count as two dots higher than the Flaw.'),
  merit('Resources', 'RESOURCES', 'Resources', 1, 5, 'Income and assets, from paycheck to paycheck (1) to anything money can buy (5). Say where it comes from.'),
  flaw('Resources', 'DESTITUTE', 'Destitute', 1, 1, 'No money and no home.'),
  merit('Retainers', 'RETAINERS', 'Retainers', 1, 3, 'Loyal helpers: a Weak tag-along (1), an Average sidekick (2) or a Gifted aide who handles problems alone (3).'),
  flaw('Retainers', 'STALKERS', 'Stalkers', 1, 1, 'You attract people who get far too attached. Get rid of one and another appears.'),
  merit('Safe House', 'SAFE_HOUSE', 'Safe House', 1, 3, 'A more secure, private base. Each dot adds +1 Difficulty (or a die to resist) for finding or breaching it, and +1 die to notice danger there.'),
  merit('Safe House', 'HIDDEN_ARMORY', 'Hidden Armory', 1, 5, 'Each dot stores one pistol and one long gun with ammunition, well hidden.'),
  merit('Safe House', 'PANIC_ROOM', 'Panic Room', 1, 5, 'Holds two people, breach (or escape) Difficulty 5. Each extra dot doubles capacity or adds +1 Difficulty. Not in small safe houses.'),
  merit('Safe House', 'WATCHMEN', 'Watchmen', 1, 5, 'Each dot adds four Average guards and one Gifted boss. They don\'t know about the supernatural.'),
  merit('Safe House', 'LABORATORY', 'Laboratory', 1, 5, 'Each dot adds a die to one Science or Technology specialty there. Not in small safe houses.'),
  merit('Safe House', 'LUXURY', 'Luxury', 1, 1, '+2 dice to Social tests with guests. Without Resources 3, it was gained illegally.'),
  merit('Safe House', 'POSTERN', 'Postern', 1, 5, 'A hidden way out. Each dot adds a die to evade surveillance near the safe house.'),
  merit('Safe House', 'SECURITY_SYSTEM', 'Security System', 1, 5, 'Each dot adds a die to resist or detect break-ins.'),
  merit('Safe House', 'SURGERY', 'Surgery', 1, 1, 'A field surgery: +2 dice to relevant tests (usually Medicine) there. Not in small safe houses.'),
  flaw('Safe House', 'NO_SAFE_HOUSE', 'No Safe House', 1, 1, 'Wherever you sleep, you have no expectation of security.'),
  flaw('Safe House', 'CREEPY', 'Creepy', 1, 1, 'It looks like a monster\'s lair. −2 dice to put human guests at ease there.'),
  flaw('Safe House', 'HAUNTED', 'Haunted', 1, 5, 'Something supernatural you don\'t control lives there. At least a 1-die bonus or penalty per dot to affected pools.'),
  flaw('Safe House', 'COMPROMISED', 'Compromised', 2, 2, 'It\'s been raided before. Intruders and spies get +2 dice against it.'),
  merit('Status', 'STATUS', 'Status', 1, 5, 'Standing among one faction of Hunters, from known (1) to a luminary (5). Doesn\'t carry to other factions or to monsters.'),
  flaw('Status', 'SUSPECT', 'Suspect', 1, 1, 'You crossed a faction: −2 dice to Social tests with it until you make amends.'),
  flaw('Status', 'SHUNNED', 'Shunned', 2, 2, 'One faction loathes you and works against you.'),
];

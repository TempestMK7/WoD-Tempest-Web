// Beast Merits (house rules, starting from Beast: The Primordial, Chronicles of
// Darkness). Names, dots and mechanics follow the core book, with CoD stats
// converted to this sheet's (see beast.ts); descriptions are short summaries
// written for this sheet, not the book's text. The book has no Flaws: a Merit's
// drawback is part of its description. Shown to any character with a Lair
// rating (see availableMerits).
import { type BaseMerit, CharacterType } from './types';

let nextId = 4000;
const merit = (header: string, key: string, name: string, min: number, max: number, description: string): BaseMerit => ({
  id: nextId++,
  key,
  characterType: CharacterType.BEAST,
  header,
  isFlaw: false,
  min,
  max,
  name,
  description,
});

/** Beast Merits (ids 4000+; never renumber, saves store the id). */
export const BEAST_MERITS: BaseMerit[] = [
  // Social
  merit('Social', 'BEAST_ALLIES', 'Allies', 1, 5, 'A group that helps you; take it once per group. Favors up to your rating each chapter are free; beyond that roll Manipulation + Persuasion + Allies minus the favor\'s rating, and lose a dot either way.'),
  merit('Social', 'ALTERNATE_IDENTITY', 'Alternate Identity', 1, 3, 'A second identity: a costume and alias (1), backed by papers (2), or able to pass deep official checks (3). +1 die (+2 at 3 dots) to Subterfuge defending it. Can be bought once per identity.'),
  merit('Social', 'ANONYMITY', 'Anonymity', 1, 5, 'You live off the grid: paper-trail searches for you take −1 per dot. Can\'t have Fame, and may limit Status.'),
  merit('Social', 'BARFLY', 'Barfly', 2, 2, '(Requires Etiquette 2) You belong in any bar or party without a roll; rolls to spot you as an outsider take your Etiquette as a penalty.'),
  merit('Social', 'BEAST_CONTACTS', 'Contacts', 1, 1, 'A source of information (not services) in one field. Ask with Manipulation + a Social Skill, modified −3 to +3 by relevance, danger and goodwill. Buy once per source.'),
  merit('Social', 'BEAST_FAME', 'Fame', 1, 3, 'Known locally (1), regionally (2) or worldwide (3) for something: +1 die per dot to Social rolls with those who know you. Rolls to find or identify you get the same bonus. Can\'t have Anonymity.'),
  merit('Social', 'FAME_ADVANCED', 'Fame (Advanced)', 1, 3, '(Requires Beast, Fame at least this high) Your Horror\'s legend counts as extra Fame with humans, and acting in line with your reputation can give them a Condition you agree on with the Storyteller. Heroes add these dots to stalking you.'),
  merit('Social', 'FAST_TALKING', 'Fast-Talking', 1, 5, '(Style; requires Manipulation 3, Subterfuge 2) 1: marks resisting your Social actions take −1 Resolve or Composure. 2: apply any relevant Specialty to a Social roll. 3: reroll one failed Subterfuge roll per scene. 4: spend Willpower after opening a Door by talking to open another. 5: when a mark regains Willpower from a Vice near you, roll Manipulation + Subterfuge to open a Door at once.'),
  merit('Social', 'INSPIRING', 'Inspiring', 3, 3, '(Requires Charisma 3) Rally a group with Charisma + Performance (−1 small clique, −2 small crowd, −3 large crowd): they gain Inspired, or Willpower for Storyteller characters. Not on yourself.'),
  merit('Social', 'BEAST_MENTOR', 'Mentor', 1, 5, 'A teacher who wants something in return, scaled to the dots. Pick three Skills (Resources can replace one). Once per session ask a favor in those; any roll counts as successes equal to the dots.'),
  merit('Social', 'BEAST_RESOURCES', 'Resources', 1, 5, 'Disposable income, from pocket money (1) to filthy rich (5). Once per chapter get an item of Availability up to your dots; one higher costs a dot for a month; two lower is unlimited.'),
  merit('Social', 'BEAST_RETAINER', 'Retainer', 1, 5, 'A loyal follower; dots measure competence. Rolls in their field use twice the dots, anything else the dots. Buy once per retainer.'),
  merit('Social', 'BEAST_STATUS', 'Status', 1, 5, 'Standing in one group: add it to Social rolls with those under your sway, and use the group\'s resources. Needs upkeep and duties, or you lose access to the dots.'),
  merit('Social', 'STRIKING_LOOKS', 'Striking Looks', 1, 2, '+1 die per dot to Social rolls your look affects. Rolls to spot, notice or remember you get the same bonus.'),
  merit('Social', 'STRIKING_LOOKS_ADVANCED', 'Striking Looks (Advanced)', 2, 2, '(Requires Beast, Striking Looks 2) Your look is iconic: when it applies, the roll is rote as well as +2.'),
  merit('Social', 'SYMPATHETIC', 'Sympathetic', 2, 2, 'At the start of Social maneuvering, accept a Condition such as Leveraged, Swooning or Vulnerable to remove two of the target\'s Doors.'),
  merit('Social', 'TRUE_FRIEND', 'True Friend', 3, 3, 'A friend who won\'t betray you and can\'t be killed off without your say. Rolls to turn them against you take −5. Once per story, regain 1 Willpower from time with them.'),
  merit('Social', 'SMALL_UNIT_TACTICS', 'Small Unit Tactics', 2, 2, '(Requires Charisma 3) Once per scene, spend Willpower and an instant action on a pre-planned coordinated action: up to Charisma characters share the +3 Willpower bonus.'),

  // Mental
  merit('Mental', 'AREA_OF_EXPERTISE', 'Area of Expertise', 1, 1, '(Requires Resolve 2 and a Specialty) One Specialty gives +2 instead of +1.'),
  merit('Mental', 'COMMON_SENSE', 'Common Sense', 3, 3, 'Once per chapter, roll Wits + Composure to ask the Storyteller one question about a course of action (worst choice, what you stand to lose, safest choice, or whether a lead is worthless); two on an exceptional success.'),
  merit('Mental', 'DANGER_SENSE', 'Danger Sense', 2, 2, '+2 to reflexive Wits + Composure rolls to detect an ambush.'),
  merit('Mental', 'DANGER_SENSE_ADVANCED', 'Danger Sense (Advanced)', 2, 2, '(Requires Beast, Danger Sense) When you spot an ambush, your initiative becomes the ambusher\'s + 1, and on the first turn you get +2 Defense and full Defense against every attack.'),
  merit('Mental', 'DIRECTION_SENSE', 'Direction Sense', 1, 1, 'You always know where you are and which way you face; no penalties to navigate.'),
  merit('Mental', 'DIRECTION_SENSE_ADVANCED', 'Direction Sense (Advanced)', 2, 2, '(Requires Beast, Direction Sense) You know the direction of any person, place or thing you have directly sensed.'),
  merit('Mental', 'DIRECTION_SENSE_EPIC', 'Direction Sense (Epic)', 2, 2, '(Requires Direction Sense (Advanced)) Sense where and when a destroyed thing you sensed last existed, and for a turn and 1 Willpower, look back in time from where you stand to a time you name.'),
  merit('Mental', 'EIDETIC_MEMORY', 'Eidetic Memory', 2, 2, 'No rolls to remember what you experienced, and +2 to Intelligence + Composure (or Skill) to recall fine details.'),
  merit('Mental', 'EIDETIC_MEMORY_ADVANCED', 'Eidetic Memory (Advanced)', 1, 1, '(Requires Beast, and Eidetic Memory or Mimir\'s Wisdom) Remembering is exceptional on 3 successes, and you can take Mental and Social actions on remembered scenes (say, Wits + Insight on an old conversation).'),
  merit('Mental', 'ENCYCLOPEDIC_KNOWLEDGE', 'Encyclopedic Knowledge', 2, 2, 'Pick a Skill. Roll Intelligence + Wits whenever it comes up to learn a relevant fact, even with no dots in it; explain how you know.'),
  merit('Mental', 'FIST_OF_NIGHTMARES', 'Fist of Nightmares', 2, 2, '(Requires Beast, Brawl 2, Occult 2) Spend Willpower and roll a single-target Nightmare to store it; the first person you touch that scene suffers it, minus one success per two dots of their resisting trait.'),
  merit('Mental', 'GOOD_TIME_MANAGEMENT', 'Good Time Management', 1, 1, '(Requires Academics 2 or Science 2) Halve the time between rolls on extended actions.'),
  merit('Mental', 'GUILTY_PLEASURE', 'Guilty Pleasure', 1, 1, '(Requires Beast) Pick an embarrassing indulgence. Indulging it while regaining Satiety gives +1 Satiety and 1 Willpower, and the Guilty Condition.'),
  merit('Mental', 'HUNGER_MANAGEMENT', 'Hunger Management', 1, 3, '(Requires Beast, Resolve 3) Add or remove one die per dot from the Satiety roll when your Horror feeds.'),
  merit('Mental', 'INDOMITABLE', 'Indomitable', 2, 2, '(Requires Resolve 3) +2 dice to contest supernatural influence on your thoughts or emotions, or −2 to the power\'s pool when it is resisted.'),
  merit('Mental', 'INTERDISCIPLINARY_SPECIALTY', 'Interdisciplinary Specialty', 1, 1, '(Requires a Skill at 3 with a Specialty) Use that Specialty\'s +1 with any Skill you have a dot in, when it makes sense.'),
  merit('Mental', 'IRON_WILL', 'Iron Will', 2, 2, '(Requires Resolve 4) When spending Willpower to resist in a Social interaction, add Resolve instead of the usual bonus, with 8-again on contested rolls.'),
  merit('Mental', 'BEAST_LANGUAGE', 'Language', 1, 1, 'Speak, read and write one more language. Buy once per language.'),
  merit('Mental', 'LIBRARY', 'Library', 1, 3, 'A library on one Mental Skill: add the dots to extended rolls with it. Buy once per Skill; can be shared.'),
  merit('Mental', 'LIBRARY_ADVANCED', 'Library (Advanced)', 1, 5, '(Requires Library 3, and a Safe Place of this rating or a Chamber of your Lair given over to it) One secret supernatural topic per dot; consulting it gives the Informed Condition once per story per topic. Lost if its Chamber collapses.'),
  merit('Mental', 'MULTI_LINGUAL', 'Multi-Lingual', 1, 1, 'Speak two languages conversationally, and read them with Intelligence + Academics.'),
  merit('Mental', 'PATIENT', 'Patient', 1, 1, 'Two extra rolls on extended actions.'),
  merit('Mental', 'SPOOR', 'Spoor', 1, 5, '(Can\'t have Fame) You leave false trails. Each dot, once per story: cancel a turn of a Hero\'s pursuit, remove a roll from their investigation, or give −1 to Heroic Tracking. Spend several at once.'),
  merit('Mental', 'TASTE', 'Taste', 1, 1, '(Requires Craft 2 and a Craft or Performance Specialty) Appraise art and craft; Wits + Skill gives one insight (hidden meaning, the maker\'s feeling, its weak point, who it moves most, how to appreciate it) or +1 Social with its admirers per success.'),
  merit('Mental', 'TRAINED_OBSERVER', 'Trained Observer', 1, 3, '(Requires Wits 3 or Composure 3) Perception rolls get 9-again at 1 dot, 8-again at 3 dots.'),
  merit('Mental', 'UNSEEN_SENSE', 'Unseen Sense', 2, 2, '(Humans only; not Beasts or Heroes) Sense one kind of supernatural creature nearby. Once per chapter, accept Spooked to pinpoint it, unless it is hiding its nature with a power.'),

  // Physical
  merit('Physical', 'DEFENSIVE_COMBAT', 'Defensive Combat', 1, 1, '(Requires Brawl 1 or Melee 1) Use Brawl or Melee (with a weapon in hand) for Defense instead of Athletics. Buy once for each.'),
  merit('Physical', 'DEMOLISHER', 'Demolisher', 1, 3, '(Requires Strength 3 or Intelligence 3) Ignore one point of an object\'s Durability per dot.'),
  merit('Physical', 'DOUBLE_JOINTED', 'Double Jointed', 2, 2, '(Requires Dexterity 3) Slip mundane bonds without a roll; while not acting aggressively, grapplers take your Dexterity as a penalty.'),
  merit('Physical', 'DOUBLE_JOINTED_ADVANCED', 'Double Jointed (Advanced)', 1, 1, '(Requires Beast, Double Jointed) Squeeze your whole body through any gap your head fits in, in a turn, and grapplers always take your Dexterity as a penalty.'),
  merit('Physical', 'EPIC_POTENTIAL', 'Epic Potential', 1, 1, '(Requires Beast) Pick an Attribute: it can go one dot above your normal maximum. Once only.'),
  merit('Physical', 'FAST_REFLEXES', 'Fast Reflexes', 1, 3, '(Requires Wits 3 or Dexterity 3) +1 Initiative per dot.'),
  merit('Physical', 'FAST_REFLEXES_ADVANCED', 'Fast Reflexes (Advanced)', 1, 1, '(Requires Beast, Fast Reflexes 3) Roll initiative twice and keep the better.'),
  merit('Physical', 'FLEET_OF_FOOT', 'Fleet of Foot', 1, 3, '(Requires Athletics 2) +1 Speed per dot, and pursuers on foot take −1 per dot.'),
  merit('Physical', 'GIANT', 'Giant', 3, 3, 'You are huge: Size 6, one more Health. Clothes and tight spaces are a problem.'),
  merit('Physical', 'GIANT_ADVANCED', 'Giant (Advanced)', 2, 2, '(Requires Beast, Giant) Unnaturally dense: Satiety is a penalty to knocking you down or lifting you, and anything that rams you takes Satiety in Structure damage. Floors may give; stealth suffers.'),
  merit('Physical', 'HEAVY_WEAPONS', 'Heavy Weapons', 1, 5, '(Style; requires Stamina 3, Strength 3, Athletics 2, Melee 2) Two-handed weapons. 1: trade 3 attack dice for +1 weapon damage. 2: standing your ground, anyone closing takes 1 lethal and a Defense penalty. 3: give up Defense; damage dealt is a penalty to the target\'s next turn. 4: spend Willpower to add weapon damage as armor (not against guns). 5: spend Willpower for +1 aggravated on hits.'),
  merit('Physical', 'IRON_SKIN', 'Iron Skin', 1, 2, '(Requires Brawl 2, Stamina 3) Armor 1 or 2 against bashing; spend Willpower when hit to turn that much lethal into bashing.'),
  merit('Physical', 'IRON_SKIN_ADVANCED', 'Iron Skin (Advanced)', 1, 2, '(Requires Beast, Stamina 4) Armor equal to the dots against bashing and lethal; at 2 dots, spend Willpower to downgrade 1 aggravated to lethal. Not against Anathemas.'),
  merit('Physical', 'IRON_SKIN_EPIC', 'Iron Skin (Epic)', 2, 2, '(Requires Beast, Stamina 5) Ignore the first point of damage from any source but an Anathema.'),
  merit('Physical', 'KILLER_INSTINCT', 'Killer Instinct', 1, 3, '(Requires Composure 3, Medicine 1, Wits 3) Spend an instant action sizing up a target, then split the dots on attacks against it: ignore 1/1 armor, turn 1 bashing to lethal, or ignore 1 Defense.'),
  merit('Physical', 'KILLER_INSTINCT_ADVANCED', 'Killer Instinct (Advanced)', 1, 3, '(Requires Beast, Killer Instinct 3) The basic Merit needs no action. Size up a target for a turn, then split these dots on Athletics, Brawl, Firearms or Melee attacks: turn 1 lethal to aggravated, destroy 1/1 mundane armor, or ignore 2 Defense and a called-shot penalty.'),
  merit('Physical', 'PARKOUR', 'Parkour', 1, 5, '(Style; requires Dexterity 3, Athletics 2) 1: subtract Parkour from successes needed in foot chases and ignore that much environmental penalty. 2: an extra success and threshold against falling damage. 3: run 10 feet + 5 per Athletics up walls without a roll. 4: spend Willpower to make one run, jump or climb rote (no Defense that turn). 5: after meditating, take Athletics actions reflexively once a turn; Willpower in a chase gives three successes.'),
  merit('Physical', 'QUICK_DRAW', 'Quick Draw', 1, 1, '(Requires Wits 3 and a Specialty in the weapon) Draw or holster that weapon reflexively.'),
  merit('Physical', 'RELENTLESS_ASSAULT', 'Relentless Assault', 1, 5, '(Style; requires Strength 3, Stamina 3, Brawl 2) 1: +3 Initiative on the first turn if attacking all-out. 2: keep Defense against one chosen target during all-out attacks. 3: drop a die for +1 weapon damage. 4: 1/1 armor on turns you attack all-out. 5: when you fill someone\'s last Health box with lethal or aggravated, spend Willpower to attack another target in reach.'),
  merit('Physical', 'BEAST_SAFE_PLACE', 'Safe Place', 1, 5, 'A secure refuge (several characters can pool dots): Initiative bonus equal to the dots there, and breaking in takes that as a penalty. With Craft 1, traps can deal up to the dots in lethal (avoided with Dexterity + Larceny minus the dots).'),
  merit('Physical', 'SLEIGHT_OF_HAND', 'Sleight of Hand', 2, 2, '(Requires Larceny 3) One Larceny instant action per turn is reflexive, and goes unnoticed unless someone is watching for it.'),
  merit('Physical', 'SMALL_FRAMED', 'Small-Framed', 2, 2, 'Size 4, one less Health, +2 to hide or go unnoticed and wherever being small helps. Character creation only.'),
];

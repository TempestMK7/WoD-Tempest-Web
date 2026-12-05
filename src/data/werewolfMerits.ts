// Werewolf Merits, Backgrounds and Flaws (house rules, starting from Werewolf: The
// Apocalypse 5th edition). Names, dots and mechanics follow the core book;
// descriptions are short summaries written for this sheet, not the book's text.
// Shown to any character with a Renown rating (see availableMerits).
import { type BaseMerit, CharacterType } from './types';

let nextId = 2000;
const merit = (header: string, key: string, name: string, min: number, max: number, description: string, isFlaw = false): BaseMerit => ({
  id: nextId++,
  key,
  characterType: CharacterType.WEREWOLF,
  header,
  isFlaw,
  min,
  max,
  name,
  description,
});
const flaw = (header: string, key: string, name: string, min: number, max: number, description: string) =>
  merit(header, key, name, min, max, description, true);

/** Werewolf Merits, Backgrounds and Flaws (ids 2000+; never renumber, saves store the id). */
export const WEREWOLF_MERITS: BaseMerit[] = [
  merit('Caern', 'CAERN_ACCESS', 'Caern Access', 1, 1, 'You may use one caern of another sept, so long as you don\'t disturb its work or endanger it.'),
  merit('Caern', 'AWAKENED_CAERN', 'Awakened Caern', 5, 5, 'Add one to the value of the first caern you join or find. Doesn\'t stack; pack members may pool dots toward it.'),
  flaw('Caern', 'CAERN_PARIAH', 'Caern Pariah', 1, 1, 'You\'re unwelcome at every caern on your turf except your own sept\'s. Access costs dangerous favors or stealth, and getting caught means violence.'),
  merit('Day Job', 'DAY_JOB', 'Day Job', 1, 1, 'Steady work (or the look of it): +1 die to pools that use it to hide what you are.'),
  merit('Day Job', 'CORROBORATED_DAY_JOB', 'Corroborated Day Job', 2, 2, 'As Day Job, and your coworkers back up your story: +2 dice instead.'),
  merit('Linguistics', 'LINGUISTICS', 'Linguistics', 1, 5, 'Each dot is one more language you speak, read and write fluently, beyond your native tongue and the local one.'),
  flaw('Linguistics', 'ILLITERATE', 'Illiterate', 2, 2, 'You can\'t read or write. Academics and Science are capped at 1, with no modern specialties.'),
  merit('Looks', 'CLEMENT_LUPUS', 'Clement Lupus', 1, 1, 'Your lupus form passes for a big dog. Humans don\'t take you for a wolf without a reason to.'),
  merit('Looks', 'BEAUTIFUL', 'Beautiful', 2, 2, '+1 die to Social pools where your looks matter.'),
  merit('Looks', 'STUNNING', 'Stunning', 4, 4, '+2 dice to Social pools where your looks matter.'),
  flaw('Looks', 'UGLY', 'Ugly', 1, 1, '−1 die to Social pools where your looks matter.'),
  flaw('Looks', 'REPULSIVE', 'Repulsive', 2, 2, '−2 dice to Social pools where your looks matter.'),
  merit('Safe House', 'OBSCURE_SAFE_HOUSE', 'Obscure Safe House', 2, 2, 'Anyone searching for you (or those with you) there takes −2 dice. Not a caern.'),
  merit('Safe House', 'SECURE_SAFE_HOUSE', 'Secure Safe House', 2, 2, '+2 dice to notice or resist break-ins. Can be taken along with Obscure Safe House.'),
  flaw('Substance Abuse', 'ADDICTION', 'Addiction', 1, 1, 'Pick a substance. −1 die to all pools if you didn\'t indulge last scene, except to get your fix.'),
  flaw('Substance Abuse', 'HOPELESS_ADDICTION', 'Hopeless Addiction', 2, 2, 'Pick a substance. −2 dice to all pools if you didn\'t indulge last scene, except to get your fix.'),
  merit('Supernatural Situations', 'MOON_QUICKENED', 'Moon-Quickened', 1, 1, 'The first time you howl at the moon each night, heal one Superficial Willpower damage.'),
  merit('Supernatural Situations', 'MOON_RILED', 'Moon-Riled', 3, 3, 'The first time you howl at the moon each night, gain one Rage.'),
  flaw('Supernatural Situations', 'FOLKLORIC_BANE', 'Folkloric Bane', 1, 1, 'Something from folklore deals you Aggravated damage: holy water (as fire), a true believer\'s weapon, moonstone, or another bane you agree on.'),
  flaw('Supernatural Situations', 'FOLKLORIC_BLOCK', 'Folkloric Block', 1, 1, 'You must shy away from something (wolfsbane, holy symbols, brandished silver, your old name said three times…) or spend 1 Willpower to push past it. Each block is its own Flaw.'),
  flaw('Supernatural Situations', 'FOLKLORIC_TELL', 'Folkloric Tell', 1, 1, 'Something uncanny marks you (phantom howls, a wolf\'s shadow, spoiling milk…). Those who notice give you −1 die on Social tests other than Intimidation. Each tell is its own Flaw.'),
  flaw('Supernatural Situations', 'CRONES_CURSE', 'Crone\'s Curse', 2, 2, 'A curse or a late First Change has worn you down: one less Health box.'),
  flaw('Supernatural Situations', 'MOON_THRALL', 'Moon-Thrall', 2, 2, 'The first time you see the moon each night, you must shift to glabro or hispo (with the usual Rage checks).'),
  merit('Allies', 'ALLIES', 'Allies', 1, 6, 'People who help you, usually once a story. Built from Effectiveness (1–4) plus Reliability (0–3). Not Garou or spirits. Can be bought more than once.'),
  flaw('Allies', 'ENEMIES', 'Enemies', 1, 2, 'People working against you, rated two dots below their Effectiveness. They turn up when the Storyteller likes, at least once a story.'),
  flaw('Allies', 'STALKER', 'Stalker', 1, 1, 'You attract people who get far too attached. Get rid of one and another appears.'),
  merit('Contacts', 'CONTACTS', 'Contacts', 1, 3, 'People placed to get you information: common but specialized at 1, privileged at 2, critical or classified at 3.'),
  merit('Fame', 'FAME', 'Fame', 1, 5, 'The public knows you, from a subculture (1) to the whole world (5). Each dot lowers the Difficulty of Social tests with your audience by 1, but makes you hard to miss.'),
  flaw('Fame', 'DARK_SECRET', 'Dark Secret', 1, 1, 'Something terrible you did is known only to you and a few motivated foes.'),
  flaw('Fame', 'INFAMOUS_PARTNER', 'Infamous Partner', 1, 1, 'Someone close to you is infamous, and it rubs off on you.'),
  flaw('Fame', 'INFAMY', 'Infamy', 2, 2, 'You\'re famous for something horrible. Reaction tests get harder, and the authorities may hunt you on sight.'),
  merit('Mask', 'MASK', 'Mask', 1, 2, 'A false identity with papers and history. Passes a state background check at 1, a national one at 2.'),
  merit('Mask', 'ZEROED', 'Zeroed', 1, 1, '(Requires Mask 2) Your real records have been purged. You officially don\'t exist.'),
  merit('Mask', 'COBBLER', 'Cobbler', 1, 1, '(Requires Mask 2) You can make Masks (3 days per dot) or source them (1 day per dot, for a price).'),
  flaw('Mask', 'SERIAL_ERROR', 'Serial Error', 1, 1, 'A records mistake: background checks say you\'re dead, wanted or on a watchlist.'),
  flaw('Mask', 'PERSON_OF_INTEREST', 'Person of Interest', 2, 2, 'Intelligence databases flag you as a possible terrorist, with biometrics, aliases and associates.'),
  merit('Mentor', 'MENTOR', 'Mentor', 1, 5, 'A Garou (or pack, or spirit) who advises and covers for you, rated by their highest Renown, up to a legend or a lesser Incarna (5). They won\'t fight your battles.'),
  flaw('Mentor', 'ADVERSARY', 'Adversary', 1, 3, 'A rival Garou or pack who wants you to fail. They count as two dots higher than the Flaw.'),
  merit('Resources', 'RESOURCES', 'Resources', 1, 5, 'Wealth and assets, from paycheck to paycheck (1) to ultra-rich (5). Once per session add your rating to a fitting pool. Say where it comes from.'),
  flaw('Resources', 'DESTITUTE', 'Destitute', 1, 1, 'No money and no home.'),
  merit('Spirit Pact', 'SPIRIT_PACT', 'Spirit Pact', 1, 5, 'A lesser spirit is your ally and helps when summoned, rated by its Power (1–5). It can teach any Gifts it knows.'),
  merit('Spirit Pact', 'SPIRIT_COMPANION', 'Companion', 2, 2, 'Your pact spirit follows you everywhere, though without a host you can only talk to it across the Gauntlet.'),
  merit('Spirit Pact', 'SPIRIT_HOST', 'Host', 1, 1, 'Your pact spirit has a lasting body (an animal, trees, screens…) and can deal with the physical world.'),
  flaw('Spirit Pact', 'PACT_CONDITION', 'Pact Condition', 1, 1, 'The pact needs you to do or avoid something. Break it and the spirit won\'t help until you do penance.'),
  merit('Talisman', 'TALISMAN', 'Talisman', 1, 5, 'An object other Garou respect: a klaive (3, talen 1), harmony flute (3), wind whistle (3), apeskin (4), partridge wing (2), spirit-catcher, shadowshard…'),
];

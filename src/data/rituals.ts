// Blood Sorcery Rituals and Oblivion / Necromancy Ceremonies: abilities a
// vampire buys one by one (Purchasable Abilities on the sheet). Names, levels,
// costs and pools follow the V5 books as the VtM Paradox wiki lists them;
// descriptions are short summaries written for this sheet.
//
// House rule: Oblivion is split back into Oblivion (shadows, the Abyss, passing
// the veil) and Necromancy (the dead, wraiths, life and the soul). Each ceremony
// belongs to one of them, judged from its prerequisite power. In the data,
// Oblivion is the general ability SHADOW.
import type { GeneralAbilityKey } from './types';

export type RitualDiscipline = Extract<GeneralAbilityKey, 'BLOOD_SORCERY' | 'SHADOW' | 'NECROMANCY'>;
export const RITUAL_DISCIPLINES: readonly RitualDiscipline[] = ['BLOOD_SORCERY', 'SHADOW', 'NECROMANCY'];

export interface Ritual {
  key: string;
  name: string;
  discipline: RitualDiscipline;
  level: number;
  /** Rouse Checks and anything else it costs to perform. */
  cost: string;
  /** "" when nothing is rolled; "|" between alternatives. */
  pool: string;
  /** A ceremony's prerequisite power, or the cult / city a ritual comes from. */
  requires: string;
  description: string;
}

/** Each Ritual or Ceremony costs its level × 3 xp. */
export const RITUAL_XP_PER_LEVEL = 3;

const keyOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const ROUSE = '1 Rouse Check';
const BS = 'Intelligence + Blood Sorcery';

function ritual(level: number, name: string, description: string, opts: { cost?: string; pool?: string; requires?: string } = {}): Ritual {
  return { key: keyOf(name), name, discipline: 'BLOOD_SORCERY', level, cost: opts.cost ?? ROUSE, pool: opts.pool ?? BS, requires: opts.requires ?? '', description };
}

function ceremony(discipline: 'SHADOW' | 'NECROMANCY', level: number, name: string, requires: string, description: string, opts: { cost?: string; vs?: string } = {}): Ritual {
  const pool = `Resolve + ${discipline === 'SHADOW' ? 'Oblivion' : 'Necromancy'}${opts.vs ? ` vs ${opts.vs}` : ''}`;
  return { key: keyOf(name), name, discipline, level, cost: opts.cost ?? ROUSE, pool, requires, description };
}

const O = 'SHADOW' as const;
const N = 'NECROMANCY' as const;

export const RITUALS: Ritual[] = [
  // ---- Blood Sorcery, level 1 ----
  ritual(1, 'Astromancy', "Read a subject's Skills, Desires and Convictions in the stars. +1 die if you know their birth or Embrace date."),
  ritual(1, 'Beelzebeatit', 'Animals shun the warded area. Creatures under someone’s control can still be sent in.', { requires: 'Sabbat' }),
  ritual(1, 'Bind the Accusing Tongue', 'Stop someone from saying anything bad about you. They can break it with Composure + Resolve.'),
  ritual(1, 'Blood Apocrypha', 'Hide a message in blood or a vessel. The first to taste it gets it if they are the intended recipient or have A Taste for Blood.'),
  ritual(1, 'Blood Walk', "Taste a subject's blood to learn their generation, name and sire. The subject makes a Rouse Check to fuel it."),
  ritual(1, 'Bloody Message', 'A message appears to a chosen kind of person and vanishes once read. Roll when enchanting the surface.'),
  ritual(1, 'Blood to Water', 'Turn blood into water, wiping out every trace of it.'),
  ritual(1, 'Clinging of the Insect', 'Climb walls and ceilings like an insect, using both hands and feet.'),
  ritual(1, 'Coax the Garden', 'Nearby plants lash out at anyone but you.', { requires: 'Bahari' }),
  ritual(1, 'Craft Bloodstone', 'Make a stone you can always track. You can keep as many as your Resolve.'),
  ritual(1, 'Douse the Fear', 'Lose your fear of fire for the rest of the scene.', { requires: 'Church of Caine' }),
  ritual(1, 'Enrich the Blood', 'Make a mortal more nourishing to feed on. Doesn’t work on Kindred vitae.'),
  ritual(1, 'Herd Ward (Minor)', 'Ward one member of your herd; roll when someone else feeds on them.'),
  ritual(1, 'Letter Ward', 'Ward a letter; roll if anyone but the intended recipient opens it.'),
  ritual(1, 'Revealing the Crimson Trail', 'Reveal where blood has been spilled. Very old traces need Resolve + Awareness.'),
  ritual(1, 'Seal the Brand', 'Make a tattoo on a vampire permanent, at the cost of 1 Superficial damage.'),
  ritual(1, 'Shared Memory', "Watch another's Memoriam with them. You can advise but not change what happens."),
  ritual(1, 'Wake with Evening’s Freshness', 'Wake from day sleep at any sign of danger. Roll only when real danger comes.'),
  ritual(1, 'Ward Against Ghouls', 'A ward that harms ghouls who cross it (standard ward rules).'),
  ritual(1, 'Blood Missive', 'Send a message through blood; the first to taste it receives it as if meant for them.'),
  ritual(1, 'Sanguine Tidings', 'A message appears on a mirror when a chosen kind of person comes near, and fades once read.', { cost: '--' }),
  ritual(1, 'Preservation', 'Protect an item from age, weather and small accidents (not deliberate damage).'),
  ritual(1, 'Rite of Introduction', "Broadcast your introduction to every Foundation of the Chantry in the city. You can hold details back but can't falsify them."),

  // ---- level 2 ----
  ritual(2, 'As Fog on Water', 'Walk silently on water, for a while or the rest of the night.'),
  ritual(2, 'Calling the Aura’s Remnants', "Talk with what's left of a dead person's aura; it remembers only up to their death.", { requires: 'Chicago' }),
  ritual(2, 'Calix Secretus', 'Store vitae for later: each extra Rouse Check is stored, and two stored slake one Hunger.', { cost: '1 Rouse Check + 1 per Rouse stored' }),
  ritual(2, 'Communicate with Kindred Sire', 'Open a telepathic link between sire and childe over any distance. A big disturbance on either end breaks it.'),
  ritual(2, 'Craftmaster', 'Temporarily gain dots and a specialty in Academics, Craft, Performance or Science. A total failure deals Aggravated damage.'),
  ritual(2, 'Depths of Nightmare', 'Curse someone with nightmares that deal Willpower damage they can’t heal while it lasts. A total failure gives sweet dreams pointing at you.'),
  ritual(2, 'Elemental Grasp', 'Your element hinders a target: Superficial damage and a roll to keep going. +1 die if the element is already raging.', { requires: 'Koldunic Sorcery' }),
  ritual(2, 'Enhance Dyscrasia', 'Let several Kindred feed on one dyscrasia without using it up.', { requires: 'Penny Dining Club' }),
  ritual(2, 'Eyes of Babel', "Eat someone's eyes and tongue to read and speak every language they knew. May cost Stains."),
  ritual(2, 'Illuminate Trail of Prey', 'Follow the glowing trail of someone whose face you know.'),
  ritual(2, 'Le Sang de l’Amour', 'Link two people who desire each other; each can sense roughly where the other is with Resolve + Awareness.'),
  ritual(2, 'Soporific Touch', 'A dose of vitae leaves the person you touch open to persuasion and mind-affecting Disciplines.', { pool: `${BS} vs Stamina + Resolve` }),
  ritual(2, 'Silentia Mortis', 'Work Silence of Death (Obfuscate 1) on yourself or another, who must also make a Rouse Check.'),
  ritual(2, 'Shroud of Silence', 'No sound escapes a room. Needs vitae from a Kindred with Obfuscate.', { requires: 'Shepherds of Ur-Shulgi' }),
  ritual(2, 'Stolen Memory', "See your sire's memories; each generation further back is +2 Difficulty."),
  ritual(2, 'Tiamat Glistens', 'Attune to a place of power for bonuses to rituals there. Only one caster at a time; another casting takes it from you.'),
  ritual(2, 'Truth of Blood', 'Tell truth from lies. Memory-altering powers still fool it.', { pool: 'Resolve + Blood Sorcery vs Composure + Occult' }),
  ritual(2, 'Unseen Underground', 'Turn invisible underground for up to an hour, until you surface or act hostile.'),
  ritual(2, 'Viscera Garden', 'Grow blood-hungry plants that eat corpses. Kindred can eat them; mortals who do grow more open to Disciplines.', { cost: '1 Rouse Check, then 1 per month' }),
  ritual(2, 'Ward against Spirits', 'A ward that harms spirits who cross it (standard ward rules).'),
  ritual(2, 'Warding Circle against Ghouls', 'A circle that keeps out and harms ghouls (standard ward rules).', { cost: '3 Rouse Checks' }),
  ritual(2, 'Web of Hunger', 'Resist the pull of the Beckoning. Level 4 without the special dagger, level 2 with it.'),

  // ---- level 3 ----
  ritual(3, 'Bladed Hands', 'Your hands become light piercing Brawl weapons (+2).', { cost: '2 Rouse Checks', requires: 'Milwaukee' }),
  ritual(3, 'Bloodless Feast', 'Purify blood into a clear vitae; those who drink a lot of it are weaker to diablerie.', { cost: '1 Rouse Check, possible Stains', requires: 'Bloodless Pilgrims' }),
  ritual(3, 'Blood Sigil', 'Tattoo a message onto a Kindred, read with Resolve + Occult or Sense the Unseen. Spend Willpower and touch it to erase it.'),
  ritual(3, 'Communal Vigor', "A pack priest shares Blood Potency with the pack, and gets +3 dice to Dominate and Presence against packmates.", { requires: 'Sabbat' }),
  ritual(3, 'Dagon’s Call', 'Burst a victim’s blood vessels from afar, up to twice more for a Rouse Check each.', { pool: 'Resolve + Blood Sorcery vs Stamina + Resolve' }),
  ritual(3, 'Deflection of Wooden Doom', 'Protection from the stake. Roll only when someone tries to stake you.'),
  ritual(3, 'Elemental Shelter', 'Meld into your element, like Earth Meld. If the element is removed, you fall into torpor.', { requires: 'Koldunic Sorcery' }),
  ritual(3, 'Essence of Air', 'Fly. The Camarilla frowns on it for the Masquerade risk.'),
  ritual(3, 'Eyes of the Past', 'See what happened where you stand within the last five years.', { requires: 'Chicago' }),
  ritual(3, 'Fire in the Blood', "Set a victim's blood burning with agony to incapacitate them. Once per victim per night.", { requires: 'Church of Caine' }),
  ritual(3, 'Firewalker', 'You and companions resist fire. The fingertips sacrificed must all be yours.'),
  ritual(3, 'Galvanic Ruination', 'Short out electronics in about a warehouse or three-story building; +1 Difficulty per extra building.', { requires: 'Sabbat' }),
  ritual(3, 'Gentle Mind', "Shield someone else's mind against frenzy by sharing blood. Not on yourself.", { requires: 'Chicago' }),
  ritual(3, 'Grim Chrysalis', 'Encase yourself in a hard cocoon of vitae that heals you and shields you from harm.'),
  ritual(3, 'Haunted House', 'Make a haven seem haunted for ten years.', { cost: '3 Rouse Checks', requires: 'Milwaukee' }),
  ritual(3, 'Herd Ward (Major)', 'Ward a door to protect everyone in your herd behind it; roll when someone else feeds.'),
  ritual(3, 'Illusion of Peaceful Death', 'Make a corpse look like it died naturally, if it still holds half its blood.', { requires: 'Chicago' }),
  ritual(3, 'Illusion of Perfection', 'Become forgettable and blend into crowds, like Mask of a Thousand Faces.', { requires: 'Milwaukee' }),
  ritual(3, 'Nepenthe', 'Brew a draught that removes Stains; using it two sessions running makes a Stain permanent (cumulative).'),
  ritual(3, 'One with the Blade', 'Bind a weapon to you and protect it from damage. One weapon at a time.', { cost: 'Enough Rouse Checks to submerge the weapon' }),
  ritual(3, 'Sanguine Watcher', 'Shape a small rat from vitae to spy or steal on very explicit orders.', { requires: 'Milwaukee' }),
  ritual(3, 'Seeing with the Sky’s Eyes', "Watch a target from above: one question about where they are per success, more on a critical (even Desires and Humanity)."),
  ritual(3, 'Seeking Tiamat', 'Find a vein of the earth; a critical finds the nearest and two furcae on it.', { cost: '1 Rouse Check + 1 Aggravated Health' }),
  ritual(3, 'Sleep of Judas', 'Drug a vampire into helplessness; roll when they take the drug.'),
  ritual(3, 'Soul of the Hemonculus', 'Create a shriveled, weaker copy of yourself that obeys you completely. It walks in daylight but slakes no Hunger.'),
  ritual(3, 'Stone of the True Form', 'Throw a stone (Dexterity + Athletics) that breaks illusions, forces shapeshifters back and splits Discipline-made beings.', { pool: `${BS} vs Resolve + Occult` }),
  ritual(3, 'The Unseen Change', 'Werewolves entering the area must win a Willpower contest or be forced into wolf form.', { cost: '3 Rouse Checks', requires: 'Chicago' }),
  ritual(3, 'Trespass', 'Flow through any gap blood could pass to slip around a building. Unlike Incorporeal Passage, you can be attacked if noticed.'),
  ritual(3, 'Viral Haruspex', 'Learn from everyone in the area with a disease you drank within the last day.', { requires: 'Plague Oracles' }),
  ritual(3, 'Ward against Lupines', 'A ward that harms werewolves who cross it (standard ward rules).'),
  ritual(3, 'Warding Circle against Spirits', 'A circle that keeps out and harms spirits (standard ward rules).', { cost: '3 Rouse Checks' }),

  // ---- level 4 ----
  ritual(4, 'Balm of Bathory', "A balm from young mortal blood gives you Stunning (4) for a while; each batch needs twice the blood of the last."),
  ritual(4, 'Compel the Inanimate', 'An object follows one simple command a few minutes later while you stay nearby.'),
  ritual(4, 'Defense of the Sacred Haven', 'Mystic darkness shields your haven from the sun. Roll at sunrise.'),
  ritual(4, 'Egregore Consultation', 'Host an illness to draw on the skills of everyone who has it nearby (up to +2 dice where a skill is common).', { requires: 'Plague Oracles' }),
  ritual(4, 'Eyes of the Nighthawk', 'Ride a bird of prey and act through it, even using most non-physical Disciplines.'),
  ritual(4, 'Feast of Ashes', 'A Kindred cannot drink blood for a night; eating the ashes slakes Hunger only down to 3.', { pool: `${BS} vs Resolve + Willpower` }),
  ritual(4, 'Guided Memory', "Relive another vampire's memories with them as guide, which can unlock powers or Merits."),
  ritual(4, 'Incorporeal Passage', 'Become ghostlike, able to interact only by sight and speech.'),
  ritual(4, 'Innocence of the Child’s Heart', 'Block Scry the Soul from seeing diablerie and other vampiric signs.', { requires: 'Chicago' }),
  ritual(4, 'Innocence’s Veil', 'Hide traces of diablerie from A Taste for Blood and Scry the Soul for a time.', { cost: '--', pool: '' }),
  ritual(4, 'Invisible Chains of Binding', 'Pin a victim to one spot for an hour per point of margin, unless the chains are broken.'),
  ritual(4, 'Land’s Sustenance', 'Feed on a place of power, turning it to a place of suffering. Once a session, pass Rouse Checks up to your margin. Lasts the story.'),
  ritual(4, 'Rending the Sweet Earth', 'Drag a vampire out of Earth Meld, waking them unless in torpor (or on a critical).', { requires: 'Chicago' }),
  ritual(4, 'Riding the Earth’s Vein', 'Travel one way from one furcus to another at random.'),
  ritual(4, 'Protean Curse', 'Turn someone else into a bat, like Metamorphosis.', { cost: '2 Rouse Checks', requires: 'Chicago' }),
  ritual(4, 'Ward against Cainites', "A ward that harms Kindred who cross it (standard ward rules). Intelligence + Auspex vs your Intelligence + Blood Sorcery reads your name in it."),
  ritual(4, 'Warding Circle against Lupines', 'A circle that keeps out and harms werewolves (standard ward rules).', { cost: '3 Rouse Checks' }),
  ritual(4, 'Seek the Gathered Vitae', 'Find gatherings of Kindred whose Blood Potency totals 13 or more (ghouls count 1/4, Duskborn 1/2).', { cost: '--' }),

  // ---- level 5 ----
  ritual(5, 'Antebrachia Ignium', 'Set your arms ablaze; only your arms resist the fire.', { requires: 'Church of Caine' }),
  ritual(5, 'Atrocity’s Release', 'Undo the effects of diablerie.', { pool: `${BS} vs Resolve + Blood Sorcery` }),
  ritual(5, 'Dominion', 'No Animalism, Auspex, Dominate or Presence can be used in the area; more Rouse Checks cover more ground.', { cost: '1 or more Rouse Checks' }),
  ritual(5, 'Eden’s Bounty', 'Drain blood from living things nearby; mortals take −1 die to Physical rolls and 1 Aggravated damage for the chapter.', { cost: '1 Rouse Check, possible Stains', requires: 'Bahari' }),
  ritual(5, 'Elemental Attack', 'Your element strikes a foe (+1 die if it’s already active). Chained with Elemental Grasp and Tiamat Glistens it becomes a natural disaster.', { requires: 'Koldunic Sorcery' }),
  ritual(5, 'Escape to True Sanctuary', 'Draw a pair of circles that make a one-way portal. One pair at a time.', { cost: '12 Rouse Checks in total' }),
  ritual(5, 'Fisher King', 'Become one with your land and learn its secrets (Wits + Streetwise or Survival questions) for the story. Can be chained.'),
  ritual(5, 'Heart of Stone', "Your heart turns to stone: no staking, but you're emotionally cut off (penalties to Remorse and active Social rolls, no Presence; bonus to resist it)."),
  ritual(5, 'Reawakened Vigor', 'Regain Blood Potency faster after a long torpor. Anyone but you who touches it takes Aggravated damage.', { cost: '--', pool: '' }),
  ritual(5, 'Shaft of Belated Dissolution', "A stake that seeks a vampire's heart; even a graze sends a splinter inward to destroy them.", { cost: '2 Rouse Checks' }),
  ritual(5, 'Simulacrum Gate', 'Build a gate that teleports several vampires. Only one is known to exist.', { cost: '1 Rouse Check, possible Stains', requires: 'Sabbat' }),
  ritual(5, 'Transferring the Soul', 'Take over a body through diablerie. Needs a partner with Oblivion 5, or both disciplines at 5 yourself.', { pool: `${BS} | Intelligence + Oblivion` }),
  ritual(5, 'Warding Circle against Cainites', 'A circle that keeps out and harms Kindred (standard ward rules).', { cost: '3 Rouse Checks' }),
  ritual(5, 'Foundation of the Chantry', 'Found a Chantry on a vein of the earth: you and your designees receive Rite of Introduction broadcasts and can answer.'),

  // ---- Oblivion ceremonies (shadows, the Abyss, the veil) ----
  ceremony(O, 1, "Traveler's Call", 'Oblivion Sight', 'Summon another Shalimite; ignoring it costs them −2 to concentration pools for a scene.'),
  ceremony(O, 2, 'Blinding the Alloy Eye', 'Shadow Cast', "Cameras can't see you clearly. Roll once it is in effect."),
  ceremony(O, 2, 'Maw of Ahriman', 'None', 'Open a portal to the Abyss, usually in your mouth. You cannot speak until you end it or the sun rises.'),
  ceremony(O, 3, 'Knit the Veil', 'Where the Shroud Thins', 'Make the Shroud impassable for as many nights as your Oblivion rating, if undisturbed.'),
  ceremony(O, 3, 'Name of the Father', 'Shadow Perspective', 'Strike a victim with the void and paralyze them; they can spend Willpower per turn to break free.'),
  ceremony(O, 3, "Misfortune's Hand", 'Shadow Servant or Touch of Oblivion', "Call entropy down on an enemy's Backgrounds. One casting on a target at a time."),
  ceremony(O, 5, 'Pit of Contemplation', 'Tenebrous Avatar', 'Cast an enemy into the Abyss itself; mortals die instantly.', { cost: '1 Rouse Check, possible Stains' }),

  // ---- Necromancy ceremonies (the dead, wraiths, life and soul) ----
  ceremony(N, 1, 'Gift of False Life', 'Ashes to Ashes', 'Raise one corpse or a group to do simple or repetitive tasks. They are mindless, don’t defend themselves and keep rotting.'),
  ceremony(N, 1, 'Knowing Stone', 'Ashes to Ashes, Binding Fetter', 'Learn where a ghost is, and whether it still exists, if you know its name.'),
  ceremony(N, 1, 'Summon Spirit', 'Binding Fetter', 'Call a wraith from the Underworld; it leaves at the end of the scene unless held (Compel Spirit).'),
  ceremony(N, 2, 'Ashen Relic', 'Ashes to Ashes or Oblivion Sight', "Preserve a Kindred's remains; three or more margin preserves more of them."),
  ceremony(N, 2, 'Awaken the Homuncular Servant', 'Where the Shroud Thins', 'Make a mute spy from body parts or a small animal that climbs, hides and sends you single images.'),
  ceremony(N, 2, 'Compel Spirit', 'Where the Shroud Thins', 'Bend a wraith to your will.', { vs: 'Resolve + Composure (or Willpower)' }),
  ceremony(N, 3, 'Create Corpse Suit', 'Shadow Perspective or Touch of Oblivion', 'Sew a semi-aware garment of mortal flesh that warns you of danger, at the price of a Folkloric Bane and Block.'),
  ceremony(N, 3, 'Create Flesh Golem', 'Aura of Decay or Necrotic Plague', 'Build a golem from corpse parts, by hand or with fleshcrafting.'),
  ceremony(N, 3, 'Fortezza Sindonica', 'Where the Shroud Thins', 'A barrier that harms wraiths; roll when one tries to pass.', { cost: '3 Rouse Checks' }),
  ceremony(N, 3, 'Harrowhaunt', 'Aura of Decay', 'Keep visitors out of your haven; vampires inside check for fear frenzy every turn.', { cost: '1 Rouse Check, possible Stains' }),
  ceremony(N, 3, 'Host Spirit', 'Aura of Decay', "Let a ghost possess you: +2 to Physical rolls, +2 Health, and perhaps its Skills."),
  ceremony(N, 3, 'Shallow Slumber', 'Passion Feast or Touch of Oblivion', 'Shorten torpor, for yourself or others, even before they fall into it.'),
  ceremony(N, 3, 'Shambling Hordes', 'Aura of Decay', 'Raise a pack of hostile walking dead that attack anyone but you if left without orders.', { cost: '1 Rouse Check, possible Stains' }),
  ceremony(N, 3, 'Wisdom of the Dead', 'Where the Shroud Thins or Oblivion Sight', 'Question a skull or head; +2 dice while you carry it for the rest of the night.'),
  ceremony(N, 4, 'Befoul Vessel', 'Necrotic Plague', "Turn a mortal's blood to poison for vampires; the mortal dies the next night, leaving no other trace."),
  ceremony(N, 4, 'Bind the Spirit', 'Necrotic Plague', 'Bind a wraith to a place or person; bound wraiths gain the powers of spectres.', { cost: '1 Rouse Check, possible Stains' }),
  ceremony(N, 4, 'Bind to Mortal Form', 'Necrotic Plague or Skuld Fulfilled', 'Keep a mortal alive past their natural span without ghouling them; they still age.'),
  ceremony(N, 4, 'Death Rattle', 'Fatal Precognition', "Force someone to feel a wraith's death.", { vs: 'Composure + Resolve' }),
  ceremony(N, 4, 'Split the Veil', 'Necrotic Plague', 'Tear the Shroud thinner, even to nothing, so wraiths can cross; it frays back after the session.', { cost: '1 Rouse Check, possible Stains' }),
  ceremony(N, 5, 'Ex Nihilo', 'Withering Spirit', 'Enter the Shadowlands bodily, where the rules of the living don’t hold.', { cost: '3 Rouse Checks + 1 Willpower' }),
  ceremony(N, 5, 'Gift of True Life', 'Necrotic Plague or Passion Feast', "Lengthen a mortal's life by shortening another's; they age at half speed until it is spent."),
  ceremony(N, 5, 'Lazarene Blessing', 'Skuld Fulfilled', 'Return a fresh corpse to life until it dies again or the wraith inside is driven out.', { cost: '1 Rouse Check, possible Stains' }),
];

const byKey = new Map(RITUALS.map((r) => [r.key, r]));
export function getRitual(key: string): Ritual | undefined {
  return byKey.get(key);
}

/** "Ritual" for Blood Sorcery, "Ceremony" for Oblivion and Necromancy. */
export function ritualKind(r: Ritual): 'Ritual' | 'Ceremony' {
  return r.discipline === 'BLOOD_SORCERY' ? 'Ritual' : 'Ceremony';
}

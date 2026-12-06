# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Git workflow

- Never commit directly to `main`. Every change goes on a new branch named `claude-<topic>`, is pushed, and gets a pull request into `main` (`gh pr create --base main`). Do not merge pull requests; the owner does.
- Start each branch from an up-to-date `main`.
- This repository is **public**: never commit account ids, hosted zone ids, client secrets, tokens, e-mail addresses or personal paths. Deploy settings go on the command line or in `infra/cdk.context.json` (git-ignored).

## Commands

- `npm test`: app and server tests (vitest). `npm run build`: type-check and build.
- `cd infra && npm test`: synthesizes both stages and checks the templates (bundles the Lambdas too).
- `npm run convert-data`: regenerate `src/data/generated/` from the Unity project (sibling folder `../WoD-Tempest`, or pass a path).

## AWS

- Use the `puzzlevidio` AWS CLI profile (region us-east-1). Never the default profile.
- Deploy only with the owner's go-ahead. Stacks: `WodTempest-shared-Ops` (GitHub deploy role, by hand), `WodTempest-<stage>-Backend` and `WodTempest-<stage>-Web`.
- GitHub Actions deploys dev on every push to `main` (`.github/workflows/deploy.yml`); prod only by hand from the Actions tab.

## Design direction (from the owner)

- This is a web-only project (no mobile apps): a custom character sheet for the owner's World of Darkness games.
- Characters will combine **World of Darkness and Chronicles of Darkness** rules. Each character has a base creature type (`CharacterType`), but the goal is **multi-classing**: a creature may hold powers from several systems. So the sheet shows panels from the powers a character *has* (`PowerRatings` keys), never from its creature type alone. Keep new rules keyed by power, not by creature type.
- Werewolf Gifts and Rites live in `src/data/werewolf.ts`, keyed by Renown (Glory/Honor/Wisdom) so any character with Renown can use them. They were taken from the owner's W5 core rulebook (plus Native Gifts from the supplements, via the W5 Paradox wiki; Gifts of the Wyrm are tagged `wyrm`): keep the mechanics, but write descriptions as short summaries in your own words. Never copy rulebook text into this public repo.
- Hunter Edges, Perks, Merits and Flaws live in `src/data/hunter.ts` (from the owner's H5 core rulebook, same rule: mechanics yes, rulebook text never). Edges are keyed by the Conviction rating. Hand-written Merits use ids by game (werewolf 2000+ in `src/data/werewolfMerits.ts`, hunter 3000+) and are merged with the Unity vampire list in `ALL_MERITS`; never renumber them, saves store the id. `availableMerits` picks lists by power rating (`MERIT_POWERS` in `src/data/character.ts`).
- Blood Sorcery Rituals and Oblivion / Necromancy Ceremonies live in `src/data/rituals.ts` (from the VtM Paradox wiki: mechanics yes, wiki text never), bought into `Rituals` and shown as Purchasable Abilities. The owner splits Oblivion (general ability key `SHADOW`: shadows, the Abyss, the veil) from Necromancy (the dead, wraiths, life and soul); each ceremony is filed under one by its prerequisite power.
- Beast: The Primordial (a **Chronicles of Darkness** game) lives in `src/data/beast.ts` (Families, Hungers, Lair table, Satiety Conditions, Atavisms) and `src/data/beastMerits.ts` (Merits, ids 4000+; the book has no Flaws), from the owner's BtP core rulebook (mechanics yes, rulebook text never). Keyed by the `LAIR` rating. CoD stats are converted to this sheet's (Presence → Charisma, Expression → Performance, Socialize → Etiquette, Empathy → Insight, Weaponry → Melee, Crafts → Craft, Computer → Technology), and Supernatural Tolerance in a contested roll becomes an opposing Resolve + Occult. House dice rule: each 2 missing Satiety turns one more die into a Hunger or Rage die (`satietyDice` in `src/data/roll.ts`); a character whose type is Beast picks vampire, werewolf or hunter dice in the roll window.
- Changeling: The Lost 2e (also **Chronicles of Darkness**) lives in `src/data/changeling.ts` (Seemings, Courts, the Wyrd table, Contracts, Goblin Debt), from the owner's CtL core rulebook (mechanics yes, rulebook text never). Keyed by the `WYRD` rating; Glamour is the resource and Clarity the soul track. Same CoD conversions as Beast, plus: Mantle → Wyrd, the target's Wyrd in an opposing pool → Occult, a subtracted resistance ("− Resolve") → an opposing pool of that Attribute + Occult, Tilts → Conditions, bashing → superficial, weapon bonus → damage rating, exceptional success → critical, dramatic failure → total failure, Doors → bonus dice. The owner removed action types (as for Atavisms).
- Tribe and auspice (ids 2xx), hunter creed and drive (ids 3xx), Beast Family and Hunger (ids 10xx) and Changeling Seeming and Court (ids 11xx) are stored in `MainClass` / `SubClass`, beside the vampire clans and predator types at 1xx. The header's choices come from the powers a character has (`mainClassField` / `subClassField` in `src/data/rules.ts`).
- The owner is **expanding on the official rules** (power scaling in particular). Treat the rules in `src/data/` as house rules, not as the published books.
- Characters are stored on the backend (Google sign-in). Unity `.txt` saves can be imported from the home page; full compatibility with the Unity format is not required beyond that.
- Guests (no Google account) pick a name, keep characters in the browser and in downloaded files, and may join rooms (not host them). Their sheet lives on their device; the room keeps a copy for the host (`guestSheet`, never sent to other players).
- Game rooms replace Foundry for the owner's games: dice follow the 5th edition rules of Vampire (`dv`/`dg`), Werewolf (`dw`/`dr`) and Hunter (`dh`/`dd`), plus plain `NdS` dice (`shared/dice.ts`), rolled on the server. Chat `/r` commands use the same form the sheet's roll window shows (`/r 5dv + 2dg`). Hunger comes from the house blood pool rule (`hungerOf` in `src/data/roll.ts`).

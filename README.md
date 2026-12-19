# WoD Tempest

A web character sheet for the World of Darkness / Chronicles of Darkness games we run, with our own house rules. Players sign in with Google and keep their characters on the server, so a sheet opens on any device.

It began as a port of an earlier Unity app. The rules data (merits, flaws and discipline powers) was converted from that project by `scripts/convert_unity_data.py`.

## What it does

- Character sheet: attributes, skills, specializations, health and willpower (superficial / aggravated), experience spent against experience earned
- Vampire: clan, predator type, generation, Blood Potency, blood pool, humanity, disciplines (clan disciplines cost less) and every discipline power the character's ratings unlock, with a search filter
- Other creature types: their core power ratings, resource pool and soul trait (abilities and merits still to be written)
- Merits and flaws picked from the rules list, with notes and a "free" toggle; one already taken leaves the list (more dots are more purchases)
- **Purchasable Abilities** (Blood Potency plus any Blood Sorcery, Oblivion or Necromancy): buy Blood Sorcery Rituals and Oblivion / Necromancy Ceremonies (level × 3 xp) with Roll buttons (`src/data/rituals.ts`). House rule: Oblivion is split into Oblivion (shadows, the Abyss, the veil) and Necromancy (the dead, wraiths, life and soul); each ceremony belongs to one
- **Renown panel** (any character with Glory, Honor or Wisdom): Renown ratings (0 and up, 10 × the new level per dot), Total Renown, Rage, Harano and Hauglosk. Tribe and auspice are picked in the header, where a vampire picks clan and predator type (stored in `MainClass` / `SubClass`)
- **Conviction panel** (any character with a Conviction rating): Conviction 1–10, Desperation for rolls, the Creed Field and Drive redemption (Creed and Drive are picked in the header, stored in `MainClass` / `SubClass`), plus **Hunter Edges and Perks** from the H5 core book with Roll buttons (Edge 6 xp, Perk 3 xp; repeatable Perks note which creature or skill) (`src/data/hunter.ts`)
- **Lair and Atavisms** (any character with a Lair rating, from Beast: The Primordial): Lair 1–10 with Satiety, its Satiety Condition and what the rating allows; Chambers (Heart first) with a Motif and Pathway each, capped by Lair; and the core **Atavisms** with the effect for the current Satiety picked out (10 xp from the Beast's Family, 15 xp otherwise). Family and Hunger are picked in the header. Each 2 missing Satiety turns one more die into a Hunger or Rage die, and a Beast picks vampire, werewolf or hunter dice in the roll window (`src/data/beast.ts`)
- **Wyrd and Contracts** (any character with a Wyrd rating, from Changeling: The Lost): Wyrd 1–10 with Glamour (its maximum and per-turn spend from the Wyrd table), Clarity (Wits + Composure boxes), the seeming's blessing and curse, and a second favored Regalia; and the core **Contracts** (six Regalia, four Courts, Goblin) with Roll buttons and the character's seeming benefit picked out (Common 10 xp, Royal 15 xp, 5 less in a favored Regalia; Goblin 5 xp). Seeming and Court are picked in the header (`src/data/changeling.ts`)
- **Merits and Flaws by power rating**: the add dialogs list the Merits of every game whose powers the character has (Blood Potency → vampire, Renown → werewolf, Conviction → hunter, Lair → Beast); characters with no powers get the hunter (mortal) list
- **Werewolf Gifts and Rites**: learn Gifts from the Native, auspice and tribe lists (gated by Total Renown) and Rites (Gift: number of Gifts × 3 xp; Rite: 10 xp), with Roll buttons; known ones leave the add dialogs. Mechanics follow the W5 core book; descriptions are short summaries (`src/data/werewolf.ts`)
- Dice-pool builder that produces the `/r` command (hunger dice, rage dice equal to current Rage, desperation, blood surge, forms...). Click an attribute for attribute + attribute, a skill for attribute + skill, a discipline for attribute + discipline
- Raising Generation or lowering a power rating lowers Blood Potency, Attributes, Skills and Disciplines that are no longer allowed
- Sign in with Google; a list of your characters to open or delete; changes save automatically, and two tabs or devices can't overwrite each other unnoticed
- **Download** a character to a `.txt` file and **open** it again later (same format as the old Unity app, whose saves open too)
- **Play as a guest** without a Google account: pick a name, keep characters in the browser (and in files), join games from an invite link. Hosting a game needs a Google sign-in.
- **Game rooms**: a host creates a room and shares its invite link; players join with one of their characters. Everyone shares a live chat log with dice rolled on the server using 5th edition rules: **Vampire** (hunger dice, criticals, messy criticals, bestial failures), **Werewolf** (rage dice, brutal outcomes) and **Hunter** (desperation dice), with difficulty and margin, Willpower rerolls and Rouse checks, plus plain dice. Players roll straight from their sheet into the chat; the host can view every player's sheet (it follows the player's edits live), and can set an experience total that every player's sheet shows while they are in the room (their own saved total is left alone). Chat commands use the same form as the sheet's roll window: `/r 5dv + 2dg` (Vampire + Hunger), `/r 4dw + 1dr` (Werewolf + Rage), `/r 3dh + 1dd` (Hunter + Desperation), `/r 3d6 + 2` (plain dice, added up), optionally followed by `diff 3` and a label; and `/rouse`

## Develop

Needs Node 22+.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # app + server tests
npm run build      # type-check and build into dist/
```

With no backend configured, the app runs in **local mode**: characters are kept in the browser. To use a deployed dev backend from your local dev server, put its values in `public/config.json` (git-ignored):

```json
{ "apiUrl": "https://api.dev.wodtempest.com", "authUrl": "https://wodtempest-dev.auth.us-east-1.amazoncognito.com", "clientId": "<client id>" }
```

## Layout

| Path | What |
| --- | --- |
| `src/data/` | Rules: types, labels, XP costs, derived values, dice pools. `generated/` is converted rules data. |
| `src/components/` | The sheet, trackers and dialogs (React) |
| `src/auth.ts`, `src/store.ts` | Google sign-in (Cognito, code flow with PKCE) and character storage (API or local) |
| `src/rooms.ts`, `src/components/RoomView.tsx`, `ChatLog.tsx` | Game rooms in the browser (API + WebSocket, or local) |
| `shared/dice.ts` | Dice rules (V5, W5, H5, plain) and the `/r` parser, used by the server and the browser |
| `server/src/` | The API: `characters.ts` and `rooms.ts` are the logic (no AWS), `handler.ts` (HTTP), `live.ts` (WebSocket) and `games-dynamo.ts` are the AWS glue |
| `infra/` | AWS CDK: `Backend` stack (Cognito, DynamoDB, HTTP API, Lambda) and `Web` stack (S3, CloudFront, DNS) |

## Architecture

```
browser ──► CloudFront ─► S3 (site + /config.json)
   │
   ├──► Cognito hosted sign-in ─► Google
   │
   ├──► api.<domain> (HTTP API, JWT check) ─► Lambda ─► DynamoDB: Characters, Games
   │                                              │
   └──► WebSocket API (live room events) ◄────────┘ (Lambda checks the token on connect)
```

Two stages: `dev` serves `dev.wodtempest.com` / `api.dev.wodtempest.com`, `prod` serves `wodtempest.com` / `api.wodtempest.com`. Everything is in us-east-1.

API (all routes need a signed-in player; each player only sees their own characters):

| Route | |
| --- | --- |
| `GET /characters` | list (summaries) |
| `GET /characters/{id}` | one character with its sheet |
| `PUT /characters/{id}` | `{ version, data }`: version 0 creates, otherwise the version you loaded (409 if it changed since) |
| `DELETE /characters/{id}` | delete |
| `POST /guest` | a guest pass (no sign-in needed) |
| `GET/POST /rooms` | my rooms / create a room (signed-in players only) |
| `GET/DELETE /rooms/{id}` | room, members and recent messages / close (host) |
| `POST /rooms/{id}/join`, `/leave`, `/remove` | membership (remove: host); guests send a copy of their sheet when joining |
| `POST /rooms/{id}/sheet` | guests: update the room's copy of their sheet |
| `POST /rooms/{id}/experience` | host: set or clear the experience total shown on players' sheets |
| `GET/POST /rooms/{id}/messages` | older messages / chat, a roll, a Rouse check or a Willpower reroll |
| `GET /rooms/{id}/sheets/{userId}` | a member's sheet (the host, or the player themself) |

Room routes and the WebSocket accept a Google sign-in (Cognito access token) or a **guest pass** (`g1.<payload>.<HMAC>`, signed with a generated Secrets Manager key, 90 days). Character routes accept Google sign-ins only.

Room events (new messages, members, whose sheet was just saved) are pushed over the WebSocket API: `wss://…/live?room=<id>&token=<token>`.

## Deploy

One-time setup per stage:

1. **Google OAuth client.** In Google Cloud Console → APIs & Services → Credentials, create an *OAuth client ID* of type *Web application*:
   - Authorized JavaScript origin: `https://wodtempest-<stage>.auth.us-east-1.amazoncognito.com`
   - Authorized redirect URI: `https://wodtempest-<stage>.auth.us-east-1.amazoncognito.com/oauth2/idpresponse` (also printed as the `GoogleRedirectUri` output)
   - The consent screen needs the `openid`, `email` and `profile` scopes.
2. **Store the client secret** in AWS Secrets Manager as a plain-text secret named `wodtempest/google` (or pass `-c googleSecretName=...`).
3. The AWS account needs to be CDK-bootstrapped in us-east-1 (`npx cdk bootstrap`).

Then:

```sh
npm run build                  # the Web stack uploads dist/
cd infra && npm install
npx cdk deploy --all -c stage=dev -c hostedZoneId=<zone id> -c googleClientId=<client id>
```

Deploying without `googleClientId` creates everything but sign-in won't work until it is added.

### Automatic deploys (GitHub Actions)

- **CI** (`.github/workflows/ci.yml`) runs all tests and the build on every pull request.
- **Deploy** (`.github/workflows/deploy.yml`) tests, then deploys **dev** on every push to `main`. **Prod** is manual: Actions → Deploy → Run workflow, choose `prod`, type `prod` in the confirm box.

GitHub signs in to AWS through OIDC (no stored keys) with the role `wodtempest-github-deploy`, which only trusts the `main` branch. One-time setup:

1. Deploy the Ops stack by hand (it reuses the account's GitHub OIDC provider if there is one):
   ```sh
   cd infra
   npx cdk deploy WodTempest-shared-Ops -c hostedZoneId=<zone id>      -c githubProviderArn=arn:aws:iam::<account>:oidc-provider/token.actions.githubusercontent.com      -c githubSubjectPrefix=<sub_claim_prefix without "repo:">
   ```
   `githubSubjectPrefix` is needed when the repository uses immutable OIDC subjects: `gh api repos/<owner>/<repo>/actions/oidc/customization/sub`.
2. In the repository settings (Secrets and variables → Actions) add the secrets `AWS_DEPLOY_ROLE_ARN` (the stack's `DeployRoleArn` output) and `HOSTED_ZONE_ID`, and the variable `GOOGLE_CLIENT_ID`.

Settings (CDK context): `stage` (`dev` | `prod`), `hostedZoneId` (required), `zoneName` (default `wodtempest.com`), `googleClientId`, `googleSecretName` (default `wodtempest/google`), `siteDir` (default `../dist`); for the Ops stack also `githubRepo`, `githubSubjectPrefix`, `githubProviderArn`.

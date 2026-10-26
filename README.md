# STEM Center — frontend

The web app for STEM Center, a marketplace where Lakehead students pass down books, equipment and tutoring. This repo is the frontend only (Next.js 16, App Router with Cache Components). It talks to the team backend's account and listing services ([STEMCenter-LU/backend](https://github.com/STEMCenter-LU/backend), `service/account` and `service/listing`) over HTTP, following their `ACCOUNT.md` and `LISTING.md`.

## Getting started

1. Start MongoDB (`docker start stemcenter-mongo`, or any Mongo on 127.0.0.1:27017), then the services: `deno task account-dev` and `deno task listing-dev` in the backend repo, with its `.env`, `.env.account` and `.env.listing` set up (see its README).
2. Point this app at it in `.env.local`:

   ```
   API_URL=http://localhost:4001
   LISTING_API_URL=http://localhost:4002
   ```

   Without the listing service running, the listing pages say listings aren't available yet.

3. `npm install`, then `npm run dev` and open http://localhost:3000.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run test:frontend` | Vitest: models, controllers and components, backend mocked |
| `npm run test:fullstack` | Playwright: the account service on a throwaway database + a production build, on ports 4100/3100. Expects the backend in `~/Projects/STEMCenter/team-backend` (or `BACKEND_DIR`). Fails until the account service has its routes |

## Dev sign-in

Under `npm run dev`, the sign-in page has a **Developer sign-in** panel with Student, Moderator and Admin buttons. One click signs you in as that role's dev account, a Computer Science (HBSc) student at Lakehead's STEM Hub. You don't need an account or a password, and the session is real, so everything that needs a signed-in user works.

- The account service has to offer `POST /api/v1/account/auth/dev-login` with `{ role }`, returning `{ success, token, user }` like login, and only outside production. Until it does, the panel says it's off.
- Production builds never show the panel, and the server action (`devSignIn` in `controller/auth.js`) refuses to run outside `next dev`.

## Account API

`model/user.js` follows `service/account/ACCOUNT.md` and the user schema in `common/model/user.ts`:

| Frontend call | Request |
| --- | --- |
| Sign up | `POST /api/v1/account/auth/register` with `email, password, firstName, lastName, school, program, startStudyYear, endStudyYear` (school and program are ids) |
| Sign in | `POST /api/v1/account/auth/login` → `{ success, token, user }` |
| Current user | `GET /api/v1/account` → `{ success, user }` |

Not in ACCOUNT.md yet, so the backend still needs to add them (same prefix):

- `POST /api/v1/account/auth/verify-email` with `{ token }`. ACCOUNT.md has `GET .../verify-email/:token`. A POST behind a button keeps mail scanners that open links from using the token up.
- `POST .../auth/logout`, `.../auth/resend-verification`, `.../auth/forgot-password`, `.../auth/reset-password`, and the dev-only `.../auth/dev-login`.

Until the backend models schools and programs, sign-up sends ids from the app's own banks: `lakehead-university` (`model/school.js`) and program ids like `computer-science-hbsc` (`model/program.js`). The schema's `school` and `program` fields are ObjectIds, so those won't save until the two sides agree on ids.

## Architecture (MVC)

Data flows **view → controller → model → backend**. See `AGENTS.md` for the rules.

- `model/`: the data the app works with, and the only layer that calls the backend (`model/api.js`).
- `controller/`: handles input and page data for views, with no markup. Server actions live in `controller/auth.js`.
- `app/`: routes and components. Views never import a model directly.

## Data banks

Two fixed lists ship with the app, not served by the backend:

- **STEM Hub programs** (`model/program.js`): the Barrie STEM Hub programs, grouped Undergraduate / Graduate. Sign-up searches them as you type (`controller/program.js`) and only accepts a listed program. Update the list by hand from https://www.lakeheadu.ca/about/barrie-stem-hub when the offering changes.
- **Breadth electives, Type A–E** (`model/elective.js`, data in `model/data/electives.json`): copied from Lakehead's undergraduate calendar. Server-only. Rebuild it each year when the new calendar is published:

  ```bash
  node scripts/fetch-electives.mjs
  ```

  The script prints any calendar rows it skipped, for example rows with a malformed course code, so you can check them by hand.

## Sign-up rules

- School email from a listed school, program from the STEM Hub list.
- Start year up to 8 years back, expected finish year up to 8 years ahead and not before the start. Past finish years are fine (alumni).
- Password: at least 8 characters, with an uppercase letter, a number and a special character (`controller/password.js`). The form checks these as you type and again on submit. The account service should enforce the same rules, since the frontend's check can be skipped.

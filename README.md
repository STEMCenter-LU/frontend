# STEM Center — frontend

The web app for STEM Center, a marketplace where Lakehead students pass down books, equipment and tutoring. This repo is the frontend only (Next.js 16, App Router with Cache Components). It talks to the separate backend (`~/Projects/STEMCenter/backend`) over HTTP.

## Getting started

1. Start the backend (`npm run dev` in the backend repo, after `npm run db:up`).
2. Point this app at it in `.env.local`:

   ```
   API_URL=http://localhost:4000
   ```

3. `npm install`, then `npm run dev` and open http://localhost:3000.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run test:frontend` | Vitest: models, controllers and components, backend mocked |
| `npm run test:fullstack` | Playwright: real backend on a throwaway database + a production build, on ports 4100/3100 |

## Dev sign-in

Under `npm run dev`, the sign-in page has a **Developer sign-in** panel with Student, Moderator, QA and Admin buttons. One click signs you in as that role's dev account, a Computer Science (HBSc) student at Lakehead's STEM Hub. You don't need an account or a password, and the session is real, so everything that needs a signed-in user works.

- The backend has to allow it: put `DEV_LOGIN=true` in the backend's `.env`. If you don't, the panel says it's off. The backend README covers the accounts.
- Production builds never show the panel, and the server action (`devSignIn` in `controller/auth.js`) refuses to run outside `next dev`.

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

- Program from the STEM Hub list, year 1–4.
- Password: at least 8 characters, with an uppercase letter, a number and a special character (`controller/password.js`). The form checks these as you type and again on submit. The backend enforces the same rules and also rejects breached passwords.

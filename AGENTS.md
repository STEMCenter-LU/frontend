<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.



<!-- END:nextjs-agent-rules -->

## Project architecture: MVC frontend

This repo is the **frontend only**. The backend is a separate project that this app talks to over HTTP. Never add database connections, server-side auth logic, or other backend concerns here.

Follow MVC and keep each layer in its own folder:

- **Model** (`model/`): describes the data the app works with (e.g. `Listing`, `User`) and is the only layer that talks to the backend API. Put API calls and data shaping here.
- **View** (`app/`): Next.js routes, layouts, and UI components. Views render data and pass user actions on. They never fetch from the backend directly or hold business logic.
- **Controller** (`controller/`): sits between views and models. It handles user input and page data loading, calls models, and returns data ready for views to render. Controllers contain no JSX or markup.

Data flows **View → Controller → Model → backend API**, and results come back the same way. A view never imports a model directly. Name files after the resource they handle (`model/listing.js`, `controller/listing.js`), and import with the `@/` alias (e.g. `@/controller/listing`).

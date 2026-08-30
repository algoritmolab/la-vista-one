# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## First: ignore the parent-directory CLAUDE.md

`/Users/dipayan/Downloads/CLAUDE.md` sits one level up and is auto-loaded into
context alongside this file. **It describes a completely different project** — a
large Express/TypeScript multi-tenant ERP backend (per-org MySQL + Mongo + Redis,
queue workers, `src/app/modules/**`, Swagger specs). None of it applies here.
None of the files, tables, modules, or commands it names exist in this repo.

This repo is ~100 lines of client-side React. If guidance from that file seems to
apply, it doesn't.

## Commands

```bash
npm install
npm run dev      # Vite dev server, http://localhost:5173/
npm run build    # production build to dist/
npm test         # vitest run
```

Caveats worth knowing before you trust these:

- **`npm test` exits non-zero.** The script exists but the repo contains zero
  test files, and `vitest run` treats "no tests found" as a failure. There is no
  green check to point at.
- **Adding a component test needs new dependencies.** `vitest` is installed, but
  rendering React requires `jsdom` and `@testing-library/react`, which are not.
  Pure-function tests work with what's here; rendering tests do not.
- There is **no lint or format script**, no TypeScript, and no `vite.config.js` —
  the build runs on pure Vite defaults.

## Setup

Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY`.

Without them, `createClient` (`src/lib/supabase.js:7`) receives `undefined` and
throws `supabaseUrl is required` in the **browser** as soon as the page loads.
Vite does not validate env vars, so the dev server starts normally — a blank page
plus that console error means missing config, not broken code.

## Architecture

A client-only SPA. **There is no backend in this repo.** Hosted Supabase is the
entire server side, and it is used *only* for authentication — no table reads, no
queries, no storage. `Dashboard.jsx` is a static placeholder with no data
fetching.

Stack: React 18, react-router-dom v6, Vite. Plain ESM JavaScript, no TypeScript.

### All auth state lives in App.jsx

`src/App.jsx` is the only stateful component. There is no context provider, no
store, no custom hook — the session is one `useState` passed down as a prop.
Anything touching auth goes through this file.

It models auth as **three** states, not two, and this is the non-obvious part:

- `session` — the Supabase session, or `null`
- `loading` — true until `getSession()` resolves

A `null` session means **"not known yet"** while `loading` is true, and
**"signed out"** only after it clears. Collapsing these back into a single
variable reintroduces a real bug: `getSession()` is async, so the route guard
would read `null` on first render and redirect a signed-in user to `/login` on
every page load. The `if (loading) return null` gate above the JSX exists solely
to prevent that — do not remove it, and clear the flag in both the `.finally()`
and the `onAuthStateChange` callback (supabase-js v2 emits `INITIAL_SESSION` on
subscribe, so either may land first).

### Route guarding is client-side only

`RequireAuth`, defined at the top of `App.jsx`, wraps the protected routes (`/`
and `/saved`). It decides only what React renders and is trivially bypassed in
devtools — it is UX, not security. The moment real data fetching is added,
**Supabase Row Level Security is the actual access boundary.** Nothing in this
repo enforces anything.

It checks `session` alone, with no `loading` awareness, which is only correct
because the `if (loading) return null` gate above the JSX runs first. Keep that
ordering.

The `/login` route is guarded in the opposite direction (`session ? <Navigate
to="/" replace /> : <Login />`), which is what redirects a user after a
successful sign-in — `Login.jsx` holds no navigation logic of its own.

### Env vars are public by construction

Vite inlines every `VITE_`-prefixed variable into the built bundle as plaintext.
The Supabase anon key is designed for this and is safe. **No secret may ever be
given a `VITE_` prefix** — there is no server here to hold one.

## Known gaps

Pre-existing and understood; treat as deliberate unless asked to change them:

- **No return-to-destination after sign-in.** Signing in always lands on `/`,
  even for a visitor who was originally headed for `/saved` and got bounced to
  `/login`. Adding it means threading `location.state.from` through
  `RequireAuth`; it was left out deliberately, not overlooked.
- **`/saved` is a static placeholder.** No data fetching, same as `Dashboard`.
- **No stylesheet exists.** Components reference classNames (`app-header`,
  `brand`, `login-form`, `dashboard`, `saved`, `nav-link`, `sign-out`, `error`)
  but no CSS file is present and nothing imports one. The app renders unstyled;
  this is not a build problem.

## Repo state

Not a git repository — no `.git`, no lockfile committed. Per `README.md`, this is
a course capstone rather than production code.

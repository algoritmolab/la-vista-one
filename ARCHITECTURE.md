# La Vista One — Architecture

Plain-words orientation for someone new to this repo.

## What it is

A small React single-page app. It puts an email/password sign-in in front of two
placeholder pages, a dashboard and a saved-views page. That is the entire app —
about 140 lines of source across seven files.

`README.md` describes it as the capstone for the Claude course, which matches
what the code does: it demonstrates a working auth gate and nothing beyond it.
`src/pages/Dashboard.jsx` renders a heading and the sentence "Your saved views
will appear here." There is no data fetching anywhere in the repo.

**There is no backend here.** Hosted Supabase is the entire server side, and it
is used only for authentication — no queries, no tables, no file storage.

Stack: React 18, react-router-dom v6, Vite. Plain ESM JavaScript, no TypeScript.

## Folders

```
index.html              Vite entry point; mounts #root, loads /src/main.jsx
package.json            dependencies and the three scripts (dev / build / test)
.env.example            template for the two Supabase environment variables
CLAUDE.md               guidance for Claude Code sessions in this repo
src/
  main.jsx              React root; wraps <App> in <BrowserRouter>
  App.jsx               session state, RequireAuth, the route table — the hub
  lib/supabase.js       the single shared Supabase client
  components/Header.jsx brand, nav, the user's email, and sign-out
  pages/Login.jsx       the sign-in form
  pages/Dashboard.jsx   placeholder page shown once signed in
  pages/Saved.jsx       placeholder saved-views page, also behind the guard
```

Each of `components/`, `pages/`, and `lib/` holds one or two files. There is no
state store, no API layer, no custom hooks, and no stylesheet.

The one folder worth understanding is `src/` itself, and within it really just
`App.jsx` — everything else is a leaf that `App.jsx` composes.

## How sign-in works

**1. The client is constructed once.**
`src/lib/supabase.js:4-5` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
from `import.meta.env`; line 7 passes them to `createClient`. This module-level
singleton is imported by both `App.jsx:3` and `Login.jsx:2`.

**2. The user submits the form.**
`src/pages/Login.jsx:15-23` renders two controlled inputs backed by local state
(lines 5-6). Submitting calls `handleLogin` (lines 9-13).

**3. Credentials go straight to Supabase.**
`Login.jsx:11` calls `supabase.auth.signInWithPassword({ email, password })` —
an HTTPS request from the browser directly to Supabase. No server of ours is
involved at any point.

**4a. On failure**, the message is stored in state (`Login.jsx:12`) and rendered
beneath the form (`Login.jsx:21`).

**4b. On success**, the Supabase SDK writes the session — access token and
refresh token — into the browser's `localStorage` under an `sb-*-auth-token`
key, then emits an auth-state event.

**5. The app reacts.**
`App.jsx:19-22` is subscribed via `onAuthStateChange`; it calls `setSession` and
the app re-renders.

**6. The route guard opens.** `RequireAuth` (defined at the top of `App.jsx`)
wraps each protected route and renders its children once `session` is truthy,
otherwise `<Navigate to="/login" replace />`.

**7. The user is moved off the form.** The `/login` route is itself guarded, in
the opposite direction — `session ? <Navigate to="/" replace /> : <Login />` —
so a signed-in user lands on the dashboard. `Login.jsx` contains no navigation
logic; the session arriving in `App` state is what drives the redirect, which
also covers a signed-in user typing `/login` directly.

**8. Sign-out** is a button in `Header.jsx` calling `supabase.auth.signOut()`.
It navigates nothing itself — the same `onAuthStateChange` subscription fires
with a null session and `RequireAuth` does the rest.

**9. On reload**, `App.jsx:15-18` calls `getSession()` once on mount to rehydrate
from localStorage. `App.jsx:23` unsubscribes on unmount.

### The part that isn't obvious: three states, not two

`getSession()` is asynchronous. If `session` were the only state, `null` would
have to mean both "signed out" and "haven't checked yet" — and the guard would
read `null` on the very first render, before the check could finish, and redirect
a signed-in user to `/login` on every page load.

So `App.jsx:12` adds a second flag, `loading`, initialised `true`. A `null`
session means *unknown* while `loading` is true, and *signed out* only once it
clears. `App.jsx:26` (`if (loading) return null`) holds the render back until the
answer is known. The flag is cleared in both the `.finally()` at line 18 and the
`onAuthStateChange` callback at line 21, because supabase-js v2 emits
`INITIAL_SESSION` on subscribe and either path may land first.

Collapsing these back into one variable reintroduces the bug.

### Two properties of the guard worth knowing

**It is UX, not security.** It only decides what React renders and is trivially
bypassed in devtools. Nothing in this repo enforces access. This is tolerable
only because no page fetches anything — the moment real data fetching is added,
Supabase Row Level Security becomes the actual boundary.

**It now runs in both directions.** `RequireAuth` pushes signed-out visitors off
`/` and `/saved`; the `/login` route pushes signed-in visitors to `/`. A
signed-out visitor sent to `/login` from `/saved` lands on `/` after signing in,
not back on `/saved` — the intended destination is not preserved.

## Configuration

Copy `.env.example` to `.env` and fill in both values. Vite inlines every
`VITE_`-prefixed variable into the built bundle as plaintext — the Supabase anon
key is designed for that and is safe, but no secret may ever carry a `VITE_`
prefix, because there is no server here to hold one.

If the variables are missing, `createClient` receives `undefined` and throws
`supabaseUrl is required` in the browser as the page loads. The dev server starts
either way, so a blank page plus that console error means missing config rather
than broken code.

## Known gaps

Pre-existing and understood — most likely exercises the course left open:

- **No return-to-destination after sign-in.** Signing in always lands on `/`,
  even if the visitor was originally headed for `/saved`. Supporting it means
  threading `location.state.from` through `RequireAuth`; left out deliberately.
- **`/saved` shows nothing real.** It is a static placeholder with no data
  fetching, like `Dashboard.jsx`. No table is read anywhere in the repo.
- **No stylesheet.** Components reference classNames (`app-header`, `brand`,
  `login-form`, `dashboard`, `error`) but no CSS file exists and nothing imports
  one. The app renders unstyled by default, not by failure.

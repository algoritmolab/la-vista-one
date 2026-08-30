# Acceptance tests — reload persistence fix

Proves that a signed-in user who reloads `/` or opens it in a new tab stays on
the dashboard, **without** weakening the guard that keeps signed-out visitors out.

## Why these are manual

The repo has no test files and no DOM test environment. `package.json:10` runs
`vitest run`, which exits non-zero against zero tests. Rendering `<App>` in a
test would require `jsdom` and `@testing-library/react` as new devDependencies,
which the change brief ruled out. These cases were therefore agreed as manual.

Consequence to accept knowingly: **there is no automated regression guard.** If
someone later collapses `loading` back into `session`, nothing fails loudly.

## Setup

1. `npm install`
2. `.env` must exist with real `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (template: `.env.example:2-3`)
3. `npm run dev` → http://localhost:5173/
4. A Supabase user you can sign in as

If the page is blank with `supabaseUrl is required` in the console, step 2 is
incomplete. That is a config problem, not a test failure.

---

## AT-1 — Reload keeps the dashboard *(the fix)*

**Precondition:** signed in, dashboard visible at `/`.

1. Sign in at `/login`.
2. Navigate to `/` manually. The dashboard renders.
3. Reload the page (Cmd-R).

**Expected:** the dashboard is still displayed. The URL is still `/`.

**Before the fix:** this landed on `/login` every time.

---

## AT-2 — New tab keeps the dashboard

**Precondition:** signed in, from AT-1.

1. Open a new tab to `http://localhost:5173/`.

**Expected:** the dashboard, not the login form.

**Why separate from AT-1:** a fresh tab has no in-memory React state at all, so
it exercises the `getSession()` rehydration path from a colder start.

---

## AT-3 — Signed-out visitors are still redirected *(negative test)*

**This is the most important case.** A fix that broke the guard entirely — for
example by rendering `<Dashboard />` unconditionally — would pass AT-1 and AT-2
and look like a success.

1. DevTools → Application → Local Storage → `http://localhost:5173`.
2. Delete the `sb-*-auth-token` key. (A fresh private window also works.)
3. Navigate to `/`.

**Expected:** redirected to `/login`, and the dashboard is never visible.

---

## AT-4 — Direct navigation while signed out

1. Still signed out from AT-3.
2. Type `http://localhost:5173/` directly into the address bar.

**Expected:** redirected to `/login`. The guard must not depend on in-app
navigation having happened first.

---

## AT-5 — The blank frame is imperceptible

`App.jsx:26` renders `null` while the session is being resolved. This is
intentional: the repo has no stylesheet, so a "Loading…" placeholder would render
unstyled.

1. Reload `/` while signed in, watching closely.

**Expected:** no visible flash of blank page under normal conditions.

**Optional deeper check:** DevTools → Network → throttle to "Slow 3G", or set a
breakpoint in the `.finally()` at `App.jsx:18`. Confirm the app always resolves
to either the dashboard or the login form — it must never sit blank forever.

---

## AT-6 — A failed session lookup still resolves

Guards the `.finally()` choice at `App.jsx:18`. Had that been a `.then()`, a
rejected `getSession()` would leave `loading` true permanently and strand the app
on a blank screen.

1. In DevTools, block requests to the Supabase host (Network → request blocking),
   or go offline.
2. Reload `/`.

**Expected:** the app resolves to the login form. It does **not** hang blank.

---

## Out of scope

After a successful sign-in, `/login` still renders the form rather than
redirecting to `/` — `App.jsx:33` renders `<Login />` unconditionally. This is a
separate, known defect that shares a root cause with the one fixed here. Do not
record it as a failure of these tests.

## Results

| Case | Result | Notes |
|------|--------|-------|
| AT-1 Reload keeps dashboard | | |
| AT-2 New tab keeps dashboard | | |
| AT-3 Signed-out still redirected | | |
| AT-4 Direct navigation while signed out | | |
| AT-5 Blank frame imperceptible | | |
| AT-6 Failed lookup still resolves | | |

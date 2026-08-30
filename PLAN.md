# Change plan — keep a signed-in user on the dashboard across reloads

**Status:** applied. `npm run build` passes (75 modules transformed). Manual
acceptance testing per `ACCEPTANCE.md` is still outstanding.

## Context

`src/App.jsx` tracked auth with a single piece of state, `session`, initialised
to `null`. The real session is read asynchronously via
`supabase.auth.getSession()`.

The route guard therefore read `null` on the first render and could not
distinguish **"signed out"** from **"not known yet"**. It treated the second as
the first:

```jsx
element={session ? <Dashboard /> : <Navigate to="/login" replace />}
```

React commits that first render — `<Navigate>` included — before `getSession()`
can resolve, so a signed-in user reloading `/` or opening it in a new tab was
redirected to `/login`. Because the redirect uses `replace`, there was not even a
back-button entry. **This was deterministic, not an intermittent race.**

**Goal:** a signed-in user reloading `/` stays on the dashboard.
**Constraints:** no styling changes, no new dependencies.

## Files changed

### `src/App.jsx` — the only file touched

The bug was entirely contained in how this one component modelled auth state, so
the fix is too. Three edits:

| Line | Change |
|------|--------|
| 10-11 | Comment explaining that a `null` session means two different things |
| 12 | `const [loading, setLoading] = useState(true)` |
| 15-18 | `getSession()` clears the flag via `.finally()` |
| 19-22 | `onAuthStateChange` clears the flag too |
| 26 | `if (loading) return null` — gate above the JSX |

Two deliberate choices inside that:

**`.finally()` rather than `.then()`.** A rejected `getSession()` must still
resolve the app to the signed-out state. With `.then()`, a network failure would
leave `loading` true forever and strand the user on a blank screen. Covered by
`ACCEPTANCE.md` AT-6.

**Clear the flag in both places.** supabase-js v2 emits `INITIAL_SESSION` on
subscribe, so either the promise or the listener may land first. Setting the flag
twice is idempotent and harmless; relying on only one is a race.

**`return null` rather than a spinner.** The brief forbade styling changes, and
the repo has no stylesheet at all — any "Loading…" text would render unstyled.
`null` adds no markup and no CSS. The cost is a brief blank frame (AT-5).

### What the fix is *not*

The guard itself — now `App.jsx:36` — is **byte-for-byte unchanged**. It was
always correct. It simply needed to stop running before the answer was known.
Anyone expecting the fix to live inside that ternary will be looking in the wrong
place.

## Order

One file, so ordering is trivial: edit `src/App.jsx`, then walk `ACCEPTANCE.md`.

## What stays untouched

- `src/pages/Login.jsx`
- `src/pages/Dashboard.jsx`
- `src/components/Header.jsx`
- `src/lib/supabase.js`
- `src/main.jsx`
- `index.html`
- `package.json` — **no new dependencies, and no new scripts**
- No new source files, no `vite.config.js`, no stylesheet

## Verification

Automated: none, by decision — see `ACCEPTANCE.md` for why, and for the
regression risk that accepting this leaves behind.

Manual: `ACCEPTANCE.md`, cases AT-1 through AT-6. AT-3 is the one not to skip —
a fix that broke the guard outright would pass AT-1 and AT-2 and still look
correct.

Build check already run and green:

```
npm run build   # ✓ 75 modules transformed
```

## Explicitly out of scope

After a successful sign-in, `/login` still renders the form instead of
redirecting to `/`, because `App.jsx:33` renders `<Login />` unconditionally.

This shares a root cause with the bug fixed here — the guard is one-directional —
but it is a separate defect and a separate one-line change. It was left alone
deliberately so that scoping it in remains a decision rather than an accident.

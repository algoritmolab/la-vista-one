import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

// The app header: brand link, and — once signed in — the user's email, a link
// to their saved views, and sign-out.
//
// Sign-out needs no navigation of its own. supabase.auth.signOut() triggers
// onAuthStateChange in App.jsx with a null session, and RequireAuth redirects
// off whichever protected page is open.
export default function Header({ session }) {
  return (
    <header className="app-header">
      <Link to="/" className="brand">La Vista One</Link>
      <nav>
        {session && (
          <>
            <Link to="/saved" className="nav-link">Saved</Link>
            <span className="user-email">{session.user?.email}</span>
            <button
              type="button"
              className="sign-out"
              onClick={() =>
                supabase.auth.signOut().catch((e) => console.error(e))
              }
            >
              Sign out
            </button>
          </>
        )}
      </nav>
    </header>
  )
}

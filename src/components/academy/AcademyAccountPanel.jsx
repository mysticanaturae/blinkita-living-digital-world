import React from "react";
import {
  getCurrentUser,
  getSession,
  onAuthStateChange,
  signInWithPassword,
  signOut,
  signUp
} from "../../lib/supabaseClient";
import { getSupabaseConfigurationStatus } from "../../lib/supabaseConfig";
import { getAcademyProfile } from "../../lib/academyCloud";
import "./AcademyAccountPanel.css";

export default function AcademyAccountPanel() {
  const configuration = getSupabaseConfigurationStatus();
  const [session, setSession] = React.useState(null);
  const [profile, setProfile] = React.useState(null);
  const [mode, setMode] = React.useState("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");

  const loadAccount = React.useCallback(async () => {
    try {
      const activeSession = await getSession();
      setSession(activeSession);
      if (activeSession) {
        const [user, academyProfile] = await Promise.all([
          getCurrentUser(),
          getAcademyProfile()
        ]);
        setSession((current) => current ? { ...current, user } : current);
        setProfile(academyProfile);
      } else {
        setProfile(null);
      }
    } catch (loadError) {
      setError(loadError.message || "Could not load your Academy account.");
    }
  }, []);

  React.useEffect(() => {
    if (!configuration.configured) return undefined;
    loadAccount();
    return onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) setProfile(null);
      else loadAccount();
    });
  }, [configuration.configured, loadAccount]);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const result = await signUp({ email, password, displayName });
        if (result.session) {
          setMessage("Your account has been created and you are signed in.");
          await loadAccount();
        } else {
          setMessage("Check your email to confirm your account, then return here to sign in.");
          setMode("signin");
        }
      } else {
        await signInWithPassword({ email, password });
        setMessage("You are signed in. Your Academy account is ready.");
        await loadAccount();
      }
      setPassword("");
    } catch (submitError) {
      setError(submitError.message || "We could not complete the account request.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await signOut();
      setSession(null);
      setProfile(null);
      setMessage("You have signed out.");
    } catch (signOutError) {
      setError(signOutError.message || "We could not sign you out.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="academy-account-panel" aria-labelledby="academy-account-title">
      <div className="academy-account-intro">
        <span className="academy-account-eyebrow">YOUR PERSONAL LEARNING SPACE</span>
        <h2 id="academy-account-title">Your Academy account</h2>
        <p>Sign in to keep your learning record, project submissions and certificates connected to your own account.</p>
      </div>

      {!configuration.configured ? (
        <div className="academy-account-not-ready" role="status">
          <span className="academy-account-status-dot" />
          <div>
            <strong>Cloud accounts are being connected.</strong>
            <p>{configuration.message} Account registration and cloud saving will become available after the Academy is connected to its Supabase project.</p>
          </div>
        </div>
      ) : session ? (
        <div className="academy-account-signed-in">
          <div>
            <span className="academy-account-status-dot is-active" />
            <strong>Signed in</strong>
            <p>{session.user?.email || "Your BLINKITA Academy account"}</p>
            {profile?.display_name && <small>{profile.display_name}</small>}
          </div>
          <button type="button" onClick={handleSignOut} disabled={busy}>
            {busy ? "PLEASE WAIT…" : "SIGN OUT"}
          </button>
        </div>
      ) : (
        <form className="academy-account-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label>
              Your name
              <input
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
                maxLength={100}
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
          <div className="academy-account-actions">
            <button type="submit" disabled={busy}>
              {busy ? "PLEASE WAIT…" : mode === "signup" ? "CREATE ACCOUNT" : "SIGN IN"}
            </button>
            <button
              type="button"
              className="academy-account-mode"
              onClick={() => {
                setMode((current) => current === "signin" ? "signup" : "signin");
                setError("");
                setMessage("");
              }}
              disabled={busy}
            >
              {mode === "signup" ? "I ALREADY HAVE AN ACCOUNT" : "CREATE AN ACCOUNT"}
            </button>
          </div>
        </form>
      )}

      {error && <p className="academy-account-feedback is-error" role="alert">{error}</p>}
      {message && <p className="academy-account-feedback is-success" role="status">{message}</p>}
      <p className="academy-account-privacy">Your account is personal. Project reviews and certificate records are handled through the Academy's protected database permissions.</p>
    </section>
  );
}

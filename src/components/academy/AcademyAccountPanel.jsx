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
        <span className="academy-account-eyebrow">{configuration.configured ? "YOUR PERSONAL LEARNING SPACE" : "FREE FOUNDATION · OPEN ACCESS"}</span>
        <h2 id="academy-account-title">{configuration.configured ? "Your Academy account" : "Start learning today."}</h2>
        <p>{configuration.configured ? "Sign in to keep your learning record and available account features connected to your own profile." : "The FREE · BASIC foundation is open. Begin with START HERE; no account or payment is required. Your lesson notes and progress stay in this browser on this device."}</p>
      </div>

      {!configuration.configured ? (
        <div className="academy-account-not-ready" role="status">
          <span className="academy-account-status-dot is-active" />
          <div>
            <strong>FREE · BASIC access is open.</strong>
            <p>Explore the published foundation lessons and knowledge checks at your own pace. Online accounts and cross-device synchronisation are not active yet, so keep your learning on this device for now.</p>
            <a className="academy-account-start-link" href="#academy-program-start-here" onClick={() => {
              const target = document.getElementById("academy-program-start-here");
              if (target) target.open = true;
            }}>START FREE LEARNING <span aria-hidden="true">↗</span></a>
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
      {configuration.configured ? <p className="academy-account-privacy">Your account is personal. Available account records are handled through the Academy's protected database permissions.</p> : <p className="academy-account-privacy">No registration is needed to explore the free foundation. Browser-stored progress is not a cloud backup and will not automatically move to another device.</p>}
    </section>
  );
}

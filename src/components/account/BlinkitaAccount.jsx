import React from "react";
import { Link } from "react-router-dom";
import { getSession, onAuthStateChange } from "../../lib/supabaseClient";
import { getSupabaseConfigurationStatus } from "../../lib/supabaseConfig";
import { YouniqueAccountCloud } from "../../ecosystem/YouniqueAccountCloud";
import "./BlinkitaAccount.css";

function formatDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not specified";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function NatalProfileCard({ profile }) {
  return (
    <article className="blinkita-account-membership">
      <div>
        <span className="blinkita-account-label">{profile.archivedAt ? "ARCHIVED PROFILE" : "PERSONAL PROFILE"}</span>
        <h3>{profile.profileName || "Untitled profile"}</h3>
      </div>
      <dl>
        <div><dt>Birth date</dt><dd>{formatDate(profile.birthDate)}</dd></div>
        <div><dt>Birth time</dt><dd>{profile.birthLocalTime || "Not specified"}</dd></div>
        <div><dt>Birth place</dt><dd>{profile.birthPlace || "Not specified"}</dd></div>
        <div><dt>Profile type</dt><dd>{profile.profileType || "Not specified"}</dd></div>
      </dl>
    </article>
  );
}

function MembershipCard({ membership, index }) {
  return (
    <article className="blinkita-account-membership" key={`${membership.createdAt || "membership"}-${index}`}>
      <div>
        <span className="blinkita-account-label">MEMBERSHIP {index + 1}</span>
        <h3>{membership.plan}</h3>
      </div>
      <span className={`blinkita-account-status is-${membership.status}`}>{membership.status.replaceAll("_", " ")}</span>
      <dl>
        <div><dt>Current period ends</dt><dd>{formatDate(membership.currentPeriodEnd)}</dd></div>
        <div><dt>Record created</dt><dd>{formatDate(membership.createdAt)}</dd></div>
      </dl>
    </article>
  );
}

export default function BlinkitaAccount() {
  const configuration = getSupabaseConfigurationStatus();
  const [session, setSession] = React.useState(null);
  const [snapshot, setSnapshot] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const requestSequence = React.useRef(0);

  const loadAccount = React.useCallback(async (activeSession) => {
    const requestId = ++requestSequence.current;
    if (!activeSession?.access_token) {
      setSnapshot(null);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await YouniqueAccountCloud.getMyAccountSnapshot();
      if (requestId !== requestSequence.current) return;
      if (result.userId !== activeSession.user?.id) {
        throw new Error("The account response did not match the currently signed-in user.");
      }
      setSnapshot(result);
    } catch (loadError) {
      if (requestId !== requestSequence.current) return;
      setSnapshot(null);
      setError(loadError.message || "Your account information could not be loaded.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!configuration.configured) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    const initialise = async () => {
      try {
        const activeSession = await getSession();
        if (!active) return;
        setSession(activeSession);
        await loadAccount(activeSession);
      } catch (loadError) {
        if (!active) return;
        setError(loadError.message || "Your sign-in session could not be checked.");
        setLoading(false);
      }
    };
    initialise();
    const unsubscribe = onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      loadAccount(nextSession);
    });
    return () => {
      active = false;
      requestSequence.current += 1;
      unsubscribe();
    };
  }, [configuration.configured, loadAccount]);

  async function refreshAccount() {
    const activeSession = await getSession();
    setSession(activeSession);
    await loadAccount(activeSession);
  }

  return (
    <main className="blinkita-account-page">
      <header className="blinkita-account-header">
        <span className="blinkita-account-eyebrow">BLINKITA OS™ · CREATOR IDENTITY</span>
        <h1>My BLINKITA Account</h1>
        <p>Your account identity and membership, connected through the existing Younique account system.</p>
      </header>

      {!configuration.configured ? (
        <section className="blinkita-account-panel" role="status">
          <h2>Cloud account connection is not configured</h2>
          <p>{configuration.message} No account data has been changed.</p>
        </section>
      ) : !session ? (
        <section className="blinkita-account-panel">
          <h2>Sign in to your BLINKITA account</h2>
          <p>Your existing BLINKITA sign-in is shared with the connected Younique account. Sign in through Academy, then return here to view your account.</p>
          <Link className="blinkita-account-link" to="/world/academy">GO TO SIGN IN <span aria-hidden="true">↗</span></Link>
        </section>
      ) : (
        <>
          <section className="blinkita-account-panel">
            <div className="blinkita-account-panel-heading">
              <div>
                <span className="blinkita-account-label">AUTHENTICATED ACCOUNT</span>
                <h2>{snapshot?.profile?.fullName || session.user?.email || "Your BLINKITA account"}</h2>
                <p>{session.user?.email || "Signed-in account"}</p>
              </div>
              <span className="blinkita-account-connected">CONNECTED</span>
            </div>
            {snapshot?.profile?.avatarUrl && (
              <img className="blinkita-account-avatar" src={snapshot.profile.avatarUrl} alt="Account profile" referrerPolicy="no-referrer" />
            )}
            <dl className="blinkita-account-details">
              <div><dt>Account ID</dt><dd>{snapshot?.userId || session.user?.id}</dd></div>
              <div><dt>Profile created</dt><dd>{formatDate(snapshot?.profile?.createdAt)}</dd></div>
            </dl>
          </section>

          <section className="blinkita-account-memberships">
            <div className="blinkita-account-section-heading">
              <div>
                <span className="blinkita-account-label">YOUNIQUE ACCOUNT DATA</span>
                <h2>My memberships</h2>
              </div>
              <button type="button" onClick={refreshAccount} disabled={loading}>{loading ? "REFRESHING…" : "REFRESH"}</button>
            </div>
            {loading ? (
              <p className="blinkita-account-muted" role="status">Loading your account information…</p>
            ) : error ? (
              <p className="blinkita-account-error" role="alert">{error}</p>
            ) : snapshot?.memberships?.length ? (
              <div className="blinkita-account-membership-list">
                {snapshot.memberships.map((membership, index) => <MembershipCard membership={membership} index={index} key={`${membership.createdAt || "membership"}-${index}`} />)}
              </div>
            ) : (
              <p className="blinkita-account-muted">No membership records are currently available for this account.</p>
            )}
          </section>
          <section className="blinkita-account-memberships">
            <div className="blinkita-account-section-heading">
              <div>
                <span className="blinkita-account-label">YOUR EXISTING YOUNIQUE DATA</span>
                <h2>My personal profiles</h2>
              </div>
            </div>
            {loading ? (
              <p className="blinkita-account-muted" role="status">Loading your personal profiles…</p>
            ) : error ? (
              <p className="blinkita-account-error" role="alert">{error}</p>
            ) : snapshot?.natalProfiles?.length ? (
              <div className="blinkita-account-membership-list">
                {snapshot.natalProfiles.map(profile => <NatalProfileCard profile={profile} key={profile.id} />)}
              </div>
            ) : (
              <p className="blinkita-account-muted">No personal profiles are currently available for this account.</p>
            )}
          </section>
        </>
      )}


      <p className="blinkita-account-footnote">This page currently provides read-only access to your own account, membership and personal profile records. Permissions and other private records remain protected and are not accessed here.</p>
    </main>
  );
}

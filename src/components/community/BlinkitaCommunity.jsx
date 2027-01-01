import React from "react";
import "./BlinkitaCommunity.css";
import ExpandableSection from "../shared/ExpandableSection";
import { getWorldState } from "../../core/state/WorldState.js";
import { Circles } from "../../ecosystem/Circles.js";
import { Ambassadors } from "../../ecosystem/Ambassadors.js";
import { getSession } from "../../lib/supabaseClient.js";
import { PublicMultiverseCloud } from "../../ecosystem/PublicMultiverseCloud.js";

const communityPaths = [
    {
        id: "people",
        icon: "◉",
        title: "PEOPLE",
        description:
            "Discover the people who are part of the Living World and the relationships forming between them."
    },
    {
        id: "connections",
        icon: "∞",
        title: "CONNECTIONS",
        description:
            "Explore meaningful connections between people, creations, ideas and Living Worlds."
    },
    {
        id: "world-builders",
        icon: "✦",
        title: "WORLD BUILDERS",
        description:
            "Meet the creators who are bringing new Living Worlds into existence."
    },
    {
        id: "shared-worlds",
        icon: "◌",
        title: "SHARED WORLDS",
        description:
            "Discover Living Worlds that are growing through collaboration and shared creation."
    },
    {
        id: "belonging",
        icon: "◇",
        title: "BELONGING",
        description:
            "Find the places, people and worlds where your presence can become part of something larger."
    },
    {
        id: "contribution",
        icon: "✧",
        title: "CONTRIBUTION",
        description:
            "Explore how your ideas, presence and creations can contribute to the Living World."
    }
];

export default function BlinkitaCommunity() {
    const [circles, setCircles] = React.useState(() => Circles.list());
    const [name, setName] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [visibility, setVisibility] = React.useState("private");
    const [notice, setNotice] = React.useState("");
    const [ambassador, setAmbassador] = React.useState(() => {
        const creatorId = getWorldState()?.creator?.id;
        return creatorId ? Ambassadors.getByCreator(creatorId) : null;
    });
    const [ambassadorName, setAmbassadorName] = React.useState(() => getWorldState()?.creator?.identity?.name || "");
    const [ambassadorLocality, setAmbassadorLocality] = React.useState("");
    const [ambassadorCountry, setAmbassadorCountry] = React.useState("");
    const [ambassadorBio, setAmbassadorBio] = React.useState("");
    const [ambassadorConsent, setAmbassadorConsent] = React.useState(false);
    const [ambassadorNotice, setAmbassadorNotice] = React.useState("");
    const [cloudConnection, setCloudConnection] = React.useState("checking");
    const [cloudAccountLinked, setCloudAccountLinked] = React.useState(false);
    const [cloudNotice, setCloudNotice] = React.useState("");
    const [publicProfile, setPublicProfile] = React.useState(null);
    const [publicProfileName, setPublicProfileName] = React.useState(() => getWorldState()?.creator?.identity?.name || "");
    const [publicProfileLocality, setPublicProfileLocality] = React.useState("");
    const [publicProfileCountry, setPublicProfileCountry] = React.useState("");
    const [publicProfileBio, setPublicProfileBio] = React.useState("");
    const [publicProfileDiscoverable, setPublicProfileDiscoverable] = React.useState(false);
    const [publicProfileConsent, setPublicProfileConsent] = React.useState(false);
    const [publicProfileBusy, setPublicProfileBusy] = React.useState(false);

    React.useEffect(() => {
        let active = true;
        async function checkCloudConnection() {
            const status = PublicMultiverseCloud.getStatus();
            if (!status.configured) {
                if (active) setCloudConnection("not-configured");
                return;
            }
            try {
                const session = await getSession();
                if (!active) return;
                if (!session?.user?.id) {
                    setCloudConnection("signed-out");
                    return;
                }
                setCloudConnection("signed-in");
                const savedProfile = await PublicMultiverseCloud.getMyPublicProfile();
                if (!active) return;
                if (savedProfile) {
                    setPublicProfile(savedProfile);
                    setPublicProfileName(savedProfile.display_name || "");
                    setPublicProfileLocality(savedProfile.locality || "");
                    setPublicProfileCountry(savedProfile.country || "");
                    setPublicProfileBio(savedProfile.bio || "");
                    setPublicProfileDiscoverable(savedProfile.is_discoverable === true);
                    setPublicProfileConsent(savedProfile.is_discoverable === true);
                }
                const creatorId = getWorldState()?.creator?.id;
                if (creatorId) {
                    const link = await PublicMultiverseCloud.getLocalCreatorLink(creatorId);
                    if (active) setCloudAccountLinked(Boolean(link));
                }
            } catch (error) {
                if (active) {
                    setCloudConnection("error");
                    setCloudNotice(error.message || "The account connection could not be checked.");
                }
            }
        }
        checkCloudConnection();
        return () => { active = false; };
    }, []);

    async function linkCreatorAccount() {
        const creatorId = getWorldState()?.creator?.id;
        if (!creatorId) {
            setCloudNotice("Your local Creator profile is not ready yet.");
            return;
        }
        try {
            await PublicMultiverseCloud.linkLocalCreator(creatorId);
            setCloudAccountLinked(true);
            setCloudNotice("Your local Creator identity is now privately linked to this BLINKITA account. No profile or local content has been published or transferred.");
        } catch (error) {
            setCloudNotice(error.message || "The Creator identity could not be linked.");
        }
    }

    async function savePublicProfile(event) {\n        event.preventDefault();\n        setPublicProfileBusy(true);\n        try {\n            const saved = await PublicMultiverseCloud.saveMyPublicProfile({ displayName: publicProfileName, locality: publicProfileLocality, country: publicProfileCountry, bio: publicProfileBio, isDiscoverable: publicProfileDiscoverable }, { consent: publicProfileConsent });\n            setPublicProfile(saved);\n            setCloudNotice(publicProfileDiscoverable ? "Your curated Creator profile is now discoverable in the BLINKITA MULTIVERSE." : "Your Creator profile is saved privately. It is not discoverable.");\n        } catch (error) { setCloudNotice(error.message || "The public profile could not be saved."); }\n        finally { setPublicProfileBusy(false); }\n    }\n\n    async function turnOffPublicProfile() {\n        setPublicProfileBusy(true);\n        try {\n            const updated = await PublicMultiverseCloud.turnOffPublicProfile();\n            setPublicProfile(current => current ? { ...current, ...updated, is_discoverable: false } : current);\n            setPublicProfileDiscoverable(false);\n            setPublicProfileConsent(false);\n            setCloudNotice("Your public profile is no longer discoverable. Your saved profile details remain private in your account.");\n        } catch (error) { setCloudNotice(error.message || "Public visibility could not be switched off."); }\n        finally { setPublicProfileBusy(false); }\n    }\n\n    function refreshCircles() {
        setCircles(Circles.list());
    }

    function createCircle(event) {
        event.preventDefault();
        const creator = getWorldState()?.creator;
        if (!creator?.id) {
            setNotice("Your Creator profile is not ready yet. Complete the initial setup before creating a Circle.");
            return;
        }

        const result = Circles.create({
            name,
            description,
            visibility,
            owner: {
                id: creator.id,
                name: creator.identity?.name || "Creator"
            }
        });

        if (!result.ok) {
            setNotice(
                result.reason === "storage-unavailable"
                    ? "This browser could not save the Circle. Check your local storage settings and try again."
                    : "Add a Circle name before saving."
            );
            return;
        }

        setName("");
        setDescription("");
        setVisibility("private");
        setNotice("Your Circle has been created in this browser.");
        refreshCircles();
    }

    function joinAmbassadors(event) {
        event.preventDefault();
        const creatorId = getWorldState()?.creator?.id;
        if (!creatorId) {
            setAmbassadorNotice("Your Creator profile is not ready yet. Complete the initial setup first.");
            return;
        }
        const result = Ambassadors.join({
            creatorId,
            displayName: ambassadorName,
            locality: ambassadorLocality,
            country: ambassadorCountry,
            bio: ambassadorBio,
            consent: ambassadorConsent
        });
        if (!result.ok) {
            const messages = {
                "consent-required": "Please confirm that you want your public name and chosen region to appear in the Ambassador network.",
                "profile-fields-required": "Add your public name, locality and country before joining.",
                "storage-unavailable": "This browser could not save your Ambassador profile."
            };
            setAmbassadorNotice(messages[result.reason] || "The Ambassador profile could not be saved.");
            return;
        }
        setAmbassador(result.ambassador);
        setAmbassadorNotice("Your Ambassador light is now part of the local network preview.");
    }

    function leaveAmbassadors() {
        const creatorId = getWorldState()?.creator?.id;
        const result = Ambassadors.leave(creatorId);
        setAmbassador(result.ok ? result.ambassador : null);
        setAmbassadorNotice(result.ok ? "Your public Ambassador light has been switched off." : "The Ambassador profile could not be updated.");
    }

    function archiveCircle(circleId) {
        const creatorId = getWorldState()?.creator?.id;
        const result = Circles.archive(circleId, creatorId);
        setNotice(result.ok ? "The Circle has been archived." : "Only the Circle owner can archive it.");
        refreshCircles();
    }

    return (
        <main className="blinkita-community">
            <section className="community-header">
                <div className="community-kicker">BLINKITA COMMUNITY™</div>
                <h1>A LIVING COMMUNITY</h1>
                <p>
                    Explore how people, relationships and shared creations can form a connected living ecosystem.
                </p>
            </section>

            <section className="community-account-link" aria-labelledby="community-account-link-title">
                <div>
                    <span className="community-circle-eyebrow">PRIVATE ACCOUNT CONNECTION</span>
                    <h2 id="community-account-link-title">Connect your Creator identity</h2>
                    <p>Link this browser-based Creator identity to your signed-in BLINKITA account. This private link does not publish your profile or transfer Circles, Ambassador details or Market content.</p>
                    {cloudConnection === "not-configured" && <p className="community-account-status">Cloud accounts are not configured yet. Your local work remains available in this browser.</p>}
                    {cloudConnection === "signed-out" && <p className="community-account-status">Sign in to your BLINKITA account to create a private identity link.</p>}
                    {cloudConnection === "error" && <p className="community-account-status" role="status">{cloudNotice}</p>}
                    {cloudConnection === "signed-in" && <p className="community-account-status">{cloudAccountLinked ? "This local Creator identity is privately linked to your account." : "Your account is signed in. This local Creator identity has not been linked yet."}</p>}
                    {cloudNotice && cloudConnection !== "error" && <p className="community-account-status" role="status">{cloudNotice}</p>}
                </div>
                {cloudConnection === "signed-in" && !cloudAccountLinked && <button type="button" className="community-circle-submit" onClick={linkCreatorAccount}>LINK CREATOR IDENTITY</button>}
                {cloudConnection === "checking" && <span className="community-account-status">Checking account connection…</span>}
            </section>

            {cloudConnection === "signed-in" && cloudAccountLinked && (
                <section className="community-public-profile" aria-labelledby="community-public-profile-title">
                    <div className="community-public-profile-heading">
                        <span className="community-circle-eyebrow">YOUR MULTIVERSE PRESENCE</span>
                        <h2 id="community-public-profile-title">Your Creator profile</h2>
                        <p>Choose the small set of details that can represent you across BLINKITA. Your account email, private work and local records are never included here.</p>
                    </div>
                    <form className="community-public-profile-form" onSubmit={savePublicProfile}>
                        <label>PUBLIC NAME<input value={publicProfileName} onChange={event => setPublicProfileName(event.target.value)} maxLength={80} required /></label>
                        <label>YOUR TOWN OR REGION<input value={publicProfileLocality} onChange={event => setPublicProfileLocality(event.target.value)} maxLength={100} required placeholder="For example, Hopkins" /></label>
                        <label>COUNTRY<input value={publicProfileCountry} onChange={event => setPublicProfileCountry(event.target.value)} maxLength={100} required placeholder="For example, Belize" /></label>
                        <label className="community-public-profile-bio">A SHORT INTRODUCTION <span>OPTIONAL</span><textarea value={publicProfileBio} onChange={event => setPublicProfileBio(event.target.value)} rows={3} maxLength={240} placeholder="What are you creating or connecting around?" /></label>
                        <label className="community-public-profile-consent">
                            <input type="checkbox" checked={publicProfileDiscoverable} onChange={event => setPublicProfileDiscoverable(event.target.checked)} />
                            <span>Make my Creator profile discoverable in the BLINKITA MULTIVERSE. Only the details above will be public.</span>
                        </label>
                        {publicProfileDiscoverable && (
                            <label className="community-public-profile-consent">
                                <input type="checkbox" checked={publicProfileConsent} onChange={event => setPublicProfileConsent(event.target.checked)} />
                                <span>I give explicit permission for these profile details to be publicly visible. I understand I can switch this off at any time.</span>
                            </label>
                        )}
                        <div className="community-public-profile-actions">
                            <button type="submit" className="community-circle-submit" disabled={publicProfileBusy}>{publicProfileBusy ? "SAVING…" : "SAVE CREATOR PROFILE"}</button>
                            {publicProfile?.is_discoverable && <button type="button" className="community-circle-archive" onClick={turnOffPublicProfile} disabled={publicProfileBusy}>TURN OFF PUBLIC VISIBILITY</button>}
                        </div>
                        <p className="community-account-status" role="status">{publicProfile?.is_discoverable ? "Your profile is currently discoverable." : "Your profile is private until you choose to make it discoverable."}</p>
                    </form>
                </section>
            )}

            <ExpandableSection
                className="community-circles-disclosure"
                eyebrow="YOUR CIRCLES"
                title="Create a space for connection"
                description="Bring people together around a shared interest, intention or creative journey."
                defaultOpen
            >
                <section className="community-circles">
                    <form className="community-circle-form" onSubmit={createCircle}>
                        <div className="community-circle-form-heading">
                            <span className="community-circle-symbol" aria-hidden="true">◎</span>
                            <div>
                                <h2>CREATE A CIRCLE</h2>
                                <p>Start with a name and choose how visible this Circle should be.</p>
                            </div>
                        </div>

                        <label>
                            CIRCLE NAME
                            <input
                                value={name}
                                onChange={event => setName(event.target.value)}
                                placeholder="For example, Conscious Creators"
                                maxLength={80}
                                required
                            />
                        </label>

                        <label>
                            WHAT BRINGS THIS CIRCLE TOGETHER? <span>OPTIONAL</span>
                            <textarea
                                value={description}
                                onChange={event => setDescription(event.target.value)}
                                placeholder="Describe its shared interest or intention."
                                rows={3}
                                maxLength={500}
                            />
                        </label>

                        <label>
                            VISIBILITY
                            <select value={visibility} onChange={event => setVisibility(event.target.value)}>
                                <option value="private">Private · only the owner for now</option>
                                <option value="invite-only">Invite-only · invitation access planned</option>
                                <option value="discoverable">Discoverable · public discovery planned</option>
                            </select>
                        </label>

                        <button type="submit" className="community-circle-submit">CREATE MY CIRCLE</button>
                        {notice && <p className="community-circle-notice" role="status">{notice}</p>}
                    </form>

                    <div className="community-circle-list">
                        <div className="community-circle-list-heading">
                            <div>
                                <span className="community-circle-eyebrow">YOUR SPACE</span>
                                <h2>YOUR CIRCLES</h2>
                            </div>
                            <span className="community-circle-count">{circles.length}</span>
                        </div>

                        {circles.length ? (
                            <div className="community-circle-items">
                                {circles.map(circle => (
                                    <article className="community-circle-item" key={circle.id}>
                                        <div className="community-circle-item-top">
                                            <span className="community-circle-symbol" aria-hidden="true">◎</span>
                                            <span className="community-circle-visibility">{circle.visibility.replace("-", " ")}</span>
                                        </div>
                                        <h3>{circle.name}</h3>
                                        {circle.description && <p>{circle.description}</p>}
                                        <div className="community-circle-meta">
                                            <span>{circle.members.length} {circle.members.length === 1 ? "member" : "members"}</span>
                                            <span>{circle.status}</span>
                                        </div>
                                        <button type="button" className="community-circle-archive" onClick={() => archiveCircle(circle.id)}>
                                            ARCHIVE CIRCLE
                                        </button>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="community-circle-empty">
                                <span aria-hidden="true">◌</span>
                                <h3>Your first Circle starts here.</h3>
                                <p>Create a space for a group, shared interest or creative collaboration.</p>
                            </div>
                        )}
                    </div>

                    <p className="community-circle-foundation-note">
                        <strong>Current foundation:</strong> Circles are saved locally in this browser. Invitations,
                        cross-account membership, shared Market listings and community discovery will be connected
                        when the platform backend is ready. Private Market drafts are never shared.
                    </p>
                </section>
            </ExpandableSection>

            <ExpandableSection
                className="community-ambassadors-disclosure"
                eyebrow="BLINKITA AMBASSADORS"
                title="Add your light to the BLINKITA network"
                description="Choose the place you want to represent. Your location is entered by you, never collected automatically."
            >
                <section className="community-ambassadors">
                    <div className="community-ambassador-intro">
                        <span className="community-ambassador-light" aria-hidden="true">✦</span>
                        <div>
                            <h2>THE BLINKITA LIGHT NETWORK</h2>
                            <p>Each light represents a creator who has chosen to be visible in the community. These consented regional records will provide the foundation for map lights, creator profiles and public Market connections when shared accounts are available.</p>
                        </div>
                    </div>
                    {ambassador?.status === "active" ? (
                        <div className="community-ambassador-active">
                            <div>
                                <span className="community-circle-eyebrow">YOUR LIGHT IS ON</span>
                                <h3>{ambassador.displayName}</h3>
                                <p>{ambassador.locality}, {ambassador.country}</p>
                                {ambassador.bio && <p>{ambassador.bio}</p>}
                            </div>
                            <button type="button" className="community-circle-archive" onClick={leaveAmbassadors}>TURN OFF MY LIGHT</button>
                        </div>
                    ) : (
                        <form className="community-ambassador-form" onSubmit={joinAmbassadors}>
                            <label>PUBLIC NAME<input value={ambassadorName} onChange={event => setAmbassadorName(event.target.value)} maxLength={80} required placeholder="The name people will see" /></label>
                            <label>YOUR TOWN OR REGION<input value={ambassadorLocality} onChange={event => setAmbassadorLocality(event.target.value)} maxLength={100} required placeholder="For example, Hopkins" /></label>
                            <label>COUNTRY<input value={ambassadorCountry} onChange={event => setAmbassadorCountry(event.target.value)} maxLength={100} required placeholder="For example, Belize" /></label>
                            <label className="community-ambassador-bio">A SHORT INTRODUCTION <span>OPTIONAL</span><textarea value={ambassadorBio} onChange={event => setAmbassadorBio(event.target.value)} rows={3} maxLength={240} placeholder="What are you creating or connecting around?" /></label>
                            <label className="community-ambassador-consent">
                                <input type="checkbox" checked={ambassadorConsent} onChange={event => setAmbassadorConsent(event.target.checked)} />
                                <span>I agree to show my public name and the town/region and country I entered in the BLINKITA Ambassador network. I can turn off my light at any time.</span>
                            </label>
                            <button type="submit" className="community-circle-submit">ADD MY LIGHT</button>
                        </form>
                    )}
                    {ambassadorNotice && <p className="community-circle-notice" role="status">{ambassadorNotice}</p>}
                    <div className="community-ambassador-regions">
                        <div className="community-circle-list-heading">
                            <div><span className="community-circle-eyebrow">PUBLIC COMMUNITY PRESENCE</span><h2>LIGHTS BY REGION</h2></div>
                            <span className="community-circle-count">{Ambassadors.getPublicLights().reduce((sum, item) => sum + item.count, 0)}</span>
                        </div>
                        {Ambassadors.getPublicLights().length ? (
                            <div className="community-ambassador-light-grid">
                                {Ambassadors.getPublicLights().map(light => (
                                    <article className="community-ambassador-region" key={light.id}>
                                        <span className="community-ambassador-region-symbol" aria-hidden="true">✦</span>
                                        <div><h3>{light.locality}</h3><p>{light.country}</p><span>{light.count} {light.count === 1 ? "light" : "lights"}</span></div>
                                        <div className="community-ambassador-names">{light.ambassadors.map(person => <span key={person.id}>{person.displayName}</span>)}</div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="community-circle-empty"><span aria-hidden="true">✧</span><h3>The first lights are waiting to appear.</h3><p>When creators opt in, their chosen regions will begin to illuminate the network.</p></div>
                        )}
                    </div>
                    <p className="community-circle-foundation-note"><strong>Privacy by design:</strong> no GPS, street address or automatic location lookup is used. This is a local browser preview; a shared global map and cross-account profiles will require the platform backend and a real map layer.</p>
                </section>
            </ExpandableSection>

            <ExpandableSection
                className="community-paths-disclosure"
                eyebrow="YOUR LIVING CONNECTIONS"
                title="Explore the ways we connect"
                description="Discover people, relationships, creators and shared worlds that are becoming together."
            >
                <section className="community-paths" aria-label="Blinkita Community paths">
                    {communityPaths.map(path => (
                        <article key={path.id} className="community-path-card">
                            <span className="community-path-icon" aria-hidden="true">{path.icon}</span>
                            <span className="community-path-title">{path.title}</span>
                            <span className="community-path-description">{path.description}</span>
                        </article>
                    ))}
                </section>
            </ExpandableSection>

            <ExpandableSection
                className="community-principle-disclosure"
                eyebrow="THE BLINKITA COMMUNITY PRINCIPLE"
                title="Community is a living field we create together."
                description="Belonging grows through presence, relationship and contribution."
            >
                <p className="community-principle-copy">
                    Community is not only a place we join. It takes shape through
                    the relationships, ideas and creations we bring into connection.
                </p>
            </ExpandableSection>
        </main>
    );
}

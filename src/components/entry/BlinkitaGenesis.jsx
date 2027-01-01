import { useNavigate } from "react-router-dom";

import "./BlinkitaGenesis.css";
import ExpandableSection from "../shared/ExpandableSection";

export default function BlinkitaGenesis() {

    const navigate = useNavigate();

    function enterEcosystem() {
        navigate("/ecosystem");
    }

    function enterAcademy() {
        navigate("/world/academy");
    }

    return (

        <main className="blinkita-genesis">

            <div className="genesis-background" />

            <div className="genesis-overlay" />

            <section className="genesis-content">

                <div className="genesis-kicker">
                    BLINKITA OS™
                </div>

                <h1>
                    ONE VISION.<br />
                    ONE ECOSYSTEM.<br />
                    INFINITE WORLDS.
                </h1>

                <ExpandableSection
                    className="genesis-intro-disclosure"
                    eyebrow="A LIVING DIGITAL ECOSYSTEM"
                    title="Discover what lives inside BLINKITA"
                    description="A connected space for creation, exploration, memory and evolution."
                >
                    <p className="genesis-lead">
                        Imagine having everything you need to create,
                        explore, remember and evolve in one living
                        digital ecosystem.
                    </p>

                    <p className="genesis-memory">
                        Remember what you create.<br />
                        Discover what wants to become next.
                    </p>
                </ExpandableSection>

                <button
                    type="button"
                    className="genesis-enter"
                    onClick={enterEcosystem}
                >
                    ENTER THE ECOSYSTEM
                </button>

                <button
                    type="button"
                    className="genesis-enter genesis-academy-enter"
                    onClick={enterAcademy}
                >
                    START WITH THE FREE ACADEMY
                </button>

            </section>

        </main>

    );

}

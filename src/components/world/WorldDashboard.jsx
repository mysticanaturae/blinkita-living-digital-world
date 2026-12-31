/*
==========================================
BLINKITA METHOD™

BLINKITA OS™

WORLD DASHBOARD™

Living World Control Center™

Version 2.0
==========================================
*/


import {

    getWorldState

}

from "../../core/state/WorldState";

import { useNavigate } from "react-router-dom";





export default function WorldDashboard(){

    const navigate = useNavigate();

    const world = getWorldState();

    const activeWorld = world.livingWorld;






    return (


        <section className="world-dashboard">



            <header>


                <h1>
                    🌎 {activeWorld?.identity?.name || "My Living World™"}
                </h1>

                <p>
                    {activeWorld?.identity?.essence || "Every Living World remembers, evolves and responds."}
                </p>

                <button
                    type="button"
                    onClick={() => navigate("/living-worlds")}
                    style={{
                        marginTop: "12px",
                        padding: "10px 16px",
                        border: "1px solid rgba(255,255,255,.2)",
                        borderRadius: "999px",
                        background: "transparent",
                        color: "inherit",
                        cursor: "pointer"
                    }}
                >
                    ALL LIVING WORLDS →
                </button>






            </header>






            <section className="world-card">



                <h2>

                    🌱 Current World

                </h2>



                <p>

                    Status:

                    {" "}

                    {world.status}

                </p>





                <p>

                    Current Portal:

                    {" "}

                    {world.currentPortal}

                </p>






                <p>

                    Progress:

                    {" "}

                    {world.progress}

                    %

                </p>





            </section>









            <section className="world-card">


                <h2>

                    🧠 Intelligence

                </h2>



                <p>

                    Level:

                    {" "}

                    {

                    world.intelligence?.level || 0

                    }


                </p>



                <p>

                    Insights:

                    {" "}

                    {

                    world.intelligence?.insights?.length || 0

                    }


                </p>



            </section>









            <section className="world-card">


                <h2>

                    🧭 Journey

                </h2>



                <p>

                    Stage:

                    {" "}

                    {

                    world.journey?.stage

                    }

                </p>



                <p>

                    Milestones:

                    {" "}

                    {

                    world.journey?.milestones?.length || 0

                    }

                </p>


            </section>









            <section className="world-card">


                <h2>

                    ⚖️ Governance

                </h2>



                <p>

                    Decisions:

                    {" "}

                    {

                    world.governance?.decisions || 0

                    }

                </p>


            </section>









            <section className="world-card">


                <h2>

                    🌱 Memory

                </h2>



                <p>

                    Memories:

                    {" "}

                    {

                    world.memory?.events?.length || 0

                    }

                </p>


            </section>





        </section>


    );


}
/*
BLINKITA METHOD™
BLINKITA OS™

CREATOR
Who You Are as Creator

CREATOR DASHBOARD
*/

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    calculateTzolkin as calculateCoreTzolkin,
    calculateLivingTime as calculateCoreLivingTime
} from "../../core/tzolkin/TzolkinCalculator";

import {
    tzolkinSigns as TZOLKIN_SIGNS
} from "../../core/tzolkin/TzolkinData";

import {
    getWorldState,
    updateWorldState
} from "../../core/state/WorldState";

import {
    getSignImage
} from "../../core/tzolkin/TzolkinImages";


import "./CreatorDashboard.css";

/*
====================================================
TZOLK'IN
====================================================
*/



/*
====================================================
TZOLK'IN VISUALS
====================================================
*/

function TzolkinSignVisual({ sign, className = "" }) {
    if (!sign) return null;

    return (
        <span className={`tzolkin-sign-visual ${className}`}>
            <img
                src={getSignImage(sign.classic)}
                alt={`${sign.classic} Tzolk'in sign`}
                onError={(event) => {
                    event.currentTarget.style.display = "none";

                    const fallback =
                        event.currentTarget.nextElementSibling;

                    if (fallback) {
                        fallback.style.opacity = "1";
                    }
                }}
            />

            <span className="tzolkin-sign-fallback">
                {sign.symbol}
            </span>
        </span>
    );
}

const birthEnergyMessages = [
    "Your birth energy carries a living pattern that can reveal how you naturally begin, move and respond.",
    "Your birth energy is a way of meeting the world. Notice what becomes easier when you create from it.",
    "Your birth energy carries a quality of perception. Today, notice what this quality helps you see.",
    "Your birth energy is not a label. It is a living pattern you can learn to recognize through experience.",
    "Today offers another way to experience your birth energy. Notice where it feels naturally expressed.",
    "Your birth energy can become a compass when you pay attention to what feels aligned rather than forced.",
    "There is a particular intelligence in your birth energy. Give it space to speak through today's experience.",
    "Your birth energy accompanies your creator journey. Notice what it brings forward when you make something real.",
    "The more consciously you meet your birth energy, the more clearly you may recognize your own creative rhythm.",
    "Your birth energy is part of your starting pattern. Today, notice how it meets what is happening around you.",
    "A living energy changes through experience without losing its essence. Observe what your birth energy is teaching you.",
    "Your birth energy can illuminate a quality you already carry. Today, look for it in your choices and creations.",
    "Your original energy is still present beneath everything you have become. Notice what remains unmistakably yours.",
    "Birth energy becomes meaningful through lived experience. Let today's encounters show you another facet of it.",
    "Your birth energy offers a particular doorway into creation. Notice what happens when you trust that doorway.",
    "Today can reveal a new layer of an energy you have carried since the beginning. Stay curious.",
    "Your birth energy is a foundation, not a limitation. Let it inform you without defining the whole of you.",
    "Something in today's rhythm may echo your original energy. Notice the resonance rather than searching for an answer.",
    "Your birth energy and today's energy meet as a living dialogue. Pay attention to what emerges between them.",
    "Your birth energy is part of the intelligence of your creator path. Today, let it become something you experience, not merely know."
];

/*
====================================================
JULIAN DAY
====================================================
*/

function calculateTzolkin(year, month, day) {
    const result = calculateCoreTzolkin(
        new Date(Date.UTC(year, month - 1, day))
    );

    return {
        tone: result.tone.number,
        signIndex: result.sign.index,
        sign: TZOLKIN_SIGNS[result.sign.index],
        kin: result.kin
    };
}

function getReadableTzolkinSign(sign) {
    const akbal = "Ak" + String.fromCharCode(39) + "b" + String.fromCharCode(39) + "al";
    return sign?.classic || "";
}

function getTzolkinKeywords(sign) {
    const keywords = {
        2: ["Inner world", "Renewal", "Emergence"],
        14: ["Vision", "Perspective", "Possibility"],
        17: ["Clarity", "Discernment", "Truth"]
    };
    return keywords[sign?.index] || [sign?.meaning || "Awareness", sign?.element || "Presence", "Expression"];
}

/*
====================================================
LIVING TIME CALCULATION
====================================================
*/

/*
====================================================
CREATOR AVATARS
====================================================
*/

const creatorSymbols = [
    {
        symbol: "🌱",
        name: "Seed Creator",
        meaning: "Creator of beginnings",
        message:
            "You plant the first seeds. Your ideas may still be small, but every Living World begins with intention."
    },
    {
        symbol: "🌿",
        name: "Nature Creator",
        meaning: "Creator connected with life",
        message:
            "You create through connection, harmony and natural rhythms."
    },
    {
        symbol: "🦋",
        name: "Explorer Creator",
        meaning: "Discoverer of possibilities",
        message:
            "Your gift is curiosity. You discover new paths by exploring possibilities."
    },
    {
        symbol: "🌙",
        name: "Dreamer Creator",
        meaning: "Creator of visions",
        message:
            "Your creations begin in imagination. Protect your visions and give them room to grow."
    },
    {
        symbol: "✨",
        name: "Vision Creator",
        meaning: "Creator of future possibilities",
        message:
            "You naturally see what could become. Every vision becomes real through a small act of creation."
    },
    {
        symbol: "☀️",
        name: "Light Creator",
        meaning: "Creator who brings clarity",
        message:
            "You bring clarity and new perspectives into the world."
    },
    {
        symbol: "🔥",
        name: "Fire Creator",
        meaning: "Creator of transformation",
        message:
            "You create through passion, courage and change."
    },
    {
        symbol: "🌊",
        name: "Flow Creator",
        meaning: "Creator who follows living rhythms",
        message:
            "Your strength comes from listening, adapting and moving with inspiration."
    },
    {
        symbol: "🌎",
        name: "World Creator",
        meaning: "Creator of Living Worlds",
        message:
            "You create spaces where ideas, experiences and people can meet."
    },
    {
        symbol: "🪶",
        name: "Wisdom Creator",
        meaning: "Creator carrying knowledge",
        message:
            "You transform experience, memory and wisdom into something meaningful."
    },
    {
        symbol: "🌀",
        name: "Spiral Creator",
        meaning: "Creator of evolution and cycles",
        message:
            "You understand that every creation continues to evolve."
    },
    {
        symbol: "🌺",
        name: "Beauty Creator",
        meaning: "Creator of harmony and expression",
        message:
            "You bring beauty, emotion and harmony into your creations."
    },
    {
        symbol: "🐚",
        name: "Ocean Creator",
        meaning: "Creator connected with depth and memory",
        message:
            "You create from deep inner places, where hidden possibilities wait."
    },
    {
        symbol: "⭐",
        name: "Star Creator",
        meaning: "Creator guided by inspiration",
        message:
            "You follow sparks of inspiration and moments of wonder."
    },
    {
        symbol: "🌈",
        name: "Rainbow Creator",
        meaning: "Creator of connection and diversity",
        message:
            "You bring different ideas and perspectives together."
    },
    {
        symbol: "🦅",
        name: "Freedom Creator",
        meaning: "Creator expanding beyond limits",
        message:
            "Your creations grow when you allow yourself to imagine without limits."
    },
    {
        symbol: "🐉",
        name: "Transformation Creator",
        meaning: "Creator of deep change",
        message:
            "Your creations can transform perspectives and experiences."
    },
    {
        symbol: "💎",
        name: "Crystal Creator",
        meaning: "Creator of clarity and value",
        message:
            "You see the essence hidden inside ideas and bring clarity to them."
    },
    {
        symbol: "🌳",
        name: "Guardian Creator",
        meaning: "Creator protecting wisdom",
        message:
            "You create with care, responsibility and patience."
    },
    {
        symbol: "🧭",
        name: "Navigator Creator",
        meaning: "Creator finding the path",
        message:
            "Your creations help reveal paths where others may see uncertainty."
    },
    {
        symbol: "🌌",
        name: "Cosmic Creator",
        meaning: "Creator connected with universal patterns",
        message:
            "You naturally see connections between ideas, moments and possibilities."
    },
    {
        symbol: "🌸",
        name: "Heart Creator",
        meaning: "Creator of beauty and connection",
        message:
            "You create through emotion, authenticity and connection."
    },
    {
        symbol: "🪨",
        name: "Foundation Creator",
        meaning: "Creator building strong roots",
        message:
            "You build patiently, creating strong foundations for what comes next."
    },
    {
        symbol: "🌬️",
        name: "Spirit Creator",
        meaning: "Creator guided by intuition and flow",
        message:
            "You listen to subtle inspiration and bring invisible ideas into visible form."
    }
];

/*
====================================================
LIVING CARD ORACLE
====================================================
*/

const livingCards = [
    { id: "rhythm", title: "RHYTHM", image: "/oracle/free/blinkita-rhythm.png", symbol: "◌" },
    { id: "listening", title: "LISTENING", image: "/oracle/free/blinkita-listening.png", symbol: "⌁" },
    { id: "rest", title: "REST", image: "/oracle/free/blinkita-rest.png", symbol: "☾" },
    { id: "boundaries", title: "BOUNDARIES", image: "/oracle/free/blinkita-boundaries.png", symbol: "◇" },
    { id: "feeling", title: "FEELING", image: "/oracle/free/blinkita-feeling.png", symbol: "♡" },
    { id: "inner-clock", title: "INNER CLOCK", image: "/oracle/free/blinkita-inner-clock.png", symbol: "◷" },
    { id: "presence", title: "PRESENCE", image: "/oracle/free/blinkita-presence.png", symbol: "✧" },
    { id: "embodiment", title: "EMBODIMENT", image: "/oracle/free/blinkita-embodiment.png", symbol: "◎" },
    { id: "body-memory", title: "BODY MEMORY", image: "/oracle/free/blinkita-body-memory.png", symbol: "❋" },
    { id: "transformation", title: "TRANSFORMATION", image: "/oracle/free/blinkita-transformation.png", symbol: "⟲" }
];

/*
====================================================
DAILY CREATOR QUESTIONS
====================================================
*/

const creatorQuestions = [
    "What wants to become more alive in you today?",
    "What are you noticing about yourself today?",
    "What part of your creation feels most alive right now?",
    "What are you ready to see differently?",
    "What is asking for your attention today?",
    "What have you learned about yourself recently?",
    "What would you create if you trusted yourself more?",
    "What is changing inside your way of creating?",
    "What do you want your Living World to remember about today?",
    "What possibility keeps returning to you?",
    "Which belief is shaping the way you see today's situation?",
    "What are you holding onto simply because it is familiar?",
    "Where would a little more clarity change your next step?",
    "What truth have you been quietly recognising?",
    "What deserves your attention, even if it is uncomfortable?",
    "What thought would you like to meet with more curiosity?",
    "What is your body asking you to notice?",
    "Where could you soften your pace today?",
    "What would genuine rest look like right now?",
    "What sensation or feeling have you been overlooking?",
    "What kind of movement would feel nourishing today?",
    "What helps you feel at home in your body?",
    "What deserves your energy in this season of life?",
    "What can wait without losing its importance?",
    "What would make today feel meaningfully lived?",
    "Which small action would bring you closer to what matters?",
    "What rhythm is supporting you, and what rhythm is draining you?",
    "Where are you giving time to something that no longer fits?",
    "What are you ready to bring into form?",
    "What idea keeps asking for a little more space?",
    "What would you like to experience more fully?",
    "What connection in your life deserves more presence?",
    "What possibility feels worth exploring without rushing?",
    "What are you proud of that you rarely acknowledge?",
    "What pattern are you beginning to recognise?",
    "What surprised you about yourself recently?",
    "What are you learning to trust in your own way?",
    "What would change if you allowed yourself to begin imperfectly?",
    "What do you want to carry forward from this moment?",
    "What would you like your future self to thank you for?"
];

/*
====================================================
WORLD BUILDER HOME
====================================================
*/

export default function CreatorDashboard() {

    const navigate = useNavigate();

    /*
    ====================================================
    WORLD STATE
    ====================================================
    */

    const worldState =
        getWorldState() || {};

    const creator =
        worldState.creator || {};

    const identity =
        creator.identity || {};

    const evolution =
        creator.evolution || {};


    /*
    ====================================================
    BASIC CREATOR STATE
    ====================================================
    */

    const [name, setName] =
        useState(
            identity.name || ""
        );

    const archetype =
        identity.archetype ||
        "Explorer Creator";

    const [description, setDescription] =
        useState(
            identity.description || ""
        );

    const [selectedAvatar, setSelectedAvatar] =
        useState(
            identity.avatar ||
            "🦋"
        );


    /*
    ====================================================
    CREATOR MEMORY / PORTRAIT
    ====================================================
    */

    const [whoAmI, setWhoAmI] =
        useState(
            identity.whoAmI || ""
        );

    const [whoAmISaved, setWhoAmISaved] =
        useState(false);

    const [selfie, setSelfie] =
        useState(
            identity.selfie || ""
        );


    /*
    ====================================================
    CREATOR MEMORY
    ====================================================
    */

    const [creatorMemory, setCreatorMemory] =
        useState(
            identity.creatorMemory ||
            ""
        );

    const [memorySaved, setMemorySaved] =
        useState(false);


    /*
    ====================================================
    LIVING INTELLIGENCE
    ====================================================
    */

    const [livingIntelligence, setLivingIntelligence] =
        useState(
            identity.livingIntelligence ||
            ""
        );

    const [intelligenceSaved, setIntelligenceSaved] =
        useState(false);


    /*
    ====================================================
    DAILY QUESTION
    ====================================================
    */

    const [dailyAnswer, setDailyAnswer] =
        useState("");

    const [journalSearch, setJournalSearch] = useState("");

    const [journalType, setJournalType] = useState("ALL");


    /*
    ====================================================
    IDENTITY SAVE
    ====================================================
    */

    const [saved, setSaved] =
        useState(false);


    /*
    ====================================================
    BIRTH MATRIX
    ====================================================
    */

    const existingBirthMatrix =
        identity.birthMatrix || null;

    const [birthDate, setBirthDate] =
        useState(
            existingBirthMatrix?.date ||
            ""
        );

    const [birthMatrix, setBirthMatrix] =
        useState(
            existingBirthMatrix
        );

    const [birthError, setBirthError] =
        useState("");


    /*
    ====================================================
    ORACLE
    ====================================================
    */

    const [selectedCard, setSelectedCard] =
        useState(null);

    const [readingPurpose, setReadingPurpose] =
        useState("today");

    const [question, setQuestion] =
        useState("");


    /*
    ====================================================
    TODAY
    ====================================================
    */

    const today =
        new Date();

    const todayTzolkin =
        useMemo(
            () =>
                calculateTzolkin(
                    today.getUTCFullYear(),
                    today.getUTCMonth() + 1,
                    today.getUTCDate()
                ),
            [
                today.getUTCFullYear(),
                today.getUTCMonth(),
                today.getUTCDate()
            ]
        );


    /*
    ====================================================
    MY LIVING TIME TODAY
    ====================================================
    */

    const livingTimeToday =
        useMemo(
            () =>
                calculateCoreLivingTime(
                    birthMatrix,
                    todayTzolkin
                ),
            [
                birthMatrix,
                todayTzolkin
            ]
        );


    const birthEnergyMessage =
        useMemo(() => {

            if (!birthMatrix) {
                return "";
            }

            const birthSignIndex =
                birthMatrix.signIndex != null
                    ? birthMatrix.signIndex
                    : TZOLKIN_SIGNS.findIndex(
                        item =>
                            item.classic ===
                            birthMatrix.sign
                    );

            const messageIndex =
                (
                    todayTzolkin.signIndex +
                    todayTzolkin.tone +
                    birthSignIndex +
                    birthMatrix.tone
                ) %
                birthEnergyMessages.length;

            return birthEnergyMessages[
                messageIndex
            ];

        }, [
            birthMatrix,
            todayTzolkin
        ]);


    /*
    ====================================================
    DAILY CREATOR QUESTION
    ====================================================
    */

    const dailyQuestionDay = Math.floor(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) / 86400000
    );

    const dailyQuestion =
        creatorQuestions[
            dailyQuestionDay % creatorQuestions.length
        ];

    const creatorQuestionHistory = Array.isArray(identity.creatorQuestionHistory)
        ? identity.creatorQuestionHistory
        : [];

    const savedJournalEvents = Array.isArray(worldState.memory?.events)
        ? worldState.memory.events.filter(event => event?.type === "CREATOR_JOURNAL_ENTRY")
        : [];

    const legacyJournalEntries = creatorQuestionHistory
        .filter(entry => !savedJournalEvents.some(saved =>
            saved.date === entry.date || saved.createdAt === entry.date
        ))
        .map((entry, index) => ({
            id: `legacy-reflection-${entry.date || index}`,
            source: "DAILY_REFLECTION",
            title: entry.question || "Daily reflection",
            content: entry.answer || "",
            date: entry.date,
            kin: entry.kin,
            sign: entry.sign
        }));

    const creatorJournalEntries = [
        ...savedJournalEvents,
        ...legacyJournalEntries
    ]
        .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

    const journalTypes = [...new Set(
        creatorJournalEntries.map(entry => entry.source || "REFLECTION")
    )].sort();

    const normalizedJournalSearch = journalSearch.trim().toLowerCase();

    const visibleCreatorJournalEntries = creatorJournalEntries.filter(entry => {
        const source = entry.source || "REFLECTION";
        const date = entry.date || entry.createdAt || "";
        const searchableText = [
            entry.title,
            entry.question,
            entry.content,
            entry.answer,
            source.replaceAll("_", " "),
            entry.kin != null ? `Kin ${entry.kin}` : "",
            entry.sign,
            date
        ].filter(Boolean).join(" ").toLowerCase();

        return (journalType === "ALL" || source === journalType)
            && (!normalizedJournalSearch || searchableText.includes(normalizedJournalSearch));
    });


    /*
    ====================================================
    SELECTED AVATAR DATA
    ====================================================
    */

    const selectedAvatarData =
        creatorSymbols.find(
            item =>
                item.symbol ===
                selectedAvatar
        ) ||
        creatorSymbols[0];


    /*
    ====================================================
    CREATOR JOURNAL
    Every saved reflection is preserved as its own entry.
    ====================================================
    */

    function appendCreatorJournalEntry({ source, title, content, metadata = {} }) {
        const cleanContent = String(content || "").trim();
        if (!cleanContent) return;

        const currentState = getWorldState() || {};
        const currentEvents = Array.isArray(currentState.memory?.events)
            ? currentState.memory.events
            : [];

        const date = new Date().toISOString();

        updateWorldState({
            memory: {
                ...(currentState.memory || {}),
                events: [
                    ...currentEvents,
                    {
                        id: `creator-${Date.now()}-${source.toLowerCase()}`,
                        type: "CREATOR_JOURNAL_ENTRY",
                        source,
                        title,
                        content: cleanContent,
                        date,
                        kin: todayTzolkin.kin,
                        sign: todayTzolkin.sign.classic,
                        tone: todayTzolkin.tone,
                        ...metadata
                    }
                ]
            }
        });
    }


    /*
    ====================================================
    SAVE IDENTITY
    ====================================================
    */

    function handleSaveIdentity() {

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                name:
                    name.trim(),

                archetype:
                    selectedAvatarData.name ||
                    archetype ||
                    "Explorer Creator",

                description:
                    description.trim(),

                avatar:
                    selectedAvatar

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "IDENTITY",
            title: "My Creator Identity",
            content: [
                name.trim() && `Name: ${name.trim()}`,
                selectedAvatarData.name && `Archetype: ${selectedAvatarData.name}`,
                description.trim() && `Description: ${description.trim()}`
            ].filter(Boolean).join("\n\n")
        });

        setSaved(true);

        setTimeout(
            () =>
                setSaved(false),
            2000
        );
    }


    /*
    ====================================================
    SAVE WHO AM I
    ====================================================
    */

    function handleSaveWhoAmI() {

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                whoAmI:
                    whoAmI.trim(),

                whoAmIUpdatedAt:
                    new Date().toISOString()

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "WHO_I_AM",
            title: "Who I Am",
            content: whoAmI
        });

        setWhoAmISaved(true);

        setTimeout(
            () =>
                setWhoAmISaved(false),
            2000
        );
    }


    /*
    ====================================================
    SAVE CREATOR MEMORY
    ====================================================
    */

    function handleSaveCreatorMemory() {

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                creatorMemory:
                    creatorMemory.trim(),

                creatorMemoryUpdatedAt:
                    new Date().toISOString()

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "CREATOR_MEMORY",
            title: "Creator Memory",
            content: creatorMemory
        });

        setMemorySaved(true);

        setTimeout(
            () =>
                setMemorySaved(false),
            2000
        );
    }


    /*
    ====================================================
    SAVE LIVING INTELLIGENCE
    ====================================================
    */

    function handleSaveLivingIntelligence() {

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                livingIntelligence:
                    livingIntelligence.trim(),

                livingIntelligenceUpdatedAt:
                    new Date().toISOString()

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "LIVING_INTELLIGENCE",
            title: "Living Intelligence",
            content: livingIntelligence
        });

        setIntelligenceSaved(true);

        setTimeout(
            () =>
                setIntelligenceSaved(false),
            2000
        );
    }


    /*
    ====================================================
    SAVE DAILY QUESTION
    ====================================================
    */

    function handleSaveDailyAnswer() {

        if (!dailyAnswer.trim()) {
            return;
        }

        const history =
            identity.creatorQuestionHistory ||
            [];

        const entry = {

            date:
                new Date().toISOString(),

            question:
                dailyQuestion,

            answer:
                dailyAnswer.trim(),

            tone:
                todayTzolkin.tone,

            sign:
                todayTzolkin.sign.classic,

            kin:
                todayTzolkin.kin

        };

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                creatorQuestionHistory: [
                    ...history,
                    entry
                ]

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "DAILY_REFLECTION",
            title: dailyQuestion,
            content: dailyAnswer,
            metadata: {
                date: entry.date,
                kin: todayTzolkin.kin,
                sign: todayTzolkin.sign.classic,
                tone: todayTzolkin.tone
            }
        });

        setDailyAnswer("");
    }


    /*
    ====================================================
    SELFIE
    ====================================================
    */

    function handleSelfieUpload(event) {

        const file =
            event.target.files?.[0];

        if (!file) return;

        const reader =
            new FileReader();

        reader.onload = () => {

            const dataUrl =
                String(
                    reader.result || ""
                );

            setSelfie(dataUrl);

            updateWorldState({

                creator: {

                    ...creator,

                    identity: {

                        ...identity,

                        selfie:
                            dataUrl

                    }

                }

            });

        };

        reader.readAsDataURL(file);
    }


    /*
    ====================================================
    AVATAR
    ====================================================
    */

    function handleAvatarSelect(avatar) {

        setSelectedAvatar(
            avatar.symbol
        );
    }


    /*
    ====================================================
    BIRTH MATRIX
    ====================================================
    */

    function handleCalculateBirthMatrix() {

        if (!birthDate) {

            setBirthError(
                "Please enter your birth date."
            );

            return;
        }

        const parts =
            birthDate.split("-");

        if (parts.length !== 3) {

            setBirthError(
                "Please enter a valid birth date."
            );

            return;
        }

        const year =
            Number(parts[0]);

        const month =
            Number(parts[1]);

        const day =
            Number(parts[2]);

        if (
            !year ||
            !month ||
            !day
        ) {

            setBirthError(
                "Please enter a valid birth date."
            );

            return;
        }

        const result =
            calculateTzolkin(
                year,
                month,
                day
            );

        const calculatedBirthMatrix = {

            date:
                birthDate,

            year,

            month,

            day,

            tone:
                result.tone,

            sign:
                result.sign.classic,

            signIndex:
                result.signIndex,

            localSign:
                result.sign.local,

            symbol:
                result.sign.symbol,

            element:
                result.sign.element,

            kin:
                result.kin,

            calculatedAt:
                new Date().toISOString()

        };

        setBirthMatrix(
            calculatedBirthMatrix
        );

        setBirthError("");

        const updatedCreator = {

            ...creator,

            identity: {

                ...identity,

                birthMatrix:
                    calculatedBirthMatrix

            }

        };

        updateWorldState({
            creator:
                updatedCreator
        });

        appendCreatorJournalEntry({
            source: "BIRTH_MATRIX",
            title: "My Birth Matrix",
            content: `${calculatedBirthMatrix.tone} ${calculatedBirthMatrix.sign} · Kin ${calculatedBirthMatrix.kin}`,
            metadata: { birthDate: calculatedBirthMatrix.date }
        });
    }


    /*
    ====================================================
    ORACLE — DRAW CARD
    ====================================================
    */

    function revealCard(card) {
        if (!card) return;
        setSelectedCard(card);
        const oracleHistory = identity.oracleHistory || [];
        updateWorldState({
            creator: {
                ...creator,
                identity: {
                    ...identity,
                    oracleHistory: [
                        ...oracleHistory,
                        {
                            cardId: card.id,
                            title: card.title,
                            date: new Date().toISOString(),
                            purpose: readingPurpose,
                            question: question.trim(),
                            tone: todayTzolkin.tone,
                            sign: todayTzolkin.sign.classic,
                            kin: todayTzolkin.kin
                        }
                    ]
                }
            }
        });
    }

    function drawCard() {

        const seed =
            todayTzolkin.kin +
            todayTzolkin.signIndex +
            Date.now();

        const index =
            Math.abs(seed) %
            livingCards.length;

        const card =
            livingCards[index];

        revealCard(card);


    }


    /*
    ====================================================
    CLOSE ORACLE
    ====================================================
    */

    function closeOracle() {

        setSelectedCard(null);

    }


    /*
    ====================================================
    RENDER
    ====================================================
    */

    return (

        <section
            className="
                living-page
                world-builder-page
            "
        >

            {/* =================================================
                HEADER
            ================================================= */}

            <header className="living-header world-builder-header creator-space-heading">
                <div className="creator-brand-mark" aria-hidden="true">
                    <span className="creator-brand-mark-core">✺</span>
                </div>
                <div className="creator-heading-copy">
                    <span className="creator-eyebrow">BLINKITA · THE CREATOR DIMENSION</span>
                    <h1>CREATOR SPACE</h1>
                    <p>A private space for your ideas, patterns and next creations.</p>
                    <div className="creator-space-actions">
                        <button type="button" onClick={() => navigate("/world/world-builder")}>BUILD A LIVING WORLD <span>↗</span></button>
                        <button type="button" onClick={() => navigate("/world/studio")}>CREATE IN STUDIO <span>↗</span></button>
                        <button type="button" onClick={() => navigate("/world/library")}>OPEN MY LIBRARY <span>↗</span></button>
                    </div>
                </div>
                <div className="creator-heading-index">
                    <span>01</span>
                    <small>THE CREATOR</small>
                </div>
            </header>

            <section className="creator-living-time-chapter">

            <section className="creator-space-intro">
                <div className="creator-space-intro-copy">
                    <span className="creator-eyebrow">YOUR INNER WORLD · YOUR LIVING TIME</span>
                    <h2>Understand your patterns. Create from your own centre.</h2>
                    <details className="creator-expandable-explanation creator-intro-explanation">
                        <summary className="creator-expandable-summary">
                            <span><small>Discover your personal space</small></span>
                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-expandable-content">
                            <p>
                                A personal space for your Birth Matrix, daily reflections and evolving ideas.
                                Return to what matters, notice what is changing and give your next creation
                                a place to begin.
                            </p>
                        </div>
                    </details>
                </div>
            </section>


            {/* =================================================
                TODAY'S LIVING TIME
            ================================================= */}

            <section className="world-builder-day-energy creator-today-energy">
                <div className="world-builder-time-panel creator-today-panel">
                    <div className="world-builder-day-symbol calculated-tzolkin-symbol">
                        <TzolkinSignVisual sign={todayTzolkin.sign} />
                    </div>
                    <div className="creator-today-details">
                        <span>TODAY'S LIVING TIME</span>
                        <small className="world-builder-gregorian-date">
                            {today.toLocaleDateString("en-US", { day: "2-digit", month: "long", year: "numeric" })}
                        </small>
                        <strong>{todayTzolkin.tone} {todayTzolkin.sign.classic}</strong>
                        <small>Kin {todayTzolkin.kin} · {todayTzolkin.sign.meaning}</small>
                        <div className="creator-sign-keywords">
                            {getTzolkinKeywords(todayTzolkin.sign).map(word => <span key={word}>{word}</span>)}
                        </div>
                    </div>
                </div>
            </section>

            <section className="creator-birth-journey">
                <details className="creator-birth-journey-expand">
                    <summary className="creator-birth-journey-summary">
                        <div className="creator-birth-journey-heading">
                            <span className="world-builder-card-label">YOUR BIRTH ENERGY</span>
                            <h2>Calculate your birth energy.</h2>
                            <p>Your date of birth reveals your personal starting point in the Tzolk’in. You can return here whenever you want to explore it again.</p>
                        </div>
                        <span className="creator-journal-archive-toggle" aria-hidden="true">+</span>
                    </summary>
                    <div className="creator-birth-journey-content">


                {/* =================================================
                    MY BIRTH MATRIX
                ================================================= */}

                <article
                    className="
                        world-builder-card
                        world-builder-birth
                    "
                >

                    <div
                        className="
                            world-builder-card-label
                        "
                    >
                        YOUR BIRTH ENERGY
                    </div>


                    <div
                        className="
                            world-builder-birth-inner
                        "
                    >

                        {!birthMatrix ? (

                            <>

                                <div
                                    className="
                                        world-builder-birth-intro
                                    "
                                >

                                    <div
                                        className="
                                            world-builder-birth-symbol
                                        "
                                    >
                                        <TzolkinSignVisual
                                            sign={
                                                TZOLKIN_SIGNS[0]
                                            }
                                        />
                                    </div>

                                    <div>

                                        <h2>
                                            Your Tzolk’in Starting Point
                                        </h2>

                                        <p>
                                            Explore the Tzolk’in signature connected with your date of birth.
                                        </p>

                                    </div>

                                </div>


                                <div
                                    className="
                                        world-builder-birth-form
                                    "
                                >

                                    <label>
                                        YOUR DATE OF BIRTH
                                    </label>

                                    <input
                                        type="date"
                                        value={birthDate}
                                        onChange={event =>
                                            setBirthDate(
                                                event.target.value
                                            )
                                        }
                                    />

                                    {birthError && (

                                        <small
                                            className="
                                                world-builder-birth-error
                                            "
                                        >
                                            {birthError}
                                        </small>

                                    )}

                                    <button
                                        type="button"
                                        className="
                                            world-builder-button
                                        "
                                        onClick={
                                            handleCalculateBirthMatrix
                                        }
                                    >
                                        CALCULATE MY BIRTH ENERGY
                                    </button>

                                </div>

                            </>

                        ) : (

                            <>

                                <div
                                    className="
                                        world-builder-birth-result
                                        premium-birth-result
                                    "
                                >

                                    <div
                                        className="
                                            world-builder-birth-symbol
                                            calculated-tzolkin-symbol
                                        "
                                    >

                                        <TzolkinSignVisual
                                            sign={
                                                TZOLKIN_SIGNS[
                                                    birthMatrix.signIndex != null
                                                        ? birthMatrix.signIndex
                                                        : TZOLKIN_SIGNS.findIndex(
                                                            item =>
                                                                item.classic ===
                                                                birthMatrix.sign
                                                        )
                                                ]
                                            }
                                        />

                                    </div>


                                    <div className="birth-result-identity creator-birth-identity">
                                        <span>YOUR BIRTH ENERGY</span>
                                        <h2>{birthMatrix.tone} {TZOLKIN_SIGNS[birthMatrix.signIndex ?? TZOLKIN_SIGNS.findIndex(item => item.classic === birthMatrix.sign)]?.classic || birthMatrix.sign}</h2>
                                        <p>{TZOLKIN_SIGNS[birthMatrix.signIndex ?? TZOLKIN_SIGNS.findIndex(item => item.classic === birthMatrix.sign)]?.local || birthMatrix.localSign} · {TZOLKIN_SIGNS[birthMatrix.signIndex ?? TZOLKIN_SIGNS.findIndex(item => item.classic === birthMatrix.sign)]?.meaning || birthMatrix.element}</p>
                                        <strong>Kin {birthMatrix.kin}</strong>
                                        <div className="creator-sign-keywords">
                                            {getTzolkinKeywords(TZOLKIN_SIGNS[birthMatrix.signIndex ?? TZOLKIN_SIGNS.findIndex(item => item.classic === birthMatrix.sign)]).map(word => <span key={word}>{word}</span>)}
                                        </div>
                                    </div>

                                </div>


                                <div
                                    className="
                                        world-builder-birth-reading
                                        premium-birth-reading
                                    "
                                >

                                    <details className="creator-expandable-explanation">
                                        <summary className="creator-expandable-summary">
                                            <span>
                                                <strong>Explore your birth energy</strong>
                                                <small>What this sign represents in your personal pattern</small>
                                            </span>
                                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                                        </summary>
                                        <div className="creator-expandable-content">
                                            <p className="birth-reading-main">Your birth sign is <strong>{birthMatrix.signIndex != null ? TZOLKIN_SIGNS[birthMatrix.signIndex]?.classic : birthMatrix.sign}</strong>, known as <strong>{birthMatrix.signIndex != null ? TZOLKIN_SIGNS[birthMatrix.signIndex]?.local : birthMatrix.localSign}</strong> · {birthMatrix.signIndex != null ? TZOLKIN_SIGNS[birthMatrix.signIndex]?.meaning : birthMatrix.element}.</p>
                                            <p className="birth-reading-description">
                                                It is the living pattern you entered this life with and a foundational reference for the way Blinkita understands your creator journey.
                                            </p>
                                        </div>
                                    </details>

                                    <details className="world-builder-birth-daily-message creator-expandable-explanation">
                                        <summary className="creator-expandable-summary">
                                            <span><strong>TODAY'S MESSAGE FOR YOUR BIRTH ENERGY</strong></span>
                                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                                        </summary>
                                        <div className="creator-expandable-content">
                                            <p>{birthEnergyMessage}</p>
                                        </div>
                                    </details>

                                </div>


                                <div
                                    className="
                                        world-builder-birth-form
                                        world-builder-birth-form-result
                                    "
                                >

                                    <label>
                                        CHANGE BIRTH DATE
                                    </label>

                                    <input
                                        type="date"
                                        value={birthDate}
                                        onChange={event =>
                                            setBirthDate(
                                                event.target.value
                                            )
                                        }
                                    />

                                    <button
                                        type="button"
                                        className="
                                            world-builder-button
                                        "
                                        onClick={
                                            handleCalculateBirthMatrix
                                        }
                                    >
                                        RECALCULATE
                                    </button>

                                </div>

                            </>

                        )}

                    </div>

                </article>

                <div className="creator-birth-today">
                    <div className="world-builder-time-divider" />
                    <div className="world-builder-time-panel">
                        <div className="world-builder-day-symbol calculated-tzolkin-symbol">
                            {livingTimeToday ? <TzolkinSignVisual sign={livingTimeToday.sign} /> : "☼"}
                        </div>
                        <div>
                            <span>MY LIVING TIME TODAY</span>
                            <strong>{livingTimeToday ? `${livingTimeToday.tone} ${livingTimeToday.sign.classic}` : "Calculate your birth energy first"}</strong>
                            <small>{livingTimeToday ? <>Kin {livingTimeToday.kin} · {livingTimeToday.sign.meaning}</> : "Your personal daily connection will appear here."}</small>
                            {livingTimeToday && <div className="creator-sign-keywords">{getTzolkinKeywords(livingTimeToday.sign).map(word => <span key={word}>{word}</span>)}</div>}
                        </div>
                    </div>
                </div>
                    </div>
                </details>
            </section>
            </section>

            <section className="world-builder-row world-builder-row-profile">
                <article
                    className="
                        world-builder-card
                        world-builder-portrait
                    "
                >

                    <div
                        className="
                            world-builder-card-label
                        "
                    >
                        MY PORTRAIT
                    </div>


                    <div
                        className="
                            world-builder-portrait-main
                        "
                    >

                        <div
                            className={`world-builder-avatar ${selfie ? "has-selfie" : ""}`}
                        >
                            {selfie ? (
                                <img
                                    src={selfie}
                                    alt="Creator selfie"
                                    className="world-builder-selfie"
                                />
                            ) : (
                                <span>
                                    {selectedAvatar}
                                </span>
                            )}
                        </div>

                        <div
                            className="
                                world-builder-portrait-info
                            "
                        >

                            <strong>
                                {name || "Your Name"}
                            </strong>

                            <span>
                                {selectedAvatarData.name}
                            </span>

                        </div>

                    </div>

                    <label className="world-builder-selfie-upload">
                        <span>
                            {
                                selfie
                                    ? "CHANGE SELFIE"
                                    : "UPLOAD SELFIE"
                            }
                        </span>

                        <input
                            type="file"
                            accept="image/*"
                            onChange={
                                handleSelfieUpload
                            }
                        />
                    </label>


                    {/* AVATAR CHOICES */}

                    <details className="creator-expandable-explanation creator-avatar-choices">
                        <summary className="creator-expandable-summary">
                            <span>
                                <strong>Choose your creator archetype</strong>
                                <small>Select the symbol that feels closest to your way of creating.</small>
                            </span>
                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-expandable-content">
                            <div className="world-builder-avatar-grid">
                                {creatorSymbols.map(avatar => (
                                    <button
                                        key={avatar.name}
                                        type="button"
                                        className={selectedAvatar === avatar.symbol ? "avatar-choice active" : "avatar-choice"}
                                        onClick={() => handleAvatarSelect(avatar)}
                                        title={avatar.name}
                                        aria-label={avatar.name}
                                    >
                                        {avatar.symbol}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </details>


                    {/* AVATAR EXPLANATION */}

                    <details className="world-builder-avatar-explanation creator-expandable-explanation">
                        <summary className="creator-expandable-summary">
                            <span className="creator-avatar-summary-copy">
                                <strong className="avatar-explanation-title">
                                    <span>{selectedAvatarData.symbol}</span>
                                    {selectedAvatarData.name}
                                </strong>
                                <small>{selectedAvatarData.meaning}</small>
                            </span>
                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-expandable-content">
                            <p>{selectedAvatarData.message}</p>
                        </div>
                    </details>


                    {/* IDENTITY · EVOLUTION
                        LIVES INSIDE PORTRAIT */}

                    <details className="world-builder-identity-inline creator-identity-expand">
                        <summary className="creator-expandable-summary creator-identity-expand-summary">
                            <span>
                                <strong>MY IDENTITY · EVOLUTION</strong>
                                <small>Your name, personal description and current stage of creative evolution.</small>
                            </span>
                            <span className="creator-expandable-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-identity-expand-content">



                        <div
                            className="
                                world-builder-field
                            "
                        >

                            <label>
                                NAME
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={event =>
                                    setName(
                                        event.target.value
                                    )
                                }
                                placeholder="Your name"
                            />

                            </div>

                        <div
                            className="
                                world-builder-field
                            "
                        >

                            <label>
                                SHORT DESCRIPTION
                            </label>

                            <textarea
                                value={description}
                                onChange={event =>
                                    setDescription(
                                        event.target.value
                                    )
                                }
                                placeholder="How do you describe yourself as a creator?"
                                rows="2"
                            />

                        </div>


                        {(
                            evolution.stage != null ||
                            evolution.level != null
                        ) && (
                            <div
                                className="
                                    world-builder-evolution
                                    premium-evolution
                                "
                            >
                                <div className="evolution-label">
                                    CREATOR EVOLUTION
                                </div>
                                <div className="evolution-state">
                                    {evolution.stage != null && (
                                        <div>
                                            <span>CURRENT STAGE</span>
                                            <strong>{evolution.stage}</strong>
                                        </div>
                                    )}
                                    {evolution.level != null && (
                                        <div>
                                            <span>LEVEL</span>
                                            <strong>{evolution.level}</strong>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}


                        <button
                            type="button"
                            className="
                                world-builder-button
                            "
                            onClick={
                                handleSaveIdentity
                            }
                        >
                            {
                                saved
                                    ? "SAVED ✓"
                                    : "SAVE IDENTITY"
                            }
                        </button>

                    </div>
                    </details>

                </article>
            </section>

            <section className="creator-inner-intelligence" aria-labelledby="creator-inner-intelligence-title">
                <div className="creator-inner-intelligence-heading">
                    <span className="creator-eyebrow">THE INNER BLUEPRINT</span>
                    <h2 id="creator-inner-intelligence-title">Your inner intelligence.</h2>
                    <p>Your personal notes stay here and are also preserved in your Living Journal. Open a space only when you want to add or revisit something.</p>
                </div>

                <div className="creator-inner-intelligence-grid">
                    <details className="creator-inner-intelligence-card">
                        <summary className="creator-inner-intelligence-summary">
                            <span className="creator-inner-card-index">01</span>
                            <span className="creator-inner-summary-copy">
                                <span className="world-builder-card-label">WHO I AM</span>
                                <strong>Beyond the introduction.</strong>
                                <span>{whoAmI ? whoAmI.slice(0, 110) + (whoAmI.length > 110 ? "…" : "") : "What feels essential about who you are at this point in your life?"}</span>
                            </span>
                            <span className="creator-inner-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-inner-intelligence-editor">
                            <textarea
                                value={whoAmI}
                                onChange={event => setWhoAmI(event.target.value)}
                                placeholder="I am someone who..."
                                rows="5"
                            />
                            <button type="button" className="world-builder-button" onClick={handleSaveWhoAmI}>
                                {whoAmISaved ? "SAVED ✓" : "SAVE MY REFLECTION"}
                            </button>
                        </div>
                    </details>

                    <details className="creator-inner-intelligence-card">
                        <summary className="creator-inner-intelligence-summary">
                            <span className="creator-inner-card-index">02</span>
                            <span className="creator-inner-summary-copy">
                                <span className="world-builder-card-label">LIVING INTELLIGENCE</span>
                                <strong>Notice how you know.</strong>
                                <span>{livingIntelligence ? livingIntelligence.slice(0, 110) + (livingIntelligence.length > 110 ? "…" : "") : "Insights, recurring patterns, questions and connections you want to explore."}</span>
                            </span>
                            <span className="creator-inner-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-inner-intelligence-editor">
                            <textarea
                                value={livingIntelligence}
                                onChange={event => setLivingIntelligence(event.target.value)}
                                placeholder="What are you beginning to understand about the way you think, sense, decide or create?"
                                rows="5"
                            />
                            <button type="button" className="world-builder-button" onClick={handleSaveLivingIntelligence}>
                                {intelligenceSaved ? "SAVED ✓" : "SAVE TO LIVING INTELLIGENCE"}
                            </button>
                        </div>
                    </details>

                    <details className="creator-inner-intelligence-card">
                        <summary className="creator-inner-intelligence-summary">
                            <span className="creator-inner-card-index">03</span>
                            <span className="creator-inner-summary-copy">
                                <span className="world-builder-card-label">CREATOR MEMORY</span>
                                <strong>Keep what matters alive.</strong>
                                <span>{creatorMemory ? creatorMemory.slice(0, 110) + (creatorMemory.length > 110 ? "…" : "") : "Preserve an experience, a turning point or something you want to remember."}</span>
                            </span>
                            <span className="creator-inner-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-inner-intelligence-editor">
                            <textarea
                                value={creatorMemory}
                                onChange={event => setCreatorMemory(event.target.value)}
                                placeholder="What do you want your future self to remember?"
                                rows="5"
                            />
                            <button type="button" className="world-builder-button" onClick={handleSaveCreatorMemory}>
                                {memorySaved ? "SAVED ✓" : "SAVE TO CREATOR MEMORY"}
                            </button>
                        </div>
                    </details>
                </div>
            </section>

            <section className="creator-reflection-single">
                <details className="creator-personal-reflection">
                    <summary className="creator-personal-reflection-summary">
                        <span className="world-builder-card-label">YOUR PERSONAL REFLECTION</span>
                        <span className="creator-journal-archive-toggle" aria-hidden="true">+</span>
                    </summary>
                    <div className="creator-personal-reflection-content">
                        <div className="creator-reflection-single-copy">
                            <div className="daily-question-energy">
                                <span className="daily-question-symbol">{todayTzolkin.sign.symbol}</span>
                                <span>Kin {todayTzolkin.kin} · {todayTzolkin.sign.classic} · {todayTzolkin.sign.meaning}</span>
                            </div>
                            <h2>{dailyQuestion}</h2>
                            <p>One space for what you notice, what you are learning and what you want to remember. Your reflections are kept in your Personal Journey.</p>
                        </div>
                        <div className="creator-reflection-single-editor">
                            <textarea value={dailyAnswer} onChange={event => setDailyAnswer(event.target.value)} placeholder="What are you noticing, questioning or discovering today?" rows="6" />
                            <button type="button" className="world-builder-button" onClick={handleSaveDailyAnswer}>SAVE TO MY PERSONAL JOURNEY</button>
                        </div>
                    </div>
                </details>
            </section>
            <section className="creator-reflection-single creator-journey-single">
                <details className="creator-personal-reflection creator-journal-journey-expand">
                    <summary className="creator-personal-reflection-summary creator-journal-journey-summary">
                        <span className="world-builder-card-label">YOUR PERSONAL JOURNEY</span>
                        <span className="creator-journal-archive-toggle" aria-hidden="true">+</span>
                    </summary>
                    <div className="creator-personal-reflection-content creator-journal-journey-content">
                        <div className="creator-journal-intro">
                            <h2 id="creator-reflection-history-title">Your living journal.</h2>
                            <p>Your saved reflections, insights and personal discoveries, gathered in one place. Return to your words and notice how your journey unfolds over time.</p>
                        </div>
                    <details className="creator-journal-archive">
                        <summary className="creator-journal-archive-summary">
                            <span>OPEN YOUR JOURNAL ARCHIVE</span>
                            <span className="creator-journal-archive-toggle" aria-hidden="true">+</span>
                        </summary>
                        <div className="creator-journal-archive-content">
                    <div className="creator-journal-tools">
                        <label className="creator-journal-search">
                            <span className="sr-only">Search your journal</span>
                            <span aria-hidden="true">⌕</span>
                            <input
                                type="search"
                                value={journalSearch}
                                onChange={event => setJournalSearch(event.target.value)}
                                placeholder="Search your memories, ideas, words or Kin..."
                            />
                            {journalSearch && (
                                <button type="button" onClick={() => setJournalSearch("")} aria-label="Clear search">×</button>
                            )}
                        </label>
                        <label className="creator-journal-filter">
                            <span className="sr-only">Filter journal entries</span>
                            <select value={journalType} onChange={event => setJournalType(event.target.value)}>
                                <option value="ALL">All entries</option>
                                {journalTypes.map(type => (
                                    <option key={type} value={type}>{type.replaceAll("_", " ")}</option>
                                ))}
                            </select>
                        </label>
                        <span className="creator-journal-result-count">
                            {visibleCreatorJournalEntries.length} of {creatorJournalEntries.length} entries
                        </span>
                    </div>

                    <div className="creator-reflection-history-list" role="region" aria-label="Saved journal entries" tabIndex="0">
                        {visibleCreatorJournalEntries.length > 0 ? visibleCreatorJournalEntries.map((entry, index) => (
                            <article className="creator-reflection-history-entry" key={entry.id || entry.date || `journal-${index}`}>
                                <div className="creator-reflection-history-meta">
                                    <span>{entry.date || entry.createdAt ? new Date(entry.date || entry.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "Saved entry"}</span>
                                    <span>{String(entry.source || "REFLECTION").replaceAll("_", " ")}</span>
                                    {entry.kin != null && <span>Kin {entry.kin}{entry.sign ? ` · ${entry.sign}` : ""}</span>}
                                </div>
                                <h3>{entry.title || entry.question || "Personal reflection"}</h3>
                                <p>{entry.content || entry.answer}</p>
                            </article>
                        )) : (
                            <div className="creator-journal-empty">
                                <strong>No entries found.</strong>
                                <span>Try another word or choose a different entry type.</span>
                            </div>
                        )}
                    </div>
                        </div>
                    </details>
                    </div>
                </details>
            </section>

            {/* =================================================
                BLINKITA LIVING TIME ORACLE
            ================================================= */}

            <section className="living-card-oracle oracle-deck-premium">
                <div className="oracle-deck-atmosphere" aria-hidden="true">
                    <span className="oracle-atmosphere-ring oracle-atmosphere-ring-one" />
                    <span className="oracle-atmosphere-ring oracle-atmosphere-ring-two" />
                    <span className="oracle-atmosphere-ring oracle-atmosphere-ring-three" />
                    <span className="oracle-atmosphere-sun">✺</span>
                    <span className="oracle-atmosphere-star oracle-atmosphere-star-one">✧</span>
                    <span className="oracle-atmosphere-star oracle-atmosphere-star-two">✧</span>
                </div>

                <header className="oracle-premium-heading">
                    <div className="oracle-premium-heading-copy">
                        <span className="oracle-premium-eyebrow">BLINKITA · LIVING TIME ORACLE</span>
                        <h2>A moment to listen.</h2>
                        <p>Ten original reflections to help you notice what is asking for your attention.</p>
                    </div>
                </header>

                <details className="oracle-premium-expand">
                    <summary className="oracle-premium-expand-summary">
                        <span>ENTER THE ORACLE</span>
                        <span className="creator-journal-archive-toggle" aria-hidden="true">+</span>
                    </summary>
                    <div className="oracle-premium-expand-content">
                <div className="oracle-premium-experience">
                    <div className="oracle-premium-invitation">
                        <span className="oracle-premium-overline">A MOMENT FOR YOURSELF</span>
                        <h3>Pause. Notice what draws you.</h3>
                        <p>Choose the card that catches your eye, or let the Oracle make the choice for you.</p>
                        <div className="oracle-premium-count">
                            <div><strong>10</strong><span>ORIGINAL CARDS IN THIS EDITION</span></div>
                        </div>
                        <button type="button" className="oracle-premium-draw" onClick={drawCard}>
                            <span>✧</span> DRAW A CARD FOR ME
                        </button>
                        <small className="oracle-premium-hint">Your card will open below, with its own image and reflection.</small>
                    </div>

                    <div className="oracle-premium-deck-scene">
                        <div className="oracle-premium-deck-glow" />
                        <div className="oracle-premium-deck-caption">
                            <span>THE FIRST EDITION · 10 CARDS</span>
                        </div>
                        <div className="oracle-premium-stack" aria-label="Ten clickable BLINKITA Oracle cards">
                            {livingCards.map((card, index) => (
                                <button
                                    type="button"
                                    key={card.id}
                                    className={`oracle-stack-card oracle-stack-card-${index + 1}`}
                                    style={{ "--stack-index": index }}
                                    onClick={() => revealCard(card)}
                                    aria-label={`Open Oracle card ${card.title}`}
                                    title={card.title}
                                >
                                    <span className="oracle-stack-card-inner">
                                        <span className="oracle-stack-orbit oracle-stack-orbit-one" />
                                        <span className="oracle-stack-orbit oracle-stack-orbit-two" />
                                        <span className="oracle-stack-sun">✺</span>
                                        <span className="oracle-stack-wordmark">BLINKITA</span>
                                        <span className="oracle-stack-submark">LIVING TIME ORACLE</span>
                                        <span className="oracle-stack-number">{String(index + 1).padStart(2, "0")}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                        
                    </div>
                </div>
                    </div>
                </details>

            </section>


            {/* =================================================
                ORACLE RESULT
                PREMIUM INNER PANEL — NO CLOSE BUTTON
            ================================================= */}

            {selectedCard && (
                <section className="oracle-reveal-section" aria-live="polite">
                    <div className="oracle-reveal-topline">
                        <span>YOUR CARD</span>
                        <button type="button" onClick={closeOracle} aria-label="Close revealed card">CLOSE ×</button>
                    </div>
                    <div className="oracle-reveal-content">
                        <div className="oracle-reveal-art">
                            <div className="oracle-reveal-art-halo" />
                            <img src={selectedCard.image} alt={selectedCard.title} />
                        </div>
                        <div className="oracle-reveal-copy">
                            <span className="oracle-premium-eyebrow">YOUR LIVING TIME ORACLE CARD</span>
                            <h2>{selectedCard.title}</h2>
                            <p className="oracle-reveal-message">{selectedCard.reading || `Stay with the image for a moment. Notice the detail, word or feeling that stands out first. Begin your reflection there.`}</p>
                            
                            <button type="button" className="oracle-premium-draw" onClick={drawCard}>DRAW ANOTHER CARD <span>↗</span></button>
                        </div>
                    </div>
                </section>
            )}

        </section>
    );
}





import React, { useEffect, useState } from "react";

import {
  getWorldState,
  addWorldMemory
} from "../../core/state/WorldState";

import {
  LivingIntelligenceConversation
} from "../../core/intelligence/LivingIntelligenceConversation";

import "./LivingIntelligencePanel.css";


export default function LivingIntelligencePanel() {
  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState([]);
  const [remembered, setRemembered] = useState([]);
  const [serviceStatus, setServiceStatus] = useState("checking");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const world = getWorldState();

  const memoryEvents = Array.isArray(world?.memory?.events)
    ? world.memory.events
    : [];

  const latestMemory =
    memoryEvents[memoryEvents.length - 1] || null;

  useEffect(() => {
    let mounted = true;

    fetch("/api/living-intelligence")
      .then(response => response.json())
      .then(data => {
        if (mounted) {
          setServiceStatus(
            data?.available === true
              ? "ready"
              : "not_configured"
          );
        }
      })
      .catch(() => {
        if (mounted) {
          setServiceStatus("not_configured");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  async function handleAsk() {
    const question = message.trim();

    if (!question || loading) {
      return;
    }

    if (serviceStatus !== "ready") {
      setError(
        "The Living World context is ready, but no AI provider is connected. Your question has not been sent."
      );
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result =
        await LivingIntelligenceConversation.send(question);

      if (!result?.ok || !result.response) {
        throw new Error(
          "Living Intelligence did not return a response."
        );
      }

      const item = {
        id: Date.now(),
        question,
        response: result.response,
        timestamp: result.timestamp,
        remembered: false
      };

      setConversation(previous => [
        ...previous,
        item
      ]);

      setMessage("");
    } catch (err) {
      setError(
        err?.message ||
        "Living Intelligence could not respond."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleRemember(item) {
    const timestamp = new Date().toISOString();

    addWorldMemory({
      type: "LIVING_INTELLIGENCE_MEMORY",
      message: item.response,
      question: item.question,
      response: item.response,
      timestamp,
      createdAt: timestamp,
      source: "living_intelligence",
      importance: 1,
      data: {
        question: item.question,
        response: item.response
      }
    });

    setRemembered(previous => [
      ...previous,
      item.id
    ]);
  }

  const serviceReady = serviceStatus === "ready";

  return (
    <section className="living-intelligence-panel">

      <div className="living-intelligence-panel-header">

        <div>

          <div className="living-intelligence-panel-label">
            LIVING INTELLIGENCE™
          </div>

          <h2>
            TALK TO YOUR WORLD
          </h2>

          <p>
            Your Living World context and memory are prepared for an
            intelligence connection.
          </p>

        </div>

        <div
          className={
            serviceReady
              ? "living-intelligence-status is-connected"
              : "living-intelligence-status is-disconnected"
          }
        >
          <span className="living-intelligence-status-dot" />
          <span>
            {serviceReady
              ? "CONNECTED"
              : serviceStatus === "checking"
                ? "CHECKING"
                : "AI NOT CONNECTED"}
          </span>
        </div>

      </div>


      <div className="living-intelligence-conversation">

        {conversation.length === 0 ? (

          <div className="living-intelligence-empty">

            <div className="living-intelligence-empty-icon">
              ✦
            </div>

            <div className="living-intelligence-empty-title">
              {serviceReady
                ? "YOUR WORLD IS LISTENING"
                : "YOUR WORLD CONTEXT IS READY"}
            </div>

            <div className="living-intelligence-empty-text">
              {serviceReady
                ? "Begin a conversation. Important moments can later become part of your Living Memory™."
                : "The memory and context layers are ready. An AI provider has not been connected, so no generated answer is available yet."}
            </div>

          </div>

        ) : (

          conversation.map(item => (

            <div
              key={item.id}
              className="living-intelligence-message"
            >

              <div className="living-intelligence-question">

                <span>YOU</span>

                <p>
                  {item.question}
                </p>

              </div>


              <div className="living-intelligence-response">

                <span>LIVING INTELLIGENCE™</span>

                <p>
                  {item.response}
                </p>

              </div>


              <button
                type="button"
                className={
                  remembered.includes(item.id)
                    ? "remember-button remembered"
                    : "remember-button"
                }
                onClick={() => handleRemember(item)}
                disabled={remembered.includes(item.id)}
              >

                {remembered.includes(item.id)
                  ? "✓ REMEMBERED"
                  : "♡ REMEMBER"}

              </button>

            </div>

          ))

        )}

      </div>


      <div className="living-intelligence-history">

        <div className="living-intelligence-history-label">
          LIVING MEMORY
        </div>

        {latestMemory ? (

          <div className="living-intelligence-history-item">

            <span>LAST REMEMBERED</span>

            <p>
              {latestMemory.response ||
               latestMemory.message ||
               latestMemory.question ||
               "A new memory has been formed."}
            </p>

          </div>

        ) : (

          <div className="living-intelligence-history-empty">
            No important moments have been remembered yet.
          </div>

        )}

      </div>


      <div className="living-intelligence-input-area">

        <textarea
          value={message}
          onChange={event => {
            setMessage(event.target.value);
            setError("");
          }}
          onKeyDown={event => {
            if (
              event.key === "Enter" &&
              !event.shiftKey
            ) {
              event.preventDefault();
              handleAsk();
            }
          }}
          placeholder={
            serviceReady
              ? "Ask your Living Intelligence..."
              : "AI connection will be available when the provider is configured..."
          }
          rows={3}
          disabled={!serviceReady || loading}
        />

        <button
          type="button"
          className="living-intelligence-ask"
          onClick={handleAsk}
          disabled={!serviceReady || loading || !message.trim()}
        >
          {loading ? "LISTENING..." : "ASK →"}
        </button>

      </div>

      {!serviceReady && (
        <div className="living-intelligence-notice">
          Your question will not be sent or stored until the AI service is connected.
        </div>
      )}

      {error && (
        <div className="living-intelligence-error" role="alert">
          {error}
        </div>
      )}


      <div className="living-intelligence-footer">

        <span>
          INTELLIGENCE → CONVERSATION → MEMORY → EVOLUTION
        </span>

      </div>

    </section>
  );
}

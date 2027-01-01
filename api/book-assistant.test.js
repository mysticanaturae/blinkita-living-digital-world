import test from "node:test";
import assert from "node:assert/strict";
import bookAssistantHandler from "./book-assistant.js";

function createResponse() {
  return {
    statusCode: null,
    body: null,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

const originalGatewayKey = process.env.AI_GATEWAY_API_KEY;
const originalOidcToken = process.env.VERCEL_OIDC_TOKEN;
const originalFetch = globalThis.fetch;

function restoreEnvironment() {
  if (originalGatewayKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
  else process.env.AI_GATEWAY_API_KEY = originalGatewayKey;
  if (originalOidcToken === undefined) delete process.env.VERCEL_OIDC_TOKEN;
  else process.env.VERCEL_OIDC_TOKEN = originalOidcToken;
  globalThis.fetch = originalFetch;
}

test("GET reports whether the server-side AI connection is configured", () => {
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.VERCEL_OIDC_TOKEN;
  const response = createResponse();
  bookAssistantHandler({ method: "GET" }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.available, false);
  assert.equal(response.headers["Cache-Control"], "no-store");
  restoreEnvironment();
});

test("POST refuses to send manuscript text when no credential is configured", async () => {
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.VERCEL_OIDC_TOKEN;
  const response = createResponse();
  await bookAssistantHandler({ method: "POST", body: { action: "prepare", book: { chapters: [{ content: "Private manuscript" }] } } }, response);
  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /has not been sent/i);
  restoreEnvironment();
});

test("GET recognises the Vercel runtime OIDC request header", () => {
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.VERCEL_OIDC_TOKEN;
  const response = createResponse();
  bookAssistantHandler({ method: "GET", headers: { "x-vercel-oidc-token": "runtime-oidc-token" } }, response);
  assert.equal(response.body.available, true);
  restoreEnvironment();
});

test("POST uses the Vercel runtime OIDC header to authenticate to AI Gateway", async () => {
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.VERCEL_OIDC_TOKEN;
  let authorization;
  globalThis.fetch = async (url, options) => {
    authorization = options.headers.Authorization;
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      profile: { title: "OIDC Book", summary: "Summary" },
      fields: {},
      chapterPurposes: []
    }) } }] }) };
  };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: { "x-vercel-oidc-token": "runtime-oidc-token" },
    body: { action: "prepare", book: { chapters: [{ id: "c1", title: "Chapter 1", content: "A manuscript." }] } }
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(authorization, "Bearer runtime-oidc-token");
  restoreEnvironment();
});


test("POST discovers structured creation ideas and returns a bounded, reviewable result", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  let prompt = "";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://ai-gateway.vercel.sh/v1/chat/completions");
    prompt = JSON.parse(options.body).messages[1].content;
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      welcome: "You can begin with a small idea.",
      ideas: [
        { title: "A Gentle Guide", format: "book", formatLabel: "Book or ebook", concept: "A short guide built around practical reflections.", audience: "Curious beginners", readerNeed: "A clear starting point", promise: "Explore one idea at a time.", outline: ["Introduction", "Three guided chapters"], whyItFits: "An exploratory direction.", firstStep: "Write down one question.", creatorInput: ["Confirm the intended reader."] },
        { title: "Guided Pause", format: "hypnosis", formatLabel: "Guided audio", concept: "A relaxation script for everyday use." }
      ]
    }) } }] }) };
  };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: {},
    body: { action: "discover-ideas", discovery: { brief: "I enjoy writing and helping beginners.", preference: "open" } }
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.discovery.ideas.length, 2);
  assert.equal(response.body.discovery.ideas[0].format, "book");
  assert.equal(response.body.discovery.ideas[0].outline[0], "Introduction");
  assert.match(prompt, /Keep the creator in control/);
  assert.match(prompt, /I enjoy writing and helping beginners/);
  restoreEnvironment();
});

test("POST analyses oversized books in bounded batches and synthesises one complete strategy", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body);
    const prompt = body.messages[1].content;
    if (prompt.includes("MANUSCRIPT SECTION")) {
      return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
        summary: "A grounded section summary.",
        themes: ["continuity"],
        readerProblems: ["How can I continue?"],
        readerOutcomes: ["A clearer understanding"],
        chapterSummaries: [{ id: "chapter-1", title: "Long chapter", summary: "Section summary." }],
        chapterPurposes: [{ id: "chapter-1", purpose: "Develops the central idea." }],
        evidence: { summary: { chapter: "Long chapter", quote: "An exact excerpt." } },
        needsAuthorInput: []
      }) } }] }) };
    }
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      profile: { title: "Long Book", summary: "A synthesis of the full manuscript.", themes: ["continuity"], readerProblems: [], readerOutcomes: [], chapterSummaries: [] },
      fields: { description: "A complete-book description." },
      chapterPurposes: [{ id: "chapter-1", purpose: "Develops the central idea." }],
      marketing: { positioning: "A distinctive position." },
      evidence: {},
      needsAuthorInput: []
    }) } }] }) };
  };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: {},
    body: { action: "prepare", book: { title: "Long Book", chapters: [{ id: "chapter-1", title: "Long chapter", content: "A useful sentence.\n\n".repeat(6500) }] } }
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.analysisPasses, 2);
  assert.equal(calls.length, 3);
  assert.ok(calls[0].messages[1].content.length < 110000);
  assert.ok(calls[1].messages[1].content.length < 110000);
  assert.match(calls[2].messages[1].content, /Original source chapter index/);
  assert.equal(response.body.draft.profile.title, "Long Book");
  assert.equal(response.body.draft.marketing.positioning, "A distinctive position.");
  restoreEnvironment();
});

test("POST rejects empty manuscripts before calling the provider", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  globalThis.fetch = async () => { throw new Error("Provider should not be called"); };
  const response = createResponse();
  await bookAssistantHandler({ method: "POST", body: { action: "prepare", book: { chapters: [{ content: "  " }] } } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.code, "EMPTY_MANUSCRIPT");
  restoreEnvironment();
});

test("POST sends the manuscript through the gateway and returns a structured draft", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  let requestBody;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://ai-gateway.vercel.sh/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer test-key");
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              profile: { title: "Test Book", summary: "A grounded summary.", themes: [], readerProblems: [], readerOutcomes: [], chapterSummaries: [] },
              fields: { subtitle: "", description: "A description", audience: "Readers", promise: "Explore ideas", voice: "Reflective", hook: "A hook", offer: "A guide", callToAction: "Discover the book", channels: "Website and newsletter" },
              chapterPurposes: [{ id: "c1", purpose: "Introduce the subject." }],
              marketing: {
                positioning: "A practical guide for curious readers.",
                differentiators: ["A clear step-by-step approach."],
                audienceSegments: [{ name: "New readers", need: "A starting point", messageAngle: "Begin with one clear step." }],
                seoKeywords: ["living creativity"],
                campaignAngles: [{ angle: "Start small", reason: "The book builds gradually", hook: "Begin where you are." }],
                socialPosts: [{ platform: "Instagram", purpose: "Introduce the book", copy: "A first step.", hashtags: ["#Creativity"] }],
                emailCampaign: { subject: "Discover the book", previewText: "A practical guide", body: "Hello reader." },
                contentIdeas: [{ format: "Carousel", title: "Five ideas", connection: "Based on chapter one." }],
                readerObjections: [{ question: "Is this for beginners?", response: "The opening chapter provides a starting point." }],
                salesPageOutline: ["The reader's question", "What the book covers"]
              },
              evidence: { description: { chapter: "Chapter 1", quote: "Exact passage." } },
              needsAuthorInput: ["Confirm copyright."]
            })
          }
        }]
      })
    };
  };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    body: { action: "prepare", book: { title: "Test Book", chapters: [{ id: "c1", title: "Chapter 1", content: "Exact passage." }] } }
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.draft.profile.title, "Test Book");
  assert.equal(response.body.draft.marketing.positioning, "A practical guide for curious readers.");
  assert.equal(response.body.draft.marketing.socialPosts[0].copy, "A first step.");
  assert.equal(response.body.draft.marketing.emailCampaign.subject, "Discover the book");
  assert.equal(requestBody.response_format.type, "json_object");
  assert.equal(requestBody.max_completion_tokens, 8000);
  restoreEnvironment();
});

test("POST rejects cross-origin browser requests", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: { origin: "https://attacker.example", host: "blinkita.example" },
    body: { action: "prepare", book: { chapters: [{ content: "A manuscript." }] } }
  }, response);
  assert.equal(response.statusCode, 403);
  assert.equal(response.body.code, "ORIGIN_REJECTED");
  restoreEnvironment();
});

test("POST rejects manuscripts above the safe analysis size", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  globalThis.fetch = async () => { throw new Error("Provider should not be called"); };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    body: { action: "prepare", book: { chapters: [{ content: "x".repeat(1400001) }] } }
  }, response);
  assert.equal(response.statusCode, 413);
  assert.equal(response.body.code, "MANUSCRIPT_TOO_LARGE");
  restoreEnvironment();
});

test("unsupported methods return 405", () => {
  const response = createResponse();
  bookAssistantHandler({ method: "PUT" }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, "GET, POST");
  restoreEnvironment();
});


test("POST transcribes an audio segment through the AI Gateway speech endpoint", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return { ok: true, json: async () => ({ text: "A clear transcript.", language: "en", durationInSeconds: 12 }) };
  };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: {},
    body: { action: "transcribe-media", audio: { audio: "YXVkaW8=", mediaType: "audio/webm" } }
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(requestUrl, "https://ai-gateway.vercel.sh/v4/ai/transcription-model");
  assert.equal(requestOptions.headers["ai-model-id"], "openai/gpt-transcribe");
  assert.equal(requestOptions.headers.Authorization, "Bearer test-key");
  assert.deepEqual(JSON.parse(requestOptions.body), { audio: "YXVkaW8=", mediaType: "audio/webm" });
  assert.equal(response.body.transcript.text, "A clear transcript.");
  restoreEnvironment();
});

test("POST rejects oversized transcription segments before calling the provider", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  globalThis.fetch = async () => { throw new Error("Provider should not be called"); };
  const response = createResponse();
  await bookAssistantHandler({
    method: "POST",
    headers: {},
    body: { action: "transcribe-media", audio: { audio: "x".repeat(3800001), mediaType: "audio/webm" } }
  }, response);
  assert.equal(response.statusCode, 413);
  assert.equal(response.body.code, "AUDIO_SEGMENT_TOO_LARGE");
  restoreEnvironment();
});

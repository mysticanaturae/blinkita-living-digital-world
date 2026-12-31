import test from "node:test";
import assert from "node:assert/strict";

import livingIntelligenceHandler from "./living-intelligence.js";


function createResponse() {
    return {
        statusCode: null,
        body: null,
        headers: {},
        setHeader(name, value) {
            this.headers[name] = value;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}


test("GET reports that the AI provider is not configured without exposing data", () => {
    const response = createResponse();

    livingIntelligenceHandler(
        { method: "GET" },
        response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.available, false);
    assert.equal(response.body.status, "not_configured");
    assert.match(response.body.message, /no AI provider/i);
    assert.equal(response.headers["Cache-Control"], "no-store");
});


test("POST returns a clear 503 and does not pretend to generate a response", () => {
    const response = createResponse();

    livingIntelligenceHandler(
        {
            method: "POST",
            body: {
                message: "A private Creator question"
            }
        },
        response
    );

    assert.equal(response.statusCode, 503);
    assert.equal(response.body.code, "AI_PROVIDER_NOT_CONFIGURED");
    assert.match(response.body.error, /has not been sent or stored/i);
    assert.equal(response.body.response, undefined);
});


test("unsupported methods return 405", () => {
    const response = createResponse();

    livingIntelligenceHandler(
        { method: "PUT" },
        response
    );

    assert.equal(response.statusCode, 405);
    assert.equal(response.headers.Allow, "GET, POST");
});

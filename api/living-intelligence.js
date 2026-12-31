export default function livingIntelligenceHandler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");

    if (req.method === "GET") {
        return res.status(200).json({
            available: false,
            status: "not_configured",
            message:
                "The Living World context is ready, but no AI provider or secure request path is configured yet."
        });
    }

    if (req.method === "POST") {
        return res.status(503).json({
            code: "AI_PROVIDER_NOT_CONFIGURED",
            error:
                "Living Intelligence is not connected to an AI provider yet. Your question has not been sent or stored."
        });
    }

    res.setHeader("Allow", "GET, POST");

    return res.status(405).json({
        code: "METHOD_NOT_ALLOWED",
        error: "Method not allowed."
    });
}

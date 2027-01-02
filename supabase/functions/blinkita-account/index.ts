import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROFILE_COLUMNS = [
  "id",
  "user_id",
  "profile_name",
  "birth_date",
  "birth_local_time",
  "birth_place",
  "latitude",
  "longitude",
  "time_zone",
  "natal_model_version",
  "boundary_data_version",
  "birth_utc_offset_minutes",
  "birth_utc_offset_seconds",
  "birth_utc_datetime",
  "profile_type",
  "archived_at",
  "created_at",
  "updated_at",
].join(",");

function readNamedKey(jsonVariable: string, singleKeyVariables: string[], legacyVariables: string[]) {
  const rawMap = Deno.env.get(jsonVariable);
  if (rawMap) {
    try {
      const parsed = JSON.parse(rawMap);
      if (typeof parsed.default === "string" && parsed.default.trim()) return parsed.default.trim();
    } catch {
      throw new Error(`The ${jsonVariable} environment variable is not valid JSON.`);
    }
  }

  for (const variable of singleKeyVariables) {
    const value = Deno.env.get(variable);
    if (value?.trim()) return value.trim();
  }
  for (const variable of legacyVariables) {
    const value = Deno.env.get(variable);
    if (value?.trim()) return value.trim();
  }
  throw new Error(`Missing Supabase key configuration: ${jsonVariable}.`);
}

function responseHeaders(origin: string | null, allowedOrigin: string | null) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin",
  });
  if (origin && allowedOrigin === origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "authorization, apikey, content-type");
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string | null,
  allowedOrigin: string | null,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin, allowedOrigin),
  });
}

function normalizeProfile(row: Record<string, unknown>) {
  return {
    id: row.id,
    profileName: row.profile_name,
    birthDate: row.birth_date,
    birthLocalTime: row.birth_local_time,
    birthPlace: row.birth_place,
    latitude: row.latitude,
    longitude: row.longitude,
    timeZone: row.time_zone,
    natalModelVersion: row.natal_model_version ?? null,
    boundaryDataVersion: row.boundary_data_version ?? null,
    birthUtcOffsetMinutes: row.birth_utc_offset_minutes ?? null,
    birthUtcOffsetSeconds: row.birth_utc_offset_seconds ?? null,
    birthUtcDatetime: row.birth_utc_datetime ?? null,
    profileType: row.profile_type,
    archivedAt: row.archived_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  // The approved production origin is explicit in source so the endpoint
  // remains safely usable without changing project-wide Supabase secrets.
  // Additional exact origins may be configured for future approved previews.
  const configuredOrigins = [
    "https://os.blinkita.com",
    ...(Deno.env.get("BLINKITA_ALLOWED_ORIGINS") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  ];
  const allowedOrigin = origin && configuredOrigins.includes(origin) ? origin : null;

  if (origin && !allowedOrigin) {
    return jsonResponse({ error: "This application origin is not allowed." }, 403, origin, null);
  }

  if (request.method === "OPTIONS") {
    if (origin && !allowedOrigin) {
      return jsonResponse({ error: "This application origin is not allowed." }, 403, origin, null);
    }
    return new Response(null, {
      status: 204,
      headers: responseHeaders(origin, allowedOrigin),
    });
  }

  if (request.method !== "GET") {
    return jsonResponse({ error: "Method not allowed." }, 405, origin, allowedOrigin);
  }

  const authorization = request.headers.get("Authorization") ?? "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return jsonResponse({ error: "A signed-in account is required." }, 401, origin, allowedOrigin);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")?.replace(/\/$/, "");
    if (!supabaseUrl) throw new Error("Missing SUPABASE_URL.");

    const publishableKey = readNamedKey(
      "SUPABASE_PUBLISHABLE_KEYS",
      ["SUPABASE_PUBLISHABLE_KEY"],
      ["SUPABASE_ANON_KEY"],
    );
    const secretKey = readNamedKey(
      "SUPABASE_SECRET_KEYS",
      ["SUPABASE_SECRET_KEY"],
      ["SUPABASE_SERVICE_ROLE_KEY"],
    );

    // Validate the caller's access token with Supabase Auth. Never trust a
    // user ID supplied in query parameters, request bodies or user metadata.
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${tokenMatch[1]}`,
        Accept: "application/json",
      },
    });

    if (!authResponse.ok) {
      return jsonResponse({ error: "Your sign-in session is invalid or expired." }, 401, origin, allowedOrigin);
    }

    const user = await authResponse.json();
    const userId = typeof user?.id === "string" ? user.id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
      return jsonResponse({ error: "The authenticated account could not be verified." }, 401, origin, allowedOrigin);
    }

    const query = new URLSearchParams({
      select: PROFILE_COLUMNS,
      user_id: `eq.${userId}`,
      order: "created_at.desc",
    });

    const databaseHeaders: Record<string, string> = {
      apikey: secretKey,
      Accept: "application/json",
    };
    // Legacy service-role keys are JWTs. New sb_secret keys must be sent as
    // apikey only, never as Authorization bearer tokens.
    if (secretKey.startsWith("eyJ")) {
      databaseHeaders.Authorization = `Bearer ${secretKey}`;
    }

    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/natal_profiles?${query.toString()}`,
      { method: "GET", headers: databaseHeaders },
    );

    if (!profileResponse.ok) {
      console.error("BLINKITA account profile query failed:", profileResponse.status);
      return jsonResponse({ error: "Your personal profiles could not be loaded." }, 502, origin, allowedOrigin);
    }

    const rows = await profileResponse.json();
    if (!Array.isArray(rows)) {
      return jsonResponse({ error: "The profile service returned an invalid response." }, 502, origin, allowedOrigin);
    }

    // Defense in depth: reject any row that does not belong to the verified
    // caller, even though the database request is already filtered by user_id.
    if (rows.some((row) => row?.user_id !== userId)) {
      console.error("BLINKITA account profile query returned a mismatched owner.");
      return jsonResponse({ error: "The profile service returned an invalid owner record." }, 502, origin, allowedOrigin);
    }

    return jsonResponse(
      { profiles: rows.map(normalizeProfile) },
      200,
      origin,
      allowedOrigin,
    );
  } catch (error) {
    console.error("BLINKITA account function configuration or request failure:", error instanceof Error ? error.message : "unknown error");
    return jsonResponse({ error: "The secure account profile service is not configured." }, 500, origin, allowedOrigin);
  }
});

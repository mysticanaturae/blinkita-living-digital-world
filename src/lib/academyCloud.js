import {
  getCurrentUser,
  supabaseTableRequest
} from "./supabaseClient";

const ACADEMY_DOMAINS = new Set([
  "body", "mind", "soul", "spirit", "time", "life", "digital", "business", "circle"
]);

function requireDomain(domainId) {
  const value = String(domainId || "").toLowerCase();
  if (!ACADEMY_DOMAINS.has(value)) {
    throw new Error("Choose one of the nine BLINKITA Academy domains.");
  }
  return value;
}

function encodeQuery(params) {
  return new URLSearchParams(params).toString();
}

export async function getAcademyProfile() {
  const user = await getCurrentUser();
  if (!user?.id) return null;

  const rows = await supabaseTableRequest("academy_profiles", {
    query: encodeQuery({
      select: "id,display_name,role,created_at",
      id: `eq.${user.id}`,
      limit: "1"
    })
  });

  return rows?.[0] || null;
}

export async function updateAcademyDisplayName(displayName) {
  const name = String(displayName || "").trim();
  if (!name) throw new Error("Enter a display name.");
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in to update your Academy profile.");

  return supabaseTableRequest("academy_profiles", {
    method: "PATCH",
    query: encodeQuery({ id: "eq." + user.id }),
    body: { display_name: name },
    returning: "representation"
  });
}

export async function recordAcademyProgress({ domainId, recordType, recordData = {} }) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in to save your learning progress.");

  const type = String(recordType || "").trim();
  if (!type) throw new Error("A learning record type is required.");

  return supabaseTableRequest("academy_learning_progress", {
    method: "POST",
    body: {
      user_id: user.id,
      domain_id: requireDomain(domainId),
      record_type: type,
      record_data: recordData
    }
  });
}

export async function getAcademyProgress({ domainId, limit = 100 } = {}) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in to view cloud learning progress.");

  const params = {
    select: "id,domain_id,record_type,record_data,occurred_at",
    user_id: `eq.${user.id}`,
    order: "occurred_at.desc",
    limit: String(Math.min(Math.max(Number(limit) || 100, 1), 500))
  };
  if (domainId) params.domain_id = "eq." + requireDomain(domainId);

  return supabaseTableRequest("academy_learning_progress", {
    query: encodeQuery(params)
  });
}

export async function submitAcademyCapstone({
  domainId,
  projectTitle,
  presentationFormat = "",
  externalLink = "",
  projectContent = {}
}) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in before submitting your project.");

  const title = String(projectTitle || "").trim();
  if (!title) throw new Error("Add a title to your project.");

  const link = String(externalLink || "").trim();
  if (link) {
    let parsed;
    try { parsed = new URL(link); } catch { throw new Error("Enter a valid project link."); }
    if (!["https:", "http:"].includes(parsed.protocol)) {
      throw new Error("Project links must use HTTP or HTTPS.");
    }
  }

  return supabaseTableRequest("academy_capstone_submissions", {
    method: "POST",
    body: {
      learner_id: user.id,
      domain_id: requireDomain(domainId),
      project_title: title,
      presentation_format: String(presentationFormat || "").trim(),
      external_link: link,
      project_content: projectContent,
      status: "submitted"
    }
  });
}

export async function getMyAcademySubmissions() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in to view your project submissions.");

  return supabaseTableRequest("academy_capstone_submissions", {
    query: encodeQuery({
      select: "id,domain_id,project_title,presentation_format,external_link,status,submitted_at,updated_at",
      learner_id: `eq.${user.id}`,
      order: "submitted_at.desc"
    })
  });
}

export async function getMyAcademyCertificates() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Please sign in to view your certificates.");

  return supabaseTableRequest("academy_certificates", {
    query: encodeQuery({
      select: "id,domain_id,certificate_type,certificate_number,issued_at,metadata",
      learner_id: `eq.${user.id}`,
      order: "issued_at.desc"
    })
  });
}

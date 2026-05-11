// Netlify Function: POST /api/save
// Body: { date: "2026-05-11", markdown: "...", mode: "daily" }
// Env: GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO (e.g. "sykim", "daily-reflection")

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON" }) };
  }

  const { date, markdown, mode = "daily" } = body;
  if (!date || !markdown?.trim()) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "date and markdown required" }) };
  }

  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo  = process.env.GITHUB_REPO || "daily-reflection";

  if (!token || !owner) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Server not configured (missing env vars)" }) };
  }

  const path = `reflections/${date}_${mode}.md`;
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;

  // Check if file exists (to get SHA for update)
  let sha;
  try {
    const checkRes = await fetch(apiUrl, {
      headers: { Authorization: `token ${token}`, Accept: "application/vnd.github+json" },
    });
    if (checkRes.ok) {
      const existing = await checkRes.json();
      sha = existing.sha;
    }
  } catch { /* new file */ }

  const payload = {
    message: `reflection: ${date} (${mode})`,
    content: Buffer.from(markdown).toString("base64"),
    ...(sha ? { sha } : {}),
  };

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `token ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    return { statusCode: 500, headers, body: JSON.stringify({ error: `GitHub API error: ${err}` }) };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ status: "saved", path: `reflections/${date}_${mode}.md` }),
  };
};

// Netlify Function: POST /api/save
// Body: { date: "2026-05-11", markdown: "...", mode: "daily" }
// Env: APPS_SCRIPT_URL (Google Apps Script 웹앱 URL)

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

  const scriptUrl = process.env.APPS_SCRIPT_URL;
  if (!scriptUrl) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "APPS_SCRIPT_URL not configured" }) };
  }

  const res = await fetch(scriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, markdown, mode }),
  });

  if (!res.ok) {
    const err = await res.text();
    return { statusCode: 500, headers, body: JSON.stringify({ error: `Apps Script error: ${err}` }) };
  }

  const result = await res.json();
  return { statusCode: 200, headers, body: JSON.stringify({ status: "saved", ...result }) };
};
